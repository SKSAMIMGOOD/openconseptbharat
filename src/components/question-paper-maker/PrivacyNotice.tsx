"use client";

import React from "react";
import { ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export interface PrivacyNoticeProps {
  className?: string;
}

export const PrivacyNotice: React.FC<PrivacyNoticeProps> = ({ className }) => {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs",
        "bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300",
        "border border-emerald-200/80 dark:border-emerald-800/70",
        className
      )}
    >
      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
      <p className="leading-snug">
        Your question paper is processed directly in your browser. We do not
        automatically upload or save your examination content. Download your work
        before leaving this page.
      </p>
    </div>
  );
};
