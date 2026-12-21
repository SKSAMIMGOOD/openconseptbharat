"use client";

import React, { useState, useMemo, useRef } from "react";
import {
  X,
  Download,
  FileText,
  FileArchive,
  Image as ImageIcon,
  Layers,
  AlertTriangle,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import type { DesignDocument } from "@/types/design-studio";
import type {
  BulkDataset,
  BulkExportDpi,
  BulkExportMode,
  BulkExportOptions,
  BulkExportProgress,
  BulkExportSides,
  BulkFilenamePattern,
  BulkPrintConfig,
  BulkPrintLayoutResult,
  BulkRecordOverride,
  BulkValidationSummary,
  BulkZipFolderMode,
  FieldBindingMap,
  PhotoAssetEntry,
  PhotoMatchAssignment,
} from "@/types/bulk-id-card";
import {
  executeBulkExport,
  triggerBulkBlobDownload,
  validateBulkExportRequest,
} from "@/lib/bulk-id-card/bulk-export-manager";

export interface BulkExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  masterDoc: DesignDocument;
  dataset: BulkDataset;
  bindings: FieldBindingMap;
  photos: Record<string, PhotoAssetEntry>;
  photoAssignments: Record<string, PhotoMatchAssignment>;
  recordOverrides: Record<string, BulkRecordOverride>;
  validationSummary: BulkValidationSummary;
  layout: BulkPrintLayoutResult;
  printConfig: BulkPrintConfig;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const BulkExportModal: React.FC<BulkExportModalProps> = ({
  isOpen,
  onClose,
  masterDoc,
  dataset,
  bindings,
  photos,
  photoAssignments,
  recordOverrides,
  validationSummary,
  layout,
  printConfig,
}) => {
  const abortRef = useRef<AbortController | null>(null);

  const hasBackPage = masterDoc.pages.length > 1;
  const allEligibleIds = validationSummary.eligibleRecordIds;

  const [mode, setMode] = useState<BulkExportMode>("print-ready-pdf");
  const [dpi, setDpi] = useState<BulkExportDpi>(300);
  const [sides, setSides] = useState<BulkExportSides>(
    hasBackPage ? "both" : "front-only"
  );
  const [useBatchRange, setUseBatchRange] = useState(false);
  const [rangeStart, setRangeStart] = useState(1);
  const [rangeEnd, setRangeEnd] = useState(allEligibleIds.length);

  const [archiveBaseName, setArchiveBaseName] = useState(
    masterDoc.metadata.title || "bulk-id-cards"
  );
  const [filenamePattern, setFilenamePattern] =
    useState<BulkFilenamePattern>("sequential");
  const [primaryColId, setPrimaryColId] = useState(dataset.columns[0]?.id || "");
  const [secondaryColId, setSecondaryColId] = useState(
    dataset.columns[1]?.id || dataset.columns[0]?.id || ""
  );
  const [customPrefix, setCustomPrefix] = useState("IDCard");
  const [folderMode, setFolderMode] = useState<BulkZipFolderMode>("flat");

  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState<BulkExportProgress | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [lastSuccessMsg, setLastSuccessMsg] = useState<string | null>(null);

  const selectedRecordIds = useMemo(() => {
    if (!useBatchRange) return allEligibleIds;
    const s = Math.max(1, Math.min(allEligibleIds.length, rangeStart));
    const e = Math.max(s, Math.min(allEligibleIds.length, rangeEnd));
    return allEligibleIds.slice(s - 1, e);
  }, [allEligibleIds, useBatchRange, rangeStart, rangeEnd]);

  const options: BulkExportOptions = useMemo(
    () => ({
      mode,
      dpi,
      sides,
      recordIds: selectedRecordIds,
      archiveBaseName,
      filenamePattern,
      primaryNameColumnId: primaryColId || undefined,
      secondaryNameColumnId: secondaryColId || undefined,
      customPrefix,
      folderMode,
    }),
    [
      mode,
      dpi,
      sides,
      selectedRecordIds,
      archiveBaseName,
      filenamePattern,
      primaryColId,
      secondaryColId,
      customPrefix,
      folderMode,
    ]
  );

  const validation = useMemo(
    () => validateBulkExportRequest(masterDoc, options, layout),
    [masterDoc, options, layout]
  );

  if (!isOpen) return null;

  const isZipMode = mode === "individual-png-zip" || mode === "individual-pdf-zip";
  const isIndividualMode = mode !== "print-ready-pdf";

  const handleStartExport = async () => {
    if (!validation.valid || isExporting) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setIsExporting(true);
    setExportError(null);
    setLastSuccessMsg(null);

    try {
      const result = await executeBulkExport({
        masterDoc,
        dataset,
        bindings,
        photos,
        photoAssignments,
        recordOverrides,
        options,
        layout,
        printConfig,
        signal: controller.signal,
        onProgress: (p) => setProgress(p),
      });

      if (!controller.signal.aborted) {
        triggerBulkBlobDownload(result.blob, result.fileName);
        setLastSuccessMsg(
          `Download initiated: ${result.fileName} (${formatBytes(result.sizeBytes)}, ${result.pageCount} page/image(s)).`
        );
      }
    } catch (err) {
      if (controller.signal.aborted) {
        setExportError("Export was cancelled.");
      } else {
        setExportError(
          err instanceof Error ? err.message : "Export failed unexpectedly."
        );
      }
    } finally {
      setIsExporting(false);
      abortRef.current = null;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-surface-950/70 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      data-testid="bulk-export-modal"
    >
      <div className="bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-2xl max-w-3xl w-full shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-surface-200 dark:border-surface-800 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-surface-900 dark:text-white flex items-center gap-2">
              <Download className="w-4 h-4 text-brand-600" />
              <span>Export &amp; Download Bulk ID Cards</span>
            </h3>
            <p className="text-xs text-surface-500 dark:text-surface-400">
              100% browser-side generation • Full Unicode (English, Hindi, Bengali) support
            </p>
          </div>
          <button
            type="button"
            disabled={isExporting}
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800 disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto flex flex-col gap-5 text-xs">
          {/* 4 Export Modes */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-surface-500 mb-2">
              Select Export Mode
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(
                [
                  {
                    id: "print-ready-pdf",
                    title: "Print-Ready Multi-Card PDF",
                    desc: "Uses your N-up A4/4×6 layout, cut marks & copies/person.",
                    icon: FileText,
                  },
                  {
                    id: "individual-png-zip",
                    title: "Individual PNG Cards (ZIP)",
                    desc: "High-res PNG per card side at exact card size (1 set/person).",
                    icon: ImageIcon,
                  },
                  {
                    id: "individual-pdf-zip",
                    title: "Individual PDF Cards (ZIP)",
                    desc: "One standalone PDF per person at exact card dimensions.",
                    icon: FileArchive,
                  },
                  {
                    id: "combined-cards-pdf",
                    title: "Combined Individual Cards PDF",
                    desc: "Single PDF with 1 card side per page in record order.",
                    icon: Layers,
                  },
                ] as const
              ).map((m) => {
                const Icon = m.icon;
                const active = mode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    disabled={isExporting}
                    onClick={() => setMode(m.id)}
                    className={`text-left p-3 rounded-xl border transition-all flex items-start gap-2.5 ${
                      active
                        ? "border-brand-500 bg-brand-50/70 dark:bg-brand-950/30 ring-1 ring-brand-500"
                        : "border-surface-200 dark:border-surface-800 hover:bg-surface-50 dark:hover:bg-surface-800/40"
                    }`}
                    data-testid={`export-mode-${m.id}`}
                  >
                    <Icon className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold text-surface-900 dark:text-white">
                        {m.title}
                      </div>
                      <div className="text-[11px] text-surface-500 dark:text-surface-400 mt-0.5">
                        {m.desc}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* DPI & Card Sides */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-surface-500 mb-1.5">
                Rendering Resolution
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {([150, 300, 600] as BulkExportDpi[]).map((d) => (
                  <button
                    key={d}
                    type="button"
                    disabled={isExporting}
                    onClick={() => setDpi(d)}
                    className={`py-1.5 rounded-lg border font-semibold ${
                      dpi === d
                        ? "bg-brand-600 border-brand-600 text-white"
                        : "border-surface-200 dark:border-surface-700"
                    }`}
                  >
                    {d} DPI
                  </button>
                ))}
              </div>
            </div>

            {isIndividualMode && (
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-surface-500 mb-1.5">
                  Card Sides
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: "front-only", label: "Front", disabled: false },
                      { id: "back-only", label: "Back", disabled: !hasBackPage },
                      { id: "both", label: "Both", disabled: !hasBackPage },
                    ] as const
                  ).map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      disabled={isExporting || s.disabled}
                      onClick={() => setSides(s.id)}
                      className={`py-1.5 rounded-lg border font-semibold disabled:opacity-40 ${
                        sides === s.id
                          ? "bg-brand-600 border-brand-600 text-white"
                          : "border-surface-200 dark:border-surface-700"
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Batch Subset Selection (for Individual Modes) */}
          {isIndividualMode && allEligibleIds.length > 1 && (
            <div className="p-3 rounded-xl bg-surface-50 dark:bg-surface-800/50 border border-surface-200 dark:border-surface-800 flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 font-semibold">
                <input
                  type="checkbox"
                  disabled={isExporting}
                  checked={useBatchRange}
                  onChange={(e) => setUseBatchRange(e.target.checked)}
                />
                <span>Export specific range of eligible records</span>
              </label>
              {useBatchRange && (
                <div className="flex items-center gap-2">
                  <span>From</span>
                  <input
                    type="number"
                    min={1}
                    max={allEligibleIds.length}
                    value={rangeStart}
                    onChange={(e) => setRangeStart(parseInt(e.target.value, 10) || 1)}
                    className="w-16 px-2 py-1 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900"
                  />
                  <span>to</span>
                  <input
                    type="number"
                    min={1}
                    max={allEligibleIds.length}
                    value={rangeEnd}
                    onChange={(e) =>
                      setRangeEnd(parseInt(e.target.value, 10) || allEligibleIds.length)
                    }
                    className="w-16 px-2 py-1 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900"
                  />
                </div>
              )}
            </div>
          )}

          {/* Filename & Folder Options */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-surface-500 mb-1">
                Output Base Filename
              </label>
              <input
                type="text"
                disabled={isExporting}
                value={archiveBaseName}
                onChange={(e) => setArchiveBaseName(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-800"
              />
            </div>

            {isZipMode && (
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-surface-500 mb-1">
                  ZIP Folder Structure
                </label>
                <select
                  disabled={isExporting}
                  value={folderMode}
                  onChange={(e) => setFolderMode(e.target.value as BulkZipFolderMode)}
                  className="w-full px-3 py-1.5 rounded-lg border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-800"
                >
                  <option value="flat">Flat (all files in root)</option>
                  <option value="per-record-folder">Folder per person</option>
                </select>
              </div>
            )}
          </div>

          {isZipMode && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded-xl bg-surface-50 dark:bg-surface-800/50 border border-surface-200 dark:border-surface-800">
              <div>
                <label className="block text-[11px] font-semibold text-surface-500 mb-1">
                  Individual Filename Pattern
                </label>
                <select
                  disabled={isExporting}
                  value={filenamePattern}
                  onChange={(e) =>
                    setFilenamePattern(e.target.value as BulkFilenamePattern)
                  }
                  className="w-full px-2 py-1.5 rounded border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900"
                >
                  <option value="sequential">Sequential (001_Card)</option>
                  <option value="column">Single Field</option>
                  <option value="id-and-name">Two Fields (ID + Name)</option>
                  <option value="custom-prefix-sequential">Custom Prefix + #</option>
                </select>
              </div>

              {(filenamePattern === "column" || filenamePattern === "id-and-name") && (
                <div>
                  <label className="block text-[11px] font-semibold text-surface-500 mb-1">
                    Primary Column
                  </label>
                  <select
                    disabled={isExporting}
                    value={primaryColId}
                    onChange={(e) => setPrimaryColId(e.target.value)}
                    className="w-full px-2 py-1.5 rounded border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900"
                  >
                    {dataset.columns.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.displayLabel}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {filenamePattern === "id-and-name" && (
                <div>
                  <label className="block text-[11px] font-semibold text-surface-500 mb-1">
                    Secondary Column
                  </label>
                  <select
                    disabled={isExporting}
                    value={secondaryColId}
                    onChange={(e) => setSecondaryColId(e.target.value)}
                    className="w-full px-2 py-1.5 rounded border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900"
                  >
                    {dataset.columns.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.displayLabel}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {filenamePattern === "custom-prefix-sequential" && (
                <div>
                  <label className="block text-[11px] font-semibold text-surface-500 mb-1">
                    Prefix
                  </label>
                  <input
                    type="text"
                    disabled={isExporting}
                    value={customPrefix}
                    onChange={(e) => setCustomPrefix(e.target.value)}
                    className="w-full px-2 py-1.5 rounded border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900"
                  />
                </div>
              )}
            </div>
          )}

          {/* Export Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-2.5 rounded-lg bg-surface-50 dark:bg-surface-800/60">
              <div className="text-[10px] text-surface-500">Included / Excluded</div>
              <div className="font-bold">
                {options.recordIds.length} / {validationSummary.excludedRecords}
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-surface-50 dark:bg-surface-800/60">
              <div className="text-[10px] text-surface-500">Output Files</div>
              <div className="font-bold">{validation.expectedFileCount}</div>
            </div>
            <div className="p-2.5 rounded-lg bg-surface-50 dark:bg-surface-800/60">
              <div className="text-[10px] text-surface-500">Total Pages / Images</div>
              <div className="font-bold">{validation.expectedPageCount}</div>
            </div>
            <div className="p-2.5 rounded-lg bg-surface-50 dark:bg-surface-800/60">
              <div className="text-[10px] text-surface-500">Card Pixels ({dpi} DPI)</div>
              <div className="font-bold">
                {validation.cardPixelWidth}×{validation.cardPixelHeight}
              </div>
            </div>
          </div>

          {/* Errors / Warnings */}
          {validation.errors.length > 0 && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 space-y-1">
              {validation.errors.map((e, i) => (
                <div key={i} className="flex items-start gap-1.5">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{e}</span>
                </div>
              ))}
            </div>
          )}

          {validation.warnings.length > 0 && (
            <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 space-y-1">
              {validation.warnings.map((w, i) => (
                <div key={i} className="flex items-start gap-1.5">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          {/* Progress Bar */}
          {isExporting && progress && (
            <div className="p-3 rounded-xl bg-brand-50/70 dark:bg-brand-950/30 border border-brand-200 dark:border-brand-800 flex flex-col gap-2">
              <div className="flex items-center justify-between font-semibold text-brand-900 dark:text-brand-100">
                <span className="flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-brand-600" />
                  <span>{progress.message}</span>
                </span>
                <span>
                  {progress.completedCount}/{progress.totalCount} ({progress.percent}%)
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-brand-100 dark:bg-brand-900 overflow-hidden">
                <div
                  className="h-full bg-brand-600 transition-all"
                  style={{ width: `${progress.percent}%` }}
                />
              </div>
            </div>
          )}

          {exportError && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300">
              {exportError}
            </div>
          )}

          {lastSuccessMsg && (
            <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{lastSuccessMsg}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-surface-200 dark:border-surface-800 flex items-center justify-end gap-2">
          {isExporting ? (
            <button
              type="button"
              onClick={() => abortRef.current?.abort()}
              className="px-4 py-2 rounded-lg border border-red-300 text-red-600 font-semibold text-xs hover:bg-red-50"
              data-testid="cancel-export-btn"
            >
              Cancel Export
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg border border-surface-200 dark:border-surface-700 text-xs font-semibold"
              >
                Close
              </button>
              <button
                type="button"
                disabled={!validation.valid}
                onClick={handleStartExport}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-xs font-semibold shadow-xs"
                data-testid="start-bulk-export-btn"
              >
                <Download className="w-4 h-4" />
                <span>Generate &amp; Download</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default BulkExportModal;
