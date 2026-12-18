"use client";

import React, { useState, useEffect } from "react";
import { Eye, Sparkles, Crop, Download, Check } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { ImagePreview } from "@/components/image-engine/ImagePreview";
import type { CropCoordinates } from "@/types/crop";
import type { OutputValidationSummary } from "@/lib/image/output-validator";
import type {
  CropOperationState,
  OutputSummaryState,
  SourceImageState,
} from "@/types/image-resizer";
import { ImageCropWorkspace } from "./ImageCropWorkspace";
import { OutputValidation } from "./OutputValidation";

export interface OutputPreviewPanelProps {
  source: SourceImageState;
  cropState: CropOperationState;
  onCropChange: (crop: CropCoordinates) => void;
  onAspectLockToggle: (locked: boolean) => void;
  onResetCrop: () => void;
  output: OutputSummaryState;
  outputSizeBytes?: number;
  validation: OutputValidationSummary | null;
  isOutputStale: boolean;
  isProcessing: boolean;
  canDownload: boolean;
  downloadBlockedReason?: string;
  downloadFeedback: string | null;
  onDownload: () => void;
  cropSummary: string | null;
  formatLabel: string;
  formattedSize: string;
}

export const OutputPreviewPanel: React.FC<OutputPreviewPanelProps> = ({
  source,
  cropState,
  onCropChange,
  onAspectLockToggle,
  onResetCrop,
  output,
  outputSizeBytes,
  validation,
  isOutputStale,
  isProcessing,
  canDownload,
  downloadBlockedReason,
  downloadFeedback,
  onDownload,
  cropSummary,
  formatLabel,
  formattedSize,
}) => {
  const [activeTab, setActiveTab] = useState<"crop" | "original" | "processed">(
    cropState.enabled ? "crop" : "original"
  );

  // Auto-focus Crop tab when Crop is enabled; fall back to Original when disabled
  useEffect(() => {
    if (cropState.enabled) {
      setActiveTab("crop");
    } else if (activeTab === "crop") {
      setActiveTab("original");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cropState.enabled]);

  // Auto-focus Processed tab when a new non-stale processed output is generated
  useEffect(() => {
    if (output.previewUrl && output.status === "ready" && !isOutputStale) {
      setActiveTab("processed");
    }
  }, [output.previewUrl, output.status, isOutputStale]);

  const effectiveCrop: CropCoordinates = cropState.region ?? {
    x: 0,
    y: 0,
    width: source.naturalWidth,
    height: source.naturalHeight,
  };

  return (
    <div className="space-y-5 min-w-0">
      {/* Main Preview / Crop Workspace Card */}
      <section
        aria-labelledby="preview-section-heading"
        className="bg-white dark:bg-surface-900 rounded-2xl border border-surface-200 dark:border-surface-800 p-5 shadow-xs space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {activeTab === "crop" ? (
              <Crop className="w-4 h-4 text-brand-600 dark:text-brand-400" />
            ) : (
              <Eye className="w-4 h-4 text-brand-600 dark:text-brand-400" />
            )}
            <h3
              id="preview-section-heading"
              className="text-sm font-bold text-surface-900 dark:text-surface-100"
            >
              {activeTab === "crop"
                ? "Crop Workspace"
                : activeTab === "processed"
                ? "Processed Preview"
                : "Original Preview"}
            </h3>
            {activeTab === "processed" && isOutputStale && output.previewUrl && (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60">
                Outdated
              </span>
            )}
          </div>

          <div
            className="inline-flex rounded-xl bg-surface-100 dark:bg-surface-800 p-1"
            role="tablist"
            aria-label="Preview mode"
          >
            {cropState.enabled && (
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "crop"}
                onClick={() => setActiveTab("crop")}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500",
                  activeTab === "crop"
                    ? "bg-white dark:bg-surface-900 text-surface-900 dark:text-surface-100 shadow-xs"
                    : "text-surface-600 dark:text-surface-400 hover:text-surface-900 dark:hover:text-surface-200"
                )}
              >
                Crop
              </button>
            )}
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "original"}
              onClick={() => setActiveTab("original")}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500",
                activeTab === "original"
                  ? "bg-white dark:bg-surface-900 text-surface-900 dark:text-surface-100 shadow-xs"
                  : "text-surface-600 dark:text-surface-400 hover:text-surface-900 dark:hover:text-surface-200"
              )}
            >
              Original
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "processed"}
              onClick={() => setActiveTab("processed")}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500",
                activeTab === "processed"
                  ? "bg-white dark:bg-surface-900 text-surface-900 dark:text-surface-100 shadow-xs"
                  : "text-surface-600 dark:text-surface-400 hover:text-surface-900 dark:hover:text-surface-200"
              )}
            >
              Processed
            </button>
          </div>
        </div>

        {activeTab === "crop" && cropState.enabled ? (
          <ImageCropWorkspace
            imageUrl={source.validated.previewUrl}
            naturalWidth={source.naturalWidth}
            naturalHeight={source.naturalHeight}
            crop={effectiveCrop}
            aspectLocked={cropState.aspectLocked}
            aspectRatio={cropState.aspectRatio}
            onCropChange={onCropChange}
            onAspectLockToggle={onAspectLockToggle}
            onResetCrop={onResetCrop}
          />
        ) : activeTab === "original" ? (
          <ImagePreview
            imageSource={source.validated.previewUrl}
            dimensions={{
              width: source.naturalWidth,
              height: source.naturalHeight,
              aspectRatio: source.naturalWidth / Math.max(1, source.naturalHeight),
            }}
            fileSize={source.sizeBytes}
            fileName={source.name}
            className="min-h-[320px] sm:min-h-[380px]"
          />
        ) : output.previewUrl && output.outputWidth && output.outputHeight ? (
          <ImagePreview
            imageSource={output.previewUrl}
            dimensions={{
              width: output.outputWidth,
              height: output.outputHeight,
              aspectRatio: output.outputWidth / Math.max(1, output.outputHeight),
            }}
            fileSize={outputSizeBytes}
            fileName={`processed-${source.name}`}
            className="min-h-[320px] sm:min-h-[380px]"
          />
        ) : (
          <div className="min-h-[320px] sm:min-h-[380px] rounded-xl border border-dashed border-surface-300 dark:border-surface-700 bg-surface-50 dark:bg-surface-950/60 flex flex-col items-center justify-center p-6 text-center space-y-2">
            <Sparkles className="w-7 h-7 text-surface-400" />
            <p className="text-sm font-semibold text-surface-700 dark:text-surface-300">
              Processed preview waiting
            </p>
            <p className="text-xs text-surface-500 dark:text-surface-400 max-w-sm">
              Enable Crop, Resize, or Compress and click Process Image to inspect the final rendered output.
            </p>
          </div>
        )}

        {/* Compact Comparison Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-surface-100 dark:border-surface-800 text-xs text-surface-600 dark:text-surface-400">
          <span>
            Original:{" "}
            <strong className="font-mono text-surface-900 dark:text-surface-100">
              {source.naturalWidth} × {source.naturalHeight} px · {formattedSize} · {formatLabel}
            </strong>
          </span>
          {output.dimensionsLabel && output.fileSizeLabel && (
            <span>
              Processed:{" "}
              <strong className="font-mono text-brand-700 dark:text-brand-300">
                {output.dimensionsLabel} · {output.fileSizeLabel} · {output.formatLabel}
              </strong>
            </span>
          )}
        </div>
      </section>

      {/* Output Validation & Summary */}
      <OutputValidation
        validation={validation}
        originalMeta={{
          dimensions: `${source.naturalWidth} × ${source.naturalHeight} px`,
          sizeLabel: formattedSize,
          formatLabel,
        }}
        outputMeta={{
          dimensions: output.dimensionsLabel,
          sizeLabel: output.fileSizeLabel,
          sizeDiffLabel: output.sizeDiffLabel,
          formatLabel: output.formatLabel,
          cropSummary,
        }}
        waitingMessage={output.statusMessage}
      />

      {/* Download Action Card */}
      <section
        aria-labelledby="download-section-heading"
        className="bg-white dark:bg-surface-900 rounded-2xl border border-surface-200 dark:border-surface-800 p-5 shadow-xs space-y-3"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h3
              id="download-section-heading"
              className="text-sm font-bold text-surface-900 dark:text-surface-100"
            >
              Export Result
            </h3>
            {output.dimensionsLabel && output.fileSizeLabel && output.formatLabel ? (
              <p className="text-xs font-mono text-surface-600 dark:text-surface-300">
                {output.fileSizeLabel} · {output.formatLabel} · {output.dimensionsLabel}
              </p>
            ) : (
              <p className="text-xs text-surface-500 dark:text-surface-400">
                Process your image to enable download.
              </p>
            )}
            {validation?.physicalDisplay && (
              <p className="text-[11px] text-surface-500 dark:text-surface-400">
                {validation.physicalDisplay}
              </p>
            )}
          </div>

          <button
            type="button"
            disabled={!canDownload}
            onClick={onDownload}
            aria-label="Download processed image"
            className={cn(
              "w-full sm:w-auto min-w-[190px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2",
              canDownload
                ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
                : "bg-surface-200 dark:bg-surface-800 text-surface-500 dark:text-surface-400 cursor-not-allowed"
            )}
          >
            {downloadFeedback ? (
              <>
                <Check className="w-4 h-4" />
                <span>{downloadFeedback}</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>{isProcessing ? "Processing…" : "Download Image"}</span>
              </>
            )}
          </button>
        </div>

        {!canDownload && downloadBlockedReason && output.status !== "idle" && (
          <p className="text-xs text-amber-700 dark:text-amber-300 font-medium">
            {downloadBlockedReason}
          </p>
        )}

        <div aria-live="polite" className="sr-only">
          {downloadFeedback ?? ""}
        </div>
      </section>
    </div>
  );
};
