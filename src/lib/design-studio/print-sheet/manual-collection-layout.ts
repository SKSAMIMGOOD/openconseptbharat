/**
 * Design Studio — Manual Multi-ID Print Collection Layout Engine
 *
 * Reuses the exact N-up grid geometry, Optimize Fill (0° vs 90°), pagination,
 * and duplex reflection logic from `bulk-print-layout.ts`, adapted for
 * manually collected ID cards with independent copy quantities, mixed
 * portrait/landscape orientations, and optional mixed single/double-sided cards.
 */

import type {
  ManualCollectionLayoutResult,
  ManualCollectionPlacement,
  ManualCollectionPrintConfig,
  ManualCollectionSheet,
  ManualPrintItem,
} from "../../../types/design-print-sheet.ts";
import { STANDARD_PRINT_PAPERS } from "../../../types/design-print-sheet.ts";
import { mmToPoints } from "../../../constants/design-dimensions.ts";

export const MAX_MANUAL_TOTAL_CARDS = 5000;

export function createDefaultManualCollectionPrintConfig(
  items: ManualPrintItem[]
): ManualCollectionPrintConfig {
  const anyHasBack = items.some((item) => item.hasBackSide);
  return {
    paperSize: "a4",
    orientation: "portrait",
    pageSelection: anyHasBack ? "both-duplex" : "front-only",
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
    dpi: 300,
  };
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
 * Normalizes physical dimensions into a size-compatibility key `(minMm, maxMm)`
 * rounded to 0.5 mm so portrait & landscape cards of the same physical size
 * (e.g., CR80 53.98 × 85.6 mm) share the same uniform grid.
 */
export function getNormalizedSizeGroupKey(widthMm: number, heightMm: number): string {
  const minDim = Math.min(widthMm, heightMm);
  const maxDim = Math.max(widthMm, heightMm);
  const rMin = (Math.round(minDim * 2) / 2).toFixed(1);
  const rMax = (Math.round(maxDim * 2) / 2).toFixed(1);
  return `${rMin}x${rMax}`;
}

interface ExpandedManualRef {
  item: ManualPrintItem;
  copyIndex: number;
}

/**
 * Calculates the complete N-up print sheet layout for a Manual Print Collection.
 */
export function calculateManualCollectionLayout(
  items: ManualPrintItem[],
  config: ManualCollectionPrintConfig
): ManualCollectionLayoutResult {
  const errors: string[] = [];
  const warnings: string[] = [];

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

  // 1. Resolve paper dimensions from STANDARD_PRINT_PAPERS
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

  if (items.length === 0) {
    errors.push("No ID cards in the print collection.");
  }

  const anyHasBack = items.some((i) => i.hasBackSide);
  const allHaveBack = items.length > 0 && items.every((i) => i.hasBackSide);
  if (config.pageSelection === "back-only" && !anyHasBack) {
    errors.push("Back-only printing requires at least one double-sided ID card.");
  }
  if (config.pageSelection === "both-duplex" && !anyHasBack) {
    errors.push("Duplex printing requires at least one double-sided ID card.");
  }

  // Filter items for back-only mode (only double-sided cards have a back page)
  const printableItems =
    config.pageSelection === "back-only"
      ? items.filter((i) => i.hasBackSide)
      : items;

  if (config.pageSelection === "back-only" && printableItems.length < items.length) {
    warnings.push(
      `${items.length - printableItems.length} single-sided card(s) skipped in Back-Only mode.`
    );
  }
  if (config.pageSelection === "both-duplex" && anyHasBack && !allHaveBack) {
    warnings.push(
      "Collection mixes single-sided and double-sided cards. Back slots for single-sided cards will remain blank to preserve duplex alignment."
    );
  }

  const totalPhysicalCards = printableItems.reduce(
    (sum, item) => sum + Math.max(1, Math.floor(item.copies || 1)),
    0
  );
  if (totalPhysicalCards > MAX_MANUAL_TOTAL_CARDS) {
    errors.push(
      `Total physical cards (${totalPhysicalCards.toLocaleString()}) exceeds the ${MAX_MANUAL_TOTAL_CARDS.toLocaleString()} card limit.`
    );
  }

  if (errors.length > 0 || printableItems.length === 0) {
    return {
      paperWidthMm,
      paperHeightMm,
      paperWidthPt,
      paperHeightPt,
      columns: 0,
      rows: 0,
      capacityPerSheet: 0,
      cardWidthMm: printableItems[0]?.widthMm || 0,
      cardHeightMm: printableItems[0]?.heightMm || 0,
      isRotated: false,
      uniqueItemCount: items.length,
      totalPhysicalCards,
      totalPhysicalSheets: 0,
      totalPrintablePages: 0,
      hasMixedSizes: false,
      sheets: [],
      errors,
      warnings,
    };
  }

  // 2. Group items by physical size key (preserving first-seen order)
  const sizeGroups = new Map<string, ManualPrintItem[]>();
  for (const item of printableItems) {
    if (
      !Number.isFinite(item.widthMm) ||
      !Number.isFinite(item.heightMm) ||
      item.widthMm <= 0 ||
      item.heightMm <= 0
    ) {
      errors.push(`Card "${item.displayName}" has invalid physical dimensions.`);
      continue;
    }
    const key = getNormalizedSizeGroupKey(item.widthMm, item.heightMm);
    const group = sizeGroups.get(key);
    if (group) {
      group.push(item);
    } else {
      sizeGroups.set(key, [item]);
    }
  }

  const hasMixedSizes = sizeGroups.size > 1;
  if (hasMixedSizes) {
    warnings.push(
      "Collection contains cards with different physical dimensions. Incompatible card sizes are grouped onto separate sheets to preserve exact physical size."
    );
  }

  const availWidthMm = paperWidthMm - (margins.left + margins.right);
  const availHeightMm = paperHeightMm - (margins.top + margins.bottom);
  const colSpacing = Math.max(0, spacing.horizontal);
  const rowSpacing = Math.max(0, spacing.vertical);

  const isDuplex = config.pageSelection === "both-duplex" && anyHasBack;
  const flipHorizontal =
    (config.duplexFlipEdge === "long-edge" && !isPaperLandscape) ||
    (config.duplexFlipEdge === "short-edge" && isPaperLandscape);

  const sheets: ManualCollectionSheet[] = [];
  let globalPhysicalSheetIdx = 0;
  let primaryColumns = 0;
  let primaryRows = 0;
  let primaryCapacity = 0;
  let primaryCardWidthMm = 0;
  let primaryCardHeightMm = 0;
  let primaryIsRotated = false;

  for (const [sizeGroupKey, groupItems] of Array.from(sizeGroups.entries())) {
    const rep = groupItems[0];
    const baseW = rep.widthMm;
    const baseH = rep.heightMm;

    const normalGrid = computeGridForDimensions(
      availWidthMm,
      availHeightMm,
      baseW,
      baseH,
      colSpacing,
      rowSpacing
    );
    const rotatedGrid = computeGridForDimensions(
      availWidthMm,
      availHeightMm,
      baseH,
      baseW,
      colSpacing,
      rowSpacing
    );

    // Deterministic tie-break: stay at 0° unless 90° strictly increases capacity
    const useGridRotation =
      config.optimizeFill && rotatedGrid.capacity > normalGrid.capacity;

    const chosenGrid = useGridRotation ? rotatedGrid : normalGrid;
    const cellWidthMm = useGridRotation ? baseH : baseW;
    const cellHeightMm = useGridRotation ? baseW : baseH;
    const cellWidthPt = mmToPoints(cellWidthMm);
    const cellHeightPt = mmToPoints(cellHeightMm);

    if (chosenGrid.capacity === 0) {
      errors.push(
        `Card size (${baseW.toFixed(1)} × ${baseH.toFixed(1)} mm) exceeds the printable area after margins.`
      );
      continue;
    }

    if (primaryCapacity === 0) {
      primaryColumns = chosenGrid.columns;
      primaryRows = chosenGrid.rows;
      primaryCapacity = chosenGrid.capacity;
      primaryCardWidthMm = cellWidthMm;
      primaryCardHeightMm = cellHeightMm;
      primaryIsRotated = useGridRotation;
    }

    const { columns, rows, capacity: capacityPerSheet } = chosenGrid;
    const totalGridWidthMm = columns * cellWidthMm + (columns - 1) * colSpacing;
    const totalGridHeightMm = rows * cellHeightMm + (rows - 1) * rowSpacing;

    let originX = margins.left;
    let originY = margins.top;
    if (config.alignment === "center") {
      originX = margins.left + (availWidthMm - totalGridWidthMm) / 2;
      originY = margins.top + (availHeightMm - totalGridHeightMm) / 2;
    }

    // Expand copies in deterministic collection order
    const expanded: ExpandedManualRef[] = [];
    for (const item of groupItems) {
      const safeCopies = Math.max(
        1,
        Math.min(100, Math.floor(item.copies || 1))
      );
      for (let copyIndex = 1; copyIndex <= safeCopies; copyIndex++) {
        expanded.push({ item, copyIndex });
      }
    }

    const groupSheetCount = Math.ceil(expanded.length / capacityPerSheet);
    let cursor = 0;

    for (let gSheetIdx = 0; gSheetIdx < groupSheetCount; gSheetIdx++) {
      const pSheetIdx = globalPhysicalSheetIdx++;
      const primaryPrintableIdx = isDuplex ? pSheetIdx * 2 : pSheetIdx;
      const primarySide: "front" | "back" =
        config.pageSelection === "back-only" ? "back" : "front";

      const primaryPlacements: ManualCollectionPlacement[] = [];
      const emptySlots: ManualCollectionSheet["emptySlots"] = [];

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < columns; c++) {
          const slotIndex = r * columns + c;
          const xMm = Number((originX + c * (cellWidthMm + colSpacing)).toFixed(4));
          const yMm = Number((originY + r * (cellHeightMm + rowSpacing)).toFixed(4));

          if (cursor < expanded.length) {
            const { item, copyIndex } = expanded[cursor++];
            const itemIsLandscape = item.widthMm >= item.heightMm;
            const cellIsLandscape = cellWidthMm >= cellHeightMm;
            const itemNeedsRotation = itemIsLandscape !== cellIsLandscape;
            const designPageId =
              primarySide === "back" && item.backPageId
                ? item.backPageId
                : item.frontPageId;

            primaryPlacements.push({
              id: `mpl-${primaryPrintableIdx}-${slotIndex}-${primarySide}`,
              itemId: item.id,
              copyIndex,
              sheetIndex: primaryPrintableIdx,
              slotIndex,
              row: r,
              col: c,
              side: primarySide,
              designPageId,
              xMm,
              yMm,
              widthMm: cellWidthMm,
              heightMm: cellHeightMm,
              xPt: mmToPoints(xMm),
              yPt: mmToPoints(yMm),
              widthPt: cellWidthPt,
              heightPt: cellHeightPt,
              isRotated: itemNeedsRotation,
            });
          } else {
            emptySlots.push({
              slotIndex,
              row: r,
              col: c,
              xMm,
              yMm,
              widthMm: cellWidthMm,
              heightMm: cellHeightMm,
              xPt: mmToPoints(xMm),
              yPt: mmToPoints(yMm),
              widthPt: cellWidthPt,
              heightPt: cellHeightPt,
            });
          }
        }
      }

      const unusedSlotCount = emptySlots.length;

      if (!isDuplex) {
        sheets.push({
          sheetIndex: primaryPrintableIdx,
          physicalSheetIndex: pSheetIdx,
          sizeGroupKey,
          side: primarySide,
          isBackSide: primarySide === "back",
          columns,
          rows,
          cellWidthMm,
          cellHeightMm,
          originXMm: originX,
          originYMm: originY,
          colSpacingMm: colSpacing,
          rowSpacingMm: rowSpacing,
          placements: primaryPlacements,
          emptySlots,
          unusedSlotCount,
        });
        continue;
      }

      // Generate reflected back sheet from occupied front placements.
      // Single-sided items omit their back placement so their slot remains blank.
      const backPrintableIdx = pSheetIdx * 2 + 1;
      const itemMap = new Map<string, ManualPrintItem>(
        groupItems.map((i) => [i.id, i])
      );
      const backPlacements: ManualCollectionPlacement[] = [];

      for (const f of primaryPlacements) {
        const item = itemMap.get(f.itemId);
        if (!item || !item.hasBackSide || !item.backPageId) {
          continue;
        }
        const backXMm = flipHorizontal
          ? Number((paperWidthMm - f.xMm - f.widthMm).toFixed(4))
          : f.xMm;
        const backYMm = flipHorizontal
          ? f.yMm
          : Number((paperHeightMm - f.yMm - f.heightMm).toFixed(4));
        const backCol = flipHorizontal ? columns - 1 - f.col : f.col;
        const backRow = flipHorizontal ? f.row : rows - 1 - f.row;
        const backId = `mpl-${backPrintableIdx}-${f.slotIndex}-back`;
        f.duplexPartnerPlacementId = backId;

        backPlacements.push({
          id: backId,
          itemId: f.itemId,
          copyIndex: f.copyIndex,
          sheetIndex: backPrintableIdx,
          slotIndex: f.slotIndex,
          row: backRow,
          col: backCol,
          side: "back",
          designPageId: item.backPageId,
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
        });
      }

      sheets.push({
        sheetIndex: primaryPrintableIdx,
        physicalSheetIndex: pSheetIdx,
        sizeGroupKey,
        side: "front",
        isBackSide: false,
        columns,
        rows,
        cellWidthMm,
        cellHeightMm,
        originXMm: originX,
        originYMm: originY,
        colSpacingMm: colSpacing,
        rowSpacingMm: rowSpacing,
        placements: primaryPlacements,
        emptySlots,
        unusedSlotCount,
      });

      sheets.push({
        sheetIndex: backPrintableIdx,
        physicalSheetIndex: pSheetIdx,
        sizeGroupKey,
        side: "back",
        isBackSide: true,
        columns,
        rows,
        cellWidthMm,
        cellHeightMm,
        originXMm: originX,
        originYMm: originY,
        colSpacingMm: colSpacing,
        rowSpacingMm: rowSpacing,
        placements: backPlacements,
        emptySlots: [],
        unusedSlotCount,
      });
    }
  }

  const minMargin = Math.min(margins.top, margins.bottom, margins.left, margins.right);
  if (minMargin < 5) {
    warnings.push(
      "Margins under 5 mm may be clipped by standard inkjet/laser printer hardware margins."
    );
  }

  return {
    paperWidthMm,
    paperHeightMm,
    paperWidthPt,
    paperHeightPt,
    columns: primaryColumns,
    rows: primaryRows,
    capacityPerSheet: primaryCapacity,
    cardWidthMm: primaryCardWidthMm,
    cardHeightMm: primaryCardHeightMm,
    isRotated: primaryIsRotated,
    uniqueItemCount: items.length,
    totalPhysicalCards,
    totalPhysicalSheets: globalPhysicalSheetIdx,
    totalPrintablePages: sheets.length,
    hasMixedSizes,
    sheets,
    errors,
    warnings,
  };
}
