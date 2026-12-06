/**
 * Bulk Card Crop — Shared Document Layout & 4x6 Fold-Ready Calculator
 *
 * Bridges shared Bulk Card Crop Page Settings with Document Studio's authoritative
 * `calculatePrintPaperLayout`, validation, and sanitization helpers so both ZIP PDFs
 * and Combined PDFs (plus their live previews) share one single source of truth.
 */

import type {
  BulkA4PdfSettings,
  BulkExportSideMode,
  BulkFilePageResult,
  BulkProcessingSettings,
} from "../../types/bulk-card-crop.ts";
import type {
  DocumentPrintLayoutSettings,
  DocumentSideResult,
  PrintPaperSize,
  PrintScaleMode,
  PrintStudioArrangement,
} from "../../types/document-studio.ts";
import {
  calculatePrintPaperLayout,
  getEffectivePaperDimensions,
  sanitizeBorderSettings,
  sanitizeCustomPaper,
  sanitizeMarginValue,
  sanitizeScalePercentage,
  validatePrintAlignment,
  validatePrintMarginPreset,
  validatePrintOrientation,
  validatePrintPaperSize,
  validatePrintScaleMode,
  validatePrintStudioArrangement,
  type PrintPaperLayoutResult,
} from "../document/document-print-studio.ts";

/**
 * Resolves the active arrangement for the selected paper size.
 * 4x6 fold-ready sheets always enforce fixed vertical arrangement so the
 * back side remains rotated 180° directly below the front side.
 */
export function resolveEffectiveArrangement(
  paperSize: PrintPaperSize,
  arrangement: unknown
): PrintStudioArrangement {
  if (paperSize === "4x6") {
    return "vertical";
  }
  return validatePrintStudioArrangement(arrangement) ? arrangement : "vertical";
}

export interface BulkCombinedLayoutValidation {
  errors: string[];
  warnings: string[];
}

export function resolveCardPhysicalDimensionsMm(
  sideResult: DocumentSideResult,
  dpi: number
): { widthMm: number; heightMm: number } {
  if (
    sideResult.printSettings &&
    sideResult.printSettings.widthMm > 0 &&
    sideResult.printSettings.heightMm > 0
  ) {
    return {
      widthMm: sideResult.printSettings.widthMm,
      heightMm: sideResult.printSettings.heightMm,
    };
  }

  if (
    sideResult.croppedDimensions &&
    sideResult.croppedDimensions.width > 0 &&
    sideResult.croppedDimensions.height > 0
  ) {
    const safeDpi = dpi > 0 ? dpi : 300;
    return {
      widthMm: Number(
        ((sideResult.croppedDimensions.width / safeDpi) * 25.4).toFixed(2)
      ),
      heightMm: Number(
        ((sideResult.croppedDimensions.height / safeDpi) * 25.4).toFixed(2)
      ),
    };
  }

  return { widthMm: 85.6, heightMm: 53.98 };
}

/**
 * Converts shared Bulk Card Crop Page Settings into Document Studio's
 * authoritative DocumentPrintLayoutSettings contract.
 */
export function toDocumentPrintLayoutSettings(
  settings: BulkA4PdfSettings
): DocumentPrintLayoutSettings {
  const paperSize: PrintPaperSize = validatePrintPaperSize(settings.paperSize)
    ? settings.paperSize
    : "a4";
  const orientation = validatePrintOrientation(settings.orientation)
    ? settings.orientation
    : "portrait";
  const marginPreset = validatePrintMarginPreset(settings.marginPreset)
    ? settings.marginPreset
    : "normal";
  const alignment = validatePrintAlignment(settings.alignment)
    ? settings.alignment
    : "center";
  const scaleMode: PrintScaleMode = validatePrintScaleMode(settings.scaleMode)
    ? settings.scaleMode
    : "actual";

  return {
    paperSize,
    customPaper: sanitizeCustomPaper(settings.customPaper),
    orientation,
    marginPreset,
    margins: {
      topMm: sanitizeMarginValue(settings.margins?.topMm, 200),
      bottomMm: sanitizeMarginValue(settings.margins?.bottomMm, 200),
      leftMm: sanitizeMarginValue(settings.margins?.leftMm, 200),
      rightMm: sanitizeMarginValue(settings.margins?.rightMm, 200),
    },
    alignment,
    customPosition: {
      xMm:
        typeof settings.customPosition?.xMm === "number" &&
        isFinite(settings.customPosition.xMm)
          ? settings.customPosition.xMm
          : 0,
      yMm:
        typeof settings.customPosition?.yMm === "number" &&
        isFinite(settings.customPosition.yMm)
          ? settings.customPosition.yMm
          : 0,
    },
    scaleMode,
    customScalePercentage: sanitizeScalePercentage(
      settings.customScalePercentage
    ),
    copies: 1,
    border: sanitizeBorderSettings(settings.border),
  };
}

/**
 * Validates custom paper size, margins, and scale using Document Studio's exact boundaries.
 */
export function validateBulkCombinedLayoutSettings(
  settings: BulkA4PdfSettings
): BulkCombinedLayoutValidation {
  const errors: string[] = [];
  const warnings: string[] = [];

  const paperSize = validatePrintPaperSize(settings.paperSize)
    ? settings.paperSize
    : "a4";
  const orientation = validatePrintOrientation(settings.orientation)
    ? settings.orientation
    : "portrait";

  if (paperSize === "custom") {
    const rawW = settings.customPaper?.width;
    const rawH = settings.customPaper?.height;
    const unit = settings.customPaper?.unit === "inch" ? "inch" : "mm";

    if (
      typeof rawW !== "number" ||
      !isFinite(rawW) ||
      rawW <= 0 ||
      typeof rawH !== "number" ||
      !isFinite(rawH) ||
      rawH <= 0
    ) {
      errors.push(
        "Custom paper width and height must both be greater than 0."
      );
    } else {
      const minVal = unit === "inch" ? 1.0 : 25.4;
      const maxVal = unit === "inch" ? 48.0 : 1200.0;
      if (rawW < minVal || rawH < minVal || rawW > maxVal || rawH > maxVal) {
        warnings.push(
          `Custom paper dimensions are clamped to Document Studio limits (${minVal}–${maxVal} ${unit}).`
        );
      }
    }
  }

  const sanitizedPaper = sanitizeCustomPaper(settings.customPaper);
  const effectivePaper = getEffectivePaperDimensions(
    paperSize,
    orientation,
    sanitizedPaper
  );

  if (settings.marginPreset === "custom") {
    const m = settings.margins;
    const top = typeof m?.topMm === "number" ? m.topMm : 0;
    const bottom = typeof m?.bottomMm === "number" ? m.bottomMm : 0;
    const left = typeof m?.leftMm === "number" ? m.leftMm : 0;
    const right = typeof m?.rightMm === "number" ? m.rightMm : 0;

    if (
      !isFinite(top) ||
      top < 0 ||
      !isFinite(bottom) ||
      bottom < 0 ||
      !isFinite(left) ||
      left < 0 ||
      !isFinite(right) ||
      right < 0
    ) {
      errors.push("Custom margins must be 0 mm or greater.");
    } else {
      const minPrintable = 10;
      if (
        sanitizeMarginValue(top, effectivePaper.heightMm) +
          sanitizeMarginValue(bottom, effectivePaper.heightMm) >
          Math.max(0, effectivePaper.heightMm - minPrintable) ||
        sanitizeMarginValue(left, effectivePaper.widthMm) +
          sanitizeMarginValue(right, effectivePaper.widthMm) >
          Math.max(0, effectivePaper.widthMm - minPrintable)
      ) {
        warnings.push(
          "Margins were proportionally clamped to preserve at least 10 mm of printable sheet area."
        );
      }
    }
  }

  if (settings.scaleMode === "custom") {
    const rawScale = settings.customScalePercentage;
    if (typeof rawScale !== "number" || !isFinite(rawScale) || rawScale <= 0) {
      errors.push("Custom scale percentage must be between 10% and 500%.");
    } else if (rawScale < 10 || rawScale > 500) {
      warnings.push("Custom scale is clamped between 10% and 500%.");
    }
  }

  return { errors, warnings };
}

/**
 * Computes the individual document page layout by reusing Document Studio's
 * exact `calculatePrintPaperLayout(...)`.
 *
 * - On 4x6 paper with both Front & Back available: activates Document Studio's
 *   foldable 4x6 layout verbatim (Front upright top half, Back rotated 180° bottom
 *   half, 1 mm folding gap — unaffected by generic card spacing).
 * - On Front Only (or single available side): places only that upright side with
 *   no empty back placeholder.
 * - On A4 / A5 / Letter / Custom with both sides: applies Document Studio's layout
 *   while honoring configured card gap/spacing (`layoutSettings.spacingMm`).
 */
export function calculateBulkIndividualPageLayout(params: {
  pageResult: BulkFilePageResult;
  sideMode: BulkExportSideMode;
  effectiveSettings: BulkProcessingSettings;
  layoutSettings: BulkA4PdfSettings;
}): PrintPaperLayoutResult | null {
  const { pageResult, sideMode, effectiveSettings, layoutSettings } = params;

  const hasFront = Boolean(
    pageResult.front.isCropped && pageResult.front.croppedBlob
  );
  const hasBack =
    sideMode === "front-and-back" &&
    Boolean(pageResult.back.isCropped && pageResult.back.croppedBlob);

  if (!hasFront && !hasBack) {
    return null;
  }

  const mode =
    hasFront && hasBack ? "combined" : hasFront ? "front-only" : "back-only";
  const docLayout = toDocumentPrintLayoutSettings(layoutSettings);

  const frontImageUrl =
    effectiveSettings.enhancementEnabled && pageResult.front.enhancedPreviewUrl
      ? pageResult.front.enhancedPreviewUrl
      : pageResult.front.croppedPreviewUrl;
  const backImageUrl =
    effectiveSettings.enhancementEnabled && pageResult.back.enhancedPreviewUrl
      ? pageResult.back.enhancedPreviewUrl
      : pageResult.back.croppedPreviewUrl;

  const fDims = resolveCardPhysicalDimensionsMm(
    pageResult.front,
    effectiveSettings.dpi
  );
  const frontWithDpi: DocumentSideResult = {
    ...pageResult.front,
    printSettings: {
      ...pageResult.front.printSettings,
      widthMm: fDims.widthMm,
      heightMm: fDims.heightMm,
    },
  };

  const bDims = resolveCardPhysicalDimensionsMm(
    pageResult.back,
    effectiveSettings.dpi
  );
  const backWithDpi: DocumentSideResult = {
    ...pageResult.back,
    printSettings: {
      ...pageResult.back.printSettings,
      widthMm: bDims.widthMm,
      heightMm: bDims.heightMm,
    },
  };

  const effectiveArrangement = resolveEffectiveArrangement(
    docLayout.paperSize,
    layoutSettings.arrangement
  );

  const baseLayout = calculatePrintPaperLayout({
    layout: docLayout,
    mode,
    arrangement: effectiveArrangement,
    front: frontWithDpi,
    back: backWithDpi,
    frontImageUrl: frontImageUrl ?? undefined,
    backImageUrl: backImageUrl ?? undefined,
    isSingleSided: mode !== "combined",
  });

  const customSpacingMm = Math.max(
    0,
    Math.min(50, Number(layoutSettings.spacingMm) || 0)
  );
  if (
    baseLayout.isFoldable4x6 ||
    mode !== "combined" ||
    Math.abs(customSpacingMm - 5.0) < 0.01
  ) {
    return baseLayout;
  }

  const frontW = fDims.widthMm;
  const frontH = fDims.heightMm;
  const backW = bDims.widthMm;
  const backH = bDims.heightMm;

  const blockNatW =
    effectiveArrangement === "vertical"
      ? Math.max(frontW, backW)
      : frontW + backW + customSpacingMm;
  const blockNatH =
    effectiveArrangement === "vertical"
      ? frontH + backH + customSpacingMm
      : Math.max(frontH, backH);

  let scaleFactor = 1.0;
  if (docLayout.scaleMode === "fit") {
    if (
      blockNatW > 0 &&
      blockNatH > 0 &&
      baseLayout.printableWidthMm > 0 &&
      baseLayout.printableHeightMm > 0
    ) {
      scaleFactor = Math.min(
        baseLayout.printableWidthMm / blockNatW,
        baseLayout.printableHeightMm / blockNatH
      );
    }
  } else if (docLayout.scaleMode === "custom") {
    scaleFactor = docLayout.customScalePercentage / 100;
  }
  scaleFactor = Number(scaleFactor.toFixed(4));
  const scalePercentage = Number((scaleFactor * 100).toFixed(1));

  const scaledFrontW = Number((frontW * scaleFactor).toFixed(2));
  const scaledFrontH = Number((frontH * scaleFactor).toFixed(2));
  const scaledBackW = Number((backW * scaleFactor).toFixed(2));
  const scaledBackH = Number((backH * scaleFactor).toFixed(2));
  const scaledSpacing = Number((customSpacingMm * scaleFactor).toFixed(2));

  const blockW =
    effectiveArrangement === "vertical"
      ? Number((blockNatW * scaleFactor).toFixed(2))
      : Number((scaledFrontW + scaledBackW + scaledSpacing).toFixed(2));
  const blockH =
    effectiveArrangement === "vertical"
      ? Number((scaledFrontH + scaledBackH + scaledSpacing).toFixed(2))
      : Number((blockNatH * scaleFactor).toFixed(2));
  const extraW = Math.max(0, baseLayout.printableWidthMm - blockW);
  const extraH = Math.max(0, baseLayout.printableHeightMm - blockH);

  let relX = 0;
  let relY = 0;
  if (docLayout.alignment === "center") {
    relX = extraW / 2;
    relY = extraH / 2;
  } else if (docLayout.alignment === "top") {
    relX = extraW / 2;
    relY = 0;
  } else {
    relX = docLayout.customPosition.xMm;
    relY = docLayout.customPosition.yMm;
  }

  const frontX = Number((baseLayout.margins.leftMm + relX).toFixed(2));
  const frontY = Number((baseLayout.margins.topMm + relY).toFixed(2));
  const backX =
    effectiveArrangement === "vertical"
      ? frontX
      : Number((frontX + scaledFrontW + scaledSpacing).toFixed(2));
  const backY =
    effectiveArrangement === "vertical"
      ? Number((frontY + scaledFrontH + scaledSpacing).toFixed(2))
      : frontY;

  const adjustedItems = baseLayout.items.map((it) => {
    if (it.side === "front") {
      return {
        ...it,
        xMm: frontX,
        yMm: frontY,
        widthMm: scaledFrontW,
        heightMm: scaledFrontH,
        xPercent: Number(((frontX / baseLayout.paperWidthMm) * 100).toFixed(3)),
        yPercent: Number(
          ((frontY / baseLayout.paperHeightMm) * 100).toFixed(3)
        ),
        widthPercent: Number(
          ((scaledFrontW / baseLayout.paperWidthMm) * 100).toFixed(3)
        ),
        heightPercent: Number(
          ((scaledFrontH / baseLayout.paperHeightMm) * 100).toFixed(3)
        ),
      };
    }
    return {
      ...it,
      xMm: backX,
      yMm: backY,
      widthMm: scaledBackW,
      heightMm: scaledBackH,
      xPercent: Number(((backX / baseLayout.paperWidthMm) * 100).toFixed(3)),
      yPercent: Number(((backY / baseLayout.paperHeightMm) * 100).toFixed(3)),
      widthPercent: Number(
        ((scaledBackW / baseLayout.paperWidthMm) * 100).toFixed(3)
      ),
      heightPercent: Number(
        ((scaledBackH / baseLayout.paperHeightMm) * 100).toFixed(3)
      ),
    };
  });

  let isOverflowing = false;
  let overflowReason: string | undefined = undefined;
  for (const it of adjustedItems) {
    if (
      it.xMm < -0.1 ||
      it.yMm < -0.1 ||
      it.xMm + it.widthMm > baseLayout.paperWidthMm + 0.1 ||
      it.yMm + it.heightMm > baseLayout.paperHeightMm + 0.1
    ) {
      isOverflowing = true;
      overflowReason = `Document (${it.title}) exceeds paper sheet boundary (${baseLayout.paperWidthMm} × ${baseLayout.paperHeightMm} mm). Adjust scale, margins, or spacing.`;
      break;
    }
  }

  return {
    ...baseLayout,
    scaleFactor,
    scalePercentage,
    blockWidthMm: blockW,
    blockHeightMm: blockH,
    blockPaperX: frontX,
    blockPaperY: frontY,
    items: adjustedItems,
    isOverflowing,
    overflowReason,
  };
}
