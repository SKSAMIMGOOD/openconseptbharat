"use client";

import React from "react";
import {
  CheckCircle2,
  AlertCircle,
  Lock,
  Loader2,
  Trash2,
  Files,
  Copy,
  HelpCircle,
  Crop as CropIcon,
  AlertTriangle,
  UploadCloud,
  X,
} from "lucide-react";
import type {
  BulkBatchProgress,
  BulkUploadSummary as BulkUploadSummaryData,
} from "@/types/bulk-card-crop";
import type { BulkBatchNotice } from "@/hooks/useBulkCardCrop";
import { Button } from "@/components/common/Button";

export interface BulkUploadSummaryProps {
  summary: BulkUploadSummaryData;
  batchProgress: BulkBatchProgress;
  batchNotice: BulkBatchNotice | null;
  onDismissNotice: () => void;
  onApplyBulkCrop: () => void;
  onClearAll: () => void;
}

export const BulkUploadSummary: React.FC<BulkUploadSummaryProps> = ({
  summary,
  batchProgress,
  batchNotice,
  onDismissNotice,
  onApplyBulkCrop,
  onClearAll,
}) => {
  if (summary.totalFiles === 0) {
    return null;
  }

  const isRunning = batchProgress.isRunning;
  const hasProcessableFiles =
    summary.readyToProcessCount > 0 ||
    summary.completedCount > 0 ||
    summary.reviewRequiredCount > 0 ||
    summary.waitingForTypeCount > 0 ||
    summary.passwordRequiredCount > 0;

  return (
    <section
      aria-label="Overall upload and batch processing summary"
      className="bg-white dark:bg-surface-800/90 rounded-2xl border border-surface-200 dark:border-surface-700/80 p-4 sm:p-5 shadow-subtle space-y-4"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-surface-100 dark:bg-surface-700/70 text-surface-700 dark:text-surface-200 flex items-center justify-center shrink-0">
            <Files className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-surface-900 dark:text-surface-100">
              Batch Upload &amp; Auto Crop Summary
            </h3>
            <p className="text-xs text-surface-500 dark:text-surface-400">
              {summary.totalFiles} file{summary.totalFiles === 1 ? "" : "s"} ({summary.totalSizeFormatted} total) • {summary.assignedTypeCount} of {summary.totalFiles} card type{summary.totalFiles === 1 ? "" : "s"} assigned
              {summary.customSettingsCount > 0 && (
                <> • {summary.customSettingsCount} custom settings</>
              )}
              {summary.needsReprocessCount > 0 && (
                <> • {summary.needsReprocessCount} pending reprocess</>
              )}
              {summary.duplicateCount > 0 && (
                <> • {summary.duplicateCount} duplicate{summary.duplicateCount === 1 ? "" : "s"}</>
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={onApplyBulkCrop}
            disabled={isRunning || !hasProcessableFiles}
            isLoading={isRunning}
            className="shadow-sm"
          >
            {!isRunning && <CropIcon className="w-3.5 h-3.5" />}
            <span>
              {isRunning
                ? "Applying Bulk Crop..."
                : summary.readyToProcessCount > 0
                ? `Apply Bulk Crop (${summary.readyToProcessCount})`
                : "Apply Bulk Crop"}
            </span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClearAll}
            disabled={isRunning}
            className="text-rose-600 border-rose-200 hover:bg-rose-50 hover:border-rose-300 dark:bg-surface-800 dark:text-rose-400 dark:border-rose-800/70 dark:hover:bg-rose-950/40"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear All</span>
          </Button>
        </div>
      </div>

      {/* Overall Batch Progress Bar */}
      {(batchProgress.isRunning || batchProgress.totalQueued > 0) && (
        <div
          aria-label="Overall batch progress"
          className="rounded-xl bg-surface-50 dark:bg-surface-900/60 border border-surface-200/80 dark:border-surface-700/80 p-3.5 space-y-2"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-semibold text-surface-800 dark:text-surface-100">
              {batchProgress.isRunning ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-brand-600 dark:text-brand-400" />
                  <span>
                    Processing {batchProgress.currentFileName || "file"} ({batchProgress.completedInRun + batchProgress.failedInRun} / {batchProgress.totalQueued})
                  </span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>
                    Batch run finished: {batchProgress.completedInRun} processed
                    {batchProgress.reviewRequiredInRun > 0
                      ? ` (${batchProgress.reviewRequiredInRun} review required)`
                      : ""}
                    {batchProgress.failedInRun > 0
                      ? ` • ${batchProgress.failedInRun} failed`
                      : ""}
                  </span>
                </>
              )}
            </div>
            <span className="font-mono font-bold text-brand-700 dark:text-brand-300">
              {batchProgress.percentage}%
            </span>
          </div>

          <div className="w-full h-2 rounded-full bg-surface-200 dark:bg-surface-700 overflow-hidden">
            <div
              className="h-full rounded-full bg-brand-600 dark:bg-brand-500 transition-all duration-200"
              style={{ width: `${Math.max(0, Math.min(100, batchProgress.percentage))}%` }}
            />
          </div>
        </div>
      )}

      {/* Batch Notice Banner */}
      {batchNotice && (
        <div
          role="alert"
          className={
            batchNotice.type === "error"
              ? "flex items-start justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-rose-200 dark:border-rose-800/70 bg-rose-50/80 dark:bg-rose-950/30 text-xs text-rose-800 dark:text-rose-200"
              : batchNotice.type === "warning"
              ? "flex items-start justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/80 dark:bg-amber-950/30 text-xs text-amber-900 dark:text-amber-200"
              : "flex items-start justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-brand-200 dark:border-brand-800/70 bg-brand-50/70 dark:bg-brand-950/30 text-xs text-brand-900 dark:text-brand-200"
          }
        >
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{batchNotice.message}</span>
          </div>
          <button
            type="button"
            onClick={onDismissNotice}
            aria-label="Dismiss notice"
            className="p-0.5 rounded hover:bg-black/5 dark:hover:bg-white/10 shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Status Counters */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
        <div className="rounded-xl bg-surface-50 dark:bg-surface-900/60 border border-surface-200/80 dark:border-surface-700/80 px-3 py-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-surface-500 dark:text-surface-400 flex items-center gap-1">
            <UploadCloud className="w-3 h-3" />
            Uploaded
          </span>
          <span className="text-base font-extrabold text-surface-900 dark:text-surface-100 mt-0.5 block">
            {summary.uploadedCount}
          </span>
        </div>

        <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 px-3 py-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-1">
            <HelpCircle className="w-3 h-3" />
            Waiting Type
          </span>
          <span className="text-base font-extrabold text-amber-800 dark:text-amber-300 mt-0.5 block">
            {summary.waitingForTypeCount}
          </span>
        </div>

        <div className="rounded-xl bg-brand-50/70 dark:bg-brand-950/30 border border-brand-200/80 dark:border-brand-800/60 px-3 py-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-brand-700 dark:text-brand-300 flex items-center gap-1">
            <CropIcon className="w-3 h-3" />
            Ready
          </span>
          <span className="text-base font-extrabold text-brand-800 dark:text-brand-200 mt-0.5 block">
            {summary.readyToProcessCount}
          </span>
        </div>

        <div className="rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-800/60 px-3 py-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 flex items-center gap-1">
            {summary.processingCount > 0 ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <Loader2 className="w-3 h-3" />
            )}
            Processing
          </span>
          <span className="text-base font-extrabold text-indigo-800 dark:text-indigo-200 mt-0.5 block">
            {summary.processingCount}
          </span>
        </div>

        <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 px-3 py-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300 flex items-center gap-1">
            <AlertTriangle className="w-3 h-3" />
            Review Req.
          </span>
          <span className="text-base font-extrabold text-amber-900 dark:text-amber-200 mt-0.5 block">
            {summary.reviewRequiredCount}
          </span>
        </div>

        <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/60 px-3 py-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" />
            Completed
          </span>
          <span className="text-base font-extrabold text-emerald-800 dark:text-emerald-300 mt-0.5 block">
            {summary.completedCount}
          </span>
        </div>

        <div className="rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-800/60 px-3 py-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-400 flex items-center gap-1">
            <AlertCircle className="w-3 h-3" />
            Failed
          </span>
          <span className="text-base font-extrabold text-rose-800 dark:text-rose-300 mt-0.5 block">
            {summary.failedCount}
          </span>
        </div>

        <div className="rounded-xl bg-surface-50 dark:bg-surface-900/60 border border-surface-200/80 dark:border-surface-700/80 px-3 py-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-surface-500 dark:text-surface-400 flex items-center gap-1">
            {summary.passwordRequiredCount > 0 ? (
              <Lock className="w-3 h-3 text-amber-600" />
            ) : (
              <Copy className="w-3 h-3" />
            )}
            {summary.passwordRequiredCount > 0 ? "Locked PDFs" : "Duplicates"}
          </span>
          <span className="text-base font-extrabold text-surface-900 dark:text-surface-100 mt-0.5 block">
            {summary.passwordRequiredCount > 0
              ? summary.passwordRequiredCount
              : summary.duplicateCount}
          </span>
        </div>
      </div>
    </section>
  );
};
