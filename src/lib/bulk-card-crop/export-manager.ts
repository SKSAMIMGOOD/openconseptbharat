/**
 * Bulk Card Crop — Phase 4 Export Manager
 *
 * Implements:
 * 1. Latest-output resolution (guaranteed alignment with active enhancement & DPI settings).
 * 2. Descriptive filename sanitization and deterministic duplicate collision avoidance.
 * 3. Individual Front/Back image downloads, individual Front/Back PDFs, and combined per-file PDFs.
 * 4. Organized browser-side ZIP packaging (`Images/` and `PDFs/`) reusing src/lib/utils/zip.ts.
 */

import { PDFDocument, rgb } from "pdf-lib";
import type {
  DocumentSide,
  DocumentSideResult,
} from "../../types/document-studio.ts";
import {
  areEnhancementSettingsEqual,
  createDefaultPrintLayoutSettings,
  isEnhancementActive,
} from "../../types/document-studio.ts";
import type {
  BulkA4PdfSettings,
  BulkCardFileItem,
  BulkExportSideMode,
  BulkExportSkippedEntry,
  BulkFilePageResult,
  BulkProcessingSettings,
} from "../../types/bulk-card-crop.ts";
import {
  areBulkProcessingSettingsEqual,
  createDefaultBulkA4PdfSettings,
  getBulkCardTypeOption,
} from "../../constants/bulk-card-crop.ts";
import { getDocumentTypeDefinition } from "../../constants/document-studio.ts";
import {
  getEffectiveFileSettings,
  isBulkItemExportEligible,
  validateBulkExportSelection,
} from "./batch-state.ts";
import {
  calculateBulkIndividualPageLayout,
  validateBulkCombinedLayoutSettings,
} from "./layout-settings.ts";
import { resolveSideExportPngBytes } from "../document/document-enhancer.ts";
import { calculatePrintPaperLayout } from "../document/document-print-studio.ts";
import {
  downloadPdfBlob,
  downloadPngBlob,
  generatePrintReadyPdf,
  getPaperDimensionsInPoints,
} from "../document/document-print-pdf.ts";
import {
  calculateProportionalCardFit,
  getRotatedPlacement,
} from "../document/pdf-coordinate-converter.ts";
import { createZipArchive, type ZipEntry } from "../utils/zip.ts";

function hexToRgb01(hex: string): { r: number; g: number; b: number } {
  let clean = (hex || "#000000").replace("#", "").trim();
  if (clean.length === 3) {
    clean = clean
      .split("")
      .map((c) => c + c)
      .join("");
  }
  const intVal = parseInt(clean, 16);
  if (isNaN(intVal)) {
    return { r: 0, g: 0, b: 0 };
  }
  return {
    r: ((intVal >> 16) & 255) / 255,
    g: ((intVal >> 8) & 255) / 255,
    b: (intVal & 255) / 255,
  };
}

const NEUTRAL_ENHANCEMENT = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  sharpness: 0,
  grayscale: false,
  invert: false,
} as const;

/**
 * Sanitizes a filename or label segment for safe downloads & ZIP entries.
 */
export function sanitizeExportSegment(
  raw: string,
  fallback: string = "document"
): string {
  const withoutExt = (raw || "").replace(/\.[^/.]+$/, "");
  const cleaned = withoutExt
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[-_.]+|[-_.]+$/g, "");
  return cleaned || fallback;
}

/**
 * Allocates unique filenames/paths so duplicate files or repeated names never collide
 * or silently overwrite entries inside a ZIP archive.
 */
export class UniqueExportNameAllocator {
  private readonly usedPaths = new Set<string>();

  allocate(folderPrefix: string, baseName: string, extension: string): string {
    const cleanExt = extension.replace(/^\.+/, "").toLowerCase();
    const prefix = folderPrefix ? `${folderPrefix.replace(/\/+$/, "")}/` : "";
    const safeBase = sanitizeExportSegment(baseName, "document");

    let candidate = `${prefix}${safeBase}.${cleanExt}`;
    let counter = 2;

    while (this.usedPaths.has(candidate.toLowerCase())) {
      candidate = `${prefix}${safeBase}-${counter}.${cleanExt}`;
      counter += 1;
    }

    this.usedPaths.add(candidate.toLowerCase());
    return candidate;
  }
}

export function buildDescriptiveBaseName(
  item: Pick<BulkCardFileItem, "fileName" | "pageCount" | "selectedCardType">,
  pageNumber: number,
  sideLabel: "front" | "back" | "combined",
  dpi?: number
): string {
  const filePart = sanitizeExportSegment(item.fileName, "document");
  const typePart = sanitizeExportSegment(
    item.selectedCardType || "card",
    "card"
  );
  const pagePart = item.pageCount > 1 ? `-p${pageNumber}` : "";
  const dpiPart = dpi ? `-${dpi}dpi` : "";
  return `${filePart}${pagePart}-${typePart}-${sideLabel}${dpiPart}`;
}

export function buildDocumentZipPdfBaseName(
  item: Pick<BulkCardFileItem, "fileName" | "selectedCardType">,
  sideMode: BulkExportSideMode,
  dpi?: number
): string {
  const filePart = sanitizeExportSegment(item.fileName, "document");
  const typePart = sanitizeExportSegment(
    item.selectedCardType || "card",
    "card"
  );
  const sideTag = sideMode === "front-only" ? "-front-only" : "";
  const dpiPart = dpi ? `-${dpi}dpi` : "";
  return `${filePart}-${typePart}${sideTag}${dpiPart}`;
}

/**
 * Verifies that an item's processed output matches its active settings and is not stale.
 */
export function assertFreshProcessedItem(
  item: BulkCardFileItem,
  effectiveSettings: BulkProcessingSettings
): void {
  if (!isBulkItemExportEligible(item)) {
    throw new Error(
      `"${item.fileName}" is not ready for export. Please ensure processing completed without pending changes.`
    );
  }
  if (
    item.appliedSettingsSnapshot &&
    !areBulkProcessingSettingsEqual(
      item.appliedSettingsSnapshot,
      effectiveSettings
    )
  ) {
    throw new Error(
      `"${item.fileName}" has unapplied settings changes. Please reprocess before exporting.`
    );
  }
}

/**
 * Normalizes a DocumentSideResult view for export so disabled enhancements or Before mode
 * never trigger accidental enhancement re-application inside Document Studio PDF builders.
 */
export function prepareSideResultForLatestExport(
  sideResult: DocumentSideResult,
  effectiveSettings: BulkProcessingSettings
): DocumentSideResult {
  const useEnhanced =
    effectiveSettings.enhancementEnabled &&
    isEnhancementActive(effectiveSettings.enhancements);

  if (!useEnhanced) {
    return {
      ...sideResult,
      rotation: 0,
      enhancements: { ...NEUTRAL_ENHANCEMENT },
      enhancedBlob: null,
      enhancedPreviewUrl: null,
      enhancedSettingsSnapshot: null,
      showBefore: false,
    };
  }

  return {
    ...sideResult,
    rotation: 0,
    enhancements: { ...effectiveSettings.enhancements },
    showBefore: false,
  };
}

/**
 * Resolves the exact latest processed image bytes and format for a single side.
 * Never returns stale previews or unprocessed source images.
 */
export async function resolveLatestSideImageAsset(
  sideResult: DocumentSideResult,
  effectiveSettings: BulkProcessingSettings
): Promise<{
  bytes: Uint8Array;
  blob: Blob;
  mimeType: "image/png" | "image/jpeg";
  extension: "png" | "jpg";
}> {
  if (!sideResult.isCropped || !sideResult.croppedBlob) {
    throw new Error("Cropped card output is unavailable.");
  }

  const useEnhanced =
    effectiveSettings.enhancementEnabled &&
    isEnhancementActive(effectiveSettings.enhancements);

  if (useEnhanced) {
    const isEnhancedCurrent =
      Boolean(sideResult.enhancedBlob) &&
      areEnhancementSettingsEqual(
        sideResult.enhancedSettingsSnapshot,
        effectiveSettings.enhancements
      );

    if (isEnhancedCurrent && sideResult.enhancedBlob) {
      const bytes = new Uint8Array(await sideResult.enhancedBlob.arrayBuffer());
      const mimeType =
        sideResult.enhancedBlob.type === "image/jpeg" ||
        effectiveSettings.outputFormat === "image/jpeg"
          ? "image/jpeg"
          : "image/png";
      return {
        bytes,
        blob: sideResult.enhancedBlob,
        mimeType,
        extension: mimeType === "image/jpeg" ? "jpg" : "png",
      };
    }

    const fallbackBytes = await resolveSideExportPngBytes({
      ...sideResult,
      enhancements: { ...effectiveSettings.enhancements },
    });
    if (!fallbackBytes) {
      throw new Error("Failed to resolve latest enhanced output bytes.");
    }
    const blob = new Blob([fallbackBytes.buffer as ArrayBuffer], {
      type: "image/png",
    });
    return {
      bytes: fallbackBytes,
      blob,
      mimeType: "image/png",
      extension: "png",
    };
  }

  const bytes = new Uint8Array(await sideResult.croppedBlob.arrayBuffer());
  const mimeType =
    sideResult.croppedBlob.type === "image/jpeg" ||
    effectiveSettings.outputFormat === "image/jpeg"
      ? "image/jpeg"
      : "image/png";

  return {
    bytes,
    blob: sideResult.croppedBlob,
    mimeType,
    extension: mimeType === "image/jpeg" ? "jpg" : "png",
  };
}

/**
 * Generates an individual print-ready single-side PDF (Front or Back) using
 * Document Studio's existing calculatePrintPaperLayout and generatePrintReadyPdf.
 */
export async function buildIndividualSidePdfBlob(params: {
  item: BulkCardFileItem;
  pageResult: BulkFilePageResult;
  side: DocumentSide;
  effectiveSettings: BulkProcessingSettings;
  fileName?: string;
}): Promise<{ blob: Blob; fileName: string }> {
  const { item, pageResult, side, effectiveSettings, fileName } = params;
  assertFreshProcessedItem(item, effectiveSettings);

  const rawSide = side === "front" ? pageResult.front : pageResult.back;
  if (!rawSide.isCropped || !rawSide.croppedBlob) {
    throw new Error(`${side === "front" ? "Front" : "Back"} side output is unavailable.`);
  }

  const cardOpt = getBulkCardTypeOption(item.selectedCardType);
  const docDef = cardOpt
    ? getDocumentTypeDefinition(cardOpt.docTypeId)
    : getDocumentTypeDefinition("custom");

  const preparedFront =
    side === "front"
      ? prepareSideResultForLatestExport(pageResult.front, effectiveSettings)
      : prepareSideResultForLatestExport(pageResult.front, {
          ...effectiveSettings,
          enhancementEnabled: false,
        });
  const preparedBack =
    side === "back"
      ? prepareSideResultForLatestExport(pageResult.back, effectiveSettings)
      : prepareSideResultForLatestExport(pageResult.back, {
          ...effectiveSettings,
          enhancementEnabled: false,
        });

  const layout = createDefaultPrintLayoutSettings();
  const mode = side === "front" ? "front-only" : "back-only";
  const paperLayout = calculatePrintPaperLayout({
    layout,
    mode,
    arrangement: "vertical",
    front: preparedFront,
    back: preparedBack,
    frontImageUrl:
      preparedFront.enhancedPreviewUrl || preparedFront.croppedPreviewUrl,
    backImageUrl:
      preparedBack.enhancedPreviewUrl || preparedBack.croppedPreviewUrl,
    isSingleSided: mode === "front-only",
  });

  const outFileName =
    fileName ||
    `${buildDescriptiveBaseName(
      item,
      pageResult.pageNumber,
      side,
      effectiveSettings.dpi
    )}.pdf`;

  const result = await generatePrintReadyPdf({
    paperLayout,
    front: preparedFront,
    back: preparedBack,
    isSingleSided: mode === "front-only",
    docDef: { id: docDef.id, name: cardOpt?.label || docDef.name },
    dpi: effectiveSettings.dpi,
    fileName: outFileName,
  });

  return { blob: result.blob, fileName: result.fileName };
}

/**
 * Generates a single-page combined Front + Back PDF for one processed document page
 * using Document Studio's existing calculatePrintPaperLayout and generatePrintReadyPdf.
 */
export async function buildIndividualCombinedPdfBlob(params: {
  item: BulkCardFileItem;
  pageResult: BulkFilePageResult;
  effectiveSettings: BulkProcessingSettings;
  fileName?: string;
}): Promise<{ blob: Blob; fileName: string }> {
  const { item, pageResult, effectiveSettings, fileName } = params;
  assertFreshProcessedItem(item, effectiveSettings);

  if (
    !pageResult.front.isCropped ||
    !pageResult.front.croppedBlob ||
    !pageResult.back.isCropped ||
    !pageResult.back.croppedBlob
  ) {
    throw new Error(
      "Both Front and Back cropped outputs are required for a combined PDF."
    );
  }

  const cardOpt = getBulkCardTypeOption(item.selectedCardType);
  const docDef = cardOpt
    ? getDocumentTypeDefinition(cardOpt.docTypeId)
    : getDocumentTypeDefinition("custom");

  const preparedFront = prepareSideResultForLatestExport(
    pageResult.front,
    effectiveSettings
  );
  const preparedBack = prepareSideResultForLatestExport(
    pageResult.back,
    effectiveSettings
  );

  const layout = createDefaultPrintLayoutSettings();
  const paperLayout = calculatePrintPaperLayout({
    layout,
    mode: "combined",
    arrangement: "vertical",
    front: preparedFront,
    back: preparedBack,
    frontImageUrl:
      preparedFront.enhancedPreviewUrl || preparedFront.croppedPreviewUrl,
    backImageUrl:
      preparedBack.enhancedPreviewUrl || preparedBack.croppedPreviewUrl,
    isSingleSided: false,
  });

  const outFileName =
    fileName ||
    `${buildDescriptiveBaseName(
      item,
      pageResult.pageNumber,
      "combined",
      effectiveSettings.dpi
    )}.pdf`;

  const result = await generatePrintReadyPdf({
    paperLayout,
    front: preparedFront,
    back: preparedBack,
    isSingleSided: false,
    docDef: { id: docDef.id, name: cardOpt?.label || docDef.name },
    dpi: effectiveSettings.dpi,
    fileName: outFileName,
  });

  return { blob: result.blob, fileName: result.fileName };
}

/**
 * Downloads the latest Front or Back image directly in the browser.
 */
export async function downloadIndividualSideImage(params: {
  item: BulkCardFileItem;
  pageResult: BulkFilePageResult;
  side: DocumentSide;
  effectiveSettings: BulkProcessingSettings;
}): Promise<string> {
  const { item, pageResult, side, effectiveSettings } = params;
  assertFreshProcessedItem(item, effectiveSettings);

  const rawSide = side === "front" ? pageResult.front : pageResult.back;
  const asset = await resolveLatestSideImageAsset(rawSide, effectiveSettings);
  const fileName = `${buildDescriptiveBaseName(
    item,
    pageResult.pageNumber,
    side,
    effectiveSettings.dpi
  )}.${asset.extension}`;

  downloadPngBlob(asset.blob, fileName);
  return fileName;
}

/**
 * Downloads an individual Front PDF or Back PDF directly in the browser.
 */
export async function downloadIndividualSidePdf(params: {
  item: BulkCardFileItem;
  pageResult: BulkFilePageResult;
  side: DocumentSide;
  effectiveSettings: BulkProcessingSettings;
}): Promise<string> {
  const { blob, fileName } = await buildIndividualSidePdfBlob(params);
  downloadPdfBlob(blob, fileName);
  return fileName;
}

/**
 * Downloads both Front & Back sides together as one PDF for an individual item/page.
 */
export async function downloadIndividualCombinedPdf(params: {
  item: BulkCardFileItem;
  pageResult: BulkFilePageResult;
  effectiveSettings: BulkProcessingSettings;
}): Promise<string> {
  const { blob, fileName } = await buildIndividualCombinedPdfBlob(params);
  downloadPdfBlob(blob, fileName);
  return fileName;
}

export interface BulkZipExportResult {
  blob: Blob;
  fileName: string;
  entryCount: number;
  exportedFilesCount: number;
  skippedEntries: BulkExportSkippedEntry[];
}

/**
 * Generates exactly ONE PDF document for an uploaded Bulk Card Crop item inside ZIP
 * export, using the shared Page Settings (`layoutSettings`) and Document Studio's
 * `calculatePrintPaperLayout` / `generatePrintReadyPdf` (including 4x6 fold-ready layout).
 */
export async function buildBulkDocumentZipPdfBlob(params: {
  item: BulkCardFileItem;
  sideMode: BulkExportSideMode;
  effectiveSettings: BulkProcessingSettings;
  layoutSettings: BulkA4PdfSettings;
}): Promise<{ blob: Blob; fileName: string } | null> {
  const { item, sideMode, effectiveSettings, layoutSettings } = params;
  assertFreshProcessedItem(item, effectiveSettings);

  const cardOpt = getBulkCardTypeOption(item.selectedCardType);
  const docDef = cardOpt
    ? getDocumentTypeDefinition(cardOpt.docTypeId)
    : getDocumentTypeDefinition("custom");

  const pageEntries: Array<{
    page: BulkFilePageResult;
    paperLayout: NonNullable<ReturnType<typeof calculateBulkIndividualPageLayout>>;
  }> = [];

  for (const page of item.pages) {
    const paperLayout = calculateBulkIndividualPageLayout({
      pageResult: page,
      sideMode,
      effectiveSettings,
      layoutSettings,
    });
    if (paperLayout && paperLayout.items.length > 0) {
      pageEntries.push({ page, paperLayout });
    }
  }

  if (pageEntries.length === 0) {
    return null;
  }

  const outFileName = `${buildDocumentZipPdfBaseName(
    item,
    sideMode,
    effectiveSettings.dpi
  )}.pdf`;

  // Single-page document: reuse Document Studio's generatePrintReadyPdf directly
  if (pageEntries.length === 1) {
    const { page, paperLayout } = pageEntries[0];
    const hasFrontInLayout = paperLayout.items.some((i) => i.side === "front");
    const hasBackInLayout = paperLayout.items.some((i) => i.side === "back");

    const preparedFront = hasFrontInLayout
      ? prepareSideResultForLatestExport(page.front, effectiveSettings)
      : prepareSideResultForLatestExport(page.front, {
          ...effectiveSettings,
          enhancementEnabled: false,
        });
    const preparedBack = hasBackInLayout
      ? prepareSideResultForLatestExport(page.back, effectiveSettings)
      : prepareSideResultForLatestExport(page.back, {
          ...effectiveSettings,
          enhancementEnabled: false,
        });

    const result = await generatePrintReadyPdf({
      paperLayout,
      front: preparedFront,
      back: preparedBack,
      isSingleSided: !(hasFrontInLayout && hasBackInLayout),
      docDef: { id: docDef.id, name: cardOpt?.label || docDef.name },
      dpi: effectiveSettings.dpi,
      fileName: outFileName,
    });

    return { blob: result.blob, fileName: result.fileName };
  }

  // Multi-page PDF document: compile all pages of this document into ONE PDF file
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(`${cardOpt?.label || docDef.name} — ${item.fileName}`);
  pdfDoc.setAuthor("Print Ready Designs (Privacy-First Client Engine)");
  pdfDoc.setCreator("Print Ready Designs Bulk Card Crop");
  pdfDoc.setProducer("pdf-lib Document Studio Multi-Page ZIP Composer");

  for (const { page, paperLayout } of pageEntries) {
    const { pageWidthPt, pageHeightPt } = getPaperDimensionsInPoints(
      paperLayout.paperWidthMm,
      paperLayout.paperHeightMm
    );
    const pdfPage = pdfDoc.addPage([pageWidthPt, pageHeightPt]);

    for (const placedItem of paperLayout.items) {
      if (!placedItem.isAvailable) continue;
      const rawSide = placedItem.side === "front" ? page.front : page.back;
      const asset = await resolveLatestSideImageAsset(rawSide, effectiveSettings);
      const isPng =
        asset.bytes.length >= 8 &&
        asset.bytes[0] === 0x89 &&
        asset.bytes[1] === 0x50 &&
        asset.bytes[2] === 0x4e &&
        asset.bytes[3] === 0x47;
      const embedded = isPng
        ? await pdfDoc.embedPng(asset.bytes)
        : await pdfDoc.embedJpg(asset.bytes);

      const targetW = (placedItem.widthMm / 25.4) * 72;
      const targetH = (placedItem.heightMm / 25.4) * 72;
      const targetX = (placedItem.xMm / 25.4) * 72;
      const targetY =
        ((paperLayout.paperHeightMm - placedItem.yMm - placedItem.heightMm) /
          25.4) *
        72;

      const fit = calculateProportionalCardFit(
        embedded.width,
        embedded.height,
        targetW,
        targetH,
        targetX,
        targetY
      );

      const rotatedPlacement = getRotatedPlacement(
        fit.x,
        fit.y,
        fit.width,
        fit.height,
        placedItem.rotation || 0
      );

      pdfPage.drawImage(embedded, rotatedPlacement);

      if (paperLayout.border?.enabled) {
        const bwPt = (paperLayout.border.thicknessMm / 25.4) * 72;
        const { r, g, b } = hexToRgb01(paperLayout.border.color);
        let borderDashArray: number[] | undefined = undefined;
        if (paperLayout.border.style === "dashed") {
          borderDashArray = [(2.5 / 25.4) * 72, (1.5 / 25.4) * 72];
        } else if (paperLayout.border.style === "dotted") {
          borderDashArray = [(0.6 / 25.4) * 72, (1.2 / 25.4) * 72];
        }

        pdfPage.drawRectangle({
          x: targetX + bwPt / 2,
          y: targetY + bwPt / 2,
          width: Math.max(0, targetW - bwPt),
          height: Math.max(0, targetH - bwPt),
          borderWidth: bwPt,
          borderColor: rgb(r, g, b),
          color: undefined,
          borderDashArray,
        });
      }
    }
  }

  const pdfBytes = await pdfDoc.save();
  return {
    blob: new Blob([pdfBytes as unknown as BlobPart], {
      type: "application/pdf",
    }),
    fileName: outFileName,
  };
}

/**
 * Packages all selected completed files into an organized browser-only ZIP archive:
 * - `Images/` for Front & Back PNG/JPEG outputs (preserving original upright orientation)
 * - `PDFs/` for exactly ONE print-ready PDF per processed document obeying shared Page Settings
 * Reuses src/lib/utils/zip.ts with zero server uploads and unique path deduplication.
 */
export async function generateBulkExportZip(params: {
  items: ReadonlyArray<BulkCardFileItem>;
  globalSettings: BulkProcessingSettings;
  sideMode: BulkExportSideMode;
  layoutSettings?: BulkA4PdfSettings;
  onProgress?: (percentage: number, message: string) => void;
}): Promise<BulkZipExportResult> {
  const {
    items,
    globalSettings,
    sideMode,
    layoutSettings = createDefaultBulkA4PdfSettings(),
    onProgress,
  } = params;

  const layoutValidation = validateBulkCombinedLayoutSettings(layoutSettings);
  if (layoutValidation.errors.length > 0) {
    throw new Error(layoutValidation.errors[0]);
  }

  const validation = validateBulkExportSelection(items, sideMode);
  if (!validation.canExport) {
    throw new Error(
      validation.disabledReason || "No eligible files available for ZIP export."
    );
  }

  const selectedItems = items.filter(
    (item) => isBulkItemExportEligible(item) && item.selectedForExport
  );
  const entries: ZipEntry[] = [];
  const skippedEntries: BulkExportSkippedEntry[] = [...validation.skippedEntries];
  const allocator = new UniqueExportNameAllocator();

  const totalSteps = Math.max(1, selectedItems.length);
  let completedSteps = 0;

  for (const item of selectedItems) {
    const effectiveSettings = getEffectiveFileSettings(item, globalSettings);

    onProgress?.(
      Math.round((completedSteps / totalSteps) * 90),
      `Packaging ${item.fileName}...`
    );

    // 1. Standalone Images (`Images/` folder — original upright orientation, untouched DPI & format)
    for (const page of item.pages) {
      const hasFront = Boolean(page.front.isCropped && page.front.croppedBlob);
      const hasBack =
        sideMode === "front-and-back" &&
        Boolean(page.back.isCropped && page.back.croppedBlob);

      if (!hasFront && !hasBack) {
        continue;
      }

      const stepLabel =
        item.pages.length > 1
          ? `${item.fileName} (Page ${page.pageNumber})`
          : item.fileName;

      if (hasFront) {
        try {
          const frontAsset = await resolveLatestSideImageAsset(
            page.front,
            effectiveSettings
          );
          const frontImgPath = allocator.allocate(
            "Images",
            buildDescriptiveBaseName(
              item,
              page.pageNumber,
              "front",
              effectiveSettings.dpi
            ),
            frontAsset.extension
          );
          entries.push({ name: frontImgPath, data: frontAsset.bytes });
        } catch (err) {
          skippedEntries.push({
            itemId: item.id,
            fileName: `${stepLabel} (Front Image)`,
            reason:
              err instanceof Error
                ? err.message
                : "Failed to package Front image.",
          });
        }
      }

      if (hasBack) {
        try {
          const backAsset = await resolveLatestSideImageAsset(
            page.back,
            effectiveSettings
          );
          const backImgPath = allocator.allocate(
            "Images",
            buildDescriptiveBaseName(
              item,
              page.pageNumber,
              "back",
              effectiveSettings.dpi
            ),
            backAsset.extension
          );
          entries.push({ name: backImgPath, data: backAsset.bytes });
        } catch (err) {
          skippedEntries.push({
            itemId: item.id,
            fileName: `${stepLabel} (Back Image)`,
            reason:
              err instanceof Error
                ? err.message
                : "Failed to package Back image.",
          });
        }
      }
    }

    // 2. Single PDF per Document (`PDFs/` folder — formatted via shared Page Settings + 4x6 fold-ready)
    try {
      const docPdf = await buildBulkDocumentZipPdfBlob({
        item,
        sideMode,
        effectiveSettings,
        layoutSettings,
      });
      if (docPdf) {
        const pdfPath = allocator.allocate(
          "PDFs",
          buildDocumentZipPdfBaseName(item, sideMode, effectiveSettings.dpi),
          "pdf"
        );
        entries.push({
          name: pdfPath,
          data: new Uint8Array(await docPdf.blob.arrayBuffer()),
        });
      }
    } catch (err) {
      skippedEntries.push({
        itemId: item.id,
        fileName: `${item.fileName} (PDF)`,
        reason:
          err instanceof Error
            ? err.message
            : "Failed to package document PDF.",
      });
    }

    completedSteps += 1;
    // Yield briefly to keep UI responsive on large batches
    await new Promise((resolve) => setTimeout(resolve, 0));
  }

  if (entries.length === 0) {
    throw new Error(
      "No valid output files could be packaged into the ZIP archive."
    );
  }

  onProgress?.(95, "Finalizing ZIP archive...");
  const zipBlob = createZipArchive(entries);
  const dateStamp = new Date().toISOString().slice(0, 10);
  const fileName = `bulk-card-crop-${dateStamp}.zip`;

  onProgress?.(100, "ZIP archive ready.");
  return {
    blob: zipBlob,
    fileName,
    entryCount: entries.length,
    exportedFilesCount: selectedItems.length,
    skippedEntries,
  };
}
