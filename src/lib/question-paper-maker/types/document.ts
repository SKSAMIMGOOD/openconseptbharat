/**
 * Question Paper Maker — Core Document, Section & Question Data Models
 *
 * Extensible, strongly-typed document model using discriminated TypeScript unions
 * for all 16 supported question types. Derived values (such as calculated total marks)
 * are intentionally excluded from the authoritative document state.
 */

import type { EducationLevelId, StreamId, YearOrSemesterType } from "./education.ts";
import type { FieldTranslationMeta, LanguageConfiguration } from "./language.ts";
import type {
  PageLayoutConfig,
  TemplateConfig,
  TypographyConfig,
} from "./page-layout.ts";

export const QUESTION_PAPER_SCHEMA_VERSION = 1;

/**
 * Rich text & math representation (plain text + optional structured formatting/math).
 */
export interface MathExpression {
  id: string;
  latex: string;
  displayMode: "inline" | "block";
}

export interface RichTextRun {
  text: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  superscript?: boolean;
  subscript?: boolean;
  mathId?: string;
}

export interface RichContent {
  /** Plain text fallback / primary text content */
  text: string;
  /** Structured inline formatting runs (safe, non-HTML authoritative representation) */
  runs?: RichTextRun[];
  /** Optional structured inline formatting / serialized rich nodes for future editor */
  formattedHtml?: string;
  /** Embedded math expressions referenced by ID or inline tokens */
  mathExpressions?: MathExpression[];
  /** Optional secondary-language plain text for bilingual papers */
  secondaryText?: string;
  /** Translation metadata for secondaryText */
  translationMeta?: FieldTranslationMeta;
}

/**
 * Ephemeral asset reference metadata stored in the document.
 * Actual binary File/Blob/ObjectURLs live in the session-only asset registry,
 * keeping history snapshots lightweight.
 */
export interface EmbeddedAssetMetadata {
  id: string;
  fileName: string;
  mimeType: string;
  width?: number;
  height?: number;
  sizeBytes?: number;
}

export interface ManualObjectPositionMm {
  xMm: number;
  yMm: number;
  widthMm: number;
  heightMm: number;
}

export type WorkspaceEditingMode = "automatic" | "manual";

export interface ManualTextBoxObject {
  id: string;
  kind: "text-box";
  scope: "question" | "page";
  /** Question ID when scope === "question" */
  questionId?: string;
  /** 1-based page number when scope === "page" */
  pageNumber?: number;
  xMm: number;
  yMm: number;
  widthMm: number;
  heightMm?: number;
  text: string;
  fontFamily?: string;
  fontSizePt?: number;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  color?: string;
  align?: "left" | "center" | "right";
  lineSpacing?: number;
  zIndex?: number;
  studentPaperOnly?: boolean;
}

export interface ManualAnswerLineObject {
  id: string;
  kind: "answer-line";
  scope: "question" | "page";
  questionId?: string;
  pageNumber?: number;
  xMm: number;
  yMm: number;
  widthMm: number;
  heightMm: number;
  lineStyle: "solid" | "dotted" | "dashed" | "blank-box";
  lineCount: number;
  lineSpacingMm: number;
  strokeWidthMm: number;
  zIndex?: number;
  studentPaperOnly?: boolean;
}

export type ManualCanvasObject = ManualTextBoxObject | ManualAnswerLineObject;

export interface QuestionAttachment {
  id: string;
  assetId: string;
  caption?: string;
  secondaryCaption?: string;
  placement: "above" | "below" | "inline" | "side";
  maxWidthMm?: number;
  widthPercent?: number;
  alignment?: "left" | "center" | "right";
  showBorder?: boolean;
  grayscale?: boolean;
  labels?: string[];
  secondaryLabels?: string[];
  translationMeta?: Record<string, FieldTranslationMeta>;
  /** Optional manual position & size override in mm relative to question content region */
  manualRegion?: ManualObjectPositionMm;
  /** Whether figure caption moves together with image (default true) */
  moveCaptionWithImage?: boolean;
  /** Layer order for manual editing */
  zIndex?: number;
}

export interface AnswerWritingSpace {
  enabled: boolean;
  style: "blank" | "ruled" | "grid" | "box";
  /** Approximate height in mm reserved for student answer writing */
  heightMm: number;
  lineCount?: number;
}

export interface QuestionAnswerKey {
  /** Human-readable answer text or model solution */
  summaryText: string;
  /** Selected option IDs for objective questions */
  correctOptionIds?: string[];
  /** Boolean value for true/false questions */
  correctBoolean?: boolean;
  /** Numeric answer for numerical problems */
  correctNumericValue?: number;
  /** Ordered item IDs for arrange-in-order */
  correctOrderIds?: string[];
  /** Optional marking scheme / explanation */
  explanation?: RichContent;
}

export interface QuestionOption {
  id: string;
  label?: string;
  content: RichContent;
  attachmentAssetId?: string;
}

export interface MatchPair {
  id: string;
  left: RichContent;
  right: RichContent;
}

export interface SubQuestion {
  id: string;
  label: string;
  subType?: "short-answer" | "long-answer" | "one-word" | "mcq";
  prompt: RichContent;
  marks: number;
  options?: QuestionOption[];
  answerSpace?: AnswerWritingSpace;
  answerKey?: QuestionAnswerKey | null;
}

export type QuestionDifficulty = "easy" | "medium" | "hard";

export interface QuestionMetadata {
  topic?: string;
  chapter?: string;
  difficulty?: QuestionDifficulty;
  tags?: string[];
}

export type QuestionType =
  | "mcq"
  | "fill-in-blanks"
  | "true-false"
  | "match-columns"
  | "short-answer"
  | "long-answer"
  | "multiple-correct"
  | "assertion-reason"
  | "comprehension"
  | "numerical"
  | "image-based"
  | "diagram"
  | "arrange-order"
  | "one-word"
  | "case-study"
  | "custom";

export interface QuestionAlternative {
  /** Internal OR alternative question (recursive without nested OR) */
  prompt: RichContent;
  marksOverride?: number | null;
  attachments: QuestionAttachment[];
  subQuestions?: SubQuestion[];
  answerKey?: QuestionAnswerKey | null;
}

export interface QuestionBase<TType extends QuestionType> {
  id: string;
  type: TType;
  prompt: RichContent;
  /** Null means inherit section.defaultMarksPerQuestion */
  marksOverride: number | null;
  subQuestionScoringMode?: "child-sum" | "parent-override";
  orAlternative: QuestionAlternative | null;
  attachments: QuestionAttachment[];
  answerSpace: AnswerWritingSpace;
  subQuestions: SubQuestion[];
  answerKey: QuestionAnswerKey | null;
  pageBreakBefore?: boolean;
  /** When true, exam set shuffler keeps this question in its original position */
  lockedOrder?: boolean;
  metadata?: QuestionMetadata;
  /** Translation metadata for plain-string fields on this question (e.g. trueLabel, caseTitle) */
  secondaryFieldMeta?: Record<string, FieldTranslationMeta>;
  /** Question-linked custom text boxes and answer lines (Phase 2 manual editing) */
  manualObjects?: ManualCanvasObject[];
}

export type McqOptionLayout = "auto" | "horizontal" | "two-column" | "vertical";

export type FillBlankLength = "short" | "medium" | "long";

export type TrueFalseResponseFormat =
  | "blank-space"
  | "true-false-labels"
  | "answer-box";

export interface McqQuestion extends QuestionBase<"mcq"> {
  options: QuestionOption[];
  optionColumns: 1 | 2 | 4;
  optionLayout?: McqOptionLayout;
}

export interface FillInBlanksQuestion extends QuestionBase<"fill-in-blanks"> {
  /** Optional word bank shown to students */
  wordBank?: string[];
  blankLength?: FillBlankLength;
}

export interface TrueFalseQuestion extends QuestionBase<"true-false"> {
  trueLabel?: string;
  falseLabel?: string;
  secondaryTrueLabel?: string;
  secondaryFalseLabel?: string;
  responseFormat?: TrueFalseResponseFormat;
}

export interface MatchColumnsQuestion extends QuestionBase<"match-columns"> {
  leftColumnTitle: string;
  rightColumnTitle: string;
  /** Legacy paired rows (retained for fixture/import compatibility) */
  pairs: MatchPair[];
  /** Independent display items for left column */
  leftItems?: QuestionOption[];
  /** Independent display items for right column */
  rightItems?: QuestionOption[];
  /** Expected pairings mapping leftItem.id -> rightItem.id */
  correctMatches?: Record<string, string>;
}

export interface ShortAnswerQuestion extends QuestionBase<"short-answer"> {
  expectedWordLimit?: number;
}

export interface LongAnswerQuestion extends QuestionBase<"long-answer"> {
  expectedWordLimit?: number;
}

export interface MultipleCorrectQuestion extends QuestionBase<"multiple-correct"> {
  options: QuestionOption[];
  optionColumns: 1 | 2 | 4;
  optionLayout?: McqOptionLayout;
}

export interface AssertionReasonQuestion extends QuestionBase<"assertion-reason"> {
  assertion: RichContent;
  reason: RichContent;
  options: QuestionOption[];
}

export interface ComprehensionQuestion extends QuestionBase<"comprehension"> {
  passageTitle?: string;
  secondaryPassageTitle?: string;
  passage: RichContent;
  sourceAttribution?: string;
  secondarySourceAttribution?: string;
}

export interface NumericalQuestion extends QuestionBase<"numerical"> {
  givenValues?: string;
  secondaryGivenValues?: string;
  unit?: string;
  tolerance?: number;
  showFormulaHint?: boolean;
}

export interface ImageBasedQuestion extends QuestionBase<"image-based"> {
  options?: QuestionOption[];
}

export interface DiagramQuestion extends QuestionBase<"diagram"> {
  diagramInstruction?: string;
  secondaryDiagramInstruction?: string;
  includeDrawingBox: boolean;
}

export interface ArrangeOrderQuestion extends QuestionBase<"arrange-order"> {
  items: QuestionOption[];
}

export interface OneWordQuestion extends QuestionBase<"one-word"> {
  caseSensitive?: boolean;
}

export interface CaseStudyQuestion extends QuestionBase<"case-study"> {
  caseTitle?: string;
  secondaryCaseTitle?: string;
  caseText: RichContent;
  supportingTable?: {
    headers: string[];
    rows: string[][];
  };
}

export interface CustomQuestion extends QuestionBase<"custom"> {
  customTypeLabel: string;
  secondaryCustomTypeLabel?: string;
  options?: QuestionOption[];
}

export type QuestionRecord =
  | McqQuestion
  | FillInBlanksQuestion
  | TrueFalseQuestion
  | MatchColumnsQuestion
  | ShortAnswerQuestion
  | LongAnswerQuestion
  | MultipleCorrectQuestion
  | AssertionReasonQuestion
  | ComprehensionQuestion
  | NumericalQuestion
  | ImageBasedQuestion
  | DiagramQuestion
  | ArrangeOrderQuestion
  | OneWordQuestion
  | CaseStudyQuestion
  | CustomQuestion;

export type NumberingStyle =
  | "numeric"
  | "alpha-lower"
  | "alpha-upper"
  | "roman-lower"
  | "roman-upper"
  | "localized";

export interface SectionNumberingConfig {
  style: NumberingStyle;
  prefix: string;
  suffix: string;
  startAt: number;
}

export interface QuestionSection {
  id: string;
  questionType: QuestionType;
  customTitle: string;
  secondaryCustomTitle?: string;
  instructions: string;
  secondaryInstructions?: string;
  defaultMarksPerQuestion: number;
  /** Null means all questions in this section must be attempted */
  questionsToAttempt: number | null;
  questions: QuestionRecord[];
  numbering: SectionNumberingConfig;
  pageBreakBefore: boolean;
  defaultMcqOptionLayout?: McqOptionLayout;
  /** Tracks whether the section instruction is still an untouched default that may follow paperLanguage */
  usesDefaultInstruction?: boolean;
  /** Translation metadata for customTitle and instructions */
  translationMeta?: Record<string, FieldTranslationMeta>;
}

export interface InstitutionInfo {
  name: string;
  secondaryName?: string;
  address: string;
  secondaryAddress?: string;
  logoAssetId: string | null;
}

export interface ExaminationInfo {
  examinationName: string;
  secondaryExaminationName?: string;
  /** Optional preset identifier (kept separate from custom user-entered examinationName) */
  examinationPresetId?: string;
  academicSession: string;
  educationLevelId: EducationLevelId;
  classOrCourseId: string;
  customEducationLabel: string;
  customClassOrCourseLabel: string;
  streamId?: StreamId;
  customStreamLabel?: string;
  schoolSection?: string;
  termType?: YearOrSemesterType;
  yearOrSemesterId: string;
  customYearOrSemesterLabel: string;
  department: string;
  subject: string;
  secondarySubject?: string;
  subjectCode: string;
  examinationDate: string;
  durationMinutes: number | null;
  durationDisplay: string;
  customDurationLabel?: string;
  generalInstructions: string[];
  secondaryGeneralInstructions?: string[];
  showGeneralInstructions?: boolean;
  /** Optional manual override for full marks; null uses derived calculation */
  manualFullMarks: number | null;
  passingMarks?: number | null;
  /** Translation metadata for exam-level fields */
  translationMeta?: Record<string, FieldTranslationMeta>;
}

export type StudentFieldsLayoutMode = "single-row" | "multi-row" | "boxed";

export interface StudentInfoField {
  id: string;
  label: string;
  enabled: boolean;
  widthRatio?: "half" | "full";
  isCustom?: boolean;
}

export interface ExamSetConfiguration {
  setCount: number;
  setLabels: string[];
  seed: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
}

export interface QuestionPaperDocument {
  id: string;
  schemaVersion: number;
  institution: InstitutionInfo;
  exam: ExaminationInfo;
  sections: QuestionSection[];
  languageConfig: LanguageConfiguration;
  pageLayout: PageLayoutConfig;
  typography: TypographyConfig;
  template: TemplateConfig;
  studentFields: StudentInfoField[];
  studentFieldsLayout?: StudentFieldsLayoutMode;
  assets: Record<string, EmbeddedAssetMetadata>;
  examSetConfig?: ExamSetConfiguration;
  /** Workspace layout mode: "automatic" (default) or "manual" */
  workspaceMode?: WorkspaceEditingMode;
  /** Page-linked independent custom text boxes and answer lines */
  manualPageObjects?: ManualCanvasObject[];
}
