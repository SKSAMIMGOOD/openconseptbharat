/**
 * Bulk ID Card Maker — High-Resolution Card Renderer
 *
 * Dedicated 2D Canvas renderer for bulk preview & export that preserves:
 * - Exact physical dimensions & DPI scaling (mmToPixels / dpi / 72)
 * - Word-wrapping, multiline, alignment, & Unicode (Bengali/Hindi/English) shaping
 * - Image `cropRect` zoom/pan overrides & scaled `borderRadius` clipping
 * - Leaves `src/lib/design-studio/export/raster-adapter.ts` untouched
 */

import type {
  DesignDocument,
  DesignPage,
  ImageDesignElement,
  ShapeDesignElement,
  TextDesignElement,
} from "../../types/design-studio";
import { mmToPixels } from "../../constants/design-dimensions.ts";

export async function ensureBulkFontsLoaded(): Promise<void> {
  if (typeof window !== "undefined" && window.document?.fonts?.ready) {
    try {
      await window.document.fonts.ready;
    } catch {
      // Ignore font-ready rejection
    }
  }
}

function loadHtmlImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function wrapParagraphLines(
  ctx: CanvasRenderingContext2D,
  paragraph: string,
  maxWidth: number
): string[] {
  if (!paragraph) return [""];
  if (maxWidth <= 0) return [paragraph];

  const words = paragraph.split(/(\s+)/);
  const lines: string[] = [];
  let current = "";

  for (const token of words) {
    const candidate = current + token;
    if (current !== "" && ctx.measureText(candidate).width > maxWidth) {
      lines.push(current.trimEnd());
      current = token.trimStart();
    } else {
      current = candidate;
    }
  }
  if (current !== "" || lines.length === 0) {
    lines.push(current.trimEnd());
  }
  return lines;
}

function renderBulkShape(
  ctx: CanvasRenderingContext2D,
  el: ShapeDesignElement,
  x: number,
  y: number,
  w: number,
  h: number,
  scale: number
) {
  ctx.save();
  ctx.fillStyle = el.fill || "transparent";
  ctx.strokeStyle = el.stroke || "transparent";
  ctx.lineWidth = (el.strokeWidth || 0) * scale;

  if (el.strokeDashArray && el.strokeDashArray.length > 0) {
    ctx.setLineDash(el.strokeDashArray.map((v) => v * scale));
  }

  const radius = (el.cornerRadius || 0) * scale;
  ctx.beginPath();

  switch (el.shapeType) {
    case "rect": {
      if (radius > 0 && typeof ctx.roundRect === "function") {
        ctx.roundRect(x, y, w, h, radius);
      } else {
        ctx.rect(x, y, w, h);
      }
      break;
    }
    case "circle":
    case "ellipse": {
      ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
      break;
    }
    case "line":
    case "divider": {
      ctx.moveTo(x, y + h / 2);
      ctx.lineTo(x + w, y + h / 2);
      break;
    }
    case "triangle": {
      ctx.moveTo(x + w / 2, y);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x, y + h);
      ctx.closePath();
      break;
    }
    case "star": {
      const cx = x + w / 2;
      const cy = y + h / 2;
      const outerR = Math.min(w, h) / 2;
      const innerR = outerR * 0.45;
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const angle = (i * Math.PI) / 5 - Math.PI / 2;
        const px = cx + Math.cos(angle) * r;
        const py = cy + Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      break;
    }
    default:
      ctx.rect(x, y, w, h);
  }

  if (el.fill && el.fill !== "transparent") ctx.fill();
  if (el.stroke && el.stroke !== "transparent" && el.strokeWidth > 0) ctx.stroke();
  ctx.restore();
}

function renderBulkText(
  ctx: CanvasRenderingContext2D,
  el: TextDesignElement,
  x: number,
  y: number,
  w: number,
  h: number,
  scale: number
) {
  ctx.save();
  const fontSizePx = el.fontSize * scale;
  const fontStyle = el.fontStyle === "italic" ? "italic" : "normal";
  const fontWeight = el.fontWeight || "normal";
  const fontFamily = el.fontFamily || "Inter, sans-serif";

  ctx.font = `${fontStyle} ${fontWeight} ${fontSizePx}px ${fontFamily}`;
  ctx.fillStyle = el.fill || "#0f172a";
  ctx.textBaseline = "top";

  if ("letterSpacing" in ctx && el.letterSpacing) {
    (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing =
      `${el.letterSpacing * scale}px`;
  }

  let textAlign: CanvasTextAlign = "left";
  let offsetX = 0;
  if (el.align === "center") {
    textAlign = "center";
    offsetX = w / 2;
  } else if (el.align === "right") {
    textAlign = "right";
    offsetX = w;
  }
  ctx.textAlign = textAlign;

  const transformedParagraphs = (el.text || "").split("\n").map((line) => {
    if (el.textTransform === "uppercase") return line.toUpperCase();
    if (el.textTransform === "lowercase") return line.toLowerCase();
    if (el.textTransform === "capitalize") {
      return line.replace(/\b\w/g, (c) => c.toUpperCase());
    }
    return line;
  });

  const wrappedLines: string[] = [];
  for (const para of transformedParagraphs) {
    wrappedLines.push(...wrapParagraphLines(ctx, para, w));
  }

  const lineHeightPx = fontSizePx * (el.lineHeight || 1.25);
  const totalHeight = wrappedLines.length * lineHeightPx;

  let startY = y;
  if (el.verticalAlign === "middle") {
    startY = y + Math.max(0, (h - totalHeight) / 2);
  } else if (el.verticalAlign === "bottom") {
    startY = y + Math.max(0, h - totalHeight);
  }

  wrappedLines.forEach((line, idx) => {
    const lineY = startY + idx * lineHeightPx;
    ctx.fillText(line, x + offsetX, lineY);

    if (el.textDecoration === "underline" || el.textDecoration === "line-through") {
      const textW = ctx.measureText(line).width;
      let lineStartX = x + offsetX;
      if (textAlign === "center") lineStartX -= textW / 2;
      else if (textAlign === "right") lineStartX -= textW;

      const decoY =
        el.textDecoration === "underline"
          ? lineY + fontSizePx * 1.05
          : lineY + fontSizePx * 0.52;
      ctx.lineWidth = Math.max(1, fontSizePx * 0.06);
      ctx.strokeStyle = el.fill || "#0f172a";
      ctx.beginPath();
      ctx.moveTo(lineStartX, decoY);
      ctx.lineTo(lineStartX + textW, decoY);
      ctx.stroke();
    }
  });

  ctx.restore();
}

async function renderBulkImage(
  ctx: CanvasRenderingContext2D,
  el: ImageDesignElement,
  doc: DesignDocument,
  x: number,
  y: number,
  w: number,
  h: number,
  scale: number
) {
  const asset = doc.assets[el.assetId];
  const img = asset?.url ? await loadHtmlImage(asset.url) : null;

  ctx.save();
  const radius = (el.borderRadius || 0) * scale;
  ctx.beginPath();
  if (radius > 0 && typeof ctx.roundRect === "function") {
    ctx.roundRect(x, y, w, h, radius);
  } else {
    ctx.rect(x, y, w, h);
  }
  ctx.clip();

  if (!img) {
    ctx.fillStyle = "#f1f5f9";
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 1;
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);
    ctx.restore();
    return;
  }

  const natW = img.naturalWidth || img.width;
  const natH = img.naturalHeight || img.height;

  const sx = el.cropRect ? Math.max(0, el.cropRect.x) : 0;
  const sy = el.cropRect ? Math.max(0, el.cropRect.y) : 0;
  const sw = el.cropRect ? Math.max(1, Math.min(natW - sx, el.cropRect.width)) : natW;
  const sh = el.cropRect ? Math.max(1, Math.min(natH - sy, el.cropRect.height)) : natH;

  if (el.fit === "cover") {
    const s = Math.max(w / sw, h / sh);
    const rw = sw * s;
    const rh = sh * s;
    ctx.drawImage(img, sx, sy, sw, sh, x + (w - rw) / 2, y + (h - rh) / 2, rw, rh);
  } else if (el.fit === "contain") {
    const s = Math.min(w / sw, h / sh);
    const rw = sw * s;
    const rh = sh * s;
    ctx.drawImage(img, sx, sy, sw, sh, x + (w - rw) / 2, y + (h - rh) / 2, rw, rh);
  } else {
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  }

  ctx.restore();
}

/**
 * Renders a personalized DesignPage onto an HTMLCanvasElement at the target DPI.
 */
export async function renderBulkCardPageToCanvas(
  document: DesignDocument,
  page: DesignPage,
  dpi: number = 300
): Promise<HTMLCanvasElement> {
  if (typeof window === "undefined") {
    throw new Error("Canvas rendering requires a browser environment.");
  }

  await ensureBulkFontsLoaded();

  const isLandscape = document.orientation === "landscape";
  const physWidthMm = isLandscape
    ? Math.max(document.dimensions.widthMm, document.dimensions.heightMm)
    : Math.min(document.dimensions.widthMm, document.dimensions.heightMm);
  const physHeightMm = isLandscape
    ? Math.min(document.dimensions.widthMm, document.dimensions.heightMm)
    : Math.max(document.dimensions.widthMm, document.dimensions.heightMm);

  const pixelWidth = mmToPixels(physWidthMm, dpi);
  const pixelHeight = mmToPixels(physHeightMm, dpi);
  const scale = dpi / 72;

  const canvas = window.document.createElement("canvas");
  canvas.width = pixelWidth;
  canvas.height = pixelHeight;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Unable to obtain 2D canvas context.");
  }

  // 1. Background
  const bg = page.background;
  if (bg.type === "solid") {
    ctx.fillStyle = bg.color || "#ffffff";
    ctx.fillRect(0, 0, pixelWidth, pixelHeight);
  } else if (bg.type === "gradient" && bg.gradient) {
    const angleRad = (bg.gradient.angleDegrees * Math.PI) / 180;
    const cx = pixelWidth / 2;
    const cy = pixelHeight / 2;
    const len = Math.sqrt(pixelWidth * pixelWidth + pixelHeight * pixelHeight);
    const grad = ctx.createLinearGradient(
      cx - (Math.cos(angleRad) * len) / 2,
      cy - (Math.sin(angleRad) * len) / 2,
      cx + (Math.cos(angleRad) * len) / 2,
      cy + (Math.sin(angleRad) * len) / 2
    );
    bg.gradient.colorStops.forEach((s) =>
      grad.addColorStop(Math.min(1, Math.max(0, s.offset)), s.color)
    );
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, pixelWidth, pixelHeight);
  } else if (bg.type === "image" && bg.assetId && document.assets[bg.assetId]) {
    const img = await loadHtmlImage(document.assets[bg.assetId].url);
    if (img) {
      ctx.save();
      if (bg.opacity !== undefined) ctx.globalAlpha = bg.opacity;
      ctx.drawImage(img, 0, 0, pixelWidth, pixelHeight);
      ctx.restore();
    } else {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, pixelWidth, pixelHeight);
    }
  } else {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, pixelWidth, pixelHeight);
  }

  // 2. Elements sorted by zIndex
  const sorted = [...page.elements]
    .filter((el) => el.visible)
    .sort((a, b) => a.zIndex - b.zIndex);

  for (const el of sorted) {
    ctx.save();
    const t = el.transform;
    const elX = t.x * scale;
    const elY = t.y * scale;
    const elW = t.width * (t.scaleX ?? 1) * scale;
    const elH = t.height * (t.scaleY ?? 1) * scale;

    ctx.globalAlpha = Math.min(1, Math.max(0, el.opacity ?? 1));

    if (t.rotation && t.rotation !== 0) {
      const cx = elX + elW / 2;
      const cy = elY + elH / 2;
      ctx.translate(cx, cy);
      ctx.rotate((t.rotation * Math.PI) / 180);
      ctx.translate(-cx, -cy);
    }

    if (el.type === "shape") {
      renderBulkShape(ctx, el, elX, elY, elW, elH, scale);
    } else if (el.type === "text") {
      renderBulkText(ctx, el, elX, elY, elW, elH, scale);
    } else if (el.type === "image") {
      await renderBulkImage(ctx, el, document, elX, elY, elW, elH, scale);
    }

    ctx.restore();
  }

  return canvas;
}
