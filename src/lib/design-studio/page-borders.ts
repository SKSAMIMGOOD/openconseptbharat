/**
 * Design Studio — Smart Page Border Designer
 *
 * Generates responsive, physical-unit-calibrated page borders using existing
 * ShapeDesignElement and local SVG ImageDesignElement primitives.
 * Adapts automatically to A4, Visiting Card, Wedding Card, ID Card, and Custom sizes.
 */

import { mmToPoints } from "../../constants/design-dimensions.ts";
import type {
  DesignAsset,
  DesignDocument,
  DesignElement,
  ImageDesignElement,
  PageBorderConfig,
  PageBorderPresetId,
  ShapeDesignElement,
} from "../../types/design-studio.ts";
import { getPageDimensionsPt } from "./coordinate-converter.ts";
import {
  VECTOR_ELEMENTS_LIBRARY,
  renderVectorSvg,
  svgToDataUrl,
} from "./vector-library.ts";

export interface PageBorderPresetMeta {
  id: PageBorderPresetId;
  label: string;
  description: string;
  defaults: Partial<PageBorderConfig>;
}

export const PAGE_BORDER_PRESETS: readonly PageBorderPresetMeta[] = [
  { id: "single", label: "Single", description: "Clean single perimeter frame", defaults: { thicknessMm: 0.8, cornerRadiusMm: 0 } },
  { id: "double", label: "Double", description: "Classic outer + inner frame", defaults: { thicknessMm: 0.9, innerSpacingMm: 2.5, cornerRadiusMm: 0 } },
  { id: "triple", label: "Triple", description: "Three-line academic border", defaults: { thicknessMm: 0.7, innerSpacingMm: 2.0, cornerRadiusMm: 0 } },
  { id: "rounded", label: "Rounded", description: "Soft rounded rectangle frame", defaults: { thicknessMm: 1.0, cornerRadiusMm: 6 } },
  { id: "dashed", label: "Dashed", description: "Clean dashed perimeter", defaults: { thicknessMm: 0.8, cornerRadiusMm: 2 } },
  { id: "dotted", label: "Dotted", description: "Fine dotted perimeter", defaults: { thicknessMm: 0.9, cornerRadiusMm: 2 } },
  { id: "corner-only", label: "Corner Only", description: "L-shaped corner brackets", defaults: { thicknessMm: 1.0, cornerSizeMm: 14 } },
  { id: "top-bottom", label: "Top & Bottom", description: "Header and footer accent bars", defaults: { thicknessMm: 2.0, showLeft: false, showRight: false } },
  { id: "royal", label: "Royal Decorative", description: "Double gold frame with corner filigree", defaults: { primaryColor: "#b45309", secondaryColor: "#f59e0b", thicknessMm: 0.9, innerSpacingMm: 2.5, cornerSizeMm: 14 } },
  { id: "floral", label: "Floral Border", description: "Double frame with floral corner accents", defaults: { primaryColor: "#be185d", secondaryColor: "#f472b6", thicknessMm: 0.8, innerSpacingMm: 2.5, cornerSizeMm: 15 } },
  { id: "geometric", label: "Geometric", description: "Crisp frame with geometric corner triangles", defaults: { primaryColor: "#1d4ed8", secondaryColor: "#0ea5e9", thicknessMm: 0.9, cornerSizeMm: 14 } },
  { id: "minimal", label: "Minimal", description: "Ultra-thin low-ink monochrome frame", defaults: { primaryColor: "#111827", secondaryColor: "#6b7280", thicknessMm: 0.4, innerSpacingMm: 1.8 } },
] as const;

export function createDefaultPageBorderConfig(doc: DesignDocument): PageBorderConfig {
  const minDimMm = Math.min(doc.dimensions.widthMm, doc.dimensions.heightMm);
  const defaultInsetMm = minDimMm <= 100 ? 4 : 10;
  return {
    presetId: "single",
    primaryColor: "#1e3a8a",
    secondaryColor: "#60a5fa",
    thicknessMm: minDimMm <= 100 ? 0.5 : 0.8,
    opacity: 1,
    cornerRadiusMm: 0,
    innerSpacingMm: minDimMm <= 100 ? 1.5 : 2.5,
    uniformInset: true,
    insetTopMm: defaultInsetMm,
    insetRightMm: defaultInsetMm,
    insetBottomMm: defaultInsetMm,
    insetLeftMm: defaultInsetMm,
    showTop: true,
    showRight: true,
    showBottom: true,
    showLeft: true,
    cornerSizeMm: minDimMm <= 100 ? 8 : 14,
    locked: false,
  };
}

function makeBorderShape(
  id: string,
  name: string,
  shapeType: ShapeDesignElement["shapeType"],
  x: number,
  y: number,
  width: number,
  height: number,
  opts: {
    fill?: string;
    stroke?: string;
    strokeWidth?: number;
    cornerRadius?: number;
    strokeDashArray?: number[];
    rotation?: number;
    opacity?: number;
    locked?: boolean;
    zIndex?: number;
  }
): ShapeDesignElement {
  return {
    id,
    name,
    type: "shape",
    shapeType,
    fill: opts.fill || "transparent",
    stroke: opts.stroke || "transparent",
    strokeWidth: opts.strokeWidth ?? 1,
    cornerRadius: opts.cornerRadius,
    strokeDashArray: opts.strokeDashArray,
    opacity: opts.opacity ?? 1,
    locked: Boolean(opts.locked),
    visible: true,
    zIndex: opts.zIndex ?? 0,
    decorationRole: "page-border",
    transform: {
      x: Number(x.toFixed(2)),
      y: Number(y.toFixed(2)),
      width: Number(Math.max(1, width).toFixed(2)),
      height: Number(Math.max(1, height).toFixed(2)),
      rotation: opts.rotation ?? 0,
      scaleX: 1,
      scaleY: 1,
    },
  };
}

/**
 * Generates and applies a responsive, duplicate-free page border to `pageId`.
 * Always replaces any existing `decorationRole === "page-border"` elements.
 */
export function applyPageBorderToDocument(
  doc: DesignDocument,
  pageId: string,
  rawConfig: PageBorderConfig
): DesignDocument {
  const { widthPt, heightPt } = getPageDimensionsPt(doc.dimensions, doc.orientation);

  // Clamp insets and thickness to valid physical bounds inside page dimensions
  const maxInsetX = Math.max(2, widthPt * 0.35);
  const maxInsetY = Math.max(2, heightPt * 0.35);

  const topPt = Math.min(maxInsetY, Math.max(0, mmToPoints(rawConfig.insetTopMm)));
  const bottomPt = Math.min(
    maxInsetY,
    Math.max(0, mmToPoints(rawConfig.uniformInset ? rawConfig.insetTopMm : rawConfig.insetBottomMm))
  );
  const leftPt = Math.min(
    maxInsetX,
    Math.max(0, mmToPoints(rawConfig.uniformInset ? rawConfig.insetTopMm : rawConfig.insetLeftMm))
  );
  const rightPt = Math.min(
    maxInsetX,
    Math.max(0, mmToPoints(rawConfig.uniformInset ? rawConfig.insetTopMm : rawConfig.insetRightMm))
  );

  const boxX = leftPt;
  const boxY = topPt;
  const boxW = Math.max(20, widthPt - leftPt - rightPt);
  const boxH = Math.max(20, heightPt - topPt - bottomPt);

  const strokePt = Math.max(0.4, Math.min(18, mmToPoints(rawConfig.thicknessMm)));
  const maxRadius = Math.min(boxW, boxH) / 2;
  const radiusPt = Math.max(0, Math.min(maxRadius, mmToPoints(rawConfig.cornerRadiusMm)));
  const spacingPt = Math.max(1.5, Math.min(Math.min(boxW, boxH) * 0.15, mmToPoints(rawConfig.innerSpacingMm)));
  const cornerPt = Math.max(8, Math.min(Math.min(boxW, boxH) * 0.3, mmToPoints(rawConfig.cornerSizeMm)));

  const prefix = `pb-${Date.now().toString(36)}`;
  const borderEls: DesignElement[] = [];
  const nextAssets: Record<string, DesignAsset> = { ...doc.assets };

  const allSidesVisible =
    rawConfig.showTop && rawConfig.showRight && rawConfig.showBottom && rawConfig.showLeft;

  const addRectOrSides = (
    suffix: string,
    rx: number,
    ry: number,
    rw: number,
    rh: number,
    color: string,
    sw: number,
    cr: number,
    dash?: number[]
  ) => {
    if (rw <= 4 || rh <= 4) return;
    if (allSidesVisible) {
      borderEls.push(
        makeBorderShape(`${prefix}-${suffix}`, "Page Border", "rect", rx, ry, rw, rh, {
          stroke: color,
          strokeWidth: sw,
          cornerRadius: cr,
          strokeDashArray: dash,
          opacity: rawConfig.opacity,
          locked: rawConfig.locked,
          zIndex: 0,
        })
      );
      return;
    }
    if (rawConfig.showTop) {
      borderEls.push(
        makeBorderShape(`${prefix}-${suffix}-t`, "Top Border", "line", rx, ry, rw, sw, {
          stroke: color,
          strokeWidth: sw,
          strokeDashArray: dash,
          opacity: rawConfig.opacity,
          locked: rawConfig.locked,
          zIndex: 0,
        })
      );
    }
    if (rawConfig.showBottom) {
      borderEls.push(
        makeBorderShape(`${prefix}-${suffix}-b`, "Bottom Border", "line", rx, ry + rh - sw, rw, sw, {
          stroke: color,
          strokeWidth: sw,
          strokeDashArray: dash,
          opacity: rawConfig.opacity,
          locked: rawConfig.locked,
          zIndex: 0,
        })
      );
    }
    if (rawConfig.showLeft) {
      borderEls.push(
        makeBorderShape(`${prefix}-${suffix}-l`, "Left Border", "rect", rx, ry, sw, rh, {
          fill: color,
          stroke: "transparent",
          strokeWidth: 0,
          opacity: rawConfig.opacity,
          locked: rawConfig.locked,
          zIndex: 0,
        })
      );
    }
    if (rawConfig.showRight) {
      borderEls.push(
        makeBorderShape(`${prefix}-${suffix}-r`, "Right Border", "rect", rx + rw - sw, ry, sw, rh, {
          fill: color,
          stroke: "transparent",
          strokeWidth: 0,
          opacity: rawConfig.opacity,
          locked: rawConfig.locked,
          zIndex: 0,
        })
      );
    }
  };

  switch (rawConfig.presetId) {
    case "single":
    case "rounded":
    case "minimal":
      addRectOrSides("main", boxX, boxY, boxW, boxH, rawConfig.primaryColor, strokePt, radiusPt);
      break;

    case "dashed":
      addRectOrSides("dash", boxX, boxY, boxW, boxH, rawConfig.primaryColor, strokePt, radiusPt, [8, 5]);
      break;

    case "dotted":
      addRectOrSides("dot", boxX, boxY, boxW, boxH, rawConfig.primaryColor, strokePt, radiusPt, [2, 5]);
      break;

    case "double":
      addRectOrSides("outer", boxX, boxY, boxW, boxH, rawConfig.primaryColor, strokePt, radiusPt);
      addRectOrSides(
        "inner",
        boxX + spacingPt,
        boxY + spacingPt,
        boxW - spacingPt * 2,
        boxH - spacingPt * 2,
        rawConfig.secondaryColor,
        Math.max(0.5, strokePt * 0.65),
        Math.max(0, radiusPt - spacingPt * 0.5)
      );
      break;

    case "triple":
      addRectOrSides("outer", boxX, boxY, boxW, boxH, rawConfig.primaryColor, strokePt, radiusPt);
      addRectOrSides(
        "mid",
        boxX + spacingPt,
        boxY + spacingPt,
        boxW - spacingPt * 2,
        boxH - spacingPt * 2,
        rawConfig.secondaryColor,
        Math.max(0.5, strokePt * 0.5),
        Math.max(0, radiusPt - spacingPt * 0.4)
      );
      addRectOrSides(
        "inner",
        boxX + spacingPt * 2,
        boxY + spacingPt * 2,
        boxW - spacingPt * 4,
        boxH - spacingPt * 4,
        rawConfig.primaryColor,
        Math.max(0.5, strokePt * 0.7),
        Math.max(0, radiusPt - spacingPt * 0.8)
      );
      break;

    case "top-bottom":
      borderEls.push(
        makeBorderShape(`${prefix}-top-bar`, "Top Accent Bar", "rect", boxX, boxY, boxW, Math.max(4, strokePt * 2.5), {
          fill: rawConfig.primaryColor,
          stroke: "transparent",
          strokeWidth: 0,
          opacity: rawConfig.opacity,
          locked: rawConfig.locked,
        }),
        makeBorderShape(
          `${prefix}-bot-bar`,
          "Bottom Accent Bar",
          "rect",
          boxX,
          boxY + boxH - Math.max(4, strokePt * 2.5),
          boxW,
          Math.max(4, strokePt * 2.5),
          {
            fill: rawConfig.primaryColor,
            stroke: "transparent",
            strokeWidth: 0,
            opacity: rawConfig.opacity,
            locked: rawConfig.locked,
          }
        )
      );
      break;

    case "corner-only": {
      const len = cornerPt;
      const bw = Math.max(1.2, strokePt);
      const corners = [
        { k: "tl", hx: boxX, hy: boxY, vx: boxX, vy: boxY },
        { k: "tr", hx: boxX + boxW - len, hy: boxY, vx: boxX + boxW - bw, vy: boxY },
        { k: "bl", hx: boxX, hy: boxY + boxH - bw, vx: boxX, vy: boxY + boxH - len },
        { k: "br", hx: boxX + boxW - len, hy: boxY + boxH - bw, vx: boxX + boxW - bw, vy: boxY + boxH - len },
      ];
      corners.forEach((c) => {
        borderEls.push(
          makeBorderShape(`${prefix}-${c.k}-h`, "Corner Bracket H", "rect", c.hx, c.hy, len, bw, {
            fill: rawConfig.primaryColor,
            stroke: "transparent",
            strokeWidth: 0,
            opacity: rawConfig.opacity,
            locked: rawConfig.locked,
          }),
          makeBorderShape(`${prefix}-${c.k}-v`, "Corner Bracket V", "rect", c.vx, c.vy, bw, len, {
            fill: rawConfig.primaryColor,
            stroke: "transparent",
            strokeWidth: 0,
            opacity: rawConfig.opacity,
            locked: rawConfig.locked,
          })
        );
      });
      break;
    }

    case "geometric":
      addRectOrSides("geo-frame", boxX, boxY, boxW, boxH, rawConfig.primaryColor, strokePt, 0);
      borderEls.push(
        makeBorderShape(`${prefix}-tri-tl`, "Geometric Corner TL", "triangle", boxX, boxY, cornerPt, cornerPt, {
          fill: rawConfig.secondaryColor,
          stroke: "transparent",
          strokeWidth: 0,
          opacity: rawConfig.opacity,
          locked: rawConfig.locked,
        }),
        makeBorderShape(
          `${prefix}-tri-br`,
          "Geometric Corner BR",
          "triangle",
          boxX + boxW - cornerPt,
          boxY + boxH - cornerPt,
          cornerPt,
          cornerPt,
          {
            fill: rawConfig.secondaryColor,
            stroke: "transparent",
            strokeWidth: 0,
            rotation: 180,
            opacity: rawConfig.opacity,
            locked: rawConfig.locked,
          }
        )
      );
      break;

    case "royal":
    case "floral": {
      addRectOrSides("outer", boxX, boxY, boxW, boxH, rawConfig.primaryColor, strokePt, radiusPt);
      addRectOrSides(
        "inner",
        boxX + spacingPt,
        boxY + spacingPt,
        boxW - spacingPt * 2,
        boxH - spacingPt * 2,
        rawConfig.secondaryColor,
        Math.max(0.5, strokePt * 0.65),
        Math.max(0, radiusPt - spacingPt * 0.5)
      );

      const vecId = rawConfig.presetId === "royal" ? "wed-royal-corner" : "nat-flower";
      const vecDef = VECTOR_ELEMENTS_LIBRARY.find((item) => item.id === vecId);
      if (vecDef) {
        const assetId = `pb-orn-${rawConfig.presetId}-${Date.now().toString(36)}`;
        nextAssets[assetId] = {
          id: assetId,
          name: `${vecDef.name} Border Corner`,
          type: "svg",
          mimeType: "image/svg+xml",
          url: svgToDataUrl(
            renderVectorSvg(vecDef, rawConfig.primaryColor, rawConfig.secondaryColor)
          ),
          width: vecDef.width,
          height: vecDef.height,
        };
        const pad = spacingPt + 2;
        const corners: Array<{ k: string; x: number; y: number; fx: boolean; fy: boolean }> = [
          { k: "tl", x: boxX + pad, y: boxY + pad, fx: false, fy: false },
          { k: "tr", x: boxX + boxW - pad - cornerPt, y: boxY + pad, fx: true, fy: false },
          { k: "bl", x: boxX + pad, y: boxY + boxH - pad - cornerPt, fx: false, fy: true },
          { k: "br", x: boxX + boxW - pad - cornerPt, y: boxY + boxH - pad - cornerPt, fx: true, fy: true },
        ];
        corners.forEach((c) => {
          const imgEl: ImageDesignElement = {
            id: `${prefix}-orn-${c.k}`,
            name: `Border Corner (${c.k})`,
            type: "image",
            assetId,
            fit: "contain",
            flipX: c.fx,
            flipY: c.fy,
            decorationRole: "page-border",
            opacity: rawConfig.opacity,
            locked: Boolean(rawConfig.locked),
            visible: true,
            zIndex: 1,
            transform: {
              x: Number(c.x.toFixed(2)),
              y: Number(c.y.toFixed(2)),
              width: Number(cornerPt.toFixed(2)),
              height: Number(cornerPt.toFixed(2)),
              rotation: 0,
              scaleX: 1,
              scaleY: 1,
            },
          };
          borderEls.push(imgEl);
        });
      }
      break;
    }
  }

  const nextPages = doc.pages.map((p) => {
    if (p.id !== pageId) return p;
    const nonBorder = p.elements.filter((el) => el.decorationRole !== "page-border");
    // Ensure existing content stays above border layers
    const shiftedContent = nonBorder.map((el) => ({
      ...el,
      zIndex: Math.max(2, el.zIndex || 2),
    }));
    return {
      ...p,
      borderConfig: rawConfig,
      elements: [...borderEls, ...shiftedContent],
    };
  });

  return {
    ...doc,
    assets: nextAssets,
    pages: nextPages,
    metadata: { ...doc.metadata, updatedAt: new Date().toISOString() },
  };
}

/**
 * Removes all managed page border elements and clears `borderConfig` on `pageId`.
 */
export function removePageBorderFromDocument(
  doc: DesignDocument,
  pageId: string
): DesignDocument {
  return {
    ...doc,
    pages: doc.pages.map((p) =>
      p.id === pageId
        ? {
            ...p,
            borderConfig: undefined,
            elements: p.elements.filter((el) => el.decorationRole !== "page-border"),
          }
        : p
    ),
    metadata: { ...doc.metadata, updatedAt: new Date().toISOString() },
  };
}
