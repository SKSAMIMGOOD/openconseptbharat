"use client";

import React, { useMemo, useState } from "react";
import {
  Archive,
  FileText,
  CheckSquare,
  Square,
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  AlertTriangle,
  X,
  Loader2,
  FolderArchive,
  LayoutGrid,
  File,
  LayoutTemplate,
  Move,
  Maximize2,
  Rows,
  Columns,
} from "lucide-react";
import {
  MARGIN_PRESET_VALUES,
  BORDER_COLOR_PRESETS,
  BORDER_THICKNESS_PRESETS,
  type BorderColorPreset,
  type BorderStyle,
  type BorderThicknessPreset,
  type PaperDimensionUnit,
  type PrintMarginPreset,
  type PrintMargins,
} from "@/types/document-studio";
import {
  PRINT_STUDIO_ARRANGEMENTS,
  PRINT_PAPER_SIZE_OPTIONS,
  PRINT_ORIENTATION_OPTIONS,
  PRINT_MARGIN_PRESET_OPTIONS,
  PRINT_ALIGNMENT_OPTIONS,
  PRINT_SCALE_OPTIONS,
  sanitizeMarginValue,
  sanitizeScalePercentage,
} from "@/lib/document/document-print-studio";
import type {
  BulkA4LayoutResult,
  BulkA4PdfSettings,
  BulkA4PdfSettingsUpdate,
  BulkCardFileItem,
  BulkExportJobState,
  BulkExportSideMode,
  BulkExportSkippedEntry,
  BulkExportValidationSummary,
} from "@/types/bulk-card-crop";
import {
  BulkCombinedPdfPreview,
  formatBulkPaperSizeLabel,
  type BulkPreviewPayload,
} from "./BulkCombinedPdfPreview";
import { Button } from "@/components/common/Button";
import { cn } from "@/lib/utils/cn";

export interface BulkExportPanelProps {
  zipSideMode: BulkExportSideMode;
  a4Settings: BulkA4PdfSettings;
  exportJob: BulkExportJobState;
  zipValidation: BulkExportValidationSummary;
  a4Validation: BulkExportValidationSummary;
  a4LayoutPreview: BulkA4LayoutResult | null;
  combinedPdfPreview: BulkPreviewPayload | null;
  individualPdfPreview: BulkPreviewPayload | null;
  previewMode: "combined" | "individual";
  previewDocuments: ReadonlyArray<BulkCardFileItem>;
  selectedPreviewItemId: string | null;
  isBatchRunning: boolean;
  onChangeZipSideMode: (mode: BulkExportSideMode) => void;
  onUpdateA4Settings: (updates: BulkA4PdfSettingsUpdate) => void;
  onChangePreviewMode: (mode: "combined" | "individual") => void;
  onSelectPreviewItem: (itemId: string) => void;
  onSelectAllCompleted: () => void;
  onDeselectAll: () => void;
  onDownloadAllZip: () => void;
  onCreateCombinedA4Pdf: () => void;
  onClearExportStatus: () => void;
}

export const BulkExportPanel: React.FC<BulkExportPanelProps> = ({
  zipSideMode,
  a4Settings,
  exportJob,
  zipValidation,
  a4Validation,
  a4LayoutPreview,
  combinedPdfPreview,
  individualPdfPreview,
  previewMode,
  previewDocuments,
  selectedPreviewItemId,
  isBatchRunning,
  onChangeZipSideMode,
  onUpdateA4Settings,
  onChangePreviewMode,
  onSelectPreviewItem,
  onSelectAllCompleted,
  onDeselectAll,
  onDownloadAllZip,
  onCreateCombinedA4Pdf,
  onClearExportStatus,
}) => {
  const [showSkippedDetails, setShowSkippedDetails] = useState(false);

  const isExporting =
    exportJob.isExportingZip || exportJob.isExportingA4Pdf;
  const isBusy =
    isExporting ||
    isBatchRunning ||
    exportJob.activeIndividualDownloadKey !== null;

  const skippedEntries: BulkExportSkippedEntry[] = useMemo(() => {
    const map = new Map<string, BulkExportSkippedEntry>();
    for (const entry of zipValidation.skippedEntries) {
      map.set(`${entry.itemId}:${entry.reason}`, entry);
    }
    for (const entry of a4Validation.skippedEntries) {
      map.set(`${entry.itemId}:${entry.reason}`, entry);
    }
    if (a4LayoutPreview?.skippedCards) {
      for (const entry of a4LayoutPreview.skippedCards) {
        map.set(`${entry.itemId}:${entry.reason}`, entry);
      }
    }
    return Array.from(map.values());
  }, [zipValidation.skippedEntries, a4Validation.skippedEntries, a4LayoutPreview]);

  const scaledToFitCount = useMemo(() => {
    if (!a4LayoutPreview) return 0;
    return a4LayoutPreview.placements.filter((p) => p.wasScaledToFit).length;
  }, [a4LayoutPreview]);

  const handleMarginPresetChange = (preset: PrintMarginPreset) => {
    if (preset === "custom") {
      onUpdateA4Settings({ marginPreset: "custom" });
      return;
    }
    onUpdateA4Settings({
      marginPreset: preset,
      margins: { ...MARGIN_PRESET_VALUES[preset] },
    });
  };

  const handleMarginNumberChange = (
    field: keyof PrintMargins,
    rawValue: string
  ) => {
    const parsed = Number.parseFloat(rawValue);
    const safeVal = Number.isFinite(parsed)
      ? sanitizeMarginValue(parsed, 200)
      : 0;
    onUpdateA4Settings({
      marginPreset: "custom",
      margins: {
        [field]: safeVal,
      },
    });
  };

  const handleCustomPaperDimensionChange = (
    field: "width" | "height",
    rawValue: string
  ) => {
    const parsed = Number.parseFloat(rawValue);
    const safeVal = Number.isFinite(parsed) ? parsed : 0;
    onUpdateA4Settings({
      paperSize: "custom",
      customPaper: {
        [field]: safeVal,
      },
    });
  };

  const handleCustomPaperUnitChange = (unit: PaperDimensionUnit) => {
    if (unit === a4Settings.customPaper.unit) return;
    const currentW = a4Settings.customPaper.width;
    const currentH = a4Settings.customPaper.height;
    if (unit === "inch") {
      onUpdateA4Settings({
        customPaper: {
          unit: "inch",
          width: Number((currentW / 25.4).toFixed(2)),
          height: Number((currentH / 25.4).toFixed(2)),
        },
      });
    } else {
      onUpdateA4Settings({
        customPaper: {
          unit: "mm",
          width: Number((currentW * 25.4).toFixed(2)),
          height: Number((currentH * 25.4).toFixed(2)),
        },
      });
    }
  };

  const handleCustomPositionChange = (
    axis: "xMm" | "yMm",
    rawValue: string
  ) => {
    const parsed = Number.parseFloat(rawValue);
    const safeVal = Number.isFinite(parsed) ? parsed : 0;
    onUpdateA4Settings({
      alignment: "custom",
      customPosition: {
        [axis]: safeVal,
      },
    });
  };

  const handleSpacingChange = (rawValue: string) => {
    const parsed = Number.parseFloat(rawValue);
    const clamped = Number.isFinite(parsed)
      ? Math.max(0, Math.min(30, parsed))
      : 0;
    onUpdateA4Settings({ spacingMm: clamped });
  };

  const handleBorderColorPreset = (preset: BorderColorPreset) => {
    if (preset === "custom") {
      onUpdateA4Settings({
        border: { colorPreset: "custom" },
      });
      return;
    }
    onUpdateA4Settings({
      border: {
        colorPreset: preset,
        color: BORDER_COLOR_PRESETS[preset],
      },
    });
  };

  const handleBorderThicknessPreset = (preset: BorderThicknessPreset) => {
    if (preset === "custom") {
      onUpdateA4Settings({
        border: { thicknessPreset: "custom" },
      });
      return;
    }
    onUpdateA4Settings({
      border: {
        thicknessPreset: preset,
        thicknessMm: BORDER_THICKNESS_PRESETS[preset],
      },
    });
  };

  return (
    <section
      aria-label="Bulk Export Options"
      className="bg-white dark:bg-surface-800/90 rounded-2xl border border-surface-200 dark:border-surface-700/80 shadow-subtle p-4 sm:p-5 space-y-4"
    >
      {/* Top Bar: Export Selection & Counts */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-surface-200/80 dark:border-surface-700/70">
        <div>
          <h2 className="text-base font-bold text-surface-900 dark:text-surface-100 flex items-center gap-2">
            <Archive className="w-4.5 h-4.5 text-brand-600 dark:text-brand-400" />
            <span>Bulk Export &amp; Print Packaging</span>
          </h2>
          <p className="text-xs text-surface-500 dark:text-surface-400 mt-0.5">
            {zipValidation.selectedFilesCount} of{" "}
            {zipValidation.eligibleFilesCount} completed file
            {zipValidation.eligibleFilesCount === 1 ? "" : "s"} selected for
            batch export (all processing runs locally in your browser)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={
              isBusy ||
              zipValidation.eligibleFilesCount === 0 ||
              zipValidation.selectedFilesCount ===
                zipValidation.eligibleFilesCount
            }
            onClick={onSelectAllCompleted}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-900 text-surface-700 dark:text-surface-200 hover:bg-surface-100 dark:hover:bg-surface-700 disabled:opacity-45 transition-colors"
          >
            <CheckSquare className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
            <span>Select All Completed</span>
          </button>
          <button
            type="button"
            disabled={isBusy || zipValidation.selectedFilesCount === 0}
            onClick={onDeselectAll}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-900 text-surface-700 dark:text-surface-200 hover:bg-surface-100 dark:hover:bg-surface-700 disabled:opacity-45 transition-colors"
          >
            <Square className="w-3.5 h-3.5" />
            <span>Deselect All</span>
          </button>
        </div>
      </div>

      {/* Export Job Progress Bar */}
      {isExporting && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border border-brand-200 dark:border-brand-800/70 bg-brand-50/70 dark:bg-brand-950/30 p-3 space-y-2"
        >
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-brand-800 dark:text-brand-200">
            <span className="flex items-center gap-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>
                {exportJob.progressMessage || "Generating export package..."}
              </span>
            </span>
            <span className="font-mono">
              {Math.min(100, Math.max(0, Math.round(exportJob.progressPercentage)))}%
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-brand-200/70 dark:bg-brand-900/60 overflow-hidden">
            <div
              className="h-full bg-brand-600 dark:bg-brand-400 transition-all duration-200"
              style={{
                width: `${Math.min(
                  100,
                  Math.max(4, Math.round(exportJob.progressPercentage))
                )}%`,
              }}
            />
          </div>
        </div>
      )}

      {/* Export Error / Success Feedback */}
      {exportJob.error && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-xl border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/30 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{exportJob.error}</span>
          </div>
          <button
            type="button"
            onClick={onClearExportStatus}
            aria-label="Dismiss export error"
            className="p-0.5 rounded hover:bg-red-100 dark:hover:bg-red-900/40"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {exportJob.successMessage && !isExporting && (
        <div
          role="status"
          className="flex items-start justify-between gap-3 rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/30 px-3.5 py-2.5 text-xs text-emerald-800 dark:text-emerald-200"
        >
          <div className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-medium">{exportJob.successMessage}</p>
              {exportJob.lastSkippedReport.length > 0 && (
                <p className="text-[11px] text-emerald-700 dark:text-emerald-300">
                  Note: {exportJob.lastSkippedReport.length} file
                  {exportJob.lastSkippedReport.length === 1 ? " was" : "s were"}{" "}
                  excluded from that export (see skipped list below).
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClearExportStatus}
            aria-label="Dismiss export message"
            className="p-0.5 rounded hover:bg-emerald-100 dark:hover:bg-emerald-900/40"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Two Export Workflows: Download All ZIP + Combined PDF */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* 1. Download All ZIP Card */}
        <div className="lg:col-span-5 rounded-xl border border-surface-200 dark:border-surface-700 bg-surface-50/70 dark:bg-surface-900/40 p-4 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-brand-50 dark:bg-brand-950/60 border border-brand-200/80 dark:border-brand-800/60 text-brand-600 dark:text-brand-400 flex items-center justify-center shrink-0">
                  <FolderArchive className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-surface-900 dark:text-surface-100">
                    Download All ZIP
                  </h3>
                  <p className="text-[11px] text-surface-500 dark:text-surface-400">
                    Organized into <code className="font-mono">Images/</code> and{" "}
                    <code className="font-mono">PDFs/</code> folders
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-full bg-white dark:bg-surface-800 border border-surface-200 dark:border-surface-700 text-surface-700 dark:text-surface-300">
                {zipValidation.exportableCardCount} card
                {zipValidation.exportableCardCount === 1 ? "" : "s"}
              </span>
            </div>

            {/* Side Mode Selector */}
            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-surface-500 dark:text-surface-400">
                Included Sides
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: "front-and-back", label: "Front + Back" },
                    { id: "front-only", label: "Front Only" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={isBusy}
                    onClick={() => onChangeZipSideMode(opt.id)}
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors",
                      zipSideMode === opt.id
                        ? "bg-brand-600 text-white border-brand-600"
                        : "bg-white dark:bg-surface-800 text-surface-700 dark:text-surface-200 border-surface-200 dark:border-surface-700 hover:bg-surface-100 dark:hover:bg-surface-700"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* ZIP Breakdown Summary */}
            <div className="rounded-lg bg-white dark:bg-surface-800/80 border border-surface-200/80 dark:border-surface-700 px-3 py-2 text-xs text-surface-600 dark:text-surface-300 space-y-1">
              <div className="flex items-center justify-between">
                <span>PDFs in archive (1 / doc)</span>
                <span className="font-mono font-semibold text-surface-900 dark:text-surface-100">
                  {zipValidation.selectedFilesCount} ({formatBulkPaperSizeLabel(a4Settings.paperSize)})
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Images in archive</span>
                <span className="font-mono font-semibold text-surface-900 dark:text-surface-100">
                  {zipValidation.frontCardCount} Front /{" "}
                  {zipValidation.backCardCount} Back
                </span>
              </div>
              <p className="text-[10px] text-surface-500 dark:text-surface-400">
                ZIP PDFs use the shared Page Settings below (1 PDF per document).
              </p>
              {zipValidation.missingBackCount > 0 && (
                <p className="text-[11px] text-amber-700 dark:text-amber-300 pt-0.5">
                  {zipValidation.missingBackCount} page
                  {zipValidation.missingBackCount === 1 ? " has" : "s have"} no
                  Back crop — Front only will be packaged without failing.
                </p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Button
              type="button"
              variant="primary"
              size="md"
              className="w-full"
              isLoading={exportJob.isExportingZip}
              disabled={!zipValidation.canExport || isBusy}
              onClick={onDownloadAllZip}
            >
              <Archive className="w-4 h-4 mr-2" />
              <span>Download All ZIP</span>
            </Button>

            {!zipValidation.canExport && zipValidation.disabledReason && (
              <p className="text-[11px] text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>{zipValidation.disabledReason}</span>
              </p>
            )}
          </div>
        </div>

        {/* 2. Combined PDF Card (with Document Studio Page Settings & Live Layout Preview) */}
        <div className="lg:col-span-7 rounded-xl border border-surface-200 dark:border-surface-700 bg-surface-50/70 dark:bg-surface-900/40 p-4 flex flex-col justify-between gap-4">
          <div className="space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-brand-50 dark:bg-brand-950/60 border border-brand-200/80 dark:border-brand-800/60 text-brand-600 dark:text-brand-400 flex items-center justify-center shrink-0">
                  <LayoutGrid className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-surface-900 dark:text-surface-100">
                    Shared Page Settings &amp; Combined PDF
                  </h3>
                  <p className="text-[11px] text-surface-500 dark:text-surface-400">
                    Applies to both ZIP PDFs and Combined PDF export
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-full bg-white dark:bg-surface-800 border border-surface-200 dark:border-surface-700 text-surface-700 dark:text-surface-300">
                {combinedPdfPreview
                  ? `${combinedPdfPreview.layout.pageCount} ${formatBulkPaperSizeLabel(a4Settings.paperSize)} page${
                      combinedPdfPreview.layout.pageCount === 1 ? "" : "s"
                    }`
                  : "0 pages"}
              </span>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-3.5 items-start">
              {/* Left Column: Page Layout Controls */}
              <div className="xl:col-span-7 space-y-3">
                {/* A. Paper Size & Orientation */}
                <div className="rounded-lg bg-white dark:bg-surface-800/80 border border-surface-200 dark:border-surface-700 p-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-surface-600 dark:text-surface-300 flex items-center gap-1.5">
                      <File className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
                      <span>Paper Size &amp; Orientation</span>
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {PRINT_PAPER_SIZE_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={isBusy}
                        title={opt.description}
                        onClick={() => onUpdateA4Settings({ paperSize: opt.id })}
                        className={cn(
                          "px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors",
                          a4Settings.paperSize === opt.id
                            ? "bg-brand-600 text-white border-brand-600"
                            : "bg-surface-50 dark:bg-surface-900 text-surface-700 dark:text-surface-200 border-surface-200 dark:border-surface-700 hover:bg-surface-100 dark:hover:bg-surface-700"
                        )}
                      >
                        {opt.shortLabel}
                      </button>
                    ))}
                  </div>

                  {a4Settings.paperSize === "custom" && (
                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-surface-200/70 dark:border-surface-700/60">
                      <label className="block space-y-1">
                        <span className="block text-[10px] font-semibold text-surface-500 dark:text-surface-400">
                          Width
                        </span>
                        <input
                          type="number"
                          min={1}
                          step={a4Settings.customPaper.unit === "inch" ? 0.1 : 1}
                          disabled={isBusy}
                          value={a4Settings.customPaper.width}
                          onChange={(e) =>
                            handleCustomPaperDimensionChange(
                              "width",
                              e.target.value
                            )
                          }
                          className="w-full rounded border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-900 px-2 py-1 text-xs font-mono text-surface-800 dark:text-surface-100"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="block text-[10px] font-semibold text-surface-500 dark:text-surface-400">
                          Height
                        </span>
                        <input
                          type="number"
                          min={1}
                          step={a4Settings.customPaper.unit === "inch" ? 0.1 : 1}
                          disabled={isBusy}
                          value={a4Settings.customPaper.height}
                          onChange={(e) =>
                            handleCustomPaperDimensionChange(
                              "height",
                              e.target.value
                            )
                          }
                          className="w-full rounded border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-900 px-2 py-1 text-xs font-mono text-surface-800 dark:text-surface-100"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="block text-[10px] font-semibold text-surface-500 dark:text-surface-400">
                          Unit
                        </span>
                        <select
                          disabled={isBusy}
                          value={a4Settings.customPaper.unit}
                          onChange={(e) =>
                            handleCustomPaperUnitChange(
                              e.target.value as PaperDimensionUnit
                            )
                          }
                          className="w-full rounded border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-900 px-2 py-1 text-xs font-semibold text-surface-800 dark:text-surface-100"
                        >
                          <option value="mm">mm</option>
                          <option value="inch">inches</option>
                        </select>
                      </label>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2 pt-1.5 border-t border-surface-200/60 dark:border-surface-700/50">
                    <div className="space-y-1">
                      <span className="block text-[10px] font-semibold uppercase tracking-wider text-surface-500 dark:text-surface-400">
                        Orientation
                      </span>
                      <div className="grid grid-cols-2 gap-1">
                        {PRINT_ORIENTATION_OPTIONS.map((ori) => (
                          <button
                            key={ori.id}
                            type="button"
                            disabled={isBusy}
                            title={ori.description}
                            onClick={() =>
                              onUpdateA4Settings({ orientation: ori.id })
                            }
                            className={cn(
                              "px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors",
                              a4Settings.orientation === ori.id
                                ? "bg-brand-600 text-white border-brand-600"
                                : "bg-surface-50 dark:bg-surface-900 text-surface-700 dark:text-surface-200 border-surface-200 dark:border-surface-700 hover:bg-surface-100 dark:hover:bg-surface-700"
                            )}
                          >
                            {ori.shortLabel}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <span className="block text-[10px] font-semibold uppercase tracking-wider text-surface-500 dark:text-surface-400">
                        Sides Included
                      </span>
                      <div className="grid grid-cols-2 gap-1">
                        {(
                          [
                            { id: "front-and-back", label: "Front+Back" },
                            { id: "front-only", label: "Front Only" },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              onUpdateA4Settings({ sideMode: opt.id })
                            }
                            className={cn(
                              "px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors",
                              a4Settings.sideMode === opt.id
                                ? "bg-brand-600 text-white border-brand-600"
                                : "bg-surface-50 dark:bg-surface-900 text-surface-700 dark:text-surface-200 border-surface-200 dark:border-surface-700 hover:bg-surface-100 dark:hover:bg-surface-700"
                            )}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Card Arrangement (Vertical / Horizontal) — Fixed Vertical for 4x6 fold-ready */}
                  {(() => {
                    const is4x6Fold = a4Settings.paperSize === "4x6";
                    const allFrontOnly =
                      a4Settings.sideMode === "front-only" &&
                      zipSideMode === "front-only";
                    const effectiveUiArrangement = is4x6Fold
                      ? "vertical"
                      : a4Settings.arrangement;

                    return (
                      <div className="pt-1.5 border-t border-surface-200/60 dark:border-surface-700/50 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-surface-500 dark:text-surface-400">
                            Arrangement
                          </span>
                          {is4x6Fold ? (
                            <span className="text-[10px] text-brand-700 dark:text-brand-300 font-medium">
                              (4×6 fold fixed)
                            </span>
                          ) : allFrontOnly ? (
                            <span className="text-[10px] text-surface-400">
                              (Front Only active)
                            </span>
                          ) : null}
                        </div>

                        <div className="inline-flex items-center gap-1 p-0.5 bg-surface-100 dark:bg-surface-900 border border-surface-200 dark:border-surface-700 rounded-lg">
                          {PRINT_STUDIO_ARRANGEMENTS.map((arrOpt) => {
                            const Icon =
                              arrOpt.id === "vertical" ? Rows : Columns;
                            const isSelected =
                              effectiveUiArrangement === arrOpt.id;
                            const isOptionDisabled =
                              isBusy ||
                              allFrontOnly ||
                              (is4x6Fold && arrOpt.id === "horizontal");

                            return (
                              <button
                                key={arrOpt.id}
                                type="button"
                                disabled={isOptionDisabled}
                                title={
                                  is4x6Fold && arrOpt.id === "horizontal"
                                    ? "4×6 fold-ready layout requires Vertical arrangement"
                                    : allFrontOnly
                                    ? "Arrangement applies when Back side is included"
                                    : arrOpt.description
                                }
                                onClick={() =>
                                  onUpdateA4Settings({ arrangement: arrOpt.id })
                                }
                                className={cn(
                                  "inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors disabled:opacity-45 disabled:cursor-not-allowed",
                                  isSelected
                                    ? "bg-brand-600 text-white shadow-2xs font-bold"
                                    : "text-surface-700 dark:text-surface-200 hover:bg-white dark:hover:bg-surface-800"
                                )}
                              >
                                <Icon className="w-3 h-3 shrink-0" />
                                <span>{arrOpt.shortLabel}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* B. Margins + Card Spacing */}
                <div className="rounded-lg bg-white dark:bg-surface-800/80 border border-surface-200 dark:border-surface-700 p-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-surface-600 dark:text-surface-300 flex items-center gap-1.5">
                      <LayoutTemplate className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
                      <span>Margins &amp; Spacing</span>
                    </span>
                    {combinedPdfPreview && (
                      <span className="text-[10px] font-mono text-surface-500 dark:text-surface-400">
                        {combinedPdfPreview.layout.margins.topMm}T •{" "}
                        {combinedPdfPreview.layout.margins.bottomMm}B •{" "}
                        {combinedPdfPreview.layout.margins.leftMm}L •{" "}
                        {combinedPdfPreview.layout.margins.rightMm}R mm
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1">
                      {PRINT_MARGIN_PRESET_OPTIONS.map((mOpt) => (
                        <button
                          key={mOpt.id}
                          type="button"
                          disabled={isBusy}
                          title={mOpt.description}
                          onClick={() => handleMarginPresetChange(mOpt.id)}
                          className={cn(
                            "px-2 py-1 rounded-md text-[11px] font-bold border transition-colors",
                            a4Settings.marginPreset === mOpt.id
                              ? "bg-brand-600 text-white border-brand-600"
                              : "bg-surface-50 dark:bg-surface-900 text-surface-700 dark:text-surface-200 border-surface-200 dark:border-surface-700 hover:bg-surface-100 dark:hover:bg-surface-700"
                          )}
                        >
                          {mOpt.shortLabel}
                        </button>
                      ))}
                    </div>

                    <label className="flex items-center gap-1.5 text-[11px] text-surface-600 dark:text-surface-300">
                      <span className="font-semibold">Gap (mm):</span>
                      {a4Settings.paperSize === "4x6" ? (
                        <span
                          title="4×6 foldable layout uses Document Studio's mandatory 1 mm center folding gap"
                          className="px-2 py-1 rounded border border-brand-200 dark:border-brand-800/60 bg-brand-50/70 dark:bg-brand-950/30 text-[10px] font-mono font-semibold text-brand-700 dark:text-brand-300"
                        >
                          1.0 mm fold
                        </span>
                      ) : (
                        <input
                          id="bulk-a4-spacing-mm"
                          type="number"
                          min={0}
                          max={30}
                          step={0.5}
                          disabled={isBusy}
                          value={a4Settings.spacingMm}
                          onChange={(e) => handleSpacingChange(e.target.value)}
                          className="w-14 rounded border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-900 px-1.5 py-1 text-xs font-mono text-surface-800 dark:text-surface-100 text-center"
                        />
                      )}
                    </label>
                  </div>

                  {a4Settings.marginPreset === "custom" && (
                    <div className="grid grid-cols-4 gap-1.5 pt-1.5 border-t border-surface-200/70 dark:border-surface-700/60">
                      {(
                        [
                          { key: "topMm", label: "Top" },
                          { key: "bottomMm", label: "Bottom" },
                          { key: "leftMm", label: "Left" },
                          { key: "rightMm", label: "Right" },
                        ] as const
                      ).map((m) => (
                        <label key={m.key} className="block space-y-0.5">
                          <span className="block text-[10px] font-semibold text-surface-500 dark:text-surface-400">
                            {m.label}
                          </span>
                          <input
                            type="number"
                            min={0}
                            step={0.5}
                            disabled={isBusy}
                            value={a4Settings.margins[m.key]}
                            onChange={(e) =>
                              handleMarginNumberChange(m.key, e.target.value)
                            }
                            className="w-full rounded border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-900 px-1.5 py-1 text-xs font-mono text-surface-800 dark:text-surface-100"
                          />
                        </label>
                      ))}
                    </div>
                  )}
                </div>

                {/* C. Alignment & D. Document Scale */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {/* C. Document Alignment */}
                  <div className="rounded-lg bg-white dark:bg-surface-800/80 border border-surface-200 dark:border-surface-700 p-2.5 space-y-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-surface-600 dark:text-surface-300 flex items-center gap-1.5">
                      <Move className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
                      <span>Alignment</span>
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {PRINT_ALIGNMENT_OPTIONS.map((aOpt) => (
                        <button
                          key={aOpt.id}
                          type="button"
                          disabled={isBusy}
                          title={aOpt.description}
                          onClick={() =>
                            onUpdateA4Settings({ alignment: aOpt.id })
                          }
                          className={cn(
                            "px-2.5 py-1 rounded-md text-[11px] font-bold border transition-colors",
                            a4Settings.alignment === aOpt.id
                              ? "bg-brand-600 text-white border-brand-600"
                              : "bg-surface-50 dark:bg-surface-900 text-surface-700 dark:text-surface-200 border-surface-200 dark:border-surface-700 hover:bg-surface-100 dark:hover:bg-surface-700"
                          )}
                        >
                          {aOpt.shortLabel}
                        </button>
                      ))}
                    </div>

                    {a4Settings.alignment === "custom" && (
                      <div className="grid grid-cols-2 gap-1.5 pt-1.5 border-t border-surface-200/60 dark:border-surface-700/50">
                        <label className="block space-y-0.5">
                          <span className="block text-[10px] font-semibold text-surface-500">
                            X (mm)
                          </span>
                          <input
                            type="number"
                            step={1}
                            disabled={isBusy}
                            value={a4Settings.customPosition.xMm}
                            onChange={(e) =>
                              handleCustomPositionChange("xMm", e.target.value)
                            }
                            className="w-full rounded border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-900 px-1.5 py-1 text-xs font-mono text-surface-800 dark:text-surface-100"
                          />
                        </label>
                        <label className="block space-y-0.5">
                          <span className="block text-[10px] font-semibold text-surface-500">
                            Y (mm)
                          </span>
                          <input
                            type="number"
                            step={1}
                            disabled={isBusy}
                            value={a4Settings.customPosition.yMm}
                            onChange={(e) =>
                              handleCustomPositionChange("yMm", e.target.value)
                            }
                            className="w-full rounded border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-900 px-1.5 py-1 text-xs font-mono text-surface-800 dark:text-surface-100"
                          />
                        </label>
                      </div>
                    )}
                  </div>

                  {/* D. Document Scale */}
                  <div className="rounded-lg bg-white dark:bg-surface-800/80 border border-surface-200 dark:border-surface-700 p-2.5 space-y-2">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-surface-600 dark:text-surface-300 flex items-center gap-1.5">
                        <Maximize2 className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
                        <span>Scale</span>
                      </span>
                      {combinedPdfPreview && (
                        <span className="text-[10px] font-mono font-bold text-brand-600 dark:text-brand-400">
                          {combinedPdfPreview.layout.scalePercentage}%
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {PRINT_SCALE_OPTIONS.map((sOpt) => (
                        <button
                          key={sOpt.id}
                          type="button"
                          disabled={isBusy}
                          title={sOpt.description}
                          onClick={() =>
                            onUpdateA4Settings({ scaleMode: sOpt.id })
                          }
                          className={cn(
                            "px-2 py-1 rounded-md text-[11px] font-bold border transition-colors",
                            a4Settings.scaleMode === sOpt.id
                              ? "bg-brand-600 text-white border-brand-600"
                              : "bg-surface-50 dark:bg-surface-900 text-surface-700 dark:text-surface-200 border-surface-200 dark:border-surface-700 hover:bg-surface-100 dark:hover:bg-surface-700"
                          )}
                        >
                          {sOpt.shortLabel}
                        </button>
                      ))}
                    </div>

                    {a4Settings.scaleMode === "custom" && (
                      <div className="flex items-center gap-2 pt-1.5 border-t border-surface-200/60 dark:border-surface-700/50">
                        <input
                          type="range"
                          min={10}
                          max={300}
                          step={5}
                          disabled={isBusy}
                          value={a4Settings.customScalePercentage}
                          onChange={(e) =>
                            onUpdateA4Settings({
                              customScalePercentage: sanitizeScalePercentage(
                                e.target.value
                              ),
                            })
                          }
                          className="flex-1 accent-brand-600"
                        />
                        <div className="flex items-center gap-0.5">
                          <input
                            type="number"
                            min={10}
                            max={500}
                            disabled={isBusy}
                            value={a4Settings.customScalePercentage}
                            onChange={(e) =>
                              onUpdateA4Settings({
                                customScalePercentage: sanitizeScalePercentage(
                                  e.target.value
                                ),
                              })
                            }
                            className="w-12 rounded border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-900 px-1 py-0.5 text-xs font-mono text-center text-surface-800 dark:text-surface-100"
                          />
                          <span className="text-[10px] font-bold text-surface-500">
                            %
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Optional Border Controls */}
                <div className="rounded-lg bg-white dark:bg-surface-800/80 border border-surface-200 dark:border-surface-700 p-2.5 space-y-2.5">
                  <label className="flex items-center justify-between gap-2 cursor-pointer select-none">
                    <span className="text-xs font-semibold text-surface-800 dark:text-surface-100">
                      Draw Cut Border Around Cards
                    </span>
                    <input
                      type="checkbox"
                      disabled={isBusy}
                      checked={a4Settings.border.enabled}
                      onChange={(e) =>
                        onUpdateA4Settings({
                          border: { enabled: e.target.checked },
                        })
                      }
                      className="h-4 w-4 rounded border-surface-300 text-brand-600 focus:ring-brand-500"
                    />
                  </label>

                  {a4Settings.border.enabled && (
                    <div className="grid grid-cols-3 gap-2 pt-1 border-t border-surface-200/70 dark:border-surface-700/70">
                      <div className="space-y-1">
                        <span className="block text-[10px] font-semibold text-surface-500 dark:text-surface-400">
                          Color
                        </span>
                        <select
                          disabled={isBusy}
                          value={a4Settings.border.colorPreset}
                          onChange={(e) =>
                            handleBorderColorPreset(
                              e.target.value as BorderColorPreset
                            )
                          }
                          className="w-full rounded border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-900 px-2 py-1 text-[11px] text-surface-800 dark:text-surface-100"
                        >
                          <option value="black">Black</option>
                          <option value="dark-gray">Dark Gray</option>
                          <option value="custom">Custom</option>
                        </select>
                        {a4Settings.border.colorPreset === "custom" && (
                          <input
                            type="color"
                            disabled={isBusy}
                            value={a4Settings.border.color}
                            onChange={(e) =>
                              onUpdateA4Settings({
                                border: { color: e.target.value },
                              })
                            }
                            className="w-full h-6 rounded border border-surface-200 dark:border-surface-700 cursor-pointer"
                          />
                        )}
                      </div>

                      <div className="space-y-1">
                        <span className="block text-[10px] font-semibold text-surface-500 dark:text-surface-400">
                          Thickness
                        </span>
                        <select
                          disabled={isBusy}
                          value={a4Settings.border.thicknessPreset}
                          onChange={(e) =>
                            handleBorderThicknessPreset(
                              e.target.value as BorderThicknessPreset
                            )
                          }
                          className="w-full rounded border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-900 px-2 py-1 text-[11px] text-surface-800 dark:text-surface-100"
                        >
                          <option value="thin">Thin (0.3mm)</option>
                          <option value="medium">Medium (0.5mm)</option>
                          <option value="thick">Thick (1.0mm)</option>
                          <option value="custom">Custom</option>
                        </select>
                        {a4Settings.border.thicknessPreset === "custom" && (
                          <input
                            type="number"
                            min={0.1}
                            max={3}
                            step={0.1}
                            disabled={isBusy}
                            value={a4Settings.border.thicknessMm}
                            onChange={(e) => {
                              const parsed = Number.parseFloat(e.target.value);
                              if (Number.isFinite(parsed)) {
                                onUpdateA4Settings({
                                  border: {
                                    thicknessMm: Math.max(
                                      0.1,
                                      Math.min(3, parsed)
                                    ),
                                  },
                                });
                              }
                            }}
                            className="w-full rounded border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-900 px-2 py-1 text-[11px] font-mono text-surface-800 dark:text-surface-100"
                          />
                        )}
                      </div>

                      <div className="space-y-1">
                        <span className="block text-[10px] font-semibold text-surface-500 dark:text-surface-400">
                          Style
                        </span>
                        <select
                          disabled={isBusy}
                          value={a4Settings.border.style}
                          onChange={(e) =>
                            onUpdateA4Settings({
                              border: { style: e.target.value as BorderStyle },
                            })
                          }
                          className="w-full rounded border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-900 px-2 py-1 text-[11px] text-surface-800 dark:text-surface-100"
                        >
                          <option value="solid">Solid</option>
                          <option value="dashed">Dashed</option>
                          <option value="dotted">Dotted</option>
                        </select>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Live Paper Layout Preview (Individual & Combined Modes Synced) */}
              <div className="xl:col-span-5">
                <BulkCombinedPdfPreview
                  previewMode={previewMode}
                  combinedPreview={combinedPdfPreview}
                  individualPreview={individualPdfPreview}
                  previewDocuments={previewDocuments}
                  selectedPreviewItemId={selectedPreviewItemId}
                  zipSideMode={zipSideMode}
                  onChangePreviewMode={onChangePreviewMode}
                  onSelectPreviewItem={onSelectPreviewItem}
                />
              </div>
            </div>

            {/* Live Combined Layout Summary */}
            {a4LayoutPreview && a4LayoutPreview.placements.length > 0 && (
              <div className="text-[11px] text-surface-600 dark:text-surface-300 bg-white dark:bg-surface-800/80 border border-surface-200/80 dark:border-surface-700 rounded-lg px-3 py-2 flex flex-wrap items-center justify-between gap-2">
                <span>
                  Combined Layout:{" "}
                  <strong className="text-surface-900 dark:text-surface-100">
                    {a4LayoutPreview.placements.length}
                  </strong>{" "}
                  card{a4LayoutPreview.placements.length === 1 ? "" : "s"} across{" "}
                  <strong className="text-surface-900 dark:text-surface-100">
                    {a4LayoutPreview.pageCount}
                  </strong>{" "}
                  {formatBulkPaperSizeLabel(a4Settings.paperSize)}{" "}
                  {a4Settings.orientation} page
                  {a4LayoutPreview.pageCount === 1 ? "" : "s"}
                </span>
                {scaledToFitCount > 0 && (
                  <span className="text-brand-700 dark:text-brand-300 font-medium">
                    {scaledToFitCount} proportionally scaled to fit printable area
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Button
              type="button"
              variant="secondary"
              size="md"
              className="w-full"
              isLoading={exportJob.isExportingA4Pdf}
              disabled={!a4Validation.canExport || isBusy}
              onClick={onCreateCombinedA4Pdf}
            >
              <FileText className="w-4 h-4 mr-2" />
              <span>
                Create {formatBulkPaperSizeLabel(a4Settings.paperSize)} Combined PDF
              </span>
            </Button>

            {!a4Validation.canExport && a4Validation.disabledReason && (
              <p className="text-[11px] text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>{a4Validation.disabledReason}</span>
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Explicit Skipped / Excluded Files Report (Never Silently Omitted) */}
      {skippedEntries.length > 0 && (
        <div className="rounded-xl border border-amber-200/80 dark:border-amber-800/60 bg-amber-50/50 dark:bg-amber-950/20 overflow-hidden">
          <button
            type="button"
            onClick={() => setShowSkippedDetails((v) => !v)}
            aria-expanded={showSkippedDetails}
            className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-semibold text-amber-900 dark:text-amber-200 hover:bg-amber-100/50 dark:hover:bg-amber-900/20 transition-colors"
          >
            <span className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>
                {skippedEntries.length} file
                {skippedEntries.length === 1 ? "" : "s"} currently excluded from
                export
              </span>
            </span>
            <ChevronDown
              className={cn(
                "w-4 h-4 transition-transform",
                showSkippedDetails && "rotate-180"
              )}
            />
          </button>

          {showSkippedDetails && (
            <ul className="px-3.5 pb-3 pt-1 space-y-1.5 border-t border-amber-200/70 dark:border-amber-800/50">
              {skippedEntries.map((entry, idx) => (
                <li
                  key={`${entry.itemId}-${idx}`}
                  className="text-xs text-amber-900 dark:text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-1"
                >
                  <span className="font-semibold truncate max-w-xs">
                    {entry.fileName}
                  </span>
                  <span className="text-[11px] text-amber-800 dark:text-amber-300">
                    {entry.reason}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
};
