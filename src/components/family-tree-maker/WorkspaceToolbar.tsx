"use client";

import React, { useRef } from "react";
import {
  Download,
  FileImage,
  FolderOpen,
  Globe,
  Printer,
  Redo2,
  RotateCcw,
  Save,
  Undo2,
} from "lucide-react";
import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import {
  getFamilyTreeDictionary,
  getSupportedDocumentLanguages,
} from "@/lib/family-tree-maker";
import type { LanguageId } from "@/lib/question-paper-maker/types/language";

interface WorkspaceToolbarProps {
  memberCount: number;
  language: LanguageId;
  canUndo: boolean;
  canRedo: boolean;
  isPrinting?: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onLanguageChange: (language: LanguageId) => void;
  onOpenExport: (format: "pdf" | "png") => void;
  onPrint: () => void;
  onSaveProject: () => void;
  onOpenProjectFile: (file: File) => void;
  onRequestReset: () => void;
}

export const WorkspaceToolbar: React.FC<WorkspaceToolbarProps> = ({
  memberCount,
  language,
  canUndo,
  canRedo,
  isPrinting = false,
  onUndo,
  onRedo,
  onLanguageChange,
  onOpenExport,
  onPrint,
  onSaveProject,
  onOpenProjectFile,
  onRequestReset,
}) => {
  const dict = getFamilyTreeDictionary(language);
  const languages = getSupportedDocumentLanguages();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const hasMembers = memberCount > 0;

  return (
    <div className="rounded-2xl border border-surface-200 dark:border-surface-800 bg-white dark:bg-surface-900 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
      {/* Left: History & Status */}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={!canUndo}
          onClick={onUndo}
          title={dict.actions.undo}
          aria-label={dict.actions.undo}
        >
          <Undo2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{dict.actions.undo}</span>
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={!canRedo}
          onClick={onRedo}
          title={dict.actions.redo}
          aria-label={dict.actions.redo}
        >
          <Redo2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{dict.actions.redo}</span>
        </Button>

        <Badge variant="neutral" size="sm">
          {memberCount} {memberCount === 1 ? "Member" : "Members"}
        </Badge>
      </div>

      {/* Right: Language, Project Backup, Export, Print & Reset */}
      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
        <label className="inline-flex items-center gap-1.5 text-xs text-surface-600 dark:text-surface-300">
          <Globe className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
          <select
            value={language}
            onChange={(e) => onLanguageChange(e.target.value as LanguageId)}
            aria-label={dict.actions.language}
            className="rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-2 py-1 text-xs text-surface-900 dark:text-surface-100"
          >
            {languages.map((lang) => (
              <option key={lang.id} value={lang.id}>
                {lang.englishName} ({lang.nativeName})
              </option>
            ))}
          </select>
        </label>

        {/* Project JSON Backup & Restore */}
        <div className="flex items-center gap-1 pl-1.5 border-l border-surface-200 dark:border-surface-700">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onOpenProjectFile(f);
              e.target.value = "";
            }}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            title="Open Project (.json)"
            aria-label="Open Project"
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Open Project</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!hasMembers}
            onClick={onSaveProject}
            title="Save editable Project backup (.json)"
            aria-label="Save Project"
          >
            <Save className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Save Project</span>
          </Button>
        </div>

        {/* Document Export & Direct Print */}
        <div className="flex items-center gap-1 pl-1.5 border-l border-surface-200 dark:border-surface-700">
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={!hasMembers}
            onClick={() => onOpenExport("pdf")}
            title="Download Print-Ready PDF"
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            <Download className="w-3.5 h-3.5" />
            <span>PDF</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!hasMembers}
            onClick={() => onOpenExport("png")}
            title="Download High-Res PNG"
          >
            <FileImage className="w-3.5 h-3.5" />
            <span>PNG</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            isLoading={isPrinting}
            disabled={!hasMembers || isPrinting}
            onClick={onPrint}
            title="Print Genealogy Document"
          >
            <Printer className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Print</span>
          </Button>
        </div>

        {hasMembers && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onRequestReset}
            className="text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </Button>
        )}
      </div>
    </div>
  );
};
