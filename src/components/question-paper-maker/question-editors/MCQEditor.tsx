"use client";

import React from "react";
import { Plus, Trash2 } from "lucide-react";
import {
  createStableId,
  type McqOptionLayout,
  type McqQuestion,
} from "@/lib/question-paper-maker";
import { LocalizedTextInput } from "../inputs/LocalizedTextInput";

export interface MCQEditorProps {
  question: McqQuestion;
  onUpdate: (
    updater: (q: McqQuestion) => McqQuestion,
    transactionId?: string
  ) => void;
}

export const MCQEditor: React.FC<MCQEditorProps> = ({ question, onUpdate }) => {
  const selectedCorrectId = question.answerKey?.correctOptionIds?.[0] ?? null;

  const handleAddOption = () => {
    if (question.options.length >= 8) return;
    onUpdate((q) => ({
      ...q,
      options: [
        ...q.options,
        { id: createStableId("opt"), content: { text: "" } },
      ],
    }));
  };

  const handleDeleteOption = (optId: string) => {
    if (question.options.length <= 2) return;
    onUpdate((q) => {
      const nextOptions = q.options.filter((o) => o.id !== optId);
      const nextCorrectIds = (q.answerKey?.correctOptionIds ?? []).filter(
        (id) => id !== optId
      );
      return {
        ...q,
        options: nextOptions,
        answerKey:
          nextCorrectIds.length > 0
            ? { ...q.answerKey!, correctOptionIds: nextCorrectIds }
            : null,
      };
    });
  };

  const handleToggleCorrect = (optId: string) => {
    onUpdate((q) => {
      const isCurrentlySelected = q.answerKey?.correctOptionIds?.[0] === optId;
      if (isCurrentlySelected) {
        return { ...q, answerKey: null };
      }
      const opt = q.options.find((o) => o.id === optId);
      return {
        ...q,
        answerKey: {
          summaryText: opt?.content.text ?? "",
          correctOptionIds: [optId],
        },
      };
    });
  };

  return (
    <div className="space-y-2.5">
      <div className="space-y-1">
        <label
          htmlFor={`qpm-prompt-${question.id}`}
          className="block text-[11px] font-medium text-surface-600 dark:text-surface-400"
        >
          Question Prompt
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
          placeholder="Enter multiple choice question..."
          className="w-full px-2.5 py-1.5 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500 resize-y"
        />
      </div>

      {/* Options */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium text-surface-600 dark:text-surface-400">
            Options ({question.options.length}/8) — Click letter to mark correct
          </span>
          <button
            type="button"
            onClick={handleAddOption}
            disabled={question.options.length >= 8}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium text-brand-700 dark:text-brand-400 hover:bg-brand-50 dark:hover:bg-brand-950/40 disabled:opacity-40 disabled:pointer-events-none"
          >
            <Plus className="w-3 h-3" />
            Add Option
          </button>
        </div>

        <div className="space-y-1.5">
          {question.options.map((opt, idx) => {
            const isCorrect = selectedCorrectId === opt.id;
            const letter = String.fromCharCode(65 + idx);
            return (
              <div key={opt.id} className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleToggleCorrect(opt.id)}
                  title={
                    isCorrect
                      ? "Marked as correct answer (click to clear)"
                      : "Mark as correct answer (optional)"
                  }
                  aria-pressed={isCorrect}
                  className={`w-6 h-6 rounded-md text-[11px] font-semibold shrink-0 border transition-colors ${
                    isCorrect
                      ? "bg-emerald-600 text-white border-emerald-600"
                      : "bg-surface-100 dark:bg-surface-800 text-surface-600 dark:text-surface-300 border-surface-300 dark:border-surface-700 hover:border-emerald-400"
                  }`}
                >
                  {letter}
                </button>
                <div className="flex-1 min-w-0">
                  <LocalizedTextInput
                    ariaLabel={`Option ${letter}`}
                    value={opt.content.text}
                    onChangeText={(text) => {
                      onUpdate(
                        (q) => ({
                          ...q,
                          options: q.options.map((o) =>
                            o.id === opt.id
                              ? { ...o, content: { ...o.content, text } }
                              : o
                          ),
                        }),
                        `q-opt-${opt.id}`
                      );
                    }}
                    placeholder={`Option ${letter}...`}
                    className="w-full px-2 py-1 rounded-md border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteOption(opt.id)}
                  disabled={question.options.length <= 2}
                  aria-label={`Delete option ${letter}`}
                  title={
                    question.options.length <= 2
                      ? "Minimum 2 options required"
                      : "Delete option"
                  }
                  className="p-1 rounded text-surface-400 hover:text-red-600 disabled:opacity-30 disabled:pointer-events-none"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Question-level option layout override */}
      <div className="flex items-center justify-between gap-2 pt-1">
        <label
          htmlFor={`qpm-mcq-layout-${question.id}`}
          className="text-[11px] text-surface-500 dark:text-surface-400"
        >
          Option Layout
        </label>
        <select
          id={`qpm-mcq-layout-${question.id}`}
          value={question.optionLayout ?? "auto"}
          onChange={(e) => {
            const optionLayout = e.target.value as McqOptionLayout;
            onUpdate((q) => ({ ...q, optionLayout }));
          }}
          className="px-2 py-1 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-[11px] text-surface-700 dark:text-surface-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
        >
          <option value="auto">Automatic (Section Default)</option>
          <option value="horizontal">Horizontal</option>
          <option value="two-column">Two Columns</option>
          <option value="vertical">Vertical</option>
        </select>
      </div>
    </div>
  );
};
