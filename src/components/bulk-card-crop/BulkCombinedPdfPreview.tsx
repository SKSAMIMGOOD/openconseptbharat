"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  Layers,
} from "lucide-react";
import type {
  BulkA4LayoutResult,
  BulkCardFileItem,
  BulkExportSideMode,
} from "@/types/bulk-card-crop";
import type { PrintPaperSize } from "@/types/document-studio";
import { cn } from "@/lib/utils/cn";

export function formatBulkPaperSizeLabel(paperSize: PrintPaperSize): string {
  switch (paperSize) {
    case "a4":
      return "A4";
    case "a5":
      return "A5";
    case "letter":
      return "Letter";
    case "4x6":
      return "4×6";
    case "custom":
      return "Custom";
    default:
      return String(paperSize).toUpperCase();
  }
}

export interface BulkPreviewPayload {
  layout: BulkA4LayoutResult;
  isSamplePreview: boolean;
  previewDocName: string | null;
}

export interface BulkCombinedPdfPreviewProps {
  previewMode: "combined" | "individual";
  combinedPreview: BulkPreviewPayload | null;
  individualPreview: BulkPreviewPayload | null;
  previewDocuments: ReadonlyArray<BulkCardFileItem>;
  selectedPreviewItemId: string | null;
  zipSideMode: BulkExportSideMode;
  onChangePreviewMode: (mode: "combined" | "individual") => void;
  onSelectPreviewItem: (itemId: string) => void;
}

export const BulkCombinedPdfPreview: React.FC<BulkCombinedPdfPreviewProps> = ({
  previewMode,
  combinedPreview,
  individualPreview,
  previewDocuments,
  selectedPreviewItemId,
  zipSideMode,
  onChangePreviewMode,
  onSelectPreviewItem,
}) => {
  const [pageIndex, setPageIndex] = useState(0);

  const activePayload =
    previewMode === "individual" ? individualPreview : combinedPreview;

  const layout = activePayload?.layout ?? null;
  const totalPages = Math.max(0, layout?.pageCount ?? 0);
  const safePageIndex =
    totalPages > 0 ? Math.min(pageIndex, totalPages - 1) : 0;

  useEffect(() => {
    setPageIndex(0);
  }, [previewMode, selectedPreviewItemId, layout?.paperSize, layout?.orientation]);

  if (!activePayload || !layout) {
    return (
      <div className="rounded-xl border border-dashed border-surface-300 dark:border-surface-700 p-4 text-center text-xs text-surface-500 dark:text-surface-400">
        Upload files to preview paper layout, margins, and card positions.
      </div>
    );
  }

  const pageCards = layout.placements.filter(
    (p) => p.pageIndex === safePageIndex
  );
  const foldLineYMm = layout.foldLineByPage?.[safePageIndex];
  const paperLabel = formatBulkPaperSizeLabel(layout.paperSize);
  const scaledCount = layout.placements.filter((p) => p.wasScaledToFit).length;

  return (
    <div
      data-testid="bulk-combined-pdf-preview"
      className="rounded-xl border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-800/80 p-3 space-y-2.5"
    >
      {/* Header Row + Compact Mode Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Eye className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
          <span className="text-[11px] font-bold uppercase tracking-wider text-surface-700 dark:text-surface-200">
            Live Layout Preview
          </span>
        </div>

        <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-surface-100 dark:bg-surface-900 border border-surface-200 dark:border-surface-700">
          <button
            type="button"
            onClick={() => onChangePreviewMode("individual")}
            className={cn(
              "inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold transition-colors",
              previewMode === "individual"
                ? "bg-white dark:bg-surface-700 text-brand-700 dark:text-brand-300 shadow-2xs font-bold"
                : "text-surface-600 dark:text-surface-400 hover:text-surface-900 dark:hover:text-surface-100"
            )}
          >
            <FileText className="w-3 h-3" />
            <span>Individual Document</span>
          </button>
          <button
            type="button"
            onClick={() => onChangePreviewMode("combined")}
            className={cn(
              "inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold transition-colors",
              previewMode === "combined"
                ? "bg-white dark:bg-surface-700 text-brand-700 dark:text-brand-300 shadow-2xs font-bold"
                : "text-surface-600 dark:text-surface-400 hover:text-surface-900 dark:hover:text-surface-100"
            )}
          >
            <Layers className="w-3 h-3" />
            <span>Combined PDF</span>
          </button>
        </div>
      </div>

      {/* Individual Document Selector + ZIP Sides context */}
      {previewMode === "individual" && (
        <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 bg-surface-50 dark:bg-surface-900/60 border border-surface-200/80 dark:border-surface-700 rounded-lg px-2.5 py-1.5">
          <label
            htmlFor="bulk-preview-doc-select"
            className="text-[10px] font-semibold text-surface-600 dark:text-surface-300 shrink-0"
          >
            ZIP PDF Document:
          </label>
          <select
            id="bulk-preview-doc-select"
            value={selectedPreviewItemId ?? ""}
            onChange={(e) => onSelectPreviewItem(e.target.value)}
            className="flex-1 min-w-0 rounded border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-800 px-2 py-1 text-[11px] font-medium text-surface-800 dark:text-surface-100 focus:outline-none focus:ring-1 focus:ring-brand-500"
          >
            {previewDocuments.map((doc) => (
              <option key={doc.id} value={doc.id}>
                {doc.fileName}
                {doc.processingStatus === "completed" && !doc.needsReprocess
                  ? ""
                  : " (sample until processed)"}
              </option>
            ))}
          </select>
          <span className="text-[10px] font-mono text-surface-500 dark:text-surface-400 shrink-0">
            ZIP:{" "}
            {zipSideMode === "front-only" ? "Front Only" : "Front + Back"}
          </span>
        </div>
      )}

      {/* Dimensions & Page Navigation Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono">
        <span className="px-2 py-0.5 rounded bg-surface-100 dark:bg-surface-900 border border-surface-200 dark:border-surface-700 text-surface-700 dark:text-surface-300">
          {paperLabel} • {layout.paperWidthMm} × {layout.paperHeightMm} mm (
          {layout.orientation})
        </span>

        <div className="flex items-center gap-1.5">
          {totalPages > 1 && (
            <div className="inline-flex items-center gap-1 bg-surface-100 dark:bg-surface-900 border border-surface-200 dark:border-surface-700 rounded-md px-1 py-0.5">
              <button
                type="button"
                aria-label="Previous preview page"
                disabled={safePageIndex <= 0}
                onClick={() => setPageIndex((p) => Math.max(0, p - 1))}
                className="p-0.5 rounded hover:bg-white dark:hover:bg-surface-700 disabled:opacity-35"
              >
                <ChevronLeft className="w-3 h-3" />
              </button>
              <span className="px-1 font-semibold text-surface-800 dark:text-surface-200">
                {safePageIndex + 1} / {totalPages}
              </span>
              <button
                type="button"
                aria-label="Next preview page"
                disabled={safePageIndex >= totalPages - 1}
                onClick={() =>
                  setPageIndex((p) => Math.min(totalPages - 1, p + 1))
                }
                className="p-0.5 rounded hover:bg-white dark:hover:bg-surface-700 disabled:opacity-35"
              >
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>
          )}

          <span className="px-2 py-0.5 rounded bg-brand-50 dark:bg-brand-950/60 border border-brand-200/80 dark:border-brand-800/50 text-brand-700 dark:text-brand-300 font-semibold">
            {activePayload.isSamplePreview
              ? activePayload.previewDocName
                ? `Sample (${activePayload.previewDocName})`
                : "Sample Page"
              : totalPages > 0
              ? `Page ${safePageIndex + 1} of ${totalPages}`
              : "0 Pages"}
          </span>
        </div>
      </div>

      {/* Foldable 4x6 Notice */}
      {foldLineYMm !== undefined && (
        <div className="text-[10px] text-brand-700 dark:text-brand-300 bg-brand-50/70 dark:bg-brand-950/30 border border-brand-200/70 dark:border-brand-800/50 rounded-lg px-2.5 py-1">
          <strong>Foldable 4×6 Sheet:</strong> Upright Front above center line,
          Back rotated <strong>180°</strong> below with{" "}
          <strong>1 mm folding gap</strong>.
        </div>
      )}

      {/* Validation Errors / Warnings */}
      {layout.validationErrors.length > 0 && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/30 px-2.5 py-2 text-[11px] text-rose-700 dark:text-rose-300"
        >
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{layout.validationErrors[0]}</span>
        </div>
      )}

      {layout.validationErrors.length === 0 &&
        layout.validationWarnings.length > 0 && (
          <div
            role="status"
            className="flex items-start gap-2 rounded-lg border border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/30 px-2.5 py-2 text-[11px] text-amber-800 dark:text-amber-200"
          >
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>{layout.validationWarnings[0]}</span>
          </div>
        )}

      {/* Paper Sheet Canvas (exact percentage coordinates from layout engine) */}
      <div className="w-full rounded-lg bg-surface-100/90 dark:bg-surface-900/90 border border-surface-200 dark:border-surface-700 p-3 flex flex-col items-center justify-center overflow-hidden">
        <div
          className="relative bg-white text-surface-900 shadow-md rounded-[2px] ring-1 ring-surface-300 dark:ring-surface-600 transition-all duration-200 overflow-hidden select-none"
          style={{
            aspectRatio: `${layout.paperAspectRatio}`,
            width:
              layout.orientation === "portrait"
                ? "min(100%, 210px)"
                : "min(100%, 300px)",
            maxHeight: "300px",
          }}
        >
          {/* Printable Margin Zone */}
          <div
            className="absolute pointer-events-none border border-dashed border-blue-400/70 bg-blue-500/[0.02]"
            style={{
              top: `${(layout.margins.topMm / layout.paperHeightMm) * 100}%`,
              bottom: `${(layout.margins.bottomMm / layout.paperHeightMm) * 100}%`,
              left: `${(layout.margins.leftMm / layout.paperWidthMm) * 100}%`,
              right: `${(layout.margins.rightMm / layout.paperWidthMm) * 100}%`,
            }}
          >
            <span className="absolute top-0.5 left-1 text-[6px] font-mono font-medium text-blue-500/80">
              {layout.usableWidthMm}×{layout.usableHeightMm}mm
            </span>
          </div>

          {/* Document Studio 4x6 Center Horizontal Fold Line Reference */}
          {foldLineYMm !== undefined && (
            <div
              data-testid="foldable-4x6-fold-line"
              className="absolute left-0 right-0 pointer-events-none border-t border-dashed border-amber-500/90 z-20 flex items-center justify-center"
              style={{
                top: `${(foldLineYMm / layout.paperHeightMm) * 100}%`,
              }}
            >
              <span className="bg-amber-100 text-amber-900 border border-amber-300 text-[6px] font-bold px-1.5 py-0.2 rounded shadow-2xs -mt-1.5">
                Fold Line (1mm gap)
              </span>
            </div>
          )}

          {/* Placed Cards on Active Page */}
          {pageCards.map((card, idx) => {
            const activeImageUrl = !activePayload.isSamplePreview
              ? card.effectiveSettings.enhancementEnabled &&
                card.sideResult.enhancedPreviewUrl
                ? card.sideResult.enhancedPreviewUrl
                : card.sideResult.croppedPreviewUrl
              : null;

            return (
              <div
                key={`${card.itemId}-${card.pageNumber}-${card.side}-${idx}`}
                className="absolute transition-all duration-200"
                style={{
                  left: `${card.xPercent}%`,
                  top: `${card.yPercent}%`,
                  width: `${card.widthPercent}%`,
                  height: `${card.heightPercent}%`,
                  transform: card.rotation
                    ? `rotate(${card.rotation}deg)`
                    : undefined,
                  transformOrigin: "center center",
                }}
              >
                <div className="w-full h-full rounded-[2px] border border-surface-300 bg-surface-50 overflow-hidden relative flex items-center justify-center">
                  <div className="absolute top-0.5 left-0.5 z-10 inline-flex items-center gap-0.5 bg-surface-900/80 text-white text-[6px] font-bold px-1 py-0.2 rounded">
                    <span>{card.badge}</span>
                    {card.rotation === 180 && (
                      <span className="bg-amber-400 text-surface-950 font-black px-0.5 rounded-[1px]">
                        180°
                      </span>
                    )}
                  </div>

                  {activeImageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={activeImageUrl}
                      alt={`${card.fileName} ${card.title}`}
                      className="w-full h-full object-contain pointer-events-none select-none"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-1 text-center bg-brand-50/70 text-brand-700">
                      <span className="text-[8px] font-bold">{card.title}</span>
                      <span className="text-[6px] font-mono text-brand-600/80">
                        {card.widthMm.toFixed(0)}×{card.heightMm.toFixed(0)}mm
                      </span>
                    </div>
                  )}

                  {layout.border.enabled && (
                    <svg
                      className="absolute inset-0 w-full h-full pointer-events-none z-20"
                      viewBox={`0 0 ${card.widthMm} ${card.heightMm}`}
                      preserveAspectRatio="none"
                    >
                      <rect
                        x={layout.border.thicknessMm / 2}
                        y={layout.border.thicknessMm / 2}
                        width={Math.max(
                          0,
                          card.widthMm - layout.border.thicknessMm
                        )}
                        height={Math.max(
                          0,
                          card.heightMm - layout.border.thicknessMm
                        )}
                        fill="none"
                        stroke={layout.border.color}
                        strokeWidth={layout.border.thicknessMm}
                        strokeDasharray={
                          layout.border.style === "dashed"
                            ? "2.5,1.5"
                            : layout.border.style === "dotted"
                            ? "0.6,1.2"
                            : undefined
                        }
                      />
                    </svg>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Overflow Warning */}
        {layout.isOverflowing && layout.overflowReason && (
          <div className="w-full mt-2.5 p-2 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 text-[11px] text-amber-800 dark:text-amber-200 flex items-start gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600" />
            <span>{layout.overflowReason}</span>
          </div>
        )}
      </div>

      {/* Layout Parameter Chips */}
      <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-surface-600 dark:text-surface-300">
        <span className="px-2 py-0.5 rounded bg-surface-50 dark:bg-surface-900 border border-surface-200 dark:border-surface-700">
          Size:{" "}
          <strong className="text-surface-900 dark:text-surface-100">
            {paperLabel}
          </strong>
        </span>
        <span className="px-2 py-0.5 rounded bg-surface-50 dark:bg-surface-900 border border-surface-200 dark:border-surface-700 capitalize">
          {layout.orientation}
        </span>
        <span className="px-2 py-0.5 rounded bg-surface-50 dark:bg-surface-900 border border-surface-200 dark:border-surface-700 capitalize">
          Arrange:{" "}
          <strong className="text-surface-900 dark:text-surface-100">
            {layout.arrangement}
          </strong>
        </span>
        <span className="px-2 py-0.5 rounded bg-surface-50 dark:bg-surface-900 border border-surface-200 dark:border-surface-700 capitalize">
          Align:{" "}
          <strong className="text-surface-900 dark:text-surface-100">
            {layout.alignment}
          </strong>
        </span>
        <span className="px-2 py-0.5 rounded bg-surface-50 dark:bg-surface-900 border border-surface-200 dark:border-surface-700">
          Scale:{" "}
          <strong className="font-mono text-surface-900 dark:text-surface-100">
            {layout.scalePercentage}%
          </strong>
        </span>
        <span className="px-2 py-0.5 rounded bg-surface-50 dark:bg-surface-900 border border-surface-200 dark:border-surface-700">
          Pages:{" "}
          <strong className="font-mono text-surface-900 dark:text-surface-100">
            {activePayload.isSamplePreview
              ? `${layout.pageCount}+`
              : layout.pageCount}
          </strong>
        </span>
        {scaledCount > 0 && (
          <span className="text-brand-700 dark:text-brand-300 font-medium">
            ({scaledCount} fit proportionally)
          </span>
        )}
      </div>
    </div>
  );
};
