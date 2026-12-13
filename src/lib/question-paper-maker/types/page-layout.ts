/**
 * Question Paper Maker — Page Settings, Layout & Typography Types
 *
 * All physical dimensions use millimeters (mm) for compatibility with
 * `src/constants/design-dimensions.ts` (mmToPoints, pointsToMm, mmToPixels).
 * Typography sizes use PostScript points (pt).
 */

export type PaperSizeId = "A4" | "A5" | "A3" | "LETTER" | "LEGAL" | "CUSTOM";

export type PageOrientation = "portrait" | "landscape";

export type ColumnLayoutMode = "single" | "double";

export type PageNumberPosition =
  | "bottom-center"
  | "bottom-right"
  | "bottom-left"
  | "top-right";

export type PageNumberFormat = "numeric" | "page-x-of-y";

export interface PaperDimensionsMm {
  widthMm: number;
  heightMm: number;
}

export interface PageMarginsMm {
  topMm: number;
  rightMm: number;
  bottomMm: number;
  leftMm: number;
}

export interface PageNumberingConfig {
  enabled: boolean;
  position: PageNumberPosition;
  format: PageNumberFormat;
}

export interface HeaderFooterConfig {
  showHeader: boolean;
  headerText: string;
  showInstitutionHeaderOnFirstPageOnly: boolean;
  showFooter: boolean;
  footerText: string;
  showEndOfPaper?: boolean;
  endOfPaperText?: string;
}

export interface PageLayoutConfig {
  paperSize: PaperSizeId;
  /** Custom dimensions in mm (used when paperSize === "CUSTOM", or resolved from preset) */
  customDimensionsMm: PaperDimensionsMm;
  orientation: PageOrientation;
  marginsMm: PageMarginsMm;
  columns: ColumnLayoutMode;
  columnGapMm: number;
  pageNumbering: PageNumberingConfig;
  headerFooter: HeaderFooterConfig;
  /** Page background hex color (default "#FFFFFF") */
  backgroundColor: string;
}

export interface TypographyConfig {
  fontFamily: string;
  /** Base question body font size in points (pt) */
  fontSizePt: number;
  /** Institution heading font size in points (pt) */
  institutionFontSizePt?: number;
  /** Examination title font size in points (pt) */
  examHeadingFontSizePt?: number;
  /** Section heading font size in points (pt) */
  sectionHeadingFontSizePt?: number;
  /** Line height multiplier (e.g. 1.4) */
  lineSpacing: number;
  /** Vertical gap between consecutive questions in mm */
  questionSpacingMm: number;
  /** Vertical gap between consecutive sections in mm */
  sectionSpacingMm: number;
  /** Primary ink color hex (default "#000000") */
  textColor: string;
  /** Text alignment for body text */
  textAlign?: "start" | "justify";
}

export type PaperTemplateId =
  | "classic-school"
  | "compact-exam"
  | "university-exam"
  | "kids-worksheet"
  | "coaching-test"
  | "modern-exam"
  | "modern-academic"
  | "competitive-omr";

export interface TemplateConfig {
  templateId: PaperTemplateId;
  showHeaderBorder: boolean;
  showMarksBadge: boolean;
  compactMode: boolean;
  showWorksheetBorder?: boolean;
  setLabel?: string;
}
