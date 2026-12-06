"use client";

import React from "react";
import { RotateCcw, SlidersHorizontal } from "lucide-react";
import type {
  BulkProcessingSettings,
  BulkProcessingSettingsUpdate,
} from "@/types/bulk-card-crop";
import { BulkSettingsForm } from "./BulkSettingsForm";

export interface BulkFileSettingsPanelProps {
  itemId: string;
  fileName: string;
  effectiveSettings: BulkProcessingSettings;
  hasCustomOverride: boolean;
  disabled?: boolean;
  onChangeOverride: (updates: BulkProcessingSettingsUpdate) => void;
  onResetToGlobal: () => void;
}

export const BulkFileSettingsPanel: React.FC<BulkFileSettingsPanelProps> = ({
  itemId,
  fileName,
  effectiveSettings,
  hasCustomOverride,
  disabled = false,
  onChangeOverride,
  onResetToGlobal,
}) => {
  return (
    <div
      aria-label={`Processing settings for ${fileName}`}
      className="rounded-xl border border-brand-200/80 dark:border-brand-800/60 bg-brand-50/25 dark:bg-surface-900/50 p-3.5 sm:p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
          <span className="text-xs font-bold text-surface-900 dark:text-surface-100">
            Per-File Processing Settings
          </span>
          <span
            className={
              hasCustomOverride
                ? "text-[10px] font-bold px-2 py-0.5 rounded-full bg-brand-100 dark:bg-brand-900/60 text-brand-800 dark:text-brand-200 border border-brand-300 dark:border-brand-700"
                : "text-[10px] font-semibold px-2 py-0.5 rounded-full bg-surface-100 dark:bg-surface-800 text-surface-600 dark:text-surface-300 border border-surface-200 dark:border-surface-700"
            }
          >
            {hasCustomOverride ? "Custom Override" : "Inheriting Global"}
          </span>
        </div>

        {hasCustomOverride && (
          <button
            type="button"
            disabled={disabled}
            onClick={onResetToGlobal}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-surface-300 dark:border-surface-600 bg-white dark:bg-surface-800 text-[11px] font-semibold text-surface-700 dark:text-surface-200 hover:bg-surface-100 dark:hover:bg-surface-700 disabled:opacity-50 transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset to Global</span>
          </button>
        )}
      </div>

      <BulkSettingsForm
        idPrefix={`file-${itemId}`}
        settings={effectiveSettings}
        disabled={disabled}
        onChange={onChangeOverride}
      />
    </div>
  );
};
