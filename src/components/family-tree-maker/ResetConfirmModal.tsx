"use client";

import React from "react";
import { AlertTriangle, X } from "lucide-react";
import { Button } from "@/components/common/Button";

interface ResetConfirmModalProps {
  isOpen: boolean;
  memberCount: number;
  onCancel: () => void;
  onConfirmReset: () => void;
}

export const ResetConfirmModal: React.FC<ResetConfirmModalProps> = ({
  isOpen,
  memberCount,
  onCancel,
  onConfirmReset,
}) => {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-confirm-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-surface-200 dark:border-surface-800 bg-white dark:bg-surface-900 p-6 shadow-xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-red-100 dark:bg-red-950 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3
                id="reset-confirm-title"
                className="text-base font-bold text-surface-900 dark:text-surface-100"
              >
                Reset Family Tree Project?
              </h3>
              <p className="text-xs text-surface-500 dark:text-surface-400">
                This will clear all {memberCount} member(s) and relationships
                from memory.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close reset confirmation"
            className="p-1 rounded-lg text-surface-400 hover:text-surface-700 dark:hover:text-surface-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="button" variant="danger" onClick={onConfirmReset}>
            Reset Project
          </Button>
        </div>
      </div>
    </div>
  );
};
