/**
 * Free Family Tree Maker — Client-Side PDF Exporter
 *
 * Uses `pdf-lib`:
 * - When all text on a document is WinAnsi-compatible (standard English/Latin),
 *   renders pure vector PDF graphics (borders, boxes, orthogonal connectors,
 *   tables, signature lines) and selectable vector text using embedded
 *   `StandardFonts.Helvetica` / `HelveticaBold`.
 * - When complex Unicode scripts (Bengali, Hindi, Devanagari, Arabic, Tamil,
 *   mixed-script names, etc.) are present, uses a controlled 300 DPI Canvas
 *   PNG page embedding via `renderComposedPageToCanvas` so Indic conjuncts,
 *   matras, and RTL direction render 1:1 with the preview.
 *   (Rasterized complex-script pages are clearly reported as `"raster-complex-script"`
 *   and are not claimed to be selectable text.)
 */

import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { releaseCanvasBuffer } from "../../utils/memory.ts";
import type { ComposedDocument, ComposedDocumentPage } from "../templates/types.ts";
import type { FamilyTreeDocumentSettings } from "../types/document.ts";
import {
  canvasToPngBytesWithDpi,
  renderComposedPageToCanvas,
} from "./page-renderer.ts";
import type { ExportProgressState } from "./types.ts";

export type PdfRenderMode = "vector" | "raster-complex-script";

export interface PdfGenerationResult {
  bytes: Uint8Array | null;
  cancelled: boolean;
  mode: PdfRenderMode;
}

/**
 * Checks whether a string can be safely encoded in WinAnsi (Helvetica StandardFont).
 */
export function isWinAnsiSafe(text: string): boolean {
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code > 0xff || (code < 0x20 && code !== 0x0a && code !== 0x0d && code !== 0x09)) {
      return false;
    }
  }
  return true;
}

export function documentRequiresComplexScriptFallback(
  doc: ComposedDocument
): boolean {
  for (const page of doc.pages) {
    if (page.heading) {
      if (
        !page.heading.titleLines.every(isWinAnsiSafe) ||
        !page.heading.subtitleLines.every(isWinAnsiSafe)
      ) {
        return true;
      }
    }
    if (page.address) {
      for (const item of page.address.items) {
        if (!isWinAnsiSafe(item.label) || !isWinAnsiSafe(item.value)) {
          return true;
        }
      }
    }
    for (const node of page.chartNodes) {
      if (
        !node.nameLines.every(isWinAnsiSafe) ||
        (node.relationshipLabel && !isWinAnsiSafe(node.relationshipLabel)) ||
        (node.statusLabel && !isWinAnsiSafe(node.statusLabel)) ||
        (node.additionalLines && !node.additionalLines.every(isWinAnsiSafe))
      ) {
        return true;
      }
    }
    for (const tObj of page.textObjects ?? []) {
      if (!tObj.lines.every(isWinAnsiSafe)) return true;
    }
    for (const edge of page.chartEdges) {
      if (edge.label && !isWinAnsiSafe(edge.label)) return true;
    }
    if (page.memberTable) {
      for (const col of page.memberTable.columns) {
        if (!isWinAnsiSafe(col.header)) return true;
      }
      for (const row of page.memberTable.rows) {
        for (const lines of Object.values(row.cells)) {
          if (!lines.every(isWinAnsiSafe)) return true;
        }
      }
    }
    if (page.declaration) {
      if (
        !isWinAnsiSafe(page.declaration.heading) ||
        !page.declaration.lines.every(isWinAnsiSafe)
      ) {
        return true;
      }
    }
    if (page.signature) {
      if (
        (page.signature.placeText && !isWinAnsiSafe(page.signature.placeText)) ||
        (page.signature.dateText && !isWinAnsiSafe(page.signature.dateText)) ||
        page.signature.slots.some((s) => !isWinAnsiSafe(s.label))
      ) {
        return true;
      }
    }
  }
  return false;
}

interface VectorFontSet {
  regular: Awaited<ReturnType<PDFDocument["embedFont"]>>;
  bold: Awaited<ReturnType<PDFDocument["embedFont"]>>;
  oblique: Awaited<ReturnType<PDFDocument["embedFont"]>>;
  boldOblique: Awaited<ReturnType<PDFDocument["embedFont"]>>;
}

function pickVectorFont(
  fonts: VectorFontSet,
  weight: number = 400,
  style: "normal" | "italic" = "normal"
) {
  const isBold = weight >= 600;
  if (style === "italic") {
    return isBold ? fonts.boldOblique : fonts.oblique;
  }
  return isBold ? fonts.bold : fonts.regular;
}

function buildRoundedRectSvgPath(w: number, h: number, r: number): string {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  return [
    `M ${rad} 0`,
    `L ${w - rad} 0`,
    `Q ${w} 0 ${w} ${rad}`,
    `L ${w} ${h - rad}`,
    `Q ${w} ${h} ${w - rad} ${h}`,
    `L ${rad} ${h}`,
    `Q 0 ${h} 0 ${h - rad}`,
    `L 0 ${rad}`,
    `Q 0 0 ${rad} 0`,
    "Z",
  ].join(" ");
}

function drawVectorPage(
  pdfDoc: PDFDocument,
  page: ComposedDocumentPage,
  settings: FamilyTreeDocumentSettings,
  fonts: VectorFontSet
) {
  const fontRegular = fonts.regular;
  const fontBold = fonts.bold;
  const pdfPage = pdfDoc.addPage([page.widthPt, page.heightPt]);
  const toPdfY = (topY: number) => page.heightPt - topY;
  const dark = rgb(0.067, 0.094, 0.153); // #111827
  const mid = rgb(0.216, 0.255, 0.318); // #374151
  const muted = rgb(0.294, 0.333, 0.388); // #4B5563
  const lightFill = rgb(0.953, 0.957, 0.965); // #F3F4F6

  // White background
  pdfPage.drawRectangle({
    x: 0,
    y: 0,
    width: page.widthPt,
    height: page.heightPt,
    color: rgb(1, 1, 1),
  });

  // Document border
  if (page.border) {
    const b = page.border;
    pdfPage.drawRectangle({
      x: b.outerRect.x,
      y: toPdfY(b.outerRect.y + b.outerRect.height),
      width: b.outerRect.width,
      height: b.outerRect.height,
      borderColor: dark,
      borderWidth: b.thicknessPt,
    });
    if (b.innerRect) {
      pdfPage.drawRectangle({
        x: b.innerRect.x,
        y: toPdfY(b.innerRect.y + b.innerRect.height),
        width: b.innerRect.width,
        height: b.innerRect.height,
        borderColor: dark,
        borderWidth: b.thicknessPt * 0.75,
      });
    }
  }

  // Heading
  if (page.heading) {
    const h = page.heading;
    const hFont = h.fontWeight >= 700 ? fontBold : fontRegular;
    h.titleLines.forEach((line, i) => {
      const textW = hFont.widthOfTextAtSize(line, h.fontSizePt);
      const tx =
        h.alignment === "left"
          ? h.x
          : h.alignment === "right"
            ? h.x + h.width - textW
            : h.x + (h.width - textW) / 2;
      const ty = toPdfY(h.y + h.fontSizePt + i * h.fontSizePt * 1.25);
      pdfPage.drawText(line, {
        x: tx,
        y: ty,
        size: h.fontSizePt,
        font: hFont,
        color: dark,
      });
    });

    h.subtitleLines.forEach((line, i) => {
      const textW = fontRegular.widthOfTextAtSize(line, 9.5);
      const tx =
        h.alignment === "left"
          ? h.x
          : h.alignment === "right"
            ? h.x + h.width - textW
            : h.x + (h.width - textW) / 2;
      const titleOffset = h.titleLines.length * h.fontSizePt * 1.25;
      const ty = toPdfY(h.y + titleOffset + 10 + i * 11.5);
      pdfPage.drawText(line, {
        x: tx,
        y: ty,
        size: 9.5,
        font: fontRegular,
        color: mid,
      });
    });

    if (h.showUnderline) {
      const lineY = toPdfY(h.y + h.height - 6);
      pdfPage.drawLine({
        start: { x: h.x, y: lineY },
        end: { x: h.x + h.width, y: lineY },
        thickness: 0.7,
        color: dark,
      });
    }
  }

  // Address
  if (page.address) {
    const addr = page.address;
    pdfPage.drawRectangle({
      x: addr.x,
      y: toPdfY(addr.y + addr.height),
      width: addr.width,
      height: addr.height,
      borderColor: rgb(0.612, 0.639, 0.686),
      borderWidth: 0.6,
    });
    addr.items.forEach((item, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const colW = addr.width / 2;
      const ix = addr.x + col * colW + 8;
      const iy = toPdfY(addr.y + 13 + row * addr.lineHeightPt);
      const labelStr = `${item.label}: `;
      pdfPage.drawText(labelStr, {
        x: ix,
        y: iy,
        size: addr.fontSizePt,
        font: fontBold,
        color: dark,
      });
      const labelW = fontBold.widthOfTextAtSize(labelStr, addr.fontSizePt);
      pdfPage.drawText(item.value, {
        x: ix + labelW,
        y: iy,
        size: addr.fontSizePt,
        font: fontRegular,
        color: dark,
      });
    });
  }

  // Edges
  for (const edge of page.chartEdges) {
    const dashArray =
      edge.style === "parent-child-nonbiological"
        ? [5, 3]
        : edge.style === "unspecified"
          ? [2, 3]
          : undefined;
    for (let i = 0; i < edge.points.length - 1; i++) {
      pdfPage.drawLine({
        start: { x: edge.points[i].x, y: toPdfY(edge.points[i].y) },
        end: { x: edge.points[i + 1].x, y: toPdfY(edge.points[i + 1].y) },
        thickness: edge.style === "spouse" ? 1.2 : 1,
        color: mid,
        dashArray,
      });
    }
    if (edge.style === "spouse" && edge.points.length === 2) {
      pdfPage.drawLine({
        start: { x: edge.points[0].x, y: toPdfY(edge.points[0].y + 2.5) },
        end: { x: edge.points[1].x, y: toPdfY(edge.points[1].y + 2.5) },
        thickness: 0.8,
        color: mid,
      });
    }
    if (edge.label && edge.points.length >= 2) {
      const midPt = edge.points[Math.floor(edge.points.length / 2)];
      const lw = fontRegular.widthOfTextAtSize(edge.label, 7);
      pdfPage.drawText(edge.label, {
        x: midPt.x - lw / 2,
        y: toPdfY(midPt.y - 3),
        size: 7,
        font: fontRegular,
        color: muted,
      });
    }
  }

  // Custom Text Box Annotation Connectors
  const parseHexColor = (hex: string) => {
    const clean = hex.replace("#", "");
    if (clean.length !== 6) return dark;
    const r = parseInt(clean.slice(0, 2), 16) / 255;
    const g = parseInt(clean.slice(2, 4), 16) / 255;
    const b = parseInt(clean.slice(4, 6), 16) / 255;
    if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return dark;
    return rgb(r, g, b);
  };

  for (const conn of page.textBoxConnectors ?? []) {
    const dashArray =
      conn.style === "dashed"
        ? [5, 3]
        : conn.style === "dotted"
          ? [1.5, 2.5]
          : undefined;
    const connColor = parseHexColor(conn.color || "#111827");
    for (let i = 0; i < conn.points.length - 1; i++) {
      pdfPage.drawLine({
        start: { x: conn.points[i].x, y: toPdfY(conn.points[i].y) },
        end: { x: conn.points[i + 1].x, y: toPdfY(conn.points[i + 1].y) },
        thickness: conn.strokeWidth || 1,
        color: connColor,
        dashArray,
      });
    }
  }

  // Member boxes
  const defaultBoxStrokeW = settings.display.borderWidthPt ?? 0.9;
  const defaultBoxBorderStyle = settings.display.boxBorderStyle;

  for (const node of page.chartNodes) {
    const so = node.styleOverride;
    const boxBorderStyle = so?.borderStyle ?? defaultBoxBorderStyle;
    const boxStrokeW = so?.borderWidthPt ?? defaultBoxStrokeW;
    const cornerStyle =
      so?.boxCornerStyle ?? settings.display.boxCornerStyle ?? "square";
    const boxRadius = cornerStyle === "rounded" ? 5 : 0;
    const nodeAlign = so?.textAlign ?? "center";

    if (boxBorderStyle !== "none") {
      const strokeW = node.isRoot ? boxStrokeW + 0.5 : boxStrokeW;
      if (boxRadius > 0) {
        pdfPage.drawSvgPath(
          buildRoundedRectSvgPath(node.width, node.height, boxRadius),
          {
            x: node.x,
            y: toPdfY(node.y),
            color: rgb(1, 1, 1),
            borderColor: dark,
            borderWidth: strokeW,
          }
        );
      } else {
        pdfPage.drawRectangle({
          x: node.x,
          y: toPdfY(node.y + node.height),
          width: node.width,
          height: node.height,
          color: rgb(1, 1, 1),
          borderColor: dark,
          borderWidth: strokeW,
        });
      }
      if (boxBorderStyle === "double") {
        const innerW = Math.max(4, node.width - 4);
        const innerH = Math.max(4, node.height - 4);
        if (boxRadius > 0) {
          pdfPage.drawSvgPath(
            buildRoundedRectSvgPath(innerW, innerH, Math.max(0, boxRadius - 1)),
            {
              x: node.x + 2,
              y: toPdfY(node.y + 2),
              borderColor: dark,
              borderWidth: 0.5,
            }
          );
        } else {
          pdfPage.drawRectangle({
            x: node.x + 2,
            y: toPdfY(node.y + node.height - 2),
            width: innerW,
            height: innerH,
            borderColor: dark,
            borderWidth: 0.5,
          });
        }
      }
    }

    let cursorY = node.y + node.paddingPt + node.fontSizePt * 0.85;
    const weight = so?.fontWeight ?? settings.display.nameFontWeight ?? 600;
    const fontStyle = so?.fontStyle ?? "normal";
    const nameFont = pickVectorFont(fonts, weight, fontStyle);

    const alignX = (tw: number) =>
      nodeAlign === "left"
        ? node.x + node.paddingPt
        : nodeAlign === "right"
          ? node.x + node.width - node.paddingPt - tw
          : node.x + (node.width - tw) / 2;

    node.nameLines.forEach((line, i) => {
      const tw = nameFont.widthOfTextAtSize(line, node.fontSizePt);
      const tx = alignX(tw);
      const ty = toPdfY(cursorY + i * node.lineHeightPt);
      pdfPage.drawText(line, {
        x: tx,
        y: ty,
        size: node.fontSizePt,
        font: nameFont,
        color: dark,
      });
      if (so?.underline && tw > 0) {
        const ulY = ty - Math.max(1.2, node.fontSizePt * 0.14);
        pdfPage.drawLine({
          start: { x: tx, y: ulY },
          end: { x: tx + tw, y: ulY },
          thickness: Math.max(0.5, node.fontSizePt * 0.065),
          color: dark,
        });
      }
    });
    cursorY += node.nameLines.length * node.lineHeightPt;

    const subFontSize = Math.max(
      7,
      settings.display.relationshipLabelFontSizePt ?? node.fontSizePt - 1.5
    );
    if (node.relationshipLabel) {
      const rw = fontRegular.widthOfTextAtSize(
        node.relationshipLabel,
        subFontSize
      );
      pdfPage.drawText(node.relationshipLabel, {
        x: alignX(rw),
        y: toPdfY(cursorY + 1),
        size: subFontSize,
        font: fontRegular,
        color: mid,
      });
    }
    if (node.statusLabel) {
      const st = `(${node.statusLabel})`;
      const sw = fontRegular.widthOfTextAtSize(st, subFontSize);
      pdfPage.drawText(st, {
        x: alignX(sw),
        y: toPdfY(
          cursorY + (node.relationshipLabel ? subFontSize * 1.25 + 2 : 1)
        ),
        size: subFontSize,
        font: fontRegular,
        color: muted,
      });
    }
    if (node.additionalLines && node.additionalLines.length > 0) {
      let extraY =
        cursorY +
        (node.relationshipLabel ? subFontSize * 1.25 + 2 : 1) +
        (node.statusLabel ? subFontSize * 1.25 + 2 : 0);
      node.additionalLines.forEach((aline) => {
        const aw = fontRegular.widthOfTextAtSize(aline, subFontSize);
        pdfPage.drawText(aline, {
          x: alignX(aw),
          y: toPdfY(extraY),
          size: subFontSize,
          font: fontRegular,
          color: mid,
        });
        extraY += subFontSize * 1.25;
      });
    }
  }

  // Independent Text Objects
  for (const tObj of page.textObjects ?? []) {
    if (tObj.showBorder) {
      pdfPage.drawRectangle({
        x: tObj.x,
        y: toPdfY(tObj.y + tObj.height),
        width: tObj.width,
        height: tObj.height,
        borderColor: dark,
        borderWidth: tObj.borderWidthPt,
      });
    }
    const objFont = pickVectorFont(fonts, tObj.fontWeight, tObj.fontStyle);
    tObj.lines.forEach((line, li) => {
      const lw = objFont.widthOfTextAtSize(line, tObj.fontSizePt);
      const tx =
        tObj.textAlign === "left"
          ? tObj.x + 6
          : tObj.textAlign === "right"
            ? tObj.x + tObj.width - 6 - lw
            : tObj.x + (tObj.width - lw) / 2;
      const ty = toPdfY(
        tObj.y + 6 + tObj.fontSizePt * 0.85 + li * tObj.lineHeightPt
      );
      pdfPage.drawText(line, {
        x: tx,
        y: ty,
        size: tObj.fontSizePt,
        font: objFont,
        color: dark,
      });
      if (tObj.underline && lw > 0) {
        const ulY = ty - Math.max(1.2, tObj.fontSizePt * 0.14);
        pdfPage.drawLine({
          start: { x: tx, y: ulY },
          end: { x: tx + lw, y: ulY },
          thickness: Math.max(0.5, tObj.fontSizePt * 0.065),
          color: dark,
        });
      }
    });
  }

  // Member Table
  if (page.memberTable) {
    const tbl = page.memberTable;
    if (tbl.headerHeight > 0) {
      pdfPage.drawRectangle({
        x: tbl.x,
        y: toPdfY(tbl.y + tbl.headerHeight),
        width: tbl.width,
        height: tbl.headerHeight,
        color: lightFill,
        borderColor: dark,
        borderWidth: 0.7,
      });
      for (const col of tbl.columns) {
        pdfPage.drawLine({
          start: { x: col.x, y: toPdfY(tbl.y) },
          end: { x: col.x, y: toPdfY(tbl.y + tbl.height) },
          thickness: 0.5,
          color: dark,
        });
        pdfPage.drawText(col.header, {
          x: col.x + 4,
          y: toPdfY(tbl.y + 12),
          size: 8,
          font: fontBold,
          color: dark,
        });
      }
    }
    pdfPage.drawRectangle({
      x: tbl.x,
      y: toPdfY(tbl.y + tbl.height),
      width: tbl.width,
      height: tbl.height,
      borderColor: dark,
      borderWidth: 0.7,
    });

    let rowY = tbl.y + tbl.headerHeight;
    for (const row of tbl.rows) {
      pdfPage.drawLine({
        start: { x: tbl.x, y: toPdfY(rowY) },
        end: { x: tbl.x + tbl.width, y: toPdfY(rowY) },
        thickness: 0.5,
        color: rgb(0.612, 0.639, 0.686),
      });
      for (const col of tbl.columns) {
        const lines = row.cells[col.id] ?? [];
        lines.forEach((line, li) => {
          pdfPage.drawText(line, {
            x: col.x + 4,
            y: toPdfY(rowY + 11 + li * tbl.lineHeightPt),
            size: tbl.fontSizePt,
            font: fontRegular,
            color: dark,
          });
        });
      }
      rowY += row.height;
    }
  }

  // Declaration
  if (page.declaration) {
    const d = page.declaration;
    pdfPage.drawText(d.heading, {
      x: d.x,
      y: toPdfY(d.y + 10),
      size: d.fontSizePt + 0.5,
      font: fontBold,
      color: dark,
    });
    d.lines.forEach((line, idx) => {
      pdfPage.drawText(line, {
        x: d.x,
        y: toPdfY(d.y + 22 + idx * d.lineHeightPt),
        size: d.fontSizePt,
        font: fontRegular,
        color: dark,
      });
    });
  }

  // Signature
  if (page.signature) {
    const s = page.signature;
    if (s.placeText) {
      pdfPage.drawText(s.placeText, {
        x: s.x,
        y: toPdfY(s.y + 12),
        size: s.fontSizePt,
        font: fontRegular,
        color: dark,
      });
    }
    if (s.dateText) {
      pdfPage.drawText(s.dateText, {
        x: s.x,
        y: toPdfY(s.y + 24),
        size: s.fontSizePt,
        font: fontRegular,
        color: dark,
      });
    }
    for (const slot of s.slots) {
      pdfPage.drawLine({
        start: { x: slot.x, y: toPdfY(slot.y + 10) },
        end: { x: slot.x + slot.width, y: toPdfY(slot.y + 10) },
        thickness: 0.7,
        color: dark,
      });
      const lw = fontRegular.widthOfTextAtSize(slot.label, 8);
      pdfPage.drawText(slot.label, {
        x: slot.x + (slot.width - lw) / 2,
        y: toPdfY(slot.y + 20),
        size: 8,
        font: fontRegular,
        color: dark,
      });
    }
  }

  // Footer
  if (page.footerText) {
    const fw = fontRegular.widthOfTextAtSize(page.footerText, 8);
    pdfPage.drawText(page.footerText, {
      x: (page.widthPt - fw) / 2,
      y: toPdfY(page.heightPt - 12),
      size: 8,
      font: fontRegular,
      color: muted,
    });
  }
}

export async function generateFamilyTreePdfBytes(params: {
  document: ComposedDocument;
  settings: FamilyTreeDocumentSettings;
  pageIndices: number[];
  onProgress?: (state: ExportProgressState) => void;
  isCancelled?: () => boolean;
}): Promise<PdfGenerationResult> {
  const { document: doc, settings, pageIndices, onProgress, isCancelled } =
    params;

  const pdfDoc = await PDFDocument.create();
  const useComplexFallback = documentRequiresComplexScriptFallback(doc);
  const mode: PdfRenderMode = useComplexFallback
    ? "raster-complex-script"
    : "vector";

  const vectorFonts: VectorFontSet | null = useComplexFallback
    ? null
    : {
        regular: await pdfDoc.embedFont(StandardFonts.Helvetica),
        bold: await pdfDoc.embedFont(StandardFonts.HelveticaBold),
        oblique: await pdfDoc.embedFont(StandardFonts.HelveticaOblique),
        boldOblique: await pdfDoc.embedFont(StandardFonts.HelveticaBoldOblique),
      };

  const total = pageIndices.length;

  for (let i = 0; i < total; i++) {
    if (isCancelled?.()) {
      return { bytes: null, cancelled: true, mode };
    }

    const page = doc.pages[pageIndices[i]];
    if (!page) continue;

    onProgress?.({
      phase: "rendering-page",
      currentPage: i + 1,
      totalPages: total,
      message: `Generating PDF page ${i + 1} of ${total}...`,
    });

    if (useComplexFallback) {
      const canvas = await renderComposedPageToCanvas(page, settings, 300);
      try {
        const pngBytes = await canvasToPngBytesWithDpi(canvas, 300);
        const embedded = await pdfDoc.embedPng(pngBytes);
        const pdfPage = pdfDoc.addPage([page.widthPt, page.heightPt]);
        pdfPage.drawImage(embedded, {
          x: 0,
          y: 0,
          width: page.widthPt,
          height: page.heightPt,
        });
      } finally {
        releaseCanvasBuffer(canvas);
      }
    } else if (vectorFonts) {
      drawVectorPage(pdfDoc, page, settings, vectorFonts);
    }
  }

  if (isCancelled?.()) {
    return { bytes: null, cancelled: true, mode };
  }

  onProgress?.({
    phase: "finalizing",
    currentPage: total,
    totalPages: total,
    message: "Finalizing PDF...",
  });

  const bytes = await pdfDoc.save();
  return { bytes, cancelled: false, mode };
}
