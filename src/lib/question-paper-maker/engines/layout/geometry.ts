/**
 * Question Paper Maker — Physical Paper Geometry & Margin Validation
 *
 * Reuses `mmToPoints`, `pointsToMm`, `mmToPixels`, and `resolvePaperDimensionsMm`
 * from `constants/page-layout.ts` (backed by `constants/design-dimensions.ts`).
 */

import {
  mmToPixels,
  mmToPoints,
  pointsToMm,
  resolvePaperDimensionsMm,
} from "../../constants/page-layout.ts";
import type { PageLayoutConfig, PageMarginsMm } from "../../types/page-layout.ts";
import type { ColumnRectMm, LayoutWarning, PageGeometry } from "./types.ts";

export { mmToPoints, pointsToMm, mmToPixels };

export const MIN_PAPER_DIMENSION_MM = 50;
export const MAX_PAPER_DIMENSION_MM = 600;
export const MIN_CONTENT_WIDTH_MM = 40;
export const MIN_CONTENT_HEIGHT_MM = 40;

export function ptToMm(pt: number): number {
  return pointsToMm(pt);
}

export function validatePaperGeometry(config: PageLayoutConfig): {
  widthMm: number;
  heightMm: number;
  marginsMm: PageMarginsMm;
  warnings: LayoutWarning[];
} {
  const warnings: LayoutWarning[] = [];
  const rawDims = resolvePaperDimensionsMm(
    config.paperSize,
    config.orientation,
    config.customDimensionsMm
  );

  let widthMm = rawDims.widthMm;
  let heightMm = rawDims.heightMm;

  if (
    !Number.isFinite(widthMm) ||
    !Number.isFinite(heightMm) ||
    widthMm < MIN_PAPER_DIMENSION_MM ||
    heightMm < MIN_PAPER_DIMENSION_MM ||
    widthMm > MAX_PAPER_DIMENSION_MM ||
    heightMm > MAX_PAPER_DIMENSION_MM
  ) {
    warnings.push({
      code: "INVALID_PAGE_DIMENSIONS",
      severity: "error",
      message: `Paper dimensions must be between ${MIN_PAPER_DIMENSION_MM} mm and ${MAX_PAPER_DIMENSION_MM} mm.`,
    });
    widthMm = Math.max(
      MIN_PAPER_DIMENSION_MM,
      Math.min(MAX_PAPER_DIMENSION_MM, Number.isFinite(widthMm) ? widthMm : 210)
    );
    heightMm = Math.max(
      MIN_PAPER_DIMENSION_MM,
      Math.min(MAX_PAPER_DIMENSION_MM, Number.isFinite(heightMm) ? heightMm : 297)
    );
  }

  const m = config.marginsMm;
  const marginsMm: PageMarginsMm = {
    topMm: Math.max(0, Number.isFinite(m.topMm) ? m.topMm : 15),
    rightMm: Math.max(0, Number.isFinite(m.rightMm) ? m.rightMm : 15),
    bottomMm: Math.max(0, Number.isFinite(m.bottomMm) ? m.bottomMm : 15),
    leftMm: Math.max(0, Number.isFinite(m.leftMm) ? m.leftMm : 15),
  };

  if (m.topMm < 0 || m.rightMm < 0 || m.bottomMm < 0 || m.leftMm < 0) {
    warnings.push({
      code: "INVALID_MARGINS",
      severity: "warning",
      message: "Negative margins were clamped to 0 mm.",
    });
  }

  const usableW = widthMm - marginsMm.leftMm - marginsMm.rightMm;
  const usableH = heightMm - marginsMm.topMm - marginsMm.bottomMm;

  if (usableW < MIN_CONTENT_WIDTH_MM || usableH < MIN_CONTENT_HEIGHT_MM) {
    warnings.push({
      code: "INSUFFICIENT_CONTENT_AREA",
      severity: "error",
      message:
        "Page margins leave insufficient printable content area. Reduce margins or increase paper size.",
    });
  }

  return { widthMm, heightMm, marginsMm, warnings };
}

export function computePageGeometry(
  config: PageLayoutConfig,
  options: { hasCompactHeader: boolean; hasFooter: boolean }
): { geometry: PageGeometry; warnings: LayoutWarning[] } {
  const { widthMm, heightMm, marginsMm, warnings } =
    validatePaperGeometry(config);

  const headerHeightMm = options.hasCompactHeader ? 8 : 0;
  const footerHeightMm = options.hasFooter ? 9 : 0;

  const contentX = marginsMm.leftMm;
  const contentY = marginsMm.topMm + headerHeightMm;
  const contentW = Math.max(
    MIN_CONTENT_WIDTH_MM,
    widthMm - marginsMm.leftMm - marginsMm.rightMm
  );
  const contentH = Math.max(
    MIN_CONTENT_HEIGHT_MM,
    heightMm - marginsMm.topMm - marginsMm.bottomMm - headerHeightMm - footerHeightMm
  );

  const columnGapMm =
    config.columns === "double"
      ? Math.max(4, Math.min(20, config.columnGapMm || 8))
      : 0;

  const columns: ColumnRectMm[] =
    config.columns === "double"
      ? (() => {
          const colW = (contentW - columnGapMm) / 2;
          return [
            {
              index: 0,
              xMm: contentX,
              yMm: contentY,
              widthMm: colW,
              heightMm: contentH,
            },
            {
              index: 1,
              xMm: contentX + colW + columnGapMm,
              yMm: contentY,
              widthMm: colW,
              heightMm: contentH,
            },
          ];
        })()
      : [
          {
            index: 0,
            xMm: contentX,
            yMm: contentY,
            widthMm: contentW,
            heightMm: contentH,
          },
        ];

  return {
    geometry: {
      paperSize: config.paperSize,
      orientation: config.orientation,
      widthMm,
      heightMm,
      widthPt: mmToPoints(widthMm),
      heightPt: mmToPoints(heightMm),
      marginsMm,
      headerHeightMm,
      footerHeightMm,
      contentRectMm: {
        xMm: contentX,
        yMm: contentY,
        widthMm: contentW,
        heightMm: contentH,
      },
      columnMode: config.columns,
      columnGapMm,
      columns,
    },
    warnings,
  };
}
