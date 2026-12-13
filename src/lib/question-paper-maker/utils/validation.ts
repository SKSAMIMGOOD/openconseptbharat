/**
 * Question Paper Maker — Non-Intrusive Question & Section Validation Helpers
 *
 * Validation state is computed on-the-fly outside authoritative document state.
 * Teachers are never blocked from leaving unfinished draft fields while editing.
 */

import type {
  FillBlankLength,
  MatchColumnsQuestion,
  QuestionOption,
  QuestionRecord,
  QuestionSection,
} from "../types/document.ts";

export const BLANK_TOKEN = "[[blank]]";

export function formatFillBlankPrompt(
  text: string,
  blankLength: FillBlankLength = "medium"
): string {
  const underline =
    blankLength === "short"
      ? "____"
      : blankLength === "long"
      ? "____________"
      : "________";
  return text.split(BLANK_TOKEN).join(underline);
}

/**
 * Resolves independent left/right items for Match the Columns, falling back
 * to legacy `pairs` if `leftItems`/`rightItems` have not been populated.
 */
export function resolveMatchColumnItems(question: MatchColumnsQuestion): {
  leftItems: QuestionOption[];
  rightItems: QuestionOption[];
  correctMatches: Record<string, string>;
} {
  if (question.leftItems && question.rightItems) {
    return {
      leftItems: question.leftItems,
      rightItems: question.rightItems,
      correctMatches: question.correctMatches ?? {},
    };
  }

  const leftItems: QuestionOption[] = question.pairs.map((p) => ({
    id: `${p.id}-L`,
    content: p.left,
  }));
  const rightItems: QuestionOption[] = question.pairs.map((p) => ({
    id: `${p.id}-R`,
    content: p.right,
  }));
  const correctMatches: Record<string, string> = {};
  question.pairs.forEach((p) => {
    correctMatches[`${p.id}-L`] = `${p.id}-R`;
  });

  return { leftItems, rightItems, correctMatches };
}

/**
 * Determines whether a question has meaningful authored content and should
 * appear in the student paper preview (filters out empty draft rows).
 */
export function isQuestionPopulated(question: QuestionRecord): boolean {
  if (
    question.prompt.text.trim().length > 0 ||
    (question.prompt.mathExpressions && question.prompt.mathExpressions.length > 0)
  ) {
    return true;
  }
  if (question.attachments && question.attachments.length > 0) {
    return true;
  }
  if (
    question.subQuestions &&
    question.subQuestions.some((sq) => sq.prompt.text.trim().length > 0)
  ) {
    return true;
  }
  if (question.type === "mcq" || question.type === "multiple-correct") {
    return question.options.some((opt) => opt.content.text.trim().length > 0);
  }
  if (question.type === "assertion-reason") {
    return (
      question.assertion.text.trim().length > 0 ||
      question.reason.text.trim().length > 0
    );
  }
  if (question.type === "comprehension") {
    return (
      question.passage.text.trim().length > 0 ||
      Boolean(question.passageTitle?.trim())
    );
  }
  if (question.type === "case-study") {
    return (
      question.caseText.text.trim().length > 0 ||
      Boolean(question.caseTitle?.trim())
    );
  }
  if (question.type === "arrange-order") {
    return question.items.some((item) => item.content.text.trim().length > 0);
  }
  if (question.type === "match-columns") {
    const { leftItems, rightItems } = resolveMatchColumnItems(question);
    return (
      leftItems.some((i) => i.content.text.trim().length > 0) ||
      rightItems.some((i) => i.content.text.trim().length > 0)
    );
  }
  return false;
}

export interface QuestionValidationIssue {
  code: string;
  message: string;
}

export function validateQuestionRecord(
  question: QuestionRecord
): QuestionValidationIssue[] {
  const issues: QuestionValidationIssue[] = [];

  if (question.marksOverride !== null && (Number.isNaN(question.marksOverride) || question.marksOverride < 0)) {
    issues.push({
      code: "INVALID_MARKS",
      message: "Marks override must be a non-negative number.",
    });
  }

  if (question.prompt.text.trim().length === 0) {
    issues.push({
      code: "EMPTY_PROMPT",
      message: "Question prompt is empty (draft).",
    });
  }

  if (question.type === "mcq" || question.type === "multiple-correct") {
    const nonEmptyOpts = question.options.filter(
      (o) => o.content.text.trim().length > 0
    );
    if (nonEmptyOpts.length < 2) {
      issues.push({
        code: "INCOMPLETE_OPTIONS",
        message: "Objective question should have at least 2 filled options.",
      });
    }
    if (question.answerKey?.correctOptionIds?.length) {
      const validIds = new Set(question.options.map((o) => o.id));
      const hasInvalid = question.answerKey.correctOptionIds.some(
        (id) => !validIds.has(id)
      );
      if (hasInvalid) {
        issues.push({
          code: "INVALID_ANSWER_REF",
          message: "Selected correct answer no longer matches an option.",
        });
      }
    }
  }

  if (question.type === "assertion-reason") {
    if (question.assertion.text.trim().length === 0) {
      issues.push({
        code: "INCOMPLETE_ASSERTION_REASON",
        message: "Assertion statement is empty.",
      });
    }
    if (question.reason.text.trim().length === 0) {
      issues.push({
        code: "INCOMPLETE_ASSERTION_REASON",
        message: "Reason statement is empty.",
      });
    }
  }

  if (question.type === "comprehension") {
    if (question.passage.text.trim().length === 0) {
      issues.push({
        code: "EMPTY_PASSAGE",
        message: "Comprehension reading passage is empty.",
      });
    }
  }

  if (question.type === "case-study") {
    if (question.caseText.text.trim().length === 0) {
      issues.push({
        code: "EMPTY_CASE_STUDY",
        message: "Case study scenario description is empty.",
      });
    }
  }

  if (question.type === "arrange-order") {
    const filled = question.items.filter((i) => i.content.text.trim().length > 0);
    if (filled.length < 2) {
      issues.push({
        code: "INCOMPLETE_ORDER_ITEMS",
        message: "Arrange in Order should have at least 2 filled items.",
      });
    }
  }

  if (question.subQuestions.length > 0) {
    const invalidSub = question.subQuestions.some(
      (sq) => Number.isNaN(sq.marks) || sq.marks < 0
    );
    if (invalidSub) {
      issues.push({
        code: "INVALID_SUBQUESTION_MARKS",
        message: "Sub-question marks must be non-negative numbers.",
      });
    }
  }

  if (question.type === "match-columns") {
    const { leftItems, rightItems } = resolveMatchColumnItems(question);
    const hasEmptyLeft = leftItems.some((i) => i.content.text.trim().length === 0);
    const hasEmptyRight = rightItems.some((i) => i.content.text.trim().length === 0);
    if (leftItems.length < 2 || rightItems.length < 2) {
      issues.push({
        code: "INCOMPLETE_MATCH_ROWS",
        message: "Match the Columns should have at least 2 items per column.",
      });
    } else if (hasEmptyLeft || hasEmptyRight) {
      issues.push({
        code: "EMPTY_MATCH_ITEM",
        message: "Some matching column entries are empty.",
      });
    }
  }

  return issues;
}

export function validateSectionAttemptCount(section: QuestionSection): string | null {
  if (section.questionsToAttempt === null) return null;
  if (!Number.isInteger(section.questionsToAttempt) || section.questionsToAttempt < 1) {
    return "Attempt count must be a positive whole number.";
  }
  const populatedCount = section.questions.filter(isQuestionPopulated).length;
  if (section.questionsToAttempt > populatedCount) {
    return `Attempt count (${section.questionsToAttempt}) exceeds populated questions (${populatedCount}).`;
  }
  return null;
}
