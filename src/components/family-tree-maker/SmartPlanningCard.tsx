"use client";

import React, { useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Compass, Sparkles } from "lucide-react";
import {
  computePlanningRecommendation,
  type EstimatedMemberPreset,
  type ExpectedGenerationPreset,
  type FamilyPlanningSettings,
  type FamilyTreeDocumentSettings,
} from "@/lib/family-tree-maker";
import { STANDARD_PAPER_SIZES } from "@/lib/question-paper-maker/constants/page-layout";
import type {
  PageOrientation,
  PaperSizeId,
} from "@/lib/question-paper-maker/types/page-layout";
import { cn } from "@/lib/utils/cn";

interface SmartPlanningCardProps {
  settings: FamilyTreeDocumentSettings;
  onUpdateSettings: (updates: Partial<FamilyTreeDocumentSettings>) => void;
}

const MEMBER_PRESETS: { value: EstimatedMemberPreset; label: string }[] = [
  { value: 5, label: "5" },
  { value: 10, label: "10" },
  { value: 15, label: "15" },
  { value: 20, label: "20" },
  { value: 30, label: "30" },
  { value: 50, label: "50" },
  { value: 100, label: "100" },
  { value: "custom", label: "Custom" },
  { value: "unsure", label: "Not sure" },
];

const GENERATION_PRESETS: { value: ExpectedGenerationPreset; label: string }[] =
  [
    { value: 2, label: "2" },
    { value: 3, label: "3" },
    { value: 4, label: "4" },
    { value: 5, label: "5 or more" },
    { value: "unsure", label: "Not sure" },
  ];

export const SmartPlanningCard: React.FC<SmartPlanningCardProps> = ({
  settings,
  onUpdateSettings,
}) => {
  const planning: FamilyPlanningSettings = settings.planning ?? {
    estimatedMembers: "unsure",
    expectedGenerations: "unsure",
    preferredPaperSize: "auto",
    preferredOrientation: "auto",
    autoOptimizeLayout: true,
    isPaperSizeLocked: false,
    isOrientationLocked: false,
    skipped: false,
  };

  const [isExpanded, setIsExpanded] = useState(!planning.skipped);

  const summary = useMemo(
    () => computePlanningRecommendation(settings, 0),
    [settings]
  );

  const updatePlanning = (patch: Partial<FamilyPlanningSettings>) => {
    const nextPlanning: FamilyPlanningSettings = {
      ...planning,
      ...patch,
      skipped: false,
    };

    const nextPage = { ...settings.page };
    if (
      patch.preferredPaperSize &&
      patch.preferredPaperSize !== "auto" &&
      !nextPlanning.isPaperSizeLocked
    ) {
      nextPage.paperSize = patch.preferredPaperSize;
    }
    if (
      patch.preferredOrientation &&
      patch.preferredOrientation !== "auto" &&
      !nextPlanning.isOrientationLocked
    ) {
      nextPage.orientation = patch.preferredOrientation;
    }

    onUpdateSettings({
      planning: nextPlanning,
      page: nextPage,
    });
  };

  return (
    <div className="max-w-xl mx-auto rounded-2xl border border-surface-200 dark:border-surface-800 bg-white dark:bg-surface-900 shadow-subtle overflow-hidden">
      <div className="px-5 py-3.5 flex items-center justify-between gap-2 bg-surface-50/70 dark:bg-surface-950/60 border-b border-surface-200 dark:border-surface-800">
        <button
          type="button"
          onClick={() => setIsExpanded((e) => !e)}
          aria-expanded={isExpanded}
          className="flex items-center gap-2 text-left"
        >
          <Compass className="w-4 h-4 text-violet-600 dark:text-violet-400" />
          <span className="text-sm font-bold text-surface-900 dark:text-surface-100">
            Plan Your Family Tree
          </span>
          <span className="text-[11px] text-surface-500 dark:text-surface-400">
            (Optional)
          </span>
          {isExpanded ? (
            <ChevronDown className="w-4 h-4 text-surface-400" />
          ) : (
            <ChevronRight className="w-4 h-4 text-surface-400" />
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            setIsExpanded(false);
            onUpdateSettings({
              planning: { ...planning, skipped: true },
            });
          }}
          className="text-xs font-medium text-surface-500 hover:text-surface-800 dark:text-surface-400 dark:hover:text-surface-200"
        >
          {planning.skipped ? "Skipped" : "Skip Planning"}
        </button>
      </div>

      {isExpanded && (
        <div className="p-5 space-y-4 text-xs">
          {/* Estimated Members */}
          <div className="space-y-1.5">
            <span className="block font-semibold text-surface-700 dark:text-surface-300">
              Estimated number of family members
            </span>
            <div className="flex flex-wrap gap-1.5">
              {MEMBER_PRESETS.map((preset) => {
                const active = planning.estimatedMembers === preset.value;
                return (
                  <button
                    key={String(preset.value)}
                    type="button"
                    onClick={() =>
                      updatePlanning({ estimatedMembers: preset.value })
                    }
                    className={cn(
                      "px-2.5 py-1 rounded-lg border font-medium transition-colors",
                      active
                        ? "border-violet-500 bg-violet-50 dark:bg-violet-950/50 text-violet-800 dark:text-violet-200"
                        : "border-surface-200 dark:border-surface-700 text-surface-700 dark:text-surface-300 hover:bg-surface-50 dark:hover:bg-surface-800"
                    )}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
            {planning.estimatedMembers === "custom" && (
              <input
                type="number"
                min={1}
                max={1000}
                placeholder="Enter estimated count"
                value={planning.customEstimatedMembers ?? ""}
                onChange={(e) =>
                  updatePlanning({
                    customEstimatedMembers: Number(e.target.value) || undefined,
                  })
                }
                className="mt-1.5 w-44 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-2.5 py-1.5"
              />
            )}
          </div>

          {/* Expected Generations */}
          <div className="space-y-1.5">
            <span className="block font-semibold text-surface-700 dark:text-surface-300">
              Expected generation depth
            </span>
            <div className="flex flex-wrap gap-1.5">
              {GENERATION_PRESETS.map((g) => {
                const active = planning.expectedGenerations === g.value;
                return (
                  <button
                    key={String(g.value)}
                    type="button"
                    onClick={() =>
                      updatePlanning({ expectedGenerations: g.value })
                    }
                    className={cn(
                      "px-2.5 py-1 rounded-lg border font-medium transition-colors",
                      active
                        ? "border-violet-500 bg-violet-50 dark:bg-violet-950/50 text-violet-800 dark:text-violet-200"
                        : "border-surface-200 dark:border-surface-700 text-surface-700 dark:text-surface-300 hover:bg-surface-50 dark:hover:bg-surface-800"
                    )}
                  >
                    {g.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Paper & Orientation Preferences */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="font-semibold text-surface-700 dark:text-surface-300">
                Paper Preference
              </span>
              <select
                value={planning.preferredPaperSize}
                onChange={(e) =>
                  updatePlanning({
                    preferredPaperSize: e.target.value as "auto" | PaperSizeId,
                  })
                }
                className="mt-1 w-full rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-2.5 py-1.5"
              >
                <option value="auto">Automatic Recommendation</option>
                {Object.values(STANDARD_PAPER_SIZES).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
                <option value="CUSTOM">Custom Size</option>
              </select>
            </label>

            <label className="block">
              <span className="font-semibold text-surface-700 dark:text-surface-300">
                Orientation Preference
              </span>
              <select
                value={planning.preferredOrientation}
                onChange={(e) =>
                  updatePlanning({
                    preferredOrientation: e.target.value as
                      | "auto"
                      | PageOrientation,
                  })
                }
                className="mt-1 w-full rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-2.5 py-1.5"
              >
                <option value="auto">Automatic</option>
                <option value="portrait">Portrait</option>
                <option value="landscape">Landscape</option>
              </select>
            </label>
          </div>

          <label className="inline-flex items-center gap-2 cursor-pointer text-surface-700 dark:text-surface-300">
            <input
              type="checkbox"
              checked={planning.autoOptimizeLayout}
              onChange={(e) =>
                updatePlanning({ autoOptimizeLayout: e.target.checked })
              }
            />
            <span>Automatically optimize page orientation and layout</span>
          </label>

          {/* Lightweight Planning Summary (Strictly non-data) */}
          <div className="rounded-xl border border-violet-200 dark:border-violet-900/60 bg-violet-50/50 dark:bg-violet-950/20 p-3 space-y-1 text-[11px] text-surface-700 dark:text-surface-300">
            <div className="flex items-center gap-1.5 font-bold text-violet-800 dark:text-violet-300">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Planning Summary (Estimate Only)</span>
            </div>
            <p>
              Est. Members:{" "}
              <strong>{summary.estimatedCount ?? "Not sure"}</strong> ·
              Generations:{" "}
              <strong>{summary.expectedGenerationsLabel}</strong> ·
              Recommended:{" "}
              <strong>
                {summary.recommendedPaperSize} ({summary.recommendedOrientation})
              </strong>
            </p>
            <p className="text-surface-500 dark:text-surface-400">
              {summary.note}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
