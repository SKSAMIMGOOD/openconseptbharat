"use client";

import React from "react";
import {
  SunMedium,
  Sliders,
  Palette,
  Zap,
  Contrast,
  RefreshCw,
  Sparkles,
  Image as ImageIcon,
  Printer,
} from "lucide-react";
import type {
  BulkOutputDpi,
  BulkOutputImageFormat,
  BulkProcessingSettings,
  BulkProcessingSettingsUpdate,
} from "@/types/bulk-card-crop";
import {
  BULK_OUTPUT_DPI_OPTIONS,
  BULK_OUTPUT_FORMAT_OPTIONS,
} from "@/constants/bulk-card-crop";
import { DEFAULT_ENHANCEMENT_SETTINGS } from "@/types/document-studio";
import { cn } from "@/lib/utils/cn";

export interface BulkSettingsFormProps {
  idPrefix: string;
  settings: BulkProcessingSettings;
  disabled?: boolean;
  onChange: (updates: BulkProcessingSettingsUpdate) => void;
}

export const BulkSettingsForm: React.FC<BulkSettingsFormProps> = ({
  idPrefix,
  settings,
  disabled = false,
  onChange,
}) => {
  const { dpi, outputFormat, enhancementEnabled, enhancements } = settings;

  const handleSlider = (
    key: "brightness" | "contrast" | "saturation" | "sharpness",
    value: number
  ) => {
    onChange({
      enhancements: {
        [key]: value,
      },
    });
  };

  return (
    <div className="space-y-4">
      {/* Row 1: Output DPI + Output Image Format + Enhancement On/Off */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Output DPI */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-surface-600 dark:text-surface-400 flex items-center gap-1.5">
            <Printer className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
            Output DPI
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {BULK_OUTPUT_DPI_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                disabled={disabled}
                onClick={() => onChange({ dpi: opt.value as BulkOutputDpi })}
                title={opt.description}
                aria-pressed={dpi === opt.value}
                className={cn(
                  "py-2 px-2 rounded-xl text-xs font-bold border transition-colors disabled:opacity-50",
                  dpi === opt.value
                    ? "bg-brand-600 text-white border-brand-600 shadow-xs"
                    : "bg-white dark:bg-surface-800 text-surface-700 dark:text-surface-200 border-surface-200 dark:border-surface-600 hover:bg-surface-50 dark:hover:bg-surface-700"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Output Image Format */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-surface-600 dark:text-surface-400 flex items-center gap-1.5">
            <ImageIcon className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
            Output Image Format
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            {BULK_OUTPUT_FORMAT_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                disabled={disabled}
                onClick={() =>
                  onChange({ outputFormat: opt.value as BulkOutputImageFormat })
                }
                aria-pressed={outputFormat === opt.value}
                className={cn(
                  "py-2 px-2.5 rounded-xl text-xs font-bold border transition-colors disabled:opacity-50 truncate",
                  outputFormat === opt.value
                    ? "bg-brand-600 text-white border-brand-600 shadow-xs"
                    : "bg-white dark:bg-surface-800 text-surface-700 dark:text-surface-200 border-surface-200 dark:border-surface-600 hover:bg-surface-50 dark:hover:bg-surface-700"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Enhancement On / Off */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-surface-600 dark:text-surface-400 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
            Enhancement
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              disabled={disabled}
              onClick={() => onChange({ enhancementEnabled: true })}
              aria-pressed={enhancementEnabled}
              className={cn(
                "py-2 px-3 rounded-xl text-xs font-bold border transition-colors disabled:opacity-50",
                enhancementEnabled
                  ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                  : "bg-white dark:bg-surface-800 text-surface-700 dark:text-surface-200 border-surface-200 dark:border-surface-600 hover:bg-surface-50 dark:hover:bg-surface-700"
              )}
            >
              On
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onChange({ enhancementEnabled: false })}
              aria-pressed={!enhancementEnabled}
              className={cn(
                "py-2 px-3 rounded-xl text-xs font-bold border transition-colors disabled:opacity-50",
                !enhancementEnabled
                  ? "bg-surface-800 dark:bg-surface-200 text-white dark:text-surface-900 border-surface-800 dark:border-surface-200 shadow-xs"
                  : "bg-white dark:bg-surface-800 text-surface-700 dark:text-surface-200 border-surface-200 dark:border-surface-600 hover:bg-surface-50 dark:hover:bg-surface-700"
              )}
            >
              Off
            </button>
          </div>
        </div>
      </div>

      {/* Row 2: Enhancement Sliders (Document Studio ranges & defaults) */}
      <div
        className={cn(
          "rounded-xl border border-surface-200/80 dark:border-surface-700/80 bg-surface-50/70 dark:bg-surface-900/50 p-3.5 space-y-3 transition-opacity",
          !enhancementEnabled && "opacity-55"
        )}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* Brightness (-100 to +100, default -6) */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <label
                htmlFor={`${idPrefix}-brightness`}
                className="font-semibold text-surface-700 dark:text-surface-300 flex items-center gap-1.5"
              >
                <SunMedium className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>Brightness</span>
              </label>
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-[11px] font-bold text-surface-800 dark:text-surface-200">
                  {enhancements.brightness > 0
                    ? `+${enhancements.brightness}`
                    : enhancements.brightness}
                </span>
                {enhancements.brightness !==
                  DEFAULT_ENHANCEMENT_SETTINGS.brightness && (
                  <button
                    type="button"
                    disabled={disabled || !enhancementEnabled}
                    onClick={() =>
                      handleSlider(
                        "brightness",
                        DEFAULT_ENHANCEMENT_SETTINGS.brightness
                      )
                    }
                    className="text-[10px] text-surface-400 hover:text-brand-600 disabled:opacity-40"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>
            <input
              id={`${idPrefix}-brightness`}
              type="range"
              min={-100}
              max={100}
              step={1}
              disabled={disabled || !enhancementEnabled}
              value={enhancements.brightness}
              onChange={(e) =>
                handleSlider("brightness", Number(e.target.value))
              }
              className="w-full h-1.5 bg-surface-200 dark:bg-surface-700 rounded-lg appearance-none cursor-pointer accent-brand-600 disabled:cursor-not-allowed"
            />
          </div>

          {/* Contrast (-100 to +100, default +33) */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <label
                htmlFor={`${idPrefix}-contrast`}
                className="font-semibold text-surface-700 dark:text-surface-300 flex items-center gap-1.5"
              >
                <Sliders className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                <span>Contrast</span>
              </label>
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-[11px] font-bold text-surface-800 dark:text-surface-200">
                  {enhancements.contrast > 0
                    ? `+${enhancements.contrast}`
                    : enhancements.contrast}
                </span>
                {enhancements.contrast !==
                  DEFAULT_ENHANCEMENT_SETTINGS.contrast && (
                  <button
                    type="button"
                    disabled={disabled || !enhancementEnabled}
                    onClick={() =>
                      handleSlider(
                        "contrast",
                        DEFAULT_ENHANCEMENT_SETTINGS.contrast
                      )
                    }
                    className="text-[10px] text-surface-400 hover:text-brand-600 disabled:opacity-40"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>
            <input
              id={`${idPrefix}-contrast`}
              type="range"
              min={-100}
              max={100}
              step={1}
              disabled={disabled || !enhancementEnabled}
              value={enhancements.contrast}
              onChange={(e) => handleSlider("contrast", Number(e.target.value))}
              className="w-full h-1.5 bg-surface-200 dark:bg-surface-700 rounded-lg appearance-none cursor-pointer accent-brand-600 disabled:cursor-not-allowed"
            />
          </div>

          {/* Saturation (-100 to +100, default +33) */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <label
                htmlFor={`${idPrefix}-saturation`}
                className="font-semibold text-surface-700 dark:text-surface-300 flex items-center gap-1.5"
              >
                <Palette className="w-3.5 h-3.5 text-purple-500 shrink-0" />
                <span>Saturation</span>
              </label>
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-[11px] font-bold text-surface-800 dark:text-surface-200">
                  {enhancements.saturation > 0
                    ? `+${enhancements.saturation}`
                    : enhancements.saturation}
                </span>
                {enhancements.saturation !==
                  DEFAULT_ENHANCEMENT_SETTINGS.saturation && (
                  <button
                    type="button"
                    disabled={disabled || !enhancementEnabled}
                    onClick={() =>
                      handleSlider(
                        "saturation",
                        DEFAULT_ENHANCEMENT_SETTINGS.saturation
                      )
                    }
                    className="text-[10px] text-surface-400 hover:text-brand-600 disabled:opacity-40"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>
            <input
              id={`${idPrefix}-saturation`}
              type="range"
              min={-100}
              max={100}
              step={1}
              disabled={disabled || !enhancementEnabled}
              value={enhancements.saturation}
              onChange={(e) =>
                handleSlider("saturation", Number(e.target.value))
              }
              className="w-full h-1.5 bg-surface-200 dark:bg-surface-700 rounded-lg appearance-none cursor-pointer accent-brand-600 disabled:cursor-not-allowed"
            />
          </div>

          {/* Sharpness (0 to 100, default +33) */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <label
                htmlFor={`${idPrefix}-sharpness`}
                className="font-semibold text-surface-700 dark:text-surface-300 flex items-center gap-1.5"
              >
                <Zap className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>Sharpness</span>
              </label>
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-[11px] font-bold text-surface-800 dark:text-surface-200">
                  {enhancements.sharpness > 0
                    ? `+${enhancements.sharpness}`
                    : enhancements.sharpness}
                </span>
                {enhancements.sharpness !==
                  DEFAULT_ENHANCEMENT_SETTINGS.sharpness && (
                  <button
                    type="button"
                    disabled={disabled || !enhancementEnabled}
                    onClick={() =>
                      handleSlider(
                        "sharpness",
                        DEFAULT_ENHANCEMENT_SETTINGS.sharpness
                      )
                    }
                    className="text-[10px] text-surface-400 hover:text-brand-600 disabled:opacity-40"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>
            <input
              id={`${idPrefix}-sharpness`}
              type="range"
              min={0}
              max={100}
              step={1}
              disabled={disabled || !enhancementEnabled}
              value={enhancements.sharpness}
              onChange={(e) =>
                handleSlider("sharpness", Number(e.target.value))
              }
              className="w-full h-1.5 bg-surface-200 dark:bg-surface-700 rounded-lg appearance-none cursor-pointer accent-brand-600 disabled:cursor-not-allowed"
            />
          </div>
        </div>

        {/* Grayscale & Invert Toggles (reuse existing Document Studio pixel engine flags) */}
        <div className="pt-2 border-t border-surface-200/70 dark:border-surface-700/70 flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            disabled={disabled || !enhancementEnabled}
            onClick={() =>
              onChange({
                enhancements: { grayscale: !enhancements.grayscale },
              })
            }
            className={cn(
              "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold transition-colors disabled:opacity-50",
              enhancements.grayscale
                ? "bg-surface-900 text-white border-surface-900 dark:bg-surface-100 dark:text-surface-900"
                : "bg-white dark:bg-surface-800 text-surface-700 dark:text-surface-300 border-surface-200 dark:border-surface-600 hover:bg-surface-100"
            )}
          >
            <Contrast className="w-3 h-3" />
            <span>Grayscale (B&amp;W): {enhancements.grayscale ? "ON" : "OFF"}</span>
          </button>

          <button
            type="button"
            disabled={disabled || !enhancementEnabled}
            onClick={() =>
              onChange({
                enhancements: { invert: !enhancements.invert },
              })
            }
            className={cn(
              "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold transition-colors disabled:opacity-50",
              enhancements.invert
                ? "bg-indigo-600 text-white border-indigo-600"
                : "bg-white dark:bg-surface-800 text-surface-700 dark:text-surface-300 border-surface-200 dark:border-surface-600 hover:bg-surface-100"
            )}
          >
            <RefreshCw className="w-3 h-3" />
            <span>Invert: {enhancements.invert ? "ON" : "OFF"}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
