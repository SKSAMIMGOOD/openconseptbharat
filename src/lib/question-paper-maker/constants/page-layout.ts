/**
 * Question Paper Maker — Standard Paper Dimensions, Margins & Typography Defaults
 *
 * Reuses `mmToPoints`, `pointsToMm`, `mmToPixels` from `@/constants/design-dimensions`
 * to maintain consistent physical unit geometry across PrintReadyDesigns.in.
 */

import {
  mmToPixels,
  mmToPoints,
  pointsToMm,
} from "../../../constants/design-dimensions.ts";
import type {
  PageLayoutConfig,
  PageOrientation,
  PaperDimensionsMm,
  PaperSizeId,
  TypographyConfig,
} from "../types/page-layout.ts";

export { mmToPoints, pointsToMm, mmToPixels };

export interface PaperSizeDefinition {
  readonly id: Exclude<PaperSizeId, "CUSTOM">;
  readonly label: string;
  readonly widthMm: number;
  readonly heightMm: number;
}

export const STANDARD_PAPER_SIZES: Record<
  Exclude<PaperSizeId, "CUSTOM">,
  PaperSizeDefinition
> = {
  A4: { id: "A4", label: "A4 (210 × 297 mm)", widthMm: 210, heightMm: 297 },
  A5: { id: "A5", label: "A5 (148 × 210 mm)", widthMm: 148, heightMm: 210 },
  A3: { id: "A3", label: "A3 (297 × 420 mm)", widthMm: 297, heightMm: 420 },
  LETTER: {
    id: "LETTER",
    label: "Letter (215.9 × 279.4 mm)",
    widthMm: 215.9,
    heightMm: 279.4,
  },
  LEGAL: {
    id: "LEGAL",
    label: "Legal (215.9 × 355.6 mm)",
    widthMm: 215.9,
    heightMm: 355.6,
  },
};

export function resolvePaperDimensionsMm(
  paperSize: PaperSizeId,
  orientation: PageOrientation,
  customDimensionsMm?: PaperDimensionsMm
): PaperDimensionsMm {
  const base =
    paperSize === "CUSTOM"
      ? customDimensionsMm ?? { widthMm: 210, heightMm: 297 }
      : STANDARD_PAPER_SIZES[paperSize];

  const minSide = Math.min(base.widthMm, base.heightMm);
  const maxSide = Math.max(base.widthMm, base.heightMm);

  return orientation === "landscape"
    ? { widthMm: maxSide, heightMm: minSide }
    : { widthMm: minSide, heightMm: maxSide };
}

export const DEFAULT_PAPER_LAYOUT_CONFIG: PageLayoutConfig = {
  paperSize: "A4",
  customDimensionsMm: { widthMm: 210, heightMm: 297 },
  orientation: "portrait",
  marginsMm: {
    topMm: 15,
    rightMm: 15,
    bottomMm: 15,
    leftMm: 15,
  },
  columns: "single",
  columnGapMm: 8,
  pageNumbering: {
    enabled: true,
    position: "bottom-center",
    format: "page-x-of-y",
  },
  headerFooter: {
    showHeader: true,
    headerText: "",
    showInstitutionHeaderOnFirstPageOnly: true,
    showFooter: false,
    footerText: "",
  },
  backgroundColor: "#FFFFFF",
};

export const DEFAULT_TYPOGRAPHY_CONFIG: TypographyConfig = {
  fontFamily: "Inter",
  fontSizePt: 11,
  lineSpacing: 1.4,
  questionSpacingMm: 4,
  sectionSpacingMm: 7,
  textColor: "#000000",
};
