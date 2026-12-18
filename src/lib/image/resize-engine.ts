/**
 * Universal Exact Resize & Unit-to-Pixel Engine (Phase 4)
 *
 * Single authoritative conversion & rendering path for:
 * - px / mm / cm / inch -> integer output pixels
 * - DPI & safety-limit validation (reusing unit-converter.ts thresholds)
 * - Single-pass Crop -> Resize rendering via transformImage()
 *
 * Zero UI dependencies; strictly testable in Node or browser.
 */

import type { CropCoordinates } from "../../types/crop.ts";
import type { ResizeUnit } from "../../types/image-resizer.ts";
import {
  calculateDimensionPixels,
  MIN_DPI,
  MAX_DPI,
  MAX_SAFE_PIXEL_DIMENSION,
  MAX_SAFE_TOTAL_PIXELS,
} from "../crop/unit-converter.ts";
import { transformImage, type AnyCanvas } from "./transform.ts";

export const SUPPORTED_RESIZE_DPI_PRESETS = [72, 150, 200, 300, 600] as const;

export interface ResizeResolutionInput {
  resizeEnabled: boolean;
  width: number;
  height: number;
  unit: ResizeUnit;
  dpi: number;
  effectiveSourceWidth: number;
  effectiveSourceHeight: number;
}

export interface ResizeResolutionResult {
  isValid: boolean;
  widthPx: number;
  heightPx: number;
  errors: {
    width?: string;
    height?: string;
    dpi?: string;
    general?: string;
  };
}

/**
 * Authoritative unit-to-pixel conversion and safety validation.
 * Used identically by UI live readouts, validation, and final canvas rendering.
 */
export function resolveResizeOutput(
  input: ResizeResolutionInput
): ResizeResolutionResult {
  const safeSrcW = Math.max(1, Math.round(input.effectiveSourceWidth));
  const safeSrcH = Math.max(1, Math.round(input.effectiveSourceHeight));

  if (!input.resizeEnabled) {
    return {
      isValid: true,
      widthPx: safeSrcW,
      heightPx: safeSrcH,
      errors: {},
    };
  }

  const errors: ResizeResolutionResult["errors"] = {};

  if (
    typeof input.width !== "number" ||
    isNaN(input.width) ||
    !isFinite(input.width) ||
    input.width <= 0
  ) {
    errors.width = "Width must be greater than zero.";
  }

  if (
    typeof input.height !== "number" ||
    isNaN(input.height) ||
    !isFinite(input.height) ||
    input.height <= 0
  ) {
    errors.height = "Height must be greater than zero.";
  }

  if (
    typeof input.dpi !== "number" ||
    isNaN(input.dpi) ||
    !isFinite(input.dpi) ||
    input.dpi <= 0
  ) {
    errors.dpi = "DPI must be greater than zero.";
  } else if (input.dpi < MIN_DPI || input.dpi > MAX_DPI) {
    errors.dpi = `DPI must be between ${MIN_DPI} and ${MAX_DPI}.`;
  }

  let widthPx = 0;
  let heightPx = 0;

  if (input.unit === "px") {
    // In pixel mode, DPI never alters output pixel dimensions
    widthPx = errors.width ? 0 : Math.round(input.width);
    heightPx = errors.height ? 0 : Math.round(input.height);
    if (!errors.width && widthPx < 1) {
      errors.width = "Width must be at least 1 px.";
    }
    if (!errors.height && heightPx < 1) {
      errors.height = "Height must be at least 1 px.";
    }
  } else {
    const validDpi =
      typeof input.dpi === "number" && !isNaN(input.dpi) && input.dpi > 0
        ? input.dpi
        : 300;
    widthPx = errors.width
      ? 0
      : calculateDimensionPixels(input.width, input.unit, validDpi);
    heightPx = errors.height
      ? 0
      : calculateDimensionPixels(input.height, input.unit, validDpi);

    if (!errors.width && widthPx < 1) {
      errors.width = "Physical width is too small (rounds to less than 1 px).";
    }
    if (!errors.height && heightPx < 1) {
      errors.height = "Physical height is too small (rounds to less than 1 px).";
    }
  }

  if (widthPx > MAX_SAFE_PIXEL_DIMENSION || heightPx > MAX_SAFE_PIXEL_DIMENSION) {
    errors.general = `Output dimensions (${widthPx} × ${heightPx} px) exceed the safe limit of ${MAX_SAFE_PIXEL_DIMENSION.toLocaleString()} px per side.`;
  } else if (
    widthPx > 0 &&
    heightPx > 0 &&
    widthPx * heightPx > MAX_SAFE_TOTAL_PIXELS
  ) {
    errors.general = `Output resolution (${(widthPx * heightPx).toLocaleString()} pixels) exceeds the 50 MP browser safety limit.`;
  }

  return {
    isValid: Object.keys(errors).length === 0,
    widthPx,
    heightPx,
    errors,
  };
}

/**
 * Computes proportional counterpart dimension using the effective source aspect ratio.
 */
export function computeProportionalDimension(
  changedValue: number,
  changedAxis: "width" | "height",
  sourceAspectRatio: number,
  unit: ResizeUnit
): number {
  if (
    typeof changedValue !== "number" ||
    isNaN(changedValue) ||
    !isFinite(changedValue) ||
    changedValue <= 0 ||
    !sourceAspectRatio ||
    sourceAspectRatio <= 0
  ) {
    return 0;
  }

  const raw =
    changedAxis === "width"
      ? changedValue / sourceAspectRatio
      : changedValue * sourceAspectRatio;

  return unit === "px" ? Math.max(1, Math.round(raw)) : Number(raw.toFixed(2));
}

export interface ExecuteResizePipelineOptions {
  cropEnabled: boolean;
  cropRegion: CropCoordinates | null;
  resizeEnabled: boolean;
  targetWidthPx: number;
  targetHeightPx: number;
  backgroundColor?: string;
}

/**
 * Single-pass raster transformation from decoded original source:
 * Original Source -> Optional Crop -> Optional Exact Resize -> Canvas.
 */
export function renderResizedOutputCanvas(
  source: CanvasImageSource,
  options: ExecuteResizePipelineOptions
): AnyCanvas {
  const crop =
    options.cropEnabled && options.cropRegion
      ? {
          x: options.cropRegion.x,
          y: options.cropRegion.y,
          width: options.cropRegion.width,
          height: options.cropRegion.height,
        }
      : undefined;

  const resize = options.resizeEnabled
    ? {
        width: options.targetWidthPx,
        height: options.targetHeightPx,
        maintainAspectRatio: false,
        smoothingQuality: "high" as const,
      }
    : undefined;

  return transformImage(source, {
    crop,
    resize,
    backgroundColor: options.backgroundColor,
  });
}
