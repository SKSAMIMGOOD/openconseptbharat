"use client";

import React from "react";
import { Edit3, Eye, Settings } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export type MobileWorkspaceTabId = "questions" | "preview" | "settings";

export interface MobileWorkspaceTabsProps {
  activeTab: MobileWorkspaceTabId;
  onTabChange: (tab: MobileWorkspaceTabId) => void;
  sectionCount: number;
}

const MOBILE_TABS: readonly {
  id: MobileWorkspaceTabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "questions", label: "Questions", icon: Edit3 },
  { id: "preview", label: "Preview", icon: Eye },
  { id: "settings", label: "Settings", icon: Settings },
];

export const MobileWorkspaceTabs: React.FC<MobileWorkspaceTabsProps> = ({
  activeTab,
  onTabChange,
  sectionCount,
}) => {
  return (
    <div
      role="tablist"
      aria-label="Workspace panels"
      className="lg:hidden grid grid-cols-3 gap-1 p-1 rounded-xl bg-surface-200/80 dark:bg-surface-800 border border-surface-200 dark:border-surface-700"
    >
      {MOBILE_TABS.map((tab) => {
        const Icon = tab.icon;
        const selected = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onTabChange(tab.id)}
            className={cn(
              "flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-medium transition-colors min-h-[40px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500",
              selected
                ? "bg-white dark:bg-surface-900 text-brand-700 dark:text-brand-400 shadow-subtle"
                : "text-surface-600 dark:text-surface-300 hover:text-surface-900 dark:hover:text-surface-100"
            )}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span>
              {tab.label}
              {tab.id === "questions" ? ` (${sectionCount})` : ""}
            </span>
          </button>
        );
      })}
    </div>
  );
};
