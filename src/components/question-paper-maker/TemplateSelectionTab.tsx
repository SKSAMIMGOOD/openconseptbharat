"use client";

import React from "react";
import { Check, RotateCcw, Sparkles } from "lucide-react";
import {
  getTemplateDefinition,
  PAPER_TEMPLATES,
  type PageLayoutConfig,
  type PaperTemplateId,
  type TemplateConfig,
  type TypographyConfig,
} from "@/lib/question-paper-maker";
import { Badge } from "@/components/common/Badge";
import { cn } from "@/lib/utils/cn";

export interface TemplateSelectionTabProps {
  template: TemplateConfig;
  onSelectTemplate: (patch: Partial<TemplateConfig>) => void;
  onApplyTemplateDefaults: (
    typographyPatch: Partial<TypographyConfig>,
    layoutPatch: Partial<PageLayoutConfig>
  ) => void;
}

export const TemplateSelectionTab: React.FC<TemplateSelectionTabProps> = ({
  template,
  onSelectTemplate,
  onApplyTemplateDefaults,
}) => {
  const activeDef = getTemplateDefinition(template.templateId);

  return (
    <div className="space-y-3">
      <p className="text-[11px] text-surface-500 dark:text-surface-400">
        Switch templates without losing your questions, marks, or custom settings.
      </p>

      <div className="space-y-2">
        {PAPER_TEMPLATES.map((item) => {
          const isSelected = activeDef.id === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTemplate({ ...item.defaultConfig })}
              className={cn(
                "w-full text-left rounded-lg border p-2.5 transition-colors flex items-start gap-2.5",
                isSelected
                  ? "border-brand-500 bg-brand-50/60 dark:bg-brand-950/40"
                  : "border-surface-200 dark:border-surface-800 bg-white dark:bg-surface-900 hover:bg-surface-50 dark:hover:bg-surface-800/60"
              )}
            >
              {/* Compact miniature layout thumbnail */}
              <div
                aria-hidden="true"
                className={cn(
                  "w-9 h-12 rounded border bg-white shrink-0 p-1 flex flex-col gap-0.5",
                  item.defaultConfig.showWorksheetBorder
                    ? "border-neutral-700 ring-1 ring-inset ring-neutral-400"
                    : "border-surface-300"
                )}
              >
                <div
                  className={cn(
                    "h-1.5 bg-neutral-800 rounded-[1px]",
                    item.headerStyle === "classic-centered" ? "mx-1.5" : "w-full"
                  )}
                />
                {item.defaultConfig.showHeaderBorder && (
                  <div className="h-[1px] bg-neutral-400 w-full" />
                )}
                <div className="space-y-0.5 pt-0.5">
                  <div className="h-0.5 bg-neutral-400 w-full" />
                  <div className="h-0.5 bg-neutral-300 w-4/5" />
                  <div className="h-0.5 bg-neutral-300 w-3/4" />
                </div>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-surface-900 dark:text-surface-100">
                    {item.name}
                  </span>
                  {isSelected && (
                    <Badge variant="brand" size="sm">
                      <Check className="w-2.5 h-2.5 mr-0.5 inline" />
                      Active
                    </Badge>
                  )}
                </div>
                <p className="text-[11px] text-surface-600 dark:text-surface-400 mt-0.5 leading-snug">
                  {item.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Template-specific options */}
      <div className="rounded-lg border border-surface-200 dark:border-surface-800 p-2.5 space-y-2 bg-surface-50/60 dark:bg-surface-900/40">
        <div className="text-[11px] font-semibold text-surface-800 dark:text-surface-200">
          Template Options ({activeDef.name})
        </div>

        <label className="flex items-center gap-2 text-xs text-surface-700 dark:text-surface-300 cursor-pointer">
          <input
            type="checkbox"
            checked={template.showHeaderBorder}
            onChange={(e) =>
              onSelectTemplate({ showHeaderBorder: e.target.checked })
            }
          />
          <span>Show header bottom border</span>
        </label>

        <label className="flex items-center gap-2 text-xs text-surface-700 dark:text-surface-300 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(template.showWorksheetBorder)}
            onChange={(e) =>
              onSelectTemplate({ showWorksheetBorder: e.target.checked })
            }
          />
          <span>Show outer worksheet page border</span>
        </label>

        <div className="space-y-1">
          <label
            htmlFor="qpm-template-set-label"
            className="block text-[11px] text-surface-600 dark:text-surface-400"
          >
            Optional Set Identifier (e.g. Set A)
          </label>
          <input
            id="qpm-template-set-label"
            type="text"
            value={template.setLabel ?? ""}
            onChange={(e) =>
              onSelectTemplate({ setLabel: e.target.value })
            }
            placeholder="None"
            className="w-full h-7 px-2 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs"
          />
        </div>

        <div className="pt-1 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() =>
              onApplyTemplateDefaults(activeDef.recommendedTypography, {
                marginsMm: activeDef.recommendedMarginsMm,
              })
            }
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-brand-300 dark:border-brand-700 bg-brand-50 dark:bg-brand-950/40 text-[11px] font-medium text-brand-700 dark:text-brand-300 hover:bg-brand-100"
          >
            <Sparkles className="w-3 h-3" />
            <span>Apply Recommended Spacing</span>
          </button>
          <button
            type="button"
            onClick={() =>
              onSelectTemplate({
                ...PAPER_TEMPLATES[0].defaultConfig,
                setLabel: "",
              })
            }
            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-surface-300 dark:border-surface-700 text-[11px] text-surface-600 dark:text-surface-300 hover:bg-surface-100"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
        </div>
      </div>
    </div>
  );
};
