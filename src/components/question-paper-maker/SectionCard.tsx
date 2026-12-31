"use client";

import React, { useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  ArrowUp,
  ArrowDown,
  Copy,
  Trash2,
  Plus,
  ListPlus,
  Languages,
  Loader2,
} from "lucide-react";
import {
  cloneQuestionWithNewId,
  formatMarksNumber,
  type BilingualConfig,
  type EmbeddedAssetMetadata,
  type LanguageId,
  type QuestionRecord,
  type QuestionSection,
  type SectionMarksResult,
} from "@/lib/question-paper-maker";
import { Badge } from "@/components/common/Badge";
import { cn } from "@/lib/utils/cn";
import { getQuestionTypeLabel } from "./QuestionTypeSelector";
import { getQuestionTypeTheme } from "./question-type-theme";
import { SectionSettings } from "./question-editors/SectionSettings";
import { QuestionCard } from "./question-editors/QuestionCard";
import { BulkQuestionDialog } from "./question-editors/BulkQuestionDialog";

export function formatSectionAlphaLabel(index: number): string {
  if (index < 26) {
    return `Section ${String.fromCharCode(65 + index)}`;
  }
  return `Section ${index + 1}`;
}

export interface SectionCardProps {
  section: QuestionSection;
  sectionMarks?: SectionMarksResult;
  index: number;
  totalSections: number;
  isExpanded: boolean;
  expandedQuestionIds: ReadonlySet<string>;
  assets?: Record<string, EmbeddedAssetMetadata>;
  onUploadAsset?: (
    file: File
  ) => Promise<{ ok: boolean; metadata?: EmbeddedAssetMetadata; error?: string }>;
  getAssetObjectUrl?: (assetId: string) => string | undefined;
  onToggleExpand: () => void;
  onToggleQuestionExpand: (questionId: string) => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onUpdateSection: (
    patch: Partial<Omit<QuestionSection, "id" | "questions">>,
    transactionId?: string
  ) => void;
  onAddQuestion: () => void;
  onBulkAddQuestions: (lines: string[]) => void;
  onUpdateQuestion: (
    questionId: string,
    updater: (q: QuestionRecord) => QuestionRecord,
    transactionId?: string
  ) => void;
  onMoveQuestion: (fromIndex: number, toIndex: number) => void;
  onDuplicateQuestion: (questionId: string) => void;
  onDeleteQuestion: (questionId: string) => void;
  onBulkReplaceSectionQuestions?: (questions: QuestionRecord[]) => void;
  onAddQuestionsToBank?: (questions: QuestionRecord[]) => void;
  primaryLanguage?: LanguageId;
  bilingualConfig?: BilingualConfig;
  translatingQuestionId?: string | null;
  translatingSectionId?: string | null;
  onChangeSecondaryLanguage?: (lang: LanguageId) => void;
  onTranslateQuestion?: (questionId: string) => void;
  onTranslateSection?: (sectionId: string) => void;
}

export const SectionCard: React.FC<SectionCardProps> = ({
  section,
  sectionMarks,
  index,
  totalSections,
  isExpanded,
  expandedQuestionIds,
  assets,
  onUploadAsset,
  getAssetObjectUrl,
  onToggleExpand,
  onToggleQuestionExpand,
  onMoveUp,
  onMoveDown,
  onDuplicate,
  onDelete,
  onUpdateSection,
  onAddQuestion,
  onBulkAddQuestions,
  onUpdateQuestion,
  onMoveQuestion,
  onDuplicateQuestion,
  onDeleteQuestion,
  onBulkReplaceSectionQuestions,
  onAddQuestionsToBank,
  primaryLanguage = "en",
  bilingualConfig,
  translatingQuestionId,
  translatingSectionId,
  onChangeSecondaryLanguage,
  onTranslateQuestion,
  onTranslateSection,
}) => {
  const [bulkOpen, setBulkOpen] = useState(false);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedQIds, setSelectedQIds] = useState<Set<string>>(new Set());

  const sectionLabel = formatSectionAlphaLabel(index);
  const displayTitle = section.customTitle.trim()
    ? section.customTitle
    : `${sectionLabel} — ${getQuestionTypeLabel(section.questionType)}`;

  const supportsBulkAdd =
    section.questionType === "fill-in-blanks" ||
    section.questionType === "true-false" ||
    section.questionType === "short-answer" ||
    section.questionType === "long-answer";

  const theme = getQuestionTypeTheme(section.questionType);

  return (
    <div
      id={`qpm-section-card-${section.id}`}
      className={cn(
        "rounded-lg border bg-white dark:bg-surface-900 shadow-subtle overflow-hidden",
        theme.cardBorderClass
      )}
    >
      {/* Header row */}
      <div
        className={cn(
          "flex items-center justify-between gap-2 px-2.5 py-2",
          theme.cardHeaderBgClass
        )}
      >
        <button
          type="button"
          onClick={onToggleExpand}
          aria-expanded={isExpanded}
          aria-controls={`qpm-section-body-${section.id}`}
          className="flex items-center gap-1.5 min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded"
        >
          {isExpanded ? (
            <ChevronDown className="w-4 h-4 text-surface-500 shrink-0" />
          ) : (
            <ChevronRight className="w-4 h-4 text-surface-500 shrink-0" />
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span
                className={cn(
                  "text-[11px] font-semibold uppercase tracking-wide",
                  theme.labelClass
                )}
              >
                {sectionLabel}
              </span>
              <span
                className={cn(
                  "inline-flex items-center px-1.5 py-0.5 rounded-md border text-[10px] font-semibold",
                  theme.badgeClass
                )}
              >
                {getQuestionTypeLabel(section.questionType)}
              </span>
              <span className="text-[11px] text-surface-500 dark:text-surface-400">
                ({section.questions.length}{" "}
                {section.questions.length === 1 ? "Q" : "Qs"})
              </span>
            </div>
            <p className="text-xs font-medium text-surface-900 dark:text-surface-100 truncate mt-0.5">
              {displayTitle}
            </p>
            <p className="text-[11px] text-surface-500 dark:text-surface-400 truncate">
              {sectionMarks
                ? `${sectionMarks.populatedCount} Populated${
                    section.questionsToAttempt !== null
                      ? ` | Attempt Any ${section.questionsToAttempt}`
                      : ""
                  } | ${
                    sectionMarks.status === "valid" &&
                    sectionMarks.calculatedAttemptMarks !== null
                      ? `Total: ${formatMarksNumber(
                          sectionMarks.calculatedAttemptMarks
                        )}`
                      : sectionMarks.status === "ambiguous" &&
                        sectionMarks.minAchievableMarks !== null &&
                        sectionMarks.maxAchievableMarks !== null
                      ? `Range: ${formatMarksNumber(
                          sectionMarks.minAchievableMarks
                        )}–${formatMarksNumber(
                          sectionMarks.maxAchievableMarks
                        )}`
                      : sectionMarks.status === "invalid"
                      ? "Check marks"
                      : "Empty"
                  }`
                : `${section.defaultMarksPerQuestion} Marks Each`}
            </p>
          </div>
        </button>

        {/* Section structural actions */}
        <div className="flex items-center gap-0.5 shrink-0">
          {onTranslateSection && (
            <button
              type="button"
              disabled={translatingSectionId === section.id}
              onClick={() => onTranslateSection(section.id)}
              aria-label={`Translate ${sectionLabel}`}
              title="Translate entire section"
              className="p-1 rounded text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              {translatingSectionId === section.id ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Languages className="w-3.5 h-3.5" />
              )}
            </button>
          )}
          <button
            type="button"
            onClick={onMoveUp}
            disabled={index === 0}
            aria-label={`Move ${sectionLabel} up`}
            title="Move section up"
            className="p-1 rounded text-surface-500 hover:text-surface-900 dark:hover:text-surface-100 hover:bg-surface-200/60 dark:hover:bg-surface-700/60 disabled:opacity-35 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onMoveDown}
            disabled={index === totalSections - 1}
            aria-label={`Move ${sectionLabel} down`}
            title="Move section down"
            className="p-1 rounded text-surface-500 hover:text-surface-900 dark:hover:text-surface-100 hover:bg-surface-200/60 dark:hover:bg-surface-700/60 disabled:opacity-35 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onDuplicate}
            aria-label={`Duplicate ${sectionLabel}`}
            title="Duplicate section"
            className="p-1 rounded text-surface-500 hover:text-surface-900 dark:hover:text-surface-100 hover:bg-surface-200/60 dark:hover:bg-surface-700/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            aria-label={`Delete ${sectionLabel}`}
            title="Delete section"
            className="p-1 rounded text-surface-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Expandable Section Settings & Question List */}
      {isExpanded && (
        <div
          id={`qpm-section-body-${section.id}`}
          className="px-2.5 py-2.5 border-t border-surface-200 dark:border-surface-800 space-y-2.5"
        >
          <SectionSettings
            section={section}
            sectionLabel={sectionLabel}
            sectionMarks={sectionMarks}
            onUpdateSection={onUpdateSection}
          />

          <div className="space-y-2">
            {selectMode && (
              <div className="flex flex-wrap items-center justify-between gap-1.5 rounded border border-brand-200 bg-brand-50/50 px-2 py-1.5 text-[11px]">
                <span className="font-medium text-brand-800">
                  {selectedQIds.size} selected
                </span>
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedQIds(
                        selectedQIds.size === section.questions.length
                          ? new Set()
                          : new Set(section.questions.map((q) => q.id))
                      )
                    }
                    className="px-1.5 py-0.5 rounded border border-surface-300 bg-white hover:bg-surface-50"
                  >
                    {selectedQIds.size === section.questions.length ? "None" : "All"}
                  </button>
                  <button
                    type="button"
                    disabled={selectedQIds.size === 0 || !onBulkReplaceSectionQuestions}
                    onClick={() => {
                      if (!onBulkReplaceSectionQuestions) return;
                      const dupes = section.questions
                        .filter((q) => selectedQIds.has(q.id))
                        .map(cloneQuestionWithNewId);
                      onBulkReplaceSectionQuestions([...section.questions, ...dupes]);
                      setSelectedQIds(new Set());
                    }}
                    className="px-1.5 py-0.5 rounded border border-surface-300 bg-white hover:bg-surface-50 disabled:opacity-40"
                  >
                    Duplicate
                  </button>
                  <button
                    type="button"
                    disabled={selectedQIds.size === 0 || !onAddQuestionsToBank}
                    onClick={() => {
                      if (!onAddQuestionsToBank) return;
                      onAddQuestionsToBank(
                        section.questions.filter((q) => selectedQIds.has(q.id))
                      );
                      setSelectedQIds(new Set());
                    }}
                    className="px-1.5 py-0.5 rounded border border-surface-300 bg-white hover:bg-surface-50 disabled:opacity-40"
                  >
                    + Bank
                  </button>
                  <button
                    type="button"
                    disabled={selectedQIds.size === 0 || !onBulkReplaceSectionQuestions}
                    onClick={() => {
                      if (!onBulkReplaceSectionQuestions) return;
                      onBulkReplaceSectionQuestions(
                        section.questions.filter((q) => !selectedQIds.has(q.id))
                      );
                      setSelectedQIds(new Set());
                    }}
                    className="px-1.5 py-0.5 rounded border border-red-200 bg-white text-red-600 hover:bg-red-50 disabled:opacity-40"
                  >
                    Delete
                  </button>
                </div>
              </div>
            )}

            {section.questions.map((question, qIdx) => (
              <div key={question.id} className="flex items-start gap-1.5">
                {selectMode && (
                  <input
                    type="checkbox"
                    checked={selectedQIds.has(question.id)}
                    onChange={(e) => {
                      setSelectedQIds((prev) => {
                        const next = new Set(prev);
                        if (e.target.checked) next.add(question.id);
                        else next.delete(question.id);
                        return next;
                      });
                    }}
                    aria-label={`Select question ${qIdx + 1}`}
                    className="mt-2.5 shrink-0"
                  />
                )}
                <div className="flex-1 min-w-0">
                  <QuestionCard
                    question={question}
                    index={qIdx}
                    totalQuestions={section.questions.length}
                    sectionDefaultMarks={section.defaultMarksPerQuestion}
                    isExpanded={expandedQuestionIds.has(question.id)}
                    assets={assets}
                    onUploadAsset={onUploadAsset}
                    getAssetObjectUrl={getAssetObjectUrl}
                    onToggleExpand={() => onToggleQuestionExpand(question.id)}
                    onUpdate={(updater, txId) =>
                      onUpdateQuestion(question.id, updater, txId)
                    }
                    onMoveUp={() => onMoveQuestion(qIdx, qIdx - 1)}
                    onMoveDown={() => onMoveQuestion(qIdx, qIdx + 1)}
                    onDuplicate={() => onDuplicateQuestion(question.id)}
                    onDelete={() => onDeleteQuestion(question.id)}
                    primaryLanguage={primaryLanguage}
                    bilingualConfig={bilingualConfig}
                    isTranslating={translatingQuestionId === question.id}
                    onChangeSecondaryLanguage={onChangeSecondaryLanguage}
                    onTranslateQuestion={onTranslateQuestion}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-2 pt-1 flex-wrap">
            <button
              type="button"
              onClick={onAddQuestion}
              className={cn(
                "inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500",
                theme.addButtonClass
              )}
            >
              <Plus className="w-3.5 h-3.5" />
              Add Question
            </button>

            {supportsBulkAdd && (
              <button
                type="button"
                onClick={() => setBulkOpen(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-surface-300 dark:border-surface-700 text-xs font-medium text-surface-700 dark:text-surface-300 hover:bg-surface-50 dark:hover:bg-surface-800"
              >
                <ListPlus className="w-3.5 h-3.5" />
                Bulk Add
              </button>
            )}

            {section.questions.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSelectMode((prev) => !prev);
                  setSelectedQIds(new Set());
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-surface-300 dark:border-surface-700 text-xs font-medium text-surface-700 dark:text-surface-300 hover:bg-surface-50 dark:hover:bg-surface-800"
              >
                {selectMode ? "Done Selecting" : "Bulk Select"}
              </button>
            )}
          </div>
        </div>
      )}

      <BulkQuestionDialog
        open={bulkOpen}
        sectionLabel={sectionLabel}
        onConfirm={(lines) => {
          onBulkAddQuestions(lines);
          setBulkOpen(false);
        }}
        onCancel={() => setBulkOpen(false)}
      />
    </div>
  );
};
