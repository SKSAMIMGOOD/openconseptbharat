"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  Sliders,
  Eraser,
  Highlighter,
  Stamp,
  Undo2,
  Redo2,
  RotateCcw,
  Sun,
  Contrast,
  Palette,
  Eye,
  Check,
  X,
  Sparkles,
  Type,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Trash2,
  Minus,
  Plus,
  Pencil,
  ImagePlus,
  Upload,
  Scissors,
  Crop,
  RefreshCw,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import type {
  AnnotationToolType,
  DocumentEnhancementSettings,
  WatermarkConfig,
  WatermarkScope,
  ColorFilterSettings,
  TextAnnotationElement,
  TextAlignOption,
  ImageAnnotationElement,
} from "@/types/raw-image-to-pdf";
import {
  DEFAULT_WATERMARK_CONFIG,
  COLOR_FILTER_PRESETS,
  TEXT_FONT_FAMILIES,
} from "@/types/raw-image-to-pdf";
import type { AnnotationTransitionOptions } from "@/lib/raw-image-to-pdf/annotation-history";
import {
  TEXT_COLOR_PRESETS,
  MIN_TEXT_FONT_SIZE,
  MAX_TEXT_FONT_SIZE,
  clampTextFontSize,
  clampTextBoxWidth,
  getMinTextBoxWidth,
} from "@/lib/raw-image-to-pdf/text-annotation-utils";
import { clampImageOpacity } from "@/lib/raw-image-to-pdf/image-annotation-utils";

export interface DocumentEditToolbarProps {
  activeTool: AnnotationToolType;
  onSelectTool: (tool: AnnotationToolType) => void;
  // Global Enhancements
  globalEnhancements: DocumentEnhancementSettings;
  onUpdateEnhancement: <K extends keyof DocumentEnhancementSettings>(
    key: K,
    val: DocumentEnhancementSettings[K]
  ) => void;
  onResetEnhancements: () => void;
  // Global Color Filter
  globalColorFilter: ColorFilterSettings;
  onUpdateColorFilter: (filter: ColorFilterSettings) => void;
  onResetColorFilter: () => void;
  // Eraser options
  eraserSize: number;
  onChangeEraserSize: (size: number) => void;
  eraserColor: string;
  onChangeEraserColor: (color: string) => void;
  // Highlighter options
  highlighterSize: number;
  onChangeHighlighterSize: (size: number) => void;
  highlighterColor: string;
  onChangeHighlighterColor: (color: string) => void;
  highlighterOpacity: number;
  onChangeHighlighterOpacity: (opacity: number) => void;
  // Watermark options
  watermark: WatermarkConfig | null;
  watermarkScope?: WatermarkScope;
  totalPages?: number;
  hasGlobalWatermark?: boolean;
  onChangeWatermarkScope?: (scope: WatermarkScope) => void;
  onUpdateWatermark: (watermark: WatermarkConfig | null) => void;
  onRemoveAllWatermarks?: () => void;
  // Text annotation options
  selectedTextElement?: TextAnnotationElement | null;
  isEditingText?: boolean;
  pageNativeWidth?: number;
  onInsertText?: () => void;
  onUpdateSelectedText?: (
    updates: Partial<Omit<TextAnnotationElement, "id" | "kind">>,
    options?: AnnotationTransitionOptions
  ) => void;
  onStartEditText?: (elementId: string) => void;
  onFinishEditText?: () => void;
  onDeleteSelectedText?: (elementId: string) => void;
  // Image / Signature annotation options
  selectedImageElement?: ImageAnnotationElement | null;
  isExtractingFromDoc?: boolean;
  isCroppingImage?: boolean;
  imageAnnotationError?: string | null;
  onDismissImageError?: () => void;
  onUploadImageFile?: (file: File) => void;
  onReplaceSelectedImageFile?: (elementId: string, file: File) => void;
  onToggleExtractFromDoc?: () => void;
  onUpdateSelectedImage?: (
    updates: Partial<Omit<ImageAnnotationElement, "id" | "kind">>,
    options?: AnnotationTransitionOptions
  ) => void;
  onStartCropImage?: (elementId: string) => void;
  onApplyCropImage?: () => void;
  onCancelCropImage?: () => void;
  onResetCropImage?: (elementId: string) => void;
  onDeleteSelectedImage?: (elementId: string) => void;
  // Per-page opt-out for global edits
  applyGlobalEdits?: boolean;
  onToggleApplyGlobalEdits?: (enabled: boolean) => void;
  // History
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onResetPageEdits: () => void;
  className?: string;
}

const HIGHLIGHTER_COLORS = [
  { label: "Yellow", value: "#fef08a" },
  { label: "Green", value: "#86efac" },
  { label: "Blue", value: "#7dd3fc" },
  { label: "Pink", value: "#f472b6" },
  { label: "Orange", value: "#fdba74" },
];

const ERASER_COLORS = [
  { label: "White Paper", value: "#ffffff" },
  { label: "Warm Cream", value: "#fefce8" },
  { label: "Cool Slate", value: "#f1f5f9" },
];

type EnhancementControlKey =
  | "brightness"
  | "contrast"
  | "saturation"
  | "sharpness"
  | "grayscale"
  | "invert";

const ENHANCEMENT_OPTIONS: ReadonlyArray<{
  key: EnhancementControlKey;
  label: string;
}> = [
  { key: "brightness", label: "Brightness" },
  { key: "contrast", label: "Contrast" },
  { key: "saturation", label: "Saturation" },
  { key: "sharpness", label: "Sharpness" },
  { key: "grayscale", label: "Grayscale" },
  { key: "invert", label: "Invert" },
];

export const DocumentEditToolbar: React.FC<DocumentEditToolbarProps> = ({
  activeTool,
  onSelectTool,
  globalEnhancements,
  onUpdateEnhancement,
  onResetEnhancements,
  globalColorFilter,
  onUpdateColorFilter,
  onResetColorFilter,
  eraserSize,
  onChangeEraserSize,
  eraserColor,
  onChangeEraserColor,
  highlighterSize,
  onChangeHighlighterSize,
  highlighterColor,
  onChangeHighlighterColor,
  highlighterOpacity,
  onChangeHighlighterOpacity,
  watermark,
  watermarkScope = "all",
  totalPages = 1,
  hasGlobalWatermark = false,
  onChangeWatermarkScope,
  onUpdateWatermark,
  onRemoveAllWatermarks,
  selectedTextElement = null,
  isEditingText = false,
  pageNativeWidth = 1200,
  onInsertText,
  onUpdateSelectedText,
  onStartEditText,
  onFinishEditText,
  onDeleteSelectedText,
  selectedImageElement = null,
  isExtractingFromDoc = false,
  isCroppingImage = false,
  imageAnnotationError = null,
  onDismissImageError,
  onUploadImageFile,
  onReplaceSelectedImageFile,
  onToggleExtractFromDoc,
  onUpdateSelectedImage,
  onStartCropImage,
  onApplyCropImage,
  onCancelCropImage,
  onResetCropImage,
  onDeleteSelectedImage,
  applyGlobalEdits,
  onToggleApplyGlobalEdits,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onResetPageEdits,
  className,
}) => {
  const [showEnhancePanel, setShowEnhancePanel] = useState(false);
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [showWatermarkPanel, setShowWatermarkPanel] = useState(false);
  const [selectedEnhancementKey, setSelectedEnhancementKey] =
    useState<EnhancementControlKey>("brightness");

  const uploadImageInputRef = useRef<HTMLInputElement>(null);
  const replaceImageInputRef = useRef<HTMLInputElement>(null);
  const toolButtonRefs = useRef<Partial<Record<AnnotationToolType, HTMLButtonElement | null>>>({});

  useEffect(() => {
    const activeBtn = toolButtonRefs.current[activeTool];
    if (activeBtn && typeof activeBtn.scrollIntoView === "function") {
      activeBtn.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
        inline: "center",
      });
    }
  }, [activeTool]);

  // Coalesce continuous text slider / color picker drags into a single Undo history entry
  const continuousTextGestureRecordedRef = useRef(false);
  const continuousImageGestureRecordedRef = useRef(false);

  const handleContinuousTextUpdate = (
    updates: Partial<Omit<TextAnnotationElement, "id" | "kind">>
  ) => {
    if (!selectedTextElement || !onUpdateSelectedText) return;
    const shouldRecord = !continuousTextGestureRecordedRef.current;
    continuousTextGestureRecordedRef.current = true;
    onUpdateSelectedText(updates, { recordHistory: shouldRecord });
  };

  const resetContinuousTextGesture = () => {
    continuousTextGestureRecordedRef.current = false;
  };

  const handleContinuousImageUpdate = (
    updates: Partial<Omit<ImageAnnotationElement, "id" | "kind">>
  ) => {
    if (!selectedImageElement || !onUpdateSelectedImage) return;
    const shouldRecord = !continuousImageGestureRecordedRef.current;
    continuousImageGestureRecordedRef.current = true;
    onUpdateSelectedImage(updates, { recordHistory: shouldRecord });
  };

  const resetContinuousImageGesture = () => {
    continuousImageGestureRecordedRef.current = false;
  };

  const activeWatermark = watermark || DEFAULT_WATERMARK_CONFIG;

  const handleToolClick = (tool: AnnotationToolType) => {
    if (tool === "enhance") {
      setShowEnhancePanel((prev) => !prev);
      setShowFilterPanel(false);
      setShowWatermarkPanel(false);
      onSelectTool(tool);
    } else if (tool === "filter") {
      setShowFilterPanel((prev) => !prev);
      setShowEnhancePanel(false);
      setShowWatermarkPanel(false);
      onSelectTool(tool);
    } else if (tool === "watermark") {
      setShowWatermarkPanel((prev) => !prev);
      setShowEnhancePanel(false);
      setShowFilterPanel(false);
      onSelectTool(tool);
    } else if (tool === "text") {
      setShowEnhancePanel(false);
      setShowFilterPanel(false);
      setShowWatermarkPanel(false);
      if (onInsertText) {
        onInsertText();
      } else {
        onSelectTool(activeTool === "text" ? "select" : "text");
      }
    } else {
      setShowEnhancePanel(false);
      setShowFilterPanel(false);
      setShowWatermarkPanel(false);
      onSelectTool(activeTool === tool ? "select" : tool);
    }
  };

  const safeNativeWidth = Math.max(100, pageNativeWidth || 1200);
  const minTextWidth = getMinTextBoxWidth(safeNativeWidth);
  const maxTextWidth = selectedTextElement
    ? Math.max(minTextWidth, safeNativeWidth - Math.max(0, selectedTextElement.x))
    : safeNativeWidth;

  return (
    <div className={cn("relative flex flex-col w-full bg-slate-900 border-t border-slate-800 z-30", className)}>
      {/* 1. Contextual Secondary Settings Bar (Visible based on selected tool) */}

      {/* Eraser Settings Bar */}
      {activeTool === "eraser" && (
        <div className="flex items-center justify-between gap-3 px-3 sm:px-4 py-2 bg-slate-850 border-b border-slate-800 text-xs overflow-x-auto scrollbar-none flex-nowrap">
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <span className="font-semibold text-slate-300 whitespace-nowrap">Eraser:</span>
            <input
              type="range"
              min={6}
              max={64}
              value={eraserSize}
              onChange={(e) => onChangeEraserSize(Number(e.target.value))}
              className="w-24 sm:w-36 accent-blue-500 cursor-pointer"
            />
            <span className="text-slate-400 font-mono w-8 shrink-0">{eraserSize}px</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-slate-400 whitespace-nowrap">Tone:</span>
            <div className="flex items-center gap-1.5">
              {ERASER_COLORS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => onChangeEraserColor(c.value)}
                  className={cn(
                    "w-5 h-5 rounded-full border transition-all shrink-0",
                    eraserColor === c.value
                      ? "border-blue-500 ring-2 ring-blue-500/40 scale-110"
                      : "border-slate-600 hover:scale-105"
                  )}
                  style={{ backgroundColor: c.value }}
                  title={c.label}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Highlighter Settings Bar */}
      {activeTool === "highlighter" && (
        <div className="flex items-center justify-between gap-3 px-3 sm:px-4 py-2 bg-slate-850 border-b border-slate-800 text-xs overflow-x-auto scrollbar-none flex-nowrap">
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <span className="font-semibold text-slate-300 whitespace-nowrap">Highlighter:</span>
            <input
              type="range"
              min={10}
              max={72}
              value={highlighterSize}
              onChange={(e) => onChangeHighlighterSize(Number(e.target.value))}
              className="w-24 sm:w-36 accent-blue-500 cursor-pointer"
            />
            <span className="text-slate-400 font-mono w-8 shrink-0">{highlighterSize}px</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-slate-400 whitespace-nowrap">Color:</span>
            <div className="flex items-center gap-1.5">
              {HIGHLIGHTER_COLORS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => onChangeHighlighterColor(c.value)}
                  className={cn(
                    "w-5 h-5 rounded-full border transition-all shrink-0",
                    highlighterColor === c.value
                      ? "border-white ring-2 ring-blue-500 scale-110"
                      : "border-slate-600 hover:scale-105"
                  )}
                  style={{ backgroundColor: c.value }}
                  title={c.label}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Text Annotation Controls Bar (Visible when a text element is selected or Add Text mode is active) */}
      {(selectedTextElement || activeTool === "text") &&
        !showEnhancePanel &&
        !showFilterPanel &&
        !showWatermarkPanel && (
          <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 px-3 sm:px-4 py-2 bg-slate-850 border-b border-slate-800 text-xs">
            {selectedTextElement ? (
              <>
                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                  {/* Edit / Done Toggle */}
                  {isEditingText ? (
                    <button
                      type="button"
                      onClick={() => onFinishEditText?.()}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-semibold transition-colors"
                      title="Finish editing text (Esc or Ctrl+Enter)"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Done</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onStartEditText?.(selectedTextElement.id)}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/40 font-semibold transition-colors"
                      title="Edit text content (or double-click box)"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Edit Text</span>
                    </button>
                  )}

                  {/* Font Family Selector */}
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-400 hidden sm:inline">Font:</span>
                    <select
                      aria-label="Text font family"
                      value={selectedTextElement.fontFamily}
                      onChange={(e) =>
                        onUpdateSelectedText?.({ fontFamily: e.target.value })
                      }
                      className="px-2 py-1 rounded-md bg-slate-900 border border-slate-700 text-slate-200 text-xs focus:outline-none focus:border-blue-500 cursor-pointer max-w-[145px]"
                    >
                      {TEXT_FONT_FAMILIES.map((font) => (
                        <option key={font.id} value={font.fontFamily}>
                          {font.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Font Size Controls */}
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-400 hidden sm:inline">Size:</span>
                    <button
                      type="button"
                      aria-label="Decrease font size"
                      onClick={() =>
                        onUpdateSelectedText?.({
                          fontSize: clampTextFontSize(selectedTextElement.fontSize - 2),
                        })
                      }
                      className="p-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white transition-colors"
                      title="Decrease font size"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <input
                      type="range"
                      aria-label="Text font size"
                      min={MIN_TEXT_FONT_SIZE}
                      max={MAX_TEXT_FONT_SIZE}
                      value={selectedTextElement.fontSize}
                      onChange={(e) =>
                        handleContinuousTextUpdate({
                          fontSize: clampTextFontSize(Number(e.target.value)),
                        })
                      }
                      onPointerUp={resetContinuousTextGesture}
                      onPointerCancel={resetContinuousTextGesture}
                      onKeyUp={resetContinuousTextGesture}
                      onBlur={resetContinuousTextGesture}
                      className="w-16 sm:w-24 accent-blue-500 cursor-pointer"
                    />
                    <span className="text-slate-300 font-mono w-10 text-right">
                      {selectedTextElement.fontSize}px
                    </span>
                    <button
                      type="button"
                      aria-label="Increase font size"
                      onClick={() =>
                        onUpdateSelectedText?.({
                          fontSize: clampTextFontSize(selectedTextElement.fontSize + 2),
                        })
                      }
                      className="p-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white transition-colors"
                      title="Increase font size"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>

                  {/* Text Alignment */}
                  <div className="flex items-center gap-0.5 bg-slate-900 p-0.5 rounded-md border border-slate-700">
                    {(
                      [
                        { align: "left", label: "Align left", Icon: AlignLeft },
                        { align: "center", label: "Align center", Icon: AlignCenter },
                        { align: "right", label: "Align right", Icon: AlignRight },
                      ] as const
                    ).map(({ align, label, Icon }) => (
                      <button
                        key={align}
                        type="button"
                        aria-label={label}
                        onClick={() =>
                          onUpdateSelectedText?.({ align: align as TextAlignOption })
                        }
                        className={cn(
                          "p-1 rounded transition-colors",
                          selectedTextElement.align === align
                            ? "bg-blue-600 text-white"
                            : "text-slate-400 hover:text-white hover:bg-slate-800"
                        )}
                        title={label}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </button>
                    ))}
                  </div>

                  {/* Text Color Swatches & Picker */}
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-400 hidden md:inline">Color:</span>
                    <div className="flex items-center gap-1">
                      {TEXT_COLOR_PRESETS.map((c) => (
                        <button
                          key={c.value}
                          type="button"
                          onClick={() => onUpdateSelectedText?.({ color: c.value })}
                          className={cn(
                            "w-4 h-4 rounded-full border transition-all",
                            selectedTextElement.color.toLowerCase() === c.value.toLowerCase()
                              ? "border-white ring-2 ring-blue-500 scale-110"
                              : "border-slate-600 hover:scale-105"
                          )}
                          style={{ backgroundColor: c.value }}
                          title={c.label}
                          aria-label={`Set text color ${c.label}`}
                        />
                      ))}
                      <label
                        className="relative w-5 h-5 rounded-full border border-slate-600 overflow-hidden cursor-pointer flex items-center justify-center bg-slate-800 hover:border-slate-400"
                        title="Custom text color"
                      >
                        <input
                          type="color"
                          aria-label="Custom text color"
                          value={selectedTextElement.color}
                          onChange={(e) =>
                            handleContinuousTextUpdate({ color: e.target.value })
                          }
                          onPointerUp={resetContinuousTextGesture}
                          onBlur={resetContinuousTextGesture}
                          className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
                        />
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-white/30"
                          style={{ backgroundColor: selectedTextElement.color }}
                        />
                      </label>
                    </div>
                  </div>

                  {/* Bounding Box Width (Wrap Control) */}
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-400">Width:</span>
                    <input
                      type="range"
                      aria-label="Text box width"
                      min={minTextWidth}
                      max={maxTextWidth}
                      value={Math.min(maxTextWidth, Math.max(minTextWidth, selectedTextElement.width))}
                      onChange={(e) =>
                        handleContinuousTextUpdate({
                          width: clampTextBoxWidth(Number(e.target.value), maxTextWidth),
                        })
                      }
                      onPointerUp={resetContinuousTextGesture}
                      onPointerCancel={resetContinuousTextGesture}
                      onKeyUp={resetContinuousTextGesture}
                      onBlur={resetContinuousTextGesture}
                      className="w-16 sm:w-24 accent-blue-500 cursor-pointer"
                    />
                    <span className="text-slate-300 font-mono w-9 text-right">
                      {Math.round((selectedTextElement.width / safeNativeWidth) * 100)}%
                    </span>
                  </div>
                </div>

                {/* Delete Selected Text Button */}
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => onDeleteSelectedText?.(selectedTextElement.id)}
                  className="ml-auto flex items-center gap-1 px-2.5 py-1 rounded-md text-red-400 hover:text-red-300 hover:bg-red-500/15 border border-red-500/30 font-medium transition-colors shrink-0"
                  title="Delete selected text element"
                  aria-label="Delete selected text"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              </>
            ) : (
              <div className="flex items-center justify-between w-full gap-2 text-slate-400">
                <span>
                  Click <strong className="text-slate-200">Add Text</strong> to insert a new text box, or click any text on the page to edit it.
                </span>
                {onInsertText && (
                  <button
                    type="button"
                    onClick={onInsertText}
                    className="px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-500 text-white font-semibold shrink-0 transition-colors"
                  >
                    + New Text Box
                  </button>
                )}
              </div>
            )}
          </div>
        )}

      {/* Hidden File Inputs for Signature / Image Upload & Replace */}
      <input
        ref={uploadImageInputRef}
        type="file"
        accept="image/png,image/jpeg,.png,.jpg,.jpeg"
        aria-label="Upload signature or image file"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) {
            onUploadImageFile?.(file);
          }
        }}
      />
      <input
        ref={replaceImageInputRef}
        type="file"
        accept="image/png,image/jpeg,.png,.jpg,.jpeg"
        aria-label="Replace selected image file"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file && selectedImageElement) {
            onReplaceSelectedImageFile?.(selectedImageElement.id, file);
          }
        }}
      />

      {/* Image / Signature Controls Bar */}
      {(selectedImageElement || activeTool === "image" || imageAnnotationError) &&
        !showEnhancePanel &&
        !showFilterPanel &&
        !showWatermarkPanel && (
          <div className="flex flex-col border-b border-slate-800 bg-slate-850 text-xs">
            {imageAnnotationError && (
              <div className="flex items-center justify-between gap-2 px-3 sm:px-4 py-1.5 bg-red-950/60 border-b border-red-800/60 text-red-200">
                <span>{imageAnnotationError}</span>
                {onDismissImageError && (
                  <button
                    type="button"
                    onClick={onDismissImageError}
                    className="text-red-300 hover:text-white p-0.5"
                    aria-label="Dismiss image error"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}

            {(selectedImageElement || activeTool === "image") && (
              <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 px-3 sm:px-4 py-2">
                {selectedImageElement ? (
                  isCroppingImage ? (
                    <div className="flex flex-wrap items-center justify-between w-full gap-2">
                      <span className="text-slate-300 font-medium">
                        Drag the crop corners directly on the image to trim margins cleanly.
                      </span>
                      <div className="flex items-center gap-2 ml-auto">
                        <button
                          type="button"
                          onClick={() => onCancelCropImage?.()}
                          className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 font-medium transition-colors"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => onApplyCropImage?.()}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-semibold transition-colors"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Apply Crop</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                        {/* Thumbnail Preview Pill */}
                        <div className="flex items-center gap-1.5 px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={selectedImageElement.previewUrl}
                            alt="Selected signature or image preview"
                            className="w-6 h-6 object-contain rounded-xs bg-white/90"
                          />
                          <span className="text-[11px] text-slate-300 font-medium hidden sm:inline">
                            {selectedImageElement.sourceType === "extract" ? "Extracted" : "Uploaded"}
                          </span>
                        </div>

                        {/* Replace Image */}
                        <button
                          type="button"
                          onClick={() => replaceImageInputRef.current?.click()}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 font-medium transition-colors"
                          title="Replace image with a different PNG or JPG"
                        >
                          <RefreshCw className="w-3 h-3 text-sky-400" />
                          <span>Replace</span>
                        </button>

                        {/* Opacity Control */}
                        <div className="flex items-center gap-1.5">
                          <span className="text-slate-400">Opacity:</span>
                          <input
                            type="range"
                            aria-label="Image opacity"
                            min={5}
                            max={100}
                            value={Math.round((selectedImageElement.opacity ?? 1) * 100)}
                            onChange={(e) =>
                              handleContinuousImageUpdate({
                                opacity: clampImageOpacity(Number(e.target.value) / 100),
                              })
                            }
                            onPointerUp={resetContinuousImageGesture}
                            onPointerCancel={resetContinuousImageGesture}
                            onKeyUp={resetContinuousImageGesture}
                            onBlur={resetContinuousImageGesture}
                            className="w-20 sm:w-28 accent-blue-500 cursor-pointer"
                          />
                          <span className="text-slate-300 font-mono w-9 text-right">
                            {Math.round((selectedImageElement.opacity ?? 1) * 100)}%
                          </span>
                        </div>

                        {/* Non-Destructive Crop */}
                        <button
                          type="button"
                          onClick={() => onStartCropImage?.(selectedImageElement.id)}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 font-medium transition-colors"
                          title="Non-destructively crop selected image"
                        >
                          <Crop className="w-3 h-3 text-emerald-400" />
                          <span>Crop</span>
                        </button>

                        {/* Reset Crop */}
                        {selectedImageElement.crop && (
                          <button
                            type="button"
                            onClick={() => onResetCropImage?.(selectedImageElement.id)}
                            className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-900 hover:bg-slate-800 text-amber-300 border border-amber-500/40 font-medium transition-colors"
                            title="Reset crop back to original image bounds"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Reset Crop</span>
                          </button>
                        )}
                      </div>

                      {/* Delete Selected Image */}
                      <button
                        type="button"
                        onClick={() => onDeleteSelectedImage?.(selectedImageElement.id)}
                        className="ml-auto flex items-center gap-1 px-2.5 py-1 rounded-md text-red-400 hover:text-red-300 hover:bg-red-500/15 border border-red-500/30 font-medium transition-colors shrink-0"
                        title="Delete selected image element"
                        aria-label="Delete selected image"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </>
                  )
                ) : (
                  <div className="flex flex-wrap items-center justify-between w-full gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => uploadImageInputRef.current?.click()}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white font-semibold transition-colors"
                        title="Upload PNG (transparent supported) or JPG signature/image"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Image (PNG/JPG)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleExtractFromDoc?.()}
                        className={cn(
                          "flex items-center gap-1.5 px-3 py-1.5 rounded-md border font-semibold transition-colors",
                          isExtractingFromDoc
                            ? "bg-emerald-600 border-emerald-400 text-white shadow-xs"
                            : "bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200"
                        )}
                        title="Drag a rectangle on the scanned document to extract a signature or stamp"
                      >
                        <Scissors className="w-3.5 h-3.5" />
                        <span>
                          {isExtractingFromDoc ? "Cancel Extract" : "Extract from Document"}
                        </span>
                      </button>
                    </div>

                    <span className="text-slate-400 text-[11px]">
                      {isExtractingFromDoc
                        ? "Drag across the document page to extract an area."
                        : "Supports transparent PNGs up to 5 MB, or extract any region from this page."}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

      {/* Enhance Sliders Drawer */}
      {showEnhancePanel && (
        <div className="p-2.5 sm:p-4 bg-slate-950/95 border-b border-slate-800 text-xs animate-in slide-in-from-bottom-2 duration-150">
          {/* Mobile Single-Row Selector + Active Control */}
          <div className="sm:hidden space-y-2.5">
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none flex-nowrap">
              {ENHANCEMENT_OPTIONS.map((opt) => {
                const isSelected = selectedEnhancementKey === opt.key;
                const val = globalEnhancements[opt.key];
                const isModified =
                  typeof val === "boolean" ? val : val !== 0;

                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setSelectedEnhancementKey(opt.key)}
                    className={cn(
                      "px-2.5 py-1.5 rounded-lg font-semibold whitespace-nowrap shrink-0 border transition-colors",
                      isSelected
                        ? "bg-blue-600 border-blue-500 text-white"
                        : isModified
                        ? "bg-blue-950/60 border-blue-500/40 text-blue-300"
                        : "bg-slate-900 border-slate-800 text-slate-300"
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={onResetEnhancements}
                className="px-2.5 py-1.5 rounded-lg font-medium whitespace-nowrap shrink-0 text-slate-300 bg-slate-800 border border-slate-700"
              >
                Reset All
              </button>
            </div>

            {/* Active Control Only */}
            {selectedEnhancementKey === "grayscale" ? (
              <label className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 cursor-pointer select-none text-slate-200">
                <span className="font-medium">B&amp;W / Grayscale</span>
                <input
                  type="checkbox"
                  checked={globalEnhancements.grayscale}
                  onChange={(e) => onUpdateEnhancement("grayscale", e.target.checked)}
                  className="w-4 h-4 rounded text-blue-600 bg-slate-800 border-slate-700"
                />
              </label>
            ) : selectedEnhancementKey === "invert" ? (
              <label className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 cursor-pointer select-none text-slate-200">
                <span className="font-medium">Invert (Negative)</span>
                <input
                  type="checkbox"
                  checked={globalEnhancements.invert}
                  onChange={(e) => onUpdateEnhancement("invert", e.target.checked)}
                  className="w-4 h-4 rounded text-blue-600 bg-slate-800 border-slate-700"
                />
              </label>
            ) : (
              <div className="space-y-1 px-1">
                <div className="flex justify-between text-slate-300 font-medium">
                  <span>
                    {ENHANCEMENT_OPTIONS.find((o) => o.key === selectedEnhancementKey)?.label}
                  </span>
                  <span className="font-mono">
                    {selectedEnhancementKey === "sharpness"
                      ? `+${globalEnhancements.sharpness}`
                      : globalEnhancements[selectedEnhancementKey] > 0
                      ? `+${globalEnhancements[selectedEnhancementKey]}`
                      : globalEnhancements[selectedEnhancementKey]}
                  </span>
                </div>
                <input
                  type="range"
                  min={selectedEnhancementKey === "sharpness" ? 0 : -100}
                  max={100}
                  value={globalEnhancements[selectedEnhancementKey]}
                  onChange={(e) =>
                    onUpdateEnhancement(selectedEnhancementKey, Number(e.target.value))
                  }
                  className="w-full accent-blue-500 cursor-pointer"
                />
              </div>
            )}
          </div>

          {/* Desktop Multi-Column Enhancement Sliders */}
          <div className="hidden sm:grid sm:grid-cols-2 md:grid-cols-3 gap-4">
            {/* Brightness */}
            <div className="space-y-1">
              <div className="flex justify-between text-slate-300 font-medium">
                <span>Brightness</span>
                <span className="font-mono">{globalEnhancements.brightness > 0 ? `+${globalEnhancements.brightness}` : globalEnhancements.brightness}</span>
              </div>
              <input
                type="range"
                min={-100}
                max={100}
                value={globalEnhancements.brightness}
                onChange={(e) => onUpdateEnhancement("brightness", Number(e.target.value))}
                className="w-full accent-blue-500 cursor-pointer"
              />
            </div>

            {/* Contrast */}
            <div className="space-y-1">
              <div className="flex justify-between text-slate-300 font-medium">
                <span>Contrast</span>
                <span className="font-mono">{globalEnhancements.contrast > 0 ? `+${globalEnhancements.contrast}` : globalEnhancements.contrast}</span>
              </div>
              <input
                type="range"
                min={-100}
                max={100}
                value={globalEnhancements.contrast}
                onChange={(e) => onUpdateEnhancement("contrast", Number(e.target.value))}
                className="w-full accent-blue-500 cursor-pointer"
              />
            </div>

            {/* Saturation */}
            <div className="space-y-1">
              <div className="flex justify-between text-slate-300 font-medium">
                <span>Saturation</span>
                <span className="font-mono">{globalEnhancements.saturation > 0 ? `+${globalEnhancements.saturation}` : globalEnhancements.saturation}</span>
              </div>
              <input
                type="range"
                min={-100}
                max={100}
                value={globalEnhancements.saturation}
                onChange={(e) => onUpdateEnhancement("saturation", Number(e.target.value))}
                className="w-full accent-blue-500 cursor-pointer"
              />
            </div>

            {/* Sharpness */}
            <div className="space-y-1">
              <div className="flex justify-between text-slate-300 font-medium">
                <span>Sharpness</span>
                <span className="font-mono">+{globalEnhancements.sharpness}</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={globalEnhancements.sharpness}
                onChange={(e) => onUpdateEnhancement("sharpness", Number(e.target.value))}
                className="w-full accent-blue-500 cursor-pointer"
              />
            </div>

            {/* Grayscale & Invert Toggles */}
            <div className="flex items-center gap-4 sm:col-span-2">
              <label className="flex items-center gap-2 cursor-pointer select-none text-slate-300">
                <input
                  type="checkbox"
                  checked={globalEnhancements.grayscale}
                  onChange={(e) => onUpdateEnhancement("grayscale", e.target.checked)}
                  className="w-4 h-4 rounded text-blue-600 bg-slate-800 border-slate-700"
                />
                <span>B&W / Grayscale</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer select-none text-slate-300">
                <input
                  type="checkbox"
                  checked={globalEnhancements.invert}
                  onChange={(e) => onUpdateEnhancement("invert", e.target.checked)}
                  className="w-4 h-4 rounded text-blue-600 bg-slate-800 border-slate-700"
                />
                <span>Invert (Negative)</span>
              </label>

              <button
                type="button"
                onClick={onResetEnhancements}
                className="ml-auto px-2.5 py-1 text-[11px] font-medium text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-md border border-slate-700 transition-colors"
              >
                Reset All Sliders
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Color Filter Presets Drawer */}
      {showFilterPanel && (
        <div className="p-3 sm:p-4 bg-slate-950/95 border-b border-slate-800 space-y-3 text-xs animate-in slide-in-from-bottom-2 duration-150">
          {/* Top Row: Title, Active Preset Badge, Intensity Slider, Reset */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pb-2 border-b border-slate-800/80">
            <div className="flex items-center gap-2">
              <span className="font-bold text-white text-xs sm:text-sm flex items-center gap-1.5">
                <Palette className="w-4 h-4 text-purple-400" />
                Color Filter Presets
              </span>
              {globalColorFilter.preset !== "original" && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                  {COLOR_FILTER_PRESETS.find((p) => p.id === globalColorFilter.preset)?.name}
                </span>
              )}
            </div>

            <div className="flex items-center gap-3">
              {/* Intensity Slider (Visible when active filter is selected) */}
              {globalColorFilter.preset !== "original" && (
                <div className="flex items-center gap-2 bg-slate-900/90 px-2.5 py-1 rounded-lg border border-slate-800">
                  <span className="text-slate-400 font-medium">Intensity:</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={globalColorFilter.intensity}
                    onChange={(e) =>
                      onUpdateColorFilter({
                        ...globalColorFilter,
                        intensity: Number(e.target.value),
                      })
                    }
                    className="w-20 sm:w-28 accent-purple-500 cursor-pointer"
                  />
                  <span className="font-mono text-purple-300 w-8 text-right">
                    {globalColorFilter.intensity}%
                  </span>
                </div>
              )}

              {/* Reset to Original Button */}
              <button
                type="button"
                onClick={onResetColorFilter}
                disabled={globalColorFilter.preset === "original" && globalColorFilter.intensity === 100}
                className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-400 hover:text-white bg-slate-900 hover:bg-slate-800 rounded-lg border border-slate-800 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                title="Reset to Original / Natural color"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset to Original</span>
              </button>
            </div>
          </div>

          {/* Preset Swatches: Single-row horizontal strip on mobile, 8-column grid on desktop */}
          <div className="flex sm:grid sm:grid-cols-8 gap-2 overflow-x-auto sm:overflow-visible scrollbar-none flex-nowrap">
            {COLOR_FILTER_PRESETS.map((preset) => {
              const isSelected = globalColorFilter.preset === preset.id;

              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() =>
                    onUpdateColorFilter({
                      preset: preset.id,
                      intensity: globalColorFilter.intensity || 100,
                    })
                  }
                  className={cn(
                    "group relative flex flex-col items-center p-1.5 rounded-xl border text-center transition-all shrink-0 w-[68px] sm:w-auto",
                    isSelected
                      ? "bg-purple-600/20 border-purple-500 text-white ring-2 ring-purple-500/40 shadow-sm"
                      : "bg-slate-900 hover:bg-slate-850 border-slate-800 text-slate-400 hover:text-slate-200"
                  )}
                  title={preset.description}
                >
                  {/* Visual Swatch Preview Box */}
                  <div className="relative w-full aspect-square max-h-9 sm:max-h-12 rounded-lg overflow-hidden bg-slate-800 mb-1 flex items-center justify-center border border-slate-700/60 shadow-inner">
                    <div
                      className="w-full h-full flex flex-col items-center justify-center gap-0.5 p-1 transition-all"
                      style={{ filter: preset.previewFilter }}
                    >
                      <div className="w-4/5 h-1.5 bg-gradient-to-r from-blue-400 via-amber-300 to-rose-400 rounded-xs" />
                      <div className="w-3/5 h-1 bg-slate-300 rounded-xs" />
                      <div className="w-4/5 h-1 bg-slate-400 rounded-xs" />
                    </div>

                    {isSelected && (
                      <div className="absolute inset-0 bg-purple-600/30 flex items-center justify-center">
                        <Check className="w-4 h-4 text-white drop-shadow" />
                      </div>
                    )}
                  </div>

                  <span className="text-[11px] font-semibold truncate w-full leading-tight">
                    {preset.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Watermark Settings Drawer */}
      {showWatermarkPanel && (
        <div className="p-2.5 sm:p-4 bg-slate-950/95 border-b border-slate-800 space-y-2.5 sm:space-y-3 text-xs max-h-[140px] sm:max-h-none overflow-y-auto sm:overflow-visible animate-in slide-in-from-bottom-2 duration-150">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="enableWatermark"
                  checked={Boolean(watermark?.enabled)}
                  onChange={(e) =>
                    onUpdateWatermark(
                      e.target.checked
                        ? { ...activeWatermark, enabled: true }
                        : watermark
                        ? { ...watermark, enabled: false }
                        : null
                    )
                  }
                  className="w-4 h-4 rounded text-blue-600 bg-slate-800 border-slate-700 cursor-pointer"
                />
                <label htmlFor="enableWatermark" className="font-semibold text-white cursor-pointer">
                  Enable Text Watermark
                </label>
              </div>

              {/* Explicit Watermark Scope Selector */}
              {onChangeWatermarkScope && (
                <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-slate-900 border border-slate-800">
                  <button
                    type="button"
                    onClick={() => onChangeWatermarkScope("all")}
                    className={cn(
                      "px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors",
                      watermarkScope === "all"
                        ? "bg-blue-600 text-white"
                        : "text-slate-400 hover:text-white"
                    )}
                  >
                    All Pages ({totalPages})
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeWatermarkScope("current")}
                    className={cn(
                      "px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors",
                      watermarkScope === "current"
                        ? "bg-blue-600 text-white"
                        : "text-slate-400 hover:text-white"
                    )}
                  >
                    Current Page Only
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-3">
              {watermark && watermark.enabled && (
                <button
                  type="button"
                  onClick={() => {
                    if (watermarkScope === "all" && onRemoveAllWatermarks) {
                      onRemoveAllWatermarks();
                    } else {
                      onUpdateWatermark(null);
                    }
                  }}
                  className="text-red-400 hover:text-red-300 hover:underline font-medium"
                >
                  {watermarkScope === "all" ? "Remove from All Pages" : "Remove from This Page"}
                </button>
              )}

              {watermarkScope === "current" && hasGlobalWatermark && onRemoveAllWatermarks && (
                <button
                  type="button"
                  onClick={onRemoveAllWatermarks}
                  className="text-slate-400 hover:text-red-300 hover:underline text-[11px]"
                >
                  Clear All Pages
                </button>
              )}
            </div>
          </div>

          <p className="text-[11px] text-slate-400">
            {watermarkScope === "all"
              ? `Changes apply to all ${totalPages} ${totalPages === 1 ? "page" : "pages"} in this PDF.`
              : "Changes apply only to the currently selected page."}
          </p>

          {watermark && watermark.enabled && (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-2 border-t border-slate-800/80">
              {/* Text Input */}
              <div className="space-y-1">
                <span className="text-slate-400">Text:</span>
                <input
                  type="text"
                  value={watermark.text}
                  onChange={(e) => onUpdateWatermark({ ...watermark, text: e.target.value })}
                  placeholder="CONFIDENTIAL"
                  className="w-full px-2.5 py-1 rounded bg-slate-800 border border-slate-700 text-white font-medium focus:outline-none focus:border-blue-500"
                />
              </div>

              {/* Font Size */}
              <div className="space-y-1">
                <div className="flex justify-between text-slate-400">
                  <span>Font Size:</span>
                  <span className="font-mono">{watermark.fontSize}px</span>
                </div>
                <input
                  type="range"
                  min={16}
                  max={120}
                  value={watermark.fontSize}
                  onChange={(e) => onUpdateWatermark({ ...watermark, fontSize: Number(e.target.value) })}
                  className="w-full accent-blue-500 cursor-pointer"
                />
              </div>

              {/* Opacity */}
              <div className="space-y-1">
                <div className="flex justify-between text-slate-400">
                  <span>Opacity:</span>
                  <span className="font-mono">{Math.round(watermark.opacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={90}
                  value={Math.round(watermark.opacity * 100)}
                  onChange={(e) => onUpdateWatermark({ ...watermark, opacity: Number(e.target.value) / 100 })}
                  className="w-full accent-blue-500 cursor-pointer"
                />
              </div>

              {/* Rotation */}
              <div className="space-y-1">
                <div className="flex justify-between text-slate-400">
                  <span>Rotation:</span>
                  <span className="font-mono">{watermark.rotation}°</span>
                </div>
                <input
                  type="range"
                  min={-90}
                  max={90}
                  value={watermark.rotation}
                  onChange={(e) => onUpdateWatermark({ ...watermark, rotation: Number(e.target.value) })}
                  className="w-full accent-blue-500 cursor-pointer"
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* 2. Main Primary Compact Editing Toolbar (Requirement 6) */}
      <div className="flex items-center justify-between px-2.5 sm:px-3 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] bg-slate-900 overflow-x-auto scrollbar-none flex-nowrap gap-2">
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {/* Enhance Button */}
          <button
            ref={(el) => {
              toolButtonRefs.current.enhance = el;
            }}
            type="button"
            onClick={() => handleToolClick("enhance")}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold transition-all shrink-0",
              showEnhancePanel
                ? "bg-blue-600 text-white shadow-sm"
                : "text-slate-300 hover:text-white hover:bg-slate-800"
            )}
            title="Global Document Enhancement (Brightness, Contrast, Sharpness)"
          >
            <Sliders className="w-3.5 h-3.5 text-blue-400" />
            <span>Enhance</span>
          </button>

          {/* Color Filter Button */}
          <button
            ref={(el) => {
              toolButtonRefs.current.filter = el;
            }}
            type="button"
            onClick={() => handleToolClick("filter")}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold transition-all shrink-0",
              showFilterPanel || (globalColorFilter && globalColorFilter.preset !== "original")
                ? "bg-purple-600 text-white shadow-sm"
                : "text-slate-300 hover:text-white hover:bg-slate-800"
            )}
            title="Dedicated Document Color Filter Presets (Auto Color, Grayscale, B&W, Warm, Cool, Vintage, High Contrast)"
          >
            <Palette className="w-3.5 h-3.5 text-purple-400" />
            <span>Filter</span>
          </button>

          {/* Eraser Button */}
          <button
            ref={(el) => {
              toolButtonRefs.current.eraser = el;
            }}
            type="button"
            onClick={() => handleToolClick("eraser")}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold transition-all shrink-0",
              activeTool === "eraser"
                ? "bg-blue-600 text-white shadow-sm ring-1 ring-blue-400"
                : "text-slate-300 hover:text-white hover:bg-slate-800"
            )}
            title="Pixel Retouching Eraser (Erase unwanted marks, stamps, spots)"
          >
            <Eraser className="w-3.5 h-3.5 text-rose-400" />
            <span>Eraser</span>
          </button>

          {/* Highlighter Button */}
          <button
            ref={(el) => {
              toolButtonRefs.current.highlighter = el;
            }}
            type="button"
            onClick={() => handleToolClick("highlighter")}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold transition-all shrink-0",
              activeTool === "highlighter"
                ? "bg-blue-600 text-white shadow-sm ring-1 ring-blue-400"
                : "text-slate-300 hover:text-white hover:bg-slate-800"
            )}
            title="Semi-transparent Document Highlighter"
          >
            <Highlighter className="w-3.5 h-3.5 text-amber-400" />
            <span>Highlighter</span>
          </button>

          {/* Add Text Button */}
          <button
            ref={(el) => {
              toolButtonRefs.current.text = el;
            }}
            type="button"
            onClick={() => handleToolClick("text")}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold transition-all shrink-0",
              activeTool === "text" || Boolean(selectedTextElement)
                ? "bg-blue-600 text-white shadow-sm ring-1 ring-blue-400"
                : "text-slate-300 hover:text-white hover:bg-slate-800"
            )}
            title="Insert Editable Text Annotation"
          >
            <Type className="w-3.5 h-3.5 text-sky-300" />
            <span>Add Text</span>
          </button>

          {/* Image / Sign Button */}
          <button
            ref={(el) => {
              toolButtonRefs.current.image = el;
            }}
            type="button"
            onClick={() => handleToolClick("image")}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold transition-all shrink-0",
              activeTool === "image" || Boolean(selectedImageElement)
                ? "bg-blue-600 text-white shadow-sm ring-1 ring-blue-400"
                : "text-slate-300 hover:text-white hover:bg-slate-800"
            )}
            title="Upload PNG/JPG Signature or Extract Area from Document"
          >
            <ImagePlus className="w-3.5 h-3.5 text-emerald-300" />
            <span>Image / Sign</span>
          </button>

          {/* Watermark Button */}
          <button
            ref={(el) => {
              toolButtonRefs.current.watermark = el;
            }}
            type="button"
            onClick={() => handleToolClick("watermark")}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold transition-all shrink-0",
              showWatermarkPanel || (watermark && watermark.enabled)
                ? "bg-blue-600 text-white shadow-sm"
                : "text-slate-300 hover:text-white hover:bg-slate-800"
            )}
            title="Add or Edit Text Watermark"
          >
            <Stamp className="w-3.5 h-3.5 text-indigo-400" />
            <span>Watermark</span>
          </button>
        </div>

        {/* Right Action Controls: Apply Global Edits, Undo, Redo, Reset */}
        <div className="flex items-center gap-1.5 shrink-0 pr-1">
          {onToggleApplyGlobalEdits && (
            <label className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium text-slate-300 hover:text-white cursor-pointer select-none bg-slate-850 hover:bg-slate-800 border border-slate-700/80 transition-colors">
              <input
                type="checkbox"
                checked={applyGlobalEdits ?? true}
                onChange={(e) => onToggleApplyGlobalEdits(e.target.checked)}
                className="rounded border-slate-600 bg-slate-900 text-blue-600 focus:ring-0 focus:ring-offset-0 cursor-pointer w-3.5 h-3.5"
              />
              <span className="whitespace-nowrap hidden xs:inline">Apply global edits</span>
              <span className="whitespace-nowrap xs:hidden">Global edits</span>
            </label>
          )}

          <div className="h-4 w-[1px] bg-slate-800 mx-0.5" />

          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            className={cn(
              "p-1.5 rounded-lg text-slate-300 transition-colors",
              canUndo
                ? "hover:bg-slate-800 hover:text-white"
                : "opacity-30 cursor-not-allowed"
            )}
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
          >
            <Undo2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            className={cn(
              "p-1.5 rounded-lg text-slate-300 transition-colors",
              canRedo
                ? "hover:bg-slate-800 hover:text-white"
                : "opacity-30 cursor-not-allowed"
            )}
            title="Redo (Ctrl+Y)"
            aria-label="Redo"
          >
            <Redo2 className="w-4 h-4" />
          </button>

          <div className="h-4 w-[1px] bg-slate-800 mx-1" />

          <button
            type="button"
            onClick={onResetPageEdits}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-red-400 hover:bg-slate-800 transition-colors"
            title="Reset annotations on this page"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>
      </div>
    </div>
  );
};
