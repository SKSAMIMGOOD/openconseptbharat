/**
 * Design Studio — Non-Destructive Wedding Decorative Theme Engine
 *
 * Applies a WeddingDecorativeTheme to an existing DesignDocument without:
 * - mutating the input document
 * - resetting page dimensions, orientation, or page count
 * - deleting user-entered text, uploaded images, or manually added elements
 * - overwriting user-modified template decorations unless explicitly requested
 */

import type {
  DesignAsset,
  DesignDocument,
  DesignElement,
  DesignPage,
  TextDesignElement,
} from "../../../types/design-studio.ts";
import { calculateBleedAndSafeZone, getPageDimensionsPt } from "../coordinate-converter.ts";
import type { WeddingDecorativeTheme } from "./decorative-themes.ts";
import { createWeddingOrnament, makeWeddingCornerSet } from "./wedding-ornaments.ts";
import { makeWeddingFrame } from "./wedding-template-helpers.ts";

export interface ApplyDecorativeThemeOptions {
  /** Replace unmodified template-owned decorations (default true) */
  replaceTemplateDecorations?: boolean;
  /** Apply theme background (default true) */
  applyBackground?: boolean;
  /** Apply theme border frames (default true) */
  applyBorder?: boolean;
  /** Apply theme text colors to unlocked, non-themeLocked text (default false) */
  applyTextColors?: boolean;
  /** Apply to all pages instead of only activePageId (default false) */
  applyToAllPages?: boolean;
  /** Active page ID when applyToAllPages is false */
  activePageId?: string;
  /** Explicit confirmation to replace a user-customized or unknown-origin background */
  confirmReplaceCustomBackground?: boolean;
  /** Explicit confirmation to replace a user-customized or locked border */
  confirmReplaceCustomBorder?: boolean;
  /** Explicit confirmation to replace template decorations that were modified by the user */
  forceReplaceModifiedDecorations?: boolean;
}

export type ElementOwnership =
  | "replaceable-template-decoration"
  | "user-modified-template-decoration"
  | "protected";

export interface ThemeSafetyInspection {
  hasCustomOrUnknownBackground: boolean;
  hasCustomOrLockedBorder: boolean;
  modifiedTemplateDecorationCount: number;
  replaceableTemplateDecorationCount: number;
  protectedElementCount: number;
}

export interface ApplyDecorativeThemeResult {
  document: DesignDocument;
  warnings: string[];
  stats: {
    pagesUpdated: number;
    removedDecorations: number;
    preservedModifiedDecorations: number;
    preservedProtectedElements: number;
    addedDecorations: number;
    recoloredTextCount: number;
    skippedBackgroundDueToProtection: boolean;
    skippedBorderDueToProtection: boolean;
  };
}

let themeApplicationCounter = 0;
function nextThemeSuffix(): string {
  themeApplicationCounter = (themeApplicationCounter + 1) % 1000000;
  return `${Date.now().toString(36)}-${themeApplicationCounter}`;
}

/**
 * Classifies whether a canvas element is safe to replace during theme switching.
 * Unknown ownership (`elementSource === undefined`) is ALWAYS protected by default.
 */
export function classifyElementOwnership(el: DesignElement): ElementOwnership {
  if (el.type === "text") return "protected";
  if (el.elementSource === "user") return "protected";
  if (el.locked) return "protected";
  if (el.type === "image" && (el.isPlaceholder || el.placeholderRole)) {
    return "protected";
  }

  // Conservative rule: unknown origin is always protected
  if (el.elementSource !== "template") {
    return "protected";
  }

  if (el.userModified || el.themeLocked) {
    return "user-modified-template-decoration";
  }

  const isDecoration =
    el.decorationRole === "page-border" ||
    el.decorationRole === "corner-ornament" ||
    el.decorationRole === "divider" ||
    el.decorationRole === "vector-element" ||
    el.decorationZone !== undefined;

  return isDecoration ? "replaceable-template-decoration" : "protected";
}

function isPageBackgroundCustomized(doc: DesignDocument, page: DesignPage): boolean {
  if (page.backgroundCustomized) return true;
  // If document has neither a templateId nor a weddingThemeId and background is non-default/image/gradient,
  // treat background ownership as unknown/custom.
  if (!doc.metadata.templateId && !doc.metadata.weddingThemeId) {
    if (page.background.type === "image" || page.background.type === "gradient") {
      return true;
    }
    if (
      page.background.type === "solid" &&
      page.background.color.toUpperCase() !== "#FFFFFF"
    ) {
      return true;
    }
  }
  return false;
}

function isPageBorderCustomized(doc: DesignDocument, page: DesignPage): boolean {
  if (page.borderCustomized) return true;
  if (page.borderConfig?.locked) return true;
  if (page.borderConfig && !doc.metadata.templateId && !doc.metadata.weddingThemeId) {
    return true;
  }
  return false;
}

/**
 * Inspects a document (or active page) for customized backgrounds, borders,
 * and modified template decorations so the UI can ask for explicit confirmation.
 */
export function inspectWeddingThemeSafety(
  doc: DesignDocument,
  activePageId?: string
): ThemeSafetyInspection {
  const targetPages = activePageId
    ? doc.pages.filter((p) => p.id === activePageId)
    : doc.pages;
  const pages = targetPages.length > 0 ? targetPages : doc.pages.slice(0, 1);

  let hasCustomOrUnknownBackground = false;
  let hasCustomOrLockedBorder = false;
  let modifiedTemplateDecorationCount = 0;
  let replaceableTemplateDecorationCount = 0;
  let protectedElementCount = 0;

  for (const page of pages) {
    if (isPageBackgroundCustomized(doc, page)) hasCustomOrUnknownBackground = true;
    if (isPageBorderCustomized(doc, page)) hasCustomOrLockedBorder = true;
    for (const el of page.elements) {
      const ownership = classifyElementOwnership(el);
      if (ownership === "replaceable-template-decoration") {
        replaceableTemplateDecorationCount += 1;
      } else if (ownership === "user-modified-template-decoration") {
        modifiedTemplateDecorationCount += 1;
      } else {
        protectedElementCount += 1;
      }
    }
  }

  return {
    hasCustomOrUnknownBackground,
    hasCustomOrLockedBorder,
    modifiedTemplateDecorationCount,
    replaceableTemplateDecorationCount,
    protectedElementCount,
  };
}

interface BoundsBox {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

function rectsOverlap(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number },
  pad: number = 2
): boolean {
  return (
    a.x < b.x + b.width + pad &&
    a.x + a.width + pad > b.x &&
    a.y < b.y + b.height + pad &&
    a.y + a.height + pad > b.y
  );
}

function getProtectedContentBoxes(
  elements: DesignElement[],
  pageWidthPt: number,
  pageHeightPt: number
): Array<{ x: number; y: number; width: number; height: number }> {
  const boxes: Array<{ x: number; y: number; width: number; height: number }> = [];
  for (const el of elements) {
    if (!el.visible) continue;
    const w = el.transform.width * (el.transform.scaleX ?? 1);
    const h = el.transform.height * (el.transform.scaleY ?? 1);
    // Ignore full-page background/frame shapes when computing foreground text/image bounds
    if (
      el.type === "shape" &&
      w >= pageWidthPt * 0.75 &&
      h >= pageHeightPt * 0.75
    ) {
      continue;
    }
    boxes.push({
      x: el.transform.x,
      y: el.transform.y,
      width: Math.max(1, w),
      height: Math.max(1, h),
    });
  }
  return boxes;
}

function computeAggregateBounds(
  boxes: Array<{ x: number; y: number; width: number; height: number }>
): BoundsBox | null {
  if (boxes.length === 0) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const b of boxes) {
    if (b.x < minX) minX = b.x;
    if (b.y < minY) minY = b.y;
    if (b.x + b.width > maxX) maxX = b.x + b.width;
    if (b.y + b.height > maxY) maxY = b.y + b.height;
  }
  return { minX, minY, maxX, maxY };
}

function applyThemeColorToTextElement(
  el: TextDesignElement,
  theme: WeddingDecorativeTheme
): TextDesignElement {
  if (el.locked || el.themeLocked) return el;

  let nextFill = el.fill;
  if (el.themeRole === "headingText" || el.themeRole === "primary") {
    nextFill = theme.palette.headingColor;
  } else if (el.themeRole === "bodyText") {
    nextFill = theme.palette.bodyColor;
  } else if (el.themeRole === "accent" || el.themeRole === "secondary") {
    nextFill = theme.palette.accentColor;
  } else {
    // Fallback by typographic hierarchy only when user explicitly enabled text recoloring
    nextFill = el.fontSize >= 16 ? theme.palette.headingColor : theme.palette.bodyColor;
  }

  return {
    ...el,
    fill: nextFill,
  };
}

/**
 * Non-destructively applies a WeddingDecorativeTheme to a DesignDocument.
 */
export function applyDecorativeThemeToDocument(
  sourceDoc: DesignDocument,
  theme: WeddingDecorativeTheme,
  options: ApplyDecorativeThemeOptions = {}
): ApplyDecorativeThemeResult {
  const {
    replaceTemplateDecorations = true,
    applyBackground = true,
    applyBorder = true,
    applyTextColors = false,
    applyToAllPages = false,
    activePageId,
    confirmReplaceCustomBackground = false,
    confirmReplaceCustomBorder = false,
    forceReplaceModifiedDecorations = false,
  } = options;

  const nextDoc: DesignDocument = JSON.parse(JSON.stringify(sourceDoc));
  const warnings: string[] = [];
  const { widthPt, heightPt } = getPageDimensionsPt(nextDoc.dimensions, nextDoc.orientation);
  const { safeRectPt } = calculateBleedAndSafeZone(nextDoc.dimensions, nextDoc.orientation);
  const suffix = nextThemeSuffix();

  const stats = {
    pagesUpdated: 0,
    removedDecorations: 0,
    preservedModifiedDecorations: 0,
    preservedProtectedElements: 0,
    addedDecorations: 0,
    recoloredTextCount: 0,
    skippedBackgroundDueToProtection: false,
    skippedBorderDueToProtection: false,
  };

  const resolvedActivePageId = activePageId || nextDoc.pages[0]?.id;

  nextDoc.pages = nextDoc.pages.map((page) => {
    const isTargetPage = applyToAllPages || page.id === resolvedActivePageId;
    if (!isTargetPage) {
      return page;
    }
    stats.pagesUpdated += 1;

    // 1. Filter elements by ownership
    const keptElements: DesignElement[] = [];
    for (const el of page.elements) {
      const ownership = classifyElementOwnership(el);
      if (ownership === "replaceable-template-decoration") {
        if (replaceTemplateDecorations) {
          stats.removedDecorations += 1;
          continue;
        }
        keptElements.push(el);
      } else if (ownership === "user-modified-template-decoration") {
        if (replaceTemplateDecorations && forceReplaceModifiedDecorations) {
          stats.removedDecorations += 1;
          continue;
        }
        stats.preservedModifiedDecorations += 1;
        keptElements.push(el);
      } else {
        stats.preservedProtectedElements += 1;
        keptElements.push(el);
      }
    }

    // 2. Optional text color application on kept text elements
    const processedKeptElements = keptElements.map((el) => {
      if (applyTextColors && el.type === "text" && !el.locked && !el.themeLocked) {
        stats.recoloredTextCount += 1;
        return applyThemeColorToTextElement(el, theme);
      }
      return el;
    });

    // 3. Background handling (protected if customized/unknown unless confirmed)
    let nextBackground = page.background;
    let nextBackgroundCustomized = page.backgroundCustomized;
    if (applyBackground) {
      const bgCustomized = isPageBackgroundCustomized(sourceDoc, page);
      if (bgCustomized && !confirmReplaceCustomBackground) {
        stats.skippedBackgroundDueToProtection = true;
      } else {
        nextBackground = JSON.parse(JSON.stringify(theme.background));
        nextBackgroundCustomized = false;
      }
    }

    // 4. Border / Frame handling
    let canApplyBorder = applyBorder;
    let nextBorderConfig = page.borderConfig;
    let nextBorderCustomized = page.borderCustomized;
    if (applyBorder) {
      const borderCustomized = isPageBorderCustomized(sourceDoc, page);
      if (borderCustomized && !confirmReplaceCustomBorder) {
        canApplyBorder = false;
        stats.skippedBorderDueToProtection = true;
      } else {
        // Clear old smart border config if theme frame replaces it cleanly
        nextBorderConfig = undefined;
        nextBorderCustomized = false;
      }
    }

    // 5. Compute protected content bounds & safe z-index layering
    const contentBoxes = getProtectedContentBoxes(processedKeptElements, widthPt, heightPt);
    const contentBounds = computeAggregateBounds(contentBoxes);
    const minProtectedZ = processedKeptElements.reduce(
      (min, el) => Math.min(min, el.zIndex ?? 10),
      10
    );
    const maxProtectedZ = processedKeptElements.reduce(
      (max, el) => Math.max(max, el.zIndex ?? 10),
      10
    );

    const frameZBase = Math.min(1, minProtectedZ - 2);
    const ornamentZBase = Math.max(maxProtectedZ + 1, 25);

    const newDecorations: DesignElement[] = [];
    const safeInset = Math.max(8, Math.min(14, safeRectPt.x * 0.7));
    const innerInset = safeInset + 5.5;

    // 5a. Perimeter Frames (never stretched portrait-to-landscape; drawn directly to target page bounds)
    if (canApplyBorder) {
      const outerFrame = makeWeddingFrame(
        `wtheme-${page.id}-frame-outer-${suffix}`,
        `${theme.name} Outer Frame`,
        safeInset,
        theme.frame.outerStroke,
        theme.frame.outerWidth,
        frameZBase,
        { cornerRadius: theme.frame.cornerRadius }
      );
      outerFrame.transform.width = Math.max(20, widthPt - safeInset * 2);
      outerFrame.transform.height = Math.max(20, heightPt - safeInset * 2);

      const innerFrame = makeWeddingFrame(
        `wtheme-${page.id}-frame-inner-${suffix}`,
        `${theme.name} Inner Frame`,
        innerInset,
        theme.frame.innerStroke,
        theme.frame.innerWidth,
        frameZBase + 1,
        { cornerRadius: theme.frame.cornerRadius }
      );
      innerFrame.transform.width = Math.max(16, widthPt - innerInset * 2);
      innerFrame.transform.height = Math.max(16, heightPt - innerInset * 2);

      newDecorations.push(outerFrame, innerFrame);
    }

    // 5b. Four Corners (adaptive size & aspect-ratio preserved; shrunk if near content)
    const minSide = Math.min(widthPt, heightPt);
    const scaleFactor = minSide / 360;
    let cornerSize = Math.max(24, Math.min(54, theme.cornerOrnament.size * scaleFactor));
    const cornerInset = Math.max(safeInset + 2, theme.cornerOrnament.inset * scaleFactor);

    const testCornerOverlaps = (sz: number) => {
      const cBoxes = [
        { x: cornerInset, y: cornerInset, width: sz, height: sz },
        { x: widthPt - cornerInset - sz, y: cornerInset, width: sz, height: sz },
        { x: cornerInset, y: heightPt - cornerInset - sz, width: sz, height: sz },
        { x: widthPt - cornerInset - sz, y: heightPt - cornerInset - sz, width: sz, height: sz },
      ];
      return cBoxes.some((cb) => contentBoxes.some((pb) => rectsOverlap(cb, pb, 2)));
    };

    if (testCornerOverlaps(cornerSize)) {
      const shrunk = Math.max(20, cornerSize * 0.65);
      cornerSize = shrunk;
    }

    if (!testCornerOverlaps(cornerSize)) {
      const corners = makeWeddingCornerSet(nextDoc.assets, {
        idPrefix: `wtheme-${page.id}-corner-${suffix}`,
        ornamentId: theme.cornerOrnament.ornamentId,
        primaryColor: theme.palette.primary,
        secondaryColor: theme.palette.secondary,
        inset: cornerInset,
        size: cornerSize,
        zIndexStart: ornamentZBase,
        opacity: theme.cornerOrnament.opacity ?? 1,
      });
      // Reposition right/bottom corners to actual page widthPt × heightPt
      const [tl, tr, bl, br] = corners;
      tr.transform.x = widthPt - cornerInset - cornerSize;
      bl.transform.y = heightPt - cornerInset - cornerSize;
      br.transform.x = widthPt - cornerInset - cornerSize;
      br.transform.y = heightPt - cornerInset - cornerSize;
      newDecorations.push(tl, tr, bl, br);
    } else {
      warnings.push(
        `Corner ornaments on "${page.name}" were omitted because existing content occupies the corner safe area.`
      );
    }

    // 5c. Header Ornament (aspect-ratio preserved, bounded above content)
    const topBandStart = innerInset + 4;
    const maxTopBandEnd = contentBounds
      ? Math.max(topBandStart, contentBounds.minY - 4)
      : topBandStart + theme.headerOrnament.height * scaleFactor;
    const availableTopH = maxTopBandEnd - topBandStart;
    const maxHeaderW = Math.max(40, widthPt - (cornerInset + cornerSize + 8) * 2);

    if (availableTopH >= 18) {
      const targetH = Math.min(theme.headerOrnament.height * scaleFactor, availableTopH);
      const aspect = theme.headerOrnament.width / Math.max(1, theme.headerOrnament.height);
      let finalW = targetH * aspect;
      let finalH = targetH;
      if (finalW > maxHeaderW) {
        finalW = maxHeaderW;
        finalH = finalW / aspect;
      }
      if (finalH >= 14 && finalW >= 18) {
        const headerEl = createWeddingOrnament(nextDoc.assets, {
          id: `wtheme-${page.id}-header-${suffix}`,
          name: `${theme.name} Header Ornament`,
          ornamentId: theme.headerOrnament.ornamentId,
          primaryColor: theme.palette.primary,
          secondaryColor: theme.palette.secondary,
          x: (widthPt - finalW) / 2,
          y: topBandStart + Math.max(0, (availableTopH - finalH) * 0.35),
          width: finalW,
          height: finalH,
          zIndex: ornamentZBase + 4,
          opacity: theme.headerOrnament.opacity ?? 1,
          decorationRole: "vector-element",
          decorationZone: "header-motif",
          elementSource: "template",
        });
        newDecorations.push(headerEl);
      }
    } else if (contentBounds) {
      warnings.push(
        `Header ornament on "${page.name}" was omitted because existing text/images are near the top edge.`
      );
    }

    // 5d. Footer Ornament (aspect-ratio preserved, bounded below content)
    const bottomBandEnd = heightPt - innerInset - 4;
    const minBottomBandStart = contentBounds
      ? Math.min(bottomBandEnd, contentBounds.maxY + 4)
      : bottomBandEnd - theme.footerOrnament.height * scaleFactor;
    const availableBottomH = bottomBandEnd - minBottomBandStart;
    const maxFooterW = Math.max(40, widthPt - (cornerInset + cornerSize + 8) * 2);

    if (availableBottomH >= 18) {
      const targetH = Math.min(theme.footerOrnament.height * scaleFactor, availableBottomH);
      const aspect = theme.footerOrnament.width / Math.max(1, theme.footerOrnament.height);
      let finalW = targetH * aspect;
      let finalH = targetH;
      if (finalW > maxFooterW) {
        finalW = maxFooterW;
        finalH = finalW / aspect;
      }
      if (finalH >= 14 && finalW >= 18) {
        const footerEl = createWeddingOrnament(nextDoc.assets, {
          id: `wtheme-${page.id}-footer-${suffix}`,
          name: `${theme.name} Footer Ornament`,
          ornamentId: theme.footerOrnament.ornamentId,
          primaryColor: theme.palette.primary,
          secondaryColor: theme.palette.secondary,
          x: (widthPt - finalW) / 2,
          y: bottomBandEnd - finalH - Math.max(0, (availableBottomH - finalH) * 0.25),
          width: finalW,
          height: finalH,
          zIndex: ornamentZBase + 5,
          opacity: theme.footerOrnament.opacity ?? 1,
          decorationRole: "vector-element",
          decorationZone: "footer-motif",
          elementSource: "template",
        });
        newDecorations.push(footerEl);
      }
    } else if (contentBounds) {
      warnings.push(
        `Footer ornament on "${page.name}" was omitted because existing text/images are near the bottom edge.`
      );
    }

    // 5e. Optional Divider Ornament (placed only in a non-overlapping vertical gap)
    const divAspect = theme.dividerOrnament.width / Math.max(1, theme.dividerOrnament.height);
    const divW = Math.min(widthPt - innerInset * 4, theme.dividerOrnament.width * (widthPt / 360));
    const divH = Math.max(12, Math.min(24, divW / divAspect));
    const divX = (widthPt - divW) / 2;

    // Candidate Y positions: between header & content, or 46% / 64% of page height if clear
    const candidateYs = [
      contentBounds ? contentBounds.minY - divH - 4 : heightPt * 0.28,
      heightPt * 0.52,
      heightPt * 0.66,
    ];
    for (const cy of candidateYs) {
      if (cy < topBandStart + 18 || cy + divH > bottomBandEnd - 18) continue;
      const box = { x: divX, y: cy, width: divW, height: divH };
      if (!contentBoxes.some((pb) => rectsOverlap(box, pb, 3))) {
        const divEl = createWeddingOrnament(nextDoc.assets, {
          id: `wtheme-${page.id}-divider-${suffix}`,
          name: `${theme.name} Divider`,
          ornamentId: theme.dividerOrnament.ornamentId,
          primaryColor: theme.palette.primary,
          secondaryColor: theme.palette.secondary,
          x: divX,
          y: cy,
          width: divW,
          height: divH,
          zIndex: ornamentZBase + 6,
          opacity: theme.dividerOrnament.opacity ?? 1,
          decorationRole: "divider",
          decorationZone: "divider",
          elementSource: "template",
        });
        newDecorations.push(divEl);
        break;
      }
    }

    stats.addedDecorations += newDecorations.length;

    const mergedElements = [...processedKeptElements, ...newDecorations].sort(
      (a, b) => (a.zIndex ?? 0) - (b.zIndex ?? 0)
    );

    return {
      ...page,
      background: nextBackground,
      backgroundCustomized: nextBackgroundCustomized,
      borderConfig: nextBorderConfig,
      borderCustomized: nextBorderCustomized,
      elements: mergedElements,
    };
  });

  // 6. Clean up unreferenced decorative SVG assets from nextDoc.assets
  // (User-uploaded images and assets still used on any page remain intact;
  // HistoryManager snapshots keep their own copies for Undo/Redo.)
  const referencedAssetIds = new Set<string>();
  for (const page of nextDoc.pages) {
    if (page.background.type === "image" && page.background.assetId) {
      referencedAssetIds.add(page.background.assetId);
    }
    for (const el of page.elements) {
      if (el.type === "image") {
        referencedAssetIds.add(el.assetId);
      }
    }
  }
  const cleanedAssets: Record<string, DesignAsset> = {};
  for (const [assetId, asset] of Object.entries(nextDoc.assets)) {
    const isDecorativeSvgAsset =
      asset.type === "svg" &&
      (assetId.startsWith("asset-dec-") ||
        assetId.startsWith("asset-orn-") ||
        assetId.startsWith("asset-wed-") ||
        assetId.startsWith("asset-nat-") ||
        assetId.startsWith("asset-div-") ||
        assetId.startsWith("asset-gen-"));

    if (!isDecorativeSvgAsset || referencedAssetIds.has(assetId)) {
      cleanedAssets[assetId] = asset;
    }
  }
  nextDoc.assets = cleanedAssets;

  nextDoc.metadata = {
    ...nextDoc.metadata,
    weddingThemeId: theme.id,
    updatedAt: new Date().toISOString(),
  };

  return {
    document: nextDoc,
    warnings: Array.from(new Set(warnings)),
    stats,
  };
}
