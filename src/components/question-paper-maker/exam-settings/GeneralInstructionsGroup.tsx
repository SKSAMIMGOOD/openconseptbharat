"use client";

import React from "react";
import type { ExaminationInfo } from "@/lib/question-paper-maker";
import { LocalizedTextInput } from "../inputs/LocalizedTextInput";

export interface GeneralInstructionsGroupProps {
  instructions: string[];
  visible: boolean;
  onUpdateExam: (patch: Partial<ExaminationInfo>, transactionId?: string) => void;
}

export const GeneralInstructionsGroup: React.FC<GeneralInstructionsGroupProps> = ({
  instructions,
  visible,
  onUpdateExam,
}) => {
  const textValue = instructions.join("\n");

  const handleTextChange = (raw: string) => {
    // Preserve exact line breaks and Unicode characters
    const lines = raw.length === 0 ? [] : raw.split("\n");
    onUpdateExam({ generalInstructions: lines }, "general-instructions");
  };

  return (
    <fieldset className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <legend className="text-xs font-semibold uppercase tracking-wider text-surface-500 dark:text-surface-400">
          General Instructions
        </legend>

        <label className="flex items-center gap-1.5 text-[11px] text-surface-600 dark:text-surface-300 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={visible}
            onChange={(e) =>
              onUpdateExam({ showGeneralInstructions: e.target.checked })
            }
            className="rounded border-surface-300 text-brand-600 focus:ring-brand-500"
          />
          <span>Show on paper</span>
        </label>
      </div>

      <LocalizedTextInput
        id="qpm-general-instructions"
        multiline
        rows={4}
        value={textValue}
        onChangeText={handleTextChange}
        placeholder="Enter one instruction per line..."
        className="w-full px-2.5 py-2 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 leading-relaxed focus:outline-none focus:ring-2 focus:ring-brand-500 resize-y"
      />
    </fieldset>
  );
};
