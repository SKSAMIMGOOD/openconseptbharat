/**
 * Bulk ID Card Maker — Record Validation & Print Eligibility Engine
 *
 * Evaluates personalized ID card records against:
 * - Master DesignDocument structure & physical dimensions
 * - Sidecar FieldBindingMap & required field policies
 * - Effective spreadsheet + design-element overrides
 * - Effective photograph assignments, conflicts, ambiguity, & print DPI
 * - Non-destructive text overflow & duplicate identifier checks
 */

import type { DesignDocument, TextDesignElement } from "../../types/design-studio";
import type {
  BulkDataset,
  BulkRecord,
  BulkRecordOverride,
  BulkValidationConfig,
  BulkValidationIssue,
  BulkValidationSummary,
  FieldBindingMap,
  PhotoAssetEntry,
  PhotoMatchAssignment,
  PhotoPositionOverride,
  RecordReviewStatus,
  RecordValidationResult,
} from "../../types/bulk-id-card";
import {
  computePhotoCropRect,
  estimateTextOverflowWarning,
  getEffectiveRecord,
  resolveCompositeText,
  resolveSingleColumnText,
  validateFieldBindings,
} from "./binding-engine.ts";
import { hasDynamicPhotoTargets } from "./photo-matcher.ts";

export const DEFAULT_BULK_VALIDATION_CONFIG: BulkValidationConfig = {
  requiredColumnIds: [],
  requirePhoto: false,
  minRecommendedDpi: 200,
};

/**
 * Computes a deterministic signature of a record's effective content so
 * user review confirmations become stale if any relevant input changes.
 */
export function computeRecordReviewSignature(
  masterDoc: DesignDocument,
  record: BulkRecord,
  bindings: FieldBindingMap,
  override?: BulkRecordOverride,
  effectivePhotoId?: string | null,
  config?: BulkValidationConfig
): string {
  const effectiveRecord = getEffectiveRecord(record, override);
  return JSON.stringify({
    docUpdated: masterDoc.metadata.updatedAt,
    pages: masterDoc.pages.length,
    bindings,
    cells: effectiveRecord.cells,
    textOverrides: override?.textOverrides || {},
    photoId: effectivePhotoId || null,
    photoPos: override?.photoPositionOverride || null,
    config: config || DEFAULT_BULK_VALIDATION_CONFIG,
  });
}

/**
 * Estimates effective print DPI for a photograph inside its target frame.
 */
export function evaluatePhotoPrintDpi(
  photo: PhotoAssetEntry,
  frameWidthPt: number,
  frameHeightPt: number,
  pos?: PhotoPositionOverride
): number {
  const frameWIn = Math.max(0.05, frameWidthPt / 72);
  const frameHIn = Math.max(0.05, frameHeightPt / 72);

  const crop = computePhotoCropRect(
    photo.width,
    photo.height,
    frameWidthPt,
    frameHeightPt,
    pos
  );

  const effW = crop ? crop.width : photo.width;
  const effH = crop ? crop.height : photo.height;

  const dpiX = effW / frameWIn;
  const dpiY = effH / frameHIn;
  return Math.round(Math.min(dpiX, dpiY));
}

/**
 * Validates all records in a BulkDataset in original spreadsheet order.
 */
export function validateBulkProjectRecords(
  masterDoc: DesignDocument,
  dataset: BulkDataset,
  bindings: FieldBindingMap,
  photos: Record<string, PhotoAssetEntry>,
  photoAssignments: Record<string, PhotoMatchAssignment>,
  recordOverrides: Record<string, BulkRecordOverride>,
  excludedRecordIds: string[],
  config: BulkValidationConfig = DEFAULT_BULK_VALIDATION_CONFIG
): {
  resultsByRecordId: Record<string, RecordValidationResult>;
  summary: BulkValidationSummary;
} {
  const excludedSet = new Set(excludedRecordIds);
  const globalBindingIssues = validateFieldBindings(masterDoc, dataset, bindings);
  const hasGlobalBindingError = globalBindingIssues.some((i) => i.severity === "error");

  const hasInvalidDimensions =
    !masterDoc.dimensions ||
    masterDoc.dimensions.widthMm <= 0 ||
    masterDoc.dimensions.heightMm <= 0 ||
    masterDoc.pages.length === 0;

  const hasPhotoTarget = hasDynamicPhotoTargets(bindings);

  // Locate primary photo target frame dimensions for DPI check
  const photoFrames: Array<{ pageId: string; elementId: string; widthPt: number; heightPt: number }> = [];
  if (hasPhotoTarget) {
    for (const page of masterDoc.pages) {
      for (const el of page.elements) {
        const rule = bindings[el.id];
        if (
          rule &&
          (rule.bindingType === "dynamic-photo" ||
            rule.bindingType === "shape-photo-placeholder")
        ) {
          photoFrames.push({
            pageId: page.id,
            elementId: el.id,
            widthPt: el.transform.width * (el.transform.scaleX || 1),
            heightPt: el.transform.height * (el.transform.scaleY || 1),
          });
        }
      }
    }
  }

  // Pre-compute duplicate identifier counts across included records
  const duplicateIdCounts = new Map<string, number>();
  if (config.duplicateIdentifierColumnId) {
    const colId = config.duplicateIdentifierColumnId;
    for (const rec of dataset.records) {
      if (excludedSet.has(rec.id)) continue;
      const eff = getEffectiveRecord(rec, recordOverrides[rec.id]);
      const val = (eff.cells[colId] || "").trim();
      if (val) {
        duplicateIdCounts.set(val, (duplicateIdCounts.get(val) || 0) + 1);
      }
    }
  }

  const resultsByRecordId: Record<string, RecordValidationResult> = {};
  const eligibleRecordIds: string[] = [];

  let readyRecords = 0;
  let needsReviewRecords = 0;
  let blockingErrorRecords = 0;
  let missingPhotoRecords = 0;
  let ambiguousPhotoRecords = 0;
  let textOverflowRecords = 0;
  let lowResPhotoRecords = 0;
  let modifiedRecords = 0;
  let excludedRecords = 0;
  let reviewedRecords = 0;

  for (const record of dataset.records) {
    const override = recordOverrides[record.id];
    const isExcluded = excludedSet.has(record.id);
    const effectiveRecord = getEffectiveRecord(record, override);
    const issues: BulkValidationIssue[] = [];

    const isModified = Boolean(
      override &&
        ((override.fieldOverrides && Object.keys(override.fieldOverrides).length > 0) ||
          Object.keys(override.textOverrides).length > 0 ||
          override.photoAssetIdOverride !== undefined ||
          override.photoPositionOverride !== undefined)
    );

    if (isModified) {
      issues.push({
        id: `info-mod-${record.id}`,
        severity: "info",
        code: "RECORD_MODIFIED",
        recordId: record.id,
        message: "Record has individual corrections applied.",
      });
    }

    if (isExcluded) {
      issues.push({
        id: `info-excl-${record.id}`,
        severity: "info",
        code: "RECORD_EXCLUDED",
        recordId: record.id,
        message: "Record is excluded from print and export.",
      });
    }

    if (hasInvalidDimensions) {
      issues.push({
        id: `err-dims-${record.id}`,
        severity: "error",
        code: "INVALID_DIMENSIONS",
        recordId: record.id,
        message: "Master design has invalid physical dimensions or no pages.",
      });
    }

    if (hasGlobalBindingError) {
      issues.push({
        id: `err-bind-${record.id}`,
        severity: "error",
        code: "STALE_ELEMENT_BINDING",
        recordId: record.id,
        message: "Master design contains unresolved field binding errors.",
      });
    }

    // Required spreadsheet fields check
    for (const reqColId of config.requiredColumnIds) {
      const val = (effectiveRecord.cells[reqColId] || "").trim();
      if (!val) {
        const colLabel =
          dataset.columns.find((c) => c.id === reqColId)?.displayLabel || reqColId;
        issues.push({
          id: `err-req-${record.id}-${reqColId}`,
          severity: "error",
          code: "MISSING_REQUIRED_FIELD",
          recordId: record.id,
          columnId: reqColId,
          message: `Required field "${colLabel}" is empty.`,
          suggestedCorrection: `Enter a value for "${colLabel}" in Individual Corrections.`,
        });
      }
    }

    // Duplicate identifier check
    if (config.duplicateIdentifierColumnId) {
      const colId = config.duplicateIdentifierColumnId;
      const val = (effectiveRecord.cells[colId] || "").trim();
      if (val && (duplicateIdCounts.get(val) || 0) > 1) {
        issues.push({
          id: `warn-dup-${record.id}`,
          severity: "warning",
          code: "DUPLICATE_IDENTIFIER",
          recordId: record.id,
          columnId: colId,
          message: `Identifier "${val}" appears on multiple records.`,
        });
      }
    }

    // Text overflow checks across bound/overridden text elements
    let hasTextOverflow = false;
    for (const page of masterDoc.pages) {
      for (const el of page.elements) {
        if (el.type !== "text") continue;
        const rule = bindings[el.id];
        const hasOverrideText = override?.textOverrides[el.id] !== undefined;
        if (!hasOverrideText && (!rule || rule.bindingType === "static")) continue;

        let resolvedText = el.text;
        if (hasOverrideText) {
          resolvedText = override!.textOverrides[el.id];
        } else if (rule?.bindingType === "single-column") {
          resolvedText = resolveSingleColumnText(effectiveRecord, rule, el.text);
        } else if (rule?.bindingType === "multi-column-template") {
          resolvedText = resolveCompositeText(effectiveRecord, rule, el.text);
        }

        const overflowMsg = estimateTextOverflowWarning(el as TextDesignElement, resolvedText);
        if (overflowMsg) {
          hasTextOverflow = true;
          issues.push({
            id: `warn-ovf-${record.id}-${el.id}`,
            severity: "warning",
            code: "TEXT_OVERFLOW",
            recordId: record.id,
            pageId: page.id,
            elementId: el.id,
            message: `Potential text overflow on "${el.name}".`,
            suggestedCorrection: "Shorten text or adjust font size in Master Design.",
          });
        }
      }
    }

    // Photograph assignment & resolution validation
    const assignment = photoAssignments[record.id];
    const effectivePhotoId =
      override?.photoAssetIdOverride !== undefined
        ? override.photoAssetIdOverride
        : assignment?.photoAssetId;

    let hasMissingPhoto = false;
    let hasAmbiguousPhoto = false;
    let hasLowResPhoto = false;

    if (hasPhotoTarget) {
      if (assignment?.status === "manual" || override?.photoAssetIdOverride) {
        issues.push({
          id: `info-manphoto-${record.id}`,
          severity: "info",
          code: "MANUAL_PHOTO_ASSIGNMENT",
          recordId: record.id,
          message: "Photograph was manually assigned.",
        });
      }

      if (
        override?.photoAssetIdOverride === undefined &&
        assignment?.status === "ambiguous"
      ) {
        hasAmbiguousPhoto = true;
        issues.push({
          id: `err-ambig-${record.id}`,
          severity: "error",
          code: "AMBIGUOUS_PHOTO",
          recordId: record.id,
          message: "Multiple candidate photographs matched this record.",
          suggestedCorrection: "Select the intended photograph manually.",
        });
      } else if (
        override?.photoAssetIdOverride === undefined &&
        assignment?.status === "conflicting"
      ) {
        hasAmbiguousPhoto = true;
        issues.push({
          id: `err-conf-${record.id}`,
          severity: "error",
          code: "CONFLICTING_PHOTO",
          recordId: record.id,
          message: "Photograph assignment conflicts with another record or rule.",
          suggestedCorrection: "Assign a distinct photograph manually.",
        });
      } else if (!effectivePhotoId || !photos[effectivePhotoId]) {
        hasMissingPhoto = true;
        issues.push({
          id: `${config.requirePhoto ? "err" : "warn"}-nophoto-${record.id}`,
          severity: config.requirePhoto ? "error" : "warning",
          code: "MISSING_PHOTO",
          recordId: record.id,
          message: config.requirePhoto
            ? "Required photograph is missing."
            : "No photograph assigned to this record.",
          suggestedCorrection: "Assign or upload a photograph for this record.",
        });
      } else {
        const photoEntry = photos[effectivePhotoId];
        for (const frame of photoFrames) {
          const effDpi = evaluatePhotoPrintDpi(
            photoEntry,
            frame.widthPt,
            frame.heightPt,
            override?.photoPositionOverride
          );
          if (effDpi < config.minRecommendedDpi) {
            hasLowResPhoto = true;
            issues.push({
              id: `warn-dpi-${record.id}-${frame.elementId}`,
              severity: "warning",
              code: "LOW_RES_PHOTO",
              recordId: record.id,
              pageId: frame.pageId,
              elementId: frame.elementId,
              message: `Photograph effective resolution is ~${effDpi} DPI (recommended ≥ ${config.minRecommendedDpi} DPI).`,
              suggestedCorrection: "Upload a higher-resolution photograph or reduce zoom.",
            });
          }
        }
      }
    }

    const accepted = new Set(override?.acceptedWarningCodes || []);
    const hasBlockingError = issues.some((i) => i.severity === "error");
    const hasUnacceptedWarning = issues.some(
      (i) => i.severity === "warning" && !accepted.has(i.code)
    );

    const currentSignature = computeRecordReviewSignature(
      masterDoc,
      record,
      bindings,
      override,
      effectivePhotoId,
      config
    );
    const isReviewed = Boolean(override?.reviewed);
    const isReviewStale = Boolean(
      isReviewed && override?.reviewSignature !== currentSignature
    );

    let status: RecordReviewStatus;
    if (isExcluded) {
      status = "excluded";
      excludedRecords++;
    } else if (hasBlockingError) {
      status = "blocking-error";
      blockingErrorRecords++;
    } else if (isReviewed && !isReviewStale) {
      status = "reviewed";
      reviewedRecords++;
      eligibleRecordIds.push(record.id);
    } else if (hasUnacceptedWarning) {
      status = "needs-review";
      needsReviewRecords++;
      eligibleRecordIds.push(record.id);
    } else {
      status = "ready";
      readyRecords++;
      eligibleRecordIds.push(record.id);
    }

    if (hasMissingPhoto && !isExcluded) missingPhotoRecords++;
    if (hasAmbiguousPhoto && !isExcluded) ambiguousPhotoRecords++;
    if (hasTextOverflow && !isExcluded) textOverflowRecords++;
    if (hasLowResPhoto && !isExcluded) lowResPhotoRecords++;
    if (isModified) modifiedRecords++;

    resultsByRecordId[record.id] = {
      recordId: record.id,
      status,
      hasBlockingError,
      hasWarning: hasUnacceptedWarning,
      isModified,
      isExcluded,
      isReviewed,
      isReviewStale,
      hasTextOverflow,
      hasLowResPhoto,
      hasMissingPhoto,
      hasAmbiguousPhoto,
      issues,
    };
  }

  return {
    resultsByRecordId,
    summary: {
      totalRecords: dataset.records.length,
      includedRecords: dataset.records.length - excludedRecords,
      readyRecords,
      needsReviewRecords,
      blockingErrorRecords,
      missingPhotoRecords,
      ambiguousPhotoRecords,
      textOverflowRecords,
      lowResPhotoRecords,
      modifiedRecords,
      excludedRecords,
      reviewedRecords,
      eligibleRecordIds,
    },
  };
}
