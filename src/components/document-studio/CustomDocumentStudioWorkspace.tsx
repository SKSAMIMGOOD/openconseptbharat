"use client";

import React, { useEffect, useRef, useState } from "react";
import { DocumentSideWorkspace } from "./DocumentSideWorkspace";
import { DocumentEnhancementPanel } from "./DocumentEnhancementPanel";
import { DocumentPrintSettingsPanel } from "./DocumentPrintSettingsPanel";
import { DocumentLightboxModal } from "./DocumentLightboxModal";
import {
  useDocumentPrintStudioController,
  DocumentPrintStudioSidebarControls,
  DocumentPrintStudioLayoutPreview,
} from "./DocumentPrintStudio";
import type {
  DocumentStudioState,
  DocumentTypeDefinition,
  DocumentSide,
  CustomSidesMode,
  SourceLayoutMode,
  DocumentEnhancementSettings,
  DocumentPrintSettings,
  PrintStudioMode,
  PrintStudioArrangement,
  DocumentPrintLayoutSettings,
} from "@/types/document-studio";
import {
  DEFAULT_PRINT_STUDIO_STATE,
  isEnhancementActive,
} from "@/types/document-studio";
import type { CropCoordinates } from "@/types/crop";
import { cn } from "@/lib/utils/cn";
import {
  Sparkles,
  UploadCloud,
  RefreshCw,
  Trash2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Crop as CropIcon,
  ChevronDown,
  Info,
  CheckCircle2,
  Sliders,
  Printer,
  Maximize2,
  Eye,
  RotateCcw,
  RotateCw,
  ZoomIn,
  ZoomOut,
  Download,
  FolderOpen,
  LayoutGrid,
  Layers,
} from "lucide-react";

export interface SourceLayoutOption {
  id: SourceLayoutMode;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  description: string;
}

export interface CustomDocumentStudioWorkspaceProps {
  state: DocumentStudioState;
  currentDocDef: DocumentTypeDefinition;
  isDualSide: boolean;
  isFrontActive: boolean;
  isBackActive: boolean;
  isSingleSided: boolean;
  sourceLayoutMode: SourceLayoutMode;
  layoutOptions: SourceLayoutOption[];
  setSourceLayoutMode: (mode: SourceLayoutMode) => void;
  setCustomSidesMode: (mode: CustomSidesMode) => void;
  changePdfPage: (page: number) => void;
  openCropEditor: (side: DocumentSide) => void;
  closeCropEditor: (side: DocumentSide) => void;
  setSideCrop: (side: DocumentSide, crop: CropCoordinates) => void;
  setSideRotation: (side: DocumentSide, rotation: number) => void;
  setSideZoom: (side: DocumentSide, zoom: number) => void;
  setSideAspectRatioLocked: (side: DocumentSide, locked: boolean) => void;
  toggleSideActiveView: (side: DocumentSide) => void;
  rotateSide: (side: DocumentSide, direction: "cw" | "ccw") => void;
  zoomSide: (side: DocumentSide, delta: number) => void;
  applyCrop: (side: DocumentSide, crop: CropCoordinates, rotation: number) => void;
  runAutoDetection: () => void;
  resetCrop: (side: DocumentSide) => void;
  resetBothCrops: () => void;
  downloadSideCrop: (side: DocumentSide) => void;
  setSideEnhancement: (
    side: DocumentSide,
    key: keyof DocumentEnhancementSettings,
    value: number | boolean
  ) => void;
  resetSideEnhancements: (side: DocumentSide) => void;
  toggleSideBeforeAfter: (side: DocumentSide) => void;
  setSidePrintSettings: (
    side: DocumentSide,
    updates: Partial<DocumentPrintSettings>
  ) => void;
  setAllPrintSettings: (updates: Partial<DocumentPrintSettings>) => void;
  setPrintStudioMode: (mode: PrintStudioMode) => void;
  setPrintStudioArrangement: (arrangement: PrintStudioArrangement) => void;
  setPrintLayoutSettings: (layout: Partial<DocumentPrintLayoutSettings>) => void;
  clearAll: () => void;
  triggerBrowse: () => void;
}

const DEFAULT_STICKY_TOP_PX = 76;
const BOTTOM_VIEWPORT_GUTTER_PX = 16;
const MIN_PANE_HEIGHT_PX = 360;

/**
 * Three-column Custom Document Studio workspace:
 * - Left (Column 1): Independently scrollable Settings Sidebar (Groups A–F)
 * - Center (Column 2): Sticky Front Side Preview
 * - Right (Column 3): Sticky Back Side Preview
 * - Below: Full-width Print Studio Sheet Layout Preview
 */
export const CustomDocumentStudioWorkspace: React.FC<CustomDocumentStudioWorkspaceProps> = ({
  state,
  currentDocDef,
  isDualSide,
  isFrontActive,
  isBackActive,
  isSingleSided,
  sourceLayoutMode,
  layoutOptions,
  setSourceLayoutMode,
  setCustomSidesMode,
  changePdfPage,
  openCropEditor,
  closeCropEditor,
  setSideCrop,
  setSideRotation,
  setSideZoom,
  setSideAspectRatioLocked,
  toggleSideActiveView,
  rotateSide,
  zoomSide,
  applyCrop,
  runAutoDetection,
  resetCrop,
  resetBothCrops,
  downloadSideCrop,
  setSideEnhancement,
  resetSideEnhancements,
  toggleSideBeforeAfter,
  setSidePrintSettings,
  setAllPrintSettings,
  setPrintStudioMode,
  setPrintStudioArrangement,
  setPrintLayoutSettings,
  clearAll,
  triggerBrowse,
}) => {
  const sidebarRef = useRef<HTMLDivElement>(null);
  const enhanceSectionRef = useRef<HTMLDivElement>(null);
  const printSettingsSectionRef = useRef<HTMLDivElement>(null);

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

  // Sidebar section states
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

  // Resolve active sides safely when user switches Custom Document Sides mode
  const resolvedEnhanceSide: DocumentSide = isDualSide
    ? activeEnhanceSide
    : isFrontActive
    ? "front"
    : "back";
  const resolvedPrintSide: DocumentSide = isDualSide
    ? activePrintSide
    : isFrontActive
    ? "front"
    : "back";
  const resolvedPreviewAdjustSide: DocumentSide = isDualSide
    ? previewAdjustSide
    : isFrontActive
    ? "front"
    : "back";

  // Shared Print Studio controller so sidebar settings (Group E & F) and full-width Layout Preview stay 100% synced
  const printStudioController = useDocumentPrintStudioController({
    state: state.printStudio || DEFAULT_PRINT_STUDIO_STATE,
    front: state.front,
    back: state.back,
    docDef: currentDocDef,
    isSingleSided,
    source: state.source,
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

  const cssVars = {
    "--studio-sticky-top": `${layoutMetrics.stickyTop}px`,
    "--studio-pane-height":
      layoutMetrics.paneHeight !== null
        ? `${layoutMetrics.paneHeight}px`
        : `calc(100dvh - ${layoutMetrics.stickyTop + BOTTOM_VIEWPORT_GUTTER_PX}px)`,
  } as React.CSSProperties;

  // Group D active side preview values
  const adjustSideResult = state[resolvedPreviewAdjustSide];
  const adjustSideTitle =
    resolvedPreviewAdjustSide === "front" ? "Front Side" : "Back Side";
  const isAdjustCropped =
    adjustSideResult.isCropped && Boolean(adjustSideResult.croppedPreviewUrl);
  const isAdjustViewingOriginal =
    adjustSideResult.activeView === "original" && isAdjustCropped;
  const isAdjustViewingBefore =
    Boolean(adjustSideResult.showBefore) && isAdjustCropped;
  const hasAdjustEnhancements = isEnhancementActive(adjustSideResult.enhancements);

  // Lightbox resolution for whichever side opened it
  const lightboxSideResult = lightboxSide ? state[lightboxSide] : null;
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
      : state.source.previewUrl
    : null;
  const lightboxDimensions =
    lightboxSideResult &&
    lightboxIsCropped &&
    !lightboxIsOriginal &&
    lightboxSideResult.croppedDimensions
      ? lightboxSideResult.croppedDimensions
      : state.source.dimensions;

  const customSidesLabel =
    state.customSidesMode === "front-only"
      ? "Front Only"
      : state.customSidesMode === "back-only"
      ? "Back Only"
      : "Front & Back";

  return (
    <div style={cssVars} className="w-full space-y-5">
      {/* Error Alert Banner */}
      {state.source.error && (
        <div
          role="alert"
          className="w-full rounded-2xl border border-rose-200 dark:border-rose-800/70 bg-rose-50/80 dark:bg-rose-950/30 px-4 py-3 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2.5 shadow-subtle"
        >
          <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          <span>{state.source.error}</span>
        </div>
      )}

      {/* TOP 3-COLUMN DESKTOP WORKSPACE (Tablet: 2-col stacked previews, Mobile: 1-col previews first) */}
      <div className="grid grid-cols-1 md:grid-cols-[300px_minmax(0,1fr)] lg:grid-cols-[275px_minmax(0,1fr)_minmax(0,1fr)] xl:grid-cols-[clamp(305px,24.5%,380px)_minmax(0,1fr)_minmax(0,1fr)] gap-4 items-start">
        {/* COLUMN 1: LEFT SETTINGS SIDEBAR */}
        <aside
          ref={sidebarRef}
          aria-label="Custom Document Settings Sidebar"
          className="order-3 md:order-none md:col-start-1 md:row-start-1 md:row-end-3 lg:col-start-1 lg:row-start-1 lg:row-end-2 min-w-0 ration-sidebar-scroll space-y-2.5"
        >
          {/* GROUP A: SOURCE & DOCUMENT CONTROLS */}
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
                      {currentDocDef.name} Studio
                    </h2>
                    <span className="text-[9px] font-semibold px-1.5 py-0.2 rounded-full bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 border border-brand-200/80 dark:border-brand-800/50 shrink-0">
                      {customSidesLabel}
                    </span>
                  </div>
                  <p className="text-[10px] text-surface-500 dark:text-surface-400 truncate">
                    {state.source.fileName} • {state.source.fileSizeFormatted}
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
                {/* Custom Document Sides Configuration */}
                {currentDocDef.allowsSideSelection && (
                  <div className="p-2 rounded-xl bg-brand-50/50 dark:bg-brand-950/30 border border-brand-200/70 dark:border-brand-800/50 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-surface-800 dark:text-surface-200">
                      <Layers className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
                      <span>Custom Document Sides</span>
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      <button
                        type="button"
                        onClick={() => setCustomSidesMode("both")}
                        className={cn(
                          "py-1 px-1.5 rounded-lg text-[10px] font-semibold border text-center transition-colors",
                          state.customSidesMode === "both"
                            ? "bg-brand-600 text-white border-brand-600 shadow-2xs"
                            : "bg-white dark:bg-surface-700 text-surface-700 dark:text-surface-300 border-surface-200 dark:border-surface-600 hover:bg-surface-50"
                        )}
                      >
                        Front &amp; Back
                      </button>
                      <button
                        type="button"
                        onClick={() => setCustomSidesMode("front-only")}
                        className={cn(
                          "py-1 px-1.5 rounded-lg text-[10px] font-semibold border text-center transition-colors",
                          state.customSidesMode === "front-only"
                            ? "bg-brand-600 text-white border-brand-600 shadow-2xs"
                            : "bg-white dark:bg-surface-700 text-surface-700 dark:text-surface-300 border-surface-200 dark:border-surface-600 hover:bg-surface-50"
                        )}
                      >
                        Front Only
                      </button>
                      <button
                        type="button"
                        onClick={() => setCustomSidesMode("back-only")}
                        className={cn(
                          "py-1 px-1.5 rounded-lg text-[10px] font-semibold border text-center transition-colors",
                          state.customSidesMode === "back-only"
                            ? "bg-brand-600 text-white border-brand-600 shadow-2xs"
                            : "bg-white dark:bg-surface-700 text-surface-700 dark:text-surface-300 border-surface-200 dark:border-surface-600 hover:bg-surface-50"
                        )}
                      >
                        Back Only
                      </button>
                    </div>
                  </div>
                )}

                {/* Uploaded File Info + Dimensions + Multi-page PDF Switcher */}
                <div className="p-2 rounded-xl bg-surface-50 dark:bg-surface-900/40 border border-surface-200/70 dark:border-surface-700 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="font-semibold text-[11px] text-surface-800 dark:text-surface-200 truncate"
                      title={state.source.fileName || ""}
                    >
                      {state.source.fileName}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowDocSpecs((prev) => !prev)}
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-medium text-surface-600 dark:text-surface-300 bg-white dark:bg-surface-800 border border-surface-200 dark:border-surface-700 hover:bg-surface-100 shrink-0"
                      title="Toggle document specifications"
                    >
                      <Info className="w-3 h-3 text-brand-600 dark:text-brand-400" />
                      <span>Specs & Info</span>
                    </button>
                  </div>

                  <div className="flex items-center flex-wrap gap-1.5 text-[10px] text-surface-500">
                    <span>{state.source.fileSizeFormatted}</span>
                    {state.source.dimensions && (
                      <>
                        <span>•</span>
                        <span className="font-mono">
                          {state.source.dimensions.width}×{state.source.dimensions.height}px
                        </span>
                      </>
                    )}
                  </div>

                  {showDocSpecs && (
                    <div className="pt-1.5 border-t border-surface-200/60 dark:border-surface-700/60 text-[10px] space-y-1 text-surface-600 dark:text-surface-400">
                      <div className="font-bold text-surface-800 dark:text-surface-200">
                        {currentDocDef.name} ({currentDocDef.badge})
                      </div>
                      <p className="leading-relaxed">{currentDocDef.description}</p>
                      <div className="font-mono font-semibold text-brand-700 dark:text-brand-300">
                        Custom Dimensions &amp; Aspect Ratio (Configurable in Print Quality &amp; Dimensions)
                      </div>
                    </div>
                  )}

                  {/* Multi-page PDF switcher */}
                  {state.source.fileType === "pdf" && state.source.pageCount > 1 && (
                    <div className="pt-1.5 border-t border-surface-200/60 dark:border-surface-700/60 flex items-center justify-between gap-2">
                      <span className="font-semibold text-surface-700 dark:text-surface-300 text-[11px]">
                        Page {state.source.currentPage}/{state.source.pageCount}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={state.source.currentPage <= 1 || state.source.isLoading}
                          onClick={() => changePdfPage(state.source.currentPage - 1)}
                          className="p-1 rounded-md bg-white dark:bg-surface-700 border border-surface-200 dark:border-surface-600 disabled:opacity-40"
                          title="Previous page"
                          aria-label="Previous page"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={state.source.currentPage >= state.source.pageCount || state.source.isLoading}
                          onClick={() => changePdfPage(state.source.currentPage + 1)}
                          className="p-1 rounded-md bg-white dark:bg-surface-700 border border-surface-200 dark:border-surface-600 disabled:opacity-40"
                          title="Next page"
                          aria-label="Next page"
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Primary Source Actions: Re-detect, Reset Both, Replace, Delete */}
                <div className="grid grid-cols-[1fr_1fr_auto] gap-1.5">
                  <button
                    type="button"
                    onClick={runAutoDetection}
                    className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold bg-brand-600 hover:bg-brand-700 text-white transition-colors shadow-2xs"
                    title="Re-run automatic boundary detection"
                  >
                    <Sparkles className="w-3 h-3 shrink-0" />
                    <span>Re-detect</span>
                  </button>

                  <button
                    type="button"
                    onClick={triggerBrowse}
                    className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-medium text-surface-700 dark:text-surface-300 bg-white dark:bg-surface-700 border border-surface-200 dark:border-surface-600 hover:bg-surface-50 transition-colors"
                    title="Replace uploaded document file"
                  >
                    <UploadCloud className="w-3 h-3 shrink-0" />
                    <span>Replace</span>
                  </button>

                  <button
                    type="button"
                    onClick={clearAll}
                    className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-rose-200/70 dark:border-rose-900/60 transition-colors"
                    title="Remove document and reset"
                    aria-label="Remove document and reset"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={resetBothCrops}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-surface-700 dark:text-surface-300 bg-surface-50 dark:bg-surface-700/70 border border-surface-200 dark:border-surface-600 hover:bg-surface-100 transition-colors"
                  title="Reset both Front and Back crops"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Reset Both Crops</span>
                </button>

                {/* Source Layout Selection */}
                {isDualSide && (
                  <div className="space-y-1.5 pt-1 border-t border-surface-100 dark:border-surface-700/60">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-surface-600 dark:text-surface-400 uppercase tracking-wider">
                        Source Layout
                      </span>
                      <span className="text-[10px] text-surface-400">
                        Front &amp; Back arrangement
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-1">
                      {layoutOptions.map((option) => {
                        const Icon = option.icon;
                        const isActive = sourceLayoutMode === option.id;
                        return (
                          <button
                            key={option.id}
                            type="button"
                            onClick={() => {
                              if (option.id === "manual") {
                                openCropEditor("front");
                              } else {
                                setSourceLayoutMode(option.id);
                              }
                            }}
                            className={cn(
                              "w-full inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl font-semibold text-[11px] transition-all text-left border",
                              isActive
                                ? "bg-brand-600 text-white border-brand-600 shadow-xs"
                                : "bg-surface-50 dark:bg-surface-700/60 text-surface-700 dark:text-surface-300 border-surface-200/70 dark:border-surface-600 hover:bg-surface-100 dark:hover:bg-surface-600"
                            )}
                            title={option.description}
                          >
                            <Icon className="w-3.5 h-3.5 shrink-0" />
                            <span>{option.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Detection Status Alert */}
                {state.autoDetectStatus.status === "success" && (
                  <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-[11px] text-emerald-800 dark:text-emerald-300 space-y-1">
                    <div className="flex items-start gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>
                        {state.autoDetectStatus.message ||
                          "Document regions detected and separated automatically."}
                      </span>
                    </div>
                    <div className="flex justify-end">
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200">
                        Confidence: {Math.round((state.autoDetectStatus.confidence ?? 0.9) * 100)}%
                      </span>
                    </div>
                  </div>
                )}

                {state.autoDetectStatus.status === "failed" && (
                  <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-[11px] text-amber-800 dark:text-amber-300 space-y-2">
                    <div className="flex items-start gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                      <span>
                        {state.autoDetectStatus.message ||
                          "Could not automatically isolate card boundaries. Default regions applied."}
                      </span>
                    </div>
                    <div className={cn("grid gap-1.5", isDualSide ? "grid-cols-2" : "grid-cols-1")}>
                      {isFrontActive && (
                        <button
                          type="button"
                          onClick={() => openCropEditor("front")}
                          className="px-2 py-1 rounded-md bg-amber-600 hover:bg-amber-700 text-white font-bold text-[10px] transition-colors"
                        >
                          Adjust Front Crop
                        </button>
                      )}
                      {isBackActive && (
                        <button
                          type="button"
                          onClick={() => openCropEditor("back")}
                          className="px-2 py-1 rounded-md bg-amber-600 hover:bg-amber-700 text-white font-bold text-[10px] transition-colors"
                        >
                          Adjust Back Crop
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* GROUP B: DOCUMENT ENHANCEMENT */}
          <div ref={enhanceSectionRef}>
            <DocumentEnhancementPanel
              frontEnhancements={state.front.enhancements}
              backEnhancements={state.back.enhancements}
              isDualSide={isDualSide}
              activeSide={resolvedEnhanceSide}
              onSelectSide={setActiveEnhanceSide}
              onChangeEnhancement={setSideEnhancement}
              onResetEnhancements={resetSideEnhancements}
              onToggleBeforeAfter={toggleSideBeforeAfter}
              showingBeforeAfter={{
                front: Boolean(state.front.showBefore),
                back: Boolean(state.back.showBefore),
              }}
              isOpen={isEnhancePanelOpen}
              onToggleOpen={() => setIsEnhancePanelOpen((prev) => !prev)}
              compactLayout={true}
            />
          </div>

          {/* GROUP C: PRINT QUALITY & DIMENSIONS */}
          <div ref={printSettingsSectionRef}>
            <DocumentPrintSettingsPanel
              frontSettings={state.front.printSettings}
              backSettings={state.back.printSettings}
              frontDimensions={state.front.croppedDimensions || state.source.dimensions}
              backDimensions={state.back.croppedDimensions || state.source.dimensions}
              isDualSide={isDualSide}
              activeSide={resolvedPrintSide}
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
                {/* Front / Back selection controls */}
                {isDualSide && (
                  <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-surface-200/80 dark:bg-surface-700/70 border border-surface-300/70 dark:border-surface-600 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setPreviewAdjustSide("front")}
                      className={cn(
                        "py-1 px-2 rounded-md font-semibold transition-all",
                        resolvedPreviewAdjustSide === "front"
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
                        resolvedPreviewAdjustSide === "back"
                          ? "bg-white dark:bg-surface-800 text-brand-700 dark:text-brand-300 shadow-2xs font-bold"
                          : "text-surface-600 dark:text-surface-400"
                      )}
                    >
                      Back Side
                    </button>
                  </div>
                )}

                {/* Crop & Export Side Actions */}
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => openCropEditor(resolvedPreviewAdjustSide)}
                    className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold text-brand-700 dark:text-brand-300 bg-brand-50 dark:bg-brand-950/60 border border-brand-200/80 dark:border-brand-800/60 hover:bg-brand-100 transition-colors"
                    title={`Adjust crop boundaries for ${adjustSideTitle}`}
                  >
                    <CropIcon className="w-3.5 h-3.5" />
                    <span>Adjust Crop</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => resetCrop(resolvedPreviewAdjustSide)}
                    className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold text-surface-700 dark:text-surface-300 bg-surface-50 dark:bg-surface-700 border border-surface-200 dark:border-surface-600 hover:bg-surface-100 transition-colors"
                    title={`Reset ${adjustSideTitle} crop`}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Crop</span>
                  </button>
                </div>

                {isAdjustCropped && (
                  <button
                    type="button"
                    onClick={() => downloadSideCrop(resolvedPreviewAdjustSide)}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800/60 hover:bg-emerald-100 transition-colors"
                    title={`Download ${adjustSideTitle} cropped image`}
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Save CR80 ({adjustSideTitle})</span>
                  </button>
                )}

                {/* Rotate & Zoom controls */}
                <div className="grid grid-cols-4 gap-1">
                  <button
                    type="button"
                    onClick={() => rotateSide(resolvedPreviewAdjustSide, "ccw")}
                    className="p-1.5 rounded-lg bg-surface-50 dark:bg-surface-700 hover:bg-surface-100 text-surface-700 dark:text-surface-300 border border-surface-200 dark:border-surface-600 flex items-center justify-center"
                    title="Rotate 90° Counterclockwise"
                    aria-label="Rotate Counterclockwise"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => rotateSide(resolvedPreviewAdjustSide, "cw")}
                    className="p-1.5 rounded-lg bg-surface-50 dark:bg-surface-700 hover:bg-surface-100 text-surface-700 dark:text-surface-300 border border-surface-200 dark:border-surface-600 flex items-center justify-center"
                    title="Rotate 90° Clockwise"
                    aria-label="Rotate Clockwise"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => zoomSide(resolvedPreviewAdjustSide, -0.2)}
                    className="p-1.5 rounded-lg bg-surface-50 dark:bg-surface-700 hover:bg-surface-100 text-surface-700 dark:text-surface-300 border border-surface-200 dark:border-surface-600 flex items-center justify-center"
                    title="Zoom Out"
                    aria-label="Zoom Out"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => zoomSide(resolvedPreviewAdjustSide, 0.2)}
                    className="p-1.5 rounded-lg bg-surface-50 dark:bg-surface-700 hover:bg-surface-100 text-surface-700 dark:text-surface-300 border border-surface-200 dark:border-surface-600 flex items-center justify-center"
                    title="Zoom In"
                    aria-label="Zoom In"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Enhance, Size & DPI, Before/After, Enlarge, Full Page */}
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleFocusEnhancePanel(resolvedPreviewAdjustSide)}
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
                    onClick={() => handleFocusPrintPanel(resolvedPreviewAdjustSide)}
                    className="px-2 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors flex items-center justify-center gap-1 bg-white dark:bg-surface-700 text-surface-700 dark:text-surface-300 border-surface-200 dark:border-surface-600 hover:bg-surface-100"
                  >
                    <Printer className="w-3 h-3 text-brand-600 dark:text-brand-400" />
                    <span>Size &amp; DPI</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setLightboxSide(resolvedPreviewAdjustSide)}
                    className="px-2 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors flex items-center justify-center gap-1 bg-white dark:bg-surface-700 text-surface-700 dark:text-surface-300 border-surface-200 dark:border-surface-600 hover:bg-surface-100"
                  >
                    <Maximize2 className="w-3 h-3 text-brand-600 dark:text-brand-400" />
                    <span>Enlarge</span>
                  </button>

                  {isAdjustCropped && (
                    <button
                      type="button"
                      onClick={() => toggleSideActiveView(resolvedPreviewAdjustSide)}
                      className="px-2 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors flex items-center justify-center gap-1 bg-white dark:bg-surface-700 text-surface-700 dark:text-surface-300 border-surface-200 dark:border-surface-600 hover:bg-surface-100"
                    >
                      <Eye className="w-3 h-3 text-surface-500" />
                      <span>{isAdjustViewingOriginal ? "Cropped" : "Full Page"}</span>
                    </button>
                  )}

                  {hasAdjustEnhancements && isAdjustCropped && (
                    <button
                      type="button"
                      onClick={() => toggleSideBeforeAfter(resolvedPreviewAdjustSide)}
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

          {/* GROUPS E & F: PRINT STUDIO SETTINGS + EXPORT & DOWNLOAD */}
          <DocumentPrintStudioSidebarControls
            controller={printStudioController}
            isSettingsOpen={isPrintStudioSettingsOpen}
            onToggleSettingsOpen={() => setIsPrintStudioSettingsOpen((v) => !v)}
          />
        </aside>

        {/* COLUMN 2: FRONT SIDE PREVIEW (CENTER) */}
        {isFrontActive && (
          <div
            className={cn(
              "order-1 md:order-none md:col-start-2 md:row-start-1 lg:col-start-2 lg:row-start-1 min-w-0 ration-preview-sticky",
              !isBackActive && "lg:col-end-4"
            )}
          >
            <DocumentSideWorkspace
              side="front"
              sideResult={state.front}
              sourceFile={state.source}
              docDef={currentDocDef}
              otherCrop={state.back.crop}
              otherSideTitle="Back Side Region"
              onOpenCropEditor={openCropEditor}
              onCloseCropEditor={closeCropEditor}
              onCropChange={setSideCrop}
              onRotationChange={setSideRotation}
              onZoomChange={setSideZoom}
              onAspectRatioLockedChange={setSideAspectRatioLocked}
              onApplyCrop={applyCrop}
              onAutoCrop={runAutoDetection}
              onResetCrop={resetCrop}
              onReplace={triggerBrowse}
              onToggleView={toggleSideActiveView}
              onRotateSide={rotateSide}
              onZoomSide={zoomSide}
              onDownloadSide={downloadSideCrop}
              onToggleBeforeAfter={toggleSideBeforeAfter}
              onOpenEnhancePanel={handleFocusEnhancePanel}
              onOpenPrintPanel={handleFocusPrintPanel}
              expandedPreview={true}
              onOpenLightbox={setLightboxSide}
            />
          </div>
        )}

        {/* COLUMN 3: BACK SIDE PREVIEW (RIGHT) */}
        {isBackActive && (
          <div
            className={cn(
              "order-2 md:order-none md:col-start-2 lg:row-start-1 min-w-0 ration-preview-sticky",
              isFrontActive
                ? "md:row-start-2 lg:col-start-3"
                : "md:row-start-1 lg:col-start-2 lg:col-end-4"
            )}
          >
            <DocumentSideWorkspace
              side="back"
              sideResult={state.back}
              sourceFile={state.source}
              docDef={currentDocDef}
              otherCrop={state.front.crop}
              otherSideTitle="Front Side Region"
              onOpenCropEditor={openCropEditor}
              onCloseCropEditor={closeCropEditor}
              onCropChange={setSideCrop}
              onRotationChange={setSideRotation}
              onZoomChange={setSideZoom}
              onAspectRatioLockedChange={setSideAspectRatioLocked}
              onApplyCrop={applyCrop}
              onAutoCrop={runAutoDetection}
              onResetCrop={resetCrop}
              onReplace={triggerBrowse}
              onToggleView={toggleSideActiveView}
              onRotateSide={rotateSide}
              onZoomSide={zoomSide}
              onDownloadSide={downloadSideCrop}
              onToggleBeforeAfter={toggleSideBeforeAfter}
              onOpenEnhancePanel={handleFocusEnhancePanel}
              onOpenPrintPanel={handleFocusPrintPanel}
              expandedPreview={true}
              onOpenLightbox={setLightboxSide}
            />
          </div>
        )}
      </div>

      {/* FULL-WIDTH LAYOUT PREVIEW SECTION IMMEDIATELY BELOW THE TOP WORKSPACE */}
      <DocumentPrintStudioLayoutPreview controller={printStudioController} />

      {/* SHARED LIGHTBOX MODAL (Triggered from Group D or Front/Back Preview Cards) */}
      {lightboxSide && lightboxSideResult && (
        <DocumentLightboxModal
          isOpen={true}
          onClose={() => setLightboxSide(null)}
          imageUrl={lightboxImageUrl}
          title={`${lightboxSide === "front" ? "Front Side" : "Back Side"} — ${currentDocDef.name}`}
          subtitle={
            lightboxIsOriginal
              ? "Full source document view"
              : `Cropped & isolated document side (${lightboxDimensions ? `${lightboxDimensions.width}×${lightboxDimensions.height}px` : ""})`
          }
          dimensions={lightboxDimensions}
          initialRotation={lightboxIsOriginal ? lightboxSideResult.rotation : 0}
        />
      )}
    </div>
  );
};
