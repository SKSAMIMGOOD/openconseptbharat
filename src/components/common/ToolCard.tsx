"use client";

import React from "react";
import Link from "next/link";
import {
  CreditCard,
  Camera,
  Scissors,
  SlidersHorizontal,
  Fingerprint,
  FileCheck,
  FileText,
  Grid3x3,
  ArrowRight,
  ShieldCheck,
  Printer,
  Sparkles,
  Award,
  Palette,
  Maximize2,
  BookOpen,
  Network,
} from "lucide-react";
import { ToolMetadata } from "@/types/tools";
import { Badge } from "@/components/common/Badge";
import { getToolCardTheme } from "@/constants/tool-themes";
import { recordToolUsage } from "@/lib/utils/recent-tools";
import { cn } from "@/lib/utils/cn";

const TOOL_ICON_MAP: Record<string, React.ElementType> = {
  CreditCard,
  Camera,
  Scissors,
  SlidersHorizontal,
  Fingerprint,
  FileCheck,
  FileText,
  Grid3x3,
  Grid: Grid3x3,
  Printer,
  Sparkles,
  Award,
  Palette,
  Maximize2,
  BookOpen,
  Network,
};

const CATEGORY_ACCENTS: Record<
  string,
  { badgeClass: string; label: string }
> = {
  "photo-studio": {
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800/70",
    label: "Photo Studio",
  },
  "image-tools": {
    badgeClass: "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800/70",
    label: "Image Tools",
  },
  "photo-printing": {
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70",
    label: "Photo Printing",
  },
  utilities: {
    badgeClass: "bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800/70",
    label: "Utilities",
  },
  "design-studio": {
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70",
    label: "Design Studio",
  },
  // Legacy aliases
  photo: {
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800/70",
    label: "Photo Tools",
  },
  document: {
    badgeClass: "bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800/70",
    label: "Document Tools",
  },
  pdf: {
    badgeClass: "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800/70",
    label: "PDF Tools",
  },
  resume: {
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/70",
    label: "Resume Tools",
  },
};

export interface ToolCardProps {
  tool: ToolMetadata;
  className?: string;
  showCategoryTag?: boolean;
}

export const ToolCard: React.FC<ToolCardProps> = ({
  tool,
  className,
  showCategoryTag = false,
}) => {
  const IconComponent = TOOL_ICON_MAP[tool.iconName] || FileText;
  const accent = CATEGORY_ACCENTS[tool.category] || CATEGORY_ACCENTS["photo-studio"];
  const theme = getToolCardTheme(tool.id);

  return (
    <Link
      href={tool.route}
      onClick={() => recordToolUsage(tool.id)}
      className={cn(
        "group relative flex flex-col justify-between rounded-2xl border p-6 shadow-subtle hover:shadow-float hover:-translate-y-1 transition-all duration-200 focus:outline-none focus:ring-2",
        theme.cardBg,
        theme.cardBorder,
        theme.hoverBorder,
        theme.hoverShadow,
        theme.focusRing,
        className
      )}
    >
      <div>
        {/* Card Header: Icon & Badges */}
        <div className="flex items-start justify-between gap-2 mb-4">
          <div
            className={cn(
              "w-12 h-12 rounded-xl flex items-center justify-center transition-transform group-hover:scale-105 border shrink-0",
              theme.iconBg,
              theme.iconColor
            )}
          >
            <IconComponent className="w-6 h-6" />
          </div>

          <div className="flex items-center gap-1.5 flex-wrap justify-end">
            {showCategoryTag && (
              <span
                className={cn(
                  "text-[11px] font-semibold px-2 py-0.5 rounded-full border",
                  accent.badgeClass
                )}
              >
                {accent.label}
              </span>
            )}
            {tool.badge && (
              <Badge variant="brand" size="sm">
                {tool.badge}
              </Badge>
            )}
            <Badge variant="success" size="sm" className="hidden sm:inline-flex">
              <ShieldCheck className="w-3 h-3 mr-0.5 text-emerald-600 dark:text-emerald-400" />
              Local
            </Badge>
          </div>
        </div>

        {/* Title & Description */}
        <h3 className="text-base font-bold text-surface-900 dark:text-surface-100 transition-colors">
          {tool.name}
        </h3>
        <p className="text-xs text-surface-600 dark:text-surface-300 mt-2 line-clamp-2 leading-relaxed">
          {tool.shortDescription}
        </p>

        {/* Key Feature Chips */}
        <div className="mt-4 pt-3 border-t border-surface-200/60 dark:border-surface-800/70 flex flex-wrap gap-1.5">
          {tool.features.slice(0, 2).map((feat, idx) => (
            <span
              key={idx}
              className="text-[11px] text-surface-700 dark:text-surface-300 bg-white/75 dark:bg-surface-900/60 px-2 py-0.5 rounded-md border border-surface-200/70 dark:border-surface-700/60 truncate max-w-full"
            >
              • {feat}
            </span>
          ))}
        </div>
      </div>

      {/* Card Action Link */}
      <div
        className={cn(
          "mt-6 pt-2 flex items-center justify-between text-xs font-semibold transition-colors",
          theme.actionText
        )}
      >
        <span>Open Tool</span>
        <ArrowRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" />
      </div>
    </Link>
  );
};
