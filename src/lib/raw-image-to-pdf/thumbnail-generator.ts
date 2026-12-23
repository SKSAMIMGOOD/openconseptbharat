/**
 * Raw Image to Clean PDF — Thumbnail Generator
 * Phase 1: Memory-Safe Thumbnail Generation
 *
 * Decodes images sequentially, renders downscaled lightweight preview thumbnails (<= 480px),
 * and immediately reclaims high-resolution canvas/ImageBitmap backing memory to prevent OOM on mobile.
 */

import { releaseCanvasBuffer, createTrackedObjectURL } from "../utils/memory.ts";
import type { RawImageToPdfConfig } from "../../types/raw-image-to-pdf.ts";
import { DEFAULT_RAW_IMAGE_CONFIG } from "../../types/raw-image-to-pdf.ts";

const MAX_SAFE_THUMBNAIL_SOURCE_DIMENSION = 16384;
const MAX_SAFE_SOURCE_PIXELS = 80_000_000; // ~80 MP guard for mobile memory safety

export interface ThumbnailGenerationConfig
  extends Pick<RawImageToPdfConfig, "thumbnailMaxDimension" | "thumbnailQuality"> {
  outputMimeType?: "image/jpeg" | "image/png";
}

export interface BatchCapacitySlice {
  acceptedCount: number;
  rejectedCount: number;
  remainingBefore: number;
  isAtCapacity: boolean;
}

/**
 * Calculates how many incoming files can be accepted without exceeding maxBatchSize.
 */
export function computeBatchCapacitySlice(
  currentCount: number,
  incomingCount: number,
  maxBatchSize: number = DEFAULT_RAW_IMAGE_CONFIG.maxBatchSize
): BatchCapacitySlice {
  const safeCurrent = Math.max(0, currentCount);
  const safeIncoming = Math.max(0, incomingCount);
  const remainingBefore = Math.max(0, maxBatchSize - safeCurrent);
  const acceptedCount = Math.min(safeIncoming, remainingBefore);
  const rejectedCount = Math.max(0, safeIncoming - acceptedCount);

  return {
    acceptedCount,
    rejectedCount,
    remainingBefore,
    isAtCapacity: remainingBefore <= 0,
  };
}

export interface ThumbnailGenerationResult {
  thumbnailUrl: string;
  thumbnailBlob: Blob;
  originalWidth: number;
  originalHeight: number;
  aspectRatio: number;
  sizeFormatted: string;
}

/**
 * Formats byte size into human-readable string (KB or MB).
 */
export function formatFileSize(bytes: number): string {
  if (bytes <= 0) return "0 B";
  const kb = bytes / 1024;
  if (kb < 1024) {
    return `${Math.round(kb)} KB`;
  }
  return `${(kb / 1024).toFixed(2)} MB`;
}

/**
 * Loads an HTMLImageElement asynchronously from an ephemeral Object URL.
 */
function loadImageAsync(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    // Ensure EXIF orientation is respected by browsers supporting CSS image-orientation
    img.style.imageOrientation = "from-image";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Unable to decode image file. File may be corrupted or unsupported."));
    img.src = url;
  });
}

/**
 * Generates a lightweight, memory-efficient preview thumbnail for a single File or Blob.
 * Reclaims decoded ImageBitmap, HTMLImageElement, and canvas buffers immediately upon encoding.
 */
export async function generateLightweightThumbnail(
  source: Blob | File,
  config: ThumbnailGenerationConfig = DEFAULT_RAW_IMAGE_CONFIG
): Promise<ThumbnailGenerationResult> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    throw new Error("Thumbnail generation requires browser DOM environment.");
  }

  let tempSourceUrl: string | null = null;
  let bitmap: ImageBitmap | null = null;
  let imgElement: HTMLImageElement | null = null;
  let canvas: HTMLCanvasElement | null = null;

  try {
    let drawSource: CanvasImageSource;
    let origW = 0;
    let origH = 0;

    if (typeof window.createImageBitmap === "function") {
      try {
        bitmap = await window.createImageBitmap(source, {
          imageOrientation: "from-image",
        });
        origW = bitmap.width;
        origH = bitmap.height;
        drawSource = bitmap;
      } catch {
        bitmap = null;
        tempSourceUrl = URL.createObjectURL(source);
        imgElement = await loadImageAsync(tempSourceUrl);
        origW = imgElement.naturalWidth || imgElement.width;
        origH = imgElement.naturalHeight || imgElement.height;
        drawSource = imgElement;
      }
    } else {
      tempSourceUrl = URL.createObjectURL(source);
      imgElement = await loadImageAsync(tempSourceUrl);
      origW = imgElement.naturalWidth || imgElement.width;
      origH = imgElement.naturalHeight || imgElement.height;
      drawSource = imgElement;
    }

    if (origW <= 0 || origH <= 0) {
      throw new Error("Invalid image dimensions detected.");
    }

    if (
      origW > MAX_SAFE_THUMBNAIL_SOURCE_DIMENSION ||
      origH > MAX_SAFE_THUMBNAIL_SOURCE_DIMENSION
    ) {
      throw new Error(
        `Image dimensions (${origW} × ${origH} px) exceed safe browser limit of ${MAX_SAFE_THUMBNAIL_SOURCE_DIMENSION} px.`
      );
    }

    if (origW * origH > MAX_SAFE_SOURCE_PIXELS) {
      throw new Error(
        `Image resolution (${origW} × ${origH} px) exceeds safe browser memory limit.`
      );
    }

    const aspectRatio = origW / origH;

    // 2. Compute downscaled thumbnail dimensions
    const maxDim = config.thumbnailMaxDimension || 480;
    const scale = Math.min(1, maxDim / Math.max(origW, origH));
    const thumbW = Math.max(1, Math.round(origW * scale));
    const thumbH = Math.max(1, Math.round(origH * scale));

    // 3. Render onto small temporary canvas
    canvas = document.createElement("canvas");
    canvas.width = thumbW;
    canvas.height = thumbH;

    const ctx = canvas.getContext("2d", { willReadFrequently: false });
    if (!ctx) {
      throw new Error("Failed to acquire 2D canvas context for thumbnail.");
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "medium";
    ctx.drawImage(drawSource, 0, 0, thumbW, thumbH);

    // Release source bitmap immediately after drawing to thumbnail canvas
    if (bitmap) {
      bitmap.close();
      bitmap = null;
    }

    // 4. Encode to compact JPEG blob (or PNG if source was PNG with transparency)
    const mimeType =
      config.outputMimeType ||
      (source.type === "image/png" ? "image/png" : "image/jpeg");
    const quality = config.thumbnailQuality || 0.82;

    const thumbnailBlob: Blob = await new Promise((resolve, reject) => {
      canvas!.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error("Failed to encode thumbnail canvas to blob."));
        },
        mimeType,
        quality
      );
    });

    // 5. Track thumbnail Object URL for reliable memory management
    const thumbnailUrl = createTrackedObjectURL(thumbnailBlob);

    return {
      thumbnailUrl,
      thumbnailBlob,
      originalWidth: origW,
      originalHeight: origH,
      aspectRatio,
      sizeFormatted: formatFileSize(source.size),
    };
  } finally {
    // 6. Clean up ImageBitmap, HTMLImageElement, temporary source URL, and canvas backing buffer
    if (bitmap) {
      try {
        bitmap.close();
      } catch {}
      bitmap = null;
    }
    if (imgElement) {
      imgElement.onload = null;
      imgElement.onerror = null;
      imgElement.src = "";
      imgElement = null;
    }
    if (tempSourceUrl) {
      URL.revokeObjectURL(tempSourceUrl);
      tempSourceUrl = null;
    }
    if (canvas) {
      releaseCanvasBuffer(canvas);
      canvas = null;
    }
  }
}
