"use client";

import React from "react";
import {
  type McqOptionLayout,
  type QuestionSection,
  type SectionMarksResult,
} from "@/lib/question-paper-maker";
import { RegionalNumericInput } from "../inputs/RegionalNumericInput";
import { LocalizedTextInput } from "../inputs/LocalizedTextInput";

export interface SectionSettingsProps {
  section: QuestionSection;
  sectionLabel: string;
  sectionMarks?: SectionMarksResult;
  onUpdateSection: (
    patch: Partial<Omit<QuestionSection, "id" | "questions">>,
    transactionId?: string
  ) => void;
}

export const SectionSettings: React.FC<SectionSettingsProps> = ({
  section,
  sectionLabel,
  sectionMarks,
  onUpdateSection,
}) => {
  const sectionNotices = (sectionMarks?.issues ?? []).filter(
    (issue) =>
      issue.code === "ATTEMPT_EXCEEDS_AVAILABLE" ||
      issue.code === "INVALID_ATTEMPT_COUNT" ||
      issue.code === "INVALID_SECTION_MARKS" ||
      issue.code === "AMBIGUOUS_OPTIONAL_MARKS"
  );
  const isCustomAttempt = section.questionsToAttempt !== null;

  return (
    <div className="space-y-2 rounded-lg bg-surface-50 dark:bg-surface-800/40 border border-surface-200 dark:border-surface-800 p-2.5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div className="space-y-1">
          <label
            htmlFor={`qpm-sec-title-${section.id}`}
            className="block text-[11px] font-medium text-surface-600 dark:text-surface-400"
          >
            Custom Heading (Optional)
          </label>
          <LocalizedTextInput
            id={`qpm-sec-title-${section.id}`}
            value={section.customTitle}
            onChangeText={(customTitle) =>
              onUpdateSection({ customTitle }, `sec-title-${section.id}`)
            }
            placeholder={`${sectionLabel}...`}
            className="w-full px-2 py-1 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>

        <div className="space-y-1">
          <label
            htmlFor={`qpm-sec-marks-${section.id}`}
            className="block text-[11px] font-medium text-surface-600 dark:text-surface-400"
          >
            Default Marks / Question
          </label>
          <RegionalNumericInput
            id={`qpm-sec-marks-${section.id}`}
            value={section.defaultMarksPerQuestion}
            allowDecimal
            min={0}
            onChangeValue={(parsed) => {
              if (parsed !== null) {
                onUpdateSection(
                  { defaultMarksPerQuestion: parsed },
                  `sec-marks-${section.id}`
                );
              }
            }}
            className="w-full px-2 py-1 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
      </div>

      <div className="space-y-1">
        <label
          htmlFor={`qpm-sec-inst-${section.id}`}
          className="block text-[11px] font-medium text-surface-600 dark:text-surface-400"
        >
          Section Instruction
        </label>
        <LocalizedTextInput
          id={`qpm-sec-inst-${section.id}`}
          value={section.instructions}
          onChangeText={(instructions) =>
            onUpdateSection({ instructions }, `sec-inst-${section.id}`)
          }
          placeholder="Instruction for students..."
          className="w-full px-2 py-1 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
      </div>

      {/* Questions to Attempt */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 items-end">
        <div className="space-y-1">
          <label
            htmlFor={`qpm-sec-attempt-mode-${section.id}`}
            className="block text-[11px] font-medium text-surface-600 dark:text-surface-400"
          >
            Questions to Attempt
          </label>
          <select
            id={`qpm-sec-attempt-mode-${section.id}`}
            value={isCustomAttempt ? "any" : "all"}
            onChange={(e) => {
              if (e.target.value === "all") {
                onUpdateSection({ questionsToAttempt: null });
              } else {
                onUpdateSection({
                  questionsToAttempt: Math.max(1, section.questions.length),
                });
              }
            }}
            className="w-full px-2 py-1 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
          >
            <option value="all">All questions</option>
            <option value="any">Attempt any N</option>
          </select>
        </div>

        {isCustomAttempt && (
          <div className="space-y-1">
            <label
              htmlFor={`qpm-sec-attempt-count-${section.id}`}
              className="block text-[11px] font-medium text-surface-600 dark:text-surface-400"
            >
              Attempt Count (N)
            </label>
            <RegionalNumericInput
              id={`qpm-sec-attempt-count-${section.id}`}
              value={section.questionsToAttempt ?? 1}
              allowDecimal={false}
              min={1}
              onChangeValue={(parsed) => {
                if (parsed !== null && parsed >= 1) {
                  onUpdateSection(
                    { questionsToAttempt: parsed },
                    `sec-attempt-${section.id}`
                  );
                }
              }}
              className="w-full px-2 py-1 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>
        )}
      </div>

      {section.questionType === "mcq" && (
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <label
            htmlFor={`qpm-sec-mcq-layout-${section.id}`}
            className="text-[11px] font-medium text-surface-600 dark:text-surface-400"
          >
            Default MCQ Option Layout
          </label>
          <select
            id={`qpm-sec-mcq-layout-${section.id}`}
            value={section.defaultMcqOptionLayout ?? "auto"}
            onChange={(e) =>
              onUpdateSection({
                defaultMcqOptionLayout: e.target.value as McqOptionLayout,
              })
            }
            className="px-2 py-1 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-[11px] text-surface-700 dark:text-surface-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
          >
            <option value="auto">Automatic</option>
            <option value="horizontal">Horizontal</option>
            <option value="two-column">Two Columns</option>
            <option value="vertical">Vertical</option>
          </select>
        </div>
      )}

      <label className="flex items-center gap-2 text-[11px] text-surface-600 dark:text-surface-300 cursor-pointer pt-0.5">
        <input
          type="checkbox"
          checked={section.pageBreakBefore}
          onChange={(e) =>
            onUpdateSection({ pageBreakBefore: e.target.checked })
          }
          className="rounded border-surface-300 text-brand-600"
        />
        <span>Start section on a new page</span>
      </label>

      {sectionNotices.length > 0 && (
        <div className="space-y-1" role="alert">
          {sectionNotices.map((notice, i) => (
            <p
              key={`${notice.code}-${i}`}
              className={`text-[11px] rounded px-2 py-1 border ${
                notice.severity === "error"
                  ? "text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800/60"
                  : "text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/60"
              }`}
            >
              {notice.message}
            </p>
          ))}
        </div>
      )}
    </div>
  );
};
