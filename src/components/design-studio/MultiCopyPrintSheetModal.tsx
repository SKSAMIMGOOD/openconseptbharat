"use client";
/* eslint-disable @next/next/no-img-element */

import React, { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import {
  X,
  Printer,
  RotateCw,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  AlertTriangle,
  Loader2,
  Download,
  Plus,
  Minus,
  Pencil,
  Trash2,
  ZoomIn,
  ZoomOut,
  CopyPlus,
  LayoutGrid,
  Users,
  ArrowRight,
  Check,
  FileArchive,
} from "lucide-react";
import type { DesignDocument } from "@/types/design-studio";
import type {
  PrintSheetConfig,
  PrintSheetLayoutResult,
  PrintPaperSize,
  DuplexFlipEdge,
  CutGuideStyle,
  ManualPrintItem,
  ManualCollectionPrintConfig,
  ManualCollectionLayoutResult,
} from "@/types/design-print-sheet";
import { calculatePrintSheetLayout } from "@/lib/design-studio/print-sheet/sheet-calculation";
import {
  renderPrintSheetToCanvas,
  compilePrintSheetPdf,
} from "@/lib/design-studio/print-sheet/sheet-compiler";
import {
  computeDocumentFingerprint,
  deriveDefaultCardDisplayName,
  getReferencedAssetIds,
  resolveDocumentPhysicalDimensionsMm,
} from "@/lib/design-studio/print-sheet/manual-print-collection";
import {
  calculateManualCollectionLayout,
  createDefaultManualCollectionPrintConfig,
} from "@/lib/design-studio/print-sheet/manual-collection-layout";
import {
  compileManualCollectionPdf,
  compileManualCollectionPngZip,
  planManualCollectionPngZipEntries,
  renderManualItemThumbnail,
  renderManualSheetToCanvas,
} from "@/lib/design-studio/print-sheet/manual-collection-renderer";
import { BulkCardCanvasCache } from "@/lib/bulk-id-card/bulk-sheet-renderer";
import { downloadImageBlob } from "@/lib/image/exporter";
import { releaseCanvasBuffer } from "@/lib/utils/memory";
import { WeddingPrintPanel } from "./WeddingPrintPanel";

export interface MultiCopyPrintSheetModalProps {
  isOpen: boolean;
  onClose: () => void;
  document: DesignDocument;
  /** Optional Manual Print Collection items (used for ID card category) */
  collectionItems?: ManualPrintItem[];
  onAddCurrentCard?: () => void;
  onEditCollectionItem?: (itemId: string) => void;
  onSetCollectionItemCopies?: (itemId: string, copies: number) => void;
  onRenameCollectionItem?: (itemId: string, displayName: string) => void;
  onRemoveCollectionItem?: (itemId: string) => void;
  onReorderCollectionItem?: (itemId: string, direction: "up" | "down") => void;
  onClearCollection?: () => void;
  onReuseCurrentDesign?: () => void;
  onChooseAnotherTemplate?: () => void;
}

export const MultiCopyPrintSheetModal: React.FC<
  MultiCopyPrintSheetModalProps
> = ({
  isOpen,
  onClose,
  document,
  collectionItems = [],
  onAddCurrentCard,
  onEditCollectionItem,
  onSetCollectionItemCopies,
  onRenameCollectionItem,
  onRemoveCollectionItem,
  onReorderCollectionItem,
  onClearCollection,
  onReuseCurrentDesign,
  onChooseAnotherTemplate,
}) => {
  const isIdCardMode = document.category === "id-card";
  const isWeddingCardMode = document.category === "wedding-card";
  const hasSavedCollection = isIdCardMode && collectionItems.length > 0;

  // Shared Configuration State
  const [paperSize, setPaperSize] = useState<PrintPaperSize>("a4");
  const [orientation, setOrientation] = useState<"portrait" | "landscape">(
    "portrait"
  );
  // Default to 1 copy for ID cards, preserve 10 for unrelated categories
  const [copies, setCopies] = useState<number>(isIdCardMode ? 1 : 10);
  const [pageSelection, setPageSelection] = useState<
    "front-only" | "back-only" | "both-duplex"
  >(document.pages.length > 1 ? "both-duplex" : "front-only");
  const [duplexFlipEdge, setDuplexFlipEdge] =
    useState<DuplexFlipEdge>("long-edge");
  const [rotateCard, setRotateCard] = useState<boolean>(false);
  const [optimizeFill, setOptimizeFill] = useState<boolean>(false);
  const [alignment, setAlignment] = useState<"center" | "top-left">("center");

  // Margins (mm)
  const [marginTop, setMarginTop] = useState<number>(10);
  const [marginBottom, setMarginBottom] = useState<number>(10);
  const [marginLeft, setMarginLeft] = useState<number>(10);
  const [marginRight, setMarginRight] = useState<number>(10);

  // Spacing (mm)
  const [spacingH, setSpacingH] = useState<number>(3);
  const [spacingV, setSpacingV] = useState<number>(3);

  // Cut Guides
  const [cutGuidesEnabled, setCutGuidesEnabled] = useState<boolean>(true);
  const [cutGuideStyle, setCutGuideStyle] = useState<CutGuideStyle>("corners");
  const [includeBorder, setIncludeBorder] = useState<boolean>(false);

  // Preview & Export State
  const [activeSheetIndex, setActiveSheetIndex] = useState<number>(0);
  const [previewZoom, setPreviewZoom] = useState<number>(1.0);
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportProgress, setExportProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Collection UI helpers
  const [confirmClear, setConfirmClear] = useState<boolean>(false);
  const [renamingItemId, setRenamingItemId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState<string>("");
  const [thumbnails, setThumbnails] = useState<Record<string, { sig: string; url: string }>>({});
  const canvasCacheRef = useRef<BulkCardCanvasCache>(new BulkCardCanvasCache(40));

  useEffect(() => {
    const cache = canvasCacheRef.current;
    return () => {
      cache.clear();
    };
  }, []);

  // Reset default copy count if category switches
  useEffect(() => {
    setCopies(isIdCardMode ? 1 : 10);
  }, [isIdCardMode]);

  // Sync pageSelection when switching between single-sided and double-sided docs/collections
  const anyBackAvailable = useMemo(() => {
    if (hasSavedCollection) {
      return collectionItems.some((item) => item.hasBackSide);
    }
    return document.pages.length > 1;
  }, [hasSavedCollection, collectionItems, document.pages.length]);

  useEffect(() => {
    if (!anyBackAvailable && pageSelection !== "front-only") {
      setPageSelection("front-only");
    }
  }, [anyBackAvailable, pageSelection]);

  // Effective items for ID Card Mode (either saved collection OR quick 1-card item)
  const effectiveManualItems = useMemo<ManualPrintItem[]>(() => {
    if (!isIdCardMode) return [];
    if (hasSavedCollection) return collectionItems;

    const { widthMm, heightMm } = resolveDocumentPhysicalDimensionsMm(document);
    return [
      {
        id: `quick-${document.id}`,
        document,
        displayName: deriveDefaultCardDisplayName(document, 0),
        frontPageId: document.pages[0]?.id || "page-1",
        backPageId: document.pages[1]?.id,
        hasBackSide: document.pages.length > 1,
        widthMm,
        heightMm,
        orientation: document.orientation,
        assetIds: getReferencedAssetIds(document),
        copies: Math.max(1, Math.floor(copies || 1)),
        order: 0,
        revision: 1,
        contentFingerprint: computeDocumentFingerprint(document),
        createdAt: document.metadata.createdAt,
        updatedAt: document.metadata.updatedAt,
      },
    ];
  }, [isIdCardMode, hasSavedCollection, collectionItems, document, copies]);

  const currentDocAlreadyInCollection = useMemo(() => {
    if (!hasSavedCollection) return false;
    const fp = computeDocumentFingerprint(document);
    return collectionItems.some((item) => item.contentFingerprint === fp);
  }, [hasSavedCollection, collectionItems, document]);

  // Lazy thumbnails for saved collection items
  useEffect(() => {
    if (!isOpen || !hasSavedCollection) return;
    let cancelled = false;

    for (const item of collectionItems) {
      const sig = `${item.revision}:${item.updatedAt}`;
      if (thumbnails[item.id]?.sig === sig) continue;

      void renderManualItemThumbnail(item, 64).then((url) => {
        if (cancelled || !url) return;
        setThumbnails((prev) => ({
          ...prev,
          [item.id]: { sig, url },
        }));
      });
    }

    return () => {
      cancelled = true;
    };
  }, [isOpen, hasSavedCollection, collectionItems, thumbnails]);

  // ============================================================================
  // Legacy Single-Document Config & Layout (non-ID-card categories)
  // ============================================================================
  const legacyConfig = useMemo<PrintSheetConfig>(() => {
    return {
      paperSize,
      orientation,
      copies,
      pageSelection,
      frontPageId: document.pages[0]?.id,
      backPageId: document.pages[1]?.id || document.pages[0]?.id,
      duplexFlipEdge,
      marginsMm: {
        top: marginTop,
        bottom: marginBottom,
        left: marginLeft,
        right: marginRight,
      },
      spacingMm: {
        horizontal: spacingH,
        vertical: spacingV,
      },
      rotateCard,
      alignment,
      cutGuides: {
        enabled: cutGuidesEnabled,
        style: cutGuideStyle,
        color: "#94a3b8",
        widthPt: 0.75,
        includeBorder,
        borderColor: "#cbd5e1",
      },
      dpi: 300,
    };
  }, [
    paperSize,
    orientation,
    copies,
    pageSelection,
    document,
    duplexFlipEdge,
    marginTop,
    marginBottom,
    marginLeft,
    marginRight,
    spacingH,
    spacingV,
    rotateCard,
    alignment,
    cutGuidesEnabled,
    cutGuideStyle,
    includeBorder,
  ]);

  const legacyLayout = useMemo<PrintSheetLayoutResult | null>(() => {
    if (isIdCardMode) return null;
    return calculatePrintSheetLayout(document, legacyConfig);
  }, [isIdCardMode, document, legacyConfig]);

  // ============================================================================
  // Manual ID Card Collection Config & Layout (ID card category)
  // ============================================================================
  const manualConfig = useMemo<ManualCollectionPrintConfig>(() => {
    const defaults = createDefaultManualCollectionPrintConfig(effectiveManualItems);
    return {
      ...defaults,
      paperSize: paperSize === "4x6" ? "4x6" : "a4",
      orientation,
      pageSelection,
      duplexFlipEdge,
      optimizeFill,
      alignment,
      marginsMm: {
        top: marginTop,
        bottom: marginBottom,
        left: marginLeft,
        right: marginRight,
      },
      spacingMm: {
        horizontal: spacingH,
        vertical: spacingV,
      },
      cutGuides: {
        enabled: cutGuidesEnabled,
        style: cutGuideStyle,
        color: "#94a3b8",
        widthPt: 0.75,
        includeBorder,
        borderColor: "#cbd5e1",
      },
      dpi: 300,
    };
  }, [
    effectiveManualItems,
    paperSize,
    orientation,
    pageSelection,
    duplexFlipEdge,
    optimizeFill,
    alignment,
    marginTop,
    marginBottom,
    marginLeft,
    marginRight,
    spacingH,
    spacingV,
    cutGuidesEnabled,
    cutGuideStyle,
    includeBorder,
  ]);

  const manualLayout = useMemo<ManualCollectionLayoutResult | null>(() => {
    if (!isIdCardMode) return null;
    return calculateManualCollectionLayout(effectiveManualItems, manualConfig);
  }, [isIdCardMode, effectiveManualItems, manualConfig]);

  const totalSheets = isIdCardMode
    ? manualLayout?.sheets.length || 0
    : legacyLayout?.sheets.length || 0;

  // Keep activeSheetIndex in bounds
  useEffect(() => {
    if (activeSheetIndex >= totalSheets) {
      setActiveSheetIndex(Math.max(0, totalSheets - 1));
    }
  }, [totalSheets, activeSheetIndex]);

  // Generate responsive live preview
  useEffect(() => {
    if (!isOpen) {
      setPreviewDataUrl(null);
      return;
    }

    if (isIdCardMode) {
      const sheet = manualLayout?.sheets[activeSheetIndex];
      if (!manualLayout || !sheet || manualLayout.errors.length > 0) {
        setPreviewDataUrl(null);
        setIsPreviewLoading(false);
        return;
      }

      const controller = new AbortController();
      let active = true;
      setIsPreviewLoading(true);
      setError(null);

      renderManualSheetToCanvas({
        items: effectiveManualItems,
        layout: manualLayout,
        sheet,
        config: manualConfig,
        dpi: 110,
        cache: canvasCacheRef.current,
        showAvailableSlots: true,
        signal: controller.signal,
      })
        .then((canvas) => {
          if (!active) {
            releaseCanvasBuffer(canvas);
            return;
          }
          setPreviewDataUrl(canvas.toDataURL("image/png"));
          releaseCanvasBuffer(canvas);
        })
        .catch((err) => {
          if (active && !controller.signal.aborted) {
            setError("Could not render sheet preview: " + (err?.message || "Unknown error"));
          }
        })
        .finally(() => {
          if (active) setIsPreviewLoading(false);
        });

      return () => {
        active = false;
        controller.abort();
      };
    }

    // Legacy non-ID-card preview
    if (!legacyLayout || legacyLayout.capacityPerSheet === 0) {
      setPreviewDataUrl(null);
      return;
    }

    let active = true;
    setIsPreviewLoading(true);
    setError(null);

    const previewConfig = { ...legacyConfig, dpi: 100 };
    renderPrintSheetToCanvas(document, legacyLayout, activeSheetIndex, previewConfig)
      .then((canvas) => {
        if (!active) {
          releaseCanvasBuffer(canvas);
          return;
        }
        setPreviewDataUrl(canvas.toDataURL("image/png"));
        releaseCanvasBuffer(canvas);
      })
      .catch((err) => {
        if (active) setError("Could not render sheet preview: " + err.message);
      })
      .finally(() => {
        if (active) setIsPreviewLoading(false);
      });

    return () => {
      active = false;
    };
  }, [
    isOpen,
    isIdCardMode,
    manualLayout,
    manualConfig,
    effectiveManualItems,
    legacyLayout,
    legacyConfig,
    activeSheetIndex,
    document,
  ]);

  // Handle PDF Export
  const handleExportPdf = async () => {
    try {
      setIsExporting(true);
      setError(null);
      setExportProgress("Compiling print-ready sheets into PDF...");

      let pdfBytes: Uint8Array;

      if (isIdCardMode && manualLayout) {
        pdfBytes = await compileManualCollectionPdf({
          items: effectiveManualItems,
          layout: manualLayout,
          config: manualConfig,
          onProgress: (current, total) => {
            setExportProgress(`Compiling sheet ${current} of ${total}...`);
          },
        });
      } else if (legacyLayout) {
        pdfBytes = await compilePrintSheetPdf(
          document,
          legacyLayout,
          legacyConfig,
          (current, total) => {
            setExportProgress(`Compiling sheet ${current} of ${total}...`);
          }
        );
      } else {
        throw new Error("Layout is not ready for export.");
      }

      const blob = new Blob([pdfBytes.buffer as ArrayBuffer], {
        type: "application/pdf",
      });
      const baseName = hasSavedCollection
        ? `id-card-collection-${collectionItems.length}-cards`
        : document.metadata.title || "design-print-sheet";
      const cleanTitle = baseName
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, "-")
        .replace(/-+/g, "-");

      downloadImageBlob(blob, `${cleanTitle}-print-sheet.pdf`);
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to compile print sheet PDF.";
      setError(msg);
    } finally {
      setIsExporting(false);
      setExportProgress(null);
    }
  };

  // Planned PNG count for ID Card PNG ZIP export
  const plannedPngEntries = useMemo(() => {
    if (!isIdCardMode) return [];
    return planManualCollectionPngZipEntries(effectiveManualItems, pageSelection);
  }, [isIdCardMode, effectiveManualItems, pageSelection]);

  // Handle Individual High-Res PNG ZIP Export
  const handleExportPngZip = async () => {
    if (!isIdCardMode || isExporting) return;
    try {
      setIsExporting(true);
      setError(null);
      setExportProgress("Rendering high-resolution ID cards...");

      const result = await compileManualCollectionPngZip({
        items: effectiveManualItems,
        pageSelection,
        dpi: 300,
        onProgress: (completed, total) => {
          setExportProgress(`Exporting PNG ${completed} of ${total}...`);
        },
      });

      downloadImageBlob(result.blob, result.fileName);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to export PNG ZIP archive.";
      setError(msg);
    } finally {
      setIsExporting(false);
      setExportProgress(null);
    }
  };

  if (!isOpen) return null;

  const currentLegacySheet = legacyLayout?.sheets[activeSheetIndex];
  const currentManualSheet = manualLayout?.sheets[activeSheetIndex];
  const isCurrentSheetBack = isIdCardMode
    ? Boolean(currentManualSheet?.isBackSide)
    : Boolean(currentLegacySheet?.isBackSide);

  const canDownload = isIdCardMode
    ? Boolean(manualLayout && manualLayout.errors.length === 0 && manualLayout.sheets.length > 0)
    : Boolean(legacyLayout && legacyLayout.capacityPerSheet > 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="print-sheet-modal-title"
    >
      <div className="bg-surface-0 dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-2xl shadow-2xl w-full max-w-6xl overflow-hidden flex flex-col max-h-[94vh]">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-surface-200 dark:border-surface-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-primary-100 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400 flex items-center justify-center font-bold">
              <Printer className="w-4 h-4" />
            </div>
            <div>
              <h2
                id="print-sheet-modal-title"
                className="text-base font-bold text-[#38ff4f] dark:text-surface-100"
              >
                {isIdCardMode
                  ? "ID Card Print Sheet & Collection"
                  : isWeddingCardMode
                  ? "Wedding Card Print & Export"
                  : "Multi-Copy Print Sheet Generator"}
              </h2>
              <p className="text-xs text-[#9bdcff] dark:text-surface-400">
                {isIdCardMode
                  ? hasSavedCollection
                    ? `Printing saved collection: ${manualLayout?.uniqueItemCount ?? collectionItems.length} unique card(s), ${manualLayout?.totalPhysicalCards ?? 0} physical card(s)`
                    : "Quick Print — Current ID card (1 copy default) or add multiple cards to print together"
                  : isWeddingCardMode
                  ? "Print at Original Design Size, Full Page / Fit to Paper, or Multi-Copy Print Sheet"
                  : "Print multiple cards on standard paper with cut marks and duplex alignment"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isExporting}
            className="p-1.5 text-[#ffa8f9] hover:text-[#0F172A] dark:text-surface-400 dark:hover:text-surface-200 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors"
            aria-label="Close print sheet modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Split (Wedding Card mode delegates to WeddingPrintPanel) */}
        {isWeddingCardMode ? (
          <WeddingPrintPanel document={document} onClose={onClose} />
        ) : (
        <>
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-y-auto divide-y lg:divide-y-0 lg:divide-x divide-surface-200 dark:divide-surface-800 min-h-0">
          {/* LEFT PANEL (ID Card Print Collection) — only shown for ID Cards */}
          {isIdCardMode && (
            <div className="lg:col-span-4 p-4 flex flex-col gap-3 bg-surface-50/50 dark:bg-surface-950/30 overflow-y-auto">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-surface-700 dark:text-surface-200 flex items-center gap-1.5">
                    <LayoutGrid className="w-3.5 h-3.5 text-indigo-500" />
                    <span>Print Collection</span>
                  </h3>
                  <p className="text-[11px] text-surface-500 dark:text-surface-400 mt-0.5">
                    {hasSavedCollection
                      ? `${collectionItems.length} unique · ${collectionItems.reduce((s, i) => s + i.copies, 0)} physical cards`
                      : "Quick Print (Current Card, 1 copy)"}
                  </p>
                </div>

                {hasSavedCollection && onClearCollection && (
                  confirmClear ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          onClearCollection();
                          setConfirmClear(false);
                        }}
                        className="px-2 py-1 rounded text-[11px] font-semibold bg-red-600 text-white hover:bg-red-700"
                      >
                        Confirm Clear
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClear(false)}
                        className="px-2 py-1 rounded text-[11px] text-surface-600 dark:text-surface-300 hover:bg-surface-200 dark:hover:bg-surface-800"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmClear(true)}
                      className="text-[11px] font-medium text-red-600 dark:text-red-400 hover:underline"
                    >
                      Clear All
                    </button>
                  )
                )}
              </div>

              {/* Add Current Card CTA */}
              {onAddCurrentCard && (!hasSavedCollection || !currentDocAlreadyInCollection) && (
                <button
                  type="button"
                  onClick={onAddCurrentCard}
                  className="w-full py-2 px-3 rounded-xl border border-indigo-300 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  data-testid="modal-add-current-card-btn"
                >
                  <CopyPlus className="w-3.5 h-3.5" />
                  <span>
                    {hasSavedCollection
                      ? "Add Current Editor Card to Collection"
                      : "Save Current Card to Print Collection"}
                  </span>
                </button>
              )}

              {/* Collection Items List */}
              {hasSavedCollection ? (
                <div className="space-y-2 flex-1 overflow-y-auto pr-0.5 max-h-[320px] lg:max-h-none">
                  {collectionItems.map((item, idx) => {
                    const thumb = thumbnails[item.id]?.url;
                    const isRenaming = renamingItemId === item.id;
                    return (
                      <div
                        key={item.id}
                        className="p-2.5 rounded-xl bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 shadow-xs space-y-2"
                        data-testid={`collection-item-${item.id}`}
                      >
                        <div className="flex items-start gap-2.5">
                          <div className="w-14 h-10 rounded border border-surface-200 dark:border-surface-700 bg-surface-100 dark:bg-surface-800 overflow-hidden shrink-0 flex items-center justify-center">
                            {thumb ? (
                              <img
                                src={thumb}
                                alt={item.displayName}
                                className="w-full h-full object-contain"
                              />
                            ) : (
                              <span className="text-[10px] text-surface-400">ID</span>
                            )}
                          </div>

                          <div className="flex-1 min-w-0">
                            {isRenaming ? (
                              <div className="flex items-center gap-1">
                                <input
                                  type="text"
                                  value={renameDraft}
                                  onChange={(e) => setRenameDraft(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      onRenameCollectionItem?.(item.id, renameDraft);
                                      setRenamingItemId(null);
                                    } else if (e.key === "Escape") {
                                      setRenamingItemId(null);
                                    }
                                  }}
                                  className="w-full px-1.5 py-0.5 text-xs rounded border border-primary-400 bg-white dark:bg-surface-800 text-surface-900 dark:text-surface-100"
                                  autoFocus
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    onRenameCollectionItem?.(item.id, renameDraft);
                                    setRenamingItemId(null);
                                  }}
                                  className="p-1 text-emerald-600 hover:bg-emerald-50 rounded"
                                  aria-label="Save card name"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-1">
                                <span
                                  className="text-xs font-semibold text-surface-900 dark:text-surface-100 truncate cursor-pointer hover:underline"
                                  title="Click to rename"
                                  onClick={() => {
                                    setRenamingItemId(item.id);
                                    setRenameDraft(item.displayName);
                                  }}
                                >
                                  {item.displayName}
                                </span>
                              </div>
                            )}
                            <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[10px] text-surface-500 dark:text-surface-400">
                              <span>
                                {item.widthMm.toFixed(1)} × {item.heightMm.toFixed(1)} mm
                              </span>
                              <span>•</span>
                              <span>{item.hasBackSide ? "Front + Back" : "Front Only"}</span>
                            </div>
                          </div>

                          {/* Reorder & Remove */}
                          <div className="flex items-center gap-0.5 shrink-0">
                            {onReorderCollectionItem && (
                              <>
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => onReorderCollectionItem(item.id, "up")}
                                  className="p-1 rounded hover:bg-surface-100 dark:hover:bg-surface-800 disabled:opacity-30 text-surface-500"
                                  title="Move up"
                                >
                                  <ChevronUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === collectionItems.length - 1}
                                  onClick={() => onReorderCollectionItem(item.id, "down")}
                                  className="p-1 rounded hover:bg-surface-100 dark:hover:bg-surface-800 disabled:opacity-30 text-surface-500"
                                  title="Move down"
                                >
                                  <ChevronDown className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                            {onRemoveCollectionItem && (
                              <button
                                type="button"
                                onClick={() => onRemoveCollectionItem(item.id)}
                                className="p-1 rounded hover:bg-red-50 dark:hover:bg-red-950/40 text-surface-400 hover:text-red-600"
                                title="Remove from collection"
                                aria-label={`Remove ${item.displayName}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Quantity + Edit Row */}
                        <div className="flex items-center justify-between pt-1.5 border-t border-surface-100 dark:border-surface-800">
                          <div className="flex items-center gap-1">
                            <span className="text-[11px] text-surface-500 dark:text-surface-400 mr-1">
                              Copies:
                            </span>
                            <button
                              type="button"
                              disabled={item.copies <= 1}
                              onClick={() =>
                                onSetCollectionItemCopies?.(item.id, item.copies - 1)
                              }
                              className="w-6 h-6 rounded border border-surface-200 dark:border-surface-700 flex items-center justify-center hover:bg-surface-100 dark:hover:bg-surface-800 disabled:opacity-30"
                              aria-label="Decrease copies"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <input
                              type="number"
                              min={1}
                              max={100}
                              value={item.copies}
                              onChange={(e) =>
                                onSetCollectionItemCopies?.(
                                  item.id,
                                  Math.max(1, parseInt(e.target.value, 10) || 1)
                                )
                              }
                              className="w-11 text-center py-0.5 text-xs font-bold rounded border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800 text-surface-900 dark:text-surface-100"
                              aria-label={`Copies for ${item.displayName}`}
                            />
                            <button
                              type="button"
                              disabled={item.copies >= 100}
                              onClick={() =>
                                onSetCollectionItemCopies?.(item.id, item.copies + 1)
                              }
                              className="w-6 h-6 rounded border border-surface-200 dark:border-surface-700 flex items-center justify-center hover:bg-surface-100 dark:hover:bg-surface-800 disabled:opacity-30"
                              aria-label="Increase copies"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          {onEditCollectionItem && (
                            <button
                              type="button"
                              onClick={() => onEditCollectionItem(item.id)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-primary-700 dark:text-primary-300 bg-primary-50 dark:bg-primary-950/40 hover:bg-primary-100 dark:hover:bg-primary-900/50 transition-colors"
                            >
                              <Pencil className="w-3 h-3" />
                              <span>Edit Card</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-3 rounded-xl border border-dashed border-surface-300 dark:border-surface-700 bg-white/60 dark:bg-surface-900/40 text-[11px] text-surface-600 dark:text-surface-300 space-y-1.5">
                  <p className="font-semibold text-surface-800 dark:text-surface-100">
                    Printing 1 card right now
                  </p>
                  <p>
                    Save this card to your Print Collection to combine multiple different ID cards (with independent copy counts) onto the same sheet.
                  </p>
                </div>
              )}

              {/* Add Different ID Card Actions */}
              {(onReuseCurrentDesign || onChooseAnotherTemplate) && (
                <div className="pt-2 border-t border-surface-200 dark:border-surface-800 space-y-1.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-surface-500 dark:text-surface-400">
                    Add Different ID Card
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {onReuseCurrentDesign && (
                      <button
                        type="button"
                        onClick={onReuseCurrentDesign}
                        className="py-1.5 px-2 rounded-lg border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-800 hover:bg-surface-100 dark:hover:bg-surface-700 text-[11px] font-semibold text-surface-700 dark:text-surface-200 transition-colors"
                      >
                        Reuse Current Design
                      </button>
                    )}
                    {onChooseAnotherTemplate && (
                      <button
                        type="button"
                        onClick={onChooseAnotherTemplate}
                        className="py-1.5 px-2 rounded-lg border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-800 hover:bg-surface-100 dark:hover:bg-surface-700 text-[11px] font-semibold text-surface-700 dark:text-surface-200 transition-colors"
                      >
                        Choose Another Template
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Contextual Link to Bulk ID Card Maker */}
              <div className="p-2.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-900/60 text-[11px] text-surface-700 dark:text-surface-300 flex items-start gap-2">
                <Users className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                <div>
                  Creating ID cards for an entire school, college or organization?{" "}
                  <Link
                    href="/tools/bulk-id-card-maker"
                    className="font-bold text-indigo-700 dark:text-indigo-300 underline hover:no-underline inline-flex items-center gap-0.5"
                  >
                    <span>Use our Free Bulk ID Card Maker</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>{" "}
                  to generate personalized cards from Excel or CSV.
                </div>
              </div>
            </div>
          )}

          {/* CENTER PANEL: Live Sheet Visual Preview */}
          <div
            className={`${
              isIdCardMode ? "lg:col-span-4" : "lg:col-span-7"
            } p-4 sm:p-5 flex flex-col justify-between bg-surface-50/60 dark:bg-surface-950/40 min-h-[380px]`}
          >
            <div>
              {/* Sheet Navigation & Zoom Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[#005b23] dark:text-blue-300 uppercase tracking-wider">
                    Sheet Preview
                  </span>
                  {totalSheets > 0 && (
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                        isCurrentSheetBack
                          ? "bg-purple-100 dark:bg-purple-950/60 text-purple-800 dark:text-purple-300"
                          : "bg-blue-100 dark:bg-blue-950/60 text-[#3464e9] dark:text-blue-300"
                      }`}
                    >
                      {isCurrentSheetBack ? "Back Side" : "Front Side"}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {isIdCardMode && (
                    <div className="flex items-center gap-1 text-[11px] bg-white dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-lg px-1 py-0.5">
                      <button
                        type="button"
                        onClick={() => setPreviewZoom((z) => Math.max(0.6, Number((z - 0.2).toFixed(2))))}
                        className="p-0.5 rounded hover:bg-surface-100 dark:hover:bg-surface-700"
                        aria-label="Zoom out preview"
                      >
                        <ZoomOut className="w-3 h-3" />
                      </button>
                      <span className="px-1 font-semibold min-w-[36px] text-center">
                        {Math.round(previewZoom * 100)}%
                      </span>
                      <button
                        type="button"
                        onClick={() => setPreviewZoom((z) => Math.min(2.2, Number((z + 0.2).toFixed(2))))}
                        className="p-0.5 rounded hover:bg-surface-100 dark:hover:bg-surface-700"
                        aria-label="Zoom in preview"
                      >
                        <ZoomIn className="w-3 h-3" />
                      </button>
                    </div>
                  )}

                  {totalSheets > 1 && (
                    <div className="flex items-center gap-1.5 text-xs text-[#b2d2ff] dark:text-surface-200">
                      <button
                        type="button"
                        disabled={activeSheetIndex === 0}
                        onClick={() =>
                          setActiveSheetIndex((idx) => Math.max(0, idx - 1))
                        }
                        className="p-1 rounded border border-surface-200 dark:border-surface-700 disabled:opacity-30 hover:bg-surface-100 dark:hover:bg-surface-800 text-[#b3d3ff] dark:text-surface-200"
                        aria-label="Previous sheet"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <span className="font-semibold px-1 text-[#003cd3] dark:text-surface-100">
                        Sheet {activeSheetIndex + 1} of {totalSheets}
                      </span>
                      <button
                        type="button"
                        disabled={activeSheetIndex >= totalSheets - 1}
                        onClick={() =>
                          setActiveSheetIndex((idx) =>
                            Math.min(totalSheets - 1, idx + 1)
                          )
                        }
                        className="p-1 rounded border border-surface-200 dark:border-surface-700 disabled:opacity-30 hover:bg-surface-100 dark:hover:bg-surface-800 text-[#1F2937] dark:text-surface-200"
                        aria-label="Next sheet"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Sheet Canvas Container */}
              <div className="relative aspect-[3/4] max-h-[440px] bg-surface-200/50 dark:bg-surface-800/50 rounded-xl border border-surface-200 dark:border-surface-700 overflow-auto flex items-center justify-center p-3 shadow-inner">
                {isPreviewLoading ? (
                  <div className="flex flex-col items-center gap-2 text-surface-500">
                    <Loader2 className="w-6 h-6 animate-spin text-primary-500" />
                    <span className="text-xs">Calculating & rendering sheet...</span>
                  </div>
                ) : previewDataUrl ? (
                  <img
                    src={previewDataUrl}
                    alt="Print sheet preview"
                    style={
                      isIdCardMode
                        ? { transform: `scale(${previewZoom})`, transformOrigin: "center" }
                        : undefined
                    }
                    className="max-h-full max-w-full object-contain shadow-lg rounded border border-surface-300 dark:border-surface-600 bg-white transition-transform"
                  />
                ) : (
                  <div className="text-xs text-red-500 text-center px-4">
                    {(isIdCardMode
                      ? manualLayout?.errors[0]
                      : legacyLayout?.warning) ||
                      "Cannot place cards with current dimensions"}
                  </div>
                )}
              </div>

              {/* Stats Bar */}
              <div className="grid grid-cols-4 gap-2 mt-3 text-center text-xs">
                <div className="p-2 rounded-lg bg-surface-0 dark:bg-surface-800 border border-surface-200 dark:border-surface-700">
                  <div className="text-[10px] text-[#475569] dark:text-surface-400 font-semibold uppercase">
                    Grid
                  </div>
                  <div className="font-bold text-[#0d1017] dark:text-surface-100 mt-0.5">
                    {isIdCardMode
                      ? `${manualLayout?.columns || 0} × ${manualLayout?.rows || 0}`
                      : `${legacyLayout?.columns || 0} × ${legacyLayout?.rows || 0}`}
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-surface-0 dark:bg-surface-800 border border-surface-200 dark:border-surface-700">
                  <div className="text-[10px] text-[#475569] dark:text-surface-400 font-semibold uppercase">
                    Per Sheet
                  </div>
                  <div className="font-bold text-[#0F172A] dark:text-surface-100 mt-0.5">
                    {isIdCardMode
                      ? `${manualLayout?.capacityPerSheet || 0} Cards`
                      : `${legacyLayout?.capacityPerSheet || 0} Cards`}
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-surface-0 dark:bg-surface-800 border border-surface-200 dark:border-surface-700">
                  <div className="text-[10px] text-[#475569] dark:text-surface-400 font-semibold uppercase">
                    Total Cards
                  </div>
                  <div className="font-bold text-[#0F172A] dark:text-surface-100 mt-0.5">
                    {isIdCardMode
                      ? manualLayout?.totalPhysicalCards || 0
                      : legacyConfig.copies}
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-surface-0 dark:bg-surface-800 border border-surface-200 dark:border-surface-700">
                  <div className="text-[10px] text-[#475569] dark:text-surface-400 font-semibold uppercase">
                    Sheets
                  </div>
                  <div className="font-bold text-[#0F172A] dark:text-surface-100 mt-0.5">
                    {totalSheets} {totalSheets === 1 ? "Page" : "Pages"}
                  </div>
                </div>
              </div>
            </div>

            {/* Warnings */}
            {isIdCardMode && manualLayout && (manualLayout.errors.length > 0 || manualLayout.warnings.length > 0) && (
              <div className="mt-3 space-y-1.5">
                {manualLayout.errors.map((errMsg, i) => (
                  <div
                    key={`err-${i}`}
                    className="p-2 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 flex items-start gap-2 text-xs text-red-700 dark:text-red-300"
                  >
                    <AlertTriangle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                    <span>{errMsg}</span>
                  </div>
                ))}
                {manualLayout.warnings.map((warnMsg, i) => (
                  <div
                    key={`warn-${i}`}
                    className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300"
                  >
                    <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    <span>{warnMsg}</span>
                  </div>
                ))}
              </div>
            )}

            {!isIdCardMode && legacyLayout?.warning && (
              <div className="mt-3 p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300">
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <span>{legacyLayout.warning}</span>
              </div>
            )}
          </div>

          {/* RIGHT PANEL: Controls & Print Calibration */}
          <div
            className={`${
              isIdCardMode ? "lg:col-span-4" : "lg:col-span-5"
            } p-4 sm:p-5 flex flex-col justify-between space-y-4 text-xs overflow-y-auto`}
          >
            <div className="space-y-4">
              {/* Paper Selection */}
              <div>
                <label className="block font-bold text-[#f9ffac] dark:text-blue-300 uppercase tracking-wider mb-1.5">
                  1. Paper Size & Orientation
                </label>
                <div className="grid grid-cols-2 gap-2 mb-2">
                  <button
                    type="button"
                    onClick={() => setPaperSize("a4")}
                    className={`p-2 rounded-lg border font-medium text-left transition-colors ${
                      paperSize === "a4"
                        ? "bg-primary-50 dark:bg-primary-950/40 border-primary-500 text-[#c4fff6] dark:text-primary-300"
                        : "border-surface-200 dark:border-surface-700 hover:bg-surface-50 dark:hover:bg-surface-800 text-[#1F2937] dark:text-surface-200"
                    }`}
                  >
                    <div className="font-bold text-[#bdd1ff] dark:text-surface-100">
                      ISO A4
                    </div>
                    <div className="text-[10px] text-[#d0e4ff] dark:text-surface-400">
                      210 × 297 mm
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaperSize("4x6")}
                    className={`p-2 rounded-lg border font-medium text-left transition-colors ${
                      paperSize === "4x6"
                        ? "bg-primary-50 dark:bg-primary-950/40 border-primary-500 text-[#62fa16] dark:text-primary-300"
                        : "border-surface-200 dark:border-surface-700 hover:bg-surface-50 dark:hover:bg-surface-800 text-[#1F2937] dark:text-surface-200"
                    }`}
                  >
                    <div className="font-bold text-[#bed2ff] dark:text-surface-100">
                      4 × 6 in
                    </div>
                    <div className="text-[10px] text-[#bfdaff] dark:text-surface-400">
                      101.6 × 152.4 mm
                    </div>
                  </button>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setOrientation("portrait")}
                    className={`flex-1 py-1.5 px-2 rounded-lg border font-medium text-center transition-colors ${
                      orientation === "portrait"
                        ? "bg-primary-600 text-white border-primary-600 font-semibold"
                        : "border-surface-200 dark:border-surface-700 hover:bg-surface-50 dark:hover:bg-surface-800 text-[#e0c2ff] dark:text-surface-200"
                    }`}
                  >
                    Portrait Sheet
                  </button>
                  <button
                    type="button"
                    onClick={() => setOrientation("landscape")}
                    className={`flex-1 py-1.5 px-2 rounded-lg border font-medium text-center transition-colors ${
                      orientation === "landscape"
                        ? "bg-primary-600 text-white border-primary-600 font-semibold"
                        : "border-surface-200 dark:border-surface-700 hover:bg-surface-50 dark:hover:bg-surface-800 text-[#e8b8ff] dark:text-surface-200"
                    }`}
                  >
                    Landscape Sheet
                  </button>
                </div>
              </div>

              {/* Copies Count (when not in multi-item collection) & Optimize Fill */}
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-surface-200 dark:border-surface-800">
                {!hasSavedCollection ? (
                  <div>
                    <label className="block font-bold text-[#e7caff] dark:text-blue-300 uppercase tracking-wider mb-1">
                      Copies Required
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="100"
                      value={copies}
                      onChange={(e) =>
                        setCopies(Math.max(1, parseInt(e.target.value, 10) || 1))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-surface-200 dark:border-surface-700 bg-surface-0 dark:bg-surface-800 text-xs font-semibold text-[#0F172A] dark:text-surface-100"
                      data-testid="quick-copies-input"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block font-bold text-[#e7caff] dark:text-blue-300 uppercase tracking-wider mb-1">
                      Alignment
                    </label>
                    <select
                      value={alignment}
                      onChange={(e) =>
                        setAlignment(e.target.value as "center" | "top-left")
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-surface-200 dark:border-surface-700 bg-surface-0 dark:bg-surface-800 text-xs font-semibold text-[#0F172A] dark:text-surface-100"
                    >
                      <option value="center">Center Grid</option>
                      <option value="top-left">Top-Left</option>
                    </select>
                  </div>
                )}

                <div>
                  <label className="block font-bold text-[#a6ffdb] dark:text-blue-300 uppercase tracking-wider mb-1">
                    Optimize Fill
                  </label>
                  {isIdCardMode ? (
                    <button
                      type="button"
                      onClick={() => setOptimizeFill(!optimizeFill)}
                      className={`w-full py-1.5 px-2 rounded-lg border flex items-center justify-center gap-1.5 font-medium transition-colors ${
                        optimizeFill
                          ? "bg-primary-50 dark:bg-primary-950/40 border-primary-500 text-[#1D4ED8] dark:text-primary-300 font-semibold"
                          : "border-surface-200 dark:border-surface-700 hover:bg-surface-50 dark:hover:bg-surface-800 text-[#c4a9ff] dark:text-surface-200"
                      }`}
                      title="Maximize cards per sheet via 90° rotation without changing copy counts"
                      data-testid="optimize-fill-btn"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                      <span>
                        {optimizeFill
                          ? manualLayout?.isRotated
                            ? "Auto (90°)"
                            : "Auto (0°)"
                          : "Off (0°)"}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setRotateCard(!rotateCard)}
                      className={`w-full py-1.5 px-2 rounded-lg border flex items-center justify-center gap-1.5 font-medium transition-colors ${
                        rotateCard
                          ? "bg-primary-50 dark:bg-primary-950/40 border-primary-500 text-[#1D4ED8] dark:text-primary-300 font-semibold"
                          : "border-surface-200 dark:border-surface-700 hover:bg-surface-50 dark:hover:bg-surface-800 text-[#c4a9ff] dark:text-surface-200"
                      }`}
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                      <span>{rotateCard ? "Rotated 90°" : "Default 0°"}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Duplex / Page Selection */}
              <div className="pt-2 border-t border-surface-200 dark:border-surface-800">
                <label className="block font-bold text-[#ddffc8] dark:text-blue-300 uppercase tracking-wider mb-1.5">
                  Print Sides & Duplex Alignment
                </label>
                <div className="grid grid-cols-3 gap-1.5 mb-2">
                  <button
                    type="button"
                    onClick={() => setPageSelection("front-only")}
                    className={`py-1 px-2 rounded-lg border text-center transition-colors ${
                      pageSelection === "front-only"
                        ? "bg-primary-600 text-white border-primary-600 font-semibold"
                        : "border-surface-200 dark:border-surface-700 text-[#1F2937] dark:text-surface-200"
                    }`}
                  >
                    Front Only
                  </button>
                  <button
                    type="button"
                    onClick={() => setPageSelection("back-only")}
                    disabled={!anyBackAvailable}
                    className={`py-1 px-2 rounded-lg border text-center transition-colors disabled:opacity-40 ${
                      pageSelection === "back-only"
                        ? "bg-primary-600 text-white border-primary-600 font-semibold"
                        : "border-surface-200 dark:border-surface-700 text-[#1F2937] dark:text-surface-200"
                    }`}
                  >
                    Back Only
                  </button>
                  <button
                    type="button"
                    onClick={() => setPageSelection("both-duplex")}
                    disabled={!anyBackAvailable}
                    className={`py-1 px-2 rounded-lg border text-center transition-colors disabled:opacity-40 ${
                      pageSelection === "both-duplex"
                        ? "bg-primary-600 text-white border-primary-600 font-semibold"
                        : "border-surface-200 dark:border-surface-700 text-[#1F2937] dark:text-surface-200"
                    }`}
                  >
                    Both (Duplex)
                  </button>
                </div>

                {pageSelection === "both-duplex" && anyBackAvailable && (
                  <div className="p-2 rounded-lg bg-surface-100 dark:bg-surface-800/80 border border-surface-200 dark:border-surface-700 flex items-center justify-between">
                    <span className="text-[11px] font-medium text-[#334155] dark:text-surface-300">
                      Flip Edge:
                    </span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => setDuplexFlipEdge("long-edge")}
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                          duplexFlipEdge === "long-edge"
                            ? "bg-primary-600 text-white"
                            : "bg-surface-200 dark:bg-surface-700 text-[#1F2937] dark:text-surface-300"
                        }`}
                      >
                        Long Edge (Standard)
                      </button>
                      <button
                        type="button"
                        onClick={() => setDuplexFlipEdge("short-edge")}
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                          duplexFlipEdge === "short-edge"
                            ? "bg-primary-600 text-white"
                            : "bg-surface-200 dark:bg-surface-700 text-[#1F2937] dark:text-surface-300"
                        }`}
                      >
                        Short Edge
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Spacing & Cut Guides */}
              <div className="pt-2 border-t border-surface-200 dark:border-surface-800 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-medium text-[#c4fff7] dark:text-surface-300 mb-0.5">
                      Card Gap Spacing (mm)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="20"
                      value={spacingH}
                      onChange={(e) => {
                        const val = Math.max(
                          0,
                          parseFloat(e.target.value) || 0
                        );
                        setSpacingH(val);
                        setSpacingV(val);
                      }}
                      className="w-full px-2 py-1 rounded border border-surface-200 dark:border-surface-700 bg-surface-0 dark:bg-surface-800 text-[#0F172A] dark:text-surface-100 font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-[#d4ffd1] dark:text-surface-300 mb-0.5">
                      Page Margin (mm)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="40"
                      value={marginLeft}
                      onChange={(e) => {
                        const val = Math.max(
                          0,
                          parseFloat(e.target.value) || 0
                        );
                        setMarginLeft(val);
                        setMarginRight(val);
                        setMarginTop(val);
                        setMarginBottom(val);
                      }}
                      className="w-full px-2 py-1 rounded border border-surface-200 dark:border-surface-700 bg-surface-0 dark:bg-surface-800 text-[#0F172A] dark:text-surface-100 font-semibold"
                    />
                  </div>
                </div>

                {/* Cut Guide Selector */}
                <div className="flex items-center justify-between pt-1">
                  <label className="flex items-center gap-1.5 cursor-pointer font-medium text-[#fe8484] dark:text-surface-200">
                    <input
                      type="checkbox"
                      checked={cutGuidesEnabled}
                      onChange={(e) => setCutGuidesEnabled(e.target.checked)}
                      className="rounded border-surface-300 text-primary-600"
                    />
                    <span>Print Cut Marks</span>
                  </label>

                  {cutGuidesEnabled && (
                    <select
                      value={cutGuideStyle}
                      onChange={(e) =>
                        setCutGuideStyle(e.target.value as CutGuideStyle)
                      }
                      className="px-2 py-0.5 text-[11px] rounded border border-surface-200 dark:border-surface-700 bg-surface-0 dark:bg-surface-800 text-[#0F172A] dark:text-surface-100 font-medium"
                    >
                      <option value="corners">Corner Ticks</option>
                      <option value="border">Full Grid Lines</option>
                    </select>
                  )}
                </div>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="p-2.5 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-lg text-xs text-red-700 dark:text-red-300">
                {error}
              </div>
            )}

            {/* Actions */}
            <div className="pt-3 border-t border-surface-200 dark:border-surface-800 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={isExporting}
                className="px-3.5 py-1.5 rounded-xl font-medium text-[#475569] hover:text-[#0F172A] dark:text-surface-300 dark:hover:text-surface-100 hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors"
              >
                Cancel
              </button>

              {isIdCardMode && (
                <button
                  type="button"
                  onClick={handleExportPngZip}
                  disabled={isExporting || plannedPngEntries.length === 0}
                  className="px-3.5 py-2 rounded-xl font-semibold bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white shadow-md shadow-emerald-500/25 flex items-center gap-1.5 transition-all disabled:opacity-40"
                  title="Download individual 300 DPI PNG cards in a ZIP archive"
                  data-testid="download-png-zip-btn"
                >
                  {isExporting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{exportProgress || "Exporting..."}</span>
                    </>
                  ) : (
                    <>
                      <FileArchive className="w-4 h-4" />
                      <span>Download PNG ZIP ({plannedPngEntries.length})</span>
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={handleExportPdf}
                disabled={isExporting || !canDownload}
                className="px-4 py-2 rounded-xl font-semibold bg-primary-600 hover:bg-primary-700 active:bg-primary-800 text-white shadow-md shadow-primary-500/25 flex items-center gap-1.5 transition-all disabled:opacity-40"
                data-testid="download-print-sheet-pdf-btn"
              >
                {isExporting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{exportProgress || "Compiling..."}</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    <span>
                      Download PDF ({totalSheets} {totalSheets === 1 ? "Sheet" : "Sheets"})
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
        </>
        )}
      </div>
    </div>
  );
};
