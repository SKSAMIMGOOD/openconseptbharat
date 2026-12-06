/**
 * Phase 08B (Corrected) — useDocumentStudio Hook
 *
 * Implements the intended document scanning & cropping workflow:
 * - The user uploads ONE document file (PDF, JPG, PNG) containing both Front and Back sides (or single-side for PAN).
 * - Automatic detection scans the sheet, separates both sides, and generates independent high-res Canvas crops.
 * - Displays Front Side crop in the Front preview and Back Side crop in the Back preview.
 * - Allows adjusting either side's crop independently on the source document.
 * - For PDFs, enables page selection with automatic re-detection.
 * - Full 90° rotation, zoom, aspect ratio locks, and honest fallback support.
 * - Strict ephemeral memory management: 0 bytes uploaded, 0 bytes persisted.
 */

import { useState, useCallback, useEffect, useRef } from "react";
import type {
  DocumentTypeId,
  PanCardFormat,
  DocumentSide,
  CustomSidesMode,
  SourceLayoutMode,
  DocumentSourceFile,
  DocumentSideResult,
  DocumentStudioState,
  DocumentAutoDetectState,
  PdfPasswordPromptState,
  DocumentDimensions,
  DocumentEnhancementSettings,
  DocumentPrintSettings,
  PrintStudioMode,
  PrintStudioArrangement,
  DocumentPrintStudioState,
  PrintPaperSize,
  CustomPaperDimensions,
  PrintOrientation,
  PrintMarginPreset,
  PrintMargins,
  PrintAlignment,
  PrintCustomPosition,
  PrintScaleMode,
  DocumentPrintLayoutSettings,
  DocumentBorderSettings,
} from "@/types/document-studio";
import {
  createDefaultEnhancementSettings,
  isEnhancementActive,
  createDefaultPrintSettings,
  createDefaultPrintStudioState,
  createDefaultPrintLayoutSettings,
  DEFAULT_PRINT_STUDIO_STATE,
  DEFAULT_BORDER_SETTINGS,
} from "@/types/document-studio";
import {
  updatePrintSettings,
} from "@/lib/document/document-dimensions";
import {
  renderEnhancedFromUrl,
} from "@/lib/document/document-enhancer";
import type { CropCoordinates } from "@/types/crop";
import {
  DEFAULT_DOCUMENT_TYPE_ID,
  DEFAULT_PAN_FORMAT,
  getDocumentTypeDefinition,
  getAvailableSides,
  isSideActive,
  supportsPasswordProtectedPdf,
} from "@/constants/document-studio";
import {
  validateDocumentFile,
  processDocumentFile,
  openPdfDocumentSession,
  renderPdfDocumentPageToBlob,
  renderPdfPageToBlob,
  classifyPdfLoadError,
  formatFileSize,
  type PdfDocumentSession,
  type PdfJsDocumentProxy,
} from "@/lib/document/document-processor";
import {
  detectDualDocumentBoundaries,
} from "@/lib/document/document-detector";
import {
  inspectVectorVoterIdPdf,
  type VectorPdfInspectionResult,
} from "@/lib/document/pdf-vector-detector";
import {
  loadImageElement,
  renderDocumentCrop,
  normalizeRotation,
  getRotatedDimensions,
  adjustCropForRotation,
} from "@/lib/document/document-cropper";

const createEmptySource = (): DocumentSourceFile => ({
  file: null,
  fileType: null,
  previewUrl: null,
  dimensions: null,
  fileSizeFormatted: null,
  fileName: null,
  pageCount: 0,
  currentPage: 1,
  isLoading: false,
  error: null,
});

const createIdlePdfPasswordState = (sessionId: number = 0): PdfPasswordPromptState => ({
  sessionId,
  status: "idle",
  fileName: null,
  fileSizeFormatted: null,
  error: null,
  attemptCount: 0,
});

const createEmptySideResult = (
  targetAspectRatio: number | null = null,
  docType: DocumentTypeId = "aadhaar"
): DocumentSideResult => ({
  crop: null,
  rotation: 0,
  zoom: 1,
  aspectRatioLocked: true,
  targetAspectRatio,
  croppedPreviewUrl: null,
  croppedBlob: null,
  croppedDimensions: null,
  isCropped: false,
  isCropEditorOpen: false,
  activeView: "cropped",
  enhancements: createDefaultEnhancementSettings(),
  enhancedPreviewUrl: null,
  enhancedBlob: null,
  enhancedSettingsSnapshot: null,
  showBefore: false,
  printSettings: createDefaultPrintSettings(docType),
});

export function useDocumentStudio(
  initialDocType: DocumentTypeId = DEFAULT_DOCUMENT_TYPE_ID
) {
  const [selectedDocType, setSelectedDocType] =
    useState<DocumentTypeId>(initialDocType);
  const [panFormat, setPanFormatState] =
    useState<PanCardFormat>(DEFAULT_PAN_FORMAT);
  const [customSidesMode, setCustomSidesMode] =
    useState<CustomSidesMode>("both");
  const [sourceLayoutMode, setSourceLayoutModeState] =
    useState<SourceLayoutMode>("auto");

  const currentDocDef = getDocumentTypeDefinition(selectedDocType);
  const targetAspect = currentDocDef.targetDimensions?.aspectRatio ?? null;
  const isSingleSided = !currentDocDef.supportedSides.includes("back");

  const [source, setSource] = useState<DocumentSourceFile>(createEmptySource);
  const [front, setFront] = useState<DocumentSideResult>(() =>
    createEmptySideResult(targetAspect, initialDocType)
  );
  const [back, setBack] = useState<DocumentSideResult>(() =>
    createEmptySideResult(targetAspect, initialDocType)
  );
  const [autoDetectStatus, setAutoDetectStatus] = useState<DocumentAutoDetectState>({
    status: "idle",
  });
  const [pdfPassword, setPdfPasswordState] = useState<PdfPasswordPromptState>(() =>
    createIdlePdfPasswordState(0)
  );
  const [printStudio, setPrintStudio] = useState<DocumentPrintStudioState>(() =>
    createDefaultPrintStudioState(isSingleSided)
  );

  // Track initial detected crops for independent reset operations
  const initialFrontCropRef = useRef<CropCoordinates | null>(null);
  const initialBackCropRef = useRef<CropCoordinates | null>(null);
  const vectorInfoRef = useRef<VectorPdfInspectionResult | null>(null);
  const pdfPageInfoRef = useRef<{
    rotation?: number;
    widthPt?: number;
    heightPt?: number;
  } | null>(null);

  // Ephemeral PDF.js document & password session refs (zero persistent storage)
  const pendingPdfSessionRef = useRef<PdfDocumentSession | null>(null);
  const pendingPdfFileRef = useRef<File | null>(null);
  const pendingPdfPageRef = useRef<number>(1);
  const activePdfDocRef = useRef<PdfJsDocumentProxy | null>(null);
  const isUnlockingRef = useRef<boolean>(false);
  const uploadRequestIdRef = useRef<number>(0);
  const selectedDocTypeRef = useRef<DocumentTypeId>(selectedDocType);
  selectedDocTypeRef.current = selectedDocType;
  const panFormatRef = useRef<PanCardFormat>(panFormat);
  panFormatRef.current = panFormat;

  // Track active Object URLs to guarantee revocation on unmount, replace, or reset
  const sourceUrlRef = useRef<string | null>(null);
  const frontCroppedUrlRef = useRef<string | null>(null);
  const backCroppedUrlRef = useRef<string | null>(null);
  const frontEnhancedUrlRef = useRef<string | null>(null);
  const backEnhancedUrlRef = useRef<string | null>(null);

  // Debounce timers and sequence guards for enhancement rendering
  const frontEnhanceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const backEnhanceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const frontEnhanceReqIdRef = useRef<number>(0);
  const backEnhanceReqIdRef = useRef<number>(0);

  // Live state refs to prevent stale closures and satisfies hook dependencies
  const frontRef = useRef(front);
  const backRef = useRef(back);
  frontRef.current = front;
  backRef.current = back;

  sourceUrlRef.current = source.previewUrl;
  frontCroppedUrlRef.current = front.croppedPreviewUrl;
  backCroppedUrlRef.current = back.croppedPreviewUrl;
  frontEnhancedUrlRef.current = front.enhancedPreviewUrl ?? null;
  backEnhancedUrlRef.current = back.enhancedPreviewUrl ?? null;

  const releasePdfResources = useCallback(() => {
    const pendingSession = pendingPdfSessionRef.current;
    pendingPdfSessionRef.current = null;
    pendingPdfFileRef.current = null;
    pendingPdfPageRef.current = 1;
    isUnlockingRef.current = false;

    if (pendingSession) {
      void pendingSession.destroy();
    }

    const activeDoc = activePdfDocRef.current;
    activePdfDocRef.current = null;
    if (activeDoc) {
      void activeDoc.destroy?.();
    }
  }, []);

  const revokeAllObjectUrls = useCallback(() => {
    if (sourceUrlRef.current) {
      URL.revokeObjectURL(sourceUrlRef.current);
      sourceUrlRef.current = null;
    }
    if (frontCroppedUrlRef.current) {
      URL.revokeObjectURL(frontCroppedUrlRef.current);
      frontCroppedUrlRef.current = null;
    }
    if (backCroppedUrlRef.current) {
      URL.revokeObjectURL(backCroppedUrlRef.current);
      backCroppedUrlRef.current = null;
    }
    if (frontEnhancedUrlRef.current) {
      URL.revokeObjectURL(frontEnhancedUrlRef.current);
      frontEnhancedUrlRef.current = null;
    }
    if (backEnhancedUrlRef.current) {
      URL.revokeObjectURL(backEnhancedUrlRef.current);
      backEnhancedUrlRef.current = null;
    }
  }, []);

  // Cleanup all object URLs, timers, and PDF.js references on unmount
  useEffect(() => {
    return () => {
      uploadRequestIdRef.current += 1;
      revokeAllObjectUrls();
      releasePdfResources();
      if (frontEnhanceTimerRef.current) clearTimeout(frontEnhanceTimerRef.current);
      if (backEnhanceTimerRef.current) clearTimeout(backEnhanceTimerRef.current);
    };
  }, [releasePdfResources, revokeAllObjectUrls]);

  const availableSides = getAvailableSides(currentDocDef, customSidesMode);

  /**
   * Internal helper: Renders Canvas crop for a specific side from the source image,
   * normalizing to standard ISO CR80 (1011 x 638 px at 300 DPI) without distortion.
   */
  const renderSideCropCanvas = useCallback(
    async (
      sourceUrl: string,
      sourceWidth: number,
      sourceHeight: number,
      crop: CropCoordinates,
      rotation: number,
      targetDpi?: number
    ) => {
      const img = await loadImageElement(sourceUrl);
      return renderDocumentCrop(img, sourceWidth, sourceHeight, {
        crop,
        rotation,
        normalizeCR80: true, // Universal ISO/IEC 7810 ID-1 (CR80) standardization
        targetDpi,
      });
    },
    []
  );

  /**
   * Internal helper: Executes document-specific detection and initializes crops.
   */
  const executeDetectionAndCropping = useCallback(
    async (
      sourceUrl: string,
      sourceWidth: number,
      sourceHeight: number,
      docTargetAspect: number | null,
      singleSided: boolean,
      forceLayout?: SourceLayoutMode,
      overrideDocType?: DocumentTypeId,
      forceResetManual: boolean = false,
      overridePanFormat?: PanCardFormat
    ) => {
      const activeDocType = overrideDocType ?? selectedDocType;
      const activePanFormat = overridePanFormat ?? panFormatRef.current;
      const typeDef = getDocumentTypeDefinition(activeDocType);

      setAutoDetectStatus({
        status: "detecting",
        message: `Detecting ${typeDef.name} using document-specific strategy...`,
      });

      try {
        const img = await loadImageElement(sourceUrl);
        // Only provide vectorInfo for Voter ID! Never leak into PAN, Aadhaar, or Ration Card!
        const isVoter = activeDocType === "voter-id";
        const detection = await detectDualDocumentBoundaries(
          img,
          sourceWidth,
          sourceHeight,
          {
            targetAspectRatio: docTargetAspect,
            isSingleSide: singleSided,
            forceLayout: forceLayout === "auto" ? undefined : forceLayout,
            safetyMarginPercent: 1.5,
            docTypeId: activeDocType,
            panFormat: activeDocType === "pan" ? activePanFormat : undefined,
            pdfPageInfo: activeDocType === "pan" ? pdfPageInfoRef.current : null,
            vectorInfo: isVoter ? vectorInfoRef.current : null,
          }
        );

        // Store initial detected crops for independent reset operations
        initialFrontCropRef.current = detection.frontCrop;
        initialBackCropRef.current = detection.backCrop;

        // Safe handling for UTIITSL when rotated PDF or unsupported page layout is detected:
        // Do NOT silently render incorrect crops; clear cropped previews and surface warning.
        if (activeDocType === "pan" && activePanFormat === "utiitsl" && !detection.detected) {
          if (frontCroppedUrlRef.current) {
            URL.revokeObjectURL(frontCroppedUrlRef.current);
            frontCroppedUrlRef.current = null;
          }
          if (frontEnhancedUrlRef.current) {
            URL.revokeObjectURL(frontEnhancedUrlRef.current);
            frontEnhancedUrlRef.current = null;
          }
          if (backCroppedUrlRef.current) {
            URL.revokeObjectURL(backCroppedUrlRef.current);
            backCroppedUrlRef.current = null;
          }
          if (backEnhancedUrlRef.current) {
            URL.revokeObjectURL(backEnhancedUrlRef.current);
            backEnhancedUrlRef.current = null;
          }

          setFront((prev) => ({
            ...prev,
            crop: detection.frontCrop,
            rotation: 0,
            zoom: 1,
            aspectRatioLocked: true,
            targetAspectRatio: docTargetAspect,
            croppedPreviewUrl: null,
            croppedBlob: null,
            croppedDimensions: null,
            enhancedPreviewUrl: null,
            enhancedBlob: null,
            isCropped: false,
            isManualCrop: false,
            isCropEditorOpen: false,
            activeView: "original",
          }));

          setBack((prev) => ({
            ...prev,
            crop: detection.backCrop,
            rotation: 0,
            zoom: 1,
            aspectRatioLocked: true,
            targetAspectRatio: docTargetAspect,
            croppedPreviewUrl: null,
            croppedBlob: null,
            croppedDimensions: null,
            enhancedPreviewUrl: null,
            enhancedBlob: null,
            isCropped: false,
            isManualCrop: false,
            isCropEditorOpen: false,
            activeView: "original",
          }));

          setAutoDetectStatus({
            status: "failed",
            message: detection.message,
            layout: detection.layout,
            confidence: 0,
          });
          return;
        }

        // Render Front crop standardized to CR80 preserving high DPI
        const frontDpi = frontRef.current.printSettings?.dpi;
        const frontResult = await renderDocumentCrop(img, sourceWidth, sourceHeight, {
          crop: detection.frontCrop,
          rotation: 0,
          normalizeCR80: true,
          targetDpi: frontDpi && frontDpi >= 600 ? frontDpi : undefined,
        });

        // Re-apply existing front enhancements if active
        const frontAppliedEnhancements = { ...frontRef.current.enhancements };
        const frontEnhanceReqId = ++frontEnhanceReqIdRef.current;
        let frontEnhancedRes: { previewUrl: string; blob: Blob } | null = null;
        if (isEnhancementActive(frontAppliedEnhancements) && frontResult.previewUrl) {
          try {
            frontEnhancedRes = await renderEnhancedFromUrl(
              frontResult.previewUrl,
              frontResult.dimensions.width,
              frontResult.dimensions.height,
              frontAppliedEnhancements
            );
          } catch (e) {
            console.error("Re-apply front enhancements error:", e);
          }
        }
        if (frontEnhanceReqId !== frontEnhanceReqIdRef.current && frontEnhancedRes) {
          URL.revokeObjectURL(frontEnhancedRes.previewUrl);
          frontEnhancedRes = null;
        }

        setFront((prev) => {
          const keepManual = !forceResetManual && prev.isManualCrop && prev.crop;
          if (keepManual) {
            // Manual cropping overrides automatic detection
            if (frontResult.previewUrl) URL.revokeObjectURL(frontResult.previewUrl);
            if (frontEnhancedRes) URL.revokeObjectURL(frontEnhancedRes.previewUrl);
            return prev;
          }
          if (prev.croppedPreviewUrl && prev.croppedPreviewUrl !== frontResult.previewUrl) {
            URL.revokeObjectURL(prev.croppedPreviewUrl);
          }
          if (prev.enhancedPreviewUrl && prev.enhancedPreviewUrl !== frontEnhancedRes?.previewUrl) {
            URL.revokeObjectURL(prev.enhancedPreviewUrl);
          }
          if (frontCroppedUrlRef.current && frontCroppedUrlRef.current !== frontResult.previewUrl && frontCroppedUrlRef.current !== prev.croppedPreviewUrl) {
            URL.revokeObjectURL(frontCroppedUrlRef.current);
          }
          if (frontEnhancedUrlRef.current && frontEnhancedUrlRef.current !== frontEnhancedRes?.previewUrl && frontEnhancedUrlRef.current !== prev.enhancedPreviewUrl) {
            URL.revokeObjectURL(frontEnhancedUrlRef.current);
          }
          frontCroppedUrlRef.current = frontResult.previewUrl;
          frontEnhancedUrlRef.current = frontEnhancedRes?.previewUrl ?? null;

          return {
            ...prev,
            crop: detection.frontCrop,
            rotation: 0,
            zoom: 1,
            aspectRatioLocked: true,
            targetAspectRatio: docTargetAspect,
            croppedPreviewUrl: frontResult.previewUrl,
            croppedBlob: frontResult.blob,
            croppedDimensions: frontResult.dimensions,
            enhancedPreviewUrl: frontEnhancedRes?.previewUrl ?? null,
            enhancedBlob: frontEnhancedRes?.blob ?? null,
            enhancedSettingsSnapshot: frontEnhancedRes ? frontAppliedEnhancements : null,
            isCropped: true,
            isManualCrop: false,
            isCropEditorOpen: false,
            activeView: "cropped",
            enhancements: prev.enhancements ?? createDefaultEnhancementSettings(),
            showBefore: prev.showBefore ?? false,
          };
        });

        // Render Back crop if document is dual-sided
        if (!singleSided && detection.backCrop) {
          const backDpi = backRef.current.printSettings?.dpi;
          const backResult = await renderDocumentCrop(img, sourceWidth, sourceHeight, {
            crop: detection.backCrop,
            rotation: 0,
            normalizeCR80: true,
            targetDpi: backDpi && backDpi >= 600 ? backDpi : undefined,
          });

          const backAppliedEnhancements = { ...backRef.current.enhancements };
          const backEnhanceReqId = ++backEnhanceReqIdRef.current;
          let backEnhancedRes: { previewUrl: string; blob: Blob } | null = null;
          if (isEnhancementActive(backAppliedEnhancements) && backResult.previewUrl) {
            try {
              backEnhancedRes = await renderEnhancedFromUrl(
                backResult.previewUrl,
                backResult.dimensions.width,
                backResult.dimensions.height,
                backAppliedEnhancements
              );
            } catch (e) {
              console.error("Re-apply back enhancements error:", e);
            }
          }
          if (backEnhanceReqId !== backEnhanceReqIdRef.current && backEnhancedRes) {
            URL.revokeObjectURL(backEnhancedRes.previewUrl);
            backEnhancedRes = null;
          }

          setBack((prev) => {
            const keepManual = !forceResetManual && prev.isManualCrop && prev.crop;
            if (keepManual) {
              // Manual cropping overrides automatic detection
              if (backResult.previewUrl) URL.revokeObjectURL(backResult.previewUrl);
              if (backEnhancedRes) URL.revokeObjectURL(backEnhancedRes.previewUrl);
              return prev;
            }
            if (prev.croppedPreviewUrl && prev.croppedPreviewUrl !== backResult.previewUrl) {
              URL.revokeObjectURL(prev.croppedPreviewUrl);
            }
            if (prev.enhancedPreviewUrl && prev.enhancedPreviewUrl !== backEnhancedRes?.previewUrl) {
              URL.revokeObjectURL(prev.enhancedPreviewUrl);
            }
            if (backCroppedUrlRef.current && backCroppedUrlRef.current !== backResult.previewUrl && backCroppedUrlRef.current !== prev.croppedPreviewUrl) {
              URL.revokeObjectURL(backCroppedUrlRef.current);
            }
            if (backEnhancedUrlRef.current && backEnhancedUrlRef.current !== backEnhancedRes?.previewUrl && backEnhancedUrlRef.current !== prev.enhancedPreviewUrl) {
              URL.revokeObjectURL(backEnhancedUrlRef.current);
            }
            backCroppedUrlRef.current = backResult.previewUrl;
            backEnhancedUrlRef.current = backEnhancedRes?.previewUrl ?? null;

            return {
              ...prev,
              crop: detection.backCrop,
              rotation: 0,
              zoom: 1,
              aspectRatioLocked: true,
              targetAspectRatio: docTargetAspect,
              croppedPreviewUrl: backResult.previewUrl,
              croppedBlob: backResult.blob,
              croppedDimensions: backResult.dimensions,
              enhancedPreviewUrl: backEnhancedRes?.previewUrl ?? null,
              enhancedBlob: backEnhancedRes?.blob ?? null,
              enhancedSettingsSnapshot: backEnhancedRes ? backAppliedEnhancements : null,
              isCropped: true,
              isManualCrop: false,
              isCropEditorOpen: false,
              activeView: "cropped",
              enhancements: prev.enhancements ?? createDefaultEnhancementSettings(),
              showBefore: prev.showBefore ?? false,
            };
          });
        } else {
          setBack(createEmptySideResult(docTargetAspect, selectedDocType));
        }

        setAutoDetectStatus({
          status: detection.detected ? "success" : "failed",
          message: detection.message,
          layout: detection.layout,
          confidence: detection.confidence,
        });
      } catch (err) {
        console.error("Detection & crop error:", err);
        setAutoDetectStatus({
          status: "failed",
          message: "Automatic detection encountered an issue. Default regions applied.",
        });
      }
    },
    [selectedDocType]
  );

  /**
   * Switches the active document type and dispatches to the document-specific strategy.
   */
  const setDocumentType = useCallback(
    async (docType: DocumentTypeId) => {
      selectedDocTypeRef.current = docType;
      setSelectedDocType(docType);
      if (docType !== "voter-id") {
        vectorInfoRef.current = null;
      }

      // Never expose or retain a pending PDF password session when switching to unsupported tools
      if (!supportsPasswordProtectedPdf(docType) && pendingPdfSessionRef.current) {
        uploadRequestIdRef.current += 1;
        releasePdfResources();
        setPdfPasswordState(createIdlePdfPasswordState(uploadRequestIdRef.current));
        setSource(createEmptySource());
      }

      const newDef = getDocumentTypeDefinition(docType);
      const newAspect = newDef.targetDimensions?.aspectRatio ?? null;
      const isSingle = !newDef.supportedSides.includes("back");

      if (isSingle) {
        setPrintStudio((prev) => ({ ...prev, mode: "front-only" }));
      }

      // If a source document is already loaded, re-run document-specific detection
      if (source.previewUrl && source.dimensions) {
        await executeDetectionAndCropping(
          source.previewUrl,
          source.dimensions.width,
          source.dimensions.height,
          newAspect,
          isSingle,
          undefined,
          docType
        );
      } else {
        setFront((prev) => ({ ...prev, targetAspectRatio: newAspect }));
        setBack((prev) => ({ ...prev, targetAspectRatio: newAspect }));
      }
    },
    [source.previewUrl, source.dimensions, executeDetectionAndCropping, releasePdfResources]
  );

  /**
   * Switches the active PAN card format (NSDL vs UTIITSL), clears any stale crop state,
   * and re-runs PAN detection using the selected format's independent configuration.
   */
  const setPanFormat = useCallback(
    async (nextFormat: PanCardFormat) => {
      panFormatRef.current = nextFormat;
      setPanFormatState(nextFormat);
      setSourceLayoutModeState("auto");
      initialFrontCropRef.current = null;
      initialBackCropRef.current = null;

      if (frontEnhanceTimerRef.current) {
        clearTimeout(frontEnhanceTimerRef.current);
        frontEnhanceTimerRef.current = null;
      }
      if (backEnhanceTimerRef.current) {
        clearTimeout(backEnhanceTimerRef.current);
        backEnhanceTimerRef.current = null;
      }
      frontEnhanceReqIdRef.current += 1;
      backEnhanceReqIdRef.current += 1;

      if (frontCroppedUrlRef.current) {
        URL.revokeObjectURL(frontCroppedUrlRef.current);
        frontCroppedUrlRef.current = null;
      }
      if (frontEnhancedUrlRef.current) {
        URL.revokeObjectURL(frontEnhancedUrlRef.current);
        frontEnhancedUrlRef.current = null;
      }
      if (backCroppedUrlRef.current) {
        URL.revokeObjectURL(backCroppedUrlRef.current);
        backCroppedUrlRef.current = null;
      }
      if (backEnhancedUrlRef.current) {
        URL.revokeObjectURL(backEnhancedUrlRef.current);
        backEnhancedUrlRef.current = null;
      }

      const resetSideCropState = (prev: DocumentSideResult): DocumentSideResult => ({
        ...prev,
        crop: null,
        rotation: 0,
        zoom: 1,
        croppedPreviewUrl: null,
        croppedBlob: null,
        croppedDimensions: null,
        enhancedPreviewUrl: null,
        enhancedBlob: null,
        enhancedSettingsSnapshot: null,
        isCropped: false,
        isManualCrop: false,
        isCropEditorOpen: false,
        activeView: "cropped",
      });

      setFront(resetSideCropState);
      setBack(resetSideCropState);

      if (source.previewUrl && source.dimensions && selectedDocTypeRef.current === "pan") {
        const panDef = getDocumentTypeDefinition("pan");
        await executeDetectionAndCropping(
          source.previewUrl,
          source.dimensions.width,
          source.dimensions.height,
          panDef.targetDimensions?.aspectRatio ?? null,
          !panDef.supportedSides.includes("back"),
          "auto",
          "pan",
          true,
          nextFormat
        );
      } else {
        setAutoDetectStatus({ status: "idle" });
      }
    },
    [source.previewUrl, source.dimensions, executeDetectionAndCropping]
  );

  /**
   * Shared helper: renders the selected page from a loaded/unlocked PDF.js document,
   * updates source state, and invokes the automatic document detection & cropping pipeline.
   */
  const finalizeLoadedPdfDocument = useCallback(
    async (
      pdfDoc: PdfJsDocumentProxy,
      pageCount: number,
      file: File,
      requestedPage: number,
      requestId: number
    ) => {
      const activeDocType = selectedDocTypeRef.current;
      const typeDef = getDocumentTypeDefinition(activeDocType);
      const activeTargetAspect = typeDef.targetDimensions?.aspectRatio ?? null;
      const activeSingleSided = !typeDef.supportedSides.includes("back");

      let rendered: {
        blob: Blob;
        width: number;
        height: number;
        pageNumber: number;
        pageRotation?: number;
        pageWidthPt?: number;
        pageHeightPt?: number;
      };
      try {
        rendered = await renderPdfDocumentPageToBlob(pdfDoc, requestedPage);
      } catch (err) {
        await pdfDoc.destroy?.();
        throw err;
      }

      if (requestId !== uploadRequestIdRef.current) {
        await pdfDoc.destroy?.();
        return;
      }

      const previewUrl = URL.createObjectURL(rendered.blob);
      sourceUrlRef.current = previewUrl;
      activePdfDocRef.current = pdfDoc;
      pdfPageInfoRef.current =
        rendered.pageRotation !== undefined ||
        rendered.pageWidthPt !== undefined ||
        rendered.pageHeightPt !== undefined
          ? {
              rotation: rendered.pageRotation,
              widthPt: rendered.pageWidthPt,
              heightPt: rendered.pageHeightPt,
            }
          : null;

      // If PDF, inspect for vector embedded image placements ONLY for Voter ID!
      if (activeDocType === "voter-id") {
        try {
          const arrayBuffer = await file.arrayBuffer();
          vectorInfoRef.current = await inspectVectorVoterIdPdf(
            arrayBuffer,
            rendered.width,
            rendered.height
          );
        } catch (e) {
          console.warn("PDF vector inspection notice:", e);
          vectorInfoRef.current = null;
        }
      } else {
        vectorInfoRef.current = null;
      }

      if (requestId !== uploadRequestIdRef.current) {
        URL.revokeObjectURL(previewUrl);
        sourceUrlRef.current = null;
        if (activePdfDocRef.current === pdfDoc) {
          activePdfDocRef.current = null;
        }
        await pdfDoc.destroy?.();
        return;
      }

      setPdfPasswordState(createIdlePdfPasswordState(requestId));
      setSource({
        file,
        fileType: "pdf",
        previewUrl,
        dimensions: {
          width: rendered.width,
          height: rendered.height,
          aspectRatio: rendered.width / rendered.height,
        },
        fileSizeFormatted: formatFileSize(file.size),
        fileName: file.name,
        pageCount,
        currentPage: rendered.pageNumber,
        isLoading: false,
        error: null,
      });

      // Automatically detect and crop both sides using document-specific strategy
      await executeDetectionAndCropping(
        previewUrl,
        rendered.width,
        rendered.height,
        activeTargetAspect,
        activeSingleSided,
        undefined,
        activeDocType
      );
    },
    [executeDetectionAndCropping]
  );

  /**
   * Primary Document Upload:
   * Accepts a SINGLE document file (PDF or Image) containing both sides.
   */
  const uploadDocumentFile = useCallback(
    async (file: File, pageNumber: number = 1) => {
      const requestId = ++uploadRequestIdRef.current;

      // Release previous PDF sessions/documents and revoke active URLs safely
      releasePdfResources();
      revokeAllObjectUrls();
      if (frontEnhanceTimerRef.current) {
        clearTimeout(frontEnhanceTimerRef.current);
        frontEnhanceTimerRef.current = null;
      }
      if (backEnhanceTimerRef.current) {
        clearTimeout(backEnhanceTimerRef.current);
        backEnhanceTimerRef.current = null;
      }
      frontEnhanceReqIdRef.current += 1;
      backEnhanceReqIdRef.current += 1;
      initialFrontCropRef.current = null;
      initialBackCropRef.current = null;
      vectorInfoRef.current = null;
      pdfPageInfoRef.current = null;

      setPdfPasswordState(createIdlePdfPasswordState(requestId));
      setFront(createEmptySideResult(targetAspect, selectedDocTypeRef.current));
      setBack(createEmptySideResult(targetAspect, selectedDocTypeRef.current));
      setAutoDetectStatus({ status: "idle" });
      setSource({
        ...createEmptySource(),
        isLoading: true,
        error: null,
      });

      try {
        const validation = await validateDocumentFile(file);
        if (requestId !== uploadRequestIdRef.current) return;

        if (!validation.isValid || !validation.fileType) {
          throw new Error(validation.error || "File validation failed.");
        }

        if (validation.fileType === "image") {
          const result = await processDocumentFile(file, pageNumber);
          if (requestId !== uploadRequestIdRef.current) {
            URL.revokeObjectURL(result.previewUrl);
            return;
          }

          sourceUrlRef.current = result.previewUrl;
          setSource({
            file: result.file,
            fileType: result.fileType,
            previewUrl: result.previewUrl,
            dimensions: result.dimensions,
            fileSizeFormatted: result.fileSizeFormatted,
            fileName: result.fileName,
            pageCount: result.pageCount,
            currentPage: result.currentPage,
            isLoading: false,
            error: null,
          });

          const activeDocType = selectedDocTypeRef.current;
          const activeDef = getDocumentTypeDefinition(activeDocType);
          await executeDetectionAndCropping(
            result.previewUrl,
            result.dimensions.width,
            result.dimensions.height,
            activeDef.targetDimensions?.aspectRatio ?? null,
            !activeDef.supportedSides.includes("back"),
            undefined,
            activeDocType
          );
          return;
        }

        // PDF upload: open interactive PDF.js session to detect normal vs password-protected PDFs
        const sessionResult = await openPdfDocumentSession(file);
        if (requestId !== uploadRequestIdRef.current) {
          if (sessionResult.status === "loaded") {
            await sessionResult.pdfDoc.destroy?.();
          } else {
            await sessionResult.session.destroy();
          }
          return;
        }

        if (sessionResult.status === "loaded") {
          await finalizeLoadedPdfDocument(
            sessionResult.pdfDoc,
            sessionResult.pageCount,
            file,
            pageNumber,
            requestId
          );
          return;
        }

        // Password-protected PDF detected
        if (!supportsPasswordProtectedPdf(selectedDocTypeRef.current)) {
          await sessionResult.session.destroy();
          setPdfPasswordState(createIdlePdfPasswordState(requestId));
          setSource({
            ...createEmptySource(),
            isLoading: false,
            error:
              "Password-protected PDFs are only supported for PAN Card, Aadhaar Card, and Custom Document.",
          });
          return;
        }

        pendingPdfSessionRef.current = sessionResult.session;
        pendingPdfFileRef.current = file;
        pendingPdfPageRef.current = pageNumber;

        setSource({
          ...createEmptySource(),
          isLoading: false,
          error: null,
        });
        setPdfPasswordState({
          sessionId: requestId,
          status: "required",
          fileName: file.name,
          fileSizeFormatted: formatFileSize(file.size),
          error: null,
          attemptCount: 0,
        });
      } catch (err) {
        if (requestId !== uploadRequestIdRef.current) return;
        const classified = classifyPdfLoadError(err);
        setPdfPasswordState(createIdlePdfPasswordState(requestId));
        setSource({
          ...createEmptySource(),
          isLoading: false,
          error: classified.message,
        });
      }
    },
    [
      targetAspect,
      executeDetectionAndCropping,
      finalizeLoadedPdfDocument,
      releasePdfResources,
      revokeAllObjectUrls,
    ]
  );

  /**
   * Submits a password for the currently pending password-protected PDF without re-uploading.
   * Returns true if unlocking succeeded, false otherwise.
   */
  const submitPdfPassword = useCallback(
    async (password: string): Promise<boolean> => {
      if (isUnlockingRef.current) return false;
      if (!supportsPasswordProtectedPdf(selectedDocTypeRef.current)) return false;

      const session = pendingPdfSessionRef.current;
      const pendingFile = pendingPdfFileRef.current;
      if (!session || !pendingFile) return false;

      if (!password || password.trim().length === 0) {
        setPdfPasswordState((prev) => ({
          ...prev,
          status: prev.attemptCount > 0 ? "incorrect" : "required",
          error: "Please enter the PDF password.",
        }));
        return false;
      }

      const requestId = uploadRequestIdRef.current;
      isUnlockingRef.current = true;
      setPdfPasswordState((prev) => ({
        ...prev,
        status: "verifying",
        error: null,
      }));

      try {
        const unlockResult = await session.submitPassword(password);
        if (requestId !== uploadRequestIdRef.current) {
          if (unlockResult.status === "unlocked") {
            await unlockResult.pdfDoc.destroy?.();
          }
          return false;
        }

        if (unlockResult.status === "incorrect-password") {
          setPdfPasswordState((prev) => ({
            ...prev,
            status: "incorrect",
            error: "Incorrect password. Please try again.",
            attemptCount: prev.attemptCount + 1,
          }));
          return false;
        }

        if (unlockResult.status === "empty-password") {
          setPdfPasswordState((prev) => ({
            ...prev,
            status: prev.attemptCount > 0 ? "incorrect" : "required",
            error: unlockResult.message,
          }));
          return false;
        }

        if (unlockResult.status === "unlocked") {
          const targetPage = pendingPdfPageRef.current;
          pendingPdfSessionRef.current = null;
          pendingPdfFileRef.current = null;
          pendingPdfPageRef.current = 1;

          await finalizeLoadedPdfDocument(
            unlockResult.pdfDoc,
            unlockResult.pageCount,
            pendingFile,
            targetPage,
            requestId
          );
          return true;
        }

        if (unlockResult.status === "cancelled") {
          setPdfPasswordState(createIdlePdfPasswordState(requestId));
          return false;
        }

        if (unlockResult.status === "error") {
          releasePdfResources();
          setPdfPasswordState(createIdlePdfPasswordState(requestId));
          setSource({
            ...createEmptySource(),
            isLoading: false,
            error: unlockResult.message,
          });
          return false;
        }

        return false;
      } catch (err) {
        if (requestId !== uploadRequestIdRef.current) return false;
        const classified = classifyPdfLoadError(err);
        releasePdfResources();
        setPdfPasswordState(createIdlePdfPasswordState(requestId));
        setSource({
          ...createEmptySource(),
          isLoading: false,
          error: classified.message,
        });
        return false;
      } finally {
        isUnlockingRef.current = false;
      }
    },
    [finalizeLoadedPdfDocument, releasePdfResources]
  );

  /**
   * Cancels and removes a pending password-protected PDF without leaving temporary state behind.
   */
  const cancelPasswordPrompt = useCallback(() => {
    const requestId = ++uploadRequestIdRef.current;
    releasePdfResources();
    setPdfPasswordState(createIdlePdfPasswordState(requestId));
    setSource(createEmptySource());
  }, [releasePdfResources]);

  /**
   * Changes the active page of a multi-page PDF document.
   */
  const changePdfPage = useCallback(
    async (newPage: number) => {
      if (!source.file || source.fileType !== "pdf") return;
      if (newPage < 1 || newPage > source.pageCount) return;

      setSource((prev) => ({ ...prev, isLoading: true, error: null }));

      try {
        const rendered: {
          blob: Blob;
          width: number;
          height: number;
          pageNumber?: number;
          pageRotation?: number;
          pageWidthPt?: number;
          pageHeightPt?: number;
        } = activePdfDocRef.current
          ? await renderPdfDocumentPageToBlob(activePdfDocRef.current, newPage)
          : await renderPdfPageToBlob(source.file, newPage);

        if (source.previewUrl) URL.revokeObjectURL(source.previewUrl);
        const newPreviewUrl = URL.createObjectURL(rendered.blob);
        sourceUrlRef.current = newPreviewUrl;
        pdfPageInfoRef.current =
          rendered.pageRotation !== undefined ||
          rendered.pageWidthPt !== undefined ||
          rendered.pageHeightPt !== undefined
            ? {
                rotation: rendered.pageRotation,
                widthPt: rendered.pageWidthPt,
                heightPt: rendered.pageHeightPt,
              }
            : null;

        setSource((prev) => ({
          ...prev,
          previewUrl: newPreviewUrl,
          dimensions: {
            width: rendered.width,
            height: rendered.height,
            aspectRatio: rendered.width / rendered.height,
          },
          currentPage: newPage,
          isLoading: false,
          error: null,
        }));

        await executeDetectionAndCropping(
          newPreviewUrl,
          rendered.width,
          rendered.height,
          targetAspect,
          isSingleSided,
          sourceLayoutMode,
          selectedDocType
        );
      } catch (err) {
        const classified = classifyPdfLoadError(err);
        setSource((prev) => ({ ...prev, isLoading: false, error: classified.message }));
      }
    },
    [source.file, source.fileType, source.pageCount, source.previewUrl, targetAspect, isSingleSided, sourceLayoutMode, selectedDocType, executeDetectionAndCropping]
  );

  /**
   * Opens the interactive crop editor for a specific side (front or back).
   */
  const openCropEditor = useCallback((side: DocumentSide) => {
    if (side === "front") {
      setFront((prev) => ({ ...prev, isCropEditorOpen: true }));
      setBack((prev) => ({ ...prev, isCropEditorOpen: false }));
    } else {
      setBack((prev) => ({ ...prev, isCropEditorOpen: true }));
      setFront((prev) => ({ ...prev, isCropEditorOpen: false }));
    }
  }, []);

  /**
   * Closes the interactive crop editor for a side.
   */
  const closeCropEditor = useCallback((side: DocumentSide) => {
    const setSide = side === "front" ? setFront : setBack;
    setSide((prev) => ({ ...prev, isCropEditorOpen: false }));
  }, []);

  /**
   * Updates the crop coordinates for a side during editing.
   */
  const setSideCrop = useCallback((side: DocumentSide, crop: CropCoordinates) => {
    const setSide = side === "front" ? setFront : setBack;
    setSide((prev) => ({ ...prev, crop }));
  }, []);

  /**
   * Sets rotation for a side.
   */
  const setSideRotation = useCallback((side: DocumentSide, rotation: number) => {
    const setSide = side === "front" ? setFront : setBack;
    setSide((prev) => ({ ...prev, rotation: normalizeRotation(rotation) }));
  }, []);

  /**
   * Sets zoom level for a side.
   */
  const setSideZoom = useCallback((side: DocumentSide, zoom: number) => {
    const setSide = side === "front" ? setFront : setBack;
    setSide((prev) => ({ ...prev, zoom: Math.max(0.2, Math.min(4.0, zoom)) }));
  }, []);

  /**
   * Toggles aspect ratio lock for a side.
   */
  const setSideAspectRatioLocked = useCallback(
    (side: DocumentSide, locked: boolean) => {
      const setSide = side === "front" ? setFront : setBack;
      setSide((prev) => ({ ...prev, aspectRatioLocked: locked }));
    },
    []
  );

  /**
   * Toggles between viewing the cropped result and the full source view for a side.
   */
  const toggleSideActiveView = useCallback((side: DocumentSide) => {
    const setSide = side === "front" ? setFront : setBack;
    setSide((prev) => ({
      ...prev,
      activeView: prev.activeView === "cropped" ? "original" : "cropped",
    }));
  }, []);

  /**
   * Applies the crop rectangle to a side and renders a new Canvas buffer.
   */
  const applyCrop = useCallback(
    async (
      side: DocumentSide,
      cropOverride?: CropCoordinates,
      rotationOverride?: number
    ) => {
      const currentSide = side === "front" ? front : back;
      const setSide = side === "front" ? setFront : setBack;

      if (!source.previewUrl || !source.dimensions) return;

      const crop = cropOverride ?? currentSide.crop;
      if (!crop) return;

      const rotation = rotationOverride ?? currentSide.rotation;

      setSource((prev) => ({ ...prev, isLoading: true }));

      try {
        const result = await renderSideCropCanvas(
          source.previewUrl,
          source.dimensions.width,
          source.dimensions.height,
          crop,
          rotation,
          currentSide.printSettings?.dpi
        );

        if (currentSide.croppedPreviewUrl) {
          URL.revokeObjectURL(currentSide.croppedPreviewUrl);
        }

        const enhanceReqIdRef = side === "front" ? frontEnhanceReqIdRef : backEnhanceReqIdRef;
        const enhanceReqId = ++enhanceReqIdRef.current;
        const appliedEnhancements = { ...currentSide.enhancements };
        let enhancedRes: { previewUrl: string; blob: Blob } | null = null;
        if (isEnhancementActive(appliedEnhancements) && result.previewUrl) {
          try {
            enhancedRes = await renderEnhancedFromUrl(
              result.previewUrl,
              result.dimensions.width,
              result.dimensions.height,
              appliedEnhancements
            );
          } catch (e) {
            console.error("Apply crop enhancement error:", e);
          }
        }
        if (enhanceReqId !== enhanceReqIdRef.current && enhancedRes) {
          URL.revokeObjectURL(enhancedRes.previewUrl);
          enhancedRes = null;
        }

        const croppedUrlRef = side === "front" ? frontCroppedUrlRef : backCroppedUrlRef;
        const enhancedUrlRef = side === "front" ? frontEnhancedUrlRef : backEnhancedUrlRef;
        if (enhancedUrlRef.current && enhancedUrlRef.current !== enhancedRes?.previewUrl) {
          URL.revokeObjectURL(enhancedUrlRef.current);
        }
        croppedUrlRef.current = result.previewUrl;
        enhancedUrlRef.current = enhancedRes?.previewUrl ?? null;

        setSide((prev) => ({
          ...prev,
          crop,
          rotation,
          croppedPreviewUrl: result.previewUrl,
          croppedBlob: result.blob,
          croppedDimensions: result.dimensions,
          enhancedPreviewUrl: enhancedRes?.previewUrl ?? null,
          enhancedBlob: enhancedRes?.blob ?? null,
          enhancedSettingsSnapshot: enhancedRes ? appliedEnhancements : null,
          isCropped: true,
          isManualCrop: true,
          isCropEditorOpen: false,
          activeView: "cropped",
        }));
      } catch (err) {
        console.error("Apply crop error:", err);
      } finally {
        setSource((prev) => ({ ...prev, isLoading: false }));
      }
    },
    [source.previewUrl, source.dimensions, front, back, renderSideCropCanvas]
  );

  /**
   * Rotates a side by 90° clockwise or counterclockwise and re-renders that side's crop.
   */
  const rotateSide = useCallback(
    async (side: DocumentSide, direction: "cw" | "ccw") => {
      const currentSide = side === "front" ? front : back;
      const setSide = side === "front" ? setFront : setBack;

      if (!source.previewUrl || !source.dimensions || !currentSide.crop) return;

      const delta = direction === "cw" ? 90 : -90;
      const newRotation = normalizeRotation(currentSide.rotation + delta);

      setSource((prev) => ({ ...prev, isLoading: true }));

      try {
        const result = await renderSideCropCanvas(
          source.previewUrl,
          source.dimensions.width,
          source.dimensions.height,
          currentSide.crop,
          newRotation,
          currentSide.printSettings?.dpi
        );

        if (currentSide.croppedPreviewUrl) {
          URL.revokeObjectURL(currentSide.croppedPreviewUrl);
        }

        const enhanceReqIdRef = side === "front" ? frontEnhanceReqIdRef : backEnhanceReqIdRef;
        const enhanceReqId = ++enhanceReqIdRef.current;
        const appliedEnhancements = { ...currentSide.enhancements };
        let enhancedRes: { previewUrl: string; blob: Blob } | null = null;
        if (isEnhancementActive(appliedEnhancements) && result.previewUrl) {
          try {
            enhancedRes = await renderEnhancedFromUrl(
              result.previewUrl,
              result.dimensions.width,
              result.dimensions.height,
              appliedEnhancements
            );
          } catch (e) {
            console.error("Rotate side enhancement error:", e);
          }
        }
        if (enhanceReqId !== enhanceReqIdRef.current && enhancedRes) {
          URL.revokeObjectURL(enhancedRes.previewUrl);
          enhancedRes = null;
        }

        const croppedUrlRef = side === "front" ? frontCroppedUrlRef : backCroppedUrlRef;
        const enhancedUrlRef = side === "front" ? frontEnhancedUrlRef : backEnhancedUrlRef;
        if (enhancedUrlRef.current && enhancedUrlRef.current !== enhancedRes?.previewUrl) {
          URL.revokeObjectURL(enhancedUrlRef.current);
        }
        croppedUrlRef.current = result.previewUrl;
        enhancedUrlRef.current = enhancedRes?.previewUrl ?? null;

        setSide((prev) => ({
          ...prev,
          rotation: newRotation,
          croppedPreviewUrl: result.previewUrl,
          croppedBlob: result.blob,
          croppedDimensions: result.dimensions,
          enhancedPreviewUrl: enhancedRes?.previewUrl ?? null,
          enhancedBlob: enhancedRes?.blob ?? null,
          enhancedSettingsSnapshot: enhancedRes ? appliedEnhancements : null,
          activeView: "cropped",
        }));
      } catch (err) {
        console.error("Rotate side error:", err);
      } finally {
        setSource((prev) => ({ ...prev, isLoading: false }));
      }
    },
    [source.previewUrl, source.dimensions, front, back, renderSideCropCanvas]
  );

  /**
   * Adjusts zoom scale for a side.
   */
  const zoomSide = useCallback((side: DocumentSide, delta: number) => {
    const setSide = side === "front" ? setFront : setBack;
    setSide((prev) => {
      const newZoom = Math.max(0.2, Math.min(4.0, Math.round((prev.zoom + delta) * 10) / 10));
      return { ...prev, zoom: newZoom };
    });
  }, []);

  /**
   * Re-runs automatic boundary detection on the current source document.
   */
  const runAutoDetection = useCallback(async () => {
    if (!source.previewUrl || !source.dimensions) return;
    await executeDetectionAndCropping(
      source.previewUrl,
      source.dimensions.width,
      source.dimensions.height,
      targetAspect,
      isSingleSided,
      sourceLayoutMode,
      selectedDocType,
      false // Manual crops override automatic detection
    );
  }, [source.previewUrl, source.dimensions, targetAspect, isSingleSided, sourceLayoutMode, selectedDocType, executeDetectionAndCropping]);

  /**
   * Switches the active source layout mode and immediately re-evaluates crops.
   */
  const setSourceLayoutMode = useCallback(
    async (mode: SourceLayoutMode) => {
      setSourceLayoutModeState(mode);
      if (source.previewUrl && source.dimensions) {
        await executeDetectionAndCropping(
          source.previewUrl,
          source.dimensions.width,
          source.dimensions.height,
          targetAspect,
          isSingleSided,
          mode,
          selectedDocType,
          true // Force reset manual crops
        );
      }
    },
    [source.previewUrl, source.dimensions, targetAspect, isSingleSided, selectedDocType, executeDetectionAndCropping]
  );

  /**
   * Manually applies a split layout fallback ("horizontal" or "vertical").
   */
  const applySplitLayout = useCallback(
    async (layout: "horizontal" | "vertical") => {
      await setSourceLayoutMode(layout);
    },
    [setSourceLayoutMode]
  );

  /**
   * Resets a specific side's crop independently back to its initial detected boundary,
   * without affecting or mutating the other side.
   */
  const resetCrop = useCallback(
    async (side: DocumentSide) => {
      if (!source.previewUrl || !source.dimensions) return;

      const isTargetFront = side === "front";
      const initialCrop = isTargetFront
        ? initialFrontCropRef.current
        : initialBackCropRef.current;

      if (!initialCrop) {
        // Fallback to auto-detection if no initial crop stored
        await runAutoDetection();
        return;
      }

      setSource((prev) => ({ ...prev, isLoading: true }));

      try {
        const result = await renderSideCropCanvas(
          source.previewUrl,
          source.dimensions.width,
          source.dimensions.height,
          initialCrop,
          0
        );

        const targetSide = isTargetFront ? frontRef.current : backRef.current;
        const enhanceReqIdRef = isTargetFront ? frontEnhanceReqIdRef : backEnhanceReqIdRef;
        const enhanceReqId = ++enhanceReqIdRef.current;
        const appliedEnhancements = { ...targetSide.enhancements };
        let enhancedRes: { previewUrl: string; blob: Blob } | null = null;
        if (isEnhancementActive(appliedEnhancements) && result.previewUrl) {
          try {
            enhancedRes = await renderEnhancedFromUrl(
              result.previewUrl,
              result.dimensions.width,
              result.dimensions.height,
              appliedEnhancements
            );
          } catch (e) {
            console.error("Reset crop enhancement error:", e);
          }
        }
        if (enhanceReqId !== enhanceReqIdRef.current && enhancedRes) {
          URL.revokeObjectURL(enhancedRes.previewUrl);
          enhancedRes = null;
        }

        if (isTargetFront) {
          if (frontCroppedUrlRef.current && frontCroppedUrlRef.current !== result.previewUrl) {
            URL.revokeObjectURL(frontCroppedUrlRef.current);
          }
          if (frontEnhancedUrlRef.current && frontEnhancedUrlRef.current !== enhancedRes?.previewUrl) {
            URL.revokeObjectURL(frontEnhancedUrlRef.current);
          }
          frontCroppedUrlRef.current = result.previewUrl;
          frontEnhancedUrlRef.current = enhancedRes?.previewUrl ?? null;

          setFront((prev) => ({
            ...prev,
            crop: initialCrop,
            rotation: 0,
            zoom: 1,
            croppedPreviewUrl: result.previewUrl,
            croppedBlob: result.blob,
            croppedDimensions: result.dimensions,
            enhancedPreviewUrl: enhancedRes?.previewUrl ?? null,
            enhancedBlob: enhancedRes?.blob ?? null,
            enhancedSettingsSnapshot: enhancedRes ? appliedEnhancements : null,
            isCropped: true,
            isManualCrop: false,
            isCropEditorOpen: false,
            activeView: "cropped",
          }));
        } else {
          if (backCroppedUrlRef.current && backCroppedUrlRef.current !== result.previewUrl) {
            URL.revokeObjectURL(backCroppedUrlRef.current);
          }
          if (backEnhancedUrlRef.current && backEnhancedUrlRef.current !== enhancedRes?.previewUrl) {
            URL.revokeObjectURL(backEnhancedUrlRef.current);
          }
          backCroppedUrlRef.current = result.previewUrl;
          backEnhancedUrlRef.current = enhancedRes?.previewUrl ?? null;

          setBack((prev) => ({
            ...prev,
            crop: initialCrop,
            rotation: 0,
            zoom: 1,
            croppedPreviewUrl: result.previewUrl,
            croppedBlob: result.blob,
            croppedDimensions: result.dimensions,
            enhancedPreviewUrl: enhancedRes?.previewUrl ?? null,
            enhancedBlob: enhancedRes?.blob ?? null,
            enhancedSettingsSnapshot: enhancedRes ? appliedEnhancements : null,
            isCropped: true,
            isManualCrop: false,
            isCropEditorOpen: false,
            activeView: "cropped",
          }));
        }
      } catch (err) {
        console.error(`Reset crop error for ${side}:`, err);
      } finally {
        setSource((prev) => ({ ...prev, isLoading: false }));
      }
    },
    [source.previewUrl, source.dimensions, renderSideCropCanvas, runAutoDetection]
  );

  /**
   * Resets both front and back crops to their initial detected state.
   */
  const resetBothCrops = useCallback(async () => {
    if (!source.previewUrl || !source.dimensions) return;
    await executeDetectionAndCropping(
      source.previewUrl,
      source.dimensions.width,
      source.dimensions.height,
      targetAspect,
      isSingleSided,
      sourceLayoutMode,
      selectedDocType,
      true // Force reset manual crops
    );
  }, [source.previewUrl, source.dimensions, targetAspect, isSingleSided, sourceLayoutMode, selectedDocType, executeDetectionAndCropping]);

  /**
   * Updates an individual enhancement property for a specific side (front or back).
   * Sliders update state immediately and debounce canvas rendering (35ms).
   * Toggles (grayscale, invert) render canvas immediately (0ms).
   * Fully non-destructive: always processes from the clean unenhanced crop buffer.
   */
  const setSideEnhancement = useCallback(
    (
      side: DocumentSide,
      key: keyof DocumentEnhancementSettings,
      value: number | boolean
    ) => {
      const isTargetFront = side === "front";
      const sideRef = isTargetFront ? frontRef : backRef;
      const targetSide = sideRef.current;
      const setSide = isTargetFront ? setFront : setBack;
      const timerRef = isTargetFront ? frontEnhanceTimerRef : backEnhanceTimerRef;
      const reqIdRef = isTargetFront ? frontEnhanceReqIdRef : backEnhanceReqIdRef;
      const enhancedUrlRef = isTargetFront ? frontEnhancedUrlRef : backEnhancedUrlRef;

      const newSettings: DocumentEnhancementSettings = {
        ...targetSide.enhancements,
        [key]: value,
      };
      sideRef.current = { ...targetSide, enhancements: newSettings };
      const reqId = ++reqIdRef.current;

      // 1. Immediately update React state for instant slider / toggle UI response
      setSide((prev) => ({
        ...prev,
        enhancements: newSettings,
      }));

      // If user reset all sliders to default (inactive)
      if (!isEnhancementActive(newSettings)) {
        if (timerRef.current) {
          clearTimeout(timerRef.current);
          timerRef.current = null;
        }
        if (enhancedUrlRef.current) {
          URL.revokeObjectURL(enhancedUrlRef.current);
          enhancedUrlRef.current = null;
        }
        setSide((prev) => ({
          ...prev,
          enhancedPreviewUrl: null,
          enhancedBlob: null,
          enhancedSettingsSnapshot: null,
        }));
        return;
      }

      // 2. Debounce canvas rendering: instant (0ms) for toggles, 35ms for sliders
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }

      const delay = typeof value === "boolean" ? 0 : 35;

      timerRef.current = setTimeout(async () => {
        timerRef.current = null;
        const currentSideData = sideRef.current;
        if (!currentSideData.croppedPreviewUrl || !currentSideData.croppedDimensions) return;

        try {
          const enhanced = await renderEnhancedFromUrl(
            currentSideData.croppedPreviewUrl,
            currentSideData.croppedDimensions.width,
            currentSideData.croppedDimensions.height,
            newSettings
          );

          if (reqId !== reqIdRef.current) {
            URL.revokeObjectURL(enhanced.previewUrl);
            return;
          }

          if (enhancedUrlRef.current && enhancedUrlRef.current !== enhanced.previewUrl) {
            URL.revokeObjectURL(enhancedUrlRef.current);
          }
          enhancedUrlRef.current = enhanced.previewUrl;

          setSide((prev) => ({
            ...prev,
            enhancedPreviewUrl: enhanced.previewUrl,
            enhancedBlob: enhanced.blob,
            enhancedSettingsSnapshot: newSettings,
          }));
        } catch (err) {
          console.error(`Enhancement render error for ${side}:`, err);
        }
      }, delay);
    },
    []
  );

  /**
   * Batch updates enhancement settings for a side.
   */
  const setSideEnhancements = useCallback(
    (side: DocumentSide, settings: Partial<DocumentEnhancementSettings>) => {
      const isTargetFront = side === "front";
      const sideRef = isTargetFront ? frontRef : backRef;
      const targetSide = sideRef.current;
      const setSide = isTargetFront ? setFront : setBack;
      const timerRef = isTargetFront ? frontEnhanceTimerRef : backEnhanceTimerRef;
      const reqIdRef = isTargetFront ? frontEnhanceReqIdRef : backEnhanceReqIdRef;
      const enhancedUrlRef = isTargetFront ? frontEnhancedUrlRef : backEnhancedUrlRef;

      const newSettings: DocumentEnhancementSettings = {
        ...targetSide.enhancements,
        ...settings,
      };
      sideRef.current = { ...targetSide, enhancements: newSettings };
      const reqId = ++reqIdRef.current;

      setSide((prev) => ({
        ...prev,
        enhancements: newSettings,
      }));

      if (!isEnhancementActive(newSettings)) {
        if (timerRef.current) {
          clearTimeout(timerRef.current);
          timerRef.current = null;
        }
        if (enhancedUrlRef.current) {
          URL.revokeObjectURL(enhancedUrlRef.current);
          enhancedUrlRef.current = null;
        }
        setSide((prev) => ({
          ...prev,
          enhancedPreviewUrl: null,
          enhancedBlob: null,
          enhancedSettingsSnapshot: null,
        }));
        return;
      }

      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(async () => {
        timerRef.current = null;
        const currentSideData = sideRef.current;
        if (!currentSideData.croppedPreviewUrl || !currentSideData.croppedDimensions) return;

        try {
          const enhanced = await renderEnhancedFromUrl(
            currentSideData.croppedPreviewUrl,
            currentSideData.croppedDimensions.width,
            currentSideData.croppedDimensions.height,
            newSettings
          );

          if (reqId !== reqIdRef.current) {
            URL.revokeObjectURL(enhanced.previewUrl);
            return;
          }

          if (enhancedUrlRef.current && enhancedUrlRef.current !== enhanced.previewUrl) {
            URL.revokeObjectURL(enhancedUrlRef.current);
          }
          enhancedUrlRef.current = enhanced.previewUrl;

          setSide((prev) => ({
            ...prev,
            enhancedPreviewUrl: enhanced.previewUrl,
            enhancedBlob: enhanced.blob,
            enhancedSettingsSnapshot: newSettings,
          }));
        } catch (err) {
          console.error(`Batch enhancement render error for ${side}:`, err);
        }
      }, 0);
    },
    []
  );

  /**
   * Resets enhancements for a single side back to factory defaults.
   * Strictly isolated: affects ONLY the specified side, never the other side.
   */
  const resetSideEnhancements = useCallback(async (side: DocumentSide) => {
    const isTargetFront = side === "front";
    const sideRef = isTargetFront ? frontRef : backRef;
    const targetSide = sideRef.current;
    const setSide = isTargetFront ? setFront : setBack;
    const timerRef = isTargetFront ? frontEnhanceTimerRef : backEnhanceTimerRef;
    const reqIdRef = isTargetFront ? frontEnhanceReqIdRef : backEnhanceReqIdRef;
    const enhancedUrlRef = isTargetFront ? frontEnhancedUrlRef : backEnhancedUrlRef;

    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    const defaultSettings = createDefaultEnhancementSettings();
    sideRef.current = { ...targetSide, enhancements: defaultSettings };
    const reqId = ++reqIdRef.current;

    if (isEnhancementActive(defaultSettings) && targetSide.croppedPreviewUrl && targetSide.croppedDimensions) {
      try {
        const enhanced = await renderEnhancedFromUrl(
          targetSide.croppedPreviewUrl,
          targetSide.croppedDimensions.width,
          targetSide.croppedDimensions.height,
          defaultSettings
        );
        if (reqId !== reqIdRef.current) {
          URL.revokeObjectURL(enhanced.previewUrl);
          return;
        }
        if (enhancedUrlRef.current && enhancedUrlRef.current !== enhanced.previewUrl) {
          URL.revokeObjectURL(enhancedUrlRef.current);
        }
        enhancedUrlRef.current = enhanced.previewUrl;

        setSide((prev) => ({
          ...prev,
          enhancements: defaultSettings,
          enhancedPreviewUrl: enhanced.previewUrl,
          enhancedBlob: enhanced.blob,
          enhancedSettingsSnapshot: defaultSettings,
          showBefore: false,
        }));
        return;
      } catch (err) {
        console.error(`Reset enhancement render error for ${side}:`, err);
      }
    }

    if (reqId !== reqIdRef.current) return;

    if (enhancedUrlRef.current) {
      URL.revokeObjectURL(enhancedUrlRef.current);
      enhancedUrlRef.current = null;
    }

    setSide((prev) => ({
      ...prev,
      enhancements: defaultSettings,
      enhancedPreviewUrl: null,
      enhancedBlob: null,
      enhancedSettingsSnapshot: null,
      showBefore: false,
    }));
  }, []);

  /**
   * Toggles Before / After comparison view for a side.
   */
  const toggleSideBeforeAfter = useCallback((side: DocumentSide) => {
    const setSide = side === "front" ? setFront : setBack;
    setSide((prev) => ({
      ...prev,
      showBefore: !prev.showBefore,
    }));
  }, []);

  /**
   * Sets Before / After view state explicitly for a side.
   */
  const setSideBeforeAfter = useCallback((side: DocumentSide, showBefore: boolean) => {
    const setSide = side === "front" ? setFront : setBack;
    setSide((prev) => ({
      ...prev,
      showBefore,
    }));
  }, []);

  /**
   * Downloads a single side's cropped card as an ISO/IEC 7810 ID-1 (CR80) standard PNG.
   * If enhancements are active and not in Before mode, exports the enhanced image.
   */
  const downloadSideCrop = useCallback(
    (side: DocumentSide) => {
      const targetSide = side === "front" ? frontRef.current : backRef.current;
      const isEnhanced =
        !targetSide.showBefore &&
        Boolean(targetSide.enhancedPreviewUrl) &&
        isEnhancementActive(targetSide.enhancements);

      const downloadUrl = isEnhanced
        ? targetSide.enhancedPreviewUrl
        : targetSide.croppedPreviewUrl ||
          (targetSide.croppedBlob ? URL.createObjectURL(targetSide.croppedBlob) : null);

      if (!downloadUrl) return;

      const docName = selectedDocType;
      const suffix = isEnhanced ? "-enhanced-cr80.png" : "-cr80.png";
      const filename = `${docName}-${side}${suffix}`;

      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    },
    [selectedDocType]
  );

  /**
   * Completely resets the Document Studio and revokes all active object URLs.
   */
  const clearAll = useCallback(() => {
    const requestId = ++uploadRequestIdRef.current;
    releasePdfResources();
    revokeAllObjectUrls();
    if (frontEnhanceTimerRef.current) {
      clearTimeout(frontEnhanceTimerRef.current);
      frontEnhanceTimerRef.current = null;
    }
    if (backEnhanceTimerRef.current) {
      clearTimeout(backEnhanceTimerRef.current);
      backEnhanceTimerRef.current = null;
    }
    frontEnhanceReqIdRef.current += 1;
    backEnhanceReqIdRef.current += 1;
    initialFrontCropRef.current = null;
    initialBackCropRef.current = null;
    vectorInfoRef.current = null;
    pdfPageInfoRef.current = null;
    setPdfPasswordState(createIdlePdfPasswordState(requestId));
    setSource(createEmptySource());
    setFront(createEmptySideResult(targetAspect, selectedDocType));
    setBack(createEmptySideResult(targetAspect, selectedDocType));
    setAutoDetectStatus({ status: "idle" });
    setPrintStudio(createDefaultPrintStudioState(isSingleSided));
  }, [targetAspect, selectedDocType, isSingleSided, releasePdfResources, revokeAllObjectUrls]);

  /**
   * Phase 08D — Document Print Quality & Dimensions Settings
   * Updates print settings (DPI, Presets, Width, Height, Aspect Ratio, Units) for a specific side.
   */
  const setSidePrintSettings = useCallback(
    (side: DocumentSide, updates: Partial<DocumentPrintSettings>) => {
      const isTargetFront = side === "front";
      const targetSide = isTargetFront ? frontRef.current : backRef.current;
      const setSide = isTargetFront ? setFront : setBack;
      const dimensions = targetSide.croppedDimensions || source.dimensions;

      setSide((prev) => ({
        ...prev,
        printSettings: updatePrintSettings(prev.printSettings, updates, dimensions),
      }));
    },
    [source.dimensions]
  );

  /**
   * Updates print settings for both Front and Back sides simultaneously.
   */
  const setAllPrintSettings = useCallback(
    (updates: Partial<DocumentPrintSettings>) => {
      const frontDims = frontRef.current.croppedDimensions || source.dimensions;
      const backDims = backRef.current.croppedDimensions || source.dimensions;

      setFront((prev) => ({
        ...prev,
        printSettings: updatePrintSettings(prev.printSettings, updates, frontDims),
      }));
      setBack((prev) => ({
        ...prev,
        printSettings: updatePrintSettings(prev.printSettings, updates, backDims),
      }));
    },
    [source.dimensions]
  );

  /**
   * Phase 3 — Document Print Studio & Print Mode Selection
   */
  const setPrintStudioMode = useCallback((mode: PrintStudioMode) => {
    setPrintStudio((prev) => ({ ...prev, mode }));
  }, []);

  const setPrintStudioArrangement = useCallback(
    (arrangement: PrintStudioArrangement) => {
      setPrintStudio((prev) => ({ ...prev, arrangement }));
    },
    []
  );

  const setPrintStudioState = useCallback(
    (updates: Partial<DocumentPrintStudioState>) => {
      setPrintStudio((prev) => ({ ...prev, ...updates }));
    },
    []
  );

  /**
   * Phase 4 — Document Studio Print Layout Settings
   */
  const setPrintLayoutSettings = useCallback(
    (updates: Partial<DocumentPrintLayoutSettings>) => {
      setPrintStudio((prev) => {
        const currentLayout = prev.layout || createDefaultPrintLayoutSettings();
        return {
          ...prev,
          layout: {
            ...currentLayout,
            ...updates,
          },
        };
      });
    },
    []
  );

  const setPrintPaperSize = useCallback(
    (paperSize: PrintPaperSize, customPaper?: CustomPaperDimensions) => {
      setPrintStudio((prev) => {
        const currentLayout = prev.layout || createDefaultPrintLayoutSettings();
        return {
          ...prev,
          layout: {
            ...currentLayout,
            paperSize,
            ...(customPaper ? { customPaper } : {}),
          },
        };
      });
    },
    []
  );

  const setPrintOrientation = useCallback(
    (orientation: PrintOrientation) => {
      setPrintStudio((prev) => {
        const currentLayout = prev.layout || createDefaultPrintLayoutSettings();
        return {
          ...prev,
          layout: {
            ...currentLayout,
            orientation,
          },
        };
      });
    },
    []
  );

  const setPrintMargins = useCallback(
    (marginPreset: PrintMarginPreset, customMargins?: Partial<PrintMargins>) => {
      setPrintStudio((prev) => {
        const currentLayout = prev.layout || createDefaultPrintLayoutSettings();
        return {
          ...prev,
          layout: {
            ...currentLayout,
            marginPreset,
            ...(customMargins
              ? { margins: { ...currentLayout.margins, ...customMargins } }
              : {}),
          },
        };
      });
    },
    []
  );

  const setPrintAlignment = useCallback(
    (alignment: PrintAlignment, customPosition?: Partial<PrintCustomPosition>) => {
      setPrintStudio((prev) => {
        const currentLayout = prev.layout || createDefaultPrintLayoutSettings();
        return {
          ...prev,
          layout: {
            ...currentLayout,
            alignment,
            ...(customPosition
              ? {
                  customPosition: {
                    ...currentLayout.customPosition,
                    ...customPosition,
                  },
                }
              : {}),
          },
        };
      });
    },
    []
  );

  const setPrintScale = useCallback(
    (scaleMode: PrintScaleMode, customPercentage?: number) => {
      setPrintStudio((prev) => {
        const currentLayout = prev.layout || createDefaultPrintLayoutSettings();
        return {
          ...prev,
          layout: {
            ...currentLayout,
            scaleMode,
            ...(typeof customPercentage === "number"
              ? { customScalePercentage: customPercentage }
              : {}),
          },
        };
      });
    },
    []
  );

  const setPrintCopies = useCallback((copies: number) => {
    setPrintStudio((prev) => {
      const currentLayout = prev.layout || createDefaultPrintLayoutSettings();
      return {
        ...prev,
        layout: {
          ...currentLayout,
          copies,
        },
      };
    });
  }, []);

  const setDocumentBorder = useCallback(
    (borderUpdates: Partial<DocumentBorderSettings>) => {
      setPrintStudio((prev) => {
        const currentLayout = prev.layout || createDefaultPrintLayoutSettings();
        const currentBorder = currentLayout.border || DEFAULT_BORDER_SETTINGS;
        return {
          ...prev,
          layout: {
            ...currentLayout,
            border: {
              ...currentBorder,
              ...borderUpdates,
            },
          },
        };
      });
    },
    []
  );

  const hasAnyFile = Boolean(source.file && source.previewUrl);
  const supportsPasswordPdf = supportsPasswordProtectedPdf(selectedDocType);

  return {
    state: {
      selectedDocType,
      panFormat,
      customSidesMode,
      sourceLayoutMode,
      source,
      front,
      back,
      autoDetectStatus,
      pdfPassword,
      printSettings: front.printSettings,
      printStudio,
    } as DocumentStudioState,
    currentDocDef,
    panFormat,
    availableSides,
    hasAnyFile,
    isSingleSided,
    supportsPasswordPdf,
    pdfPassword,
    sourceLayoutMode,
    printStudio,
    setDocumentType,
    setPanFormat,
    setCustomSidesMode,
    setSourceLayoutMode,
    uploadDocumentFile,
    submitPdfPassword,
    cancelPasswordPrompt,
    changePdfPage,
    openCropEditor,
    closeCropEditor,
    setSideCrop,
    setSideRotation,
    setSideZoom,
    setSideAspectRatioLocked,
    toggleSideActiveView,
    rotateSide,
    zoomSide,
    applyCrop,
    runAutoDetection,
    applySplitLayout,
    resetCrop,
    resetBothCrops,
    downloadSideCrop,
    setSideEnhancement,
    setSideEnhancements,
    resetSideEnhancements,
    toggleSideBeforeAfter,
    setSideBeforeAfter,
    setSidePrintSettings,
    setAllPrintSettings,
    setPrintStudioMode,
    setPrintStudioArrangement,
    setPrintStudioState,
    setPrintLayoutSettings,
    setPrintPaperSize,
    setPrintOrientation,
    setPrintMargins,
    setPrintAlignment,
    setPrintScale,
    setPrintCopies,
    setDocumentBorder,
    clearAll,
  };
}
