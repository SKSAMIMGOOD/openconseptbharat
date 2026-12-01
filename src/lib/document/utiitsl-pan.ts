/**
 * Independent UTIITSL e-PAN Cropping Configuration & Coordinate Calculator
 *
 * Uses fixed normalized coordinates calibrated for the UTIITSL A4 portrait e-PAN PDF layout:
 * - Page size: 595 x 842 pt (A4 Portrait)
 * - Origin: Top-left
 * - Reference resolution: 300 DPI
 * - Coordinates already include the 0.2 mm inward inset (no extra inset applied).
 *
 * Strictly isolated from NSDL (Protean) detection and coordinates.
 * Zero morphological, connected-component, blue-edge, or solid-block detection.
 */

import type { CropCoordinates } from "@/types/crop";
import type { DualDocumentDetectionResult } from "@/types/document-studio";

export interface UtiitslCaptureBounds {
  readonly xStart: number;
  readonly xEnd: number;
  readonly yStart: number;
  readonly yEnd: number;
  readonly expectedWidthMm: number;
  readonly expectedHeightMm: number;
}

export const UTIITSL_PAGE_SPEC = {
  widthPt: 595,
  heightPt: 842,
  orientation: "portrait" as const,
  origin: "top-left" as const,
  referenceDpi: 300,
  aspectRatio: 595 / 842, // ~0.70665
  minAspectRatio: 0.66,
  maxAspectRatio: 0.75,
  minWidthPx: 100,
  minHeightPx: 140,
} as const;

export const UTIITSL_PAN_CAPTURE_COORDINATES: {
  readonly front: UtiitslCaptureBounds;
  readonly back: UtiitslCaptureBounds;
} = {
  front: {
    xStart: 0.06230,
    xEnd: 0.47047,
    yStart: 0.78318,
    yEnd: 0.96355,
    expectedWidthMm: 85.67,
    expectedHeightMm: 53.57,
  },
  back: {
    xStart: 0.53071,
    xEnd: 0.93896,
    yStart: 0.78348,
    yEnd: 0.96385,
    expectedWidthMm: 85.69,
    expectedHeightMm: 53.57,
  },
} as const;

export interface UtiitslPageValidationInput {
  pdfRotation?: number;
  pageWidthPt?: number;
  pageHeightPt?: number;
}

export interface UtiitslPageValidationResult {
  isValid: boolean;
  reason?: "invalid-dimensions" | "resolution-too-small" | "rotated-pdf" | "non-portrait" | "unsupported-layout";
  message: string;
}

/**
 * Validates that the rendered page (and optional PDF metadata) matches the fixed UTIITSL A4 portrait layout.
 * Safely rejects rotated PDFs and unsupported page layouts instead of silently producing incorrect crops.
 */
export function validateUtiitslPageLayout(
  pageWidth: number,
  pageHeight: number,
  options: UtiitslPageValidationInput = {}
): UtiitslPageValidationResult {
  if (
    !Number.isFinite(pageWidth) ||
    !Number.isFinite(pageHeight) ||
    pageWidth <= 0 ||
    pageHeight <= 0
  ) {
    return {
      isValid: false,
      reason: "invalid-dimensions",
      message: "Invalid page dimensions for UTIITSL e-PAN cropping.",
    };
  }

  if (pageWidth < UTIITSL_PAGE_SPEC.minWidthPx || pageHeight < UTIITSL_PAGE_SPEC.minHeightPx) {
    return {
      isValid: false,
      reason: "resolution-too-small",
      message:
        "Page resolution is too small for UTIITSL e-PAN cropping. Please upload a valid A4 portrait e-PAN PDF or adjust the crop manually.",
    };
  }

  if (typeof options.pdfRotation === "number" && Number.isFinite(options.pdfRotation)) {
    const normalizedRot = ((options.pdfRotation % 360) + 360) % 360;
    if (normalizedRot !== 0) {
      return {
        isValid: false,
        reason: "rotated-pdf",
        message: `Rotated PDF detected (${normalizedRot}°). UTIITSL e-PAN requires an unrotated A4 portrait PDF (595 × 842 pt). Please adjust the crop manually or verify your file.`,
      };
    }
  }

  if (pageWidth >= pageHeight) {
    return {
      isValid: false,
      reason: "non-portrait",
      message:
        "Unsupported page orientation for UTIITSL e-PAN (landscape or square page detected). Expected A4 portrait layout (595 × 842 pt). Please adjust the crop manually or switch PAN format.",
    };
  }

  const aspectRatio = pageWidth / pageHeight;
  if (
    aspectRatio < UTIITSL_PAGE_SPEC.minAspectRatio ||
    aspectRatio > UTIITSL_PAGE_SPEC.maxAspectRatio
  ) {
    return {
      isValid: false,
      reason: "unsupported-layout",
      message:
        "Unsupported page layout for UTIITSL e-PAN. Expected A4 portrait proportions (595 × 842 pt). Please adjust the crop manually or switch PAN format.",
    };
  }

  if (
    typeof options.pageWidthPt === "number" &&
    typeof options.pageHeightPt === "number" &&
    options.pageWidthPt > 0 &&
    options.pageHeightPt > 0
  ) {
    if (options.pageWidthPt >= options.pageHeightPt) {
      return {
        isValid: false,
        reason: "non-portrait",
        message:
          "Unsupported PDF page orientation for UTIITSL e-PAN. Expected A4 portrait layout (595 × 842 pt).",
      };
    }
    const ptAspect = options.pageWidthPt / options.pageHeightPt;
    if (
      ptAspect < UTIITSL_PAGE_SPEC.minAspectRatio ||
      ptAspect > UTIITSL_PAGE_SPEC.maxAspectRatio
    ) {
      return {
        isValid: false,
        reason: "unsupported-layout",
        message:
          "Unsupported PDF page dimensions for UTIITSL e-PAN. Expected A4 portrait layout (595 × 842 pt).",
      };
    }
  }

  return {
    isValid: true,
    message: "Valid UTIITSL A4 portrait layout.",
  };
}

/**
 * Calculates pixel CropCoordinates from normalized top-left coordinates relative to rendered page dimensions.
 * No extra inset is applied because the UTIITSL coordinates already include the 0.2 mm inward inset.
 */
export function calculateUtiitslCaptureCrop(
  bounds: Pick<UtiitslCaptureBounds, "xStart" | "xEnd" | "yStart" | "yEnd">,
  pageWidth: number,
  pageHeight: number
): CropCoordinates {
  const left = Math.round(bounds.xStart * pageWidth);
  const right = Math.round(bounds.xEnd * pageWidth);
  const top = Math.round(bounds.yStart * pageHeight);
  const bottom = Math.round(bounds.yEnd * pageHeight);

  const clampedLeft = Math.max(0, Math.min(pageWidth - 1, left));
  const clampedTop = Math.max(0, Math.min(pageHeight - 1, top));
  const clampedRight = Math.max(clampedLeft + 1, Math.min(pageWidth, right));
  const clampedBottom = Math.max(clampedTop + 1, Math.min(pageHeight, bottom));

  return {
    x: clampedLeft,
    y: clampedTop,
    width: clampedRight - clampedLeft,
    height: clampedBottom - clampedTop,
  };
}

/**
 * Generates safe centered CR80 fallback crops for manual adjustment when UTIITSL layout validation fails.
 */
function createSafeFallbackCrops(
  pageWidth: number,
  pageHeight: number
): { frontCrop: CropCoordinates; backCrop: CropCoordinates } {
  const safeW = Math.max(2, Math.round(pageWidth));
  const safeH = Math.max(2, Math.round(pageHeight));
  const halfW = Math.max(1, Math.floor(safeW / 2));
  const cr80Aspect = 85.6 / 53.98;

  const fitInHalf = (offsetX: number, regionW: number): CropCoordinates => {
    let cropW = Math.max(1, Math.round(regionW * 0.85));
    let cropH = Math.max(1, Math.round(cropW / cr80Aspect));
    if (cropH > safeH * 0.85) {
      cropH = Math.max(1, Math.round(safeH * 0.85));
      cropW = Math.max(1, Math.min(regionW, Math.round(cropH * cr80Aspect)));
    }
    const x = offsetX + Math.max(0, Math.round((regionW - cropW) / 2));
    const y = Math.max(0, Math.round((safeH - cropH) / 2));
    return { x, y, width: cropW, height: cropH };
  };

  return {
    frontCrop: fitInHalf(0, halfW),
    backCrop: fitInHalf(halfW, safeW - halfW),
  };
}

/**
 * Computes UTIITSL e-PAN Front and Back capture crops using fixed normalized A4 coordinates.
 * Rejects rotated or non-A4-portrait layouts safely rather than silently returning incorrect crops.
 */
export function detectUtiitslPanCard(
  pageWidth: number,
  pageHeight: number,
  options: UtiitslPageValidationInput = {}
): DualDocumentDetectionResult {
  const validation = validateUtiitslPageLayout(pageWidth, pageHeight, options);

  if (!validation.isValid) {
    const safeFallbacks = createSafeFallbackCrops(
      Number.isFinite(pageWidth) && pageWidth > 0 ? pageWidth : 2,
      Number.isFinite(pageHeight) && pageHeight > 0 ? pageHeight : 2
    );
    return {
      detected: false,
      confidence: 0,
      frontCrop: safeFallbacks.frontCrop,
      backCrop: safeFallbacks.backCrop,
      layout: "pan",
      strategyUsed: "utiitsl-fixed-a4-layout-rejected",
      message: validation.message,
    };
  }

  const frontCrop = calculateUtiitslCaptureCrop(
    UTIITSL_PAN_CAPTURE_COORDINATES.front,
    pageWidth,
    pageHeight
  );
  const backCrop = calculateUtiitslCaptureCrop(
    UTIITSL_PAN_CAPTURE_COORDINATES.back,
    pageWidth,
    pageHeight
  );

  return {
    detected: true,
    confidence: 1,
    frontCrop,
    backCrop,
    layout: "pan",
    strategyUsed: "utiitsl-fixed-a4-normalized-coords",
    message:
      "UTIITSL e-PAN Front and Back card regions extracted using calibrated A4 portrait coordinates.",
  };
}
