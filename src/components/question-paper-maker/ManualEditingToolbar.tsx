"use client";

import React from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Bold,
  Copy,
  Edit3,
  Italic,
  Minus,
  RotateCcw,
  Trash2,
  Type,
  Underline,
} from "lucide-react";
import {
  INSERT_OBJECT_COLORS,
  LAYER_ACTION_COLORS,
  STUDIO_FOCUS_RING,
} from "@/lib/design-studio/action-colors";
import type {
  ManualAnswerLineObject,
  ManualTextBoxObject,
} from "@/lib/question-paper-maker";
import { cn } from "@/lib/utils/cn";

export type PreviewSelectionTarget =
  | {
      kind: "image";
      sectionId: string;
      questionId: string;
      attachmentId: string;
      xMm: number;
      yMm: number;
      widthMm: number;
      heightMm: number;
      zIndex: number;
    }
  | {
      kind: "manual-text";
      scope: "question" | "page";
      sectionId?: string;
      questionId?: string;
      object: ManualTextBoxObject;
    }
  | {
      kind: "manual-answer-line";
      scope: "question" | "page";
      sectionId?: string;
      questionId?: string;
      object: ManualAnswerLineObject;
    }
  | {
      kind: "editable-text";
      fieldKind:
        | "question-prompt"
        | "question-secondary-prompt"
        | "section-title"
        | "section-instructions"
        | "image-caption";
      sectionId: string;
      questionId?: string;
      attachmentId?: string;
      label: string;
      text: string;
    };

export interface ManualEditingToolbarProps {
  insertScope: "question" | "page";
  hasActiveQuestion: boolean;
  selectedTarget: PreviewSelectionTarget | null;
  onChangeInsertScope: (scope: "question" | "page") => void;
  onAddTextBox: () => void;
  onAddAnswerLine: () => void;
  onRequestResetAllManual: () => void;
  onStartDirectTextEdit: (target: PreviewSelectionTarget) => void;
  onUpdateSelectedImage: (patch: {
    xMm?: number;
    yMm?: number;
    widthMm?: number;
    heightMm?: number;
    zIndex?: number;
  }) => void;
  onResetSelectedImage: () => void;
  onUpdateSelectedManualObject: (
    patch: Partial<ManualTextBoxObject> | Partial<ManualAnswerLineObject>
  ) => void;
  onDuplicateSelectedManualObject: () => void;
  onDeleteSelectedManualObject: () => void;
}

export const ManualEditingToolbar: React.FC<ManualEditingToolbarProps> = ({
  insertScope,
  hasActiveQuestion,
  selectedTarget,
  onChangeInsertScope,
  onAddTextBox,
  onAddAnswerLine,
  onRequestResetAllManual,
  onStartDirectTextEdit,
  onUpdateSelectedImage,
  onResetSelectedImage,
  onUpdateSelectedManualObject,
  onDuplicateSelectedManualObject,
  onDeleteSelectedManualObject,
}) => {
  return (
    <div className="border-b border-indigo-200/80 dark:border-indigo-900/60 bg-indigo-50/40 dark:bg-indigo-950/20 px-3 py-1.5 space-y-1.5 text-xs shrink-0">
      {/* Primary Manual Insertion & Reset Bar */}
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onAddTextBox}
            className={cn(
              "inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition-colors",
              INSERT_OBJECT_COLORS.text,
              STUDIO_FOCUS_RING
            )}
          >
            <Type className="w-3.5 h-3.5" />
            <span>Add Text</span>
          </button>

          <button
            type="button"
            onClick={onAddAnswerLine}
            className={cn(
              "inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition-colors text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200/80 dark:text-amber-300 dark:bg-amber-950/50 dark:border-amber-800/70",
              STUDIO_FOCUS_RING
            )}
          >
            <Minus className="w-3.5 h-3.5" />
            <span>Answer Line</span>
          </button>

          <div className="inline-flex items-center gap-1 text-[11px] text-surface-600 dark:text-surface-300 ml-1">
            <span>Attach to:</span>
            <select
              aria-label="Object anchor scope"
              value={insertScope}
              onChange={(e) =>
                onChangeInsertScope(e.target.value as "question" | "page")
              }
              className="px-1.5 py-0.5 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-[11px]"
            >
              <option value="question" disabled={!hasActiveQuestion}>
                Selected Question
              </option>
              <option value="page">Current Page</option>
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={onRequestResetAllManual}
          className={cn(
            "inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200/80 dark:text-rose-300 dark:bg-rose-950/40 dark:border-rose-800/60",
            STUDIO_FOCUS_RING
          )}
        >
          <RotateCcw className="w-3 h-3" />
          <span>Reset All</span>
        </button>
      </div>

      {/* Contextual Selected Object Properties Bar */}
      {selectedTarget && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-indigo-200/60 dark:border-indigo-900/50">
          {selectedTarget.kind === "editable-text" && (
            <>
              <span className="text-[11px] font-medium text-indigo-800 dark:text-indigo-300">
                Selected: {selectedTarget.label}
              </span>
              <button
                type="button"
                onClick={() => onStartDirectTextEdit(selectedTarget)}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-medium"
              >
                <Edit3 className="w-3 h-3" />
                <span>Edit Text</span>
              </button>
            </>
          )}

          {selectedTarget.kind === "image" && (
            <>
              <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 mr-1">
                Image
              </span>
              <label className="inline-flex items-center gap-1 text-[10px]">
                X:
                <input
                  type="number"
                  step={1}
                  value={Math.round(selectedTarget.xMm * 10) / 10}
                  onChange={(e) =>
                    onUpdateSelectedImage({ xMm: Number(e.target.value) })
                  }
                  className="w-12 px-1 py-0.5 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-[11px]"
                />
              </label>
              <label className="inline-flex items-center gap-1 text-[10px]">
                Y:
                <input
                  type="number"
                  step={1}
                  value={Math.round(selectedTarget.yMm * 10) / 10}
                  onChange={(e) =>
                    onUpdateSelectedImage({ yMm: Number(e.target.value) })
                  }
                  className="w-12 px-1 py-0.5 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-[11px]"
                />
              </label>
              <label className="inline-flex items-center gap-1 text-[10px]">
                W:
                <input
                  type="number"
                  min={10}
                  step={1}
                  value={Math.round(selectedTarget.widthMm * 10) / 10}
                  onChange={(e) =>
                    onUpdateSelectedImage({ widthMm: Number(e.target.value) })
                  }
                  className="w-12 px-1 py-0.5 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-[11px]"
                />
              </label>
              <button
                type="button"
                onClick={() =>
                  onUpdateSelectedImage({ zIndex: selectedTarget.zIndex + 1 })
                }
                title="Bring forward"
                className="p-1 rounded hover:bg-surface-200 dark:hover:bg-surface-700"
              >
                <ArrowUp className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateSelectedImage({
                    zIndex: Math.max(0, selectedTarget.zIndex - 1),
                  })
                }
                title="Send backward"
                className="p-1 rounded hover:bg-surface-200 dark:hover:bg-surface-700"
              >
                <ArrowDown className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={onResetSelectedImage}
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            </>
          )}

          {selectedTarget.kind === "manual-text" && (
            <>
              <button
                type="button"
                onClick={() => onStartDirectTextEdit(selectedTarget)}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-medium"
              >
                <Edit3 className="w-3 h-3" />
                <span>Edit</span>
              </button>
              <input
                type="number"
                aria-label="Font size pt"
                min={7}
                max={36}
                value={selectedTarget.object.fontSizePt ?? 11}
                onChange={(e) =>
                  onUpdateSelectedManualObject({
                    fontSizePt: Number(e.target.value),
                  })
                }
                className="w-11 px-1 py-0.5 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-[11px]"
              />
              <button
                type="button"
                onClick={() =>
                  onUpdateSelectedManualObject({
                    bold: !selectedTarget.object.bold,
                  })
                }
                aria-label="Bold"
                className={cn(
                  "p-1 rounded",
                  selectedTarget.object.bold
                    ? "bg-indigo-600 text-white"
                    : "hover:bg-surface-200 dark:hover:bg-surface-700"
                )}
              >
                <Bold className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateSelectedManualObject({
                    italic: !selectedTarget.object.italic,
                  })
                }
                aria-label="Italic"
                className={cn(
                  "p-1 rounded",
                  selectedTarget.object.italic
                    ? "bg-indigo-600 text-white"
                    : "hover:bg-surface-200 dark:hover:bg-surface-700"
                )}
              >
                <Italic className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateSelectedManualObject({
                    underline: !selectedTarget.object.underline,
                  })
                }
                aria-label="Underline"
                className={cn(
                  "p-1 rounded",
                  selectedTarget.object.underline
                    ? "bg-indigo-600 text-white"
                    : "hover:bg-surface-200 dark:hover:bg-surface-700"
                )}
              >
                <Underline className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => onUpdateSelectedManualObject({ align: "left" })}
                aria-label="Align left"
                className="p-1 rounded hover:bg-surface-200 dark:hover:bg-surface-700"
              >
                <AlignLeft className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateSelectedManualObject({ align: "center" })
                }
                aria-label="Align center"
                className="p-1 rounded hover:bg-surface-200 dark:hover:bg-surface-700"
              >
                <AlignCenter className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => onUpdateSelectedManualObject({ align: "right" })}
                aria-label="Align right"
                className="p-1 rounded hover:bg-surface-200 dark:hover:bg-surface-700"
              >
                <AlignRight className="w-3 h-3" />
              </button>
              <input
                type="color"
                aria-label="Text color"
                value={selectedTarget.object.color ?? "#000000"}
                onChange={(e) =>
                  onUpdateSelectedManualObject({ color: e.target.value })
                }
                className="w-5 h-5 rounded border border-surface-300 cursor-pointer"
              />
              <button
                type="button"
                onClick={onDuplicateSelectedManualObject}
                title="Duplicate"
                className={cn("p-1 rounded", LAYER_ACTION_COLORS.duplicate)}
              >
                <Copy className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={onDeleteSelectedManualObject}
                title="Delete"
                className={cn("p-1 rounded", LAYER_ACTION_COLORS.delete)}
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </>
          )}

          {selectedTarget.kind === "manual-answer-line" && (
            <>
              <select
                aria-label="Line style"
                value={selectedTarget.object.lineStyle}
                onChange={(e) =>
                  onUpdateSelectedManualObject({
                    lineStyle: e.target
                      .value as ManualAnswerLineObject["lineStyle"],
                  })
                }
                className="px-1.5 py-0.5 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-[11px]"
              >
                <option value="solid">Solid</option>
                <option value="dotted">Dotted</option>
                <option value="dashed">Dashed</option>
                <option value="blank-box">Blank Box</option>
              </select>
              <label className="inline-flex items-center gap-1 text-[10px]">
                Lines:
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={selectedTarget.object.lineCount}
                  onChange={(e) => {
                    const count = Math.max(1, Number(e.target.value));
                    onUpdateSelectedManualObject({
                      lineCount: count,
                      heightMm:
                        count * selectedTarget.object.lineSpacingMm + 2,
                    });
                  }}
                  className="w-11 px-1 py-0.5 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-[11px]"
                />
              </label>
              <label className="inline-flex items-center gap-1 text-[10px]">
                Gap:
                <input
                  type="number"
                  min={4}
                  max={16}
                  step={0.5}
                  value={selectedTarget.object.lineSpacingMm}
                  onChange={(e) => {
                    const sp = Math.max(4, Number(e.target.value));
                    onUpdateSelectedManualObject({
                      lineSpacingMm: sp,
                      heightMm: selectedTarget.object.lineCount * sp + 2,
                    });
                  }}
                  className="w-11 px-1 py-0.5 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-[11px]"
                />
              </label>
              <button
                type="button"
                onClick={onDuplicateSelectedManualObject}
                title="Duplicate"
                className={cn("p-1 rounded", LAYER_ACTION_COLORS.duplicate)}
              >
                <Copy className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={onDeleteSelectedManualObject}
                title="Delete"
                className={cn("p-1 rounded", LAYER_ACTION_COLORS.delete)}
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
};
