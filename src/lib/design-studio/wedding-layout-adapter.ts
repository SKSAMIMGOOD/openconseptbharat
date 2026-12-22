/**
 * Design Studio — Adaptive Wedding Template Layout & Resize Engine
 *
 * Pure, deterministic, non-mutating layout transformation engine for Wedding Cards:
 * 1. Adaptive Template Instantiation: adapts canonical 5×7 portrait templates
 *    to A4, A5, 4×6, 5×7, 6×8, 8×10, Square 6×6, Custom, Portrait & Landscape,
 *    plus optional 2nd page ("Ceremony Details").
 * 2. In-Editor Document Resize: transforms user-customized documents while
 *    preserving all user text, uploaded images/assets, element IDs, layer order,
 *    locked/hidden states, styling, masks, rotations, and multi-page content.
 *
 * All coordinates remain in logical PostScript points (72 pt = 1 inch).
 */

import type {
  DesignDocument,
  DesignElement,
  DesignOrientation,
  DesignPage,
  ImageDesignElement,
  PhysicalDimensions,
  ShapeDesignElement,
  TemplateInstantiationOptions,
  TextDesignElement,
} from "../../types/design-studio.ts";
import { mmToPoints } from "../../constants/design-dimensions.ts";
import { getPageDimensionsPt, calculateBleedAndSafeZone } from "./coordinate-converter.ts";
import { applyPageBorderToDocument } from "./page-borders.ts";
import {
  isNativeWeddingTemplateSetup,
  resolveOrientedDimensionsMm,
} from "./wedding-sizing.ts";

export interface WeddingLayoutAdaptResult {
  document: DesignDocument;
  layoutWarning?: string;
}

/**
 * Estimates required text box height in PostScript points for wrapped/multiline text
 * so adapted text boxes do not clip or overlap adjacent elements.
 */
function estimateTextBoxHeightPt(
  text: string,
  fontSize: number,
  lineHeight: number,
  boxWidthPt: number,
  letterSpacing: number = 0
): number {
  const safeWidth = Math.max(24, boxWidthPt);
  const avgCharWidth = Math.max(2, fontSize * 0.52 + Math.max(0, letterSpacing) * 0.5);
  const charsPerLine = Math.max(1, Math.floor(safeWidth / avgCharWidth));

  const paragraphs = (text || "").split("\n");
  let totalLines = 0;
  for (const p of paragraphs) {
    if (p.length === 0) {
      totalLines += 1;
    } else {
      totalLines += Math.max(1, Math.ceil(p.length / charsPerLine));
    }
  }

  const linePt = fontSize * (lineHeight || 1.3);
  return Math.max(linePt + 4, totalLines * linePt + 4);
}

/**
 * Detects whether a shape element is acting as a full-page decorative border frame
 * (covers >= 70% of both source page width and height).
 */
function isPageFrameShape(
  el: DesignElement,
  srcWidthPt: number,
  srcHeightPt: number
): boolean {
  if (el.decorationRole === "page-border") return true;
  if (el.type !== "shape" || el.shapeType !== "rect") return false;
  const wRatio = (el.transform.width * (el.transform.scaleX ?? 1)) / Math.max(1, srcWidthPt);
  const hRatio = (el.transform.height * (el.transform.scaleY ?? 1)) / Math.max(1, srcHeightPt);
  return wRatio >= 0.7 && hRatio >= 0.7 && (el.fill === "transparent" || !el.fill);
}

/**
 * Detects whether a shape element is a horizontal divider / accent line.
 */
function isDividerShape(el: DesignElement): boolean {
  if (el.decorationRole === "divider") return true;
  if (el.type !== "shape") return false;
  return (
    el.shapeType === "line" ||
    el.shapeType === "divider" ||
    (el.shapeType === "rect" && el.transform.height <= 6 && el.transform.width >= 30)
  );
}

/**
 * Checks if an aspect ratio is extreme (banner/strip) and returns an optional warning.
 */
function getExtremeAspectWarning(widthPt: number, heightPt: number): string | undefined {
  const aspect = widthPt / Math.max(1, heightPt);
  if (aspect < 0.4 || aspect > 2.5) {
    return "Extreme aspect ratio detected. Proportional fallback layout applied; please review text spacing.";
  }
  return undefined;
}

/**
 * Builds an optional "Ceremony Details" second page calibrated to the target
 * dimensions, orientation, and palette of Page 1.
 */
export function createWeddingCeremonyPage(
  page1: DesignPage,
  targetDimensions: PhysicalDimensions,
  targetOrientation: DesignOrientation
): DesignPage {
  const { widthPt, heightPt } = getPageDimensionsPt(targetDimensions, targetOrientation);
  const { safeRectPt } = calculateBleedAndSafeZone(targetDimensions, targetOrientation);

  // Derive cohesive palette from Page 1
  const bg = page1.background ? JSON.parse(JSON.stringify(page1.background)) : { type: "solid" as const, color: "#ffffff" };
  const primaryTextEl = page1.elements.find((e): e is TextDesignElement => e.type === "text");
  const borderShapeEl = page1.elements.find(
    (e): e is ShapeDesignElement => e.type === "shape" && e.stroke !== "transparent"
  );

  const headingColor = primaryTextEl?.fill || "#1f2937";
  const bodyColor =
    page1.elements.filter((e): e is TextDesignElement => e.type === "text")[1]?.fill ||
    headingColor;
  const accentColor = borderShapeEl?.stroke || headingColor;
  const headingFont = primaryTextEl?.fontFamily || "Playfair Display";
  const bodyFont = "Inter";

  const scale = Math.min(widthPt / 360, heightPt / 504);
  const fontScale = Math.max(0.65, Math.min(1.8, scale));

  const contentX = safeRectPt.x + Math.min(20, safeRectPt.width * 0.06);
  const contentW = Math.max(60, safeRectPt.width - Math.min(40, safeRectPt.width * 0.12));

  const elements: DesignElement[] = [];

  // Replicate Page 1 border frame if present
  if (borderShapeEl) {
    const inset = Math.max(12, Math.min(24, Math.min(widthPt, heightPt) * 0.05));
    elements.push({
      id: `wed-p2-border-${Date.now().toString(36)}`,
      name: "Ceremony Border Frame",
      type: "shape",
      shapeType: "rect",
      fill: "transparent",
      stroke: accentColor,
      strokeWidth: borderShapeEl.strokeWidth || 1.5,
      cornerRadius: borderShapeEl.cornerRadius,
      opacity: borderShapeEl.opacity ?? 0.8,
      locked: false,
      visible: true,
      zIndex: 1,
      decorationRole: "page-border",
      transform: {
        x: inset,
        y: inset,
        width: Math.max(40, widthPt - inset * 2),
        height: Math.max(40, heightPt - inset * 2),
        rotation: 0,
        scaleX: 1,
        scaleY: 1,
      },
    });
  }

  const headingFontSize = Math.max(12, Math.round(22 * fontScale * 10) / 10);
  const bodyFontSize = Math.max(7.5, Math.round(10.5 * fontScale * 10) / 10);

  elements.push(
    {
      id: `wed-p2-heading-${Date.now().toString(36)}`,
      name: "Ceremony Heading",
      type: "text",
      text: "Ceremony Details",
      fontFamily: headingFont,
      fontSize: headingFontSize,
      fontWeight: "bold",
      fontStyle: "normal",
      fill: headingColor,
      align: "center",
      verticalAlign: "top",
      lineHeight: 1.25,
      letterSpacing: 1,
      textDecoration: "none",
      textTransform: "none",
      opacity: 1,
      locked: false,
      visible: true,
      zIndex: 2,
      transform: {
        x: contentX,
        y: safeRectPt.y + safeRectPt.height * 0.14,
        width: contentW,
        height: estimateTextBoxHeightPt("Ceremony Details", headingFontSize, 1.25, contentW, 1),
        rotation: 0,
        scaleX: 1,
        scaleY: 1,
      },
    },
    {
      id: `wed-p2-divider-${Date.now().toString(36)}`,
      name: "Ceremony Divider",
      type: "shape",
      shapeType: "line",
      fill: "transparent",
      stroke: accentColor,
      strokeWidth: 1,
      opacity: 0.75,
      locked: false,
      visible: true,
      zIndex: 3,
      decorationRole: "divider",
      transform: {
        x: contentX + contentW * 0.25,
        y: safeRectPt.y + safeRectPt.height * 0.26,
        width: contentW * 0.5,
        height: 2,
        rotation: 0,
        scaleX: 1,
        scaleY: 1,
      },
    },
    {
      id: `wed-p2-schedule-${Date.now().toString(36)}`,
      name: "Events Schedule",
      type: "text",
      text: "HALDI & MEHENDI\n10:30 AM • Courtyard Lawns\n\nSANGEET EVENING\n7:00 PM • Grand Ballroom\n\nMUHURAT & RECEPTION\nFollowing Evening • Main Mandap",
      fontFamily: bodyFont,
      fontSize: bodyFontSize,
      fontWeight: "500",
      fontStyle: "normal",
      fill: bodyColor,
      align: "center",
      verticalAlign: "top",
      lineHeight: 1.55,
      letterSpacing: 1,
      textDecoration: "none",
      textTransform: "none",
      opacity: 1,
      locked: false,
      visible: true,
      zIndex: 4,
      transform: {
        x: contentX,
        y: safeRectPt.y + safeRectPt.height * 0.34,
        width: contentW,
        height: estimateTextBoxHeightPt(
          "HALDI & MEHENDI\n10:30 AM • Courtyard Lawns\n\nSANGEET EVENING\n7:00 PM • Grand Ballroom\n\nMUHURAT & RECEPTION\nFollowing Evening • Main Mandap",
          bodyFontSize,
          1.55,
          contentW,
          1
        ),
        rotation: 0,
        scaleX: 1,
        scaleY: 1,
      },
    }
  );

  let page2: DesignPage = {
    id: `page-ceremony-${Date.now().toString(36)}`,
    name: "Ceremony Details",
    background: bg,
    elements,
    borderConfig: page1.borderConfig ? JSON.parse(JSON.stringify(page1.borderConfig)) : undefined,
  };

  if (page2.borderConfig) {
    const tempDoc: DesignDocument = {
      schemaVersion: "1.0.0",
      id: "temp",
      category: "wedding-card",
      metadata: { title: "temp", createdAt: "", updatedAt: "" },
      dimensions: targetDimensions,
      orientation: targetOrientation,
      pages: [page2],
      assets: {},
    };
    const applied = applyPageBorderToDocument(tempDoc, page2.id, page2.borderConfig);
    page2 = applied.pages[0];
  }

  return page2;
}

/**
 * Adapts a single DesignPage from source dimensions to target dimensions/orientation.
 * Supports:
 * - Portrait & Square proportional/zone reflow
 * - Landscape two-zone redistribution for template layouts (or proportional for custom docs)
 * - Safe aspect-ratio preservation for images, masks, and decorative motifs
 * - Border & frame edge-inset adaptation
 */
function transformPageElements(
  page: DesignPage,
  srcWidthPt: number,
  srcHeightPt: number,
  targetDimensions: PhysicalDimensions,
  targetOrientation: DesignOrientation,
  useLandscapeZoneSplit: boolean
): DesignPage {
  const { widthPt: dstWidthPt, heightPt: dstHeightPt } = getPageDimensionsPt(
    targetDimensions,
    targetOrientation
  );

  // No-op if dimensions are effectively identical
  if (
    Math.abs(srcWidthPt - dstWidthPt) < 0.1 &&
    Math.abs(srcHeightPt - dstHeightPt) < 0.1
  ) {
    return JSON.parse(JSON.stringify(page));
  }

  const scaleX = dstWidthPt / Math.max(1, srcWidthPt);
  const scaleY = dstHeightPt / Math.max(1, srcHeightPt);
  const uniformScale = Math.min(scaleX, scaleY);
  const fontScale = Math.max(0.55, Math.min(2.2, uniformScale));

  const { safeRectPt: dstSafe } = calculateBleedAndSafeZone(
    targetDimensions,
    targetOrientation
  );

  const isTargetLandscape = dstWidthPt > dstHeightPt * 1.15;
  const isSourcePortrait = srcHeightPt > srcWidthPt * 1.1;
  const shouldRedistributeLandscape =
    useLandscapeZoneSplit && isTargetLandscape && isSourcePortrait;

  // Separate decorative page frames from content elements
  const clonedElements: DesignElement[] = JSON.parse(JSON.stringify(page.elements));

  // If landscape redistribution is active, partition non-frame elements into:
  // - Left Zone (Top header + Couple Names, typically y < 52% of source height)
  // - Right Zone (Invitation body + Date + Venue, typically y >= 52% of source height)
  const leftZoneEls: DesignElement[] = [];
  const rightZoneEls: DesignElement[] = [];

  if (shouldRedistributeLandscape) {
    for (const el of clonedElements) {
      if (isPageFrameShape(el, srcWidthPt, srcHeightPt)) continue;
      const centerYRatio =
        (el.transform.y + (el.transform.height * (el.transform.scaleY ?? 1)) / 2) /
        Math.max(1, srcHeightPt);
      if (centerYRatio < 0.52) {
        leftZoneEls.push(el);
      } else {
        rightZoneEls.push(el);
      }
    }
  }

  const transformedElements = clonedElements.map((el) => {
    const t = el.transform;

    // 1. Page Border Frame Shapes -> inset relative to target page edges
    if (isPageFrameShape(el, srcWidthPt, srcHeightPt)) {
      const insetLeft = Math.min(t.x * uniformScale, dstWidthPt * 0.12);
      const insetTop = Math.min(t.y * uniformScale, dstHeightPt * 0.12);
      const srcRightInset = Math.max(0, srcWidthPt - (t.x + t.width * (t.scaleX ?? 1)));
      const srcBottomInset = Math.max(0, srcHeightPt - (t.y + t.height * (t.scaleY ?? 1)));
      const insetRight = Math.min(srcRightInset * uniformScale, dstWidthPt * 0.12);
      const insetBottom = Math.min(srcBottomInset * uniformScale, dstHeightPt * 0.12);

      return {
        ...el,
        transform: {
          ...t,
          x: insetLeft,
          y: insetTop,
          width: Math.max(20, dstWidthPt - insetLeft - insetRight),
          height: Math.max(20, dstHeightPt - insetTop - insetBottom),
          scaleX: 1,
          scaleY: 1,
        },
      };
    }

    // 2. Landscape Two-Zone Redistribution for Portrait Templates
    if (shouldRedistributeLandscape && leftZoneEls.length > 0 && rightZoneEls.length > 0) {
      const isLeft = leftZoneEls.some((item) => item.id === el.id);
      const zoneX = isLeft
        ? dstSafe.x + dstSafe.width * 0.03
        : dstSafe.x + dstSafe.width * 0.52;
      const zoneW = dstSafe.width * 0.45;
      const zoneElements = isLeft ? leftZoneEls : rightZoneEls;
      const idxInZone = zoneElements.findIndex((item) => item.id === el.id);
      const countInZone = zoneElements.length;

      // Map Y within the half-page vertically across dstSafe.height
      const slotTop =
        dstSafe.y +
        dstSafe.height * 0.12 +
        (idxInZone / Math.max(1, countInZone)) * (dstSafe.height * 0.76);

      if (el.type === "text") {
        const nextFontSize = Math.max(7, Math.round(el.fontSize * fontScale * 10) / 10);
        const nextHeight = estimateTextBoxHeightPt(
          el.text,
          nextFontSize,
          el.lineHeight,
          zoneW,
          el.letterSpacing
        );
        return {
          ...el,
          fontSize: nextFontSize,
          transform: {
            ...t,
            x: zoneX,
            y: Math.min(slotTop, dstSafe.y + dstSafe.height - nextHeight),
            width: zoneW,
            height: nextHeight,
            scaleX: 1,
            scaleY: 1,
          },
        };
      }

      if (isDividerShape(el)) {
        const divW = Math.min(zoneW * 0.6, Math.max(40, t.width * uniformScale));
        return {
          ...el,
          transform: {
            ...t,
            x: zoneX + (zoneW - divW) / 2,
            y: slotTop,
            width: divW,
            height: Math.max(1, t.height),
            scaleX: 1,
            scaleY: 1,
          },
        };
      }
    }

    // 3. Standard Aspect-Ratio-Aware Proportional Positioning (Portrait, Square, Custom, or User Edits)
    const elActualW = t.width * (t.scaleX ?? 1);
    const elActualH = t.height * (t.scaleY ?? 1);
    const relCenterX = (t.x + elActualW / 2) / Math.max(1, srcWidthPt);
    const relCenterY = (t.y + elActualH / 2) / Math.max(1, srcHeightPt);

    if (el.type === "text") {
      const nextFontSize = Math.max(7, Math.round(el.fontSize * fontScale * 10) / 10);
      // Scale text box width proportionally to available page width, clamped inside safe margins
      const rawWidth = elActualW * scaleX;
      const maxSafeW = Math.max(40, dstSafe.width);
      const nextWidth = Math.min(maxSafeW, Math.max(32, rawWidth));
      const nextHeight = estimateTextBoxHeightPt(
        el.text,
        nextFontSize,
        el.lineHeight,
        nextWidth,
        el.letterSpacing
      );

      let nextX = relCenterX * dstWidthPt - nextWidth / 2;
      let nextY = relCenterY * dstHeightPt - nextHeight / 2;

      // Clamp within page bounds
      nextX = Math.max(4, Math.min(dstWidthPt - nextWidth - 4, nextX));
      nextY = Math.max(4, Math.min(dstHeightPt - nextHeight - 4, nextY));

      return {
        ...el,
        fontSize: nextFontSize,
        transform: {
          ...t,
          x: nextX,
          y: nextY,
          width: nextWidth,
          height: nextHeight,
          scaleX: 1,
          scaleY: 1,
        },
      };
    }

    if (el.type === "image") {
      // Preserve image aspect ratio strictly using uniformScale
      const nextWidth = Math.max(12, elActualW * uniformScale);
      const nextHeight = Math.max(12, elActualH * uniformScale);
      const nextX = Math.max(0, Math.min(dstWidthPt - nextWidth, relCenterX * dstWidthPt - nextWidth / 2));
      const nextY = Math.max(0, Math.min(dstHeightPt - nextHeight, relCenterY * dstHeightPt - nextHeight / 2));

      return {
        ...el,
        transform: {
          ...t,
          x: nextX,
          y: nextY,
          width: nextWidth,
          height: nextHeight,
          scaleX: 1,
          scaleY: 1,
        },
      } as ImageDesignElement;
    }

    if (isDividerShape(el)) {
      const nextWidth = Math.max(20, Math.min(dstSafe.width, elActualW * scaleX));
      const nextHeight = Math.max(1, elActualH);
      const nextX = Math.max(4, Math.min(dstWidthPt - nextWidth - 4, relCenterX * dstWidthPt - nextWidth / 2));
      const nextY = Math.max(4, Math.min(dstHeightPt - nextHeight - 4, relCenterY * dstHeightPt - nextHeight / 2));

      return {
        ...el,
        transform: {
          ...t,
          x: nextX,
          y: nextY,
          width: nextWidth,
          height: nextHeight,
          scaleX: 1,
          scaleY: 1,
        },
      };
    }

    // Generic shapes: preserve proportions with uniformScale
    const nextWidth = Math.max(4, elActualW * uniformScale);
    const nextHeight = Math.max(4, elActualH * uniformScale);
    const nextX = Math.max(0, Math.min(dstWidthPt - nextWidth, relCenterX * dstWidthPt - nextWidth / 2));
    const nextY = Math.max(0, Math.min(dstHeightPt - nextHeight, relCenterY * dstHeightPt - nextHeight / 2));

    return {
      ...el,
      transform: {
        ...t,
        x: nextX,
        y: nextY,
        width: nextWidth,
        height: nextHeight,
        scaleX: 1,
        scaleY: 1,
      },
    };
  });

  // Resolve vertical overlaps among non-frame text elements in portrait/square reflow
  if (!shouldRedistributeLandscape) {
    const textEls = transformedElements
      .filter((e) => e.type === "text")
      .sort((a, b) => a.transform.y - b.transform.y);

    for (let i = 1; i < textEls.length; i++) {
      const prev = textEls[i - 1];
      const curr = textEls[i];
      const prevBottom = prev.transform.y + prev.transform.height;
      const minGap = Math.max(4, 6 * uniformScale);
      if (curr.transform.y < prevBottom + minGap) {
        const shiftedY = prevBottom + minGap;
        if (shiftedY + curr.transform.height <= dstHeightPt - 4) {
          curr.transform.y = shiftedY;
        }
      }
    }
  }

  let nextPage: DesignPage = {
    ...page,
    elements: transformedElements,
  };

  // Re-apply smart page border if borderConfig is active
  if (nextPage.borderConfig) {
    const tempDoc: DesignDocument = {
      schemaVersion: "1.0.0",
      id: "temp-border",
      category: "wedding-card",
      metadata: { title: "temp", createdAt: "", updatedAt: "" },
      dimensions: targetDimensions,
      orientation: targetOrientation,
      pages: [nextPage],
      assets: {},
    };
    const applied = applyPageBorderToDocument(tempDoc, nextPage.id, nextPage.borderConfig);
    nextPage = applied.pages[0];
  }

  return nextPage;
}

/**
 * Adapts a canonical wedding template DesignDocument to target dimensions,
 * orientation, and page count (1 or 2 pages).
 * Preserves the exact original layout when target is 5 × 7 in Portrait (1 page).
 */
export function adaptWeddingTemplateDocument(
  canonicalDoc: DesignDocument,
  options?: TemplateInstantiationOptions
): DesignDocument {
  if (!options?.dimensions && !options?.orientation && !options?.pageCount) {
    return JSON.parse(JSON.stringify(canonicalDoc));
  }

  const targetDimensions: PhysicalDimensions = options.dimensions
    ? { ...options.dimensions }
    : { ...canonicalDoc.dimensions };
  const targetOrientation: DesignOrientation =
    options.orientation || canonicalDoc.orientation;
  const targetPageCount: 1 | 2 = options.pageCount || 1;

  // Fast path: exact native 5×7 portrait 1-page setup
  if (
    isNativeWeddingTemplateSetup({
      dimensions: targetDimensions,
      orientation: targetOrientation,
      pageCount: targetPageCount,
    })
  ) {
    return JSON.parse(JSON.stringify(canonicalDoc));
  }

  const { widthPt: srcW, heightPt: srcH } = getPageDimensionsPt(
    canonicalDoc.dimensions,
    canonicalDoc.orientation
  );

  const adaptedPages = canonicalDoc.pages.map((page) =>
    transformPageElements(
      page,
      srcW,
      srcH,
      targetDimensions,
      targetOrientation,
      true
    )
  );

  if (targetPageCount === 2 && adaptedPages.length === 1) {
    adaptedPages.push(
      createWeddingCeremonyPage(adaptedPages[0], targetDimensions, targetOrientation)
    );
  } else if (targetPageCount === 1 && adaptedPages.length > 1) {
    adaptedPages.splice(1);
  }

  return {
    ...JSON.parse(JSON.stringify(canonicalDoc)),
    dimensions: targetDimensions,
    orientation: targetOrientation,
    pages: adaptedPages,
  };
}

/**
 * Resizes an existing, user-customized wedding DesignDocument to new dimensions
 * and orientation while preserving all user text, uploaded images/assets,
 * element IDs, layer order, locks, visibility, masks, and all pages.
 */
export function resizeWeddingDocument(
  currentDoc: DesignDocument,
  targetDimensions: PhysicalDimensions,
  targetOrientation: DesignOrientation
): WeddingLayoutAdaptResult {
  const { widthPt: srcW, heightPt: srcH } = getPageDimensionsPt(
    currentDoc.dimensions,
    currentDoc.orientation
  );
  const { widthPt: dstW, heightPt: dstH } = getPageDimensionsPt(
    targetDimensions,
    targetOrientation
  );

  const oriented = resolveOrientedDimensionsMm(targetDimensions, targetOrientation);
  const warning = getExtremeAspectWarning(
    mmToPoints(oriented.widthMm),
    mmToPoints(oriented.heightMm)
  );

  // Avoid unnecessary transformations when dimensions have not changed
  if (Math.abs(srcW - dstW) < 0.1 && Math.abs(srcH - dstH) < 0.1) {
    return {
      document: {
        ...JSON.parse(JSON.stringify(currentDoc)),
        dimensions: { ...targetDimensions },
        orientation: targetOrientation,
      },
      layoutWarning: warning,
    };
  }

  const resizedPages = currentDoc.pages.map((page) =>
    transformPageElements(
      page,
      srcW,
      srcH,
      targetDimensions,
      targetOrientation,
      false // Preserve user's relative layout for customized documents
    )
  );

  return {
    document: {
      ...JSON.parse(JSON.stringify(currentDoc)),
      dimensions: { ...targetDimensions },
      orientation: targetOrientation,
      pages: resizedPages,
      metadata: {
        ...currentDoc.metadata,
        updatedAt: new Date().toISOString(),
      },
    },
    layoutWarning: warning,
  };
}
