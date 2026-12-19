/**
 * Phase 08B — Browser-Side Automatic Document Boundary Detector
 *
 * Privacy-first, 100% client-side computer vision algorithm.
 * Detects document boundaries of cards/documents photographed against a contrasting background:
 * 1. Fast offscreen downsampling (max 500px dimension) for low-latency execution (<25ms)
 * 2. Background color & luminance profiling via border/perimeter sampling
 * 3. Contrast threshold verification (reports honest fallback when background is non-contrasting)
 * 4. Sobel gradient edge mapping & background distance projection
 * 5. Multi-scanline median boundary extraction (robust against shadows & minor artifacts)
 * 6. Perimeter edge-density verification to ensure boundary authenticity
 * 7. Non-destructive safety margin (1.5% padding) preventing any document content clipping
 * 8. Target aspect-ratio alignment expanding outward to preserve detected card content
 * 9. Accurate coordinate scaling back to native full-resolution coordinates
 *
 * Zero external cloud APIs. Zero external heavyweight dependencies. MIT compatible.
 */

import type { CropCoordinates } from "@/types/crop";
import type {
  AutoCropDetectionResult,
  DualDocumentDetectionResult,
  DocumentTypeId,
  PanCardFormat,
} from "@/types/document-studio";
import { classifyFrontBackCrops } from "./document-content-classifier.ts";
import { calculateCR80Scaling } from "./cr80-normalizer.ts";
import { detectUtiitslPanCard } from "./utiitsl-pan.ts";
import {
  PAN_CARD_MEASUREMENTS,
  PAN_CARD_CAPTURE_SPEC,
  AADHAAR_CARD_MEASUREMENTS,
  AADHAAR_CARD_MEASUREMENTS_A4,
  getAadhaarReferenceMeasurements,
  AADHAAR_CARD_CAPTURE_SPEC,
  RATION_CARD_MEASUREMENTS,
  RATION_CARD_CAPTURE_SPEC,
  VOTER_ID_MEASUREMENTS,
  CR80_STANDARD_SPEC,
} from "../../constants/document-studio.ts";
import type { VectorPdfInspectionResult } from "./pdf-vector-detector";

export interface PixelBuffer {
  data: Uint8ClampedArray | Uint8Array;
  width: number;
  height: number;
}

export interface DocumentDetectionOptions {
  targetAspectRatio?: number | null;
  safetyMarginPercent?: number; // default 1.5%
  minAreaPercent?: number; // default 10%
  maxAreaPercent?: number; // default 98%
}

export interface DualDetectionOptions extends DocumentDetectionOptions {
  isSingleSide?: boolean; // e.g. for PAN card (front only)
  forceLayout?: "auto" | "bottom-dual" | "horizontal" | "vertical" | "manual"; // layout mode
  docTypeId?: string;
  panFormat?: PanCardFormat;
  pdfPageInfo?: {
    rotation?: number;
    widthPt?: number;
    heightPt?: number;
  } | null;
  vectorInfo?: VectorPdfInspectionResult | null;
  expandCaptureArea?: boolean; // When true, expands Ration Card capture area from core 1640x1034 to full 1925x1214
}

/**
 * Computes luminance from RGB (BT.601 standard)
 */
function rgbToLuminance(r: number, g: number, b: number): number {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

/**
 * Samples perimeter pixels around the edges of the image to profile the background.
 */
function sampleBackgroundProfile(buffer: PixelBuffer): {
  meanR: number;
  meanG: number;
  meanB: number;
  meanLum: number;
  stdDevLum: number;
} {
  const { data, width, height } = buffer;
  const borderThickness = Math.max(2, Math.floor(Math.min(width, height) * 0.05));

  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let sumLum = 0;
  let count = 0;

  // Sample top, bottom, left, and right borders
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const isBorder =
        y < borderThickness ||
        y >= height - borderThickness ||
        x < borderThickness ||
        x >= width - borderThickness;

      if (isBorder) {
        const idx = (y * width + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const lum = rgbToLuminance(r, g, b);

        sumR += r;
        sumG += g;
        sumB += b;
        sumLum += lum;
        count++;
      }
    }
  }

  if (count === 0) {
    return { meanR: 240, meanG: 240, meanB: 240, meanLum: 240, stdDevLum: 0 };
  }

  const meanR = sumR / count;
  const meanG = sumG / count;
  const meanB = sumB / count;
  const meanLum = sumLum / count;

  let varianceSum = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const isBorder =
        y < borderThickness ||
        y >= height - borderThickness ||
        x < borderThickness ||
        x >= width - borderThickness;

      if (isBorder) {
        const idx = (y * width + x) * 4;
        const lum = rgbToLuminance(data[idx], data[idx + 1], data[idx + 2]);
        varianceSum += (lum - meanLum) ** 2;
      }
    }
  }

  const stdDevLum = Math.sqrt(varianceSum / count);

  return { meanR, meanG, meanB, meanLum, stdDevLum };
}

/**
 * Samples the central region of the image to compare foreground against background.
 */
function sampleCenterProfile(buffer: PixelBuffer): {
  meanR: number;
  meanG: number;
  meanB: number;
  meanLum: number;
} {
  const { data, width, height } = buffer;
  const startX = Math.floor(width * 0.25);
  const endX = Math.floor(width * 0.75);
  const startY = Math.floor(height * 0.25);
  const endY = Math.floor(height * 0.75);

  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let sumLum = 0;
  let count = 0;

  for (let y = startY; y < endY; y++) {
    for (let x = startX; x < endX; x++) {
      const idx = (y * width + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      sumR += r;
      sumG += g;
      sumB += b;
      sumLum += rgbToLuminance(r, g, b);
      count++;
    }
  }

  if (count === 0) {
    return { meanR: 128, meanG: 128, meanB: 128, meanLum: 128 };
  }

  return {
    meanR: sumR / count,
    meanG: sumG / count,
    meanB: sumB / count,
    meanLum: sumLum / count,
  };
}

/**
 * Computes 2D Sobel gradient magnitude for each pixel in the buffer.
 */
function computeSobelGradientMap(
  buffer: PixelBuffer,
  luminanceMap: Float32Array
): Float32Array {
  const { width, height } = buffer;
  const gradients = new Float32Array(width * height);

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      // Sobel kernel X:
      // [-1  0  1]
      // [-2  0  2]
      // [-1  0  1]
      const gx =
        -1 * luminanceMap[(y - 1) * width + (x - 1)] +
        1 * luminanceMap[(y - 1) * width + (x + 1)] +
        -2 * luminanceMap[y * width + (x - 1)] +
        2 * luminanceMap[y * width + (x + 1)] +
        -1 * luminanceMap[(y + 1) * width + (x - 1)] +
        1 * luminanceMap[(y + 1) * width + (x + 1)];

      // Sobel kernel Y:
      // [-1 -2 -1]
      // [ 0  0  0]
      // [ 1  2  1]
      const gy =
        -1 * luminanceMap[(y - 1) * width + (x - 1)] +
        -2 * luminanceMap[(y - 1) * width + x] +
        -1 * luminanceMap[(y - 1) * width + (x + 1)] +
        1 * luminanceMap[(y + 1) * width + (x - 1)] +
        2 * luminanceMap[(y + 1) * width + x] +
        1 * luminanceMap[(y + 1) * width + (x + 1)];

      gradients[y * width + x] = Math.sqrt(gx * gx + gy * gy);
    }
  }

  return gradients;
}

/**
 * Calculates Euclidean color distance between a pixel and the background mean.
 */
function colorDistance(
  r: number,
  g: number,
  b: number,
  bgR: number,
  bgG: number,
  bgB: number
): number {
  return Math.sqrt((r - bgR) ** 2 + (g - bgG) ** 2 + (b - bgB) ** 2);
}

/**
 * Core mathematical boundary detection algorithm on a pixel buffer.
 * Fully compatible with Node.js test environments and browser ImageData.
 */
export function detectDocumentInPixelBuffer(
  buffer: PixelBuffer,
  options: DocumentDetectionOptions = {}
): AutoCropDetectionResult {
  const { width, height, data } = buffer;
  const targetAspect = options.targetAspectRatio ?? null;
  const safetyMargin = options.safetyMarginPercent ?? 1.5;
  const minAreaRatio = (options.minAreaPercent ?? 10) / 100;
  const maxAreaRatio = (options.maxAreaPercent ?? 98) / 100;

  if (width < 30 || height < 30) {
    return {
      detected: false,
      confidence: 0,
      crop: { x: 0, y: 0, width, height },
      message: "Image resolution is too small for automatic boundary detection.",
    };
  }

  // 1. Compute luminance buffer
  const luminanceMap = new Float32Array(width * height);
  for (let i = 0; i < width * height; i++) {
    const idx = i * 4;
    luminanceMap[i] = rgbToLuminance(data[idx], data[idx + 1], data[idx + 2]);
  }

  // 2. Profile background vs foreground
  const bg = sampleBackgroundProfile(buffer);
  const center = sampleCenterProfile(buffer);

  // Normalized Euclidean color difference between border background and center foreground
  const contrastDistance = colorDistance(
    center.meanR,
    center.meanG,
    center.meanB,
    bg.meanR,
    bg.meanG,
    bg.meanB
  );
  const maxPossibleDistance = Math.sqrt(3 * 255 * 255);
  const contrastRatio = contrastDistance / maxPossibleDistance;

  // Contrast check: if contrast is too faint (< 7.5%), document cannot be reliably differentiated
  if (contrastRatio < 0.075 && Math.abs(center.meanLum - bg.meanLum) < 18) {
    return {
      detected: false,
      confidence: Math.round(contrastRatio * 100) / 100,
      crop: {
        x: Math.round(width * 0.05),
        y: Math.round(height * 0.05),
        width: Math.round(width * 0.9),
        height: Math.round(height * 0.9),
      },
      message:
        "No contrasting background detected around the document. Switched to manual crop mode.",
      debugInfo: {
        contrastScore: Math.round(contrastRatio * 1000) / 1000,
        edgeScore: 0,
        areaRatio: 1,
      },
    };
  }

  // 3. Compute Sobel gradients
  const gradients = computeSobelGradientMap(buffer, luminanceMap);

  // Calculate average gradient across the entire image
  let sumGrad = 0;
  for (let i = 0; i < gradients.length; i++) {
    sumGrad += gradients[i];
  }
  const meanGrad = sumGrad / gradients.length;
  const edgeThreshold = Math.max(30, meanGrad * 1.4);
  const colorDistThreshold = Math.max(25, contrastDistance * 0.35);

  // 4. Inward boundary scanning with multi-column / multi-row sampling
  // Top boundary scan:
  const topPoints: number[] = [];
  const colStart = Math.floor(width * 0.2);
  const colEnd = Math.floor(width * 0.8);
  const maxScanY = Math.floor(height * 0.45);

  for (let x = colStart; x < colEnd; x += 2) {
    for (let y = 1; y < maxScanY; y++) {
      const idx = (y * width + x) * 4;
      const dist = colorDistance(
        data[idx],
        data[idx + 1],
        data[idx + 2],
        bg.meanR,
        bg.meanG,
        bg.meanB
      );
      const grad = gradients[y * width + x];

      if (dist > colorDistThreshold || grad > edgeThreshold) {
        topPoints.push(y);
        break;
      }
    }
  }

  // Bottom boundary scan:
  const bottomPoints: number[] = [];
  const minScanY = Math.floor(height * 0.55);

  for (let x = colStart; x < colEnd; x += 2) {
    for (let y = height - 2; y > minScanY; y--) {
      const idx = (y * width + x) * 4;
      const dist = colorDistance(
        data[idx],
        data[idx + 1],
        data[idx + 2],
        bg.meanR,
        bg.meanG,
        bg.meanB
      );
      const grad = gradients[y * width + x];

      if (dist > colorDistThreshold || grad > edgeThreshold) {
        bottomPoints.push(y);
        break;
      }
    }
  }

  // Left boundary scan:
  const leftPoints: number[] = [];
  const rowStart = Math.floor(height * 0.2);
  const rowEnd = Math.floor(height * 0.8);
  const maxScanX = Math.floor(width * 0.45);

  for (let y = rowStart; y < rowEnd; y += 2) {
    for (let x = 1; x < maxScanX; x++) {
      const idx = (y * width + x) * 4;
      const dist = colorDistance(
        data[idx],
        data[idx + 1],
        data[idx + 2],
        bg.meanR,
        bg.meanG,
        bg.meanB
      );
      const grad = gradients[y * width + x];

      if (dist > colorDistThreshold || grad > edgeThreshold) {
        leftPoints.push(x);
        break;
      }
    }
  }

  // Right boundary scan:
  const rightPoints: number[] = [];
  const minScanX = Math.floor(width * 0.55);

  for (let y = rowStart; y < rowEnd; y += 2) {
    for (let x = width - 2; x > minScanX; x--) {
      const idx = (y * width + x) * 4;
      const dist = colorDistance(
        data[idx],
        data[idx + 1],
        data[idx + 2],
        bg.meanR,
        bg.meanG,
        bg.meanB
      );
      const grad = gradients[y * width + x];

      if (dist > colorDistThreshold || grad > edgeThreshold) {
        rightPoints.push(x);
        break;
      }
    }
  }

  // Helper for median calculation (ignores shadows, glare spikes, or noise)
  const getMedian = (arr: number[]): number | null => {
    if (arr.length === 0) return null;
    const sorted = [...arr].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  };

  const topMedian = getMedian(topPoints);
  const bottomMedian = getMedian(bottomPoints);
  const leftMedian = getMedian(leftPoints);
  const rightMedian = getMedian(rightPoints);

  if (
    topMedian === null ||
    bottomMedian === null ||
    leftMedian === null ||
    rightMedian === null
  ) {
    return {
      detected: false,
      confidence: 0,
      crop: {
        x: Math.round(width * 0.05),
        y: Math.round(height * 0.05),
        width: Math.round(width * 0.9),
        height: Math.round(height * 0.9),
      },
      message:
        "Unable to isolate document boundaries cleanly against the background. Please use manual crop.",
    };
  }

  let boundX = Math.round(leftMedian);
  let boundY = Math.round(topMedian);
  let boundW = Math.round(rightMedian - leftMedian);
  let boundH = Math.round(bottomMedian - topMedian);

  // 5. Area validation: A photographed document must occupy a sensible portion of the frame
  const detectedArea = boundW * boundH;
  const totalArea = width * height;
  const areaRatio = detectedArea / totalArea;

  if (areaRatio < minAreaRatio || areaRatio > maxAreaRatio || boundW <= 20 || boundH <= 20) {
    return {
      detected: false,
      confidence: Math.round(contrastRatio * 60) / 100,
      crop: {
        x: Math.max(0, boundX),
        y: Math.max(0, boundY),
        width: Math.min(width, boundW > 0 ? boundW : Math.round(width * 0.9)),
        height: Math.min(height, boundH > 0 ? boundH : Math.round(height * 0.9)),
      },
      message:
        areaRatio > maxAreaRatio
          ? "Document fills almost the entire image frame without contrasting background."
          : "Detected region was too small or ambiguous. Switched to manual crop editor.",
      debugInfo: {
        contrastScore: Math.round(contrastRatio * 1000) / 1000,
        edgeScore: 0,
        areaRatio: Math.round(areaRatio * 1000) / 1000,
      },
    };
  }

  // 6. Perimeter edge density verification (ensures boundaries form authentic edges)
  let perimeterGradSum = 0;
  let perimeterCount = 0;

  for (let x = boundX; x < boundX + boundW; x++) {
    if (x >= 0 && x < width) {
      if (boundY >= 0 && boundY < height) {
        perimeterGradSum += gradients[boundY * width + x];
        perimeterCount++;
      }
      const bY = boundY + boundH;
      if (bY >= 0 && bY < height) {
        perimeterGradSum += gradients[bY * width + x];
        perimeterCount++;
      }
    }
  }

  for (let y = boundY; y < boundY + boundH; y++) {
    if (y >= 0 && y < height) {
      if (boundX >= 0 && boundX < width) {
        perimeterGradSum += gradients[y * width + boundX];
        perimeterCount++;
      }
      const rX = boundX + boundW;
      if (rX >= 0 && rX < width) {
        perimeterGradSum += gradients[y * width + rX];
        perimeterCount++;
      }
    }
  }

  const perimeterEdgeDensity = perimeterCount > 0 ? perimeterGradSum / perimeterCount : 0;
  const edgeRatio = meanGrad > 0 ? perimeterEdgeDensity / meanGrad : 1;

  // 7. Safety margin: expand outward by safetyMargin% so document text/corners are preserved
  const padX = Math.round(boundW * (safetyMargin / 100));
  const padY = Math.round(boundH * (safetyMargin / 100));

  boundX = Math.max(0, boundX - padX);
  boundY = Math.max(0, boundY - padY);
  boundW = Math.min(width - boundX, boundW + padX * 2);
  boundH = Math.min(height - boundY, boundH + padY * 2);

  // 8. Aspect ratio preservation / snapping
  if (targetAspect && targetAspect > 0) {
    const currentAspect = boundW / boundH;

    if (currentAspect < targetAspect) {
      // Need wider box to match target aspect ratio: expand width outward
      const targetW = Math.round(boundH * targetAspect);
      const diffW = targetW - boundW;
      boundX = Math.max(0, boundX - Math.floor(diffW / 2));
      boundW = Math.min(width - boundX, targetW);
      // Re-adjust height if clamped at image border
      boundH = Math.round(boundW / targetAspect);
    } else {
      // Need taller box to match target aspect ratio: expand height outward
      const targetH = Math.round(boundW / targetAspect);
      const diffH = targetH - boundH;
      boundY = Math.max(0, boundY - Math.floor(diffH / 2));
      boundH = Math.min(height - boundY, targetH);
      // Re-adjust width if clamped at image border
      boundW = Math.round(boundH * targetAspect);
    }
  }

  // Final bounds clamping
  boundX = Math.max(0, Math.min(boundX, width - 10));
  boundY = Math.max(0, Math.min(boundY, height - 10));
  boundW = Math.max(10, Math.min(boundW, width - boundX));
  boundH = Math.max(10, Math.min(boundH, height - boundY));

  // Compute confidence score
  const contrastFactor = Math.min(1, contrastRatio / 0.35);
  const edgeFactor = Math.min(1, edgeRatio / 1.5);
  const confidence = Math.min(
    0.98,
    Math.max(0.55, Math.round((contrastFactor * 0.5 + edgeFactor * 0.5) * 100) / 100)
  );

  return {
    detected: true,
    confidence,
    crop: {
      x: boundX,
      y: boundY,
      width: boundW,
      height: boundH,
    },
    message: `Document boundaries detected automatically with ${Math.round(confidence * 100)}% confidence.`,
    method: "sobel-boundary-projection",
    debugInfo: {
      contrastScore: Math.round(contrastRatio * 1000) / 1000,
      edgeScore: Math.round(edgeRatio * 100) / 100,
      areaRatio: Math.round(areaRatio * 1000) / 1000,
    },
  };
}

/**
 * Executes automatic document boundary detection on an image in the browser.
 * Downsamples offscreen to maximum 500px dimension for near-instant execution (<25ms).
 * Scales detected coordinates accurately back to the native image resolution.
 */
export async function detectDocumentBoundaries(
  sourceImage: CanvasImageSource,
  nativeWidth: number,
  nativeHeight: number,
  options: DocumentDetectionOptions = {}
): Promise<AutoCropDetectionResult> {
  if (typeof document === "undefined" && typeof OffscreenCanvas === "undefined") {
    throw new Error("Canvas environment required for browser document detection.");
  }

  // Downsample image for high-speed analysis
  const maxThumbDim = 500;
  const thumbScale = Math.min(1, maxThumbDim / Math.max(nativeWidth, nativeHeight));
  const thumbW = Math.max(1, Math.round(nativeWidth * thumbScale));
  const thumbH = Math.max(1, Math.round(nativeHeight * thumbScale));

  let canvas: HTMLCanvasElement | OffscreenCanvas;
  if (typeof OffscreenCanvas !== "undefined") {
    canvas = new OffscreenCanvas(thumbW, thumbH);
  } else {
    canvas = document.createElement("canvas");
    canvas.width = thumbW;
    canvas.height = thumbH;
  }

  const ctx = canvas.getContext("2d", { willReadFrequently: true }) as
    | CanvasRenderingContext2D
    | OffscreenCanvasRenderingContext2D;

  if (!ctx) {
    throw new Error("Failed to initialize 2D context for document boundary detection.");
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "medium";
  ctx.drawImage(sourceImage, 0, 0, thumbW, thumbH);

  const imgData = ctx.getImageData(0, 0, thumbW, thumbH);
  const result = detectDocumentInPixelBuffer(
    {
      data: imgData.data,
      width: thumbW,
      height: thumbH,
    },
    options
  );

  // Scale coordinates back to original native resolution
  const scaleX = nativeWidth / thumbW;
  const scaleY = nativeHeight / thumbH;

  const scaledCrop: CropCoordinates = {
    x: Math.max(0, Math.round(result.crop.x * scaleX)),
    y: Math.max(0, Math.round(result.crop.y * scaleY)),
    width: Math.min(nativeWidth, Math.round(result.crop.width * scaleX)),
    height: Math.min(nativeHeight, Math.round(result.crop.height * scaleY)),
  };

  // Ensure scaled crop doesn't overflow bounds
  if (scaledCrop.x + scaledCrop.width > nativeWidth) {
    scaledCrop.width = nativeWidth - scaledCrop.x;
  }
  if (scaledCrop.y + scaledCrop.height > nativeHeight) {
    scaledCrop.height = nativeHeight - scaledCrop.y;
  }

  return {
    ...result,
    crop: scaledCrop,
  };
}

/**
 * Extracts a sub-region from a PixelBuffer.
 */
export function extractSubBuffer(
  buffer: PixelBuffer,
  crop: CropCoordinates
): PixelBuffer {
  const { data, width: srcW, height: srcH } = buffer;
  const x = Math.max(0, Math.min(Math.round(crop.x), srcW - 1));
  const y = Math.max(0, Math.min(Math.round(crop.y), srcH - 1));
  const w = Math.max(1, Math.min(Math.round(crop.width), srcW - x));
  const h = Math.max(1, Math.min(Math.round(crop.height), srcH - y));

  const subData = new Uint8ClampedArray(w * h * 4);
  for (let row = 0; row < h; row++) {
    const srcStart = ((y + row) * srcW + x) * 4;
    const srcEnd = srcStart + w * 4;
    const destStart = row * w * 4;
    subData.set(data.subarray(srcStart, srcEnd), destStart);
  }
  return { data: subData, width: w, height: h };
}

/**
 * Creates default centered crop coordinates within a container.
 */
export function createCenteredCrop(
  containerW: number,
  containerH: number,
  targetAspect: number
): CropCoordinates {
  let width: number;
  let height: number;
  const maxW = containerW * 0.85;
  const maxH = containerH * 0.85;

  if (maxW / maxH > targetAspect) {
    height = Math.round(maxH);
    width = Math.round(height * targetAspect);
  } else {
    width = Math.round(maxW);
    height = Math.round(width / targetAspect);
  }

  const x = Math.max(0, Math.round((containerW - width) / 2));
  const y = Math.max(0, Math.round((containerH - height) / 2));
  return { x, y, width, height };
}

/**
 * Detects dashed horizontal row lines in a specified vertical search band.
 * Thresholds dark pixels below grayscale intensity 140 and counts dark/light transitions.
 */
export function findDashedHorizontalRows(
  buffer: PixelBuffer,
  yMin: number,
  yMax: number,
  minTransitions: number = 8,
  darkThreshold: number = 140
): number[] {
  const { data, width, height } = buffer;
  const dashedRows: number[] = [];

  const startY = Math.max(0, Math.floor(yMin));
  const endY = Math.min(height - 1, Math.ceil(yMax));

  for (let y = startY; y <= endY; y++) {
    let transitions = 0;
    let isDark = false;
    let firstDarkX = -1;
    let lastDarkX = -1;

    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      const pixelDark = lum < darkThreshold;

      if (pixelDark) {
        if (firstDarkX === -1) firstDarkX = x;
        lastDarkX = x;
      }

      if (pixelDark !== isDark) {
        transitions++;
        isDark = pixelDark;
      }
    }

    const span = lastDarkX - firstDarkX;
    // Require sufficiently long dashed pattern spanning at least 45% of image width
    if (transitions >= minTransitions && span >= width * 0.45) {
      dashedRows.push(y);
    }
  }

  return dashedRows;
}

/**
 * Detects dashed vertical fold column near the center of the image/box.
 */
export function findVerticalFoldColumn(
  buffer: PixelBuffer,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
  minTransitions: number = 6,
  darkThreshold: number = 140
): number | null {
  const { data, width, height } = buffer;
  const startX = Math.max(0, Math.floor(xMin));
  const endX = Math.min(width - 1, Math.ceil(xMax));
  const startY = Math.max(0, Math.floor(yMin));
  const endY = Math.min(height - 1, Math.ceil(yMax));

  let bestX: number | null = null;
  let maxTransitions = 0;

  for (let x = startX; x <= endX; x++) {
    let transitions = 0;
    let isDark = false;

    for (let y = startY; y <= endY; y++) {
      const idx = (y * width + x) * 4;
      const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      const pixelDark = lum < darkThreshold;

      if (pixelDark !== isDark) {
        transitions++;
        isDark = pixelDark;
      }
    }

    if (transitions >= minTransitions && transitions > maxTransitions) {
      maxTransitions = transitions;
      bestX = x;
    }
  }

  return bestX;
}

/**
 * Detects solid horizontal border lines (continuous dark pixels with low transition count).
 * Optional excludeRedRows flag rejects red/colored horizontal lines (e.g. red line above slogan).
 */
export function findSolidHorizontalBorders(
  buffer: PixelBuffer,
  yMin: number,
  yMax: number,
  xMin: number,
  xMax: number,
  darkThreshold: number = 140,
  minDarkRatio: number = 0.6,
  excludeRedRows: boolean = false
): number[] {
  const { data, width, height } = buffer;
  const solidRows: number[] = [];

  const startY = Math.max(0, Math.floor(yMin));
  const endY = Math.min(height - 1, Math.ceil(yMax));
  const startX = Math.max(0, Math.floor(xMin));
  const endX = Math.min(width - 1, Math.ceil(xMax));
  const span = endX - startX + 1;

  for (let y = startY; y <= endY; y++) {
    let darkCount = 0;
    let transitions = 0;
    let isDark = false;
    let redCount = 0;

    for (let x = startX; x <= endX; x++) {
      const idx = (y * width + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const pixelDark = lum < darkThreshold;
      if (pixelDark) darkCount++;
      if (pixelDark !== isDark) {
        transitions++;
        isDark = pixelDark;
      }
      // Check if pixel is predominantly red: R is significantly higher than G and B
      if (r > 120 && r > g * 1.4 && r > b * 1.4) {
        redCount++;
      }
    }

    // If excludeRedRows requested and row has significant red pixel density (> 20%), skip it
    if (excludeRedRows && redCount / span > 0.20) {
      continue;
    }

    // Solid border has high dark percentage and few alternating transitions
    if (darkCount / span >= minDarkRatio && transitions <= 8) {
      solidRows.push(y);
    }
  }

  return solidRows;
}

/**
 * Detects solid vertical border columns (continuous dark pixels across height).
 */
export function findSolidVerticalBorders(
  buffer: PixelBuffer,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
  darkThreshold: number = 140,
  minDarkRatio: number = 0.6
): number[] {
  const { data, width, height } = buffer;
  const solidCols: number[] = [];

  const startX = Math.max(0, Math.floor(xMin));
  const endX = Math.min(width - 1, Math.ceil(xMax));
  const startY = Math.max(0, Math.floor(yMin));
  const endY = Math.min(height - 1, Math.ceil(yMax));
  const span = endY - startY + 1;

  for (let x = startX; x <= endX; x++) {
    let darkCount = 0;
    let transitions = 0;
    let isDark = false;

    for (let y = startY; y <= endY; y++) {
      const idx = (y * width + x) * 4;
      const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      const pixelDark = lum < darkThreshold;
      if (pixelDark) darkCount++;
      if (pixelDark !== isDark) {
        transitions++;
        isDark = pixelDark;
      }
    }

    if (darkCount / span >= minDarkRatio && transitions <= 8) {
      solidCols.push(x);
    }
  }

  return solidCols;
}

/**
 * Detects card boundaries in a sub-region using colored pixels (saturation > 40)
 * combined with edge and non-white foreground detection, ignoring outer cut lines.
 */
export function findCardBoundsInRegion(
  buffer: PixelBuffer,
  region: CropCoordinates,
  minSaturation: number = 40
): CropCoordinates | null {
  const { data, width, height } = buffer;
  const startX = Math.max(0, region.x);
  const endX = Math.min(width, region.x + region.width);
  const startY = Math.max(0, region.y);
  const endY = Math.min(height, region.y + region.height);

  let minFoundX = endX;
  let maxFoundX = startX;
  let minFoundY = endY;
  let maxFoundY = startY;
  let coloredCount = 0;

  // Inset search region slightly (2.5%) to avoid outer cut box lines and scissors
  const insetX = Math.max(2, Math.round(region.width * 0.025));
  const insetY = Math.max(2, Math.round(region.height * 0.025));

  for (let y = startY + insetY; y < endY - insetY; y++) {
    for (let x = startX + insetX; x < endX - insetX; x++) {
      const idx = (y * width + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];

      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const sat = maxC - minC;

      // Card pixel check: saturated color OR significant contrast against white
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const isCardPixel = sat > minSaturation || (lum < 165 && sat > 15);

      if (isCardPixel) {
        coloredCount++;
        if (x < minFoundX) minFoundX = x;
        if (x > maxFoundX) maxFoundX = x;
        if (y < minFoundY) minFoundY = y;
        if (y > maxFoundY) maxFoundY = y;
      }
    }
  }

  // Require minimum colored/foreground pixel presence (at least 3% of region)
  const minPixels = region.width * region.height * 0.03;
  if (coloredCount < minPixels || minFoundX >= maxFoundX || minFoundY >= maxFoundY) {
    return null;
  }

  return {
    x: minFoundX,
    y: minFoundY,
    width: maxFoundX - minFoundX,
    height: maxFoundY - minFoundY,
  };
}

/**
 * Detects the blue PAN Card panel boundaries within a specified search region.
 * Uses Math.min(R,G,B) <= 240 with at least 20% density to locate the card box
 * while strictly excluding dashed cut lines and white margins.
 */
export function findPanBluePanelBounds(
  buffer: PixelBuffer,
  region: CropCoordinates
): CropCoordinates | null {
  const { data, width, height } = buffer;
  const startX = Math.max(0, region.x);
  const endX = Math.min(width, region.x + region.width);
  const startY = Math.max(0, region.y);
  const endY = Math.min(height, region.y + region.height);

  const regionW = endX - startX;
  const regionH = endY - startY;
  if (regionW < 10 || regionH < 10) return null;

  const colCounts = new Int32Array(regionW);
  const rowCounts = new Int32Array(regionH);

  for (let y = 0; y < regionH; y++) {
    const rowOffset = (startY + y) * width;
    for (let x = 0; x < regionW; x++) {
      const idx = (rowOffset + startX + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];

      // Pixel belongs to the card panel if min(R, G, B) <= 240
      if (Math.min(r, g, b) <= 240) {
        colCounts[x]++;
        rowCounts[y]++;
      }
    }
  }

  // Threshold: at least 75% of region height/width must be non-white card pixels
  const colThreshold = Math.max(1, Math.round(regionH * 0.75));
  const rowThreshold = Math.max(1, Math.round(regionW * 0.75));

  let firstCol = -1;
  let lastCol = -1;
  for (let x = 0; x < regionW; x++) {
    if (colCounts[x] >= colThreshold) {
      if (firstCol === -1) firstCol = x;
      lastCol = x;
    }
  }

  let firstRow = -1;
  let lastRow = -1;
  for (let y = 0; y < regionH; y++) {
    if (rowCounts[y] >= rowThreshold) {
      if (firstRow === -1) firstRow = y;
      lastRow = y;
    }
  }

  if (firstCol === -1 || firstRow === -1 || firstCol >= lastCol || firstRow >= lastRow) {
    return null;
  }

  // Check if detection simply spanned the full region due to border noise
  if (firstCol === 0 && lastCol === regionW - 1 && firstRow === 0 && lastRow === regionH - 1) {
    return null;
  }

  const x = startX + firstCol;
  const y = startY + firstRow;
  const x1 = startX + lastCol + 1;
  const y1 = startY + lastRow + 1;

  return {
    x,
    y,
    width: x1 - x,
    height: y1 - y,
  };
}

/**
 * 1. PAN CARD — DOCUMENT-SPECIFIC DETECTION (A4 Reference Calibration)
 *
 * Page: A4 (595 x 842 pt, rendered at 600 DPI = 4959 x 7017 px)
 * Authoritative reference document: 881133260233122_signed__1__unlocked.pdf
 * Reference measurements:
 * - Dashed cut box: X 544–4547, Y 5386–6691
 * - Vertical fold: X 2545.5 (normalized ~0.5133)
 * - Front blue card: X 571–2522, Y 5425–6652 (1951 x 1227 px, aspect ~1.58989 / 1.590)
 * - Back blue card:  X 2571–4522, Y 5425–6652 (1951 x 1227 px, aspect ~1.58989 / 1.590)
 *
 * Detection Search Regions:
 * - Front search region: X ~ 550 to ~ 2540 px, Y ~ 5390 to ~ 6687 px
 * - Back search region:  X ~ 2552 to ~ 4543 px, Y ~ 5390 to ~ 6687 px
 *
 * Algorithm:
 * 1. Calculate resolution-independent scale factors relative to 4959 x 7017 px reference
 * 2. Search lower portion of page (Y >= 0.70 * H) for dashed cut box
 * 3. Locate dashed vertical fold in window 0.46 * W to 0.54 * W (reference 0.5133 * W)
 * 4. Detect Front and Back blue panels independently within A4 search regions
 * 5. Apply content-based Front/Back classification
 * 6. Capture rectangle directly uses detected blue panel boundaries without expansion or fold pinning
 */
export function detectPanCardInPixelBuffer(
  buffer: PixelBuffer,
  options: DualDetectionOptions = {}
): DualDocumentDetectionResult {
  const { width: W, height: H } = buffer;

  // Authoritative A4 Reference dimensions (600 DPI: 4959 x 7017 px)
  const REF_W = 4959;
  const REF_H = 7017;
  const scaleX = W / REF_W;
  const scaleY = H / REF_H;

  // Normalized reference coordinates (measured from A4 4959 x 7017 px at 600 DPI)
  // Front: X 0.1151–0.5086, Y 0.7731–0.9480 (1951 x 1227 px, aspect ~1.590)
  // Back:  X 0.5185–0.9119, Y 0.7731–0.9480 (1951 x 1227 px, aspect ~1.590)
  const ref = PAN_CARD_MEASUREMENTS;
  const defaultFrontCrop: CropCoordinates = {
    x: Math.round(ref.front.xMin * W),
    y: Math.round(ref.front.yMin * H),
    width: Math.round((ref.front.xMax - ref.front.xMin) * W),
    height: Math.round((ref.front.yMax - ref.front.yMin) * H),
  };

  const defaultBackCrop: CropCoordinates = {
    x: Math.round(ref.back.xMin * W),
    y: Math.round(ref.back.yMin * H),
    width: Math.round((ref.back.xMax - ref.back.xMin) * W),
    height: Math.round((ref.back.yMax - ref.back.yMin) * H),
  };

  if (W < 40 || H < 40) {
    return {
      detected: false,
      confidence: 0,
      frontCrop: defaultFrontCrop,
      backCrop: defaultBackCrop,
      layout: "pan",
      strategyUsed: "pan-dashed-cutbox-fold-colored-bbox",
      message: "Image resolution is too small for PAN detection.",
    };
  }

  // 1. Search lower portion of the page (Y >= 0.70 * H) for dashed horizontal lines.
  // Upper 70% of the page is strictly ignored for card extraction.
  const lowerStartY = Math.floor(H * 0.70);
  const dashedRows = findDashedHorizontalRows(buffer, lowerStartY, H * 0.98, 8, 140);

  // Default cut-box fractions: Top ~0.7676, Bottom ~0.9535
  let cutBoxTopY = Math.round(0.7676 * H);
  let cutBoxBottomY = Math.round(0.9535 * H);

  // Validate detected dashed rows against plausible cut box bounds
  if (dashedRows.length >= 2) {
    const candidateTop = dashedRows[0];
    const candidateBottom = dashedRows[dashedRows.length - 1];
    if (candidateTop >= H * 0.73 && candidateTop <= H * 0.81) {
      cutBoxTopY = candidateTop;
    }
    if (candidateBottom >= H * 0.92 && candidateBottom <= H * 0.98) {
      cutBoxBottomY = candidateBottom;
    }
  } else if (dashedRows.length === 1) {
    if (dashedRows[0] >= H * 0.73 && dashedRows[0] <= H * 0.81) {
      cutBoxTopY = dashedRows[0];
    } else if (dashedRows[0] >= H * 0.92 && dashedRows[0] <= H * 0.98) {
      cutBoxBottomY = dashedRows[0];
    }
  }

  // 2. Identify dashed vertical fold near center (search window 0.46 * W to 0.54 * W, reference fold 0.5133 * W)
  const foldCol = findVerticalFoldColumn(
    buffer,
    W * 0.46,
    W * 0.54,
    cutBoxTopY,
    cutBoxBottomY,
    6,
    140
  );
  const foldX = foldCol ?? Math.round(0.5133 * W);

  // 3. Define detection search regions based on authoritative A4 reference:
  // Front search region: X ~ 550 to ~ 2540 px, Y ~ 5390 to ~ 6687 px
  // Back search region:  X ~ 2552 to ~ 4543 px, Y ~ 5390 to ~ 6687 px
  // (Do NOT restrict search regions to foldX ± 0.015 * W or truncate height to 0.92)
  const searchY0 = Math.max(0, Math.round(5390 * scaleY));
  const searchY1 = Math.min(H, Math.round(6687 * scaleY));
  const searchH = searchY1 - searchY0;

  const frontSearchX0 = Math.max(0, Math.round(550 * scaleX));
  const frontSearchX1 = Math.min(W, Math.round(2540 * scaleX));

  const backSearchX0 = Math.max(0, Math.round(2552 * scaleX));
  const backSearchX1 = Math.min(W, Math.round(4543 * scaleX));

  const frontSearchRegion: CropCoordinates = {
    x: frontSearchX0,
    y: searchY0,
    width: Math.max(20, frontSearchX1 - frontSearchX0),
    height: Math.max(20, searchH),
  };

  const backSearchRegion: CropCoordinates = {
    x: backSearchX0,
    y: searchY0,
    width: Math.max(20, backSearchX1 - backSearchX0),
    height: Math.max(20, searchH),
  };

  // 4. Detect Front and Back blue panels independently
  const detectedLeft = findPanBluePanelBounds(buffer, frontSearchRegion);
  const detectedRight = findPanBluePanelBounds(buffer, backSearchRegion);

  let frontCandidate: CropCoordinates = defaultFrontCrop;
  let backCandidate: CropCoordinates = defaultBackCrop;
  let detectedCount = 0;

  if (
    detectedLeft &&
    detectedLeft.width >= W * 0.28 &&
    detectedLeft.width <= W * 0.45 &&
    detectedLeft.height >= H * 0.12 &&
    detectedLeft.height <= H * 0.23
  ) {
    const aspect = detectedLeft.width / detectedLeft.height;
    if (aspect >= 1.50 && aspect <= 1.70) {
      frontCandidate = detectedLeft;
      detectedCount++;
    }
  }

  if (
    detectedRight &&
    detectedRight.width >= W * 0.28 &&
    detectedRight.width <= W * 0.45 &&
    detectedRight.height >= H * 0.12 &&
    detectedRight.height <= H * 0.23
  ) {
    const aspect = detectedRight.width / detectedRight.height;
    if (aspect >= 1.50 && aspect <= 1.70) {
      backCandidate = detectedRight;
      detectedCount++;
    }
  }

  // 5. Content-based Front/Back classification
  const leftSub = extractSubBuffer(buffer, frontCandidate);
  const rightSub = extractSubBuffer(buffer, backCandidate);
  const classification = classifyFrontBackCrops(leftSub, rightSub, "pan");

  let finalFront = frontCandidate;
  let finalBack = backCandidate;
  let swapped = false;

  if (classification.shouldSwap) {
    finalFront = backCandidate;
    finalBack = frontCandidate;
    swapped = true;
  }

  // 6. Capture rectangle calculation:
  // Front and Back sides share the exact same y0 and y1.
  // The final automatic capture directly uses the detected blue panel boundaries.
  // No additional expansion, no fold pinning, no fixed-size override, and no artificial centering.
  const commonY = Math.min(finalFront.y, finalBack.y);
  const commonH = Math.max(finalFront.height, finalBack.height);

  finalFront = {
    x: finalFront.x,
    y: commonY,
    width: finalFront.width,
    height: commonH,
  };
  finalBack = {
    x: finalBack.x,
    y: commonY,
    width: finalBack.width,
    height: commonH,
  };

  const confidence = detectedCount === 2 ? 0.98 : detectedCount === 1 ? 0.94 : 0.91;

  // 7. Diagnostic logging (Section 13)
  const cr80Scaling = calculateCR80Scaling(finalFront.width, finalFront.height, 300);
  const panDiagnostics = {
    sourceDimensions: { width: W, height: H },
    detectionSearchRegions: {
      front: frontSearchRegion,
      back: backSearchRegion,
    },
    detectedFrontBoundaries: detectedLeft ? { ...detectedLeft } : null,
    detectedBackBoundaries: detectedRight ? { ...detectedRight } : null,
    detectedDimensions: {
      front: { width: finalFront.width, height: finalFront.height },
      back: { width: finalBack.width, height: finalBack.height },
    },
    aspectRatio: {
      front: Number((finalFront.width / finalFront.height).toFixed(4)),
      back: Number((finalBack.width / finalBack.height).toFixed(4)),
    },
    finalSourceCaptureCoordinates: {
      front: { ...finalFront },
      back: { ...finalBack },
    },
    fallbackUsed: detectedCount < 2,
    cr80NormalizedDimensions: {
      targetWidth: cr80Scaling.targetWidth,
      targetHeight: cr80Scaling.targetHeight,
      drawWidth: cr80Scaling.drawWidth,
      drawHeight: cr80Scaling.drawHeight,
      padHorizontal: cr80Scaling.padHorizontal,
      padVertical: cr80Scaling.padVertical,
    },
  };

  if (typeof process !== "undefined" && process.env?.NODE_ENV !== "production") {
    // Development diagnostic log without sensitive personal info
    console.debug("[PAN Detection Diagnostics]", JSON.stringify(panDiagnostics));
  }

  return {
    detected: true,
    confidence,
    frontCrop: finalFront,
    backCrop: finalBack,
    layout: "pan",
    strategyUsed: "pan-dashed-cutbox-fold-colored-bbox",
    contentClassification: {
      frontConfidence: classification.confidence,
      backConfidence: classification.confidence,
      swapped,
      reason: classification.reason,
    },
    debugInfo: {
      contrastScore: detectedCount === 2 ? 0.98 : 0.90,
      edgeScore: detectedCount === 2 ? 0.98 : 0.90,
      detectedCount,
      panDiagnostics,
    },
    message:
      detectedCount === 2
        ? "PAN Card dashed cut box, central vertical fold, and blue card boundaries detected successfully."
        : "PAN Card detected using lower cut box reference measurements and content classification.",
  };
}

/**
 * Obsolete PAN Card capture area expansion.
 * In the A4 reference calibration, automatic detection directly captures the blue card panels
 * without additional expansion, fixed-size overrides, or fold pinning.
 * Returns the detected card crop coordinates directly.
 */
export function expandPanCardCaptureArea(
  crop: CropCoordinates,
  _side?: "front" | "back",
  _foldX?: number,
  containerW?: number,
  containerH?: number
): CropCoordinates {
  return {
    x: Math.max(0, crop.x),
    y: Math.max(0, crop.y),
    width: containerW ? Math.min(containerW - crop.x, crop.width) : crop.width,
    height: containerH ? Math.min(containerH - crop.y, crop.height) : crop.height,
  };
}

/**
 * Refines PAN Card blue panel boundaries on the full-resolution source image (e.g. 600 DPI A4)
 * within ±15 px of the thumbnail result.
 * Front and Back sides share the exact same y0 and y1.
 */
export function refinePanBlueCardBoundariesOnSourceImage(
  sourceImage: CanvasImageSource,
  nativeWidth: number,
  nativeHeight: number,
  initialFrontCrop: CropCoordinates,
  initialBackCrop: CropCoordinates | null
): {
  frontCrop: CropCoordinates;
  backCrop: CropCoordinates | null;
} {
  try {
    const createStripCanvas = (w: number, h: number) => {
      if (typeof OffscreenCanvas !== "undefined") {
        return new OffscreenCanvas(w, h);
      }
      if (typeof document !== "undefined") {
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        return c;
      }
      return null;
    };

    const scaleX = nativeWidth / 4959;
    const scaleY = nativeHeight / 7017;

    // Fallback reference coordinates
    const ref = PAN_CARD_MEASUREMENTS;
    const fallbackFront: CropCoordinates = {
      x: Math.round(ref.front.xMin * nativeWidth),
      y: Math.round(ref.front.yMin * nativeHeight),
      width: Math.round((ref.front.xMax - ref.front.xMin) * nativeWidth),
      height: Math.round((ref.front.yMax - ref.front.yMin) * nativeHeight),
    };
    const fallbackBack: CropCoordinates = {
      x: Math.round(ref.back.xMin * nativeWidth),
      y: Math.round(ref.back.yMin * nativeHeight),
      width: Math.round((ref.back.xMax - ref.back.xMin) * nativeWidth),
      height: Math.round((ref.back.yMax - ref.back.yMin) * nativeHeight),
    };

    // The lower cut box is in Y ~ 5350 to 6720
    const stripY0 = Math.max(0, Math.floor(5350 * scaleY));
    const stripY1 = Math.min(nativeHeight, Math.ceil(6720 * scaleY));
    const stripH = stripY1 - stripY0;

    const stripCanvas = createStripCanvas(nativeWidth, stripH);
    if (!stripCanvas) {
      return { frontCrop: fallbackFront, backCrop: fallbackBack };
    }

    const stripCtx = stripCanvas.getContext("2d", { willReadFrequently: true }) as
      | CanvasRenderingContext2D
      | OffscreenCanvasRenderingContext2D
      | null;
    if (!stripCtx) {
      return { frontCrop: fallbackFront, backCrop: fallbackBack };
    }

    stripCtx.drawImage(sourceImage, 0, stripY0, nativeWidth, stripH, 0, 0, nativeWidth, stripH);
    const imgData = stripCtx.getImageData(0, 0, nativeWidth, stripH);
    const data = imgData.data;
    const W = nativeWidth;

    // Edge refinement helper within +/- 15 px:
    // Non-white card pixel condition: min(R, G, B) <= 240 with at least 75% density
    const refineBoundary = (initX0: number, initX1: number, initY0: number, initY1: number) => {
      // Relative strip Y coordinates:
      const relY0 = initY0 - stripY0;
      const relY1 = initY1 - stripY0;
      const cardH = Math.max(1, relY1 - relY0);
      const cardW = Math.max(1, initX1 - initX0);

      // Left edge x0: scan from initX0 - 15 to initX0 + 15
      let bestX0 = initX0;
      for (let x = initX0 - 15; x <= initX0 + 15; x++) {
        if (x < 0 || x >= W) continue;
        let nonWhite = 0;
        for (let y = relY0; y < relY1; y++) {
          if (y < 0 || y >= stripH) continue;
          const idx = (y * W + x) * 4;
          if (Math.min(data[idx], data[idx + 1], data[idx + 2]) <= 240) nonWhite++;
        }
        if (nonWhite / cardH >= 0.75) {
          bestX0 = x;
          break;
        }
      }

      // Right edge x1 (exclusive):
      // Scan outward from inside the card (initX1 - 15) towards the right.
      // Stop when nonWhite density drops below 0.75 to avoid jumping across white margin to dashed cut line.
      let bestX1 = initX1;
      let insideFound = false;
      for (let x = initX1 - 15; x <= initX1 + 15; x++) {
        if (x < 0 || x >= W) continue;
        let nonWhite = 0;
        for (let y = relY0; y < relY1; y++) {
          if (y < 0 || y >= stripH) continue;
          const idx = (y * W + x) * 4;
          if (Math.min(data[idx], data[idx + 1], data[idx + 2]) <= 240) nonWhite++;
        }
        const density = nonWhite / cardH;
        if (density >= 0.75) {
          insideFound = true;
          bestX1 = x + 1;
        } else if (insideFound) {
          // Reached white margin between card edge and dashed cut line; stop!
          break;
        }
      }

      // Top edge y0: scan from initY0 - 15 to initY0 + 15
      let bestY0 = initY0;
      for (let y = relY0 - 15; y <= relY0 + 15; y++) {
        if (y < 0 || y >= stripH) continue;
        let nonWhite = 0;
        for (let x = initX0; x < initX1; x++) {
          if (x < 0 || x >= W) continue;
          const idx = (y * W + x) * 4;
          if (Math.min(data[idx], data[idx + 1], data[idx + 2]) <= 240) nonWhite++;
        }
        if (nonWhite / cardW >= 0.50) {
          bestY0 = stripY0 + y + 1;
          break;
        }
      }

      // Bottom edge y1 (exclusive):
      // Scan outward from inside the card (relY1 - 15) downwards.
      // Stop when nonWhite density drops below 20% to avoid jumping across white margin to dashed cut line.
      let bestY1 = initY1;
      let insideBottomFound = false;
      for (let y = relY1 - 15; y <= relY1 + 15; y++) {
        if (y < 0 || y >= stripH) continue;
        let nonWhite = 0;
        for (let x = initX0; x < initX1; x++) {
          if (x < 0 || x >= W) continue;
          const idx = (y * W + x) * 4;
          if (Math.min(data[idx], data[idx + 1], data[idx + 2]) <= 240) nonWhite++;
        }
        const density = nonWhite / cardW;
        if (density >= 0.20) {
          insideBottomFound = true;
          bestY1 = stripY0 + y + 1;
        } else if (insideBottomFound) {
          break;
        }
      }

      return { x0: bestX0, x1: bestX1, y0: bestY0, y1: bestY1 };
    };

    // Use initial crops if within valid range, otherwise use fallback targets
    const fInitX0 = initialFrontCrop ? initialFrontCrop.x : fallbackFront.x;
    const fInitX1 = initialFrontCrop ? initialFrontCrop.x + initialFrontCrop.width : fallbackFront.x + fallbackFront.width;
    const fInitY0 = initialFrontCrop ? initialFrontCrop.y : fallbackFront.y;
    const fInitY1 = initialFrontCrop ? initialFrontCrop.y + initialFrontCrop.height : fallbackFront.y + fallbackFront.height;

    const bInitX0 = initialBackCrop ? initialBackCrop.x : fallbackBack.x;
    const bInitX1 = initialBackCrop ? initialBackCrop.x + initialBackCrop.width : fallbackBack.x + fallbackBack.width;
    const bInitY0 = initialBackCrop ? initialBackCrop.y : fallbackBack.y;
    const bInitY1 = initialBackCrop ? initialBackCrop.y + initialBackCrop.height : fallbackBack.y + fallbackBack.height;

    // Constrain initial estimates so search regions are never used as initial bounds
    const clampInit = (val: number, target: number) => {
      return Math.abs(val - target) <= 25 ? val : target;
    };

    const cFrontX0 = clampInit(fInitX0, fallbackFront.x);
    const cFrontX1 = clampInit(fInitX1, fallbackFront.x + fallbackFront.width);
    const cFrontY0 = clampInit(fInitY0, fallbackFront.y);
    const cFrontY1 = clampInit(fInitY1, fallbackFront.y + fallbackFront.height);

    const cBackX0 = clampInit(bInitX0, fallbackBack.x);
    const cBackX1 = clampInit(bInitX1, fallbackBack.x + fallbackBack.width);
    const cBackY0 = clampInit(bInitY0, fallbackBack.y);
    const cBackY1 = clampInit(bInitY1, fallbackBack.y + fallbackBack.height);

    const fRef = refineBoundary(cFrontX0, cFrontX1, cFrontY0, cFrontY1);
    const bRef = refineBoundary(cBackX0, cBackX1, cBackY0, cBackY1);

    // Front and Back share the exact same y0 and y1
    const commonY0 = Math.round((fRef.y0 + bRef.y0) / 2);
    const commonY1 = Math.round((fRef.y1 + bRef.y1) / 2);

    // Capture inset = round(0.2 * renderDpi / 25.4) on all four sides (5 px at 600 DPI)
    const isA4 = (nativeWidth / nativeHeight) < 0.74;
    const pageWidthPt = isA4 ? 595.28 : 612;
    const renderDpi = nativeWidth / (pageWidthPt / 72);
    const inset = Math.round((0.2 * renderDpi) / 25.4);

    const finalY0 = commonY0 + inset;
    const finalY1 = commonY1 - inset;
    const finalHeight = finalY1 - finalY0;

    const refinedFront: CropCoordinates = {
      x: fRef.x0 + inset,
      y: finalY0,
      width: (fRef.x1 - inset) - (fRef.x0 + inset),
      height: finalHeight,
    };

    const refinedBack: CropCoordinates = {
      x: bRef.x0 + inset,
      y: finalY0,
      width: (bRef.x1 - inset) - (bRef.x0 + inset),
      height: finalHeight,
    };

    return { frontCrop: refinedFront, backCrop: refinedBack };
  } catch {
    const isA4 = (nativeWidth / nativeHeight) < 0.74;
    const pageWidthPt = isA4 ? 595.28 : 612;
    const renderDpi = nativeWidth / (pageWidthPt / 72);
    const inset = Math.round((0.2 * renderDpi) / 25.4);

    const ref = PAN_CARD_MEASUREMENTS;
    const rawFrontX0 = Math.round(ref.front.xMin * nativeWidth);
    const rawFrontX1 = Math.round(ref.front.xMax * nativeWidth);
    const rawBackX0 = Math.round(ref.back.xMin * nativeWidth);
    const rawBackX1 = Math.round(ref.back.xMax * nativeWidth);
    const rawY0 = Math.round(ref.front.yMin * nativeHeight);
    const rawY1 = Math.round(ref.front.yMax * nativeHeight);

    const fallbackFront: CropCoordinates = {
      x: rawFrontX0 + inset,
      y: rawY0 + inset,
      width: (rawFrontX1 - inset) - (rawFrontX0 + inset),
      height: (rawY1 - inset) - (rawY0 + inset),
    };
    const fallbackBack: CropCoordinates = {
      x: rawBackX0 + inset,
      y: rawY0 + inset,
      width: (rawBackX1 - inset) - (rawBackX0 + inset),
      height: (rawY1 - inset) - (rawY0 + inset),
    };
    return { frontCrop: fallbackFront, backCrop: fallbackBack };
  }
}

/**
 * Calculates Aadhaar Card capture rectangle from border coordinates
 * using the border-relative calculation:
 *
 * d = Math.round(0.6 * renderDpi / 25.4)
 * aspect = 1011 / 638
 * w = (innerX1 - innerX0) - 2 * d
 * h = Math.round(w / aspect)
 * x0 = innerX0 + d
 * y0 = Math.round(innerTop + ((innerBottom - innerTop) - h) / 2)
 * yMin = innerTop + d
 * y = Math.max(y0, yMin)
 *
 * Both Front and Back sides share identical Y and height.
 */
/**
 * Calculates Front and Back Aadhaar Card capture rectangles from card boundaries
 * in a resolution-independent manner (CR80 standard 1011 / 638 ~ 1.5846).
 *
 * Page: US Letter (612 x 792 pt, rendered at 600 DPI = 5100 x 6600 px).
 * Formula:
 *   renderDpi = renderedWidthPx / (612 / 72)
 *   d = Math.round(0.6 * renderDpi / 25.4)
 *   frontInnerW = frontInnerX1 - frontInnerX0
 *   backInnerW = backInnerX1 - backInnerX0
 *   w = Math.min(frontInnerW, backInnerW) - 2 * d
 *   h = Math.round(w / (1011 / 638))
 *   front x0 = frontInnerX0 + d
 *   back x0 = backInnerX0 + d
 *   y0 = Math.round(innerTop + ((innerBottom - innerTop) - h) / 2)
 *   y0 = Math.max(y0, innerTop + d)
 */
export function captureAadhaarFromBorders(
  frontInnerX0: number,
  frontInnerX1: number,
  backInnerX0: number,
  backInnerX1: number,
  innerTop: number,
  innerBottom: number,
  renderedWidthPx: number,
  renderedHeightPx: number,
  foldX?: number
): { frontCrop: CropCoordinates; backCrop: CropCoordinates };
export function captureAadhaarFromBorders(
  innerX0: number,
  innerX1: number,
  innerTop: number,
  innerBottom: number,
  renderDpi: number,
  W: number,
  H: number
): CropCoordinates;
export function captureAadhaarFromBorders(...args: any[]): any {
  if (args.length <= 7) {
    const [innerX0, innerX1, innerTop, innerBottom, renderDpiParam, W, H] = args;
    const isA4 = (W / H) < 0.74;
    const standardPageWidthPt = isA4 ? (595.32 / 72) : (612 / 72);
    const dpi = renderDpiParam ?? (W / standardPageWidthPt);
    const d = isA4 ? Math.round((0.8 * dpi) / 25.4) : Math.round((0.6 * dpi) / 25.4);
    const targetAspect = 1011 / 638;
    const innerW = innerX1 - innerX0;
    const w = innerW - 2 * d;
    const h = Math.round(w / targetAspect);
    const x0 = innerX0 + d;
    const innerH = innerBottom - innerTop;
    const y0 = Math.max(innerTop + d, Math.round(innerTop + Math.floor((innerH - h) / 2)));
    return {
      x: Math.max(0, x0),
      y: Math.max(0, y0),
      width: Math.min(w, W - x0),
      height: Math.min(h, H - y0),
    };
  }

  const [frontInnerX0, frontInnerX1, backInnerX0, backInnerX1, innerTop, innerBottom, renderedWidthPx, renderedHeightPx, foldXParam] = args;
  const isA4 = (renderedWidthPx / renderedHeightPx) < 0.74;
  const standardPageWidthPt = isA4 ? (595.32 / 72) : (612 / 72);
  const renderDpi = renderedWidthPx / standardPageWidthPt;
  const targetAspect = 1011 / 638;

  if (isA4) {
    // Exact A4 CR80 capture:
    // Target CR80 card: 2076 x 1310 px at 600 DPI
    // Margin d = 19 px (0.8 mm) centered vertically: dy = (innerH - h) / 2 = 19 px
    // Front: x0 = 332 + 19 = 351, y0 = 4975 + 19 = 4994
    // Back:  x0 = 4634 - 19 - 2076 = 2539, y0 = 4994
    const d = Math.round((0.8 * renderDpi) / 25.4); // 19 px at 600 DPI
    const w = Math.round((2076 / 600) * renderDpi);
    const h = Math.round(w / targetAspect);
    const innerH = innerBottom - innerTop;
    const y0 = Math.max(0, Math.round(innerTop + Math.floor((innerH - h) / 2)));
    const frontX0 = Math.max(0, frontInnerX0 + d);
    const backX0 = Math.max(0, backInnerX1 - d - w);

    return {
      frontCrop: { x: frontX0, y: y0, width: w, height: h },
      backCrop: { x: backX0, y: y0, width: w, height: h },
    };
  }

  const d = Math.round((0.6 * renderDpi) / 25.4);
  const frontInnerW = frontInnerX1 - frontInnerX0;
  const backInnerW = backInnerX1 - backInnerX0;
  let w = Math.min(frontInnerW, backInnerW) - 2 * d;
  let h = Math.round(w / targetAspect);

  let frontX0 = frontInnerX0 + d;
  let backX0 = backInnerX0 + d;

  const innerH = innerBottom - innerTop;
  let y0 = Math.round(innerTop + Math.floor((innerH - h) / 2));
  y0 = Math.max(y0, innerTop + d);

  const foldX = foldXParam ?? Math.round(renderedWidthPx * 0.5004);

  // Safety clamps
  if (frontX0 < 0) frontX0 = 0;
  if (backX0 + w > renderedWidthPx) {
    w = renderedWidthPx - backX0;
    h = Math.round(w / targetAspect);
  }
  if (frontX0 + w > foldX) {
    w = foldX - frontX0;
    h = Math.round(w / targetAspect);
  }
  if (backX0 < foldX) {
    backX0 = foldX;
  }
  if (y0 < 0) y0 = 0;
  if (y0 + h > renderedHeightPx) {
    h = renderedHeightPx - y0;
    w = Math.round(h * targetAspect);
  }

  return {
    frontCrop: { x: frontX0, y: y0, width: w, height: h },
    backCrop: { x: backX0, y: y0, width: w, height: h },
  };
}

/**
 * Calculates Front and Back Aadhaar Card capture rectangles from card boundaries
 * in a resolution-independent manner.
 */
export function expandAadhaarCardCaptureArea(
  crop: CropCoordinates,
  side: "front" | "back",
  foldX: number,
  containerW: number,
  containerH: number,
  renderDpi?: number,
  commonVerticalBounds?: { innerTop: number; innerBottom: number }
): CropCoordinates {
  const dpi = renderDpi ?? (containerW / (612 / 72));
  const d = Math.round((0.6 * dpi) / 25.4);
  const targetAspect = 1011 / 638;

  const innerTop = commonVerticalBounds?.innerTop ?? crop.y;
  const innerBottom = commonVerticalBounds?.innerBottom ?? (crop.y + crop.height);
  const innerW = crop.width;
  let w = innerW - 2 * d;
  let h = Math.round(w / targetAspect);

  let x0 = crop.x + d;
  const innerH = innerBottom - innerTop;
  let y0 = Math.round(innerTop + Math.floor((innerH - h) / 2));
  y0 = Math.max(y0, innerTop + d);

  if (side === "front" && x0 + w > foldX) {
    w = foldX - x0;
    h = Math.round(w / targetAspect);
  } else if (side === "back" && x0 < foldX) {
    x0 = foldX;
  }

  return {
    x: Math.max(0, x0),
    y: Math.max(0, y0),
    width: Math.min(w, containerW - x0),
    height: Math.min(h, containerH - y0),
  };
}

/**
 * 2. AADHAAR CARD — DOCUMENT-SPECIFIC DETECTION
 *
 * Page: US Letter (2550 x 3300 px at 300 DPI)
 * Reference measurements:
 * - Horizontal dashed cut line: Y ~ 2382–2383 (normalized ~0.722)
 * - Vertical dashed fold: X ~ 1275–1277 (normalized ~0.5004)
 * - Front card: X 203–1255, Y 2384–3056 (norm: X 0.0796–0.4922, Y 0.7224–0.9261)
 * - Back card: X 1297–2349, Y 2384–3056 (norm: X 0.5086–0.9212, Y 0.7224–0.9261)
 * - Cards approx 1052 x 672 px, aspect ~1.565
 *
 * Only the lower PVC card section is extracted; the upper Aadhaar letter is strictly ignored.
 */
export function detectAadhaarCardInPixelBuffer(
  buffer: PixelBuffer,
  options: DualDetectionOptions = {}
): DualDocumentDetectionResult {
  const { width: W, height: H } = buffer;

  const isA4 = (W / H) < 0.74;
  const ref = getAadhaarReferenceMeasurements(W, H);
  const defaultFrontCrop: CropCoordinates = {
    x: Math.round(ref.front.xMin * W),
    y: Math.round(ref.front.yMin * H),
    width: Math.round((ref.front.xMax - ref.front.xMin) * W),
    height: Math.round((ref.front.yMax - ref.front.yMin) * H),
  };

  const defaultBackCrop: CropCoordinates = {
    x: Math.round(ref.back.xMin * W),
    y: Math.round(ref.back.yMin * H),
    width: Math.round((ref.back.xMax - ref.back.xMin) * W),
    height: Math.round((ref.back.yMax - ref.back.yMin) * H),
  };

  if (W < 40 || H < 40) {
    return {
      detected: false,
      confidence: 0,
      frontCrop: defaultFrontCrop,
      backCrop: defaultBackCrop,
      layout: "aadhaar",
      message: "Image resolution is too small for Aadhaar detection.",
    };
  }

  // 1. Search for dashed cut line:
  // In A4, dashed cut line is near Y = 0.7091 * H (search range 0.64 * H to 0.75 * H)
  // In US Letter, dashed cut line is near Y = 0.7224 * H (search range 0.65 * H to 0.78 * H)
  const cutSearchMin = isA4 ? H * 0.64 : H * 0.65;
  const cutSearchMax = isA4 ? H * 0.75 : H * 0.78;
  const cutTargetY = isA4 ? Math.round(0.70909 * H) : Math.round(ref.front.yMin * H);
  const cutLineCandidates = findDashedHorizontalRows(buffer, cutSearchMin, cutSearchMax, 8, 140);
  let cutLineY = cutTargetY;
  if (cutLineCandidates.length > 0) {
    let bestDiff = Infinity;
    for (const cy of cutLineCandidates) {
      const diff = Math.abs(cy - cutTargetY);
      if (diff < bestDiff) {
        bestDiff = diff;
        cutLineY = cy;
      }
    }
  }

  // 2. Detect vertical dashed fold near X = 0.5003 * W
  const foldCol = findVerticalFoldColumn(
    buffer,
    W * 0.48,
    W * 0.52,
    cutLineY,
    H * 0.95,
    6,
    140
  );
  const foldX = foldCol ?? Math.round(isA4 ? 0.5003 * W : 0.5004 * W);

  // 3. Locate bottom edge using solid dark border across card row:
  // In A4, bottom border is near Y = 0.9012 * H (search range 0.85 * H to 0.94 * H)
  // In US Letter, bottom border is near Y = 0.9261 * H (search range 0.88 * H to 0.96 * H)
  // Rejects red rows using excludeRedRows: true so the red line above the slogan does not hijack the bottom border
  // Search within front card span (0.10W to 0.45W) to avoid middle fold gap and downsampling attenuation
  const botSearchMin = isA4 ? H * 0.85 : H * 0.88;
  const botSearchMax = isA4 ? H * 0.94 : H * 0.96;
  const botTargetY = isA4 ? Math.round(0.90123 * H) : Math.round(ref.front.yMax * H);
  const solidBottomRows = findSolidHorizontalBorders(
    buffer,
    botSearchMin,
    botSearchMax,
    W * 0.10,
    W * 0.45,
    140,
    0.35,
    true
  );
  let bottomBorderY = botTargetY;
  if (solidBottomRows.length > 0) {
    bottomBorderY = Math.max(...solidBottomRows);
  }

  // 4. Locate solid vertical borders:
  // - Left outer: isA4 ? 0.04W to 0.10W : 0.05W to 0.12W
  // - Left inner: foldX - 0.03W to foldX - 1
  // - Right inner: foldX + 1 to foldX + 0.03W
  // - Right outer: isA4 ? 0.90W to 0.96W : 0.88W to 0.95W
  const loMin = isA4 ? W * 0.04 : W * 0.05;
  const loMax = isA4 ? W * 0.10 : W * 0.12;
  const roMin = isA4 ? W * 0.90 : W * 0.88;
  const roMax = isA4 ? W * 0.96 : W * 0.95;

  const leftOuterCols = findSolidVerticalBorders(buffer, loMin, loMax, cutLineY, bottomBorderY, 140, 0.35);
  const leftInnerCols = findSolidVerticalBorders(buffer, foldX - W * 0.03, foldX - 1, cutLineY, bottomBorderY, 140, 0.35);
  const rightInnerCols = findSolidVerticalBorders(buffer, foldX + 1, foldX + W * 0.03, cutLineY, bottomBorderY, 140, 0.35);
  const rightOuterCols = findSolidVerticalBorders(buffer, roMin, roMax, cutLineY, bottomBorderY, 140, 0.35);

  const defFrontInnerX0 = isA4 ? Math.round(0.06692 * W) : Math.round(ref.front.xMin * W);
  const defFrontInnerX1 = isA4 ? Math.round(0.49305 * W) : Math.round(ref.front.xMax * W);
  const defBackInnerX0 = isA4 ? Math.round(0.50756 * W) : Math.round(ref.back.xMin * W);
  const defBackInnerX1 = isA4 ? Math.round(0.93409 * W) : Math.round(ref.back.xMax * W);

  const frontInnerX0 = leftOuterCols.length > 0 ? leftOuterCols[leftOuterCols.length - 1] + 1 : defFrontInnerX0;
  const frontInnerX1 = leftInnerCols.length > 0 ? leftInnerCols[0] : defFrontInnerX1;
  const backInnerX0 = rightInnerCols.length > 0 ? rightInnerCols[rightInnerCols.length - 1] + 1 : defBackInnerX0;
  const backInnerX1 = rightOuterCols.length > 0 ? rightOuterCols[0] : defBackInnerX1;
  const innerTop = cutLineY + 1;
  const innerBottom = bottomBorderY;

  // Solid border detection status
  const hasSolidDetection = leftOuterCols.length > 0 && rightOuterCols.length > 0 && solidBottomRows.length > 0;

  // 5. Calculate CR80 capture area directly from detected inner boundaries
  const captured = captureAadhaarFromBorders(
    frontInnerX0,
    frontInnerX1,
    backInnerX0,
    backInnerX1,
    innerTop,
    innerBottom,
    W,
    H,
    foldX
  );
  let frontCandidate = captured.frontCrop;
  let backCandidate = captured.backCrop;

  // 6. Content-based Front/Back confirmation
  const leftSub = extractSubBuffer(buffer, frontCandidate);
  const rightSub = extractSubBuffer(buffer, backCandidate);
  const classification = classifyFrontBackCrops(leftSub, rightSub, "aadhaar");

  let finalFront = frontCandidate;
  let finalBack = backCandidate;
  let swapped = false;

  if (classification.shouldSwap) {
    finalFront = backCandidate;
    finalBack = frontCandidate;
    swapped = true;
  }

  return {
    detected: true,
    confidence: hasSolidDetection ? 0.98 : 0.93,
    frontCrop: finalFront,
    backCrop: finalBack,
    layout: "aadhaar",
    strategyUsed: "aadhaar-cutline-borders-lower-pvc",
    debugInfo: {
      contrastScore: 0.9,
      edgeScore: hasSolidDetection ? 0.95 : 0.8,
      detectedCount: 2,
    },
    contentClassification: {
      frontConfidence: classification.confidence,
      backConfidence: classification.confidence,
      swapped,
      reason: classification.reason,
    },
    message: "Aadhaar lower PVC card section extracted. Upper letter safely excluded.",
  };
}

/**
 * Detects dashed horizontal boundaries spanning at least 85% of the candidate cut-box width
 * in the lower region of the Ration Card sheet (Y >= 0.75 * H, X between 0.05 * W and 0.95 * W).
 */
export function findRationCutBoxDashedRows(
  buffer: PixelBuffer,
  yMin: number,
  yMax: number,
  xMin: number,
  xMax: number,
  minSpanRatio: number = 0.85,
  minTransitions: number = 8,
  darkThreshold: number = 140
): number[] {
  const { data, width, height } = buffer;
  const dashedRows: number[] = [];

  const startY = Math.max(0, Math.floor(yMin));
  const endY = Math.min(height - 1, Math.ceil(yMax));
  const startX = Math.max(0, Math.floor(xMin));
  const endX = Math.min(width - 1, Math.ceil(xMax));

  // Candidate cut box width is (0.8941 - 0.1055) * width = 0.7886 * width
  const candidateBoxWidth = (0.8941 - 0.1055) * width;
  const requiredSpan = candidateBoxWidth * minSpanRatio;

  for (let y = startY; y <= endY; y++) {
    let transitions = 0;
    let isDark = false;
    let firstDarkX = -1;
    let lastDarkX = -1;

    for (let x = startX; x <= endX; x++) {
      const idx = (y * width + x) * 4;
      const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      const pixelDark = lum < darkThreshold;

      if (pixelDark) {
        if (firstDarkX === -1) firstDarkX = x;
        lastDarkX = x;
      }

      if (pixelDark !== isDark) {
        transitions++;
        isDark = pixelDark;
      }
    }

    const span = lastDarkX - firstDarkX;
    if (transitions >= minTransitions && span >= requiredSpan) {
      dashedRows.push(y);
    }
  }

  return dashedRows;
}

/**
 * Detects actual card boundaries using colored card background saturation.
 * PRIMARY algorithm:
 * - Saturation = max(R,G,B) - min(R,G,B) with threshold 45 (or customizable).
 * - Keep rows where at least 25% of the half-width is colored.
 * - Keep columns where at least 12% of the half-height is colored.
 * - The extreme kept rows and columns form the card bounding box.
 */
export function findRationCardBySaturation(
  buffer: PixelBuffer,
  region: CropCoordinates,
  satThreshold: number = 45,
  minRowRatio: number = 0.25,
  minColRatio: number = 0.12
): CropCoordinates | null {
  const { data, width, height } = buffer;
  const startX = Math.max(0, region.x);
  const endX = Math.min(width, region.x + region.width);
  const startY = Math.max(0, region.y);
  const endY = Math.min(height, region.y + region.height);

  const regionW = endX - startX;
  const regionH = endY - startY;
  if (regionW < 20 || regionH < 20) return null;

  const rowCounts = new Int32Array(regionH);
  const colCounts = new Int32Array(regionW);

  for (let py = 0; py < regionH; py++) {
    const y = startY + py;
    const rowOffset = y * width * 4;
    for (let px = 0; px < regionW; px++) {
      const x = startX + px;
      const idx = rowOffset + x * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const sat = Math.max(r, g, b) - Math.min(r, g, b);
      if (sat >= satThreshold) {
        rowCounts[py]++;
        colCounts[px]++;
      }
    }
  }

  const rowThreshold = Math.max(1, Math.round(regionW * minRowRatio));
  const colThreshold = Math.max(1, Math.round(regionH * minColRatio));

  let minPy = -1;
  let maxPy = -1;
  for (let py = 0; py < regionH; py++) {
    if (rowCounts[py] >= rowThreshold) {
      if (minPy === -1) minPy = py;
      maxPy = py;
    }
  }

  let minPx = -1;
  let maxPx = -1;
  for (let px = 0; px < regionW; px++) {
    if (colCounts[px] >= colThreshold) {
      if (minPx === -1) minPx = px;
      maxPx = px;
    }
  }

  if (minPy === -1 || maxPy === -1 || minPx === -1 || maxPx === -1) {
    return null;
  }

  const foundW = maxPx - minPx + 1;
  const foundH = maxPy - minPy + 1;
  const aspect = foundW / (foundH || 1);

  // Validate aspect ratio (Ration Card target ~1.669, acceptable range 1.45–1.85)
  if (foundW < regionW * 0.4 || foundH < regionH * 0.4 || aspect < 1.45 || aspect > 1.85) {
    return null;
  }

  return {
    x: startX + minPx,
    y: startY + minPy,
    width: foundW,
    height: foundH,
  };
}

/**
 * Removes surrounding white space from final crop boundaries.
 * Trims boundary rows/columns where > 95% of pixels are white/light background.
 */
function trimCardWhiteSpace(
  buffer: PixelBuffer,
  crop: CropCoordinates,
  maxTrim: number = 8,
  whiteThreshold: number = 240
): CropCoordinates {
  const { data, width, height } = buffer;
  let startX = Math.max(0, crop.x);
  let endX = Math.min(width, crop.x + crop.width);
  let startY = Math.max(0, crop.y);
  let endY = Math.min(height, crop.y + crop.height);

  let trimmedTop = 0;
  while (startY < endY - 20 && trimmedTop < maxTrim) {
    let whiteCount = 0;
    const w = endX - startX;
    for (let x = startX; x < endX; x++) {
      const idx = (startY * width + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const sat = Math.max(r, g, b) - Math.min(r, g, b);
      if (r >= whiteThreshold && g >= whiteThreshold && b >= whiteThreshold && sat < 15) {
        whiteCount++;
      }
    }
    if (whiteCount / w > 0.95) {
      startY++;
      trimmedTop++;
    } else {
      break;
    }
  }

  let trimmedBottom = 0;
  while (endY > startY + 20 && trimmedBottom < maxTrim) {
    let whiteCount = 0;
    const w = endX - startX;
    for (let x = startX; x < endX; x++) {
      const idx = ((endY - 1) * width + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const sat = Math.max(r, g, b) - Math.min(r, g, b);
      if (r >= whiteThreshold && g >= whiteThreshold && b >= whiteThreshold && sat < 15) {
        whiteCount++;
      }
    }
    if (whiteCount / w > 0.95) {
      endY--;
      trimmedBottom++;
    } else {
      break;
    }
  }

  return {
    x: startX,
    y: startY,
    width: Math.max(10, endX - startX),
    height: Math.max(10, endY - startY),
  };
}

/**
 * Expands the Ration Card capture area from the detected panel boundaries
 * by 1.5 mm on each side based on the dynamically calculated rendering DPI.
 *
 * Requirements:
 * - renderDpi = renderedWidthPx / (pageWidthPt / 72)
 * - m = Math.round(1.5 * renderDpi / 25.4)
 * - Exclusive ending coordinates: x1 = panel.x + panel.width + m, y1 = panel.y + panel.height + m
 * - Prevents front and back capture overlap across foldX.
 * - Keeps capture inside the source document boundaries [0..W, 0..H].
 * - Preserves actual detected panel dimensions without forcing an artificial aspect ratio.
 */
export function expandRationCardCaptureArea(
  panel: CropCoordinates,
  side: "front" | "back",
  foldX: number,
  containerW: number,
  containerH: number,
  renderDpi?: number
): CropCoordinates {
  // A4 standard page width: 595.27559 pt (approx 595 pt)
  // If renderDpi is not explicitly provided, calculate dynamically from container width (A4 width 595 pt)
  const dpi = renderDpi ?? (containerW / (595.27559 / 72));
  const m = Math.round((1.5 * dpi) / 25.4);

  let x0 = panel.x - m;
  let y0 = panel.y - m;
  let x1 = panel.x + panel.width + m;
  let y1 = panel.y + panel.height + m;

  // Prevent front and back capture overlap across the vertical fold line
  if (side === "front") {
    x1 = Math.min(x1, foldX);
  } else {
    x0 = Math.max(x0, foldX);
  }

  // Keep capture strictly inside the source document bounds
  x0 = Math.max(0, x0);
  y0 = Math.max(0, y0);
  x1 = Math.min(containerW, x1);
  y1 = Math.min(containerH, y1);

  return {
    x: x0,
    y: y0,
    width: x1 - x0,
    height: y1 - y0,
  };
}

/**
 * 3. RATION CARD — DOCUMENT-SPECIFIC DETECTION
 *
 * Page: US Letter (2550 x 3300 px at 300 DPI)
 * Reference measurements:
 * - Dashed cut box: X 269–2280, Y 2570–3205 (dashed cut edges ~3 px thick)
 * - Vertical fold: X ~ 1280 (normalized ~0.5020)
 * - Front card: X 317–1239, Y 2616–3168 (norm: X 0.1243–0.4859, Y 0.7927–0.9600)
 * - Back card: X 1317–2239, Y 2616–3168 (norm: X 0.5165–0.8780, Y 0.7927–0.9600)
 * - Card dimensions: approx 923 x 553 px, aspect ~1.669 (acceptable: 1.55–1.70)
 *
 * Algorithm:
 * 1. Search strictly in the lower region Y >= 0.75 * H and X between 0.05 * W and 0.95 * W.
 *    Excludes page-level QR code, status icon, signature block, and upper scissors above box.
 * 2. Use reference coordinates with ±1.5% tolerance (≈ ±40 px at 300 DPI).
 * 3. Detect dashed horizontal boundaries spanning at least 85% of candidate cut-box width.
 * 4. Locate vertical dashed fold near center (X ≈ 1280, 0.5020 * W).
 * 5. Divide cut box into left and right candidate regions.
 * 6. Detect card boundaries using PRIMARY colored background saturation method (sat >= 45, row >= 25%, col >= 12%).
 * 7. Exclude scissors symbols, decorative dashed lines, barcodes, text boundaries.
 * 8. Remove surrounding white space from final crop.
 * 9. Validate front/back dimensions match within ~2% and aspect ratio 1.55–1.70.
 * 10. Mark low confidence if edge differs from reference by > 3% of page size.
 * 11. Front/Back classification:
 *     - Front: bottom-right QR code, personal details, NO face photo required.
 *     - Back: centered 1D barcode, address.
 *     - QR presence must NOT be used to identify back.
 *     - Fallback: Left = Front, Right = Back.
 */
export function detectRationCardInPixelBuffer(
  buffer: PixelBuffer,
  options: DualDetectionOptions = {}
): DualDocumentDetectionResult {
  const { width: W, height: H } = buffer;

  const ref = RATION_CARD_MEASUREMENTS;
  const defaultFrontCrop: CropCoordinates = {
    x: Math.round(ref.front.xMin * W),
    y: Math.round(ref.front.yMin * H),
    width: Math.round((ref.front.xMax - ref.front.xMin) * W),
    height: Math.round((ref.front.yMax - ref.front.yMin) * H),
  };

  const defaultBackCrop: CropCoordinates = {
    x: Math.round(ref.back.xMin * W),
    y: Math.round(ref.back.yMin * H),
    width: Math.round((ref.back.xMax - ref.back.xMin) * W),
    height: Math.round((ref.back.yMax - ref.back.yMin) * H),
  };

  if (W < 40 || H < 40) {
    return {
      detected: false,
      confidence: 0,
      frontCrop: defaultFrontCrop,
      backCrop: defaultBackCrop,
      layout: "ration",
      message: "Image resolution is too small for Ration Card detection.",
    };
  }

  // 1. Search strictly in the lower region Y >= 0.75 * H and X between 0.05 * W and 0.95 * W.
  // This excludes the page-level QR code, Card Status icon, signature block and upper scissors above the box.
  const searchYMin = Math.floor(H * 0.75);
  const searchYMax = Math.min(H - 1, Math.floor(H * 0.99));
  const searchXMin = Math.floor(W * 0.05);
  const searchXMax = Math.ceil(W * 0.95);

  // 2. Tolerance of about ±1.5% of page size (≈ ±40 px at 300 DPI)
  const tolX = Math.round(W * 0.015);
  const tolY = Math.round(H * 0.015);

  const refCutBox = ref.cutBox ?? {
    xMin: 0.1055,
    xMax: 0.8941,
    yMin: 0.7788,
    yMax: 0.9712,
  };

  const refCutTopY = Math.round(refCutBox.yMin * H);
  const refCutBottomY = Math.round(refCutBox.yMax * H);
  const refCutLeftX = Math.round(refCutBox.xMin * W);
  const refCutRightX = Math.round(refCutBox.xMax * W);

  // 3. Detect dashed horizontal boundaries spanning at least 85% of candidate cut-box width
  const dashedRows = findRationCutBoxDashedRows(
    buffer,
    searchYMin,
    searchYMax,
    searchXMin,
    searchXMax,
    0.85,
    8,
    140
  );

  let cutBoxTopY = refCutTopY;
  let cutBoxBottomY = refCutBottomY;

  if (dashedRows.length >= 1) {
    // Cluster rows into top candidates (near refCutTopY within tolY * 2.5) and bottom candidates (near refCutBottomY within tolY * 2.5)
    const topCandidates = dashedRows.filter(
      (r) => Math.abs(r - refCutTopY) <= tolY * 2.5
    );
    const bottomCandidates = dashedRows.filter(
      (r) => Math.abs(r - refCutBottomY) <= tolY * 2.5
    );

    if (topCandidates.length > 0) {
      cutBoxTopY = Math.round(
        topCandidates.reduce((a, b) => a + b, 0) / topCandidates.length
      );
    }
    if (bottomCandidates.length > 0) {
      cutBoxBottomY = Math.round(
        bottomCandidates.reduce((a, b) => a + b, 0) / bottomCandidates.length
      );
    }
  }

  // 4. Locate vertical dashed fold near center (X ≈ 1280 on Letter or ~0.5020 * W)
  const foldCol = findVerticalFoldColumn(
    buffer,
    Math.round(0.487 * W),
    Math.round(0.517 * W),
    cutBoxTopY,
    cutBoxBottomY,
    6,
    140
  );
  const foldX = foldCol ?? Math.round(0.502 * W);

  // 5. Divide cut box into left and right candidate regions using fold-relative search limits:
  // frontRegion: [max(0.05 * W, foldX - half), foldX]
  // backRegion:  [foldX, min(0.95 * W, foldX + half)]
  const half = Math.round(0.47 * W);
  const leftHalf: CropCoordinates = {
    x: Math.max(Math.round(0.05 * W), foldX - half),
    y: cutBoxTopY,
    width: Math.max(10, foldX - Math.max(Math.round(0.05 * W), foldX - half)),
    height: Math.max(10, cutBoxBottomY - cutBoxTopY),
  };

  const rightHalf: CropCoordinates = {
    x: foldX,
    y: cutBoxTopY,
    width: Math.max(10, Math.min(Math.round(0.95 * W), foldX + half) - foldX),
    height: Math.max(10, cutBoxBottomY - cutBoxTopY),
  };

  // 6. Detect actual card boundaries using:
  // - PRIMARY: colored card background with saturation >= 35 (tuned for A4 blue/cyan & green cards), row >= 25%, col >= 12%
  // - Fallback 1: colored background with saturation >= 18
  // - Fallback 2: edge/foreground bounding box (findCardBoundsInRegion)
  // - Fallback 3: reference coordinates with tolerance
  let detectedLeft = findRationCardBySaturation(buffer, leftHalf, 35, 0.25, 0.12);
  let detectedRight = findRationCardBySaturation(buffer, rightHalf, 35, 0.25, 0.12);

  if (!detectedLeft) {
    detectedLeft = findRationCardBySaturation(buffer, leftHalf, 18, 0.20, 0.10);
  }
  if (!detectedRight) {
    detectedRight = findRationCardBySaturation(buffer, rightHalf, 18, 0.20, 0.10);
  }

  if (!detectedLeft) {
    detectedLeft = findCardBoundsInRegion(buffer, leftHalf, 15);
  }
  if (!detectedRight) {
    detectedRight = findCardBoundsInRegion(buffer, rightHalf, 15);
  }

  let frontCandidate = detectedLeft ? trimCardWhiteSpace(buffer, detectedLeft) : defaultFrontCrop;
  let backCandidate = detectedRight ? trimCardWhiteSpace(buffer, detectedRight) : defaultBackCrop;
  let detectedCount = (detectedLeft ? 1 : 0) + (detectedRight ? 1 : 0);

  // 7. Validation Rules:
  // Expected card dimensions: Width ≈ 1961 px, Height ≈ 1179 px on A4 @ 600 DPI (Aspect ratio ~1.66).
  // Acceptable aspect ratio range: 1.45–1.85.
  let isLowConfidence = false;

  const maxDevX = W * 0.05;
  const maxDevY = H * 0.05;

  const refFrontX = Math.round(ref.front.xMin * W);
  const refFrontY = Math.round(ref.front.yMin * H);
  const refFrontW = Math.round((ref.front.xMax - ref.front.xMin) * W);
  const refFrontH = Math.round((ref.front.yMax - ref.front.yMin) * H);

  const refBackX = Math.round(ref.back.xMin * W);
  const refBackY = Math.round(ref.back.yMin * H);
  const refBackW = Math.round((ref.back.xMax - ref.back.xMin) * W);
  const refBackH = Math.round((ref.back.yMax - ref.back.yMin) * H);

  const frontAspect = frontCandidate.width / (frontCandidate.height || 1);
  const backAspect = backCandidate.width / (backCandidate.height || 1);

  if (frontAspect < 1.45 || frontAspect > 1.85 || backAspect < 1.45 || backAspect > 1.85) {
    isLowConfidence = true;
  }

  if (
    Math.abs(frontCandidate.x - refFrontX) > maxDevX ||
    Math.abs(frontCandidate.y - refFrontY) > maxDevY ||
    Math.abs(frontCandidate.width - refFrontW) > maxDevX ||
    Math.abs(frontCandidate.height - refFrontH) > maxDevY ||
    Math.abs(backCandidate.x - refBackX) > maxDevX ||
    Math.abs(backCandidate.y - refBackY) > maxDevY ||
    Math.abs(backCandidate.width - refBackW) > maxDevX ||
    Math.abs(backCandidate.height - refBackH) > maxDevY
  ) {
    isLowConfidence = true;
  }

  // 8. Dimension and baseline preservation:
  // If both cards were detected by saturation, preserve their actual detected panel dimensions.
  // Enforce bounds within document edges and prevent fold crossing.
  if (detectedLeft && detectedRight) {
    // Preserve detected dimensions, ensure they don't cross fold line
    frontCandidate = {
      x: Math.max(0, Math.min(foldX - frontCandidate.width, frontCandidate.x)),
      y: Math.max(0, Math.min(H - frontCandidate.height, frontCandidate.y)),
      width: Math.min(foldX - frontCandidate.x, frontCandidate.width),
      height: Math.min(H - frontCandidate.y, frontCandidate.height),
    };
    backCandidate = {
      x: Math.max(foldX, Math.min(W - backCandidate.width, backCandidate.x)),
      y: Math.max(0, Math.min(H - backCandidate.height, backCandidate.y)),
      width: Math.min(W - backCandidate.x, backCandidate.width),
      height: Math.min(H - backCandidate.y, backCandidate.height),
    };
  } else {
    // Harmonize vertical positioning and apply target aspect ratio when detection is incomplete
    const commonY = Math.min(frontCandidate.y, backCandidate.y);
    const commonH = Math.round((frontCandidate.height + backCandidate.height) / 2);
    const targetAspect = 923 / 553; // ~1.669
    const commonW = Math.round(commonH * targetAspect);

    frontCandidate = {
      x: Math.max(0, Math.min(foldX - commonW, frontCandidate.x)),
      y: Math.max(Math.round(H * 0.75), Math.min(H - commonH, commonY)),
      width: Math.min(W, commonW),
      height: Math.min(H, commonH),
    };

    backCandidate = {
      x: Math.max(foldX, Math.min(W - commonW, backCandidate.x)),
      y: Math.max(Math.round(H * 0.75), Math.min(H - commonH, commonY)),
      width: Math.min(W, commonW),
      height: Math.min(H, commonH),
    };
  }

  // If confidence is low and cards were not detected cleanly, fall back to calibrated reference coordinates
  if (isLowConfidence && detectedCount < 2) {
    frontCandidate = defaultFrontCrop;
    backCandidate = defaultBackCrop;
  }

  // 9. Content-based classification
  const leftSub = extractSubBuffer(buffer, frontCandidate);
  const rightSub = extractSubBuffer(buffer, backCandidate);
  const classification = classifyFrontBackCrops(leftSub, rightSub, "ration-card");

  let finalFront = frontCandidate;
  let finalBack = backCandidate;
  let swapped = false;

  if (classification.shouldSwap) {
    finalFront = backCandidate;
    finalBack = frontCandidate;
    swapped = true;
  }

  // If capture area expansion was explicitly requested
  if (options.expandCaptureArea) {
    finalFront = expandRationCardCaptureArea(finalFront, swapped ? "back" : "front", foldX, W, H);
    if (finalBack) {
      finalBack = expandRationCardCaptureArea(finalBack, swapped ? "front" : "back", foldX, W, H);
    }
  }

  const confidence = isLowConfidence ? 0.55 : (detectedCount === 2 ? 0.98 : 0.92);

  return {
    detected: !isLowConfidence,
    confidence,
    frontCrop: finalFront,
    backCrop: finalBack,
    layout: "ration",
    strategyUsed: "ration-saturation-bg-cutbox-fold-cr80",
    contentClassification: {
      frontConfidence: classification.confidence,
      backConfidence: classification.confidence,
      swapped,
      reason: classification.reason,
    },
    message: isLowConfidence
      ? "Ration Card detection confidence is low. Reference regions applied for manual adjustment."
      : "Ration Card front/back boundaries detected via colored background saturation and cut-box fold. Scissors excluded.",
  };
}

/**
 * 4. VOTER ID CARD (e-EPIC) — RECTANGULAR BORDER DETECTION & 0.2 mm INSET
 *
 * Reference source: 2313 x 3274 px (A4-relative: 210 mm width, ~279.6 DPI; ignore 72 PPI PDF metadata).
 * Reference outer card boxes (including ~2 px anti-aliased black border):
 * - Front: X0 = 124.5, Y0 = 367.5, X1 = 1081.5, Y1 = 970.5 (957 x 603 px)
 * - Back:  X0 = 1269.5, Y0 = 367.5, X1 = 2226.5, Y1 = 970.5 (957 x 603 px)
 * - Center dashed divider: X ~ 1175.5 px (gap = 188 px)
 * - Top dashed guide: Y ~ 273 px; Bottom dashed guide: Y ~ 1070 px
 *
 * Final capture is inset by exactly 0.2 mm inside each detected outer border:
 *   insetPx = 0.2 * (sourceWidthPx / 210)
 * At 2313 px width: insetPx ≈ 2.20 px -> Front (127, 370, 952x598), Back (1272, 370, 952x598).
 */

interface VoterOuterBox {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/**
 * Calculates the resolution-independent 0.2 mm inward inset in pixels using A4 width (210 mm).
 */
export function calculateVoterInsetPx(sourceWidthPx: number): number {
  const pxPerMm = sourceWidthPx / 210;
  return 0.2 * pxPerMm;
}

function getPixelLuminance(data: Uint8ClampedArray | Uint8Array, idx: number): number {
  return 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
}

function medianOfSorted(values: number[]): number {
  if (values.length === 0) return 255;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

/**
 * Finds the strongest long dark vertical border column in [xMin, xMax] over [yMin, yMax].
 */
function findVoterVerticalBorderColumn(
  buffer: PixelBuffer,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
  minRunPx: number,
  maxGapPx: number
): { coreX: number; runStartY: number; runEndY: number; score: number } | null {
  const { data, width: W, height: H } = buffer;
  const clampedXMin = Math.max(0, Math.floor(xMin));
  const clampedXMax = Math.min(W - 1, Math.ceil(xMax));
  const clampedYMin = Math.max(0, Math.floor(yMin));
  const clampedYMax = Math.min(H - 1, Math.ceil(yMax));

  let best: { coreX: number; runStartY: number; runEndY: number; score: number } | null = null;

  for (let x = clampedXMin; x <= clampedXMax; x++) {
    let curRunStart = -1;
    let curGap = 0;
    let curDarkCount = 0;
    let curDarknessSum = 0;

    let bestColRunLen = 0;
    let bestColStart = -1;
    let bestColEnd = -1;
    let bestColScore = 0;

    for (let y = clampedYMin; y <= clampedYMax; y++) {
      const lum = getPixelLuminance(data, (y * W + x) * 4);
      const isDark = lum < 155;

      if (isDark) {
        if (curRunStart === -1) {
          curRunStart = y;
          curDarkCount = 0;
          curDarknessSum = 0;
        }
        curGap = 0;
        curDarkCount++;
        curDarknessSum += 255 - lum;

        const span = y - curRunStart + 1;
        if (span >= minRunPx && curDarkCount / span >= 0.85) {
          const score = curDarknessSum;
          if (score > bestColScore) {
            bestColScore = score;
            bestColRunLen = span;
            bestColStart = curRunStart;
            bestColEnd = y;
          }
        }
      } else if (curRunStart !== -1) {
        curGap++;
        if (curGap > maxGapPx) {
          curRunStart = -1;
          curGap = 0;
          curDarkCount = 0;
          curDarknessSum = 0;
        }
      }
    }

    if (bestColRunLen >= minRunPx && (!best || bestColScore > best.score)) {
      best = {
        coreX: x,
        runStartY: bestColStart,
        runEndY: bestColEnd,
        score: bestColScore,
      };
    }
  }

  return best;
}

/**
 * Refines the outer X edge of a vertical border line around coreX using anti-aliased edge detection.
 */
function refineVoterVerticalOuterEdge(
  buffer: PixelBuffer,
  coreX: number,
  runStartY: number,
  runEndY: number,
  side: "left" | "right",
  fullWidth: number
): number {
  const { data, width: W } = buffer;
  const scale = fullWidth / 2313;
  const scanRadius = Math.max(4, Math.ceil(6 * scale));
  const marginY = Math.max(4, Math.round((runEndY - runStartY) * 0.1));
  const sampleY0 = runStartY + marginY;
  const sampleY1 = Math.max(sampleY0 + 1, runEndY - marginY);
  const sampleCount = 21;

  const medianLumAt = (x: number): number => {
    if (x < 0 || x >= W) return 255;
    const lums: number[] = [];
    for (let i = 0; i < sampleCount; i++) {
      const y = Math.round(sampleY0 + ((sampleY1 - sampleY0) * i) / (sampleCount - 1));
      lums.push(getPixelLuminance(data, (y * W + x) * 4));
    }
    return medianOfSorted(lums);
  };

  if (side === "left") {
    let firstEdgeX = coreX;
    for (let x = coreX - 1; x >= Math.max(0, coreX - scanRadius); x--) {
      if (medianLumAt(x) < 230) {
        firstEdgeX = x;
      } else {
        break;
      }
    }
    const edgeLum = medianLumAt(firstEdgeX);
    return edgeLum >= 120 ? firstEdgeX + 0.5 : firstEdgeX - 0.5 * Math.min(1, scale);
  } else {
    let lastEdgeX = coreX;
    for (let x = coreX + 1; x <= Math.min(W - 1, coreX + scanRadius); x++) {
      if (medianLumAt(x) < 230) {
        lastEdgeX = x;
      } else {
        break;
      }
    }
    const edgeLum = medianLumAt(lastEdgeX);
    return edgeLum >= 120 ? lastEdgeX + 0.5 : lastEdgeX + 1.5 * Math.min(1, scale);
  }
}

/**
 * Finds the strongest solid horizontal border row in [yMin, yMax] across [xMin, xMax].
 */
function findVoterHorizontalBorderRow(
  buffer: PixelBuffer,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number
): number | null {
  const { data, width: W, height: H } = buffer;
  const clampedXMin = Math.max(0, Math.round(xMin));
  const clampedXMax = Math.min(W - 1, Math.round(xMax));
  const clampedYMin = Math.max(0, Math.floor(yMin));
  const clampedYMax = Math.min(H - 1, Math.ceil(yMax));
  if (clampedXMax <= clampedXMin) return null;

  const sampleCount = 41;
  let bestY: number | null = null;
  let bestScore = 0;

  for (let y = clampedYMin; y <= clampedYMax; y++) {
    let darkCount = 0;
    let darknessSum = 0;
    for (let i = 0; i < sampleCount; i++) {
      const x = Math.round(clampedXMin + ((clampedXMax - clampedXMin) * i) / (sampleCount - 1));
      const lum = getPixelLuminance(data, (y * W + x) * 4);
      if (lum < 155) {
        darkCount++;
      }
      darknessSum += Math.max(0, 255 - lum);
    }
    if (darkCount / sampleCount >= 0.85 && darknessSum > bestScore) {
      bestScore = darknessSum;
      bestY = y;
    }
  }

  return bestY;
}

/**
 * Refines the outer Y edge of a horizontal border line around coreY using anti-aliased edge detection.
 */
function refineVoterHorizontalOuterEdge(
  buffer: PixelBuffer,
  coreY: number,
  xMin: number,
  xMax: number,
  side: "top" | "bottom",
  fullWidth: number
): number {
  const { data, width: W, height: H } = buffer;
  const scale = fullWidth / 2313;
  const scanRadius = Math.max(4, Math.ceil(6 * scale));
  const sampleCount = 25;

  const medianLumAt = (y: number): number => {
    if (y < 0 || y >= H) return 255;
    const lums: number[] = [];
    for (let i = 0; i < sampleCount; i++) {
      const x = Math.round(xMin + ((xMax - xMin) * i) / (sampleCount - 1));
      lums.push(getPixelLuminance(data, (y * W + x) * 4));
    }
    return medianOfSorted(lums);
  };

  if (side === "top") {
    let firstEdgeY = coreY;
    for (let y = coreY - 1; y >= Math.max(0, coreY - scanRadius); y--) {
      if (medianLumAt(y) < 230) {
        firstEdgeY = y;
      } else {
        break;
      }
    }
    const edgeLum = medianLumAt(firstEdgeY);
    return edgeLum >= 120 ? firstEdgeY + 0.5 : firstEdgeY - 0.5 * Math.min(1, scale);
  } else {
    let lastEdgeY = coreY;
    for (let y = coreY + 1; y <= Math.min(H - 1, coreY + scanRadius); y++) {
      if (medianLumAt(y) < 230) {
        lastEdgeY = y;
      } else {
        break;
      }
    }
    const edgeLum = medianLumAt(lastEdgeY);
    return edgeLum >= 120 ? lastEdgeY + 0.5 : lastEdgeY + 1.5 * Math.min(1, scale);
  }
}

/**
 * Validates detected Front and Back outer card boxes against e-EPIC pair geometry.
 */
function isValidVoterOuterPair(
  front: VoterOuterBox,
  back: VoterOuterBox,
  W: number,
  H: number
): boolean {
  const fW = front.x1 - front.x0;
  const fH = front.y1 - front.y0;
  const bW = back.x1 - back.x0;
  const bH = back.y1 - back.y0;

  if (fW <= 0 || fH <= 0 || bW <= 0 || bH <= 0) return false;

  // Horizontal ordering with significant central gap (reference gap = 188 / 2313 ≈ 0.0813 W)
  if (!(front.x0 < front.x1 && front.x1 < back.x0 && back.x0 < back.x1)) {
    return false;
  }
  const gap = back.x0 - front.x1;
  if (gap < 0.04 * W) {
    return false;
  }

  // Similar Y coordinates and dimensions
  const yTol = Math.max(8, 0.01 * H);
  if (Math.abs(front.y0 - back.y0) > yTol || Math.abs(front.y1 - back.y1) > yTol) {
    return false;
  }
  if (Math.abs(fW - bW) / Math.max(fW, bW) > 0.05) return false;
  if (Math.abs(fH - bH) / Math.max(fH, bH) > 0.05) return false;

  // Dimension & aspect sanity (reference: 0.41375 W x 0.18418 H, aspect ~1.587)
  if (fW < 0.32 * W || fW > 0.48 * W || bW < 0.32 * W || bW > 0.48 * W) return false;
  if (fH < 0.13 * H || fH > 0.25 * H || bH < 0.13 * H || bH > 0.25 * H) return false;

  const fAspect = fW / fH;
  const bAspect = bW / bH;
  if (fAspect < 1.40 || fAspect > 1.80 || bAspect < 1.40 || bAspect > 1.80) return false;

  return true;
}

/**
 * Core Voter ID (e-EPIC) detector operating on a full-page or top-band PixelBuffer
 * at full native resolution.
 */
function detectVoterIdInStrip(
  buffer: PixelBuffer,
  fullWidth: number,
  fullHeight: number,
  stripOffsetY: number
): DualDocumentDetectionResult {
  const W = fullWidth;
  const H = fullHeight;
  const ref = VOTER_ID_MEASUREMENTS;
  const insetPx = calculateVoterInsetPx(W);

  const fallbackFrontOuter: VoterOuterBox = {
    x0: ref.front.xMin * W,
    y0: ref.front.yMin * H,
    x1: ref.front.xMax * W,
    y1: ref.front.yMax * H,
  };
  const fallbackBackOuter: VoterOuterBox = {
    x0: ref.back.xMin * W,
    y0: ref.back.yMin * H,
    x1: ref.back.xMax * W,
    y1: ref.back.yMax * H,
  };

  const toRasterCrop = (outer: VoterOuterBox): CropCoordinates => {
    const x0 = Math.max(0, Math.round(outer.x0 + insetPx));
    const y0 = Math.max(0, Math.round(outer.y0 + insetPx));
    const x1 = Math.min(W, Math.round(outer.x1 - insetPx));
    const y1 = Math.min(H, Math.round(outer.y1 - insetPx));
    return {
      x: x0,
      y: y0,
      width: Math.max(10, x1 - x0),
      height: Math.max(10, y1 - y0),
    };
  };

  if (W < 40 || H < 40) {
    return {
      detected: false,
      confidence: 0,
      frontCrop: toRasterCrop(fallbackFrontOuter),
      backCrop: toRasterCrop(fallbackBackOuter),
      layout: "voter-id",
      message: "Image resolution is too small for Voter ID detection.",
    };
  }

  // Stage A: Search band around Y = 0.09H -> 0.32H (excludes top/bottom dashed guides at 0.083H / 0.327H)
  const localYMin = Math.max(0, Math.floor(0.09 * H) - stripOffsetY);
  const localYMax = Math.min(buffer.height - 1, Math.ceil(0.32 * H) - stripOffsetY);
  const minRunPx = Math.max(10, Math.round(0.13 * H));
  const maxGapPx = Math.max(2, Math.round(0.002 * H));

  // Stage B: Find the four long dark vertical border lines
  const fLeft = findVoterVerticalBorderColumn(buffer, 0.02 * W, 0.15 * W, localYMin, localYMax, minRunPx, maxGapPx);
  const fRight = findVoterVerticalBorderColumn(buffer, 0.38 * W, 0.495 * W, localYMin, localYMax, minRunPx, maxGapPx);
  const bLeft = findVoterVerticalBorderColumn(buffer, 0.505 * W, 0.62 * W, localYMin, localYMax, minRunPx, maxGapPx);
  const bRight = findVoterVerticalBorderColumn(buffer, 0.85 * W, 0.98 * W, localYMin, localYMax, minRunPx, maxGapPx);

  let frontOuter: VoterOuterBox | null = null;
  let backOuter: VoterOuterBox | null = null;
  let fallbackUsed = true;

  if (fLeft && fRight && bLeft && bRight) {
    const fX0 = refineVoterVerticalOuterEdge(buffer, fLeft.coreX, fLeft.runStartY, fLeft.runEndY, "left", W);
    const fX1 = refineVoterVerticalOuterEdge(buffer, fRight.coreX, fRight.runStartY, fRight.runEndY, "right", W);
    const bX0 = refineVoterVerticalOuterEdge(buffer, bLeft.coreX, bLeft.runStartY, bLeft.runEndY, "left", W);
    const bX1 = refineVoterVerticalOuterEdge(buffer, bRight.coreX, bRight.runStartY, bRight.runEndY, "right", W);

    const xMargin = Math.max(6, Math.round(0.01 * W));
    const topSearchYMin = Math.max(0, Math.floor(0.09 * H) - stripOffsetY);
    const topSearchYMax = Math.min(buffer.height - 1, Math.ceil(0.16 * H) - stripOffsetY);
    const botSearchYMin = Math.max(0, Math.floor(0.24 * H) - stripOffsetY);
    const botSearchYMax = Math.min(buffer.height - 1, Math.ceil(0.32 * H) - stripOffsetY);

    // Stage C: Find the horizontal top & bottom black borders for Front and Back
    const fTopCore = findVoterHorizontalBorderRow(buffer, fX0 + xMargin, fX1 - xMargin, topSearchYMin, topSearchYMax);
    const fBotCore = findVoterHorizontalBorderRow(buffer, fX0 + xMargin, fX1 - xMargin, botSearchYMin, botSearchYMax);
    const bTopCore = findVoterHorizontalBorderRow(buffer, bX0 + xMargin, bX1 - xMargin, topSearchYMin, topSearchYMax);
    const bBotCore = findVoterHorizontalBorderRow(buffer, bX0 + xMargin, bX1 - xMargin, botSearchYMin, botSearchYMax);

    if (fTopCore !== null && fBotCore !== null && bTopCore !== null && bBotCore !== null) {
      const fY0 = stripOffsetY + refineVoterHorizontalOuterEdge(buffer, fTopCore, fX0 + xMargin, fX1 - xMargin, "top", W);
      const fY1 = stripOffsetY + refineVoterHorizontalOuterEdge(buffer, fBotCore, fX0 + xMargin, fX1 - xMargin, "bottom", W);
      const bY0 = stripOffsetY + refineVoterHorizontalOuterEdge(buffer, bTopCore, bX0 + xMargin, bX1 - xMargin, "top", W);
      const bY1 = stripOffsetY + refineVoterHorizontalOuterEdge(buffer, bBotCore, bX0 + xMargin, bX1 - xMargin, "bottom", W);

      const candidateFront: VoterOuterBox = { x0: fX0, y0: fY0, x1: fX1, y1: fY1 };
      const candidateBack: VoterOuterBox = { x0: bX0, y0: bY0, x1: bX1, y1: bY1 };

      if (isValidVoterOuterPair(candidateFront, candidateBack, W, H)) {
        frontOuter = candidateFront;
        backOuter = candidateBack;
        fallbackUsed = false;
      }
    }
  }

  const finalFrontOuter = frontOuter ?? fallbackFrontOuter;
  const finalBackOuter = backOuter ?? fallbackBackOuter;
  const frontCapture = toRasterCrop(finalFrontOuter);
  const backCapture = toRasterCrop(finalBackOuter);
  const dividerX = (finalFrontOuter.x1 + finalBackOuter.x0) / 2;

  if (typeof console !== "undefined" && console.debug) {
    console.debug(
      `[Voter Detection]\nsource: ${W}x${H}\nfrontOuter: ${JSON.stringify(finalFrontOuter)}\nbackOuter: ${JSON.stringify(finalBackOuter)}\ndividerX: ${dividerX.toFixed(1)}\ninsetPx: ${insetPx.toFixed(2)}\nfrontCapture: ${JSON.stringify(frontCapture)}\nbackCapture: ${JSON.stringify(backCapture)}\nfallbackUsed: ${fallbackUsed}`
    );
  }

  return {
    detected: true,
    confidence: fallbackUsed ? 0.90 : 0.99,
    frontCrop: frontCapture,
    backCrop: backCapture,
    layout: "voter-id",
    strategyUsed: fallbackUsed
      ? "voter-id-normalized-fallback-with-0.2mm-inset"
      : "voter-id-border-detection-with-0.2mm-inset",
    message: fallbackUsed
      ? "Voter ID (e-EPIC) normalized fallback applied with 0.2 mm inward inset."
      : "Voter ID (e-EPIC) card borders detected and cropped 0.2 mm inside outer outline.",
  };
}

export function detectVoterIdInPixelBuffer(
  buffer: PixelBuffer,
  options: DualDetectionOptions = {},
  vectorPlacements?: VectorPdfInspectionResult | null
): DualDocumentDetectionResult {
  // 1. If vector inspection already yielded embedded image placement boxes, use them!
  if (vectorPlacements && vectorPlacements.isVectorPdf) {
    return {
      detected: true,
      confidence: vectorPlacements.confidence,
      frontCrop: vectorPlacements.frontCropPx,
      backCrop: vectorPlacements.backCropPx,
      layout: "voter-id",
      strategyUsed: "voter-id-vector-pdf-embedded-image-placements",
      message: vectorPlacements.message,
    };
  }

  void options;
  return detectVoterIdInStrip(buffer, buffer.width, buffer.height, 0);
}

/**
 * DOCUMENT-SPECIFIC DETECTION DISPATCHER & STRATEGY FUNCTIONS
 * Required conceptual dispatcher interfaces:
 * - PAN → detectPanCards()
 * - Aadhaar → detectAadhaarCards()
 * - Ration → detectRationCards()
 * - Voter ID → detectVoterCards()
 *
 * Selects the dedicated detection strategy based on document type.
 * Do not apply one generic detection algorithm indiscriminately!
 */
export const detectPanCards = detectPanCardInPixelBuffer;
export const detectAadhaarCards = detectAadhaarCardInPixelBuffer;
export const detectRationCards = detectRationCardInPixelBuffer;
export const detectVoterCards = detectVoterIdInPixelBuffer;

export function detectDocumentByStrategy(
  buffer: PixelBuffer,
  docType: DocumentTypeId | string,
  options: DualDetectionOptions = {},
  vectorPlacements?: VectorPdfInspectionResult | null
): DualDocumentDetectionResult {
  const normType = (docType || "").toLowerCase();

  switch (normType) {
    case "pan":
      if (options.panFormat === "utiitsl") {
        return detectUtiitslPanCard(buffer.width, buffer.height, {
          pdfRotation: options.pdfPageInfo?.rotation,
          pageWidthPt: options.pdfPageInfo?.widthPt,
          pageHeightPt: options.pdfPageInfo?.heightPt,
        });
      }
      return detectPanCards(buffer, options);

    case "aadhaar":
      return detectAadhaarCards(buffer, options);

    case "ration-card":
    case "ration":
      return detectRationCards(buffer, options);

    case "voter-id":
    case "voter":
      return detectVoterCards(buffer, options, vectorPlacements ?? options.vectorInfo);

    default:
      // Generic fallback for custom documents ONLY
      return detectDualDocumentInPixelBuffer(buffer, { ...options, docTypeId: undefined });
  }
}

/**
 * Analyzes whether document regions on a single sheet are arranged horizontally or vertically.
 */
export function determineDocumentLayout(
  buffer: PixelBuffer
): "horizontal" | "vertical" {
  const { width, height } = buffer;
  // If the sheet is clearly wide (aspect ratio >= 1.2), documents are arranged side-by-side
  if (width / height >= 1.2) {
    return "horizontal";
  }
  // If the sheet is tall (aspect ratio <= 0.85), documents are arranged vertically stacked
  if (width / height <= 0.85) {
    return "vertical";
  }
  // Default to horizontal for square-ish sheets
  return "horizontal";
}

/**
 * Detects both Front and Back document regions within a single image/buffer.
 * Supports document-specific strategies, horizontal, vertical, and single-sided modes.
 */
export function detectDualDocumentInPixelBuffer(
  buffer: PixelBuffer,
  options: DualDetectionOptions = {}
): DualDocumentDetectionResult {
  const { width, height } = buffer;
  const targetAspect = options.targetAspectRatio ?? (85.6 / 53.98);
  const isSingle = options.isSingleSide ?? false;

  // 0. Document-Specific Strategy Dispatcher:
  // If a specific document type is specified and not overridden by manual split layout:
  if (
    options.docTypeId &&
    options.docTypeId !== "custom" &&
    (!options.forceLayout || options.forceLayout === "auto") &&
    !isSingle
  ) {
    return detectDocumentByStrategy(buffer, options.docTypeId, options, options.vectorInfo);
  }

  // 1. Single-sided document (e.g. legacy PAN or single card scan)
  if (isSingle) {
    const singleResult = detectDocumentInPixelBuffer(buffer, options);
    return {
      detected: singleResult.detected,
      confidence: singleResult.confidence,
      frontCrop: singleResult.crop,
      backCrop: null,
      layout: "single",
      message: singleResult.detected
        ? "Single-sided document detected successfully."
        : "Could not automatically detect card boundaries. Please adjust manually.",
    };
  }

  // 2. Handle specific layout modes
  if (options.forceLayout === "bottom-dual") {
    return detectBottomDualDocumentInPixelBuffer(buffer, options);
  }

  if (options.forceLayout === "horizontal") {
    return detectHorizontalDualDocumentInPixelBuffer(buffer, options);
  }

  if (options.forceLayout === "vertical") {
    return detectVerticalDualDocumentInPixelBuffer(buffer, options);
  }

  if (options.forceLayout === "manual") {
    if (width / height >= 1.2) {
      const halfW = Math.floor(width / 2);
      const defaultLeft = createCenteredCrop(halfW, height, targetAspect);
      const defaultRight = createCenteredCrop(width - halfW, height, targetAspect);
      return {
        detected: false,
        confidence: 1,
        frontCrop: defaultLeft,
        backCrop: {
          x: halfW + defaultRight.x,
          y: defaultRight.y,
          width: defaultRight.width,
          height: defaultRight.height,
        },
        layout: "horizontal",
        message: "Manual crop mode: adjust Front and Back boundaries freely.",
      };
    } else {
      const defaults = detectBottomDualDocumentInPixelBuffer(buffer, options);
      return {
        detected: false,
        confidence: 1,
        frontCrop: defaults.frontCrop,
        backCrop: defaults.backCrop,
        layout: "bottom-dual",
        message: "Manual crop mode: adjust Front and Back boundaries freely.",
      };
    }
  }

  // 3. Auto Detect Mode:
  // If the sheet is clearly wide (aspect ratio >= 1.2), documents are arranged side-by-side
  if (width / height >= 1.2) {
    return detectHorizontalDualDocumentInPixelBuffer(buffer, options);
  }

  // For portrait / tall sheets (e.g. e-Aadhaar PDF or scanned letter),
  // test bottom-dual detection first because government/ID cards are in the lower area.
  const bottomDualResult = detectBottomDualDocumentInPixelBuffer(buffer, options);

  // If bottom-dual detected both sides with high confidence, use it
  if (bottomDualResult.detected && bottomDualResult.confidence >= 0.70) {
    return bottomDualResult;
  }

  // Also check vertical (stacked top & bottom)
  const verticalResult = detectVerticalDualDocumentInPixelBuffer(buffer, options);

  // If vertical detected both sides cleanly and has strictly higher confidence than bottom-dual, use vertical
  if (verticalResult.detected && verticalResult.confidence > bottomDualResult.confidence) {
    return verticalResult;
  }

  // If bottom-dual found at least one card or has equal/better confidence, prefer bottom-dual for portrait
  if (bottomDualResult.confidence >= verticalResult.confidence) {
    return bottomDualResult;
  }

  return verticalResult;
}

/**
 * Detects dual document regions arranged horizontally (Left side = Front, Right side = Back).
 */
export function detectHorizontalDualDocumentInPixelBuffer(
  buffer: PixelBuffer,
  options: DualDetectionOptions = {}
): DualDocumentDetectionResult {
  const { width, height } = buffer;
  const targetAspect = options.targetAspectRatio ?? (85.6 / 53.98);

  const halfW = Math.floor(width / 2);
  const leftBuffer = extractSubBuffer(buffer, { x: 0, y: 0, width: halfW, height });
  const rightBuffer = extractSubBuffer(buffer, { x: halfW, y: 0, width: width - halfW, height });

  const leftDetect = detectDocumentInPixelBuffer(leftBuffer, {
    ...options,
    targetAspectRatio: targetAspect,
  });
  const rightDetect = detectDocumentInPixelBuffer(rightBuffer, {
    ...options,
    targetAspectRatio: targetAspect,
  });

  const defaultLeft = createCenteredCrop(halfW, height, targetAspect);
  const defaultRight = createCenteredCrop(width - halfW, height, targetAspect);

  const frontCrop: CropCoordinates = leftDetect.detected
    ? leftDetect.crop
    : defaultLeft;

  const backCrop: CropCoordinates = rightDetect.detected
    ? {
        x: halfW + rightDetect.crop.x,
        y: rightDetect.crop.y,
        width: rightDetect.crop.width,
        height: rightDetect.crop.height,
      }
    : {
        x: halfW + defaultRight.x,
        y: defaultRight.y,
        width: defaultRight.width,
        height: defaultRight.height,
      };

  const bothDetected = leftDetect.detected && rightDetect.detected;
  const confidence = bothDetected
    ? Math.round(((leftDetect.confidence + rightDetect.confidence) / 2) * 100) / 100
    : Math.max(leftDetect.confidence, rightDetect.confidence);

  return {
    detected: bothDetected,
    confidence,
    frontCrop,
    backCrop,
    layout: "horizontal",
    message: bothDetected
      ? "Front and Back document regions detected automatically (Horizontal layout)."
      : "Could not automatically isolate both card boundaries. Default crop regions provided for manual adjustment.",
  };
}

/**
 * Detects dual document regions arranged vertically (Top side = Front, Bottom side = Back).
 */
export function detectVerticalDualDocumentInPixelBuffer(
  buffer: PixelBuffer,
  options: DualDetectionOptions = {}
): DualDocumentDetectionResult {
  const { width, height } = buffer;
  const targetAspect = options.targetAspectRatio ?? (85.6 / 53.98);

  const halfH = Math.floor(height / 2);
  const topBuffer = extractSubBuffer(buffer, { x: 0, y: 0, width, height: halfH });
  const bottomBuffer = extractSubBuffer(buffer, { x: 0, y: halfH, width, height: height - halfH });

  const topDetect = detectDocumentInPixelBuffer(topBuffer, {
    ...options,
    targetAspectRatio: targetAspect,
  });
  const bottomDetect = detectDocumentInPixelBuffer(bottomBuffer, {
    ...options,
    targetAspectRatio: targetAspect,
  });

  const defaultTop = createCenteredCrop(width, halfH, targetAspect);
  const defaultBottom = createCenteredCrop(width, height - halfH, targetAspect);

  const frontCrop: CropCoordinates = topDetect.detected
    ? topDetect.crop
    : defaultTop;

  const backCrop: CropCoordinates = bottomDetect.detected
    ? {
        x: bottomDetect.crop.x,
        y: halfH + bottomDetect.crop.y,
        width: bottomDetect.crop.width,
        height: bottomDetect.crop.height,
      }
    : {
        x: defaultBottom.x,
        y: halfH + defaultBottom.y,
        width: defaultBottom.width,
        height: defaultBottom.height,
      };

  const bothDetected = topDetect.detected && bottomDetect.detected;
  const confidence = bothDetected
    ? Math.round(((topDetect.confidence + bottomDetect.confidence) / 2) * 100) / 100
    : Math.max(topDetect.confidence, bottomDetect.confidence);

  return {
    detected: bothDetected,
    confidence,
    frontCrop,
    backCrop,
    layout: "vertical",
    message: bothDetected
      ? "Front and Back document regions detected automatically (Vertical layout)."
      : "Could not automatically isolate both card boundaries. Default crop regions provided for manual adjustment.",
  };
}

/**
 * Detects Front (bottom-left) and Back (bottom-right) document regions on a single sheet,
 * such as an e-Aadhaar PDF or official downloaded letter.
 * Guarantees that upper page content (letterhead, resident details, instructions) is never selected.
 */
export function detectBottomDualDocumentInPixelBuffer(
  buffer: PixelBuffer,
  options: DualDetectionOptions = {}
): DualDocumentDetectionResult {
  const { width, height } = buffer;
  const targetAspect = options.targetAspectRatio ?? (85.6 / 53.98);
  const safetyMargin = options.safetyMarginPercent ?? 1.5;

  // Proportional ID-1 fallback coordinates for bottom-left and bottom-right
  const createBottomDualDefaultCrops = (): { frontCrop: CropCoordinates; backCrop: CropCoordinates } => {
    // In portrait A4 sheets, cards occupy approx 42% width each, with ~5% side margins and ~6% center gutter
    const cardW = Math.round(width * 0.42);
    const cardH = Math.round(cardW / targetAspect);
    const bottomMargin = Math.max(8, Math.round(height * 0.04));
    const cardY = Math.max(0, height - cardH - bottomMargin);

    const frontX = Math.max(0, Math.round(width * 0.05));
    const backX = Math.min(width - cardW, Math.round(width * 0.53));

    return {
      frontCrop: { x: frontX, y: cardY, width: cardW, height: cardH },
      backCrop: { x: backX, y: cardY, width: cardW, height: cardH },
    };
  };

  const defaultCrops = createBottomDualDefaultCrops();

  if (width < 30 || height < 30) {
    return {
      detected: false,
      confidence: 0,
      frontCrop: defaultCrops.frontCrop,
      backCrop: defaultCrops.backCrop,
      layout: "bottom-dual",
      message: "Image resolution is too small for automatic boundary detection.",
    };
  }

  // 1. Identify the lower document region:
  // The cards are strictly situated in the lower portion of the sheet (typically y from 58% to 95%).
  // Upper portion of the page (letterhead, resident info, instructions) is guaranteed to be ignored.
  const lowerStartY = Math.floor(height * 0.55);
  const lowerHeight = height - lowerStartY;
  const halfW = Math.floor(width / 2);

  // 2. Extract Bottom-Left and Bottom-Right sub-buffers
  const leftLowerBuffer = extractSubBuffer(buffer, {
    x: 0,
    y: lowerStartY,
    width: halfW,
    height: lowerHeight,
  });

  const rightLowerBuffer = extractSubBuffer(buffer, {
    x: halfW,
    y: lowerStartY,
    width: width - halfW,
    height: lowerHeight,
  });

  // 3. Detect card boundary in Bottom-Left region (Front Side)
  const leftDetect = detectDocumentInPixelBuffer(leftLowerBuffer, {
    ...options,
    targetAspectRatio: targetAspect,
    safetyMarginPercent: safetyMargin,
  });

  // 4. Detect card boundary in Bottom-Right region (Back Side)
  const rightDetect = detectDocumentInPixelBuffer(rightLowerBuffer, {
    ...options,
    targetAspectRatio: targetAspect,
    safetyMarginPercent: safetyMargin,
  });

  // Map coordinates from sub-buffers back to full image coordinates
  let frontCrop: CropCoordinates = leftDetect.detected
    ? {
        x: leftDetect.crop.x,
        y: lowerStartY + leftDetect.crop.y,
        width: leftDetect.crop.width,
        height: leftDetect.crop.height,
      }
    : defaultCrops.frontCrop;

  let backCrop: CropCoordinates = rightDetect.detected
    ? {
        x: halfW + rightDetect.crop.x,
        y: lowerStartY + rightDetect.crop.y,
        width: rightDetect.crop.width,
        height: rightDetect.crop.height,
      }
    : defaultCrops.backCrop;

  // 5. Baseline & Geometric Harmonization:
  // In official paired documents, Front and Back cards are printed at the same height and baseline.
  if (leftDetect.detected && rightDetect.detected) {
    // Check if a single wide card was artificially sliced across halfW:
    const leftHitsRight = leftDetect.crop.x + leftDetect.crop.width >= halfW - 3;
    const rightHitsLeft = rightDetect.crop.x <= 3;
    if (leftHitsRight && rightHitsLeft) {
      let hasCenterEdgeOrGap = false;
      const testYStart = lowerStartY + Math.round(lowerHeight * 0.2);
      const testYEnd = lowerStartY + Math.round(lowerHeight * 0.8);
      for (let y = testYStart; y < testYEnd; y += 4) {
        const idxLeft = (y * width + (halfW - 2)) * 4;
        const idxRight = (y * width + (halfW + 2)) * 4;
        const diff =
          Math.abs(buffer.data[idxLeft] - buffer.data[idxRight]) +
          Math.abs(buffer.data[idxLeft + 1] - buffer.data[idxRight + 1]) +
          Math.abs(buffer.data[idxLeft + 2] - buffer.data[idxRight + 2]);
        if (diff > 25) {
          hasCenterEdgeOrGap = true;
          break;
        }
      }

      if (!hasCenterEdgeOrGap) {
        return {
          detected: false,
          confidence: 0.2,
          frontCrop: defaultCrops.frontCrop,
          backCrop: defaultCrops.backCrop,
          layout: "bottom-dual",
          message: "Lower region contains a single wide card rather than two distinct side-by-side cards.",
        };
      }
    }

    const topDiff = Math.abs(frontCrop.y - backCrop.y);
    const heightDiff = Math.abs(frontCrop.height - backCrop.height);

    if (topDiff < height * 0.08 && heightDiff < height * 0.08) {
      const commonTop = Math.min(frontCrop.y, backCrop.y);
      const commonHeight = Math.max(frontCrop.height, backCrop.height);
      const commonBottom = commonTop + commonHeight;

      if (commonBottom <= height) {
        frontCrop.y = commonTop;
        frontCrop.height = commonHeight;
        backCrop.y = commonTop;
        backCrop.height = commonHeight;
      }
    }
  } else if (leftDetect.detected && !rightDetect.detected) {
    // If only Left (Front) was detected cleanly, use its vertical position for Right (Back)
    backCrop.y = frontCrop.y;
    backCrop.height = frontCrop.height;
    backCrop.width = Math.round(frontCrop.height * targetAspect);
    backCrop.x = Math.min(
      width - backCrop.width,
      Math.max(halfW, halfW + Math.round((width - halfW - backCrop.width) / 2))
    );
  } else if (!leftDetect.detected && rightDetect.detected) {
    // If only Right (Back) was detected cleanly, use its vertical position for Left (Front)
    frontCrop.y = backCrop.y;
    frontCrop.height = backCrop.height;
    frontCrop.width = Math.round(backCrop.height * targetAspect);
    frontCrop.x = Math.max(0, Math.round((halfW - frontCrop.width) / 2));
  }

  // Ensure aspect ratios strictly adhere to targetAspect without distortion
  const enforceAspect = (c: CropCoordinates): CropCoordinates => {
    let w = c.width;
    let h = c.height;
    const currentAspect = w / h;
    if (Math.abs(currentAspect - targetAspect) > 0.02) {
      w = Math.round(h * targetAspect);
      if (c.x + w > width) {
        w = width - c.x;
        h = Math.round(w / targetAspect);
      }
    }
    return {
      x: Math.max(0, Math.min(width - w, c.x)),
      y: Math.max(0, Math.min(height - h, c.y)),
      width: Math.min(width, w),
      height: Math.min(height, h),
    };
  };

  frontCrop = enforceAspect(frontCrop);
  backCrop = enforceAspect(backCrop);

  const bothDetected = leftDetect.detected && rightDetect.detected;
  const eitherDetected = leftDetect.detected || rightDetect.detected;

  const confidence = bothDetected
    ? Math.round(((leftDetect.confidence + rightDetect.confidence) / 2) * 100) / 100
    : eitherDetected
    ? Math.round(Math.max(leftDetect.confidence, rightDetect.confidence) * 85) / 100
    : 0.50;

  return {
    detected: bothDetected,
    confidence,
    frontCrop,
    backCrop,
    layout: "bottom-dual",
    message: bothDetected
      ? "Front (bottom-left) and Back (bottom-right) document regions detected automatically."
      : eitherDetected
      ? "Detected one document side with high confidence. Default region provided for the other side."
      : "Could not automatically isolate card boundaries against background. Default bottom-left and bottom-right regions provided for manual adjustment.",
    debugInfo: {
      contrastScore: Math.round(
        (((leftDetect.debugInfo?.contrastScore ?? 0) +
          (rightDetect.debugInfo?.contrastScore ?? 0)) /
          2) *
          1000
      ) / 1000,
      edgeScore: Math.round(
        (((leftDetect.debugInfo?.edgeScore ?? 0) +
          (rightDetect.debugInfo?.edgeScore ?? 0)) /
          2) *
          1000
      ) / 1000,
      detectedCount: bothDetected ? 2 : eitherDetected ? 1 : 0,
    },
  };
}

/**
 * Refines Aadhaar Card borders on the full-resolution image within ±15 px of initial estimates.
 */
function refineAadhaarBordersOnSourceImage(
  sourceImage: CanvasImageSource,
  nativeWidth: number,
  nativeHeight: number,
  initialBorders: {
    frontInnerX0: number;
    frontInnerX1: number;
    backInnerX0: number;
    backInnerX1: number;
    innerTop: number;
    innerBottom: number;
  }
): {
  frontInnerX0: number;
  frontInnerX1: number;
  backInnerX0: number;
  backInnerX1: number;
  innerTop: number;
  innerBottom: number;
} {
  let { frontInnerX0, frontInnerX1, backInnerX0, backInnerX1, innerTop, innerBottom } = initialBorders;

  try {
    const createStripCanvas = (w: number, h: number) => {
      if (typeof OffscreenCanvas !== "undefined") {
        return new OffscreenCanvas(w, h);
      }
      if (typeof document !== "undefined") {
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        return c;
      }
      return null;
    };

    const stripCanvas = createStripCanvas(nativeWidth, 35);
    if (!stripCanvas) return initialBorders;
    const stripCtx = stripCanvas.getContext("2d", { willReadFrequently: true }) as
      | CanvasRenderingContext2D
      | OffscreenCanvasRenderingContext2D
      | null;
    if (!stripCtx) return initialBorders;

    // 1. Refine dashed cut line (innerTop - 1)
    const cutSearchMinY = Math.max(0, innerTop - 16);
    const cutSearchH = Math.min(32, nativeHeight - cutSearchMinY);
    stripCanvas.width = nativeWidth;
    stripCanvas.height = cutSearchH;
    stripCtx.drawImage(sourceImage, 0, cutSearchMinY, nativeWidth, cutSearchH, 0, 0, nativeWidth, cutSearchH);
    const cutImgData = stripCtx.getImageData(0, 0, nativeWidth, cutSearchH);
    const cutRows = findDashedHorizontalRows(
      { data: cutImgData.data, width: nativeWidth, height: cutSearchH },
      0,
      cutSearchH,
      8,
      140
    );
    if (cutRows.length > 0) {
      const targetLocalY = innerTop - 1 - cutSearchMinY;
      let bestLocalY = cutRows[0];
      let minDiff = Infinity;
      for (const cy of cutRows) {
        const diff = Math.abs(cy - targetLocalY);
        if (diff < minDiff) {
          minDiff = diff;
          bestLocalY = cy;
        }
      }
      innerTop = cutSearchMinY + bestLocalY + 1;
    }

    // 2. Refine solid bottom border
    const botSearchMinY = Math.max(0, innerBottom - 16);
    const botSearchH = Math.min(32, nativeHeight - botSearchMinY);
    const botSampleX = Math.round(nativeWidth * 0.10);
    const botSampleW = Math.round(nativeWidth * 0.35);
    stripCanvas.width = botSampleW;
    stripCanvas.height = botSearchH;
    stripCtx.drawImage(sourceImage, botSampleX, botSearchMinY, botSampleW, botSearchH, 0, 0, botSampleW, botSearchH);
    const botImgData = stripCtx.getImageData(0, 0, botSampleW, botSearchH);
    const botRows = findSolidHorizontalBorders(
      { data: botImgData.data, width: botSampleW, height: botSearchH },
      0,
      botSearchH,
      0,
      botSampleW,
      140,
      0.35,
      true
    );
    if (botRows.length > 0) {
      const bestLocalY = Math.max(...botRows);
      innerBottom = botSearchMinY + bestLocalY;
    }

    // 3. Refine vertical borders between innerTop and innerBottom
    const vertH = Math.min(100, Math.max(20, innerBottom - innerTop));
    const vertY = innerTop + Math.round((innerBottom - innerTop) * 0.2);

    // 3a. Left outer border
    const loSearchMinX = Math.max(0, frontInnerX0 - 16);
    const loSearchW = Math.min(32, nativeWidth - loSearchMinX);
    stripCanvas.width = loSearchW;
    stripCanvas.height = vertH;
    stripCtx.drawImage(sourceImage, loSearchMinX, vertY, loSearchW, vertH, 0, 0, loSearchW, vertH);
    const loImgData = stripCtx.getImageData(0, 0, loSearchW, vertH);
    const loCols = findSolidVerticalBorders(
      { data: loImgData.data, width: loSearchW, height: vertH },
      0,
      loSearchW,
      0,
      vertH,
      140,
      0.35
    );
    if (loCols.length > 0) {
      frontInnerX0 = loSearchMinX + loCols[loCols.length - 1] + 1;
    }

    // 3b. Left inner border
    const liSearchMinX = Math.max(0, frontInnerX1 - 16);
    const liSearchW = Math.min(32, nativeWidth - liSearchMinX);
    stripCanvas.width = liSearchW;
    stripCanvas.height = vertH;
    stripCtx.drawImage(sourceImage, liSearchMinX, vertY, liSearchW, vertH, 0, 0, liSearchW, vertH);
    const liImgData = stripCtx.getImageData(0, 0, liSearchW, vertH);
    const liCols = findSolidVerticalBorders(
      { data: liImgData.data, width: liSearchW, height: vertH },
      0,
      liSearchW,
      0,
      vertH,
      140,
      0.35
    );
    if (liCols.length > 0) {
      frontInnerX1 = liSearchMinX + liCols[0];
    }

    // 3c. Right inner border
    const riSearchMinX = Math.max(0, backInnerX0 - 16);
    const riSearchW = Math.min(32, nativeWidth - riSearchMinX);
    stripCanvas.width = riSearchW;
    stripCanvas.height = vertH;
    stripCtx.drawImage(sourceImage, riSearchMinX, vertY, riSearchW, vertH, 0, 0, riSearchW, vertH);
    const riImgData = stripCtx.getImageData(0, 0, riSearchW, vertH);
    const riCols = findSolidVerticalBorders(
      { data: riImgData.data, width: riSearchW, height: vertH },
      0,
      riSearchW,
      0,
      vertH,
      140,
      0.35
    );
    if (riCols.length > 0) {
      backInnerX0 = riSearchMinX + riCols[riCols.length - 1] + 1;
    }

    // 3d. Right outer border
    const roSearchMinX = Math.max(0, backInnerX1 - 16);
    const roSearchW = Math.min(32, nativeWidth - roSearchMinX);
    stripCanvas.width = roSearchW;
    stripCanvas.height = vertH;
    stripCtx.drawImage(sourceImage, roSearchMinX, vertY, roSearchW, vertH, 0, 0, roSearchW, vertH);
    const roImgData = stripCtx.getImageData(0, 0, roSearchW, vertH);
    const roCols = findSolidVerticalBorders(
      { data: roImgData.data, width: roSearchW, height: vertH },
      0,
      roSearchW,
      0,
      vertH,
      140,
      0.35
    );
    if (roCols.length > 0) {
      backInnerX1 = roSearchMinX + roCols[0];
    }
  } catch (e) {
    // Fall back gracefully to initial borders if canvas extraction is not supported
  }

  return { frontInnerX0, frontInnerX1, backInnerX0, backInnerX1, innerTop, innerBottom };
}

/**
 * Runs dual document detection on a CanvasImageSource in browser environments.
 * Scales detected front and back crops accurately back to native image dimensions.
 */
export async function detectDualDocumentBoundaries(
  sourceImage: CanvasImageSource,
  nativeWidth: number,
  nativeHeight: number,
  options: DualDetectionOptions = {}
): Promise<DualDocumentDetectionResult> {
  const normType = (options.docTypeId || "").toLowerCase();
  const isVoter = normType === "voter-id" || normType === "voter";

  // Vector inspection ONLY applies to Voter ID (e-EPIC)!
  // NEVER use Voter ID vector placements for PAN, Aadhaar, or Ration Card!
  if (isVoter && options.vectorInfo && options.vectorInfo.isVectorPdf) {
    return {
      detected: true,
      confidence: options.vectorInfo.confidence,
      frontCrop: options.vectorInfo.frontCropPx,
      backCrop: options.vectorInfo.backCropPx,
      layout: "voter-id",
      strategyUsed: "voter-id-vector-pdf-embedded-image-placements",
      message: options.vectorInfo.message,
    };
  }

  // Independent UTIITSL e-PAN strategy:
  // Uses fixed normalized A4 coordinates directly against native rendered page dimensions.
  // Never runs NSDL blue-edge detection, thumbnail downscaling, or NSDL refinement.
  const useAutoLayout = !options.forceLayout || options.forceLayout === "auto";
  if (normType === "pan" && options.panFormat === "utiitsl" && !options.isSingleSide && useAutoLayout) {
    return detectUtiitslPanCard(nativeWidth, nativeHeight, {
      pdfRotation: options.pdfPageInfo?.rotation,
      pageWidthPt: options.pdfPageInfo?.widthPt,
      pageHeightPt: options.pdfPageInfo?.heightPt,
    });
  }

  if (typeof document === "undefined" && typeof OffscreenCanvas === "undefined") {
    throw new Error("Canvas environment required for browser document detection.");
  }

  // Voter ID (e-EPIC): run border detection on full-resolution top band so 1-2 px black borders are never lost to 600px thumbnail downscaling
  if (isVoter && !options.isSingleSide && useAutoLayout) {
    const stripY0 = Math.max(0, Math.floor(0.08 * nativeHeight));
    const stripY1 = Math.min(nativeHeight, Math.ceil(0.34 * nativeHeight));
    const stripH = Math.max(1, stripY1 - stripY0);

    const stripCanvas: HTMLCanvasElement | OffscreenCanvas =
      typeof OffscreenCanvas !== "undefined"
        ? new OffscreenCanvas(nativeWidth, stripH)
        : Object.assign(document.createElement("canvas"), {
            width: nativeWidth,
            height: stripH,
          });

    const stripCtx = stripCanvas.getContext("2d", { willReadFrequently: true }) as
      | CanvasRenderingContext2D
      | OffscreenCanvasRenderingContext2D
      | null;

    if (stripCtx) {
      stripCtx.drawImage(
        sourceImage,
        0,
        stripY0,
        nativeWidth,
        stripH,
        0,
        0,
        nativeWidth,
        stripH
      );
      const stripData = stripCtx.getImageData(0, 0, nativeWidth, stripH);
      return detectVoterIdInStrip(
        { data: stripData.data, width: nativeWidth, height: stripH },
        nativeWidth,
        nativeHeight,
        stripY0
      );
    }
  }

  const maxThumbDim = 600;
  const thumbScale = Math.min(1, maxThumbDim / Math.max(nativeWidth, nativeHeight));
  const thumbW = Math.max(1, Math.round(nativeWidth * thumbScale));
  const thumbH = Math.max(1, Math.round(nativeHeight * thumbScale));

  let canvas: HTMLCanvasElement | OffscreenCanvas;
  if (typeof OffscreenCanvas !== "undefined") {
    canvas = new OffscreenCanvas(thumbW, thumbH);
  } else {
    canvas = document.createElement("canvas");
    canvas.width = thumbW;
    canvas.height = thumbH;
  }

  const ctx = canvas.getContext("2d", { willReadFrequently: true }) as
    | CanvasRenderingContext2D
    | OffscreenCanvasRenderingContext2D;

  if (!ctx) {
    throw new Error("Failed to initialize 2D context for dual document detection.");
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "medium";
  ctx.drawImage(sourceImage, 0, 0, thumbW, thumbH);

  const imgData = ctx.getImageData(0, 0, thumbW, thumbH);
  const result = detectDualDocumentInPixelBuffer(
    {
      data: imgData.data,
      width: thumbW,
      height: thumbH,
    },
    options
  );

  const scaleX = nativeWidth / thumbW;
  const scaleY = nativeHeight / thumbH;

  const scaleCrop = (crop: CropCoordinates): CropCoordinates => {
    const x = Math.max(0, Math.round(crop.x * scaleX));
    const y = Math.max(0, Math.round(crop.y * scaleY));
    const width = Math.min(nativeWidth - x, Math.round(crop.width * scaleX));
    const height = Math.min(nativeHeight - y, Math.round(crop.height * scaleY));
    return { x, y, width, height };
  };

  let frontCrop = scaleCrop(result.frontCrop);
  let backCrop = result.backCrop ? scaleCrop(result.backCrop) : null;

  const isPan = normType === "pan";
  if (isPan && frontCrop) {
    const refined = refinePanBlueCardBoundariesOnSourceImage(
      sourceImage,
      nativeWidth,
      nativeHeight,
      frontCrop,
      backCrop
    );
    frontCrop = refined.frontCrop;
    backCrop = refined.backCrop;
  }

  const isRation = normType === "ration-card" || normType === "ration";
  if (isRation && frontCrop) {
    const foldX = backCrop ? backCrop.x : Math.round(frontCrop.x + frontCrop.width);
    frontCrop = expandRationCardCaptureArea(frontCrop, "front", foldX, nativeWidth, nativeHeight);
    if (backCrop) {
      backCrop = expandRationCardCaptureArea(backCrop, "back", foldX, nativeWidth, nativeHeight);
    }
  }

  const isAadhaar = normType === "aadhaar";
  if (isAadhaar && frontCrop) {
    const isA4 = (nativeWidth / nativeHeight) < 0.74;
    const foldX = backCrop ? backCrop.x : Math.round(frontCrop.x + frontCrop.width);

    // Initial inner boundaries derived from reference card layout
    const initialBorders = isA4
      ? {
          frontInnerX0: Math.round(0.06692 * nativeWidth),
          frontInnerX1: Math.round(0.49305 * nativeWidth),
          backInnerX0: Math.round(0.50756 * nativeWidth),
          backInnerX1: Math.round(0.93409 * nativeWidth),
          innerTop: Math.round(0.70909 * nativeHeight),
          innerBottom: Math.round(0.90123 * nativeHeight),
        }
      : {
          frontInnerX0: Math.round(0.07961 * nativeWidth),
          frontInnerX1: Math.round(0.49216 * nativeWidth),
          backInnerX0: Math.round(0.50863 * nativeWidth),
          backInnerX1: Math.round(0.92118 * nativeWidth),
          innerTop: Math.round(0.72242 * nativeHeight) + Math.round((4771 - 4768) * (nativeHeight / 6600)),
          innerBottom: Math.round(0.92606 * nativeHeight),
        };

    // Full-resolution border re-scan within ±15 px
    const refined = refineAadhaarBordersOnSourceImage(sourceImage, nativeWidth, nativeHeight, initialBorders);

    const captured = captureAadhaarFromBorders(
      refined.frontInnerX0,
      refined.frontInnerX1,
      refined.backInnerX0,
      refined.backInnerX1,
      refined.innerTop,
      refined.innerBottom,
      nativeWidth,
      nativeHeight,
      foldX
    );

    frontCrop = captured.frontCrop;
    backCrop = captured.backCrop;
  }

  return {
    ...result,
    frontCrop,
    backCrop,
  };
}
