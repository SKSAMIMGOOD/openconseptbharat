"use client";

import React, { useRef, useState } from "react";
import {
  Bold,
  Italic,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Copy,
  Trash2,
  Lock,
  Unlock,
  Sliders,
  RotateCcw,
  ChevronDown,
  ChevronRight,
  Sparkles,
  Upload,
  Crop,
  Check,
  X,
} from "lucide-react";
import type {
  DesignElement,
  TextDesignElement,
  TextEffectType,
  ImageDesignElement,
  ImageShapeType,
  ShapeDesignElement,
  ElementTransform,
} from "@/types/design-studio";
import {
  DEFAULT_TEXT_EFFECT,
  TEXT_EFFECT_PRESETS,
  getEffectiveTextEffect,
} from "@/lib/design-studio/text-effects";
import {
  IMAGE_SHAPE_OPTIONS,
  resolveEffectiveImageShape,
} from "@/lib/design-studio/image-mask";
import {
  FONT_CATALOG,
  requestFontFamily,
} from "@/lib/design-studio/multilingual";
import { LocalizedTextInput } from "@/components/question-paper-maker/inputs/LocalizedTextInput";

const ImageShapeIcon: React.FC<{ shape: ImageShapeType }> = ({ shape }) => {
  switch (shape) {
    case "rectangle":
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current opacity-85" aria-hidden="true">
          <rect x="3" y="5" width="18" height="14" />
        </svg>
      );
    case "rounded-rectangle":
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current opacity-85" aria-hidden="true">
          <rect x="3" y="5" width="18" height="14" rx="4" />
        </svg>
      );
    case "square":
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current opacity-85" aria-hidden="true">
          <rect x="5" y="5" width="14" height="14" />
        </svg>
      );
    case "shield":
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current opacity-85" aria-hidden="true">
          <path d="M12 2L20 5.5V12C20 16.5 16.5 20 12 22C7.5 20 4 16.5 4 12V5.5L12 2Z" />
        </svg>
      );
    case "arch":
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current opacity-85" aria-hidden="true">
          <path d="M4 20V11A8 8 0 0 1 20 11V20H4Z" />
        </svg>
      );
    case "heart":
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current opacity-85" aria-hidden="true">
          <path d="M12 21S4 15 4 9.5A4.5 4.5 0 0 1 12 6.5A4.5 4.5 0 0 1 20 9.5C20 15 12 21 12 21Z" />
        </svg>
      );
    case "circle":
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current opacity-85" aria-hidden="true">
          <circle cx="12" cy="12" r="8" />
        </svg>
      );
    case "oval":
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current opacity-85" aria-hidden="true">
          <ellipse cx="12" cy="12" rx="9" ry="6" />
        </svg>
      );
    case "triangle":
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current opacity-85" aria-hidden="true">
          <polygon points="12,4 21,20 3,20" />
        </svg>
      );
    case "diamond":
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current opacity-85" aria-hidden="true">
          <polygon points="12,3 21,12 12,21 3,12" />
        </svg>
      );
    case "hexagon":
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current opacity-85" aria-hidden="true">
          <polygon points="12,3 20,7.5 20,16.5 12,21 4,16.5 4,7.5" />
        </svg>
      );
    case "pentagon":
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current opacity-85" aria-hidden="true">
          <polygon points="12,3 21,9.5 17.5,20 6.5,20 3,9.5" />
        </svg>
      );
    case "star":
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current opacity-85" aria-hidden="true">
          <polygon points="12,2.5 14.9,8.5 21.5,9.4 16.7,14 17.9,20.6 12,17.5 6.1,20.6 7.3,14 2.5,9.4 9.1,8.5" />
        </svg>
      );
  }
};

export interface PropertiesPanelProps {
  /** The currently selected element, or null */
  element: DesignElement | null;
  /** Update callback for arbitrary element properties */
  onUpdateElement: (elementId: string, updates: Partial<DesignElement>) => void;
  /** Update callback for transform properties */
  onUpdateTransform: (elementId: string, transform: Partial<ElementTransform>) => void;
  /** Duplicate element callback */
  onDuplicateElement: (elementId: string) => void;
  /** Delete element callback */
  onDeleteElement: (elementId: string) => void;
  /** Replace / upload image file into existing image element */
  onReplaceImage?: (elementId: string, file: File) => void;
  /** Whether this image element is currently in Edit Crop mode */
  isCropEditing?: boolean;
  /** Enter Edit Crop mode */
  onEnterCropMode?: (elementId: string) => void;
  /** Apply Edit Crop changes */
  onApplyCrop?: () => void;
  /** Cancel Edit Crop changes */
  onCancelCrop?: () => void;
  /** Reset Edit Crop to default */
  onResetCrop?: (elementId: string) => void;
  /** Optional container class name */
  className?: string;
}

const COMMON_FONTS = [
  "Inter",
  "Roboto",
  "Poppins",
  "Montserrat",
  "Playfair Display",
  "Merriweather",
  "Open Sans",
  "Lato",
  ...FONT_CATALOG.filter((f) => f.family !== "Inter").map((f) => f.family),
];

const TextEffectPreviewIcon: React.FC<{ type: TextEffectType }> = ({ type }) => {
  switch (type) {
    case "none":
      return (
        <svg viewBox="0 0 36 20" className="w-8 h-4 stroke-current fill-none" strokeWidth="2">
          <line x1="4" y1="10" x2="32" y2="10" />
        </svg>
      );
    case "arch-up":
      return (
        <svg viewBox="0 0 36 20" className="w-8 h-4 stroke-current fill-none" strokeWidth="2">
          <path d="M4 15 Q18 3 32 15" />
        </svg>
      );
    case "arch-down":
      return (
        <svg viewBox="0 0 36 20" className="w-8 h-4 stroke-current fill-none" strokeWidth="2">
          <path d="M4 5 Q18 17 32 5" />
        </svg>
      );
    case "circular":
      return (
        <svg viewBox="0 0 36 20" className="w-8 h-4 stroke-current fill-none" strokeWidth="2">
          <circle cx="18" cy="10" r="7" strokeDasharray="30 14" />
        </svg>
      );
    case "wave":
      return (
        <svg viewBox="0 0 36 20" className="w-8 h-4 stroke-current fill-none" strokeWidth="2">
          <path d="M3 10 Q10 3 18 10 T33 10" />
        </svg>
      );
    case "diagonal":
      return (
        <svg viewBox="0 0 36 20" className="w-8 h-4 stroke-current fill-none" strokeWidth="2">
          <line x1="4" y1="15" x2="32" y2="5" />
        </svg>
      );
  }
};

export const PropertiesPanel: React.FC<PropertiesPanelProps> = ({
  element,
  onUpdateElement,
  onUpdateTransform,
  onDuplicateElement,
  onDeleteElement,
  onReplaceImage,
  isCropEditing = false,
  onEnterCropMode,
  onApplyCrop,
  onCancelCrop,
  onResetCrop,
  className = "",
}) => {
  const [effectsOpen, setEffectsOpen] = useState(true);
  const [advancedStyleOpen, setAdvancedStyleOpen] = useState(false);
  const replaceInputRef = useRef<HTMLInputElement>(null);

  if (!element) {
    return (
      <div
        className={`flex flex-col items-center justify-center p-6 text-center text-surface-400 bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-lg min-h-[220px] ${className}`}
        data-testid="properties-empty-state"
      >
        <Sliders className="w-8 h-8 mb-2 text-surface-300 dark:text-surface-700" />
        <p className="text-xs font-medium">No object selected</p>
        <p className="text-[11px] text-surface-400 mt-1">
          Select an object on the canvas or layers list to customize its properties.
        </p>
      </div>
    );
  }

  const { transform, locked } = element;

  return (
    <div
      className={`flex flex-col gap-4 p-4 bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-lg shadow-sm text-surface-800 dark:text-surface-100 ${className}`}
      data-testid="properties-panel"
    >
      {/* Header: Object Type & Actions */}
      <div className="flex items-center justify-between border-b border-surface-100 dark:border-surface-800 pb-2.5">
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-semibold capitalize">{element.type} Properties</span>
          {locked && <Lock className="w-3.5 h-3.5 text-amber-500" />}
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onUpdateElement(element.id, { locked: !locked })}
            className={`p-1 rounded transition-colors ${
              locked ? "text-amber-600 bg-amber-50 dark:bg-amber-950/40" : "text-surface-400 hover:text-surface-700"
            }`}
            title={locked ? "Unlock element" : "Lock element"}
            data-testid="prop-lock-btn"
          >
            {locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => onDuplicateElement(element.id)}
            className="p-1 rounded text-surface-400 hover:text-brand-600 transition-colors"
            title="Duplicate object"
            data-testid="prop-duplicate-btn"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onDeleteElement(element.id)}
            className="p-1 rounded text-surface-400 hover:text-red-600 transition-colors"
            title="Delete object"
            data-testid="prop-delete-btn"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 1. Text-Specific Properties */}
      {element.type === "text" && (
        <div className="flex flex-col gap-3 text-xs" data-testid="text-properties">
          {/* Text Content */}
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-medium text-surface-500">Text Content</label>
            <LocalizedTextInput
              id={`prop-text-${element.id}`}
              value={(element as TextDesignElement).text}
              onChangeText={(nextText) => {
                if (!locked) {
                  onUpdateElement(element.id, { text: nextText });
                }
              }}
              multiline
              rows={2}
              ariaLabel="Text Content"
              className="w-full px-2 py-1.5 border border-surface-200 dark:border-surface-700 rounded bg-surface-50 dark:bg-surface-800 disabled:opacity-50 text-xs resize-y"
            />
          </div>

          {/* Typography: Font Family & Size */}
          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-medium text-surface-500">Font</label>
              <select
                value={(element as TextDesignElement).fontFamily}
                disabled={locked}
                onChange={(e) => {
                  const nextFont = e.target.value;
                  void requestFontFamily(nextFont);
                  onUpdateElement(element.id, { fontFamily: nextFont });
                }}
                className="px-2 py-1.5 border border-surface-200 dark:border-surface-700 rounded bg-surface-50 dark:bg-surface-800 disabled:opacity-50 text-xs"
                data-testid="prop-font-family"
              >
                {COMMON_FONTS.map((font) => (
                  <option key={font} value={font}>
                    {font}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-medium text-surface-500">Size (pt)</label>
              <input
                type="number"
                min={6}
                max={200}
                value={(element as TextDesignElement).fontSize}
                disabled={locked}
                onChange={(e) => {
                  const val = Math.max(6, Math.min(200, Number(e.target.value) || 12));
                  onUpdateElement(element.id, { fontSize: val });
                }}
                className="px-2 py-1.5 border border-surface-200 dark:border-surface-700 rounded bg-surface-50 dark:bg-surface-800 disabled:opacity-50 text-xs"
                data-testid="prop-font-size"
              />
            </div>
          </div>

          {/* Formatting: Bold, Italic, Alignment, Color */}
          <div className="flex items-center justify-between gap-1 pt-1">
            <div className="flex items-center gap-1 border border-surface-200 dark:border-surface-700 rounded p-0.5">
              <button
                type="button"
                disabled={locked}
                onClick={() => {
                  const currentBold = (element as TextDesignElement).fontWeight === "bold";
                  onUpdateElement(element.id, { fontWeight: currentBold ? "normal" : "bold" });
                }}
                className={`p-1 rounded ${
                  (element as TextDesignElement).fontWeight === "bold"
                    ? "bg-brand-50 text-brand-600 dark:bg-brand-950/50"
                    : "text-surface-500 hover:text-surface-800"
                }`}
                title="Bold"
                data-testid="prop-bold-btn"
              >
                <Bold className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={locked}
                onClick={() => {
                  const currentItalic = (element as TextDesignElement).fontStyle === "italic";
                  onUpdateElement(element.id, { fontStyle: currentItalic ? "normal" : "italic" });
                }}
                className={`p-1 rounded ${
                  (element as TextDesignElement).fontStyle === "italic"
                    ? "bg-brand-50 text-brand-600 dark:bg-brand-950/50"
                    : "text-surface-500 hover:text-surface-800"
                }`}
                title="Italic"
                data-testid="prop-italic-btn"
              >
                <Italic className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Alignments */}
            <div className="flex items-center gap-1 border border-surface-200 dark:border-surface-700 rounded p-0.5">
              {(["left", "center", "right"] as const).map((align) => (
                <button
                  key={align}
                  type="button"
                  disabled={locked}
                  onClick={() => onUpdateElement(element.id, { align })}
                  className={`p-1 rounded ${
                    (element as TextDesignElement).align === align
                      ? "bg-brand-50 text-brand-600 dark:bg-brand-950/50"
                      : "text-surface-500 hover:text-surface-800"
                  }`}
                  title={`Align ${align}`}
                >
                  {align === "left" && <AlignLeft className="w-3.5 h-3.5" />}
                  {align === "center" && <AlignCenter className="w-3.5 h-3.5" />}
                  {align === "right" && <AlignRight className="w-3.5 h-3.5" />}
                </button>
              ))}
            </div>

            {/* Text Color Input */}
            <div className="flex items-center gap-1.5">
              <input
                type="color"
                value={(element as TextDesignElement).fill}
                disabled={locked}
                onChange={(e) => onUpdateElement(element.id, { fill: e.target.value })}
                className="w-7 h-7 p-0 border border-surface-300 rounded cursor-pointer disabled:opacity-50"
                title="Text color"
                data-testid="prop-text-color"
              />
            </div>
          </div>

          {/* Line Height & Letter Spacing */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-medium text-surface-500">Line Height</label>
              <input
                type="number"
                step="0.1"
                min="0.8"
                max="3.0"
                value={(element as TextDesignElement).lineHeight || 1.3}
                disabled={locked}
                onChange={(e) => {
                  const val = Math.max(0.8, Math.min(3.0, Number(e.target.value) || 1.3));
                  onUpdateElement(element.id, { lineHeight: val });
                }}
                className="px-2 py-1.5 border border-surface-200 dark:border-surface-700 rounded bg-surface-50 dark:bg-surface-800 disabled:opacity-50 text-xs"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-medium text-surface-500">Letter Spacing</label>
              <input
                type="number"
                step="0.5"
                min="-5"
                max="20"
                value={(element as TextDesignElement).letterSpacing || 0}
                disabled={locked}
                onChange={(e) => {
                  const val = Number(e.target.value) || 0;
                  onUpdateElement(element.id, { letterSpacing: val });
                }}
                className="px-2 py-1.5 border border-surface-200 dark:border-surface-700 rounded bg-surface-50 dark:bg-surface-800 disabled:opacity-50 text-xs"
              />
            </div>
          </div>

          {/* Collapsible Text Effects Section */}
          {(() => {
            const textEl = element as TextDesignElement;
            const currentEffect = textEl.textEffect || { ...DEFAULT_TEXT_EFFECT, type: "none" };
            const selectedType = currentEffect.type || "none";
            const { fallbackReason } = getEffectiveTextEffect(textEl);

            return (
              <div className="border-t border-surface-100 dark:border-surface-800 pt-2.5 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => setEffectsOpen((o) => !o)}
                  className="flex items-center justify-between w-full text-left text-[11px] font-semibold uppercase tracking-wider text-surface-600 dark:text-surface-300"
                  data-testid="toggle-text-effects-btn"
                >
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-brand-500" />
                    Text Effects
                  </span>
                  {effectsOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                </button>

                {effectsOpen && (
                  <div className="flex flex-col gap-2.5 pt-1" data-testid="text-effects-panel">
                    {/* Preset Grid with Visual Previews */}
                    <div className="grid grid-cols-3 gap-1.5">
                      {TEXT_EFFECT_PRESETS.map((preset) => {
                        const isActive = selectedType === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            disabled={locked}
                            onClick={() =>
                              onUpdateElement(element.id, {
                                textEffect: {
                                  ...DEFAULT_TEXT_EFFECT,
                                  ...currentEffect,
                                  type: preset.id,
                                  direction:
                                    preset.id === "arch-down"
                                      ? "down"
                                      : preset.id === "arch-up"
                                      ? "up"
                                      : currentEffect.direction || "up",
                                },
                              })
                            }
                            className={`flex flex-col items-center justify-center gap-1 p-1.5 rounded border text-[10px] font-medium transition-colors disabled:opacity-50 ${
                              isActive
                                ? "bg-brand-50 border-brand-500 text-brand-700 dark:bg-brand-950/50 dark:text-brand-300"
                                : "border-surface-200 dark:border-surface-700 text-surface-600 dark:text-surface-300 hover:bg-surface-50 dark:hover:bg-surface-800"
                            }`}
                            title={preset.description}
                            data-testid={`text-effect-preset-${preset.id}`}
                          >
                            <TextEffectPreviewIcon type={preset.id} />
                            <span>{preset.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    {fallbackReason === "complex-script-shaping" && (
                      <div className="p-2 rounded bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-[10px] text-amber-800 dark:text-amber-200">
                        Curved path effects are unavailable for complex Indic/RTL scripts to preserve conjuncts and ligatures. Straight shaped text is preserved; Diagonal, Outline, Shadow, Highlight, and Gradient remain active.
                      </div>
                    )}

                    {/* Context-relevant Curve Controls */}
                    {selectedType !== "none" && selectedType !== "diagonal" && (
                      <div className="flex flex-col gap-2 bg-surface-50 dark:bg-surface-800/50 p-2 rounded border border-surface-200 dark:border-surface-700">
                        <div className="flex flex-col gap-1">
                          <div className="flex justify-between text-[10px] text-surface-500">
                            <span>Curvature</span>
                            <span>{currentEffect.curvature ?? 45}%</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={currentEffect.curvature ?? 45}
                            disabled={locked}
                            onChange={(e) =>
                              onUpdateElement(element.id, {
                                textEffect: {
                                  ...currentEffect,
                                  type: selectedType,
                                  curvature: Number(e.target.value),
                                },
                              })
                            }
                            className="w-full accent-brand-600"
                          />
                        </div>

                        {(selectedType === "arch-up" || selectedType === "arch-down" || selectedType === "wave") && (
                          <div className="flex items-center justify-between gap-2 text-[10px]">
                            <span className="text-surface-500">Direction</span>
                            <div className="flex gap-1">
                              {(["up", "down"] as const).map((dir) => (
                                <button
                                  key={dir}
                                  type="button"
                                  disabled={locked}
                                  onClick={() =>
                                    onUpdateElement(element.id, {
                                      textEffect: {
                                        ...currentEffect,
                                        type:
                                          selectedType === "arch-up" && dir === "down"
                                            ? "arch-down"
                                            : selectedType === "arch-down" && dir === "up"
                                            ? "arch-up"
                                            : selectedType,
                                        direction: dir,
                                      },
                                    })
                                  }
                                  className={`px-2 py-0.5 rounded border capitalize ${
                                    (currentEffect.direction || (selectedType === "arch-down" ? "down" : "up")) === dir
                                      ? "bg-brand-600 text-white border-brand-600"
                                      : "border-surface-300 dark:border-surface-600"
                                  }`}
                                >
                                  {dir}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {selectedType === "circular" && (
                          <>
                            <div className="flex flex-col gap-1">
                              <div className="flex justify-between text-[10px] text-surface-500">
                                <span>Radius</span>
                                <span>{currentEffect.radius ?? 140} pt</span>
                              </div>
                              <input
                                type="range"
                                min={40}
                                max={320}
                                value={currentEffect.radius ?? 140}
                                disabled={locked}
                                onChange={(e) =>
                                  onUpdateElement(element.id, {
                                    textEffect: { ...currentEffect, type: "circular", radius: Number(e.target.value) },
                                  })
                                }
                                className="w-full accent-brand-600"
                              />
                            </div>
                            <div className="flex flex-col gap-1">
                              <div className="flex justify-between text-[10px] text-surface-500">
                                <span>Arc Angle</span>
                                <span>{currentEffect.arcAngle ?? 160}°</span>
                              </div>
                              <input
                                type="range"
                                min={30}
                                max={340}
                                value={currentEffect.arcAngle ?? 160}
                                disabled={locked}
                                onChange={(e) =>
                                  onUpdateElement(element.id, {
                                    textEffect: { ...currentEffect, type: "circular", arcAngle: Number(e.target.value) },
                                  })
                                }
                                className="w-full accent-brand-600"
                              />
                            </div>
                          </>
                        )}
                      </div>
                    )}

                    {selectedType === "diagonal" && (
                      <div className="flex flex-col gap-1 bg-surface-50 dark:bg-surface-800/50 p-2 rounded border border-surface-200 dark:border-surface-700">
                        <div className="flex justify-between text-[10px] text-surface-500">
                          <span>Diagonal Angle</span>
                          <span>{currentEffect.diagonalAngle ?? -12}°</span>
                        </div>
                        <input
                          type="range"
                          min={-45}
                          max={45}
                          value={currentEffect.diagonalAngle ?? -12}
                          disabled={locked}
                          onChange={(e) =>
                            onUpdateElement(element.id, {
                              textEffect: { ...currentEffect, type: "diagonal", diagonalAngle: Number(e.target.value) },
                            })
                          }
                          className="w-full accent-brand-600"
                        />
                      </div>
                    )}

                    {selectedType !== "none" && (
                      <button
                        type="button"
                        disabled={locked}
                        onClick={() =>
                          onUpdateElement(element.id, {
                            textEffect: { ...DEFAULT_TEXT_EFFECT, type: "none" },
                          })
                        }
                        className="flex items-center justify-center gap-1 py-1 px-2 rounded border border-surface-200 dark:border-surface-700 text-[11px] font-medium text-surface-600 dark:text-surface-300 hover:bg-surface-100 dark:hover:bg-surface-800"
                        data-testid="reset-text-effect-btn"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Reset Effect</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })()}

          {/* Collapsible Advanced Text Styling (Outline, Shadow, Highlight, Gradient) */}
          {(() => {
            const textEl = element as TextDesignElement;
            const outline = textEl.textOutline || { enabled: false, color: "#ffffff", thickness: 1.5 };
            const shadow = textEl.textShadow || { enabled: false, color: "#0f172a", offsetX: 2, offsetY: 2, blur: 4, opacity: 0.35 };
            const highlight = textEl.textHighlight || { enabled: false, color: "#fef08a", padding: 6, cornerRadius: 6, opacity: 0.9 };
            const gradient = textEl.textGradient || { enabled: false, startColor: "#1d4ed8", endColor: "#7c3aed", angle: 0 };

            return (
              <div className="border-t border-surface-100 dark:border-surface-800 pt-2.5 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => setAdvancedStyleOpen((o) => !o)}
                  className="flex items-center justify-between w-full text-left text-[11px] font-semibold uppercase tracking-wider text-surface-600 dark:text-surface-300"
                  data-testid="toggle-advanced-text-style-btn"
                >
                  <span>Advanced Text Styling</span>
                  {advancedStyleOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                </button>

                {advancedStyleOpen && (
                  <div className="flex flex-col gap-2.5 pt-1 text-[11px]">
                    {/* Text Outline */}
                    <div className="p-2 rounded border border-surface-200 dark:border-surface-700 space-y-1.5">
                      <label className="flex items-center justify-between font-medium cursor-pointer">
                        <span>Text Outline</span>
                        <input
                          type="checkbox"
                          checked={outline.enabled}
                          disabled={locked}
                          onChange={(e) =>
                            onUpdateElement(element.id, {
                              textOutline: { ...outline, enabled: e.target.checked },
                            })
                          }
                        />
                      </label>
                      {outline.enabled && (
                        <div className="flex items-center gap-2 pt-1">
                          <input
                            type="color"
                            value={outline.color}
                            disabled={locked}
                            onChange={(e) =>
                              onUpdateElement(element.id, {
                                textOutline: { ...outline, color: e.target.value },
                              })
                            }
                            className="w-6 h-6 p-0 border border-surface-300 rounded cursor-pointer"
                          />
                          <input
                            type="range"
                            min={0.5}
                            max={6}
                            step={0.5}
                            value={outline.thickness}
                            disabled={locked}
                            onChange={(e) =>
                              onUpdateElement(element.id, {
                                textOutline: { ...outline, thickness: Number(e.target.value) },
                              })
                            }
                            className="flex-1 accent-brand-600"
                          />
                          <span className="text-[10px] w-8 text-right">{outline.thickness}pt</span>
                        </div>
                      )}
                    </div>

                    {/* Text Shadow */}
                    <div className="p-2 rounded border border-surface-200 dark:border-surface-700 space-y-1.5">
                      <label className="flex items-center justify-between font-medium cursor-pointer">
                        <span>Text Shadow</span>
                        <input
                          type="checkbox"
                          checked={shadow.enabled}
                          disabled={locked}
                          onChange={(e) =>
                            onUpdateElement(element.id, {
                              textShadow: { ...shadow, enabled: e.target.checked },
                            })
                          }
                        />
                      </label>
                      {shadow.enabled && (
                        <div className="space-y-1.5 pt-1">
                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              value={shadow.color}
                              disabled={locked}
                              onChange={(e) =>
                                onUpdateElement(element.id, {
                                  textShadow: { ...shadow, color: e.target.value },
                                })
                              }
                              className="w-6 h-6 p-0 border border-surface-300 rounded cursor-pointer"
                            />
                            <span className="text-[10px] text-surface-500">Blur {shadow.blur}px</span>
                            <input
                              type="range"
                              min={0}
                              max={20}
                              value={shadow.blur}
                              disabled={locked}
                              onChange={(e) =>
                                onUpdateElement(element.id, {
                                  textShadow: { ...shadow, blur: Number(e.target.value) },
                                })
                              }
                              className="flex-1 accent-brand-600"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            <input
                              type="number"
                              value={shadow.offsetX}
                              disabled={locked}
                              onChange={(e) =>
                                onUpdateElement(element.id, {
                                  textShadow: { ...shadow, offsetX: Number(e.target.value) || 0 },
                                })
                              }
                              title="Horizontal offset"
                              className="px-1.5 py-1 border border-surface-200 dark:border-surface-700 rounded text-[10px]"
                            />
                            <input
                              type="number"
                              value={shadow.offsetY}
                              disabled={locked}
                              onChange={(e) =>
                                onUpdateElement(element.id, {
                                  textShadow: { ...shadow, offsetY: Number(e.target.value) || 0 },
                                })
                              }
                              title="Vertical offset"
                              className="px-1.5 py-1 border border-surface-200 dark:border-surface-700 rounded text-[10px]"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Text Highlight */}
                    <div className="p-2 rounded border border-surface-200 dark:border-surface-700 space-y-1.5">
                      <label className="flex items-center justify-between font-medium cursor-pointer">
                        <span>Text Highlight</span>
                        <input
                          type="checkbox"
                          checked={highlight.enabled}
                          disabled={locked}
                          onChange={(e) =>
                            onUpdateElement(element.id, {
                              textHighlight: { ...highlight, enabled: e.target.checked },
                            })
                          }
                        />
                      </label>
                      {highlight.enabled && (
                        <div className="flex items-center gap-2 pt-1">
                          <input
                            type="color"
                            value={highlight.color}
                            disabled={locked}
                            onChange={(e) =>
                              onUpdateElement(element.id, {
                                textHighlight: { ...highlight, color: e.target.value },
                              })
                            }
                            className="w-6 h-6 p-0 border border-surface-300 rounded cursor-pointer"
                          />
                          <span className="text-[10px] text-surface-500">Pad {highlight.padding}</span>
                          <input
                            type="range"
                            min={0}
                            max={24}
                            value={highlight.padding}
                            disabled={locked}
                            onChange={(e) =>
                              onUpdateElement(element.id, {
                                textHighlight: { ...highlight, padding: Number(e.target.value) },
                              })
                            }
                            className="flex-1 accent-brand-600"
                          />
                        </div>
                      )}
                    </div>

                    {/* Gradient Text */}
                    <div className="p-2 rounded border border-surface-200 dark:border-surface-700 space-y-1.5">
                      <label className="flex items-center justify-between font-medium cursor-pointer">
                        <span>Gradient Text</span>
                        <input
                          type="checkbox"
                          checked={gradient.enabled}
                          disabled={locked}
                          onChange={(e) =>
                            onUpdateElement(element.id, {
                              textGradient: { ...gradient, enabled: e.target.checked },
                            })
                          }
                        />
                      </label>
                      {gradient.enabled && (
                        <div className="flex items-center gap-2 pt-1">
                          <input
                            type="color"
                            value={gradient.startColor}
                            disabled={locked}
                            onChange={(e) =>
                              onUpdateElement(element.id, {
                                textGradient: { ...gradient, startColor: e.target.value },
                              })
                            }
                            className="w-6 h-6 p-0 border border-surface-300 rounded cursor-pointer"
                            title="Start color"
                          />
                          <input
                            type="color"
                            value={gradient.endColor}
                            disabled={locked}
                            onChange={(e) =>
                              onUpdateElement(element.id, {
                                textGradient: { ...gradient, endColor: e.target.value },
                              })
                            }
                            className="w-6 h-6 p-0 border border-surface-300 rounded cursor-pointer"
                            title="End color"
                          />
                          <input
                            type="range"
                            min={0}
                            max={360}
                            value={gradient.angle}
                            disabled={locked}
                            onChange={(e) =>
                              onUpdateElement(element.id, {
                                textGradient: { ...gradient, angle: Number(e.target.value) },
                              })
                            }
                            className="flex-1 accent-brand-600"
                            title="Gradient angle"
                          />
                          <span className="text-[10px] w-7 text-right">{gradient.angle}°</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {/* 2. Shape-Specific Properties */}
      {element.type === "shape" && (
        <div className="flex flex-col gap-3 text-xs" data-testid="shape-properties">
          <div className="grid grid-cols-2 gap-2">
            {/* Fill Color */}
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-medium text-surface-500">Fill Color</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={(element as ShapeDesignElement).fill === "transparent" ? "#ffffff" : (element as ShapeDesignElement).fill}
                  disabled={locked}
                  onChange={(e) => onUpdateElement(element.id, { fill: e.target.value })}
                  className="w-7 h-7 p-0 border border-surface-300 rounded cursor-pointer disabled:opacity-50"
                  data-testid="prop-shape-fill"
                />
                <button
                  type="button"
                  disabled={locked}
                  onClick={() => onUpdateElement(element.id, { fill: "transparent" })}
                  className="text-[10px] text-surface-400 hover:text-surface-700 underline"
                >
                  None
                </button>
              </div>
            </div>

            {/* Stroke Color */}
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-medium text-surface-500">Stroke Color</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={(element as ShapeDesignElement).stroke === "transparent" ? "#000000" : (element as ShapeDesignElement).stroke}
                  disabled={locked}
                  onChange={(e) => onUpdateElement(element.id, { stroke: e.target.value })}
                  className="w-7 h-7 p-0 border border-surface-300 rounded cursor-pointer disabled:opacity-50"
                  data-testid="prop-shape-stroke"
                />
                <button
                  type="button"
                  disabled={locked}
                  onClick={() => onUpdateElement(element.id, { stroke: "transparent" })}
                  className="text-[10px] text-surface-400 hover:text-surface-700 underline"
                >
                  None
                </button>
              </div>
            </div>
          </div>

          {/* Stroke Width */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-[11px] font-medium text-surface-500">
              <span>Stroke Width</span>
              <span>{(element as ShapeDesignElement).strokeWidth} px</span>
            </div>
            <input
              type="range"
              min={0}
              max={20}
              value={(element as ShapeDesignElement).strokeWidth}
              disabled={locked}
              onChange={(e) => onUpdateElement(element.id, { strokeWidth: Number(e.target.value) })}
              className="w-full accent-brand-600"
              data-testid="prop-stroke-width"
            />
          </div>
        </div>
      )}

      {/* 3. Image-Specific Properties */}
      {element.type === "image" && (() => {
        const imgEl = element as ImageDesignElement;
        const effectiveShape = resolveEffectiveImageShape(imgEl);
        const maxCornerRadius = Math.max(
          0,
          Math.floor(Math.min(transform.width, transform.height) / 2)
        );
        const currentCornerRadius = Math.min(
          maxCornerRadius,
          Math.max(0, Math.round(imgEl.borderRadius || 0))
        );
        const borderEnabled = (imgEl.borderWidth || 0) > 0;
        const imageZoom = imgEl.imageZoom ?? 100;
        const imageOffsetX = imgEl.imageOffsetX ?? 0;
        const imageOffsetY = imgEl.imageOffsetY ?? 0;

        return (
          <div className="flex flex-col gap-3 text-xs" data-testid="image-properties">
            {/* Hidden Replace Image Input */}
            <input
              ref={replaceInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file && onReplaceImage) {
                  onReplaceImage(element.id, file);
                }
                e.target.value = "";
              }}
              data-testid="prop-replace-image-input"
            />

            {/* Upload / Replace Image + Edit Crop */}
            <div className="flex flex-col gap-1.5">
              {onReplaceImage && (
                <button
                  type="button"
                  disabled={locked}
                  onClick={() => replaceInputRef.current?.click()}
                  className="w-full flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-md bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold transition-colors disabled:opacity-50"
                  data-testid="prop-replace-image-btn"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{imgEl.isPlaceholder ? "Upload Photo / Logo" : "Replace Image"}</span>
                </button>
              )}

              {imgEl.isPlaceholder && (
                <label className="flex items-center justify-between text-[10px] text-surface-500 cursor-pointer px-0.5">
                  <span>Keep blank frame in export</span>
                  <input
                    type="checkbox"
                    checked={Boolean(imgEl.keepBlankFrameInExport)}
                    disabled={locked}
                    onChange={(e) =>
                      onUpdateElement(element.id, { keepBlankFrameInExport: e.target.checked })
                    }
                  />
                </label>
              )}

              {onEnterCropMode && (
                <div className="flex items-center gap-1.5">
                  {!isCropEditing ? (
                    <button
                      type="button"
                      disabled={locked}
                      onClick={() => onEnterCropMode(element.id)}
                      className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded border border-surface-200 dark:border-surface-700 hover:bg-surface-50 dark:hover:bg-surface-800 text-[11px] font-medium disabled:opacity-50"
                      data-testid="prop-edit-crop-btn"
                    >
                      <Crop className="w-3.5 h-3.5 text-cyan-600" />
                      <span>Edit Crop</span>
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={onApplyCrop}
                        className="flex-1 flex items-center justify-center gap-1 py-1 px-2 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold"
                        data-testid="prop-apply-crop-btn"
                      >
                        <Check className="w-3 h-3" />
                        <span>Apply</span>
                      </button>
                      <button
                        type="button"
                        onClick={onCancelCrop}
                        className="flex-1 flex items-center justify-center gap-1 py-1 px-2 rounded border border-surface-200 dark:border-surface-700 text-[11px] font-medium"
                        data-testid="prop-cancel-crop-btn"
                      >
                        <X className="w-3 h-3" />
                        <span>Cancel</span>
                      </button>
                    </>
                  )}
                  {onResetCrop && (
                    <button
                      type="button"
                      disabled={locked}
                      onClick={() => onResetCrop(element.id)}
                      className="py-1.5 px-2 rounded border border-surface-200 dark:border-surface-700 text-[11px] text-surface-500 hover:text-surface-800"
                      title="Reset internal crop"
                      data-testid="prop-reset-crop-btn"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Flip Horizontal / Vertical, Aspect Lock & Group Unlink */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={locked}
                onClick={() => onUpdateElement(element.id, { flipX: !imgEl.flipX })}
                className={`flex-1 py-1 px-2 rounded border text-[11px] font-medium ${
                  imgEl.flipX
                    ? "bg-brand-50 border-brand-500 text-brand-700 dark:bg-brand-950/40 dark:text-brand-300"
                    : "border-surface-200 dark:border-surface-700 text-surface-600 dark:text-surface-300"
                }`}
              >
                Flip H
              </button>
              <button
                type="button"
                disabled={locked}
                onClick={() => onUpdateElement(element.id, { flipY: !imgEl.flipY })}
                className={`flex-1 py-1 px-2 rounded border text-[11px] font-medium ${
                  imgEl.flipY
                    ? "bg-brand-50 border-brand-500 text-brand-700 dark:bg-brand-950/40 dark:text-brand-300"
                    : "border-surface-200 dark:border-surface-700 text-surface-600 dark:text-surface-300"
                }`}
              >
                Flip V
              </button>
              <button
                type="button"
                disabled={locked}
                onClick={() =>
                  onUpdateElement(element.id, {
                    lockAspectRatio: !(imgEl.lockAspectRatio ?? true),
                  })
                }
                className={`py-1 px-2 rounded border text-[10px] font-medium ${
                  imgEl.lockAspectRatio ?? true
                    ? "bg-brand-50 border-brand-500 text-brand-700 dark:bg-brand-950/40 dark:text-brand-300"
                    : "border-surface-200 dark:border-surface-700 text-surface-500"
                }`}
                title="Lock aspect ratio when resizing"
              >
                Ratio
              </button>
              {imgEl.groupId && (
                <button
                  type="button"
                  disabled={locked}
                  onClick={() => onUpdateElement(element.id, { groupId: undefined })}
                  className="py-1 px-2 rounded border border-amber-300 text-[10px] font-semibold text-amber-700 hover:bg-amber-50"
                  title="Unlink from corner group"
                >
                  Unlink
                </button>
              )}
            </div>

            {/* Image Fit */}
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-medium text-surface-500">Image Fit</label>
              <select
                value={imgEl.fit || "contain"}
                disabled={locked}
                onChange={(e) =>
                  onUpdateElement(element.id, {
                    fit: e.target.value as "contain" | "cover" | "fill",
                  })
                }
                className="px-2 py-1.5 border border-surface-200 dark:border-surface-700 rounded bg-surface-50 dark:bg-surface-800 disabled:opacity-50 text-xs"
                data-testid="prop-image-fit"
              >
                <option value="contain">Contain (Fit Whole Image)</option>
                <option value="cover">Cover (Fill Without Distortion)</option>
                <option value="fill">Fill (Stretch to Bounds)</option>
              </select>
            </div>

            {/* Image Shape (9 shapes in 3-column grid) */}
            <div className="flex flex-col gap-1.5 border-t border-surface-100 dark:border-surface-800 pt-2.5">
              <span className="text-[11px] font-semibold text-surface-500">
                Image Shape
              </span>
              <div className="grid grid-cols-3 gap-1.5" data-testid="prop-image-shape-grid">
                {IMAGE_SHAPE_OPTIONS.map((opt) => {
                  const isActive = effectiveShape === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={locked}
                      title={opt.label}
                      aria-label={opt.label}
                      onClick={() => {
                        const updates: Partial<ImageDesignElement> = {
                          imageShape: opt.id,
                        };
                        if (opt.id === "rounded-rectangle" && !(imgEl.borderRadius && imgEl.borderRadius > 0)) {
                          updates.borderRadius = Math.min(12, maxCornerRadius || 8);
                        }
                        onUpdateElement(element.id, updates);
                      }}
                      className={`flex flex-col items-center justify-center gap-1 py-1.5 px-1 rounded border text-[10px] font-medium transition-colors disabled:opacity-50 ${
                        isActive
                          ? "bg-brand-50 dark:bg-brand-950/40 border-brand-500 text-brand-700 dark:text-brand-300 font-semibold"
                          : "border-surface-200 dark:border-surface-700 hover:bg-surface-50 dark:hover:bg-surface-800 text-surface-600 dark:text-surface-300"
                      }`}
                      data-testid={`prop-image-shape-${opt.id}`}
                    >
                      <ImageShapeIcon shape={opt.id} />
                      <span className="truncate max-w-full">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Adjustable Corner Radius (only when Rounded Rectangle is active) */}
            {effectiveShape === "rounded-rectangle" && (
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-[11px] text-surface-500">
                  <span>Corner Radius (pt)</span>
                  <span className="font-semibold text-surface-700 dark:text-surface-200">
                    {currentCornerRadius} pt
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={0}
                    max={Math.max(1, maxCornerRadius)}
                    value={currentCornerRadius}
                    disabled={locked}
                    onChange={(e) =>
                      onUpdateElement(element.id, {
                        borderRadius: Math.max(0, Math.min(maxCornerRadius, Number(e.target.value) || 0)),
                      })
                    }
                    className="flex-1 accent-brand-600 cursor-pointer disabled:opacity-50"
                    data-testid="prop-image-corner-radius"
                  />
                  <input
                    type="number"
                    min={0}
                    max={Math.max(1, maxCornerRadius)}
                    value={currentCornerRadius}
                    disabled={locked}
                    onChange={(e) =>
                      onUpdateElement(element.id, {
                        borderRadius: Math.max(0, Math.min(maxCornerRadius, Number(e.target.value) || 0)),
                      })
                    }
                    className="w-12 px-1.5 py-0.5 border border-surface-200 dark:border-surface-700 rounded bg-surface-50 dark:bg-surface-800 text-[11px] text-center"
                  />
                </div>
              </div>
            )}

            {/* Internal Image Positioning (Zoom & Offset inside mask) */}
            <div className="flex flex-col gap-2 border-t border-surface-100 dark:border-surface-800 pt-2.5">
              <span className="text-[11px] font-semibold text-surface-500">
                Image Inside Mask
              </span>

              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-[11px] text-surface-500">
                  <span>Image Zoom</span>
                  <span className="font-medium">{imageZoom}%</span>
                </div>
                <input
                  type="range"
                  min={100}
                  max={300}
                  step={5}
                  value={imageZoom}
                  disabled={locked}
                  onChange={(e) =>
                    onUpdateElement(element.id, {
                      imageZoom: Number(e.target.value) || 100,
                    })
                  }
                  className="w-full accent-brand-600 cursor-pointer disabled:opacity-50"
                  data-testid="prop-image-zoom"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-[10px] text-surface-500">
                    <span>Horizontal</span>
                    <span>{imageOffsetX}%</span>
                  </div>
                  <input
                    type="range"
                    min={-100}
                    max={100}
                    step={5}
                    value={imageOffsetX}
                    disabled={locked}
                    onChange={(e) =>
                      onUpdateElement(element.id, {
                        imageOffsetX: Number(e.target.value) || 0,
                      })
                    }
                    className="w-full accent-brand-600 cursor-pointer disabled:opacity-50"
                    data-testid="prop-image-offset-x"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-[10px] text-surface-500">
                    <span>Vertical</span>
                    <span>{imageOffsetY}%</span>
                  </div>
                  <input
                    type="range"
                    min={-100}
                    max={100}
                    step={5}
                    value={imageOffsetY}
                    disabled={locked}
                    onChange={(e) =>
                      onUpdateElement(element.id, {
                        imageOffsetY: Number(e.target.value) || 0,
                      })
                    }
                    className="w-full accent-brand-600 cursor-pointer disabled:opacity-50"
                    data-testid="prop-image-offset-y"
                  />
                </div>
              </div>
            </div>

            {/* Optional Shape-Matching Image Border */}
            <div className="flex flex-col gap-2 border-t border-surface-100 dark:border-surface-800 pt-2.5">
              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-[11px] font-semibold text-surface-500">
                  Image Border
                </span>
                <input
                  type="checkbox"
                  checked={borderEnabled}
                  disabled={locked}
                  onChange={(e) =>
                    onUpdateElement(element.id, {
                      borderWidth: e.target.checked ? (imgEl.borderWidth || 1.5) : 0,
                      borderColor: imgEl.borderColor || "#0f172a",
                    })
                  }
                  className="rounded border-surface-300 text-brand-600"
                  data-testid="prop-image-border-toggle"
                />
              </label>

              {borderEnabled && (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] text-surface-500">Border Color</label>
                      <div className="flex items-center gap-1.5 px-2 py-1 border border-surface-200 dark:border-surface-700 rounded bg-surface-50 dark:bg-surface-800">
                        <input
                          type="color"
                          value={imgEl.borderColor || "#0f172a"}
                          disabled={locked}
                          onChange={(e) =>
                            onUpdateElement(element.id, { borderColor: e.target.value })
                          }
                          className="w-5 h-5 rounded border-0 bg-transparent cursor-pointer"
                          data-testid="prop-image-border-color"
                        />
                        <span className="text-[10px] font-mono truncate">
                          {imgEl.borderColor || "#0f172a"}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] text-surface-500">Width (pt)</label>
                      <input
                        type="number"
                        min={0.5}
                        max={15}
                        step={0.5}
                        value={imgEl.borderWidth || 1.5}
                        disabled={locked}
                        onChange={(e) =>
                          onUpdateElement(element.id, {
                            borderWidth: Math.max(0.5, Math.min(15, parseFloat(e.target.value) || 0.5)),
                          })
                        }
                        className="px-2 py-1 border border-surface-200 dark:border-surface-700 rounded bg-surface-50 dark:bg-surface-800 text-xs"
                        data-testid="prop-image-border-width"
                      />
                    </div>
                  </div>
                  <div className="flex flex-col gap-1">
                    <div className="flex justify-between text-[10px] text-surface-500">
                      <span>Border Opacity</span>
                      <span>{Math.round((imgEl.borderOpacity ?? 1) * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.1}
                      max={1}
                      step={0.05}
                      value={imgEl.borderOpacity ?? 1}
                      disabled={locked}
                      onChange={(e) =>
                        onUpdateElement(element.id, { borderOpacity: Number(e.target.value) })
                      }
                      className="w-full accent-brand-600"
                    />
                  </div>
                </div>
              )}

              {/* Image Drop Shadow */}
              {(() => {
                const shadow = imgEl.imageShadow || {
                  enabled: false,
                  color: "#0f172a",
                  offsetX: 2,
                  offsetY: 2,
                  blur: 6,
                  opacity: 0.35,
                };
                return (
                  <div className="border-t border-surface-100 dark:border-surface-800 pt-2 space-y-1.5">
                    <label className="flex items-center justify-between cursor-pointer">
                      <span className="text-[11px] font-semibold text-surface-500">Image Shadow</span>
                      <input
                        type="checkbox"
                        checked={shadow.enabled}
                        disabled={locked}
                        onChange={(e) =>
                          onUpdateElement(element.id, {
                            imageShadow: { ...shadow, enabled: e.target.checked },
                          })
                        }
                      />
                    </label>
                    {shadow.enabled && (
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={shadow.color}
                            disabled={locked}
                            onChange={(e) =>
                              onUpdateElement(element.id, {
                                imageShadow: { ...shadow, color: e.target.value },
                              })
                            }
                            className="w-6 h-6 p-0 border border-surface-300 rounded cursor-pointer"
                          />
                          <span className="text-[10px] text-surface-500">Blur {shadow.blur}</span>
                          <input
                            type="range"
                            min={0}
                            max={20}
                            value={shadow.blur}
                            disabled={locked}
                            onChange={(e) =>
                              onUpdateElement(element.id, {
                                imageShadow: { ...shadow, blur: Number(e.target.value) },
                              })
                            }
                            className="flex-1 accent-brand-600"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* Reset Image Styling */}
            <button
              type="button"
              disabled={locked}
              onClick={() =>
                onUpdateElement(element.id, {
                  imageShape: "rectangle",
                  borderRadius: 0,
                  borderWidth: 0,
                  borderColor: undefined,
                  imageZoom: 100,
                  imageOffsetX: 0,
                  imageOffsetY: 0,
                })
              }
              className="w-full py-1.5 px-2.5 rounded border border-surface-200 dark:border-surface-700 hover:bg-surface-50 dark:hover:bg-surface-800 text-surface-600 dark:text-surface-300 text-[11px] font-medium flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
              data-testid="prop-image-reset-styling"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Image Styling</span>
            </button>
          </div>
        );
      })()}

      {/* 4. Common Spatial Properties: Position, Size, Rotation, Opacity */}
      <div className="flex flex-col gap-3 border-t border-surface-100 dark:border-surface-800 pt-3 text-xs">
        <span className="text-[11px] font-semibold text-surface-400 uppercase tracking-wider">Geometry & Transform</span>

        {/* X and Y */}
        <div className="grid grid-cols-2 gap-2">
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-medium text-surface-500">X Position (pt)</label>
            <input
              type="number"
              value={Math.round(transform.x)}
              disabled={locked}
              onChange={(e) => onUpdateTransform(element.id, { x: Number(e.target.value) || 0 })}
              className="px-2 py-1.5 border border-surface-200 dark:border-surface-700 rounded bg-surface-50 dark:bg-surface-800 disabled:opacity-50 text-xs"
              data-testid="prop-pos-x"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-medium text-surface-500">Y Position (pt)</label>
            <input
              type="number"
              value={Math.round(transform.y)}
              disabled={locked}
              onChange={(e) => onUpdateTransform(element.id, { y: Number(e.target.value) || 0 })}
              className="px-2 py-1.5 border border-surface-200 dark:border-surface-700 rounded bg-surface-50 dark:bg-surface-800 disabled:opacity-50 text-xs"
              data-testid="prop-pos-y"
            />
          </div>
        </div>

        {/* Width and Height */}
        <div className="grid grid-cols-2 gap-2">
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-medium text-surface-500">Width (pt)</label>
            <input
              type="number"
              min={5}
              value={Math.round(transform.width)}
              disabled={locked}
              onChange={(e) => {
                const val = Math.max(5, Number(e.target.value) || 5);
                onUpdateTransform(element.id, { width: val });
              }}
              className="px-2 py-1.5 border border-surface-200 dark:border-surface-700 rounded bg-surface-50 dark:bg-surface-800 disabled:opacity-50 text-xs"
              data-testid="prop-width"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-medium text-surface-500">Height (pt)</label>
            <input
              type="number"
              min={5}
              value={Math.round(transform.height)}
              disabled={locked}
              onChange={(e) => {
                const val = Math.max(5, Number(e.target.value) || 5);
                onUpdateTransform(element.id, { height: val });
              }}
              className="px-2 py-1.5 border border-surface-200 dark:border-surface-700 rounded bg-surface-50 dark:bg-surface-800 disabled:opacity-50 text-xs"
              data-testid="prop-height"
            />
          </div>
        </div>

        {/* Rotation */}
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between text-[11px] font-medium text-surface-500">
            <span>Rotation</span>
            <span>{transform.rotation}°</span>
          </div>
          <input
            type="range"
            min={0}
            max={360}
            value={transform.rotation}
            disabled={locked}
            onChange={(e) => onUpdateTransform(element.id, { rotation: Number(e.target.value) })}
            className="w-full accent-brand-600"
            data-testid="prop-rotation"
          />
        </div>

        {/* Opacity */}
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between text-[11px] font-medium text-surface-500">
            <span>Opacity</span>
            <span>{Math.round(element.opacity * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(element.opacity * 100)}
            disabled={locked}
            onChange={(e) => onUpdateElement(element.id, { opacity: Number(e.target.value) / 100 })}
            className="w-full accent-brand-600"
            data-testid="prop-opacity"
          />
        </div>
      </div>
    </div>
  );
};

export default PropertiesPanel;
