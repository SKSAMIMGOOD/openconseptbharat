/* eslint-disable @next/next/no-img-element */
"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Sparkles,
  ShieldCheck,
  UploadCloud,
  RefreshCw,
  Trash2,
  AlertCircle,
  Maximize2,
  Crop as CropIcon,
  Sliders,
  Printer,
  CheckCircle2,
  FileImage,
  ArrowRight,
  Plus,
  Download,
  Eye,
  Info,
  ChevronDown,
  FolderOpen,
  LayoutGrid,
  RotateCcw,
  RotateCw,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import {
  useDocumentStraightener,
  DOCUMENT_STRAIGHTENER_DEF,
} from "@/hooks/useDocumentStraightener";
import { PerspectiveCropEditor } from "./PerspectiveCropEditor";
import { DocumentSideWorkspace } from "@/components/document-studio/DocumentSideWorkspace";
import { DocumentEnhancementPanel } from "@/components/document-studio/DocumentEnhancementPanel";
import { DocumentPrintSettingsPanel } from "@/components/document-studio/DocumentPrintSettingsPanel";
import { DocumentLightboxModal } from "@/components/document-studio/DocumentLightboxModal";
import {
  useDocumentPrintStudioController,
  DocumentPrintStudioSidebarControls,
  DocumentPrintStudioLayoutPreview,
} from "@/components/document-studio/DocumentPrintStudio";
import {
  DEFAULT_PRINT_STUDIO_STATE,
  isEnhancementActive,
  type DocumentSide,
} from "@/types/document-studio";
import type { AspectRatioPreset } from "@/types/document-straightener";
import { useNotification } from "@/hooks/useNotification";
import { NotificationBanner } from "@/components/common/NotificationBanner";

const DEFAULT_STICKY_TOP_PX = 76;
const BOTTOM_VIEWPORT_GUTTER_PX = 16;
const MIN_PANE_HEIGHT_PX = 360;

function formatAspectPresetLabel(preset: AspectRatioPreset): string {
  if (preset === "cr80") return "CR80 (85.6×54.0 mm)";
  if (preset === "a4") return "A4 (210×297 mm)";
  return "Natural Aspect";
}

export const DocumentStraightenerWorkspace: React.FC = () => {
  const frontFileInputRef = useRef<HTMLInputElement>(null);
  const backFileInputRef = useRef<HTMLInputElement>(null);
  const sidebarRef = useRef<HTMLDivElement>(null);
  const enhanceSectionRef = useRef<HTMLDivElement>(null);
  const printSettingsSectionRef = useRef<HTMLDivElement>(null);

  const [isDragOver, setIsDragOver] = useState(false);
  const { notifications, notify, removeNotification } = useNotification();
  const hasShownLeaveReminderRef = useRef(false);

  // Sidebar collapsible panel states
  const [isSourceGroupOpen, setIsSourceGroupOpen] = useState(true);
  const [showDocSpecs, setShowDocSpecs] = useState(false);
  const [activeEnhanceSide, setActiveEnhanceSide] = useState<DocumentSide>("front");
  const [isEnhancePanelOpen, setIsEnhancePanelOpen] = useState(true);
  const [activePrintSide, setActivePrintSide] = useState<DocumentSide>("front");
  const [isPrintPanelOpen, setIsPrintPanelOpen] = useState(false);
  const [isPreviewAdjustOpen, setIsPreviewAdjustOpen] = useState(true);
  const [previewAdjustSide, setPreviewAdjustSide] = useState<DocumentSide>("front");
  const [isPrintStudioSettingsOpen, setIsPrintStudioSettingsOpen] = useState(true);
  const [lightboxSide, setLightboxSide] = useState<DocumentSide | null>(null);

  // Dynamic sticky header offset and scrollable sidebar height
  const [layoutMetrics, setLayoutMetrics] = useState<{
    stickyTop: number;
    paneHeight: number | null;
  }>({
    stickyTop: DEFAULT_STICKY_TOP_PX,
    paneHeight: null,
  });

  useEffect(() => {
    if (typeof window === "undefined") return;

    const updateMetrics = () => {
      const headerEl = document.querySelector("header");
      const headerHeight = headerEl
        ? Math.round(headerEl.getBoundingClientRect().height)
        : 64;
      const stickyTop = Math.max(16, headerHeight + 12);
      const viewportHeight = Math.round(
        window.visualViewport?.height ?? window.innerHeight
      );
      const paneHeight = Math.max(
        MIN_PANE_HEIGHT_PX,
        viewportHeight - stickyTop - BOTTOM_VIEWPORT_GUTTER_PX
      );

      setLayoutMetrics((prev) =>
        prev.stickyTop === stickyTop && prev.paneHeight === paneHeight
          ? prev
          : { stickyTop, paneHeight }
      );
    };

    updateMetrics();
    window.addEventListener("resize", updateMetrics, { passive: true });
    window.visualViewport?.addEventListener("resize", updateMetrics, {
      passive: true,
    });

    const headerEl = document.querySelector("header");
    let headerObserver: ResizeObserver | null = null;
    if (headerEl && typeof ResizeObserver !== "undefined") {
      headerObserver = new ResizeObserver(updateMetrics);
      headerObserver.observe(headerEl);
    }

    return () => {
      window.removeEventListener("resize", updateMetrics);
      window.visualViewport?.removeEventListener("resize", updateMetrics);
      headerObserver?.disconnect();
    };
  }, []);

  const {
    front,
    back,
    frontSideResult,
    backSideResult,
    frontSourceFile,
    backSourceFile,
    activeCropSide,
    showBackPrompt,
    printStudioState,
    isProcessing,
    statusMessage,
    hasAnyPhoto,
    isFrontDone,
    isBackDone,
    uploadSidePhoto,
    confirmSideCrop,
    reopenCropEditor,
    cancelCropEditor,
    skipBackSide,
    setSideEnhancement,
    resetSideEnhancements,
    setSidePrintSettings,
    setAllPrintSettings,
    rotateSide,
    zoomSide,
    toggleSideActiveView,
    toggleSideBeforeAfter,
    resetSideCrop,
    resetBothCrops,
    runAutoDetectAll,
    downloadSideImage,
    setPrintStudioMode,
    setPrintStudioArrangement,
    setPrintLayoutSettings,
    clearAll,
  } = useDocumentStraightener();

  // Keep previewAdjustSide valid if back side is cleared
  useEffect(() => {
    if (!isBackDone && previewAdjustSide === "back") {
      setPreviewAdjustSide("front");
    }
    if (!isBackDone && activeEnhanceSide === "back") {
      setActiveEnhanceSide("front");
    }
    if (!isBackDone && activePrintSide === "back") {
      setActivePrintSide("front");
    }
  }, [isBackDone, previewAdjustSide, activeEnhanceSide, activePrintSide]);

  // Show one-time non-intrusive save-before-leaving toast & protect against accidental tab close
  useEffect(() => {
    if (!isFrontDone) {
      hasShownLeaveReminderRef.current = false;
      return;
    }

    if (!hasShownLeaveReminderRef.current) {
      hasShownLeaveReminderRef.current = true;
      notify({
        id: "straightener-save-reminder",
        type: "info",
        title: "All done? 😃 Download or share your document before leaving. We don't store your files!",
        duration: 7000,
      });
    }

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isFrontDone, notify]);

  // Shared Print Studio controller syncing sidebar settings (Groups E & F) with full-width Layout Preview
  const printStudioController = useDocumentPrintStudioController({
    state: printStudioState || DEFAULT_PRINT_STUDIO_STATE,
    front: frontSideResult,
    back: backSideResult,
    docDef: DOCUMENT_STRAIGHTENER_DEF,
    isSingleSided: !isBackDone,
    source: frontSourceFile,
    onModeChange: setPrintStudioMode,
    onArrangementChange: setPrintStudioArrangement,
    onLayoutChange: setPrintLayoutSettings,
  });

  const scrollSidebarTo = (targetRef: React.RefObject<HTMLDivElement | null>) => {
    const container = sidebarRef.current;
    const target = targetRef.current;
    if (!target) return;

    if (container && container.scrollHeight > container.clientHeight) {
      const containerRect = container.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      const nextTop = container.scrollTop + (targetRect.top - containerRect.top) - 8;
      container.scrollTo({ top: Math.max(0, nextTop), behavior: "smooth" });
    } else {
      target.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  };

  const handleFocusEnhancePanel = (side: DocumentSide) => {
    setActiveEnhanceSide(side);
    setIsEnhancePanelOpen(true);
    setTimeout(() => scrollSidebarTo(enhanceSectionRef), 40);
  };

  const handleFocusPrintPanel = (side: DocumentSide) => {
    setActivePrintSide(side);
    setIsPrintPanelOpen(true);
    setTimeout(() => scrollSidebarTo(printSettingsSectionRef), 40);
  };

  // File Upload Handlers
  const handleFrontFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      uploadSidePhoto("front", file);
    }
    e.target.value = "";
  };

  const handleBackFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      uploadSidePhoto("back", file);
    }
    e.target.value = "";
  };

  const handleFrontDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("image/")) {
      uploadSidePhoto("front", file);
    }
  };

  const cssVars = {
    "--studio-sticky-top": `${layoutMetrics.stickyTop}px`,
    "--studio-pane-height":
      layoutMetrics.paneHeight !== null
        ? `${layoutMetrics.paneHeight}px`
        : `calc(100dvh - ${layoutMetrics.stickyTop + BOTTOM_VIEWPORT_GUTTER_PX}px)`,
  } as React.CSSProperties;

  // Group D active side preview values
  const adjustSideResult = previewAdjustSide === "front" ? frontSideResult : backSideResult;
  const adjustSideState = previewAdjustSide === "front" ? front : back;
  const adjustSideTitle = previewAdjustSide === "front" ? "Front Side" : "Back Side";
  const isAdjustCropped =
    adjustSideResult.isCropped && Boolean(adjustSideResult.croppedPreviewUrl);
  const isAdjustViewingOriginal =
    adjustSideResult.activeView === "original" && isAdjustCropped;
  const isAdjustViewingBefore =
    Boolean(adjustSideResult.showBefore) && isAdjustCropped;
  const hasAdjustEnhancements = isEnhancementActive(adjustSideResult.enhancements);

  // Lightbox resolution
  const lightboxSideResult =
    lightboxSide === "front"
      ? frontSideResult
      : lightboxSide === "back"
        ? backSideResult
        : null;
  const lightboxSourceFile =
    lightboxSide === "front"
      ? frontSourceFile
      : lightboxSide === "back"
        ? backSourceFile
        : null;
  const lightboxIsCropped = Boolean(
    lightboxSideResult?.isCropped && lightboxSideResult.croppedPreviewUrl
  );
  const lightboxIsOriginal =
    lightboxSideResult?.activeView === "original" && lightboxIsCropped;
  const lightboxIsBefore =
    Boolean(lightboxSideResult?.showBefore) && lightboxIsCropped;
  const lightboxHasEnhancements = isEnhancementActive(
    lightboxSideResult?.enhancements
  );
  const lightboxImageUrl = lightboxSideResult
    ? lightboxIsCropped && !lightboxIsOriginal
      ? lightboxIsBefore ||
        !lightboxSideResult.enhancedPreviewUrl ||
        !lightboxHasEnhancements
        ? lightboxSideResult.croppedPreviewUrl!
        : lightboxSideResult.enhancedPreviewUrl!
      : lightboxSourceFile?.previewUrl || null
    : null;
  const lightboxDimensions =
    lightboxSideResult &&
    lightboxIsCropped &&
    !lightboxIsOriginal &&
    lightboxSideResult.croppedDimensions
      ? lightboxSideResult.croppedDimensions
      : lightboxSourceFile?.dimensions || null;

  return (
    <div style={cssVars} className="w-full space-y-5">
      <NotificationBanner
        notifications={notifications}
        onDismiss={removeNotification}
      />
      {/* Hidden File Inputs */}
      <input
        ref={frontFileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFrontFileChange}
        className="hidden"
      />
      <input
        ref={backFileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleBackFileChange}
        className="hidden"
      />

      {/* Modal Perspective Crop Editor (Phase 1 Precision Magnifier preserved) */}
      {activeCropSide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-surface-950/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-5xl">
            <PerspectiveCropEditor
              side={activeCropSide}
              sideTitle={
                activeCropSide === "front" ? "Front Side Document" : "Back Side Document"
              }
              previewUrl={
                (activeCropSide === "front" ? front.previewUrl : back.previewUrl) || ""
              }
              initialQuad={activeCropSide === "front" ? front.quad : back.quad}
              initialRotation={
                activeCropSide === "front" ? front.rotation : back.rotation
              }
              initialAspectRatioPreset={
                activeCropSide === "front"
                  ? front.aspectRatioPreset
                  : back.aspectRatioPreset
              }
              isLoading={isProcessing}
              onConfirm={({ quad, rotation, aspectRatioPreset }) => {
                confirmSideCrop(activeCropSide, quad, rotation, aspectRatioPreset);
              }}
              onCancel={cancelCropEditor}
            />
          </div>
        </div>
      )}

      {/* Initial Upload Dropzone View (when Front Side not yet confirmed) */}
      {!isFrontDone && (
        <div className="max-w-5xl mx-auto space-y-6">
          {/* Header & Privacy Banner */}
          <div className="bg-white dark:bg-surface-900 rounded-2xl border border-surface-200 dark:border-surface-800 p-5 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center border border-brand-200 dark:border-brand-800">
                  <Maximize2 className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-surface-900 dark:text-surface-100 tracking-tight flex items-center gap-2 flex-wrap">
                    <span>Document Straightener</span>
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-brand-100 dark:bg-brand-950 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800">
                      Perspective Correction
                    </span>
                  </h2>
                  <p className="text-xs text-surface-500 dark:text-surface-400 mt-0.5">
                    Convert crooked, perspective-distorted mobile &amp; WhatsApp photos into clean, straight rectangular documents.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="flex items-center gap-2 text-xs text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 px-3 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Zero-Upload In-Memory Warping</span>
                </div>

                {hasAnyPhoto && (
                  <button
                    type="button"
                    onClick={clearAll}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition-colors border border-rose-200 dark:border-rose-900/60"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Start Over</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Upload Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Front Side Upload Box */}
            <div
              onClick={() => frontFileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragOver(true);
              }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={handleFrontDrop}
              className={cn(
                "group relative cursor-pointer flex flex-col items-center justify-center p-8 sm:p-12 rounded-2xl border-2 border-dashed bg-white dark:bg-surface-900 transition-all text-center shadow-xs",
                isDragOver
                  ? "border-brand-500 bg-brand-50/40 dark:bg-brand-950/20 scale-[1.01]"
                  : "border-surface-300 dark:border-surface-700 hover:border-brand-500 dark:hover:border-brand-500"
              )}
            >
              <div className="w-14 h-14 rounded-2xl bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center mb-4 group-hover:scale-105 transition-transform border border-brand-200 dark:border-brand-800">
                <UploadCloud className="w-7 h-7" />
              </div>

              <h3 className="font-bold text-base text-surface-900 dark:text-surface-100">
                Upload Front Side Photograph
              </h3>
              <p className="text-xs text-surface-500 dark:text-surface-400 max-w-xs mt-1.5 leading-relaxed">
                Select or drop a photo of any document (ID card, certificate, receipt, A4 sheet). Tilted photos supported.
              </p>

              <span className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-white bg-brand-600 hover:bg-brand-500 shadow-md shadow-brand-600/20 transition-all">
                <span>Choose Front Photo</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>

            {/* Back Side Placeholder Box */}
            <div
              onClick={() => frontFileInputRef.current?.click()}
              className="flex flex-col items-center justify-center p-8 sm:p-12 rounded-2xl border-2 border-dashed border-surface-200 dark:border-surface-800 bg-surface-50/50 dark:bg-surface-900/50 text-center opacity-85 hover:opacity-100 transition-opacity cursor-pointer"
            >
              <div className="w-14 h-14 rounded-2xl bg-surface-100 dark:bg-surface-800 text-surface-400 flex items-center justify-center mb-4 border border-surface-200 dark:border-surface-700">
                <FileImage className="w-7 h-7" />
              </div>

              <h3 className="font-bold text-base text-surface-700 dark:text-surface-300">
                Back Side Photograph (Optional)
              </h3>
              <p className="text-xs text-surface-400 dark:text-surface-500 max-w-xs mt-1.5 leading-relaxed">
                You can upload the back side after straightening the front side, or skip it for single-sided documents.
              </p>

              <span className="mt-5 inline-flex items-center gap-1.5 text-xs text-surface-500 font-medium">
                <span>Step 2 after Front Side</span>
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Modern Document Studio Workspace (when Front Side is confirmed) */}
      {isFrontDone && (
        <>
          {/* Guidance Banner after Front Confirmation */}
          {showBackPrompt && (
            <div className="p-4 rounded-2xl bg-brand-50 dark:bg-brand-950/40 border border-brand-200 dark:border-brand-800 shadow-xs animate-in fade-in duration-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-xl bg-brand-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-bold text-xs sm:text-sm text-brand-950 dark:text-brand-100">
                      Front side straightened successfully!
                    </h4>
                    <p className="text-[11px] sm:text-xs text-brand-800 dark:text-brand-300 mt-0.5">
                      Does this document have a back side to straighten? Upload the back photograph or continue with front side only.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={skipBackSide}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold text-brand-700 dark:text-brand-300 hover:bg-brand-100 dark:hover:bg-brand-900/50 transition-colors border border-brand-300 dark:border-brand-700"
                  >
                    Skip Back Side (Single-Sided)
                  </button>
                  <button
                    type="button"
                    onClick={() => backFileInputRef.current?.click()}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold text-white bg-brand-600 hover:bg-brand-500 shadow-sm transition-all"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Upload Back Side</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Status Message / Error Alert */}
          {statusMessage && (
            <div
              role="status"
              className="w-full rounded-2xl border border-brand-200 dark:border-brand-800/70 bg-brand-50/70 dark:bg-brand-950/30 px-4 py-2.5 text-xs text-brand-900 dark:text-brand-200 flex items-center gap-2 shadow-2xs"
            >
              <AlertCircle className="w-4 h-4 text-brand-600 dark:text-brand-400 shrink-0" />
              <span>{statusMessage}</span>
            </div>
          )}

          {/* 3-COLUMN DESKTOP WORKSPACE (Tablet: 2-col stacked previews, Mobile: 1-col previews first) */}
          <div className="grid grid-cols-1 md:grid-cols-[300px_minmax(0,1fr)] lg:grid-cols-[275px_minmax(0,1fr)_minmax(0,1fr)] xl:grid-cols-[clamp(305px,24.5%,380px)_minmax(0,1fr)_minmax(0,1fr)] gap-4 items-start">
            {/* COLUMN 1: LEFT SETTINGS SIDEBAR */}
            <aside
              ref={sidebarRef}
              aria-label="Document Straightener Settings Sidebar"
              className="order-3 md:order-none md:col-start-1 md:row-start-1 md:row-end-3 lg:col-start-1 lg:row-start-1 lg:row-end-2 min-w-0 ration-sidebar-scroll space-y-2.5"
            >
              {/* GROUP A: DOCUMENT STRAIGHTENER STUDIO / SOURCE DOCUMENT */}
              <div className="bg-white dark:bg-surface-800/90 rounded-2xl border border-surface-200 dark:border-surface-700/80 shadow-subtle overflow-hidden">
                <div
                  onClick={() => setIsSourceGroupOpen((v) => !v)}
                  role="button"
                  tabIndex={0}
                  aria-expanded={isSourceGroupOpen}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setIsSourceGroupOpen((v) => !v);
                    }
                  }}
                  className="w-full px-3 py-2 flex items-center justify-between cursor-pointer select-none bg-surface-50/70 dark:bg-surface-800/50 hover:bg-surface-100/70 dark:hover:bg-surface-700/50 transition-colors gap-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-6 h-6 rounded-lg bg-brand-100 dark:bg-brand-900/60 text-brand-700 dark:text-brand-300 flex items-center justify-center shrink-0">
                      <FolderOpen className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h2 className="text-xs font-extrabold text-surface-900 dark:text-surface-100 truncate">
                          Document Straightener Studio
                        </h2>
                        <span className="text-[9px] font-semibold px-1.5 py-0.2 rounded-full bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 border border-brand-200/80 dark:border-brand-800/50 shrink-0">
                          {isBackDone ? "Front & Back" : "Single-Sided"}
                        </span>
                      </div>
                      <p className="text-[10px] text-surface-500 dark:text-surface-400 truncate">
                        {frontSourceFile.fileName} • {frontSourceFile.fileSizeFormatted}
                      </p>
                    </div>
                  </div>

                  <ChevronDown
                    className={cn(
                      "w-4 h-4 text-surface-500 transition-transform duration-200 shrink-0",
                      isSourceGroupOpen && "rotate-180"
                    )}
                  />
                </div>

                {isSourceGroupOpen && (
                  <div className="p-2.5 space-y-2.5 border-t border-surface-200/80 dark:border-surface-700 text-xs">
                    {/* Front & Back Source Info */}
                    <div className="p-2 rounded-xl bg-surface-50 dark:bg-surface-900/40 border border-surface-200/70 dark:border-surface-700 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="font-semibold text-[11px] text-surface-800 dark:text-surface-200 truncate"
                          title={frontSourceFile.fileName || ""}
                        >
                          Front: {frontSourceFile.fileName}
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowDocSpecs((prev) => !prev)}
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-medium text-surface-600 dark:text-surface-300 bg-white dark:bg-surface-800 border border-surface-200 dark:border-surface-700 hover:bg-surface-100 shrink-0"
                          title="Toggle source specifications"
                        >
                          <Info className="w-3 h-3 text-brand-600 dark:text-brand-400" />
                          <span>Specs</span>
                        </button>
                      </div>

                      <div className="flex items-center flex-wrap gap-1.5 text-[10px] text-surface-500">
                        <span>{frontSourceFile.fileSizeFormatted}</span>
                        {front.dimensions && (
                          <>
                            <span>•</span>
                            <span className="font-mono">
                              Src {front.dimensions.width}×{front.dimensions.height}px
                            </span>
                          </>
                        )}
                        {front.straightenedDimensions && (
                          <>
                            <span>•</span>
                            <span className="font-mono text-emerald-700 dark:text-emerald-400">
                              Out {front.straightenedDimensions.width}×{front.straightenedDimensions.height}px
                            </span>
                          </>
                        )}
                      </div>

                      {isBackDone && (
                        <div className="pt-1.5 border-t border-surface-200/60 dark:border-surface-700/60 space-y-0.5">
                          <div
                            className="font-semibold text-[11px] text-surface-800 dark:text-surface-200 truncate"
                            title={backSourceFile.fileName || ""}
                          >
                            Back: {backSourceFile.fileName}
                          </div>
                          <div className="flex items-center flex-wrap gap-1.5 text-[10px] text-surface-500">
                            <span>{backSourceFile.fileSizeFormatted}</span>
                            {back.dimensions && (
                              <>
                                <span>•</span>
                                <span className="font-mono">
                                  Src {back.dimensions.width}×{back.dimensions.height}px
                                </span>
                              </>
                            )}
                            {back.straightenedDimensions && (
                              <>
                                <span>•</span>
                                <span className="font-mono text-emerald-700 dark:text-emerald-400">
                                  Out {back.straightenedDimensions.width}×{back.straightenedDimensions.height}px
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      )}

                      {showDocSpecs && (
                        <div className="pt-1.5 border-t border-surface-200/60 dark:border-surface-700/60 text-[10px] space-y-1 text-surface-600 dark:text-surface-400">
                          <div className="font-bold text-surface-800 dark:text-surface-200">
                            Perspective Correction ({formatAspectPresetLabel(front.aspectRatioPreset)})
                          </div>
                          <p className="leading-relaxed">
                            4-point projective homography with sub-pixel bilinear interpolation. Zero-upload browser processing.
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Primary Source Actions */}
                    <div className="grid grid-cols-[1fr_1fr_auto] gap-1.5">
                      <button
                        type="button"
                        onClick={runAutoDetectAll}
                        disabled={isProcessing}
                        className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold bg-brand-600 hover:bg-brand-700 text-white transition-colors shadow-2xs disabled:opacity-50"
                        title="Re-run automatic boundary detection"
                      >
                        <Sparkles className="w-3 h-3 shrink-0" />
                        <span>Auto-Detect</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => frontFileInputRef.current?.click()}
                        className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-medium text-surface-700 dark:text-surface-300 bg-white dark:bg-surface-700 border border-surface-200 dark:border-surface-600 hover:bg-surface-50 transition-colors"
                        title="Replace Front photo"
                      >
                        <UploadCloud className="w-3 h-3 shrink-0" />
                        <span>Replace Front</span>
                      </button>

                      <button
                        type="button"
                        onClick={clearAll}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-rose-200/70 dark:border-rose-900/60 transition-colors"
                        title="Start Over (clear all photos)"
                        aria-label="Start Over"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Adjust Corners & Back Side Management */}
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => reopenCropEditor("front")}
                        className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold text-brand-700 dark:text-brand-300 bg-brand-50 dark:bg-brand-950/60 border border-brand-200/80 dark:border-brand-800/60 hover:bg-brand-100 transition-colors"
                        title="Adjust Corners & Edges for Front Side"
                      >
                        <CropIcon className="w-3 h-3 shrink-0" />
                        <span>Front Corners</span>
                      </button>

                      {isBackDone ? (
                        <button
                          type="button"
                          onClick={() => reopenCropEditor("back")}
                          className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold text-brand-700 dark:text-brand-300 bg-brand-50 dark:bg-brand-950/60 border border-brand-200/80 dark:border-brand-800/60 hover:bg-brand-100 transition-colors"
                          title="Adjust Corners & Edges for Back Side"
                        >
                          <CropIcon className="w-3 h-3 shrink-0" />
                          <span>Back Corners</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => backFileInputRef.current?.click()}
                          className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold text-surface-700 dark:text-surface-200 bg-surface-50 dark:bg-surface-700/70 border border-surface-200 dark:border-surface-600 hover:bg-surface-100 transition-colors"
                          title="Upload Back Side photo"
                        >
                          <Plus className="w-3 h-3 shrink-0" />
                          <span>Add Back Side</span>
                        </button>
                      )}
                    </div>

                    {isBackDone && (
                      <button
                        type="button"
                        onClick={() => backFileInputRef.current?.click()}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-surface-700 dark:text-surface-300 bg-white dark:bg-surface-700/60 border border-surface-200 dark:border-surface-600 hover:bg-surface-50 transition-colors"
                      >
                        <UploadCloud className="w-3 h-3" />
                        <span>Replace Back Photo</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={resetBothCrops}
                      disabled={isProcessing}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-surface-700 dark:text-surface-300 bg-surface-50 dark:bg-surface-700/70 border border-surface-200 dark:border-surface-600 hover:bg-surface-100 transition-colors disabled:opacity-50"
                      title="Reset corner adjustments to default inset"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>{isBackDone ? "Reset Both Crops" : "Reset Front Crop"}</span>
                    </button>
                  </div>
                )}
              </div>

              {/* GROUP B: DOCUMENT ENHANCEMENT */}
              <div ref={enhanceSectionRef}>
                <DocumentEnhancementPanel
                  frontEnhancements={front.enhancements}
                  backEnhancements={back.enhancements}
                  isDualSide={isBackDone}
                  activeSide={activeEnhanceSide}
                  onSelectSide={setActiveEnhanceSide}
                  onChangeEnhancement={setSideEnhancement}
                  onResetEnhancements={resetSideEnhancements}
                  onToggleBeforeAfter={toggleSideBeforeAfter}
                  showingBeforeAfter={{
                    front: front.showBefore,
                    back: back.showBefore,
                  }}
                  isOpen={isEnhancePanelOpen}
                  onToggleOpen={() => setIsEnhancePanelOpen((prev) => !prev)}
                  compactLayout={true}
                />
              </div>

              {/* GROUP C: PRINT QUALITY & DIMENSIONS */}
              <div ref={printSettingsSectionRef}>
                <DocumentPrintSettingsPanel
                  frontSettings={front.printSettings}
                  backSettings={back.printSettings}
                  frontDimensions={front.straightenedDimensions || front.dimensions}
                  backDimensions={back.straightenedDimensions || back.dimensions}
                  isDualSide={isBackDone}
                  activeSide={activePrintSide}
                  onSelectSide={setActivePrintSide}
                  onChangeSettings={setSidePrintSettings}
                  onApplyToBoth={setAllPrintSettings}
                  isOpen={isPrintPanelOpen}
                  onToggleOpen={() => setIsPrintPanelOpen((prev) => !prev)}
                  compactLayout={true}
                />
              </div>

              {/* GROUP D: DOCUMENT PREVIEW ADJUSTMENTS */}
              <div className="bg-white dark:bg-surface-800/90 rounded-2xl border border-surface-200 dark:border-surface-700/80 shadow-subtle overflow-hidden">
                <div
                  onClick={() => setIsPreviewAdjustOpen((v) => !v)}
                  role="button"
                  tabIndex={0}
                  aria-expanded={isPreviewAdjustOpen}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setIsPreviewAdjustOpen((v) => !v);
                    }
                  }}
                  className="w-full px-3 py-2 flex items-center justify-between cursor-pointer select-none bg-surface-50/70 dark:bg-surface-800/50 hover:bg-surface-100/70 dark:hover:bg-surface-700/50 transition-colors gap-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-6 h-6 rounded-lg bg-brand-100 dark:bg-brand-900/60 text-brand-700 dark:text-brand-300 flex items-center justify-center shrink-0">
                      <LayoutGrid className="w-3.5 h-3.5" />
                    </div>
                    <h3 className="text-xs font-bold text-surface-900 dark:text-surface-100 truncate">
                      Document Preview Adjustments
                    </h3>
                  </div>

                  <ChevronDown
                    className={cn(
                      "w-4 h-4 text-surface-500 transition-transform duration-200 shrink-0",
                      isPreviewAdjustOpen && "rotate-180"
                    )}
                  />
                </div>

                {isPreviewAdjustOpen && (
                  <div className="p-2.5 space-y-2 border-t border-surface-200/80 dark:border-surface-700 text-xs">
                    {/* Front / Back selection */}
                    {isBackDone && (
                      <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-surface-200/80 dark:bg-surface-700/70 border border-surface-300/70 dark:border-surface-600 text-[11px]">
                        <button
                          type="button"
                          onClick={() => setPreviewAdjustSide("front")}
                          className={cn(
                            "py-1 px-2 rounded-md font-semibold transition-all",
                            previewAdjustSide === "front"
                              ? "bg-white dark:bg-surface-800 text-brand-700 dark:text-brand-300 shadow-2xs font-bold"
                              : "text-surface-600 dark:text-surface-400"
                          )}
                        >
                          Front Side
                        </button>
                        <button
                          type="button"
                          onClick={() => setPreviewAdjustSide("back")}
                          className={cn(
                            "py-1 px-2 rounded-md font-semibold transition-all",
                            previewAdjustSide === "back"
                              ? "bg-white dark:bg-surface-800 text-brand-700 dark:text-brand-300 shadow-2xs font-bold"
                              : "text-surface-600 dark:text-surface-400"
                          )}
                        >
                          Back Side
                        </button>
                      </div>
                    )}

                    {/* Adjust Corners & Reset */}
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => reopenCropEditor(previewAdjustSide)}
                        className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold text-brand-700 dark:text-brand-300 bg-brand-50 dark:bg-brand-950/60 border border-brand-200/80 dark:border-brand-800/60 hover:bg-brand-100 transition-colors"
                        title={`Adjust Corners & Edges for ${adjustSideTitle}`}
                      >
                        <CropIcon className="w-3.5 h-3.5" />
                        <span>Adjust Corners</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => resetSideCrop(previewAdjustSide)}
                        disabled={isProcessing}
                        className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold text-surface-700 dark:text-surface-300 bg-surface-50 dark:bg-surface-700 border border-surface-200 dark:border-surface-600 hover:bg-surface-100 transition-colors disabled:opacity-50"
                        title={`Reset ${adjustSideTitle} adjustments`}
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Reset</span>
                      </button>
                    </div>

                    {isAdjustCropped && (
                      <button
                        type="button"
                        onClick={() => downloadSideImage(previewAdjustSide)}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800/60 hover:bg-emerald-100 transition-colors"
                        title={`Download straightened ${adjustSideTitle} PNG`}
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>
                          Download PNG ({adjustSideTitle} •{" "}
                          {formatAspectPresetLabel(adjustSideState.aspectRatioPreset)})
                        </span>
                      </button>
                    )}

                    {/* Rotate & Zoom controls */}
                    <div className="grid grid-cols-4 gap-1">
                      <button
                        type="button"
                        onClick={() => rotateSide(previewAdjustSide, "ccw")}
                        disabled={isProcessing}
                        className="p-1.5 rounded-lg bg-surface-50 dark:bg-surface-700 hover:bg-surface-100 text-surface-700 dark:text-surface-300 border border-surface-200 dark:border-surface-600 flex items-center justify-center disabled:opacity-50"
                        title="Rotate 90° Counterclockwise"
                        aria-label="Rotate Counterclockwise"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => rotateSide(previewAdjustSide, "cw")}
                        disabled={isProcessing}
                        className="p-1.5 rounded-lg bg-surface-50 dark:bg-surface-700 hover:bg-surface-100 text-surface-700 dark:text-surface-300 border border-surface-200 dark:border-surface-600 flex items-center justify-center disabled:opacity-50"
                        title="Rotate 90° Clockwise"
                        aria-label="Rotate Clockwise"
                      >
                        <RotateCw className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => zoomSide(previewAdjustSide, -0.2)}
                        className="p-1.5 rounded-lg bg-surface-50 dark:bg-surface-700 hover:bg-surface-100 text-surface-700 dark:text-surface-300 border border-surface-200 dark:border-surface-600 flex items-center justify-center"
                        title="Zoom Out Preview"
                        aria-label="Zoom Out"
                      >
                        <ZoomOut className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => zoomSide(previewAdjustSide, 0.2)}
                        className="p-1.5 rounded-lg bg-surface-50 dark:bg-surface-700 hover:bg-surface-100 text-surface-700 dark:text-surface-300 border border-surface-200 dark:border-surface-600 flex items-center justify-center"
                        title="Zoom In Preview"
                        aria-label="Zoom In"
                      >
                        <ZoomIn className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Enhance, Size & DPI, Enlarge, Full Page, Before/After */}
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleFocusEnhancePanel(previewAdjustSide)}
                        className={cn(
                          "px-2 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors flex items-center justify-center gap-1",
                          hasAdjustEnhancements
                            ? "bg-brand-50 text-brand-700 border-brand-200 dark:bg-brand-950/60 dark:text-brand-300 dark:border-brand-800"
                            : "bg-white dark:bg-surface-700 text-surface-700 dark:text-surface-300 border-surface-200 dark:border-surface-600 hover:bg-surface-100"
                        )}
                      >
                        <Sliders className="w-3 h-3 text-brand-600 dark:text-brand-400" />
                        <span>Enhance</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleFocusPrintPanel(previewAdjustSide)}
                        className="px-2 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors flex items-center justify-center gap-1 bg-white dark:bg-surface-700 text-surface-700 dark:text-surface-300 border-surface-200 dark:border-surface-600 hover:bg-surface-100"
                      >
                        <Printer className="w-3 h-3 text-brand-600 dark:text-brand-400" />
                        <span>Size &amp; DPI</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setLightboxSide(previewAdjustSide)}
                        className="px-2 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors flex items-center justify-center gap-1 bg-white dark:bg-surface-700 text-surface-700 dark:text-surface-300 border-surface-200 dark:border-surface-600 hover:bg-surface-100"
                      >
                        <Maximize2 className="w-3 h-3 text-brand-600 dark:text-brand-400" />
                        <span>Enlarge</span>
                      </button>

                      {isAdjustCropped && (
                        <button
                          type="button"
                          onClick={() => toggleSideActiveView(previewAdjustSide)}
                          className="px-2 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors flex items-center justify-center gap-1 bg-white dark:bg-surface-700 text-surface-700 dark:text-surface-300 border-surface-200 dark:border-surface-600 hover:bg-surface-100"
                        >
                          <Eye className="w-3 h-3 text-surface-500" />
                          <span>{isAdjustViewingOriginal ? "Straightened" : "Full Page"}</span>
                        </button>
                      )}

                      {hasAdjustEnhancements && isAdjustCropped && (
                        <button
                          type="button"
                          onClick={() => toggleSideBeforeAfter(previewAdjustSide)}
                          className={cn(
                            "col-span-2 px-2 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors flex items-center justify-center gap-1",
                            isAdjustViewingBefore
                              ? "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800 font-bold"
                              : "bg-white dark:bg-surface-700 text-surface-700 dark:text-surface-300 border-surface-200 dark:border-surface-600 hover:bg-surface-100"
                          )}
                        >
                          <Eye className="w-3 h-3" />
                          <span>
                            {isAdjustViewingBefore
                              ? "Viewing Before (Original)"
                              : "Viewing After (Enhanced) — Click for Before"}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* GROUPS E & F: PRINT STUDIO SETTINGS + EXPORT & SHARE */}
              <DocumentPrintStudioSidebarControls
                controller={printStudioController}
                isSettingsOpen={isPrintStudioSettingsOpen}
                onToggleSettingsOpen={() => setIsPrintStudioSettingsOpen((v) => !v)}
                enableDirectShare={true}
              />
            </aside>

            {/* COLUMN 2: FRONT SIDE PREVIEW */}
            <div className="order-1 md:order-none md:col-start-2 md:row-start-1 lg:col-start-2 lg:row-start-1 min-w-0 ration-preview-sticky">
              <DocumentSideWorkspace
                side="front"
                sideResult={frontSideResult}
                sourceFile={frontSourceFile}
                docDef={DOCUMENT_STRAIGHTENER_DEF}
                onOpenCropEditor={reopenCropEditor}
                onCloseCropEditor={cancelCropEditor}
                onCropChange={() => {}}
                onRotationChange={() => {}}
                onZoomChange={() => {}}
                onAspectRatioLockedChange={() => {}}
                onApplyCrop={() => {}}
                onAutoCrop={runAutoDetectAll}
                onResetCrop={resetSideCrop}
                onReplace={() => frontFileInputRef.current?.click()}
                onToggleView={toggleSideActiveView}
                onRotateSide={rotateSide}
                onZoomSide={zoomSide}
                onDownloadSide={downloadSideImage}
                onToggleBeforeAfter={toggleSideBeforeAfter}
                onOpenEnhancePanel={handleFocusEnhancePanel}
                onOpenPrintPanel={handleFocusPrintPanel}
                expandedPreview={true}
                onOpenLightbox={setLightboxSide}
                adjustCropLabel="Adjust Corners"
                downloadLabel="Download PNG"
                downloadTitle="Download straightened Front Side PNG"
                cropBadgeLabel={formatAspectPresetLabel(front.aspectRatioPreset)}
                aspectRatioLabel={
                  front.straightenedDimensions
                    ? `${(
                        front.straightenedDimensions.width /
                        front.straightenedDimensions.height
                      ).toFixed(3)} (${formatAspectPresetLabel(front.aspectRatioPreset)})`
                    : "—"
                }
              />
            </div>

            {/* COLUMN 3: BACK SIDE PREVIEW OR COMPACT UPLOAD PLACEHOLDER */}
            <div className="order-2 md:order-none md:col-start-2 md:row-start-2 lg:col-start-3 lg:row-start-1 min-w-0 ration-preview-sticky">
              {isBackDone ? (
                <DocumentSideWorkspace
                  side="back"
                  sideResult={backSideResult}
                  sourceFile={backSourceFile}
                  docDef={DOCUMENT_STRAIGHTENER_DEF}
                  onOpenCropEditor={reopenCropEditor}
                  onCloseCropEditor={cancelCropEditor}
                  onCropChange={() => {}}
                  onRotationChange={() => {}}
                  onZoomChange={() => {}}
                  onAspectRatioLockedChange={() => {}}
                  onApplyCrop={() => {}}
                  onAutoCrop={runAutoDetectAll}
                  onResetCrop={resetSideCrop}
                  onReplace={() => backFileInputRef.current?.click()}
                  onToggleView={toggleSideActiveView}
                  onRotateSide={rotateSide}
                  onZoomSide={zoomSide}
                  onDownloadSide={downloadSideImage}
                  onToggleBeforeAfter={toggleSideBeforeAfter}
                  onOpenEnhancePanel={handleFocusEnhancePanel}
                  onOpenPrintPanel={handleFocusPrintPanel}
                  expandedPreview={true}
                  onOpenLightbox={setLightboxSide}
                  adjustCropLabel="Adjust Corners"
                  downloadLabel="Download PNG"
                  downloadTitle="Download straightened Back Side PNG"
                  cropBadgeLabel={formatAspectPresetLabel(back.aspectRatioPreset)}
                  aspectRatioLabel={
                    back.straightenedDimensions
                      ? `${(
                          back.straightenedDimensions.width /
                          back.straightenedDimensions.height
                        ).toFixed(3)} (${formatAspectPresetLabel(back.aspectRatioPreset)})`
                      : "—"
                  }
                />
              ) : (
                <div
                  onClick={() => backFileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      backFileInputRef.current?.click();
                    }
                  }}
                  className="group cursor-pointer flex flex-col items-center justify-center p-6 sm:p-8 rounded-2xl border-2 border-dashed border-surface-300 dark:border-surface-700 hover:border-brand-500 dark:hover:border-brand-500 bg-white dark:bg-surface-800/80 transition-all text-center min-h-[260px] shadow-subtle"
                >
                  <div className="w-12 h-12 rounded-2xl bg-surface-100 dark:bg-surface-700 text-surface-500 dark:text-surface-300 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform border border-surface-200 dark:border-surface-600">
                    <Plus className="w-6 h-6" />
                  </div>
                  <h3 className="font-bold text-sm text-surface-900 dark:text-surface-100">
                    Back Side (Optional)
                  </h3>
                  <p className="text-xs text-surface-500 dark:text-surface-400 max-w-xs mt-1 leading-relaxed">
                    Upload the reverse side of your document to straighten and combine both sides, or export Front Side only.
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold text-brand-700 dark:text-brand-300 bg-brand-50 dark:bg-brand-950/60 border border-brand-200 dark:border-brand-800">
                    <UploadCloud className="w-3.5 h-3.5" />
                    <span>Upload Back Side</span>
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* FULL-WIDTH LIVE SHEET LAYOUT PREVIEW BELOW TOP WORKSPACE */}
          <DocumentPrintStudioLayoutPreview controller={printStudioController} />

          {/* SHARED LIGHTBOX MODAL */}
          {lightboxSide && lightboxSideResult && (
            <DocumentLightboxModal
              isOpen={true}
              onClose={() => setLightboxSide(null)}
              imageUrl={lightboxImageUrl}
              title={`${lightboxSide === "front" ? "Front Side" : "Back Side"} — Document Straightener`}
              subtitle={
                lightboxIsOriginal
                  ? "Full source document view"
                  : `Straightened document (${lightboxDimensions ? `${lightboxDimensions.width}×${lightboxDimensions.height}px` : ""})`
              }
              dimensions={lightboxDimensions}
              initialRotation={lightboxIsOriginal ? lightboxSideResult.rotation : 0}
            />
          )}
        </>
      )}
    </div>
  );
};
