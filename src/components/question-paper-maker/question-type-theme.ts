import type { QuestionType } from "@/lib/question-paper-maker";

export interface QuestionTypeTheme {
  buttonClass: string;
  iconClass: string;
  cardBorderClass: string;
  cardHeaderBgClass: string;
  labelClass: string;
  badgeClass: string;
  addButtonClass: string;
  groupHeadingClass: string;
}

const BLUE_THEME: QuestionTypeTheme = {
  buttonClass:
    "bg-blue-50/75 border-blue-200 text-blue-900 hover:bg-blue-100/80 hover:border-blue-300 dark:bg-blue-950/35 dark:border-blue-900/70 dark:text-blue-100 dark:hover:bg-blue-900/45",
  iconClass: "text-blue-600 dark:text-blue-400",
  cardBorderClass:
    "border-blue-200/90 border-l-4 border-l-blue-500 dark:border-blue-900/70 dark:border-l-blue-400",
  cardHeaderBgClass: "bg-blue-50/60 dark:bg-blue-950/25",
  labelClass: "text-blue-700 dark:text-blue-300",
  badgeClass:
    "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/60 dark:text-blue-200 dark:border-blue-800",
  addButtonClass:
    "bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800 dark:hover:bg-blue-900/50",
  groupHeadingClass: "text-blue-700 dark:text-blue-300",
};

const EMERALD_THEME: QuestionTypeTheme = {
  buttonClass:
    "bg-emerald-50/75 border-emerald-200 text-emerald-900 hover:bg-emerald-100/80 hover:border-emerald-300 dark:bg-emerald-950/35 dark:border-emerald-900/70 dark:text-emerald-100 dark:hover:bg-emerald-900/45",
  iconClass: "text-emerald-600 dark:text-emerald-400",
  cardBorderClass:
    "border-emerald-200/90 border-l-4 border-l-emerald-500 dark:border-emerald-900/70 dark:border-l-emerald-400",
  cardHeaderBgClass: "bg-emerald-50/60 dark:bg-emerald-950/25",
  labelClass: "text-emerald-700 dark:text-emerald-300",
  badgeClass:
    "bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/60 dark:text-emerald-200 dark:border-emerald-800",
  addButtonClass:
    "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800 dark:hover:bg-emerald-900/50",
  groupHeadingClass: "text-emerald-700 dark:text-emerald-300",
};

const ORANGE_THEME: QuestionTypeTheme = {
  buttonClass:
    "bg-orange-50/75 border-orange-200 text-orange-900 hover:bg-orange-100/80 hover:border-orange-300 dark:bg-orange-950/35 dark:border-orange-900/70 dark:text-orange-100 dark:hover:bg-orange-900/45",
  iconClass: "text-orange-600 dark:text-orange-400",
  cardBorderClass:
    "border-orange-200/90 border-l-4 border-l-orange-500 dark:border-orange-900/70 dark:border-l-orange-400",
  cardHeaderBgClass: "bg-orange-50/60 dark:bg-orange-950/25",
  labelClass: "text-orange-700 dark:text-orange-300",
  badgeClass:
    "bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/60 dark:text-orange-200 dark:border-orange-800",
  addButtonClass:
    "bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-100 dark:bg-orange-950/50 dark:text-orange-300 dark:border-orange-800 dark:hover:bg-orange-900/50",
  groupHeadingClass: "text-orange-700 dark:text-orange-300",
};

const PURPLE_THEME: QuestionTypeTheme = {
  buttonClass:
    "bg-purple-50/75 border-purple-200 text-purple-900 hover:bg-purple-100/80 hover:border-purple-300 dark:bg-purple-950/35 dark:border-purple-900/70 dark:text-purple-100 dark:hover:bg-purple-900/45",
  iconClass: "text-purple-600 dark:text-purple-400",
  cardBorderClass:
    "border-purple-200/90 border-l-4 border-l-purple-500 dark:border-purple-900/70 dark:border-l-purple-400",
  cardHeaderBgClass: "bg-purple-50/60 dark:bg-purple-950/25",
  labelClass: "text-purple-700 dark:text-purple-300",
  badgeClass:
    "bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-900/60 dark:text-purple-200 dark:border-purple-800",
  addButtonClass:
    "bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800 dark:hover:bg-purple-900/50",
  groupHeadingClass: "text-purple-700 dark:text-purple-300",
};

const ROSE_THEME: QuestionTypeTheme = {
  buttonClass:
    "bg-rose-50/75 border-rose-200 text-rose-900 hover:bg-rose-100/80 hover:border-rose-300 dark:bg-rose-950/35 dark:border-rose-900/70 dark:text-rose-100 dark:hover:bg-rose-900/45",
  iconClass: "text-rose-600 dark:text-rose-400",
  cardBorderClass:
    "border-rose-200/90 border-l-4 border-l-rose-500 dark:border-rose-900/70 dark:border-l-rose-400",
  cardHeaderBgClass: "bg-rose-50/60 dark:bg-rose-950/25",
  labelClass: "text-rose-700 dark:text-rose-300",
  badgeClass:
    "bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-900/60 dark:text-rose-200 dark:border-rose-800",
  addButtonClass:
    "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800 dark:hover:bg-rose-900/50",
  groupHeadingClass: "text-rose-700 dark:text-rose-300",
};

const TEAL_THEME: QuestionTypeTheme = {
  buttonClass:
    "bg-teal-50/75 border-teal-200 text-teal-900 hover:bg-teal-100/80 hover:border-teal-300 dark:bg-teal-950/35 dark:border-teal-900/70 dark:text-teal-100 dark:hover:bg-teal-900/45",
  iconClass: "text-teal-600 dark:text-teal-400",
  cardBorderClass:
    "border-teal-200/90 border-l-4 border-l-teal-500 dark:border-teal-900/70 dark:border-l-teal-400",
  cardHeaderBgClass: "bg-teal-50/60 dark:bg-teal-950/25",
  labelClass: "text-teal-700 dark:text-teal-300",
  badgeClass:
    "bg-teal-100 text-teal-800 border-teal-200 dark:bg-teal-900/60 dark:text-teal-200 dark:border-teal-800",
  addButtonClass:
    "bg-teal-50 text-teal-700 border-teal-200 hover:bg-teal-100 dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-800 dark:hover:bg-teal-900/50",
  groupHeadingClass: "text-teal-700 dark:text-teal-300",
};

const INDIGO_THEME: QuestionTypeTheme = {
  buttonClass:
    "bg-indigo-50/75 border-indigo-200 text-indigo-900 hover:bg-indigo-100/80 hover:border-indigo-300 dark:bg-indigo-950/35 dark:border-indigo-900/70 dark:text-indigo-100 dark:hover:bg-indigo-900/45",
  iconClass: "text-indigo-600 dark:text-indigo-400",
  cardBorderClass:
    "border-indigo-200/90 border-l-4 border-l-indigo-500 dark:border-indigo-900/70 dark:border-l-indigo-400",
  cardHeaderBgClass: "bg-indigo-50/60 dark:bg-indigo-950/25",
  labelClass: "text-indigo-700 dark:text-indigo-300",
  badgeClass:
    "bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-900/60 dark:text-indigo-200 dark:border-indigo-800",
  addButtonClass:
    "bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800 dark:hover:bg-indigo-900/50",
  groupHeadingClass: "text-indigo-700 dark:text-indigo-300",
};

const AMBER_THEME: QuestionTypeTheme = {
  buttonClass:
    "bg-amber-50/75 border-amber-200 text-amber-900 hover:bg-amber-100/80 hover:border-amber-300 dark:bg-amber-950/35 dark:border-amber-900/70 dark:text-amber-100 dark:hover:bg-amber-900/45",
  iconClass: "text-amber-600 dark:text-amber-400",
  cardBorderClass:
    "border-amber-200/90 border-l-4 border-l-amber-500 dark:border-amber-900/70 dark:border-l-amber-400",
  cardHeaderBgClass: "bg-amber-50/60 dark:bg-amber-950/25",
  labelClass: "text-amber-700 dark:text-amber-300",
  badgeClass:
    "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/60 dark:text-amber-200 dark:border-amber-800",
  addButtonClass:
    "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800 dark:hover:bg-amber-900/50",
  groupHeadingClass: "text-amber-700 dark:text-amber-300",
};

const THEME_BY_QUESTION_TYPE: Record<QuestionType, QuestionTypeTheme> = {
  mcq: BLUE_THEME,
  "fill-in-blanks": EMERALD_THEME,
  "true-false": ORANGE_THEME,
  "match-columns": PURPLE_THEME,
  "short-answer": ROSE_THEME,
  "long-answer": TEAL_THEME,
  "multiple-correct": INDIGO_THEME,
  "assertion-reason": INDIGO_THEME,
  "arrange-order": INDIGO_THEME,
  "one-word": INDIGO_THEME,
  numerical: AMBER_THEME,
  "image-based": TEAL_THEME,
  diagram: TEAL_THEME,
  comprehension: PURPLE_THEME,
  "case-study": PURPLE_THEME,
  custom: PURPLE_THEME,
};

export function getQuestionTypeTheme(type: QuestionType): QuestionTypeTheme {
  return THEME_BY_QUESTION_TYPE[type] ?? BLUE_THEME;
}
