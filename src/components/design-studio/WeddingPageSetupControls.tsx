"use client";

import React, { useState, useEffect } from "react";
import {
  Maximize2,
  RectangleVertical,
  RectangleHorizontal,
  Layers,
  AlertCircle,
} from "lucide-react";
import {
  WEDDING_CARD_PRESETS,
  type DimensionPreset,
} from "@/constants/design-dimensions";
import type { DesignOrientation, PhysicalDimensions } from "@/types/design-studio";
import {
  type WeddingPageSetupState,
  type WeddingSizeUnit,
  createCustomWeddingPhysicalDimensions,
  formatMmDisplay,
  isSquareDimensions,
  mmToInchesDisplay,
  resolveOrientedDimensionsMm,
  validateWeddingDimensionInput,
} from "@/lib/design-studio/wedding-sizing";

export interface WeddingPageSetupControlsProps {
  value: WeddingPageSetupState;
  onChange: (next: WeddingPageSetupState) => void;
  /** Whether to show the 1-page / 2-page selector (true in Gallery, false in in-editor Resize) */
  showPageCount?: boolean;
  /** Optional compact heading */
  heading?: string;
  /** Optional callback to report custom input validity */
  onValidityChange?: (isValid: boolean) => void;
  /** Optional preset list override (defaults to WEDDING_CARD_PRESETS) */
  presets?: readonly DimensionPreset[];
  /** Optional custom PhysicalDimensions factory override */
  createCustomDimensions?: (widthMm: number, heightMm: number) => PhysicalDimensions;
  /** Optional short label formatter for presets */
  getPresetLabel?: (preset: DimensionPreset) => string;
  className?: string;
}

function getShortPresetLabel(preset: DimensionPreset): string {
  switch (preset.id) {
    case "wedding-card-5x7":
      return "5 × 7 in";
    case "wedding-card-4x6":
      return "4 × 6 in";
    case "wedding-card-a5":
      return "A5";
    case "wedding-card-a4":
      return "A4";
    case "wedding-card-6x8":
      return "6 × 8 in";
    case "wedding-card-8x10":
      return "8 × 10 in";
    case "wedding-card-square-6x6":
      return "6 × 6 in Square";
    default:
      return preset.name;
  }
}

export const WeddingPageSetupControls: React.FC<WeddingPageSetupControlsProps> = ({
  value,
  onChange,
  showPageCount = true,
  heading = "Wedding Card Page Setup",
  onValidityChange,
  presets = WEDDING_CARD_PRESETS,
  createCustomDimensions = createCustomWeddingPhysicalDimensions,
  getPresetLabel,
  className = "",
}) => {
  const isCustom = value.presetId === "custom";
  const square = isSquareDimensions(value.dimensions);
  const oriented = resolveOrientedDimensionsMm(value.dimensions, value.orientation);

  // Local text drafts for custom inputs so typing doesn't jump or lose decimals
  const [widthDraft, setWidthDraft] = useState<string>(() =>
    value.displayUnit === "in"
      ? mmToInchesDisplay(oriented.widthMm)
      : formatMmDisplay(oriented.widthMm)
  );
  const [heightDraft, setHeightDraft] = useState<string>(() =>
    value.displayUnit === "in"
      ? mmToInchesDisplay(oriented.heightMm)
      : formatMmDisplay(oriented.heightMm)
  );
  const [widthError, setWidthError] = useState<string | null>(null);
  const [heightError, setHeightError] = useState<string | null>(null);

  // Sync drafts when preset, orientation, or unit changes externally
  useEffect(() => {
    const nextOriented = resolveOrientedDimensionsMm(value.dimensions, value.orientation);
    setWidthDraft(
      value.displayUnit === "in"
        ? mmToInchesDisplay(nextOriented.widthMm)
        : formatMmDisplay(nextOriented.widthMm)
    );
    setHeightDraft(
      value.displayUnit === "in"
        ? mmToInchesDisplay(nextOriented.heightMm)
        : formatMmDisplay(nextOriented.heightMm)
    );
    setWidthError(null);
    setHeightError(null);
    onValidityChange?.(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value.presetId, value.orientation, value.displayUnit]);

  const handleSelectPreset = (preset: DimensionPreset) => {
    const presetSquare = isSquareDimensions(preset);
    onChange({
      ...value,
      presetId: preset.id,
      dimensions: {
        widthMm: preset.widthMm,
        heightMm: preset.heightMm,
        bleedMm: preset.bleedMm,
        safeMarginMm: preset.safeMarginMm,
        targetDpi: preset.targetDpi,
      },
      orientation: presetSquare ? "portrait" : value.orientation,
    });
  };

  const handleSelectCustomMode = () => {
    onChange({
      ...value,
      presetId: "custom",
    });
  };

  const handleOrientationChange = (nextOrientation: DesignOrientation) => {
    if (square) return;
    onChange({
      ...value,
      orientation: nextOrientation,
    });
  };

  const handleUnitChange = (nextUnit: WeddingSizeUnit) => {
    if (nextUnit === value.displayUnit) return;
    onChange({
      ...value,
      displayUnit: nextUnit,
    });
  };

  const handleCustomInputChange = (axis: "width" | "height", raw: string) => {
    if (axis === "width") {
      setWidthDraft(raw);
    } else {
      setHeightDraft(raw);
    }

    const nextWidthRaw = axis === "width" ? raw : widthDraft;
    const nextHeightRaw = axis === "height" ? raw : heightDraft;

    const wResult = validateWeddingDimensionInput(nextWidthRaw, value.displayUnit);
    const hResult = validateWeddingDimensionInput(nextHeightRaw, value.displayUnit);

    setWidthError(wResult.valid ? null : wResult.error || "Invalid width");
    setHeightError(hResult.valid ? null : hResult.error || "Invalid height");

    const bothValid = wResult.valid && hResult.valid;
    onValidityChange?.(bothValid);

    if (bothValid && wResult.valueMm !== undefined && hResult.valueMm !== undefined) {
      const nextOrientation: DesignOrientation =
        wResult.valueMm > hResult.valueMm ? "landscape" : "portrait";
      onChange({
        ...value,
        presetId: "custom",
        dimensions: createCustomDimensions(wResult.valueMm, hResult.valueMm),
        orientation: nextOrientation,
      });
    }
  };

  // Visual preview box aspect ratio (bounded cleanly inside 56x56 container)
  const maxDim = Math.max(oriented.widthMm, oriented.heightMm, 1);
  const previewW = Math.max(16, Math.round((oriented.widthMm / maxDim) * 44));
  const previewH = Math.max(16, Math.round((oriented.heightMm / maxDim) * 44));

  return (
    <div
      className={`rounded-xl border border-surface-200 dark:border-surface-800 bg-white dark:bg-surface-900 p-4 shadow-xs space-y-3.5 ${className}`}
      data-testid="wedding-page-setup-controls"
    >
      {/* Header + Selected Physical Dimensions Readout */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Maximize2 className="w-4 h-4 text-brand-600 dark:text-brand-400" />
          <h3 className="text-xs sm:text-sm font-bold text-surface-900 dark:text-white">
            {heading}
          </h3>
        </div>
        <div className="text-[11px] font-medium text-surface-600 dark:text-surface-300 bg-surface-100 dark:bg-surface-800 px-2.5 py-1 rounded-full">
          {formatMmDisplay(oriented.widthMm)} × {formatMmDisplay(oriented.heightMm)} mm
          <span className="text-surface-400 dark:text-surface-500 mx-1">•</span>
          {mmToInchesDisplay(oriented.widthMm)} × {mmToInchesDisplay(oriented.heightMm)} in
          <span className="text-surface-400 dark:text-surface-500 mx-1">•</span>
          <span className="capitalize">{square ? "Square" : value.orientation}</span>
        </div>
      </div>

      {/* Main Controls Row: Presets + Visual Preview */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex-1 space-y-3">
          {/* Standard Size Presets + Custom Button */}
          <div className="flex flex-wrap items-center gap-1.5">
            {presets.map((preset) => {
              const active = value.presetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset)}
                  title={preset.description}
                  aria-pressed={active}
                  data-testid={`wedding-preset-${preset.id}`}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all border ${
                    active
                      ? "bg-brand-600 text-white border-brand-600 shadow-xs"
                      : "bg-surface-50 dark:bg-surface-800 text-surface-700 dark:text-surface-200 border-surface-200 dark:border-surface-700 hover:border-brand-400 dark:hover:border-brand-500"
                  }`}
                >
                  {getPresetLabel ? getPresetLabel(preset) : getShortPresetLabel(preset)}
                </button>
              );
            })}
            <button
              type="button"
              onClick={handleSelectCustomMode}
              title="Enter custom width and height (20–1000 mm)"
              aria-pressed={isCustom}
              data-testid="wedding-preset-custom"
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all border ${
                isCustom
                  ? "bg-brand-600 text-white border-brand-600 shadow-xs"
                  : "bg-surface-50 dark:bg-surface-800 text-surface-700 dark:text-surface-200 border-surface-200 dark:border-surface-700 hover:border-brand-400 dark:hover:border-brand-500"
              }`}
            >
              Custom
            </button>
          </div>

          {/* Orientation + Page Count Row */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Orientation Toggle */}
            <div className="flex items-center gap-1 bg-surface-100 dark:bg-surface-800 p-0.5 rounded-lg border border-surface-200 dark:border-surface-700">
              <button
                type="button"
                disabled={square}
                onClick={() => handleOrientationChange("portrait")}
                title={
                  square
                    ? "Orientation is fixed for square dimensions"
                    : "Portrait orientation (tall)"
                }
                aria-pressed={!square && value.orientation === "portrait"}
                data-testid="wedding-orientation-portrait"
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                  square
                    ? "opacity-50 cursor-not-allowed text-surface-400"
                    : value.orientation === "portrait"
                    ? "bg-white dark:bg-surface-900 text-brand-600 dark:text-brand-400 shadow-xs"
                    : "text-surface-600 dark:text-surface-300 hover:text-surface-900 dark:hover:text-white"
                }`}
              >
                <RectangleVertical className="w-3.5 h-3.5" />
                <span>Portrait</span>
              </button>
              <button
                type="button"
                disabled={square}
                onClick={() => handleOrientationChange("landscape")}
                title={
                  square
                    ? "Orientation is fixed for square dimensions"
                    : "Landscape orientation (wide)"
                }
                aria-pressed={!square && value.orientation === "landscape"}
                data-testid="wedding-orientation-landscape"
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                  square
                    ? "opacity-50 cursor-not-allowed text-surface-400"
                    : value.orientation === "landscape"
                    ? "bg-white dark:bg-surface-900 text-brand-600 dark:text-brand-400 shadow-xs"
                    : "text-surface-600 dark:text-surface-300 hover:text-surface-900 dark:hover:text-white"
                }`}
              >
                <RectangleHorizontal className="w-3.5 h-3.5" />
                <span>Landscape</span>
              </button>
            </div>

            {/* Single vs Two Page Toggle */}
            {showPageCount && (
              <div className="flex items-center gap-1 bg-surface-100 dark:bg-surface-800 p-0.5 rounded-lg border border-surface-200 dark:border-surface-700">
                <button
                  type="button"
                  onClick={() => onChange({ ...value, pageCount: 1 })}
                  title="Single-page Main Invitation"
                  aria-pressed={value.pageCount === 1}
                  data-testid="wedding-pages-1"
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                    value.pageCount === 1
                      ? "bg-white dark:bg-surface-900 text-brand-600 dark:text-brand-400 shadow-xs"
                      : "text-surface-600 dark:text-surface-300 hover:text-surface-900 dark:hover:text-white"
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>1 Page (Main)</span>
                </button>
                <button
                  type="button"
                  onClick={() => onChange({ ...value, pageCount: 2 })}
                  title="Two pages: Main Invitation + Ceremony Details"
                  aria-pressed={value.pageCount === 2}
                  data-testid="wedding-pages-2"
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                    value.pageCount === 2
                      ? "bg-white dark:bg-surface-900 text-brand-600 dark:text-brand-400 shadow-xs"
                      : "text-surface-600 dark:text-surface-300 hover:text-surface-900 dark:hover:text-white"
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>2 Pages (+Ceremony)</span>
                </button>
              </div>
            )}
          </div>

          {/* Custom Dimensions Inputs (visible when Custom is selected) */}
          {isCustom && (
            <div className="pt-2 border-t border-surface-100 dark:border-surface-800 flex flex-wrap items-start gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-semibold text-surface-500 dark:text-surface-400">
                  Unit
                </label>
                <div className="flex items-center gap-1 bg-surface-100 dark:bg-surface-800 p-0.5 rounded-lg border border-surface-200 dark:border-surface-700">
                  <button
                    type="button"
                    onClick={() => handleUnitChange("mm")}
                    data-testid="wedding-unit-mm"
                    className={`px-2 py-1 rounded text-xs font-semibold ${
                      value.displayUnit === "mm"
                        ? "bg-white dark:bg-surface-900 text-brand-600 dark:text-brand-400 shadow-xs"
                        : "text-surface-600 dark:text-surface-300"
                    }`}
                  >
                    mm
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUnitChange("in")}
                    data-testid="wedding-unit-in"
                    className={`px-2 py-1 rounded text-xs font-semibold ${
                      value.displayUnit === "in"
                        ? "bg-white dark:bg-surface-900 text-brand-600 dark:text-brand-400 shadow-xs"
                        : "text-surface-600 dark:text-surface-300"
                    }`}
                  >
                    in
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1 w-28">
                <label
                  htmlFor="wedding-custom-width"
                  className="text-[11px] font-semibold text-surface-500 dark:text-surface-400"
                >
                  Width ({value.displayUnit})
                </label>
                <input
                  id="wedding-custom-width"
                  type="number"
                  step="any"
                  value={widthDraft}
                  onChange={(e) => handleCustomInputChange("width", e.target.value)}
                  data-testid="wedding-custom-width-input"
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border bg-surface-50 dark:bg-surface-800 text-surface-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500 ${
                    widthError
                      ? "border-red-500"
                      : "border-surface-200 dark:border-surface-700"
                  }`}
                />
                {widthError && (
                  <span className="text-[10px] text-red-600 dark:text-red-400 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3 shrink-0" />
                    {widthError}
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-1 w-28">
                <label
                  htmlFor="wedding-custom-height"
                  className="text-[11px] font-semibold text-surface-500 dark:text-surface-400"
                >
                  Height ({value.displayUnit})
                </label>
                <input
                  id="wedding-custom-height"
                  type="number"
                  step="any"
                  value={heightDraft}
                  onChange={(e) => handleCustomInputChange("height", e.target.value)}
                  data-testid="wedding-custom-height-input"
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border bg-surface-50 dark:bg-surface-800 text-surface-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500 ${
                    heightError
                      ? "border-red-500"
                      : "border-surface-200 dark:border-surface-700"
                  }`}
                />
                {heightError && (
                  <span className="text-[10px] text-red-600 dark:text-red-400 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3 shrink-0" />
                    {heightError}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Compact Visual Page Preview */}
        <div
          className="hidden sm:flex flex-col items-center justify-center px-4 py-2 rounded-lg bg-surface-50 dark:bg-surface-950 border border-surface-200 dark:border-surface-800 min-w-[96px]"
          title={`Page aspect preview (${formatMmDisplay(oriented.widthMm)} × ${formatMmDisplay(oriented.heightMm)} mm)`}
        >
          <div className="w-14 h-14 flex items-center justify-center">
            <div
              className="border-2 border-brand-500 dark:border-brand-400 bg-white dark:bg-surface-800 rounded-xs shadow-xs transition-all duration-150 flex items-center justify-center"
              style={{ width: `${previewW}px`, height: `${previewH}px` }}
            >
              <span className="text-[8px] font-bold text-brand-600 dark:text-brand-300">
                {value.pageCount === 2 ? "2P" : "1P"}
              </span>
            </div>
          </div>
          <span className="text-[10px] font-medium text-surface-500 dark:text-surface-400 mt-1">
            {value.pageCount === 2 ? "2 Pages" : "1 Page"}
          </span>
        </div>
      </div>
    </div>
  );
};
