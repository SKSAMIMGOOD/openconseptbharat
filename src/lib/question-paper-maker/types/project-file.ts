/**
 * Question Paper Maker — Versioned Project (.qpaper) & Question Bank (.qbank) Types
 *
 * Imported files must always be treated as untrusted data and validated structurally
 * before entering in-memory document state.
 */

import type { EducationLevelId } from "./education.ts";
import type {
  EmbeddedAssetMetadata,
  ExaminationInfo,
  InstitutionInfo,
  ManualCanvasObject,
  QuestionAnswerKey,
  QuestionDifficulty,
  QuestionPaperDocument,
  QuestionRecord,
  QuestionSection,
  QuestionType,
  StudentFieldsLayoutMode,
  StudentInfoField,
  WorkspaceEditingMode,
} from "./document.ts";
import type { LanguageConfiguration, LanguageId } from "./language.ts";
import type {
  PageLayoutConfig,
  TemplateConfig,
  TypographyConfig,
} from "./page-layout.ts";

export const QPAPER_FORMAT_ID = "printreadydesigns.question-paper";
export const QPAPER_FILE_EXTENSION = ".qpaper";
export const QPAPER_SCHEMA_VERSION = 1;

export const QBANK_FORMAT_ID = "printreadydesigns.question-bank";
export const QBANK_FILE_EXTENSION = ".qbank";
export const QBANK_SCHEMA_VERSION = 1;

export type ProjectPackagingMode = "json" | "zip-bundle";

export interface QuestionPaperProjectFileV1 {
  format: typeof QPAPER_FORMAT_ID;
  schemaVersion: typeof QPAPER_SCHEMA_VERSION;
  packaging: ProjectPackagingMode;
  exportedAtIso: string;
  document: {
    id: string;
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
    workspaceMode?: WorkspaceEditingMode;
    manualPageObjects?: ManualCanvasObject[];
  };
  /** Optional standalone answer key summary derived at export time */
  answerKeyIncluded: boolean;
}

export interface QuestionBankItemV1 {
  id: string;
  questionType: QuestionType;
  subject: string;
  educationLevelId: EducationLevelId;
  classOrCourseId: string;
  chapterOrTopic: string;
  difficulty: QuestionDifficulty;
  language: LanguageId;
  question: QuestionRecord;
  answerKey: QuestionAnswerKey | null;
  assetIds: string[];
}

export interface QuestionBankFileV1 {
  format: typeof QBANK_FORMAT_ID;
  schemaVersion: typeof QBANK_SCHEMA_VERSION;
  packaging: ProjectPackagingMode;
  exportedAtIso: string;
  bankTitle: string;
  items: QuestionBankItemV1[];
  assets: Record<string, EmbeddedAssetMetadata>;
}

export interface FormatValidationResult<T> {
  isValid: boolean;
  data?: T;
  errors: string[];
  warnings: string[];
}

export function extractDocumentFromProjectFile(
  project: QuestionPaperProjectFileV1
): QuestionPaperDocument {
  return {
    ...project.document,
    schemaVersion: project.schemaVersion,
  };
}
