"use client";

import React from "react";
import Link from "next/link";
import { Layers, ShieldCheck, ArrowRight, Sparkles } from "lucide-react";
import { BULK_CARD_TYPE_OPTIONS } from "@/constants/bulk-card-crop";

export const BulkCardCropHeader: React.FC = () => {
  return (
    <div className="bg-white dark:bg-surface-800/90 rounded-2xl border border-surface-200 dark:border-surface-700/80 p-5 sm:p-6 shadow-subtle space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="w-9 h-9 rounded-xl bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 border border-brand-200/70 dark:border-brand-800/50 flex items-center justify-center shrink-0">
              <Layers className="w-5 h-5" />
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold text-surface-900 dark:text-surface-100 tracking-tight">
              Bulk Card Crop Workspace
            </h2>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 border border-brand-200/80 dark:border-brand-800/50">
              <Sparkles className="w-3 h-3" />
              Document Studio Batch
            </span>
          </div>

          <p className="text-xs sm:text-sm text-surface-600 dark:text-surface-400 max-w-3xl leading-relaxed">
            Upload multiple PDF, JPG, JPEG, and PNG documents in one batch. Assign each file&apos;s card type, apply Document Studio&apos;s Auto Crop engine independently per file and PDF page, and review or adjust Front &amp; Back previews in browser memory.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="inline-flex items-center gap-1.5 text-xs text-emerald-800 dark:text-emerald-300 font-medium bg-emerald-50 dark:bg-emerald-950/50 px-3 py-1.5 rounded-xl border border-emerald-200/80 dark:border-emerald-800">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>100% Browser-Only • Zero Uploads</span>
          </div>

          <Link
            href="/tools/document-studio"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300 px-3 py-1.5 rounded-xl bg-brand-50/70 dark:bg-brand-950/40 border border-brand-200/70 dark:border-brand-800/60 transition-colors"
          >
            <span>Single Document Studio</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Supported Card Types Quick Reference */}
      <div className="pt-3 border-t border-surface-100 dark:border-surface-700/60 flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-surface-500 dark:text-surface-400 mr-1">
          Supported Cards:
        </span>
        {BULK_CARD_TYPE_OPTIONS.map((opt) => (
          <span
            key={opt.id}
            className="text-[11px] font-medium px-2.5 py-0.5 rounded-lg bg-surface-100 dark:bg-surface-700/60 text-surface-700 dark:text-surface-300 border border-surface-200/70 dark:border-surface-600/60"
          >
            {opt.label}
          </span>
        ))}
      </div>
    </div>
  );
};
