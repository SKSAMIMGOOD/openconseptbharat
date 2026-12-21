/**
 * Design Studio — Shared Non-Destructive Image Mask Geometry & Positioning
 *
 * Pure mathematical geometry and Canvas 2D path builder shared across:
 * - React Konva live preview (`ImageElementRenderer`)
 * - High-resolution raster PNG/JPEG export (`raster-adapter`)
 * - PDF export (`pdf-adapter`)
 * - Print Sheet & Bulk ID Card rendering
 */

import type { ImageDesignElement, ImageShapeType } from "../../types/design-studio.ts";
import { calculateImageFitDimensions } from "./coordinate-converter.ts";

export interface ImageShapeOption {
  id: ImageShapeType;
  label: string;
}

export const IMAGE_SHAPE_OPTIONS: readonly ImageShapeOption[] = [
  { id: "rectangle", label: "Original" },
  { id: "rounded-rectangle", label: "Rounded" },
  { id: "square", label: "Square" },
  { id: "circle", label: "Circle" },
  { id: "oval", label: "Oval" },
  { id: "triangle", label: "Triangle" },
  { id: "diamond", label: "Diamond" },
  { id: "hexagon", label: "Hexagon" },
  { id: "pentagon", label: "Pentagon" },
  { id: "shield", label: "Shield" },
  { id: "arch", label: "Arch" },
  { id: "heart", label: "Heart" },
  { id: "star", label: "Star" },
];

/**
 * Resolves the effective image shape, preserving backward compatibility for
 * older documents that only specified `borderRadius`.
 */
export function resolveEffectiveImageShape(
  el: Pick<ImageDesignElement, "imageShape" | "borderRadius">
): ImageShapeType {
  if (el.imageShape) return el.imageShape;
  if ((el.borderRadius ?? 0) > 0) return "rounded-rectangle";
  return "rectangle";
}

/**
 * Clamps corner radius to valid geometric limits [0, min(w, h) / 2].
 */
export function resolveClampedCornerRadius(
  width: number,
  height: number,
  borderRadius?: number
): number {
  const maxR = Math.max(0, Math.min(width, height) / 2);
  const raw = Number.isFinite(borderRadius) ? Number(borderRadius) : 0;
  return Math.max(0, Math.min(maxR, raw));
}

export interface Point2D {
  x: number;
  y: number;
}

/**
 * Returns polygon vertices for polygon/star image shapes in local box [ox..ox+w, oy..oy+h].
 */
export function getImageMaskPolygonVertices(
  width: number,
  height: number,
  shape: ImageShapeType,
  offsetX: number = 0,
  offsetY: number = 0
): Point2D[] {
  const cx = offsetX + width / 2;
  const cy = offsetY + height / 2;
  const rx = width / 2;
  const ry = height / 2;

  switch (shape) {
    case "triangle":
      return [
        { x: cx, y: offsetY },
        { x: offsetX + width, y: offsetY + height },
        { x: offsetX, y: offsetY + height },
      ];
    case "diamond":
      return [
        { x: cx, y: offsetY },
        { x: offsetX + width, y: cy },
        { x: cx, y: offsetY + height },
        { x: offsetX, y: cy },
      ];
    case "pentagon": {
      const pts: Point2D[] = [];
      for (let i = 0; i < 5; i++) {
        const angle = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
        pts.push({
          x: cx + rx * Math.cos(angle),
          y: cy + ry * Math.sin(angle),
        });
      }
      return pts;
    }
    case "hexagon": {
      const pts: Point2D[] = [];
      for (let i = 0; i < 6; i++) {
        const angle = -Math.PI / 2 + (i * Math.PI) / 3;
        pts.push({
          x: cx + rx * Math.cos(angle),
          y: cy + ry * Math.sin(angle),
        });
      }
      return pts;
    }
    case "star": {
      const pts: Point2D[] = [];
      const innerFactor = 0.42;
      for (let i = 0; i < 10; i++) {
        const angle = -Math.PI / 2 + (i * Math.PI) / 5;
        const factor = i % 2 === 0 ? 1 : innerFactor;
        pts.push({
          x: cx + rx * factor * Math.cos(angle),
          y: cy + ry * factor * Math.sin(angle),
        });
      }
      return pts;
    }
    default:
      return [];
  }
}

/**
 * Traces the non-destructive mask path on a Canvas 2D / Konva scene context.
 */
export function buildImageMaskPath2D(
  ctx: Pick<
    CanvasRenderingContext2D,
    "beginPath" | "moveTo" | "lineTo" | "rect" | "ellipse" | "arc" | "closePath"
  > & {
    roundRect?: (x: number, y: number, w: number, h: number, radii?: number) => void;
    bezierCurveTo?: (
      cp1x: number,
      cp1y: number,
      cp2x: number,
      cp2y: number,
      x: number,
      y: number
    ) => void;
    quadraticCurveTo?: (cpx: number, cpy: number, x: number, y: number) => void;
  },
  width: number,
  height: number,
  shape: ImageShapeType,
  cornerRadius: number = 0,
  offsetX: number = 0,
  offsetY: number = 0
): void {
  ctx.beginPath();

  if (shape === "rectangle") {
    ctx.rect(offsetX, offsetY, width, height);
    ctx.closePath();
    return;
  }

  if (shape === "square") {
    const side = Math.max(1, Math.min(width, height));
    const sx = offsetX + (width - side) / 2;
    const sy = offsetY + (height - side) / 2;
    ctx.rect(sx, sy, side, side);
    ctx.closePath();
    return;
  }

  if (shape === "arch") {
    const r = Math.min(width / 2, height * 0.48);
    ctx.moveTo(offsetX, offsetY + height);
    ctx.lineTo(offsetX, offsetY + r);
    ctx.arc(offsetX + width / 2, offsetY + r, width / 2, Math.PI, 0, false);
    ctx.lineTo(offsetX + width, offsetY + height);
    ctx.closePath();
    return;
  }

  if (shape === "shield") {
    const w = width;
    const h = height;
    ctx.moveTo(offsetX + w * 0.5, offsetY);
    ctx.lineTo(offsetX + w * 0.96, offsetY + h * 0.16);
    ctx.lineTo(offsetX + w * 0.9, offsetY + h * 0.58);
    if (typeof ctx.quadraticCurveTo === "function") {
      ctx.quadraticCurveTo(offsetX + w * 0.8, offsetY + h * 0.86, offsetX + w * 0.5, offsetY + h);
      ctx.quadraticCurveTo(offsetX + w * 0.2, offsetY + h * 0.86, offsetX + w * 0.1, offsetY + h * 0.58);
    } else {
      ctx.lineTo(offsetX + w * 0.5, offsetY + h);
      ctx.lineTo(offsetX + w * 0.1, offsetY + h * 0.58);
    }
    ctx.lineTo(offsetX + w * 0.04, offsetY + h * 0.16);
    ctx.closePath();
    return;
  }

  if (shape === "heart") {
    const w = width;
    const h = height;
    ctx.moveTo(offsetX + w * 0.5, offsetY + h * 0.95);
    if (typeof ctx.bezierCurveTo === "function") {
      ctx.bezierCurveTo(
        offsetX + w * 0.1,
        offsetY + h * 0.68,
        offsetX + w * 0.02,
        offsetY + h * 0.35,
        offsetX + w * 0.26,
        offsetY + h * 0.18
      );
      ctx.bezierCurveTo(
        offsetX + w * 0.4,
        offsetY + h * 0.08,
        offsetX + w * 0.5,
        offsetY + h * 0.22,
        offsetX + w * 0.5,
        offsetY + h * 0.32
      );
      ctx.bezierCurveTo(
        offsetX + w * 0.5,
        offsetY + h * 0.22,
        offsetX + w * 0.6,
        offsetY + h * 0.08,
        offsetX + w * 0.74,
        offsetY + h * 0.18
      );
      ctx.bezierCurveTo(
        offsetX + w * 0.98,
        offsetY + h * 0.35,
        offsetX + w * 0.9,
        offsetY + h * 0.68,
        offsetX + w * 0.5,
        offsetY + h * 0.95
      );
    } else {
      ctx.lineTo(offsetX + w * 0.08, offsetY + h * 0.35);
      ctx.lineTo(offsetX + w * 0.5, offsetY + h * 0.18);
      ctx.lineTo(offsetX + w * 0.92, offsetY + h * 0.35);
    }
    ctx.closePath();
    return;
  }

  if (shape === "rounded-rectangle") {
    const r = resolveClampedCornerRadius(width, height, cornerRadius);
    if (r <= 0) {
      ctx.rect(offsetX, offsetY, width, height);
      ctx.closePath();
      return;
    }
    if (typeof ctx.roundRect === "function") {
      ctx.roundRect(offsetX, offsetY, width, height, r);
      ctx.closePath();
      return;
    }
    ctx.moveTo(offsetX + r, offsetY);
    ctx.lineTo(offsetX + width - r, offsetY);
    ctx.arc(offsetX + width - r, offsetY + r, r, -Math.PI / 2, 0);
    ctx.lineTo(offsetX + width, offsetY + height - r);
    ctx.arc(offsetX + width - r, offsetY + height - r, r, 0, Math.PI / 2);
    ctx.lineTo(offsetX + r, offsetY + height);
    ctx.arc(offsetX + r, offsetY + height - r, r, Math.PI / 2, Math.PI);
    ctx.lineTo(offsetX, offsetY + r);
    ctx.arc(offsetX + r, offsetY + r, r, Math.PI, Math.PI * 1.5);
    ctx.closePath();
    return;
  }

  if (shape === "circle") {
    const radius = Math.max(1, Math.min(width, height) / 2);
    ctx.arc(offsetX + width / 2, offsetY + height / 2, radius, 0, Math.PI * 2);
    ctx.closePath();
    return;
  }

  if (shape === "oval") {
    ctx.ellipse(
      offsetX + width / 2,
      offsetY + height / 2,
      Math.max(1, width / 2),
      Math.max(1, height / 2),
      0,
      0,
      Math.PI * 2
    );
    ctx.closePath();
    return;
  }

  const pts = getImageMaskPolygonVertices(width, height, shape, offsetX, offsetY);
  if (pts.length > 0) {
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.closePath();
  }
}

/**
 * Calculates image draw rectangle inside the mask, accounting for fit mode,
 * internal zoom (100..300%), and internal offset (-100..100%).
 *
 * In `cover` mode, offsets are strictly bounded by overflow so empty gaps
 * are never introduced inside the mask.
 */
export function calculateMaskedImageDrawRect(
  destWidth: number,
  destHeight: number,
  srcWidth: number,
  srcHeight: number,
  fit: "contain" | "cover" | "fill" = "contain",
  imageZoom: number = 100,
  imageOffsetX: number = 0,
  imageOffsetY: number = 0
): { x: number; y: number; width: number; height: number } {
  const base = calculateImageFitDimensions(
    destWidth,
    destHeight,
    srcWidth,
    srcHeight,
    fit
  );

  const zoom = Math.max(100, Math.min(300, Number.isFinite(imageZoom) ? imageZoom : 100)) / 100;
  const offXPct = Math.max(-100, Math.min(100, Number.isFinite(imageOffsetX) ? imageOffsetX : 0)) / 100;
  const offYPct = Math.max(-100, Math.min(100, Number.isFinite(imageOffsetY) ? imageOffsetY : 0)) / 100;

  const scaledW = base.width * zoom;
  const scaledH = base.height * zoom;

  // Base centered origin inside dest box
  const centeredX = (destWidth - scaledW) / 2;
  const centeredY = (destHeight - scaledH) / 2;

  // Overflow slack (when scaled > dest) or inner slack (when scaled < dest in contain)
  const slackX =
    scaledW >= destWidth
      ? (scaledW - destWidth) / 2
      : (destWidth - scaledW) / 2;
  const slackY =
    scaledH >= destHeight
      ? (scaledH - destHeight) / 2
      : (destHeight - scaledH) / 2;

  // Positive offset moves image content right/down within bounds
  const finalX = centeredX + offXPct * slackX;
  const finalY = centeredY + offYPct * slackY;

  return {
    x: finalX,
    y: finalY,
    width: scaledW,
    height: scaledH,
  };
}

/**
 * Returns true when an ImageDesignElement has any custom mask, border, zoom, or offset
 * that requires masked rendering in PDF export.
 */
export function hasCustomImageStyling(el: ImageDesignElement): boolean {
  const shape = resolveEffectiveImageShape(el);
  return (
    shape !== "rectangle" ||
    (el.borderWidth ?? 0) > 0 ||
    (el.imageZoom ?? 100) !== 100 ||
    (el.imageOffsetX ?? 0) !== 0 ||
    (el.imageOffsetY ?? 0) !== 0 ||
    Boolean(el.imageShadow?.enabled)
  );
}
