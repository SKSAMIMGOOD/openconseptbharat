import type { CropCoordinates } from "./crop";
import type { SupportedImageFormat, ValidatedImageFile } from "./image-engine";

export type ResizeUnit = "px" | "mm" | "cm" | "inch";

export type CompressionSizeMode = "none" | "max" | "range";

export type CompressionQualityMode = "smart" | "lossless" | "manual";

export interface SourceImageState {
  /** Immutable original File remains the authoritative master source */
  file: File;
  /** Validated metadata & tracked Object URL for preview */
  validated: ValidatedImageFile;
  name: string;
  format: SupportedImageFormat;
  sizeBytes: number;
  naturalWidth: number;
  naturalHeight: number;
}

export interface CropOperationState {
  enabled: boolean;
  /** Source-coordinate crop region in intrinsic image pixels */
  region: CropCoordinates | null;
  aspectLocked: boolean;
  aspectRatio: number | null;
}

export interface ResizeOperationState {
  enabled: boolean;
  width: number;
  height: number;
  unit: ResizeUnit;
  maintainAspectRatio: boolean;
  dpi: number;
  /** Tracks whether the user manually customized resize dimensions */
  isCustomModified: boolean;
}

export interface CompressionOperationState {
  enabled: boolean;
  format: SupportedImageFormat;
  sizeMode: CompressionSizeMode;
  maxSizeKB: number;
  minRangeKB: number;
  maxRangeKB: number;
  qualityMode: CompressionQualityMode;
  /** 1..100 for lossy formats when qualityMode === "manual" */
  manualQuality: number;
}

export interface OutputSummaryState {
  status: "idle" | "ready" | "error";
  statusMessage: string;
  warning: string | null;
  sourceLabel: string | null;
  cropLabel: string | null;
  requestedLabel: string | null;
  dimensionsLabel: string | null;
  fileSizeLabel: string | null;
  sizeDiffLabel: string | null;
  formatLabel: string | null;
  dpiLabel: string | null;
  qualityUsedLabel: string | null;
  outputWidth: number | null;
  outputHeight: number | null;
  previewUrl: string | null;
}
