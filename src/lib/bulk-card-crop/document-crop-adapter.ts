/**
 * Bulk Card Crop — Phase 2 & Phase 3 Document Studio Processing Adapter
 *
 * Reuses Document Studio's PDF rendering, vector inspection, boundary detection,
 * CR80 normalization, pixel enhancement engine, DPI/dimension calculations, and
 * binary DPI metadata embedding (PNG pHYs / JPEG APP0) without duplicating any
 * algorithm or mutating original Document Studio behavior.
 */

import type { CropCoordinates } from "../../types/crop.ts";
import type {
  CustomSidesMode,
  DocumentAutoDetectState,
  DocumentDimensions,
  DocumentEnhancementSettings,
  DocumentPrintSettings,
  DocumentSide,
  DocumentSideResult,
  DocumentTypeId,
  PanCardFormat,
} from "../../types/document-studio.ts";
import {
  createDefaultEnhancementSettings,
  createDefaultPrintSettings,
  isEnhancementActive,
} from "../../types/document-studio.ts";
import type {
  BulkCardFileItem,
  BulkFilePageResult,
  BulkFileProgress,
  BulkOutputDpi,
  BulkOutputImageFormat,
  BulkPdfPageInfo,
  BulkProcessingSettings,
  BulkSideResolutionDiagnostic,
} from "../../types/bulk-card-crop.ts";
import {
  BULK_JPEG_EXPORT_QUALITY,
  createDefaultBulkProcessingSettings,
} from "../../constants/bulk-card-crop.ts";
import {
  CR80_STANDARD_SPEC,
  getDocumentTypeDefinition,
  isSideActive,
} from "../../constants/document-studio.ts";
import {
  DEFAULT_PDF_RENDER_SCALE,
  classifyPdfLoadError,
  openPdfDocumentSession,
  renderPdfDocumentPageToBlob,
  type PdfJsDocumentProxy,
} from "../document/document-processor.ts";
import { detectDualDocumentBoundaries } from "../document/document-detector.ts";
import {
  inspectVectorVoterIdPdf,
  type VectorPdfInspectionResult,
} from "../document/pdf-vector-detector.ts";
import {
  getRotatedDimensions,
  loadImageElement,
  normalizeRotation,
  renderDocumentCrop,
} from "../document/document-cropper.ts";
import { renderEnhancedCanvas } from "../document/document-enhancer.ts";
import {
  CR80_STANDARD_DIMENSIONS_MM,
  MM_PER_INCH,
  checkResolutionSufficiency,
  updatePrintSettings,
} from "../document/document-dimensions.ts";
import { attachDpiMetadata } from "../image/dpi-metadata.ts";
import { resolveDocumentStudioMapping } from "./processing-boundary.ts";
import {
  createTrackedObjectURL,
  revokeObjectUrlSafely,
} from "../utils/memory.ts";

export function createEmptyBulkSideResult(
  targetAspectRatio: number | null = null,
  docTypeId: DocumentTypeId = "aadhaar"
): DocumentSideResult {
  return {
    crop: null,
    rotation: 0,
    zoom: 1,
    aspectRatioLocked: true,
    targetAspectRatio,
    croppedPreviewUrl: null,
    croppedBlob: null,
    croppedDimensions: null,
    isCropped: false,
    isManualCrop: false,
    isCropEditorOpen: false,
    activeView: "cropped",
    enhancements: createDefaultEnhancementSettings(),
    enhancedPreviewUrl: null,
    enhancedBlob: null,
    enhancedSettingsSnapshot: null,
    showBefore: false,
    printSettings: createDefaultPrintSettings(docTypeId),
  };
}

/**
 * Resolves the safe canvas rendering DPI so we respect the user's selected DPI
 * while avoiding artificial pixel upscaling beyond what the source crop genuinely supports.
 */
function resolveNonUpscalingRenderDpi(
  cropWidthPx: number,
  cropHeightPx: number,
  selectedDpi: BulkOutputDpi
): number {
  const effectiveCropDpi = Math.max(
    (cropWidthPx / CR80_STANDARD_SPEC.widthMm) * MM_PER_INCH,
    (cropHeightPx / CR80_STANDARD_SPEC.heightMm) * MM_PER_INCH
  );

  if (selectedDpi >= 1200) {
    if (effectiveCropDpi >= 900) return 1200;
    if (effectiveCropDpi >= 450) return 600;
    return 300;
  }

  if (selectedDpi >= 600) {
    return effectiveCropDpi >= 450 ? 600 : 300;
  }

  return 300;
}

/**
 * Computes physical PrintSettings and ResolutionSufficiency diagnostic for a side
 * using Document Studio's existing document-dimensions utilities.
 */
function buildSidePrintAndResolution(params: {
  docTypeId: DocumentTypeId;
  sourceCropDimensions: DocumentDimensions;
  outputDimensions: DocumentDimensions;
  selectedDpi: BulkOutputDpi;
}): {
  printSettings: DocumentPrintSettings;
  resolution: BulkSideResolutionDiagnostic;
} {
  const { docTypeId, sourceCropDimensions, outputDimensions, selectedDpi } =
    params;

  const isCustom = docTypeId === "custom";
  const basePrint = createDefaultPrintSettings(
    docTypeId,
    isCustom ? outputDimensions : undefined
  );

  const qualityPreset =
    selectedDpi === 300
      ? "high"
      : selectedDpi === 600
      ? "maximum"
      : "custom";

  const printSettings = updatePrintSettings(
    basePrint,
    {
      qualityPreset,
      dpi: selectedDpi,
      customDpi: selectedDpi,
      ...(isCustom ? { dimensionPreset: "original" } : {}),
    },
    outputDimensions
  );

  const targetWidthMm = isCustom
    ? printSettings.widthMm
    : CR80_STANDARD_DIMENSIONS_MM.width;
  const targetHeightMm = isCustom
    ? printSettings.heightMm
    : CR80_STANDARD_DIMENSIONS_MM.height;

  const sufficiency = checkResolutionSufficiency({
    sourceDimensions: sourceCropDimensions,
    targetWidthMm,
    targetHeightMm,
    selectedDpi,
    dimensionPreset: isCustom ? "original" : printSettings.dimensionPreset,
  });

  return {
    printSettings,
    resolution: {
      isInsufficient: sufficiency.isInsufficient,
      effectiveDpi: sufficiency.effectiveDpi,
      targetDpi: sufficiency.targetDpi,
      sourceWidthPx: sufficiency.sourceWidthPx,
      sourceHeightPx: sufficiency.sourceHeightPx,
      requiredWidthPx: sufficiency.requiredWidthPx,
      requiredHeightPx: sufficiency.requiredHeightPx,
      message: sufficiency.message,
    },
  };
}

/**
 * Renders a single crop side from the original source image, embeds DPI metadata,
 * and applies enhancement strictly from the clean unenhanced cropped data (never
 * from previously enhanced output).
 */
async function renderCropAndEnhancementSide(params: {
  img: HTMLImageElement;
  sourceWidth: number;
  sourceHeight: number;
  docTypeId: DocumentTypeId;
  targetAspectRatio: number | null;
  crop: CropCoordinates;
  rotation: number;
  isManualCrop: boolean;
  settings: BulkProcessingSettings;
  isCancelled: () => boolean;
  onTrackUrl: (url: string) => void;
}): Promise<{
  sideResult: DocumentSideResult;
  resolution: BulkSideResolutionDiagnostic;
}> {
  const {
    img,
    sourceWidth,
    sourceHeight,
    docTypeId,
    targetAspectRatio,
    crop,
    rotation,
    isManualCrop,
    settings,
    isCancelled,
    onTrackUrl,
  } = params;

  const normRot = normalizeRotation(rotation);
  const rotatedSource = getRotatedDimensions(sourceWidth, sourceHeight, normRot);
  const clampedW = Math.max(
    1,
    Math.min(Math.round(crop.width), rotatedSource.width)
  );
  const clampedH = Math.max(
    1,
    Math.min(Math.round(crop.height), rotatedSource.height)
  );
  const sourceCropDimensions: DocumentDimensions = {
    width: clampedW,
    height: clampedH,
    aspectRatio: clampedW / clampedH,
  };

  const isCustom = docTypeId === "custom";
  const outputFormat: BulkOutputImageFormat = settings.outputFormat;
  const exportQuality =
    outputFormat === "image/jpeg" ? BULK_JPEG_EXPORT_QUALITY : 1.0;

  const renderDpi = isCustom
    ? undefined
    : resolveNonUpscalingRenderDpi(clampedW, clampedH, settings.dpi);

  // 1. Always render clean unenhanced crop first from original source image
  const rawCrop = await renderDocumentCrop(img, sourceWidth, sourceHeight, {
    crop,
    rotation: normRot,
    mimeType: outputFormat,
    quality: exportQuality,
    backgroundColor: outputFormat === "image/jpeg" ? "#ffffff" : "transparent",
    normalizeCR80: !isCustom,
    targetDpi: renderDpi,
  });

  if (isCancelled()) {
    revokeObjectUrlSafely(rawCrop.previewUrl);
    throw new Error("Processing cancelled.");
  }

  // Embed selected DPI metadata into the clean crop Blob
  const cleanDpiBlob = await attachDpiMetadata(
    rawCrop.blob,
    outputFormat,
    settings.dpi
  );
  revokeObjectUrlSafely(rawCrop.previewUrl);

  if (isCancelled()) {
    throw new Error("Processing cancelled.");
  }

  const cleanCroppedUrl = createTrackedObjectURL(cleanDpiBlob);
  onTrackUrl(cleanCroppedUrl);

  const { printSettings, resolution } = buildSidePrintAndResolution({
    docTypeId,
    sourceCropDimensions,
    outputDimensions: rawCrop.dimensions,
    selectedDpi: settings.dpi,
  });

  // 2. Apply enhancement strictly from clean unenhanced crop (never repeatedly)
  let enhancedPreviewUrl: string | null = null;
  let enhancedBlob: Blob | null = null;
  let enhancedSettingsSnapshot: DocumentEnhancementSettings | null = null;

  const shouldApplyEnhancement =
    settings.enhancementEnabled && isEnhancementActive(settings.enhancements);

  if (shouldApplyEnhancement) {
    const cleanImg = await loadImageElement(cleanCroppedUrl);
    if (isCancelled()) {
      throw new Error("Processing cancelled.");
    }

    const rawEnhanced = await renderEnhancedCanvas(
      cleanImg,
      rawCrop.dimensions.width,
      rawCrop.dimensions.height,
      settings.enhancements,
      outputFormat,
      exportQuality
    );

    if (isCancelled()) {
      revokeObjectUrlSafely(rawEnhanced.previewUrl);
      throw new Error("Processing cancelled.");
    }

    const enhancedDpiBlob = await attachDpiMetadata(
      rawEnhanced.blob,
      outputFormat,
      settings.dpi
    );
    revokeObjectUrlSafely(rawEnhanced.previewUrl);

    if (isCancelled()) {
      throw new Error("Processing cancelled.");
    }

    enhancedPreviewUrl = createTrackedObjectURL(enhancedDpiBlob);
    onTrackUrl(enhancedPreviewUrl);
    enhancedBlob = enhancedDpiBlob;
    enhancedSettingsSnapshot = { ...settings.enhancements };
  }

  return {
    sideResult: {
      crop,
      rotation: normRot,
      zoom: 1,
      aspectRatioLocked: !isCustom,
      targetAspectRatio,
      croppedPreviewUrl: cleanCroppedUrl,
      croppedBlob: cleanDpiBlob,
      croppedDimensions: rawCrop.dimensions,
      enhancedPreviewUrl,
      enhancedBlob,
      enhancedSettingsSnapshot,
      enhancements: { ...settings.enhancements },
      isCropped: true,
      isManualCrop,
      isCropEditorOpen: false,
      activeView: "cropped",
      showBefore: false,
      printSettings,
    },
    resolution,
  };
}

export interface ProcessBulkFileOptions {
  item: BulkCardFileItem;
  effectiveSettings?: BulkProcessingSettings;
  activePdfDoc?: PdfJsDocumentProxy | null;
  isCancelled: () => boolean;
  onProgress: (progress: BulkFileProgress) => void;
  onRegisterObjectUrl: (url: string) => void;
  onPdfDocOpened?: (pdfDoc: PdfJsDocumentProxy) => void;
}

export interface ProcessBulkFileResult {
  pages: BulkFilePageResult[];
  createdUrls: string[];
  error?: string;
}

/**
 * Processes a single image or multi-page PDF file using Document Studio's
 * existing rendering, vector inspection, boundary detection, CR80 normalization,
 * enhancement engine, and DPI metadata injection.
 */
export async function processBulkFileWithDocumentStudio(
  options: ProcessBulkFileOptions
): Promise<ProcessBulkFileResult> {
  const {
    item,
    effectiveSettings = createDefaultBulkProcessingSettings(),
    activePdfDoc,
    isCancelled,
    onProgress,
    onRegisterObjectUrl,
    onPdfDocOpened,
  } = options;

  const mapping = resolveDocumentStudioMapping(item.selectedCardType);
  if (!mapping) {
    throw new Error("Please select a document type before processing.");
  }

  const { docTypeId, panFormat } = mapping;
  const customSidesMode: CustomSidesMode =
    docTypeId === "custom" ? item.customSidesMode : "both";
  const typeDef = getDocumentTypeDefinition(docTypeId);
  const targetAspect = typeDef.targetDimensions?.aspectRatio ?? null;
  const isSingleSided = !typeDef.supportedSides.includes("back");
  const isFrontActive = isSideActive("front", typeDef, customSidesMode);
  const isBackActive =
    !isSingleSided && isSideActive("back", typeDef, customSidesMode);

  const createdUrls: string[] = [];
  const trackUrl = (blobOrFile: Blob | File): string => {
    const url = createTrackedObjectURL(blobOrFile);
    createdUrls.push(url);
    onRegisterObjectUrl(url);
    return url;
  };
  const trackExistingUrl = (url: string) => {
    if (!url) return;
    createdUrls.push(url);
    onRegisterObjectUrl(url);
  };

  // Case A: Image File
  if (item.fileType === "image") {
    onProgress({
      currentPage: 1,
      totalPages: 1,
      stage: "detecting",
      message: `Detecting ${typeDef.shortName} card boundaries...`,
    });

    const sourceUrl = item.previewUrl || trackUrl(item.file);
    const img = await loadImageElement(sourceUrl);
    if (isCancelled()) {
      return { pages: [], createdUrls };
    }

    const sourceWidth = item.dimensions?.width || img.naturalWidth;
    const sourceHeight = item.dimensions?.height || img.naturalHeight;
    const sourceDimensions: DocumentDimensions = {
      width: sourceWidth,
      height: sourceHeight,
      aspectRatio: sourceWidth / sourceHeight,
    };

    const pageResult = await detectAndCropSingleSourcePage({
      img,
      sourceUrl,
      sourceDimensions,
      pageNumber: 1,
      pdfPageInfo: null,
      vectorInfo: null,
      docTypeId,
      panFormat,
      customSidesMode,
      targetAspect,
      isSingleSided,
      isFrontActive,
      isBackActive,
      settings: effectiveSettings,
      isCancelled,
      onProgress,
      onTrackUrl: trackExistingUrl,
    });

    return { pages: [pageResult], createdUrls };
  }

  // Case B: PDF File (single or multi-page)
  let pdfDoc = activePdfDoc ?? null;
  let openedLocally = false;

  if (!pdfDoc) {
    const sessionResult = await openPdfDocumentSession(item.file);
    if (isCancelled()) {
      if (sessionResult.status === "loaded") {
        await sessionResult.pdfDoc.destroy?.();
      } else {
        await sessionResult.session.destroy();
      }
      return { pages: [], createdUrls };
    }
    if (sessionResult.status === "password-required") {
      await sessionResult.session.destroy();
      throw new Error(
        "This PDF requires a password. Please unlock it on the file card first."
      );
    }
    pdfDoc = sessionResult.pdfDoc;
    openedLocally = true;
    onPdfDocOpened?.(pdfDoc);
  }

  const totalPages = Math.max(1, pdfDoc.numPages || item.pageCount || 1);
  let pdfBytesForVector: ArrayBuffer | null = null;
  if (docTypeId === "voter-id") {
    try {
      pdfBytesForVector = await item.file.arrayBuffer();
    } catch {
      pdfBytesForVector = null;
    }
  }

  const pages: BulkFilePageResult[] = [];

  for (let pageNumber = 1; pageNumber <= totalPages; pageNumber++) {
    if (isCancelled()) break;

    onProgress({
      currentPage: pageNumber,
      totalPages,
      stage: "rendering-page",
      message:
        totalPages > 1
          ? `Rendering PDF page ${pageNumber} of ${totalPages}...`
          : "Rendering PDF page at print resolution...",
    });

    try {
      const rendered = await renderPdfDocumentPageToBlob(
        pdfDoc,
        pageNumber,
        DEFAULT_PDF_RENDER_SCALE
      );
      if (isCancelled()) break;

      const sourceUrl = trackUrl(rendered.blob);
      const sourceDimensions: DocumentDimensions = {
        width: rendered.width,
        height: rendered.height,
        aspectRatio: rendered.width / rendered.height,
      };
      const pdfPageInfo: BulkPdfPageInfo | null =
        rendered.pageRotation !== undefined ||
        rendered.pageWidthPt !== undefined ||
        rendered.pageHeightPt !== undefined
          ? {
              rotation: rendered.pageRotation,
              widthPt: rendered.pageWidthPt,
              heightPt: rendered.pageHeightPt,
            }
          : null;

      let vectorInfo: VectorPdfInspectionResult | null = null;
      if (docTypeId === "voter-id" && pageNumber === 1 && pdfBytesForVector) {
        try {
          vectorInfo = await inspectVectorVoterIdPdf(
            pdfBytesForVector,
            rendered.width,
            rendered.height
          );
        } catch {
          vectorInfo = null;
        }
      }

      onProgress({
        currentPage: pageNumber,
        totalPages,
        stage: "detecting",
        message:
          totalPages > 1
            ? `Detecting ${typeDef.shortName} on page ${pageNumber} of ${totalPages}...`
            : `Detecting ${typeDef.shortName} boundaries...`,
      });

      const img = await loadImageElement(sourceUrl);
      if (isCancelled()) break;

      const pageResult = await detectAndCropSingleSourcePage({
        img,
        sourceUrl,
        sourceDimensions,
        pageNumber,
        pdfPageInfo,
        vectorInfo,
        docTypeId,
        panFormat,
        customSidesMode,
        targetAspect,
        isSingleSided,
        isFrontActive,
        isBackActive,
        settings: effectiveSettings,
        isCancelled,
        onProgress: (partial) =>
          onProgress({
            ...partial,
            currentPage: pageNumber,
            totalPages,
          }),
        onTrackUrl: trackExistingUrl,
      });

      pages.push(pageResult);
    } catch (pageErr) {
      if (isCancelled()) break;
      const classified = classifyPdfLoadError(pageErr);
      pages.push({
        pageNumber,
        sourcePreviewUrl: null,
        sourceDimensions: null,
        pdfPageInfo: null,
        front: createEmptyBulkSideResult(targetAspect, docTypeId),
        back: createEmptyBulkSideResult(targetAspect, docTypeId),
        frontResolution: null,
        backResolution: null,
        initialFrontCrop: null,
        initialBackCrop: null,
        autoDetectStatus: {
          status: "failed",
          message: classified.message,
        },
        needsReview: true,
        error: classified.message,
      });
    }
  }

  if (openedLocally && !onPdfDocOpened) {
    await pdfDoc.destroy?.();
  }

  onProgress({
    currentPage: totalPages,
    totalPages,
    stage: "done",
    message: null,
  });

  return { pages, createdUrls };
}

/**
 * Reprocesses existing pages from their original unenhanced sourcePreviewUrl
 * and preserved crop coordinates (including manual crops) using updated
 * DPI, image format, or enhancement settings.
 */
export async function reprocessPagesFromExistingSource(params: {
  item: BulkCardFileItem;
  effectiveSettings: BulkProcessingSettings;
  isCancelled: () => boolean;
  onProgress: (progress: BulkFileProgress) => void;
  onRegisterObjectUrl: (url: string) => void;
}): Promise<BulkFilePageResult[]> {
  const {
    item,
    effectiveSettings,
    isCancelled,
    onProgress,
    onRegisterObjectUrl,
  } = params;

  const mapping = resolveDocumentStudioMapping(item.selectedCardType);
  if (!mapping) {
    throw new Error("Please select a document type before processing.");
  }

  const { docTypeId } = mapping;
  const customSidesMode: CustomSidesMode =
    docTypeId === "custom" ? item.customSidesMode : "both";
  const typeDef = getDocumentTypeDefinition(docTypeId);
  const targetAspect = typeDef.targetDimensions?.aspectRatio ?? null;
  const isSingleSided = !typeDef.supportedSides.includes("back");
  const isFrontActive = isSideActive("front", typeDef, customSidesMode);
  const isBackActive =
    !isSingleSided && isSideActive("back", typeDef, customSidesMode);

  const totalPages = item.pages.length;
  const updatedPages: BulkFilePageResult[] = [];

  for (let idx = 0; idx < totalPages; idx++) {
    if (isCancelled()) break;
    const prevPage = item.pages[idx];

    if (!prevPage.sourcePreviewUrl || !prevPage.sourceDimensions) {
      updatedPages.push(prevPage);
      continue;
    }

    onProgress({
      currentPage: prevPage.pageNumber,
      totalPages,
      stage: effectiveSettings.enhancementEnabled ? "enhancing" : "cropping",
      message:
        totalPages > 1
          ? `Applying settings to page ${prevPage.pageNumber} of ${totalPages}...`
          : "Applying DPI, format, and enhancement settings...",
    });

    const img = await loadImageElement(prevPage.sourcePreviewUrl);
    if (isCancelled()) break;

    let front = createEmptyBulkSideResult(targetAspect, docTypeId);
    let back = createEmptyBulkSideResult(targetAspect, docTypeId);
    let frontResolution: BulkSideResolutionDiagnostic | null = null;
    let backResolution: BulkSideResolutionDiagnostic | null = null;

    const frontCrop = prevPage.front.crop ?? prevPage.initialFrontCrop;
    if (isFrontActive && frontCrop) {
      const renderedFront = await renderCropAndEnhancementSide({
        img,
        sourceWidth: prevPage.sourceDimensions.width,
        sourceHeight: prevPage.sourceDimensions.height,
        docTypeId,
        targetAspectRatio: targetAspect,
        crop: frontCrop,
        rotation: prevPage.front.rotation,
        isManualCrop: Boolean(prevPage.front.isManualCrop),
        settings: effectiveSettings,
        isCancelled,
        onTrackUrl: onRegisterObjectUrl,
      });
      front = renderedFront.sideResult;
      frontResolution = renderedFront.resolution;
    }

    const backCrop = prevPage.back.crop ?? prevPage.initialBackCrop;
    if (isBackActive && backCrop) {
      const renderedBack = await renderCropAndEnhancementSide({
        img,
        sourceWidth: prevPage.sourceDimensions.width,
        sourceHeight: prevPage.sourceDimensions.height,
        docTypeId,
        targetAspectRatio: targetAspect,
        crop: backCrop,
        rotation: prevPage.back.rotation,
        isManualCrop: Boolean(prevPage.back.isManualCrop),
        settings: effectiveSettings,
        isCancelled,
        onTrackUrl: onRegisterObjectUrl,
      });
      back = renderedBack.sideResult;
      backResolution = renderedBack.resolution;
    }

    const anyCropped = front.isCropped || back.isCropped;
    updatedPages.push({
      ...prevPage,
      front,
      back,
      frontResolution,
      backResolution,
      needsReview: prevPage.needsReview && !anyCropped ? true : prevPage.needsReview,
    });
  }

  return updatedPages;
}

interface DetectAndCropPageParams {
  img: HTMLImageElement;
  sourceUrl: string;
  sourceDimensions: DocumentDimensions;
  pageNumber: number;
  pdfPageInfo: BulkPdfPageInfo | null;
  vectorInfo: VectorPdfInspectionResult | null;
  docTypeId: DocumentTypeId;
  panFormat?: PanCardFormat;
  customSidesMode: CustomSidesMode;
  targetAspect: number | null;
  isSingleSided: boolean;
  isFrontActive: boolean;
  isBackActive: boolean;
  settings: BulkProcessingSettings;
  isCancelled: () => boolean;
  onProgress: (progress: BulkFileProgress) => void;
  onTrackUrl: (url: string) => void;
}

async function detectAndCropSingleSourcePage(
  params: DetectAndCropPageParams
): Promise<BulkFilePageResult> {
  const {
    img,
    sourceUrl,
    sourceDimensions,
    pageNumber,
    pdfPageInfo,
    vectorInfo,
    docTypeId,
    panFormat,
    customSidesMode,
    targetAspect,
    isSingleSided,
    isFrontActive,
    isBackActive,
    settings,
    isCancelled,
    onProgress,
    onTrackUrl,
  } = params;

  const { width: sourceWidth, height: sourceHeight } = sourceDimensions;

  const detection = await detectDualDocumentBoundaries(
    img,
    sourceWidth,
    sourceHeight,
    {
      targetAspectRatio: targetAspect,
      isSingleSide: isSingleSided,
      safetyMarginPercent: 1.5,
      docTypeId,
      panFormat: docTypeId === "pan" ? panFormat : undefined,
      pdfPageInfo: docTypeId === "pan" ? pdfPageInfo : null,
      vectorInfo: docTypeId === "voter-id" ? vectorInfo : null,
    }
  );

  // UTIITSL safety guard: never silently render incorrect crops on rotated/unsupported layouts
  if (
    docTypeId === "pan" &&
    panFormat === "utiitsl" &&
    !detection.detected
  ) {
    return {
      pageNumber,
      sourcePreviewUrl: sourceUrl,
      sourceDimensions,
      pdfPageInfo,
      front: {
        ...createEmptyBulkSideResult(targetAspect, docTypeId),
        crop: detection.frontCrop,
        activeView: "original",
      },
      back: {
        ...createEmptyBulkSideResult(targetAspect, docTypeId),
        crop: detection.backCrop,
        activeView: "original",
      },
      frontResolution: null,
      backResolution: null,
      initialFrontCrop: detection.frontCrop,
      initialBackCrop: detection.backCrop,
      autoDetectStatus: {
        status: "failed",
        message: detection.message,
        layout: detection.layout,
        confidence: 0,
      },
      needsReview: true,
      error: null,
    };
  }

  onProgress({
    currentPage: pageNumber,
    totalPages: 1,
    stage: settings.enhancementEnabled ? "enhancing" : "cropping",
    message: settings.enhancementEnabled
      ? "Generating crops and applying enhancements..."
      : "Generating Front & Back card crops...",
  });

  let front = createEmptyBulkSideResult(targetAspect, docTypeId);
  let back = createEmptyBulkSideResult(targetAspect, docTypeId);
  let frontResolution: BulkSideResolutionDiagnostic | null = null;
  let backResolution: BulkSideResolutionDiagnostic | null = null;

  if (isFrontActive && detection.frontCrop) {
    const renderedFront = await renderCropAndEnhancementSide({
      img,
      sourceWidth,
      sourceHeight,
      docTypeId,
      targetAspectRatio: targetAspect,
      crop: detection.frontCrop,
      rotation: 0,
      isManualCrop: false,
      settings,
      isCancelled,
      onTrackUrl,
    });
    front = renderedFront.sideResult;
    frontResolution = renderedFront.resolution;
  }

  const resolvedBackCrop =
    detection.backCrop ??
    (customSidesMode === "back-only" ? detection.frontCrop : null);

  if (isBackActive && resolvedBackCrop) {
    const renderedBack = await renderCropAndEnhancementSide({
      img,
      sourceWidth,
      sourceHeight,
      docTypeId,
      targetAspectRatio: targetAspect,
      crop: resolvedBackCrop,
      rotation: 0,
      isManualCrop: false,
      settings,
      isCancelled,
      onTrackUrl,
    });
    back = renderedBack.sideResult;
    backResolution = renderedBack.resolution;
  }

  const autoDetectStatus: DocumentAutoDetectState = {
    status: detection.detected
      ? isBackActive && !resolvedBackCrop
        ? "partial"
        : "success"
      : "failed",
    message: detection.message,
    layout: detection.layout,
    confidence: detection.confidence,
  };

  const needsReview =
    !detection.detected ||
    detection.confidence < 0.5 ||
    (isBackActive && !resolvedBackCrop);

  return {
    pageNumber,
    sourcePreviewUrl: sourceUrl,
    sourceDimensions,
    pdfPageInfo,
    front,
    back,
    frontResolution,
    backResolution,
    initialFrontCrop: detection.frontCrop,
    initialBackCrop: resolvedBackCrop,
    autoDetectStatus,
    needsReview,
    error: null,
  };
}

/**
 * Re-renders a single side (Front or Back) of a specific source page after
 * manual adjustment in DocumentCropEditor or Reset Crop using active settings.
 */
export async function renderManualOrResetPageSideCrop(params: {
  sourcePreviewUrl: string;
  sourceDimensions: DocumentDimensions;
  docTypeId: DocumentTypeId;
  targetAspectRatio: number | null;
  crop: CropCoordinates;
  rotation: number;
  isManualCrop: boolean;
  effectiveSettings: BulkProcessingSettings;
  isCancelled?: () => boolean;
  onRegisterObjectUrl: (url: string) => void;
}): Promise<{
  sideResult: DocumentSideResult;
  resolution: BulkSideResolutionDiagnostic;
}> {
  const {
    sourcePreviewUrl,
    sourceDimensions,
    docTypeId,
    targetAspectRatio,
    crop,
    rotation,
    isManualCrop,
    effectiveSettings,
    isCancelled = () => false,
    onRegisterObjectUrl,
  } = params;

  const img = await loadImageElement(sourcePreviewUrl);
  return renderCropAndEnhancementSide({
    img,
    sourceWidth: sourceDimensions.width,
    sourceHeight: sourceDimensions.height,
    docTypeId,
    targetAspectRatio,
    crop,
    rotation,
    isManualCrop,
    settings: effectiveSettings,
    isCancelled,
    onTrackUrl: onRegisterObjectUrl,
  });
}

/**
 * Triggers a browser download for a single side's cropped (or enhanced) preview
 * respecting outputFormat (.png / .jpg) and enhancement Before/After mode.
 */
export function downloadBulkPageSideCrop(
  item: BulkCardFileItem,
  pageResult: BulkFilePageResult,
  side: DocumentSide,
  effectiveSettings?: BulkProcessingSettings
): void {
  const targetSide = side === "front" ? pageResult.front : pageResult.back;
  const enhancementActive =
    (effectiveSettings ? effectiveSettings.enhancementEnabled : true) &&
    !targetSide.showBefore &&
    Boolean(targetSide.enhancedPreviewUrl) &&
    isEnhancementActive(targetSide.enhancements);

  const activeBlob = enhancementActive
    ? targetSide.enhancedBlob
    : targetSide.croppedBlob;
  const existingUrl = enhancementActive
    ? targetSide.enhancedPreviewUrl
    : targetSide.croppedPreviewUrl;
  let temporaryUrl: string | null = null;
  const downloadUrl =
    existingUrl ||
    (targetSide.croppedBlob
      ? (temporaryUrl = createTrackedObjectURL(targetSide.croppedBlob))
      : null);

  if (!downloadUrl) return;

  const isJpeg =
    effectiveSettings?.outputFormat === "image/jpeg" ||
    activeBlob?.type === "image/jpeg";
  const ext = isJpeg ? "jpg" : "png";
  const dpiTag = effectiveSettings?.dpi ? `-${effectiveSettings.dpi}dpi` : "";

  const baseName =
    item.fileName.replace(/\.[^/.]+$/, "").replace(/[^a-zA-Z0-9_-]+/g, "-") ||
    "document";
  const pageTag = item.pageCount > 1 ? `-p${pageResult.pageNumber}` : "";
  const typeTag = item.selectedCardType || "card";
  const suffix = enhancementActive ? `-enhanced${dpiTag}.${ext}` : `${dpiTag}.${ext}`;
  const filename = `${baseName}${pageTag}-${typeTag}-${side}${suffix}`;

  const link = document.createElement("a");
  link.href = downloadUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  if (temporaryUrl) {
    setTimeout(() => revokeObjectUrlSafely(temporaryUrl), 10_000);
  }
}

export { runControlledBulkQueue } from "./batch-state.ts";
