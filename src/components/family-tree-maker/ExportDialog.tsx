"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Download,
  FileImage,
  FileText,
  Share2,
  X,
} from "lucide-react";
import { Button } from "@/components/common/Button";
import {
  canShareFilesNatively,
  estimateRasterMemory,
  generateFamilyTreePdfBytes,
  generateFamilyTreePngExport,
  shareDocumentFile,
  validateForFamilyTreeExport,
  type ComposedDocument,
  type ExportDpi,
  type ExportPageScope,
  type ExportProgressState,
  type FamilyTreeData,
  type FamilyTreeDocumentSettings,
} from "@/lib/family-tree-maker";
import {
  parsePageRangeString,
  sanitizeUnicodeFilename,
  triggerBlobDownload,
} from "@/lib/question-paper-maker/services/export/download-utils";

interface ExportDialogProps {
  isOpen: boolean;
  initialFormat: "pdf" | "png";
  tree: FamilyTreeData;
  settings: FamilyTreeDocumentSettings;
  document: ComposedDocument;
  currentPage: number;
  onClose: () => void;
  onExportInitiated: (format: "pdf" | "png", fileName: string) => void;
  onExportError: (message: string) => void;
}

export const ExportDialog: React.FC<ExportDialogProps> = ({
  isOpen,
  initialFormat,
  tree,
  settings,
  document: composedDoc,
  currentPage,
  onClose,
  onExportInitiated,
  onExportError,
}) => {
  const [format, setFormat] = useState<"pdf" | "png">(initialFormat);
  const [fileNameInput, setFileNameInput] = useState("Family-Genealogy");
  const [pageScope, setPageScope] = useState<ExportPageScope>("all");
  const [pageRangeStr, setPageRangeStr] = useState(
    `1-${Math.max(1, composedDoc.pages.length)}`
  );
  const [dpi, setDpi] = useState<ExportDpi>(300);
  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState<ExportProgressState | null>(null);
  const cancelledRef = useRef(false);

  React.useEffect(() => {
    if (isOpen) {
      setFormat(initialFormat);
      setPageRangeStr(`1-${Math.max(1, composedDoc.pages.length)}`);
      setProgress(null);
      cancelledRef.current = false;
    }
  }, [isOpen, initialFormat, composedDoc.pages.length]);

  const validation = useMemo(
    () => validateForFamilyTreeExport(tree, settings, composedDoc),
    [tree, settings, composedDoc]
  );

  const pageSelection = useMemo(() => {
    const total = composedDoc.pages.length;
    if (pageScope === "all") {
      return {
        isValid: total > 0,
        pageIndices: Array.from({ length: total }, (_, i) => i),
      };
    }
    if (pageScope === "current") {
      const idx = Math.max(0, Math.min(total - 1, currentPage - 1));
      return { isValid: total > 0, pageIndices: [idx] };
    }
    return parsePageRangeString(pageRangeStr, total);
  }, [pageScope, pageRangeStr, composedDoc.pages.length, currentPage]);

  const memoryEstimate = useMemo(() => {
    if (format !== "png" || composedDoc.pages.length === 0) return null;
    const p = composedDoc.pages[pageSelection.pageIndices[0] ?? 0];
    if (!p) return null;
    return estimateRasterMemory(p.widthPt, p.heightPt, dpi);
  }, [format, composedDoc.pages, pageSelection.pageIndices, dpi]);

  const shareSupported = useMemo(
    () =>
      canShareFilesNatively(
        format === "pdf" ? "application/pdf" : "image/png"
      ),
    [format]
  );

  if (!isOpen) return null;

  const sanitizedBase =
    sanitizeUnicodeFilename(fileNameInput.trim()) || "Family-Genealogy";

  const runExport = async (mode: "download" | "share") => {
    if (isExporting || !validation.canExport || !pageSelection.isValid) return;
    setIsExporting(true);
    cancelledRef.current = false;
    setProgress({
      phase: "preparing",
      currentPage: 0,
      totalPages: pageSelection.pageIndices.length,
      message: "Preparing document...",
    });

    try {
      if (format === "pdf") {
        const finalName = `${sanitizedBase}.pdf`;
        const res = await generateFamilyTreePdfBytes({
          document: composedDoc,
          settings,
          pageIndices: pageSelection.pageIndices,
          onProgress: setProgress,
          isCancelled: () => cancelledRef.current,
        });
        if (res.cancelled || !res.bytes) return;
        const blob = new Blob([res.bytes.slice().buffer], {
          type: "application/pdf",
        });

        if (mode === "share") {
          const shareRes = await shareDocumentFile({
            blob,
            fileName: finalName,
            title: settings.documentTitle || "Family Genealogy",
          });
          if (shareRes.cancelled) return;
          if (!shareRes.shared) {
            triggerBlobDownload(blob, finalName);
            onExportInitiated("pdf", finalName);
          }
        } else {
          triggerBlobDownload(blob, finalName);
          onExportInitiated("pdf", finalName);
        }
        onClose();
        return;
      }

      // PNG export
      const res = await generateFamilyTreePngExport({
        document: composedDoc,
        settings,
        pageIndices: pageSelection.pageIndices,
        dpi,
        baseFileName: sanitizedBase,
        onProgress: setProgress,
        isCancelled: () => cancelledRef.current,
      });
      if (res.cancelled || !res.blob) return;

      if (mode === "share" && !res.isZip) {
        const shareRes = await shareDocumentFile({
          blob: res.blob,
          fileName: res.fileName,
          title: settings.documentTitle || "Family Genealogy",
        });
        if (shareRes.cancelled) return;
        if (!shareRes.shared) {
          triggerBlobDownload(res.blob, res.fileName);
          onExportInitiated("png", res.fileName);
        }
      } else {
        triggerBlobDownload(res.blob, res.fileName);
        onExportInitiated("png", res.fileName);
      }
      onClose();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Export failed unexpectedly.";
      onExportError(msg);
      setProgress({
        phase: "error",
        currentPage: 0,
        totalPages: 0,
        message: msg,
      });
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="w-full max-w-lg rounded-2xl border border-surface-200 dark:border-surface-800 bg-white dark:bg-surface-900 p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {format === "pdf" ? (
              <FileText className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            ) : (
              <FileImage className="w-5 h-5 text-violet-600 dark:text-violet-400" />
            )}
            <h3
              id="export-dialog-title"
              className="text-base font-bold text-surface-900 dark:text-surface-100"
            >
              Export {format === "pdf" ? "Print-Ready PDF" : "High-Res PNG"}
            </h3>
            {composedDoc.layout.effectiveMeta && (
              <span className="rounded-md bg-surface-100 dark:bg-surface-800 px-2 py-0.5 text-[10px] font-medium text-surface-600 dark:text-surface-300">
                {composedDoc.layout.effectiveMeta.effectivePaperSize}{" "}
                {composedDoc.layout.effectiveMeta.effectiveOrientation}
                {composedDoc.layout.effectiveMeta.autoAdjustedOrientation
                  ? " (Auto)"
                  : ""}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              if (isExporting) cancelledRef.current = true;
              onClose();
            }}
            aria-label="Close export dialog"
            className="p-1 rounded-lg text-surface-400 hover:text-surface-700 dark:hover:text-surface-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Format Tabs */}
        <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-surface-100 dark:bg-surface-950 p-1 text-xs">
          <button
            type="button"
            disabled={isExporting}
            onClick={() => setFormat("pdf")}
            className={`py-1.5 rounded-lg font-semibold transition-colors ${
              format === "pdf"
                ? "bg-white dark:bg-surface-800 text-surface-900 dark:text-surface-100 shadow-sm"
                : "text-surface-600 dark:text-surface-400"
            }`}
          >
            PDF Document
          </button>
          <button
            type="button"
            disabled={isExporting}
            onClick={() => setFormat("png")}
            className={`py-1.5 rounded-lg font-semibold transition-colors ${
              format === "png"
                ? "bg-white dark:bg-surface-800 text-surface-900 dark:text-surface-100 shadow-sm"
                : "text-surface-600 dark:text-surface-400"
            }`}
          >
            PNG Image{composedDoc.pages.length > 1 ? " / ZIP" : ""}
          </button>
        </div>

        {/* Validation Errors / Warnings */}
        {!validation.canExport && (
          <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-700 dark:text-red-300 space-y-1">
            {validation.errors.map((e, i) => (
              <p key={i} className="flex items-start gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                <span>{e}</span>
              </p>
            ))}
          </div>
        )}
        {validation.warnings.length > 0 && (
          <div className="rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/40 p-3 text-xs text-amber-800 dark:text-amber-300 space-y-1">
            {validation.warnings.map((w, i) => (
              <p key={i} className="flex items-start gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                <span>{w}</span>
              </p>
            ))}
          </div>
        )}

        {/* Settings */}
        <div className="space-y-3 text-xs">
          <label className="block">
            <span className="font-semibold text-surface-700 dark:text-surface-300">
              File Name
            </span>
            <div className="mt-1 flex items-center gap-1.5">
              <input
                type="text"
                disabled={isExporting}
                value={fileNameInput}
                onChange={(e) => setFileNameInput(e.target.value)}
                className="flex-1 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-3 py-1.5"
              />
              <span className="text-surface-500 font-mono">
                {format === "pdf"
                  ? ".pdf"
                  : pageSelection.pageIndices.length > 1
                    ? "-PNG.zip"
                    : ".png"}
              </span>
            </div>
          </label>

          {composedDoc.pages.length > 1 && (
            <div className="space-y-1.5">
              <span className="font-semibold text-surface-700 dark:text-surface-300 block">
                Pages ({composedDoc.pages.length} total)
              </span>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ["all", "All Pages"],
                    ["current", `Current (Page ${currentPage})`],
                    ["range", "Page Range"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    disabled={isExporting}
                    onClick={() => setPageScope(id)}
                    className={`px-2.5 py-1 rounded-lg border font-medium ${
                      pageScope === id
                        ? "border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300"
                        : "border-surface-200 dark:border-surface-700"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {pageScope === "range" && (
                <div className="pt-1">
                  <input
                    type="text"
                    value={pageRangeStr}
                    onChange={(e) => setPageRangeStr(e.target.value)}
                    placeholder="e.g. 1-2, 4"
                    className="w-full rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-3 py-1.5"
                  />
                  {!pageSelection.isValid && "error" in pageSelection && (
                    <p className="mt-1 text-red-600">{pageSelection.error}</p>
                  )}
                </div>
              )}
            </div>
          )}

          {format === "png" && (
            <div className="space-y-1.5">
              <span className="font-semibold text-surface-700 dark:text-surface-300 block">
                Resolution (DPI)
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    [150, "150 DPI", "Standard"],
                    [300, "300 DPI", "Print Quality"],
                    [600, "600 DPI", "High Res"],
                  ] as const
                ).map(([val, title, sub]) => (
                  <button
                    key={val}
                    type="button"
                    disabled={isExporting}
                    onClick={() => setDpi(val)}
                    className={`p-2 rounded-lg border text-left ${
                      dpi === val
                        ? "border-violet-500 bg-violet-50 dark:bg-violet-950/40"
                        : "border-surface-200 dark:border-surface-700"
                    }`}
                  >
                    <div className="font-bold text-surface-900 dark:text-surface-100">
                      {title}
                    </div>
                    <div className="text-[10px] text-surface-500">{sub}</div>
                  </button>
                ))}
              </div>
              {memoryEstimate && (
                <p
                  className={`text-[11px] ${
                    memoryEstimate.exceedsSafeLimit
                      ? "text-red-600 font-medium"
                      : "text-surface-500"
                  }`}
                >
                  Output: {memoryEstimate.widthPx} × {memoryEstimate.heightPx}{" "}
                  px
                  {memoryEstimate.exceedsSafeLimit &&
                    ` — ${memoryEstimate.warningMessage}`}
                </p>
              )}
            </div>
          )}
        </div>

        {progress && (
          <div className="rounded-xl bg-surface-50 dark:bg-surface-950 border border-surface-200 dark:border-surface-800 px-3 py-2 text-xs text-surface-700 dark:text-surface-300">
            {progress.message}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              if (isExporting) cancelledRef.current = true;
              onClose();
            }}
          >
            {isExporting ? "Cancel Export" : "Close"}
          </Button>
          {shareSupported && (
            <Button
              type="button"
              variant="outline"
              disabled={
                isExporting ||
                !validation.canExport ||
                !pageSelection.isValid ||
                Boolean(memoryEstimate?.exceedsSafeLimit)
              }
              onClick={() => runExport("share")}
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share</span>
            </Button>
          )}
          <Button
            type="button"
            variant="primary"
            isLoading={isExporting}
            disabled={
              isExporting ||
              !validation.canExport ||
              !pageSelection.isValid ||
              Boolean(memoryEstimate?.exceedsSafeLimit)
            }
            onClick={() => runExport("download")}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            <Download className="w-3.5 h-3.5" />
            <span>
              Download{" "}
              {format === "pdf"
                ? "PDF"
                : pageSelection.pageIndices.length > 1
                  ? "ZIP"
                  : "PNG"}
            </span>
          </Button>
        </div>
      </div>
    </div>
  );
};
