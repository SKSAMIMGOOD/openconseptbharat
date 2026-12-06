/**
 * Bulk Card Crop — Pure Per-File Batch State, Settings Inheritance & Summary Utilities
 *
 * Enforces isolated per-file state, duplicate detection without silent discard,
 * manual document-type override guarantees, global vs per-file settings inheritance,
 * stale output invalidation on settings change, and aggregate summary metrics.
 */

import type {
  BulkBatchProgress,
  BulkCardFileItem,
  BulkCardTypeId,
  BulkExportSideMode,
  BulkExportSkippedEntry,
  BulkExportValidationSummary,
  BulkFilePageResult,
  BulkFileProgress,
  BulkProcessingSettings,
  BulkProcessingSettingsUpdate,
  BulkProcessingStatus,
  BulkUploadSummary,
} from "../../types/bulk-card-crop.ts";
import type {
  CustomSidesMode,
  DocumentSideResult,
} from "../../types/document-studio.ts";
import {
  areBulkProcessingSettingsEqual,
  cloneBulkProcessingSettings,
} from "../../constants/bulk-card-crop.ts";
import { formatFileSize } from "../document/document-processor.ts";
import { matchFilenameToCardType } from "./filename-matcher.ts";
import { resolveDocumentStudioMapping } from "./processing-boundary.ts";

let fallbackIdCounter = 0;

export function createIdleFileProgress(totalPages: number = 0): BulkFileProgress {
  return {
    currentPage: 0,
    totalPages,
    stage: "idle",
    message: null,
  };
}

export function createIdleBatchProgress(): BulkBatchProgress {
  return {
    isRunning: false,
    totalQueued: 0,
    completedInRun: 0,
    failedInRun: 0,
    reviewRequiredInRun: 0,
    currentFileId: null,
    currentFileName: null,
    percentage: 0,
  };
}

/**
 * Generates a unique ID for each uploaded file item so duplicate files
 * maintain completely independent state records.
 */
export function createBulkFileId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  fallbackIdCounter += 1;
  return `bulk-file-${Date.now()}-${fallbackIdCounter}`;
}

/**
 * Derives the pre-crop processingStatus from upload status and card type selection.
 */
export function derivePreCropProcessingStatus(
  status: BulkCardFileItem["status"],
  selectedCardType: BulkCardTypeId | null
): BulkProcessingStatus {
  if (status === "error") return "failed";
  if (status === "ready") {
    return selectedCardType !== null ? "ready-to-process" : "waiting-for-type";
  }
  return "uploaded";
}

/**
 * Derives overall file processingStatus from completed page results.
 */
export function deriveProcessingStatusFromPages(
  pages: ReadonlyArray<BulkFilePageResult>
): BulkProcessingStatus {
  if (pages.length === 0) return "failed";
  const allErrored = pages.every((p) => Boolean(p.error));
  if (allErrored) return "failed";
  const anyNeedsReview = pages.some((p) => p.needsReview || Boolean(p.error));
  return anyNeedsReview ? "review-required" : "completed";
}

/**
 * Resolves the effective processing settings for an item (per-file override or global).
 */
export function getEffectiveFileSettings(
  item: Pick<BulkCardFileItem, "overrideSettings">,
  globalSettings: BulkProcessingSettings
): BulkProcessingSettings {
  return item.overrideSettings ?? globalSettings;
}

/**
 * Returns true if the item has an explicit per-file settings override.
 */
export function hasFileSettingsOverride(
  item: Pick<BulkCardFileItem, "overrideSettings">
): boolean {
  return item.overrideSettings !== null;
}

/**
 * Merges partial BulkProcessingSettings updates (including nested enhancements).
 */
export function mergeBulkProcessingSettings(
  base: BulkProcessingSettings,
  updates: BulkProcessingSettingsUpdate
): BulkProcessingSettings {
  return {
    dpi: updates.dpi ?? base.dpi,
    outputFormat: updates.outputFormat ?? base.outputFormat,
    enhancementEnabled:
      updates.enhancementEnabled ?? base.enhancementEnabled,
    enhancements: updates.enhancements
      ? { ...base.enhancements, ...updates.enhancements }
      : { ...base.enhancements },
  };
}

function invalidateSideOutput(side: DocumentSideResult): DocumentSideResult {
  return {
    ...side,
    croppedPreviewUrl: null,
    croppedBlob: null,
    croppedDimensions: null,
    enhancedPreviewUrl: null,
    enhancedBlob: null,
    enhancedSettingsSnapshot: null,
    isCropped: false,
    showBefore: false,
  };
}

/**
 * Invalidates previously rendered Front/Back cropped & enhanced outputs across
 * all pages of an item when its settings change, while preserving source pages
 * and crop/rotation geometry so reprocessing starts cleanly from source/crop.
 */
export function invalidatePagesOutputForSettingsChange(
  pages: ReadonlyArray<BulkFilePageResult>
): BulkFilePageResult[] {
  return pages.map((page) => ({
    ...page,
    front: invalidateSideOutput(page.front),
    back: invalidateSideOutput(page.back),
    frontResolution: null,
    backResolution: null,
  }));
}

/**
 * Creates an isolated initial BulkCardFileItem from a File.
 * Inherits global settings by default (overrideSettings = null).
 */
export function createInitialBulkFileItem(
  file: File,
  id: string = createBulkFileId()
): BulkCardFileItem {
  const fileName = file?.name ?? "unnamed-file";
  const fileSize = typeof file?.size === "number" ? file.size : 0;
  const match = matchFilenameToCardType(fileName);
  const initialSelection = match.suggestedType;
  const resolvedMapping = resolveDocumentStudioMapping(initialSelection);

  return {
    id,
    file,
    fileName,
    fileSize,
    fileSizeFormatted: formatFileSize(fileSize),
    mimeType: file?.type ?? "",
    fileType: null,
    previewUrl: null,
    dimensions: null,
    pageCount: 0,
    currentPage: 1,
    status: "validating",
    processingStatus: "uploaded",
    error: null,
    isDuplicate: false,
    duplicateIndex: 0,
    duplicateReason: null,
    selectedCardType: initialSelection,
    customSidesMode: "both",
    suggestedCardType: match.suggestedType,
    suggestionConfidence: match.confidence,
    matchedKeywords: match.matchedKeywords,
    suggestionReason: match.reason,
    selectionSource: initialSelection ? "filename-suggestion" : "none",
    isManuallySelected: false,
    pdfPassword: null,
    overrideSettings: null,
    appliedSettingsSnapshot: null,
    needsReprocess: false,
    processingVersion: 0,
    isSettingsOpen: false,
    selectedForExport: true,
    progress: createIdleFileProgress(0),
    pages: [],
    activeResultPage: 1,
    isExpanded: false,
    processingBoundary: {
      status: "not-started",
      resolvedMapping,
      error: null,
    },
    addedAt: Date.now(),
  };
}

/**
 * Applies a per-file settings override without affecting any other file.
 * If the file was already processed, invalidates its previous output and marks
 * it as ready-to-process / needsReprocess.
 */
export function applyFileSettingsOverride(
  item: BulkCardFileItem,
  globalSettings: BulkProcessingSettings,
  updates: BulkProcessingSettingsUpdate
): BulkCardFileItem {
  const base = getEffectiveFileSettings(item, globalSettings);
  const nextOverride = mergeBulkProcessingSettings(base, updates);
  const hasRenderedOutputs = item.pages.some(
    (p) => p.front.isCropped || p.back.isCropped
  );
  const nextPages =
    item.pages.length > 0
      ? invalidatePagesOutputForSettingsChange(item.pages)
      : item.pages;
  const shouldMarkReprocess =
    hasRenderedOutputs || item.appliedSettingsSnapshot !== null;

  return {
    ...item,
    overrideSettings: nextOverride,
    processingVersion: item.processingVersion + 1,
    needsReprocess: shouldMarkReprocess,
    appliedSettingsSnapshot: shouldMarkReprocess
      ? null
      : item.appliedSettingsSnapshot,
    pages: nextPages,
    processingStatus: shouldMarkReprocess
      ? derivePreCropProcessingStatus(item.status, item.selectedCardType)
      : item.processingStatus === "processing"
      ? derivePreCropProcessingStatus(item.status, item.selectedCardType)
      : item.processingStatus,
    progress: shouldMarkReprocess
      ? createIdleFileProgress(item.pageCount)
      : item.progress,
  };
}

/**
 * Resets an individual file back to inheriting global settings.
 */
export function resetFileSettingsToGlobal(
  item: BulkCardFileItem,
  globalSettings: BulkProcessingSettings
): BulkCardFileItem {
  if (item.overrideSettings === null) {
    return item;
  }

  const changedFromApplied =
    item.appliedSettingsSnapshot !== null &&
    !areBulkProcessingSettingsEqual(
      item.appliedSettingsSnapshot,
      globalSettings
    );
  const hasRenderedOutputs = item.pages.some(
    (p) => p.front.isCropped || p.back.isCropped
  );
  const shouldInvalidate = changedFromApplied || hasRenderedOutputs;
  const nextPages =
    shouldInvalidate && item.pages.length > 0
      ? invalidatePagesOutputForSettingsChange(item.pages)
      : item.pages;

  return {
    ...item,
    overrideSettings: null,
    processingVersion: item.processingVersion + 1,
    needsReprocess: shouldInvalidate ? true : item.needsReprocess,
    appliedSettingsSnapshot: shouldInvalidate
      ? null
      : item.appliedSettingsSnapshot,
    pages: nextPages,
    processingStatus: shouldInvalidate
      ? derivePreCropProcessingStatus(item.status, item.selectedCardType)
      : item.processingStatus,
    progress: shouldInvalidate
      ? createIdleFileProgress(item.pageCount)
      : item.progress,
  };
}

/**
 * Propagates global settings changes ONLY to files without per-file overrides.
 * Files with custom overrides remain untouched.
 */
export function applyGlobalSettingsChangeToItem(
  item: BulkCardFileItem,
  nextGlobalSettings: BulkProcessingSettings
): BulkCardFileItem {
  // Never overwrite existing per-file overrides
  if (item.overrideSettings !== null) {
    return item;
  }

  const hasRenderedOutputs = item.pages.some(
    (p) => p.front.isCropped || p.back.isCropped
  );
  const matchesApplied =
    item.appliedSettingsSnapshot !== null &&
    areBulkProcessingSettingsEqual(
      item.appliedSettingsSnapshot,
      nextGlobalSettings
    );

  const shouldInvalidate =
    (hasRenderedOutputs || item.appliedSettingsSnapshot !== null) &&
    !matchesApplied;

  if (!shouldInvalidate && item.processingStatus !== "processing") {
    return {
      ...item,
      processingVersion: item.processingVersion + 1,
    };
  }

  const nextPages =
    item.pages.length > 0
      ? invalidatePagesOutputForSettingsChange(item.pages)
      : item.pages;

  return {
    ...item,
    processingVersion: item.processingVersion + 1,
    needsReprocess: shouldInvalidate,
    appliedSettingsSnapshot: shouldInvalidate
      ? null
      : cloneBulkProcessingSettings(nextGlobalSettings),
    pages: nextPages,
    processingStatus: derivePreCropProcessingStatus(
      item.status,
      item.selectedCardType
    ),
    progress: createIdleFileProgress(item.pageCount),
  };
}

/**
 * Applies a manual document-type selection to a single file item.
 * Always overrides filename suggestions and marks the item as manually selected.
 * Clears stale crop page results when the card type actually changes.
 */
export function applyManualCardTypeSelection(
  item: BulkCardFileItem,
  cardType: BulkCardTypeId | null
): BulkCardFileItem {
  const resolvedMapping = resolveDocumentStudioMapping(cardType);
  const typeChanged = item.selectedCardType !== cardType;
  const nextPages = typeChanged ? [] : item.pages;
  const nextProcessingStatus =
    typeChanged || item.pages.length === 0
      ? derivePreCropProcessingStatus(item.status, cardType)
      : item.processingStatus;

  return {
    ...item,
    selectedCardType: cardType,
    selectionSource: "manual",
    isManuallySelected: true,
    processingVersion: typeChanged
      ? item.processingVersion + 1
      : item.processingVersion,
    needsReprocess: typeChanged ? false : item.needsReprocess,
    appliedSettingsSnapshot: typeChanged ? null : item.appliedSettingsSnapshot,
    processingStatus: nextProcessingStatus,
    pages: nextPages,
    activeResultPage: typeChanged ? 1 : item.activeResultPage,
    progress: typeChanged
      ? createIdleFileProgress(item.pageCount)
      : item.progress,
    processingBoundary: {
      ...item.processingBoundary,
      status:
        item.status === "ready" && cardType !== null
          ? "ready-for-processing"
          : "not-started",
      resolvedMapping,
      error: typeChanged ? null : item.processingBoundary.error,
    },
  };
}

/**
 * Updates Custom Document side mode ("both", "front-only", "back-only") for a single item.
 */
export function applyCustomSidesModeSelection(
  item: BulkCardFileItem,
  customSidesMode: CustomSidesMode
): BulkCardFileItem {
  const changed = item.customSidesMode !== customSidesMode;
  const nextPages = changed ? [] : item.pages;
  const nextProcessingStatus =
    changed || item.pages.length === 0
      ? derivePreCropProcessingStatus(item.status, item.selectedCardType)
      : item.processingStatus;

  return {
    ...item,
    customSidesMode,
    processingVersion: changed
      ? item.processingVersion + 1
      : item.processingVersion,
    needsReprocess: changed ? false : item.needsReprocess,
    appliedSettingsSnapshot: changed ? null : item.appliedSettingsSnapshot,
    pages: nextPages,
    activeResultPage: changed ? 1 : item.activeResultPage,
    processingStatus: nextProcessingStatus,
    progress: changed ? createIdleFileProgress(item.pageCount) : item.progress,
    processingBoundary: {
      ...item.processingBoundary,
      resolvedMapping: item.processingBoundary.resolvedMapping
        ? {
            ...item.processingBoundary.resolvedMapping,
            customSidesMode,
          }
        : null,
    },
  };
}

/**
 * Re-applies filename matching ONLY if the item has NOT been manually edited.
 */
export function applyFilenameSuggestionIfAllowed(
  item: BulkCardFileItem,
  fileName: string = item.fileName
): BulkCardFileItem {
  if (item.isManuallySelected || item.selectionSource === "manual") {
    return item;
  }

  const match = matchFilenameToCardType(fileName);
  const nextSelection = match.suggestedType;
  const resolvedMapping = resolveDocumentStudioMapping(nextSelection);

  return {
    ...item,
    selectedCardType: nextSelection,
    suggestedCardType: match.suggestedType,
    suggestionConfidence: match.confidence,
    matchedKeywords: match.matchedKeywords,
    suggestionReason: match.reason,
    selectionSource: nextSelection ? "filename-suggestion" : "none",
    processingStatus:
      item.pages.length === 0
        ? derivePreCropProcessingStatus(item.status, nextSelection)
        : item.processingStatus,
    processingBoundary: {
      ...item.processingBoundary,
      status:
        item.status === "ready" && nextSelection !== null
          ? "ready-for-processing"
          : "not-started",
      resolvedMapping,
    },
  };
}

/**
 * Recomputes duplicate flags across all items in order without discarding any files.
 */
export function recomputeDuplicateFlags(
  items: BulkCardFileItem[]
): BulkCardFileItem[] {
  const seenByName = new Map<string, number>();
  const seenBySignature = new Map<string, number>();

  return items.map((item) => {
    const normalizedName = item.fileName.trim().toLowerCase();
    const signature = `${normalizedName}::${item.fileSize}`;

    const prevNameCount = seenByName.get(normalizedName) ?? 0;
    const prevSigCount = seenBySignature.get(signature) ?? 0;

    seenByName.set(normalizedName, prevNameCount + 1);
    seenBySignature.set(signature, prevSigCount + 1);

    if (prevNameCount === 0) {
      return {
        ...item,
        isDuplicate: false,
        duplicateIndex: 0,
        duplicateReason: null,
      };
    }

    const duplicateReason =
      prevSigCount > 0
        ? "Duplicate file detected (same filename and size). Kept as an independent entry."
        : "Duplicate filename detected. Kept as an independent entry.";

    return {
      ...item,
      isDuplicate: true,
      duplicateIndex: prevNameCount,
      duplicateReason,
    };
  });
}

export interface BulkCropBatchValidation {
  readyItems: BulkCardFileItem[];
  waitingForTypeItems: BulkCardFileItem[];
  passwordRequiredItems: BulkCardFileItem[];
  failedItems: BulkCardFileItem[];
  uploadingItems: BulkCardFileItem[];
}

/**
 * Validates which files in the batch are ready for Auto Crop and surfaces any
 * files missing a document type or still locked behind a PDF password.
 */
export function validateBatchForBulkCrop(
  items: ReadonlyArray<BulkCardFileItem>
): BulkCropBatchValidation {
  const readyItems: BulkCardFileItem[] = [];
  const waitingForTypeItems: BulkCardFileItem[] = [];
  const passwordRequiredItems: BulkCardFileItem[] = [];
  const failedItems: BulkCardFileItem[] = [];
  const uploadingItems: BulkCardFileItem[] = [];

  for (const item of items) {
    if (item.status === "error" || item.processingStatus === "failed") {
      failedItems.push(item);
      continue;
    }
    if (item.status === "password-required") {
      passwordRequiredItems.push(item);
      continue;
    }
    if (item.status !== "ready") {
      uploadingItems.push(item);
      continue;
    }
    if (item.selectedCardType === null) {
      waitingForTypeItems.push(item);
      continue;
    }
    readyItems.push(item);
  }

  return {
    readyItems,
    waitingForTypeItems,
    passwordRequiredItems,
    failedItems,
    uploadingItems,
  };
}

/**
 * Computes aggregate upload and processing summary metrics for the current batch.
 */
export function computeBulkUploadSummary(
  items: ReadonlyArray<BulkCardFileItem>
): BulkUploadSummary {
  let readyCount = 0;
  let validatingOrLoadingCount = 0;
  let passwordRequiredCount = 0;
  let errorCount = 0;
  let duplicateCount = 0;
  let assignedTypeCount = 0;
  let unassignedReadyCount = 0;
  let uploadedCount = 0;
  let waitingForTypeCount = 0;
  let readyToProcessCount = 0;
  let processingCount = 0;
  let reviewRequiredCount = 0;
  let completedCount = 0;
  let failedCount = 0;
  let needsReprocessCount = 0;
  let customSettingsCount = 0;
  let totalSizeBytes = 0;

  for (const item of items) {
    totalSizeBytes += item.fileSize;

    if (item.isDuplicate) duplicateCount += 1;
    if (item.selectedCardType !== null) assignedTypeCount += 1;
    if (item.needsReprocess) needsReprocessCount += 1;
    if (item.overrideSettings !== null) customSettingsCount += 1;

    switch (item.status) {
      case "ready":
        readyCount += 1;
        if (item.selectedCardType === null) unassignedReadyCount += 1;
        break;
      case "queued":
      case "validating":
      case "loading":
        validatingOrLoadingCount += 1;
        break;
      case "password-required":
        passwordRequiredCount += 1;
        break;
      case "error":
        errorCount += 1;
        break;
    }

    switch (item.processingStatus) {
      case "uploaded":
        uploadedCount += 1;
        break;
      case "waiting-for-type":
        waitingForTypeCount += 1;
        break;
      case "ready-to-process":
        readyToProcessCount += 1;
        break;
      case "processing":
        processingCount += 1;
        break;
      case "review-required":
        reviewRequiredCount += 1;
        break;
      case "completed":
        completedCount += 1;
        break;
      case "failed":
        failedCount += 1;
        break;
    }
  }

  return {
    totalFiles: items.length,
    readyCount,
    validatingOrLoadingCount,
    passwordRequiredCount,
    errorCount,
    duplicateCount,
    assignedTypeCount,
    unassignedReadyCount,
    uploadedCount,
    waitingForTypeCount,
    readyToProcessCount,
    processingCount,
    reviewRequiredCount,
    completedCount,
    failedCount,
    needsReprocessCount,
    customSettingsCount,
    totalSizeBytes,
    totalSizeFormatted: formatFileSize(totalSizeBytes),
  };
}

/**
 * Returns true if an item is completed, up-to-date (not needing reprocess),
 * and has at least one valid cropped output page ready for export.
 */
export function isBulkItemExportEligible(
  item: Pick<
    BulkCardFileItem,
    "status" | "processingStatus" | "needsReprocess" | "pages"
  >
): boolean {
  if (item.status !== "ready") return false;
  if (item.needsReprocess) return false;
  if (item.processingStatus !== "completed") return false;
  return item.pages.some((p) => p.front.isCropped || p.back.isCropped);
}

/**
 * Marks a review-required item that already has cropped output as completed
 * after user inspection.
 */
export function markBulkItemReviewed(
  item: BulkCardFileItem
): BulkCardFileItem {
  if (
    item.processingStatus !== "review-required" ||
    item.needsReprocess ||
    !item.pages.some((p) => p.front.isCropped || p.back.isCropped)
  ) {
    return item;
  }

  return {
    ...item,
    processingStatus: "completed",
    pages: item.pages.map((p) => ({
      ...p,
      needsReview: false,
    })),
  };
}

/**
 * Validates all items in the batch for ZIP / Combined A4 PDF export,
 * reporting exact counts and explicit reasons for any skipped files/sides.
 */
export function validateBulkExportSelection(
  items: ReadonlyArray<BulkCardFileItem>,
  sideMode: BulkExportSideMode
): BulkExportValidationSummary {
  let eligibleFilesCount = 0;
  let selectedFilesCount = 0;
  let exportablePageCount = 0;
  let frontCardCount = 0;
  let backCardCount = 0;
  let missingBackCount = 0;
  const skippedEntries: BulkExportSkippedEntry[] = [];

  for (const item of items) {
    const eligible = isBulkItemExportEligible(item);
    if (!eligible) {
      let reason = "File is not completed.";
      if (item.status === "error" || item.processingStatus === "failed") {
        reason = item.error || "File validation or processing failed.";
      } else if (item.status === "password-required") {
        reason = "PDF password required before processing.";
      } else if (item.processingStatus === "processing") {
        reason = "File is currently processing.";
      } else if (item.needsReprocess) {
        reason = "Settings changed — reprocess required before exporting.";
      } else if (item.processingStatus === "waiting-for-type") {
        reason = "Document type not selected.";
      } else if (item.processingStatus === "ready-to-process") {
        reason = "Not processed yet — run Auto Crop first.";
      } else if (item.processingStatus === "review-required") {
        reason = "Review required before exporting.";
      } else if (item.processingStatus === "uploaded") {
        reason = "File is still loading.";
      }
      skippedEntries.push({
        itemId: item.id,
        fileName: item.fileName,
        reason,
      });
      continue;
    }

    eligibleFilesCount += 1;

    if (!item.selectedForExport) {
      skippedEntries.push({
        itemId: item.id,
        fileName: item.fileName,
        reason: "Unselected by user for export.",
      });
      continue;
    }

    selectedFilesCount += 1;

    for (const page of item.pages) {
      const hasFront = Boolean(page.front.isCropped && page.front.croppedBlob);
      const hasBack = Boolean(page.back.isCropped && page.back.croppedBlob);

      if (hasFront || (sideMode === "front-and-back" && hasBack)) {
        exportablePageCount += 1;
      }

      if (hasFront) {
        frontCardCount += 1;
      } else if (item.customSidesMode !== "back-only") {
        skippedEntries.push({
          itemId: item.id,
          fileName:
            item.pages.length > 1
              ? `${item.fileName} (Page ${page.pageNumber})`
              : item.fileName,
          reason: "Front side crop is unavailable.",
        });
      }

      if (sideMode === "front-and-back") {
        if (hasBack) {
          backCardCount += 1;
        } else {
          missingBackCount += 1;
          skippedEntries.push({
            itemId: item.id,
            fileName:
              item.pages.length > 1
                ? `${item.fileName} (Page ${page.pageNumber})`
                : item.fileName,
            reason: "Back side crop unavailable (Front side exported).",
          });
        }
      }
    }
  }

  const exportableCardCount = frontCardCount + backCardCount;
  const canExport = selectedFilesCount > 0 && exportableCardCount > 0;

  let disabledReason: string | null = null;
  if (!canExport) {
    if (items.length === 0) {
      disabledReason = "Upload and process at least one file to enable export.";
    } else if (eligibleFilesCount === 0) {
      disabledReason =
        "No completed, up-to-date cropped outputs available. Process or reprocess files first.";
    } else if (selectedFilesCount === 0) {
      disabledReason =
        "No completed files are selected for export. Select at least one completed file.";
    } else {
      disabledReason =
        "Selected files do not have any cropped sides matching your export side option.";
    }
  }

  return {
    eligibleFilesCount,
    selectedFilesCount,
    exportablePageCount,
    exportableCardCount,
    frontCardCount,
    backCardCount,
    skippedEntries,
    missingBackCount,
    canExport,
    disabledReason,
  };
}

/**
 * Controlled queue runner ensuring bounded concurrency (default 1) and full
 * isolation so one failed item never stops remaining items.
 */
export async function runControlledBulkQueue<T>(
  queueItems: ReadonlyArray<T>,
  worker: (item: T, index: number) => Promise<void>,
  options?: {
    concurrency?: number;
    isCancelled?: () => boolean;
  }
): Promise<void> {
  const concurrency = Math.max(1, options?.concurrency ?? 1);
  let cursor = 0;

  const runNext = async (): Promise<void> => {
    while (cursor < queueItems.length) {
      if (options?.isCancelled?.()) return;
      const currentIndex = cursor;
      cursor += 1;
      try {
        await worker(queueItems[currentIndex], currentIndex);
      } catch {
        // Worker records per-item error; never abort remaining queue
      }
    }
  };

  const workers = Array.from(
    { length: Math.min(concurrency, queueItems.length) },
    () => runNext()
  );
  await Promise.all(workers);
}
