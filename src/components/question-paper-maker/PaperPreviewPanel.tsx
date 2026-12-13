"use client";

import React from "react";
import { AlertTriangle, Maximize2, Minimize2 } from "lucide-react";
import {
  getUiDictionary,
  type AnswerKeyLayoutMode,
  type AnswerKeySummary,
  type DocumentLayout,
  type ExportFormat,
  type LanguageId,
  type QuestionPaperDocument,
} from "@/lib/question-paper-maker";
import { Badge } from "@/components/common/Badge";
import { PreviewToolbar } from "./PreviewToolbar";
import { PaperPreviewStage } from "./PaperPreviewStage";
import { ExportToolbar, type SamplePaperChoice } from "./ExportToolbar";

export interface PaperPreviewPanelProps {
  document: QuestionPaperDocument;
  documentLayout: DocumentLayout;
  currentPageIndex: number;
  interfaceLanguage: LanguageId;
  zoom: number;
  logoObjectUrl?: string;
  getAssetObjectUrl?: (assetId: string) => string | undefined;
  isFullscreen: boolean;
  outputMode: "paper" | "answer-key";
  answerKeyMode: AnswerKeyLayoutMode;
  answerKeySummary?: AnswerKeySummary;
  activeSetLabel?: string | null;
  onChangeOutputMode: (mode: "paper" | "answer-key") => void;
  onChangeAnswerKeyMode: (mode: AnswerKeyLayoutMode) => void;
  onExitSetPreview?: () => void;
  onPageChange: (nextIndex: number) => void;
  onZoomChange: (zoom: number) => void;
  onToggleFullscreen: () => void;
  onLoadSample: (sample: SamplePaperChoice) => void;
  onOpenExport: (format: ExportFormat) => void;
  onPrint: () => void;
  isPrinting?: boolean;
}

export const PaperPreviewPanel: React.FC<PaperPreviewPanelProps> = ({
  document,
  documentLayout,
  currentPageIndex,
  interfaceLanguage,
  zoom,
  logoObjectUrl,
  getAssetObjectUrl,
  isFullscreen,
  outputMode,
  answerKeyMode,
  answerKeySummary,
  activeSetLabel,
  onChangeOutputMode,
  onChangeAnswerKeyMode,
  onExitSetPreview,
  onPageChange,
  onZoomChange,
  onToggleFullscreen,
  onLoadSample,
  onOpenExport,
  onPrint,
  isPrinting = false,
}) => {
  const ui = getUiDictionary(interfaceLanguage);
  const totalPages = documentLayout.pages.length;

  return (
    <section
      aria-label={ui.previewTitle}
      className={
        isFullscreen
          ? "fixed inset-0 z-40 flex flex-col min-h-0 bg-white dark:bg-surface-900"
          : "flex flex-col h-full min-h-0 min-w-0 bg-white dark:bg-surface-900 rounded-xl border border-slate-200/90 dark:border-surface-800 shadow-subtle overflow-hidden"
      }
    >
      {/* Preview header */}
      <div className="px-3.5 py-2.5 border-b border-slate-200 dark:border-surface-800 bg-slate-50/70 dark:bg-surface-900 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 flex-wrap">
          <h2 className="text-sm font-semibold text-surface-900 dark:text-surface-100">
            {ui.previewTitle}
          </h2>
          <Badge variant="brand" size="sm">
            {document.pageLayout.paperSize}
          </Badge>
          <Badge variant="neutral" size="sm">
            {document.pageLayout.orientation === "portrait"
              ? "Portrait"
              : "Landscape"}
          </Badge>
          <span className="text-xs text-surface-500 dark:text-surface-400">
            {totalPages} {totalPages === 1 ? "Page" : "Pages"}
          </span>

          {activeSetLabel && (
            <div className="inline-flex items-center gap-1">
              <Badge variant="warning" size="sm">
                Previewing {activeSetLabel}
              </Badge>
              {onExitSetPreview && (
                <button
                  type="button"
                  onClick={onExitSetPreview}
                  className="text-[11px] font-medium text-brand-600 hover:underline"
                >
                  Exit
                </button>
              )}
            </div>
          )}

          <div className="inline-flex rounded-md border border-surface-200 dark:border-surface-700 overflow-hidden text-[11px]">
            <button
              type="button"
              onClick={() => onChangeOutputMode("paper")}
              className={`px-2 py-0.5 font-medium ${
                outputMode === "paper"
                  ? "bg-brand-600 text-white"
                  : "bg-white dark:bg-surface-900 text-surface-600 dark:text-surface-300"
              }`}
            >
              Question Paper
            </button>
            <button
              type="button"
              onClick={() => onChangeOutputMode("answer-key")}
              className={`px-2 py-0.5 font-medium ${
                outputMode === "answer-key"
                  ? "bg-amber-600 text-white"
                  : "bg-white dark:bg-surface-900 text-surface-600 dark:text-surface-300"
              }`}
            >
              Answer Key
            </button>
          </div>

          {outputMode === "answer-key" && (
            <select
              aria-label="Answer key layout mode"
              value={answerKeyMode}
              onChange={(e) =>
                onChangeAnswerKeyMode(e.target.value as AnswerKeyLayoutMode)
              }
              className="h-6 px-1.5 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-[11px]"
            >
              <option value="compact">Compact Key</option>
              <option value="detailed">Detailed Key</option>
            </select>
          )}

          {outputMode === "answer-key" && answerKeySummary && (
            <span className="text-[11px] text-amber-700 dark:text-amber-400">
              Answers: {answerKeySummary.answersProvided}/{answerKeySummary.totalQuestions}
            </span>
          )}

          {documentLayout.warnings.length > 0 && (
            <span
              title={documentLayout.warnings.map((w) => w.message).join(" ")}
              className="inline-flex items-center gap-1 text-[11px] text-amber-600 dark:text-amber-400"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              {documentLayout.warnings.length}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleFullscreen}
          aria-label={
            isFullscreen ? "Exit fullscreen preview" : "Enter fullscreen preview"
          }
          title={isFullscreen ? "Exit fullscreen" : "Fullscreen preview"}
          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium text-surface-600 dark:text-surface-300 hover:bg-surface-100 dark:hover:bg-surface-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
        >
          {isFullscreen ? (
            <>
              <Minimize2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Exit Fullscreen</span>
            </>
          ) : (
            <>
              <Maximize2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Fullscreen</span>
            </>
          )}
        </button>
      </div>

      <PreviewToolbar
        currentPageIndex={currentPageIndex}
        totalPages={totalPages}
        zoom={zoom}
        onPageChange={onPageChange}
        onZoomChange={onZoomChange}
        onFitWidth={() => onZoomChange(1)}
        onFitPage={() => onZoomChange(0.8)}
      />

      <PaperPreviewStage
        documentLayout={documentLayout}
        currentPageIndex={currentPageIndex}
        zoom={zoom}
        logoObjectUrl={logoObjectUrl}
        getAssetObjectUrl={getAssetObjectUrl}
      />

      <ExportToolbar
        onLoadSample={onLoadSample}
        onOpenExport={onOpenExport}
        onPrint={onPrint}
        isLayoutReady={totalPages > 0}
        isPrinting={isPrinting}
      />
    </section>
  );
};
