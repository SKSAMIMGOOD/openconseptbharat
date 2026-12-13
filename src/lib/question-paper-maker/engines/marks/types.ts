/**
 * Question Paper Maker — Authoritative Marks Calculation & Validation Types
 */

export type MarksValidationCode =
  | "INVALID_SECTION_MARKS"
  | "INVALID_QUESTION_MARKS"
  | "INVALID_ATTEMPT_COUNT"
  | "ATTEMPT_EXCEEDS_AVAILABLE"
  | "AMBIGUOUS_OPTIONAL_MARKS"
  | "INCOMPLETE_MATCHING_ITEMS"
  | "INCOMPLETE_QUESTION"
  | "MANUAL_MARKS_MISMATCH"
  | "INVALID_MANUAL_MARKS"
  | "PASSING_MARKS_EXCEED_TOTAL"
  | "INVALID_PASSING_MARKS"
  | "UNEQUAL_OR_ALTERNATIVE_MARKS";

export type MarksValidationSeverity = "error" | "warning" | "info";

export interface MarksValidationIssue {
  code: MarksValidationCode;
  severity: MarksValidationSeverity;
  sectionId?: string;
  questionId?: string;
  /** Structured message key/template for future localization */
  message: string;
  params?: Record<string, string | number>;
}

export type MarksCalculationStatus = "valid" | "ambiguous" | "invalid" | "empty";

export type MarksSource = "override" | "section-default" | "invalid";

export interface QuestionMarksResult {
  questionId: string;
  isPopulated: boolean;
  scoringEligible: boolean;
  /** Number of scoring units (1 for standard questions; matching items count for match-columns) */
  scoringUnits: number;
  /** Effective marks per scoring unit (null if invalid) */
  unitMarks: number | null;
  /** Total marks contributed by this question (null if invalid or unpopulated) */
  totalMarks: number | null;
  marksSource: MarksSource;
  issues: MarksValidationIssue[];
}

export interface SectionMarksResult {
  sectionId: string;
  totalDraftCount: number;
  populatedCount: number;
  scoringItemCount: number;
  requiredAttemptCount: number | null;
  availableMarks: number | null;
  /** Null when indeterminate (ambiguous optional marks) or invalid */
  calculatedAttemptMarks: number | null;
  minAchievableMarks: number | null;
  maxAchievableMarks: number | null;
  isUniquelyDetermined: boolean;
  status: MarksCalculationStatus;
  expression: string;
  issues: MarksValidationIssue[];
  questionResults: QuestionMarksResult[];
}

export interface PaperMarksResult {
  totalSections: number;
  totalDraftQuestions: number;
  totalPopulatedQuestions: number;
  totalScoringItems: number;
  totalAvailableMarks: number | null;
  /** Null when any section is indeterminate/invalid or paper is empty */
  calculatedFullMarks: number | null;
  minAchievableMarks: number | null;
  maxAchievableMarks: number | null;
  manualFullMarks: number | null;
  effectiveDisplayedFullMarks: number | null;
  fullMarksMode: "automatic" | "manual";
  manualDifference: number | null;
  passingMarksValid: boolean;
  status: MarksCalculationStatus;
  issues: MarksValidationIssue[];
  sectionResults: SectionMarksResult[];
  sectionResultsById: Record<string, SectionMarksResult>;
}
