/**
 * Design Studio — Multi-Copy Print Sheet Types & Contracts
 */

import type { DesignDocument, DesignOrientation } from "@/types/design-studio";

export type PrintPaperSize = "a4" | "4x6" | "custom";

export type DuplexFlipEdge = "long-edge" | "short-edge";

export type CutGuideStyle = "corners" | "full-lines" | "border" | "none";

export interface PrintPaperDimensions {
  widthMm: number;
  heightMm: number;
  name: string;
}

export const STANDARD_PRINT_PAPERS: Record<"a4" | "4x6", PrintPaperDimensions> = {
  a4: {
    widthMm: 210,
    heightMm: 297,
    name: "ISO A4 (210 × 297 mm)",
  },
  "4x6": {
    widthMm: 101.6,
    heightMm: 152.4,
    name: "Photo 4 × 6 in (101.6 × 152.4 mm)",
  },
};

export interface PrintSheetConfig {
  /** Paper size standard or custom */
  paperSize: PrintPaperSize;
  /** Custom paper dimensions if paperSize is "custom" */
  customPaperWidthMm?: number;
  customPaperHeightMm?: number;
  /** Paper orientation */
  orientation: DesignOrientation;
  /** Desired number of copies across all sheets */
  copies: number;
  /** Page selection mode: "front-only" | "back-only" | "both-duplex" */
  pageSelection: "front-only" | "back-only" | "both-duplex";
  /** Front page ID in document */
  frontPageId?: string;
  /** Back page ID in document */
  backPageId?: string;
  /** Duplex printer tumble binding */
  duplexFlipEdge: DuplexFlipEdge;
  /** Page margins in millimeters */
  marginsMm: {
    top: number;
    bottom: number;
    left: number;
    right: number;
  };
  /** Spacing gap between card cells in millimeters */
  spacingMm: {
    horizontal: number;
    vertical: number;
  };
  /** Card rotation in sheet (0 or 90 degrees) to optimize utilization */
  rotateCard: boolean;
  /** Alignment inside printable boundary */
  alignment: "center" | "top-left";
  /** Cut guide options */
  cutGuides: {
    enabled: boolean;
    style: CutGuideStyle;
    color: string;
    widthPt: number;
    includeBorder: boolean;
    borderColor: string;
  };
  /** Target print DPI */
  dpi: number;
}

export interface PlacedCardPosition {
  /** Row index (0-based) */
  row: number;
  /** Column index (0-based) */
  col: number;
  /** Sheet index (0-based) */
  sheetIndex: number;
  /** Physical X coordinate in mm from paper top-left */
  xMm: number;
  /** Physical Y coordinate in mm from paper top-left */
  yMm: number;
  /** Card width in mm */
  widthMm: number;
  /** Card height in mm */
  heightMm: number;
  /** Logical points X on paper */
  xPt: number;
  /** Logical points Y on paper */
  yPt: number;
  /** Logical points width */
  widthPt: number;
  /** Logical points height */
  heightPt: number;
  /** Whether card is rotated 90 degrees */
  isRotated: boolean;
  /** Page design ID assigned to this position */
  designPageId: string;
}

export interface PrintSheetLayoutResult {
  /** Effective paper dimensions */
  paperWidthMm: number;
  paperHeightMm: number;
  paperWidthPt: number;
  paperHeightPt: number;
  /** Card dimensions after optional rotation */
  cardWidthMm: number;
  cardHeightMm: number;
  cardWidthPt: number;
  cardHeightPt: number;
  /** Capacity calculations */
  columns: number;
  rows: number;
  capacityPerSheet: number;
  totalCopiesRequested: number;
  totalCopiesPlaced: number;
  totalSheetsRequired: number;
  /** Calculated placements grouped by sheet */
  sheets: {
    sheetIndex: number;
    isBackSide: boolean;
    cards: PlacedCardPosition[];
  }[];
  /** Warning message if capacity is tight or zero */
  warning?: string;
}

// ============================================================================
// Manual Multi-ID Print Collection Types (Phase 11)
// ============================================================================

export interface ManualPrintItem {
  /** Stable collection item identifier */
  id: string;
  /** Independent deep-cloned DesignDocument snapshot */
  document: DesignDocument;
  /** User-editable display label */
  displayName: string;
  /** Front page ID in snapshot */
  frontPageId: string;
  /** Back page ID in snapshot (if present) */
  backPageId?: string;
  /** Whether the snapshot has a back side */
  hasBackSide: boolean;
  /** Resolved physical width in mm (accounting for document orientation) */
  widthMm: number;
  /** Resolved physical height in mm (accounting for document orientation) */
  heightMm: number;
  /** Document orientation */
  orientation: DesignOrientation;
  /** All asset IDs referenced by this snapshot */
  assetIds: string[];
  /** Requested physical card copies (>= 1) */
  copies: number;
  /** Explicit collection display/print order (0-based) */
  order: number;
  /** Revision counter incremented on saved edits */
  revision: number;
  /** Deterministic content fingerprint for duplicate-add detection */
  contentFingerprint: string;
  /** ISO timestamp when added */
  createdAt: string;
  /** ISO timestamp when last updated */
  updatedAt: string;
}

export interface ManualPrintCollectionState {
  items: ManualPrintItem[];
  /** Collection item ID currently being edited in the Design Studio editor */
  editingItemId: string | null;
}

export interface ManualCollectionPrintConfig {
  paperSize: "a4" | "4x6";
  orientation: DesignOrientation;
  pageSelection: "front-only" | "back-only" | "both-duplex";
  duplexFlipEdge: DuplexFlipEdge;
  optimizeFill: boolean;
  alignment: "center" | "top-left";
  marginsMm: {
    top: number;
    bottom: number;
    left: number;
    right: number;
  };
  spacingMm: {
    horizontal: number;
    vertical: number;
  };
  cutGuides: {
    enabled: boolean;
    style: CutGuideStyle;
    color: string;
    widthPt: number;
    includeBorder: boolean;
    borderColor: string;
  };
  dpi: number;
}

export interface ManualCollectionPlacement {
  id: string;
  itemId: string;
  copyIndex: number;
  sheetIndex: number;
  slotIndex: number;
  row: number;
  col: number;
  side: "front" | "back";
  designPageId: string;
  xMm: number;
  yMm: number;
  widthMm: number;
  heightMm: number;
  xPt: number;
  yPt: number;
  widthPt: number;
  heightPt: number;
  isRotated: boolean;
  duplexPartnerPlacementId?: string;
}

export interface ManualCollectionSheet {
  sheetIndex: number;
  physicalSheetIndex: number;
  sizeGroupKey: string;
  side: "front" | "back";
  isBackSide: boolean;
  columns: number;
  rows: number;
  cellWidthMm: number;
  cellHeightMm: number;
  originXMm: number;
  originYMm: number;
  colSpacingMm: number;
  rowSpacingMm: number;
  placements: ManualCollectionPlacement[];
  /** All unoccupied grid slots on this sheet (for preview-only indicators) */
  emptySlots: Array<{
    slotIndex: number;
    row: number;
    col: number;
    xMm: number;
    yMm: number;
    widthMm: number;
    heightMm: number;
    xPt: number;
    yPt: number;
    widthPt: number;
    heightPt: number;
  }>;
  unusedSlotCount: number;
}

export interface ManualCollectionLayoutResult {
  paperWidthMm: number;
  paperHeightMm: number;
  paperWidthPt: number;
  paperHeightPt: number;
  /** Primary grid metrics (from first size group) */
  columns: number;
  rows: number;
  capacityPerSheet: number;
  cardWidthMm: number;
  cardHeightMm: number;
  isRotated: boolean;
  uniqueItemCount: number;
  totalPhysicalCards: number;
  totalPhysicalSheets: number;
  totalPrintablePages: number;
  hasMixedSizes: boolean;
  sheets: ManualCollectionSheet[];
  errors: string[];
  warnings: string[];
}
