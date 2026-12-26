/**
 * Design Studio — Letterhead Multi-Format Layout Adapter
 *
 * Adapts any Letterhead DesignDocument (all 8 templates + user-customized
 * documents) to any target physical paper format, orientation, and custom size.
 *
 * Key guarantees:
 * - Preserves all user edits (text, formatting, colors, uploaded logos/images,
 *   manually added objects, deleted objects, layer order, lock/visibility states).
 * - Zero cumulative scaling drift across repeated resizes.
 * - Anchors headers to top, footers to bottom, corner ornaments to their
 *   respective corners, and keeps essential content inside safe margins.
 */

import { mmToPoints } from "../../constants/design-dimensions.ts";
import type {
  DesignDocument,
  DesignElement,
  DesignOrientation,
  DesignPage,
  PhysicalDimensions,
  TemplateInstantiationOptions,
} from "../../types/design-studio.ts";
import { getPageDimensionsPt } from "./coordinate-converter.ts";

const A4_REF_WIDTH_PT = 595.28;

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * Computes a deterministic typography scale factor for compact widths (e.g. A5 Portrait),
 * returning 1.0 for A4/Letter/8x10/Landscape so standard formats stay crisp at 1:1.
 */
function getCompactFontScale(widthPt: number): number {
  if (widthPt >= 500) return 1.0;
  return clamp((widthPt / A4_REF_WIDTH_PT) * 1.08, 0.76, 1.0);
}

function isFullWidthElement(el: DesignElement, pageWidthPt: number): boolean {
  const t = el.transform;
  return t.x <= 2 && t.x + t.width >= pageWidthPt - 2;
}

function isBottomZone(el: DesignElement, pageHeightPt: number): boolean {
  const centerY = el.transform.y + el.transform.height / 2;
  return centerY >= pageHeightPt * 0.65;
}

function isTopZone(el: DesignElement, pageHeightPt: number): boolean {
  const centerY = el.transform.y + el.transform.height / 2;
  return centerY <= pageHeightPt * 0.35;
}

/**
 * Adapts a single Letterhead page from (srcWidthPt, srcHeightPt) to (dstWidthPt, dstHeightPt).
 */
function adaptLetterheadPage(
  page: DesignPage,
  srcDimensions: PhysicalDimensions,
  srcOrientation: DesignOrientation,
  dstDimensions: PhysicalDimensions,
  dstOrientation: DesignOrientation
): DesignPage {
  const { widthPt: srcW, heightPt: srcH } = getPageDimensionsPt(srcDimensions, srcOrientation);
  const { widthPt: dstW, heightPt: dstH } = getPageDimensionsPt(dstDimensions, dstOrientation);

  if (Math.abs(srcW - dstW) < 0.5 && Math.abs(srcH - dstH) < 0.5) {
    return page;
  }

  const safeMarginPt = clamp(mmToPoints(dstDimensions.safeMarginMm || 10), 16, Math.min(dstW, dstH) * 0.15);
  const srcFontScale = getCompactFontScale(srcW);
  const dstFontScale = getCompactFontScale(dstW);
  const fontRatio = dstFontScale / srcFontScale;

  // Detect if the page has top-right corner ornaments that narrow left-aligned header text
  let topRightReservePt = safeMarginPt;
  let bottomLeftClearancePt = safeMarginPt;

  for (const el of page.elements) {
    if (el.decorationRole === "corner-ornament") {
      const t = el.transform;
      if (isTopZone(el, srcH) && t.x + t.width / 2 > srcW * 0.6) {
        const occupiedFromRight = srcW - t.x;
        topRightReservePt = Math.max(topRightReservePt, occupiedFromRight + 10);
      }
      if (isBottomZone(el, srcH) && t.x + t.width / 2 < srcW * 0.4) {
        const occupiedFromLeft = t.x + t.width;
        bottomLeftClearancePt = Math.max(bottomLeftClearancePt, occupiedFromLeft + 12);
      }
    }
  }

  const adaptedElements: DesignElement[] = page.elements.map((el) => {
    const t = el.transform;
    const key = el.smartFieldKey;
    const bottomOffset = srcH - (t.y + t.height);
    const rightOffset = srcW - (t.x + t.width);

    // 1. Page Border (e.g. Academic Classic)
    if (el.decorationRole === "page-border") {
      return {
        ...el,
        transform: {
          ...t,
          x: safeMarginPt,
          y: safeMarginPt,
          width: Math.max(40, dstW - safeMarginPt * 2),
          height: Math.max(40, dstH - safeMarginPt * 2),
        },
      };
    }

    // 2. Curved Wave Ellipses (Emerald Wave header & footer)
    if (el.type === "shape" && el.shapeType === "ellipse" && t.width >= srcW) {
      const overflow = t.width - srcW;
      const nextWidth = dstW + overflow;
      const nextX = t.x < 0 ? -overflow / 2 : 0;
      const nextY = isBottomZone(el, srcH) ? dstH - bottomOffset - t.height : t.y;
      return {
        ...el,
        transform: {
          ...t,
          x: nextX,
          y: nextY,
          width: nextWidth,
        },
      };
    }

    // 3. Full-width horizontal bands / strips
    if (el.type === "shape" && isFullWidthElement(el, srcW) && el.shapeType !== "line") {
      const nextY = isBottomZone(el, srcH) ? dstH - bottomOffset - t.height : t.y;
      return {
        ...el,
        transform: {
          ...t,
          x: 0,
          y: nextY,
          width: dstW,
        },
      };
    }

    // 4. Corner ornaments
    if (el.decorationRole === "corner-ornament") {
      const inRightHalf = t.x + t.width / 2 > srcW * 0.5;
      const inBottomHalf = isBottomZone(el, srcH);
      const nextX = inRightHalf ? dstW - rightOffset - t.width : t.x;
      const nextY = inBottomHalf ? dstH - bottomOffset - t.height : t.y;
      return {
        ...el,
        transform: {
          ...t,
          x: nextX,
          y: nextY,
        },
      };
    }

    // 5. Dividers (horizontal lines or thin divider rects)
    if (el.decorationRole === "divider" || (el.type === "shape" && (el.shapeType === "line" || el.shapeType === "divider"))) {
      const inBottom = isBottomZone(el, srcH);
      const leftPad = Math.max(safeMarginPt, t.x);
      const rightPad = Math.max(safeMarginPt, rightOffset);
      const effectiveLeft = inBottom && bottomLeftClearancePt > safeMarginPt ? Math.max(leftPad, bottomLeftClearancePt) : leftPad;
      const nextWidth = Math.max(60, dstW - effectiveLeft - rightPad);
      const nextY = inBottom ? dstH - bottomOffset - t.height : t.y;
      return {
        ...el,
        transform: {
          ...t,
          x: effectiveLeft,
          y: nextY,
          width: nextWidth,
        },
      };
    }

    // 6. Centered Logo Placeholder (e.g. Academic Classic)
    if ((key === "logoPlaceholder" || key === "logoLabel") && Math.abs((t.x + t.width / 2) - srcW / 2) < 12) {
      return {
        ...el,
        transform: {
          ...t,
          x: (dstW - t.width) / 2,
        },
      };
    }

    // 7. Organization Name, Tagline, Address
    if (key === "organizationName" || key === "tagline" || key === "address") {
      if (el.type === "text") {
        const nextFontSize = Number(clamp(el.fontSize * fontRatio, key === "organizationName" ? 11 : 7.5, 28).toFixed(2));
        if (el.align === "center") {
          const leftPad = Math.max(safeMarginPt, t.x);
          const rightPad = Math.max(safeMarginPt, rightOffset);
          const symmetricPad = Math.min(leftPad, rightPad, Math.max(safeMarginPt, 46));
          const maxCenterW = Math.max(120, dstW - symmetricPad * 2);
          return {
            ...el,
            fontSize: nextFontSize,
            transform: {
              ...t,
              x: (dstW - maxCenterW) / 2,
              width: maxCenterW,
            },
          };
        }
        const nextX = Math.max(safeMarginPt, t.x);
        const rightLimit = Math.max(safeMarginPt, topRightReservePt);
        const nextWidth = Math.max(120, dstW - nextX - rightLimit);
        return {
          ...el,
          fontSize: nextFontSize,
          transform: {
            ...t,
            x: nextX,
            width: nextWidth,
          },
        };
      }
    }

    // 8. Reference Number & Date fields
    if (key === "referenceNumber" && el.type === "text") {
      const availW = dstW - safeMarginPt * 2;
      const nextWidth = Math.min(250, Math.max(90, availW * 0.48));
      const nextFontSize = Number(clamp(el.fontSize * fontRatio, 7.5, 14).toFixed(2));
      return {
        ...el,
        fontSize: nextFontSize,
        transform: {
          ...t,
          x: Math.max(safeMarginPt, t.x),
          width: nextWidth,
        },
      };
    }

    if (key === "date" && el.type === "text") {
      const availW = dstW - safeMarginPt * 2;
      const nextWidth = Math.min(190, Math.max(85, availW * 0.44));
      const nextFontSize = Number(clamp(el.fontSize * fontRatio, 7.5, 14).toFixed(2));
      return {
        ...el,
        fontSize: nextFontSize,
        transform: {
          ...t,
          x: dstW - safeMarginPt - nextWidth,
          width: nextWidth,
        },
      };
    }

    // 9. Footer Contact Info
    if (key === "footerContact" && el.type === "text") {
      const nextFontSize = Number(clamp(el.fontSize * fontRatio, 7, 12).toFixed(2));
      const nextY = dstH - bottomOffset - t.height;
      if (el.align === "center") {
        const nextWidth = Math.max(140, dstW - safeMarginPt * 2);
        return {
          ...el,
          fontSize: nextFontSize,
          transform: {
            ...t,
            x: safeMarginPt,
            y: nextY,
            width: nextWidth,
          },
        };
      }
      const nextX = bottomLeftClearancePt > safeMarginPt ? Math.max(safeMarginPt, bottomLeftClearancePt) : safeMarginPt;
      const nextWidth = Math.max(140, dstW - nextX - safeMarginPt);
      return {
        ...el,
        fontSize: nextFontSize,
        transform: {
          ...t,
          x: nextX,
          y: nextY,
          width: nextWidth,
        },
      };
    }

    // 10. User-added or other elements (preserve aspect ratio & relative position)
    if (isBottomZone(el, srcH)) {
      const relCenterX = (t.x + t.width / 2) / srcW;
      const nextX = clamp(relCenterX * dstW - t.width / 2, safeMarginPt, Math.max(safeMarginPt, dstW - safeMarginPt - t.width));
      return {
        ...el,
        transform: {
          ...t,
          x: nextX,
          y: dstH - bottomOffset - t.height,
        },
      };
    }

    if (isTopZone(el, srcH)) {
      const nextX = clamp(t.x, safeMarginPt, Math.max(safeMarginPt, dstW - safeMarginPt - t.width));
      return {
        ...el,
        transform: {
          ...t,
          x: nextX,
        },
      };
    }

    // Central writing area user elements: map proportionally within central bounds
    const headerFloor = 145;
    const footerCeilSrc = Math.max(headerFloor + 40, srcH - 90);
    const footerCeilDst = Math.max(headerFloor + 40, dstH - 90);

    const relX = (t.x + t.width / 2) / srcW;
    const relY = (t.y + t.height / 2 - headerFloor) / Math.max(1, footerCeilSrc - headerFloor);

    const maxW = Math.max(40, dstW - safeMarginPt * 2);
    const scaleDown = t.width > maxW ? maxW / t.width : 1;
    const nextW = t.width * scaleDown;
    const nextH = t.height * scaleDown;

    const nextX = clamp(relX * dstW - nextW / 2, safeMarginPt, Math.max(safeMarginPt, dstW - safeMarginPt - nextW));
    const nextY = clamp(
      headerFloor + relY * (footerCeilDst - headerFloor) - nextH / 2,
      headerFloor,
      Math.max(headerFloor, footerCeilDst - nextH)
    );

    return {
      ...el,
      transform: {
        ...t,
        x: nextX,
        y: nextY,
        width: nextW,
        height: nextH,
      },
    };
  });

  return {
    ...page,
    elements: adaptedElements,
  };
}

/**
 * Instantiates a canonical Letterhead template at target dimensions/orientation.
 */
export function adaptLetterheadTemplateDocument(
  canonicalDoc: DesignDocument,
  options?: TemplateInstantiationOptions
): DesignDocument {
  if (!options?.dimensions && !options?.orientation) {
    return JSON.parse(JSON.stringify(canonicalDoc));
  }
  const targetDimensions: PhysicalDimensions = options.dimensions
    ? { ...options.dimensions }
    : { ...canonicalDoc.dimensions };
  const targetOrientation: DesignOrientation =
    options.orientation || canonicalDoc.orientation;

  return resizeLetterheadDocument(canonicalDoc, targetDimensions, targetOrientation).document;
}

/**
 * Resizes an existing (possibly user-edited) Letterhead DesignDocument to new
 * dimensions and/or orientation, preserving all customizations.
 */
export function resizeLetterheadDocument(
  doc: DesignDocument,
  targetDimensions: PhysicalDimensions,
  targetOrientation: DesignOrientation
): { document: DesignDocument } {
  const cloned: DesignDocument = JSON.parse(JSON.stringify(doc));
  const adaptedPages = cloned.pages.map((page) =>
    adaptLetterheadPage(
      page,
      cloned.dimensions,
      cloned.orientation,
      targetDimensions,
      targetOrientation
    )
  );

  return {
    document: {
      ...cloned,
      dimensions: { ...targetDimensions },
      orientation: targetOrientation,
      pages: adaptedPages,
      metadata: {
        ...cloned.metadata,
        updatedAt: new Date().toISOString(),
      },
    },
  };
}
