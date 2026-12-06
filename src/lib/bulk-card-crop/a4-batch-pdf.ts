/**
 * Bulk Card Crop — Phase 4, Document Layout & 4x6 Fold-Ready Combined PDF Engine
 *
 * Reuses Document Studio's paper sizes (A4, A5, Letter, 4x6, Custom mm/in),
 * orientation, margin presets/clamping, alignment calculations, scale calculations,
 * 4x6 foldable Front/Back (180° back rotation + 1 mm fold gap) layout, border sanitization,
 * millimeter-to-PDF-point conversion, rotated PDF placement, and proportional card fit math.
 *
 * Both ZIP PDF generation / Individual Preview and Combined PDF / Combined Preview
 * invoke these shared layout calculators directly so previews and exported PDFs never diverge.
 */

import { PDFDocument, rgb } from "pdf-lib";
import type {
  BulkA4LayoutResult,
  BulkA4PdfSettings,
  BulkA4PlacedCard,
  BulkCardFileItem,
  BulkExportSideMode,
  BulkExportSkippedEntry,
  BulkFilePageResult,
  BulkProcessingSettings,
} from "../../types/bulk-card-crop.ts";
import type {
  DocumentSide,
  DocumentSideResult,
} from "../../types/document-studio.ts";
import { createDefaultPrintSettings } from "../../types/document-studio.ts";
import { getBulkCardTypeOption } from "../../constants/bulk-card-crop.ts";
import { getDocumentTypeDefinition } from "../../constants/document-studio.ts";
import {
  getEffectiveMargins,
  getEffectivePaperDimensions,
  sanitizeBorderSettings,
  sanitizeCustomPaper,
  sanitizeScalePercentage,
  validatePrintAlignment,
  validatePrintMarginPreset,
  validatePrintOrientation,
  validatePrintPaperSize,
  validatePrintScaleMode,
} from "../document/document-print-studio.ts";
import {
  calculateBulkIndividualPageLayout,
  resolveCardPhysicalDimensionsMm,
  resolveEffectiveArrangement,
  toDocumentPrintLayoutSettings,
  validateBulkCombinedLayoutSettings,
  type BulkCombinedLayoutValidation,
} from "./layout-settings.ts";

export {
  calculateBulkIndividualPageLayout,
  resolveCardPhysicalDimensionsMm,
  resolveEffectiveArrangement,
  toDocumentPrintLayoutSettings,
  validateBulkCombinedLayoutSettings,
  type BulkCombinedLayoutValidation,
};
import { getPaperDimensionsInPoints } from "../document/document-print-pdf.ts";
import {
  calculateProportionalCardFit,
  getRotatedPlacement,
} from "../document/pdf-coordinate-converter.ts";
import {
  getEffectiveFileSettings,
  isBulkItemExportEligible,
  validateBulkExportSelection,
} from "./batch-state.ts";
import { resolveLatestSideImageAsset } from "./export-manager.ts";

function hexToRgb01(hex: string): { r: number; g: number; b: number } {
  let clean = (hex || "#000000").replace("#", "").trim();
  if (clean.length === 3) {
    clean = clean
      .split("")
      .map((c) => c + c)
      .join("");
  }
  const intVal = parseInt(clean, 16);
  if (isNaN(intVal)) {
    return { r: 0, g: 0, b: 0 };
  }
  return {
    r: ((intVal >> 16) & 255) / 255,
    g: ((intVal >> 8) & 255) / 255,
    b: (intVal & 255) / 255,
  };
}

interface CandidatePair {
  itemId: string;
  fileName: string;
  pageNumber: number;
  effectiveSettings: BulkProcessingSettings;
  front: DocumentSideResult | null;
  back: DocumentSideResult | null;
}

interface UnalignedPlacedCard {
  itemId: string;
  fileName: string;
  pageNumber: number;
  side: DocumentSide;
  sideResult: DocumentSideResult;
  effectiveSettings: BulkProcessingSettings;
  relXMm: number;
  relYMm: number;
  drawW: number;
  drawH: number;
  naturalW: number;
  naturalH: number;
  scaleFactor: number;
  wasScaledToFit: boolean;
}

interface PageRow {
  items: UnalignedPlacedCard[];
  widthMm: number;
  heightMm: number;
  topRelYMm: number;
}

/**
 * Pure multi-page Combined PDF layout calculator.
 * - On 4x6 paper: preserves each document page's Front/Back pair via Document Studio's
 *   `calculatePrintPaperLayout` (Back rotated 180°, 1 mm folding gap, never split across pages).
 * - On A4 / A5 / Letter / Custom: packs cards cleanly into multi-page rows, honoring margins,
 *   spacing, alignment (center/top/custom), scale (100%/fit/custom%), and safe aspect fit.
 */
export function calculateBulkA4Layout(
  items: ReadonlyArray<BulkCardFileItem>,
  globalSettings: BulkProcessingSettings,
  a4Settings: BulkA4PdfSettings
): BulkA4LayoutResult {
  const layoutValidation = validateBulkCombinedLayoutSettings(a4Settings);

  const paperSize = validatePrintPaperSize(a4Settings.paperSize)
    ? a4Settings.paperSize
    : "a4";
  const orientation = validatePrintOrientation(a4Settings.orientation)
    ? a4Settings.orientation
    : "portrait";
  const marginPreset = validatePrintMarginPreset(a4Settings.marginPreset)
    ? a4Settings.marginPreset
    : "normal";
  const effectiveArrangement = resolveEffectiveArrangement(
    paperSize,
    a4Settings.arrangement
  );
  const alignment = validatePrintAlignment(a4Settings.alignment)
    ? a4Settings.alignment
    : "center";
  const scaleMode = validatePrintScaleMode(a4Settings.scaleMode)
    ? a4Settings.scaleMode
    : "actual";

  const sanitizedCustomPaper = sanitizeCustomPaper(a4Settings.customPaper);
  const effectivePaper = getEffectivePaperDimensions(
    paperSize,
    orientation,
    sanitizedCustomPaper
  );
  const paperWidthMm = effectivePaper.widthMm;
  const paperHeightMm = effectivePaper.heightMm;
  const paperAspectRatio = effectivePaper.aspectRatio;

  const margins = getEffectiveMargins(
    marginPreset,
    a4Settings.margins,
    paperWidthMm,
    paperHeightMm
  );

  const usableWidthMm = Math.max(
    1,
    Number((paperWidthMm - margins.leftMm - margins.rightMm).toFixed(2))
  );
  const usableHeightMm = Math.max(
    1,
    Number((paperHeightMm - margins.topMm - margins.bottomMm).toFixed(2))
  );

  const spacingMm = Math.max(
    0,
    Math.min(50, Number(a4Settings.spacingMm) || 0)
  );
  const safeCustomScale = sanitizeScalePercentage(
    a4Settings.customScalePercentage
  );
  const customPosition = {
    xMm:
      typeof a4Settings.customPosition?.xMm === "number" &&
      isFinite(a4Settings.customPosition.xMm)
        ? a4Settings.customPosition.xMm
        : 0,
    yMm:
      typeof a4Settings.customPosition?.yMm === "number" &&
      isFinite(a4Settings.customPosition.yMm)
        ? a4Settings.customPosition.yMm
        : 0,
  };

  const border = sanitizeBorderSettings(a4Settings.border);
  const validation = validateBulkExportSelection(items, a4Settings.sideMode);
  const skippedCards: BulkExportSkippedEntry[] = [...validation.skippedEntries];

  // =========================================================================
  // 4x6 MANDATORY FOLD-READY COMBINED LAYOUT
  // Reuses Document Studio's calculatePrintPaperLayout per document/page pair.
  // Preserves 180° back rotation, 1 mm fold gap, and never separates F/B pairs.
  // =========================================================================
  if (paperSize === "4x6") {
    const placements: BulkA4PlacedCard[] = [];
    const foldLineByPage: Record<number, number> = {};
    let pageIndex = 0;
    let isOverflowing = false;
    let overflowReason: string | undefined = undefined;
    let scaleAcc = 0;

    for (const item of items) {
      if (!isBulkItemExportEligible(item) || !item.selectedForExport) {
        continue;
      }

      const effectiveSettings = getEffectiveFileSettings(item, globalSettings);

      for (const page of item.pages) {
        const pageLayout = calculateBulkIndividualPageLayout({
          pageResult: page,
          sideMode: a4Settings.sideMode,
          effectiveSettings,
          layoutSettings: a4Settings,
        });

        if (!pageLayout || pageLayout.items.length === 0) {
          continue;
        }

        if (pageLayout.isFoldable4x6 && pageLayout.foldLineYMm !== undefined) {
          foldLineByPage[pageIndex] = pageLayout.foldLineYMm;
        }
        if (pageLayout.isOverflowing && !isOverflowing) {
          isOverflowing = true;
          overflowReason = pageLayout.overflowReason;
        }

        scaleAcc += pageLayout.scalePercentage;

        for (const placedItem of pageLayout.items) {
          if (!placedItem.isAvailable) continue;
          const sideResult =
            placedItem.side === "front" ? page.front : page.back;
          const natural = resolveCardPhysicalDimensionsMm(
            sideResult,
            effectiveSettings.dpi
          );

          placements.push({
            itemId: item.id,
            fileName: item.fileName,
            pageNumber: page.pageNumber,
            side: placedItem.side,
            title: placedItem.title,
            badge: placedItem.badge,
            pageIndex,
            xMm: placedItem.xMm,
            yMm: placedItem.yMm,
            widthMm: placedItem.widthMm,
            heightMm: placedItem.heightMm,
            xPercent: placedItem.xPercent,
            yPercent: placedItem.yPercent,
            widthPercent: placedItem.widthPercent,
            heightPercent: placedItem.heightPercent,
            naturalWidthMm: natural.widthMm,
            naturalHeightMm: natural.heightMm,
            scaleFactor: pageLayout.scaleFactor,
            wasScaledToFit: Math.abs(pageLayout.scaleFactor - 1) > 0.001,
            rotation: placedItem.rotation || 0,
            dpi: effectiveSettings.dpi,
            sideResult,
            effectiveSettings,
          });
        }

        pageIndex += 1;
      }
    }

    const avgScalePct =
      pageIndex > 0
        ? Number((scaleAcc / pageIndex).toFixed(1))
        : scaleMode === "custom"
        ? safeCustomScale
        : 100;

    return {
      paperSize,
      orientation,
      paperWidthMm,
      paperHeightMm,
      paperAspectRatio,
      usableWidthMm,
      usableHeightMm,
      margins,
      arrangement: "vertical",
      alignment,
      customPosition,
      scaleMode,
      scalePercentage: avgScalePct,
      spacingMm: a4Settings.sideMode === "front-and-back" ? 1.0 : spacingMm,
      pageCount: pageIndex,
      placements,
      skippedCards,
      border,
      isOverflowing,
      overflowReason,
      isFoldable4x6: a4Settings.sideMode === "front-and-back",
      foldLineByPage,
      validationErrors: layoutValidation.errors,
      validationWarnings: layoutValidation.warnings,
    };
  }

  // =========================================================================
  // STANDARD MULTI-PAGE LAYOUT (A4, A5, Letter, Custom)
  // Preserves each document page's Front/Back pair atomically using the
  // chosen arrangement ("vertical" or "horizontal") without splitting pairs.
  // =========================================================================
  const pairs: CandidatePair[] = [];
  for (const item of items) {
    if (!isBulkItemExportEligible(item) || !item.selectedForExport) {
      continue;
    }

    const effectiveSettings = getEffectiveFileSettings(item, globalSettings);

    for (const page of item.pages) {
      const hasFront = Boolean(page.front.isCropped && page.front.croppedBlob);
      const hasBack =
        a4Settings.sideMode === "front-and-back" &&
        Boolean(page.back.isCropped && page.back.croppedBlob);

      if (!hasFront && !hasBack) continue;

      pairs.push({
        itemId: item.id,
        fileName: item.fileName,
        pageNumber: page.pageNumber,
        effectiveSettings,
        front: hasFront ? page.front : null,
        back: hasBack ? page.back : null,
      });
    }
  }

  const pagesRows: PageRow[][] = [];
  let currentPageRows: PageRow[] = [];
  let currentRow: PageRow = {
    items: [],
    widthMm: 0,
    heightMm: 0,
    topRelYMm: 0,
  };
  let cursorRelY = 0;

  let totalScalePctAcc = 0;
  let placedCardCounter = 0;

  for (const pair of pairs) {
    const fNat = pair.front
      ? resolveCardPhysicalDimensionsMm(
          pair.front,
          pair.effectiveSettings.dpi
        )
      : null;
    const bNat = pair.back
      ? resolveCardPhysicalDimensionsMm(
          pair.back,
          pair.effectiveSettings.dpi
        )
      : null;

    const primarySide = pair.front ?? pair.back!;
    const primaryNat = fNat ?? bNat!;

    let factor = 1.0;
    let wasScaledToFit = false;

    if (pair.front && pair.back && fNat && bNat) {
      const natBlockW =
        effectiveArrangement === "vertical"
          ? Math.max(fNat.widthMm, bNat.widthMm)
          : fNat.widthMm + bNat.widthMm + spacingMm;
      const natBlockH =
        effectiveArrangement === "vertical"
          ? fNat.heightMm + bNat.heightMm + spacingMm
          : Math.max(fNat.heightMm, bNat.heightMm);

      if (scaleMode === "fit") {
        factor = Math.min(
          usableWidthMm / Math.max(0.1, natBlockW),
          usableHeightMm / Math.max(0.1, natBlockH)
        );
        wasScaledToFit = Math.abs(factor - 1) > 0.001;
      } else if (scaleMode === "custom") {
        factor = safeCustomScale / 100;
      } else {
        const maxSingleW = Math.max(fNat.widthMm, bNat.widthMm);
        const maxSingleH = Math.max(fNat.heightMm, bNat.heightMm);
        if (maxSingleW > usableWidthMm || maxSingleH > usableHeightMm) {
          factor = Math.min(
            usableWidthMm / Math.max(0.1, maxSingleW),
            usableHeightMm / Math.max(0.1, maxSingleH)
          );
          wasScaledToFit = true;
        }
      }
    } else {
      if (scaleMode === "fit") {
        factor = Math.min(
          usableWidthMm / Math.max(0.1, primaryNat.widthMm),
          usableHeightMm / Math.max(0.1, primaryNat.heightMm)
        );
        wasScaledToFit = Math.abs(factor - 1) > 0.001;
      } else if (scaleMode === "custom") {
        factor = safeCustomScale / 100;
      } else if (
        primaryNat.widthMm > usableWidthMm ||
        primaryNat.heightMm > usableHeightMm
      ) {
        factor = Math.min(
          usableWidthMm / Math.max(0.1, primaryNat.widthMm),
          usableHeightMm / Math.max(0.1, primaryNat.heightMm)
        );
        wasScaledToFit = true;
      }
    }

    const safeFactor = Number(factor.toFixed(4));
    const pairGap =
      scaleMode === "fit" || scaleMode === "custom"
        ? Number((spacingMm * safeFactor).toFixed(2))
        : spacingMm;

    const scaledFW = fNat ? Number((fNat.widthMm * safeFactor).toFixed(2)) : 0;
    const scaledFH = fNat
      ? Number((fNat.heightMm * safeFactor).toFixed(2))
      : 0;
    const scaledBW = bNat ? Number((bNat.widthMm * safeFactor).toFixed(2)) : 0;
    const scaledBH = bNat
      ? Number((bNat.heightMm * safeFactor).toFixed(2))
      : 0;

    let pairW = 0;
    let pairH = 0;
    if (pair.front && pair.back) {
      if (effectiveArrangement === "vertical") {
        pairW = Math.max(scaledFW, scaledBW);
        pairH = Number((scaledFH + pairGap + scaledBH).toFixed(2));
      } else {
        pairW = Number((scaledFW + pairGap + scaledBW).toFixed(2));
        pairH = Math.max(scaledFH, scaledBH);
      }
    } else if (pair.front) {
      pairW = scaledFW;
      pairH = scaledFH;
    } else {
      pairW = scaledBW;
      pairH = scaledBH;
    }

    const nextRowWidthIfAdded =
      currentRow.items.length > 0
        ? currentRow.widthMm + spacingMm + pairW
        : pairW;

    if (
      currentRow.items.length > 0 &&
      nextRowWidthIfAdded > usableWidthMm + 0.05
    ) {
      currentPageRows.push(currentRow);
      cursorRelY = Number(
        (currentRow.topRelYMm + currentRow.heightMm + spacingMm).toFixed(2)
      );
      currentRow = {
        items: [],
        widthMm: 0,
        heightMm: 0,
        topRelYMm: cursorRelY,
      };
    }

    if (
      (currentPageRows.length > 0 || currentRow.items.length > 0) &&
      currentRow.topRelYMm + pairH > usableHeightMm + 0.05
    ) {
      if (currentRow.items.length > 0) {
        currentPageRows.push(currentRow);
      }
      pagesRows.push(currentPageRows);
      currentPageRows = [];
      cursorRelY = 0;
      currentRow = {
        items: [],
        widthMm: 0,
        heightMm: 0,
        topRelYMm: 0,
      };
    }

    const slotRelX =
      currentRow.items.length > 0
        ? Number((currentRow.widthMm + spacingMm).toFixed(2))
        : 0;
    const slotRelY = currentRow.topRelYMm;

    if (pair.front && pair.back && fNat && bNat) {
      currentRow.items.push({
        itemId: pair.itemId,
        fileName: pair.fileName,
        pageNumber: pair.pageNumber,
        side: "front",
        sideResult: pair.front,
        effectiveSettings: pair.effectiveSettings,
        relXMm: slotRelX,
        relYMm: slotRelY,
        drawW: scaledFW,
        drawH: scaledFH,
        naturalW: fNat.widthMm,
        naturalH: fNat.heightMm,
        scaleFactor: safeFactor,
        wasScaledToFit,
      });

      const backRelX =
        effectiveArrangement === "vertical"
          ? slotRelX
          : Number((slotRelX + scaledFW + pairGap).toFixed(2));
      const backRelY =
        effectiveArrangement === "vertical"
          ? Number((slotRelY + scaledFH + pairGap).toFixed(2))
          : slotRelY;

      currentRow.items.push({
        itemId: pair.itemId,
        fileName: pair.fileName,
        pageNumber: pair.pageNumber,
        side: "back",
        sideResult: pair.back,
        effectiveSettings: pair.effectiveSettings,
        relXMm: backRelX,
        relYMm: backRelY,
        drawW: scaledBW,
        drawH: scaledBH,
        naturalW: bNat.widthMm,
        naturalH: bNat.heightMm,
        scaleFactor: safeFactor,
        wasScaledToFit,
      });

      totalScalePctAcc += safeFactor * 200;
      placedCardCounter += 2;
    } else {
      const singleSide: DocumentSide = pair.front ? "front" : "back";
      currentRow.items.push({
        itemId: pair.itemId,
        fileName: pair.fileName,
        pageNumber: pair.pageNumber,
        side: singleSide,
        sideResult: primarySide,
        effectiveSettings: pair.effectiveSettings,
        relXMm: slotRelX,
        relYMm: slotRelY,
        drawW: pairW,
        drawH: pairH,
        naturalW: primaryNat.widthMm,
        naturalH: primaryNat.heightMm,
        scaleFactor: safeFactor,
        wasScaledToFit,
      });

      totalScalePctAcc += safeFactor * 100;
      placedCardCounter += 1;
    }

    currentRow.widthMm =
      currentRow.items.length > 0
        ? Number((slotRelX + pairW).toFixed(2))
        : pairW;
    currentRow.heightMm = Math.max(currentRow.heightMm, pairH);
  }

  if (currentRow.items.length > 0) {
    currentPageRows.push(currentRow);
  }
  if (currentPageRows.length > 0) {
    pagesRows.push(currentPageRows);
  }

  const placements: BulkA4PlacedCard[] = [];
  let isOverflowing = false;
  let overflowReason: string | undefined = undefined;

  for (let pageIdx = 0; pageIdx < pagesRows.length; pageIdx++) {
    const rows = pagesRows[pageIdx];
    const lastRow = rows[rows.length - 1];
    const pageContentHeightMm = lastRow
      ? lastRow.topRelYMm + lastRow.heightMm
      : 0;
    const extraHeightMm = Math.max(0, usableHeightMm - pageContentHeightMm);

    let offsetY = 0;
    if (alignment === "center") {
      offsetY = extraHeightMm / 2;
    } else if (alignment === "top") {
      offsetY = 0;
    } else {
      offsetY = customPosition.yMm;
    }

    for (const row of rows) {
      const extraRowW = Math.max(0, usableWidthMm - row.widthMm);
      const offsetX =
        alignment === "custom" ? customPosition.xMm : extraRowW / 2;

      for (const entry of row.items) {
        const xMm = Number(
          (margins.leftMm + offsetX + entry.relXMm).toFixed(2)
        );
        const yMm = Number((margins.topMm + offsetY + entry.relYMm).toFixed(2));
        const xPercent = Number(((xMm / paperWidthMm) * 100).toFixed(3));
        const yPercent = Number(((yMm / paperHeightMm) * 100).toFixed(3));
        const widthPercent = Number(
          ((entry.drawW / paperWidthMm) * 100).toFixed(3)
        );
        const heightPercent = Number(
          ((entry.drawH / paperHeightMm) * 100).toFixed(3)
        );

        if (
          xMm < -0.1 ||
          yMm < -0.1 ||
          xMm + entry.drawW > paperWidthMm + 0.1 ||
          yMm + entry.drawH > paperHeightMm + 0.1
        ) {
          if (!isOverflowing) {
            isOverflowing = true;
            overflowReason = `Cards exceed the ${paperSize.toUpperCase()} (${paperWidthMm} × ${paperHeightMm} mm) sheet boundary in ${effectiveArrangement} arrangement. Try Vertical arrangement, Landscape orientation, Fit to Page scale, or smaller margins.`;
          }
        }

        placements.push({
          itemId: entry.itemId,
          fileName: entry.fileName,
          pageNumber: entry.pageNumber,
          side: entry.side,
          title: entry.side === "front" ? "Front Side" : "Back Side",
          badge: entry.side === "front" ? "F" : "B",
          pageIndex: pageIdx,
          xMm,
          yMm,
          widthMm: entry.drawW,
          heightMm: entry.drawH,
          xPercent,
          yPercent,
          widthPercent,
          heightPercent,
          naturalWidthMm: entry.naturalW,
          naturalHeightMm: entry.naturalH,
          scaleFactor: entry.scaleFactor,
          wasScaledToFit: entry.wasScaledToFit,
          rotation: 0,
          dpi: entry.effectiveSettings.dpi,
          sideResult: entry.sideResult,
          effectiveSettings: entry.effectiveSettings,
        });
      }
    }
  }

  const avgScalePct =
    placedCardCounter > 0
      ? Number((totalScalePctAcc / placedCardCounter).toFixed(1))
      : scaleMode === "custom"
      ? safeCustomScale
      : 100;

  return {
    paperSize,
    orientation,
    paperWidthMm,
    paperHeightMm,
    paperAspectRatio,
    usableWidthMm,
    usableHeightMm,
    margins,
    arrangement: effectiveArrangement,
    alignment,
    customPosition,
    scaleMode,
    scalePercentage: avgScalePct,
    spacingMm,
    pageCount: placements.length > 0 ? pagesRows.length : 0,
    placements,
    skippedCards,
    border,
    isOverflowing,
    overflowReason,
    isFoldable4x6: false,
    foldLineByPage: {},
    validationErrors: layoutValidation.errors,
    validationWarnings: layoutValidation.warnings,
  };
}

export const calculateBulkCombinedLayout = calculateBulkA4Layout;

/**
 * Computes an Individual Document Preview layout synchronized 1:1 with the
 * ZIP PDF export pipeline for the chosen document and ZIP Included Sides setting.
 */
export function calculateBulkIndividualDocumentPreviewLayout(params: {
  item: BulkCardFileItem | null;
  zipSideMode: BulkExportSideMode;
  globalSettings: BulkProcessingSettings;
  layoutSettings: BulkA4PdfSettings;
}): {
  layout: BulkA4LayoutResult;
  isSamplePreview: boolean;
  previewDocName: string | null;
} {
  const { item, zipSideMode, globalSettings, layoutSettings } = params;
  const layoutValidation = validateBulkCombinedLayoutSettings(layoutSettings);
  const paperSize = validatePrintPaperSize(layoutSettings.paperSize)
    ? layoutSettings.paperSize
    : "a4";
  const orientation = validatePrintOrientation(layoutSettings.orientation)
    ? layoutSettings.orientation
    : "portrait";
  const marginPreset = validatePrintMarginPreset(layoutSettings.marginPreset)
    ? layoutSettings.marginPreset
    : "normal";
  const alignment = validatePrintAlignment(layoutSettings.alignment)
    ? layoutSettings.alignment
    : "center";
  const scaleMode = validatePrintScaleMode(layoutSettings.scaleMode)
    ? layoutSettings.scaleMode
    : "actual";

  const sanitizedPaper = sanitizeCustomPaper(layoutSettings.customPaper);
  const effPaper = getEffectivePaperDimensions(
    paperSize,
    orientation,
    sanitizedPaper
  );
  const margins = getEffectiveMargins(
    marginPreset,
    layoutSettings.margins,
    effPaper.widthMm,
    effPaper.heightMm
  );

  const effectiveArrangement = resolveEffectiveArrangement(
    paperSize,
    layoutSettings.arrangement
  );

  if (!item) {
    return {
      layout: {
        paperSize,
        orientation,
        paperWidthMm: effPaper.widthMm,
        paperHeightMm: effPaper.heightMm,
        paperAspectRatio: effPaper.aspectRatio,
        usableWidthMm: Math.max(
          1,
          Number((effPaper.widthMm - margins.leftMm - margins.rightMm).toFixed(2))
        ),
        usableHeightMm: Math.max(
          1,
          Number((effPaper.heightMm - margins.topMm - margins.bottomMm).toFixed(2))
        ),
        margins,
        arrangement: effectiveArrangement,
        alignment,
        customPosition: {
          xMm: layoutSettings.customPosition?.xMm || 0,
          yMm: layoutSettings.customPosition?.yMm || 0,
        },
        scaleMode,
        scalePercentage: 100,
        spacingMm: layoutSettings.spacingMm,
        pageCount: 0,
        placements: [],
        skippedCards: [],
        border: sanitizeBorderSettings(layoutSettings.border),
        isOverflowing: false,
        isFoldable4x6: false,
        foldLineByPage: {},
        validationErrors: layoutValidation.errors,
        validationWarnings: layoutValidation.warnings,
      },
      isSamplePreview: true,
      previewDocName: null,
    };
  }

  const isProcessed =
    isBulkItemExportEligible(item) &&
    item.pages.some((p) => p.front.isCropped || p.back.isCropped);

  const effectiveSettings = getEffectiveFileSettings(item, globalSettings);
  const pagesToLayout = isProcessed
    ? item.pages
    : buildSampleItemPages(item, globalSettings);

  const placements: BulkA4PlacedCard[] = [];
  const foldLineByPage: Record<number, number> = {};
  let pageIndex = 0;
  let isOverflowing = false;
  let overflowReason: string | undefined = undefined;
  let scaleAcc = 0;

  for (const page of pagesToLayout) {
    const pageLayout = calculateBulkIndividualPageLayout({
      pageResult: page,
      sideMode: zipSideMode,
      effectiveSettings,
      layoutSettings,
    });
    if (!pageLayout || pageLayout.items.length === 0) continue;

    if (pageLayout.isFoldable4x6 && pageLayout.foldLineYMm !== undefined) {
      foldLineByPage[pageIndex] = pageLayout.foldLineYMm;
    }
    if (pageLayout.isOverflowing && !isOverflowing) {
      isOverflowing = true;
      overflowReason = pageLayout.overflowReason;
    }
    scaleAcc += pageLayout.scalePercentage;

    for (const placedItem of pageLayout.items) {
      const sideResult = placedItem.side === "front" ? page.front : page.back;
      const natural = resolveCardPhysicalDimensionsMm(
        sideResult,
        effectiveSettings.dpi
      );
      placements.push({
        itemId: item.id,
        fileName: item.fileName,
        pageNumber: page.pageNumber,
        side: placedItem.side,
        title: placedItem.title,
        badge: placedItem.badge,
        pageIndex,
        xMm: placedItem.xMm,
        yMm: placedItem.yMm,
        widthMm: placedItem.widthMm,
        heightMm: placedItem.heightMm,
        xPercent: placedItem.xPercent,
        yPercent: placedItem.yPercent,
        widthPercent: placedItem.widthPercent,
        heightPercent: placedItem.heightPercent,
        naturalWidthMm: natural.widthMm,
        naturalHeightMm: natural.heightMm,
        scaleFactor: pageLayout.scaleFactor,
        wasScaledToFit: Math.abs(pageLayout.scaleFactor - 1) > 0.001,
        rotation: placedItem.rotation || 0,
        dpi: effectiveSettings.dpi,
        sideResult,
        effectiveSettings,
      });
    }
    pageIndex += 1;
  }

  return {
    layout: {
      paperSize,
      orientation,
      paperWidthMm: effPaper.widthMm,
      paperHeightMm: effPaper.heightMm,
      paperAspectRatio: effPaper.aspectRatio,
      usableWidthMm: Math.max(
        1,
        Number((effPaper.widthMm - margins.leftMm - margins.rightMm).toFixed(2))
      ),
      usableHeightMm: Math.max(
        1,
        Number((effPaper.heightMm - margins.topMm - margins.bottomMm).toFixed(2))
      ),
      margins,
      arrangement: effectiveArrangement,
      alignment,
      customPosition: {
        xMm: layoutSettings.customPosition?.xMm || 0,
        yMm: layoutSettings.customPosition?.yMm || 0,
      },
      scaleMode,
      scalePercentage:
        pageIndex > 0 ? Number((scaleAcc / pageIndex).toFixed(1)) : 100,
      spacingMm:
        paperSize === "4x6" && zipSideMode === "front-and-back"
          ? 1.0
          : layoutSettings.spacingMm,
      pageCount: pageIndex,
      placements,
      skippedCards: [],
      border: sanitizeBorderSettings(layoutSettings.border),
      isOverflowing,
      overflowReason,
      isFoldable4x6: Object.keys(foldLineByPage).length > 0,
      foldLineByPage,
      validationErrors: layoutValidation.errors,
      validationWarnings: layoutValidation.warnings,
    },
    isSamplePreview: !isProcessed,
    previewDocName: item.fileName,
  };
}

function buildSampleItemPages(
  item: BulkCardFileItem,
  globalSettings: BulkProcessingSettings
): BulkFilePageResult[] {
  const cardOpt = getBulkCardTypeOption(item.selectedCardType);
  const docDef = getDocumentTypeDefinition(cardOpt?.docTypeId || "aadhaar");
  const isSingleSided =
    docDef.supportedSides.length === 1 ||
    item.customSidesMode === "front-only";
  const dummyBlob = new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], {
    type: "image/png",
  });
  const baseSide: DocumentSideResult = {
    crop: { x: 0, y: 0, width: 1011, height: 638 },
    rotation: 0,
    zoom: 1,
    aspectRatioLocked: true,
    targetAspectRatio: docDef.targetDimensions?.aspectRatio ?? 85.6 / 53.98,
    croppedPreviewUrl: null,
    croppedBlob: dummyBlob,
    croppedDimensions: { width: 1011, height: 638, aspectRatio: 1011 / 638 },
    isCropped: true,
    isManualCrop: false,
    isCropEditorOpen: false,
    activeView: "cropped",
    enhancements: { ...globalSettings.enhancements },
    enhancedPreviewUrl: null,
    enhancedBlob: null,
    enhancedSettingsSnapshot: null,
    showBefore: false,
    printSettings: createDefaultPrintSettings(docDef.id),
  };

  return [
    {
      pageNumber: 1,
      sourcePreviewUrl: item.previewUrl,
      sourceDimensions: item.dimensions,
      pdfPageInfo: null,
      front: baseSide,
      back: isSingleSided
        ? { ...baseSide, isCropped: false, croppedBlob: null }
        : baseSide,
      frontResolution: null,
      backResolution: null,
      initialFrontCrop: baseSide.crop,
      initialBackCrop: isSingleSided ? null : baseSide.crop,
      autoDetectStatus: { status: "success", confidence: 1 },
      needsReview: false,
      error: null,
    },
  ];
}

/**
 * Produces a synchronized Combined Live Preview layout using the exact same
 * `calculateBulkA4Layout` engine.
 */
export function calculateBulkCombinedPreviewLayout(
  items: ReadonlyArray<BulkCardFileItem>,
  globalSettings: BulkProcessingSettings,
  layoutSettings: BulkA4PdfSettings
): {
  layout: BulkA4LayoutResult;
  isSamplePreview: boolean;
  previewDocName: string | null;
} {
  const realLayout = calculateBulkA4Layout(
    items,
    globalSettings,
    layoutSettings
  );

  if (realLayout.placements.length > 0) {
    const firstPlaced = realLayout.placements[0];
    return {
      layout: realLayout,
      isSamplePreview: false,
      previewDocName: firstPlaced.fileName,
    };
  }

  const firstItem = items[0] ?? null;
  if (!firstItem) {
    return {
      layout: realLayout,
      isSamplePreview: true,
      previewDocName: null,
    };
  }

  const sampleItem: BulkCardFileItem = {
    ...firstItem,
    status: "ready",
    processingStatus: "completed",
    needsReprocess: false,
    selectedForExport: true,
    pages: buildSampleItemPages(firstItem, globalSettings),
  };

  const sampleLayout = calculateBulkA4Layout(
    [sampleItem],
    globalSettings,
    layoutSettings
  );

  return {
    layout: sampleLayout,
    isSamplePreview: true,
    previewDocName: firstItem.fileName,
  };
}

export interface BulkCombinedA4PdfResult {
  blob: Blob;
  fileName: string;
  pageCount: number;
  cardCount: number;
  layout: BulkA4LayoutResult;
  skippedEntries: BulkExportSkippedEntry[];
}

/**
 * Compiles all selected completed cards into a single multi-page Combined PDF
 * using Document Studio page dimensions, margins, alignment, scale, 4x6 rotation,
 * and optional borders.
 */
export async function generateBulkCombinedA4Pdf(params: {
  items: ReadonlyArray<BulkCardFileItem>;
  globalSettings: BulkProcessingSettings;
  a4Settings: BulkA4PdfSettings;
  onProgress?: (percentage: number, message: string) => void;
}): Promise<BulkCombinedA4PdfResult> {
  const { items, globalSettings, a4Settings, onProgress } = params;

  const layoutValidation = validateBulkCombinedLayoutSettings(a4Settings);
  if (layoutValidation.errors.length > 0) {
    throw new Error(layoutValidation.errors[0]);
  }

  const validation = validateBulkExportSelection(items, a4Settings.sideMode);
  if (!validation.canExport) {
    throw new Error(
      validation.disabledReason ||
        "No eligible cards available for Combined PDF."
    );
  }

  const layout = calculateBulkA4Layout(items, globalSettings, a4Settings);
  if (layout.placements.length === 0 || layout.pageCount === 0) {
    throw new Error(
      "No valid card outputs could be placed onto the selected page size."
    );
  }

  const { pageWidthPt, pageHeightPt } = getPaperDimensionsInPoints(
    layout.paperWidthMm,
    layout.paperHeightMm
  );

  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(
    `Bulk Card Crop — Combined ${layout.paperSize.toUpperCase()} PDF (Print Ready Designs)`
  );
  pdfDoc.setAuthor("Print Ready Designs (Privacy-First Client Engine)");
  pdfDoc.setCreator("Print Ready Designs Bulk Card Crop");
  pdfDoc.setProducer("pdf-lib In-Browser Multi-Page Combined PDF Composer");

  const pdfPages = Array.from({ length: layout.pageCount }, () =>
    pdfDoc.addPage([pageWidthPt, pageHeightPt])
  );

  const embeddedCache = new Map<
    string,
    Awaited<ReturnType<PDFDocument["embedPng"]>>
  >();
  const totalPlacements = layout.placements.length;

  for (let idx = 0; idx < totalPlacements; idx++) {
    const placement = layout.placements[idx];
    onProgress?.(
      Math.round((idx / Math.max(1, totalPlacements)) * 90),
      `Placing ${placement.fileName} (${placement.side}) on page ${placement.pageIndex + 1}...`
    );

    const cacheKey = `${placement.itemId}::${placement.pageNumber}::${placement.side}`;
    let embedded = embeddedCache.get(cacheKey);

    if (!embedded) {
      const asset = await resolveLatestSideImageAsset(
        placement.sideResult,
        placement.effectiveSettings
      );
      const isPng =
        asset.bytes.length >= 8 &&
        asset.bytes[0] === 0x89 &&
        asset.bytes[1] === 0x50 &&
        asset.bytes[2] === 0x4e &&
        asset.bytes[3] === 0x47;
      embedded = isPng
        ? await pdfDoc.embedPng(asset.bytes)
        : await pdfDoc.embedJpg(asset.bytes);
      embeddedCache.set(cacheKey, embedded);
    }

    const pdfPage = pdfPages[placement.pageIndex];
    const targetWPt = (placement.widthMm / 25.4) * 72;
    const targetHPt = (placement.heightMm / 25.4) * 72;
    const targetXPt = (placement.xMm / 25.4) * 72;
    const targetYPt =
      ((layout.paperHeightMm - placement.yMm - placement.heightMm) / 25.4) * 72;

    const fit = calculateProportionalCardFit(
      embedded.width,
      embedded.height,
      targetWPt,
      targetHPt,
      targetXPt,
      targetYPt
    );

    const rotatedPlacement = getRotatedPlacement(
      fit.x,
      fit.y,
      fit.width,
      fit.height,
      placement.rotation || 0
    );

    pdfPage.drawImage(embedded, rotatedPlacement);

    if (layout.border.enabled) {
      const bwPt = (layout.border.thicknessMm / 25.4) * 72;
      const { r, g, b } = hexToRgb01(layout.border.color);
      let borderDashArray: number[] | undefined = undefined;
      if (layout.border.style === "dashed") {
        borderDashArray = [(2.5 / 25.4) * 72, (1.5 / 25.4) * 72];
      } else if (layout.border.style === "dotted") {
        borderDashArray = [(0.6 / 25.4) * 72, (1.2 / 25.4) * 72];
      }

      pdfPage.drawRectangle({
        x: targetXPt + bwPt / 2,
        y: targetYPt + bwPt / 2,
        width: Math.max(0, targetWPt - bwPt),
        height: Math.max(0, targetHPt - bwPt),
        borderWidth: bwPt,
        borderColor: rgb(r, g, b),
        color: undefined,
        borderDashArray,
      });
    }
  }

  onProgress?.(95, "Saving combined PDF...");
  const pdfBytes = await pdfDoc.save();
  const blob = new Blob([pdfBytes as unknown as BlobPart], {
    type: "application/pdf",
  });
  const dateStamp = new Date().toISOString().slice(0, 10);
  const fileName = `bulk-card-crop-${layout.paperSize}-${layout.orientation}-${dateStamp}.pdf`;

  onProgress?.(100, "Combined PDF ready.");
  return {
    blob,
    fileName,
    pageCount: layout.pageCount,
    cardCount: layout.placements.length,
    layout,
    skippedEntries: layout.skippedCards,
  };
}

export const generateBulkCombinedPdf = generateBulkCombinedA4Pdf;
