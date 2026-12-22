/**
 * Design Studio — Wedding Card Printing Modes, Paper Presets & Fit-to-Paper Engine
 *
 * Implements wedding-specific printing workflows without altering ID Card,
 * Visiting Card, or Project Cover printing behavior:
 * 1. Original Design Size (reuses DesignExportManager / pdf-adapter)
 * 2. Full Page / Fit to Paper (uniform scaling, optional background extension)
 * 3. Multi-Copy Print Sheet (reuses calculatePrintSheetLayout / compilePrintSheetPdf)
 */

import { PDFDocument, rgb } from "pdf-lib";
import type {
  DesignDocument,
  DesignOrientation,
  DesignPage,
  PageBackgroundConfig,
} from "../../types/design-studio.ts";
import { mmToPixels, mmToPoints } from "../../constants/design-dimensions.ts";
import { renderPageToCanvas } from "./export/raster-adapter.ts";
import { hexToPdfRgb } from "./export/color-utils.ts";
import { releaseCanvasBuffer } from "../utils/memory.ts";
import { resolveOrientedDimensionsMm } from "./wedding-sizing.ts";

export type WeddingPrintMode = "original-size" | "fit-to-paper" | "multi-copy";

export type WeddingPaperPresetId =
  | "a4"
  | "a5"
  | "a3"
  | "4x6"
  | "5x7"
  | "6x8"
  | "8x10"
  | "square-6x6"
  | "letter"
  | "custom";

export interface WeddingPaperPreset {
  id: Exclude<WeddingPaperPresetId, "custom">;
  name: string;
  shortLabel: string;
  widthMm: number;
  heightMm: number;
}

export const WEDDING_PRINT_PAPERS: readonly WeddingPaperPreset[] = [
  { id: "a4", name: "ISO A4 (210 × 297 mm)", shortLabel: "A4", widthMm: 210, heightMm: 297 },
  { id: "a5", name: "ISO A5 (148 × 210 mm)", shortLabel: "A5", widthMm: 148, heightMm: 210 },
  { id: "a3", name: "ISO A3 (297 × 420 mm)", shortLabel: "A3", widthMm: 297, heightMm: 420 },
  { id: "5x7", name: "5 × 7 inch (127 × 177.8 mm)", shortLabel: "5 × 7 in", widthMm: 127, heightMm: 177.8 },
  { id: "4x6", name: "4 × 6 inch (101.6 × 152.4 mm)", shortLabel: "4 × 6 in", widthMm: 101.6, heightMm: 152.4 },
  { id: "6x8", name: "6 × 8 inch (152.4 × 203.2 mm)", shortLabel: "6 × 8 in", widthMm: 152.4, heightMm: 203.2 },
  { id: "8x10", name: "8 × 10 inch (203.2 × 254 mm)", shortLabel: "8 × 10 in", widthMm: 203.2, heightMm: 254 },
  { id: "square-6x6", name: "Square 6 × 6 inch (152.4 × 152.4 mm)", shortLabel: "6 × 6 in", widthMm: 152.4, heightMm: 152.4 },
  { id: "letter", name: "US Letter (215.9 × 279.4 mm)", shortLabel: "US Letter", widthMm: 215.9, heightMm: 279.4 },
] as const;

export function resolveWeddingPaperDimensionsMm(
  paperId: WeddingPaperPresetId,
  orientation: DesignOrientation,
  customWidthMm?: number,
  customHeightMm?: number
): { widthMm: number; heightMm: number } {
  let baseW = 210;
  let baseH = 297;

  if (paperId === "custom") {
    baseW = Math.min(1000, Math.max(20, customWidthMm || 210));
    baseH = Math.min(1000, Math.max(20, customHeightMm || 297));
  } else {
    const found = WEDDING_PRINT_PAPERS.find((p) => p.id === paperId);
    if (found) {
      baseW = found.widthMm;
      baseH = found.heightMm;
    }
  }

  return resolveOrientedDimensionsMm({ widthMm: baseW, heightMm: baseH }, orientation);
}

export interface WeddingFitLayoutConfig {
  paperId: WeddingPaperPresetId;
  paperOrientation: DesignOrientation;
  customPaperWidthMm?: number;
  customPaperHeightMm?: number;
  marginsMm: { top: number; right: number; bottom: number; left: number };
  extendBackground: boolean;
  pageScope: "all" | string;
}

export interface WeddingFitLayoutResult {
  paperWidthMm: number;
  paperHeightMm: number;
  paperWidthPt: number;
  paperHeightPt: number;
  designWidthMm: number;
  designHeightMm: number;
  fitScale: number;
  scalePercent: number;
  fittedWidthMm: number;
  fittedHeightMm: number;
  fittedWidthPt: number;
  fittedHeightPt: number;
  offsetXMm: number;
  offsetYMm: number;
  offsetXPt: number;
  offsetYPt: number;
  letterboxHorizontalMm: number;
  letterboxVerticalMm: number;
  canExtendBackground: boolean;
  backgroundExtensionNote?: string;
  pagesToPrint: DesignPage[];
  warning?: string;
}

/**
 * Checks whether a page's background can be safely extended to paper edges
 * without cropping or distorting artwork.
 */
export function checkBackgroundExtensionSupport(bg: PageBackgroundConfig): {
  supported: boolean;
  reason?: string;
} {
  if (bg.type === "solid" || bg.type === "gradient") {
    return { supported: true };
  }
  if (bg.type === "image") {
    return {
      supported: false,
      reason: "Image backgrounds cannot be extended automatically without cropping or distortion.",
    };
  }
  return { supported: false, reason: "Transparent backgrounds have no fill to extend." };
}

/**
 * Computes the shared Full Page / Fit to Paper layout used by both preview and PDF export.
 */
export function calculateWeddingFitLayout(
  document: DesignDocument,
  config: WeddingFitLayoutConfig
): WeddingFitLayoutResult {
  const paper = resolveWeddingPaperDimensionsMm(
    config.paperId,
    config.paperOrientation,
    config.customPaperWidthMm,
    config.customPaperHeightMm
  );
  const design = resolveOrientedDimensionsMm(document.dimensions, document.orientation);

  const availW = Math.max(1, paper.widthMm - config.marginsMm.left - config.marginsMm.right);
  const availH = Math.max(1, paper.heightMm - config.marginsMm.top - config.marginsMm.bottom);

  const fitScale = Math.min(
    availW / Math.max(1, design.widthMm),
    availH / Math.max(1, design.heightMm)
  );

  const fittedWidthMm = design.widthMm * fitScale;
  const fittedHeightMm = design.heightMm * fitScale;

  const offsetXMm = config.marginsMm.left + (availW - fittedWidthMm) / 2;
  const offsetYMm = config.marginsMm.top + (availH - fittedHeightMm) / 2;

  const pagesToPrint =
    config.pageScope === "all"
      ? document.pages
      : document.pages.filter((p) => p.id === config.pageScope);

  const firstPageBg = pagesToPrint[0]?.background || { type: "solid", color: "#ffffff" };
  const bgSupport = checkBackgroundExtensionSupport(firstPageBg);

  const hasInvalidMargins =
    paper.widthMm - config.marginsMm.left - config.marginsMm.right <= 10 ||
    paper.heightMm - config.marginsMm.top - config.marginsMm.bottom <= 10;

  return {
    paperWidthMm: paper.widthMm,
    paperHeightMm: paper.heightMm,
    paperWidthPt: mmToPoints(paper.widthMm),
    paperHeightPt: mmToPoints(paper.heightMm),
    designWidthMm: design.widthMm,
    designHeightMm: design.heightMm,
    fitScale,
    scalePercent: Math.round(fitScale * 100),
    fittedWidthMm,
    fittedHeightMm,
    fittedWidthPt: mmToPoints(fittedWidthMm),
    fittedHeightPt: mmToPoints(fittedHeightMm),
    offsetXMm,
    offsetYMm,
    offsetXPt: mmToPoints(offsetXMm),
    offsetYPt: mmToPoints(offsetYMm),
    letterboxHorizontalMm: Number(Math.max(0, availW - fittedWidthMm).toFixed(1)),
    letterboxVerticalMm: Number(Math.max(0, availH - fittedHeightMm).toFixed(1)),
    canExtendBackground: bgSupport.supported,
    backgroundExtensionNote: bgSupport.reason,
    pagesToPrint: pagesToPrint.length > 0 ? pagesToPrint : [document.pages[0]].filter(Boolean),
    warning: hasInvalidMargins
      ? "Paper margins leave very little printable area. Consider reducing margins."
      : undefined,
  };
}

/**
 * Draws extended solid or gradient background onto a Canvas2D paper surface.
 */
function drawExtendedBackgroundOnCanvas(
  ctx: CanvasRenderingContext2D,
  bg: PageBackgroundConfig,
  x: number,
  y: number,
  w: number,
  h: number
) {
  if (bg.type === "solid" && bg.color && bg.color !== "transparent") {
    ctx.fillStyle = bg.color;
    ctx.fillRect(x, y, w, h);
    return;
  }
  if (bg.type === "gradient" && bg.gradient) {
    const angleRad = (bg.gradient.angleDegrees * Math.PI) / 180;
    const cx = x + w / 2;
    const cy = y + h / 2;
    const len = Math.sqrt(w * w + h * h);
    const grad = ctx.createLinearGradient(
      cx - (Math.cos(angleRad) * len) / 2,
      cy - (Math.sin(angleRad) * len) / 2,
      cx + (Math.cos(angleRad) * len) / 2,
      cy + (Math.sin(angleRad) * len) / 2
    );
    for (const stop of bg.gradient.colorStops) {
      grad.addColorStop(Math.min(1, Math.max(0, stop.offset)), stop.color);
    }
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);
  }
}

/**
 * Renders a single Full Page / Fit to Paper preview or raster page using the shared layout.
 */
export async function renderWeddingFitPageToCanvas(
  document: DesignDocument,
  layout: WeddingFitLayoutResult,
  pageIndex: number,
  config: WeddingFitLayoutConfig,
  dpi: number = 110
): Promise<HTMLCanvasElement> {
  const page = layout.pagesToPrint[pageIndex] || layout.pagesToPrint[0];
  const scale = dpi / 72;

  const paperPxW = mmToPixels(layout.paperWidthMm, dpi);
  const paperPxH = mmToPixels(layout.paperHeightMm, dpi);

  const canvas = window.document.createElement("canvas");
  canvas.width = paperPxW;
  canvas.height = paperPxH;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Unable to obtain 2D canvas context for fit-to-paper preview.");
  }

  // White paper base
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, paperPxW, paperPxH);

  if (!page) return canvas;

  // Optional background extension inside printable boundary
  if (config.extendBackground && checkBackgroundExtensionSupport(page.background).supported) {
    const printableX = mmToPixels(config.marginsMm.left, dpi);
    const printableY = mmToPixels(config.marginsMm.top, dpi);
    const printableW = Math.max(
      1,
      paperPxW - mmToPixels(config.marginsMm.left + config.marginsMm.right, dpi)
    );
    const printableH = Math.max(
      1,
      paperPxH - mmToPixels(config.marginsMm.top + config.marginsMm.bottom, dpi)
    );
    drawExtendedBackgroundOnCanvas(ctx, page.background, printableX, printableY, printableW, printableH);
  }

  // Render card at appropriate DPI and stamp centered at fitted dimensions
  const cardCanvas = await renderPageToCanvas(document, page, dpi);
  try {
    ctx.drawImage(
      cardCanvas,
      layout.offsetXPt * scale,
      layout.offsetYPt * scale,
      layout.fittedWidthPt * scale,
      layout.fittedHeightPt * scale
    );
  } finally {
    releaseCanvasBuffer(cardCanvas);
  }

  return canvas;
}

/**
 * Compiles Full Page / Fit to Paper layout into a print-ready PDF using the shared layout.
 */
export async function compileWeddingFitPdf(
  document: DesignDocument,
  layout: WeddingFitLayoutResult,
  config: WeddingFitLayoutConfig,
  dpi: number = 300,
  onProgress?: (current: number, total: number) => void
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const total = layout.pagesToPrint.length;

  for (let i = 0; i < total; i++) {
    onProgress?.(i + 1, total);
    const page = layout.pagesToPrint[i];
    const pdfPage = pdfDoc.addPage([layout.paperWidthPt, layout.paperHeightPt]);

    // White paper base
    pdfPage.drawRectangle({
      x: 0,
      y: 0,
      width: layout.paperWidthPt,
      height: layout.paperHeightPt,
      color: rgb(1, 1, 1),
    });

    // Optional background extension inside printable margins
    if (config.extendBackground && checkBackgroundExtensionSupport(page.background).supported) {
      const mLeftPt = mmToPoints(config.marginsMm.left);
      const mRightPt = mmToPoints(config.marginsMm.right);
      const mTopPt = mmToPoints(config.marginsMm.top);
      const mBottomPt = mmToPoints(config.marginsMm.bottom);
      const printableW = Math.max(1, layout.paperWidthPt - mLeftPt - mRightPt);
      const printableH = Math.max(1, layout.paperHeightPt - mTopPt - mBottomPt);

      if (page.background.type === "solid" && page.background.color !== "transparent") {
        pdfPage.drawRectangle({
          x: mLeftPt,
          y: mBottomPt,
          width: printableW,
          height: printableH,
          color: hexToPdfRgb(page.background.color),
        });
      } else if (page.background.type === "gradient") {
        // Render gradient background strip via offscreen canvas for exact CSS/Canvas2D gradient parity
        const bgCanvas = window.document.createElement("canvas");
        bgCanvas.width = Math.max(1, Math.round((printableW / 72) * 150));
        bgCanvas.height = Math.max(1, Math.round((printableH / 72) * 150));
        const bgCtx = bgCanvas.getContext("2d");
        if (bgCtx) {
          drawExtendedBackgroundOnCanvas(bgCtx, page.background, 0, 0, bgCanvas.width, bgCanvas.height);
          const bgDataUrl = bgCanvas.toDataURL("image/png");
          releaseCanvasBuffer(bgCanvas);
          const match = bgDataUrl.match(/^data:image\/png;base64,(.+)$/);
          if (match) {
            const bin = atob(match[1]);
            const bytes = new Uint8Array(bin.length);
            for (let b = 0; b < bin.length; b++) bytes[b] = bin.charCodeAt(b);
            const embBg = await pdfDoc.embedPng(bytes);
            pdfPage.drawImage(embBg, {
              x: mLeftPt,
              y: mBottomPt,
              width: printableW,
              height: printableH,
            });
          }
        }
      }
    }

    // Stamp 300 DPI invitation onto PDF page at exact fitted dimensions
    const cardCanvas = await renderPageToCanvas(document, page, dpi);
    const dataUrl = cardCanvas.toDataURL("image/png");
    releaseCanvasBuffer(cardCanvas);

    const match = dataUrl.match(/^data:image\/png;base64,(.+)$/);
    if (match) {
      const bin = atob(match[1]);
      const bytes = new Uint8Array(bin.length);
      for (let b = 0; b < bin.length; b++) bytes[b] = bin.charCodeAt(b);
      const embCard = await pdfDoc.embedPng(bytes);

      const pdfX = layout.offsetXPt;
      const pdfY = layout.paperHeightPt - layout.offsetYPt - layout.fittedHeightPt;
      pdfPage.drawImage(embCard, {
        x: pdfX,
        y: pdfY,
        width: layout.fittedWidthPt,
        height: layout.fittedHeightPt,
      });
    }
  }

  return await pdfDoc.save();
}
