/**
 * Question Paper Maker — Deterministic Examination Set Generator
 *
 * Generates Set A, Set B, Set C, Set D (or custom sets) from an existing
 * QuestionPaperDocument without mutating the source document.
 * Preserves marks, locked questions, comprehension/case-study groups,
 * and option-position-dependent choices ("All of the above", etc.).
 */

import type {
  ExamSetConfiguration,
  QuestionOption,
  QuestionPaperDocument,
  QuestionRecord,
} from "../../types/document.ts";
import { calculatePaperMarks } from "../marks/calculator.ts";
import type { PaperMarksResult } from "../marks/types.ts";
import {
  generateAnswerKeySummary,
  type AnswerKeySummary,
} from "../answer-key/answer-key-generator.ts";

export interface GeneratedExamSet {
  setIndex: number;
  setLabel: string;
  document: QuestionPaperDocument;
  marks: PaperMarksResult;
  answerKeySummary: AnswerKeySummary;
}

/** Mulberry32 deterministic PRNG */
function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithRng<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

const POSITION_DEPENDENT_OPTION_REGEX =
  /\b(all of the above|none of the above|all of these|none of these|both\s*\(?[ab]\)?\s*and\s*\(?[bc]\)?)\b/i;

export function isOptionSetSafeToShuffle(options: readonly QuestionOption[]): boolean {
  return !options.some((opt) =>
    POSITION_DEPENDENT_OPTION_REGEX.test(opt.content.text)
  );
}

export function generateExaminationSetDocument(
  sourceDocument: QuestionPaperDocument,
  options: {
    setLabel: string;
    setIndex: number;
    seed: number;
    shuffleQuestions: boolean;
    shuffleOptions: boolean;
  }
): QuestionPaperDocument {
  const cloned = JSON.parse(
    JSON.stringify(sourceDocument)
  ) as QuestionPaperDocument;
  const rng = createSeededRng(options.seed + options.setIndex * 7919);

  cloned.template = {
    ...cloned.template,
    setLabel: options.setLabel,
  };

  cloned.sections = cloned.sections.map((section) => {
    let nextQuestions: QuestionRecord[] = section.questions.map((q) => {
      if (
        options.shuffleOptions &&
        (q.type === "mcq" || q.type === "multiple-correct") &&
        isOptionSetSafeToShuffle(q.options)
      ) {
        return {
          ...q,
          options: shuffleWithRng(q.options, rng),
        };
      }
      return q;
    });

    // Keep passage-based (comprehension / case-study) and lockedOrder questions pinned
    if (options.shuffleQuestions && nextQuestions.length > 1) {
      const movableIndices: number[] = [];
      const movableItems: QuestionRecord[] = [];
      nextQuestions.forEach((q, idx) => {
        const isGroupPinned =
          Boolean(q.lockedOrder) ||
          q.type === "comprehension" ||
          q.type === "case-study";
        if (!isGroupPinned) {
          movableIndices.push(idx);
          movableItems.push(q);
        }
      });

      if (movableItems.length > 1) {
        const shuffled = shuffleWithRng(movableItems, rng);
        const result = [...nextQuestions];
        movableIndices.forEach((origIdx, sIdx) => {
          result[origIdx] = shuffled[sIdx];
        });
        nextQuestions = result;
      }
    }

    return {
      ...section,
      questions: nextQuestions,
    };
  });

  return cloned;
}

export function generateAllExaminationSets(
  sourceDocument: QuestionPaperDocument,
  config: ExamSetConfiguration
): GeneratedExamSet[] {
  const count = Math.max(1, Math.min(8, config.setCount));
  const sets: GeneratedExamSet[] = [];

  for (let i = 0; i < count; i++) {
    const label =
      config.setLabels[i]?.trim() || `Set ${String.fromCharCode(65 + i)}`;
    const setDoc = generateExaminationSetDocument(sourceDocument, {
      setLabel: label,
      setIndex: i,
      seed: config.seed,
      shuffleQuestions: config.shuffleQuestions,
      shuffleOptions: config.shuffleOptions,
    });
    const marks = calculatePaperMarks(setDoc);
    const answerKeySummary = generateAnswerKeySummary(setDoc);
    sets.push({
      setIndex: i,
      setLabel: label,
      document: setDoc,
      marks,
      answerKeySummary,
    });
  }

  return sets;
}
