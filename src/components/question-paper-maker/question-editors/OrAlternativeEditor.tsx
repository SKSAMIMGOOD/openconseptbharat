"use client";

import React from "react";
import { Plus, Trash2 } from "lucide-react";
import type { QuestionAlternative } from "@/lib/question-paper-maker";
import { LocalizedTextInput } from "../inputs/LocalizedTextInput";
import { RegionalNumericInput } from "../inputs/RegionalNumericInput";

export interface OrAlternativeEditorProps {
  orAlternative: QuestionAlternative | null;
  onChange: (next: QuestionAlternative | null) => void;
}

export const OrAlternativeEditor: React.FC<OrAlternativeEditorProps> = ({
  orAlternative,
  onChange,
}) => {
  if (!orAlternative) {
    return (
      <button
        type="button"
        onClick={() =>
          onChange({
            prompt: { text: "" },
            marksOverride: null,
            attachments: [],
            answerKey: null,
          })
        }
        className="inline-flex items-center gap-1 px-2 py-1 rounded border border-dashed border-surface-300 dark:border-surface-700 text-[11px] font-medium text-surface-600 dark:text-surface-300 hover:border-brand-400 hover:text-brand-700"
      >
        <Plus className="w-3 h-3" />
        <span>Add Internal OR Alternative</span>
      </button>
    );
  }

  return (
    <div className="rounded-lg border border-amber-200 dark:border-amber-800/60 bg-amber-50/40 dark:bg-amber-950/20 p-2.5 space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-300">
          OR — Alternative Question
        </span>
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] text-surface-500">Marks:</span>
          <RegionalNumericInput
            value={orAlternative.marksOverride ?? null}
            allowDecimal
            min={0}
            placeholder="Same"
            onChangeValue={(val) =>
              onChange({ ...orAlternative, marksOverride: val })
            }
            ariaLabel="OR alternative marks override"
            className="w-14 h-6 px-1.5 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-[11px]"
          />
          <button
            type="button"
            aria-label="Remove OR alternative"
            onClick={() => onChange(null)}
            className="p-0.5 text-surface-500 hover:text-red-600"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <LocalizedTextInput
        multiline
        rows={2}
        value={orAlternative.prompt.text}
        onChangeText={(val) =>
          onChange({
            ...orAlternative,
            prompt: { ...orAlternative.prompt, text: val },
          })
        }
        placeholder="Enter alternative question text..."
        className="w-full px-2 py-1 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs"
      />
    </div>
  );
};
