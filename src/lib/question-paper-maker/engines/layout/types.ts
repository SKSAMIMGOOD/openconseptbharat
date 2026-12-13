/**
 * Question Paper Maker — Authoritative Layout & Pagination Types
 *
 * Canonical units: millimeters (mm) for coordinates/dimensions and
 * PostScript points (pt) for typography. Independent of screen zoom or export DPI.
 */

import type {
  ColumnLayoutMode,
  PageMarginsMm,
  PageNumberPosition,
  PageOrientation,
  PaperSizeId,
} from "../../types/page-layout.ts";
import type { TemplateHeaderStyle } from "../../constants/templates.ts";
import type { ScriptId, TextDirection } from "../../types/language.ts";

export type LayoutWarningCode =
  | "INVALID_PAGE_DIMENSIONS"
  | "INVALID_MARGINS"
  | "INSUFFICIENT_CONTENT_AREA"
  | "FONT_LOAD_FAILED"
  | "OVERSIZED_BLOCK"
  | "UNBREAKABLE_CONTENT";

export interface LayoutWarning {
  code: LayoutWarningCode;
  severity: "warning" | "error";
  message: string;
  pageNumber?: number;
  sectionId?: string;
  questionId?: string;
}

export interface ColumnRectMm {
  index: number;
  xMm: number;
  yMm: number;
  widthMm: number;
  heightMm: number;
}

export interface PageGeometry {
  paperSize: PaperSizeId;
  orientation: PageOrientation;
  widthMm: number;
  heightMm: number;
  widthPt: number;
  heightPt: number;
  marginsMm: PageMarginsMm;
  headerHeightMm: number;
  footerHeightMm: number;
  contentRectMm: {
    xMm: number;
    yMm: number;
    widthMm: number;
    heightMm: number;
  };
  columnMode: ColumnLayoutMode;
  columnGapMm: number;
  columns: ColumnRectMm[];
}

export interface PositionedBlockBase {
  id: string;
  xMm: number;
  yMm: number;
  widthMm: number;
  heightMm: number;
  columnIndex: number;
}

export interface ExamMetadataRowItem {
  label: string;
  value: string;
  wrappedLines?: string[];
  widthMm: number;
  xOffsetMm: number;
  textAlign: "left" | "center" | "right";
}

export interface ExamMetadataRow {
  items: ExamMetadataRowItem[];
  heightMm: number;
}

export interface ExamHeaderBlock extends PositionedBlockBase {
  kind: "exam-header";
  logoAssetId: string | null;
  institutionName: string;
  institutionAddress: string;
  examTitle: string;
  examTitleLines?: string[];
  academicSubline: string;
  academicSublineLines?: string[];
  metadataItems: Array<{ label: string; value: string }>;
  metadataRows?: ExamMetadataRow[];
  institutionFontSizePt: number;
  examFontSizePt: number;
  showBorder: boolean;
  setLabel?: string;
  headerStyle?: TemplateHeaderStyle;
  logoPlacement?: "inline-left" | "top-center";
  departmentLine?: string;
}

export interface StudentFieldsBlock extends PositionedBlockBase {
  kind: "student-fields";
  fields: Array<{ id: string; label: string; widthRatio: "half" | "full" }>;
  layoutMode: "single-row" | "multi-row" | "boxed";
}

export interface InstructionsBlock extends PositionedBlockBase {
  kind: "instructions";
  heading: string;
  lines: string[];
  fontSizePt: number;
  lineHeightMm: number;
}

export interface SectionHeaderBlock extends PositionedBlockBase {
  kind: "section-header";
  sectionId: string;
  heading: string;
  headingLines?: string[];
  headingLineHeightMm?: number;
  attemptLabel: string;
  marksExpression: string;
  instructionLines: string[];
  instructionFontSizePt?: number;
  fontSizePt: number;
  lineHeightMm: number;
}

export interface McqOptionLayoutItem {
  label: string;
  lines: string[];
  xOffsetMm: number;
  yOffsetMm: number;
  widthMm: number;
  heightMm: number;
}

export interface MathLayoutItem {
  id: string;
  latex: string;
  displayMode: "inline" | "block";
  svgDataUrl: string;
  widthMm: number;
  heightMm: number;
}

export interface SubQuestionLayoutItem {
  id: string;
  label: string;
  promptLines: string[];
  marksLabel: string;
  mcqOptions?: McqOptionLayoutItem[];
  mathItems?: MathLayoutItem[];
  heightMm: number;
}

export interface QuestionBlock extends PositionedBlockBase {
  kind: "question";
  sectionId: string;
  questionId: string;
  numberLabel: string;
  numberColumnWidthMm: number;
  promptLines: string[];
  marksLabel: string;
  fontSizePt: number;
  lineHeightMm: number;
  mcqOptions?: McqOptionLayoutItem[];
  trueFalseLabel?: string;
  assertionLines?: string[];
  reasonLines?: string[];
  givenValuesLines?: string[];
  arrangeItems?: Array<{ label: string; lines: string[] }>;
  mathItems?: MathLayoutItem[];
  subQuestions?: SubQuestionLayoutItem[];
  isOrAlternative?: boolean;
}

export interface ImageLayoutBlock extends PositionedBlockBase {
  kind: "image-block";
  sectionId: string;
  questionId: string;
  assetId: string;
  caption?: string;
  labels?: string[];
  imageWidthMm: number;
  imageHeightMm: number;
  alignment: "left" | "center" | "right";
  showBorder: boolean;
  grayscale: boolean;
}

export interface PassageLayoutBlock extends PositionedBlockBase {
  kind: "passage-block";
  sectionId: string;
  questionId: string;
  title?: string;
  lines: string[];
  sourceAttribution?: string;
  isContinuation?: boolean;
  fontSizePt: number;
  lineHeightMm: number;
}

export interface SupportingTableBlock extends PositionedBlockBase {
  kind: "table-block";
  sectionId: string;
  questionId: string;
  headers: string[];
  rows: string[][];
  fontSizePt: number;
  lineHeightMm: number;
}

export interface OrSeparatorBlock extends PositionedBlockBase {
  kind: "or-separator";
  label: string;
  fontSizePt: number;
}

export interface MatchTableBlock extends PositionedBlockBase {
  kind: "match-table";
  sectionId: string;
  questionId: string;
  leftHeading: string;
  rightHeading: string;
  rows: Array<{
    leftLabel: string;
    leftLines: string[];
    rightLabel: string;
    rightLines: string[];
    rowHeightMm: number;
  }>;
  fontSizePt: number;
  lineHeightMm: number;
}

export interface AnswerSpaceBlock extends PositionedBlockBase {
  kind: "answer-space";
  style: "blank" | "ruled" | "grid" | "box";
  lineCount: number;
  lineSpacingMm: number;
}

export interface EndOfPaperBlock extends PositionedBlockBase {
  kind: "end-of-paper";
  text: string;
}

export type LayoutBlock =
  | ExamHeaderBlock
  | StudentFieldsBlock
  | InstructionsBlock
  | SectionHeaderBlock
  | QuestionBlock
  | MatchTableBlock
  | ImageLayoutBlock
  | PassageLayoutBlock
  | SupportingTableBlock
  | OrSeparatorBlock
  | AnswerSpaceBlock
  | EndOfPaperBlock;

export interface PageFooterLayout {
  pageNumberText: string;
  pageNumberPosition: PageNumberPosition | null;
  footerText: string;
}

export interface PageHeaderLayout {
  compactHeaderText: string;
}

export interface PageLayout {
  pageNumber: number;
  totalPages: number;
  geometry: PageGeometry;
  header: PageHeaderLayout | null;
  footer: PageFooterLayout | null;
  blocks: LayoutBlock[];
}

export interface DocumentLayout {
  documentId: string;
  direction: TextDirection;
  bcp47: string;
  fontFamily: string;
  fontFallbackStack: string;
  requiredFonts: string[];
  detectedScripts: ScriptId[];
  backgroundColor: string;
  textColor: string;
  showWorksheetBorder?: boolean;
  headerStyle?: TemplateHeaderStyle;
  pages: PageLayout[];
  warnings: LayoutWarning[];
}
