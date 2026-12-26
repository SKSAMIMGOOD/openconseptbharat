/**
 * Design Studio — Raster (PNG / JPG) Rendering Adapter
 *
 * Renders an engine-independent DesignDocument page directly to an HTMLCanvasElement
 * using standard 2D Canvas API at exact physical DPI resolution.
 * Completely independent of the interactive Konva stage.
 */

import type {
  DesignDocument,
  DesignPage,
  DesignElement,
  TextDesignElement,
  ImageDesignElement,
  ShapeDesignElement,
} from "../../../types/design-studio.ts";
import { mmToPixels, mmToPoints } from "../../../constants/design-dimensions.ts";
import { parseColor } from "./color-utils.ts";
import { releaseCanvasBuffer } from "../../utils/memory.ts";
import {
  buildImageMaskPath2D,
  calculateMaskedImageDrawRect,
  resolveClampedCornerRadius,
  resolveEffectiveImageShape,
} from "../image-mask.ts";
import {
  buildFontFallbackStack,
  detectScriptsInText,
  ensureDocumentFontsLoaded,
  hasRtlScript,
} from "../multilingual.ts";
import { drawStyledTextOnCanvas2D } from "../text-effects.ts";

/**
 * Converts a Blob to a base64 Data URL as a resilient fallback for blob: URLs.
 */
function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Failed to read image blob"));
    reader.readAsDataURL(blob);
  });
}

function loadImageDirect(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") {
      resolve(null);
      return;
    }
    const img = new Image();
    if (url.startsWith("http://") || url.startsWith("https://")) {
      img.crossOrigin = "anonymous";
    }
    img.onload = async () => {
      try {
        if (typeof img.decode === "function") {
          await img.decode();
        }
      } catch {
        // Some SVG/data URLs may reject decode() despite being ready after onload
      }
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

/**
 * Loads and decodes an HTMLImageElement from a URL safely, with a fetch/DataURL
 * fallback for local blob: URLs.
 */
async function loadImageElement(url: string): Promise<HTMLImageElement | null> {
  if (!url) return null;
  const direct = await loadImageDirect(url);
  if (direct) return direct;

  if (typeof window !== "undefined" && (url.startsWith("blob:") || url.startsWith("/"))) {
    try {
      const res = await fetch(url);
      if (res.ok) {
        const blob = await res.blob();
        const dataUrl = await blobToDataUrl(blob);
        return await loadImageDirect(dataUrl);
      }
    } catch {
      // Fall through to null
    }
  }
  return null;
}

/**
 * Renders a single DesignPage onto an offscreen/in-memory canvas at specified DPI.
 */
export async function renderPageToCanvas(
  document: DesignDocument,
  page: DesignPage,
  dpi: number = 300,
  options?: {
    transparentBackground?: boolean;
    backgroundColor?: string;
  }
): Promise<HTMLCanvasElement> {
  const isLandscape = document.orientation === "landscape";
  const physWidthMm = isLandscape ? Math.max(document.dimensions.widthMm, document.dimensions.heightMm) : Math.min(document.dimensions.widthMm, document.dimensions.heightMm);
  const physHeightMm = isLandscape ? Math.min(document.dimensions.widthMm, document.dimensions.heightMm) : Math.max(document.dimensions.widthMm, document.dimensions.heightMm);

  // Logical page size in points (72 DPI)
  const logicalWidthPt = mmToPoints(physWidthMm);
  const logicalHeightPt = mmToPoints(physHeightMm);

  // Physical pixel dimensions
  const pixelWidth = mmToPixels(physWidthMm, dpi);
  const pixelHeight = mmToPixels(physHeightMm, dpi);

  await ensureDocumentFontsLoaded(document);

  const canvas = window.document.createElement("canvas");
  canvas.width = pixelWidth;
  canvas.height = pixelHeight;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Unable to obtain 2D canvas context for rendering.");
  }

  // Scaling factor: logical points (72 pt/in) -> raster pixels (dpi px/in)
  const scale = dpi / 72;

  // 1. Render Background
  const bg = page.background;
  if (!options?.transparentBackground) {
    if (bg.type === "solid") {
      ctx.fillStyle = bg.color || "#ffffff";
      ctx.fillRect(0, 0, pixelWidth, pixelHeight);
    } else if (bg.type === "gradient" && bg.gradient) {
      const angleRad = (bg.gradient.angleDegrees * Math.PI) / 180;
      // Calculate linear gradient coordinates
      const cx = pixelWidth / 2;
      const cy = pixelHeight / 2;
      const length = Math.sqrt(pixelWidth * pixelWidth + pixelHeight * pixelHeight);
      const x0 = cx - (Math.cos(angleRad) * length) / 2;
      const y0 = cy - (Math.sin(angleRad) * length) / 2;
      const x1 = cx + (Math.cos(angleRad) * length) / 2;
      const y1 = cy + (Math.sin(angleRad) * length) / 2;

      const grad = ctx.createLinearGradient(x0, y0, x1, y1);
      bg.gradient.colorStops.forEach((stop) => {
        grad.addColorStop(Math.min(1, Math.max(0, stop.offset)), stop.color);
      });
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, pixelWidth, pixelHeight);
    } else if (bg.type === "image" && bg.assetId && document.assets[bg.assetId]) {
      const asset = document.assets[bg.assetId];
      const img = await loadImageElement(asset.url);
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
      ctx.fillStyle = options?.backgroundColor || "#ffffff";
      ctx.fillRect(0, 0, pixelWidth, pixelHeight);
    }
  } else {
    // If transparent is requested, clear the rect
    ctx.clearRect(0, 0, pixelWidth, pixelHeight);
  }

  // 2. Render Elements sorted by zIndex
  const sortedElements = [...page.elements]
    .filter((el) => el.visible)
    .sort((a, b) => a.zIndex - b.zIndex);

  for (const el of sortedElements) {
    ctx.save();

    const t = el.transform;
    const elX = t.x * scale;
    const elY = t.y * scale;
    const elW = t.width * (t.scaleX ?? 1) * scale;
    const elH = t.height * (t.scaleY ?? 1) * scale;

    ctx.globalAlpha = Math.min(1, Math.max(0, el.opacity ?? 1));

    // Handle rotation around center if rotation != 0
    if (t.rotation && t.rotation !== 0) {
      const cx = elX + elW / 2;
      const cy = elY + elH / 2;
      ctx.translate(cx, cy);
      ctx.rotate((t.rotation * Math.PI) / 180);
      ctx.translate(-cx, -cy);
    }

    if (el.type === "shape") {
      renderShape(ctx, el, elX, elY, elW, elH, scale);
    } else if (el.type === "text") {
      renderText(ctx, el, elX, elY, elW, elH, scale);
    } else if (el.type === "image") {
      await renderImage(ctx, el, document, elX, elY, elW, elH, scale);
    }

    ctx.restore();
  }

  return canvas;
}

/**
 * Renders a vector shape element onto the 2D context.
 */
function renderShape(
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
      const rx = w / 2;
      const ry = h / 2;
      ctx.ellipse(x + rx, y + ry, rx, ry, 0, 0, Math.PI * 2);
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
      // Basic 5-point star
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

  if (el.fill && el.fill !== "transparent") {
    ctx.fill();
  }
  if (el.stroke && el.stroke !== "transparent" && el.strokeWidth > 0) {
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Renders typography element onto the 2D context.
 */
function renderText(
  ctx: CanvasRenderingContext2D,
  el: TextDesignElement,
  x: number,
  y: number,
  w: number,
  h: number,
  scale: number
) {
  drawStyledTextOnCanvas2D(ctx, el, x, y, w, h, scale);
}

/**
 * Renders bitmap/asset image element.
 */
async function renderImage(
  ctx: CanvasRenderingContext2D,
  el: ImageDesignElement,
  doc: DesignDocument,
  x: number,
  y: number,
  w: number,
  h: number,
  scale: number = 1
) {
  if (el.isPlaceholder && !el.keepBlankFrameInExport) {
    return;
  }

  const asset = doc.assets[el.assetId];
  if (!asset?.url) {
    throw new Error(
      `Missing image asset "${el.name || el.assetId}" during raster export.`
    );
  }

  const img = await loadImageElement(asset.url);
  if (!img) {
    throw new Error(
      `Unable to load image "${asset.name || el.name || el.assetId}" for raster export.`
    );
  }

  const effectiveShape = resolveEffectiveImageShape(el);
  const clampedRadius = resolveClampedCornerRadius(
    w,
    h,
    (el.borderRadius || 0) * scale
  );

  // Optional drop shadow behind masked frame
  if (el.imageShadow?.enabled) {
    ctx.save();
    ctx.shadowColor = el.imageShadow.color || "#0f172a";
    ctx.shadowOffsetX = (el.imageShadow.offsetX ?? 2) * scale;
    ctx.shadowOffsetY = (el.imageShadow.offsetY ?? 2) * scale;
    ctx.shadowBlur = Math.max(0, (el.imageShadow.blur ?? 4) * scale);
    ctx.globalAlpha = el.imageShadow.opacity ?? 0.35;
    buildImageMaskPath2D(ctx, w, h, effectiveShape, clampedRadius, x, y);
    ctx.fillStyle = "#000000";
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  buildImageMaskPath2D(ctx, w, h, effectiveShape, clampedRadius, x, y);
  ctx.clip();

  // Draw image with fit, zoom & internal offset
  const imgW = img.naturalWidth || img.width;
  const imgH = img.naturalHeight || img.height;
  const drawRect = calculateMaskedImageDrawRect(
    w,
    h,
    imgW,
    imgH,
    el.fit || "contain",
    el.imageZoom,
    el.imageOffsetX,
    el.imageOffsetY
  );
  if (el.flipX || el.flipY) {
    const cx = x + drawRect.x + drawRect.width / 2;
    const cy = y + drawRect.y + drawRect.height / 2;
    ctx.translate(cx, cy);
    ctx.scale(el.flipX ? -1 : 1, el.flipY ? -1 : 1);
    ctx.drawImage(
      img,
      -drawRect.width / 2,
      -drawRect.height / 2,
      drawRect.width,
      drawRect.height
    );
  } else {
    ctx.drawImage(
      img,
      x + drawRect.x,
      y + drawRect.y,
      drawRect.width,
      drawRect.height
    );
  }

  ctx.restore();

  // Optional shape-matching border
  const borderW = Math.max(0, (el.borderWidth || 0) * scale);
  if (borderW > 0) {
    ctx.save();
    ctx.globalAlpha = (el.opacity ?? 1) * (el.borderOpacity ?? 1);
    buildImageMaskPath2D(ctx, w, h, effectiveShape, clampedRadius, x, y);
    ctx.strokeStyle = el.borderColor || "#0f172a";
    ctx.lineWidth = borderW;
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * Renders a single masked & bordered ImageDesignElement onto a transparent
 * offscreen canvas at target DPI and returns PNG bytes (used by PDF export).
 */
export async function renderMaskedImageToTransparentPngBytes(
  el: ImageDesignElement,
  assetUrl: string,
  widthPt: number,
  heightPt: number,
  dpi: number = 300
): Promise<Uint8Array | null> {
  if (typeof window === "undefined") return null;

  const img = await loadImageElement(assetUrl);
  if (!img) return null;

  const scale = dpi / 72;
  const padPx = Math.ceil(Math.max(0, (el.borderWidth || 0) * scale));
  const wPx = Math.max(1, Math.round(widthPt * scale));
  const hPx = Math.max(1, Math.round(heightPt * scale));

  const canvas = window.document.createElement("canvas");
  canvas.width = wPx + padPx * 2;
  canvas.height = hPx + padPx * 2;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    releaseCanvasBuffer(canvas);
    return null;
  }

  try {
    const effectiveShape = resolveEffectiveImageShape(el);
    const clampedRadius = resolveClampedCornerRadius(
      wPx,
      hPx,
      (el.borderRadius || 0) * scale
    );

    ctx.save();
    buildImageMaskPath2D(ctx, wPx, hPx, effectiveShape, clampedRadius, padPx, padPx);
    ctx.clip();

    const imgW = img.naturalWidth || img.width;
    const imgH = img.naturalHeight || img.height;
    const drawRect = calculateMaskedImageDrawRect(
      wPx,
      hPx,
      imgW,
      imgH,
      el.fit || "contain",
      el.imageZoom,
      el.imageOffsetX,
      el.imageOffsetY
    );
    if (el.flipX || el.flipY) {
      const cx = padPx + drawRect.x + drawRect.width / 2;
      const cy = padPx + drawRect.y + drawRect.height / 2;
      ctx.translate(cx, cy);
      ctx.scale(el.flipX ? -1 : 1, el.flipY ? -1 : 1);
      ctx.drawImage(
        img,
        -drawRect.width / 2,
        -drawRect.height / 2,
        drawRect.width,
        drawRect.height
      );
    } else {
      ctx.drawImage(
        img,
        padPx + drawRect.x,
        padPx + drawRect.y,
        drawRect.width,
        drawRect.height
      );
    }
    ctx.restore();

    const borderW = Math.max(0, (el.borderWidth || 0) * scale);
    if (borderW > 0) {
      ctx.save();
      ctx.globalAlpha = (el.opacity ?? 1) * (el.borderOpacity ?? 1);
      buildImageMaskPath2D(ctx, wPx, hPx, effectiveShape, clampedRadius, padPx, padPx);
      ctx.strokeStyle = el.borderColor || "#0f172a";
      ctx.lineWidth = borderW;
      ctx.stroke();
      ctx.restore();
    }

    const blob = await canvasToBlobAsync(canvas, "image/png");
    const buf = await blob.arrayBuffer();
    return new Uint8Array(buf);
  } finally {
    releaseCanvasBuffer(canvas);
  }
}

/**
 * Converts rendered canvas into a Blob (PNG or JPEG).
 */
export function canvasToBlobAsync(
  canvas: HTMLCanvasElement,
  mimeType: "image/png" | "image/jpeg",
  quality: number = 0.95
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error(`Failed to encode canvas to ${mimeType}`));
      },
      mimeType,
      quality
    );
  });
}
