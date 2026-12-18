"use client";

import React from "react";
import {
  CheckCircle2,
  AlertTriangle,
  Info,
  XCircle,
  Clock,
  ArrowRight,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import type { OutputValidationSummary, ValidationItemSeverity } from "@/lib/image/output-validator";

export interface OutputValidationProps {
  validation: OutputValidationSummary | null;
  originalMeta: {
    dimensions: string;
    sizeLabel: string;
    formatLabel: string;
  };
  outputMeta: {
    dimensions: string | null;
    sizeLabel: string | null;
    sizeDiffLabel: string | null;
    formatLabel: string | null;
    cropSummary: string | null;
  };
  waitingMessage: string;
}

function SeverityIcon({ severity }: { severity: ValidationItemSeverity | "stale" }) {
  switch (severity) {
    case "success":
      return <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />;
    case "info":
      return <Info className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />;
    case "warning":
      return <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />;
    case "stale":
      return <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />;
    case "error":
      return <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />;
  }
}

export const OutputValidation: React.FC<OutputValidationProps> = ({
  validation,
  originalMeta,
  outputMeta,
  waitingMessage,
}) => {
  if (!validation) {
    return (
      <section
        aria-labelledby="output-validation-heading"
        className="bg-white dark:bg-surface-900 rounded-2xl border border-surface-200 dark:border-surface-800 p-5 shadow-xs space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <h3
            id="output-validation-heading"
            className="text-sm font-bold text-surface-900 dark:text-surface-100"
          >
            Output Validation &amp; Summary
          </h3>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-surface-100 dark:bg-surface-800 text-surface-600 dark:text-surface-300">
            <Info className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
            <span>Waiting</span>
          </span>
        </div>

        <div className="p-3 rounded-xl bg-surface-50 dark:bg-surface-950/60 border border-surface-200/80 dark:border-surface-800 text-xs text-surface-600 dark:text-surface-300">
          {waitingMessage}
        </div>
      </section>
    );
  }

  const bannerStyles: Record<OutputValidationSummary["overallSeverity"], string> = {
    success:
      "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/60 text-emerald-900 dark:text-emerald-200",
    info: "bg-sky-50 dark:bg-sky-950/40 border-sky-200 dark:border-sky-800/60 text-sky-900 dark:text-sky-200",
    warning:
      "bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-200",
    stale:
      "bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-200",
    error:
      "bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/60 text-rose-900 dark:text-rose-200",
  };

  const badgeLabel: Record<OutputValidationSummary["overallSeverity"], string> = {
    success: "Validated",
    info: "Info",
    warning: "Review Warnings",
    stale: "Outdated",
    error: "Error",
  };

  return (
    <section
      aria-labelledby="output-validation-heading"
      className="bg-white dark:bg-surface-900 rounded-2xl border border-surface-200 dark:border-surface-800 p-5 shadow-xs space-y-4"
    >
      <div className="flex items-center justify-between gap-2">
        <h3
          id="output-validation-heading"
          className="text-sm font-bold text-surface-900 dark:text-surface-100"
        >
          Output Validation &amp; Summary
        </h3>
        <span
          className={cn(
            "inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border",
            bannerStyles[validation.overallSeverity]
          )}
        >
          <SeverityIcon severity={validation.overallSeverity} />
          <span>{badgeLabel[validation.overallSeverity]}</span>
        </span>
      </div>

      {/* Live Status Headline */}
      <div
        role="status"
        aria-live="polite"
        className={cn(
          "p-3 rounded-xl border text-xs font-medium flex items-start gap-2.5",
          bannerStyles[validation.overallSeverity]
        )}
      >
        <SeverityIcon severity={validation.overallSeverity} />
        <span>{validation.headline}</span>
      </div>

      {validation.overallSeverity !== "error" && (
        <>
          {/* Original vs Output Comparison */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-surface-50 dark:bg-surface-950/60 border border-surface-200/70 dark:border-surface-800 space-y-1">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-surface-500 dark:text-surface-400">
                Original
              </span>
              <p className="font-mono font-semibold text-surface-900 dark:text-surface-100">
                {originalMeta.dimensions}
              </p>
              <p className="font-mono text-surface-600 dark:text-surface-300">
                {originalMeta.sizeLabel} • {originalMeta.formatLabel}
              </p>
            </div>

            <div className="p-3 rounded-xl bg-surface-50 dark:bg-surface-950/60 border border-surface-200/70 dark:border-surface-800 space-y-1">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-surface-500 dark:text-surface-400">
                Processed Output
              </span>
              <p className="font-mono font-semibold text-surface-900 dark:text-surface-100">
                {outputMeta.dimensions ?? "—"}
              </p>
              <p className="font-mono text-surface-600 dark:text-surface-300 flex flex-wrap items-center gap-1.5">
                <span>{originalMeta.sizeLabel}</span>
                <ArrowRight className="w-3 h-3 text-surface-400" />
                <span className="font-semibold text-surface-900 dark:text-surface-100">
                  {outputMeta.sizeLabel ?? "—"}
                </span>
                {outputMeta.sizeDiffLabel && (
                  <span className="text-[11px] text-surface-500 dark:text-surface-400">
                    ({outputMeta.sizeDiffLabel})
                  </span>
                )}
              </p>
            </div>
          </div>

          {/* Physical & Crop Details */}
          {(validation.physicalDisplay || outputMeta.cropSummary || validation.dpiDisplay) && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-surface-600 dark:text-surface-400 px-1">
              <span>{validation.dpiDisplay}</span>
              {validation.physicalDisplay && (
                <span>• Physical: {validation.physicalDisplay}</span>
              )}
              {outputMeta.cropSummary && <span>• {outputMeta.cropSummary}</span>}
            </div>
          )}

          {/* Individual Validation Checks */}
          <ul className="space-y-2" aria-label="Validation checks">
            {validation.checks.map((check) => (
              <li
                key={check.id}
                className="p-2.5 rounded-xl bg-surface-50 dark:bg-surface-950/60 border border-surface-200/70 dark:border-surface-800 text-xs flex items-start gap-2.5"
              >
                <div className="mt-0.5">
                  <SeverityIcon severity={check.severity} />
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-surface-900 dark:text-surface-100">
                    {check.label}
                  </p>
                  <p className="text-surface-600 dark:text-surface-400 mt-0.5">
                    {check.detail}
                  </p>
                </div>
              </li>
            ))}
          </ul>

          {/* Actionable Suggestions when target is unreachable */}
          {validation.suggestions.length > 0 && (
            <div className="p-3 rounded-xl bg-surface-50 dark:bg-surface-950/60 border border-surface-200 dark:border-surface-800 text-xs space-y-1">
              <span className="font-semibold text-surface-800 dark:text-surface-200 block">
                Suggestions:
              </span>
              <ul className="list-disc list-inside text-surface-600 dark:text-surface-400 space-y-0.5">
                {validation.suggestions.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </section>
  );
};
