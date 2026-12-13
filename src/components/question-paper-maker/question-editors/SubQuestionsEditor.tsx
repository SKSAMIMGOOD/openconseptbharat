"use client";

import React from "react";
import { ArrowDown, ArrowUp, Copy, Plus, Trash2 } from "lucide-react";
import {
  createStableId,
  type SubQuestion,
} from "@/lib/question-paper-maker";
import { LocalizedTextInput } from "../inputs/LocalizedTextInput";
import { RegionalNumericInput } from "../inputs/RegionalNumericInput";

export interface SubQuestionsEditorProps {
  subQuestions: SubQuestion[];
  scoringMode?: "child-sum" | "parent-override";
  onChangeScoringMode?: (mode: "child-sum" | "parent-override") => void;
  onChange: (next: SubQuestion[]) => void;
}

export const SubQuestionsEditor: React.FC<SubQuestionsEditorProps> = ({
  subQuestions,
  scoringMode = "child-sum",
  onChangeScoringMode,
  onChange,
}) => {
  const addSubQuestion = () => {
    const label = `(${String.fromCharCode(97 + (subQuestions.length % 26))})`;
    onChange([
      ...subQuestions,
      {
        id: createStableId("subq"),
        label,
        subType: "short-answer",
        prompt: { text: "" },
        marks: 1,
        answerKey: null,
      },
    ]);
  };

  const moveSub = (from: number, to: number) => {
    if (to < 0 || to >= subQuestions.length) return;
    const copy = [...subQuestions];
    const [moved] = copy.splice(from, 1);
    copy.splice(to, 0, moved);
    onChange(copy);
  };

  return (
    <div className="space-y-2 rounded-lg border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 p-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-surface-700 dark:text-surface-300">
          Sub-Questions ({subQuestions.length})
        </span>
        <div className="flex items-center gap-2">
          {subQuestions.length > 0 && onChangeScoringMode && (
            <select
              aria-label="Sub-question scoring mode"
              value={scoringMode}
              onChange={(e) =>
                onChangeScoringMode(
                  e.target.value as "child-sum" | "parent-override"
                )
              }
              className="h-6 px-1.5 rounded border border-surface-300 dark:border-surface-700 bg-surface-50 dark:bg-surface-800 text-[10px]"
            >
              <option value="child-sum">Sum child marks</option>
              <option value="parent-override">Use parent marks</option>
            </select>
          )}
          <button
            type="button"
            onClick={addSubQuestion}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-surface-300 dark:border-surface-700 text-[11px] font-medium text-surface-700 dark:text-surface-200 hover:bg-surface-50"
          >
            <Plus className="w-3 h-3" />
            <span>Add Sub-question</span>
          </button>
        </div>
      </div>

      {subQuestions.map((sq, idx) => (
        <div
          key={sq.id}
          className="rounded border border-surface-200 dark:border-surface-700 p-2 space-y-1.5 bg-surface-50/50 dark:bg-surface-950/30"
        >
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={sq.label}
                onChange={(e) =>
                  onChange(
                    subQuestions.map((s) =>
                      s.id === sq.id ? { ...s, label: e.target.value } : s
                    )
                  )
                }
                aria-label="Sub-question label"
                className="w-12 h-6 px-1.5 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-[11px] font-semibold text-center"
              />
              <select
                value={sq.subType ?? "short-answer"}
                onChange={(e) =>
                  onChange(
                    subQuestions.map((s) =>
                      s.id === sq.id
                        ? {
                            ...s,
                            subType: e.target.value as SubQuestion["subType"],
                            options:
                              e.target.value === "mcq" && (!s.options || s.options.length === 0)
                                ? [
                                    { id: createStableId("opt"), content: { text: "" } },
                                    { id: createStableId("opt"), content: { text: "" } },
                                  ]
                                : s.options,
                          }
                        : s
                    )
                  )
                }
                className="h-6 px-1.5 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-[11px]"
              >
                <option value="short-answer">Short Answer</option>
                <option value="long-answer">Long Answer</option>
                <option value="one-word">One Word</option>
                <option value="mcq">MCQ</option>
              </select>
            </div>

            <div className="flex items-center gap-1">
              <RegionalNumericInput
                value={sq.marks}
                allowDecimal
                min={0}
                onChangeValue={(val) =>
                  onChange(
                    subQuestions.map((s) =>
                      s.id === sq.id ? { ...s, marks: val ?? 0 } : s
                    )
                  )
                }
                ariaLabel="Sub-question marks"
                className="w-14 h-6 px-1.5 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-[11px]"
              />
              <span className="text-[10px] text-surface-500">m</span>

              <button
                type="button"
                disabled={idx === 0}
                onClick={() => moveSub(idx, idx - 1)}
                aria-label="Move sub-question up"
                className="p-0.5 text-surface-500 hover:text-surface-900 disabled:opacity-30"
              >
                <ArrowUp className="w-3 h-3" />
              </button>
              <button
                type="button"
                disabled={idx === subQuestions.length - 1}
                onClick={() => moveSub(idx, idx + 1)}
                aria-label="Move sub-question down"
                className="p-0.5 text-surface-500 hover:text-surface-900 disabled:opacity-30"
              >
                <ArrowDown className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() =>
                  onChange([
                    ...subQuestions,
                    {
                      ...sq,
                      id: createStableId("subq"),
                      label: `(${String.fromCharCode(97 + (subQuestions.length % 26))})`,
                    },
                  ])
                }
                aria-label="Duplicate sub-question"
                className="p-0.5 text-surface-500 hover:text-surface-900"
              >
                <Copy className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() =>
                  onChange(subQuestions.filter((s) => s.id !== sq.id))
                }
                aria-label="Delete sub-question"
                className="p-0.5 text-surface-500 hover:text-red-600"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          </div>

          <LocalizedTextInput
            multiline
            rows={2}
            value={sq.prompt.text}
            onChangeText={(val) =>
              onChange(
                subQuestions.map((s) =>
                  s.id === sq.id ? { ...s, prompt: { ...s.prompt, text: val } } : s
                )
              )
            }
            placeholder="Enter sub-question prompt..."
            className="w-full px-2 py-1 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs"
          />

          {sq.subType === "mcq" && sq.options && (
            <div className="space-y-1 pl-2">
              {sq.options.map((opt, oIdx) => (
                <div key={opt.id} className="flex items-center gap-1">
                  <span className="text-[10px] font-semibold text-surface-500 w-4">
                    ({String.fromCharCode(97 + oIdx)})
                  </span>
                  <input
                    type="text"
                    value={opt.content.text}
                    onChange={(e) =>
                      onChange(
                        subQuestions.map((s) =>
                          s.id === sq.id
                            ? {
                                ...s,
                                options: s.options?.map((o) =>
                                  o.id === opt.id
                                    ? { ...o, content: { ...o.content, text: e.target.value } }
                                    : o
                                ),
                              }
                            : s
                        )
                      )
                    }
                    placeholder={`Option ${oIdx + 1}`}
                    className="flex-1 h-6 px-1.5 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-[11px]"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};
