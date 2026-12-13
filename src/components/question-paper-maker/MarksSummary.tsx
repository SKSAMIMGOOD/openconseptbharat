"use client";

import React from "react";
import {
  formatMarksNumber,
  type PaperMarksResult,
} from "@/lib/question-paper-maker";
import { Badge } from "@/components/common/Badge";

export interface MarksSummaryProps {
  paperMarks: PaperMarksResult;
}

export const MarksSummary: React.FC<MarksSummaryProps> = ({ paperMarks }) => {
  const showAvailableSeparately =
    paperMarks.totalAvailableMarks !== null &&
    paperMarks.calculatedFullMarks !== null &&
    paperMarks.totalAvailableMarks !== paperMarks.calculatedFullMarks;

  const calculatedLabel =
    paperMarks.calculatedFullMarks !== null
      ? formatMarksNumber(paperMarks.calculatedFullMarks)
      : paperMarks.status === "ambiguous" &&
        paperMarks.minAchievableMarks !== null &&
        paperMarks.maxAchievableMarks !== null
      ? `${formatMarksNumber(paperMarks.minAchievableMarks)}–${formatMarksNumber(
          paperMarks.maxAchievableMarks
        )}`
      : "Indeterminate";

  const statusBadge =
    paperMarks.status === "valid" ? (
      <Badge variant="success" size="sm">
        Valid
      </Badge>
    ) : paperMarks.status === "ambiguous" ? (
      <Badge variant="warning" size="sm">
        Ambiguous
      </Badge>
    ) : paperMarks.status === "invalid" ? (
      <Badge variant="error" size="sm">
        Check Marks
      </Badge>
    ) : (
      <Badge variant="neutral" size="sm">
        Empty
      </Badge>
    );

  const errorAndWarningIssues = paperMarks.issues.filter(
    (i) => i.severity === "error" || i.severity === "warning"
  );

  return (
    <div className="rounded-lg border border-slate-200 dark:border-surface-800 bg-slate-50/90 dark:bg-surface-900/70 p-2.5 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-surface-800 dark:text-surface-200">
          Marks Summary
        </span>
        {statusBadge}
      </div>

      <div
        className={`grid gap-2 text-xs ${
          showAvailableSeparately ? "grid-cols-3" : "grid-cols-2"
        }`}
      >
        <div className="rounded-md bg-blue-50/75 dark:bg-blue-950/35 border border-blue-200/80 dark:border-blue-900/60 px-2 py-1.5">
          <div className="text-[10px] font-medium text-blue-700 dark:text-blue-300">
            Questions
          </div>
          <div className="text-sm font-bold text-blue-900 dark:text-blue-100">
            {paperMarks.totalPopulatedQuestions}
          </div>
        </div>

        {showAvailableSeparately && (
          <div className="rounded-md bg-white dark:bg-surface-900 border border-slate-200/80 dark:border-surface-800 px-2 py-1.5">
            <div className="text-[10px] font-medium text-surface-500 dark:text-surface-400">
              Available
            </div>
            <div className="text-sm font-semibold text-surface-900 dark:text-surface-100">
              {formatMarksNumber(paperMarks.totalAvailableMarks!)}
            </div>
          </div>
        )}

        <div
          className={`rounded-md border px-2 py-1.5 ${
            paperMarks.status === "invalid"
              ? "bg-red-50/80 dark:bg-red-950/35 border-red-200/80 dark:border-red-900/60"
              : paperMarks.status === "ambiguous"
                ? "bg-amber-50/80 dark:bg-amber-950/35 border-amber-200/80 dark:border-amber-900/60"
                : "bg-emerald-50/75 dark:bg-emerald-950/35 border-emerald-200/80 dark:border-emerald-900/60"
          }`}
        >
          <div
            className={`text-[10px] font-medium ${
              paperMarks.status === "invalid"
                ? "text-red-700 dark:text-red-300"
                : paperMarks.status === "ambiguous"
                  ? "text-amber-700 dark:text-amber-300"
                  : "text-emerald-700 dark:text-emerald-300"
            }`}
          >
            {paperMarks.fullMarksMode === "manual"
              ? "Manual / Calc"
              : "Calculated Marks"}
          </div>
          <div
            className={`text-sm font-bold truncate ${
              paperMarks.status === "invalid"
                ? "text-red-900 dark:text-red-100"
                : paperMarks.status === "ambiguous"
                  ? "text-amber-900 dark:text-amber-100"
                  : "text-emerald-900 dark:text-emerald-100"
            }`}
          >
            {paperMarks.fullMarksMode === "manual" &&
            paperMarks.manualFullMarks !== null
              ? `${formatMarksNumber(paperMarks.manualFullMarks)} / ${calculatedLabel}`
              : calculatedLabel}
          </div>
        </div>
      </div>

      {errorAndWarningIssues.length > 0 && (
        <p className="text-[11px] text-amber-700 dark:text-amber-300 leading-snug">
          {errorAndWarningIssues.length} scoring{" "}
          {errorAndWarningIssues.length === 1 ? "notice" : "notices"} — review
          section or exam settings.
        </p>
      )}
    </div>
  );
};
