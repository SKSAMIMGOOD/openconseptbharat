/**
 * Raw Image to Clean PDF — Image / Signature Annotation Utilities
 *
 * Pure helpers (and isolated browser image decode / cutout helpers) shared across
 * DocumentAnnotationCanvas, DocumentEditToolbar, and MultiPageEditStudioModal for:
 * - Validating uploaded PNG/JPG signature/image files cleanly
 * - Computing default placement & dimensions in native document coordinates
 * - Drag clamping and aspect-ratio-preserving 4-corner resizing
 * - Non-destructive ImageAnnotationCrop math & reset
 * - Letterboxed screen rectangle -> native image rectangle extraction conversion
 */

import type {
  ImageAnnotationCrop,
  ImageAnnotationElement,
  ImageAnnotationSourceType,
} from "../../types/raw-image-to-pdf.ts";
import {
  validateFile,
  verifyFileMagicBytes,
} from "../validation/file-validator.ts";
import { releaseCanvasBuffer } from "../utils/memory.ts";

export const ALLOWED_SIGNATURE_IMAGE_MIME_TYPES: ReadonlyArray<string> = [
  "image/png",
  "image/jpeg",
];
export const MAX_SIGNATURE_IMAGE_SIZE_MB = 5;
export const MIN_IMAGE_BOX_SIZE = 24;
export const MIN_EXTRACT_DISPLAY_PX = 8;
export const MIN_EXTRACT_NATIVE_PX = 4;
export const MAX_EXTRACTED_LONG_EDGE_PX = 2480;
export const MIN_IMAGE_CROP_SOURCE_PX = 12;

export type ImageCornerHandle = "nw" | "ne" | "sw" | "se";

export interface ValidatedImageFileResult {
  isValid: boolean;
  error?: string;
}

/**
 * Validates an uploaded signature/image file (PNG/JPG) including size limits
 * and file magic bytes (rejecting PDFs, WebPs, text files, or corrupted headers).
 */
export async function validateSignatureImageFile(
  file: File,
  maxSizeMB: number = MAX_SIGNATURE_IMAGE_SIZE_MB
): Promise<ValidatedImageFileResult> {
  if (!file) {
    return { isValid: false, error: "No image file selected." };
  }

  // Normalize rare "image/jpg" extension MIME alias while keeping strict allowlist
  const normalizedType =
    file.type === "image/jpg" ? "image/jpeg" : file.type;
  const candidate =
    normalizedType === file.type
      ? file
      : ({
          name: file.name,
          size: file.size,
          type: normalizedType,
          slice: file.slice.bind(file),
        } as File);

  const basic = validateFile(candidate, {
    maxSizeMB,
    allowedMimeTypes: [...ALLOWED_SIGNATURE_IMAGE_MIME_TYPES],
  });
  if (!basic.isValid) {
    return {
      isValid: false,
      error: basic.error || "Only PNG and JPG images up to 5 MB are supported.",
    };
  }

  const validMagic = await verifyFileMagicBytes(file);
  if (!validMagic) {
    return {
      isValid: false,
      error: `${file.name}: Invalid or corrupted PNG/JPG image header.`,
    };
  }

  // Verify header is specifically PNG or JPEG (since verifyFileMagicBytes also permits PDF/WebP)
  try {
    const header = new Uint8Array(await file.slice(0, 8).arrayBuffer());
    const isJpeg =
      header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
    const isPng =
      header[0] === 0x89 &&
      header[1] === 0x50 &&
      header[2] === 0x4e &&
      header[3] === 0x47;
    if (!isJpeg && !isPng) {
      return {
        isValid: false,
        error: `${file.name}: Only valid PNG and JPG images are supported.`,
      };
    }
  } catch {
    return {
      isValid: false,
      error: `${file.name}: Unable to read image file header.`,
    };
  }

  return { isValid: true };
}

/**
 * Decodes an uploaded PNG/JPG File/Blob in the browser to read its natural dimensions
 * and verifies it renders cleanly without leaking temporary Object URLs on failure.
 */
export async function decodeUploadedImageElementFile(
  file: Blob
): Promise<{
  blob: Blob;
  previewUrl: string;
  naturalWidth: number;
  naturalHeight: number;
}> {
  if (typeof window === "undefined") {
    throw new Error("Browser environment required to decode uploaded image.");
  }

  const previewUrl = URL.createObjectURL(file);

  try {
    const dims = await new Promise<{ width: number; height: number }>(
      (resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          const w = img.naturalWidth;
          const h = img.naturalHeight;
          img.onload = null;
          img.onerror = null;
          img.src = "";
          if (w > 0 && h > 0) {
            resolve({ width: w, height: h });
          } else {
            reject(new Error("Image has zero natural dimensions."));
          }
        };
        img.onerror = () => {
          img.onload = null;
          img.onerror = null;
          img.src = "";
          reject(new Error("Failed to decode image file."));
        };
        img.src = previewUrl;
      }
    );

    return {
      blob: file,
      previewUrl,
      naturalWidth: dims.width,
      naturalHeight: dims.height,
    };
  } catch (err) {
    URL.revokeObjectURL(previewUrl);
    throw err;
  }
}

/**
 * Computes minimum display box dimension in native page coordinates.
 */
export function getMinImageBoxDimension(
  nativePageWidth: number,
  nativePageHeight: number
): number {
  const minPageSide = Math.max(1, Math.min(nativePageWidth, nativePageHeight));
  return Math.min(minPageSide, Math.max(16, Math.min(MIN_IMAGE_BOX_SIZE, Math.round(minPageSide * 0.15))));
}

/**
 * Clamps an image opacity value into [0.05, 1.0].
 */
export function clampImageOpacity(opacity: number): number {
  if (!Number.isFinite(opacity)) return 1.0;
  return Math.max(0.05, Math.min(1.0, Math.round(opacity * 100) / 100));
}

/**
 * Clamps an image element's top-left coordinates strictly inside native page bounds.
 */
export function clampImageBoxPosition(
  x: number,
  y: number,
  width: number,
  height: number,
  nativePageWidth: number,
  nativePageHeight: number
): { x: number; y: number } {
  const safeW = Math.max(1, nativePageWidth || 1);
  const safeH = Math.max(1, nativePageHeight || 1);
  const maxX = Math.max(0, safeW - Math.max(1, width));
  const maxY = Math.max(0, safeH - Math.max(1, height));

  return {
    x: Math.max(0, Math.min(maxX, Math.round(Number.isFinite(x) ? x : 0))),
    y: Math.max(0, Math.min(maxY, Math.round(Number.isFinite(y) ? y : 0))),
  };
}

/**
 * Creates a sensibly sized, centered/staggered ImageAnnotationElement in native coordinates
 * while preserving the image's exact aspect ratio.
 */
export function createDefaultImageElement(params: {
  id?: string;
  sourceType: ImageAnnotationSourceType;
  blob: Blob;
  previewUrl: string;
  naturalWidth: number;
  naturalHeight: number;
  nativePageWidth: number;
  nativePageHeight: number;
  existingCount?: number;
  placedRect?: { x: number; y: number; width: number; height: number };
  opacity?: number;
}): ImageAnnotationElement {
  const pageW = Math.max(100, Math.round(params.nativePageWidth || 1200));
  const pageH = Math.max(100, Math.round(params.nativePageHeight || 1600));
  const natW = Math.max(1, Math.round(params.naturalWidth));
  const natH = Math.max(1, Math.round(params.naturalHeight));
  const aspect = natW / natH;
  const minDim = getMinImageBoxDimension(pageW, pageH);

  let width: number;
  let height: number;
  let x: number;
  let y: number;

  if (params.placedRect) {
    width = Math.max(minDim, Math.min(pageW, Math.round(params.placedRect.width)));
    height = Math.max(1, Math.round(width / aspect));
    if (height > pageH) {
      height = pageH;
      width = Math.max(minDim, Math.round(height * aspect));
    }
    const clampedPos = clampImageBoxPosition(
      params.placedRect.x,
      params.placedRect.y,
      width,
      height,
      pageW,
      pageH
    );
    x = clampedPos.x;
    y = clampedPos.y;
  } else {
    // Fit nicely inside ~32% of page width or ~25% of page height without upscaling tiny stamps awkwardly
    const targetMaxW = Math.round(pageW * 0.35);
    const targetMaxH = Math.round(pageH * 0.25);
    const scaleDown = Math.min(1, targetMaxW / natW, targetMaxH / natH);
    width = Math.max(minDim, Math.round(natW * scaleDown));
    height = Math.max(minDim, Math.round(width / aspect));

    if (width > pageW) {
      width = pageW;
      height = Math.max(1, Math.round(width / aspect));
    }
    if (height > pageH) {
      height = pageH;
      width = Math.max(1, Math.round(height * aspect));
    }

    const cycle = Math.max(0, params.existingCount || 0) % 5;
    const step = Math.round(Math.min(pageW, pageH) * 0.03);
    const rawX = Math.round((pageW - width) / 2) + (cycle - 2) * step;
    const rawY = Math.round((pageH - height) / 2) + (cycle - 2) * step;
    const clampedPos = clampImageBoxPosition(rawX, rawY, width, height, pageW, pageH);
    x = clampedPos.x;
    y = clampedPos.y;
  }

  return {
    id:
      params.id ||
      `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    kind: "image",
    sourceType: params.sourceType,
    blob: params.blob,
    previewUrl: params.previewUrl,
    naturalWidth: natW,
    naturalHeight: natH,
    x,
    y,
    width,
    height,
    opacity: clampImageOpacity(params.opacity ?? 1.0),
  };
}

/**
 * Computes new replacement image dimensions while preserving the new image's aspect ratio
 * and keeping the box cleanly bounded around its previous center.
 */
export function computeReplacedImagePlacement(
  previous: Pick<ImageAnnotationElement, "x" | "y" | "width" | "height">,
  newNaturalWidth: number,
  newNaturalHeight: number,
  nativePageWidth: number,
  nativePageHeight: number
): { x: number; y: number; width: number; height: number } {
  const aspect = Math.max(1, newNaturalWidth) / Math.max(1, newNaturalHeight);
  const pageW = Math.max(1, nativePageWidth || 1200);
  const pageH = Math.max(1, nativePageHeight || 1600);
  const minDim = getMinImageBoxDimension(pageW, pageH);

  let width = Math.max(minDim, Math.min(pageW, Math.round(previous.width)));
  let height = Math.max(minDim, Math.round(width / aspect));
  if (height > pageH) {
    height = pageH;
    width = Math.max(minDim, Math.round(height * aspect));
  }

  const centerX = previous.x + previous.width / 2;
  const centerY = previous.y + previous.height / 2;
  const clamped = clampImageBoxPosition(
    centerX - width / 2,
    centerY - height / 2,
    width,
    height,
    pageW,
    pageH
  );

  return { x: clamped.x, y: clamped.y, width, height };
}

/**
 * Translates a display-space pointer move delta into clamped native coordinates.
 */
export function computeDraggedImagePosition(
  startElement: Pick<ImageAnnotationElement, "x" | "y" | "width" | "height">,
  dxDisplay: number,
  dyDisplay: number,
  displayScale: number,
  nativePageWidth: number,
  nativePageHeight: number
): { x: number; y: number } {
  const safeScale = displayScale > 0 ? displayScale : 1;
  return clampImageBoxPosition(
    startElement.x + dxDisplay / safeScale,
    startElement.y + dyDisplay / safeScale,
    startElement.width,
    startElement.height,
    nativePageWidth,
    nativePageHeight
  );
}

/**
 * Resizes an image element from any of its 4 corners while preserving its aspect ratio
 * and anchoring the opposite corner strictly inside the native page bounds.
 */
export function computeAspectResizedImageBox(
  startElement: Pick<ImageAnnotationElement, "x" | "y" | "width" | "height">,
  corner: ImageCornerHandle,
  dxDisplay: number,
  dyDisplay: number,
  displayScale: number,
  nativePageWidth: number,
  nativePageHeight: number
): { x: number; y: number; width: number; height: number } {
  const pageW = Math.max(1, nativePageWidth || 1);
  const pageH = Math.max(1, nativePageHeight || 1);
  const safeScale = displayScale > 0 ? displayScale : 1;
  const dxNative = dxDisplay / safeScale;
  const dyNative = dyDisplay / safeScale;

  const startW = Math.max(1, startElement.width);
  const startH = Math.max(1, startElement.height);
  const aspect = startW / startH;
  const minDim = getMinImageBoxDimension(pageW, pageH);

  // Compute minimum width/height pair satisfying both minDim bounds
  const minW = Math.max(minDim, Math.round(minDim * aspect));
  const minH = Math.max(minDim, Math.round(minW / aspect));

  const rightEdge = startElement.x + startW;
  const bottomEdge = startElement.y + startH;

  // Proposed delta along width vs height (project diagonal pull cleanly along dominant axis)
  const signX = corner === "ne" || corner === "se" ? 1 : -1;
  const signY = corner === "sw" || corner === "se" ? 1 : -1;
  const candWFromX = startW + signX * dxNative;
  const candWFromY = (startH + signY * dyNative) * aspect;
  const rawW =
    Math.abs(dxNative) >= Math.abs(dyNative * aspect) ? candWFromX : candWFromY;

  // Compute tightest max width allowed by anchored opposite corner vs page bounds
  const maxAvailW = corner === "ne" || corner === "se" ? pageW - startElement.x : rightEdge;
  const maxAvailH = corner === "sw" || corner === "se" ? pageH - startElement.y : bottomEdge;
  const maxAllowedW = Math.max(minW, Math.min(maxAvailW, maxAvailH * aspect));

  const nextWidth = Math.max(minW, Math.min(maxAllowedW, Math.round(rawW)));
  const nextHeight = Math.max(minH, Math.round(nextWidth / aspect));

  let nextX = startElement.x;
  let nextY = startElement.y;

  if (corner === "nw" || corner === "sw") {
    nextX = Math.max(0, Math.round(rightEdge - nextWidth));
  }
  if (corner === "nw" || corner === "ne") {
    nextY = Math.max(0, Math.round(bottomEdge - nextHeight));
  }

  // Final safety clamp
  const clamped = clampImageBoxPosition(nextX, nextY, nextWidth, nextHeight, pageW, pageH);

  return {
    x: clamped.x,
    y: clamped.y,
    width: Math.min(pageW - clamped.x, nextWidth),
    height: Math.min(pageH - clamped.y, nextHeight),
  };
}

/**
 * Clamps and normalizes an ImageAnnotationCrop into valid source image pixel bounds.
 */
export function normalizeImageCrop(
  crop: ImageAnnotationCrop,
  naturalWidth: number,
  naturalHeight: number
): ImageAnnotationCrop {
  const natW = Math.max(1, Math.round(naturalWidth));
  const natH = Math.max(1, Math.round(naturalHeight));
  const minCropW = Math.min(natW, MIN_IMAGE_CROP_SOURCE_PX);
  const minCropH = Math.min(natH, MIN_IMAGE_CROP_SOURCE_PX);

  const x = Math.max(0, Math.min(natW - minCropW, Math.round(crop.x)));
  const y = Math.max(0, Math.min(natH - minCropH, Math.round(crop.y)));
  const width = Math.max(minCropW, Math.min(natW - x, Math.round(crop.width)));
  const height = Math.max(minCropH, Math.min(natH - y, Math.round(crop.height)));

  return { x, y, width, height };
}

/**
 * Computes the updated ImageAnnotationElement geometry after applying a non-destructive crop.
 */
export function applyNonDestructiveCropGeometry(
  element: Pick<
    ImageAnnotationElement,
    "x" | "y" | "width" | "height" | "naturalWidth" | "naturalHeight" | "crop"
  >,
  nextCrop: ImageAnnotationCrop,
  nativePageWidth: number,
  nativePageHeight: number
): {
  crop?: ImageAnnotationCrop;
  x: number;
  y: number;
  width: number;
  height: number;
} {
  const natW = Math.max(1, element.naturalWidth);
  const natH = Math.max(1, element.naturalHeight);
  const normalized = normalizeImageCrop(nextCrop, natW, natH);

  // Derive full uncropped native frame from current element + active crop
  const activeCrop = element.crop || { x: 0, y: 0, width: natW, height: natH };
  const scaleX = element.width / Math.max(1, activeCrop.width);
  const scaleY = element.height / Math.max(1, activeCrop.height);
  const fullOriginX = element.x - activeCrop.x * scaleX;
  const fullOriginY = element.y - activeCrop.y * scaleY;

  const isFullUnCropped =
    normalized.x === 0 &&
    normalized.y === 0 &&
    normalized.width === natW &&
    normalized.height === natH;

  const minDim = getMinImageBoxDimension(nativePageWidth, nativePageHeight);
  const nextWidth = Math.max(minDim, Math.round(normalized.width * scaleX));
  const nextHeight = Math.max(minDim, Math.round(normalized.height * scaleY));
  const clamped = clampImageBoxPosition(
    fullOriginX + normalized.x * scaleX,
    fullOriginY + normalized.y * scaleY,
    nextWidth,
    nextHeight,
    nativePageWidth,
    nativePageHeight
  );

  return {
    crop: isFullUnCropped ? undefined : normalized,
    x: clamped.x,
    y: clamped.y,
    width: Math.min(nativePageWidth - clamped.x, nextWidth),
    height: Math.min(nativePageHeight - clamped.y, nextHeight),
  };
}

/**
 * Computes restored element geometry when clearing an active crop back to full natural aspect.
 */
export function computeResetCropGeometry(
  element: Pick<
    ImageAnnotationElement,
    "x" | "y" | "width" | "height" | "naturalWidth" | "naturalHeight" | "crop"
  >,
  nativePageWidth: number,
  nativePageHeight: number
): { x: number; y: number; width: number; height: number } {
  const natW = Math.max(1, element.naturalWidth);
  const natH = Math.max(1, element.naturalHeight);
  const aspect = natW / natH;
  const minDim = getMinImageBoxDimension(nativePageWidth, nativePageHeight);

  let width = Math.max(minDim, Math.min(nativePageWidth, Math.round(element.width)));
  let height = Math.max(minDim, Math.round(width / aspect));
  if (height > nativePageHeight) {
    height = nativePageHeight;
    width = Math.max(minDim, Math.round(height * aspect));
  }

  const clamped = clampImageBoxPosition(
    element.x,
    element.y,
    width,
    height,
    nativePageWidth,
    nativePageHeight
  );

  return {
    x: clamped.x,
    y: clamped.y,
    width,
    height,
  };
}

/**
 * Converts a display-space marquee rectangle inside the letterboxed viewport
 * into clamped native document pixel coordinates.
 */
export function convertScreenRectToNativeRect(
  startScreenX: number,
  startScreenY: number,
  endScreenX: number,
  endScreenY: number,
  layout: { offsetX: number; offsetY: number; dispW: number; dispH: number; scale: number },
  nativePageWidth: number,
  nativePageHeight: number
): {
  x: number;
  y: number;
  width: number;
  height: number;
  displayWidth: number;
  displayHeight: number;
} | null {
  if (layout.dispW <= 0 || layout.dispH <= 0 || layout.scale <= 0) {
    return null;
  }

  const minX = layout.offsetX;
  const maxX = layout.offsetX + layout.dispW;
  const minY = layout.offsetY;
  const maxY = layout.offsetY + layout.dispH;

  const clampedX1 = Math.max(minX, Math.min(maxX, startScreenX));
  const clampedY1 = Math.max(minY, Math.min(maxY, startScreenY));
  const clampedX2 = Math.max(minX, Math.min(maxX, endScreenX));
  const clampedY2 = Math.max(minY, Math.min(maxY, endScreenY));

  const leftDisp = Math.min(clampedX1, clampedX2);
  const rightDisp = Math.max(clampedX1, clampedX2);
  const topDisp = Math.min(clampedY1, clampedY2);
  const bottomDisp = Math.max(clampedY1, clampedY2);

  const displayWidth = rightDisp - leftDisp;
  const displayHeight = bottomDisp - topDisp;
  if (displayWidth < MIN_EXTRACT_DISPLAY_PX || displayHeight < MIN_EXTRACT_DISPLAY_PX) {
    return null;
  }

  const x = Math.max(
    0,
    Math.min(nativePageWidth - 1, Math.round((leftDisp - layout.offsetX) / layout.scale))
  );
  const y = Math.max(
    0,
    Math.min(nativePageHeight - 1, Math.round((topDisp - layout.offsetY) / layout.scale))
  );
  const rightNative = Math.max(
    x + 1,
    Math.min(nativePageWidth, Math.round((rightDisp - layout.offsetX) / layout.scale))
  );
  const bottomNative = Math.max(
    y + 1,
    Math.min(nativePageHeight, Math.round((bottomDisp - layout.offsetY) / layout.scale))
  );

  const width = rightNative - x;
  const height = bottomNative - y;
  if (width < MIN_EXTRACT_NATIVE_PX || height < MIN_EXTRACT_NATIVE_PX) {
    return null;
  }

  return {
    x,
    y,
    width,
    height,
    displayWidth,
    displayHeight,
  };
}

/**
 * Extracts a rectangular region strictly from the underlying source document image
 * (without annotations, watermarks, filters, or background removal) into an independent PNG Blob.
 */
export async function extractRegionFromSourceImage(
  sourceImage: CanvasImageSource & {
    naturalWidth?: number;
    naturalHeight?: number;
    width?: number;
    height?: number;
  },
  nativeRect: { x: number; y: number; width: number; height: number },
  nativePageWidth: number,
  nativePageHeight: number
): Promise<{
  blob: Blob;
  previewUrl: string;
  naturalWidth: number;
  naturalHeight: number;
}> {
  if (typeof document === "undefined") {
    throw new Error("Browser DOM Canvas API required to extract document region.");
  }

  const imgNatW = Math.max(
    1,
    sourceImage.naturalWidth || (sourceImage.width as number) || nativePageWidth
  );
  const imgNatH = Math.max(
    1,
    sourceImage.naturalHeight || (sourceImage.height as number) || nativePageHeight
  );

  const ratioX = imgNatW / Math.max(1, nativePageWidth);
  const ratioY = imgNatH / Math.max(1, nativePageHeight);

  const sx = Math.max(0, Math.min(imgNatW - 1, nativeRect.x * ratioX));
  const sy = Math.max(0, Math.min(imgNatH - 1, nativeRect.y * ratioY));
  const sw = Math.max(1, Math.min(imgNatW - sx, nativeRect.width * ratioX));
  const sh = Math.max(1, Math.min(imgNatH - sy, nativeRect.height * ratioY));

  const longEdge = Math.max(nativeRect.width, nativeRect.height);
  const outputScale =
    longEdge > MAX_EXTRACTED_LONG_EDGE_PX ? MAX_EXTRACTED_LONG_EDGE_PX / longEdge : 1;
  const outW = Math.max(1, Math.round(nativeRect.width * outputScale));
  const outH = Math.max(1, Math.round(nativeRect.height * outputScale));

  const canvas = document.createElement("canvas");
  canvas.width = outW;
  canvas.height = outH;

  try {
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Failed to acquire 2D context for region extraction.");
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(sourceImage, sx, sy, sw, sh, 0, 0, outW, outH);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => {
          if (result) {
            resolve(result);
          } else {
            reject(new Error("Failed to encode extracted region as PNG."));
          }
        },
        "image/png"
      );
    });

    const previewUrl = URL.createObjectURL(blob);
    return {
      blob,
      previewUrl,
      naturalWidth: outW,
      naturalHeight: outH,
    };
  } finally {
    releaseCanvasBuffer(canvas);
  }
}
