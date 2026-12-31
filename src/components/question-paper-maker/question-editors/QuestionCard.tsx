"use client";

import React from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Copy,
  Trash2,
} from "lucide-react";
import {
  validateQuestionRecord,
  type BilingualConfig,
  type EmbeddedAssetMetadata,
  type LanguageId,
  type QuestionRecord,
} from "@/lib/question-paper-maker";
import { RegionalNumericInput } from "../inputs/RegionalNumericInput";
import { MCQEditor } from "./MCQEditor";
import { FillBlankEditor } from "./FillBlankEditor";
import { TrueFalseEditor } from "./TrueFalseEditor";
import { MatchColumnsEditor } from "./MatchColumnsEditor";
import { DescriptiveQuestionEditor } from "./DescriptiveQuestionEditor";
import { AdvancedQuestionEditor } from "./AdvancedQuestionEditors";
import { OrAlternativeEditor } from "./OrAlternativeEditor";
import { QuestionBilingualPanel } from "./QuestionBilingualPanel";

export interface QuestionCardProps {
  question: QuestionRecord;
  index: number;
  totalQuestions: number;
  sectionDefaultMarks: number;
  isExpanded: boolean;
  assets?: Record<string, EmbeddedAssetMetadata>;
  onUploadAsset?: (
    file: File
  ) => Promise<{ ok: boolean; metadata?: EmbeddedAssetMetadata; error?: string }>;
  getAssetObjectUrl?: (assetId: string) => string | undefined;
  onToggleExpand: () => void;
  onUpdate: (
    updater: (q: QuestionRecord) => QuestionRecord,
    transactionId?: string
  ) => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  primaryLanguage?: LanguageId;
  bilingualConfig?: BilingualConfig;
  isTranslating?: boolean;
  onChangeSecondaryLanguage?: (lang: LanguageId) => void;
  onTranslateQuestion?: (questionId: string) => void;
}

export const QuestionCard: React.FC<QuestionCardProps> = ({
  question,
  index,
  totalQuestions,
  sectionDefaultMarks,
  isExpanded,
  assets = {},
  onUploadAsset,
  getAssetObjectUrl,
  onToggleExpand,
  onUpdate,
  onMoveUp,
  onMoveDown,
  onDuplicate,
  onDelete,
  primaryLanguage = "en",
  bilingualConfig,
  isTranslating = false,
  onChangeSecondaryLanguage,
  onTranslateQuestion,
}) => {
  const issues = validateQuestionRecord(question);
  const nonEmptyIssues = issues.filter((i) => i.code !== "EMPTY_PROMPT");
  const isOverride = question.marksOverride !== null;
  const effectiveMarks = isOverride
    ? question.marksOverride!
    : sectionDefaultMarks;

  return (
    <div className="rounded-lg border border-surface-200 dark:border-surface-700 bg-surface-50/40 dark:bg-surface-900/60 overflow-hidden">
      {/* Compact Question Header */}
      <div className="flex items-center justify-between gap-1.5 px-2 py-1.5 bg-surface-100/70 dark:bg-surface-800/50">
        <button
          type="button"
          onClick={onToggleExpand}
          aria-expanded={isExpanded}
          className="flex items-center gap-1 min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded"
        >
          {isExpanded ? (
            <ChevronDown className="w-3.5 h-3.5 text-surface-500 shrink-0" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5 text-surface-500 shrink-0" />
          )}
          <span className="text-xs font-semibold text-surface-800 dark:text-surface-200 shrink-0">
            Q{index + 1}
          </span>
          <span className="text-[11px] text-surface-500 dark:text-surface-400 truncate">
            {question.prompt.text.trim()
              ? question.prompt.text
              : "Draft (empty)"}
          </span>
        </button>

        <div className="flex items-center gap-1 shrink-0">
          <div className="flex items-center justify-between gap-2 pt-1">
            <label className="flex items-center gap-1.5 text-[11px] text-surface-600 dark:text-surface-300 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(question.pageBreakBefore)}
                onChange={(e) =>
                  onUpdate((q) => ({
                    ...q,
                    pageBreakBefore: e.target.checked,
                  }))
                }
                className="rounded border-surface-300 text-brand-600"
              />
              <span>Start question on a new page</span>
            </label>
          </div>

          {nonEmptyIssues.length > 0 && (
            <span
              title={nonEmptyIssues.map((i) => i.message).join(" ")}
              className="text-amber-600 dark:text-amber-400"
              aria-label={nonEmptyIssues[0].message}
            >
              <AlertCircle className="w-3.5 h-3.5" />
            </span>
          )}

          <span
            className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
              isOverride
                ? "bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800"
                : "bg-white dark:bg-surface-900 text-surface-600 dark:text-surface-400 border border-surface-200 dark:border-surface-700"
            }`}
            title={
              isOverride
                ? "Custom marks override"
                : "Inherited from section default"
            }
          >
            {effectiveMarks}m
          </span>

          <button
            type="button"
            disabled={index === 0}
            onClick={onMoveUp}
            aria-label={`Move question ${index + 1} up`}
            title="Move up"
            className="p-1 rounded text-surface-500 hover:text-surface-900 dark:hover:text-surface-100 disabled:opacity-30 disabled:pointer-events-none"
          >
            <ArrowUp className="w-3 h-3" />
          </button>
          <button
            type="button"
            disabled={index === totalQuestions - 1}
            onClick={onMoveDown}
            aria-label={`Move question ${index + 1} down`}
            title="Move down"
            className="p-1 rounded text-surface-500 hover:text-surface-900 dark:hover:text-surface-100 disabled:opacity-30 disabled:pointer-events-none"
          >
            <ArrowDown className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={onDuplicate}
            aria-label={`Duplicate question ${index + 1}`}
            title="Duplicate question"
            className="p-1 rounded text-surface-500 hover:text-surface-900 dark:hover:text-surface-100"
          >
            <Copy className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            aria-label={`Delete question ${index + 1}`}
            title="Delete question"
            className="p-1 rounded text-surface-500 hover:text-red-600"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Expanded Body */}
      {isExpanded && (
        <div className="p-2.5 space-y-2.5 border-t border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900">
          {/* Type-specific editor */}
          {question.type === "mcq" && (
            <MCQEditor
              question={question}
              onUpdate={(fn, txId) =>
                onUpdate((q) => fn(q as typeof question), txId)
              }
            />
          )}
          {question.type === "fill-in-blanks" && (
            <FillBlankEditor
              question={question}
              onUpdate={(fn, txId) =>
                onUpdate((q) => fn(q as typeof question), txId)
              }
            />
          )}
          {question.type === "true-false" && (
            <TrueFalseEditor
              question={question}
              onUpdate={(fn, txId) =>
                onUpdate((q) => fn(q as typeof question), txId)
              }
            />
          )}
          {question.type === "match-columns" && (
            <MatchColumnsEditor
              question={question}
              onUpdate={(fn, txId) =>
                onUpdate((q) => fn(q as typeof question), txId)
              }
            />
          )}
          {(question.type === "short-answer" ||
            question.type === "long-answer") && (
            <div className="space-y-2">
              <DescriptiveQuestionEditor
                question={question}
                onUpdate={(fn, txId) =>
                  onUpdate((q) => fn(q as typeof question), txId)
                }
              />
              <OrAlternativeEditor
                orAlternative={question.orAlternative}
                onChange={(alt) =>
                  onUpdate((q) => ({ ...q, orAlternative: alt }))
                }
              />
            </div>
          )}
          {(question.type === "multiple-correct" ||
            question.type === "assertion-reason" ||
            question.type === "comprehension" ||
            question.type === "numerical" ||
            question.type === "image-based" ||
            question.type === "diagram" ||
            question.type === "arrange-order" ||
            question.type === "one-word" ||
            question.type === "case-study" ||
            question.type === "custom") && (
            <AdvancedQuestionEditor
              question={question}
              assets={assets}
              onUploadAsset={onUploadAsset}
              getAssetObjectUrl={getAssetObjectUrl}
              onUpdate={onUpdate}
            />
          )}

          {/* Bilingual Automatic Translation & Manual Override */}
          {onChangeSecondaryLanguage && onTranslateQuestion && (
            <QuestionBilingualPanel
              question={question}
              primaryLanguage={primaryLanguage}
              bilingualConfig={bilingualConfig}
              isTranslating={isTranslating}
              onChangeSecondaryLanguage={onChangeSecondaryLanguage}
              onTranslateQuestion={onTranslateQuestion}
              onUpdate={onUpdate}
            />
          )}

          {/* Individual Marks Override */}
          <div className="pt-2 border-t border-surface-100 dark:border-surface-800 flex items-center justify-between gap-2">
            <label
              htmlFor={`qpm-marks-override-${question.id}`}
              className="text-[11px] text-surface-600 dark:text-surface-400"
            >
              Marks Override{" "}
              <span className="text-surface-400">
                (blank = {sectionDefaultMarks})
              </span>
            </label>
            <div className="flex items-center gap-1.5">
              <RegionalNumericInput
                id={`qpm-marks-override-${question.id}`}
                value={question.marksOverride}
                allowDecimal
                min={0}
                onChangeValue={(parsed) =>
                  onUpdate(
                    (q) => ({ ...q, marksOverride: parsed }),
                    `q-marks-${question.id}`
                  )
                }
                placeholder={String(sectionDefaultMarks)}
                className="w-20 px-2 py-1 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
              {isOverride && (
                <button
                  type="button"
                  onClick={() =>
                    onUpdate((q) => ({ ...q, marksOverride: null }))
                  }
                  className="text-[11px] text-brand-600 dark:text-brand-400 hover:underline"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <label className="flex items-center gap-1.5 text-[11px] text-surface-600 dark:text-surface-300 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(question.pageBreakBefore)}
                onChange={(e) =>
                  onUpdate((q) => ({
                    ...q,
                    pageBreakBefore: e.target.checked,
                  }))
                }
                className="rounded border-surface-300 text-brand-600"
              />
              <span>Start question on a new page</span>
            </label>
          </div>

          {nonEmptyIssues.length > 0 && (
            <div className="rounded bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 px-2 py-1 text-[11px] text-amber-800 dark:text-amber-300">
              {nonEmptyIssues.map((issue) => (
                <p key={issue.code}>{issue.message}</p>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
