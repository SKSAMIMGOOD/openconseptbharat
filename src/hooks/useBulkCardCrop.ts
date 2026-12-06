"use client";

/**
 * Bulk Card Crop — Phase 1, Phase 2 & Phase 3 Isolated Batch Manager Hook
 *
 * Manages multiple uploaded files (PDF, JPG, JPEG, PNG) with strictly
 * isolated per-file state, independent validation, per-file PDF password
 * unlock sessions, deterministic filename suggestions with manual override
 * protection, duplicate preservation, global & per-file settings overrides,
 * request-version race-condition guards, controlled-queue Auto Crop +
 * enhancement execution, DPI metadata embedding, and tracked Object URL cleanup.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CropCoordinates } from "@/types/crop";
import type {
  CustomSidesMode,
  DocumentSide,
} from "@/types/document-studio";
import { MARGIN_PRESET_VALUES } from "@/types/document-studio";
import type {
  BulkA4PdfSettings,
  BulkA4PdfSettingsUpdate,
  BulkActiveCropEditorTarget,
  BulkBatchProgress,
  BulkCardFileItem,
  BulkCardTypeId,
  BulkExportJobState,
  BulkExportSideMode,
  BulkExportValidationSummary,
  BulkFilePageResult,
  BulkProcessingJobInput,
  BulkProcessingSettings,
  BulkProcessingSettingsUpdate,
  BulkUploadSummary,
} from "@/types/bulk-card-crop";
import {
  cloneBulkProcessingSettings,
  createDefaultBulkA4PdfSettings,
  createDefaultBulkProcessingSettings,
  getBulkCardTypeOption,
} from "@/constants/bulk-card-crop";
import { getDocumentTypeDefinition } from "@/constants/document-studio";
import {
  applyCustomSidesModeSelection,
  applyFileSettingsOverride,
  applyGlobalSettingsChangeToItem,
  applyManualCardTypeSelection,
  computeBulkUploadSummary,
  createIdleBatchProgress,
  createIdleFileProgress,
  createInitialBulkFileItem,
  derivePreCropProcessingStatus,
  deriveProcessingStatusFromPages,
  getEffectiveFileSettings,
  isBulkItemExportEligible,
  markBulkItemReviewed,
  mergeBulkProcessingSettings,
  recomputeDuplicateFlags,
  resetFileSettingsToGlobal as resetItemOverrideToGlobal,
  validateBatchForBulkCrop,
  validateBulkExportSelection,
} from "@/lib/bulk-card-crop/batch-state";
import { createProcessingBoundaryPayload } from "@/lib/bulk-card-crop/processing-boundary";
import {
  processBulkFileWithDocumentStudio,
  renderManualOrResetPageSideCrop,
  reprocessPagesFromExistingSource,
  runControlledBulkQueue,
} from "@/lib/bulk-card-crop/document-crop-adapter";
import {
  downloadIndividualCombinedPdf,
  downloadIndividualSideImage,
  downloadIndividualSidePdf,
  generateBulkExportZip,
} from "@/lib/bulk-card-crop/export-manager";
import {
  calculateBulkCombinedPreviewLayout,
  calculateBulkIndividualDocumentPreviewLayout,
  generateBulkCombinedA4Pdf,
  validateBulkCombinedLayoutSettings,
} from "@/lib/bulk-card-crop/a4-batch-pdf";
import { downloadPdfBlob } from "@/lib/document/document-print-pdf";
import {
  classifyPdfLoadError,
  extractImageDimensions,
  openPdfDocumentSession,
  renderPdfDocumentPageToBlob,
  validateDocumentFile,
  type PdfDocumentSession,
  type PdfJsDocumentProxy,
} from "@/lib/document/document-processor";
import {
  createTrackedObjectURL,
  revokeObjectUrlSafely,
} from "@/lib/utils/memory";

const PDF_THUMBNAIL_PREVIEW_SCALE = 0.6;

function createIdleExportJobState(): BulkExportJobState {
  return {
    isExportingZip: false,
    isExportingA4Pdf: false,
    activeIndividualDownloadKey: null,
    progressPercentage: 0,
    progressMessage: null,
    error: null,
    successMessage: null,
    lastSkippedReport: [],
  };
}

export interface BulkBatchNotice {
  type: "warning" | "info" | "error";
  message: string;
}

export function useBulkCardCrop() {
  const [items, setItems] = useState<BulkCardFileItem[]>([]);
  const [globalSettings, setGlobalSettings] = useState<BulkProcessingSettings>(
    createDefaultBulkProcessingSettings
  );
  const [batchProgress, setBatchProgress] = useState<BulkBatchProgress>(
    createIdleBatchProgress
  );
  const [batchNotice, setBatchNotice] = useState<BulkBatchNotice | null>(null);
  const [activeCropEditor, setActiveCropEditor] =
    useState<BulkActiveCropEditorTarget | null>(null);
  const [zipSideMode, setZipSideMode] =
    useState<BulkExportSideMode>("front-and-back");
  const [a4Settings, setA4Settings] = useState<BulkA4PdfSettings>(
    createDefaultBulkA4PdfSettings
  );
  const [previewMode, setPreviewMode] = useState<"combined" | "individual">(
    "combined"
  );
  const [selectedPreviewItemId, setSelectedPreviewItemId] = useState<
    string | null
  >(null);
  const [exportJob, setExportJob] = useState<BulkExportJobState>(
    createIdleExportJobState
  );

  const itemsRef = useRef<BulkCardFileItem[]>([]);
  itemsRef.current = items;
  const globalSettingsRef = useRef<BulkProcessingSettings>(globalSettings);
  globalSettingsRef.current = globalSettings;
  const a4SettingsRef = useRef<BulkA4PdfSettings>(a4Settings);
  a4SettingsRef.current = a4Settings;
  const zipSideModeRef = useRef<BulkExportSideMode>(zipSideMode);
  zipSideModeRef.current = zipSideMode;
  const isExportBusyRef = useRef<boolean>(false);

  // Per-file ephemeral resource maps & race-condition request guards keyed by item.id
  const itemObjectUrlsRef = useRef<Map<string, Set<string>>>(new Map());
  const pendingPdfSessionsRef = useRef<Map<string, PdfDocumentSession>>(new Map());
  const activePdfDocsRef = useRef<Map<string, PdfJsDocumentProxy>>(new Map());
  const unlockingIdsRef = useRef<Set<string>>(new Set());
  const removedIdsRef = useRef<Set<string>>(new Set());
  const itemRequestIdsRef = useRef<Map<string, number>>(new Map());
  const batchGenerationRef = useRef<number>(0);
  const passwordSessionCounterRef = useRef<number>(0);
  const isProcessingBatchRef = useRef<boolean>(false);

  const bumpItemRequestId = useCallback((itemId: string): number => {
    const next = (itemRequestIdsRef.current.get(itemId) ?? 0) + 1;
    itemRequestIdsRef.current.set(itemId, next);
    return next;
  }, []);

  const isItemRunStale = useCallback(
    (itemId: string, generation: number, reqId?: number): boolean => {
      if (removedIdsRef.current.has(itemId)) return true;
      if (batchGenerationRef.current !== generation) return true;
      if (
        reqId !== undefined &&
        itemRequestIdsRef.current.get(itemId) !== reqId
      ) {
        return true;
      }
      return false;
    },
    []
  );

  const registerItemObjectUrl = useCallback((itemId: string, url: string) => {
    if (!url) return;
    let urlSet = itemObjectUrlsRef.current.get(itemId);
    if (!urlSet) {
      urlSet = new Set<string>();
      itemObjectUrlsRef.current.set(itemId, urlSet);
    }
    urlSet.add(url);
  }, []);

  const revokeSpecificItemUrl = useCallback(
    (itemId: string, url: string | null | undefined, keepUrl?: string | null) => {
      if (!url || url === keepUrl) return;
      revokeObjectUrlSafely(url);
      itemObjectUrlsRef.current.get(itemId)?.delete(url);
    },
    []
  );

  /**
   * Revokes only rendered Front/Back cropped & enhanced URLs while preserving
   * original sourcePage URLs and item.previewUrl so settings-driven reprocessing
   * can cleanly re-render from original source/crop without re-decoding PDFs.
   */
  const releaseItemOutputCropUrlsOnly = useCallback(
    (item: BulkCardFileItem) => {
      for (const page of item.pages) {
        revokeSpecificItemUrl(item.id, page.front.croppedPreviewUrl);
        revokeSpecificItemUrl(item.id, page.front.enhancedPreviewUrl);
        revokeSpecificItemUrl(item.id, page.back.croppedPreviewUrl);
        revokeSpecificItemUrl(item.id, page.back.enhancedPreviewUrl);
      }
    },
    [revokeSpecificItemUrl]
  );

  const releaseItemPageCropUrls = useCallback(
    (item: BulkCardFileItem) => {
      for (const page of item.pages) {
        revokeSpecificItemUrl(item.id, page.sourcePreviewUrl, item.previewUrl);
        revokeSpecificItemUrl(item.id, page.front.croppedPreviewUrl);
        revokeSpecificItemUrl(item.id, page.front.enhancedPreviewUrl);
        revokeSpecificItemUrl(item.id, page.back.croppedPreviewUrl);
        revokeSpecificItemUrl(item.id, page.back.enhancedPreviewUrl);
      }
    },
    [revokeSpecificItemUrl]
  );

  const releaseItemResources = useCallback((itemId: string) => {
    const urls = itemObjectUrlsRef.current.get(itemId);
    if (urls) {
      urls.forEach((url) => revokeObjectUrlSafely(url));
      itemObjectUrlsRef.current.delete(itemId);
    }

    const pendingSession = pendingPdfSessionsRef.current.get(itemId);
    if (pendingSession) {
      pendingPdfSessionsRef.current.delete(itemId);
      void pendingSession.destroy();
    }

    const activeDoc = activePdfDocsRef.current.get(itemId);
    if (activeDoc) {
      activePdfDocsRef.current.delete(itemId);
      void activeDoc.destroy?.();
    }

    unlockingIdsRef.current.delete(itemId);
    itemRequestIdsRef.current.delete(itemId);
  }, []);

  const releaseAllResources = useCallback(() => {
    itemObjectUrlsRef.current.forEach((urls) => {
      urls.forEach((url) => revokeObjectUrlSafely(url));
    });
    itemObjectUrlsRef.current.clear();

    pendingPdfSessionsRef.current.forEach((session) => {
      void session.destroy();
    });
    pendingPdfSessionsRef.current.clear();

    activePdfDocsRef.current.forEach((doc) => {
      void doc.destroy?.();
    });
    activePdfDocsRef.current.clear();

    unlockingIdsRef.current.clear();
    itemRequestIdsRef.current.clear();
  }, []);

  useEffect(() => {
    return () => {
      batchGenerationRef.current += 1;
      isProcessingBatchRef.current = false;
      releaseAllResources();
    };
  }, [releaseAllResources]);

  const updateItemById = useCallback(
    (
      itemId: string,
      updater: (prev: BulkCardFileItem) => BulkCardFileItem
    ) => {
      setItems((prevItems) =>
        prevItems.map((item) => (item.id === itemId ? updater(item) : item))
      );
    },
    []
  );

  const renderLightweightPdfThumbnail = useCallback(
    async (
      itemId: string,
      pdfDoc: PdfJsDocumentProxy,
      generation: number
    ) => {
      if (typeof document === "undefined") {
        return { previewUrl: null, dimensions: null };
      }

      try {
        const rendered = await renderPdfDocumentPageToBlob(
          pdfDoc,
          1,
          PDF_THUMBNAIL_PREVIEW_SCALE
        );
        if (isItemRunStale(itemId, generation)) {
          return { previewUrl: null, dimensions: null };
        }

        const previewUrl = createTrackedObjectURL(rendered.blob);
        registerItemObjectUrl(itemId, previewUrl);

        return {
          previewUrl,
          dimensions: {
            width: rendered.width,
            height: rendered.height,
            aspectRatio: rendered.width / rendered.height,
          },
        };
      } catch {
        return { previewUrl: null, dimensions: null };
      }
    },
    [isItemRunStale, registerItemObjectUrl]
  );

  const processSingleUploadedFile = useCallback(
    async (initialItem: BulkCardFileItem, generation: number) => {
      const { id, file } = initialItem;

      try {
        const validation = await validateDocumentFile(file);
        if (isItemRunStale(id, generation)) return;

        if (!validation.isValid || !validation.fileType) {
          const errMsg = validation.error || "File validation failed.";
          updateItemById(id, (prev) => ({
            ...prev,
            status: "error",
            processingStatus: "failed",
            error: errMsg,
            processingBoundary: {
              ...prev.processingBoundary,
              status: "failed",
              error: errMsg,
            },
          }));
          return;
        }

        const detectedFileType = validation.fileType;
        updateItemById(id, (prev) => ({
          ...prev,
          fileType: detectedFileType,
          status: "loading",
          processingStatus: "uploaded",
          error: null,
        }));

        if (detectedFileType === "image") {
          const dimensions = await extractImageDimensions(file);
          if (isItemRunStale(id, generation)) return;

          const previewUrl = createTrackedObjectURL(file);
          registerItemObjectUrl(id, previewUrl);

          updateItemById(id, (prev) => ({
            ...prev,
            fileType: "image",
            previewUrl,
            dimensions,
            pageCount: 1,
            currentPage: 1,
            status: "ready",
            processingStatus: derivePreCropProcessingStatus(
              "ready",
              prev.selectedCardType
            ),
            error: null,
            progress: createIdleFileProgress(1),
            processingBoundary: {
              ...prev.processingBoundary,
              status:
                prev.selectedCardType !== null
                  ? "ready-for-processing"
                  : "not-started",
              error: null,
            },
          }));
          return;
        }

        const sessionResult = await openPdfDocumentSession(file);
        if (isItemRunStale(id, generation)) {
          if (sessionResult.status === "loaded") {
            await sessionResult.pdfDoc.destroy?.();
          } else {
            await sessionResult.session.destroy();
          }
          return;
        }

        if (sessionResult.status === "password-required") {
          pendingPdfSessionsRef.current.set(id, sessionResult.session);
          const sessionId = ++passwordSessionCounterRef.current;

          updateItemById(id, (prev) => ({
            ...prev,
            fileType: "pdf",
            status: "password-required",
            processingStatus: "uploaded",
            error: null,
            pdfPassword: {
              sessionId,
              status: "required",
              fileName: prev.fileName,
              fileSizeFormatted: prev.fileSizeFormatted,
              error: null,
              attemptCount: 0,
            },
          }));
          return;
        }

        activePdfDocsRef.current.set(id, sessionResult.pdfDoc);
        const thumb = await renderLightweightPdfThumbnail(
          id,
          sessionResult.pdfDoc,
          generation
        );
        if (isItemRunStale(id, generation)) {
          releaseItemResources(id);
          return;
        }

        updateItemById(id, (prev) => ({
          ...prev,
          fileType: "pdf",
          previewUrl: thumb.previewUrl,
          dimensions: thumb.dimensions,
          pageCount: sessionResult.pageCount,
          currentPage: 1,
          status: "ready",
          processingStatus: derivePreCropProcessingStatus(
            "ready",
            prev.selectedCardType
          ),
          error: null,
          pdfPassword: null,
          progress: createIdleFileProgress(sessionResult.pageCount),
          processingBoundary: {
            ...prev.processingBoundary,
            status:
              prev.selectedCardType !== null
                ? "ready-for-processing"
                : "not-started",
            error: null,
          },
        }));
      } catch (err) {
        if (isItemRunStale(id, generation)) return;
        const classified = classifyPdfLoadError(err);
        updateItemById(id, (prev) => ({
          ...prev,
          status: "error",
          processingStatus: "failed",
          error: classified.message,
          pdfPassword: null,
          processingBoundary: {
            ...prev.processingBoundary,
            status: "failed",
            error: classified.message,
          },
        }));
      }
    },
    [
      isItemRunStale,
      registerItemObjectUrl,
      releaseItemResources,
      renderLightweightPdfThumbnail,
      updateItemById,
    ]
  );

  /**
   * Adds multiple selected or dropped files with isolated per-file state.
   */
  const addFiles = useCallback(
    async (incomingFiles: FileList | File[]) => {
      const fileArray = Array.from(incomingFiles || []).filter(Boolean);
      if (fileArray.length === 0) return;

      setBatchNotice(null);
      const generation = batchGenerationRef.current;
      const newItems = fileArray.map((file) => createInitialBulkFileItem(file));

      setItems((prev) => recomputeDuplicateFlags([...prev, ...newItems]));

      await Promise.allSettled(
        newItems.map((item) => processSingleUploadedFile(item, generation))
      );
    },
    [processSingleUploadedFile]
  );

  /**
   * Updates Global Settings and invalidates ONLY files that inherit global
   * settings and already had processed outputs. Files with per-file overrides
   * are never overwritten.
   */
  const updateGlobalSettings = useCallback(
    (updates: BulkProcessingSettingsUpdate) => {
      const nextGlobal = mergeBulkProcessingSettings(
        globalSettingsRef.current,
        updates
      );
      globalSettingsRef.current = nextGlobal;
      setGlobalSettings(nextGlobal);

      // Revoke stale output URLs and bump request IDs for inheriting items
      for (const item of itemsRef.current) {
        if (item.overrideSettings === null) {
          bumpItemRequestId(item.id);
          if (item.pages.some((p) => p.front.isCropped || p.back.isCropped)) {
            releaseItemOutputCropUrlsOnly(item);
          }
        }
      }

      setItems((prevItems) =>
        prevItems.map((item) => applyGlobalSettingsChangeToItem(item, nextGlobal))
      );
    },
    [bumpItemRequestId, releaseItemOutputCropUrlsOnly]
  );

  const resetGlobalSettings = useCallback(() => {
    const defaults = createDefaultBulkProcessingSettings();
    updateGlobalSettings(defaults);
  }, [updateGlobalSettings]);

  /**
   * Applies a per-file settings override for a single file, invalidating its
   * prior processed result and marking it ready for reprocessing.
   */
  const setFileSettingsOverride = useCallback(
    (itemId: string, updates: BulkProcessingSettingsUpdate) => {
      bumpItemRequestId(itemId);
      const existing = itemsRef.current.find((it) => it.id === itemId);
      if (
        existing &&
        existing.pages.some((p) => p.front.isCropped || p.back.isCropped)
      ) {
        releaseItemOutputCropUrlsOnly(existing);
      }

      updateItemById(itemId, (prev) =>
        applyFileSettingsOverride(prev, globalSettingsRef.current, updates)
      );
    },
    [bumpItemRequestId, releaseItemOutputCropUrlsOnly, updateItemById]
  );

  /**
   * Resets an individual file back to inheriting global settings.
   */
  const resetFileSettingsToGlobal = useCallback(
    (itemId: string) => {
      bumpItemRequestId(itemId);
      const existing = itemsRef.current.find((it) => it.id === itemId);
      if (
        existing &&
        existing.pages.some((p) => p.front.isCropped || p.back.isCropped)
      ) {
        releaseItemOutputCropUrlsOnly(existing);
      }

      updateItemById(itemId, (prev) =>
        resetItemOverrideToGlobal(prev, globalSettingsRef.current)
      );
    },
    [bumpItemRequestId, releaseItemOutputCropUrlsOnly, updateItemById]
  );

  const toggleFileSettingsOpen = useCallback(
    (itemId: string) => {
      updateItemById(itemId, (prev) => ({
        ...prev,
        isSettingsOpen: !prev.isSettingsOpen,
      }));
    },
    [updateItemById]
  );

  /**
   * Manually sets or clears the document type for a single file.
   */
  const setFileCardType = useCallback(
    (itemId: string, cardType: BulkCardTypeId | null) => {
      setBatchNotice(null);
      const existing = itemsRef.current.find((it) => it.id === itemId);
      if (existing && existing.selectedCardType !== cardType) {
        bumpItemRequestId(itemId);
        releaseItemPageCropUrls(existing);
        setActiveCropEditor((curr) =>
          curr?.itemId === itemId ? null : curr
        );
      }

      updateItemById(itemId, (prev) =>
        applyManualCardTypeSelection(prev, cardType)
      );
    },
    [bumpItemRequestId, releaseItemPageCropUrls, updateItemById]
  );

  /**
   * Configures Custom Document side mode ("both", "front-only", "back-only")
   * independently for a single item.
   */
  const setFileCustomSidesMode = useCallback(
    (itemId: string, mode: CustomSidesMode) => {
      const existing = itemsRef.current.find((it) => it.id === itemId);
      if (existing && existing.customSidesMode !== mode) {
        bumpItemRequestId(itemId);
        releaseItemPageCropUrls(existing);
        setActiveCropEditor((curr) =>
          curr?.itemId === itemId ? null : curr
        );
      }

      updateItemById(itemId, (prev) =>
        applyCustomSidesModeSelection(prev, mode)
      );
    },
    [bumpItemRequestId, releaseItemPageCropUrls, updateItemById]
  );

  /**
   * Unlocks a single password-protected PDF file without affecting any other file.
   */
  const submitFilePdfPassword = useCallback(
    async (itemId: string, password: string): Promise<boolean> => {
      if (unlockingIdsRef.current.has(itemId)) return false;

      const session = pendingPdfSessionsRef.current.get(itemId);
      if (!session) return false;

      if (!password || password.trim().length === 0) {
        updateItemById(itemId, (prev) => {
          if (!prev.pdfPassword) return prev;
          return {
            ...prev,
            pdfPassword: {
              ...prev.pdfPassword,
              status:
                prev.pdfPassword.attemptCount > 0 ? "incorrect" : "required",
              error: "Please enter the PDF password.",
            },
          };
        });
        return false;
      }

      const generation = batchGenerationRef.current;
      unlockingIdsRef.current.add(itemId);

      updateItemById(itemId, (prev) => {
        if (!prev.pdfPassword) return prev;
        return {
          ...prev,
          pdfPassword: {
            ...prev.pdfPassword,
            status: "verifying",
            error: null,
          },
        };
      });

      try {
        const unlockResult = await session.submitPassword(password);
        if (isItemRunStale(itemId, generation)) {
          if (unlockResult.status === "unlocked") {
            await unlockResult.pdfDoc.destroy?.();
          }
          return false;
        }

        if (unlockResult.status === "incorrect-password") {
          updateItemById(itemId, (prev) => {
            if (!prev.pdfPassword) return prev;
            return {
              ...prev,
              pdfPassword: {
                ...prev.pdfPassword,
                status: "incorrect",
                error: "Incorrect password. Please try again.",
                attemptCount: prev.pdfPassword.attemptCount + 1,
              },
            };
          });
          return false;
        }

        if (unlockResult.status === "empty-password") {
          updateItemById(itemId, (prev) => {
            if (!prev.pdfPassword) return prev;
            return {
              ...prev,
              pdfPassword: {
                ...prev.pdfPassword,
                status:
                  prev.pdfPassword.attemptCount > 0 ? "incorrect" : "required",
                error: unlockResult.message,
              },
            };
          });
          return false;
        }

        if (unlockResult.status === "unlocked") {
          pendingPdfSessionsRef.current.delete(itemId);
          activePdfDocsRef.current.set(itemId, unlockResult.pdfDoc);

          const thumb = await renderLightweightPdfThumbnail(
            itemId,
            unlockResult.pdfDoc,
            generation
          );
          if (isItemRunStale(itemId, generation)) {
            releaseItemResources(itemId);
            return false;
          }

          updateItemById(idOrPrev(itemId), (prev) => ({
            ...prev,
            status: "ready",
            processingStatus: derivePreCropProcessingStatus(
              "ready",
              prev.selectedCardType
            ),
            error: null,
            pageCount: unlockResult.pageCount,
            currentPage: 1,
            previewUrl: thumb.previewUrl,
            dimensions: thumb.dimensions,
            pdfPassword: null,
            progress: createIdleFileProgress(unlockResult.pageCount),
            processingBoundary: {
              ...prev.processingBoundary,
              status:
                prev.selectedCardType !== null
                  ? "ready-for-processing"
                  : "not-started",
              error: null,
            },
          }));
          return true;
        }

        if (unlockResult.status === "cancelled") {
          return false;
        }

        pendingPdfSessionsRef.current.delete(itemId);
        void session.destroy();
        updateItemById(itemId, (prev) => ({
          ...prev,
          status: "error",
          processingStatus: "failed",
          error: unlockResult.message,
          pdfPassword: null,
          processingBoundary: {
            ...prev.processingBoundary,
            status: "failed",
            error: unlockResult.message,
          },
        }));
        return false;
      } catch (err) {
        if (isItemRunStale(itemId, generation)) return false;
        const classified = classifyPdfLoadError(err);
        pendingPdfSessionsRef.current.delete(itemId);
        void session.destroy();
        updateItemById(itemId, (prev) => ({
          ...prev,
          status: "error",
          processingStatus: "failed",
          error: classified.message,
          pdfPassword: null,
          processingBoundary: {
            ...prev.processingBoundary,
            status: "failed",
            error: classified.message,
          },
        }));
        return false;
      } finally {
        unlockingIdsRef.current.delete(itemId);
      }
    },
    [
      isItemRunStale,
      releaseItemResources,
      renderLightweightPdfThumbnail,
      updateItemById,
    ]
  );

  /**
   * Executes Auto Crop + Enhancement for a single file with request-ID race-condition protection.
   * When valid source pages already exist (e.g. after settings change), re-renders directly
   * from original source/crop data without re-running enhancement on already-enhanced output.
   */
  const executeAutoCropForItem = useCallback(
    async (
      itemId: string,
      generation: number,
      forceFullRedetect: boolean = false
    ): Promise<"completed" | "review-required" | "failed"> => {
      const target = itemsRef.current.find((it) => it.id === itemId);
      if (!target || removedIdsRef.current.has(itemId) || batchGenerationRef.current !== generation) {
        return "failed";
      }

      if (target.status !== "ready" || !target.selectedCardType) {
        updateItemById(itemId, (prev) => ({
          ...prev,
          processingStatus: derivePreCropProcessingStatus(
            prev.status,
            prev.selectedCardType
          ),
        }));
        return "failed";
      }

      const effectiveSettings = cloneBulkProcessingSettings(
        getEffectiveFileSettings(target, globalSettingsRef.current)
      );
      const runReqId = bumpItemRequestId(itemId);

      const canReuseRenderedSources =
        !forceFullRedetect &&
        target.pages.length > 0 &&
        target.pages.every((p) => p.sourcePreviewUrl && p.sourceDimensions);

      if (canReuseRenderedSources) {
        releaseItemOutputCropUrlsOnly(target);
      } else {
        releaseItemPageCropUrls(target);
      }

      setActiveCropEditor((curr) => (curr?.itemId === itemId ? null : curr));

      updateItemById(itemId, (prev) => ({
        ...prev,
        processingStatus: "processing",
        error: null,
        needsReprocess: false,
        pages: canReuseRenderedSources ? prev.pages : [],
        activeResultPage: canReuseRenderedSources ? prev.activeResultPage : 1,
        progress: {
          currentPage: 1,
          totalPages: Math.max(1, prev.pageCount || 1),
          stage: canReuseRenderedSources ? "enhancing" : "detecting",
          message: canReuseRenderedSources
            ? "Applying settings & refreshing previews..."
            : "Starting Auto Crop...",
        },
        processingBoundary: {
          ...prev.processingBoundary,
          status: "processing",
          error: null,
        },
      }));

      const createdDuringRun: string[] = [];

      try {
        let nextPages: BulkFilePageResult[];

        if (canReuseRenderedSources) {
          nextPages = await reprocessPagesFromExistingSource({
            item: target,
            effectiveSettings,
            isCancelled: () => isItemRunStale(itemId, generation, runReqId),
            onProgress: (progress) => {
              if (isItemRunStale(itemId, generation, runReqId)) return;
              updateItemById(itemId, (prev) => ({
                ...prev,
                progress,
              }));
            },
            onRegisterObjectUrl: (url) => {
              createdDuringRun.push(url);
              registerItemObjectUrl(itemId, url);
            },
          });
        } else {
          const result = await processBulkFileWithDocumentStudio({
            item: target,
            effectiveSettings,
            activePdfDoc: activePdfDocsRef.current.get(itemId) ?? null,
            isCancelled: () => isItemRunStale(itemId, generation, runReqId),
            onProgress: (progress) => {
              if (isItemRunStale(itemId, generation, runReqId)) return;
              updateItemById(itemId, (prev) => ({
                ...prev,
                progress,
              }));
            },
            onRegisterObjectUrl: (url) => {
              createdDuringRun.push(url);
              registerItemObjectUrl(itemId, url);
            },
            onPdfDocOpened: (pdfDoc) => {
              if (isItemRunStale(itemId, generation, runReqId)) {
                void pdfDoc.destroy?.();
                return;
              }
              activePdfDocsRef.current.set(itemId, pdfDoc);
            },
          });
          nextPages = result.pages;
        }

        // Guard against rapid setting changes / removals that occurred during async work
        if (isItemRunStale(itemId, generation, runReqId)) {
          createdDuringRun.forEach((url) =>
            revokeSpecificItemUrl(itemId, url, target.previewUrl)
          );
          return "failed";
        }

        const nextStatus = deriveProcessingStatusFromPages(nextPages);
        const firstErrorPage = nextPages.find((p) => p.error);
        const fileLevelError =
          nextStatus === "failed"
            ? firstErrorPage?.error || "Failed to process document pages."
            : null;

        updateItemById(itemId, (prev) => ({
          ...prev,
          processingStatus: nextStatus,
          error: fileLevelError,
          needsReprocess: false,
          appliedSettingsSnapshot: effectiveSettings,
          pages: nextPages,
          activeResultPage: Math.min(
            Math.max(1, prev.activeResultPage),
            Math.max(1, nextPages.length)
          ),
          isExpanded: true,
          progress: {
            currentPage: nextPages.length,
            totalPages: nextPages.length,
            stage: nextStatus === "failed" ? "error" : "done",
            message:
              nextStatus === "completed"
                ? `Processed ${nextPages.length} page${nextPages.length === 1 ? "" : "s"} at ${effectiveSettings.dpi} DPI`
                : nextStatus === "review-required"
                ? "Review crop boundaries before exporting"
                : fileLevelError,
          },
          processingBoundary: {
            ...prev.processingBoundary,
            status: nextStatus === "failed" ? "failed" : "completed",
            error: fileLevelError,
          },
        }));

        return nextStatus === "failed"
          ? "failed"
          : nextStatus === "review-required"
          ? "review-required"
          : "completed";
      } catch (err) {
        if (isItemRunStale(itemId, generation, runReqId)) {
          createdDuringRun.forEach((url) =>
            revokeSpecificItemUrl(itemId, url, target.previewUrl)
          );
          return "failed";
        }

        const classified = classifyPdfLoadError(err);
        updateItemById(itemId, (prev) => ({
          ...prev,
          processingStatus: "failed",
          error: classified.message,
          needsReprocess: false,
          progress: {
            currentPage: 0,
            totalPages: Math.max(1, prev.pageCount || 1),
            stage: "error",
            message: classified.message,
          },
          processingBoundary: {
            ...prev.processingBoundary,
            status: "failed",
            error: classified.message,
          },
        }));
        return "failed";
      }
    },
    [
      bumpItemRequestId,
      isItemRunStale,
      registerItemObjectUrl,
      releaseItemOutputCropUrlsOnly,
      releaseItemPageCropUrls,
      revokeSpecificItemUrl,
      updateItemById,
    ]
  );

  /**
   * Controlled Queue Auto Crop trigger ("Apply Bulk Crop").
   * Processes items that are ready-to-process (initial upload or invalidated by settings).
   */
  const applyBulkCrop = useCallback(async () => {
    if (isProcessingBatchRef.current) return;

    const currentItems = itemsRef.current;
    const validation = validateBatchForBulkCrop(currentItems);

    if (validation.readyItems.length === 0) {
      if (validation.waitingForTypeItems.length > 0) {
        setBatchNotice({
          type: "warning",
          message: `Select a document type for ${validation.waitingForTypeItems.length} file${validation.waitingForTypeItems.length === 1 ? "" : "s"} before applying Bulk Crop.`,
        });
      } else if (validation.passwordRequiredItems.length > 0) {
        setBatchNotice({
          type: "warning",
          message: `Unlock ${validation.passwordRequiredItems.length} password-protected PDF${validation.passwordRequiredItems.length === 1 ? "" : "s"} before processing.`,
        });
      } else {
        setBatchNotice({
          type: "info",
          message: "Upload at least one valid PDF or image file to apply Bulk Crop.",
        });
      }
      return;
    }

    // Prefer processing pending/invalidated items first; if all are already up-to-date, reprocess all valid assigned items
    const pendingItems = validation.readyItems.filter(
      (it) =>
        it.processingStatus === "ready-to-process" ||
        it.needsReprocess ||
        it.pages.length === 0
    );
    const queue = pendingItems.length > 0 ? pendingItems : validation.readyItems;

    if (
      validation.waitingForTypeItems.length > 0 ||
      validation.passwordRequiredItems.length > 0
    ) {
      const skippedParts: string[] = [];
      if (validation.waitingForTypeItems.length > 0) {
        skippedParts.push(
          `${validation.waitingForTypeItems.length} waiting for document type`
        );
      }
      if (validation.passwordRequiredItems.length > 0) {
        skippedParts.push(
          `${validation.passwordRequiredItems.length} locked PDF${validation.passwordRequiredItems.length === 1 ? "" : "s"}`
        );
      }
      setBatchNotice({
        type: "warning",
        message: `Processing ${queue.length} file${queue.length === 1 ? "" : "s"}. Skipped: ${skippedParts.join(", ")}.`,
      });
    } else {
      setBatchNotice(null);
    }

    const generation = batchGenerationRef.current;
    isProcessingBatchRef.current = true;

    let completedInRun = 0;
    let failedInRun = 0;
    let reviewRequiredInRun = 0;

    setBatchProgress({
      isRunning: true,
      totalQueued: queue.length,
      completedInRun: 0,
      failedInRun: 0,
      reviewRequiredInRun: 0,
      currentFileId: queue[0]?.id ?? null,
      currentFileName: queue[0]?.fileName ?? null,
      percentage: 0,
    });

    try {
      await runControlledBulkQueue(
        queue,
        async (queuedItem) => {
          if (batchGenerationRef.current !== generation) return;

          setBatchProgress((prev) => ({
            ...prev,
            currentFileId: queuedItem.id,
            currentFileName: queuedItem.fileName,
          }));

          const outcome = await executeAutoCropForItem(
            queuedItem.id,
            generation,
            false
          );

          if (outcome === "failed") {
            failedInRun += 1;
          } else if (outcome === "review-required") {
            reviewRequiredInRun += 1;
            completedInRun += 1;
          } else {
            completedInRun += 1;
          }

          if (batchGenerationRef.current === generation) {
            const processedTotal = completedInRun + failedInRun;
            setBatchProgress({
              isRunning: processedTotal < queue.length,
              totalQueued: queue.length,
              completedInRun,
              failedInRun,
              reviewRequiredInRun,
              currentFileId:
                processedTotal < queue.length ? queuedItem.id : null,
              currentFileName:
                processedTotal < queue.length ? queuedItem.fileName : null,
              percentage: Math.round((processedTotal / queue.length) * 100),
            });
          }
        },
        {
          concurrency: 1,
          isCancelled: () => batchGenerationRef.current !== generation,
        }
      );
    } finally {
      isProcessingBatchRef.current = false;
      if (batchGenerationRef.current === generation) {
        setBatchProgress((prev) => ({
          ...prev,
          isRunning: false,
          currentFileId: null,
          currentFileName: null,
          percentage: prev.totalQueued > 0 ? 100 : 0,
        }));
      }
    }
  }, [executeAutoCropForItem]);

  /**
   * Reprocesses a single uploaded file independently without affecting other files.
   */
  const reprocessFile = useCallback(
    async (itemId: string) => {
      if (isProcessingBatchRef.current) return;
      const target = itemsRef.current.find((it) => it.id === itemId);
      if (!target || target.processingStatus === "processing") return;

      if (target.status === "password-required") {
        setBatchNotice({
          type: "warning",
          message: `Unlock "${target.fileName}" before processing.`,
        });
        return;
      }
      if (target.status !== "ready" || !target.selectedCardType) {
        setBatchNotice({
          type: "warning",
          message: `Select a document type for "${target.fileName}" before processing.`,
        });
        return;
      }

      const generation = batchGenerationRef.current;
      await executeAutoCropForItem(itemId, generation, false);
    },
    [executeAutoCropForItem]
  );

  const toggleFileExpanded = useCallback(
    (itemId: string) => {
      updateItemById(itemId, (prev) => ({
        ...prev,
        isExpanded: !prev.isExpanded,
      }));
    },
    [updateItemById]
  );

  const setFileActiveResultPage = useCallback(
    (itemId: string, pageNumber: number) => {
      updateItemById(itemId, (prev) => ({
        ...prev,
        activeResultPage: Math.max(
          1,
          Math.min(pageNumber, Math.max(1, prev.pages.length))
        ),
      }));
    },
    [updateItemById]
  );

  const togglePageSideBeforeAfter = useCallback(
    (itemId: string, pageNumber: number, side: DocumentSide) => {
      updateItemById(itemId, (prev) => ({
        ...prev,
        pages: prev.pages.map((p) => {
          if (p.pageNumber !== pageNumber) return p;
          if (side === "front") {
            return {
              ...p,
              front: { ...p.front, showBefore: !p.front.showBefore },
            };
          }
          return {
            ...p,
            back: { ...p.back, showBefore: !p.back.showBefore },
          };
        }),
      }));
    },
    [updateItemById]
  );

  const openPageCropEditor = useCallback(
    (itemId: string, pageNumber: number, side: DocumentSide) => {
      setActiveCropEditor({ itemId, pageNumber, side });
    },
    []
  );

  const closePageCropEditor = useCallback(() => {
    setActiveCropEditor(null);
  }, []);

  /**
   * Applies a manual crop adjustment from DocumentCropEditor using active settings.
   */
  const applyPageSideCrop = useCallback(
    async (
      itemId: string,
      pageNumber: number,
      side: DocumentSide,
      crop: CropCoordinates,
      rotation: number
    ) => {
      const item = itemsRef.current.find((it) => it.id === itemId);
      const pageResult = item?.pages.find((p) => p.pageNumber === pageNumber);
      if (
        !item ||
        !pageResult ||
        !pageResult.sourcePreviewUrl ||
        !pageResult.sourceDimensions
      ) {
        return;
      }

      const cardOpt = getBulkCardTypeOption(item.selectedCardType);
      if (!cardOpt) return;
      const docDef = getDocumentTypeDefinition(cardOpt.docTypeId);
      const effectiveSettings = cloneBulkProcessingSettings(
        getEffectiveFileSettings(item, globalSettingsRef.current)
      );
      const generation = batchGenerationRef.current;
      const reqId = bumpItemRequestId(itemId);

      const currentSide = side === "front" ? pageResult.front : pageResult.back;
      const oldCroppedUrl = currentSide.croppedPreviewUrl;
      const oldEnhancedUrl = currentSide.enhancedPreviewUrl;
      const createdUrls: string[] = [];

      const { sideResult: updatedSide, resolution } =
        await renderManualOrResetPageSideCrop({
          sourcePreviewUrl: pageResult.sourcePreviewUrl,
          sourceDimensions: pageResult.sourceDimensions,
          docTypeId: cardOpt.docTypeId,
          targetAspectRatio: docDef.targetDimensions?.aspectRatio ?? null,
          crop,
          rotation,
          isManualCrop: true,
          effectiveSettings,
          isCancelled: () => isItemRunStale(itemId, generation, reqId),
          onRegisterObjectUrl: (url) => {
            createdUrls.push(url);
            registerItemObjectUrl(itemId, url);
          },
        });

      if (isItemRunStale(itemId, generation, reqId)) {
        createdUrls.forEach((url) => revokeSpecificItemUrl(itemId, url));
        return;
      }

      revokeSpecificItemUrl(itemId, oldCroppedUrl);
      revokeSpecificItemUrl(itemId, oldEnhancedUrl);

      updateItemById(itemId, (prev) => {
        const nextPages: BulkFilePageResult[] = prev.pages.map((p) => {
          if (p.pageNumber !== pageNumber) return p;
          const nextPage: BulkFilePageResult = {
            ...p,
            front: side === "front" ? updatedSide : p.front,
            back: side === "back" ? updatedSide : p.back,
            frontResolution:
              side === "front" ? resolution : p.frontResolution,
            backResolution: side === "back" ? resolution : p.backResolution,
          };
          const anyCropped =
            nextPage.front.isCropped || nextPage.back.isCropped;
          return {
            ...nextPage,
            needsReview: !anyCropped,
          };
        });
        return {
          ...prev,
          pages: nextPages,
          needsReprocess: false,
          appliedSettingsSnapshot: effectiveSettings,
          processingStatus: deriveProcessingStatusFromPages(nextPages),
        };
      });

      setActiveCropEditor(null);
    },
    [
      bumpItemRequestId,
      isItemRunStale,
      registerItemObjectUrl,
      revokeSpecificItemUrl,
      updateItemById,
    ]
  );

  /**
   * Resets a specific side's crop back to its initial Auto Crop detected region.
   */
  const resetPageSideCrop = useCallback(
    async (itemId: string, pageNumber: number, side: DocumentSide) => {
      const item = itemsRef.current.find((it) => it.id === itemId);
      const pageResult = item?.pages.find((p) => p.pageNumber === pageNumber);
      if (
        !item ||
        !pageResult ||
        !pageResult.sourcePreviewUrl ||
        !pageResult.sourceDimensions
      ) {
        return;
      }

      const initialCrop =
        side === "front"
          ? pageResult.initialFrontCrop
          : pageResult.initialBackCrop;

      if (!initialCrop) {
        await reprocessFile(itemId);
        return;
      }

      const cardOpt = getBulkCardTypeOption(item.selectedCardType);
      if (!cardOpt) return;
      const docDef = getDocumentTypeDefinition(cardOpt.docTypeId);
      const effectiveSettings = cloneBulkProcessingSettings(
        getEffectiveFileSettings(item, globalSettingsRef.current)
      );
      const generation = batchGenerationRef.current;
      const reqId = bumpItemRequestId(itemId);

      const currentSide = side === "front" ? pageResult.front : pageResult.back;
      const oldCroppedUrl = currentSide.croppedPreviewUrl;
      const oldEnhancedUrl = currentSide.enhancedPreviewUrl;
      const createdUrls: string[] = [];

      const { sideResult: resetSide, resolution } =
        await renderManualOrResetPageSideCrop({
          sourcePreviewUrl: pageResult.sourcePreviewUrl,
          sourceDimensions: pageResult.sourceDimensions,
          docTypeId: cardOpt.docTypeId,
          targetAspectRatio: docDef.targetDimensions?.aspectRatio ?? null,
          crop: initialCrop,
          rotation: 0,
          isManualCrop: false,
          effectiveSettings,
          isCancelled: () => isItemRunStale(itemId, generation, reqId),
          onRegisterObjectUrl: (url) => {
            createdUrls.push(url);
            registerItemObjectUrl(itemId, url);
          },
        });

      if (isItemRunStale(itemId, generation, reqId)) {
        createdUrls.forEach((url) => revokeSpecificItemUrl(itemId, url));
        return;
      }

      revokeSpecificItemUrl(itemId, oldCroppedUrl);
      revokeSpecificItemUrl(itemId, oldEnhancedUrl);

      updateItemById(itemId, (prev) => {
        const nextPages = prev.pages.map((p) => {
          if (p.pageNumber !== pageNumber) return p;
          return {
            ...p,
            front: side === "front" ? resetSide : p.front,
            back: side === "back" ? resetSide : p.back,
            frontResolution:
              side === "front" ? resolution : p.frontResolution,
            backResolution: side === "back" ? resolution : p.backResolution,
          };
        });
        return {
          ...prev,
          pages: nextPages,
          needsReprocess: false,
          appliedSettingsSnapshot: effectiveSettings,
          processingStatus: deriveProcessingStatusFromPages(nextPages),
        };
      });
    },
    [
      bumpItemRequestId,
      isItemRunStale,
      registerItemObjectUrl,
      reprocessFile,
      revokeSpecificItemUrl,
      updateItemById,
    ]
  );

  const downloadPageSidePreview = useCallback(
    async (itemId: string, pageNumber: number, side: DocumentSide) => {
      const item = itemsRef.current.find((it) => it.id === itemId);
      const pageResult = item?.pages.find((p) => p.pageNumber === pageNumber);
      if (!item || !pageResult) return;
      const effectiveSettings = getEffectiveFileSettings(
        item,
        globalSettingsRef.current
      );
      const downloadKey = `${itemId}:${pageNumber}:${side}:image`;
      setExportJob((prev) => ({
        ...prev,
        activeIndividualDownloadKey: downloadKey,
        error: null,
      }));
      try {
        const fileName = await downloadIndividualSideImage({
          item,
          pageResult,
          side,
          effectiveSettings,
        });
        setExportJob((prev) => ({
          ...prev,
          activeIndividualDownloadKey: null,
          successMessage: `Downloaded ${fileName}`,
        }));
      } catch (err) {
        setExportJob((prev) => ({
          ...prev,
          activeIndividualDownloadKey: null,
          error:
            err instanceof Error
              ? err.message
              : "Failed to download side image.",
        }));
      }
    },
    []
  );

  const downloadPageSidePdf = useCallback(
    async (itemId: string, pageNumber: number, side: DocumentSide) => {
      const item = itemsRef.current.find((it) => it.id === itemId);
      const pageResult = item?.pages.find((p) => p.pageNumber === pageNumber);
      if (!item || !pageResult) return;
      const effectiveSettings = getEffectiveFileSettings(
        item,
        globalSettingsRef.current
      );
      const downloadKey = `${itemId}:${pageNumber}:${side}:pdf`;
      setExportJob((prev) => ({
        ...prev,
        activeIndividualDownloadKey: downloadKey,
        error: null,
      }));
      try {
        const fileName = await downloadIndividualSidePdf({
          item,
          pageResult,
          side,
          effectiveSettings,
        });
        setExportJob((prev) => ({
          ...prev,
          activeIndividualDownloadKey: null,
          successMessage: `Downloaded ${fileName}`,
        }));
      } catch (err) {
        setExportJob((prev) => ({
          ...prev,
          activeIndividualDownloadKey: null,
          error:
            err instanceof Error ? err.message : "Failed to generate side PDF.",
        }));
      }
    },
    []
  );

  const downloadPageCombinedPdf = useCallback(
    async (itemId: string, pageNumber: number) => {
      const item = itemsRef.current.find((it) => it.id === itemId);
      const pageResult = item?.pages.find((p) => p.pageNumber === pageNumber);
      if (!item || !pageResult) return;
      const effectiveSettings = getEffectiveFileSettings(
        item,
        globalSettingsRef.current
      );
      const downloadKey = `${itemId}:${pageNumber}:combined:pdf`;
      setExportJob((prev) => ({
        ...prev,
        activeIndividualDownloadKey: downloadKey,
        error: null,
      }));
      try {
        const fileName = await downloadIndividualCombinedPdf({
          item,
          pageResult,
          effectiveSettings,
        });
        setExportJob((prev) => ({
          ...prev,
          activeIndividualDownloadKey: null,
          successMessage: `Downloaded ${fileName}`,
        }));
      } catch (err) {
        setExportJob((prev) => ({
          ...prev,
          activeIndividualDownloadKey: null,
          error:
            err instanceof Error
              ? err.message
              : "Failed to generate combined PDF.",
        }));
      }
    },
    []
  );

  const toggleFileSelectedForExport = useCallback(
    (itemId: string) => {
      updateItemById(itemId, (prev) => ({
        ...prev,
        selectedForExport: !prev.selectedForExport,
      }));
    },
    [updateItemById]
  );

  const selectAllCompletedForExport = useCallback(() => {
    setItems((prev) =>
      prev.map((item) =>
        item.processingStatus === "completed" && !item.needsReprocess
          ? { ...item, selectedForExport: true }
          : item
      )
    );
  }, []);

  const deselectAllForExport = useCallback(() => {
    setItems((prev) =>
      prev.map((item) => ({ ...item, selectedForExport: false }))
    );
  }, []);

  const approveReviewRequiredFile = useCallback(
    (itemId: string) => {
      updateItemById(itemId, (prev) => markBulkItemReviewed(prev));
    },
    [updateItemById]
  );

  const updateA4Settings = useCallback(
    (updates: BulkA4PdfSettingsUpdate) => {
      setA4Settings((prev) => {
        const nextCustomPaper = updates.customPaper
          ? { ...prev.customPaper, ...updates.customPaper }
          : prev.customPaper;

        const nextMargins = updates.margins
          ? { ...prev.margins, ...updates.margins }
          : updates.marginPreset &&
            updates.marginPreset !== "custom" &&
            MARGIN_PRESET_VALUES[updates.marginPreset]
          ? { ...MARGIN_PRESET_VALUES[updates.marginPreset] }
          : prev.margins;

        const nextCustomPosition = updates.customPosition
          ? { ...prev.customPosition, ...updates.customPosition }
          : prev.customPosition;

        const nextBorder = updates.border
          ? { ...prev.border, ...updates.border }
          : prev.border;

        return {
          ...prev,
          ...updates,
          customPaper: nextCustomPaper,
          margins: nextMargins,
          customPosition: nextCustomPosition,
          border: nextBorder,
        };
      });
    },
    []
  );

  const downloadAllZip = useCallback(async () => {
    if (isExportBusyRef.current) return;
    isExportBusyRef.current = true;

    setExportJob({
      isExportingZip: true,
      isExportingA4Pdf: false,
      activeIndividualDownloadKey: null,
      progressPercentage: 0,
      progressMessage: "Preparing ZIP archive...",
      error: null,
      successMessage: null,
      lastSkippedReport: [],
    });

    try {
      const result = await generateBulkExportZip({
        items: itemsRef.current,
        globalSettings: globalSettingsRef.current,
        sideMode: zipSideModeRef.current,
        layoutSettings: a4SettingsRef.current,
        onProgress: (percentage, message) => {
          setExportJob((prev) => ({
            ...prev,
            progressPercentage: percentage,
            progressMessage: message,
          }));
        },
      });

      downloadPdfBlob(result.blob, result.fileName);

      setExportJob({
        isExportingZip: false,
        isExportingA4Pdf: false,
        activeIndividualDownloadKey: null,
        progressPercentage: 100,
        progressMessage: null,
        error: null,
        successMessage: `Downloaded ${result.fileName} (${result.entryCount} files from ${result.exportedFilesCount} document${result.exportedFilesCount === 1 ? "" : "s"}).`,
        lastSkippedReport: result.skippedEntries,
      });
    } catch (err) {
      setExportJob((prev) => ({
        ...prev,
        isExportingZip: false,
        isExportingA4Pdf: false,
        progressPercentage: 0,
        progressMessage: null,
        error:
          err instanceof Error
            ? err.message
            : "Failed to generate ZIP archive.",
      }));
    } finally {
      isExportBusyRef.current = false;
    }
  }, []);

  const createCombinedA4Pdf = useCallback(async () => {
    if (isExportBusyRef.current) return;
    isExportBusyRef.current = true;

    const sizeLabel =
      a4SettingsRef.current.paperSize === "4x6"
        ? "4×6"
        : a4SettingsRef.current.paperSize === "letter"
        ? "Letter"
        : a4SettingsRef.current.paperSize === "custom"
        ? "Custom"
        : a4SettingsRef.current.paperSize.toUpperCase();

    setExportJob({
      isExportingZip: false,
      isExportingA4Pdf: true,
      activeIndividualDownloadKey: null,
      progressPercentage: 0,
      progressMessage: `Preparing ${sizeLabel} Combined PDF...`,
      error: null,
      successMessage: null,
      lastSkippedReport: [],
    });

    try {
      const result = await generateBulkCombinedA4Pdf({
        items: itemsRef.current,
        globalSettings: globalSettingsRef.current,
        a4Settings: a4SettingsRef.current,
        onProgress: (percentage, message) => {
          setExportJob((prev) => ({
            ...prev,
            progressPercentage: percentage,
            progressMessage: message,
          }));
        },
      });

      downloadPdfBlob(result.blob, result.fileName);

      setExportJob({
        isExportingZip: false,
        isExportingA4Pdf: false,
        activeIndividualDownloadKey: null,
        progressPercentage: 100,
        progressMessage: null,
        error: null,
        successMessage: `Created ${result.fileName} (${result.cardCount} card${result.cardCount === 1 ? "" : "s"} across ${result.pageCount} ${sizeLabel} page${result.pageCount === 1 ? "" : "s"}).`,
        lastSkippedReport: result.skippedEntries,
      });
    } catch (err) {
      setExportJob((prev) => ({
        ...prev,
        isExportingZip: false,
        isExportingA4Pdf: false,
        progressPercentage: 0,
        progressMessage: null,
        error:
          err instanceof Error
            ? err.message
            : "Failed to create Combined PDF.",
      }));
    } finally {
      isExportBusyRef.current = false;
    }
  }, []);

  const clearExportStatus = useCallback(() => {
    setExportJob((prev) => ({
      ...prev,
      error: null,
      successMessage: null,
    }));
  }, []);

  /**
   * Removes a single file and deterministically cleans up its Object URLs & PDF handles.
   */
  const removeFile = useCallback(
    (itemId: string) => {
      removedIdsRef.current.add(itemId);
      releaseItemResources(itemId);
      setActiveCropEditor((curr) => (curr?.itemId === itemId ? null : curr));
      setItems((prev) =>
        recomputeDuplicateFlags(prev.filter((item) => item.id !== itemId))
      );
    },
    [releaseItemResources]
  );

  /**
   * Clears the entire batch and revokes all active Object URLs and PDF handles.
   */
  const clearAll = useCallback(() => {
    batchGenerationRef.current += 1;
    isProcessingBatchRef.current = false;
    isExportBusyRef.current = false;
    releaseAllResources();
    removedIdsRef.current.clear();
    setActiveCropEditor(null);
    setBatchNotice(null);
    setBatchProgress(createIdleBatchProgress());
    setExportJob(createIdleExportJobState());
    setItems([]);
  }, [releaseAllResources]);

  const dismissBatchNotice = useCallback(() => {
    setBatchNotice(null);
  }, []);

  const summary: BulkUploadSummary = useMemo(
    () => computeBulkUploadSummary(items),
    [items]
  );

  const layoutValidation = useMemo(
    () => validateBulkCombinedLayoutSettings(a4Settings),
    [a4Settings]
  );

  const zipValidation: BulkExportValidationSummary = useMemo(() => {
    const base = validateBulkExportSelection(items, zipSideMode);
    if (layoutValidation.errors.length > 0) {
      return {
        ...base,
        canExport: false,
        disabledReason: layoutValidation.errors[0],
      };
    }
    return base;
  }, [items, zipSideMode, layoutValidation.errors]);

  const a4Validation: BulkExportValidationSummary = useMemo(() => {
    const base = validateBulkExportSelection(items, a4Settings.sideMode);
    if (layoutValidation.errors.length > 0) {
      return {
        ...base,
        canExport: false,
        disabledReason: layoutValidation.errors[0],
      };
    }
    return base;
  }, [items, a4Settings.sideMode, layoutValidation.errors]);

  const combinedPdfPreview = useMemo(() => {
    if (items.length === 0) return null;
    return calculateBulkCombinedPreviewLayout(
      items,
      globalSettings,
      a4Settings
    );
  }, [items, globalSettings, a4Settings]);

  const resolvedPreviewItem = useMemo(() => {
    if (items.length === 0) return null;
    const explicit = selectedPreviewItemId
      ? items.find((it) => it.id === selectedPreviewItemId) ?? null
      : null;
    if (explicit) return explicit;
    return (
      items.find((it) => isBulkItemExportEligible(it)) ?? items[0] ?? null
    );
  }, [items, selectedPreviewItemId]);

  const individualPdfPreview = useMemo(() => {
    if (items.length === 0) return null;
    return calculateBulkIndividualDocumentPreviewLayout({
      item: resolvedPreviewItem,
      zipSideMode,
      globalSettings,
      layoutSettings: a4Settings,
    });
  }, [items.length, resolvedPreviewItem, zipSideMode, globalSettings, a4Settings]);

  const a4LayoutPreview = useMemo(() => {
    if (!a4Validation.canExport || !combinedPdfPreview) return null;
    return combinedPdfPreview.isSamplePreview ? null : combinedPdfPreview.layout;
  }, [a4Validation.canExport, combinedPdfPreview]);

  const isUploading = summary.validatingOrLoadingCount > 0;

  const getReadyProcessingJobs = useCallback((): BulkProcessingJobInput[] => {
    return items
      .map((item) => createProcessingBoundaryPayload(item))
      .filter((job): job is BulkProcessingJobInput => job !== null);
  }, [items]);

  const getActivePdfDocument = useCallback(
    (itemId: string): PdfJsDocumentProxy | null => {
      return activePdfDocsRef.current.get(itemId) ?? null;
    },
    []
  );

  return {
    items,
    summary,
    globalSettings,
    isUploading,
    batchProgress,
    batchNotice,
    activeCropEditor,
    dismissBatchNotice,
    addFiles,
    updateGlobalSettings,
    resetGlobalSettings,
    setFileSettingsOverride,
    resetFileSettingsToGlobal,
    toggleFileSettingsOpen,
    setFileCardType,
    setFileCustomSidesMode,
    submitFilePdfPassword,
    toggleFileExpanded,
    setFileActiveResultPage,
    togglePageSideBeforeAfter,
    applyBulkCrop,
    reprocessFile,
    openPageCropEditor,
    closePageCropEditor,
    applyPageSideCrop,
    resetPageSideCrop,
    downloadPageSidePreview,
    downloadPageSidePdf,
    downloadPageCombinedPdf,
    zipSideMode,
    setZipSideMode,
    a4Settings,
    updateA4Settings,
    exportJob,
    zipValidation,
    a4Validation,
    a4LayoutPreview,
    combinedPdfPreview,
    individualPdfPreview,
    previewMode,
    setPreviewMode,
    selectedPreviewItemId: resolvedPreviewItem?.id ?? null,
    setSelectedPreviewItemId,
    toggleFileSelectedForExport,
    selectAllCompletedForExport,
    deselectAllForExport,
    approveReviewRequiredFile,
    downloadAllZip,
    createCombinedA4Pdf,
    clearExportStatus,
    removeFile,
    clearAll,
    getReadyProcessingJobs,
    getActivePdfDocument,
  };
}

function idOrPrev(id: string): string {
  return id;
}
