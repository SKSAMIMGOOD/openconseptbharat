/**
 * Bulk ID Card Maker — Client-Side Bulk Export Manager
 *
 * Implements 4 independent, browser-only export pipelines:
 * A. Print-Ready Multi-Card PDF (consumes exact Phase 7 BulkPrintLayoutResult)
 * B. Individual High-Resolution PNG Cards in ZIP
 * C. Individual PDF Cards in ZIP
 * D. Combined Individual Cards PDF
 *
 * Guarantees:
 * - Preserves individual field/text/photo/cropRect overrides
 * - Preserves Bengali, Hindi, and Unicode text via high-DPI raster rendering
 * - Exact physical PDF dimensions in PostScript points (72 pt/inch)
 * - Sequential/bounded rendering with immediate canvas cleanup & AbortSignal cancellation
 */

import { PDFDocument, degrees, rgb } from "pdf-lib";
import type { DesignAsset, DesignDocument } from "../../types/design-studio";
import type {
  BulkDataset,
  BulkExportLimits,
  BulkExportOptions,
  BulkExportProgress,
  BulkExportResult,
  BulkPrintConfig,
  BulkPrintLayoutResult,
  BulkPrintPlacement,
  BulkRecord,
  BulkRecordOverride,
  FieldBindingMap,
  PhotoAssetEntry,
  PhotoMatchAssignment,
} from "../../types/bulk-id-card";
import { mmToPixels, mmToPoints } from "../../constants/design-dimensions.ts";
import { getEffectiveRecord, materializeCardDocument } from "./binding-engine.ts";
import { buildBulkRenderCacheKey } from "./bulk-sheet-renderer.ts";
import { renderBulkCardPageToCanvas } from "./bulk-card-renderer.ts";
import { createZipArchive, type ZipEntry } from "../utils/zip.ts";
import { releaseCanvasBuffer } from "../utils/memory.ts";

export const DEFAULT_BULK_EXPORT_LIMITS: BulkExportLimits = {
  maxRecordsPerExport: 1000,
  maxTotalRenderedPages: 2000,
  maxEstimatedZipBytes: 400 * 1024 * 1024, // 400 MB
  maxCanvasDimensionPx: 16384,
};

const RESERVED_WINDOWS_NAMES = new Set([
  "con",
  "prn",
  "aux",
  "nul",
  "com1",
  "com2",
  "com3",
  "com4",
  "com5",
  "com6",
  "com7",
  "com8",
  "com9",
  "lpt1",
  "lpt2",
  "lpt3",
  "lpt4",
  "lpt5",
  "lpt6",
  "lpt7",
  "lpt8",
  "lpt9",
]);

/**
 * Sanitizes a filename or folder segment while preserving Unicode letters/digits.
 * Strips path traversal, invalid OS characters, and reserved filesystem names.
 */
export function sanitizeBulkFilenameSegment(
  raw: string,
  fallback: string = "card",
  maxLen: number = 64
): string {
  const withoutTraversal = (raw || "")
    .replace(/\.\./g, "")
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, " ")
    .trim()
    .replace(/\s+/g, "_")
    .replace(/^[_.\-]+|[_.\-]+$/g, "");

  let safe = withoutTraversal.slice(0, maxLen).replace(/^[_.\-]+|[_.\-]+$/g, "");
  if (!safe || RESERVED_WINDOWS_NAMES.has(safe.toLowerCase())) {
    safe = fallback;
  }
  return safe;
}

/**
 * Deterministic collision-free filename allocator for ZIP archives.
 */
export class BulkExportNameAllocator {
  private used = new Set<string>();

  allocate(folder: string, baseName: string, extension: string): string {
    const cleanExt = extension.replace(/^\.+/, "").toLowerCase();
    const cleanFolder = folder
      ? `${sanitizeBulkFilenameSegment(folder, "record", 48)}/`
      : "";
    const safeBase = sanitizeBulkFilenameSegment(baseName, "card", 64);

    let candidate = `${cleanFolder}${safeBase}.${cleanExt}`;
    let counter = 2;
    while (this.used.has(candidate.toLowerCase())) {
      candidate = `${cleanFolder}${safeBase}_${counter}.${cleanExt}`;
      counter += 1;
    }
    this.used.add(candidate.toLowerCase());
    return candidate;
  }
}

export function buildRecordBaseFilename(
  record: BulkRecord,
  override: BulkRecordOverride | undefined,
  seqIndex: number,
  totalCount: number,
  options: BulkExportOptions
): string {
  const padWidth = Math.max(3, String(totalCount).length);
  const seq = String(seqIndex + 1).padStart(padWidth, "0");
  const eff = getEffectiveRecord(record, override);

  if (options.filenamePattern === "sequential") {
    return `${seq}_Card`;
  }
  if (options.filenamePattern === "custom-prefix-sequential") {
    const prefix = sanitizeBulkFilenameSegment(options.customPrefix || "IDCard", "IDCard", 24);
    return `${prefix}_${seq}`;
  }
  if (options.filenamePattern === "column" && options.primaryNameColumnId) {
    const val = (eff.cells[options.primaryNameColumnId] || "").trim();
    return val ? sanitizeBulkFilenameSegment(val, `${seq}_Card`) : `${seq}_Card`;
  }
  if (options.filenamePattern === "id-and-name") {
    const idVal = options.primaryNameColumnId
      ? (eff.cells[options.primaryNameColumnId] || "").trim()
      : "";
    const nameVal = options.secondaryNameColumnId
      ? (eff.cells[options.secondaryNameColumnId] || "").trim()
      : "";
    const parts = [idVal, nameVal].filter(Boolean).map((p) => sanitizeBulkFilenameSegment(p, "card", 32));
    return parts.length > 0 ? parts.join("_") : `${seq}_Card`;
  }
  return `${seq}_Card`;
}

export interface BulkExportValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  cardPixelWidth: number;
  cardPixelHeight: number;
  expectedFileCount: number;
  expectedPageCount: number;
  estimatedOutputBytes: number;
}

/**
 * Validates export configuration, physical DPI limits, and estimated memory usage.
 */
export function validateBulkExportRequest(
  masterDoc: DesignDocument,
  options: BulkExportOptions,
  layout?: BulkPrintLayoutResult,
  limits: BulkExportLimits = DEFAULT_BULK_EXPORT_LIMITS
): BulkExportValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!masterDoc || masterDoc.pages.length === 0) {
    errors.push("Master design has no pages.");
  }

  if (options.recordIds.length === 0) {
    errors.push("Select at least one eligible record to export.");
  }

  if (options.recordIds.length > limits.maxRecordsPerExport) {
    errors.push(
      `Selected batch (${options.recordIds.length.toLocaleString()} records) exceeds the ${limits.maxRecordsPerExport.toLocaleString()} record per-export limit. Export a smaller range or batch.`
    );
  }

  const hasBackPage = masterDoc.pages.length > 1;
  if ((options.sides === "back-only" || options.sides === "both") && !hasBackPage && options.mode !== "print-ready-pdf") {
    errors.push("Back-side export is unavailable because this template has only 1 page.");
  }

  const isLandscape = masterDoc.orientation === "landscape";
  const physW = isLandscape
    ? Math.max(masterDoc.dimensions.widthMm, masterDoc.dimensions.heightMm)
    : Math.min(masterDoc.dimensions.widthMm, masterDoc.dimensions.heightMm);
  const physH = isLandscape
    ? Math.min(masterDoc.dimensions.widthMm, masterDoc.dimensions.heightMm)
    : Math.max(masterDoc.dimensions.widthMm, masterDoc.dimensions.heightMm);

  const cardPixelWidth = mmToPixels(physW, options.dpi);
  const cardPixelHeight = mmToPixels(physH, options.dpi);

  if (
    cardPixelWidth > limits.maxCanvasDimensionPx ||
    cardPixelHeight > limits.maxCanvasDimensionPx
  ) {
    errors.push(
      `Card pixel dimensions (${cardPixelWidth}×${cardPixelHeight}) at ${options.dpi} DPI exceed browser canvas limits.`
    );
  }

  let expectedFileCount = 1;
  let expectedPageCount = 0;

  if (options.mode === "print-ready-pdf") {
    if (!layout || layout.errors.length > 0 || layout.sheets.length === 0) {
      errors.push("Print layout is invalid or empty. Resolve print layout errors first.");
    } else {
      expectedPageCount = layout.totalPrintablePages;
    }
  } else {
    const sidesPerRecord = options.sides === "both" && hasBackPage ? 2 : 1;
    expectedPageCount = options.recordIds.length * sidesPerRecord;
    if (options.mode === "individual-png-zip") {
      expectedFileCount = expectedPageCount;
    } else if (options.mode === "individual-pdf-zip") {
      expectedFileCount = options.recordIds.length;
    }
  }

  if (expectedPageCount > limits.maxTotalRenderedPages) {
    errors.push(
      `Total rendered pages (${expectedPageCount.toLocaleString()}) exceeds the ${limits.maxTotalRenderedPages.toLocaleString()} page browser limit. Export in smaller batches or select a single side.`
    );
  }

  // Rough PNG/PDF size estimate (~0.35 bytes/pixel for ID card PNGs)
  const estPerCardBytes = Math.round(cardPixelWidth * cardPixelHeight * 0.35);
  const estimatedOutputBytes = expectedPageCount * estPerCardBytes;

  if (estimatedOutputBytes > limits.maxEstimatedZipBytes) {
    errors.push(
      `Estimated output size (~${Math.round(estimatedOutputBytes / (1024 * 1024))} MB) exceeds the ${Math.round(limits.maxEstimatedZipBytes / (1024 * 1024))} MB browser memory limit. Lower DPI to 150/300 or export in smaller batches.`
    );
  } else if (options.dpi === 600 && options.recordIds.length > 100) {
    warnings.push(
      "600 DPI export for >100 cards may take longer and use significant browser RAM."
    );
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    cardPixelWidth,
    cardPixelHeight,
    expectedFileCount,
    expectedPageCount,
    estimatedOutputBytes,
  };
}

function yieldToMainThread(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

async function canvasToPngBytes(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Failed to encode PNG."))),
      "image/png"
    );
  });
  const buf = await blob.arrayBuffer();
  return new Uint8Array(buf);
}

function hexToPdfRgb01(hex: string) {
  let clean = (hex || "#94a3b8").replace("#", "").trim();
  if (clean.length === 3) clean = clean.split("").map((c) => c + c).join("");
  const num = parseInt(clean, 16);
  if (Number.isNaN(num)) return rgb(0.58, 0.64, 0.72);
  return rgb(((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255);
}

function drawBulkPdfCutGuides(
  pdfPage: ReturnType<PDFDocument["addPage"]>,
  placement: BulkPrintPlacement,
  paperHeightPt: number,
  cutGuides: BulkPrintConfig["cutGuides"]
) {
  if (!cutGuides.enabled || cutGuides.style === "none") return;

  const pdfX = placement.xPt;
  const pdfY = paperHeightPt - placement.yPt - placement.heightPt;
  const w = placement.widthPt;
  const h = placement.heightPt;
  const color = hexToPdfRgb01(cutGuides.color);
  const thickness = cutGuides.widthPt || 0.75;
  const markLen = 4;

  if (cutGuides.style === "corners") {
    const lines: Array<[[number, number], [number, number]]> = [
      [[pdfX - markLen, pdfY + h], [pdfX, pdfY + h]],
      [[pdfX, pdfY + h], [pdfX, pdfY + h + markLen]],
      [[pdfX + w, pdfY + h + markLen], [pdfX + w, pdfY + h]],
      [[pdfX + w, pdfY + h], [pdfX + w + markLen, pdfY + h]],
      [[pdfX - markLen, pdfY], [pdfX, pdfY]],
      [[pdfX, pdfY], [pdfX, pdfY - markLen]],
      [[pdfX + w, pdfY - markLen], [pdfX + w, pdfY]],
      [[pdfX + w, pdfY], [pdfX + w + markLen, pdfY]],
    ];
    for (const [start, end] of lines) {
      pdfPage.drawLine({
        start: { x: start[0], y: start[1] },
        end: { x: end[0], y: end[1] },
        color,
        thickness,
      });
    }
  } else if (cutGuides.style === "border" || cutGuides.style === "full-lines") {
    pdfPage.drawRectangle({
      x: pdfX,
      y: pdfY,
      width: w,
      height: h,
      borderColor: color,
      borderWidth: thickness,
    });
  }
}

export interface BulkExportExecutionInput {
  masterDoc: DesignDocument;
  dataset: BulkDataset;
  bindings: FieldBindingMap;
  photos: Record<string, PhotoAssetEntry>;
  photoAssignments: Record<string, PhotoMatchAssignment>;
  recordOverrides: Record<string, BulkRecordOverride>;
  options: BulkExportOptions;
  layout?: BulkPrintLayoutResult;
  printConfig?: BulkPrintConfig;
  signal?: AbortSignal;
  onProgress?: (progress: BulkExportProgress) => void;
}

/**
 * Executes the selected bulk export mode client-side and returns the final Blob + metadata.
 */
export async function executeBulkExport(
  input: BulkExportExecutionInput
): Promise<BulkExportResult> {
  const {
    masterDoc,
    dataset,
    bindings,
    photos,
    photoAssignments,
    recordOverrides,
    options,
    layout,
    printConfig,
    signal,
    onProgress,
  } = input;

  const checkAbort = () => {
    if (signal?.aborted) {
      throw new Error("Export cancelled by user.");
    }
  };

  onProgress?.({
    stage: "preparing",
    completedCount: 0,
    totalCount: options.recordIds.length,
    percent: 0,
    message: "Validating export configuration...",
  });

  const validation = validateBulkExportRequest(masterDoc, options, layout);
  if (!validation.valid) {
    throw new Error(validation.errors[0] || "Invalid export configuration.");
  }

  checkAbort();

  const recordMap = new Map<string, BulkRecord>(
    dataset.records.map((r) => [r.id, r])
  );
  const bindingsSignature = JSON.stringify(bindings);
  const safeBaseArchive = sanitizeBulkFilenameSegment(
    options.archiveBaseName || masterDoc.metadata.title || "bulk-id-cards",
    "bulk-id-cards",
    48
  );

  // Exact card physical dimensions in points
  const isDocLandscape = masterDoc.orientation === "landscape";
  const cardPhysW = isDocLandscape
    ? Math.max(masterDoc.dimensions.widthMm, masterDoc.dimensions.heightMm)
    : Math.min(masterDoc.dimensions.widthMm, masterDoc.dimensions.heightMm);
  const cardPhysH = isDocLandscape
    ? Math.min(masterDoc.dimensions.widthMm, masterDoc.dimensions.heightMm)
    : Math.max(masterDoc.dimensions.widthMm, masterDoc.dimensions.heightMm);
  const cardWidthPt = mmToPoints(cardPhysW);
  const cardHeightPt = mmToPoints(cardPhysH);

  // Helper to materialize & render a single record's page to PNG bytes
  const renderRecordPagePng = async (
    record: BulkRecord,
    pageId: string
  ): Promise<Uint8Array> => {
    const override = recordOverrides[record.id];
    const effectivePhotoId =
      override?.photoAssetIdOverride !== undefined
        ? override.photoAssetIdOverride
        : photoAssignments[record.id]?.photoAssetId;
    const photoEntry = effectivePhotoId ? photos[effectivePhotoId] : undefined;

    const resolvedAssets: Record<string, DesignAsset> = {};
    if (photoEntry) {
      resolvedAssets[photoEntry.id] = {
        id: photoEntry.id,
        name: photoEntry.fileName,
        type: "image",
        mimeType: photoEntry.mimeType,
        url: photoEntry.objectUrl,
        width: photoEntry.width,
        height: photoEntry.height,
        sizeBytes: photoEntry.sizeBytes,
      };
    }

    const personalizedDoc = materializeCardDocument(
      masterDoc,
      record,
      bindings,
      override,
      resolvedAssets,
      photoEntry?.id || null
    );
    const targetPage =
      personalizedDoc.pages.find((p) => p.id === pageId) || personalizedDoc.pages[0];

    const canvas = await renderBulkCardPageToCanvas(
      personalizedDoc,
      targetPage,
      options.dpi
    );
    try {
      return await canvasToPngBytes(canvas);
    } finally {
      releaseCanvasBuffer(canvas);
    }
  };

  // ============================================================================
  // MODE A: Print-Ready Multi-Card PDF
  // ============================================================================
  if (options.mode === "print-ready-pdf" && layout && printConfig) {
    const pdfDoc = await PDFDocument.create();
    const totalPlacements = layout.sheets.reduce(
      (acc, s) => acc + s.placements.length,
      0
    );
    let renderedCount = 0;

    // Bounded cache of embedded PDFImages by record-specific key (max 40)
    const embeddedCache = new Map<string, Awaited<ReturnType<PDFDocument["embedPng"]>>>();

    for (let sIdx = 0; sIdx < layout.sheets.length; sIdx++) {
      checkAbort();
      const sheet = layout.sheets[sIdx];
      const pdfPage = pdfDoc.addPage([layout.paperWidthPt, layout.paperHeightPt]);
      pdfPage.drawRectangle({
        x: 0,
        y: 0,
        width: layout.paperWidthPt,
        height: layout.paperHeightPt,
        color: rgb(1, 1, 1),
      });

      for (const placement of sheet.placements) {
        checkAbort();
        const record = recordMap.get(placement.recordId);
        if (!record) continue;

        const override = recordOverrides[record.id];
        const effectivePhotoId =
          override?.photoAssetIdOverride !== undefined
            ? override.photoAssetIdOverride
            : photoAssignments[record.id]?.photoAssetId;
        const photoEntry = effectivePhotoId ? photos[effectivePhotoId] : undefined;

        const cacheKey = buildBulkRenderCacheKey({
          recordId: record.id,
          designPageId: placement.designPageId,
          masterUpdatedAt: masterDoc.metadata.updatedAt,
          bindingsSignature,
          override,
          effectivePhotoId,
          photoSizeBytes: photoEntry?.sizeBytes,
          dpi: options.dpi,
        });

        let embImg = embeddedCache.get(cacheKey);
        if (!embImg) {
          const pngBytes = await renderRecordPagePng(record, placement.designPageId);
          embImg = await pdfDoc.embedPng(pngBytes);
          if (embeddedCache.size >= 40) {
            const firstKey = embeddedCache.keys().next().value;
            if (firstKey !== undefined) embeddedCache.delete(firstKey);
          }
          embeddedCache.set(cacheKey, embImg);
        }

        const pdfX = placement.xPt;
        const pdfY = layout.paperHeightPt - placement.yPt - placement.heightPt;

        if (placement.isRotated) {
          pdfPage.drawImage(embImg, {
            x: pdfX + placement.widthPt,
            y: pdfY,
            width: placement.heightPt,
            height: placement.widthPt,
            rotate: degrees(90),
          });
        } else {
          pdfPage.drawImage(embImg, {
            x: pdfX,
            y: pdfY,
            width: placement.widthPt,
            height: placement.heightPt,
          });
        }

        drawBulkPdfCutGuides(
          pdfPage,
          placement,
          layout.paperHeightPt,
          printConfig.cutGuides
        );

        renderedCount++;
        onProgress?.({
          stage: "generating-pdfs",
          completedCount: renderedCount,
          totalCount: totalPlacements,
          percent: Math.min(95, Math.round((renderedCount / Math.max(1, totalPlacements)) * 95)),
          message: `Compiling print sheet ${sIdx + 1} of ${layout.sheets.length}...`,
        });

        if (renderedCount % 4 === 0) await yieldToMainThread();
      }
    }

    checkAbort();
    const pdfBytes = await pdfDoc.save();
    const blob = new Blob([pdfBytes.buffer as ArrayBuffer], { type: "application/pdf" });

    onProgress?.({
      stage: "done",
      completedCount: totalPlacements,
      totalCount: totalPlacements,
      percent: 100,
      message: "Print-ready PDF ready.",
    });

    return {
      blob,
      fileName: `${safeBaseArchive}_print_sheet.pdf`,
      mimeType: "application/pdf",
      fileCount: 1,
      pageCount: layout.sheets.length,
      sizeBytes: blob.size,
      warnings: validation.warnings,
    };
  }

  // Resolve target pages per record for Modes B, C, D
  const frontPage = masterDoc.pages[0];
  const backPage = masterDoc.pages[1];
  const targetPages =
    options.sides === "front-only"
      ? [frontPage]
      : options.sides === "back-only" && backPage
        ? [backPage]
        : backPage
          ? [frontPage, backPage]
          : [frontPage];

  const totalRecords = options.recordIds.length;

  // ============================================================================
  // MODE B: Individual High-Resolution PNG Cards in ZIP
  // ============================================================================
  if (options.mode === "individual-png-zip") {
    const allocator = new BulkExportNameAllocator();
    const zipEntries: ZipEntry[] = [];

    for (let i = 0; i < totalRecords; i++) {
      checkAbort();
      const rec = recordMap.get(options.recordIds[i]);
      if (!rec) continue;

      const baseName = buildRecordBaseFilename(
        rec,
        recordOverrides[rec.id],
        i,
        totalRecords,
        options
      );

      for (let pIdx = 0; pIdx < targetPages.length; pIdx++) {
        checkAbort();
        const page = targetPages[pIdx];
        const sideLabel =
          targetPages.length === 1 && options.sides !== "back-only"
            ? "Front"
            : options.sides === "back-only" || pIdx === 1
              ? "Back"
              : "Front";

        const pngBytes = await renderRecordPagePng(rec, page.id);
        const entryPath =
          options.folderMode === "per-record-folder"
            ? allocator.allocate(baseName, sideLabel, "png")
            : allocator.allocate("", `${baseName}_${sideLabel}`, "png");

        zipEntries.push({ name: entryPath, data: pngBytes });
      }

      onProgress?.({
        stage: "rendering-cards",
        completedCount: i + 1,
        totalCount: totalRecords,
        percent: Math.min(92, Math.round(((i + 1) / totalRecords) * 92)),
        message: `Rendering PNG card ${i + 1} of ${totalRecords}...`,
      });
      if ((i + 1) % 3 === 0) await yieldToMainThread();
    }

    checkAbort();
    onProgress?.({
      stage: "packaging-zip",
      completedCount: totalRecords,
      totalCount: totalRecords,
      percent: 96,
      message: "Packaging PNG cards into ZIP archive...",
    });

    const zipBlob = createZipArchive(zipEntries);
    onProgress?.({
      stage: "done",
      completedCount: totalRecords,
      totalCount: totalRecords,
      percent: 100,
      message: "PNG ZIP archive ready.",
    });

    return {
      blob: zipBlob,
      fileName: `${safeBaseArchive}_png_cards.zip`,
      mimeType: "application/zip",
      fileCount: zipEntries.length,
      pageCount: zipEntries.length,
      sizeBytes: zipBlob.size,
      warnings: validation.warnings,
    };
  }

  // ============================================================================
  // MODE C: Individual PDF Cards in ZIP
  // ============================================================================
  if (options.mode === "individual-pdf-zip") {
    const allocator = new BulkExportNameAllocator();
    const zipEntries: ZipEntry[] = [];

    for (let i = 0; i < totalRecords; i++) {
      checkAbort();
      const rec = recordMap.get(options.recordIds[i]);
      if (!rec) continue;

      const baseName = buildRecordBaseFilename(
        rec,
        recordOverrides[rec.id],
        i,
        totalRecords,
        options
      );

      const singlePdf = await PDFDocument.create();
      for (const page of targetPages) {
        checkAbort();
        const pngBytes = await renderRecordPagePng(rec, page.id);
        const embImg = await singlePdf.embedPng(pngBytes);
        const pdfPage = singlePdf.addPage([cardWidthPt, cardHeightPt]);
        pdfPage.drawImage(embImg, {
          x: 0,
          y: 0,
          width: cardWidthPt,
          height: cardHeightPt,
        });
      }

      const pdfBytes = await singlePdf.save();
      const entryPath =
        options.folderMode === "per-record-folder"
          ? allocator.allocate(baseName, baseName, "pdf")
          : allocator.allocate("", baseName, "pdf");

      zipEntries.push({ name: entryPath, data: pdfBytes });

      onProgress?.({
        stage: "generating-pdfs",
        completedCount: i + 1,
        totalCount: totalRecords,
        percent: Math.min(92, Math.round(((i + 1) / totalRecords) * 92)),
        message: `Creating PDF card ${i + 1} of ${totalRecords}...`,
      });
      if ((i + 1) % 3 === 0) await yieldToMainThread();
    }

    checkAbort();
    onProgress?.({
      stage: "packaging-zip",
      completedCount: totalRecords,
      totalCount: totalRecords,
      percent: 96,
      message: "Packaging PDF cards into ZIP archive...",
    });

    const zipBlob = createZipArchive(zipEntries);
    onProgress?.({
      stage: "done",
      completedCount: totalRecords,
      totalCount: totalRecords,
      percent: 100,
      message: "PDF ZIP archive ready.",
    });

    return {
      blob: zipBlob,
      fileName: `${safeBaseArchive}_pdf_cards.zip`,
      mimeType: "application/zip",
      fileCount: zipEntries.length,
      pageCount: zipEntries.length * targetPages.length,
      sizeBytes: zipBlob.size,
      warnings: validation.warnings,
    };
  }

  // ============================================================================
  // MODE D: Combined Individual Cards PDF
  // ============================================================================
  const combinedPdf = await PDFDocument.create();
  for (let i = 0; i < totalRecords; i++) {
    checkAbort();
    const rec = recordMap.get(options.recordIds[i]);
    if (!rec) continue;

    for (const page of targetPages) {
      checkAbort();
      const pngBytes = await renderRecordPagePng(rec, page.id);
      const embImg = await combinedPdf.embedPng(pngBytes);
      const pdfPage = combinedPdf.addPage([cardWidthPt, cardHeightPt]);
      pdfPage.drawImage(embImg, {
        x: 0,
        y: 0,
        width: cardWidthPt,
        height: cardHeightPt,
      });
    }

    onProgress?.({
      stage: "generating-pdfs",
      completedCount: i + 1,
      totalCount: totalRecords,
      percent: Math.min(95, Math.round(((i + 1) / totalRecords) * 95)),
      message: `Adding card ${i + 1} of ${totalRecords} to combined PDF...`,
    });
    if ((i + 1) % 3 === 0) await yieldToMainThread();
  }

  checkAbort();
  const combinedBytes = await combinedPdf.save();
  const combinedBlob = new Blob([combinedBytes.buffer as ArrayBuffer], {
    type: "application/pdf",
  });

  onProgress?.({
    stage: "done",
    completedCount: totalRecords,
    totalCount: totalRecords,
    percent: 100,
    message: "Combined PDF ready.",
  });

  return {
    blob: combinedBlob,
    fileName: `${safeBaseArchive}_combined_cards.pdf`,
    mimeType: "application/pdf",
    fileCount: 1,
    pageCount: totalRecords * targetPages.length,
    sizeBytes: combinedBlob.size,
    warnings: validation.warnings,
  };
}

/**
 * Initiates a safe client-side browser download and defers ObjectURL revocation.
 */
export function triggerBulkBlobDownload(blob: Blob, fileName: string): void {
  if (typeof window === "undefined") return;
  const url = URL.createObjectURL(blob);
  const a = window.document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.style.display = "none";
  window.document.body.appendChild(a);
  a.click();
  window.document.body.removeChild(a);
  setTimeout(() => {
    try {
      URL.revokeObjectURL(url);
    } catch {
      // Ignore cleanup errors
    }
  }, 60000);
}
