"use client";

import React from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import {
  createStableId,
  resolveMatchColumnItems,
  type MatchColumnsQuestion,
  type QuestionOption,
} from "@/lib/question-paper-maker";
import { LocalizedTextInput } from "../inputs/LocalizedTextInput";

export interface MatchColumnsEditorProps {
  question: MatchColumnsQuestion;
  onUpdate: (
    updater: (q: MatchColumnsQuestion) => MatchColumnsQuestion,
    transactionId?: string
  ) => void;
}

function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return [...list];
  const copy = [...list];
  const [moved] = copy.splice(from, 1);
  copy.splice(to, 0, moved);
  return copy;
}

export const MatchColumnsEditor: React.FC<MatchColumnsEditorProps> = ({
  question,
  onUpdate,
}) => {
  const { leftItems, rightItems, correctMatches } =
    resolveMatchColumnItems(question);

  const commitColumns = (
    nextLeft: QuestionOption[],
    nextRight: QuestionOption[],
    nextMatches: Record<string, string>,
    transactionId?: string
  ) => {
    onUpdate(
      (q) => ({
        ...q,
        leftItems: nextLeft,
        rightItems: nextRight,
        correctMatches: nextMatches,
      }),
      transactionId
    );
  };

  const handleAddRow = () => {
    const nextLeft = [
      ...leftItems,
      { id: createStableId("ml"), content: { text: "" } },
    ];
    const nextRight = [
      ...rightItems,
      { id: createStableId("mr"), content: { text: "" } },
    ];
    commitColumns(nextLeft, nextRight, correctMatches);
  };

  return (
    <div className="space-y-2.5">
      <div className="space-y-1">
        <label
          htmlFor={`qpm-prompt-${question.id}`}
          className="block text-[11px] font-medium text-surface-600 dark:text-surface-400"
        >
          Question / Lead-in Prompt
        </label>
        <LocalizedTextInput
          id={`qpm-prompt-${question.id}`}
          value={question.prompt.text}
          onChangeText={(text) => {
            onUpdate(
              (q) => ({ ...q, prompt: { ...q.prompt, text } }),
              `q-prompt-${question.id}`
            );
          }}
          placeholder="e.g. Match the items in Column A with Column B:"
          className="w-full px-2.5 py-1.5 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
      </div>

      {/* Column Headings */}
      <div className="grid grid-cols-2 gap-2">
        <LocalizedTextInput
          ariaLabel="Left column heading"
          value={question.leftColumnTitle}
          onChangeText={(leftColumnTitle) => {
            onUpdate(
              (q) => ({ ...q, leftColumnTitle }),
              `q-mhead-l-${question.id}`
            );
          }}
          placeholder="Column A"
          className="w-full px-2 py-1 rounded border border-surface-300 dark:border-surface-700 bg-surface-50 dark:bg-surface-800 text-xs font-semibold text-surface-800 dark:text-surface-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
        <LocalizedTextInput
          ariaLabel="Right column heading"
          value={question.rightColumnTitle}
          onChangeText={(rightColumnTitle) => {
            onUpdate(
              (q) => ({ ...q, rightColumnTitle }),
              `q-mhead-r-${question.id}`
            );
          }}
          placeholder="Column B"
          className="w-full px-2 py-1 rounded border border-surface-300 dark:border-surface-700 bg-surface-50 dark:bg-surface-800 text-xs font-semibold text-surface-800 dark:text-surface-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
      </div>

      {/* Independent Left & Right Column Items */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {/* Left Column */}
        <div className="space-y-1.5">
          {leftItems.map((item, idx) => (
            <div key={item.id} className="space-y-1 p-1.5 rounded border border-surface-200 dark:border-surface-800 bg-surface-50/50 dark:bg-surface-900/40">
              <div className="flex items-center gap-1">
                <span className="text-[10px] font-semibold text-surface-500 w-4 shrink-0">
                  {idx + 1}.
                </span>
                <input
                  type="text"
                  aria-label={`Left item ${idx + 1}`}
                  value={item.content.text}
                  onChange={(e) => {
                    const text = e.target.value;
                    commitColumns(
                      leftItems.map((li) =>
                        li.id === item.id ? { ...li, content: { text } } : li
                      ),
                      rightItems,
                      correctMatches,
                      `q-ml-${item.id}`
                    );
                  }}
                  placeholder={`Item ${idx + 1}...`}
                  className="flex-1 min-w-0 px-1.5 py-1 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() =>
                    commitColumns(
                      moveItem(leftItems, idx, idx - 1),
                      rightItems,
                      correctMatches
                    )
                  }
                  aria-label={`Move left item ${idx + 1} up`}
                  className="p-0.5 text-surface-400 hover:text-surface-700 disabled:opacity-30"
                >
                  <ArrowUp className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  disabled={idx === leftItems.length - 1}
                  onClick={() =>
                    commitColumns(
                      moveItem(leftItems, idx, idx + 1),
                      rightItems,
                      correctMatches
                    )
                  }
                  aria-label={`Move left item ${idx + 1} down`}
                  className="p-0.5 text-surface-400 hover:text-surface-700 disabled:opacity-30"
                >
                  <ArrowDown className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  disabled={leftItems.length <= 2}
                  onClick={() => {
                    const nextMatches = { ...correctMatches };
                    delete nextMatches[item.id];
                    commitColumns(
                      leftItems.filter((li) => li.id !== item.id),
                      rightItems,
                      nextMatches
                    );
                  }}
                  aria-label={`Delete left item ${idx + 1}`}
                  className="p-0.5 text-surface-400 hover:text-red-600 disabled:opacity-30"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>

              {/* Expected pairing selector (independent of display order) */}
              <select
                aria-label={`Expected match for left item ${idx + 1}`}
                value={correctMatches[item.id] ?? ""}
                onChange={(e) => {
                  const nextMatches = { ...correctMatches };
                  if (e.target.value) {
                    nextMatches[item.id] = e.target.value;
                  } else {
                    delete nextMatches[item.id];
                  }
                  commitColumns(leftItems, rightItems, nextMatches);
                }}
                className="w-full px-1.5 py-0.5 rounded border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 text-[10px] text-surface-600 dark:text-surface-300"
              >
                <option value="">Expected match (optional)...</option>
                {rightItems.map((r, rIdx) => (
                  <option key={r.id} value={r.id}>
                    ({String.fromCharCode(97 + rIdx)}){" "}
                    {r.content.text || `Right item ${rIdx + 1}`}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>

        {/* Right Column */}
        <div className="space-y-1.5">
          {rightItems.map((item, idx) => (
            <div
              key={item.id}
              className="flex items-center gap-1 p-1.5 rounded border border-surface-200 dark:border-surface-800 bg-surface-50/50 dark:bg-surface-900/40"
            >
              <span className="text-[10px] font-semibold text-surface-500 w-4 shrink-0">
                ({String.fromCharCode(97 + idx)})
              </span>
              <input
                type="text"
                aria-label={`Right item ${idx + 1}`}
                value={item.content.text}
                onChange={(e) => {
                  const text = e.target.value;
                  commitColumns(
                    leftItems,
                    rightItems.map((ri) =>
                      ri.id === item.id ? { ...ri, content: { text } } : ri
                    ),
                    correctMatches,
                    `q-mr-${item.id}`
                  );
                }}
                placeholder={`Match ${String.fromCharCode(97 + idx)}...`}
                className="flex-1 min-w-0 px-1.5 py-1 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
              <button
                type="button"
                disabled={idx === 0}
                onClick={() =>
                  commitColumns(
                    leftItems,
                    moveItem(rightItems, idx, idx - 1),
                    correctMatches
                  )
                }
                aria-label={`Move right item ${idx + 1} up`}
                className="p-0.5 text-surface-400 hover:text-surface-700 disabled:opacity-30"
              >
                <ArrowUp className="w-3 h-3" />
              </button>
              <button
                type="button"
                disabled={idx === rightItems.length - 1}
                onClick={() =>
                  commitColumns(
                    leftItems,
                    moveItem(rightItems, idx, idx + 1),
                    correctMatches
                  )
                }
                aria-label={`Move right item ${idx + 1} down`}
                className="p-0.5 text-surface-400 hover:text-surface-700 disabled:opacity-30"
              >
                <ArrowDown className="w-3 h-3" />
              </button>
              <button
                type="button"
                disabled={rightItems.length <= 2}
                onClick={() => {
                  const nextMatches: Record<string, string> = {};
                  Object.entries(correctMatches).forEach(([lId, rId]) => {
                    if (rId !== item.id) nextMatches[lId] = rId;
                  });
                  commitColumns(
                    leftItems,
                    rightItems.filter((ri) => ri.id !== item.id),
                    nextMatches
                  );
                }}
                aria-label={`Delete right item ${idx + 1}`}
                className="p-0.5 text-surface-400 hover:text-red-600 disabled:opacity-30"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={handleAddRow}
        className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium text-brand-700 dark:text-brand-400 hover:bg-brand-50 dark:hover:bg-brand-950/40"
      >
        <Plus className="w-3 h-3" />
        Add Matching Row
      </button>
    </div>
  );
};
