"use client";
/* eslint-disable @next/next/no-img-element */

import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ZoomIn,
  ZoomOut,
  Maximize2,
  RotateCw,
  AlertTriangle,
  ArrowLeft,
  Loader2,
  Printer,
  Layers,
  Download,
} from "lucide-react";
import { BulkExportModal } from "@/components/bulk-id-card/BulkExportModal";
import type { DesignDocument, DesignOrientation } from "@/types/design-studio";
import type { CutGuideStyle, DuplexFlipEdge } from "@/types/design-print-sheet";
import type {
  BulkDataset,
  BulkPrintConfig,
  BulkRecordOverride,
  BulkValidationSummary,
  FieldBindingMap,
  PhotoAssetEntry,
  PhotoMatchAssignment,
} from "@/types/bulk-id-card";
import {
  calculateBulkPrintLayout,
  createDefaultBulkPrintConfig,
} from "@/lib/bulk-id-card/bulk-print-layout";
import {
  BulkCardCanvasCache,
  renderBulkSheetToCanvas,
} from "@/lib/bulk-id-card/bulk-sheet-renderer";
import { releaseCanvasBuffer } from "@/lib/utils/memory";

export interface BulkPrintSheetModalProps {
  masterDoc: DesignDocument;
  dataset: BulkDataset;
  bindings: FieldBindingMap;
  photos: Record<string, PhotoAssetEntry>;
  photoAssignments: Record<string, PhotoMatchAssignment>;
  recordOverrides: Record<string, BulkRecordOverride>;
  validationSummary: BulkValidationSummary;
  printConfig: BulkPrintConfig;
  onPrintConfigChange: (config: BulkPrintConfig) => void;
  onBackToReview: () => void;
}

export const BulkPrintSheetModal: React.FC<BulkPrintSheetModalProps> = ({
  masterDoc,
  dataset,
  bindings,
  photos,
  photoAssignments,
  recordOverrides,
  validationSummary,
  printConfig,
  onPrintConfigChange,
  onBackToReview,
}) => {
  const cacheRef = useRef<BulkCardCanvasCache>(new BulkCardCanvasCache(40));
  const [activeSheetIdx, setActiveSheetIdx] = useState(0);
  const [zoom, setZoom] = useState(1.0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isRendering, setIsRendering] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [showExportModal, setShowExportModal] = useState(false);

  const hasBackSide = masterDoc.pages.length > 1;

  // Clean up canvas cache on unmount
  useEffect(() => {
    const cache = cacheRef.current;
    return () => {
      cache.clear();
    };
  }, []);

  // Recompute bulk N-up layout geometry
  const layout = useMemo(
    () =>
      calculateBulkPrintLayout(
        masterDoc,
        validationSummary.eligibleRecordIds,
        printConfig
      ),
    [masterDoc, validationSummary.eligibleRecordIds, printConfig]
  );

  // Clamp activeSheetIdx when sheet count changes
  const safeSheetIdx = Math.min(
    Math.max(0, activeSheetIdx),
    Math.max(0, layout.sheets.length - 1)
  );
  const activeSheet = layout.sheets[safeSheetIdx];

  useEffect(() => {
    if (activeSheetIdx !== safeSheetIdx) {
      setActiveSheetIdx(safeSheetIdx);
    }
  }, [activeSheetIdx, safeSheetIdx]);

  // Render ONLY the currently viewed sheet lazily with AbortController
  useEffect(() => {
    if (!activeSheet || layout.errors.length > 0) {
      setPreviewUrl(null);
      setIsRendering(false);
      return;
    }

    const controller = new AbortController();
    let cancelled = false;
    setIsRendering(true);
    setRenderError(null);

    void (async () => {
      try {
        const sheetCanvas = await renderBulkSheetToCanvas({
          masterDoc,
          dataset,
          bindings,
          photos,
          photoAssignments,
          recordOverrides,
          layout,
          sheet: activeSheet,
          config: printConfig,
          cache: cacheRef.current,
          signal: controller.signal,
        });

        if (cancelled) {
          releaseCanvasBuffer(sheetCanvas);
          return;
        }

        const dataUrl = sheetCanvas.toDataURL("image/png");
        releaseCanvasBuffer(sheetCanvas);
        if (!cancelled) {
          setPreviewUrl(dataUrl);
        }
      } catch (err) {
        if (!cancelled && !controller.signal.aborted) {
          setRenderError(
            err instanceof Error ? err.message : "Failed to render sheet preview."
          );
        }
      } finally {
        if (!cancelled) {
          setIsRendering(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [
    masterDoc,
    dataset,
    bindings,
    photos,
    photoAssignments,
    recordOverrides,
    layout,
    activeSheet,
    printConfig,
  ]);

  const updateConfig = (patch: Partial<BulkPrintConfig>) => {
    onPrintConfigChange({
      ...printConfig,
      ...patch,
    });
  };

  return (
    <main
      className="max-w-[1680px] mx-auto w-full p-4 sm:p-5 flex flex-col gap-4"
      data-testid="bulk-print-sheet-panel"
    >
      {/* Top Header */}
      <div className="bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-surface-900 dark:text-white flex items-center gap-2">
            <Printer className="w-5 h-5 text-brand-600 dark:text-brand-400" />
            <span>Step 6 — Bulk Print Sheet Layout Preview</span>
          </h2>
          <p className="text-xs text-surface-500 dark:text-surface-400 mt-0.5">
            Arranging {validationSummary.eligibleRecordIds.length} unique eligible ID cards on{" "}
            {printConfig.paperSize === "a4" ? "ISO A4 (210 × 297 mm)" : "Photo 4 × 6 in (101.6 × 152.4 mm)"}.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onPrintConfigChange(createDefaultBulkPrintConfig(masterDoc))}
            className="px-3 py-1.5 rounded-lg border border-surface-200 dark:border-surface-700 text-xs font-semibold hover:bg-surface-50 dark:hover:bg-surface-800"
          >
            Reset Settings
          </button>
          <button
            type="button"
            onClick={onBackToReview}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-surface-200 dark:border-surface-700 text-xs font-semibold hover:bg-surface-50 dark:hover:bg-surface-800"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Review</span>
          </button>
          <button
            type="button"
            onClick={() => setShowExportModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shadow-xs"
            data-testid="open-bulk-export-btn"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export &amp; Download</span>
          </button>
        </div>
      </div>

      {/* 3-Column Print Layout Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[580px]">
        {/* LEFT PANEL: Print Settings */}
        <section className="lg:col-span-3 bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl p-4 shadow-xs flex flex-col gap-4 max-h-[680px] overflow-y-auto text-xs">
          {/* Paper Size & Orientation */}
          <div className="flex flex-col gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-surface-500">
              Paper Size &amp; Orientation
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: "a4", label: "A4 (210×297)" },
                  { id: "4x6", label: "4×6 in" },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => updateConfig({ paperSize: p.id })}
                  className={`py-1.5 px-2 rounded-lg border font-semibold ${
                    printConfig.paperSize === p.id
                      ? "bg-brand-600 border-brand-600 text-white"
                      : "border-surface-200 dark:border-surface-700"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {(["portrait", "landscape"] as DesignOrientation[]).map((ori) => (
                <button
                  key={ori}
                  type="button"
                  onClick={() => updateConfig({ orientation: ori })}
                  className={`py-1.5 px-2 rounded-lg border font-semibold capitalize ${
                    printConfig.orientation === ori
                      ? "bg-brand-600 border-brand-600 text-white"
                      : "border-surface-200 dark:border-surface-700"
                  }`}
                >
                  {ori}
                </button>
              ))}
            </div>
          </div>

          {/* Copies per Person & Optimize Fill */}
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-surface-200 dark:border-surface-800">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-surface-500 mb-1">
                Copies / Person
              </label>
              <input
                type="number"
                min={1}
                max={50}
                value={printConfig.copiesPerPerson}
                onChange={(e) =>
                  updateConfig({
                    copiesPerPerson: Math.max(1, Math.min(50, parseInt(e.target.value, 10) || 1)),
                  })
                }
                className="w-full px-2.5 py-1.5 rounded-lg border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-800 font-semibold"
                data-testid="copies-per-person-input"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-surface-500 mb-1">
                Optimize Fill
              </label>
              <button
                type="button"
                onClick={() => updateConfig({ optimizeFill: !printConfig.optimizeFill })}
                className={`w-full py-1.5 px-2 rounded-lg border flex items-center justify-center gap-1 font-semibold ${
                  printConfig.optimizeFill
                    ? "bg-brand-600 border-brand-600 text-white"
                    : "border-surface-200 dark:border-surface-700"
                }`}
                data-testid="optimize-fill-btn"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>{printConfig.optimizeFill ? "Auto 90°" : "Default 0°"}</span>
              </button>
            </div>
          </div>

          {/* Print Sides & Duplex Alignment */}
          <div className="flex flex-col gap-2 pt-2 border-t border-surface-200 dark:border-surface-800">
            <span className="text-[11px] font-bold uppercase tracking-wider text-surface-500">
              Print Sides &amp; Duplex
            </span>
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  { id: "front-only", label: "Front Only", disabled: false },
                  { id: "back-only", label: "Back Only", disabled: !hasBackSide },
                  { id: "both-duplex", label: "Duplex", disabled: !hasBackSide },
                ] as const
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  disabled={mode.disabled}
                  onClick={() => updateConfig({ pageSelection: mode.id })}
                  className={`py-1.5 px-1 rounded-lg border font-semibold disabled:opacity-40 ${
                    printConfig.pageSelection === mode.id
                      ? "bg-brand-600 border-brand-600 text-white"
                      : "border-surface-200 dark:border-surface-700"
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
            {!hasBackSide && (
              <p className="text-[11px] text-surface-500">
                Back-side modes are disabled because this template has only 1 page.
              </p>
            )}

            {printConfig.pageSelection === "both-duplex" && hasBackSide && (
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: "long-edge", label: "Flip Long Edge" },
                    { id: "short-edge", label: "Flip Short Edge" },
                  ] as Array<{ id: DuplexFlipEdge; label: string }>
                ).map((edge) => (
                  <button
                    key={edge.id}
                    type="button"
                    onClick={() => updateConfig({ duplexFlipEdge: edge.id })}
                    className={`py-1.5 px-2 rounded-lg border font-semibold ${
                      printConfig.duplexFlipEdge === edge.id
                        ? "bg-surface-900 text-white border-surface-900 dark:bg-white dark:text-surface-900"
                        : "border-surface-200 dark:border-surface-700"
                    }`}
                  >
                    {edge.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Margins & Spacing */}
          <div className="flex flex-col gap-2 pt-2 border-t border-surface-200 dark:border-surface-800">
            <span className="text-[11px] font-bold uppercase tracking-wider text-surface-500">
              Margins (mm) &amp; Gap (mm)
            </span>
            <div className="grid grid-cols-4 gap-1.5">
              {(["top", "bottom", "left", "right"] as const).map((side) => (
                <div key={side}>
                  <label className="block text-[10px] text-surface-500 capitalize">
                    {side}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={40}
                    step={0.5}
                    value={printConfig.marginsMm[side]}
                    onChange={(e) =>
                      updateConfig({
                        marginsMm: {
                          ...printConfig.marginsMm,
                          [side]: Math.max(0, parseFloat(e.target.value) || 0),
                        },
                      })
                    }
                    className="w-full px-1.5 py-1 rounded border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-800"
                  />
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] text-surface-500">Horizontal Gap</label>
                <input
                  type="number"
                  min={0}
                  max={25}
                  step={0.5}
                  value={printConfig.spacingMm.horizontal}
                  onChange={(e) =>
                    updateConfig({
                      spacingMm: {
                        ...printConfig.spacingMm,
                        horizontal: Math.max(0, parseFloat(e.target.value) || 0),
                      },
                    })
                  }
                  className="w-full px-2 py-1 rounded border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-800"
                />
              </div>
              <div>
                <label className="block text-[10px] text-surface-500">Vertical Gap</label>
                <input
                  type="number"
                  min={0}
                  max={25}
                  step={0.5}
                  value={printConfig.spacingMm.vertical}
                  onChange={(e) =>
                    updateConfig({
                      spacingMm: {
                        ...printConfig.spacingMm,
                        vertical: Math.max(0, parseFloat(e.target.value) || 0),
                      },
                    })
                  }
                  className="w-full px-2 py-1 rounded border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-800"
                />
              </div>
            </div>
          </div>

          {/* Alignment & Cutting Guides */}
          <div className="flex flex-col gap-2 pt-2 border-t border-surface-200 dark:border-surface-800">
            <span className="text-[11px] font-bold uppercase tracking-wider text-surface-500">
              Alignment &amp; Cut Guides
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: "center", label: "Center" },
                  { id: "top-left", label: "Top-Left" },
                ] as const
              ).map((al) => (
                <button
                  key={al.id}
                  type="button"
                  onClick={() => updateConfig({ alignment: al.id })}
                  className={`py-1 rounded border font-semibold ${
                    printConfig.alignment === al.id
                      ? "bg-brand-600 border-brand-600 text-white"
                      : "border-surface-200 dark:border-surface-700"
                  }`}
                >
                  {al.label}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={printConfig.cutGuides.enabled}
                onChange={(e) =>
                  updateConfig({
                    cutGuides: { ...printConfig.cutGuides, enabled: e.target.checked },
                  })
                }
              />
              <span>Show Cutting Guides</span>
            </label>
            {printConfig.cutGuides.enabled && (
              <select
                value={printConfig.cutGuides.style}
                onChange={(e) =>
                  updateConfig({
                    cutGuides: {
                      ...printConfig.cutGuides,
                      style: e.target.value as CutGuideStyle,
                    },
                  })
                }
                className="w-full px-2 py-1.5 rounded border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-800"
              >
                <option value="corners">Corner Crop Marks</option>
                <option value="full-lines">Full Card Outline</option>
                <option value="border">Border Box</option>
              </select>
            )}
          </div>
        </section>

        {/* CENTER PANEL: Live Print Sheet Preview */}
        <section className="lg:col-span-6 bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl p-4 shadow-xs flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-surface-200 dark:border-surface-800">
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={safeSheetIdx <= 0}
                onClick={() => setActiveSheetIdx(0)}
                className="p-1 rounded border border-surface-200 dark:border-surface-700 disabled:opacity-40"
              >
                <ChevronsLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={safeSheetIdx <= 0}
                onClick={() => setActiveSheetIdx((i) => Math.max(0, i - 1))}
                className="p-1 rounded border border-surface-200 dark:border-surface-700 disabled:opacity-40"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>

              <select
                value={safeSheetIdx}
                onChange={(e) => setActiveSheetIdx(parseInt(e.target.value, 10) || 0)}
                className="px-2 py-1 rounded border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-800 text-xs font-semibold"
              >
                {layout.sheets.map((s, idx) => (
                  <option key={idx} value={idx}>
                    Sheet {s.physicalSheetIndex + 1} ({s.side === "front" ? "Front" : "Back"}) —{" "}
                    {s.placements.length} cards
                  </option>
                ))}
              </select>

              <button
                type="button"
                disabled={safeSheetIdx >= layout.sheets.length - 1}
                onClick={() =>
                  setActiveSheetIdx((i) => Math.min(layout.sheets.length - 1, i + 1))
                }
                className="p-1 rounded border border-surface-200 dark:border-surface-700 disabled:opacity-40"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={safeSheetIdx >= layout.sheets.length - 1}
                onClick={() => setActiveSheetIdx(Math.max(0, layout.sheets.length - 1))}
                className="p-1 rounded border border-surface-200 dark:border-surface-700 disabled:opacity-40"
              >
                <ChevronsRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))))}
                className="p-1 rounded border border-surface-200 dark:border-surface-700"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="text-[11px] font-semibold w-10 text-center">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.0, Number((z + 0.15).toFixed(2))))}
                className="p-1 rounded border border-surface-200 dark:border-surface-700"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoom(1.0)}
                className="p-1 rounded border border-surface-200 dark:border-surface-700"
                title="Fit"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex-1 bg-surface-100 dark:bg-surface-950 rounded-xl p-4 flex items-center justify-center border border-surface-200 dark:border-surface-800 overflow-auto min-h-[420px] relative">
            {layout.errors.length > 0 ? (
              <div className="text-center text-xs text-red-600 max-w-sm space-y-2">
                <AlertTriangle className="w-6 h-6 mx-auto" />
                <p className="font-bold">{layout.errors[0]}</p>
              </div>
            ) : isRendering ? (
              <div className="flex flex-col items-center gap-2 text-xs text-surface-500">
                <Loader2 className="w-6 h-6 animate-spin text-brand-600" />
                <span>Rendering personalized print sheet...</span>
              </div>
            ) : renderError ? (
              <div className="text-xs text-red-600">{renderError}</div>
            ) : previewUrl ? (
              <img
                src={previewUrl}
                alt={`Print Sheet ${safeSheetIdx + 1}`}
                style={{
                  transform: `scale(${zoom})`,
                  transformOrigin: "center center",
                }}
                className="max-h-[520px] w-auto shadow-xl border border-surface-300 dark:border-surface-700 bg-white transition-transform"
              />
            ) : null}
          </div>
        </section>

        {/* RIGHT PANEL: Layout Summary & Phase 8 Readiness */}
        <section className="lg:col-span-3 bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl p-4 shadow-xs flex flex-col gap-3 text-xs">
          <h3 className="text-sm font-bold flex items-center gap-1.5 pb-2 border-b border-surface-200 dark:border-surface-800">
            <Layers className="w-4 h-4 text-brand-500" />
            <span>Print Batch Summary</span>
          </h3>

          <div className="grid grid-cols-2 gap-2">
            <div className="p-2.5 rounded-lg bg-surface-50 dark:bg-surface-800/60">
              <div className="text-[10px] text-surface-500">Included Records</div>
              <div className="text-sm font-bold">{layout.includedRecordCount}</div>
            </div>
            <div className="p-2.5 rounded-lg bg-surface-50 dark:bg-surface-800/60">
              <div className="text-[10px] text-surface-500">Excluded Records</div>
              <div className="text-sm font-bold">{validationSummary.excludedRecords}</div>
            </div>
            <div className="p-2.5 rounded-lg bg-surface-50 dark:bg-surface-800/60">
              <div className="text-[10px] text-surface-500">Total Physical Cards</div>
              <div className="text-sm font-bold text-brand-600">{layout.totalPhysicalCards}</div>
            </div>
            <div className="p-2.5 rounded-lg bg-surface-50 dark:bg-surface-800/60">
              <div className="text-[10px] text-surface-500">Cards / Sheet</div>
              <div className="text-sm font-bold">
                {layout.capacityPerSheet} ({layout.columns}×{layout.rows})
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-surface-50 dark:bg-surface-800/60">
              <div className="text-[10px] text-surface-500">Physical Paper Sheets</div>
              <div className="text-sm font-bold">{layout.totalPhysicalSheets}</div>
            </div>
            <div className="p-2.5 rounded-lg bg-surface-50 dark:bg-surface-800/60">
              <div className="text-[10px] text-surface-500">Printable PDF Pages</div>
              <div className="text-sm font-bold">{layout.totalPrintablePages}</div>
            </div>
          </div>

          <div className="p-2.5 rounded-lg bg-surface-50 dark:bg-surface-800/60 flex justify-between">
            <span className="text-surface-500">Card Rotation</span>
            <span className="font-semibold">{layout.isRotated ? "90° Rotated" : "0° Standard"}</span>
          </div>
          <div className="p-2.5 rounded-lg bg-surface-50 dark:bg-surface-800/60 flex justify-between">
            <span className="text-surface-500">Unused Final Slots</span>
            <span className="font-semibold">{layout.unusedFinalSlots}</span>
          </div>

          {layout.warnings.length > 0 && (
            <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 space-y-1">
              {layout.warnings.map((w, i) => (
                <div key={i} className="flex items-start gap-1.5 text-[11px]">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowExportModal(true)}
            className="mt-auto w-full py-2.5 px-4 rounded-lg bg-brand-600 hover:bg-brand-700 text-white font-semibold flex items-center justify-center gap-2 shadow-xs"
          >
            <Download className="w-4 h-4" />
            <span>Export PDF / PNG ZIP</span>
          </button>
        </section>
      </div>

      <BulkExportModal
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
        masterDoc={masterDoc}
        dataset={dataset}
        bindings={bindings}
        photos={photos}
        photoAssignments={photoAssignments}
        recordOverrides={recordOverrides}
        validationSummary={validationSummary}
        layout={layout}
        printConfig={printConfig}
      />
    </main>
  );
};

export default BulkPrintSheetModal;
