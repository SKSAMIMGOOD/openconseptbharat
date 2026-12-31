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
  secondaryInstitutionName?: string;
  secondaryExamTitleLines?: string[];
  secondarySubjectLine?: string;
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
  secondaryHeading?: string;
  secondaryLines?: string[];
  fontSizePt: number;
  lineHeightMm: number;
}

export interface SectionHeaderBlock extends PositionedBlockBase {
  kind: "section-header";
  sectionId: string;
  heading: string;
  headingLines?: string[];
  secondaryHeadingLines?: string[];
  headingLineHeightMm?: number;
  attemptLabel: string;
  marksExpression: string;
  instructionLines: string[];
  secondaryInstructionLines?: string[];
  instructionFontSizePt?: number;
  fontSizePt: number;
  lineHeightMm: number;
}

export interface McqOptionLayoutItem {
  label: string;
  lines: string[];
  secondaryLines?: string[];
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
  secondaryPromptLines?: string[];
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
  secondaryPromptLines?: string[];
  marksLabel: string;
  fontSizePt: number;
  lineHeightMm: number;
  secondaryFontSizePt?: number;
  secondaryLineHeightMm?: number;
  secondarySpacingMm?: number;
  secondaryDirection?: TextDirection;
  secondaryLangBcp47?: string;
  bilingualDisplayOrder?: "primary-first" | "secondary-first";
  mcqOptions?: McqOptionLayoutItem[];
  trueFalseLabel?: string;
  secondaryTrueFalseLabel?: string;
  assertionLines?: string[];
  secondaryAssertionLines?: string[];
  reasonLines?: string[];
  secondaryReasonLines?: string[];
  givenValuesLines?: string[];
  secondaryGivenValuesLines?: string[];
  arrangeItems?: Array<{
    label: string;
    lines: string[];
    secondaryLines?: string[];
  }>;
  mathItems?: MathLayoutItem[];
  subQuestions?: SubQuestionLayoutItem[];
  isOrAlternative?: boolean;
}

export interface ImageLayoutBlock extends PositionedBlockBase {
  kind: "image-block";
  sectionId: string;
  questionId: string;
  attachmentId?: string;
  assetId: string;
  caption?: string;
  secondaryCaption?: string;
  labels?: string[];
  secondaryLabels?: string[];
  imageWidthMm: number;
  imageHeightMm: number;
  alignment: "left" | "center" | "right";
  showBorder: boolean;
  grayscale: boolean;
  isManualPosition?: boolean;
  manualRelativeXMm?: number;
  manualRelativeYMm?: number;
  questionRegionOriginXMm?: number;
  questionRegionOriginYMm?: number;
  zIndex?: number;
}

export interface ManualTextLayoutBlock extends PositionedBlockBase {
  kind: "manual-text";
  objectId: string;
  scope: "question" | "page";
  sectionId?: string;
  questionId?: string;
  pageNumber?: number;
  relativeXMm: number;
  relativeYMm: number;
  regionOriginXMm: number;
  regionOriginYMm: number;
  text: string;
  lines: string[];
  fontFamily: string;
  fontSizePt: number;
  lineHeightMm: number;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  color: string;
  align: "left" | "center" | "right";
  zIndex: number;
}

export interface ManualAnswerLineLayoutBlock extends PositionedBlockBase {
  kind: "manual-answer-line";
  objectId: string;
  scope: "question" | "page";
  sectionId?: string;
  questionId?: string;
  pageNumber?: number;
  relativeXMm: number;
  relativeYMm: number;
  regionOriginXMm: number;
  regionOriginYMm: number;
  lineStyle: "solid" | "dotted" | "dashed" | "blank-box";
  lineCount: number;
  lineSpacingMm: number;
  strokeWidthMm: number;
  zIndex: number;
}

export interface PassageLayoutBlock extends PositionedBlockBase {
  kind: "passage-block";
  sectionId: string;
  questionId: string;
  title?: string;
  secondaryTitle?: string;
  lines: string[];
  secondaryLines?: string[];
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
    secondaryLeftLines?: string[];
    rightLabel: string;
    rightLines: string[];
    secondaryRightLines?: string[];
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
  | ManualTextLayoutBlock
  | ManualAnswerLineLayoutBlock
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
  bilingualEnabled?: boolean;
  secondaryBcp47?: string;
  secondaryDirection?: TextDirection;
  bilingualDisplayOrder?: "primary-first" | "secondary-first";
  secondaryFontSizePt?: number;
  secondaryLineHeightMm?: number;
  secondarySpacingMm?: number;
  pages: PageLayout[];
  warnings: LayoutWarning[];
}
