/**
 * Design Studio — Manual Print Collection Sheet Preview & PDF Compiler
 *
 * Renders individual ManualPrintItems onto print sheets and compiles
 * multi-card, multi-sheet, duplex-aligned print-ready PDFs using:
 * - `renderPageToCanvas` from `raster-adapter.ts`
 * - `drawCanvasCutGuides` from `sheet-compiler.ts`
 * - `BulkCardCanvasCache` LRU cache with item+revision-specific cache keys
 * - `pdf-lib` for exact physical-dimension PDF output
 */

import { PDFDocument, rgb, degrees } from "pdf-lib";
import type {
  ManualCollectionLayoutResult,
  ManualCollectionPlacement,
  ManualCollectionPrintConfig,
  ManualCollectionSheet,
  ManualPrintItem,
  PlacedCardPosition,
} from "../../../types/design-print-sheet.ts";
import { mmToPixels } from "../../../constants/design-dimensions.ts";
import { renderPageToCanvas } from "../export/raster-adapter.ts";
import { hexToPdfRgb } from "../export/color-utils.ts";
import { drawCanvasCutGuides } from "./sheet-compiler.ts";
import { BulkCardCanvasCache } from "../../bulk-id-card/bulk-sheet-renderer.ts";
import {
  BulkExportNameAllocator,
  sanitizeBulkFilenameSegment,
} from "../../bulk-id-card/bulk-export-manager.ts";
import { createZipArchive, type ZipEntry } from "../../utils/zip.ts";
import { releaseCanvasBuffer } from "../../utils/memory.ts";

/**
 * Generates a deterministic cache key that uniquely identifies a manual
 * collection card render. Never keys by DesignPage ID alone.
 */
export function buildManualRenderCacheKey(params: {
  itemId: string;
  designPageId: string;
  revision: number;
  updatedAt: string;
  dpi: number;
}): string {
  return JSON.stringify([
    params.itemId,
    params.designPageId,
    params.revision,
    params.updatedAt,
    params.dpi,
  ]);
}

function toPlacedCardPosition(
  p: ManualCollectionPlacement
): PlacedCardPosition {
  return {
    row: p.row,
    col: p.col,
    sheetIndex: p.sheetIndex,
    xMm: p.xMm,
    yMm: p.yMm,
    widthMm: p.widthMm,
    heightMm: p.heightMm,
    xPt: p.xPt,
    yPt: p.yPt,
    widthPt: p.widthPt,
    heightPt: p.heightPt,
    isRotated: p.isRotated,
    designPageId: p.designPageId,
  };
}

/**
 * Renders a lightweight thumbnail Data URL for a ManualPrintItem's front page.
 */
export async function renderManualItemThumbnail(
  item: ManualPrintItem,
  dpi: number = 72
): Promise<string | null> {
  if (typeof window === "undefined") return null;
  const page =
    item.document.pages.find((p) => p.id === item.frontPageId) ||
    item.document.pages[0];
  if (!page) return null;

  const canvas = await renderPageToCanvas(item.document, page, dpi);
  try {
    return canvas.toDataURL("image/png");
  } finally {
    releaseCanvasBuffer(canvas);
  }
}

/**
 * Renders a single ManualCollectionSheet to an HTMLCanvasElement for live preview.
 * Optionally draws subtle dashed "Available Slot" indicators (preview-only).
 */
export async function renderManualSheetToCanvas(params: {
  items: ManualPrintItem[];
  layout: ManualCollectionLayoutResult;
  sheet: ManualCollectionSheet;
  config: ManualCollectionPrintConfig;
  dpi?: number;
  cache?: BulkCardCanvasCache;
  showAvailableSlots?: boolean;
  signal?: AbortSignal;
}): Promise<HTMLCanvasElement> {
  const {
    items,
    layout,
    sheet,
    config,
    dpi = 120,
    cache,
    showAvailableSlots = true,
    signal,
  } = params;

  const scale = dpi / 72;
  const widthPx = mmToPixels(layout.paperWidthMm, dpi);
  const heightPx = mmToPixels(layout.paperHeightMm, dpi);

  const canvas = window.document.createElement("canvas");
  canvas.width = widthPx;
  canvas.height = heightPx;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Unable to obtain 2D canvas context for sheet preview.");
  }

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, widthPx, heightPx);

  const itemMap = new Map(items.map((i) => [i.id, i]));
  const localCache = cache ? null : new BulkCardCanvasCache(32);
  const activeCache = cache || localCache!;

  try {
    for (const placement of sheet.placements) {
      if (signal?.aborted) {
        throw new Error("Render aborted");
      }

      const item = itemMap.get(placement.itemId);
      if (!item) continue;

      const cacheKey = buildManualRenderCacheKey({
        itemId: item.id,
        designPageId: placement.designPageId,
        revision: item.revision,
        updatedAt: item.updatedAt,
        dpi,
      });

      let cardCanvas = activeCache.get(cacheKey);
      if (!cardCanvas) {
        const page =
          item.document.pages.find((p) => p.id === placement.designPageId) ||
          item.document.pages[0];
        if (!page) continue;

        cardCanvas = await renderPageToCanvas(item.document, page, dpi);
        if (signal?.aborted) {
          releaseCanvasBuffer(cardCanvas);
          throw new Error("Render aborted");
        }
        activeCache.set(cacheKey, cardCanvas);
      }

      const x = placement.xPt * scale;
      const y = placement.yPt * scale;
      const w = placement.widthPt * scale;
      const h = placement.heightPt * scale;

      ctx.save();
      if (placement.isRotated) {
        ctx.translate(x + w / 2, y + h / 2);
        ctx.rotate((90 * Math.PI) / 180);
        ctx.drawImage(cardCanvas, -h / 2, -w / 2, h, w);
      } else {
        ctx.drawImage(cardCanvas, x, y, w, h);
      }
      ctx.restore();

      drawCanvasCutGuides(
        ctx,
        toPlacedCardPosition(placement),
        scale,
        config.cutGuides
      );
    }

    // Preview-only available slot indicators (never included in exported PDFs)
    if (showAvailableSlots && sheet.emptySlots.length > 0 && !sheet.isBackSide) {
      ctx.save();
      ctx.setLineDash([4 * scale, 3 * scale]);
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = Math.max(1, 0.75 * scale);
      ctx.fillStyle = "rgba(241, 245, 249, 0.5)";

      for (const slot of sheet.emptySlots) {
        const sx = slot.xPt * scale;
        const sy = slot.yPt * scale;
        const sw = slot.widthPt * scale;
        const sh = slot.heightPt * scale;
        ctx.fillRect(sx, sy, sw, sh);
        ctx.strokeRect(sx, sy, sw, sh);
      }
      ctx.restore();
    }
  } finally {
    if (localCache) {
      localCache.clear();
    }
  }

  return canvas;
}

async function canvasToPngBytes(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => {
      if (b) resolve(b);
      else reject(new Error("Failed to encode canvas to PNG."));
    }, "image/png");
  });
  const buf = await blob.arrayBuffer();
  return new Uint8Array(buf);
}

function drawPdfCutGuides(
  pdfPage: ReturnType<PDFDocument["addPage"]>,
  placement: ManualCollectionPlacement,
  paperHeightPt: number,
  config: ManualCollectionPrintConfig["cutGuides"]
): void {
  if (!config.enabled || config.style === "none") return;

  const x = placement.xPt;
  const pdfYBottom = paperHeightPt - placement.yPt - placement.heightPt;
  const w = placement.widthPt;
  const h = placement.heightPt;
  const markLen = 4;
  const thickness = config.widthPt || 0.75;
  const color = hexToPdfRgb(config.color || "#94a3b8");

  if (config.style === "corners") {
    // Top-left
    pdfPage.drawLine({ start: { x: x - markLen, y: pdfYBottom + h }, end: { x, y: pdfYBottom + h }, thickness, color });
    pdfPage.drawLine({ start: { x, y: pdfYBottom + h }, end: { x, y: pdfYBottom + h + markLen }, thickness, color });
    // Top-right
    pdfPage.drawLine({ start: { x: x + w, y: pdfYBottom + h + markLen }, end: { x: x + w, y: pdfYBottom + h }, thickness, color });
    pdfPage.drawLine({ start: { x: x + w, y: pdfYBottom + h }, end: { x: x + w + markLen, y: pdfYBottom + h }, thickness, color });
    // Bottom-left
    pdfPage.drawLine({ start: { x: x - markLen, y: pdfYBottom }, end: { x, y: pdfYBottom }, thickness, color });
    pdfPage.drawLine({ start: { x, y: pdfYBottom - markLen }, end: { x, y: pdfYBottom }, thickness, color });
    // Bottom-right
    pdfPage.drawLine({ start: { x: x + w, y: pdfYBottom - markLen }, end: { x: x + w, y: pdfYBottom }, thickness, color });
    pdfPage.drawLine({ start: { x: x + w, y: pdfYBottom }, end: { x: x + w + markLen, y: pdfYBottom }, thickness, color });
  } else if (config.style === "border" || config.style === "full-lines") {
    pdfPage.drawRectangle({
      x,
      y: pdfYBottom,
      width: w,
      height: h,
      borderColor: color,
      borderWidth: thickness,
    });
  }

  if (config.includeBorder) {
    pdfPage.drawRectangle({
      x,
      y: pdfYBottom,
      width: w,
      height: h,
      borderColor: hexToPdfRgb(config.borderColor || "#cbd5e1"),
      borderWidth: 0.5,
    });
  }
}

/**
 * Compiles a ManualCollectionLayoutResult into a print-ready multi-sheet PDF.
 * Available-slot preview indicators are never drawn in the exported PDF.
 */
export async function compileManualCollectionPdf(params: {
  items: ManualPrintItem[];
  layout: ManualCollectionLayoutResult;
  config: ManualCollectionPrintConfig;
  onProgress?: (currentSheet: number, totalSheets: number) => void;
  signal?: AbortSignal;
}): Promise<Uint8Array> {
  const { items, layout, config, onProgress, signal } = params;
  const dpi = config.dpi || 300;
  const pdfDoc = await PDFDocument.create();
  const itemMap = new Map(items.map((i) => [i.id, i]));

  // Cache embedded PDFImage by item+page+revision+updatedAt+dpi (max 40 entries)
  const embeddedCache = new Map<
    string,
    Awaited<ReturnType<PDFDocument["embedPng"]>>
  >();

  for (let sIdx = 0; sIdx < layout.sheets.length; sIdx++) {
    if (signal?.aborted) {
      throw new Error("PDF compilation cancelled.");
    }
    onProgress?.(sIdx + 1, layout.sheets.length);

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
      if (signal?.aborted) {
        throw new Error("PDF compilation cancelled.");
      }
      const item = itemMap.get(placement.itemId);
      if (!item) continue;

      const cacheKey = buildManualRenderCacheKey({
        itemId: item.id,
        designPageId: placement.designPageId,
        revision: item.revision,
        updatedAt: item.updatedAt,
        dpi,
      });

      let embImg = embeddedCache.get(cacheKey);
      if (!embImg) {
        const page =
          item.document.pages.find((p) => p.id === placement.designPageId) ||
          item.document.pages[0];
        if (!page) continue;

        const cardCanvas = await renderPageToCanvas(item.document, page, dpi);
        let pngBytes: Uint8Array;
        try {
          pngBytes = await canvasToPngBytes(cardCanvas);
        } finally {
          releaseCanvasBuffer(cardCanvas);
        }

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

      drawPdfCutGuides(
        pdfPage,
        placement,
        layout.paperHeightPt,
        config.cutGuides
      );
    }
  }

  return await pdfDoc.save();
}

// ============================================================================
// Manual Print Collection — Individual High-Res PNG ZIP Export
// ============================================================================

export interface PlannedManualPngEntry {
  item: ManualPrintItem;
  side: "front" | "back";
  designPageId: string;
  zipPath: string;
}

/**
 * Plans collision-free ZIP entry paths for each unique item in the manual
 * Print Collection (1 set of PNGs per unique item, ignoring physical copy count).
 */
export function planManualCollectionPngZipEntries(
  items: ManualPrintItem[],
  pageSelection: "front-only" | "back-only" | "both-duplex" = "both-duplex"
): PlannedManualPngEntry[] {
  const allocator = new BulkExportNameAllocator();
  const planned: PlannedManualPngEntry[] = [];

  for (let idx = 0; idx < items.length; idx++) {
    const item = items[idx];
    const indexPrefix = String(idx + 1).padStart(3, "0");
    const safeName = sanitizeBulkFilenameSegment(
      item.displayName,
      `Card_${indexPrefix}`,
      40
    );
    const folder = `${indexPrefix}_${safeName}`;

    if (pageSelection !== "back-only") {
      planned.push({
        item,
        side: "front",
        designPageId: item.frontPageId,
        zipPath: allocator.allocate(folder, "Front", "png"),
      });
    }

    if (
      (pageSelection === "both-duplex" || pageSelection === "back-only") &&
      item.hasBackSide &&
      item.backPageId
    ) {
      planned.push({
        item,
        side: "back",
        designPageId: item.backPageId,
        zipPath: allocator.allocate(folder, "Back", "png"),
      });
    }
  }

  return planned;
}

/**
 * Compiles individual high-resolution PNG files (preserving each card's exact
 * original physical dimensions and orientation) into one downloadable ZIP archive.
 */
export async function compileManualCollectionPngZip(params: {
  items: ManualPrintItem[];
  pageSelection?: "front-only" | "back-only" | "both-duplex";
  dpi?: number;
  onProgress?: (completed: number, total: number) => void;
  signal?: AbortSignal;
}): Promise<{
  blob: Blob;
  fileName: string;
  fileCount: number;
  entryNames: string[];
}> {
  const {
    items,
    pageSelection = "both-duplex",
    dpi = 300,
    onProgress,
    signal,
  } = params;

  const planned = planManualCollectionPngZipEntries(items, pageSelection);
  if (planned.length === 0) {
    throw new Error(
      pageSelection === "back-only"
        ? "None of the selected ID cards have a Back side to export."
        : "No ID cards available to export."
    );
  }

  const zipEntries: ZipEntry[] = [];
  const total = planned.length;

  for (let i = 0; i < total; i++) {
    if (signal?.aborted) {
      throw new Error("PNG ZIP export cancelled.");
    }
    const entry = planned[i];
    const page =
      entry.item.document.pages.find((p) => p.id === entry.designPageId) ||
      entry.item.document.pages[0];

    if (!page) {
      throw new Error(`Missing ${entry.side} page for "${entry.item.displayName}".`);
    }

    const cardCanvas = await renderPageToCanvas(entry.item.document, page, dpi);
    try {
      const pngBytes = await canvasToPngBytes(cardCanvas);
      zipEntries.push({
        name: entry.zipPath,
        data: pngBytes,
      });
    } finally {
      releaseCanvasBuffer(cardCanvas);
    }

    onProgress?.(i + 1, total);
  }

  const blob = createZipArchive(zipEntries);
  return {
    blob,
    fileName: "ID_Card_Collection.zip",
    fileCount: zipEntries.length,
    entryNames: zipEntries.map((e) => e.name),
  };
}
