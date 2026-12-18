/**
 * Pure Export, Filename Sanitization & Pre-Download Validation (Phase 7)
 *
 * Reuses downloadImageBlob() from exporter.ts for actual browser save.
 * Zero UI dependencies; strictly testable in Node or browser.
 */

import type { SupportedImageFormat } from "../../types/image-engine.ts";

export interface ResizerFilenameOptions {
  originalName: string;
  finalMime: string;
  width: number;
  height: number;
  cropEnabled: boolean;
  resizeEnabled: boolean;
  compressEnabled: boolean;
}

export interface DownloadSanityCheckInput {
  blob: Blob | null;
  requestedFormat: SupportedImageFormat;
  width: number | null;
  height: number | null;
  isStale: boolean;
  isProcessing: boolean;
}

export interface DownloadSanityCheckResult {
  canDownload: boolean;
  error?: string;
}

/**
 * Maps verified final MIME type to canonical file extension.
 */
export function getExtensionForMime(mime: string): string {
  switch ((mime || "").toLowerCase()) {
    case "image/jpeg":
      return ".jpg";
    case "image/png":
      return ".png";
    case "image/webp":
      return ".webp";
    default:
      return ".png";
  }
}

/**
 * Sanitizes original filename into a clean, readable, filesystem-safe slug.
 */
export function sanitizeBaseFileName(originalName: string): string {
  const trimmed = (originalName || "").trim();
  const dotIdx = trimmed.lastIndexOf(".");
  const withoutExt = dotIdx > 0 ? trimmed.slice(0, dotIdx) : trimmed;

  const slug = withoutExt
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50)
    .replace(/-+$/g, "");

  return slug || "image";
}

/**
 * Generates a deterministic, readable filename based on enabled operations
 * and the verified final Blob MIME type.
 */
export function buildResizerDownloadFilename(
  options: ResizerFilenameOptions
): string {
  const base = sanitizeBaseFileName(options.originalName);
  const ext = getExtensionForMime(options.finalMime);

  let suffix: string;
  if (options.resizeEnabled || (options.cropEnabled && options.compressEnabled)) {
    suffix = `${Math.max(1, Math.round(options.width))}x${Math.max(1, Math.round(options.height))}`;
  } else if (options.cropEnabled) {
    suffix = "cropped";
  } else if (options.compressEnabled) {
    suffix = "compressed";
  } else {
    suffix = `${Math.max(1, Math.round(options.width))}x${Math.max(1, Math.round(options.height))}`;
  }

  return `${base}-${suffix}${ext}`;
}

/**
 * Lightweight pre-download sanity check.
 * Blocks download on missing/empty Blob, stale state, active processing, or MIME mismatch.
 * Does NOT block merely because a target-KB warning or strong-compression warning exists.
 */
export function validateBlobForDownload(
  input: DownloadSanityCheckInput
): DownloadSanityCheckResult {
  if (input.isProcessing) {
    return {
      canDownload: false,
      error: "Image is still processing.",
    };
  }

  if (input.isStale) {
    return {
      canDownload: false,
      error: "Settings changed. Process the image again before downloading.",
    };
  }

  if (!input.blob || input.blob.size <= 0) {
    return {
      canDownload: false,
      error: "The processed image could not be generated. Please process the image again.",
    };
  }

  if (!input.width || input.width <= 0 || !input.height || input.height <= 0) {
    return {
      canDownload: false,
      error: "Invalid output dimensions. Please process the image again.",
    };
  }

  const actualMime = (input.blob.type || "").toLowerCase();
  if (actualMime !== input.requestedFormat) {
    return {
      canDownload: false,
      error:
        "The browser could not create the selected output format. Try JPEG or PNG instead.",
    };
  }

  return { canDownload: true };
}
