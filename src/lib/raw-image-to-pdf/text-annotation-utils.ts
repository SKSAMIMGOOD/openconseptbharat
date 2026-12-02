/**
 * Raw Image to Clean PDF — Text Annotation Geometry & Editing Helpers
 *
 * Pure helpers shared between DocumentAnnotationCanvas, DocumentEditToolbar,
 * and MultiPageEditStudioModal for creating, positioning, resizing, clamping,
 * and history-safe editing of TextAnnotationElement overlays.
 */

import type {
  TextAlignOption,
  TextAnnotationElement,
} from "../../types/raw-image-to-pdf.ts";
import { TEXT_FONT_FAMILIES } from "../../types/raw-image-to-pdf.ts";

export const DEFAULT_TEXT_CONTENT = "New text";
export const DEFAULT_TEXT_COLOR = "#0f172a";
export const DEFAULT_TEXT_ALIGN: TextAlignOption = "left";
export const MIN_TEXT_FONT_SIZE = 10;
export const MAX_TEXT_FONT_SIZE = 240;
export const MIN_TEXT_BOX_WIDTH = 48;

export interface TextColorPreset {
  readonly label: string;
  readonly value: string;
}

export const TEXT_COLOR_PRESETS: ReadonlyArray<TextColorPreset> = [
  { label: "Dark Ink", value: "#0f172a" },
  { label: "Pure Black", value: "#000000" },
  { label: "Navy Blue", value: "#1e3a8a" },
  { label: "Royal Blue", value: "#2563eb" },
  { label: "Crimson Red", value: "#dc2626" },
  { label: "Emerald Green", value: "#059669" },
  { label: "White", value: "#ffffff" },
] as const;

/**
 * Computes safe minimum bounding-box width in native page coordinates.
 */
export function getMinTextBoxWidth(nativeWidth: number): number {
  const safePageWidth = Math.max(1, nativeWidth || 1);
  return Math.min(safePageWidth, Math.max(24, Math.min(MIN_TEXT_BOX_WIDTH, Math.round(safePageWidth * 0.25))));
}

/**
 * Clamps a font size in native page coordinates to a safe readable range.
 */
export function clampTextFontSize(fontSize: number): number {
  if (!Number.isFinite(fontSize)) return 36;
  return Math.max(MIN_TEXT_FONT_SIZE, Math.min(MAX_TEXT_FONT_SIZE, Math.round(fontSize)));
}

/**
 * Clamps text box bounding width to fit within native page dimensions.
 */
export function clampTextBoxWidth(width: number, nativeWidth: number): number {
  const safePageWidth = Math.max(1, nativeWidth || 1);
  const minW = getMinTextBoxWidth(safePageWidth);
  if (!Number.isFinite(width)) return minW;
  return Math.max(minW, Math.min(safePageWidth, Math.round(width)));
}

/**
 * Clamps a text box top-left coordinate inside the native page boundary.
 */
export function clampTextBoxPosition(
  x: number,
  y: number,
  boxWidth: number,
  nativeWidth: number,
  nativeHeight: number,
  estimatedHeight = 24
): { x: number; y: number } {
  const safeW = Math.max(1, nativeWidth || 1);
  const safeH = Math.max(1, nativeHeight || 1);
  const maxX = Math.max(0, safeW - Math.max(1, boxWidth));
  const maxY = Math.max(0, safeH - Math.max(12, Math.min(safeH * 0.9, estimatedHeight)));

  return {
    x: Math.max(0, Math.min(maxX, Math.round(Number.isFinite(x) ? x : 0))),
    y: Math.max(0, Math.min(maxY, Math.round(Number.isFinite(y) ? y : 0))),
  };
}

/**
 * Creates a visible, sensibly sized TextAnnotationElement positioned inside the page
 * with gentle staggering so multiple insertions remain distinct and easy to grab.
 */
export function createDefaultTextElement(
  nativeWidth: number,
  nativeHeight: number,
  existingCount = 0,
  overrides: Partial<Omit<TextAnnotationElement, "kind">> = {}
): TextAnnotationElement {
  const safeW = Math.max(100, Math.round(nativeWidth || 1200));
  const safeH = Math.max(100, Math.round(nativeHeight || 1600));

  const defaultFontSize = clampTextFontSize(Math.min(safeW, safeH) * 0.042);
  const fontSize = clampTextFontSize(overrides.fontSize ?? defaultFontSize);

  const margin = Math.max(16, Math.round(safeW * 0.05));
  const defaultWidth = clampTextBoxWidth(
    Math.max(getMinTextBoxWidth(safeW), Math.min(safeW - margin * 2, Math.round(safeW * 0.45))),
    safeW
  );
  const width = clampTextBoxWidth(overrides.width ?? defaultWidth, safeW);

  const staggerStepY = Math.round(fontSize * 1.4);
  const staggerStepX = Math.round(Math.min(24, safeW * 0.02));
  const cycleIndex = Math.max(0, existingCount) % 5;

  const baseX = Math.round((safeW - width) / 2) + (cycleIndex - 2) * staggerStepX;
  const baseY = Math.round(safeH * 0.22) + cycleIndex * staggerStepY;
  const clamped = clampTextBoxPosition(
    overrides.x ?? baseX,
    overrides.y ?? baseY,
    width,
    safeW,
    safeH,
    Math.round(fontSize * 1.4)
  );

  return {
    id:
      overrides.id ||
      `text-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    kind: "text",
    text: overrides.text ?? DEFAULT_TEXT_CONTENT,
    x: clamped.x,
    y: clamped.y,
    width,
    fontSize,
    fontFamily: overrides.fontFamily || TEXT_FONT_FAMILIES[0].fontFamily,
    color: overrides.color || DEFAULT_TEXT_COLOR,
    align: overrides.align || DEFAULT_TEXT_ALIGN,
  };
}

/**
 * Translates a screen-pixel pointer drag delta into clamped native coordinates.
 */
export function computeDraggedTextPosition(
  startElement: Pick<TextAnnotationElement, "x" | "y" | "width" | "fontSize">,
  dxDisplay: number,
  dyDisplay: number,
  displayScale: number,
  nativeWidth: number,
  nativeHeight: number,
  estimatedNativeHeight?: number
): { x: number; y: number } {
  const safeScale = displayScale > 0 ? displayScale : 1;
  const dxNative = dxDisplay / safeScale;
  const dyNative = dyDisplay / safeScale;
  const estHeight = Math.max(
    startElement.fontSize * 1.25,
    estimatedNativeHeight ?? startElement.fontSize * 1.5
  );

  return clampTextBoxPosition(
    startElement.x + dxNative,
    startElement.y + dyNative,
    startElement.width,
    nativeWidth,
    nativeHeight,
    estHeight
  );
}

/**
 * Resizes a text element's bounding width from either its left or right handle
 * while converting screen delta to native coordinates and preserving the opposite edge.
 */
export function computeResizedTextWidthBox(
  startElement: Pick<TextAnnotationElement, "x" | "width">,
  edge: "left" | "right",
  dxDisplay: number,
  displayScale: number,
  nativeWidth: number
): { x: number; width: number } {
  const safePageWidth = Math.max(1, nativeWidth || 1);
  const safeScale = displayScale > 0 ? displayScale : 1;
  const minW = getMinTextBoxWidth(safePageWidth);
  const dxNative = dxDisplay / safeScale;

  if (edge === "right") {
    const startX = Math.max(0, Math.min(safePageWidth - minW, Math.round(startElement.x)));
    const maxW = Math.max(minW, safePageWidth - startX);
    const nextWidth = Math.max(minW, Math.min(maxW, Math.round(startElement.width + dxNative)));
    return { x: startX, width: nextWidth };
  }

  // Left edge drag keeps the right edge anchored
  const startRightEdge = Math.max(
    minW,
    Math.min(safePageWidth, Math.round(startElement.x + startElement.width))
  );
  const nextX = Math.max(0, Math.min(startRightEdge - minW, Math.round(startElement.x + dxNative)));
  const nextWidth = Math.max(minW, startRightEdge - nextX);
  return { x: nextX, width: nextWidth };
}

/**
 * Proportionally scales a text element's width and fontSize from a bottom-right corner handle
 * while clamping to page boundaries and min/max typography constraints.
 */
export function computeScaledTextBoxFromCorner(
  startElement: Pick<TextAnnotationElement, "x" | "width" | "fontSize">,
  dxDisplay: number,
  displayScale: number,
  nativeWidth: number
): { width: number; fontSize: number } {
  const safePageWidth = Math.max(1, nativeWidth || 1);
  const safeScale = displayScale > 0 ? displayScale : 1;
  const minW = getMinTextBoxWidth(safePageWidth);
  const dxNative = dxDisplay / safeScale;

  const startWidth = Math.max(minW, startElement.width);
  const maxW = Math.max(minW, safePageWidth - Math.max(0, startElement.x));
  const rawTargetWidth = Math.max(minW, Math.min(maxW, startWidth + dxNative));
  const ratio = rawTargetWidth / startWidth;

  const nextFontSize = clampTextFontSize(startElement.fontSize * ratio);
  const effectiveRatio = nextFontSize / Math.max(1, startElement.fontSize);
  const nextWidth = Math.max(
    minW,
    Math.min(maxW, Math.round(startWidth * effectiveRatio))
  );

  return {
    width: nextWidth,
    fontSize: nextFontSize,
  };
}

/**
 * Resolves committed text content when leaving edit mode.
 * Prevents accidental blank/empty deletion by preserving fallbackText when draft is empty/whitespace.
 */
export function resolveCommittedTextValue(
  draftText: string,
  fallbackText: string = DEFAULT_TEXT_CONTENT
): string {
  if (!draftText || draftText.trim().length === 0) {
    return fallbackText && fallbackText.trim().length > 0
      ? fallbackText
      : DEFAULT_TEXT_CONTENT;
  }
  return draftText;
}

/**
 * Determines whether a global keyboard shortcut (Delete/Backspace/Escape/Ctrl+Z)
 * should delete a selected text element or defer to active inline text editing.
 */
export function canDeleteSelectedTextFromKeyboard(params: {
  selectedTextId: string | null;
  editingTextId: string | null;
  activeElementTagName?: string | null;
}): boolean {
  if (!params.selectedTextId) return false;
  if (params.editingTextId !== null) return false;
  const tag = (params.activeElementTagName || "").toUpperCase();
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
    return false;
  }
  return true;
}
