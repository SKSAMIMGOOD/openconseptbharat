/**
 * Design Studio — Vector-Preserving PDF Rendering Adapter
 *
 * Compiles an engine-independent DesignDocument into a multi-page PDF document
 * using `pdf-lib`. Preserves real physical paper dimensions, vector shapes
 * (rectangles, circles, lines), and native PDF vector typography.
 */

import {
  PDFDocument,
  StandardFonts,
  type PDFPage,
  type PDFFont,
  type RGB,
  type PDFImage,
} from "pdf-lib";
import type {
  DesignDocument,
  DesignPage as StudioDesignPage,
  DesignElement,
  TextDesignElement,
  ImageDesignElement,
  ShapeDesignElement,
} from "../../../types/design-studio.ts";
import { mmToPoints } from "../../../constants/design-dimensions.ts";
import { hexToPdfRgb, parseColor } from "./color-utils.ts";
import { hasCustomImageStyling } from "../image-mask.ts";
import { renderMaskedImageToTransparentPngBytes } from "./raster-adapter.ts";
import { releaseCanvasBuffer } from "../../utils/memory.ts";
import {
  buildFontFallbackStack,
  detectScriptsInText,
  ensureDocumentFontsLoaded,
  hasRtlScript,
} from "../multilingual.ts";
import {
  drawStyledTextOnCanvas2D,
  hasAdvancedTextStyling,
} from "../text-effects.ts";

/**
 * Standard font map for pdf-lib built-in vector typography.
 */
interface FontBundle {
  regular: PDFFont;
  bold: PDFFont;
  italic: PDFFont;
  boldItalic: PDFFont;
  serifRegular: PDFFont;
  serifBold: PDFFont;
  serifItalic: PDFFont;
}

async function loadPdfFonts(pdfDoc: PDFDocument): Promise<FontBundle> {
  const [
    regular,
    bold,
    italic,
    boldItalic,
    serifRegular,
    serifBold,
    serifItalic,
  ] = await Promise.all([
    pdfDoc.embedFont(StandardFonts.Helvetica),
    pdfDoc.embedFont(StandardFonts.HelveticaBold),
    pdfDoc.embedFont(StandardFonts.HelveticaOblique),
    pdfDoc.embedFont(StandardFonts.HelveticaBoldOblique),
    pdfDoc.embedFont(StandardFonts.TimesRoman),
    pdfDoc.embedFont(StandardFonts.TimesRomanBold),
    pdfDoc.embedFont(StandardFonts.TimesRomanItalic),
  ]);

  return {
    regular,
    bold,
    italic,
    boldItalic,
    serifRegular,
    serifBold,
    serifItalic,
  };
}

/**
 * Selects the appropriate embedded vector font based on element typography.
 */
function resolvePdfFont(
  fonts: FontBundle,
  fontFamily: string,
  fontWeight: string,
  fontStyle: string
): PDFFont {
  const isSerif =
    fontFamily.toLowerCase().includes("serif") ||
    fontFamily.toLowerCase().includes("times") ||
    fontFamily.toLowerCase().includes("playfair") ||
    fontFamily.toLowerCase().includes("merriweather");

  const isBold =
    fontWeight === "bold" ||
    fontWeight === "700" ||
    fontWeight === "800" ||
    fontWeight === "900";
  const isItalic = fontStyle === "italic";

  if (isSerif) {
    if (isBold) return fonts.serifBold;
    if (isItalic) return fonts.serifItalic;
    return fonts.serifRegular;
  }

  if (isBold && isItalic) return fonts.boldItalic;
  if (isBold) return fonts.bold;
  if (isItalic) return fonts.italic;
  return fonts.regular;
}

/**
 * Embeds an asset image into pdf-lib document.
 */
async function embedAssetImage(
  pdfDoc: PDFDocument,
  assetUrl: string
): Promise<PDFImage | null> {
  try {
    let bytes: Uint8Array;
    let mimeType = "";

    if (assetUrl.startsWith("data:")) {
      const match = assetUrl.match(/^data:([^;]+);base64,(.+)$/);
      if (!match) return null;
      mimeType = match[1];
      const binaryString = atob(match[2]);
      bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
    } else {
      const res = await fetch(assetUrl);
      if (!res.ok) return null;
      mimeType = res.headers.get("content-type") || "";
      const buffer = await res.arrayBuffer();
      bytes = new Uint8Array(buffer);
    }

    // Embed PNG or JPG
    if (mimeType.includes("jpeg") || mimeType.includes("jpg")) {
      return await pdfDoc.embedJpg(bytes);
    } else {
      return await pdfDoc.embedPng(bytes);
    }
  } catch (err) {
    console.warn("Failed to embed image in PDF:", err);
    return null;
  }
}

/**
 * Renders a full multi-page DesignDocument into a PDF Uint8Array.
 */
export async function renderDocumentToPdf(
  doc: DesignDocument,
  options?: {
    pageScope?: "all" | string;
    onProgress?: (current: number, total: number) => void;
  }
): Promise<Uint8Array> {
  if (typeof window !== "undefined") {
    await ensureDocumentFontsLoaded(doc);
  }
  const pdfDoc = await PDFDocument.create();
  const fonts = await loadPdfFonts(pdfDoc);

  const isLandscape = doc.orientation === "landscape";
  const physWidthMm = isLandscape
    ? Math.max(doc.dimensions.widthMm, doc.dimensions.heightMm)
    : Math.min(doc.dimensions.widthMm, doc.dimensions.heightMm);
  const physHeightMm = isLandscape
    ? Math.min(doc.dimensions.widthMm, doc.dimensions.heightMm)
    : Math.max(doc.dimensions.widthMm, doc.dimensions.heightMm);

  // Exact PostScript points: (mm / 25.4) * 72
  const pageWidthPt = mmToPoints(physWidthMm);
  const pageHeightPt = mmToPoints(physHeightMm);

  const pagesToExport =
    options?.pageScope && options.pageScope !== "all"
      ? doc.pages.filter((p) => p.id === options.pageScope)
      : doc.pages;

  const total = pagesToExport.length;
  let currentIdx = 0;

  for (const studioPage of pagesToExport) {
    currentIdx++;
    if (options?.onProgress) {
      options.onProgress(currentIdx, total);
    }

    const pdfPage = pdfDoc.addPage([pageWidthPt, pageHeightPt]);

    // 1. Draw Page Background
    const bg = studioPage.background;
    if (bg.type === "solid" && bg.color && bg.color !== "transparent") {
      pdfPage.drawRectangle({
        x: 0,
        y: 0,
        width: pageWidthPt,
        height: pageHeightPt,
        color: hexToPdfRgb(bg.color),
      });
    } else if (bg.type === "image" && bg.assetId && doc.assets[bg.assetId]) {
      const embeddedImg = await embedAssetImage(pdfDoc, doc.assets[bg.assetId].url);
      if (embeddedImg) {
        pdfPage.drawImage(embeddedImg, {
          x: 0,
          y: 0,
          width: pageWidthPt,
          height: pageHeightPt,
          opacity: bg.opacity ?? 1,
        });
      }
    }

    // 2. Render Page Elements sorted by zIndex
    const sortedElements = [...studioPage.elements]
      .filter((el) => el.visible)
      .sort((a, b) => a.zIndex - b.zIndex);

    for (const el of sortedElements) {
      const t = el.transform;
      // Flip Y coordinate: PDF origin (0,0) is bottom-left; Canvas origin (0,0) is top-left
      const elWidth = t.width * (t.scaleX ?? 1);
      const elHeight = t.height * (t.scaleY ?? 1);
      const pdfX = t.x;
      const pdfY = pageHeightPt - t.y - elHeight;

      const opacity = Math.min(1, Math.max(0, el.opacity ?? 1));

      if (el.type === "shape") {
        renderPdfShape(pdfPage, el, t.x, t.y, pageHeightPt, pdfX, pdfY, elWidth, elHeight, opacity);
      } else if (el.type === "text") {
        if (
          (/[^\x00-\xFF]/.test(el.text || "") || hasAdvancedTextStyling(el)) &&
          typeof window !== "undefined"
        ) {
          const padPt = el.textHighlight?.enabled
            ? Math.max(0, el.textHighlight.padding ?? 6) + 4
            : el.textShadow?.enabled
            ? Math.max(8, (el.textShadow.blur ?? 4) + Math.abs(el.textShadow.offsetX ?? 2) + 4)
            : 4;
          const rendered = await renderUnicodeTextToTransparentPngBytes(
            el,
            elWidth,
            elHeight,
            300,
            padPt
          );
          if (rendered) {
            const embText = await pdfDoc.embedPng(rendered);
            pdfPage.drawImage(embText, {
              x: pdfX - padPt,
              y: pdfY - padPt,
              width: elWidth + padPt * 2,
              height: elHeight + padPt * 2,
              opacity,
            });
          } else {
            renderPdfText(pdfPage, el, fonts, pdfX, pageHeightPt - t.y, elWidth, elHeight, opacity);
          }
        } else {
          renderPdfText(pdfPage, el, fonts, pdfX, pageHeightPt - t.y, elWidth, elHeight, opacity);
        }
      } else if (el.type === "image") {
        await renderPdfImage(pdfDoc, pdfPage, el, doc, pdfX, pdfY, elWidth, elHeight, opacity);
      }
    }
  }

  return await pdfDoc.save();
}

function rotatePoint2D(
  px: number,
  py: number,
  cx: number,
  cy: number,
  rotationDeg: number
): [number, number] {
  if (!rotationDeg) return [px, py];
  const rad = (rotationDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const dx = px - cx;
  const dy = py - cy;
  return [cx + dx * cos - dy * sin, cy + dx * sin + dy * cos];
}

function buildClosedPolygonSvgPath(
  points: Array<[number, number]>,
  cx: number,
  cy: number,
  rotationDeg: number
): string {
  const rotated = points.map(([px, py]) => rotatePoint2D(px, py, cx, cy, rotationDeg));
  return (
    rotated
      .map(([rx, ry], idx) => `${idx === 0 ? "M" : "L"} ${rx.toFixed(3)} ${ry.toFixed(3)}`)
      .join(" ") + " Z"
  );
}

/**
 * Draws vector shape on PDF page, preserving geometry and rotation.
 */
function renderPdfShape(
  page: PDFPage,
  el: ShapeDesignElement,
  canvasX: number,
  canvasY: number,
  pageHeightPt: number,
  x: number,
  y: number,
  w: number,
  h: number,
  opacity: number
) {
  const hasFill = el.fill && el.fill !== "transparent";
  const hasStroke = el.stroke && el.stroke !== "transparent" && el.strokeWidth > 0;

  if (!hasFill && !hasStroke) return;

  const fillColor = hasFill ? hexToPdfRgb(el.fill) : undefined;
  const strokeColor = hasStroke ? hexToPdfRgb(el.stroke) : undefined;
  const borderWidth = hasStroke ? el.strokeWidth : undefined;
  const rotation = el.transform.rotation || 0;
  const cx = canvasX + w / 2;
  const cy = canvasY + h / 2;

  switch (el.shapeType) {
    case "triangle": {
      const svgPath = buildClosedPolygonSvgPath(
        [
          [canvasX + w / 2, canvasY],
          [canvasX + w, canvasY + h],
          [canvasX, canvasY + h],
        ],
        cx,
        cy,
        rotation
      );
      page.drawSvgPath(svgPath, {
        x: 0,
        y: pageHeightPt,
        color: fillColor,
        borderColor: strokeColor,
        borderWidth,
        opacity,
        borderOpacity: opacity,
      });
      break;
    }
    case "star": {
      const outerR = Math.min(w, h) / 2;
      const innerR = outerR * 0.45;
      const pts: Array<[number, number]> = [];
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const angle = (i * Math.PI) / 5 - Math.PI / 2;
        pts.push([cx + Math.cos(angle) * r, cy + Math.sin(angle) * r]);
      }
      const svgPath = buildClosedPolygonSvgPath(pts, cx, cy, rotation);
      page.drawSvgPath(svgPath, {
        x: 0,
        y: pageHeightPt,
        color: fillColor,
        borderColor: strokeColor,
        borderWidth,
        opacity,
        borderOpacity: opacity,
      });
      break;
    }
    case "rect": {
      if (rotation !== 0) {
        const svgPath = buildClosedPolygonSvgPath(
          [
            [canvasX, canvasY],
            [canvasX + w, canvasY],
            [canvasX + w, canvasY + h],
            [canvasX, canvasY + h],
          ],
          cx,
          cy,
          rotation
        );
        page.drawSvgPath(svgPath, {
          x: 0,
          y: pageHeightPt,
          color: fillColor,
          borderColor: strokeColor,
          borderWidth,
          opacity,
          borderOpacity: opacity,
        });
      } else {
        page.drawRectangle({
          x,
          y,
          width: w,
          height: h,
          color: fillColor,
          borderColor: strokeColor,
          borderWidth,
          opacity,
        });
      }
      break;
    }
    case "circle":
    case "ellipse": {
      if (rotation !== 0 && el.shapeType === "ellipse" && Math.abs(w - h) > 0.5) {
        const rx = w / 2;
        const ry = h / 2;
        const k = 0.5522847498;
        const p0 = rotatePoint2D(cx, cy - ry, cx, cy, rotation);
        const c1 = rotatePoint2D(cx + rx * k, cy - ry, cx, cy, rotation);
        const c2 = rotatePoint2D(cx + rx, cy - ry * k, cx, cy, rotation);
        const p1 = rotatePoint2D(cx + rx, cy, cx, cy, rotation);
        const c3 = rotatePoint2D(cx + rx, cy + ry * k, cx, cy, rotation);
        const c4 = rotatePoint2D(cx + rx * k, cy + ry, cx, cy, rotation);
        const p2 = rotatePoint2D(cx, cy + ry, cx, cy, rotation);
        const c5 = rotatePoint2D(cx - rx * k, cy + ry, cx, cy, rotation);
        const c6 = rotatePoint2D(cx - rx, cy + ry * k, cx, cy, rotation);
        const p3 = rotatePoint2D(cx - rx, cy, cx, cy, rotation);
        const c7 = rotatePoint2D(cx - rx, cy - ry * k, cx, cy, rotation);
        const c8 = rotatePoint2D(cx - rx * k, cy - ry, cx, cy, rotation);
        const svgPath = `M ${p0[0].toFixed(3)} ${p0[1].toFixed(3)} C ${c1[0].toFixed(3)} ${c1[1].toFixed(3)}, ${c2[0].toFixed(3)} ${c2[1].toFixed(3)}, ${p1[0].toFixed(3)} ${p1[1].toFixed(3)} C ${c3[0].toFixed(3)} ${c3[1].toFixed(3)}, ${c4[0].toFixed(3)} ${c4[1].toFixed(3)}, ${p2[0].toFixed(3)} ${p2[1].toFixed(3)} C ${c5[0].toFixed(3)} ${c5[1].toFixed(3)}, ${c6[0].toFixed(3)} ${c6[1].toFixed(3)}, ${p3[0].toFixed(3)} ${p3[1].toFixed(3)} C ${c7[0].toFixed(3)} ${c7[1].toFixed(3)}, ${c8[0].toFixed(3)} ${c8[1].toFixed(3)}, ${p0[0].toFixed(3)} ${p0[1].toFixed(3)} Z`;
        page.drawSvgPath(svgPath, {
          x: 0,
          y: pageHeightPt,
          color: fillColor,
          borderColor: strokeColor,
          borderWidth,
          opacity,
          borderOpacity: opacity,
        });
      } else {
        const xRadius = w / 2;
        const yRadius = h / 2;
        page.drawEllipse({
          x: x + xRadius,
          y: y + yRadius,
          xScale: xRadius,
          yScale: yRadius,
          color: fillColor,
          borderColor: strokeColor,
          borderWidth,
          opacity,
        });
      }
      break;
    }
    case "line":
    case "divider": {
      const [sx, sy] = rotatePoint2D(canvasX, cy, cx, cy, rotation);
      const [ex, ey] = rotatePoint2D(canvasX + w, cy, cx, cy, rotation);
      page.drawLine({
        start: { x: sx, y: pageHeightPt - sy },
        end: { x: ex, y: pageHeightPt - ey },
        color: strokeColor || fillColor,
        thickness: borderWidth || 1,
        opacity,
      });
      break;
    }
    default:
      page.drawRectangle({
        x,
        y,
        width: w,
        height: h,
        color: fillColor,
        borderColor: strokeColor,
        borderWidth,
        opacity,
      });
  }
}

/**
 * Draws vector typography on PDF page.
 */
function renderPdfText(
  page: PDFPage,
  el: TextDesignElement,
  fonts: FontBundle,
  x: number,
  topY: number, // PDF coordinate of top edge
  w: number,
  h: number,
  opacity: number
) {
  const font = resolvePdfFont(fonts, el.fontFamily, el.fontWeight, el.fontStyle);
  const fontSize = el.fontSize;
  const textColor = hexToPdfRgb(el.fill || "#0f172a");
  const lineHeight = fontSize * (el.lineHeight || 1.25);

  const rawLines = (el.text || "").split("\n");
  const totalTextHeight = rawLines.length * lineHeight;

  let startY = topY - fontSize; // baseline offset
  if (el.verticalAlign === "middle") {
    startY = topY - Math.max(0, (h - totalTextHeight) / 2) - fontSize;
  } else if (el.verticalAlign === "bottom") {
    startY = topY - Math.max(0, h - totalTextHeight) - fontSize;
  }

  rawLines.forEach((line, idx) => {
    let lineToDraw = line;
    if (el.textTransform === "uppercase") lineToDraw = line.toUpperCase();
    else if (el.textTransform === "lowercase") lineToDraw = line.toLowerCase();

    // Calculate line width for alignment
    const textWidth = font.widthOfTextAtSize(lineToDraw, fontSize);
    let lineX = x;
    if (el.align === "center") {
      lineX = x + (w - textWidth) / 2;
    } else if (el.align === "right") {
      lineX = x + (w - textWidth);
    }

    const currentY = startY - idx * lineHeight;

    try {
      page.drawText(lineToDraw, {
        x: lineX,
        y: currentY,
        size: fontSize,
        font,
        color: textColor,
        opacity,
      });

      // Underline support
      if (el.textDecoration === "underline") {
        page.drawLine({
          start: { x: lineX, y: currentY - 2 },
          end: { x: lineX + textWidth, y: currentY - 2 },
          color: textColor,
          thickness: Math.max(0.75, fontSize * 0.05),
          opacity,
        });
      }
    } catch {
      // Fallback if glyph encoding issue occurs in standard font
      page.drawText(lineToDraw.replace(/[^\x00-\x7F]/g, "?"), {
        x: lineX,
        y: currentY,
        size: fontSize,
        font: fonts.regular,
        color: textColor,
        opacity,
      });
    }
  });
}

/**
 * Renders Unicode/Indic/RTL text to a high-DPI transparent PNG using browser
 * HarfBuzz/font shaping so non-WinAnsi scripts export accurately in PDFs.
 */
async function renderUnicodeTextToTransparentPngBytes(
  el: TextDesignElement,
  widthPt: number,
  heightPt: number,
  dpi: number = 300,
  padPt: number = 4
): Promise<Uint8Array | null> {
  if (typeof window === "undefined" || widthPt <= 0 || heightPt <= 0) {
    return null;
  }

  const scale = dpi / 72;
  const padPx = Math.round(padPt * scale);
  const wPx = Math.max(1, Math.ceil(widthPt * scale));
  const hPx = Math.max(1, Math.ceil(heightPt * scale));

  const canvas = window.document.createElement("canvas");
  canvas.width = wPx + padPx * 2;
  canvas.height = hPx + padPx * 2;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    releaseCanvasBuffer(canvas);
    return null;
  }

  try {
    drawStyledTextOnCanvas2D(ctx, el, padPx, padPx, wPx, hPx, scale);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/png")
    );
    if (!blob) return null;
    const buffer = await blob.arrayBuffer();
    return new Uint8Array(buffer);
  } finally {
    releaseCanvasBuffer(canvas);
  }
}

/**
 * Draws raster image asset on PDF page.
 */
async function renderPdfImage(
  pdfDoc: PDFDocument,
  page: PDFPage,
  el: ImageDesignElement,
  doc: DesignDocument,
  x: number,
  y: number,
  w: number,
  h: number,
  opacity: number
) {
  if (el.isPlaceholder && !el.keepBlankFrameInExport) {
    return;
  }

  const asset = doc.assets[el.assetId];
  if (!asset?.url) return;

  const isSvgOrFlipped =
    asset.type === "svg" ||
    asset.mimeType === "image/svg+xml" ||
    asset.mimeType === "image/webp" ||
    asset.url.startsWith("data:image/svg+xml") ||
    asset.url.startsWith("data:image/webp") ||
    Boolean(el.flipX || el.flipY);

  // For SVG vector elements, flipped ornaments, or masked/rounded/bordered/zoomed images,
  // render this image element into a transparent 300 DPI PNG so the PDF preserves
  // exact vector geometry, flipping, clipping, and border styling.
  if ((isSvgOrFlipped || hasCustomImageStyling(el)) && typeof window !== "undefined") {
    const maskedBytes = await renderMaskedImageToTransparentPngBytes(
      el,
      asset.url,
      w,
      h,
      300
    );
    if (maskedBytes) {
      const embMasked = await pdfDoc.embedPng(maskedBytes);
      const padPt = Math.ceil(Math.max(0, ((el.borderWidth || 0) * 300) / 72)) * (72 / 300);
      page.drawImage(embMasked, {
        x: x - padPt,
        y: y - padPt,
        width: w + padPt * 2,
        height: h + padPt * 2,
        opacity,
      });
      return;
    }
  }

  const embeddedImg = await embedAssetImage(pdfDoc, asset.url);
  if (!embeddedImg) return;

  const imgW = embeddedImg.width;
  const imgH = embeddedImg.height;

  let renderX = x;
  let renderY = y;
  let renderW = w;
  let renderH = h;

  if (el.fit === "contain") {
    const scale = Math.min(w / imgW, h / imgH);
    renderW = imgW * scale;
    renderH = imgH * scale;
    renderX = x + (w - renderW) / 2;
    renderY = y + (h - renderH) / 2;
  } else if (el.fit === "cover") {
    const scale = Math.max(w / imgW, h / imgH);
    renderW = imgW * scale;
    renderH = imgH * scale;
    renderX = x + (w - renderW) / 2;
    renderY = y + (h - renderH) / 2;
  }

  page.drawImage(embeddedImg, {
    x: renderX,
    y: renderY,
    width: renderW,
    height: renderH,
    opacity,
  });
}
