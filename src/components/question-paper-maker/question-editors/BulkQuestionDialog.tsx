"use client";

import React, { useMemo, useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/common/Button";

export interface BulkQuestionDialogProps {
  open: boolean;
  sectionLabel: string;
  onConfirm: (lines: string[]) => void;
  onCancel: () => void;
}

export const BulkQuestionDialog: React.FC<BulkQuestionDialogProps> = ({
  open,
  sectionLabel,
  onConfirm,
  onCancel,
}) => {
  const [rawText, setRawText] = useState("");

  const parsedLines = useMemo(() => {
    return rawText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);
  }, [rawText]);

  if (!open) return null;

  const handleConfirm = () => {
    if (parsedLines.length === 0) return;
    onConfirm(parsedLines);
    setRawText("");
  };

  const handleClose = () => {
    setRawText("");
    onCancel();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qpm-bulk-title"
    >
      <div className="w-full max-w-lg rounded-xl bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-700 shadow-float p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2
            id="qpm-bulk-title"
            className="text-sm font-semibold text-surface-900 dark:text-surface-100"
          >
            Bulk Add Questions — {sectionLabel}
          </h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close bulk add dialog"
            className="p-1 rounded text-surface-400 hover:text-surface-600"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-surface-500 dark:text-surface-400">
          Paste one question per line. Empty lines are ignored and existing
          questions are preserved.
        </p>

        <textarea
          rows={7}
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          placeholder="Question 1...&#10;Question 2...&#10;Question 3..."
          className="w-full px-3 py-2 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500 resize-y"
        />

        <div className="flex items-center justify-between gap-2 pt-1">
          <span className="text-xs font-medium text-surface-600 dark:text-surface-300">
            {parsedLines.length} question{parsedLines.length === 1 ? "" : "s"}{" "}
            will be added
          </span>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleClose}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={parsedLines.length === 0}
              onClick={handleConfirm}
            >
              Add {parsedLines.length} Question
              {parsedLines.length === 1 ? "" : "s"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
