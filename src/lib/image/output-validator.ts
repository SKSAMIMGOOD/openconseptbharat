/**
 * Pure Output Validation & Result Interpretation Engine (Phase 6)
 *
 * Derives structured validation checks (dimensions, MIME/format, file size,
 * quality interpretation, and stale-state) from processed output vs user constraints.
 * Zero UI dependencies; strictly testable in Node or browser.
 */

import type { SupportedImageFormat } from "../../types/image-engine.ts";
import type {
  CompressionSizeMode,
  ResizeUnit,
} from "../../types/image-resizer.ts";
import {
  BYTES_PER_KB,
  bytesToKb,
  type CompressionStatus,
  type QualityTier,
} from "./target-compression.ts";

export type ValidationItemSeverity = "success" | "info" | "warning" | "error";

export interface ValidationCheckItem {
  id: "dimensions" | "format" | "fileSize" | "quality";
  severity: ValidationItemSeverity;
  label: string;
  detail: string;
}

export interface OutputValidationInput {
  isStale: boolean;
  hasError: boolean;
  errorMessage?: string | null;

  expectedWidth: number;
  expectedHeight: number;
  actualWidth: number;
  actualHeight: number;

  requestedFormat: SupportedImageFormat;
  actualBlobMime: string;

  sizeMode: CompressionSizeMode;
  maxSizeKB: number;
  minRangeKB: number;
  maxRangeKB: number;
  actualSizeBytes: number;

  compressionStatus: CompressionStatus;
  qualityUsed: number | null;
  qualityTier: QualityTier | null;
  engineWarning?: string | null;

  resizeEnabled: boolean;
  resizeWidth: number;
  resizeHeight: number;
  resizeUnit: ResizeUnit;
  dpi: number;
}

export interface OutputValidationSummary {
  overallSeverity: "stale" | "error" | "warning" | "info" | "success";
  headline: string;
  checks: ValidationCheckItem[];
  suggestions: string[];
  dpiDisplay: string;
  physicalDisplay: string | null;
}

function formatFormatName(mime: string): string {
  switch (mime) {
    case "image/jpeg":
      return "JPEG";
    case "image/png":
      return "PNG";
    case "image/webp":
      return "WebP";
    default:
      return mime || "Unknown";
  }
}

export function validateProcessedOutput(
  input: OutputValidationInput
): OutputValidationSummary {
  if (input.hasError) {
    return {
      overallSeverity: "error",
      headline: input.errorMessage || "Unable to process this image.",
      checks: [],
      suggestions: [],
      dpiDisplay: `Requested DPI: ${input.dpi}`,
      physicalDisplay: null,
    };
  }

  const checks: ValidationCheckItem[] = [];
  const suggestions: string[] = [];

  // 1. Dimension validation
  const dimsMatch =
    input.actualWidth === input.expectedWidth &&
    input.actualHeight === input.expectedHeight;

  checks.push(
    dimsMatch
      ? {
          id: "dimensions",
          severity: "success",
          label: `Dimensions: ${input.actualWidth} × ${input.actualHeight} px`,
          detail: "Matched requested output dimensions.",
        }
      : {
          id: "dimensions",
          severity: "warning",
          label: `Dimensions mismatch: ${input.actualWidth} × ${input.actualHeight} px`,
          detail: `Expected ${input.expectedWidth} × ${input.expectedHeight} px.`,
        }
  );

  // 2. Format / MIME validation
  const actualMime = (input.actualBlobMime || "").toLowerCase();
  const mimeMatches = actualMime === input.requestedFormat;

  checks.push(
    mimeMatches
      ? {
          id: "format",
          severity: "success",
          label: `Format: ${formatFormatName(input.requestedFormat)}`,
          detail: `Verified MIME type (${actualMime}).`,
        }
      : {
          id: "format",
          severity: "warning",
          label: `Format mismatch: expected ${formatFormatName(input.requestedFormat)}`,
          detail: `Browser encoder returned "${actualMime || "unknown"}".`,
        }
  );

  // 3. File-size validation
  const actualKb = bytesToKb(input.actualSizeBytes);
  const actualKbText = `${actualKb < 100 ? actualKb.toFixed(1) : Math.round(actualKb)} KB`;

  if (input.sizeMode === "none") {
    checks.push({
      id: "fileSize",
      severity: "success",
      label: `File size: ${actualKbText}`,
      detail: "No target file-size limit set.",
    });
  } else if (input.sizeMode === "max") {
    const maxBytes = Math.round(input.maxSizeKB * BYTES_PER_KB);
    if (input.compressionStatus === "target_unreachable_for_lossless_format") {
      checks.push({
        id: "fileSize",
        severity: "warning",
        label: `File size: ${actualKbText} (Max ${input.maxSizeKB} KB)`,
        detail:
          "PNG uses lossless encoding, so the selected file-size target could not be reached without changing dimensions or format.",
      });
      suggestions.push(
        "Switch format to JPEG or WebP, or reduce output dimensions."
      );
    } else if (input.compressionStatus === "target_unreachable") {
      checks.push({
        id: "fileSize",
        severity: "warning",
        label: `File size: ${actualKbText} (Max ${input.maxSizeKB} KB)`,
        detail: `Could not reach ${input.maxSizeKB} KB without going below the safe compression threshold.`,
      });
      suggestions.push(
        "Try a slightly larger file-size limit or reduce the output dimensions."
      );
    } else if (input.actualSizeBytes <= maxBytes) {
      checks.push({
        id: "fileSize",
        severity: "success",
        label: `File size: ${actualKbText} / Max ${input.maxSizeKB} KB`,
        detail: `Within the ${input.maxSizeKB} KB limit.`,
      });
    } else {
      const excessKb = bytesToKb(input.actualSizeBytes - maxBytes).toFixed(1);
      checks.push({
        id: "fileSize",
        severity: "warning",
        label: `File size: ${actualKbText} (Max ${input.maxSizeKB} KB)`,
        detail: `Output exceeds the requested maximum by ${excessKb} KB.`,
      });
      suggestions.push(
        "Use Smart quality mode, or lower manual quality / output dimensions."
      );
    }
  } else {
    // sizeMode === "range"
    const minBytes = Math.round(input.minRangeKB * BYTES_PER_KB);
    const maxBytes = Math.round(input.maxRangeKB * BYTES_PER_KB);

    if (input.compressionStatus === "target_unreachable_for_lossless_format") {
      checks.push({
        id: "fileSize",
        severity: "warning",
        label: `File size: ${actualKbText} (${input.minRangeKB}–${input.maxRangeKB} KB)`,
        detail:
          "PNG uses lossless encoding, so the selected file-size target could not be reached without changing dimensions or format.",
      });
      suggestions.push(
        "Switch format to JPEG or WebP, or reduce output dimensions."
      );
    } else if (input.compressionStatus === "target_unreachable") {
      checks.push({
        id: "fileSize",
        severity: "warning",
        label: `File size: ${actualKbText} (${input.minRangeKB}–${input.maxRangeKB} KB)`,
        detail: `Could not reach ${input.maxRangeKB} KB without going below the safe compression threshold.`,
      });
      suggestions.push(
        "Try a slightly larger file-size limit or reduce the output dimensions."
      );
    } else if (
      input.actualSizeBytes >= minBytes &&
      input.actualSizeBytes <= maxBytes
    ) {
      checks.push({
        id: "fileSize",
        severity: "success",
        label: `File size: ${actualKbText} (${input.minRangeKB}–${input.maxRangeKB} KB)`,
        detail: "Within your requested range.",
      });
    } else if (input.actualSizeBytes < minBytes) {
      checks.push({
        id: "fileSize",
        severity: "info",
        label: `File size: ${actualKbText} (Min ${input.minRangeKB} KB)`,
        detail: `Output is ${actualKbText}, below your requested minimum of ${input.minRangeKB} KB. This is already the highest-quality result.`,
      });
    } else {
      const excessKb = bytesToKb(input.actualSizeBytes - maxBytes).toFixed(1);
      checks.push({
        id: "fileSize",
        severity: "warning",
        label: `File size: ${actualKbText} (${input.minRangeKB}–${input.maxRangeKB} KB)`,
        detail: `Output exceeds the ${input.maxRangeKB} KB maximum by ${excessKb} KB.`,
      });
    }
  }

  // 4. Quality interpretation
  if (input.qualityUsed === null) {
    checks.push({
      id: "quality",
      severity: "success",
      label: "Quality: Lossless",
      detail: "Lossless encoding applied.",
    });
  } else {
    const pct = Math.round(input.qualityUsed * 100);
    if (input.qualityTier === "excellent") {
      checks.push({
        id: "quality",
        severity: "success",
        label: `Quality: ${pct}% (High quality)`,
        detail: "Minimal compression.",
      });
    } else if (input.qualityTier === "good") {
      checks.push({
        id: "quality",
        severity: "success",
        label: `Quality: ${pct}% (Good quality)`,
        detail: "Balanced result.",
      });
    } else if (input.qualityTier === "reduced") {
      checks.push({
        id: "quality",
        severity: "info",
        label: `Quality: ${pct}% (Reduced quality)`,
        detail: "More compression applied to fit target size.",
      });
    } else {
      checks.push({
        id: "quality",
        severity: "warning",
        label: `Quality: ${pct}% (Strong compression)`,
        detail:
          "Compression is strong. Zoom in and verify text, signature edges, and fine details before downloading.",
      });
    }
  }

  // Overall severity
  let overallSeverity: OutputValidationSummary["overallSeverity"] = "success";
  if (input.isStale) {
    overallSeverity = "stale";
  } else if (checks.some((c) => c.severity === "error")) {
    overallSeverity = "error";
  } else if (checks.some((c) => c.severity === "warning")) {
    overallSeverity = "warning";
  } else if (checks.some((c) => c.severity === "info")) {
    overallSeverity = "info";
  }

  const headline = input.isStale
    ? "Settings changed — process again to update the result."
    : overallSeverity === "warning"
    ? "Processed with warnings — review details below."
    : overallSeverity === "info"
    ? "Processed — see informational note below."
    : "Output meets all configured requirements.";

  const dpiDisplay =
    input.requestedFormat === "image/webp"
      ? `Requested DPI: ${input.dpi} (WebP does not embed DPI metadata)`
      : `Requested DPI: ${input.dpi}`;

  const physicalDisplay =
    input.resizeEnabled && input.resizeUnit !== "px"
      ? `${input.resizeWidth} × ${input.resizeHeight} ${input.resizeUnit} @ ${input.dpi} DPI → ${input.actualWidth} × ${input.actualHeight} px`
      : null;

  return {
    overallSeverity,
    headline,
    checks,
    suggestions,
    dpiDisplay,
    physicalDisplay,
  };
}
