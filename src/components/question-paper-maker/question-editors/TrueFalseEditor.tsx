"use client";

import React from "react";
import type {
  TrueFalseQuestion,
  TrueFalseResponseFormat,
} from "@/lib/question-paper-maker";
import { LocalizedTextInput } from "../inputs/LocalizedTextInput";

export interface TrueFalseEditorProps {
  question: TrueFalseQuestion;
  onUpdate: (
    updater: (q: TrueFalseQuestion) => TrueFalseQuestion,
    transactionId?: string
  ) => void;
}

export const TrueFalseEditor: React.FC<TrueFalseEditorProps> = ({
  question,
  onUpdate,
}) => {
  const expected =
    question.answerKey?.correctBoolean === true
      ? "true"
      : question.answerKey?.correctBoolean === false
      ? "false"
      : "none";

  return (
    <div className="space-y-2.5">
      <div className="space-y-1">
        <label
          htmlFor={`qpm-prompt-${question.id}`}
          className="block text-[11px] font-medium text-surface-600 dark:text-surface-400"
        >
          Statement
        </label>
        <LocalizedTextInput
          id={`qpm-prompt-${question.id}`}
          multiline
          rows={2}
          value={question.prompt.text}
          onChangeText={(text) => {
            onUpdate(
              (q) => ({ ...q, prompt: { ...q.prompt, text } }),
              `q-prompt-${question.id}`
            );
          }}
          placeholder="Enter True / False statement..."
          className="w-full px-2.5 py-1.5 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500 resize-y"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div className="space-y-1">
          <label
            htmlFor={`qpm-tf-ans-${question.id}`}
            className="block text-[11px] text-surface-500 dark:text-surface-400"
          >
            Expected Answer (Optional)
          </label>
          <select
            id={`qpm-tf-ans-${question.id}`}
            value={expected}
            onChange={(e) => {
              const v = e.target.value;
              onUpdate((q) => ({
                ...q,
                answerKey:
                  v === "true"
                    ? { summaryText: q.trueLabel || "True", correctBoolean: true }
                    : v === "false"
                    ? {
                        summaryText: q.falseLabel || "False",
                        correctBoolean: false,
                      }
                    : null,
              }));
            }}
            className="w-full px-2 py-1 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-[11px] text-surface-700 dark:text-surface-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
          >
            <option value="none">Not specified</option>
            <option value="true">True</option>
            <option value="false">False</option>
          </select>
        </div>

        <div className="space-y-1">
          <label
            htmlFor={`qpm-tf-fmt-${question.id}`}
            className="block text-[11px] text-surface-500 dark:text-surface-400"
          >
            Printed Response Format
          </label>
          <select
            id={`qpm-tf-fmt-${question.id}`}
            value={question.responseFormat ?? "true-false-labels"}
            onChange={(e) => {
              const responseFormat = e.target.value as TrueFalseResponseFormat;
              onUpdate((q) => ({ ...q, responseFormat }));
            }}
            className="w-full px-2 py-1 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-[11px] text-surface-700 dark:text-surface-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
          >
            <option value="true-false-labels">True / False Labels</option>
            <option value="blank-space">Blank Answer Space</option>
            <option value="answer-box">Answer Box [ ]</option>
          </select>
        </div>
      </div>
    </div>
  );
};
