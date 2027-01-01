"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { ModuleLayout } from "@/components/layout/ModuleLayout";
import { TOOLS } from "@/constants/tools";
import { ResumeData } from "@/types/resume";
import { SAMPLE_RESUME_DATA, EMPTY_RESUME_DATA } from "@/constants/resume-defaults";
import {
  loadSavedResume,
  saveResume,
  clearSavedResume,
  exportResumeAsJson,
  importResumeFromJson,
} from "@/lib/resume/resume-storage";
import { ResumeEditor } from "@/components/resume/ResumeEditor";
import { ResumePreview } from "@/components/resume/ResumePreview";
import { NotificationBanner } from "@/components/common/NotificationBanner";
import { useNotification } from "@/hooks/useNotification";
import { Edit3, Eye, GripVertical, RotateCcw } from "lucide-react";

const DEFAULT_LEFT_WIDTH_PCT = 45;
const MIN_LEFT_WIDTH_PCT = 32;
const MAX_LEFT_WIDTH_PCT = 62;

function clampPanelWidth(pct: number): number {
  return Math.min(MAX_LEFT_WIDTH_PCT, Math.max(MIN_LEFT_WIDTH_PCT, Math.round(pct * 10) / 10));
}

export default function ResumeMakerPage() {
  const tool = TOOLS.find((t) => t.id === "resume-maker")!;
  const { notifications, notify, removeNotification } = useNotification();

  // Initialize resume state from localStorage, or sample data on first visit
  const [resumeData, setResumeData] = useState<ResumeData>(SAMPLE_RESUME_DATA);
  const [isHydrated, setIsHydrated] = useState<boolean>(false);

  // Mobile view switcher: "edit" vs "preview"
  const [mobileTab, setMobileTab] = useState<"edit" | "preview">("edit");

  // Desktop split-panel width percentage (default 45% Editor / 55% Preview)
  const [leftWidthPct, setLeftWidthPct] = useState<number>(DEFAULT_LEFT_WIDTH_PCT);
  const [isDraggingDivider, setIsDraggingDivider] = useState<boolean>(false);
  const workspaceRef = useRef<HTMLDivElement>(null);
  const liveLeftWidthRef = useRef<number>(DEFAULT_LEFT_WIDTH_PCT);

  const applyPanelWidthCss = useCallback((pct: number) => {
    const clamped = clampPanelWidth(pct);
    liveLeftWidthRef.current = clamped;
    if (workspaceRef.current) {
      workspaceRef.current.style.setProperty("--resume-left-width", `${clamped}%`);
    }
    return clamped;
  }, []);

  const handleResetSplit = useCallback(() => {
    const reset = applyPanelWidthCss(DEFAULT_LEFT_WIDTH_PCT);
    setLeftWidthPct(reset);
  }, [applyPanelWidthCss]);

  const handleDividerPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0) return;
      e.preventDefault();
      const container = workspaceRef.current;
      if (!container) return;

      setIsDraggingDivider(true);
      const startRect = container.getBoundingClientRect();

      const onPointerMove = (moveEvent: PointerEvent) => {
        if (startRect.width <= 0) return;
        const rawPct = ((moveEvent.clientX - startRect.left) / startRect.width) * 100;
        applyPanelWidthCss(rawPct);
      };

      const onPointerUp = () => {
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerup", onPointerUp);
        window.removeEventListener("pointercancel", onPointerUp);
        setIsDraggingDivider(false);
        setLeftWidthPct(liveLeftWidthRef.current);
      };

      window.addEventListener("pointermove", onPointerMove);
      window.addEventListener("pointerup", onPointerUp);
      window.addEventListener("pointercancel", onPointerUp);
    },
    [applyPanelWidthCss]
  );

  const handleDividerKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      const step = e.shiftKey ? 5 : 2;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        const next = applyPanelWidthCss(liveLeftWidthRef.current - step);
        setLeftWidthPct(next);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        const next = applyPanelWidthCss(liveLeftWidthRef.current + step);
        setLeftWidthPct(next);
      } else if (e.key === "Home") {
        e.preventDefault();
        handleResetSplit();
      }
    },
    [applyPanelWidthCss, handleResetSplit]
  );

  // Load saved resume from browser storage on mount
  useEffect(() => {
    const saved = loadSavedResume();
    if (saved) {
      setResumeData(saved);
    }
    setIsHydrated(true);
  }, []);

  // Update resume state and persist to local storage
  const handleResumeChange = useCallback((updated: ResumeData) => {
    setResumeData(updated);
    saveResume(updated);
  }, []);

  // Reset to blank resume
  const handleReset = useCallback(() => {
    const confirmed = window.confirm(
      "Are you sure you want to reset your resume? All entered information will be cleared."
    );
    if (!confirmed) return;

    clearSavedResume();
    setResumeData({ ...EMPTY_RESUME_DATA });
    notify({
      type: "info",
      title: "Resume Reset",
      message: "Resume cleared. You can start fresh or load sample data.",
    });
  }, [notify]);

  // Load sample resume data
  const handleLoadSample = useCallback(() => {
    setResumeData({ ...SAMPLE_RESUME_DATA });
    saveResume(SAMPLE_RESUME_DATA);
    notify({
      type: "success",
      title: "Sample Resume Loaded",
      message: "Pre-filled with professional engineering experience, education, and skills.",
    });
  }, [notify]);

  // Export JSON backup
  const handleExportJson = useCallback(() => {
    try {
      const jsonStr = exportResumeAsJson(resumeData);
      const blob = new Blob([jsonStr], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const name = resumeData.personalInfo.fullName
        ? `${resumeData.personalInfo.fullName.trim().replace(/\s+/g, "_")}_Resume.json`
        : "resume-data.json";
      link.href = url;
      link.download = name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);

      notify({
        type: "success",
        title: "JSON Backup Exported",
        message: `Saved local backup file "${name}".`,
      });
    } catch (err) {
      console.error("JSON export error:", err);
      notify({
        type: "error",
        title: "Export Failed",
        message: "Failed to export JSON backup file.",
      });
    }
  }, [resumeData, notify]);

  // Import JSON backup
  const handleImportJson = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const content = e.target?.result as string;
          const imported = importResumeFromJson(content);
          setResumeData(imported);
          saveResume(imported);
          notify({
            type: "success",
            title: "Resume Imported",
            message: `Successfully loaded resume for "${imported.personalInfo.fullName || "User"}".`,
          });
        } catch (err) {
          console.error("JSON import error:", err);
          notify({
            type: "error",
            title: "Import Error",
            message: "The uploaded file is not a valid resume JSON document.",
          });
        }
      };
      reader.readAsText(file);
    },
    [notify]
  );

  return (
    <ModuleLayout tool={tool} fullWidth>
      <NotificationBanner notifications={notifications} onDismiss={removeNotification} />

      {/* Mobile Tab Switcher (< lg screens) */}
      <div className="lg:hidden flex items-center justify-center p-1 bg-surface-200/80 dark:bg-surface-800 rounded-xl mb-5 max-w-sm mx-auto">
        <button
          type="button"
          onClick={() => setMobileTab("edit")}
          className={`flex-1 py-2 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition-all ${
            mobileTab === "edit"
              ? "bg-white dark:bg-surface-900 text-surface-900 dark:text-surface-100 shadow-sm"
              : "text-surface-600 dark:text-surface-400 hover:text-surface-900"
          }`}
        >
          <Edit3 className="w-3.5 h-3.5" />
          <span>Edit Details</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileTab("preview")}
          className={`flex-1 py-2 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition-all ${
            mobileTab === "preview"
              ? "bg-white dark:bg-surface-900 text-surface-900 dark:text-surface-100 shadow-sm"
              : "text-surface-600 dark:text-surface-400 hover:text-surface-900"
          }`}
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Live Preview</span>
        </button>
      </div>

      {/* Main Responsive Split-Panel Workspace (Desktop: 45% / 55% resizable, Mobile: stacked/tabbed) */}
      <div
        ref={workspaceRef}
        style={
          {
            "--resume-left-width": `${leftWidthPct}%`,
          } as React.CSSProperties
        }
        className={`flex flex-col lg:flex-row lg:items-start w-full min-w-0 ${
          isDraggingDivider ? "select-none cursor-col-resize" : ""
        }`}
      >
        {/* Left Panel: Resume Editor Form */}
        <div
          className={`w-full min-w-0 lg:w-[calc(var(--resume-left-width)-0.5rem)] lg:shrink-0 space-y-6 lg:sticky lg:top-20 ${
            mobileTab === "edit" ? "block" : "hidden lg:block"
          }`}
        >
          {isHydrated && (
            <ResumeEditor
              data={resumeData}
              onChange={handleResumeChange}
              onReset={handleReset}
              onLoadSample={handleLoadSample}
              onExportJson={handleExportJson}
              onImportJson={handleImportJson}
            />
          )}
        </div>

        {/* Draggable Vertical Divider (Desktop lg+ only) */}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize editor and preview panels. Use Left and Right arrow keys to adjust, or Home to reset."
          aria-valuemin={MIN_LEFT_WIDTH_PCT}
          aria-valuemax={MAX_LEFT_WIDTH_PCT}
          aria-valuenow={Math.round(leftWidthPct)}
          tabIndex={0}
          onPointerDown={handleDividerPointerDown}
          onKeyDown={handleDividerKeyDown}
          onDoubleClick={handleResetSplit}
          title="Drag to resize panels • Double-click or press Home to reset (45% / 55%)"
          className="hidden lg:flex lg:w-4 lg:shrink-0 lg:self-stretch lg:items-center lg:justify-center group cursor-col-resize focus:outline-none relative py-4"
        >
          {/* Subtle vertical guide line */}
          <div
            className={`w-0.5 h-full max-h-[calc(100vh-9rem)] rounded-full transition-colors ${
              isDraggingDivider
                ? "bg-brand-500"
                : "bg-surface-200 dark:bg-surface-800 group-hover:bg-brand-400 group-focus-visible:bg-brand-500"
            }`}
          />
          {/* Minimal central grip handle */}
          <div
            className={`absolute top-1/2 -translate-y-1/2 flex flex-col items-center justify-center w-4 h-10 rounded-full border shadow-xs transition-all ${
              isDraggingDivider
                ? "bg-brand-600 border-brand-600 text-white scale-110"
                : "bg-white dark:bg-surface-800 border-surface-300 dark:border-surface-700 text-surface-400 group-hover:border-brand-400 group-hover:text-brand-600 group-focus-visible:ring-2 group-focus-visible:ring-brand-500"
            }`}
          >
            <GripVertical className="w-3 h-3" />
          </div>

          {/* Quick reset pill when customized */}
          {Math.abs(leftWidthPct - DEFAULT_LEFT_WIDTH_PCT) >= 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleResetSplit();
              }}
              onPointerDown={(e) => e.stopPropagation()}
              title="Restore default 45% / 55% split"
              aria-label="Restore default panel split"
              className="absolute top-3 left-1/2 -translate-x-1/2 z-10 p-1 rounded-full bg-white dark:bg-surface-800 border border-surface-200 dark:border-surface-700 text-surface-500 hover:text-brand-600 hover:border-brand-300 shadow-sm opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Right Panel: Live Resume Preview */}
        <div
          className={`w-full min-w-0 lg:flex-1 lg:sticky lg:top-20 lg:h-[calc(100vh-6.5rem)] ${
            mobileTab === "preview" ? "block" : "hidden lg:block"
          }`}
        >
          {isHydrated && (
            <ResumePreview
              data={resumeData}
              onNotify={(msg) => notify(msg)}
            />
          )}
        </div>
      </div>
    </ModuleLayout>
  );
}
