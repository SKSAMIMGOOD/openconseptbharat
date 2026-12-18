"use client";

import React, { useId } from "react";
import { Gauge, Info, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import type { SupportedImageFormat } from "@/types/image-engine";
import type {
  CompressionOperationState,
  CompressionQualityMode,
  CompressionSizeMode,
} from "@/types/image-resizer";
import { validateCompressionRange } from "@/lib/image/target-compression";

export interface CompressionControlsPanelProps {
  state: CompressionOperationState;
  onChange: (next: CompressionOperationState) => void;
}

const FORMAT_OPTIONS: Array<{ value: SupportedImageFormat; label: string }> = [
  { value: "image/jpeg", label: "JPEG" },
  { value: "image/png", label: "PNG" },
  { value: "image/webp", label: "WebP" },
];

const SIZE_MODES: Array<{ value: CompressionSizeMode; label: string }> = [
  { value: "none", label: "No target" },
  { value: "max", label: "Maximum size" },
  { value: "range", label: "Size range" },
];

const QUALITY_MODES: Array<{
  value: CompressionQualityMode;
  label: string;
}> = [
  { value: "smart", label: "Smart" },
  { value: "lossless", label: "Lossless" },
  { value: "manual", label: "Manual" },
];

export const CompressionControlsPanel: React.FC<CompressionControlsPanelProps> = ({
  state,
  onChange,
}) => {
  const formatId = useId();
  const maxKbId = useId();
  const minRangeId = useId();
  const maxRangeId = useId();
  const manualQualityId = useId();

  const isPng = state.format === "image/png";
  const rangeError = state.enabled
    ? validateCompressionRange(
        state.sizeMode,
        state.maxSizeKB,
        state.minRangeKB,
        state.maxRangeKB
      )
    : null;

  const toggleEnabled = () => {
    onChange({ ...state, enabled: !state.enabled });
  };

  const handleFormatChange = (nextFormat: SupportedImageFormat) => {
    let nextQualityMode = state.qualityMode;
    // JPEG and native Canvas WebP do not provide true lossless encoding
    if (nextFormat !== "image/png" && state.qualityMode === "lossless") {
      nextQualityMode = "smart";
    } else if (nextFormat === "image/png" && state.qualityMode === "manual") {
      nextQualityMode = "lossless";
    }
    onChange({
      ...state,
      format: nextFormat,
      qualityMode: nextQualityMode,
    });
  };

  return (
    <section
      aria-labelledby="compress-section-heading"
      className="bg-white dark:bg-surface-900 rounded-2xl border border-surface-200 dark:border-surface-800 p-5 shadow-xs space-y-4"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-brand-50 dark:bg-brand-950/50 text-brand-600 dark:text-brand-400 flex items-center justify-center border border-brand-200/60 dark:border-brand-800/60">
            <Gauge className="w-4 h-4" />
          </div>
          <div>
            <h3
              id="compress-section-heading"
              className="text-sm font-bold text-surface-900 dark:text-surface-100"
            >
              Compress
            </h3>
            <p className="text-xs text-surface-500 dark:text-surface-400">
              Control output format, quality &amp; target KB
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={state.enabled}
          aria-label="Enable Compress"
          onClick={toggleEnabled}
          className={cn(
            "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2",
            state.enabled ? "bg-brand-600" : "bg-surface-300 dark:bg-surface-700"
          )}
        >
          <span
            className={cn(
              "pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform",
              state.enabled ? "translate-x-5" : "translate-x-0"
            )}
          />
        </button>
      </div>

      {state.enabled && (
        <div className="pt-3 border-t border-surface-100 dark:border-surface-800 space-y-4">
          {/* Output Format */}
          <div>
            <label
              htmlFor={formatId}
              className="block text-xs font-semibold text-surface-700 dark:text-surface-300 mb-1.5"
            >
              Output Format
            </label>
            <div
              id={formatId}
              className="grid grid-cols-3 gap-2"
              role="group"
              aria-label="Output format"
            >
              {FORMAT_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={state.format === opt.value}
                  onClick={() => handleFormatChange(opt.value)}
                  className={cn(
                    "py-2 px-3 rounded-xl text-xs font-semibold border transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500",
                    state.format === opt.value
                      ? "border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300"
                      : "border-surface-200 dark:border-surface-700 text-surface-700 dark:text-surface-300 hover:bg-surface-50 dark:hover:bg-surface-800"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Target File Size Mode */}
          <div>
            <span className="block text-xs font-semibold text-surface-700 dark:text-surface-300 mb-1.5">
              Target File Size (1 KB = 1024 bytes)
            </span>
            <div
              className="grid grid-cols-3 gap-2"
              role="group"
              aria-label="Target file size mode"
            >
              {SIZE_MODES.map((mode) => (
                <button
                  key={mode.value}
                  type="button"
                  aria-pressed={state.sizeMode === mode.value}
                  onClick={() => onChange({ ...state, sizeMode: mode.value })}
                  className={cn(
                    "py-2 px-2.5 rounded-xl text-xs font-semibold border transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500",
                    state.sizeMode === mode.value
                      ? "border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300"
                      : "border-surface-200 dark:border-surface-700 text-surface-700 dark:text-surface-300 hover:bg-surface-50 dark:hover:bg-surface-800"
                  )}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>

          {state.sizeMode === "max" && (
            <div>
              <label
                htmlFor={maxKbId}
                className="block text-xs font-semibold text-surface-700 dark:text-surface-300 mb-1"
              >
                Maximum Size (KB)
              </label>
              <input
                id={maxKbId}
                type="number"
                min={1}
                step={1}
                value={state.maxSizeKB || ""}
                onChange={(e) =>
                  onChange({
                    ...state,
                    maxSizeKB: Math.max(0, parseInt(e.target.value, 10) || 0),
                  })
                }
                className="w-full rounded-xl border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-3 py-2 text-sm text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
          )}

          {state.sizeMode === "range" && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor={minRangeId}
                  className="block text-xs font-semibold text-surface-700 dark:text-surface-300 mb-1"
                >
                  Min Size (KB)
                </label>
                <input
                  id={minRangeId}
                  type="number"
                  min={1}
                  step={1}
                  value={state.minRangeKB || ""}
                  onChange={(e) =>
                    onChange({
                      ...state,
                      minRangeKB: Math.max(0, parseInt(e.target.value, 10) || 0),
                    })
                  }
                  className="w-full rounded-xl border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-3 py-2 text-sm text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
              <div>
                <label
                  htmlFor={maxRangeId}
                  className="block text-xs font-semibold text-surface-700 dark:text-surface-300 mb-1"
                >
                  Max Size (KB)
                </label>
                <input
                  id={maxRangeId}
                  type="number"
                  min={1}
                  step={1}
                  value={state.maxRangeKB || ""}
                  onChange={(e) =>
                    onChange({
                      ...state,
                      maxRangeKB: Math.max(0, parseInt(e.target.value, 10) || 0),
                    })
                  }
                  className="w-full rounded-xl border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-3 py-2 text-sm text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
            </div>
          )}

          {rangeError && (
            <div
              role="alert"
              className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-800 dark:text-rose-200 text-xs flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{rangeError}</span>
            </div>
          )}

          {/* Quality Mode */}
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-surface-700 dark:text-surface-300">
              Quality Mode
            </span>
            <div
              className="grid grid-cols-3 gap-2"
              role="group"
              aria-label="Quality mode"
            >
              {QUALITY_MODES.map((qm) => {
                const isDisabled =
                  (qm.value === "lossless" && !isPng) ||
                  (qm.value === "manual" && isPng);
                return (
                  <button
                    key={qm.value}
                    type="button"
                    disabled={isDisabled}
                    aria-pressed={state.qualityMode === qm.value}
                    title={
                      qm.value === "lossless" && !isPng
                        ? "Lossless encoding is only available for PNG"
                        : qm.value === "manual" && isPng
                        ? "PNG does not support lossy quality percentages"
                        : undefined
                    }
                    onClick={() => onChange({ ...state, qualityMode: qm.value })}
                    className={cn(
                      "py-2 px-2 rounded-xl text-xs font-semibold border transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500",
                      isDisabled
                        ? "opacity-40 cursor-not-allowed border-surface-200 dark:border-surface-800 text-surface-400"
                        : state.qualityMode === qm.value
                        ? "border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300"
                        : "border-surface-200 dark:border-surface-700 text-surface-700 dark:text-surface-300 hover:bg-surface-50 dark:hover:bg-surface-800"
                    )}
                  >
                    {qm.label}
                  </button>
                );
              })}
            </div>

            {isPng && (
              <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-amber-800 dark:text-amber-200 text-[11px] flex items-start gap-2">
                <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>
                  PNG uses lossless encoding and cannot use JPEG-style quality reduction for target KB. Select JPEG or WebP for lossy compression.
                </span>
              </div>
            )}

            {!isPng && state.qualityMode === "manual" && (
              <div className="pt-1">
                <div className="flex items-center justify-between text-xs font-medium text-surface-700 dark:text-surface-300 mb-1">
                  <label htmlFor={manualQualityId}>Manual Quality</label>
                  <span className="font-mono font-semibold">
                    {state.manualQuality}%
                  </span>
                </div>
                <input
                  id={manualQualityId}
                  type="range"
                  min={10}
                  max={100}
                  step={1}
                  value={state.manualQuality}
                  onChange={(e) =>
                    onChange({
                      ...state,
                      manualQuality: parseInt(e.target.value, 10) || 92,
                    })
                  }
                  className="w-full accent-brand-600 cursor-pointer"
                />
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
