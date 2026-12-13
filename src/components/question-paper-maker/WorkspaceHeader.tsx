"use client";

import React, { useRef } from "react";
import {
  FilePlus2,
  FolderOpen,
  Save,
  Undo2,
  Redo2,
  FileText,
  BookOpen,
  Layers,
} from "lucide-react";
import {
  getLanguageDefinition,
  getUiDictionary,
  type LanguageId,
} from "@/lib/question-paper-maker";
import { Button } from "@/components/common/Button";
import { Badge } from "@/components/common/Badge";

export interface WorkspaceHeaderProps {
  interfaceLanguage: LanguageId;
  canUndo: boolean;
  canRedo: boolean;
  isDirty: boolean;
  onNewPaper: () => void;
  onSaveProject: () => void;
  onOpenProjectFile: (file: File) => void;
  isSavingProject?: boolean;
  onOpenQuestionBank: () => void;
  onOpenExamSets: () => void;
  bankCount: number;
  onUndo: () => void;
  onRedo: () => void;
}

export const WorkspaceHeader: React.FC<WorkspaceHeaderProps> = ({
  interfaceLanguage,
  canUndo,
  canRedo,
  isDirty,
  onNewPaper,
  onSaveProject,
  onOpenProjectFile,
  isSavingProject = false,
  onOpenQuestionBank,
  onOpenExamSets,
  bankCount,
  onUndo,
  onRedo,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const ui = getUiDictionary(interfaceLanguage);
  const uiDir = getLanguageDefinition(interfaceLanguage).direction;

  return (
    <header
      dir={uiDir}
      className="w-full bg-white dark:bg-surface-900 border-b border-surface-200 dark:border-surface-800 px-3 sm:px-4 py-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        {/* Title & short description */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-2 rounded-lg bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 border border-brand-200/70 dark:border-brand-800/60 shrink-0">
            <FileText className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm sm:text-base font-semibold text-surface-900 dark:text-surface-100 truncate">
                {ui.appTitle}
              </h2>
              {isDirty && (
                <Badge variant="warning" size="sm">
                  {ui.unsavedBadge}
                </Badge>
              )}
            </div>
            <p className="text-xs text-surface-500 dark:text-surface-400 truncate hidden sm:block">
              {ui.appSubtitle}
            </p>
          </div>
        </div>

        {/* Toolbar actions */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onNewPaper}
            title="Start a new blank question paper"
            className="border-amber-300 bg-amber-50/80 text-amber-800 hover:bg-amber-100 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200 dark:hover:bg-amber-900/50"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            <span>{ui.newPaper}</span>
          </Button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".qpaper,application/json,application/zip"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) {
                onOpenProjectFile(file);
              }
            }}
          />

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            title="Open a saved .qpaper project file from your device"
            aria-label={ui.openProject}
            className="border-blue-300 bg-blue-50/80 text-blue-800 hover:bg-blue-100 dark:border-blue-800/70 dark:bg-blue-950/40 dark:text-blue-200 dark:hover:bg-blue-900/50"
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span className="hidden md:inline">{ui.openProject}</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isSavingProject}
            onClick={onSaveProject}
            title="Save Project downloads an editable copy to your device. This website does not automatically save or upload your question paper."
            aria-label={ui.saveProject}
            className="border-emerald-300 bg-emerald-50/80 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-200 dark:hover:bg-emerald-900/50"
          >
            <Save className="w-3.5 h-3.5" />
            <span className="hidden md:inline">
              {isSavingProject ? "Saving..." : ui.saveProject}
            </span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onOpenQuestionBank}
            title="Open temporary Question Bank (.qbank)"
            className="border-purple-300 bg-purple-50/80 text-purple-800 hover:bg-purple-100 dark:border-purple-800/70 dark:bg-purple-950/40 dark:text-purple-200 dark:hover:bg-purple-900/50"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">
              Bank{bankCount > 0 ? ` (${bankCount})` : ""}
            </span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onOpenExamSets}
            title="Generate Set A / B / C / D"
            className="border-teal-300 bg-teal-50/80 text-teal-800 hover:bg-teal-100 dark:border-teal-800/70 dark:bg-teal-950/40 dark:text-teal-200 dark:hover:bg-teal-900/50"
          >
            <Layers className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Sets</span>
          </Button>

          <div
            className="h-5 w-px bg-surface-200 dark:bg-surface-700 mx-0.5"
            aria-hidden="true"
          />

          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={!canUndo}
            onClick={onUndo}
            title="Undo (Ctrl/Cmd + Z)"
            aria-label={ui.undo}
          >
            <Undo2 className="w-4 h-4" />
            <span className="hidden lg:inline">{ui.undo}</span>
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={!canRedo}
            onClick={onRedo}
            title="Redo (Ctrl/Cmd + Shift + Z or Ctrl + Y)"
            aria-label={ui.redo}
          >
            <Redo2 className="w-4 h-4" />
            <span className="hidden lg:inline">{ui.redo}</span>
          </Button>
        </div>
      </div>
    </header>
  );
};
