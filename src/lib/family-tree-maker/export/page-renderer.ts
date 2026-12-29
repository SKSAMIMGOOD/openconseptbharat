/**
 * Free Family Tree Maker — Composed Document Canvas Renderer
 *
 * Renders a single `ComposedDocumentPage` to an HTMLCanvasElement at the
 * requested DPI (150, 300, 600), matching the live SVG preview 1:1.
 * Includes memory estimation, safe browser dimension checks, and PNG pHYs DPI injection.
 */

import { writePngDpi } from "../../image/dpi-metadata.ts";
import { getLanguageDefinition } from "../../question-paper-maker/constants/languages.ts";
import { releaseCanvasBuffer } from "../../utils/memory.ts";
import type { LayoutEdge } from "../layout/types.ts";
import type { ComposedDocumentPage } from "../templates/types.ts";
import type { FamilyTreeDocumentSettings } from "../types/document.ts";
import type { ExportDpi, RasterMemoryEstimate } from "./types.ts";

const MAX_CANVAS_SIDE_PX = 16384;
const MAX_CANVAS_PIXELS = 120_000_000;

export function estimateRasterMemory(
  widthPt: number,
  heightPt: number,
  dpi: ExportDpi
): RasterMemoryEstimate {
  // 72 PostScript points = 1 inch
  const widthPx = Math.max(1, Math.round((widthPt / 72) * dpi));
  const heightPx = Math.max(1, Math.round((heightPt / 72) * dpi));
  const totalPixels = widthPx * heightPx;
  const estimatedBytes = totalPixels * 4;

  const exceedsSafeLimit =
    widthPx > MAX_CANVAS_SIDE_PX ||
    heightPx > MAX_CANVAS_SIDE_PX ||
    totalPixels > MAX_CANVAS_PIXELS;

  return {
    widthPx,
    heightPx,
    estimatedBytes,
    exceedsSafeLimit,
    warningMessage: exceedsSafeLimit
      ? `Requested ${dpi} DPI (${widthPx}×${heightPx} px) exceeds safe browser canvas limits. Please choose 300 DPI or 150 DPI.`
      : undefined,
  };
}

function getEdgeDash(edge: LayoutEdge): number[] {
  if (edge.style === "parent-child-nonbiological") return [5, 3];
  if (edge.style === "unspecified") return [2, 3];
  return [];
}

function drawCanvasUnderline(
  ctx: CanvasRenderingContext2D,
  text: string,
  anchorX: number,
  baselineY: number,
  align: CanvasTextAlign,
  fontSizePt: number
) {
  const width = ctx.measureText(text).width;
  if (width <= 0) return;
  const startX =
    align === "left"
      ? anchorX
      : align === "right"
        ? anchorX - width
        : anchorX - width / 2;
  const ulY = baselineY + Math.max(1.2, fontSizePt * 0.14);
  ctx.save();
  ctx.strokeStyle = ctx.fillStyle as string;
  ctx.lineWidth = Math.max(0.5, fontSizePt * 0.065);
  ctx.beginPath();
  ctx.moveTo(startX, ulY);
  ctx.lineTo(startX + width, ulY);
  ctx.stroke();
  ctx.restore();
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  if (r <= 0) {
    ctx.rect(x, y, w, h);
    return;
  }
  const rad = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export async function renderComposedPageToCanvas(
  page: ComposedDocumentPage,
  settings: FamilyTreeDocumentSettings,
  dpi: ExportDpi
): Promise<HTMLCanvasElement> {
  if (typeof document === "undefined") {
    throw new Error("Canvas rendering requires a browser environment.");
  }

  const estimate = estimateRasterMemory(page.widthPt, page.heightPt, dpi);
  if (estimate.exceedsSafeLimit) {
    throw new Error(estimate.warningMessage);
  }

  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const canvas = document.createElement("canvas");
  canvas.width = estimate.widthPx;
  canvas.height = estimate.heightPx;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    releaseCanvasBuffer(canvas);
    throw new Error("Unable to acquire 2D canvas context.");
  }

  const scale = dpi / 72;
  const langDef = getLanguageDefinition(settings.language);
  const fontFamily = `"${settings.typography.fontFamily || langDef.fontConfig.primaryFontFamily}", sans-serif`;

  ctx.save();
  ctx.scale(scale, scale);

  // White paper background
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, page.widthPt, page.heightPt);

  // Document Border
  if (page.border) {
    ctx.strokeStyle = "#111827";
    ctx.lineWidth = page.border.thicknessPt;
    ctx.strokeRect(
      page.border.outerRect.x,
      page.border.outerRect.y,
      page.border.outerRect.width,
      page.border.outerRect.height
    );
    if (page.border.innerRect) {
      ctx.lineWidth = page.border.thicknessPt * 0.75;
      ctx.strokeRect(
        page.border.innerRect.x,
        page.border.innerRect.y,
        page.border.innerRect.width,
        page.border.innerRect.height
      );
    }
  }

  // Formal Heading
  if (page.heading) {
    const h = page.heading;
    ctx.fillStyle = "#111827";
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = h.alignment;
    const tx =
      h.alignment === "left"
        ? h.x
        : h.alignment === "right"
          ? h.x + h.width
          : h.x + h.width / 2;

    ctx.font = `${h.fontWeight} ${h.fontSizePt}pt ${fontFamily}`;
    h.titleLines.forEach((line, i) => {
      const ty = h.y + h.fontSizePt + i * h.fontSizePt * 1.25;
      ctx.fillText(line, tx, ty);
    });

    if (h.subtitleLines.length > 0) {
      ctx.fillStyle = "#374151";
      ctx.font = `400 9.5pt ${fontFamily}`;
      const titleOffset = h.titleLines.length * h.fontSizePt * 1.25;
      h.subtitleLines.forEach((line, i) => {
        ctx.fillText(line, tx, h.y + titleOffset + 10 + i * 11.5);
      });
    }

    if (h.showUnderline) {
      ctx.strokeStyle = "#111827";
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(h.x, h.y + h.height - 6);
      ctx.lineTo(h.x + h.width, h.y + h.height - 6);
      ctx.stroke();
    }
  }

  // Address Block
  if (page.address) {
    const addr = page.address;
    ctx.strokeStyle = "#9CA3AF";
    ctx.lineWidth = 0.6;
    ctx.strokeRect(addr.x, addr.y, addr.width, addr.height);
    ctx.textAlign = "left";
    ctx.fillStyle = "#111827";
    addr.items.forEach((item, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const colW = addr.width / 2;
      const ix = addr.x + col * colW + 8;
      const iy = addr.y + 13 + row * addr.lineHeightPt;
      ctx.font = `600 ${addr.fontSizePt}pt ${fontFamily}`;
      const labelText = `${item.label}: `;
      ctx.fillText(labelText, ix, iy);
      const labelW = ctx.measureText(labelText).width;
      ctx.font = `400 ${addr.fontSizePt}pt ${fontFamily}`;
      ctx.fillText(item.value, ix + labelW, iy);
    });
  }

  // Relationship Connectors
  for (const edge of page.chartEdges) {
    if (edge.points.length < 2) continue;
    ctx.save();
    ctx.strokeStyle = "#374151";
    ctx.lineWidth = edge.style === "spouse" ? 1.2 : 1;
    ctx.setLineDash(getEdgeDash(edge));
    ctx.beginPath();
    ctx.moveTo(edge.points[0].x, edge.points[0].y);
    for (let i = 1; i < edge.points.length; i++) {
      ctx.lineTo(edge.points[i].x, edge.points[i].y);
    }
    ctx.stroke();

    if (edge.style === "spouse" && edge.points.length === 2) {
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(edge.points[0].x, edge.points[0].y + 2.5);
      ctx.lineTo(edge.points[1].x, edge.points[1].y + 2.5);
      ctx.stroke();
    }

    if (edge.label) {
      const midPt = edge.points[Math.floor(edge.points.length / 2)];
      ctx.setLineDash([]);
      ctx.fillStyle = "#4B5563";
      ctx.font = `400 7pt ${fontFamily}`;
      ctx.textAlign = "center";
      ctx.fillText(edge.label, midPt.x, midPt.y - 3);
    }
    ctx.restore();
  }

  // Custom Text Box Annotation Connectors
  for (const conn of page.textBoxConnectors ?? []) {
    if (conn.points.length < 2) continue;
    ctx.save();
    ctx.strokeStyle = conn.color || "#111827";
    ctx.lineWidth = conn.strokeWidth || 1;
    ctx.setLineDash(
      conn.style === "dashed"
        ? [5, 3]
        : conn.style === "dotted"
          ? [1.5, 2.5]
          : []
    );
    ctx.beginPath();
    ctx.moveTo(conn.points[0].x, conn.points[0].y);
    for (let i = 1; i < conn.points.length; i++) {
      ctx.lineTo(conn.points[i].x, conn.points[i].y);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Member Boxes
  const defaultBoxRadius = settings.display.boxCornerStyle === "rounded" ? 5 : 1.5;
  const defaultBoxStrokeW = settings.display.borderWidthPt ?? 0.9;
  const defaultBoxBorderStyle = settings.display.boxBorderStyle;

  for (const node of page.chartNodes) {
    const so = node.styleOverride;
    const boxBorderStyle = so?.borderStyle ?? defaultBoxBorderStyle;
    const boxStrokeW = so?.borderWidthPt ?? defaultBoxStrokeW;
    const boxRadius =
      (so?.boxCornerStyle ?? settings.display.boxCornerStyle) === "rounded"
        ? 5
        : 1.5;
    const nodeFont = `"${so?.fontFamily || settings.typography.fontFamily || langDef.fontConfig.primaryFontFamily}", sans-serif`;
    const nodeAlign = so?.textAlign ?? "center";

    if (boxBorderStyle !== "none") {
      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = "#111827";
      ctx.lineWidth = node.isRoot ? boxStrokeW + 0.5 : boxStrokeW;
      ctx.beginPath();
      drawRoundedRect(ctx, node.x, node.y, node.width, node.height, boxRadius);
      ctx.fill();
      ctx.stroke();

      if (boxBorderStyle === "double") {
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        drawRoundedRect(
          ctx,
          node.x + 2,
          node.y + 2,
          Math.max(4, node.width - 4),
          Math.max(4, node.height - 4),
          Math.max(0, boxRadius - 1)
        );
        ctx.stroke();
      }
    }

    const textX =
      nodeAlign === "left"
        ? node.x + node.paddingPt
        : nodeAlign === "right"
          ? node.x + node.width - node.paddingPt
          : node.x + node.width / 2;
    let cursorY = node.y + node.paddingPt + node.fontSizePt * 0.85;
    ctx.textAlign = nodeAlign;
    ctx.fillStyle = "#111827";
    const weight = so?.fontWeight ?? settings.display.nameFontWeight ?? 600;
    const fontStyle = so?.fontStyle ?? "normal";
    ctx.font = `${fontStyle} ${weight} ${node.fontSizePt}pt ${nodeFont}`;

    node.nameLines.forEach((line, i) => {
      const ly = cursorY + i * node.lineHeightPt;
      ctx.fillText(line, textX, ly);
      if (so?.underline) {
        drawCanvasUnderline(ctx, line, textX, ly, nodeAlign, node.fontSizePt);
      }
    });
    cursorY += node.nameLines.length * node.lineHeightPt;

    const subFontSize = Math.max(
      7,
      settings.display.relationshipLabelFontSizePt ?? node.fontSizePt - 1.5
    );
    ctx.font = `400 ${subFontSize}pt ${nodeFont}`;
    if (node.relationshipLabel) {
      ctx.fillStyle = "#374151";
      ctx.fillText(node.relationshipLabel, textX, cursorY + 1);
      cursorY += subFontSize * 1.25 + 1;
    }
    if (node.statusLabel) {
      ctx.fillStyle = "#4B5563";
      ctx.fillText(`(${node.statusLabel})`, textX, cursorY + 1);
      cursorY += subFontSize * 1.25 + 1;
    }
    if (node.additionalLines && node.additionalLines.length > 0) {
      ctx.fillStyle = "#374151";
      node.additionalLines.forEach((aline) => {
        ctx.fillText(aline, textX, cursorY + 1);
        cursorY += subFontSize * 1.25;
      });
    }
  }

  // Independent Text Objects
  for (const tObj of page.textObjects ?? []) {
    if (tObj.showBorder) {
      ctx.strokeStyle = "#111827";
      ctx.lineWidth = tObj.borderWidthPt;
      ctx.strokeRect(tObj.x, tObj.y, tObj.width, tObj.height);
    }
    ctx.fillStyle = "#111827";
    ctx.textAlign = tObj.textAlign;
    const objFont = `"${tObj.fontFamily}", sans-serif`;
    ctx.font = `${tObj.fontStyle} ${tObj.fontWeight} ${tObj.fontSizePt}pt ${objFont}`;
    const tx =
      tObj.textAlign === "left"
        ? tObj.x + 6
        : tObj.textAlign === "right"
          ? tObj.x + tObj.width - 6
          : tObj.x + tObj.width / 2;
    tObj.lines.forEach((line, li) => {
      const ly = tObj.y + 6 + tObj.fontSizePt * 0.85 + li * tObj.lineHeightPt;
      ctx.fillText(line, tx, ly);
      if (tObj.underline) {
        drawCanvasUnderline(ctx, line, tx, ly, tObj.textAlign, tObj.fontSizePt);
      }
    });
  }

  // Member Details Table
  if (page.memberTable) {
    const tbl = page.memberTable;
    ctx.textAlign = "left";
    if (tbl.headerHeight > 0) {
      ctx.fillStyle = "#F3F4F6";
      ctx.fillRect(tbl.x, tbl.y, tbl.width, tbl.headerHeight);
      ctx.strokeStyle = "#111827";
      ctx.lineWidth = 0.7;
      ctx.strokeRect(tbl.x, tbl.y, tbl.width, tbl.headerHeight);

      ctx.fillStyle = "#111827";
      ctx.font = `700 8pt ${fontFamily}`;
      for (const col of tbl.columns) {
        ctx.beginPath();
        ctx.moveTo(col.x, tbl.y);
        ctx.lineTo(col.x, tbl.y + tbl.height);
        ctx.strokeStyle = "#111827";
        ctx.lineWidth = 0.5;
        ctx.stroke();
        ctx.fillText(col.header, col.x + 4, tbl.y + 12);
      }
    }

    ctx.strokeStyle = "#111827";
    ctx.lineWidth = 0.7;
    ctx.strokeRect(tbl.x, tbl.y, tbl.width, tbl.height);

    let rowY = tbl.y + tbl.headerHeight;
    ctx.font = `400 ${tbl.fontSizePt}pt ${fontFamily}`;
    for (const row of tbl.rows) {
      ctx.beginPath();
      ctx.moveTo(tbl.x, rowY);
      ctx.lineTo(tbl.x + tbl.width, rowY);
      ctx.strokeStyle = "#9CA3AF";
      ctx.lineWidth = 0.5;
      ctx.stroke();

      ctx.fillStyle = "#111827";
      for (const col of tbl.columns) {
        const lines = row.cells[col.id] ?? [];
        lines.forEach((line, li) => {
          ctx.fillText(line, col.x + 4, rowY + 11 + li * tbl.lineHeightPt);
        });
      }
      rowY += row.height;
    }
  }

  // Declaration
  if (page.declaration) {
    const d = page.declaration;
    ctx.textAlign = "left";
    ctx.fillStyle = "#111827";
    ctx.font = `700 ${d.fontSizePt + 0.5}pt ${fontFamily}`;
    ctx.fillText(d.heading, d.x, d.y + 10);
    ctx.font = `400 ${d.fontSizePt}pt ${fontFamily}`;
    d.lines.forEach((line, idx) => {
      ctx.fillText(line, d.x, d.y + 22 + idx * d.lineHeightPt);
    });
  }

  // Signature & Place/Date
  if (page.signature) {
    const s = page.signature;
    ctx.fillStyle = "#111827";
    ctx.textAlign = "left";
    ctx.font = `400 ${s.fontSizePt}pt ${fontFamily}`;
    if (s.placeText) ctx.fillText(s.placeText, s.x, s.y + 12);
    if (s.dateText) ctx.fillText(s.dateText, s.x, s.y + 24);

    ctx.textAlign = "center";
    ctx.font = `400 8pt ${fontFamily}`;
    for (const slot of s.slots) {
      ctx.beginPath();
      ctx.moveTo(slot.x, slot.y + 10);
      ctx.lineTo(slot.x + slot.width, slot.y + 10);
      ctx.strokeStyle = "#111827";
      ctx.lineWidth = 0.7;
      ctx.stroke();
      ctx.fillText(slot.label, slot.x + slot.width / 2, slot.y + 20);
    }
  }

  // Footer Page Number
  if (page.footerText) {
    ctx.textAlign = "center";
    ctx.fillStyle = "#4B5563";
    ctx.font = `400 8pt ${fontFamily}`;
    ctx.fillText(page.footerText, page.widthPt / 2, page.heightPt - 12);
  }

  ctx.restore();
  return canvas;
}

export async function canvasToPngBytesWithDpi(
  canvas: HTMLCanvasElement,
  dpi: ExportDpi
): Promise<Uint8Array> {
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("PNG encoding failed."))),
      "image/png"
    );
  });
  const rawBytes = new Uint8Array(await blob.arrayBuffer());
  return writePngDpi(rawBytes, dpi);
}
