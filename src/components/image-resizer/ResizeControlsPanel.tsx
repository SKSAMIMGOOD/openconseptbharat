"use client";

import React, { useId, useState, useEffect, useMemo } from "react";
import {
  Lock,
  Unlock,
  Maximize2,
  RotateCcw,
  AlertTriangle,
  AlertCircle,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import type { ResizeOperationState, ResizeUnit } from "@/types/image-resizer";
import {
  resolveResizeOutput,
  computeProportionalDimension,
  SUPPORTED_RESIZE_DPI_PRESETS,
} from "@/lib/image/resize-engine";
import { mmToUnit, unitToMm } from "@/lib/crop/unit-converter";
import { pixelsToMm } from "@/lib/photo-studio/dpi-calculator";

export interface ResizeControlsPanelProps {
  state: ResizeOperationState;
  effectiveSourceWidth: number;
  effectiveSourceHeight: number;
  onChange: (next: ResizeOperationState) => void;
  onResetResize: () => void;
}

const UNITS: Array<{ value: ResizeUnit; label: string }> = [
  { value: "px", label: "px" },
  { value: "mm", label: "mm" },
  { value: "cm", label: "cm" },
  { value: "inch", label: "inch" },
];

export const ResizeControlsPanel: React.FC<ResizeControlsPanelProps> = ({
  state,
  effectiveSourceWidth,
  effectiveSourceHeight,
  onChange,
  onResetResize,
}) => {
  const widthId = useId();
  const heightId = useId();
  const unitId = useId();
  const dpiId = useId();

  // Raw string buffers allow smooth typing (clearing, decimals) before blur/commit
  const [widthStr, setWidthStr] = useState<string>(String(state.width || ""));
  const [heightStr, setHeightStr] = useState<string>(String(state.height || ""));
  const [dpiStr, setDpiStr] = useState<string>(String(state.dpi || 300));

  useEffect(() => {
    setWidthStr(state.width > 0 ? String(state.width) : "");
  }, [state.width]);

  useEffect(() => {
    setHeightStr(state.height > 0 ? String(state.height) : "");
  }, [state.height]);

  useEffect(() => {
    setDpiStr(state.dpi > 0 ? String(state.dpi) : "");
  }, [state.dpi]);

  const sourceAspectRatio = useMemo(() => {
    return effectiveSourceWidth / Math.max(1, effectiveSourceHeight);
  }, [effectiveSourceWidth, effectiveSourceHeight]);

  const resolution = useMemo(() => {
    return resolveResizeOutput({
      resizeEnabled: state.enabled,
      width: state.width,
      height: state.height,
      unit: state.unit,
      dpi: state.dpi,
      effectiveSourceWidth,
      effectiveSourceHeight,
    });
  }, [
    state.enabled,
    state.width,
    state.height,
    state.unit,
    state.dpi,
    effectiveSourceWidth,
    effectiveSourceHeight,
  ]);

  const toggleEnabled = () => {
    onChange({ ...state, enabled: !state.enabled });
  };

  const handleWidthInput = (raw: string) => {
    setWidthStr(raw);
    if (raw.trim() === "") {
      onChange({ ...state, width: 0, isCustomModified: true });
      return;
    }
    const parsed = parseFloat(raw);
    if (!Number.isFinite(parsed) || parsed < 0) return;

    const nextWidth = state.unit === "px" ? Math.round(parsed) : parsed;
    if (state.maintainAspectRatio && nextWidth > 0) {
      const computedHeight = computeProportionalDimension(
        nextWidth,
        "width",
        sourceAspectRatio,
        state.unit
      );
      setHeightStr(String(computedHeight));
      onChange({
        ...state,
        width: nextWidth,
        height: computedHeight,
        isCustomModified: true,
      });
    } else {
      onChange({ ...state, width: nextWidth, isCustomModified: true });
    }
  };

  const handleHeightInput = (raw: string) => {
    setHeightStr(raw);
    if (raw.trim() === "") {
      onChange({ ...state, height: 0, isCustomModified: true });
      return;
    }
    const parsed = parseFloat(raw);
    if (!Number.isFinite(parsed) || parsed < 0) return;

    const nextHeight = state.unit === "px" ? Math.round(parsed) : parsed;
    if (state.maintainAspectRatio && nextHeight > 0) {
      const computedWidth = computeProportionalDimension(
        nextHeight,
        "height",
        sourceAspectRatio,
        state.unit
      );
      setWidthStr(String(computedWidth));
      onChange({
        ...state,
        width: computedWidth,
        height: nextHeight,
        isCustomModified: true,
      });
    } else {
      onChange({ ...state, height: nextHeight, isCustomModified: true });
    }
  };

  const handleWidthBlur = () => {
    if (state.width > 0) {
      setWidthStr(String(state.width));
    }
  };

  const handleHeightBlur = () => {
    if (state.height > 0) {
      setHeightStr(String(state.height));
    }
  };

  const handleUnitChange = (nextUnit: ResizeUnit) => {
    if (nextUnit === state.unit) return;
    const validDpi = state.dpi > 0 ? state.dpi : 300;

    let nextW = state.width;
    let nextH = state.height;

    if (nextUnit === "px") {
      // Convert current physical dimensions -> exact pixels at current DPI
      const currentRes = resolveResizeOutput({
        resizeEnabled: true,
        width: state.width,
        height: state.height,
        unit: state.unit,
        dpi: validDpi,
        effectiveSourceWidth,
        effectiveSourceHeight,
      });
      nextW = currentRes.widthPx > 0 ? currentRes.widthPx : effectiveSourceWidth;
      nextH = currentRes.heightPx > 0 ? currentRes.heightPx : effectiveSourceHeight;
    } else if (state.unit === "px") {
      // Convert px -> physical unit at current DPI
      const wMm = pixelsToMm(state.width > 0 ? state.width : effectiveSourceWidth, validDpi);
      const hMm = pixelsToMm(state.height > 0 ? state.height : effectiveSourceHeight, validDpi);
      nextW = Number(mmToUnit(wMm, nextUnit).toFixed(2));
      nextH = Number(mmToUnit(hMm, nextUnit).toFixed(2));
    } else {
      // Physical -> physical conversion
      const wMm = unitToMm(state.width, state.unit);
      const hMm = unitToMm(state.height, state.unit);
      nextW = Number(mmToUnit(wMm, nextUnit).toFixed(2));
      nextH = Number(mmToUnit(hMm, nextUnit).toFixed(2));
    }

    onChange({
      ...state,
      unit: nextUnit,
      width: nextW,
      height: nextH,
    });
  };

  const handleDpiInput = (raw: string) => {
    setDpiStr(raw);
    if (raw.trim() === "") {
      onChange({ ...state, dpi: 0 });
      return;
    }
    const parsed = parseInt(raw, 10);
    if (!Number.isFinite(parsed)) return;
    // Changing DPI while unit is "px" never alters width/height pixels
    onChange({ ...state, dpi: parsed });
  };

  const handleDpiBlur = () => {
    if (!state.dpi || state.dpi <= 0) {
      setDpiStr("300");
      onChange({ ...state, dpi: 300 });
    } else {
      setDpiStr(String(state.dpi));
    }
  };

  const validationError =
    resolution.errors.width ||
    resolution.errors.height ||
    resolution.errors.dpi ||
    resolution.errors.general;

  return (
    <section
      aria-labelledby="resize-section-heading"
      className="bg-white dark:bg-surface-900 rounded-2xl border border-surface-200 dark:border-surface-800 p-5 shadow-xs space-y-4"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-brand-50 dark:bg-brand-950/50 text-brand-600 dark:text-brand-400 flex items-center justify-center border border-brand-200/60 dark:border-brand-800/60">
            <Maximize2 className="w-4 h-4" />
          </div>
          <div>
            <h3
              id="resize-section-heading"
              className="text-sm font-bold text-surface-900 dark:text-surface-100"
            >
              Resize
            </h3>
            <p className="text-xs text-surface-500 dark:text-surface-400">
              Set exact output width, height, unit &amp; DPI
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={state.enabled}
          aria-label="Enable Resize"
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
          {/* Width, Aspect Lock, Height */}
          <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-2">
            <div className="min-w-0">
              <label
                htmlFor={widthId}
                className="block text-xs font-semibold text-surface-700 dark:text-surface-300 mb-1"
              >
                Width ({state.unit})
              </label>
              <input
                id={widthId}
                type="number"
                min={state.unit === "px" ? 1 : 0.01}
                step={state.unit === "px" ? 1 : "any"}
                value={widthStr}
                onChange={(e) => handleWidthInput(e.target.value)}
                onBlur={handleWidthBlur}
                className="w-full rounded-xl border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-3 py-2 text-sm text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            <button
              type="button"
              onClick={() =>
                onChange({
                  ...state,
                  maintainAspectRatio: !state.maintainAspectRatio,
                })
              }
              aria-pressed={state.maintainAspectRatio}
              aria-label={
                state.maintainAspectRatio
                  ? "Unlock resize aspect ratio"
                  : "Lock resize aspect ratio"
              }
              title={
                state.maintainAspectRatio
                  ? "Aspect ratio locked"
                  : "Aspect ratio unlocked"
              }
              className={cn(
                "h-9.5 w-9.5 rounded-xl border flex items-center justify-center transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500",
                state.maintainAspectRatio
                  ? "border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300"
                  : "border-surface-300 dark:border-surface-700 text-surface-500 hover:bg-surface-50 dark:hover:bg-surface-800"
              )}
            >
              {state.maintainAspectRatio ? (
                <Lock className="w-4 h-4" />
              ) : (
                <Unlock className="w-4 h-4" />
              )}
            </button>

            <div className="min-w-0">
              <label
                htmlFor={heightId}
                className="block text-xs font-semibold text-surface-700 dark:text-surface-300 mb-1"
              >
                Height ({state.unit})
              </label>
              <input
                id={heightId}
                type="number"
                min={state.unit === "px" ? 1 : 0.01}
                step={state.unit === "px" ? 1 : "any"}
                value={heightStr}
                onChange={(e) => handleHeightInput(e.target.value)}
                onBlur={handleHeightBlur}
                className="w-full rounded-xl border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-3 py-2 text-sm text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
          </div>

          {!state.maintainAspectRatio && (
            <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-amber-800 dark:text-amber-200 text-[11px] flex items-start gap-2">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>Aspect ratio is unlocked. Output may appear stretched.</span>
            </div>
          )}

          {/* Unit & DPI */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor={unitId}
                className="block text-xs font-semibold text-surface-700 dark:text-surface-300 mb-1"
              >
                Unit
              </label>
              <select
                id={unitId}
                value={state.unit}
                onChange={(e) => handleUnitChange(e.target.value as ResizeUnit)}
                className="w-full rounded-xl border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-3 py-2 text-sm text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                {UNITS.map((u) => (
                  <option key={u.value} value={u.value}>
                    {u.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor={dpiId}
                className="block text-xs font-semibold text-surface-700 dark:text-surface-300 mb-1"
              >
                DPI (Resolution)
              </label>
              <input
                id={dpiId}
                type="number"
                min={30}
                max={2400}
                value={dpiStr}
                onChange={(e) => handleDpiInput(e.target.value)}
                onBlur={handleDpiBlur}
                className="w-full rounded-xl border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-3 py-2 text-sm text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
          </div>

          {/* DPI Quick Presets */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-surface-500 dark:text-surface-400 mr-1">
              DPI presets:
            </span>
            {SUPPORTED_RESIZE_DPI_PRESETS.map((presetDpi) => (
              <button
                key={presetDpi}
                type="button"
                onClick={() => onChange({ ...state, dpi: presetDpi })}
                className={cn(
                  "px-2 py-1 rounded-lg text-[11px] font-mono font-semibold border transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500",
                  state.dpi === presetDpi
                    ? "border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300"
                    : "border-surface-200 dark:border-surface-700 text-surface-600 dark:text-surface-400 hover:bg-surface-50 dark:hover:bg-surface-800"
                )}
              >
                {presetDpi}
              </button>
            ))}
          </div>

          {/* Validation Error or Live Calculated Output Readout */}
          {validationError ? (
            <div
              role="alert"
              className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-800 dark:text-rose-200 text-xs flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{validationError}</span>
            </div>
          ) : (
            <div className="p-2.5 rounded-xl bg-surface-50 dark:bg-surface-950/60 border border-surface-200/80 dark:border-surface-800 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-surface-600 dark:text-surface-300 font-mono">
                {state.unit === "px"
                  ? `Output: ${resolution.widthPx} × ${resolution.heightPx} px`
                  : `${state.width} × ${state.height} ${state.unit} @ ${state.dpi} DPI → ${resolution.widthPx} × ${resolution.heightPx} px`}
              </span>
              <button
                type="button"
                onClick={onResetResize}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-surface-600 dark:text-surface-400 hover:text-brand-600 dark:hover:text-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-500 rounded px-1.5 py-0.5"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset Resize</span>
              </button>
            </div>
          )}

          <p className="text-[11px] text-surface-500 dark:text-surface-400 leading-relaxed">
            {state.unit === "px"
              ? "Pixel dimensions are independent of DPI. DPI applies to physical units (mm, cm, inch) and JPEG/PNG metadata."
              : `Physical dimensions in ${state.unit} convert to ${resolution.widthPx} × ${resolution.heightPx} px at ${state.dpi} DPI.`}
          </p>
        </div>
      )}
    </section>
  );
};
