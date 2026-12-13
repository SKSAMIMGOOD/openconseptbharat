/**
 * Question Paper Maker — Centralized Pure Marks Calculation & Validation Engine
 *
 * Pure, deterministic, DOM-free, and React-independent.
 * Single source of truth for question, section, and paper-level marks.
 */

import type {
  QuestionPaperDocument,
  QuestionRecord,
  QuestionSection,
} from "../../types/document.ts";
import {
  isQuestionPopulated,
  resolveMatchColumnItems,
  validateQuestionRecord,
} from "../../utils/validation.ts";
import {
  formatMarksNumber,
  fromScaledMarks,
  isValidMarksValue,
  multiplyMarks,
  subtractMarks,
  sumMarks,
  toScaledMarks,
} from "./decimal.ts";
import type {
  MarksCalculationStatus,
  MarksSource,
  MarksValidationIssue,
  PaperMarksResult,
  QuestionMarksResult,
  SectionMarksResult,
} from "./types.ts";

export { isQuestionPopulated };

/**
 * Resolves effective marks per scoring unit with strict priority:
 * 1. Explicit question.marksOverride (including explicit 0)
 * 2. Section defaultMarksPerQuestion
 * Never uses truthiness fallbacks so 0 marks is preserved accurately.
 */
export function getEffectiveQuestionMarks(
  question: QuestionRecord,
  section: Pick<QuestionSection, "id" | "defaultMarksPerQuestion">
): { marks: number | null; source: MarksSource } {
  if (question.marksOverride !== null && question.marksOverride !== undefined) {
    if (isValidMarksValue(question.marksOverride)) {
      return { marks: question.marksOverride, source: "override" };
    }
    return { marks: null, source: "invalid" };
  }

  if (isValidMarksValue(section.defaultMarksPerQuestion)) {
    return { marks: section.defaultMarksPerQuestion, source: "section-default" };
  }

  return { marks: null, source: "invalid" };
}

/**
 * Computes marks and validation issues for a single question record.
 * Includes readiness hooks for future sub-question and internal OR scoring (Phase 10).
 */
export function calculateQuestionMarks(
  question: QuestionRecord,
  section: Pick<QuestionSection, "id" | "defaultMarksPerQuestion">
): QuestionMarksResult {
  const populated = isQuestionPopulated(question);
  const { marks: unitMarks, source: marksSource } = getEffectiveQuestionMarks(
    question,
    section
  );
  const issues: MarksValidationIssue[] = [];

  if (marksSource === "invalid") {
    issues.push({
      code:
        question.marksOverride !== null && question.marksOverride !== undefined
          ? "INVALID_QUESTION_MARKS"
          : "INVALID_SECTION_MARKS",
      severity: "error",
      sectionId: section.id,
      questionId: question.id,
      message: "Marks must be a valid non-negative number.",
    });
  }

  // Forward structural issues for populated questions without blocking provisional totals
  if (populated) {
    const structural = validateQuestionRecord(question);
    for (const issue of structural) {
      if (issue.code === "INCOMPLETE_OPTIONS" || issue.code === "INVALID_ANSWER_REF") {
        issues.push({
          code: "INCOMPLETE_QUESTION",
          severity: "warning",
          sectionId: section.id,
          questionId: question.id,
          message: issue.message,
        });
      } else if (
        issue.code === "INCOMPLETE_MATCH_ROWS" ||
        issue.code === "EMPTY_MATCH_ITEM"
      ) {
        issues.push({
          code: "INCOMPLETE_MATCHING_ITEMS",
          severity: "warning",
          sectionId: section.id,
          questionId: question.id,
          message: issue.message,
        });
      }
    }
  }

  // Determine scoring units (row-based policy for Match the Columns)
  let scoringUnits = 1;
  if (question.type === "match-columns") {
    const { leftItems, rightItems } = resolveMatchColumnItems(question);
    const nonEmptyLeft = leftItems.filter(
      (i) => i.content.text.trim().length > 0
    ).length;
    if (leftItems.length !== rightItems.length) {
      issues.push({
        code: "INCOMPLETE_MATCHING_ITEMS",
        severity: "warning",
        sectionId: section.id,
        questionId: question.id,
        message: "Left and right columns have an unequal number of items.",
      });
    }
    scoringUnits = populated ? Math.max(1, nonEmptyLeft) : 0;
  }

  // Sub-question scoring:
  // Either child-sum (default when subQuestions exist) or explicit parent-override.
  // Never adds parent marks and child marks together.
  let totalMarks: number | null = null;
  if (populated && unitMarks !== null) {
    if (question.subQuestions && question.subQuestions.length > 0) {
      if (
        question.subQuestionScoringMode === "parent-override" &&
        question.marksOverride !== null &&
        isValidMarksValue(question.marksOverride)
      ) {
        totalMarks = question.marksOverride;
      } else {
        const subMarks = question.subQuestions.map((sq) =>
          isValidMarksValue(sq.marks) ? sq.marks : 0
        );
        totalMarks = sumMarks(subMarks);
      }
    } else {
      totalMarks = multiplyMarks(unitMarks, scoringUnits);
    }
  }

  // Internal OR alternative scoring:
  // Alternative groups count once; unequal alternative marks flag UNEQUAL_OR_ALTERNATIVE_MARKS.
  if (populated && question.orAlternative && totalMarks !== null) {
    const alt = question.orAlternative;
    let altTotal: number | null = null;
    if (alt.subQuestions && alt.subQuestions.length > 0) {
      altTotal = sumMarks(
        alt.subQuestions.map((sq) => (isValidMarksValue(sq.marks) ? sq.marks : 0))
      );
    } else if (alt.marksOverride !== null && alt.marksOverride !== undefined) {
      if (isValidMarksValue(alt.marksOverride)) {
        altTotal = alt.marksOverride;
      } else {
        issues.push({
          code: "INVALID_QUESTION_MARKS",
          severity: "error",
          sectionId: section.id,
          questionId: question.id,
          message: "Internal OR alternative marks must be a valid non-negative number.",
        });
      }
    } else {
      altTotal = totalMarks;
    }

    if (
      altTotal !== null &&
      toScaledMarks(altTotal) !== toScaledMarks(totalMarks)
    ) {
      issues.push({
        code: "UNEQUAL_OR_ALTERNATIVE_MARKS",
        severity: "warning",
        sectionId: section.id,
        questionId: question.id,
        message: `Internal OR alternative has ${formatMarksNumber(altTotal)} marks while main question has ${formatMarksNumber(totalMarks)} marks.`,
        params: { mainMarks: totalMarks, altMarks: altTotal },
      });
    }
  }
  const scoringEligible = populated && unitMarks !== null;

  return {
    questionId: question.id,
    isPopulated: populated,
    scoringEligible,
    scoringUnits: populated ? scoringUnits : 0,
    unitMarks,
    totalMarks,
    marksSource,
    issues,
  };
}

export function validateAttemptRule(
  section: Pick<QuestionSection, "id" | "questionsToAttempt">,
  populatedCount: number
): MarksValidationIssue | null {
  if (section.questionsToAttempt === null) {
    return null;
  }

  const n = section.questionsToAttempt;
  if (
    typeof n !== "number" ||
    !Number.isFinite(n) ||
    !Number.isInteger(n) ||
    n < 1
  ) {
    return {
      code: "INVALID_ATTEMPT_COUNT",
      severity: "error",
      sectionId: section.id,
      message: "Attempt count must be a positive whole number.",
    };
  }

  if (n > populatedCount) {
    return {
      code: "ATTEMPT_EXCEEDS_AVAILABLE",
      severity: "error",
      sectionId: section.id,
      message: `Attempt count (${n}) exceeds available populated questions (${populatedCount}).`,
      params: { attemptCount: n, availableCount: populatedCount },
    };
  }

  return null;
}

export function formatMarksExpression(params: {
  status: MarksCalculationStatus;
  unitMarks: number | null;
  isUniform: boolean;
  requiredCount: number | null;
  calculatedTotal: number | null;
  minMarks: number | null;
  maxMarks: number | null;
  questionTotals: readonly number[];
  formatDigits?: (raw: string) => string;
}): string {
  const fmt = (n: number) => formatMarksNumber(n, params.formatDigits);

  if (params.status === "empty") return "";
  if (params.status === "invalid") return "Invalid marks";

  if (params.status === "ambiguous") {
    if (params.minMarks !== null && params.maxMarks !== null) {
      return `${fmt(params.minMarks)}–${fmt(params.maxMarks)}`;
    }
    return "Variable";
  }

  if (params.calculatedTotal === null) return "";

  if (
    params.isUniform &&
    params.unitMarks !== null &&
    params.requiredCount !== null &&
    params.requiredCount > 0
  ) {
    return `${fmt(params.unitMarks)} × ${fmt(params.requiredCount)} = ${fmt(
      params.calculatedTotal
    )}`;
  }

  if (
    params.questionTotals.length > 0 &&
    params.questionTotals.length <= 5
  ) {
    return `${params.questionTotals.map(fmt).join(" + ")} = ${fmt(
      params.calculatedTotal
    )}`;
  }

  return `Total: ${fmt(params.calculatedTotal)}`;
}

export function calculateSectionMarks(
  section: QuestionSection,
  formatDigits?: (raw: string) => string
): SectionMarksResult {
  const issues: MarksValidationIssue[] = [];

  if (!isValidMarksValue(section.defaultMarksPerQuestion)) {
    issues.push({
      code: "INVALID_SECTION_MARKS",
      severity: "error",
      sectionId: section.id,
      message: "Section default marks must be a non-negative number.",
    });
  }

  const questionResults = section.questions.map((q) =>
    calculateQuestionMarks(q, section)
  );

  for (const qr of questionResults) {
    issues.push(...qr.issues);
  }

  const populatedResults = questionResults.filter((qr) => qr.isPopulated);
  const populatedCount = populatedResults.length;
  const scoringItemCount = populatedResults.reduce(
    (acc, qr) => acc + qr.scoringUnits,
    0
  );

  const hasInvalidMarks =
    !isValidMarksValue(section.defaultMarksPerQuestion) ||
    populatedResults.some((qr) => qr.marksSource === "invalid");

  const attemptIssue = validateAttemptRule(section, populatedCount);
  if (attemptIssue) {
    issues.push(attemptIssue);
  }

  if (populatedCount === 0 && !attemptIssue && !hasInvalidMarks) {
    return {
      sectionId: section.id,
      totalDraftCount: section.questions.length,
      populatedCount: 0,
      scoringItemCount: 0,
      requiredAttemptCount:
        section.questionsToAttempt !== null ? section.questionsToAttempt : 0,
      availableMarks: 0,
      calculatedAttemptMarks: 0,
      minAchievableMarks: 0,
      maxAchievableMarks: 0,
      isUniquelyDetermined: true,
      status: "empty",
      expression: "",
      issues,
      questionResults,
    };
  }

  if (hasInvalidMarks || attemptIssue) {
    return {
      sectionId: section.id,
      totalDraftCount: section.questions.length,
      populatedCount,
      scoringItemCount,
      requiredAttemptCount: section.questionsToAttempt,
      availableMarks: null,
      calculatedAttemptMarks: null,
      minAchievableMarks: null,
      maxAchievableMarks: null,
      isUniquelyDetermined: false,
      status: "invalid",
      expression: formatMarksExpression({
        status: "invalid",
        unitMarks: null,
        isUniform: false,
        requiredCount: null,
        calculatedTotal: null,
        minMarks: null,
        maxMarks: null,
        questionTotals: [],
        formatDigits,
      }),
      issues,
      questionResults,
    };
  }

  const eligibleTotals = populatedResults.map((qr) => qr.totalMarks ?? 0);
  const availableMarks = sumMarks(eligibleTotals);

  const requiredAttemptCount =
    section.questionsToAttempt !== null
      ? section.questionsToAttempt
      : populatedCount;

  // Check uniformity across scoring units
  const firstUnit = populatedResults[0]?.unitMarks ?? section.defaultMarksPerQuestion;
  const isUniformUnit = populatedResults.every(
    (qr) =>
      qr.unitMarks !== null &&
      toScaledMarks(qr.unitMarks) === toScaledMarks(firstUnit)
  );

  // Compulsory section
  if (section.questionsToAttempt === null) {
    const unitCount =
      section.questionType === "match-columns"
        ? scoringItemCount
        : populatedCount;

    return {
      sectionId: section.id,
      totalDraftCount: section.questions.length,
      populatedCount,
      scoringItemCount,
      requiredAttemptCount,
      availableMarks,
      calculatedAttemptMarks: availableMarks,
      minAchievableMarks: availableMarks,
      maxAchievableMarks: availableMarks,
      isUniquelyDetermined: true,
      status: "valid",
      expression: formatMarksExpression({
        status: "valid",
        unitMarks: isUniformUnit ? firstUnit : null,
        isUniform: isUniformUnit,
        requiredCount: unitCount,
        calculatedTotal: availableMarks,
        minMarks: availableMarks,
        maxMarks: availableMarks,
        questionTotals: eligibleTotals,
        formatDigits,
      }),
      issues,
      questionResults,
    };
  }

  // Optional section (Attempt any N of populatedCount)
  const sortedAsc = [...eligibleTotals].sort((a, b) => a - b);
  const minAchievableMarks = sumMarks(sortedAsc.slice(0, requiredAttemptCount));
  const maxAchievableMarks = sumMarks(
    sortedAsc.slice(sortedAsc.length - requiredAttemptCount)
  );
  const isUniquelyDetermined =
    toScaledMarks(minAchievableMarks) === toScaledMarks(maxAchievableMarks);

  if (!isUniquelyDetermined) {
    issues.push({
      code: "AMBIGUOUS_OPTIONAL_MARKS",
      severity: "warning",
      sectionId: section.id,
      message:
        "Questions in this optional section have different marks. The total depends on which questions are attempted.",
    });

    return {
      sectionId: section.id,
      totalDraftCount: section.questions.length,
      populatedCount,
      scoringItemCount,
      requiredAttemptCount,
      availableMarks,
      calculatedAttemptMarks: null,
      minAchievableMarks,
      maxAchievableMarks,
      isUniquelyDetermined: false,
      status: "ambiguous",
      expression: formatMarksExpression({
        status: "ambiguous",
        unitMarks: null,
        isUniform: false,
        requiredCount: requiredAttemptCount,
        calculatedTotal: null,
        minMarks: minAchievableMarks,
        maxMarks: maxAchievableMarks,
        questionTotals: [],
        formatDigits,
      }),
      issues,
      questionResults,
    };
  }

  const uniformAttemptTotal = minAchievableMarks;
  return {
    sectionId: section.id,
    totalDraftCount: section.questions.length,
    populatedCount,
    scoringItemCount,
    requiredAttemptCount,
    availableMarks,
    calculatedAttemptMarks: uniformAttemptTotal,
    minAchievableMarks: uniformAttemptTotal,
    maxAchievableMarks: uniformAttemptTotal,
    isUniquelyDetermined: true,
    status: "valid",
    expression: formatMarksExpression({
      status: "valid",
      unitMarks: isUniformUnit ? firstUnit : null,
      isUniform: isUniformUnit,
      requiredCount: requiredAttemptCount,
      calculatedTotal: uniformAttemptTotal,
      minMarks: uniformAttemptTotal,
      maxMarks: uniformAttemptTotal,
      questionTotals: sortedAsc.slice(0, requiredAttemptCount),
      formatDigits,
    }),
    issues,
    questionResults,
  };
}

export function validateManualFullMarks(
  manualFullMarks: number | null,
  calculatedFullMarks: number | null
): {
  isValid: boolean;
  difference: number | null;
  issues: MarksValidationIssue[];
} {
  const issues: MarksValidationIssue[] = [];
  if (manualFullMarks === null) {
    return { isValid: true, difference: null, issues };
  }

  if (!isValidMarksValue(manualFullMarks)) {
    issues.push({
      code: "INVALID_MANUAL_MARKS",
      severity: "error",
      message: "Manual full marks must be a valid non-negative number.",
    });
    return { isValid: false, difference: null, issues };
  }

  let difference: number | null = null;
  if (calculatedFullMarks !== null) {
    const diffScaled =
      toScaledMarks(manualFullMarks) - toScaledMarks(calculatedFullMarks);
    if (diffScaled !== 0) {
      difference = fromScaledMarks(diffScaled);
      issues.push({
        code: "MANUAL_MARKS_MISMATCH",
        severity: "warning",
        message: `Entered full marks (${formatMarksNumber(
          manualFullMarks
        )}) differs from calculated full marks (${formatMarksNumber(
          calculatedFullMarks
        )}).`,
        params: {
          manualFullMarks,
          calculatedFullMarks,
          difference: Math.abs(difference),
        },
      });
    }
  }

  return { isValid: true, difference, issues };
}

export function calculatePaperMarks(
  document: QuestionPaperDocument,
  formatDigits?: (raw: string) => string
): PaperMarksResult {
  const sectionResults = document.sections.map((s) =>
    calculateSectionMarks(s, formatDigits)
  );
  const sectionResultsById: Record<string, SectionMarksResult> = {};
  const issues: MarksValidationIssue[] = [];

  let totalDraftQuestions = 0;
  let totalPopulatedQuestions = 0;
  let totalScoringItems = 0;
  const availableList: number[] = [];
  const attemptList: number[] = [];
  const minList: number[] = [];
  const maxList: number[] = [];

  let hasInvalidSection = false;
  let hasAmbiguousSection = false;
  let hasAvailableIndeterminate = false;

  for (const sr of sectionResults) {
    sectionResultsById[sr.sectionId] = sr;
    issues.push(...sr.issues);
    totalDraftQuestions += sr.totalDraftCount;
    totalPopulatedQuestions += sr.populatedCount;
    totalScoringItems += sr.scoringItemCount;

    if (sr.availableMarks !== null) {
      availableList.push(sr.availableMarks);
    } else {
      hasAvailableIndeterminate = true;
    }

    if (sr.status === "invalid") {
      hasInvalidSection = true;
    } else if (sr.status === "ambiguous") {
      hasAmbiguousSection = true;
      if (sr.minAchievableMarks !== null) minList.push(sr.minAchievableMarks);
      if (sr.maxAchievableMarks !== null) maxList.push(sr.maxAchievableMarks);
    } else if (sr.status === "valid" && sr.calculatedAttemptMarks !== null) {
      attemptList.push(sr.calculatedAttemptMarks);
      minList.push(sr.calculatedAttemptMarks);
      maxList.push(sr.calculatedAttemptMarks);
    }
  }

  const totalAvailableMarks = hasAvailableIndeterminate
    ? null
    : sumMarks(availableList);

  let status: MarksCalculationStatus = "valid";
  let calculatedFullMarks: number | null = null;
  let minAchievableMarks: number | null = null;
  let maxAchievableMarks: number | null = null;

  if (hasInvalidSection) {
    status = "invalid";
    calculatedFullMarks = null;
  } else if (hasAmbiguousSection) {
    status = "ambiguous";
    calculatedFullMarks = null;
    minAchievableMarks = sumMarks(minList);
    maxAchievableMarks = sumMarks(maxList);
  } else if (totalPopulatedQuestions === 0) {
    status = "empty";
    calculatedFullMarks = 0;
    minAchievableMarks = 0;
    maxAchievableMarks = 0;
  } else {
    status = "valid";
    calculatedFullMarks = sumMarks(attemptList);
    minAchievableMarks = calculatedFullMarks;
    maxAchievableMarks = calculatedFullMarks;
  }

  const fullMarksMode: "automatic" | "manual" =
    document.exam.manualFullMarks !== null ? "manual" : "automatic";

  const manualCheck = validateManualFullMarks(
    document.exam.manualFullMarks,
    calculatedFullMarks
  );
  issues.push(...manualCheck.issues);

  const effectiveDisplayedFullMarks =
    fullMarksMode === "manual"
      ? manualCheck.isValid
        ? document.exam.manualFullMarks
        : null
      : calculatedFullMarks;

  // Passing marks validation (only compares when effective total is known)
  let passingMarksValid = true;
  const passing = document.exam.passingMarks;
  if (passing !== null && passing !== undefined) {
    if (!isValidMarksValue(passing)) {
      passingMarksValid = false;
      issues.push({
        code: "INVALID_PASSING_MARKS",
        severity: "error",
        message: "Passing marks must be a valid non-negative number.",
      });
    } else if (
      effectiveDisplayedFullMarks !== null &&
      toScaledMarks(passing) > toScaledMarks(effectiveDisplayedFullMarks)
    ) {
      passingMarksValid = false;
      issues.push({
        code: "PASSING_MARKS_EXCEED_TOTAL",
        severity: "error",
        message: "Passing marks cannot exceed effective full marks.",
      });
    }
  }

  return {
    totalSections: document.sections.length,
    totalDraftQuestions,
    totalPopulatedQuestions,
    totalScoringItems,
    totalAvailableMarks,
    calculatedFullMarks,
    minAchievableMarks,
    maxAchievableMarks,
    manualFullMarks: document.exam.manualFullMarks,
    effectiveDisplayedFullMarks,
    fullMarksMode,
    manualDifference: manualCheck.difference,
    passingMarksValid,
    status,
    issues,
    sectionResults,
    sectionResultsById,
  };
}
