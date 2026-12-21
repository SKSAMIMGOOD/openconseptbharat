/**
 * Bulk ID Card Maker — Bulk N-Up Print Sheet Imposition & Duplex Layout Engine
 *
 * Pure geometric layout calculator for placing unique personalized ID cards
 * across A4 or 4×6 sheets with:
 * - Default 1 copy per eligible record (or configurable copiesPerPerson)
 * - Exact physical dimensions & mm-to-pt conversion
 * - Optimize Fill (0° vs 90° capacity comparison, tie-breaks to 0°)
 * - Orientation-aware duplex reflection (backX = paperW - frontX - cardW / backY = paperH - frontY - cardH)
 * - Partial final sheet duplex alignment
 */

import type { DesignDocument } from "../../types/design-studio";
import { STANDARD_PRINT_PAPERS } from "../../types/design-print-sheet.ts";
import type {
  BulkPrintConfig,
  BulkPrintLayoutResult,
  BulkPrintPlacement,
  BulkPrintRecordReference,
  BulkPrintSheet,
} from "../../types/bulk-id-card";
import { mmToPoints } from "../../constants/design-dimensions.ts";

export const MAX_COPIES_PER_PERSON = 50;
export const MAX_TOTAL_PHYSICAL_CARDS = 20000;

export function createDefaultBulkPrintConfig(
  masterDoc?: DesignDocument | null
): BulkPrintConfig {
  const hasBackPage = Boolean(masterDoc && masterDoc.pages.length > 1);
  return {
    paperSize: "a4",
    orientation: "portrait",
    copiesPerPerson: 1,
    pageSelection: hasBackPage ? "both-duplex" : "front-only",
    duplexFlipEdge: "long-edge",
    optimizeFill: false,
    alignment: "center",
    marginsMm: {
      top: 10,
      bottom: 10,
      left: 10,
      right: 10,
    },
    spacingMm: {
      horizontal: 3,
      vertical: 3,
    },
    cutGuides: {
      enabled: true,
      style: "corners",
      color: "#94a3b8",
      widthPt: 0.75,
      includeBorder: false,
      borderColor: "#cbd5e1",
    },
    previewDpi: 144,
  };
}

/**
 * Expands eligible record IDs into ordered physical card references.
 * Order: Record 1 (copies 1..N), Record 2 (copies 1..N), ...
 */
export function expandEligibleRecordCopies(
  eligibleRecordIds: string[],
  copiesPerPerson: number
): BulkPrintRecordReference[] {
  const safeCopies = Math.max(
    1,
    Math.min(MAX_COPIES_PER_PERSON, Math.floor(copiesPerPerson || 1))
  );
  const refs: BulkPrintRecordReference[] = [];
  for (const recordId of eligibleRecordIds) {
    for (let copyIndex = 1; copyIndex <= safeCopies; copyIndex++) {
      refs.push({
        recordId,
        copyIndex,
        totalCopiesForRecord: safeCopies,
      });
    }
  }
  return refs;
}

function computeGridForDimensions(
  availWidthMm: number,
  availHeightMm: number,
  cardWidthMm: number,
  cardHeightMm: number,
  colSpacingMm: number,
  rowSpacingMm: number
): { columns: number; rows: number; capacity: number } {
  if (
    availWidthMm <= 0 ||
    availHeightMm <= 0 ||
    cardWidthMm > availWidthMm ||
    cardHeightMm > availHeightMm
  ) {
    return { columns: 0, rows: 0, capacity: 0 };
  }
  const columns = Math.max(
    0,
    Math.floor((availWidthMm + colSpacingMm + 1e-6) / (cardWidthMm + colSpacingMm))
  );
  const rows = Math.max(
    0,
    Math.floor((availHeightMm + rowSpacingMm + 1e-6) / (cardHeightMm + rowSpacingMm))
  );
  return { columns, rows, capacity: columns * rows };
}

/**
 * Calculates the complete N-up bulk print sheet layout for eligible records.
 */
export function calculateBulkPrintLayout(
  masterDoc: DesignDocument,
  eligibleRecordIds: string[],
  config: BulkPrintConfig
): BulkPrintLayoutResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // 1. Validate numeric margins, spacing, and copy counts
  const margins = config.marginsMm;
  const spacing = config.spacingMm;
  const numericValues = [
    margins.top,
    margins.bottom,
    margins.left,
    margins.right,
    spacing.horizontal,
    spacing.vertical,
  ];
  if (numericValues.some((v) => !Number.isFinite(v) || v < 0)) {
    errors.push("Margins and spacing must be finite non-negative numbers.");
  }

  const safeCopies = Math.max(
    1,
    Math.min(MAX_COPIES_PER_PERSON, Math.floor(config.copiesPerPerson || 1))
  );
  if (config.copiesPerPerson > MAX_COPIES_PER_PERSON) {
    warnings.push(`Copies per person capped at ${MAX_COPIES_PER_PERSON}.`);
  }

  // 2. Resolve paper dimensions from STANDARD_PRINT_PAPERS
  const paperSpec =
    config.paperSize === "4x6" ? STANDARD_PRINT_PAPERS["4x6"] : STANDARD_PRINT_PAPERS.a4;
  const isPaperLandscape = config.orientation === "landscape";
  const paperWidthMm = isPaperLandscape
    ? Math.max(paperSpec.widthMm, paperSpec.heightMm)
    : Math.min(paperSpec.widthMm, paperSpec.heightMm);
  const paperHeightMm = isPaperLandscape
    ? Math.min(paperSpec.widthMm, paperSpec.heightMm)
    : Math.max(paperSpec.widthMm, paperSpec.heightMm);
  const paperWidthPt = mmToPoints(paperWidthMm);
  const paperHeightPt = mmToPoints(paperHeightMm);

  // 3. Resolve physical card dimensions from masterDoc
  const isDocLandscape = masterDoc.orientation === "landscape";
  const baseCardW = isDocLandscape
    ? Math.max(masterDoc.dimensions.widthMm, masterDoc.dimensions.heightMm)
    : Math.min(masterDoc.dimensions.widthMm, masterDoc.dimensions.heightMm);
  const baseCardH = isDocLandscape
    ? Math.min(masterDoc.dimensions.widthMm, masterDoc.dimensions.heightMm)
    : Math.max(masterDoc.dimensions.widthMm, masterDoc.dimensions.heightMm);

  if (!Number.isFinite(baseCardW) || !Number.isFinite(baseCardH) || baseCardW <= 0 || baseCardH <= 0) {
    errors.push("Master design has invalid physical card dimensions.");
  }

  const hasBackPage = masterDoc.pages.length > 1;
  if ((config.pageSelection === "back-only" || config.pageSelection === "both-duplex") && !hasBackPage) {
    errors.push("Selected print mode requires a Back Side page, which this template does not have.");
  }

  if (eligibleRecordIds.length === 0) {
    errors.push("No eligible records are available to print.");
  }

  const totalPhysicalCards = eligibleRecordIds.length * safeCopies;
  if (totalPhysicalCards > MAX_TOTAL_PHYSICAL_CARDS) {
    errors.push(
      `Total physical cards (${totalPhysicalCards.toLocaleString()}) exceeds the ${MAX_TOTAL_PHYSICAL_CARDS.toLocaleString()} card batch limit.`
    );
  }

  const availWidthMm = paperWidthMm - (margins.left + margins.right);
  const availHeightMm = paperHeightMm - (margins.top + margins.bottom);
  const colSpacing = Math.max(0, spacing.horizontal);
  const rowSpacing = Math.max(0, spacing.vertical);

  // 4. Optimize Fill comparison (0° vs 90°)
  const normalGrid = computeGridForDimensions(
    availWidthMm,
    availHeightMm,
    baseCardW,
    baseCardH,
    colSpacing,
    rowSpacing
  );
  const rotatedGrid = computeGridForDimensions(
    availWidthMm,
    availHeightMm,
    baseCardH,
    baseCardW,
    colSpacing,
    rowSpacing
  );

  // Deterministic tie-break: stay at 0° unless 90° strictly increases capacity
  const useRotation =
    config.optimizeFill && rotatedGrid.capacity > normalGrid.capacity;

  const chosenGrid = useRotation ? rotatedGrid : normalGrid;
  const cardWidthMm = useRotation ? baseCardH : baseCardW;
  const cardHeightMm = useRotation ? baseCardW : baseCardH;
  const cardWidthPt = mmToPoints(cardWidthMm);
  const cardHeightPt = mmToPoints(cardHeightMm);

  if (chosenGrid.capacity === 0 && errors.length === 0) {
    errors.push(
      "Card dimensions exceed the printable paper area after margins. Reduce margins or choose a larger paper size."
    );
  }

  if (errors.length > 0) {
    return {
      paperWidthMm,
      paperHeightMm,
      paperWidthPt,
      paperHeightPt,
      cardWidthMm,
      cardHeightMm,
      cardWidthPt,
      cardHeightPt,
      isRotated: useRotation,
      columns: chosenGrid.columns,
      rows: chosenGrid.rows,
      capacityPerSheet: chosenGrid.capacity,
      includedRecordCount: eligibleRecordIds.length,
      copiesPerPerson: safeCopies,
      totalPhysicalCards,
      totalPhysicalSheets: 0,
      totalPrintablePages: 0,
      unusedFinalSlots: 0,
      sheets: [],
      errors,
      warnings,
    };
  }

  // 5. Grid origin & alignment
  const { columns, rows, capacity: capacityPerSheet } = chosenGrid;
  const totalGridWidthMm = columns * cardWidthMm + (columns - 1) * colSpacing;
  const totalGridHeightMm = rows * cardHeightMm + (rows - 1) * rowSpacing;

  let originX = margins.left;
  let originY = margins.top;
  if (config.alignment === "center") {
    originX = margins.left + (availWidthMm - totalGridWidthMm) / 2;
    originY = margins.top + (availHeightMm - totalGridHeightMm) / 2;
  }

  // 6. Expand ordered copies and paginate
  const expandedRefs = expandEligibleRecordCopies(eligibleRecordIds, safeCopies);
  const totalPhysicalSheets = Math.ceil(expandedRefs.length / capacityPerSheet);
  const frontPageId = masterDoc.pages[0]?.id || "";
  const backPageId = masterDoc.pages[1]?.id || frontPageId;
  const isDuplex = config.pageSelection === "both-duplex" && hasBackPage;
  const primarySide: "front" | "back" =
    config.pageSelection === "back-only" ? "back" : "front";
  const primaryPageId = primarySide === "back" ? backPageId : frontPageId;

  // Duplex reflection axis depends on paper orientation & flip edge:
  // - Portrait paper: long-edge = horizontal flip (X), short-edge = vertical flip (Y)
  // - Landscape paper: long-edge = vertical flip (Y), short-edge = horizontal flip (X)
  const flipHorizontal =
    (config.duplexFlipEdge === "long-edge" && !isPaperLandscape) ||
    (config.duplexFlipEdge === "short-edge" && isPaperLandscape);

  const sheets: BulkPrintSheet[] = [];
  let cursor = 0;

  for (let pSheetIdx = 0; pSheetIdx < totalPhysicalSheets; pSheetIdx++) {
    const primaryPrintableIdx = isDuplex ? pSheetIdx * 2 : pSheetIdx;
    const primaryPlacements: BulkPrintPlacement[] = [];

    for (let r = 0; r < rows && cursor < expandedRefs.length; r++) {
      for (let c = 0; c < columns && cursor < expandedRefs.length; c++) {
        const ref = expandedRefs[cursor++];
        const slotIndex = r * columns + c;
        const xMm = Number((originX + c * (cardWidthMm + colSpacing)).toFixed(4));
        const yMm = Number((originY + r * (cardHeightMm + rowSpacing)).toFixed(4));
        const placementId = `pl-${primaryPrintableIdx}-${slotIndex}-${primarySide}`;

        primaryPlacements.push({
          id: placementId,
          recordId: ref.recordId,
          copyIndex: ref.copyIndex,
          sheetIndex: primaryPrintableIdx,
          slotIndex,
          row: r,
          col: c,
          side: primarySide,
          designPageId: primaryPageId,
          xMm,
          yMm,
          widthMm: cardWidthMm,
          heightMm: cardHeightMm,
          xPt: mmToPoints(xMm),
          yPt: mmToPoints(yMm),
          widthPt: cardWidthPt,
          heightPt: cardHeightPt,
          isRotated: useRotation,
        });
      }
    }

    const unusedSlotCount = capacityPerSheet - primaryPlacements.length;

    if (!isDuplex) {
      sheets.push({
        sheetIndex: primaryPrintableIdx,
        physicalSheetIndex: pSheetIdx,
        side: primarySide,
        isBackSide: primarySide === "back",
        placements: primaryPlacements,
        unusedSlotCount,
      });
      continue;
    }

    // Generate corresponding back sheet from occupied front placements
    const backPrintableIdx = pSheetIdx * 2 + 1;
    const backPlacements: BulkPrintPlacement[] = primaryPlacements.map((f) => {
      const backXMm = flipHorizontal
        ? Number((paperWidthMm - f.xMm - f.widthMm).toFixed(4))
        : f.xMm;
      const backYMm = flipHorizontal
        ? f.yMm
        : Number((paperHeightMm - f.yMm - f.heightMm).toFixed(4));
      const backCol = flipHorizontal ? columns - 1 - f.col : f.col;
      const backRow = flipHorizontal ? f.row : rows - 1 - f.row;
      const backId = `pl-${backPrintableIdx}-${f.slotIndex}-back`;

      f.duplexPartnerPlacementId = backId;

      return {
        id: backId,
        recordId: f.recordId,
        copyIndex: f.copyIndex,
        sheetIndex: backPrintableIdx,
        slotIndex: f.slotIndex,
        row: backRow,
        col: backCol,
        side: "back",
        designPageId: backPageId,
        xMm: backXMm,
        yMm: backYMm,
        widthMm: f.widthMm,
        heightMm: f.heightMm,
        xPt: mmToPoints(backXMm),
        yPt: mmToPoints(backYMm),
        widthPt: f.widthPt,
        heightPt: f.heightPt,
        isRotated: f.isRotated,
        duplexPartnerPlacementId: f.id,
      };
    });

    sheets.push({
      sheetIndex: primaryPrintableIdx,
      physicalSheetIndex: pSheetIdx,
      side: "front",
      isBackSide: false,
      placements: primaryPlacements,
      unusedSlotCount,
    });
    sheets.push({
      sheetIndex: backPrintableIdx,
      physicalSheetIndex: pSheetIdx,
      side: "back",
      isBackSide: true,
      placements: backPlacements,
      unusedSlotCount,
    });
  }

  // Printer hardware margin advisory
  const minMargin = Math.min(margins.top, margins.bottom, margins.left, margins.right);
  if (minMargin < 5) {
    warnings.push(
      "Margins under 5 mm may be clipped by standard inkjet/laser printer hardware margins."
    );
  }

  const unusedFinalSlots =
    sheets.length > 0 ? sheets[sheets.length - 1].unusedSlotCount : 0;

  return {
    paperWidthMm,
    paperHeightMm,
    paperWidthPt,
    paperHeightPt,
    cardWidthMm,
    cardHeightMm,
    cardWidthPt,
    cardHeightPt,
    isRotated: useRotation,
    columns,
    rows,
    capacityPerSheet,
    includedRecordCount: eligibleRecordIds.length,
    copiesPerPerson: safeCopies,
    totalPhysicalCards,
    totalPhysicalSheets,
    totalPrintablePages: sheets.length,
    unusedFinalSlots,
    sheets,
    errors,
    warnings,
  };
}
