/**
 * Bulk Card Crop — Phase 1–4 Types
 *
 * Defines isolated per-file batch item state, filename matching results,
 * 7-state processing statuses, multi-page PDF result contexts, global &
 * per-file enhancement/DPI/format settings, export selection/validation,
 * ZIP packaging, and combined multi-page A4 PDF layout contracts.
 */

import type { CropCoordinates } from "./crop.ts";
import type {
  CustomPaperDimensions,
  CustomSidesMode,
  DocumentAutoDetectState,
  DocumentBorderSettings,
  DocumentDimensions,
  DocumentEnhancementSettings,
  DocumentFileType,
  DocumentSide,
  DocumentSideResult,
  DocumentTypeId,
  PanCardFormat,
  PdfPasswordPromptState,
  PrintAlignment,
  PrintCustomPosition,
  PrintMarginPreset,
  PrintMargins,
  PrintOrientation,
  PrintPaperSize,
  PrintScaleMode,
  PrintStudioArrangement,
} from "./document-studio.ts";

export type BulkCardTypeId =
  | "aadhaar"
  | "pan-utiitsl"
  | "pan-nsdl"
  | "voter-id"
  | "ration-card"
  | "custom";

export interface BulkCardTypeOption {
  id: BulkCardTypeId;
  label: string;
  shortLabel: string;
  docTypeId: DocumentTypeId;
  panFormat?: PanCardFormat;
  customSidesMode?: CustomSidesMode;
  description: string;
  badge: string;
}

export type BulkFileStatus =
  | "queued"
  | "validating"
  | "loading"
  | "password-required"
  | "ready"
  | "error";

/**
 * Explicit processing lifecycle for every uploaded file.
 */
export type BulkProcessingStatus =
  | "uploaded"
  | "waiting-for-type"
  | "ready-to-process"
  | "processing"
  | "review-required"
  | "completed"
  | "failed";

/**
 * Supported Output DPI & Image Formats.
 */
export type BulkOutputDpi = 300 | 600 | 1200;

export type BulkOutputImageFormat = "image/png" | "image/jpeg";

export interface BulkProcessingSettings {
  dpi: BulkOutputDpi;
  outputFormat: BulkOutputImageFormat;
  enhancementEnabled: boolean;
  enhancements: DocumentEnhancementSettings;
}

export type BulkProcessingSettingsUpdate = Omit<
  Partial<BulkProcessingSettings>,
  "enhancements"
> & {
  enhancements?: Partial<DocumentEnhancementSettings>;
};

export interface BulkSideResolutionDiagnostic {
  isInsufficient: boolean;
  effectiveDpi: number;
  targetDpi: number;
  sourceWidthPx: number;
  sourceHeightPx: number;
  requiredWidthPx: number;
  requiredHeightPx: number;
  message?: string;
}

export interface BulkFileProgress {
  currentPage: number;
  totalPages: number;
  stage:
    | "idle"
    | "rendering-page"
    | "detecting"
    | "cropping"
    | "enhancing"
    | "done"
    | "error";
  message: string | null;
}

export interface BulkBatchProgress {
  isRunning: boolean;
  totalQueued: number;
  completedInRun: number;
  failedInRun: number;
  reviewRequiredInRun: number;
  currentFileId: string | null;
  currentFileName: string | null;
  percentage: number;
}

export interface BulkPdfPageInfo {
  rotation?: number;
  widthPt?: number;
  heightPt?: number;
}

/**
 * Isolated processing context for a single page of an image or multi-page PDF.
 */
export interface BulkFilePageResult {
  pageNumber: number; // 1-based source page index
  sourcePreviewUrl: string | null;
  sourceDimensions: DocumentDimensions | null;
  pdfPageInfo: BulkPdfPageInfo | null;
  front: DocumentSideResult;
  back: DocumentSideResult;
  frontResolution?: BulkSideResolutionDiagnostic | null;
  backResolution?: BulkSideResolutionDiagnostic | null;
  initialFrontCrop: CropCoordinates | null;
  initialBackCrop: CropCoordinates | null;
  autoDetectStatus: DocumentAutoDetectState;
  needsReview: boolean;
  error: string | null;
}

export type BulkCardSelectionSource =
  | "none"
  | "filename-suggestion"
  | "manual";

export type FilenameSuggestionConfidence =
  | "matched"
  | "ambiguous"
  | "none";

export interface FilenameMatchResult {
  suggestedType: BulkCardTypeId | null;
  confidence: FilenameSuggestionConfidence;
  matchedKeywords: string[];
  reason: string;
}

export interface BulkDocumentStudioMapping {
  cardTypeId: BulkCardTypeId;
  docTypeId: DocumentTypeId;
  panFormat?: PanCardFormat;
  customSidesMode?: CustomSidesMode;
  supportsPasswordPdf: boolean;
}

export type BulkProcessingPhaseStatus =
  | "not-started"
  | "ready-for-processing"
  | "processing"
  | "completed"
  | "failed";

export interface BulkItemProcessingBoundaryState {
  status: BulkProcessingPhaseStatus;
  resolvedMapping: BulkDocumentStudioMapping | null;
  error: string | null;
}

/**
 * Isolated state record for a single uploaded file inside Bulk Card Crop.
 */
export interface BulkCardFileItem {
  id: string;
  file: File;
  fileName: string;
  fileSize: number;
  fileSizeFormatted: string;
  mimeType: string;
  fileType: DocumentFileType | null;
  previewUrl: string | null;
  dimensions: DocumentDimensions | null;
  pageCount: number;
  currentPage: number;
  status: BulkFileStatus;
  processingStatus: BulkProcessingStatus;
  error: string | null;
  isDuplicate: boolean;
  duplicateIndex: number;
  duplicateReason: string | null;
  selectedCardType: BulkCardTypeId | null;
  customSidesMode: CustomSidesMode;
  suggestedCardType: BulkCardTypeId | null;
  suggestionConfidence: FilenameSuggestionConfidence;
  matchedKeywords: string[];
  suggestionReason: string | null;
  selectionSource: BulkCardSelectionSource;
  isManuallySelected: boolean;
  pdfPassword: PdfPasswordPromptState | null;
  overrideSettings: BulkProcessingSettings | null;
  appliedSettingsSnapshot: BulkProcessingSettings | null;
  needsReprocess: boolean;
  processingVersion: number;
  isSettingsOpen: boolean;
  selectedForExport: boolean;
  progress: BulkFileProgress;
  pages: BulkFilePageResult[];
  activeResultPage: number;
  isExpanded: boolean;
  processingBoundary: BulkItemProcessingBoundaryState;
  addedAt: number;
}

export interface BulkUploadSummary {
  totalFiles: number;
  readyCount: number;
  validatingOrLoadingCount: number;
  passwordRequiredCount: number;
  errorCount: number;
  duplicateCount: number;
  assignedTypeCount: number;
  unassignedReadyCount: number;
  uploadedCount: number;
  waitingForTypeCount: number;
  readyToProcessCount: number;
  processingCount: number;
  reviewRequiredCount: number;
  completedCount: number;
  failedCount: number;
  needsReprocessCount: number;
  customSettingsCount: number;
  totalSizeBytes: number;
  totalSizeFormatted: string;
}

export interface BulkActiveCropEditorTarget {
  itemId: string;
  pageNumber: number;
  side: DocumentSide;
}

/**
 * Phase 4 & Document Layout Upgrade — Export Selection, ZIP Packaging & Combined PDF Types
 */
export type BulkExportSideMode = "front-only" | "front-and-back";

export type BulkA4ScaleMode = PrintScaleMode;

export interface BulkA4PdfSettings {
  paperSize: PrintPaperSize;
  customPaper: CustomPaperDimensions;
  orientation: PrintOrientation;
  sideMode: BulkExportSideMode;
  arrangement: PrintStudioArrangement;
  marginPreset: PrintMarginPreset;
  margins: PrintMargins;
  arrangement: PrintStudioArrangement;
  alignment: PrintAlignment;
  customPosition: PrintCustomPosition;
  spacingMm: number;
  scaleMode: PrintScaleMode;
  customScalePercentage: number;
  preserveAspectRatio: boolean;
  border: DocumentBorderSettings;
}

export type BulkCombinedPdfSettings = BulkA4PdfSettings;

export type BulkA4PdfSettingsUpdate = Omit<
  Partial<BulkA4PdfSettings>,
  "customPaper" | "margins" | "customPosition" | "border"
> & {
  customPaper?: Partial<CustomPaperDimensions>;
  margins?: Partial<PrintMargins>;
  customPosition?: Partial<PrintCustomPosition>;
  border?: Partial<DocumentBorderSettings>;
};

export type BulkCombinedPdfSettingsUpdate = BulkA4PdfSettingsUpdate;

export interface BulkExportSkippedEntry {
  itemId: string;
  fileName: string;
  reason: string;
}

export interface BulkExportValidationSummary {
  eligibleFilesCount: number;
  selectedFilesCount: number;
  exportablePageCount: number;
  exportableCardCount: number;
  frontCardCount: number;
  backCardCount: number;
  skippedEntries: BulkExportSkippedEntry[];
  missingBackCount: number;
  canExport: boolean;
  disabledReason: string | null;
}

export interface BulkExportJobState {
  isExportingZip: boolean;
  isExportingA4Pdf: boolean;
  activeIndividualDownloadKey: string | null;
  progressPercentage: number;
  progressMessage: string | null;
  error: string | null;
  successMessage: string | null;
  lastSkippedReport: BulkExportSkippedEntry[];
}

export interface BulkA4PlacedCard {
  itemId: string;
  fileName: string;
  pageNumber: number;
  side: DocumentSide;
  title: string;
  badge: "F" | "B";
  pageIndex: number; // 0-based output PDF page index
  xMm: number;
  yMm: number;
  widthMm: number;
  heightMm: number;
  xPercent: number;
  yPercent: number;
  widthPercent: number;
  heightPercent: number;
  naturalWidthMm: number;
  naturalHeightMm: number;
  scaleFactor: number;
  wasScaledToFit: boolean;
  rotation: number;
  dpi: number;
  sideResult: DocumentSideResult;
  effectiveSettings: BulkProcessingSettings;
}

export interface BulkA4LayoutResult {
  paperSize: PrintPaperSize;
  orientation: PrintOrientation;
  paperWidthMm: number;
  paperHeightMm: number;
  paperAspectRatio: number;
  usableWidthMm: number;
  usableHeightMm: number;
  margins: PrintMargins;
  arrangement: PrintStudioArrangement;
  alignment: PrintAlignment;
  customPosition: PrintCustomPosition;
  scaleMode: PrintScaleMode;
  scalePercentage: number;
  spacingMm: number;
  pageCount: number;
  placements: BulkA4PlacedCard[];
  skippedCards: BulkExportSkippedEntry[];
  border: DocumentBorderSettings;
  isOverflowing: boolean;
  overflowReason?: string;
  isFoldable4x6?: boolean;
  foldLineByPage?: Record<number, number>;
  validationErrors: string[];
  validationWarnings: string[];
}

/**
 * Integration Boundary Contract.
 */
export interface BulkProcessingJobInput {
  itemId: string;
  file: File;
  fileType: DocumentFileType;
  pageNumber: number;
  mapping: BulkDocumentStudioMapping;
}
