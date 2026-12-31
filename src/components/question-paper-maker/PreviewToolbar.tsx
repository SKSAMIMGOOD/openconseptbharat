"use client";

import React from "react";
import {
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Scan,
} from "lucide-react";

export interface PreviewToolbarProps {
  currentPageIndex: number;
  totalPages: number;
  zoom: number;
  fitMode?: "fit-page" | "fit-width" | "manual";
  onPageChange: (nextIndex: number) => void;
  onZoomChange: (nextZoom: number) => void;
  onFitWidth: () => void;
  onFitPage: () => void;
}

export const PreviewToolbar: React.FC<PreviewToolbarProps> = ({
  currentPageIndex,
  totalPages,
  zoom,
  fitMode = "manual",
  onPageChange,
  onZoomChange,
  onFitWidth,
  onFitPage,
}) => {
  const zoomPercent = Math.round(zoom * 100);
  const canPrev = currentPageIndex > 0;
  const canNext = currentPageIndex < totalPages - 1;

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 bg-surface-50 dark:bg-surface-800/50 border-b border-surface-200 dark:border-surface-800 text-xs">
      {/* Page navigation */}
      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={!canPrev}
          onClick={() => onPageChange(currentPageIndex - 1)}
          aria-label="Previous page"
          title="Previous page"
          className="p-1 rounded text-surface-600 dark:text-surface-300 hover:bg-surface-200/70 dark:hover:bg-surface-700/70 disabled:opacity-35 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="px-2 py-0.5 rounded bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-700 text-surface-700 dark:text-surface-200 text-[11px] tabular-nums">
          Page {Math.min(currentPageIndex + 1, totalPages)} / {totalPages}
        </span>
        <button
          type="button"
          disabled={!canNext}
          onClick={() => onPageChange(currentPageIndex + 1)}
          aria-label="Next page"
          title="Next page"
          className="p-1 rounded text-surface-600 dark:text-surface-300 hover:bg-surface-200/70 dark:hover:bg-surface-700/70 disabled:opacity-35 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Zoom controls */}
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onZoomChange(Math.max(0.3, Number((zoom - 0.1).toFixed(2))))}
          disabled={zoom <= 0.3}
          aria-label="Zoom out"
          title="Zoom out"
          className="p-1 rounded text-surface-600 dark:text-surface-300 hover:bg-surface-200/70 dark:hover:bg-surface-700/70 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>

        <span
          className="min-w-[44px] text-center font-medium text-surface-700 dark:text-surface-200 tabular-nums"
          aria-label={`Zoom ${zoomPercent} percent`}
        >
          {zoomPercent}%
        </span>

        <button
          type="button"
          onClick={() => onZoomChange(Math.min(2.2, Number((zoom + 0.1).toFixed(2))))}
          disabled={zoom >= 2.2}
          aria-label="Zoom in"
          title="Zoom in"
          className="p-1 rounded text-surface-600 dark:text-surface-300 hover:bg-surface-200/70 dark:hover:bg-surface-700/70 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>

        <div className="h-4 w-px bg-surface-200 dark:bg-surface-700 mx-1" aria-hidden="true" />

        <button
          type="button"
          onClick={onFitWidth}
          title="Fit to width"
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
            fitMode === "fit-width"
              ? "bg-indigo-600 text-white"
              : "text-surface-600 dark:text-surface-300 hover:bg-surface-200/70 dark:hover:bg-surface-700/70"
          }`}
        >
          <Scan className="w-3 h-3" />
          <span className="hidden sm:inline">Fit Width</span>
        </button>

        <button
          type="button"
          onClick={onFitPage}
          title="Fit to page"
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
            fitMode === "fit-page"
              ? "bg-indigo-600 text-white"
              : "text-surface-600 dark:text-surface-300 hover:bg-surface-200/70 dark:hover:bg-surface-700/70"
          }`}
        >
          <Maximize2 className="w-3 h-3" />
          <span className="hidden sm:inline">Fit Page</span>
        </button>
      </div>
    </div>
  );
};
