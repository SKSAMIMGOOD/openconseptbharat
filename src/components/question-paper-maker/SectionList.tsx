"use client";

import React from "react";
import type {
  BilingualConfig,
  EmbeddedAssetMetadata,
  LanguageId,
  QuestionRecord,
  QuestionSection,
  SectionMarksResult,
} from "@/lib/question-paper-maker";
import { SectionCard } from "./SectionCard";

export interface SectionListProps {
  sections: readonly QuestionSection[];
  sectionMarksById?: Record<string, SectionMarksResult>;
  expandedSectionIds: ReadonlySet<string>;
  expandedQuestionIds: ReadonlySet<string>;
  assets?: Record<string, EmbeddedAssetMetadata>;
  onUploadAsset?: (
    file: File
  ) => Promise<{ ok: boolean; metadata?: EmbeddedAssetMetadata; error?: string }>;
  getAssetObjectUrl?: (assetId: string) => string | undefined;
  onToggleExpand: (sectionId: string) => void;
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

export const SectionList: React.FC<SectionListProps> = ({
  sections,
  sectionMarksById,
  expandedSectionIds,
  expandedQuestionIds,
  assets,
  onUploadAsset,
  getAssetObjectUrl,
  onToggleExpand,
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
  if (sections.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-surface-300 dark:border-surface-700 p-4 text-center text-xs text-surface-500 dark:text-surface-400">
        No sections yet. Select a question type above to add your first section.
      </div>
    );
  }

  return (
    <div className="space-y-2" aria-label="Question paper sections">
      {sections.map((section, idx) => (
        <SectionCard
          key={section.id}
          section={section}
          sectionMarks={sectionMarksById?.[section.id]}
          index={idx}
          totalSections={sections.length}
          isExpanded={expandedSectionIds.has(section.id)}
          expandedQuestionIds={expandedQuestionIds}
          assets={assets}
          onUploadAsset={onUploadAsset}
          getAssetObjectUrl={getAssetObjectUrl}
          onToggleExpand={() => onToggleExpand(section.id)}
          onToggleQuestionExpand={onToggleQuestionExpand}
          onMoveUp={() => onMoveSection(idx, idx - 1)}
          onMoveDown={() => onMoveSection(idx, idx + 1)}
          onDuplicate={() => onDuplicateSection(section.id)}
          onDelete={() => onDeleteSection(section.id)}
          onUpdateSection={(patch, txId) =>
            onUpdateSection(section.id, patch, txId)
          }
          onAddQuestion={() => onAddQuestion(section.id)}
          onBulkAddQuestions={(lines) => onBulkAddQuestions(section.id, lines)}
          onUpdateQuestion={(qId, updater, txId) =>
            onUpdateQuestion(section.id, qId, updater, txId)
          }
          onMoveQuestion={(from, to) => onMoveQuestion(section.id, from, to)}
          onDuplicateQuestion={(qId) => onDuplicateQuestion(section.id, qId)}
          onDeleteQuestion={(qId) => onDeleteQuestion(section.id, qId)}
          onBulkReplaceSectionQuestions={
            onBulkReplaceSectionQuestions
              ? (qs) => onBulkReplaceSectionQuestions(section.id, qs)
              : undefined
          }
          onAddQuestionsToBank={onAddQuestionsToBank}
          primaryLanguage={primaryLanguage}
          bilingualConfig={bilingualConfig}
          translatingQuestionId={translatingQuestionId}
          translatingSectionId={translatingSectionId}
          onChangeSecondaryLanguage={onChangeSecondaryLanguage}
          onTranslateQuestion={
            onTranslateQuestion
              ? (qId) => onTranslateQuestion(section.id, qId)
              : undefined
          }
          onTranslateSection={onTranslateSection}
        />
      ))}
    </div>
  );
};
