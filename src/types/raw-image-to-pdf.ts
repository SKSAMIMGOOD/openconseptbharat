/**
 * Raw Image to Clean PDF — Type Definitions
 * Phase 1: Foundation & Multi-Image Upload
 * Phase 2: Decoupled Multi-Page Perspective Cropper & Loupe
 * Phase 3: Document Enhancement & Annotation Tools
 *
 * Types for multi-image batch upload, independent page lifecycle,
 * 4-corner perspective cropping, global document enhancements,
 * pixel-retouching eraser, highlighter, watermark, and undo/redo stacks.
 */

import type {
  Point2D,
  PerspectiveQuad,
  CornerHandleKey,
  AspectRatioPreset,
  PerspectiveDetectionResult,
} from "./document-straightener.ts";

import type { DocumentEnhancementSettings } from "./document-studio.ts";
import { DEFAULT_ENHANCEMENT_SETTINGS } from "./document-studio.ts";

export type {
  Point2D,
  PerspectiveQuad,
  CornerHandleKey,
  AspectRatioPreset,
  PerspectiveDetectionResult,
  DocumentEnhancementSettings,
};

export { DEFAULT_ENHANCEMENT_SETTINGS };

export const NEUTRAL_ENHANCEMENT_SETTINGS: Readonly<DocumentEnhancementSettings> = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  sharpness: 0,
  grayscale: false,
  invert: false,
};

export type EdgeHandleKey = "top" | "right" | "bottom" | "left";

export type PageProcessingStatus = "idle" | "loading" | "ready" | "error";

export type AnnotationToolType =
  | "select"
  | "enhance"
  | "filter"
  | "eraser"
  | "highlighter"
  | "image"
  | "text"
  | "watermark";

export type ColorFilterPresetId =
  | "original"
  | "auto"
  | "grayscale"
  | "bw"
  | "warm"
  | "cool"
  | "vintage"
  | "high-contrast";

export interface ColorFilterSettings {
  preset: ColorFilterPresetId;
  intensity: number; // 0 to 100, default 100
}

export const DEFAULT_COLOR_FILTER_SETTINGS: Readonly<ColorFilterSettings> = {
  preset: "original",
  intensity: 100,
};

export interface FilterPresetOption {
  id: ColorFilterPresetId;
  name: string;
  description: string;
  previewFilter: string;
}

export const COLOR_FILTER_PRESETS: ReadonlyArray<FilterPresetOption> = [
  {
    id: "original",
    name: "Original",
    description: "Natural document color without filters",
    previewFilter: "none",
  },
  {
    id: "auto",
    name: "Auto Color",
    description: "Enhanced clarity, balanced contrast & vibrancy",
    previewFilter: "contrast(1.15) saturate(1.15) brightness(1.05)",
  },
  {
    id: "grayscale",
    name: "Grayscale",
    description: "Balanced monochrome tonal reproduction",
    previewFilter: "grayscale(100%)",
  },
  {
    id: "bw",
    name: "Black & White",
    description: "Crisp high-contrast document scan",
    previewFilter: "grayscale(100%) contrast(2.2) brightness(1.1)",
  },
  {
    id: "warm",
    name: "Warm",
    description: "Pleasant warm paper tone with soft amber highlights",
    previewFilter: "sepia(40%) saturate(1.2) brightness(1.02)",
  },
  {
    id: "cool",
    name: "Cool",
    description: "Clean modern cool tone with subtle cyan tint",
    previewFilter: "hue-rotate(-20deg) saturate(1.1) brightness(1.03)",
  },
  {
    id: "vintage",
    name: "Vintage",
    description: "Archival retro print with sepia aging",
    previewFilter: "sepia(60%) contrast(0.85) saturate(0.8)",
  },
  {
    id: "high-contrast",
    name: "High Contrast",
    description: "Deep blacks and punchy whites for faded scans",
    previewFilter: "contrast(1.8) brightness(0.95)",
  },
];

export interface DrawingPoint {
  x: number;
  y: number;
}

export interface AnnotationStroke {
  id: string;
  tool: "eraser" | "highlighter";
  points: DrawingPoint[];
  size: number;
  color: string;
  opacity: number;
}

export type ImageAnnotationSourceType = "upload" | "extract";

export interface ImageAnnotationCrop {
  x: number; // Source image pixel X (0..naturalWidth)
  y: number; // Source image pixel Y (0..naturalHeight)
  width: number; // Source crop width (> 0)
  height: number; // Source crop height (> 0)
}

export interface ImageAnnotationElement {
  id: string;
  kind: "image";
  sourceType: ImageAnnotationSourceType;
  blob: Blob;
  previewUrl: string;
  naturalWidth: number;
  naturalHeight: number;
  x: number; // Native page image X coordinate
  y: number; // Native page image Y coordinate
  width: number; // Display width in native page pixels
  height: number; // Display height in native page pixels
  opacity: number; // 0.05 to 1.0 (default 1.0)
  crop?: ImageAnnotationCrop; // Optional non-destructive source pixel crop
}

export type TextAlignOption = "left" | "center" | "right";

export interface TextFontFamilyOption {
  readonly id: string;
  readonly label: string;
  readonly fontFamily: string;
}

export const TEXT_FONT_FAMILIES: ReadonlyArray<TextFontFamilyOption> = [
  {
    id: "sans",
    label: "Sans Serif (Arial)",
    fontFamily: "Arial, Helvetica, sans-serif",
  },
  {
    id: "serif",
    label: "Serif (Georgia)",
    fontFamily: "Georgia, 'Times New Roman', serif",
  },
  {
    id: "mono",
    label: "Monospace (Courier)",
    fontFamily: "'Courier New', Courier, monospace",
  },
  {
    id: "cursive",
    label: "Handwriting (Script)",
    fontFamily: "'Brush Script MT', 'Segoe Script', cursive",
  },
] as const;

export interface TextAnnotationElement {
  id: string;
  kind: "text";
  text: string;
  x: number; // Bounding box top-left X in native page pixels
  y: number; // Bounding box top-left Y in native page pixels
  width: number; // Bounding box width in native page pixels
  fontSize: number; // Font size in native page pixels
  fontFamily: string;
  color: string;
  align: TextAlignOption;
}

export const MAX_ANNOTATION_HISTORY_ENTRIES = 30;

export interface AnnotationHistorySnapshot {
  annotations: AnnotationStroke[];
  imageElements: ImageAnnotationElement[];
  textElements: TextAnnotationElement[];
}

export interface WatermarkConfig {
  enabled: boolean;
  text: string;
  fontSize: number; // in pixels (e.g. 16 to 120, default 48)
  color: string; // e.g. "#64748b" (slate), "#ef4444" (red), etc.
  opacity: number; // 0.05 to 1.0 (default 0.25)
  rotation: number; // in degrees (-90 to 90, default -30)
  xPercent: number; // 0 to 100 (50 is center)
  yPercent: number; // 0 to 100 (50 is center)
}

export const DEFAULT_WATERMARK_CONFIG: Readonly<WatermarkConfig> = {
  enabled: true,
  text: "CONFIDENTIAL",
  fontSize: 48,
  color: "#64748b",
  opacity: 0.25,
  rotation: -30,
  xPercent: 50,
  yPercent: 50,
};

export interface PageCropConfig {
  quad: PerspectiveQuad;
  rotation: number; // 0, 90, 180, 270
  aspectRatioPreset: AspectRatioPreset;
  appliedAt?: number;
}

export interface RawDocumentPage {
  id: string;
  file: File;
  name: string;
  size: number;
  sizeFormatted: string;
  originalWidth: number;
  originalHeight: number;
  aspectRatio: number;
  thumbnailUrl: string;
  thumbnailBlob?: Blob;
  status: PageProcessingStatus;
  error?: string;

  // Phase 2: Independent 4-corner crop & perspective state
  rotation?: number; // 0, 90, 180, 270
  isCropped?: boolean;
  cropConfig?: PageCropConfig;
  croppedPreviewUrl?: string;
  croppedBlob?: Blob;
  croppedThumbnailUrl?: string;
  croppedThumbnailBlob?: Blob;
  croppedWidth?: number;
  croppedHeight?: number;

  // Phase 3: Page-specific annotations & watermark state
  annotations?: AnnotationStroke[];
  undoStack?: AnnotationStroke[];
  imageElements?: ImageAnnotationElement[];
  textElements?: TextAnnotationElement[];
  annotationHistory?: AnnotationHistorySnapshot[];
  annotationRedoStack?: AnnotationHistorySnapshot[];
  watermark?: WatermarkConfig | null;
  editedPreviewUrl?: string;
  editedBlob?: Blob;

  // Phase 3.1: Per-page opt-out for global enhancements and color filters (default true)
  applyGlobalEdits?: boolean;

  // Workflow: Track whether page crop is confirmed (cropped or confirmed original)
  cropConfirmed?: boolean;
}

/**
 * Returns true if a page contains any user annotations (strokes, images, text, or active watermark).
 */
export function hasPageAnnotations(
  page:
    | Pick<
        RawDocumentPage,
        "annotations" | "imageElements" | "textElements" | "watermark"
      >
    | null
    | undefined
): boolean {
  if (!page) return false;
  return Boolean(
    (page.annotations && page.annotations.length > 0) ||
      (page.imageElements && page.imageElements.length > 0) ||
      (page.textElements && page.textElements.length > 0) ||
      (page.watermark && page.watermark.enabled)
  );
}

export type WorkflowStep = "upload" | "crop" | "edit";

export interface RawImageToPdfConfig {
  maxBatchSize: number;
  maxFileSizeMB: number;
  allowedMimeTypes: string[];
  thumbnailMaxDimension: number;
  thumbnailQuality: number;
}

export const DEFAULT_RAW_IMAGE_CONFIG: Readonly<RawImageToPdfConfig> = {
  maxBatchSize: 20,
  maxFileSizeMB: 5,
  allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
  thumbnailMaxDimension: 480,
  thumbnailQuality: 0.82,
};

export interface RawImageToPdfState {
  pages: RawDocumentPage[];
  activePageIndex: number;
  isProcessing: boolean;
  statusMessage: string | null;
  validationErrors: string[];
}

export interface BatchUploadResult {
  addedPages: RawDocumentPage[];
  rejectedCount: number;
  errors: string[];
}

// ==========================================
// Phase 4: A4 Fitting & PDF Compiler Types
// ==========================================

export const A4_WIDTH_PT = 595.28;
export const A4_HEIGHT_PT = 841.89;
export const DEFAULT_A4_MARGIN_PT = 24; // ~8.5 mm padding around content

export interface A4PageFitGeometry {
  pageWidthPt: number;
  pageHeightPt: number;
  isLandscape: boolean;
  contentX: number;
  contentY: number;
  contentWidthPt: number;
  contentHeightPt: number;
  scale: number;
}

export interface RawImagePdfExportOptions {
  pages: RawDocumentPage[];
  globalEnhancements: DocumentEnhancementSettings;
  globalColorFilter?: ColorFilterSettings;
  format?: "pdf" | "png";
  dpi?: 300 | 600;
  quality?: number; // 0.85 to 1.0 (default 0.95)
  fileName?: string;
  onProgress?: (progress: {
    currentPage: number;
    totalPages: number;
    percentage: number;
    statusText: string;
  }) => void;
}

export interface RawImagePdfExportResult {
  blob: Blob;
  fileName: string;
  sizeBytes: number;
  pageCount: number;
  format: "application/pdf" | "image/png";
}

// ==========================================
// Phase 2: Compressed PDF Export Types & Presets
// ==========================================

export type PdfCompressionPresetId = "high" | "balanced" | "small";

export interface PdfCompressionPresetConfig {
  readonly id: PdfCompressionPresetId;
  readonly label: string;
  readonly maxDimensionPx: number;
  readonly jpegQuality: number;
  readonly description: string;
}

export const DEFAULT_PDF_COMPRESSION_PRESET: PdfCompressionPresetId = "balanced";

export const PDF_COMPRESSION_PRESETS: Readonly<
  Record<PdfCompressionPresetId, PdfCompressionPresetConfig>
> = {
  high: {
    id: "high",
    label: "High Quality",
    maxDimensionPx: 2480,
    jpegQuality: 0.85,
    description: "Prioritizes crisp text and signatures with moderate size reduction",
  },
  balanced: {
    id: "balanced",
    label: "Balanced",
    maxDimensionPx: 1920,
    jpegQuality: 0.75,
    description: "Recommended balance of document readability and compact file size",
  },
  small: {
    id: "small",
    label: "Small File",
    maxDimensionPx: 1440,
    jpegQuality: 0.62,
    description: "Stronger compression for strict upload limits while keeping text readable",
  },
};

export interface RawImageCompressedPdfExportOptions {
  pages: RawDocumentPage[];
  globalEnhancements: DocumentEnhancementSettings;
  globalColorFilter?: ColorFilterSettings;
  preset?: PdfCompressionPresetId;
  fileName?: string;
  onProgress?: (progress: {
    currentPage: number;
    totalPages: number;
    percentage: number;
    statusText: string;
  }) => void;
}

export interface RawImageCompressedPdfExportResult extends RawImagePdfExportResult {
  format: "application/pdf";
  preset: PdfCompressionPresetId;
  sourceTotalBytes: number;
}

