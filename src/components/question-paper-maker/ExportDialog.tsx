"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Download,
  Loader2,
  X,
} from "lucide-react";
import { Button } from "@/components/common/Button";
import {
  createImmutableExportSnapshot,
  executeExportSnapshot,
  parsePageRangeString,
  validateForExport,
  type DocumentLayout,
  type ExportDpiPreset,
  type ExportFormat,
  type ExportProgressState,
  type PageRangeMode,
  type PaperMarksResult,
  type QuestionPaperDocument,
  type SessionAssetReference,
} from "@/lib/question-paper-maker";

export interface ExportDialogProps {
  isOpen: boolean;
  initialFormat: ExportFormat;
  document: QuestionPaperDocument;
  paperMarks: PaperMarksResult;
  documentLayout: DocumentLayout;
  currentPageIndex: number;
  getSessionAssetsMap: () => Map<string, SessionAssetReference>;
  onClose: () => void;
  onExportComplete?: (fileName: string) => void;
}

const DPI_OPTIONS: { value: ExportDpiPreset; label: string; description: string }[] = [
  { value: 150, label: "150 DPI — Standard", description: "Smaller file size for digital sharing" },
  {
    value: 300,
    label: "300 DPI — High Quality (Recommended)",
    description: "Sharp print-ready output for standard examination printing",
  },
  { value: 600, label: "600 DPI — Ultra Sharp", description: "Maximum raster detail for fine diagrams" },
];

export function ExportDialog({
  isOpen,
  initialFormat,
  document,
  paperMarks,
  documentLayout,
  currentPageIndex,
  getSessionAssetsMap,
  onClose,
  onExportComplete,
}: ExportDialogProps) {
  const [format, setFormat] = useState<ExportFormat>(initialFormat);
  const [dpi, setDpi] = useState<ExportDpiPreset>(300);
  const [pageRangeMode, setPageRangeMode] = useState<PageRangeMode>("all");
  const [customRangeInput, setCustomRangeInput] = useState<string>("1");
  const [warningsAcknowledged, setWarningsAcknowledged] = useState<boolean>(false);
  const [progress, setProgress] = useState<ExportProgressState | null>(null);
  const [completedFileName, setCompletedFileName] = useState<string | null>(null);
  const cancelRef = useRef<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      setFormat(initialFormat);
      setWarningsAcknowledged(false);
      setProgress(null);
      setCompletedFileName(null);
      cancelRef.current = false;
    }
  }, [isOpen, initialFormat]);

  const totalPages = documentLayout.pages.length;

  const availableAssetIds = useMemo(() => {
    if (!isOpen) return undefined;
    return new Set(getSessionAssetsMap().keys());
  }, [isOpen, getSessionAssetsMap]);

  const validation = useMemo(
    () => validateForExport(document, paperMarks, documentLayout, availableAssetIds),
    [document, paperMarks, documentLayout, availableAssetIds]
  );

  const customRangeValidation = useMemo(() => {
    if (pageRangeMode !== "custom") {
      return { isValid: true as const, pageIndices: [] as number[], error: undefined };
    }
    return parsePageRangeString(customRangeInput, totalPages);
  }, [pageRangeMode, customRangeInput, totalPages]);

  const isRunning =
    progress !== null &&
    progress.phase !== "idle" &&
    progress.phase !== "completed" &&
    progress.phase !== "failed" &&
    progress.phase !== "cancelled";

  const hasBlockingError =
    !validation.canExport ||
    (pageRangeMode === "custom" && !customRangeValidation.isValid);

  const needsWarningAck =
    validation.nonBlockingWarnings.length > 0 && !warningsAcknowledged;

  if (!isOpen) return null;

  const handleStartExport = async () => {
    if (hasBlockingError || isRunning) return;
    if (needsWarningAck) return;

    cancelRef.current = false;
    setCompletedFileName(null);

    const snapshot = createImmutableExportSnapshot({
      document,
      paperMarks,
      documentLayout,
      sessionAssets: getSessionAssetsMap(),
      options: {
        format,
        dpi,
        jpgQuality: 0.92,
        pageRangeMode,
        customPageRange: pageRangeMode === "custom" ? customRangeInput : "",
        currentPageIndex,
      },
    });

    const result = await executeExportSnapshot({
      snapshot,
      isCancelled: () => cancelRef.current,
      onProgress: (nextProgress) => setProgress(nextProgress),
    });

    if (result.status === "completed" && result.fileName) {
      setCompletedFileName(result.fileName);
      onExportComplete?.(result.fileName);
    }
  };

  const handleCancel = () => {
    if (isRunning) {
      cancelRef.current = true;
    } else {
      onClose();
    }
  };

  const percent =
    progress && progress.totalPages > 0
      ? Math.round((progress.currentPage / progress.totalPages) * 100)
      : 0;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-dialog-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div>
            <h2 id="export-dialog-title" className="text-base font-semibold text-slate-900">
              Export Question Paper
            </h2>
            <p className="text-xs text-slate-500">
              {totalPages} {totalPages === 1 ? "page" : "pages"} • Client-side print-ready output
            </p>
          </div>
          <button
            type="button"
            onClick={handleCancel}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close export dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[72vh] space-y-4 overflow-y-auto px-5 py-4">
          {/* Format */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Export Format
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(["pdf", "png", "jpg"] as ExportFormat[]).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  disabled={isRunning}
                  onClick={() => setFormat(fmt)}
                  className={`rounded-lg border px-3 py-2 text-xs font-semibold uppercase transition ${
                    format === fmt
                      ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {fmt === "pdf" ? "PDF Document" : `${fmt.toUpperCase()} Image${totalPages > 1 ? "s (ZIP)" : ""}`}
                </button>
              ))}
            </div>
            {format === "pdf" && (
              <p className="mt-1.5 text-[11px] text-slate-500">
                High-resolution lossless raster PDF preserves complex Bengali, Hindi, Assamese, Odia, and Urdu script shaping identically to the preview (not text-selectable).
              </p>
            )}
          </div>

          {/* DPI Preset */}
          <div>
            <label
              htmlFor="export-dpi-select"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Print Quality (Resolution)
            </label>
            <select
              id="export-dpi-select"
              disabled={isRunning}
              value={dpi}
              onChange={(e) => setDpi(Number(e.target.value) as ExportDpiPreset)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
            >
              {DPI_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <p className="mt-1 text-[11px] text-slate-500">
              {DPI_OPTIONS.find((o) => o.value === dpi)?.description}
            </p>
          </div>

          {/* Page Range */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Page Range
            </label>
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={isRunning}
                  onClick={() => setPageRangeMode("all")}
                  className={`rounded-md border px-3 py-1.5 text-xs font-medium ${
                    pageRangeMode === "all"
                      ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                      : "border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  All Pages (1–{totalPages})
                </button>
                <button
                  type="button"
                  disabled={isRunning}
                  onClick={() => setPageRangeMode("current")}
                  className={`rounded-md border px-3 py-1.5 text-xs font-medium ${
                    pageRangeMode === "current"
                      ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                      : "border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  Current Page (Page {currentPageIndex + 1})
                </button>
                <button
                  type="button"
                  disabled={isRunning}
                  onClick={() => setPageRangeMode("custom")}
                  className={`rounded-md border px-3 py-1.5 text-xs font-medium ${
                    pageRangeMode === "custom"
                      ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                      : "border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  Custom Range
                </button>
              </div>
              {pageRangeMode === "custom" && (
                <div>
                  <input
                    type="text"
                    disabled={isRunning}
                    value={customRangeInput}
                    onChange={(e) => setCustomRangeInput(e.target.value)}
                    placeholder="e.g. 1-3, 5"
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
                  />
                  {!customRangeValidation.isValid && (
                    <p className="mt-1 text-xs text-red-600">{customRangeValidation.error}</p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Blocking errors */}
          {validation.blockingErrors.length > 0 && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-red-800">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>Cannot Export — Resolve Blocking Issues</span>
              </div>
              <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs text-red-700">
                {validation.blockingErrors.map((issue) => (
                  <li key={issue.code + issue.message}>{issue.message}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Non-blocking warnings */}
          {validation.nonBlockingWarnings.length > 0 && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-800">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>Review Warnings Before Export</span>
              </div>
              <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs text-amber-800">
                {validation.nonBlockingWarnings.map((issue) => (
                  <li key={issue.code + issue.message}>{issue.message}</li>
                ))}
              </ul>
              {validation.canExport && (
                <label className="mt-2.5 flex cursor-pointer items-center gap-2 text-xs font-medium text-amber-900">
                  <input
                    type="checkbox"
                    checked={warningsAcknowledged}
                    onChange={(e) => setWarningsAcknowledged(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-amber-400 text-indigo-600"
                  />
                  <span>I understand and want to export anyway</span>
                </label>
              )}
            </div>
          )}

          {/* Progress */}
          {progress && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div className="flex items-center justify-between text-xs font-medium text-slate-700">
                <span className="flex items-center gap-1.5">
                  {isRunning && <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" />}
                  {progress.phase === "completed" && (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  )}
                  {progress.message}
                </span>
                {progress.totalPages > 0 && <span>{percent}%</span>}
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className={`h-full transition-all ${
                    progress.phase === "failed"
                      ? "bg-red-500"
                      : progress.phase === "completed"
                      ? "bg-emerald-500"
                      : "bg-indigo-600"
                  }`}
                  style={{ width: `${progress.phase === "completed" ? 100 : percent}%` }}
                />
              </div>
              {completedFileName && (
                <p className="mt-1.5 text-[11px] text-emerald-700">
                  Downloaded: <span className="font-medium">{completedFileName}</span>
                </p>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
          <Button variant="outline" size="sm" onClick={handleCancel}>
            {isRunning ? "Cancel Export" : "Close"}
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={hasBlockingError || needsWarningAck || isRunning}
            onClick={handleStartExport}
          >
            <Download className="mr-1.5 h-3.5 w-3.5" />
            {isRunning ? "Exporting..." : `Download ${format.toUpperCase()}`}
          </Button>
        </div>
      </div>
    </div>
  );
}
