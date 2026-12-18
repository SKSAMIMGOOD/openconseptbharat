/**
 * Target-KB & Quality-First Image Compression Engine (Phase 5)
 *
 * Pure, UI-independent compression search & validation module:
 * - Reuses exportCanvasToBlob() (including DPI metadata overhead in Blob.size)
 * - Binary search over quality [minSafeQuality .. 1.0] tracking all candidates
 * - Selects highest-quality valid observed candidate
 * - Respects PNG lossless behavior without fake quality sliders
 * - Supports cancellation/stale-job protection
 */

import type { SupportedImageFormat } from "../../types/image-engine.ts";
import type {
  CompressionQualityMode,
  CompressionSizeMode,
} from "../../types/image-resizer.ts";
import { DEFAULT_EXPORT_QUALITY, exportCanvasToBlob } from "./exporter.ts";
import type { AnyCanvas } from "./transform.ts";

export const BYTES_PER_KB = 1024;
export const DEFAULT_MIN_SAFE_QUALITY = 0.35;
export const SMART_NO_TARGET_QUALITY = DEFAULT_EXPORT_QUALITY; // 0.92
export const MAX_COMPRESSION_ITERATIONS = 9;

export type QualityTier = "excellent" | "good" | "reduced" | "warning";

export type CompressionStatus =
  | "success"
  | "below_min"
  | "above_max"
  | "target_unreachable"
  | "target_unreachable_for_lossless_format"
  | "no_target";

export interface CompressionCandidate {
  quality: number;
  sizeBytes: number;
  blob: Blob;
}

export interface TargetCompressionInput {
  canvas: AnyCanvas | null;
  format: SupportedImageFormat;
  sizeMode: CompressionSizeMode;
  minBytes?: number;
  maxBytes?: number;
  qualityMode: CompressionQualityMode;
  /** 1..100 when qualityMode === "manual" */
  manualQuality?: number;
  dpi?: number;
  backgroundColor?: string;
  minSafeQuality?: number;
  maxIterations?: number;
  isCancelled?: () => boolean;
  /** Optional encoder override for deterministic unit testing */
  encodeFn?: (quality: number | undefined) => Promise<Blob>;
}

export interface TargetCompressionResult {
  blob: Blob;
  sizeBytes: number;
  format: SupportedImageFormat;
  qualityUsed: number | null;
  qualityTier: QualityTier | null;
  iterations: number;
  status: CompressionStatus;
  warning?: string;
}

export function kbToBytes(kb: number): number {
  return Math.round(kb * BYTES_PER_KB);
}

export function bytesToKb(bytes: number): number {
  return bytes / BYTES_PER_KB;
}

export function getQualityTier(quality: number): QualityTier {
  if (quality >= 0.85) return "excellent";
  if (quality >= 0.7) return "good";
  if (quality >= 0.5) return "reduced";
  return "warning";
}

export function validateCompressionRange(
  sizeMode: CompressionSizeMode,
  maxSizeKB: number,
  minRangeKB: number,
  maxRangeKB: number
): string | null {
  if (sizeMode === "max") {
    if (!Number.isFinite(maxSizeKB) || maxSizeKB <= 0) {
      return "Maximum size must be greater than 0 KB.";
    }
  } else if (sizeMode === "range") {
    if (!Number.isFinite(minRangeKB) || minRangeKB <= 0) {
      return "Minimum size must be greater than 0 KB.";
    }
    if (!Number.isFinite(maxRangeKB) || maxRangeKB <= 0) {
      return "Maximum size must be greater than 0 KB.";
    }
    if (minRangeKB > maxRangeKB) {
      return "Minimum KB cannot exceed Maximum KB.";
    }
  }
  return null;
}

/**
 * Compresses a pre-rendered canvas to satisfy target size / quality settings.
 * Never alters canvas dimensions or output format.
 */
export async function compressCanvasToTargetSize(
  input: TargetCompressionInput
): Promise<TargetCompressionResult> {
  const {
    canvas,
    format,
    sizeMode,
    minBytes = 0,
    maxBytes = 0,
    qualityMode,
    manualQuality = 92,
    dpi,
    backgroundColor,
    minSafeQuality = DEFAULT_MIN_SAFE_QUALITY,
    maxIterations = MAX_COMPRESSION_ITERATIONS,
    isCancelled,
    encodeFn,
  } = input;

  const encode = async (quality: number | undefined): Promise<Blob> => {
    if (encodeFn) {
      return encodeFn(quality);
    }
    if (!canvas) {
      throw new Error("No rendered canvas available for encoding.");
    }
    return exportCanvasToBlob(canvas, {
      format,
      quality,
      dpi,
      backgroundColor,
    });
  };

  const checkCancelled = () => {
    if (isCancelled?.()) {
      throw new Error("COMPRESSION_CANCELLED");
    }
  };

  // 1. PNG is strictly lossless: encode once, never run quality iterations
  if (format === "image/png") {
    checkCancelled();
    const blob = await encode(undefined);
    const sizeBytes = blob.size;

    if (sizeMode === "none") {
      return {
        blob,
        sizeBytes,
        format,
        qualityUsed: null,
        qualityTier: null,
        iterations: 1,
        status: "no_target",
      };
    }

    if (sizeMode === "max") {
      if (sizeBytes <= maxBytes) {
        return {
          blob,
          sizeBytes,
          format,
          qualityUsed: null,
          qualityTier: null,
          iterations: 1,
          status: "success",
        };
      }
      return {
        blob,
        sizeBytes,
        format,
        qualityUsed: null,
        qualityTier: null,
        iterations: 1,
        status: "target_unreachable_for_lossless_format",
        warning:
          "PNG uses lossless encoding and cannot be reduced to this target without changing dimensions or format.",
      };
    }

    // sizeMode === "range"
    if (sizeBytes >= minBytes && sizeBytes <= maxBytes) {
      return {
        blob,
        sizeBytes,
        format,
        qualityUsed: null,
        qualityTier: null,
        iterations: 1,
        status: "success",
      };
    }
    if (sizeBytes < minBytes) {
      return {
        blob,
        sizeBytes,
        format,
        qualityUsed: null,
        qualityTier: null,
        iterations: 1,
        status: "below_min",
        warning: `PNG output is ${bytesToKb(sizeBytes).toFixed(1)} KB, below your requested minimum of ${bytesToKb(minBytes).toFixed(0)} KB.`,
      };
    }
    return {
      blob,
      sizeBytes,
      format,
      qualityUsed: null,
      qualityTier: null,
      iterations: 1,
      status: "target_unreachable_for_lossless_format",
      warning:
        "PNG uses lossless encoding and cannot be reduced to this target without changing dimensions or format.",
    };
  }

  // 2. Lossy formats (JPEG / WebP)
  const clampedManual = Math.max(0.05, Math.min(1.0, manualQuality / 100));

  // No target size mode: single encode at chosen quality
  if (sizeMode === "none") {
    checkCancelled();
    const targetQuality =
      qualityMode === "manual" ? clampedManual : SMART_NO_TARGET_QUALITY;
    const blob = await encode(targetQuality);
    return {
      blob,
      sizeBytes: blob.size,
      format,
      qualityUsed: targetQuality,
      qualityTier: getQualityTier(targetQuality),
      iterations: 1,
      status: "no_target",
    };
  }

  // Manual quality mode with target size: encode once at exact manual quality and validate
  if (qualityMode === "manual") {
    checkCancelled();
    const blob = await encode(clampedManual);
    const sizeBytes = blob.size;
    const tier = getQualityTier(clampedManual);

    if (sizeMode === "max") {
      if (sizeBytes <= maxBytes) {
        return {
          blob,
          sizeBytes,
          format,
          qualityUsed: clampedManual,
          qualityTier: tier,
          iterations: 1,
          status: "success",
        };
      }
      return {
        blob,
        sizeBytes,
        format,
        qualityUsed: clampedManual,
        qualityTier: tier,
        iterations: 1,
        status: "above_max",
        warning: `Manual quality (${Math.round(clampedManual * 100)}%) produced ${bytesToKb(sizeBytes).toFixed(1)} KB, which exceeds the ${bytesToKb(maxBytes).toFixed(0)} KB maximum.`,
      };
    }

    // sizeMode === "range"
    if (sizeBytes >= minBytes && sizeBytes <= maxBytes) {
      return {
        blob,
        sizeBytes,
        format,
        qualityUsed: clampedManual,
        qualityTier: tier,
        iterations: 1,
        status: "success",
      };
    }
    if (sizeBytes < minBytes) {
      return {
        blob,
        sizeBytes,
        format,
        qualityUsed: clampedManual,
        qualityTier: tier,
        iterations: 1,
        status: "below_min",
        warning: `Manual quality (${Math.round(clampedManual * 100)}%) produced ${bytesToKb(sizeBytes).toFixed(1)} KB, below the ${bytesToKb(minBytes).toFixed(0)} KB minimum.`,
      };
    }
    return {
      blob,
      sizeBytes,
      format,
      qualityUsed: clampedManual,
      qualityTier: tier,
      iterations: 1,
      status: "above_max",
      warning: `Manual quality (${Math.round(clampedManual * 100)}%) produced ${bytesToKb(sizeBytes).toFixed(1)} KB, above the ${bytesToKb(maxBytes).toFixed(0)} KB maximum.`,
    };
  }

  // 3. Smart quality search (JPEG / WebP with max or range target)
  const candidates: CompressionCandidate[] = [];
  let iterations = 0;

  const testQuality = async (q: number): Promise<CompressionCandidate> => {
    checkCancelled();
    const roundedQ = Math.round(q * 1000) / 1000;
    const blob = await encode(roundedQ);
    iterations += 1;
    const candidate = { quality: roundedQ, sizeBytes: blob.size, blob };
    candidates.push(candidate);
    return candidate;
  };

  // Step A: Test maximum quality (1.0) first — avoid reducing quality unnecessarily
  const maxQCandidate = await testQuality(1.0);
  if (sizeMode === "max" && maxQCandidate.sizeBytes <= maxBytes) {
    return {
      blob: maxQCandidate.blob,
      sizeBytes: maxQCandidate.sizeBytes,
      format,
      qualityUsed: maxQCandidate.quality,
      qualityTier: getQualityTier(maxQCandidate.quality),
      iterations,
      status: "success",
    };
  }

  if (sizeMode === "range") {
    if (
      maxQCandidate.sizeBytes >= minBytes &&
      maxQCandidate.sizeBytes <= maxBytes
    ) {
      return {
        blob: maxQCandidate.blob,
        sizeBytes: maxQCandidate.sizeBytes,
        format,
        qualityUsed: maxQCandidate.quality,
        qualityTier: getQualityTier(maxQCandidate.quality),
        iterations,
        status: "success",
      };
    }
    if (maxQCandidate.sizeBytes < minBytes) {
      return {
        blob: maxQCandidate.blob,
        sizeBytes: maxQCandidate.sizeBytes,
        format,
        qualityUsed: maxQCandidate.quality,
        qualityTier: getQualityTier(maxQCandidate.quality),
        iterations,
        status: "below_min",
        warning: `Highest-quality output is ${bytesToKb(maxQCandidate.sizeBytes).toFixed(1)} KB, below your requested minimum of ${bytesToKb(minBytes).toFixed(0)} KB.`,
      };
    }
  }

  // Step B: Test minimum safe quality floor — guard against extreme degradation
  const minQCandidate = await testQuality(minSafeQuality);
  if (minQCandidate.sizeBytes > maxBytes) {
    return {
      blob: minQCandidate.blob,
      sizeBytes: minQCandidate.sizeBytes,
      format,
      qualityUsed: minQCandidate.quality,
      qualityTier: getQualityTier(minQCandidate.quality),
      iterations,
      status: "target_unreachable",
      warning: `The requested file size (${bytesToKb(maxBytes).toFixed(0)} KB) cannot be reached at the minimum safe compression quality (${Math.round(minSafeQuality * 100)}%).`,
    };
  }

  // Step C: Binary search over [minSafeQuality, 1.0] tracking every candidate
  let low = minSafeQuality;
  let high = 1.0;

  while (iterations < maxIterations && high - low >= 0.01) {
    const mid = (low + high) / 2;
    const cand = await testQuality(mid);

    if (cand.sizeBytes <= maxBytes) {
      low = cand.quality;
    } else {
      high = cand.quality;
    }
  }

  // Step D: Select the highest-quality valid observed candidate
  let best: CompressionCandidate | undefined;
  let status: CompressionStatus = "success";
  let warning: string | undefined;

  if (sizeMode === "range") {
    const inRange = candidates.filter(
      (c) => c.sizeBytes >= minBytes && c.sizeBytes <= maxBytes
    );
    if (inRange.length > 0) {
      inRange.sort((a, b) => b.quality - a.quality || b.sizeBytes - a.sizeBytes);
      best = inRange[0];
    } else {
      // Fallback: highest quality <= maxBytes (may be below minBytes)
      const underMax = candidates.filter((c) => c.sizeBytes <= maxBytes);
      underMax.sort((a, b) => b.quality - a.quality || b.sizeBytes - a.sizeBytes);
      best = underMax[0] ?? minQCandidate;
      if (best.sizeBytes < minBytes) {
        status = "below_min";
        warning = `Closest valid output is ${bytesToKb(best.sizeBytes).toFixed(1)} KB, below your requested minimum of ${bytesToKb(minBytes).toFixed(0)} KB.`;
      }
    }
  } else {
    const underMax = candidates.filter((c) => c.sizeBytes <= maxBytes);
    underMax.sort((a, b) => b.quality - a.quality || b.sizeBytes - a.sizeBytes);
    best = underMax[0] ?? minQCandidate;
  }

  // Step E: Document/signature readability safeguard
  if (!warning && best.quality < 0.5) {
    warning =
      "Target reached, but compression is strong. Zoom in and verify text/signature clarity before downloading.";
  }

  return {
    blob: best.blob,
    sizeBytes: best.sizeBytes,
    format,
    qualityUsed: best.quality,
    qualityTier: getQualityTier(best.quality),
    iterations,
    status,
    warning,
  };
}
