"use client";
/* eslint-disable @next/next/no-img-element */

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Image as ImageIcon,
  Info,
  Loader2,
  Maximize2,
  Printer,
  RotateCw,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { DesignDocument, DesignOrientation } from "@/types/design-studio";
import type { CutGuideStyle, PrintSheetConfig } from "@/types/design-print-sheet";
import { designExportManager } from "@/lib/design-studio/export/export-manager";
import { renderPageToCanvas, canvasToBlobAsync } from "@/lib/design-studio/export/raster-adapter";
import { calculatePrintSheetLayout } from "@/lib/design-studio/print-sheet/sheet-calculation";
import {
  compilePrintSheetPdf,
  renderPrintSheetToCanvas,
} from "@/lib/design-studio/print-sheet/sheet-compiler";
import {
  WEDDING_PRINT_PAPERS,
  calculateWeddingFitLayout,
  compileWeddingFitPdf,
  renderWeddingFitPageToCanvas,
  resolveWeddingPaperDimensionsMm,
  type WeddingPaperPresetId,
  type WeddingPrintMode,
} from "@/lib/design-studio/wedding-print";
import {
  formatMmDisplay,
  isSquareDimensions,
  mmToInchesDisplay,
  resolveOrientedDimensionsMm,
  validateWeddingDimensionInput,
  type WeddingSizeUnit,
} from "@/lib/design-studio/wedding-sizing";
import { downloadImageBlob } from "@/lib/image/exporter";
import { releaseCanvasBuffer } from "@/lib/utils/memory";
import { createZipArchive } from "@/lib/utils/zip";
import { STUDIO_FOCUS_RING, TOOLBAR_ACTION_COLORS } from "@/lib/design-studio/action-colors";

export interface WeddingPrintPanelProps {
  document: DesignDocument;
  onClose: () => void;
}

export const WeddingPrintPanel: React.FC<WeddingPrintPanelProps> = ({
  document,
  onClose,
}) => {
  const [printMode, setPrintMode] = useState<WeddingPrintMode>("original-size");
  const [paperId, setPaperId] = useState<WeddingPaperPresetId>("a4");
  const [paperOrientation, setPaperOrientation] = useState<DesignOrientation>("portrait");
  const [customUnit, setCustomUnit] = useState<WeddingSizeUnit>("mm");
  const [customW, setCustomW] = useState<number>(210);
  const [customH, setCustomH] = useState<number>(297);
  const [customWDraft, setCustomWDraft] = useState<string>("210");
  const [customHDraft, setCustomHDraft] = useState<string>("297");
  const [customWError, setCustomWError] = useState<string | null>(null);
  const [customHError, setCustomHError] = useState<string | null>(null);

  // Page selection
  const [pageScope, setPageScope] = useState<"all" | string>("all");

  // Fit-to-paper settings
  const [fitMarginMm, setFitMarginMm] = useState<number>(5);
  const [extendBackground, setExtendBackground] = useState<boolean>(false);

  // Multi-copy settings (default copies = 1 for wedding cards!)
  const [copies, setCopies] = useState<number>(1);
  const [sheetPageSelection, setSheetPageSelection] = useState<
    "front-only" | "back-only" | "both-duplex"
  >("front-only");
  const [duplexFlipEdge, setDuplexFlipEdge] = useState<"long-edge" | "short-edge">("long-edge");
  const [marginMm, setMarginMm] = useState<number>(10);
  const [spacingMm, setSpacingMm] = useState<number>(3);
  const [rotateCard, setRotateCard] = useState<boolean>(false);
  const [alignment, setAlignment] = useState<"center" | "top-left">("center");
  const [cutGuidesEnabled, setCutGuidesEnabled] = useState<boolean>(true);
  const [cutGuideStyle, setCutGuideStyle] = useState<CutGuideStyle>("corners");

  // Preview & export state
  const [activePageIndex, setActivePageIndex] = useState<number>(0);
  const [previewZoom, setPreviewZoom] = useState<number>(1.0);
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportProgress, setExportProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const designOriented = useMemo(
    () => resolveOrientedDimensionsMm(document.dimensions, document.orientation),
    [document.dimensions, document.orientation]
  );

  const resolvedPaper = useMemo(
    () => resolveWeddingPaperDimensionsMm(paperId, paperOrientation, customW, customH),
    [paperId, paperOrientation, customW, customH]
  );
  const isPaperSquare = isSquareDimensions(resolvedPaper);
  const isCustomPaperValid = !customWError && !customHError;

  // Sync custom drafts when unit changes without drift
  useEffect(() => {
    setCustomWDraft(customUnit === "in" ? mmToInchesDisplay(customW) : formatMmDisplay(customW));
    setCustomHDraft(customUnit === "in" ? mmToInchesDisplay(customH) : formatMmDisplay(customH));
    setCustomWError(null);
    setCustomHError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customUnit]);

  const handleCustomPaperInput = (axis: "w" | "h", raw: string) => {
    if (axis === "w") setCustomWDraft(raw);
    else setCustomHDraft(raw);

    const wRes = validateWeddingDimensionInput(axis === "w" ? raw : customWDraft, customUnit);
    const hRes = validateWeddingDimensionInput(axis === "h" ? raw : customHDraft, customUnit);
    setCustomWError(wRes.valid ? null : wRes.error || "Invalid width");
    setCustomHError(hRes.valid ? null : hRes.error || "Invalid height");

    if (wRes.valid && hRes.valid && wRes.valueMm && hRes.valueMm) {
      setCustomW(wRes.valueMm);
      setCustomH(hRes.valueMm);
      setPaperOrientation(wRes.valueMm > hRes.valueMm ? "landscape" : "portrait");
    }
  };

  // Fit-to-paper layout
  const fitConfig = useMemo(
    () => ({
      paperId,
      paperOrientation,
      customPaperWidthMm: customW,
      customPaperHeightMm: customH,
      marginsMm: {
        top: fitMarginMm,
        right: fitMarginMm,
        bottom: fitMarginMm,
        left: fitMarginMm,
      },
      extendBackground,
      pageScope,
    }),
    [paperId, paperOrientation, customW, customH, fitMarginMm, extendBackground, pageScope]
  );

  const fitLayout = useMemo(
    () => calculateWeddingFitLayout(document, fitConfig),
    [document, fitConfig]
  );

  // Multi-copy layout (reuses calculatePrintSheetLayout with custom wedding paper size)
  const multiCopyConfig = useMemo<PrintSheetConfig>(() => {
    return {
      paperSize: "custom",
      customPaperWidthMm: resolvedPaper.widthMm,
      customPaperHeightMm: resolvedPaper.heightMm,
      orientation: paperOrientation,
      copies: Math.max(1, copies),
      pageSelection: document.pages.length > 1 ? sheetPageSelection : "front-only",
      frontPageId: document.pages[0]?.id,
      backPageId: document.pages[1]?.id || document.pages[0]?.id,
      duplexFlipEdge,
      marginsMm: { top: marginMm, bottom: marginMm, left: marginMm, right: marginMm },
      spacingMm: { horizontal: spacingMm, vertical: spacingMm },
      rotateCard,
      alignment,
      cutGuides: {
        enabled: cutGuidesEnabled,
        style: cutGuideStyle,
        color: "#94a3b8",
        widthPt: 0.75,
        includeBorder: false,
        borderColor: "#cbd5e1",
      },
      dpi: 300,
    };
  }, [
    resolvedPaper,
    paperOrientation,
    copies,
    document.pages,
    sheetPageSelection,
    duplexFlipEdge,
    marginMm,
    spacingMm,
    rotateCard,
    alignment,
    cutGuidesEnabled,
    cutGuideStyle,
  ]);

  const multiCopyLayout = useMemo(
    () => calculatePrintSheetLayout(document, multiCopyConfig),
    [document, multiCopyConfig]
  );

  const totalPreviewPages =
    printMode === "original-size"
      ? (pageScope === "all" ? document.pages.length : 1)
      : printMode === "fit-to-paper"
      ? fitLayout.pagesToPrint.length
      : multiCopyLayout.sheets.length;

  useEffect(() => {
    if (activePageIndex >= totalPreviewPages) {
      setActivePageIndex(Math.max(0, totalPreviewPages - 1));
    }
  }, [totalPreviewPages, activePageIndex]);

  // Live Preview Rendering (synchronized with export layout)
  useEffect(() => {
    let active = true;
    setError(null);

    if (printMode === "multi-copy" && multiCopyLayout.capacityPerSheet === 0) {
      setPreviewDataUrl(null);
      setIsPreviewLoading(false);
      return;
    }

    setIsPreviewLoading(true);

    const renderPromise: Promise<HTMLCanvasElement> =
      printMode === "original-size"
        ? (() => {
            const pages =
              pageScope === "all"
                ? document.pages
                : document.pages.filter((p) => p.id === pageScope);
            const targetPage = pages[activePageIndex] || document.pages[0];
            return renderPageToCanvas(document, targetPage, 96);
          })()
        : printMode === "fit-to-paper"
        ? renderWeddingFitPageToCanvas(document, fitLayout, activePageIndex, fitConfig, 100)
        : renderPrintSheetToCanvas(document, multiCopyLayout, activePageIndex, {
            ...multiCopyConfig,
            dpi: 100,
          });

    renderPromise
      .then((canvas) => {
        if (!active) {
          releaseCanvasBuffer(canvas);
          return;
        }
        setPreviewDataUrl(canvas.toDataURL("image/png"));
        releaseCanvasBuffer(canvas);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Preview render failed.");
      })
      .finally(() => {
        if (active) setIsPreviewLoading(false);
      });

    return () => {
      active = false;
    };
  }, [
    printMode,
    document,
    pageScope,
    activePageIndex,
    fitLayout,
    fitConfig,
    multiCopyLayout,
    multiCopyConfig,
  ]);

  const cleanFileSlug = (document.metadata.title || "wedding-invitation")
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  const canDownload =
    printMode === "original-size"
      ? true
      : printMode === "fit-to-paper"
      ? isCustomPaperValid && fitLayout.pagesToPrint.length > 0
      : isCustomPaperValid && multiCopyLayout.capacityPerSheet > 0;

  // PDF Download
  const handleDownloadPdf = async () => {
    if (!canDownload || isExporting) return;
    try {
      setIsExporting(true);
      setError(null);

      if (printMode === "original-size") {
        setExportProgress("Generating original-size vector PDF...");
        const result = await designExportManager.export(document, {
          format: "pdf",
          dpi: 300,
          pageScope,
          baseFileName: cleanFileSlug,
        });
        for (const item of result.items) {
          downloadImageBlob(item.blob, item.fileName);
        }
      } else if (printMode === "fit-to-paper") {
        setExportProgress("Compiling full-page PDF...");
        const bytes = await compileWeddingFitPdf(
          document,
          fitLayout,
          fitConfig,
          300,
          (cur, tot) => setExportProgress(`Rendering page ${cur} of ${tot}...`)
        );
        const blob = new Blob([bytes.buffer as ArrayBuffer], { type: "application/pdf" });
        downloadImageBlob(blob, `${cleanFileSlug}-fit-${paperId}.pdf`);
      } else {
        setExportProgress("Compiling multi-copy print sheet PDF...");
        const bytes = await compilePrintSheetPdf(
          document,
          multiCopyLayout,
          multiCopyConfig,
          (cur, tot) => setExportProgress(`Compiling sheet ${cur} of ${tot}...`)
        );
        const blob = new Blob([bytes.buffer as ArrayBuffer], { type: "application/pdf" });
        downloadImageBlob(blob, `${cleanFileSlug}-print-sheet.pdf`);
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate PDF.");
    } finally {
      setIsExporting(false);
      setExportProgress(null);
    }
  };

  // PNG / ZIP Download
  const handleDownloadPng = async () => {
    if (!canDownload || isExporting) return;
    try {
      setIsExporting(true);
      setError(null);

      if (printMode === "original-size") {
        setExportProgress("Rendering 300 DPI PNG...");
        const result = await designExportManager.export(document, {
          format: "png",
          dpi: 300,
          pageScope,
          baseFileName: cleanFileSlug,
        });
        if (result.items.length === 1) {
          downloadImageBlob(result.items[0].blob, result.items[0].fileName);
        } else {
          const entries = await Promise.all(
            result.items.map(async (item) => ({
              name: item.fileName,
              data: new Uint8Array(await item.blob.arrayBuffer()),
            }))
          );
          const zipBlob = createZipArchive(entries);
          downloadImageBlob(zipBlob, `${cleanFileSlug}-pages-png.zip`);
        }
      } else if (printMode === "fit-to-paper") {
        const total = fitLayout.pagesToPrint.length;
        const entries: Array<{ name: string; data: Uint8Array }> = [];
        for (let i = 0; i < total; i++) {
          setExportProgress(`Rendering page ${i + 1} of ${total} at 300 DPI...`);
          const canvas = await renderWeddingFitPageToCanvas(document, fitLayout, i, fitConfig, 300);
          const blob = await canvasToBlobAsync(canvas, "image/png", 0.95);
          releaseCanvasBuffer(canvas);
          if (total === 1) {
            downloadImageBlob(blob, `${cleanFileSlug}-fit-${paperId}.png`);
            return;
          }
          entries.push({
            name: `${cleanFileSlug}-fit-${paperId}-page-${i + 1}.png`,
            data: new Uint8Array(await blob.arrayBuffer()),
          });
        }
        downloadImageBlob(createZipArchive(entries), `${cleanFileSlug}-fit-${paperId}-png.zip`);
      } else {
        const total = multiCopyLayout.sheets.length;
        const entries: Array<{ name: string; data: Uint8Array }> = [];
        for (let i = 0; i < total; i++) {
          setExportProgress(`Rendering sheet ${i + 1} of ${total} at 300 DPI...`);
          const canvas = await renderPrintSheetToCanvas(document, multiCopyLayout, i, {
            ...multiCopyConfig,
            dpi: 300,
          });
          const blob = await canvasToBlobAsync(canvas, "image/png", 0.95);
          releaseCanvasBuffer(canvas);
          if (total === 1) {
            downloadImageBlob(blob, `${cleanFileSlug}-sheet-1.png`);
            return;
          }
          entries.push({
            name: `${cleanFileSlug}-sheet-${i + 1}.png`,
            data: new Uint8Array(await blob.arrayBuffer()),
          });
        }
        downloadImageBlob(createZipArchive(entries), `${cleanFileSlug}-sheets-png.zip`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to export PNG.");
    } finally {
      setIsExporting(false);
      setExportProgress(null);
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden" data-testid="wedding-print-panel">
      {/* Body Split */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-y-auto divide-y lg:divide-y-0 lg:divide-x divide-surface-200 dark:divide-surface-800 min-h-0">
        {/* LEFT/CENTER: Live Preview */}
        <div className="lg:col-span-7 p-4 flex flex-col bg-surface-50 dark:bg-surface-950/40 min-h-[320px]">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-surface-700 dark:text-surface-200">
                Live Print Preview
              </span>
              {totalPreviewPages > 1 && (
                <div className="flex items-center gap-1 bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-lg px-1.5 py-0.5 text-xs">
                  <button
                    type="button"
                    disabled={activePageIndex === 0}
                    onClick={() => setActivePageIndex((i) => Math.max(0, i - 1))}
                    className="p-0.5 disabled:opacity-40"
                    aria-label="Previous page"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-[11px] font-semibold px-1">
                    {activePageIndex + 1} / {totalPreviewPages}
                  </span>
                  <button
                    type="button"
                    disabled={activePageIndex >= totalPreviewPages - 1}
                    onClick={() => setActivePageIndex((i) => Math.min(totalPreviewPages - 1, i + 1))}
                    className="p-0.5 disabled:opacity-40"
                    aria-label="Next page"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-1 bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-lg p-0.5">
              <button
                type="button"
                onClick={() => setPreviewZoom((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))))}
                className="p-1 text-surface-600 dark:text-surface-300"
                aria-label="Zoom out preview"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="text-[11px] font-semibold px-1.5">
                {Math.round(previewZoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setPreviewZoom((z) => Math.min(2.0, Number((z + 0.15).toFixed(2))))}
                className="p-1 text-surface-600 dark:text-surface-300"
                aria-label="Zoom in preview"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex-1 rounded-xl border border-surface-200 dark:border-surface-800 bg-surface-200/60 dark:bg-surface-900/60 p-4 flex items-center justify-center overflow-auto max-h-[54vh]">
            {isPreviewLoading ? (
              <div className="flex flex-col items-center gap-2 text-xs text-surface-500">
                <Loader2 className="w-6 h-6 animate-spin text-brand-600" />
                <span>Rendering print preview...</span>
              </div>
            ) : previewDataUrl ? (
              <img
                src={previewDataUrl}
                alt="Wedding card print preview"
                className="max-h-full max-w-full object-contain shadow-md border border-surface-300 dark:border-surface-700 bg-white transition-transform"
                style={{ transform: `scale(${previewZoom})` }}
              />
            ) : (
              <div className="text-center text-xs text-surface-500 dark:text-surface-400 max-w-sm space-y-2">
                <AlertTriangle className="w-7 h-7 text-amber-500 mx-auto" />
                <p>No preview available for the current paper & card combination.</p>
              </div>
            )}
          </div>

          {/* Oversized Warning in Multi-Copy Mode */}
          {printMode === "multi-copy" && multiCopyLayout.capacityPerSheet === 0 && (
            <div
              className="mt-3 p-3 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/60 text-amber-900 dark:text-amber-100 text-xs flex flex-wrap items-center justify-between gap-2"
              role="alert"
              data-testid="wedding-oversized-warning"
            >
              <span>
                Your {formatMmDisplay(designOriented.widthMm)} × {formatMmDisplay(designOriented.heightMm)} mm invitation is larger than the selected {formatMmDisplay(resolvedPaper.widthMm)} × {formatMmDisplay(resolvedPaper.heightMm)} mm printable area. Select a larger paper size or use Full Page / Fit to Paper.
              </span>
              <button
                type="button"
                onClick={() => setPrintMode("fit-to-paper")}
                className="px-2.5 py-1 rounded-lg bg-brand-600 hover:bg-brand-700 text-white font-semibold shrink-0"
              >
                Switch to Fit to Paper
              </button>
            </div>
          )}

          {error && (
            <div className="mt-3 p-2.5 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}
        </div>

        {/* RIGHT: Mode Selector & Mode-Specific Controls */}
        <div className="lg:col-span-5 p-4 space-y-4 overflow-y-auto bg-white dark:bg-surface-900">
          {/* 1. Print Mode Selection */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold uppercase tracking-wider text-surface-500 dark:text-surface-400">
              Print Mode
            </label>
            <div className="grid grid-cols-1 gap-1.5" role="radiogroup" aria-label="Wedding print mode">
              {[
                {
                  id: "original-size" as const,
                  title: "Original Design Size",
                  desc: `Exact ${formatMmDisplay(designOriented.widthMm)} × ${formatMmDisplay(designOriented.heightMm)} mm PDF/PNG`,
                },
                {
                  id: "fit-to-paper" as const,
                  title: "Full Page / Fit to Paper",
                  desc: "Scale proportionally to fit any standard or custom paper",
                },
                {
                  id: "multi-copy" as const,
                  title: "Multi-Copy Print Sheet",
                  desc: "Arrange multiple copies at actual physical size with cut marks",
                },
              ].map((m) => {
                const active = printMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setPrintMode(m.id)}
                    data-testid={`wedding-print-mode-${m.id}`}
                    className={`text-left p-2.5 rounded-xl border transition-all ${STUDIO_FOCUS_RING} ${
                      active
                        ? "border-brand-600 bg-brand-50/70 dark:bg-brand-950/40"
                        : "border-surface-200 dark:border-surface-800 hover:border-surface-300 dark:hover:border-surface-700"
                    }`}
                  >
                    <div className="text-xs font-bold text-surface-900 dark:text-white">
                      {m.title}
                    </div>
                    <div className="text-[11px] text-surface-500 dark:text-surface-400">
                      {m.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Page Scope (for 2-page wedding invitations in Original / Fit modes) */}
          {document.pages.length > 1 && printMode !== "multi-copy" && (
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-surface-500 dark:text-surface-400">
                Pages to Print
              </label>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setPageScope("all")}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                    pageScope === "all"
                      ? "bg-brand-600 text-white border-brand-600"
                      : "bg-surface-50 dark:bg-surface-800 text-surface-700 dark:text-surface-200 border-surface-200 dark:border-surface-700"
                  }`}
                >
                  All Pages ({document.pages.length})
                </button>
                {document.pages.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPageScope(p.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                      pageScope === p.id
                        ? "bg-brand-600 text-white border-brand-600"
                        : "bg-surface-50 dark:bg-surface-800 text-surface-700 dark:text-surface-200 border-surface-200 dark:border-surface-700"
                    }`}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 3. Paper Size & Orientation (Only in Fit to Paper & Multi-Copy modes) */}
          {printMode !== "original-size" && (
            <div className="space-y-2.5 pt-2 border-t border-surface-100 dark:border-surface-800">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-bold uppercase tracking-wider text-surface-500 dark:text-surface-400">
                  Printing Paper
                </label>
                <span className="text-[11px] text-surface-500 dark:text-surface-400">
                  {formatMmDisplay(resolvedPaper.widthMm)} × {formatMmDisplay(resolvedPaper.heightMm)} mm
                </span>
              </div>

              <div className="flex flex-wrap gap-1">
                {WEDDING_PRINT_PAPERS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPaperId(p.id)}
                    data-testid={`wedding-paper-${p.id}`}
                    className={`px-2 py-1 rounded text-[11px] font-semibold border ${
                      paperId === p.id
                        ? "bg-brand-600 text-white border-brand-600"
                        : "bg-surface-50 dark:bg-surface-800 text-surface-700 dark:text-surface-200 border-surface-200 dark:border-surface-700"
                    }`}
                  >
                    {p.shortLabel}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setPaperId("custom")}
                  data-testid="wedding-paper-custom"
                  className={`px-2 py-1 rounded text-[11px] font-semibold border ${
                    paperId === "custom"
                      ? "bg-brand-600 text-white border-brand-600"
                      : "bg-surface-50 dark:bg-surface-800 text-surface-700 dark:text-surface-200 border-surface-200 dark:border-surface-700"
                  }`}
                >
                  Custom
                </button>
              </div>

              {/* Paper Orientation */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isPaperSquare}
                  onClick={() => setPaperOrientation("portrait")}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border ${
                    isPaperSquare
                      ? "opacity-50 cursor-not-allowed border-surface-200 dark:border-surface-800"
                      : paperOrientation === "portrait"
                      ? "bg-brand-600 text-white border-brand-600"
                      : "bg-surface-50 dark:bg-surface-800 text-surface-700 dark:text-surface-200 border-surface-200 dark:border-surface-700"
                  }`}
                >
                  Portrait Paper
                </button>
                <button
                  type="button"
                  disabled={isPaperSquare}
                  onClick={() => setPaperOrientation("landscape")}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border ${
                    isPaperSquare
                      ? "opacity-50 cursor-not-allowed border-surface-200 dark:border-surface-800"
                      : paperOrientation === "landscape"
                      ? "bg-brand-600 text-white border-brand-600"
                      : "bg-surface-50 dark:bg-surface-800 text-surface-700 dark:text-surface-200 border-surface-200 dark:border-surface-700"
                  }`}
                >
                  Landscape Paper
                </button>
              </div>

              {/* Custom Paper Inputs */}
              {paperId === "custom" && (
                <div className="p-2.5 rounded-lg bg-surface-50 dark:bg-surface-950 border border-surface-200 dark:border-surface-800 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-surface-600 dark:text-surface-300">
                      Custom Paper Size
                    </span>
                    <div className="flex gap-1">
                      {(["mm", "in"] as const).map((u) => (
                        <button
                          key={u}
                          type="button"
                          onClick={() => setCustomUnit(u)}
                          className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                            customUnit === u
                              ? "bg-brand-600 text-white"
                              : "bg-white dark:bg-surface-800 text-surface-600 dark:text-surface-300"
                          }`}
                        >
                          {u}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <input
                        type="number"
                        step="any"
                        value={customWDraft}
                        onChange={(e) => handleCustomPaperInput("w", e.target.value)}
                        aria-label={`Custom paper width (${customUnit})`}
                        className="w-full px-2 py-1 rounded border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900"
                      />
                      {customWError && <p className="text-[10px] text-red-600 mt-0.5">{customWError}</p>}
                    </div>
                    <div>
                      <input
                        type="number"
                        step="any"
                        value={customHDraft}
                        onChange={(e) => handleCustomPaperInput("h", e.target.value)}
                        aria-label={`Custom paper height (${customUnit})`}
                        className="w-full px-2 py-1 rounded border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900"
                      />
                      {customHError && <p className="text-[10px] text-red-600 mt-0.5">{customHError}</p>}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 4. Mode-Specific Settings: Full Page / Fit to Paper */}
          {printMode === "fit-to-paper" && (
            <div className="space-y-3 pt-2 border-t border-surface-100 dark:border-surface-800 text-xs">
              <div className="flex items-center justify-between">
                <label htmlFor="fit-margin-input" className="font-semibold text-surface-700 dark:text-surface-200">
                  Paper Margin (mm)
                </label>
                <input
                  id="fit-margin-input"
                  type="number"
                  min={0}
                  max={30}
                  value={fitMarginMm}
                  onChange={(e) => setFitMarginMm(Math.max(0, Math.min(30, Number(e.target.value) || 0)))}
                  className="w-20 px-2 py-1 rounded border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800 text-right"
                />
              </div>

              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={extendBackground && fitLayout.canExtendBackground}
                  disabled={!fitLayout.canExtendBackground}
                  onChange={(e) => setExtendBackground(e.target.checked)}
                  data-testid="wedding-extend-bg-checkbox"
                  className="mt-0.5"
                />
                <div>
                  <span className="font-semibold text-surface-800 dark:text-surface-100 block">
                    Extend Background to Paper Edges
                  </span>
                  {!fitLayout.canExtendBackground && fitLayout.backgroundExtensionNote && (
                    <span className="text-[11px] text-amber-600 dark:text-amber-400">
                      {fitLayout.backgroundExtensionNote}
                    </span>
                  )}
                </div>
              </label>

              <div className="p-2.5 rounded-lg bg-surface-50 dark:bg-surface-950 border border-surface-200 dark:border-surface-800 space-y-1 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-surface-500">Proportional Scale:</span>
                  <span className="font-bold text-brand-600 dark:text-brand-400">{fitLayout.scalePercent}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-surface-500">Fitted Invitation Size:</span>
                  <span className="font-semibold">
                    {formatMmDisplay(fitLayout.fittedWidthMm)} × {formatMmDisplay(fitLayout.fittedHeightMm)} mm
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-surface-500">Remaining Whitespace (W / H):</span>
                  <span className="font-semibold">
                    {fitLayout.letterboxHorizontalMm} mm / {fitLayout.letterboxVerticalMm} mm
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* 5. Mode-Specific Settings: Multi-Copy Print Sheet */}
          {printMode === "multi-copy" && (
            <div className="space-y-2.5 pt-2 border-t border-surface-100 dark:border-surface-800 text-xs">
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[11px] font-semibold text-surface-500 block mb-1">Copies</label>
                  <input
                    type="number"
                    min={1}
                    max={200}
                    value={copies}
                    onChange={(e) => setCopies(Math.max(1, Math.min(200, Number(e.target.value) || 1)))}
                    data-testid="wedding-multicopy-copies-input"
                    className="w-full px-2 py-1 rounded border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-surface-500 block mb-1">Margin (mm)</label>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={marginMm}
                    onChange={(e) => setMarginMm(Math.max(0, Math.min(30, Number(e.target.value) || 0)))}
                    className="w-full px-2 py-1 rounded border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-surface-500 block mb-1">Gap (mm)</label>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={spacingMm}
                    onChange={(e) => setSpacingMm(Math.max(0, Math.min(20, Number(e.target.value) || 0)))}
                    className="w-full px-2 py-1 rounded border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800"
                  />
                </div>
              </div>

              {document.pages.length > 1 && (
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-surface-500 block">
                    2-Page Sheet Mode
                  </label>
                  <select
                    value={sheetPageSelection}
                    onChange={(e) =>
                      setSheetPageSelection(e.target.value as "front-only" | "back-only" | "both-duplex")
                    }
                    className="w-full px-2 py-1.5 rounded border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800"
                  >
                    <option value="front-only">Main Invitation Only</option>
                    <option value="back-only">Ceremony Details Only</option>
                    <option value="both-duplex">Both Sides (Duplex Aligned)</option>
                  </select>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rotateCard}
                    onChange={(e) => setRotateCard(e.target.checked)}
                  />
                  <RotateCw className="w-3.5 h-3.5 text-surface-500" />
                  <span>Rotate 90°</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={cutGuidesEnabled}
                    onChange={(e) => setCutGuidesEnabled(e.target.checked)}
                  />
                  <span>Cut Marks</span>
                </label>
              </div>

              <div className="p-2.5 rounded-lg bg-surface-50 dark:bg-surface-950 border border-surface-200 dark:border-surface-800 space-y-1 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-surface-500">Invitation Size (1:1):</span>
                  <span className="font-semibold">
                    {formatMmDisplay(designOriented.widthMm)} × {formatMmDisplay(designOriented.heightMm)} mm
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-surface-500">Copies per Sheet:</span>
                  <span className="font-bold text-brand-600 dark:text-brand-400">
                    {multiCopyLayout.capacityPerSheet} ({multiCopyLayout.columns} × {multiCopyLayout.rows})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-surface-500">Total Sheets Required:</span>
                  <span className="font-semibold">{multiCopyLayout.totalSheetsRequired}</span>
                </div>
              </div>
            </div>
          )}

          {/* Hardware Borderless Notice */}
          <div className="p-2.5 rounded-lg bg-surface-50 dark:bg-surface-950 border border-surface-200 dark:border-surface-800 flex items-start gap-2 text-[11px] text-surface-500 dark:text-surface-400">
            <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-brand-500" />
            <span>
              Physical borderless printing depends on your printer hardware and driver settings.
            </span>
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="px-5 py-3 border-t border-surface-200 dark:border-surface-800 bg-surface-50 dark:bg-surface-950 flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-surface-500 dark:text-surface-400">
          {exportProgress || "Client-side 300 DPI export • Zero server uploads"}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isExporting}
            className="px-3.5 py-2 rounded-lg text-xs font-semibold text-surface-600 dark:text-surface-300 hover:bg-surface-200/70 dark:hover:bg-surface-800"
          >
            Close
          </button>
          <button
            type="button"
            disabled={!canDownload || isExporting}
            onClick={handleDownloadPng}
            data-testid="wedding-print-download-png-btn"
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold shadow-xs disabled:opacity-40 ${TOOLBAR_ACTION_COLORS.downloadExport} ${STUDIO_FOCUS_RING}`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>{totalPreviewPages > 1 ? "Download PNG ZIP" : "Download PNG"}</span>
          </button>
          <button
            type="button"
            disabled={!canDownload || isExporting}
            onClick={handleDownloadPdf}
            data-testid="wedding-print-download-pdf-btn"
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold shadow-xs disabled:opacity-40 ${TOOLBAR_ACTION_COLORS.printSheet} ${STUDIO_FOCUS_RING}`}
          >
            {isExporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
            <span>
              {printMode === "original-size"
                ? "Download PDF (Original Size)"
                : printMode === "fit-to-paper"
                ? "Download Full-Page PDF"
                : "Download Print Sheet PDF"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
