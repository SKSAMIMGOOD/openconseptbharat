"use client";

import React from "react";
import { Check } from "lucide-react";
import {
  FORMAL_TEMPLATES_LIST,
  type FamilyTreeTemplateId,
  type FormalTemplateConfig,
} from "@/lib/family-tree-maker";
import { cn } from "@/lib/utils/cn";

interface TemplateSelectorProps {
  selectedTemplateId: FamilyTreeTemplateId;
  onSelectTemplate: (templateId: FamilyTreeTemplateId) => void;
}

const TemplateThumbnail: React.FC<{
  layout: FormalTemplateConfig["thumbnailLayout"];
}> = ({ layout }) => {
  return (
    <svg
      viewBox="0 0 64 48"
      className="w-16 h-12 rounded border border-surface-300 bg-white shrink-0"
      aria-hidden="true"
    >
      <rect x="2" y="2" width="60" height="44" fill="none" stroke="#9CA3AF" strokeWidth="0.8" />
      <line x1="16" y1="7" x2="48" y2="7" stroke="#111827" strokeWidth="1.5" />
      {layout === "vertical" && (
        <>
          <rect x="25" y="12" width="14" height="6" fill="none" stroke="#111827" strokeWidth="1" />
          <line x1="32" y1="18" x2="32" y2="24" stroke="#374151" strokeWidth="0.8" />
          <line x1="18" y1="24" x2="46" y2="24" stroke="#374151" strokeWidth="0.8" />
          <rect x="11" y="28" width="14" height="6" fill="none" stroke="#111827" strokeWidth="1" />
          <rect x="39" y="28" width="14" height="6" fill="none" stroke="#111827" strokeWidth="1" />
        </>
      )}
      {layout === "horizontal" && (
        <>
          <rect x="7" y="20" width="12" height="7" fill="none" stroke="#111827" strokeWidth="1" />
          <line x1="19" y1="23.5" x2="28" y2="23.5" stroke="#374151" strokeWidth="0.8" />
          <line x1="28" y1="15" x2="28" y2="33" stroke="#374151" strokeWidth="0.8" />
          <rect x="34" y="12" width="14" height="6" fill="none" stroke="#111827" strokeWidth="1" />
          <rect x="34" y="30" width="14" height="6" fill="none" stroke="#111827" strokeWidth="1" />
        </>
      )}
      {layout === "compact" && (
        <>
          <rect x="26" y="11" width="12" height="4.5" fill="none" stroke="#111827" strokeWidth="0.9" />
          <line x1="14" y1="19" x2="50" y2="19" stroke="#374151" strokeWidth="0.7" />
          <rect x="8" y="22" width="11" height="4.5" fill="none" stroke="#111827" strokeWidth="0.9" />
          <rect x="26" y="22" width="11" height="4.5" fill="none" stroke="#111827" strokeWidth="0.9" />
          <rect x="44" y="22" width="11" height="4.5" fill="none" stroke="#111827" strokeWidth="0.9" />
          <rect x="17" y="31" width="11" height="4.5" fill="none" stroke="#111827" strokeWidth="0.9" />
          <rect x="35" y="31" width="11" height="4.5" fill="none" stroke="#111827" strokeWidth="0.9" />
        </>
      )}
      {layout === "table" && (
        <>
          <rect x="25" y="11" width="14" height="5" fill="none" stroke="#111827" strokeWidth="0.9" />
          <rect x="14" y="20" width="12" height="5" fill="none" stroke="#111827" strokeWidth="0.9" />
          <rect x="38" y="20" width="12" height="5" fill="none" stroke="#111827" strokeWidth="0.9" />
          <rect x="10" y="29" width="44" height="12" fill="none" stroke="#111827" strokeWidth="0.8" />
          <line x1="10" y1="33" x2="54" y2="33" stroke="#374151" strokeWidth="0.7" />
          <line x1="10" y1="37" x2="54" y2="37" stroke="#9CA3AF" strokeWidth="0.6" />
        </>
      )}
    </svg>
  );
};

export const TemplateSelector: React.FC<TemplateSelectorProps> = ({
  selectedTemplateId,
  onSelectTemplate,
}) => {
  return (
    <section
      aria-label="Formal Document Templates"
      className="rounded-2xl border border-surface-200 dark:border-surface-800 bg-white dark:bg-surface-900 p-4 space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-surface-900 dark:text-surface-100">
          Formal Document Templates
        </h2>
        <span className="text-[11px] text-surface-500 dark:text-surface-400">
          Monochrome administrative layouts
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {FORMAL_TEMPLATES_LIST.map((tpl) => {
          const isSelected = tpl.id === selectedTemplateId;
          return (
            <button
              key={tpl.id}
              type="button"
              onClick={() => onSelectTemplate(tpl.id)}
              aria-pressed={isSelected}
              className={cn(
                "relative flex items-start gap-3 p-3 rounded-xl border text-left transition-all",
                isSelected
                  ? "border-violet-500 bg-violet-50/70 dark:bg-violet-950/40 ring-1 ring-violet-500"
                  : "border-surface-200 dark:border-surface-800 hover:border-surface-300 dark:hover:border-surface-700"
              )}
            >
              <TemplateThumbnail layout={tpl.thumbnailLayout} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold text-surface-900 dark:text-surface-100">
                    {tpl.displayName}
                  </span>
                  {isSelected && (
                    <Check className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400 shrink-0" />
                  )}
                </div>
                <p className="text-[11px] text-surface-500 dark:text-surface-400 mt-1 line-clamp-2 leading-snug">
                  {tpl.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
