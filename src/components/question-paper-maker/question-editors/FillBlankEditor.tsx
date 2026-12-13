"use client";

import React, { useRef } from "react";
import { Plus } from "lucide-react";
import {
  BLANK_TOKEN,
  type FillBlankLength,
  type FillInBlanksQuestion,
} from "@/lib/question-paper-maker";
import { LocalizedTextInput } from "../inputs/LocalizedTextInput";

export interface FillBlankEditorProps {
  question: FillInBlanksQuestion;
  onUpdate: (
    updater: (q: FillInBlanksQuestion) => FillInBlanksQuestion,
    transactionId?: string
  ) => void;
}

export const FillBlankEditor: React.FC<FillBlankEditorProps> = ({
  question,
  onUpdate,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement | HTMLInputElement | null>(null);

  const handleInsertBlank = () => {
    const el = textareaRef.current;
    const current = question.prompt.text;
    if (!el) {
      onUpdate((q) => ({
        ...q,
        prompt: { ...q.prompt, text: `${current} ${BLANK_TOKEN}`.trimStart() },
      }));
      return;
    }

    const start = el.selectionStart ?? current.length;
    const end = el.selectionEnd ?? current.length;
    const nextText =
      current.slice(0, start) + BLANK_TOKEN + current.slice(end);

    onUpdate((q) => ({
      ...q,
      prompt: { ...q.prompt, text: nextText },
    }));

    requestAnimationFrame(() => {
      el.focus();
      const cursor = start + BLANK_TOKEN.length;
      el.setSelectionRange(cursor, cursor);
    });
  };

  return (
    <div className="space-y-2.5">
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={`qpm-prompt-${question.id}`}
            className="text-[11px] font-medium text-surface-600 dark:text-surface-400"
          >
            Question Text (use {BLANK_TOKEN} for blanks)
          </label>
          <button
            type="button"
            onClick={handleInsertBlank}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-brand-50 dark:bg-brand-950/50 text-[11px] font-medium text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800 hover:bg-brand-100 dark:hover:bg-brand-900/50"
          >
            <Plus className="w-3 h-3" />
            Insert Blank
          </button>
        </div>

        <LocalizedTextInput
          externalRef={textareaRef}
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
          placeholder={`e.g. The capital of India is ${BLANK_TOKEN}.`}
          className="w-full px-2.5 py-1.5 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500 resize-y"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div className="space-y-1">
          <label
            htmlFor={`qpm-blank-len-${question.id}`}
            className="block text-[11px] text-surface-500 dark:text-surface-400"
          >
            Blank Length
          </label>
          <select
            id={`qpm-blank-len-${question.id}`}
            value={question.blankLength ?? "medium"}
            onChange={(e) => {
              const blankLength = e.target.value as FillBlankLength;
              onUpdate((q) => ({ ...q, blankLength }));
            }}
            className="w-full px-2 py-1 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-[11px] text-surface-700 dark:text-surface-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
          >
            <option value="short">Short (____)</option>
            <option value="medium">Medium (________)</option>
            <option value="long">Long (____________)</option>
          </select>
        </div>

        <div className="space-y-1">
          <label
            htmlFor={`qpm-fill-answer-${question.id}`}
            className="block text-[11px] text-surface-500 dark:text-surface-400"
          >
            Expected Answer (Optional)
          </label>
          <input
            id={`qpm-fill-answer-${question.id}`}
            type="text"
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
            placeholder="Hidden in student paper..."
            className="w-full px-2 py-1 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
      </div>
    </div>
  );
};
