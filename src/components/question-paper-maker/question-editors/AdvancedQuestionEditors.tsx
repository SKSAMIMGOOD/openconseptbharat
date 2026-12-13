"use client";

import React from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import {
  createStableId,
  type EmbeddedAssetMetadata,
  type McqOptionLayout,
  type QuestionRecord,
} from "@/lib/question-paper-maker";
import { LocalizedTextInput } from "../inputs/LocalizedTextInput";
import { RichContentToolbar } from "./RichContentToolbar";
import { ImageAttachmentEditor } from "./ImageAttachmentEditor";
import { SubQuestionsEditor } from "./SubQuestionsEditor";
import { OrAlternativeEditor } from "./OrAlternativeEditor";

export interface AdvancedEditorProps {
  question: QuestionRecord;
  assets: Record<string, EmbeddedAssetMetadata>;
  onUploadAsset?: (
    file: File
  ) => Promise<{ ok: boolean; metadata?: EmbeddedAssetMetadata; error?: string }>;
  getAssetObjectUrl?: (assetId: string) => string | undefined;
  onUpdate: (
    updater: (q: QuestionRecord) => QuestionRecord,
    transactionId?: string
  ) => void;
}

export const AdvancedQuestionEditor: React.FC<AdvancedEditorProps> = ({
  question,
  assets,
  onUploadAsset,
  getAssetObjectUrl,
  onUpdate,
}) => {
  const promptField = (placeholder: string) => (
    <div className="space-y-1">
      <RichContentToolbar
        content={question.prompt}
        onChangeContent={(nextPrompt) =>
          onUpdate((q) => ({ ...q, prompt: nextPrompt }))
        }
        onInsertText={(snippet) =>
          onUpdate((q) => ({
            ...q,
            prompt: { ...q.prompt, text: `${q.prompt.text}${snippet}` },
          }))
        }
      />
      <LocalizedTextInput
        multiline
        rows={2}
        value={question.prompt.text}
        onChangeText={(val) =>
          onUpdate(
            (q) => ({ ...q, prompt: { ...q.prompt, text: val } }),
            `prompt-${question.id}`
          )
        }
        placeholder={placeholder}
        className="w-full px-2.5 py-1.5 rounded-md border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
      />
    </div>
  );

  // 1. Multiple Correct Answers
  if (question.type === "multiple-correct") {
    const selectedIds = new Set(question.answerKey?.correctOptionIds ?? []);
    return (
      <div className="space-y-2.5">
        {promptField("Enter question prompt (select multiple correct options)...")}

        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-surface-600 dark:text-surface-400">
            Options (check all correct)
          </span>
          <select
            aria-label="Option layout"
            value={question.optionLayout ?? "auto"}
            onChange={(e) =>
              onUpdate((q) =>
                q.type === "multiple-correct"
                  ? { ...q, optionLayout: e.target.value as McqOptionLayout }
                  : q
              )
            }
            className="h-6 px-1.5 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-[11px]"
          >
            <option value="auto">Auto layout</option>
            <option value="horizontal">Horizontal</option>
            <option value="two-column">Two columns</option>
            <option value="vertical">Vertical</option>
          </select>
        </div>

        <div className="space-y-1.5">
          {question.options.map((opt, idx) => {
            const isChecked = selectedIds.has(opt.id);
            return (
              <div key={opt.id} className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={isChecked}
                  aria-label={`Mark option ${idx + 1} as correct`}
                  onChange={(e) =>
                    onUpdate((q) => {
                      if (q.type !== "multiple-correct") return q;
                      const cur = new Set(q.answerKey?.correctOptionIds ?? []);
                      if (e.target.checked) cur.add(opt.id);
                      else cur.delete(opt.id);
                      return {
                        ...q,
                        answerKey: {
                          summaryText: q.answerKey?.summaryText ?? "",
                          ...q.answerKey,
                          correctOptionIds: Array.from(cur),
                        },
                      };
                    })
                  }
                  className="rounded border-surface-300 text-brand-600"
                />
                <span className="text-[11px] font-semibold text-surface-500 w-5">
                  ({String.fromCharCode(97 + idx)})
                </span>
                <LocalizedTextInput
                  value={opt.content.text}
                  onChangeText={(val) =>
                    onUpdate(
                      (q) =>
                        q.type === "multiple-correct"
                          ? {
                              ...q,
                              options: q.options.map((o) =>
                                o.id === opt.id
                                  ? { ...o, content: { ...o.content, text: val } }
                                  : o
                              ),
                            }
                          : q,
                      `mc-opt-${opt.id}`
                    )
                  }
                  placeholder={`Option ${idx + 1}`}
                  className="flex-1 h-7 px-2 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs"
                />
                {question.options.length > 2 && (
                  <button
                    type="button"
                    aria-label="Delete option"
                    onClick={() =>
                      onUpdate((q) => {
                        if (q.type !== "multiple-correct") return q;
                        const nextOpts = q.options.filter((o) => o.id !== opt.id);
                        const nextCorrect = (q.answerKey?.correctOptionIds ?? []).filter(
                          (id) => id !== opt.id
                        );
                        return {
                          ...q,
                          options: nextOpts,
                          answerKey: q.answerKey
                            ? { ...q.answerKey, correctOptionIds: nextCorrect }
                            : null,
                        };
                      })
                    }
                    className="p-1 text-surface-400 hover:text-red-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
          {question.options.length < 8 && (
            <button
              type="button"
              onClick={() =>
                onUpdate((q) =>
                  q.type === "multiple-correct"
                    ? {
                        ...q,
                        options: [
                          ...q.options,
                          { id: createStableId("opt"), content: { text: "" } },
                        ],
                      }
                    : q
                )
              }
              className="inline-flex items-center gap-1 text-[11px] font-medium text-brand-600 hover:text-brand-700"
            >
              <Plus className="w-3 h-3" /> Add Option
            </button>
          )}
        </div>
      </div>
    );
  }

  // 2. Assertion and Reason
  if (question.type === "assertion-reason") {
    const selectedId = question.answerKey?.correctOptionIds?.[0] ?? "";
    return (
      <div className="space-y-2">
        <div className="space-y-1">
          <label className="block text-[11px] font-semibold text-surface-700 dark:text-surface-300">
            Assertion (A)
          </label>
          <LocalizedTextInput
            multiline
            rows={2}
            value={question.assertion.text}
            onChangeText={(val) =>
              onUpdate(
                (q) =>
                  q.type === "assertion-reason"
                    ? { ...q, assertion: { ...q.assertion, text: val } }
                    : q,
                `ar-a-${question.id}`
              )
            }
            placeholder="Enter Assertion statement..."
            className="w-full px-2.5 py-1.5 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs"
          />
        </div>

        <div className="space-y-1">
          <label className="block text-[11px] font-semibold text-surface-700 dark:text-surface-300">
            Reason (R)
          </label>
          <LocalizedTextInput
            multiline
            rows={2}
            value={question.reason.text}
            onChangeText={(val) =>
              onUpdate(
                (q) =>
                  q.type === "assertion-reason"
                    ? { ...q, reason: { ...q.reason, text: val } }
                    : q,
                `ar-r-${question.id}`
              )
            }
            placeholder="Enter Reason statement..."
            className="w-full px-2.5 py-1.5 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs"
          />
        </div>

        <div className="space-y-1">
          <span className="block text-[11px] font-medium text-surface-600 dark:text-surface-400">
            Answer Options (editable)
          </span>
          {question.options.map((opt, idx) => (
            <div key={opt.id} className="flex items-center gap-1.5">
              <input
                type="radio"
                name={`ar-key-${question.id}`}
                checked={selectedId === opt.id}
                onChange={() =>
                  onUpdate((q) => ({
                    ...q,
                    answerKey: {
                      summaryText: opt.content.text,
                      correctOptionIds: [opt.id],
                    },
                  }))
                }
              />
              <span className="text-[11px] font-semibold text-surface-500 w-5">
                ({String.fromCharCode(97 + idx)})
              </span>
              <LocalizedTextInput
                value={opt.content.text}
                onChangeText={(val) =>
                  onUpdate(
                    (q) =>
                      q.type === "assertion-reason"
                        ? {
                            ...q,
                            options: q.options.map((o) =>
                              o.id === opt.id
                                ? { ...o, content: { ...o.content, text: val } }
                                : o
                            ),
                          }
                        : q,
                    `ar-opt-${opt.id}`
                  )
                }
                className="flex-1 h-7 px-2 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs"
              />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 3. Comprehension
  if (question.type === "comprehension") {
    return (
      <div className="space-y-2.5">
        <LocalizedTextInput
          value={question.passageTitle ?? ""}
          onChangeText={(val) =>
            onUpdate(
              (q) => (q.type === "comprehension" ? { ...q, passageTitle: val } : q),
              `comp-title-${question.id}`
            )
          }
          placeholder="Optional passage title..."
          className="w-full h-7 px-2.5 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs font-medium"
        />
        <LocalizedTextInput
          multiline
          rows={4}
          value={question.passage.text}
          onChangeText={(val) =>
            onUpdate(
              (q) =>
                q.type === "comprehension"
                  ? { ...q, passage: { ...q.passage, text: val } }
                  : q,
              `comp-pass-${question.id}`
            )
          }
          placeholder="Enter reading passage..."
          className="w-full px-2.5 py-1.5 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs"
        />
        <LocalizedTextInput
          value={question.sourceAttribution ?? ""}
          onChangeText={(val) =>
            onUpdate(
              (q) =>
                q.type === "comprehension" ? { ...q, sourceAttribution: val } : q,
              `comp-src-${question.id}`
            )
          }
          placeholder="Optional source / attribution..."
          className="w-full h-7 px-2.5 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs"
        />
        <SubQuestionsEditor
          subQuestions={question.subQuestions}
          scoringMode={question.subQuestionScoringMode}
          onChangeScoringMode={(mode) =>
            onUpdate((q) => ({ ...q, subQuestionScoringMode: mode }))
          }
          onChange={(next) =>
            onUpdate((q) => ({ ...q, subQuestions: next }))
          }
        />
      </div>
    );
  }

  // 4. Numerical Problems
  if (question.type === "numerical") {
    return (
      <div className="space-y-2">
        {promptField("Enter numerical / scientific problem...")}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <LocalizedTextInput
            value={question.givenValues ?? ""}
            onChangeText={(val) =>
              onUpdate(
                (q) => (q.type === "numerical" ? { ...q, givenValues: val } : q),
                `num-given-${question.id}`
              )
            }
            placeholder="Optional given values (e.g. m = 5 kg, a = 2 m/s²)"
            className="h-7 px-2 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs"
          />
          <LocalizedTextInput
            value={question.unit ?? ""}
            onChangeText={(val) =>
              onUpdate(
                (q) => (q.type === "numerical" ? { ...q, unit: val } : q),
                `num-unit-${question.id}`
              )
            }
            placeholder="Optional unit (e.g. N, J, m/s)"
            className="h-7 px-2 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs"
          />
        </div>
        <LocalizedTextInput
          value={question.answerKey?.summaryText ?? ""}
          onChangeText={(val) =>
            onUpdate(
              (q) => ({
                ...q,
                answerKey: val.trim() ? { summaryText: val } : null,
              }),
              `num-ans-${question.id}`
            )
          }
          placeholder="Optional expected numerical answer (for Answer Key)"
          className="w-full h-7 px-2 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs"
        />
        <OrAlternativeEditor
          orAlternative={question.orAlternative}
          onChange={(alt) => onUpdate((q) => ({ ...q, orAlternative: alt }))}
        />
      </div>
    );
  }

  // 5. Image-based Questions
  if (question.type === "image-based") {
    return (
      <div className="space-y-2.5">
        {promptField("Enter question prompt for the image...")}
        <ImageAttachmentEditor
          attachments={question.attachments}
          assets={assets}
          onUploadAsset={onUploadAsset}
          getAssetObjectUrl={getAssetObjectUrl}
          onChange={(next) => onUpdate((q) => ({ ...q, attachments: next }))}
        />
        <SubQuestionsEditor
          subQuestions={question.subQuestions}
          scoringMode={question.subQuestionScoringMode}
          onChangeScoringMode={(mode) =>
            onUpdate((q) => ({ ...q, subQuestionScoringMode: mode }))
          }
          onChange={(next) =>
            onUpdate((q) => ({ ...q, subQuestions: next }))
          }
        />
      </div>
    );
  }

  // 6. Diagram Questions
  if (question.type === "diagram") {
    return (
      <div className="space-y-2.5">
        {promptField("Enter diagram question / labelling instruction...")}
        <ImageAttachmentEditor
          attachments={question.attachments}
          assets={assets}
          onUploadAsset={onUploadAsset}
          getAssetObjectUrl={getAssetObjectUrl}
          onChange={(next) => onUpdate((q) => ({ ...q, attachments: next }))}
          allowLabels
        />
        <label className="flex items-center gap-1.5 text-xs text-surface-700 dark:text-surface-300 cursor-pointer">
          <input
            type="checkbox"
            checked={question.answerSpace.enabled}
            onChange={(e) =>
              onUpdate((q) => ({
                ...q,
                answerSpace: {
                  ...q.answerSpace,
                  enabled: e.target.checked,
                  style: "box",
                },
              }))
            }
          />
          <span>Include diagram drawing space on paper</span>
        </label>
        <SubQuestionsEditor
          subQuestions={question.subQuestions}
          scoringMode={question.subQuestionScoringMode}
          onChangeScoringMode={(mode) =>
            onUpdate((q) => ({ ...q, subQuestionScoringMode: mode }))
          }
          onChange={(next) =>
            onUpdate((q) => ({ ...q, subQuestions: next }))
          }
        />
      </div>
    );
  }

  // 7. Arrange in Order
  if (question.type === "arrange-order") {
    const moveItem = (from: number, to: number) => {
      if (to < 0 || to >= question.items.length) return;
      onUpdate((q) => {
        if (q.type !== "arrange-order") return q;
        const copy = [...q.items];
        const [moved] = copy.splice(from, 1);
        copy.splice(to, 0, moved);
        return { ...q, items: copy };
      });
    };

    return (
      <div className="space-y-2">
        {promptField("Enter ordering prompt (e.g. Arrange in ascending order)...")}
        <div className="space-y-1.5">
          {question.items.map((item, idx) => (
            <div key={item.id} className="flex items-center gap-1.5">
              <span className="text-[11px] font-semibold text-surface-500 w-5">
                {idx + 1}.
              </span>
              <LocalizedTextInput
                value={item.content.text}
                onChangeText={(val) =>
                  onUpdate(
                    (q) =>
                      q.type === "arrange-order"
                        ? {
                            ...q,
                            items: q.items.map((it) =>
                              it.id === item.id
                                ? { ...it, content: { ...it.content, text: val } }
                                : it
                            ),
                          }
                        : q,
                    `ao-item-${item.id}`
                  )
                }
                placeholder={`Item ${idx + 1}`}
                className="flex-1 h-7 px-2 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs"
              />
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => moveItem(idx, idx - 1)}
                className="p-0.5 text-surface-500 disabled:opacity-30"
              >
                <ArrowUp className="w-3 h-3" />
              </button>
              <button
                type="button"
                disabled={idx === question.items.length - 1}
                onClick={() => moveItem(idx, idx + 1)}
                className="p-0.5 text-surface-500 disabled:opacity-30"
              >
                <ArrowDown className="w-3 h-3" />
              </button>
              {question.items.length > 2 && (
                <button
                  type="button"
                  onClick={() =>
                    onUpdate((q) =>
                      q.type === "arrange-order"
                        ? { ...q, items: q.items.filter((it) => it.id !== item.id) }
                        : q
                    )
                  }
                  className="p-0.5 text-surface-400 hover:text-red-600"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              onUpdate((q) =>
                q.type === "arrange-order"
                  ? {
                      ...q,
                      items: [
                        ...q.items,
                        { id: createStableId("item"), content: { text: "" } },
                      ],
                    }
                  : q
              )
            }
            className="inline-flex items-center gap-1 text-[11px] font-medium text-brand-600 hover:text-brand-700"
          >
            <Plus className="w-3 h-3" /> Add Item
          </button>
        </div>
      </div>
    );
  }

  // 8. One Word Answer
  if (question.type === "one-word") {
    return (
      <div className="space-y-2">
        {promptField("Enter one-word answer question...")}
        <LocalizedTextInput
          value={question.answerKey?.summaryText ?? ""}
          onChangeText={(val) =>
            onUpdate(
              (q) => ({
                ...q,
                answerKey: val.trim() ? { summaryText: val } : null,
              }),
              `ow-ans-${question.id}`
            )
          }
          placeholder="Optional expected one-word answer"
          className="w-full h-7 px-2 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs"
        />
        <label className="flex items-center gap-1.5 text-xs text-surface-700 dark:text-surface-300 cursor-pointer">
          <input
            type="checkbox"
            checked={question.answerSpace.enabled}
            onChange={(e) =>
              onUpdate((q) => ({
                ...q,
                answerSpace: {
                  ...q.answerSpace,
                  enabled: e.target.checked,
                  style: "ruled",
                  lineCount: 1,
                },
              }))
            }
          />
          <span>Include short answer blank</span>
        </label>
      </div>
    );
  }

  // 9. Case Study
  if (question.type === "case-study") {
    const tbl = question.supportingTable;
    return (
      <div className="space-y-2.5">
        <LocalizedTextInput
          value={question.caseTitle ?? ""}
          onChangeText={(val) =>
            onUpdate(
              (q) => (q.type === "case-study" ? { ...q, caseTitle: val } : q),
              `cs-title-${question.id}`
            )
          }
          placeholder="Case study title..."
          className="w-full h-7 px-2.5 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs font-medium"
        />
        <LocalizedTextInput
          multiline
          rows={4}
          value={question.caseText.text}
          onChangeText={(val) =>
            onUpdate(
              (q) =>
                q.type === "case-study"
                  ? { ...q, caseText: { ...q.caseText, text: val } }
                  : q,
              `cs-text-${question.id}`
            )
          }
          placeholder="Enter case study scenario / description..."
          className="w-full px-2.5 py-1.5 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs"
        />
        <ImageAttachmentEditor
          attachments={question.attachments}
          assets={assets}
          onUploadAsset={onUploadAsset}
          getAssetObjectUrl={getAssetObjectUrl}
          onChange={(next) => onUpdate((q) => ({ ...q, attachments: next }))}
        />

        {/* Optional lightweight supporting table */}
        {!tbl ? (
          <button
            type="button"
            onClick={() =>
              onUpdate((q) =>
                q.type === "case-study"
                  ? {
                      ...q,
                      supportingTable: {
                        headers: ["Parameter", "Value"],
                        rows: [["", ""]],
                      },
                    }
                  : q
              )
            }
            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-dashed border-surface-300 dark:border-surface-700 text-[11px] font-medium text-surface-600 hover:border-brand-400"
          >
            <Plus className="w-3 h-3" /> Add Supporting Data Table
          </button>
        ) : (
          <div className="rounded border border-surface-200 dark:border-surface-700 p-2 space-y-1.5 bg-white dark:bg-surface-900">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold">Supporting Table</span>
              <button
                type="button"
                onClick={() =>
                  onUpdate((q) =>
                    q.type === "case-study" ? { ...q, supportingTable: undefined } : q
                  )
                }
                className="text-[11px] text-red-600"
              >
                Remove
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1">
              {tbl.headers.map((h, cIdx) => (
                <input
                  key={cIdx}
                  type="text"
                  value={h}
                  onChange={(e) =>
                    onUpdate((q) =>
                      q.type === "case-study" && q.supportingTable
                        ? {
                            ...q,
                            supportingTable: {
                              ...q.supportingTable,
                              headers: q.supportingTable.headers.map((hd, i) =>
                                i === cIdx ? e.target.value : hd
                              ),
                            },
                          }
                        : q
                    )
                  }
                  className="h-6 px-1.5 rounded border border-surface-300 text-[11px] font-semibold"
                />
              ))}
            </div>
            {tbl.rows.map((r, rIdx) => (
              <div key={rIdx} className="grid grid-cols-2 gap-1">
                {tbl.headers.map((_, cIdx) => (
                  <input
                    key={cIdx}
                    type="text"
                    value={r[cIdx] ?? ""}
                    onChange={(e) =>
                      onUpdate((q) =>
                        q.type === "case-study" && q.supportingTable
                          ? {
                              ...q,
                              supportingTable: {
                                ...q.supportingTable,
                                rows: q.supportingTable.rows.map((row, ri) =>
                                  ri === rIdx
                                    ? row.map((cell, ci) =>
                                        ci === cIdx ? e.target.value : cell
                                      )
                                    : row
                                ),
                              },
                            }
                          : q
                      )
                    }
                    className="h-6 px-1.5 rounded border border-surface-300 text-[11px]"
                  />
                ))}
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                onUpdate((q) =>
                  q.type === "case-study" && q.supportingTable
                    ? {
                        ...q,
                        supportingTable: {
                          ...q.supportingTable,
                          rows: [
                            ...q.supportingTable.rows,
                            q.supportingTable.headers.map(() => ""),
                          ],
                        },
                      }
                    : q
                )
              }
              className="text-[11px] text-brand-600 font-medium"
            >
              + Add Row
            </button>
          </div>
        )}

        <SubQuestionsEditor
          subQuestions={question.subQuestions}
          scoringMode={question.subQuestionScoringMode}
          onChangeScoringMode={(mode) =>
            onUpdate((q) => ({ ...q, subQuestionScoringMode: mode }))
          }
          onChange={(next) =>
            onUpdate((q) => ({ ...q, subQuestions: next }))
          }
        />
      </div>
    );
  }

  // 10. Custom Question
  if (question.type === "custom") {
    return (
      <div className="space-y-2.5">
        <LocalizedTextInput
          value={question.customTypeLabel}
          onChangeText={(val) =>
            onUpdate(
              (q) => (q.type === "custom" ? { ...q, customTypeLabel: val } : q),
              `cust-lbl-${question.id}`
            )
          }
          placeholder="Custom label (e.g. Activity / Map Work)"
          className="w-full h-7 px-2.5 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs font-medium"
        />
        {promptField("Enter custom question text...")}
        <ImageAttachmentEditor
          attachments={question.attachments}
          assets={assets}
          onUploadAsset={onUploadAsset}
          getAssetObjectUrl={getAssetObjectUrl}
          onChange={(next) => onUpdate((q) => ({ ...q, attachments: next }))}
        />
        <SubQuestionsEditor
          subQuestions={question.subQuestions}
          scoringMode={question.subQuestionScoringMode}
          onChangeScoringMode={(mode) =>
            onUpdate((q) => ({ ...q, subQuestionScoringMode: mode }))
          }
          onChange={(next) =>
            onUpdate((q) => ({ ...q, subQuestions: next }))
          }
        />
        <OrAlternativeEditor
          orAlternative={question.orAlternative}
          onChange={(alt) => onUpdate((q) => ({ ...q, orAlternative: alt }))}
        />
      </div>
    );
  }

  return null;
};
