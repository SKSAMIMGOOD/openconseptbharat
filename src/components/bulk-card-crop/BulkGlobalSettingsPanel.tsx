"use client";

import React, { useState } from "react";
import { SlidersHorizontal, ChevronDown, RotateCcw } from "lucide-react";
import type {
  BulkProcessingSettings,
  BulkProcessingSettingsUpdate,
} from "@/types/bulk-card-crop";
import {
  areBulkProcessingSettingsEqual,
  createDefaultBulkProcessingSettings,
} from "@/constants/bulk-card-crop";
import { BulkSettingsForm } from "./BulkSettingsForm";
import { cn } from "@/lib/utils/cn";

export interface BulkGlobalSettingsPanelProps {
  globalSettings: BulkProcessingSettings;
  totalFiles: number;
  customOverrideCount: number;
  disabled?: boolean;
  onChangeGlobalSettings: (updates: BulkProcessingSettingsUpdate) => void;
  onResetGlobalSettings: () => void;
}

export const BulkGlobalSettingsPanel: React.FC<
  BulkGlobalSettingsPanelProps
> = ({
  globalSettings,
  totalFiles,
  customOverrideCount,
  disabled = false,
  onChangeGlobalSettings,
  onResetGlobalSettings,
}) => {
  const [isOpen, setIsOpen] = useState(true);
  const inheritingCount = Math.max(0, totalFiles - customOverrideCount);
  const isDefault = areBulkProcessingSettingsEqual(
    globalSettings,
    createDefaultBulkProcessingSettings()
  );

  const formatLabel =
    globalSettings.outputFormat === "image/jpeg" ? "JPEG" : "PNG";

  return (
    <section
      aria-label="Global processing settings"
      className="bg-white dark:bg-surface-800/90 rounded-2xl border border-surface-200 dark:border-surface-700/80 shadow-subtle overflow-hidden"
    >
      {/* Header */}
      <div
        role="button"
        tabIndex={0}
        aria-expanded={isOpen}
        onClick={() => setIsOpen((v) => !v)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setIsOpen((v) => !v);
          }
        }}
        className="px-4 sm:px-5 py-3.5 bg-surface-50/70 dark:bg-surface-800/60 hover:bg-surface-100/70 dark:hover:bg-surface-700/50 transition-colors cursor-pointer select-none flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 border border-brand-200/70 dark:border-brand-800/50 flex items-center justify-center shrink-0">
            <SlidersHorizontal className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-bold text-surface-900 dark:text-surface-100">
                Global Processing Settings
              </h3>
              <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-full bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 border border-brand-200/80 dark:border-brand-800/50">
                {globalSettings.dpi} DPI • {formatLabel} •{" "}
                {globalSettings.enhancementEnabled ? "Enhanced" : "No Enhance"}
              </span>
            </div>
            <p className="text-xs text-surface-500 dark:text-surface-400 mt-0.5">
              Applies to all files without custom overrides
              {totalFiles > 0 && (
                <>
                  {" "}
                  ({inheritingCount} inheriting global
                  {customOverrideCount > 0
                    ? `, ${customOverrideCount} custom override${
                        customOverrideCount === 1 ? "" : "s"
                      } preserved`
                    : ""}
                  )
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
          {!isDefault && (
            <button
              type="button"
              disabled={disabled}
              onClick={(e) => {
                e.stopPropagation();
                onResetGlobalSettings();
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-surface-200 dark:border-surface-600 bg-white dark:bg-surface-800 text-xs font-semibold text-surface-700 dark:text-surface-200 hover:bg-surface-100 dark:hover:bg-surface-700 disabled:opacity-50 transition-colors"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Defaults</span>
            </button>
          )}
          <ChevronDown
            className={cn(
              "w-4 h-4 text-surface-500 transition-transform duration-200",
              isOpen && "rotate-180"
            )}
          />
        </div>
      </div>

      {isOpen && (
        <div className="p-4 sm:p-5 border-t border-surface-200/80 dark:border-surface-700">
          <BulkSettingsForm
            idPrefix="global"
            settings={globalSettings}
            disabled={disabled}
            onChange={onChangeGlobalSettings}
          />
        </div>
      )}
    </section>
  );
};
