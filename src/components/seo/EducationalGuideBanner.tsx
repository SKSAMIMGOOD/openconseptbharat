import React from "react";
import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";

export interface EducationalGuideBannerProps {
  slug: string;
  title: string;
}

export const EducationalGuideBanner: React.FC<EducationalGuideBannerProps> = ({
  slug,
  title,
}) => {
  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-brand-50 to-indigo-50/70 dark:from-brand-950/40 dark:to-indigo-950/30 border border-brand-200/80 dark:border-brand-900/60 text-xs sm:text-sm shadow-xs">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-brand-600 text-white flex items-center justify-center shrink-0 shadow-xs">
          <BookOpen className="w-4 h-4" />
        </div>
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-brand-700 dark:text-brand-300 block">
            Educational Guide
          </span>
          <span className="font-semibold text-surface-900 dark:text-surface-100">
            {title}
          </span>
        </div>
      </div>
      <Link
        href={`/guides/${slug}`}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-surface-800 text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300 font-semibold text-xs border border-brand-200/60 dark:border-brand-800 shrink-0 shadow-xs hover:shadow-sm transition-all"
      >
        <span>Read Step-by-Step Guide</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </Link>
    </div>
  );
};
