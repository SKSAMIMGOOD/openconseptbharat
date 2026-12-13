"use client";

import React, { useState } from "react";
import {
  CheckSquare,
  TextCursorInput,
  ToggleLeft,
  ArrowLeftRight,
  AlignLeft,
  FileText,
  ChevronDown,
  ChevronUp,
  Plus,
} from "lucide-react";
import type { QuestionType } from "@/lib/question-paper-maker";
import { cn } from "@/lib/utils/cn";
import { getQuestionTypeTheme } from "./question-type-theme";

export interface QuestionTypeOption {
  type: QuestionType;
  label: string;
  shortLabel: string;
}

export const PRIMARY_QUESTION_TYPES: readonly (QuestionTypeOption & {
  icon: React.ComponentType<{ className?: string }>;
})[] = [
  { type: "mcq", label: "Multiple Choice", shortLabel: "MCQ", icon: CheckSquare },
  {
    type: "fill-in-blanks",
    label: "Fill in the Blanks",
    shortLabel: "Fill Blanks",
    icon: TextCursorInput,
  },
  {
    type: "true-false",
    label: "True / False",
    shortLabel: "True / False",
    icon: ToggleLeft,
  },
  {
    type: "match-columns",
    label: "Match the Columns",
    shortLabel: "Match",
    icon: ArrowLeftRight,
  },
  {
    type: "short-answer",
    label: "Short Answer",
    shortLabel: "Short Answer",
    icon: AlignLeft,
  },
  {
    type: "long-answer",
    label: "Long Answer",
    shortLabel: "Long Answer",
    icon: FileText,
  },
];

export const ADVANCED_QUESTION_TYPES: readonly QuestionTypeOption[] = [
  { type: "multiple-correct", label: "Multiple Correct Answers", shortLabel: "Multi-Correct" },
  { type: "assertion-reason", label: "Assertion and Reason", shortLabel: "Assertion-Reason" },
  { type: "comprehension", label: "Comprehension", shortLabel: "Comprehension" },
  { type: "numerical", label: "Numerical Problems", shortLabel: "Numerical" },
  { type: "image-based", label: "Image-based Questions", shortLabel: "Image-based" },
  { type: "diagram", label: "Diagram Questions", shortLabel: "Diagram" },
  { type: "arrange-order", label: "Arrange in Order", shortLabel: "Arrange Order" },
  { type: "one-word", label: "One Word Answer", shortLabel: "One Word" },
  { type: "case-study", label: "Case Study", shortLabel: "Case Study" },
  { type: "custom", label: "Custom Question", shortLabel: "Custom" },
];

export function getQuestionTypeLabel(type: QuestionType): string {
  const primary = PRIMARY_QUESTION_TYPES.find((q) => q.type === type);
  if (primary) return primary.label;
  const advanced = ADVANCED_QUESTION_TYPES.find((q) => q.type === type);
  return advanced?.label ?? type;
}

export interface QuestionTypeSelectorProps {
  onAddSection: (questionType: QuestionType) => void;
}

export const QuestionTypeSelector: React.FC<QuestionTypeSelectorProps> = ({
  onAddSection,
}) => {
  const [advancedOpen, setAdvancedOpen] = useState(false);

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wider text-surface-500 dark:text-surface-400">
          Add Section by Type
        </span>
      </div>

      {/* Six primary question types in a compact two-column grid */}
      <div className="grid grid-cols-2 gap-1.5">
        {PRIMARY_QUESTION_TYPES.map((item) => {
          const Icon = item.icon;
          const theme = getQuestionTypeTheme(item.type);
          return (
            <button
              key={item.type}
              type="button"
              onClick={() => onAddSection(item.type)}
              className={cn(
                "flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-lg border text-left text-xs font-medium transition-colors",
                theme.buttonClass,
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
              )}
              title={`Add ${item.label} section`}
            >
              <span className="flex items-center gap-1.5 min-w-0">
                <Icon className={cn("w-3.5 h-3.5 shrink-0", theme.iconClass)} />
                <span className="truncate">{item.label}</span>
              </span>
              <Plus className={cn("w-3 h-3 shrink-0 opacity-75", theme.iconClass)} />
            </button>
          );
        })}
      </div>

      {/* Expandable menu for advanced question types */}
      <div className="border border-surface-200 dark:border-surface-800 rounded-lg bg-surface-50/70 dark:bg-surface-900/60">
        <button
          type="button"
          onClick={() => setAdvancedOpen((prev) => !prev)}
          aria-expanded={advancedOpen}
          aria-controls="qpm-advanced-types-menu"
          className="w-full flex items-center justify-between px-2.5 py-1.5 text-xs font-medium text-surface-700 dark:text-surface-300 hover:text-surface-900 dark:hover:text-surface-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded-lg"
        >
          <span>Advanced Question Types (10)</span>
          {advancedOpen ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </button>

        {advancedOpen && (
          <div
            id="qpm-advanced-types-menu"
            className="px-2.5 pb-2.5 pt-1.5 border-t border-surface-200 dark:border-surface-800 space-y-2"
          >
            {[
              {
                group: "Objective & Ordering",
                types: ["multiple-correct", "assertion-reason", "arrange-order", "one-word"] as QuestionType[],
              },
              {
                group: "Mathematics & Science",
                types: ["numerical"] as QuestionType[],
              },
              {
                group: "Image & Diagram",
                types: ["image-based", "diagram"] as QuestionType[],
              },
              {
                group: "Passage, Case Study & Custom",
                types: ["comprehension", "case-study", "custom"] as QuestionType[],
              },
            ].map((grp) => {
              const groupTheme = getQuestionTypeTheme(grp.types[0]);
              return (
                <div key={grp.group} className="space-y-1">
                  <div
                    className={cn(
                      "text-[10px] font-semibold uppercase tracking-wider",
                      groupTheme.groupHeadingClass
                    )}
                  >
                    {grp.group}
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    {grp.types.map((t) => {
                      const item = ADVANCED_QUESTION_TYPES.find((q) => q.type === t);
                      if (!item) return null;
                      const itemTheme = getQuestionTypeTheme(item.type);
                      return (
                        <button
                          key={item.type}
                          type="button"
                          onClick={() => onAddSection(item.type)}
                          title={`Add ${item.label} section`}
                          className={cn(
                            "flex items-center justify-between gap-1 px-2 py-1.5 rounded border text-left text-[11px] font-medium truncate transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500",
                            itemTheme.buttonClass
                          )}
                        >
                          <span className="truncate">{item.label}</span>
                          <Plus className={cn("w-3 h-3 shrink-0 opacity-75", itemTheme.iconClass)} />
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
