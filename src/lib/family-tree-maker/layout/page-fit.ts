/**
 * Free Family Tree Maker — Paper Dimensions, Available Bounds & Smart Page Fitting
 *
 * Reuses `resolvePaperDimensionsMm` and `mmToPoints` from existing infrastructure.
 * Never mutates user-selected paper size or orientation; produces non-intrusive
 * suggestions when content overflows.
 */

import {
  mmToPoints,
  resolvePaperDimensionsMm,
} from "../../question-paper-maker/constants/page-layout.ts";
import type { FamilyTreeDocumentSettings } from "../types/document.ts";
import type {
  LayoutSuggestion,
  RectBounds,
  ReservedDocumentSpacePt,
} from "./types.ts";

export interface PageGeometry {
  paperDimensionsPt: { width: number; height: number };
  availableAreaPt: RectBounds;
}

export const DEFAULT_RESERVED_DOCUMENT_SPACE_PT: ReservedDocumentSpacePt = {
  headerHeightPt: 34,
  footerHeightPt: 24,
};

export function computePageGeometry(
  settings: FamilyTreeDocumentSettings,
  reserved: ReservedDocumentSpacePt = DEFAULT_RESERVED_DOCUMENT_SPACE_PT
): PageGeometry {
  const dimsMm = resolvePaperDimensionsMm(
    settings.page.paperSize,
    settings.page.orientation,
    settings.page.customDimensionsMm
  );

  const widthPt = mmToPoints(dimsMm.widthMm);
  const heightPt = mmToPoints(dimsMm.heightMm);

  const leftPt = mmToPoints(settings.page.marginsMm.leftMm);
  const rightPt = mmToPoints(settings.page.marginsMm.rightMm);
  const topPt = mmToPoints(settings.page.marginsMm.topMm);
  const bottomPt = mmToPoints(settings.page.marginsMm.bottomMm);

  const availX = leftPt;
  const availY = topPt + reserved.headerHeightPt;
  const availW = Math.max(72, widthPt - leftPt - rightPt);
  const availH = Math.max(
    72,
    heightPt - topPt - bottomPt - reserved.headerHeightPt - reserved.footerHeightPt
  );

  return {
    paperDimensionsPt: { width: widthPt, height: heightPt },
    availableAreaPt: {
      x: availX,
      y: availY,
      width: availW,
      height: availH,
    },
  };
}

export function evaluatePageFit(
  contentBoundsPt: { width: number; height: number },
  availableAreaPt: RectBounds,
  settings: FamilyTreeDocumentSettings
): {
  overflowsPage: boolean;
  centerOffsetPt: { dx: number; dy: number };
  suggestions: LayoutSuggestion[];
} {
  const overflowsWidth = contentBoundsPt.width > availableAreaPt.width;
  const overflowsHeight = contentBoundsPt.height > availableAreaPt.height;
  const overflowsPage = overflowsWidth || overflowsHeight;

  const dx =
    contentBoundsPt.width <= availableAreaPt.width
      ? availableAreaPt.x + (availableAreaPt.width - contentBoundsPt.width) / 2
      : availableAreaPt.x;
  const dy = availableAreaPt.y + 8;

  const suggestions: LayoutSuggestion[] = [];
  if (overflowsPage) {
    if (overflowsWidth && settings.page.orientation === "portrait") {
      suggestions.push({
        type: "landscape",
        message:
          "Chart width exceeds portrait bounds. Consider switching to Landscape orientation.",
      });
    }
    if (
      settings.page.paperSize !== "A3" &&
      settings.page.paperSize !== "CUSTOM"
    ) {
      suggestions.push({
        type: "larger-paper",
        message:
          "Consider selecting A3 or Legal paper size for additional space.",
      });
    }
    if (
      settings.templateId !== "compact-hierarchy" &&
      settings.display.layoutDensity !== "compact"
    ) {
      suggestions.push({
        type: "compact-mode",
        message:
          "Switch to Compact Hierarchy or Compact density to reduce whitespace.",
      });
    }
    if (!settings.page.multipageEnabled) {
      suggestions.push({
        type: "enable-multipage",
        message:
          "Enable multipage layout to split large trees across numbered pages.",
      });
    }
  }

  return {
    overflowsPage,
    centerOffsetPt: { dx, dy },
    suggestions,
  };
}
