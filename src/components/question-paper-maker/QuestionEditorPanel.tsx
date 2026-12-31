"use client";

import React from "react";
import type {
  BilingualConfig,
  EmbeddedAssetMetadata,
  LanguageId,
  PaperMarksResult,
  QuestionRecord,
  QuestionSection,
  QuestionType,
} from "@/lib/question-paper-maker";
import { QuestionTypeSelector } from "./QuestionTypeSelector";
import { MarksSummary } from "./MarksSummary";
import { SectionList } from "./SectionList";

export interface QuestionEditorPanelProps {
  sections: readonly QuestionSection[];
  paperMarks: PaperMarksResult;
  expandedSectionIds: ReadonlySet<string>;
  expandedQuestionIds: ReadonlySet<string>;
  assets?: Record<string, EmbeddedAssetMetadata>;
  onUploadAsset?: (
    file: File
  ) => Promise<{ ok: boolean; metadata?: EmbeddedAssetMetadata; error?: string }>;
  getAssetObjectUrl?: (assetId: string) => string | undefined;
  onAddSection: (questionType: QuestionType) => void;
  onToggleSectionExpand: (sectionId: string) => void;
  onToggleQuestionExpand: (questionId: string) => void;
  onMoveSection: (fromIndex: number, toIndex: number) => void;
  onDuplicateSection: (sectionId: string) => void;
  onDeleteSection: (sectionId: string) => void;
  onUpdateSection: (
    sectionId: string,
    patch: Partial<Omit<QuestionSection, "id" | "questions">>,
    transactionId?: string
  ) => void;
  onAddQuestion: (sectionId: string) => void;
  onBulkAddQuestions: (sectionId: string, lines: string[]) => void;
  onUpdateQuestion: (
    sectionId: string,
    questionId: string,
    updater: (q: QuestionRecord) => QuestionRecord,
    transactionId?: string
  ) => void;
  onMoveQuestion: (sectionId: string, fromIndex: number, toIndex: number) => void;
  onDuplicateQuestion: (sectionId: string, questionId: string) => void;
  onDeleteQuestion: (sectionId: string, questionId: string) => void;
  onBulkReplaceSectionQuestions?: (sectionId: string, questions: QuestionRecord[]) => void;
  onAddQuestionsToBank?: (questions: QuestionRecord[]) => void;
  primaryLanguage?: LanguageId;
  bilingualConfig?: BilingualConfig;
  translatingQuestionId?: string | null;
  translatingSectionId?: string | null;
  onChangeSecondaryLanguage?: (lang: LanguageId) => void;
  onTranslateQuestion?: (sectionId: string, questionId: string) => void;
  onTranslateSection?: (sectionId: string) => void;
}

export const QuestionEditorPanel: React.FC<QuestionEditorPanelProps> = ({
  sections,
  paperMarks,
  expandedSectionIds,
  expandedQuestionIds,
  assets,
  onUploadAsset,
  getAssetObjectUrl,
  onAddSection,
  onToggleSectionExpand,
  onToggleQuestionExpand,
  onMoveSection,
  onDuplicateSection,
  onDeleteSection,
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
  return (
    <section
      aria-label="Question Editor"
      className="flex flex-col h-full min-h-0 min-w-0 bg-white dark:bg-surface-900 rounded-xl border border-slate-200/90 dark:border-surface-800 shadow-subtle overflow-hidden"
    >
      <div className="px-3.5 py-3 border-b border-slate-200 dark:border-surface-800 bg-slate-50/70 dark:bg-surface-900 shrink-0">
        <h2 className="text-sm font-semibold text-surface-900 dark:text-surface-100">
          Question Editor
        </h2>
        <p className="text-xs text-surface-500 dark:text-surface-400 mt-0.5">
          Add sections and edit questions in your paper.
        </p>
      </div>

      <div
        tabIndex={0}
        aria-label="Scrollable question editor"
        className="flex-1 qpm-scroll-region p-3.5 space-y-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500"
      >
        <QuestionTypeSelector onAddSection={onAddSection} />
        <MarksSummary paperMarks={paperMarks} />
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-surface-500 dark:text-surface-400">
              Sections ({sections.length})
            </span>
          </div>
          <SectionList
            sections={sections}
            sectionMarksById={paperMarks.sectionResultsById}
            expandedSectionIds={expandedSectionIds}
            expandedQuestionIds={expandedQuestionIds}
            assets={assets}
            onUploadAsset={onUploadAsset}
            getAssetObjectUrl={getAssetObjectUrl}
            onToggleExpand={onToggleSectionExpand}
            onToggleQuestionExpand={onToggleQuestionExpand}
            onMoveSection={onMoveSection}
            onDuplicateSection={onDuplicateSection}
            onDeleteSection={onDeleteSection}
            onUpdateSection={onUpdateSection}
            onAddQuestion={onAddQuestion}
            onBulkAddQuestions={onBulkAddQuestions}
            onUpdateQuestion={onUpdateQuestion}
            onMoveQuestion={onMoveQuestion}
            onDuplicateQuestion={onDuplicateQuestion}
            onDeleteQuestion={onDeleteQuestion}
            onBulkReplaceSectionQuestions={onBulkReplaceSectionQuestions}
            onAddQuestionsToBank={onAddQuestionsToBank}
            primaryLanguage={primaryLanguage}
            bilingualConfig={bilingualConfig}
            translatingQuestionId={translatingQuestionId}
            translatingSectionId={translatingSectionId}
            onChangeSecondaryLanguage={onChangeSecondaryLanguage}
            onTranslateQuestion={onTranslateQuestion}
            onTranslateSection={onTranslateSection}
          />
        </div>
      </div>
    </section>
  );
};
