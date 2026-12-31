"use client";

import React, { useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  Languages,
  Loader2,
  RefreshCw,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  clearQuestionTranslations,
  computeSourceFingerprint,
  getExtendedLanguages,
  getLanguageDefinition,
  getPrimaryLanguages,
  updateRichContentSecondaryText,
  type BilingualConfig,
  type FieldTranslationStatus,
  type LanguageId,
  type QuestionOption,
  type QuestionRecord,
} from "@/lib/question-paper-maker";
import { Badge } from "@/components/common/Badge";

export interface QuestionBilingualPanelProps {
  question: QuestionRecord;
  primaryLanguage: LanguageId;
  bilingualConfig?: BilingualConfig;
  isTranslating?: boolean;
  onChangeSecondaryLanguage: (lang: LanguageId) => void;
  onTranslateQuestion: (questionId: string) => void;
  onUpdate: (
    updater: (q: QuestionRecord) => QuestionRecord,
    transactionId?: string
  ) => void;
}

function resolveEffectiveStatus(question: QuestionRecord): FieldTranslationStatus {
  const meta = question.prompt.translationMeta;
  const hasSecondary = Boolean(question.prompt.secondaryText?.trim());
  if (!meta) {
    return hasSecondary ? "manually-edited" : "not-translated";
  }
  if (
    hasSecondary &&
    meta.sourceFingerprint &&
    meta.sourceFingerprint !== computeSourceFingerprint(question.prompt.text)
  ) {
    return "source-updated";
  }
  return meta.status;
}

function getStatusBadge(status: FieldTranslationStatus): {
  label: string;
  variant: "neutral" | "success" | "warning" | "error";
} {
  switch (status) {
    case "translated":
      return { label: "Translated", variant: "success" };
    case "manually-edited":
      return { label: "Edited", variant: "success" };
    case "source-updated":
      return { label: "Source Updated", variant: "warning" };
    case "review-required":
      return { label: "Review Required", variant: "warning" };
    case "translating":
      return { label: "Translating...", variant: "neutral" };
    case "failed":
      return { label: "Failed", variant: "error" };
    case "unsupported":
      return { label: "Unsupported", variant: "warning" };
    default:
      return { label: "Not Translated", variant: "neutral" };
  }
}

export const QuestionBilingualPanel: React.FC<QuestionBilingualPanelProps> = ({
  question,
  primaryLanguage,
  bilingualConfig,
  isTranslating = false,
  onChangeSecondaryLanguage,
  onTranslateQuestion,
  onUpdate,
}) => {
  const secondaryLang: LanguageId =
    bilingualConfig?.secondaryLanguage &&
    bilingualConfig.secondaryLanguage !== primaryLanguage
      ? bilingualConfig.secondaryLanguage
      : primaryLanguage === "hi"
      ? "en"
      : "hi";

  const secDef = getLanguageDefinition(secondaryLang);
  const status = isTranslating ? "translating" : resolveEffectiveStatus(question);
  const badge = getStatusBadge(status);

  const hasAnySecondary =
    Boolean(question.prompt.secondaryText?.trim()) ||
    Boolean(
      "options" in question &&
        question.options?.some((o) => o.content.secondaryText?.trim())
    ) ||
    Boolean(
      question.type === "assertion-reason" &&
        (question.assertion.secondaryText?.trim() ||
          question.reason.secondaryText?.trim())
    );

  const [expanded, setExpanded] = useState<boolean>(hasAnySecondary);

  const primaryLanguages = getPrimaryLanguages();
  const extendedLanguages = getExtendedLanguages();

  const updateOptionSecondary = (optId: string, nextSecText: string) => {
    onUpdate((curr) => {
      if (!("options" in curr) || !Array.isArray(curr.options)) return curr;
      const nextOpts = (curr.options as QuestionOption[]).map((o) =>
        o.id === optId
          ? {
              ...o,
              content: updateRichContentSecondaryText(
                o.content,
                nextSecText,
                secondaryLang
              ),
            }
          : o
      );
      return { ...curr, options: nextOpts } as QuestionRecord;
    }, `q-sec-opt-${question.id}-${optId}`);
  };

  return (
    <div className="rounded-md border border-indigo-200/80 dark:border-indigo-900/60 bg-indigo-50/30 dark:bg-indigo-950/15 p-2 space-y-2">
      {/* Compact Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-800 dark:text-indigo-300 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded"
          >
            {expanded ? (
              <ChevronDown className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5 shrink-0" />
            )}
            <Languages className="w-3.5 h-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
            <span>Bilingual</span>
          </button>
          <Badge variant={badge.variant} size="sm">
            {badge.label}
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          <select
            aria-label={`Translation target language for question`}
            value={secondaryLang}
            onChange={(e) =>
              onChangeSecondaryLanguage(e.target.value as LanguageId)
            }
            className="px-1.5 py-0.5 rounded border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-surface-900 text-[11px] text-surface-800 dark:text-surface-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            {primaryLanguages.map((lang) => (
              <option
                key={lang.id}
                value={lang.id}
                disabled={lang.id === primaryLanguage}
              >
                {lang.englishName}
              </option>
            ))}
            <optgroup label="Extended">
              {extendedLanguages.map((lang) => (
                <option
                  key={lang.id}
                  value={lang.id}
                  disabled={lang.id === primaryLanguage}
                >
                  {lang.englishName}
                </option>
              ))}
            </optgroup>
          </select>

          <button
            type="button"
            disabled={isTranslating || !question.prompt.text.trim()}
            onClick={() => {
              setExpanded(true);
              onTranslateQuestion(question.id);
            }}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-[11px] font-medium transition-colors"
          >
            {isTranslating ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : status === "source-updated" || hasAnySecondary ? (
              <RefreshCw className="w-3 h-3" />
            ) : (
              <Sparkles className="w-3 h-3" />
            )}
            <span>
              {status === "source-updated"
                ? "Update"
                : hasAnySecondary
                ? "Retranslate"
                : "Translate"}
            </span>
          </button>

          {hasAnySecondary && (
            <button
              type="button"
              onClick={() => onUpdate((curr) => clearQuestionTranslations(curr))}
              title="Remove translation for this question"
              aria-label="Remove translation"
              className="p-1 rounded text-surface-500 hover:text-red-600 dark:hover:text-red-400"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Error Message if translation failed */}
      {question.prompt.translationMeta?.status === "failed" &&
        question.prompt.translationMeta.errorMessage && (
          <div className="rounded bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800/60 px-2 py-1 text-[11px] text-red-700 dark:text-red-300">
            {question.prompt.translationMeta.errorMessage}
          </div>
        )}

      {/* Editable Secondary-Language Content */}
      {expanded && (
        <div className="space-y-2 pt-1 border-t border-indigo-200/60 dark:border-indigo-900/50">
          <div className="space-y-1">
            <label className="block text-[11px] font-medium text-surface-600 dark:text-surface-400">
              {secDef.englishName} ({secDef.nativeName}) Question
            </label>
            <textarea
              rows={2}
              dir={secDef.direction}
              lang={secDef.bcp47}
              value={question.prompt.secondaryText ?? ""}
              onChange={(e) => {
                const val = e.target.value;
                onUpdate(
                  (curr) => ({
                    ...curr,
                    prompt: updateRichContentSecondaryText(
                      curr.prompt,
                      val,
                      secondaryLang
                    ),
                  }),
                  `q-sec-prompt-${question.id}`
                );
              }}
              placeholder={`Enter or auto-translate ${secDef.englishName} text...`}
              className="w-full px-2 py-1.5 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Options for MCQ / Multiple-Correct / Assertion-Reason / Image-Based / Custom */}
          {"options" in question &&
            Array.isArray(question.options) &&
            question.options.length > 0 && (
              <div className="space-y-1">
                <span className="block text-[11px] font-medium text-surface-600 dark:text-surface-400">
                  {secDef.englishName} Options
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {question.options.map((opt, idx) => (
                    <input
                      key={opt.id}
                      type="text"
                      dir={secDef.direction}
                      lang={secDef.bcp47}
                      value={opt.content.secondaryText ?? ""}
                      onChange={(e) =>
                        updateOptionSecondary(opt.id, e.target.value)
                      }
                      placeholder={`(${String.fromCharCode(65 + idx)}) ${
                        opt.content.text || "Option"
                      }`}
                      className="w-full px-2 py-1 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-[11px] text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  ))}
                </div>
              </div>
            )}

          {/* Assertion & Reason */}
          {question.type === "assertion-reason" && (
            <div className="grid grid-cols-1 gap-1.5">
              <input
                type="text"
                dir={secDef.direction}
                lang={secDef.bcp47}
                value={question.assertion.secondaryText ?? ""}
                onChange={(e) => {
                  const val = e.target.value;
                  onUpdate(
                    (curr) =>
                      curr.type === "assertion-reason"
                        ? {
                            ...curr,
                            assertion: updateRichContentSecondaryText(
                              curr.assertion,
                              val,
                              secondaryLang
                            ),
                          }
                        : curr,
                    `q-sec-assertion-${question.id}`
                  );
                }}
                placeholder={`${secDef.englishName} Assertion (A)`}
                className="w-full px-2 py-1 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-[11px]"
              />
              <input
                type="text"
                dir={secDef.direction}
                lang={secDef.bcp47}
                value={question.reason.secondaryText ?? ""}
                onChange={(e) => {
                  const val = e.target.value;
                  onUpdate(
                    (curr) =>
                      curr.type === "assertion-reason"
                        ? {
                            ...curr,
                            reason: updateRichContentSecondaryText(
                              curr.reason,
                              val,
                              secondaryLang
                            ),
                          }
                        : curr,
                    `q-sec-reason-${question.id}`
                  );
                }}
                placeholder={`${secDef.englishName} Reason (R)`}
                className="w-full px-2 py-1 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-[11px]"
              />
            </div>
          )}

          {/* Comprehension / Case Study Passage */}
          {(question.type === "comprehension" ||
            question.type === "case-study") && (
            <div className="space-y-1">
              <label className="block text-[11px] font-medium text-surface-600 dark:text-surface-400">
                {secDef.englishName} Passage
              </label>
              <textarea
                rows={3}
                dir={secDef.direction}
                lang={secDef.bcp47}
                value={
                  question.type === "comprehension"
                    ? question.passage.secondaryText ?? ""
                    : question.caseText.secondaryText ?? ""
                }
                onChange={(e) => {
                  const val = e.target.value;
                  onUpdate((curr) => {
                    if (curr.type === "comprehension") {
                      return {
                        ...curr,
                        passage: updateRichContentSecondaryText(
                          curr.passage,
                          val,
                          secondaryLang
                        ),
                      };
                    }
                    if (curr.type === "case-study") {
                      return {
                        ...curr,
                        caseText: updateRichContentSecondaryText(
                          curr.caseText,
                          val,
                          secondaryLang
                        ),
                      };
                    }
                    return curr;
                  }, `q-sec-passage-${question.id}`);
                }}
                placeholder={`${secDef.englishName} passage text...`}
                className="w-full px-2 py-1.5 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs"
              />
            </div>
          )}

          {/* Answer Explanation */}
          {question.answerKey?.explanation?.text?.trim() && (
            <div className="space-y-1">
              <label className="block text-[11px] font-medium text-surface-600 dark:text-surface-400">
                {secDef.englishName} Answer Explanation
              </label>
              <input
                type="text"
                dir={secDef.direction}
                lang={secDef.bcp47}
                value={question.answerKey.explanation.secondaryText ?? ""}
                onChange={(e) => {
                  const val = e.target.value;
                  onUpdate(
                    (curr) =>
                      curr.answerKey?.explanation
                        ? {
                            ...curr,
                            answerKey: {
                              ...curr.answerKey,
                              explanation: updateRichContentSecondaryText(
                                curr.answerKey.explanation,
                                val,
                                secondaryLang
                              ),
                            },
                          }
                        : curr,
                    `q-sec-expl-${question.id}`
                  );
                }}
                placeholder={`${secDef.englishName} explanation...`}
                className="w-full px-2 py-1 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-[11px]"
              />
            </div>
          )}

          <p className="text-[10px] text-surface-500 dark:text-surface-400">
            Automatically translated content may require review. Please verify
            before printing.
          </p>
        </div>
      )}
    </div>
  );
};
