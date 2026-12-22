"use client";

import React from "react";
import { Lock, Unlock, RotateCcw, Trash2 } from "lucide-react";
import type {
  DesignDocument,
  DesignPage,
  PageBorderConfig,
  PageBorderPresetId,
} from "@/types/design-studio";
import {
  PAGE_BORDER_PRESETS,
  applyPageBorderToDocument,
  createDefaultPageBorderConfig,
  removePageBorderFromDocument,
} from "@/lib/design-studio/page-borders";

export interface BordersPanelProps {
  document: DesignDocument;
  activePage: DesignPage;
  onDocumentChange: (doc: DesignDocument) => void;
}

const BorderThumbnail: React.FC<{ presetId: PageBorderPresetId }> = ({ presetId }) => {
  switch (presetId) {
    case "single":
      return (
        <svg viewBox="0 0 40 50" className="w-7 h-9 stroke-current fill-none" strokeWidth="2.5">
          <rect x="5" y="5" width="30" height="40" />
        </svg>
      );
    case "double":
      return (
        <svg viewBox="0 0 40 50" className="w-7 h-9 stroke-current fill-none">
          <rect x="4" y="4" width="32" height="42" strokeWidth="2.2" />
          <rect x="8" y="8" width="24" height="34" strokeWidth="1.2" />
        </svg>
      );
    case "triple":
      return (
        <svg viewBox="0 0 40 50" className="w-7 h-9 stroke-current fill-none">
          <rect x="3" y="3" width="34" height="44" strokeWidth="1.8" />
          <rect x="6.5" y="6.5" width="27" height="37" strokeWidth="1" />
          <rect x="10" y="10" width="20" height="30" strokeWidth="1.4" />
        </svg>
      );
    case "rounded":
      return (
        <svg viewBox="0 0 40 50" className="w-7 h-9 stroke-current fill-none" strokeWidth="2.5">
          <rect x="5" y="5" width="30" height="40" rx="7" />
        </svg>
      );
    case "dashed":
      return (
        <svg viewBox="0 0 40 50" className="w-7 h-9 stroke-current fill-none" strokeWidth="2" strokeDasharray="5 3">
          <rect x="5" y="5" width="30" height="40" />
        </svg>
      );
    case "dotted":
      return (
        <svg viewBox="0 0 40 50" className="w-7 h-9 stroke-current fill-none" strokeWidth="2.2" strokeDasharray="1.5 3.5" strokeLinecap="round">
          <rect x="5" y="5" width="30" height="40" />
        </svg>
      );
    case "corner-only":
      return (
        <svg viewBox="0 0 40 50" className="w-7 h-9 stroke-current fill-none" strokeWidth="2.5">
          <path d="M5 14V5h9M26 5h9v9M5 36v9h9M26 45h9v-9" />
        </svg>
      );
    case "top-bottom":
      return (
        <svg viewBox="0 0 40 50" className="w-7 h-9 fill-current">
          <rect x="4" y="5" width="32" height="5" />
          <rect x="4" y="40" width="32" height="5" />
        </svg>
      );
    case "royal":
      return (
        <svg viewBox="0 0 40 50" className="w-7 h-9 stroke-current fill-none">
          <rect x="4" y="4" width="32" height="42" strokeWidth="2" />
          <rect x="8" y="8" width="24" height="34" strokeWidth="1" />
          <circle cx="11" cy="11" r="2" className="fill-current" />
          <circle cx="29" cy="11" r="2" className="fill-current" />
          <circle cx="11" cy="39" r="2" className="fill-current" />
          <circle cx="29" cy="39" r="2" className="fill-current" />
        </svg>
      );
    case "floral":
      return (
        <svg viewBox="0 0 40 50" className="w-7 h-9 stroke-current fill-none">
          <rect x="4" y="4" width="32" height="42" strokeWidth="1.8" />
          <circle cx="9" cy="9" r="3" className="fill-current" />
          <circle cx="31" cy="9" r="3" className="fill-current" />
          <circle cx="9" cy="41" r="3" className="fill-current" />
          <circle cx="31" cy="41" r="3" className="fill-current" />
        </svg>
      );
    case "geometric":
      return (
        <svg viewBox="0 0 40 50" className="w-7 h-9 stroke-current fill-none">
          <rect x="4" y="4" width="32" height="42" strokeWidth="2" />
          <polygon points="4,4 14,4 4,14" className="fill-current" />
          <polygon points="36,46 26,46 36,36" className="fill-current" />
        </svg>
      );
    case "minimal":
      return (
        <svg viewBox="0 0 40 50" className="w-7 h-9 stroke-current fill-none" strokeWidth="1">
          <rect x="6" y="6" width="28" height="38" />
        </svg>
      );
  }
};

export const BordersPanel: React.FC<BordersPanelProps> = ({
  document: doc,
  activePage,
  onDocumentChange,
}) => {
  const defaultConfig = createDefaultPageBorderConfig(doc);
  const activeConfig: PageBorderConfig = activePage.borderConfig || defaultConfig;
  const hasBorder = Boolean(activePage.borderConfig) || activePage.elements.some((e) => e.decorationRole === "page-border");

  const applyConfig = (next: PageBorderConfig) => {
    const updated = applyPageBorderToDocument(doc, activePage.id, next);
    onDocumentChange({
      ...updated,
      pages: updated.pages.map((p) =>
        p.id === activePage.id ? { ...p, borderCustomized: true } : p
      ),
    });
  };

  const handleSelectPreset = (presetId: PageBorderPresetId) => {
    const meta = PAGE_BORDER_PRESETS.find((p) => p.id === presetId);
    const next: PageBorderConfig = {
      ...defaultConfig,
      ...activeConfig,
      ...(meta?.defaults || {}),
      presetId,
      showTop: meta?.defaults?.showTop ?? true,
      showRight: meta?.defaults?.showRight ?? true,
      showBottom: meta?.defaults?.showBottom ?? true,
      showLeft: meta?.defaults?.showLeft ?? true,
    };
    applyConfig(next);
  };

  return (
    <div className="flex flex-col gap-3 text-xs" data-testid="borders-panel">
      {/* 12 Border Presets */}
      <div>
        <span className="text-[11px] font-semibold text-surface-500 uppercase tracking-wider">
          Border Presets
        </span>
        <div className="grid grid-cols-3 gap-1.5 mt-1.5">
          {PAGE_BORDER_PRESETS.map((preset) => {
            const isSelected = activePage.borderConfig?.presetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset.id)}
                title={preset.description}
                className={`flex flex-col items-center gap-1 p-1.5 rounded-lg border text-[10px] font-medium transition-colors ${
                  isSelected
                    ? "bg-brand-50 dark:bg-brand-950/40 border-brand-500 text-brand-700 dark:text-brand-300"
                    : "border-surface-200 dark:border-surface-700 text-surface-600 dark:text-surface-300 hover:bg-surface-50 dark:hover:bg-surface-800"
                }`}
                data-testid={`border-preset-${preset.id}`}
              >
                <BorderThumbnail presetId={preset.id} />
                <span className="truncate max-w-full">{preset.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Border Controls */}
      <div className="border-t border-surface-100 dark:border-surface-800 pt-2.5 flex flex-col gap-2.5">
        <div className="grid grid-cols-2 gap-2">
          <label className="flex items-center justify-between gap-1 text-[11px]">
            <span className="text-surface-500">Primary</span>
            <input
              type="color"
              value={activeConfig.primaryColor}
              onChange={(e) => applyConfig({ ...activeConfig, primaryColor: e.target.value })}
              className="w-6 h-6 p-0 border border-surface-300 rounded cursor-pointer"
            />
          </label>
          <label className="flex items-center justify-between gap-1 text-[11px]">
            <span className="text-surface-500">Secondary</span>
            <input
              type="color"
              value={activeConfig.secondaryColor}
              onChange={(e) => applyConfig({ ...activeConfig, secondaryColor: e.target.value })}
              className="w-6 h-6 p-0 border border-surface-300 rounded cursor-pointer"
            />
          </label>
        </div>

        <div>
          <div className="flex justify-between text-[11px] text-surface-500">
            <span>Thickness</span>
            <span>{activeConfig.thicknessMm.toFixed(1)} mm</span>
          </div>
          <input
            type="range"
            min={0.2}
            max={4}
            step={0.1}
            value={activeConfig.thicknessMm}
            onChange={(e) => applyConfig({ ...activeConfig, thicknessMm: Number(e.target.value) })}
            className="w-full accent-brand-600"
          />
        </div>

        <div>
          <div className="flex justify-between text-[11px] text-surface-500">
            <span>Corner Radius</span>
            <span>{activeConfig.cornerRadiusMm.toFixed(1)} mm</span>
          </div>
          <input
            type="range"
            min={0}
            max={20}
            step={0.5}
            value={activeConfig.cornerRadiusMm}
            onChange={(e) => applyConfig({ ...activeConfig, cornerRadiusMm: Number(e.target.value) })}
            className="w-full accent-brand-600"
          />
        </div>

        <div>
          <div className="flex justify-between text-[11px] text-surface-500">
            <span>Opacity</span>
            <span>{Math.round(activeConfig.opacity * 100)}%</span>
          </div>
          <input
            type="range"
            min={0.1}
            max={1}
            step={0.05}
            value={activeConfig.opacity}
            onChange={(e) => applyConfig({ ...activeConfig, opacity: Number(e.target.value) })}
            className="w-full accent-brand-600"
          />
        </div>

        {(activeConfig.presetId === "double" ||
          activeConfig.presetId === "triple" ||
          activeConfig.presetId === "royal" ||
          activeConfig.presetId === "floral") && (
          <div>
            <div className="flex justify-between text-[11px] text-surface-500">
              <span>Inner Border Spacing</span>
              <span>{activeConfig.innerSpacingMm.toFixed(1)} mm</span>
            </div>
            <input
              type="range"
              min={0.8}
              max={10}
              step={0.2}
              value={activeConfig.innerSpacingMm}
              onChange={(e) => applyConfig({ ...activeConfig, innerSpacingMm: Number(e.target.value) })}
              className="w-full accent-brand-600"
            />
          </div>
        )}

        {(activeConfig.presetId === "royal" ||
          activeConfig.presetId === "floral" ||
          activeConfig.presetId === "geometric" ||
          activeConfig.presetId === "corner-only") && (
          <div>
            <div className="flex justify-between text-[11px] text-surface-500">
              <span>Corner Size</span>
              <span>{activeConfig.cornerSizeMm.toFixed(0)} mm</span>
            </div>
            <input
              type="range"
              min={4}
              max={30}
              step={1}
              value={activeConfig.cornerSizeMm}
              onChange={(e) => applyConfig({ ...activeConfig, cornerSizeMm: Number(e.target.value) })}
              className="w-full accent-brand-600"
            />
          </div>
        )}

        {/* Distance from Page Edges (mm) */}
        <div className="border-t border-surface-100 dark:border-surface-800 pt-2 space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-medium text-surface-600 dark:text-surface-300">Edge Inset (mm)</span>
            <label className="flex items-center gap-1 cursor-pointer text-[10px] text-surface-500">
              <input
                type="checkbox"
                checked={activeConfig.uniformInset}
                onChange={(e) => applyConfig({ ...activeConfig, uniformInset: e.target.checked })}
              />
              Uniform
            </label>
          </div>
          {activeConfig.uniformInset ? (
            <div className="flex items-center gap-2">
              <input
                type="range"
                min={0}
                max={30}
                step={0.5}
                value={activeConfig.insetTopMm}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  applyConfig({
                    ...activeConfig,
                    insetTopMm: v,
                    insetRightMm: v,
                    insetBottomMm: v,
                    insetLeftMm: v,
                  });
                }}
                className="flex-1 accent-brand-600"
              />
              <span className="text-[10px] w-11 text-right">{activeConfig.insetTopMm} mm</span>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  ["Top", "insetTopMm"],
                  ["Right", "insetRightMm"],
                  ["Bottom", "insetBottomMm"],
                  ["Left", "insetLeftMm"],
                ] as const
              ).map(([label, key]) => (
                <label key={key} className="flex items-center justify-between gap-1 text-[10px]">
                  <span className="text-surface-500">{label}</span>
                  <input
                    type="number"
                    min={0}
                    max={40}
                    step={0.5}
                    value={activeConfig[key]}
                    onChange={(e) =>
                      applyConfig({ ...activeConfig, [key]: Math.max(0, Number(e.target.value) || 0) })
                    }
                    className="w-12 px-1 py-0.5 border border-surface-200 dark:border-surface-700 rounded text-[10px]"
                  />
                </label>
              ))}
            </div>
          )}
        </div>

        {/* Individual Edge Visibility */}
        <div className="flex items-center justify-between gap-1 text-[10px] pt-1">
          <span className="text-surface-500">Sides:</span>
          {(
            [
              ["Top", "showTop"],
              ["Right", "showRight"],
              ["Bottom", "showBottom"],
              ["Left", "showLeft"],
            ] as const
          ).map(([label, key]) => (
            <button
              key={key}
              type="button"
              onClick={() => applyConfig({ ...activeConfig, [key]: !activeConfig[key] })}
              className={`px-1.5 py-0.5 rounded border ${
                activeConfig[key]
                  ? "bg-brand-50 border-brand-500 text-brand-700 dark:bg-brand-950/40 dark:text-brand-300"
                  : "border-surface-200 dark:border-surface-700 text-surface-400"
              }`}
            >
              {label[0]}
            </button>
          ))}
        </div>

        {/* Lock / Reset / Remove Actions */}
        <div className="flex items-center gap-1.5 pt-2 border-t border-surface-100 dark:border-surface-800">
          <button
            type="button"
            onClick={() => applyConfig({ ...activeConfig, locked: !activeConfig.locked })}
            className={`flex-1 flex items-center justify-center gap-1 py-1.5 px-2 rounded border text-[11px] font-medium ${
              activeConfig.locked
                ? "bg-amber-50 border-amber-400 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                : "border-surface-200 dark:border-surface-700 text-surface-600 dark:text-surface-300"
            }`}
            title="Lock or unlock border layers"
          >
            {activeConfig.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
            <span>{activeConfig.locked ? "Locked" : "Lock"}</span>
          </button>
          <button
            type="button"
            onClick={() => applyConfig(defaultConfig)}
            className="flex items-center justify-center gap-1 py-1.5 px-2 rounded border border-surface-200 dark:border-surface-700 text-[11px] font-medium text-surface-600 dark:text-surface-300 hover:bg-surface-50 dark:hover:bg-surface-800"
            title="Reset Border"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
          {hasBorder && (
            <button
              type="button"
              onClick={() => onDocumentChange(removePageBorderFromDocument(doc, activePage.id))}
              className="flex items-center justify-center gap-1 py-1.5 px-2 rounded border border-red-200 dark:border-red-900 text-[11px] font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
              title="Remove Border"
              data-testid="remove-border-btn"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
