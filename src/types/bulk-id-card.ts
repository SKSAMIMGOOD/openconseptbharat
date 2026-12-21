/**
 * Bulk ID Card Maker — Core Domain Types & Sidecar Binding Architecture
 *
 * INVARIANT:
 * This schema is strictly separate from `DesignDocument` (`src/types/design-studio.ts`).
 * `DesignDocument` remains untouched so existing Design Studio templates, history,
 * canvas rendering, and export pipelines work without modification.
 */

import type { DesignDocument, DesignOrientation } from "./design-studio";
import type {
  CutGuideStyle,
  DuplexFlipEdge,
  PrintPaperSize,
} from "./design-print-sheet";

/** Ordered workflow steps for the Bulk ID Card Maker workspace */
export type BulkWorkspaceStep =
  | "master-design"
  | "upload-data"
  | "map-fields"
  | "upload-photos"
  | "preview-cards"
  | "print-export";

export interface BulkStepDefinition {
  id: BulkWorkspaceStep;
  stepNumber: number;
  title: string;
  shortTitle: string;
  description: string;
  implemented: boolean;
}

/** Represents a single spreadsheet column with a stable ID independent of display label */
export interface BulkColumn {
  /** Stable internal identifier (survives duplicate headers and column reordering) */
  id: string;
  /** Raw header string as imported from the worksheet */
  header: string;
  /** Disambiguated display label (e.g. "Department (2)" when headers duplicate) */
  displayLabel: string;
  /** Zero-based column index in the source worksheet */
  index: number;
}

/** Summary metadata for a single worksheet in an imported workbook */
export interface WorksheetSummary {
  name: string;
  rowCount: number;
  columnCount: number;
  isEmpty: boolean;
}

/** Warning codes surfaced during spreadsheet parsing and normalization */
export type BulkImportWarningCode =
  | "EMPTY_WORKSHEET"
  | "MISSING_HEADER"
  | "DUPLICATE_HEADER"
  | "BLANK_HEADER"
  | "INCONSISTENT_CSV_COLUMNS"
  | "FORMULA_NO_CACHED_VALUE"
  | "PRECISION_LOSS_RISK"
  | "ENCODING_WARNING"
  | "POTENTIAL_DUPLICATE_ROW"
  | "CELL_TRUNCATED";

/** Non-fatal warning generated during spreadsheet import */
export interface BulkImportWarning {
  id: string;
  code: BulkImportWarningCode;
  severity: "warning" | "info";
  message: string;
  rowNumber?: number;
  columnId?: string;
}

/** Configurable processing limits for browser-side spreadsheet import */
export interface BulkImportLimits {
  maxFileSizeBytes: number;
  maxWorksheetRows: number;
  maxRecords: number;
  maxColumns: number;
  maxTotalCells: number;
  maxCellLength: number;
}

/** Represents a single imported person/card record with a stable ID */
export interface BulkRecord {
  /** Stable record identifier (independent of array index, filtering, or sorting) */
  id: string;
  /** Original 1-based row number in the imported spreadsheet */
  sourceRowIndex: number;
  /** Cell values keyed by `BulkColumn.id` */
  cells: Record<string, string>;
  /** Optional per-record import warning messages */
  warnings?: string[];
}

/** Imported spreadsheet dataset metadata and normalized records */
export interface BulkDataset {
  id: string;
  fileName: string;
  fileSizeBytes: number;
  fileFormat: "xlsx" | "xls" | "csv";
  worksheetNames: string[];
  selectedWorksheet: string;
  worksheetSummaries?: WorksheetSummary[];
  /** 1-based row number in the worksheet used as column headers */
  headerRowIndex: number;
  /** Active delimiter for CSV imports */
  delimiter?: string;
  /** Number of completely empty data rows skipped */
  skippedEmptyRows: number;
  columns: BulkColumn[];
  records: BulkRecord[];
  warnings: BulkImportWarning[];
  importedAt: string;
}

/** Supported sidecar binding strategies for master design elements */
export type FieldBindingType =
  | "static"
  | "single-column"
  | "multi-column-template"
  | "dynamic-photo"
  | "shape-photo-placeholder";

/** Fitting and display configuration for photo target bindings */
export interface PhotoBindingConfig {
  fit: "cover" | "contain" | "fill";
  borderRadius?: number;
  /** Optional paired hint element ID (e.g. "[ PHOTO ]" label) to hide on personalized output */
  hideHintElementId?: string;
}

/** Structured segment inside a composite multi-column text binding */
export type CompositeTextSegment =
  | { id: string; kind: "text"; text: string }
  | { id: string; kind: "column"; columnId: string };

/** Policy for handling empty or missing spreadsheet cell values */
export type EmptyValuePolicy = "blank" | "keep-placeholder" | "fallback";

/** Optional text formatting configuration for bound text elements */
export interface TextBindingFormatting {
  textTransform?: "none" | "uppercase" | "lowercase" | "capitalize";
  fallbackText?: string;
  trimWhitespace?: boolean;
  emptyValuePolicy?: EmptyValuePolicy;
  omitEmptyLines?: boolean;
}

/** Sidecar binding rule associating a master design element with spreadsheet/photo data */
export interface FieldBindingRule {
  id: string;
  /** Target DesignPage.id in the master DesignDocument */
  pageId: string;
  /** Target DesignElement.id in the master DesignDocument */
  elementId: string;
  /** Binding strategy */
  bindingType: FieldBindingType;
  /** Primary column ID (used by single-column or filename-based photo matching) */
  columnId?: string;
  /** Referenced column IDs (used by multi-column-template composition) */
  referencedColumnIds?: string[];
  /** Structured segments for composite text composition (preferred over raw string tokens) */
  compositeSegments?: CompositeTextSegment[];
  /** Template pattern using column placeholders for future multi-column composition */
  templatePattern?: string;
  /** Optional text formatting rules */
  textFormatting?: TextBindingFormatting;
  /** Optional photograph fitting rules for image or shape-based photo placeholders */
  photoConfig?: PhotoBindingConfig;
  /** Whether this mapping was explicitly confirmed/edited by the user */
  userConfirmed?: boolean;
}

/** Map of sidecar bindings keyed by `DesignElement.id` */
export type FieldBindingMap = Record<string, FieldBindingRule>;

/** Photo matching outcome status for a record */
export type PhotoMatchStatus =
  | "matched-filename"
  | "matched-id"
  | "matched-name"
  | "manual"
  | "ambiguous"
  | "conflicting"
  | "missing"
  | "not-required"
  | "unmatched";

/** Ephemeral in-memory photograph entry (never persisted to server or localStorage) */
export interface PhotoAssetEntry {
  id: string;
  fileName: string;
  normalizedBaseName: string;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
  /** Original compressed File or Blob reference for 300 DPI rendering */
  blob?: Blob;
  /** Tracked ObjectURL for full-resolution rendering when needed */
  objectUrl: string;
  /** Tracked small thumbnail ObjectURL for fast list/grid UI */
  thumbnailUrl?: string;
  sourceKind: "file" | "folder" | "zip";
  sourcePath?: string;
  relativePath?: string;
  validationStatus?: "valid" | "invalid";
  validationError?: string;
}

/** Limits for browser-side photograph & ZIP ingestion */
export interface PhotoIngestLimits {
  maxFiles: number;
  maxZipArchiveBytes: number;
  maxZipExpandedBytes: number;
  maxSingleFileBytes: number;
  maxImageDimensionPx: number;
}

export interface PhotoIngestSkippedFile {
  fileName: string;
  relativePath?: string;
  reason: string;
}

export interface PhotoIngestReport {
  totalDiscovered: number;
  validCount: number;
  invalidCount: number;
  duplicateFilenameCount: number;
  totalBytes: number;
  skippedFiles: PhotoIngestSkippedFile[];
  warnings: string[];
}

export type PhotoMatchingMode = "priority" | "filename" | "identifier" | "name";

/** Configuration for deterministic photograph matching */
export interface PhotoMatchingConfig {
  mode?: PhotoMatchingMode;
  enableFilename?: boolean;
  enableIdentifier?: boolean;
  enableName?: boolean;
  filenameColumnId?: string;
  identifierColumnId?: string;
  nameColumnId?: string;
  caseSensitive: boolean;
}

/** Per-record photograph assignment and ambiguity tracking */
export interface PhotoMatchAssignment {
  recordId: string;
  status: PhotoMatchStatus;
  photoAssetId?: string;
  matchedBy?: "manual" | "filename" | "identifier" | "name";
  /** Populated when multiple photos match and manual disambiguation is required */
  candidateAssetIds?: string[];
  /** Populated when multiple records contend for the same photograph */
  conflictingRecordIds?: string[];
}

/** Individual photograph positioning & fitting override inside its master frame */
export interface PhotoPositionOverride {
  fit: "cover" | "contain" | "fill";
  /** Zoom multiplier >= 1.0 (1.0 = default fit) */
  zoom: number;
  /** Horizontal pan offset (-1.0 left to +1.0 right) */
  offsetX: number;
  /** Vertical pan offset (-1.0 top to +1.0 bottom) */
  offsetY: number;
}

/** Per-record manual overrides keyed by stable `BulkRecord.id` */
export interface BulkRecordOverride {
  recordId: string;
  /** Spreadsheet field value overrides keyed by `BulkColumn.id` */
  fieldOverrides?: Record<string, string>;
  /** Final design element text overrides keyed by `DesignElement.id` */
  textOverrides: Record<string, string>;
  /** Explicit photo asset override (`null` clears the photo for this record) */
  photoAssetIdOverride?: string | null;
  /** Individual photograph positioning/fitting override */
  photoPositionOverride?: PhotoPositionOverride;
  /** Whether user explicitly marked this record as reviewed */
  reviewed?: boolean;
  /** Signature of content at review time to detect stale approvals */
  reviewSignature?: string;
  /** Non-blocking warning codes explicitly accepted by the user */
  acceptedWarningCodes?: string[];
}

/** Mutually exclusive computed review status for a record */
export type RecordReviewStatus =
  | "ready"
  | "needs-review"
  | "blocking-error"
  | "reviewed"
  | "excluded";

/** Validation configuration for Step 5 review */
export interface BulkValidationConfig {
  requiredColumnIds: string[];
  requirePhoto: boolean;
  duplicateIdentifierColumnId?: string;
  minRecommendedDpi: number;
}

/** Validation issue surfaced in the bulk workspace */
export interface BulkValidationIssue {
  id: string;
  severity: "error" | "warning" | "info";
  code:
    | "STALE_ELEMENT_BINDING"
    | "STALE_PAGE_BINDING"
    | "MISSING_COLUMN"
    | "INCOMPATIBLE_BINDING"
    | "INVALID_COMPOSITE_TOKEN"
    | "INVALID_PHOTO_TARGET"
    | "AMBIGUOUS_PHOTO"
    | "CONFLICTING_PHOTO"
    | "MISSING_PHOTO"
    | "LOW_RES_PHOTO"
    | "TEXT_OVERFLOW"
    | "MISSING_REQUIRED_FIELD"
    | "DUPLICATE_IDENTIFIER"
    | "RECORD_MODIFIED"
    | "MANUAL_PHOTO_ASSIGNMENT"
    | "RECORD_EXCLUDED"
    | "OPTIONAL_FIELD_BLANK"
    | "INVALID_DIMENSIONS"
    | "EMPTY_DATASET"
    | "MASTER_DESIGN_MISSING";
  message: string;
  pageId?: string;
  elementId?: string;
  recordId?: string;
  columnId?: string;
  suggestedCorrection?: string;
}

export interface RecordValidationResult {
  recordId: string;
  status: RecordReviewStatus;
  hasBlockingError: boolean;
  hasWarning: boolean;
  isModified: boolean;
  isExcluded: boolean;
  isReviewed: boolean;
  isReviewStale: boolean;
  hasTextOverflow: boolean;
  hasLowResPhoto: boolean;
  hasMissingPhoto: boolean;
  hasAmbiguousPhoto: boolean;
  issues: BulkValidationIssue[];
}

export interface BulkValidationSummary {
  totalRecords: number;
  includedRecords: number;
  readyRecords: number;
  needsReviewRecords: number;
  blockingErrorRecords: number;
  missingPhotoRecords: number;
  ambiguousPhotoRecords: number;
  textOverflowRecords: number;
  lowResPhotoRecords: number;
  modifiedRecords: number;
  excludedRecords: number;
  reviewedRecords: number;
  /** Ordered eligible record IDs (in original spreadsheet order, excluding excluded/blocking records) */
  eligibleRecordIds: string[];
}

/** Master design lifecycle state within a bulk project */
export interface MasterDesignState {
  document: DesignDocument;
  /** Originating template ID or blank preset identifier */
  sourceTemplateId?: string;
  /** Whether the user has confirmed the master design for bulk mapping */
  confirmed: boolean;
  confirmedAt?: string;
  lastModifiedAt: string;
}

/** Print side for a bulk sheet placement */
export type BulkPrintSide = "front" | "back";

/** Bulk print sheet configuration stored on BulkProjectState */
export interface BulkPrintConfig {
  paperSize: Exclude<PrintPaperSize, "custom">;
  orientation: DesignOrientation;
  /** Default is 1 copy per included person */
  copiesPerPerson: number;
  pageSelection: "front-only" | "back-only" | "both-duplex";
  duplexFlipEdge: DuplexFlipEdge;
  /** Automatically rotate cards 90° if it strictly increases cards per sheet */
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
  /** Preview screen DPI (typically 120-150); export DPI handled in Phase 8 */
  previewDpi: number;
}

/** Identifies a specific physical card copy in the bulk batch */
export interface BulkPrintRecordReference {
  recordId: string;
  copyIndex: number;
  totalCopiesForRecord: number;
}

/** Single placed card instance on a bulk print sheet */
export interface BulkPrintPlacement {
  id: string;
  recordId: string;
  copyIndex: number;
  sheetIndex: number;
  /** Zero-based slot index within the sheet */
  slotIndex: number;
  row: number;
  col: number;
  side: BulkPrintSide;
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
  /** Corresponding front/back placement ID on the paired duplex sheet */
  duplexPartnerPlacementId?: string;
}

/** Represents a single printable page side (Front or Back of a physical sheet) */
export interface BulkPrintSheet {
  /** Zero-based printable page index across all sheets */
  sheetIndex: number;
  /** Zero-based physical paper sheet index */
  physicalSheetIndex: number;
  side: BulkPrintSide;
  isBackSide: boolean;
  placements: BulkPrintPlacement[];
  unusedSlotCount: number;
}

/** Complete calculated bulk N-up imposition result */
export interface BulkPrintLayoutResult {
  paperWidthMm: number;
  paperHeightMm: number;
  paperWidthPt: number;
  paperHeightPt: number;
  cardWidthMm: number;
  cardHeightMm: number;
  cardWidthPt: number;
  cardHeightPt: number;
  isRotated: boolean;
  columns: number;
  rows: number;
  capacityPerSheet: number;
  includedRecordCount: number;
  copiesPerPerson: number;
  totalPhysicalCards: number;
  totalPhysicalSheets: number;
  totalPrintablePages: number;
  unusedFinalSlots: number;
  sheets: BulkPrintSheet[];
  errors: string[];
  warnings: string[];
}

export type BulkExportMode =
  | "print-ready-pdf"
  | "individual-png-zip"
  | "individual-pdf-zip"
  | "combined-cards-pdf";

export type BulkExportDpi = 150 | 300 | 600;

export type BulkExportSides = "front-only" | "back-only" | "both";

export type BulkFilenamePattern =
  | "sequential"
  | "column"
  | "id-and-name"
  | "custom-prefix-sequential";

export type BulkZipFolderMode = "flat" | "per-record-folder";

export interface BulkExportLimits {
  maxRecordsPerExport: number;
  maxTotalRenderedPages: number;
  maxEstimatedZipBytes: number;
  maxCanvasDimensionPx: number;
}

export interface BulkExportOptions {
  mode: BulkExportMode;
  dpi: BulkExportDpi;
  sides: BulkExportSides;
  /** Ordered eligible record IDs to export (subset or all) */
  recordIds: string[];
  /** Base filename for single PDF or ZIP archive */
  archiveBaseName: string;
  filenamePattern: BulkFilenamePattern;
  primaryNameColumnId?: string;
  secondaryNameColumnId?: string;
  customPrefix?: string;
  folderMode: BulkZipFolderMode;
}

export type BulkExportStage =
  | "preparing"
  | "loading-fonts"
  | "rendering-cards"
  | "generating-pdfs"
  | "packaging-zip"
  | "downloading"
  | "done"
  | "cancelled"
  | "error";

export interface BulkExportProgress {
  stage: BulkExportStage;
  completedCount: number;
  totalCount: number;
  percent: number;
  message: string;
}

export interface BulkExportResult {
  blob: Blob;
  fileName: string;
  mimeType: string;
  fileCount: number;
  pageCount: number;
  sizeBytes: number;
  warnings: string[];
}

/** Root isolated state for a Bulk ID Card Maker session */
export interface BulkProjectState {
  id: string;
  masterDesign: MasterDesignState | null;
  dataset: BulkDataset | null;
  selectedWorksheet: string | null;
  bindings: FieldBindingMap;
  photos: Record<string, PhotoAssetEntry>;
  photoMatchingConfig: PhotoMatchingConfig;
  photoAssignments: Record<string, PhotoMatchAssignment>;
  recordOverrides: Record<string, BulkRecordOverride>;
  /** Stable record IDs excluded from preview/print/export */
  excludedRecordIds: string[];
  validationIssues: BulkValidationIssue[];
  printConfig?: BulkPrintConfig;
  currentStep: BulkWorkspaceStep;
}

/** Summary of bindable targets inspected from a master DesignDocument */
export interface MasterDesignTargetSummary {
  pageId: string;
  pageName: string;
  textElements: Array<{
    elementId: string;
    name: string;
    defaultText: string;
  }>;
  imageElements: Array<{
    elementId: string;
    name: string;
    placeholderRole?: string;
  }>;
  rectangularShapeElements: Array<{
    elementId: string;
    name: string;
    width: number;
    height: number;
    cornerRadius?: number;
  }>;
}
