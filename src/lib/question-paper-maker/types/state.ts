/**
 * Question Paper Maker — In-Memory State, History & UI State Types
 */

import type {
  EmbeddedAssetMetadata,
  ExaminationInfo,
  InstitutionInfo,
  QuestionPaperDocument,
  QuestionRecord,
  QuestionSection,
  StudentFieldsLayoutMode,
  StudentInfoField,
} from "./document.ts";
import type { LanguageConfiguration, LanguageId } from "./language.ts";
import type {
  PageLayoutConfig,
  TemplateConfig,
  TypographyConfig,
} from "./page-layout.ts";

/**
 * Pure in-memory Undo/Redo history stack.
 * Never persisted to LocalStorage, SessionStorage, or IndexedDB.
 */
export interface DocumentHistoryState {
  past: QuestionPaperDocument[];
  present: QuestionPaperDocument;
  future: QuestionPaperDocument[];
  maxLength: number;
  activeTransactionId: string | null;
}

/**
 * Temporary UI state that must NEVER be recorded in Undo/Redo history.
 */
export interface WorkspaceUiState {
  activeSectionId: string | null;
  activeQuestionId: string | null;
  previewZoom: number;
  currentPageIndex: number;
  showAnswerKeyPreview: boolean;
  isDirtySinceLastExport: boolean;
  /** Workspace UI language preference (never creates Undo/Redo history entries) */
  interfaceLanguage: LanguageId;
  /** Input typing language preference for Phase 07 (never creates Undo/Redo history entries) */
  typingLanguage: LanguageId;
}

/**
 * Derived paper metrics computed outside the authoritative document state.
 */
export interface DerivedPaperMetrics {
  calculatedFullMarks: number;
  effectiveFullMarks: number;
  totalQuestions: number;
  totalSections: number;
  sectionMarksById: Record<string, number>;
}

/**
 * Session-only asset reference held in browser RAM (never serialized into history snapshots).
 */
export interface SessionAssetReference {
  id: string;
  objectUrl: string;
  blob: Blob;
  mimeType: string;
  sizeBytes: number;
}

export interface HistoryTransactionOptions {
  /** When set, consecutive updates sharing the same transactionId merge into a single undo step */
  transactionId?: string;
}

export type QuestionPaperAction =
  | { type: "CREATE_NEW_PAPER"; document: QuestionPaperDocument }
  | { type: "REPLACE_DOCUMENT"; document: QuestionPaperDocument }
  | { type: "RESET_SESSION"; document: QuestionPaperDocument }
  | {
      type: "UPDATE_INSTITUTION_INFO";
      patch: Partial<InstitutionInfo>;
      history?: HistoryTransactionOptions;
    }
  | {
      type: "UPDATE_EXAM_INFO";
      patch: Partial<ExaminationInfo>;
      history?: HistoryTransactionOptions;
    }
  | {
      type: "UPDATE_STUDENT_FIELDS";
      studentFields: StudentInfoField[];
      studentFieldsLayout?: StudentFieldsLayoutMode;
      history?: HistoryTransactionOptions;
    }
  | {
      type: "SET_INSTITUTION_LOGO";
      asset: EmbeddedAssetMetadata | null;
    }
  | {
      type: "REGISTER_ASSET";
      asset: EmbeddedAssetMetadata;
    }
  | {
      type: "UPDATE_LANGUAGE_SETTINGS";
      patch: Partial<LanguageConfiguration>;
    }
  | {
      type: "UPDATE_PAGE_SETTINGS";
      patch: Partial<PageLayoutConfig>;
    }
  | {
      type: "UPDATE_TYPOGRAPHY_SETTINGS";
      patch: Partial<TypographyConfig>;
    }
  | {
      type: "UPDATE_TEMPLATE_SETTINGS";
      patch: Partial<TemplateConfig>;
    }
  | {
      type: "ADD_SECTION";
      section: QuestionSection;
      index?: number;
    }
  | {
      type: "UPDATE_SECTION";
      sectionId: string;
      patch: Partial<Omit<QuestionSection, "id" | "questions">>;
      history?: HistoryTransactionOptions;
    }
  | {
      type: "DUPLICATE_SECTION";
      sectionId: string;
      duplicatedSection: QuestionSection;
    }
  | {
      type: "DELETE_SECTION";
      sectionId: string;
    }
  | {
      type: "REORDER_SECTIONS";
      fromIndex: number;
      toIndex: number;
    }
  | {
      type: "ADD_QUESTION";
      sectionId: string;
      question: QuestionRecord;
      index?: number;
    }
  | {
      type: "BULK_ADD_QUESTIONS";
      sectionId: string;
      questions: QuestionRecord[];
    }
  | {
      type: "UPDATE_QUESTION";
      sectionId: string;
      questionId: string;
      updater: (question: QuestionRecord) => QuestionRecord;
      history?: HistoryTransactionOptions;
    }
  | {
      type: "DUPLICATE_QUESTION";
      sectionId: string;
      questionId: string;
      duplicatedQuestion: QuestionRecord;
    }
  | {
      type: "DELETE_QUESTION";
      sectionId: string;
      questionId: string;
    }
  | {
      type: "REORDER_QUESTIONS";
      sectionId: string;
      fromIndex: number;
      toIndex: number;
    }
  | { type: "UNDO" }
  | { type: "REDO" }
  | { type: "COMMIT_HISTORY_TRANSACTION" }
  | {
      type: "APPLY_DOCUMENT_PATCH";
      updater: (doc: QuestionPaperDocument) => QuestionPaperDocument;
      history?: HistoryTransactionOptions;
    };
