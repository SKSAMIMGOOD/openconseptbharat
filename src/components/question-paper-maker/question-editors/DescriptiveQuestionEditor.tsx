"use client";

import React from "react";
import type {
  LongAnswerQuestion,
  ShortAnswerQuestion,
} from "@/lib/question-paper-maker";
import { LocalizedTextInput } from "../inputs/LocalizedTextInput";

type DescriptiveQuestion = ShortAnswerQuestion | LongAnswerQuestion;

export interface DescriptiveQuestionEditorProps {
  question: DescriptiveQuestion;
  onUpdate: (
    updater: (q: DescriptiveQuestion) => DescriptiveQuestion,
    transactionId?: string
  ) => void;
}

export const DescriptiveQuestionEditor: React.FC<
  DescriptiveQuestionEditorProps
> = ({ question, onUpdate }) => {
  const isLong = question.type === "long-answer";
  const answerSpaceMode = !question.answerSpace.enabled
    ? "none"
    : question.answerSpace.style === "blank"
    ? "blank"
    : "ruled";

  return (
    <div className="space-y-2.5">
      <div className="space-y-1">
        <label
          htmlFor={`qpm-prompt-${question.id}`}
          className="block text-[11px] font-medium text-surface-600 dark:text-surface-400"
        >
          {isLong ? "Long Answer Question" : "Short Answer Question"}
        </label>
        <LocalizedTextInput
          id={`qpm-prompt-${question.id}`}
          multiline
          rows={isLong ? 4 : 2}
          value={question.prompt.text}
          onChangeText={(text) => {
            onUpdate(
              (q) => ({ ...q, prompt: { ...q.prompt, text } }),
              `q-prompt-${question.id}`
            );
          }}
          placeholder={
            isLong
              ? "Enter descriptive or multi-paragraph question..."
              : "Enter short answer question..."
          }
          className="w-full px-2.5 py-1.5 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500 resize-y"
        />
      </div>

      {/* Optional Expected Answer / Notes */}
      <div className="space-y-1">
        <label
          htmlFor={`qpm-ans-notes-${question.id}`}
          className="block text-[11px] text-surface-500 dark:text-surface-400"
        >
          Expected Answer / Marking Notes (Optional)
        </label>
        <textarea
          id={`qpm-ans-notes-${question.id}`}
          rows={2}
          value={question.answerKey?.summaryText ?? ""}
          onChange={(e) => {
            const val = e.target.value;
            onUpdate(
              (q) => ({
                ...q,
                answerKey: val.trim() ? { summaryText: val } : null,
              }),
              `q-ans-${question.id}`
            );
          }}
          placeholder="Hidden from student paper..."
          className="w-full px-2 py-1 rounded-md border border-surface-200 dark:border-surface-800 bg-surface-50 dark:bg-surface-900/60 text-xs text-surface-800 dark:text-surface-200 focus:outline-none focus:ring-2 focus:ring-brand-500 resize-y"
        />
      </div>

      {/* Answer Writing Space */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div className="space-y-1">
          <label
            htmlFor={`qpm-ans-space-${question.id}`}
            className="block text-[11px] text-surface-500 dark:text-surface-400"
          >
            Answer Writing Space
          </label>
          <select
            id={`qpm-ans-space-${question.id}`}
            value={answerSpaceMode}
            onChange={(e) => {
              const mode = e.target.value;
              onUpdate((q) => ({
                ...q,
                answerSpace:
                  mode === "none"
                    ? { ...q.answerSpace, enabled: false }
                    : mode === "blank"
                    ? { ...q.answerSpace, enabled: true, style: "blank" }
                    : {
                        ...q.answerSpace,
                        enabled: true,
                        style: "ruled",
                        lineCount: q.answerSpace.lineCount ?? (isLong ? 8 : 3),
                      },
              }));
            }}
            className="w-full px-2 py-1 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-[11px] text-surface-700 dark:text-surface-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
          >
            <option value="none">None (Standard Exam)</option>
            <option value="blank">Blank Space</option>
            <option value="ruled">Ruled Lines</option>
          </select>
        </div>

        {question.answerSpace.enabled && (
          <div className="space-y-1">
            <label
              htmlFor={`qpm-ans-lines-${question.id}`}
              className="block text-[11px] text-surface-500 dark:text-surface-400"
            >
              {question.answerSpace.style === "blank"
                ? "Space Height (mm)"
                : "Line Count"}
            </label>
            <input
              id={`qpm-ans-lines-${question.id}`}
              type="number"
              min={1}
              max={question.answerSpace.style === "blank" ? 200 : 40}
              value={
                question.answerSpace.style === "blank"
                  ? question.answerSpace.heightMm
                  : question.answerSpace.lineCount ?? 3
              }
              onChange={(e) => {
                const n = Math.max(1, Math.floor(Number(e.target.value) || 1));
                onUpdate((q) => ({
                  ...q,
                  answerSpace:
                    q.answerSpace.style === "blank"
                      ? { ...q.answerSpace, heightMm: n }
                      : { ...q.answerSpace, lineCount: n },
                }));
              }}
              className="w-full px-2 py-1 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>
        )}
      </div>
    </div>
  );
};
