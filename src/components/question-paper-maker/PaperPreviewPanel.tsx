"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlertTriangle,
  Maximize2,
  Minimize2,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  RotateCcw,
} from "lucide-react";
import {
  getUiDictionary,
  type AnswerKeyLayoutMode,
  type AnswerKeySummary,
  type DocumentLayout,
  type ExportFormat,
  type LanguageId,
  type ManualAnswerLineObject,
  type ManualCanvasObject,
  type ManualTextBoxObject,
  type QuestionPaperDocument,
  type WorkspaceEditingMode,
} from "@/lib/question-paper-maker";
import { Badge } from "@/components/common/Badge";
import { PreviewToolbar } from "./PreviewToolbar";
import { PaperPreviewStage } from "./PaperPreviewStage";
import { ExportToolbar, type SamplePaperChoice } from "./ExportToolbar";
import {
  ManualEditingToolbar,
  type PreviewSelectionTarget,
} from "./ManualEditingToolbar";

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
  workspaceMode?: WorkspaceEditingMode;
  onChangeWorkspaceMode?: (mode: WorkspaceEditingMode) => void;
  insertScope?: "question" | "page";
  hasActiveQuestion?: boolean;
  selectedTarget?: PreviewSelectionTarget | null;
  editingTarget?: PreviewSelectionTarget | null;
  manualObjectsById?: ReadonlyMap<string, ManualCanvasObject>;
  onChangeInsertScope?: (scope: "question" | "page") => void;
  onAddTextBox?: () => void;
  onAddAnswerLine?: () => void;
  onRequestResetAllManual?: () => void;
  onSelectTarget?: (target: PreviewSelectionTarget | null) => void;
  onStartDirectTextEdit?: (target: PreviewSelectionTarget) => void;
  onCommitDirectTextEdit?: (
    target: PreviewSelectionTarget,
    newText: string
  ) => void;
  onCancelDirectTextEdit?: () => void;
  onCommitImageTransform?: (
    sectionId: string,
    questionId: string,
    attachmentId: string,
    region: { xMm: number; yMm: number; widthMm: number; heightMm: number }
  ) => void;
  onCommitManualObjectTransform?: (
    scope: "question" | "page",
    sectionId: string | undefined,
    questionId: string | undefined,
    objectId: string,
    patch: { xMm: number; yMm: number; widthMm?: number; heightMm?: number }
  ) => void;
  onUpdateSelectedImage?: (patch: {
    xMm?: number;
    yMm?: number;
    widthMm?: number;
    heightMm?: number;
    zIndex?: number;
  }) => void;
  onResetSelectedImage?: () => void;
  onUpdateSelectedManualObject?: (
    patch: Partial<ManualTextBoxObject> | Partial<ManualAnswerLineObject>
  ) => void;
  onDuplicateSelectedManualObject?: () => void;
  onDeleteSelectedManualObject?: () => void;
  leftCollapsed?: boolean;
  rightCollapsed?: boolean;
  onToggleLeftCollapse?: () => void;
  onToggleRightCollapse?: () => void;
  isLayoutCustomized?: boolean;
  onResetWorkspaceLayout?: () => void;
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
  workspaceMode = "automatic",
  onChangeWorkspaceMode,
  insertScope = "question",
  hasActiveQuestion = false,
  selectedTarget = null,
  editingTarget = null,
  manualObjectsById,
  onChangeInsertScope,
  onAddTextBox,
  onAddAnswerLine,
  onRequestResetAllManual,
  onSelectTarget,
  onStartDirectTextEdit,
  onCommitDirectTextEdit,
  onCancelDirectTextEdit,
  onCommitImageTransform,
  onCommitManualObjectTransform,
  onUpdateSelectedImage,
  onResetSelectedImage,
  onUpdateSelectedManualObject,
  onDuplicateSelectedManualObject,
  onDeleteSelectedManualObject,
  leftCollapsed = false,
  rightCollapsed = false,
  onToggleLeftCollapse,
  onToggleRightCollapse,
  isLayoutCustomized = false,
  onResetWorkspaceLayout,
}) => {
  const ui = getUiDictionary(interfaceLanguage);
  const totalPages = documentLayout.pages.length;
  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const fullscreenBtnRef = useRef<HTMLButtonElement | null>(null);
  const wasFullscreenRef = useRef<boolean>(false);
  const [mounted, setMounted] = useState(false);
  const [fitMode, setFitMode] = useState<"fit-page" | "fit-width" | "manual">(
    "fit-page"
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  // Lock background page scroll & manage focus on fullscreen open/close
  useEffect(() => {
    if (typeof window === "undefined" || !window.document) return;
    const domDoc = window.document;
    if (isFullscreen) {
      wasFullscreenRef.current = true;
      const prevOverflow = domDoc.body.style.overflow;
      domDoc.body.style.overflow = "hidden";
      // Move focus to the Exit Fullscreen button inside the portal
      const raf = requestAnimationFrame(() => {
        fullscreenBtnRef.current?.focus();
      });
      return () => {
        cancelAnimationFrame(raf);
        domDoc.body.style.overflow = prevOverflow;
      };
    } else if (wasFullscreenRef.current) {
      wasFullscreenRef.current = false;
      requestAnimationFrame(() => {
        fullscreenBtnRef.current?.focus();
      });
    }
  }, [isFullscreen]);

  // Escape key closes fullscreen (respecting active inline text editor or selected object)
  useEffect(() => {
    if (!isFullscreen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (e.isComposing || e.keyCode === 229) return;
      const target = e.target;
      if (
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (editingTarget || selectedTarget) return;
      e.preventDefault();
      onToggleFullscreen();
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [isFullscreen, editingTarget, selectedTarget, onToggleFullscreen]);

  const pageGeometry =
    (documentLayout.pages[currentPageIndex] ?? documentLayout.pages[0])
      ?.geometry;

  const computeAndApplyFit = useCallback(
    (mode: "fit-page" | "fit-width") => {
      const el = stageContainerRef.current;
      if (!el || !pageGeometry) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const availW = Math.max(140, rect.width - 28);
      const availH = Math.max(160, rect.height - 28);
      const baseW = 620;
      const baseH = baseW * (pageGeometry.heightMm / pageGeometry.widthMm);

      const widthZoom = availW / baseW;
      const pageZoom = Math.min(availW / baseW, availH / baseH);
      const raw = mode === "fit-width" ? widthZoom : pageZoom;
      const clamped = Math.max(
        0.3,
        Math.min(2.2, Math.floor(raw * 100) / 100)
      );
      if (Math.abs(clamped - zoom) >= 0.01) {
        onZoomChange(clamped);
      }
    },
    [onZoomChange, pageGeometry, zoom]
  );

  useEffect(() => {
    if (fitMode === "manual") return;
    const el = stageContainerRef.current;
    if (!el) return;

    computeAndApplyFit(fitMode);
    if (typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(() => {
      computeAndApplyFit(fitMode);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [fitMode, computeAndApplyFit, workspaceMode, selectedTarget]);

  const panelContent = (
    <section
      role={isFullscreen ? "dialog" : undefined}
      aria-modal={isFullscreen ? true : undefined}
      aria-label={isFullscreen ? "Fullscreen Question Paper Preview" : ui.previewTitle}
      className={
        isFullscreen
          ? "fixed inset-0 z-[60] flex flex-col w-screen h-[100dvh] min-h-0 bg-white dark:bg-surface-900 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] overflow-hidden"
          : "flex flex-col h-full min-h-0 min-w-0 bg-white dark:bg-surface-900 rounded-xl border border-slate-200/90 dark:border-surface-800 shadow-subtle overflow-hidden"
      }
    >
      {/* Compact Preview header */}
      <div className="px-2.5 py-1.5 border-b border-slate-200 dark:border-surface-800 bg-slate-50/70 dark:bg-surface-900 flex flex-wrap items-center justify-between gap-1.5 shrink-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          {!isFullscreen && onToggleLeftCollapse && (
            <button
              type="button"
              onClick={onToggleLeftCollapse}
              title={
                leftCollapsed
                  ? "Expand Question Editor"
                  : "Collapse Question Editor"
              }
              aria-label={
                leftCollapsed
                  ? "Expand Question Editor"
                  : "Collapse Question Editor"
              }
              className="hidden lg:inline-flex p-1 rounded text-surface-500 hover:text-surface-900 dark:hover:text-surface-100 hover:bg-surface-200/60 dark:hover:bg-surface-800"
            >
              {leftCollapsed ? (
                <PanelLeftOpen className="w-3.5 h-3.5" />
              ) : (
                <PanelLeftClose className="w-3.5 h-3.5" />
              )}
            </button>
          )}
          <h2 className="text-xs font-semibold text-surface-900 dark:text-surface-100">
            {ui.previewTitle}
          </h2>
          <Badge variant="brand" size="sm">
            {document.pageLayout.paperSize} ·{" "}
            {document.pageLayout.orientation === "portrait"
              ? "Portrait"
              : "Landscape"}{" "}
            · {totalPages}p
          </Badge>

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

          {outputMode === "paper" && onChangeWorkspaceMode && (
            <div
              role="group"
              aria-label="Workspace layout mode"
              className="inline-flex rounded-md border border-indigo-200 dark:border-indigo-800 overflow-hidden text-[11px]"
            >
              <button
                type="button"
                onClick={() => onChangeWorkspaceMode("automatic")}
                className={`px-2 py-0.5 font-medium ${
                  workspaceMode === "automatic"
                    ? "bg-indigo-600 text-white"
                    : "bg-white dark:bg-surface-900 text-surface-600 dark:text-surface-300"
                }`}
              >
                Auto Layout
              </button>
              <button
                type="button"
                onClick={() => onChangeWorkspaceMode("manual")}
                className={`px-2 py-0.5 font-medium ${
                  workspaceMode === "manual"
                    ? "bg-indigo-600 text-white"
                    : "bg-white dark:bg-surface-900 text-surface-600 dark:text-surface-300"
                }`}
              >
                Manual Edit
              </button>
            </div>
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

        <div className="flex items-center gap-1">
          {!isFullscreen && isLayoutCustomized && onResetWorkspaceLayout && (
            <button
              type="button"
              onClick={onResetWorkspaceLayout}
              title="Reset workspace panel layout (22% / 56% / 22%)"
              className="hidden lg:inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-medium text-surface-600 dark:text-surface-300 hover:bg-surface-200/70 dark:hover:bg-surface-800"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Layout</span>
            </button>
          )}
          <button
            ref={fullscreenBtnRef}
            type="button"
            onClick={onToggleFullscreen}
            aria-label={
              isFullscreen ? "Exit fullscreen preview" : "Enter fullscreen preview"
            }
            title={isFullscreen ? "Exit fullscreen (Esc)" : "Fullscreen preview"}
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
              isFullscreen
                ? "bg-rose-600 hover:bg-rose-700 text-white"
                : "text-surface-600 dark:text-surface-300 hover:bg-surface-100 dark:hover:bg-surface-800"
            }`}
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="w-3.5 h-3.5" />
                <span>Exit Fullscreen</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Fullscreen</span>
              </>
            )}
          </button>
          {!isFullscreen && onToggleRightCollapse && (
            <button
              type="button"
              onClick={onToggleRightCollapse}
              title={
                rightCollapsed
                  ? "Expand Exam Settings"
                  : "Collapse Exam Settings"
              }
              aria-label={
                rightCollapsed
                  ? "Expand Exam Settings"
                  : "Collapse Exam Settings"
              }
              className="hidden lg:inline-flex p-1 rounded text-surface-500 hover:text-surface-900 dark:hover:text-surface-100 hover:bg-surface-200/60 dark:hover:bg-surface-800"
            >
              {rightCollapsed ? (
                <PanelRightOpen className="w-3.5 h-3.5" />
              ) : (
                <PanelRightClose className="w-3.5 h-3.5" />
              )}
            </button>
          )}
        </div>
      </div>

      <PreviewToolbar
        currentPageIndex={currentPageIndex}
        totalPages={totalPages}
        zoom={zoom}
        fitMode={fitMode}
        onPageChange={onPageChange}
        onZoomChange={(nextZoom) => {
          setFitMode("manual");
          onZoomChange(nextZoom);
        }}
        onFitWidth={() => {
          setFitMode("fit-width");
          computeAndApplyFit("fit-width");
        }}
        onFitPage={() => {
          setFitMode("fit-page");
          computeAndApplyFit("fit-page");
        }}
      />

      {outputMode === "paper" &&
        workspaceMode === "manual" &&
        onChangeInsertScope &&
        onAddTextBox &&
        onAddAnswerLine &&
        onRequestResetAllManual &&
        onStartDirectTextEdit &&
        onUpdateSelectedImage &&
        onResetSelectedImage &&
        onUpdateSelectedManualObject &&
        onDuplicateSelectedManualObject &&
        onDeleteSelectedManualObject && (
          <ManualEditingToolbar
            insertScope={insertScope}
            hasActiveQuestion={hasActiveQuestion}
            selectedTarget={selectedTarget}
            onChangeInsertScope={onChangeInsertScope}
            onAddTextBox={onAddTextBox}
            onAddAnswerLine={onAddAnswerLine}
            onRequestResetAllManual={onRequestResetAllManual}
            onStartDirectTextEdit={onStartDirectTextEdit}
            onUpdateSelectedImage={onUpdateSelectedImage}
            onResetSelectedImage={onResetSelectedImage}
            onUpdateSelectedManualObject={onUpdateSelectedManualObject}
            onDuplicateSelectedManualObject={onDuplicateSelectedManualObject}
            onDeleteSelectedManualObject={onDeleteSelectedManualObject}
          />
        )}

      <PaperPreviewStage
        documentLayout={documentLayout}
        currentPageIndex={currentPageIndex}
        zoom={zoom}
        containerRef={stageContainerRef}
        fitMode={fitMode}
        logoObjectUrl={logoObjectUrl}
        getAssetObjectUrl={getAssetObjectUrl}
        workspaceMode={outputMode === "paper" ? workspaceMode : "automatic"}
        selectedTarget={selectedTarget}
        editingTarget={editingTarget}
        manualObjectsById={manualObjectsById}
        onSelectTarget={onSelectTarget}
        onStartDirectTextEdit={onStartDirectTextEdit}
        onCommitDirectTextEdit={onCommitDirectTextEdit}
        onCancelDirectTextEdit={onCancelDirectTextEdit}
        onCommitImageTransform={onCommitImageTransform}
        onCommitManualObjectTransform={onCommitManualObjectTransform}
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

  if (isFullscreen && mounted && typeof window !== "undefined" && window.document?.body) {
    return createPortal(panelContent, window.document.body);
  }

  return panelContent;
};
