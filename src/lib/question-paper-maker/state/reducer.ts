/**
 * Question Paper Maker — Pure In-Memory Document State Reducer
 *
 * Maintains stable IDs and immutable updates across all document, section,
 * question, language, page layout, and Undo/Redo actions.
 */

import { getLocalizedDefaultSectionInstruction } from "../languages/paper-labels.ts";
import type { QuestionPaperDocument } from "../types/document.ts";
import type {
  DocumentHistoryState,
  QuestionPaperAction,
} from "../types/state.ts";
import {
  commitHistoryTransaction,
  pushDocumentHistory,
  redoDocumentHistory,
  resetDocumentHistory,
  undoDocumentHistory,
} from "./history.ts";

function reorderArray<T>(items: readonly T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length ||
    fromIndex === toIndex
  ) {
    return [...items];
  }
  const copy = [...items];
  const [moved] = copy.splice(fromIndex, 1);
  copy.splice(toIndex, 0, moved);
  return copy;
}

export function questionPaperHistoryReducer(
  state: DocumentHistoryState,
  action: QuestionPaperAction
): DocumentHistoryState {
  switch (action.type) {
    case "CREATE_NEW_PAPER":
    case "RESET_SESSION":
      return resetDocumentHistory(action.document, state.maxLength);

    case "REPLACE_DOCUMENT":
      return pushDocumentHistory(state, action.document);

    case "UNDO":
      return undoDocumentHistory(state);

    case "REDO":
      return redoDocumentHistory(state);

    case "COMMIT_HISTORY_TRANSACTION":
      return commitHistoryTransaction(state);

    case "APPLY_DOCUMENT_PATCH": {
      const nextDoc = action.updater(state.present);
      if (nextDoc === state.present) return state;
      return pushDocumentHistory(state, nextDoc, action.history);
    }

    case "UPDATE_INSTITUTION_INFO": {
      const nextDoc: QuestionPaperDocument = {
        ...state.present,
        institution: {
          ...state.present.institution,
          ...action.patch,
        },
      };
      return pushDocumentHistory(state, nextDoc, action.history);
    }

    case "UPDATE_EXAM_INFO": {
      const nextDoc: QuestionPaperDocument = {
        ...state.present,
        exam: {
          ...state.present.exam,
          ...action.patch,
        },
      };
      return pushDocumentHistory(state, nextDoc, action.history);
    }

    case "UPDATE_STUDENT_FIELDS": {
      const nextDoc: QuestionPaperDocument = {
        ...state.present,
        studentFields: action.studentFields,
        ...(action.studentFieldsLayout !== undefined
          ? { studentFieldsLayout: action.studentFieldsLayout }
          : {}),
      };
      return pushDocumentHistory(state, nextDoc, action.history);
    }

    case "SET_INSTITUTION_LOGO": {
      const nextAssets = { ...state.present.assets };
      if (action.asset) {
        nextAssets[action.asset.id] = action.asset;
      }
      const nextDoc: QuestionPaperDocument = {
        ...state.present,
        institution: {
          ...state.present.institution,
          logoAssetId: action.asset ? action.asset.id : null,
        },
        assets: nextAssets,
      };
      return pushDocumentHistory(state, nextDoc);
    }

    case "REGISTER_ASSET": {
      const nextDoc: QuestionPaperDocument = {
        ...state.present,
        assets: {
          ...state.present.assets,
          [action.asset.id]: action.asset,
        },
      };
      return pushDocumentHistory(state, nextDoc);
    }

    case "UPDATE_LANGUAGE_SETTINGS": {
      const nextPaperLang =
        action.patch.paperLanguage ?? state.present.languageConfig.paperLanguage;
      const paperLangChanged =
        nextPaperLang !== state.present.languageConfig.paperLanguage;

      // Untouched default instructions follow paperLanguage; manually customized
      // instructions and all user-authored question content remain untouched.
      const nextSections = paperLangChanged
        ? state.present.sections.map((sec) => {
            if (!sec.usesDefaultInstruction) return sec;
            const localized = getLocalizedDefaultSectionInstruction(
              nextPaperLang,
              sec.questionType
            );
            return localized ? { ...sec, instructions: localized } : sec;
          })
        : state.present.sections;

      const nextDoc: QuestionPaperDocument = {
        ...state.present,
        sections: nextSections,
        languageConfig: {
          ...state.present.languageConfig,
          ...action.patch,
        },
      };
      return pushDocumentHistory(state, nextDoc);
    }

    case "UPDATE_PAGE_SETTINGS": {
      const nextDoc: QuestionPaperDocument = {
        ...state.present,
        pageLayout: {
          ...state.present.pageLayout,
          ...action.patch,
        },
      };
      return pushDocumentHistory(state, nextDoc);
    }

    case "UPDATE_TYPOGRAPHY_SETTINGS": {
      const nextDoc: QuestionPaperDocument = {
        ...state.present,
        typography: {
          ...state.present.typography,
          ...action.patch,
        },
      };
      return pushDocumentHistory(state, nextDoc);
    }

    case "UPDATE_TEMPLATE_SETTINGS": {
      const nextDoc: QuestionPaperDocument = {
        ...state.present,
        template: {
          ...state.present.template,
          ...action.patch,
        },
      };
      return pushDocumentHistory(state, nextDoc);
    }

    case "ADD_SECTION": {
      const sections = [...state.present.sections];
      const insertAt =
        action.index !== undefined
          ? Math.max(0, Math.min(action.index, sections.length))
          : sections.length;
      sections.splice(insertAt, 0, action.section);

      return pushDocumentHistory(state, {
        ...state.present,
        sections,
      });
    }

    case "UPDATE_SECTION": {
      const sections = state.present.sections.map((section) => {
        if (section.id !== action.sectionId) return section;
        const nextUsesDefault =
          action.patch.usesDefaultInstruction !== undefined
            ? action.patch.usesDefaultInstruction
            : action.patch.instructions !== undefined
            ? false
            : section.usesDefaultInstruction;
        return {
          ...section,
          ...action.patch,
          usesDefaultInstruction: nextUsesDefault,
        };
      });
      return pushDocumentHistory(
        state,
        { ...state.present, sections },
        action.history
      );
    }

    case "DUPLICATE_SECTION": {
      const idx = state.present.sections.findIndex(
        (s) => s.id === action.sectionId
      );
      if (idx === -1) return state;

      const sections = [...state.present.sections];
      sections.splice(idx + 1, 0, action.duplicatedSection);

      return pushDocumentHistory(state, {
        ...state.present,
        sections,
      });
    }

    case "DELETE_SECTION": {
      const sections = state.present.sections.filter(
        (s) => s.id !== action.sectionId
      );
      if (sections.length === state.present.sections.length) return state;

      return pushDocumentHistory(state, {
        ...state.present,
        sections,
      });
    }

    case "REORDER_SECTIONS": {
      const sections = reorderArray(
        state.present.sections,
        action.fromIndex,
        action.toIndex
      );
      return pushDocumentHistory(state, {
        ...state.present,
        sections,
      });
    }

    case "ADD_QUESTION": {
      const sections = state.present.sections.map((section) => {
        if (section.id !== action.sectionId) return section;
        const questions = [...section.questions];
        const insertAt =
          action.index !== undefined
            ? Math.max(0, Math.min(action.index, questions.length))
            : questions.length;
        questions.splice(insertAt, 0, action.question);
        return { ...section, questions };
      });

      return pushDocumentHistory(state, {
        ...state.present,
        sections,
      });
    }

    case "BULK_ADD_QUESTIONS": {
      if (action.questions.length === 0) return state;
      const sections = state.present.sections.map((section) => {
        if (section.id !== action.sectionId) return section;
        return {
          ...section,
          questions: [...section.questions, ...action.questions],
        };
      });

      return pushDocumentHistory(state, {
        ...state.present,
        sections,
      });
    }

    case "UPDATE_QUESTION": {
      const sections = state.present.sections.map((section) => {
        if (section.id !== action.sectionId) return section;
        const questions = section.questions.map((q) =>
          q.id === action.questionId ? action.updater(q) : q
        );
        return { ...section, questions };
      });

      return pushDocumentHistory(
        state,
        { ...state.present, sections },
        action.history
      );
    }

    case "DUPLICATE_QUESTION": {
      const sections = state.present.sections.map((section) => {
        if (section.id !== action.sectionId) return section;
        const idx = section.questions.findIndex(
          (q) => q.id === action.questionId
        );
        if (idx === -1) return section;
        const questions = [...section.questions];
        questions.splice(idx + 1, 0, action.duplicatedQuestion);
        return { ...section, questions };
      });

      return pushDocumentHistory(state, {
        ...state.present,
        sections,
      });
    }

    case "DELETE_QUESTION": {
      const sections = state.present.sections.map((section) => {
        if (section.id !== action.sectionId) return section;
        const questions = section.questions.filter(
          (q) => q.id !== action.questionId
        );
        return { ...section, questions };
      });

      return pushDocumentHistory(state, {
        ...state.present,
        sections,
      });
    }

    case "REORDER_QUESTIONS": {
      const sections = state.present.sections.map((section) => {
        if (section.id !== action.sectionId) return section;
        return {
          ...section,
          questions: reorderArray(
            section.questions,
            action.fromIndex,
            action.toIndex
          ),
        };
      });

      return pushDocumentHistory(state, {
        ...state.present,
        sections,
      });
    }

    default:
      return state;
  }
}
