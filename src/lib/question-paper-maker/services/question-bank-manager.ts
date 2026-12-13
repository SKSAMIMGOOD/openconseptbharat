/**
 * Question Paper Maker — Temporary In-Memory Question Bank Manager
 *
 * Pure helpers for adding, filtering, cloning, merging, and inserting
 * question bank items without mutating active paper state or using
 * persistent browser storage.
 */

import { cloneQuestionWithNewId } from "../factories/document-factory.ts";
import type {
  QuestionDifficulty,
  QuestionPaperDocument,
  QuestionRecord,
  QuestionType,
} from "../types/document.ts";
import type { QuestionBankItemV1 } from "../types/project-file.ts";
import { createStableId } from "../utils/id-generator.ts";

export interface QuestionBankFilter {
  query?: string;
  questionType?: QuestionType | "all";
  difficulty?: QuestionDifficulty | "all";
  subject?: string;
}

export function createBankItemFromQuestion(
  question: QuestionRecord,
  context: Pick<
    QuestionPaperDocument,
    "exam" | "languageConfig"
  >
): QuestionBankItemV1 {
  const cloned = cloneQuestionWithNewId(question);
  const assetIds = cloned.attachments.map((a) => a.assetId);

  return {
    id: createStableId("qbi"),
    questionType: cloned.type,
    subject: context.exam.subject.trim() || "General",
    educationLevelId: context.exam.educationLevelId,
    classOrCourseId: context.exam.classOrCourseId,
    chapterOrTopic:
      cloned.metadata?.chapter ||
      cloned.metadata?.topic ||
      "",
    difficulty: cloned.metadata?.difficulty ?? "medium",
    language: context.languageConfig.paperLanguage,
    question: cloned,
    answerKey: cloned.answerKey ? JSON.parse(JSON.stringify(cloned.answerKey)) : null,
    assetIds,
  };
}

export function filterQuestionBankItems(
  items: readonly QuestionBankItemV1[],
  filter: QuestionBankFilter
): QuestionBankItemV1[] {
  const q = filter.query?.trim().toLowerCase() ?? "";
  const subj = filter.subject?.trim().toLowerCase() ?? "";

  return items.filter((item) => {
    if (
      filter.questionType &&
      filter.questionType !== "all" &&
      item.questionType !== filter.questionType
    ) {
      return false;
    }
    if (
      filter.difficulty &&
      filter.difficulty !== "all" &&
      item.difficulty !== filter.difficulty
    ) {
      return false;
    }
    if (subj && !item.subject.toLowerCase().includes(subj)) {
      return false;
    }
    if (q) {
      const haystack = [
        item.question.prompt.text,
        item.subject,
        item.chapterOrTopic,
        ...(item.question.metadata?.tags ?? []),
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export function mergeQuestionBankItems(
  existing: readonly QuestionBankItemV1[],
  incoming: readonly QuestionBankItemV1[]
): QuestionBankItemV1[] {
  const existingPrompts = new Set(
    existing.map((it) => `${it.questionType}::${it.question.prompt.text.trim()}`)
  );
  const next = [...existing];
  for (const item of incoming) {
    const sig = `${item.questionType}::${item.question.prompt.text.trim()}`;
    if (!existingPrompts.has(sig) || item.question.prompt.text.trim() === "") {
      existingPrompts.add(sig);
      next.push({
        ...item,
        id: createStableId("qbi"),
        question: cloneQuestionWithNewId(item.question),
      });
    }
  }
  return next;
}

export function cloneBankItemForPaper(
  item: QuestionBankItemV1
): QuestionRecord {
  return cloneQuestionWithNewId(item.question);
}
