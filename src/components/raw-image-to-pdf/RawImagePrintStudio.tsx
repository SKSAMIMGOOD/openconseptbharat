/* eslint-disable @next/next/no-img-element */
"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  Printer,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Download,
  FileText,
  FileImage,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Minimize2,
  Layout,
  Share2,
  ShieldCheck,
} from "lucide-react";
import { useNotification } from "@/hooks/useNotification";
import { NotificationBanner } from "@/components/common/NotificationBanner";
import { cn } from "@/lib/utils/cn";
import type {
  RawDocumentPage,
  DocumentEnhancementSettings,
  ColorFilterSettings,
  WatermarkConfig,
  PdfCompressionPresetId,
  PdfPageLayoutSettings,
  PdfPaperSizeId,
  PdfMarginMm,
  PdfDocumentAlignment,
  RawImagePdfExportResult,
  RawImageCompressedPdfExportResult,
} from "@/types/raw-image-to-pdf";
import {
  DEFAULT_PDF_COMPRESSION_PRESET,
  PDF_COMPRESSION_PRESETS,
  PDF_PAPER_SIZES,
  DEFAULT_PDF_PAGE_LAYOUT_SETTINGS,
  resolveEffectivePageWatermark,
} from "@/types/raw-image-to-pdf";
import {
  calculatePageLayoutGeometry,
  compileRawImagesToCleanPdf,
  compileCompressedRawImagesToPdf,
  exportSinglePageImage,
  downloadExportBlob,
} from "@/lib/raw-image-to-pdf/pdf-compiler";
import { getCombinedDocumentFilter } from "@/lib/raw-image-to-pdf/annotation-engine";
import {
  canSharePdfFile,
  createShareablePdfFile,
  sharePdfFile,
} from "@/lib/raw-image-to-pdf/pdf-share";

function formatFileSizeDisplay(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export interface RawImagePrintStudioProps {
  pages: RawDocumentPage[];
  activePageIndex: number;
  globalEnhancements: DocumentEnhancementSettings;
  globalColorFilter?: ColorFilterSettings;
  globalWatermark?: WatermarkConfig | null;
  disabled?: boolean;
  className?: string;
}

export const RawImagePrintStudio: React.FC<RawImagePrintStudioProps> = ({
  pages,
  activePageIndex,
  globalEnhancements,
  globalColorFilter,
  globalWatermark = null,
  disabled = false,
  className,
}) => {
  const [isOpen, setIsOpen] = useState(true);

  // Export Format & Quality State
  const [exportFormat, setExportFormat] = useState<"pdf" | "png">("pdf");
  const [exportDpi, setExportDpi] = useState<300 | 600>(600); // 600 DPI default recommended
  const [compressionPreset, setCompressionPreset] = useState<PdfCompressionPresetId>(
    DEFAULT_PDF_COMPRESSION_PRESET
  );
  const [pageLayout, setPageLayout] = useState<PdfPageLayoutSettings>({
    ...DEFAULT_PDF_PAGE_LAYOUT_SETTINGS,
  });
  const [previewPageIndex, setPreviewPageIndex] = useState<number>(activePageIndex);

  // Cached Original & Compressed PDFs (invalidated when pages, edits, DPI, preset, or pageLayout change)
  const cachedOriginalPdfRef = useRef<RawImagePdfExportResult | null>(null);
  const cachedCompressedPdfRef = useRef<RawImageCompressedPdfExportResult | null>(null);

  // Native PDF Sharing State (Phase 07)
  const [shareQualityMode, setShareQualityMode] = useState<"original" | "compressed">(
    "compressed"
  );
  const [preparedSharePdf, setPreparedSharePdf] = useState<{
    mode: "original" | "compressed";
    file: File;
    sizeBytes: number;
  } | null>(null);
  const [shareState, setShareState] = useState<
    "idle" | "preparing" | "ready" | "opening" | "unsupported" | "error"
  >("idle");
  const [shareMessage, setShareMessage] = useState<string | null>(null);
  const [isNativeShareSupported, setIsNativeShareSupported] = useState<boolean>(false);

  useEffect(() => {
    setIsNativeShareSupported(canSharePdfFile());
  }, []);

  const { notifications, notify, removeNotification } = useNotification();
  const hasShownReadyToastRef = useRef<boolean>(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);
  const [pendingLeaveHref, setPendingLeaveHref] = useState<string | null>(null);

  // Execution States
  const [isPrinting, setIsPrinting] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [isGeneratingCompressedPdf, setIsGeneratingCompressedPdf] = useState(false);
  const [isGeneratingPng, setIsGeneratingPng] = useState(false);

  // Cached size comparison state (invalidated when document state or settings change)
  const [lastOriginalPdfBytes, setLastOriginalPdfBytes] = useState<number | null>(null);
  const [lastCompressedPdfInfo, setLastCompressedPdfInfo] = useState<{
    sizeBytes: number;
    sourceTotalBytes: number;
    preset: PdfCompressionPresetId;
  } | null>(null);

  // Progress Feedback
  const [progress, setProgress] = useState<{
    currentPage: number;
    totalPages: number;
    percentage: number;
    statusText: string;
  } | null>(null);

  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);

  const totalPages = pages.length;
  const isBusy =
    isPrinting ||
    isGeneratingPdf ||
    isGeneratingCompressedPdf ||
    isGeneratingPng ||
    shareState === "preparing" ||
    shareState === "opening" ||
    disabled;

  const sourceTotalBytes = useMemo(
    () =>
      pages.reduce((sum, p) => {
        if (p.isCropped && p.croppedBlob) {
          return sum + p.croppedBlob.size;
        }
        return sum + (p.file?.size || p.size || 0);
      }, 0),
    [pages]
  );

  // Sync preview page index within bounds
  useEffect(() => {
    setPreviewPageIndex((prev) => {
      if (pages.length === 0) return 0;
      return Math.min(prev, pages.length - 1);
    });
  }, [pages.length]);

  useEffect(() => {
    if (activePageIndex >= 0 && activePageIndex < pages.length) {
      setPreviewPageIndex(activePageIndex);
    }
  }, [activePageIndex, pages.length]);

  // Invalidate cached PDF & comparison sizes when document content, global edits, DPI, or page layout change
  useEffect(() => {
    cachedOriginalPdfRef.current = null;
    cachedCompressedPdfRef.current = null;
    setPreparedSharePdf(null);
    setShareState((prev) => (prev === "unsupported" ? "unsupported" : "idle"));
    setShareMessage(null);
    setLastOriginalPdfBytes(null);
    setLastCompressedPdfInfo(null);
    if (pages.length > 0) {
      setHasUnsavedChanges(true);
    } else {
      setHasUnsavedChanges(false);
      hasShownReadyToastRef.current = false;
    }
  }, [pages, globalEnhancements, globalColorFilter, globalWatermark, pageLayout]);

  // Invalidate cached original PDF size when Original DPI quality changes
  useEffect(() => {
    cachedOriginalPdfRef.current = null;
    setPreparedSharePdf((prev) => (prev?.mode === "original" ? null : prev));
    setLastOriginalPdfBytes(null);
  }, [exportDpi]);

  // Invalidate cached compressed PDF when compression preset changes
  useEffect(() => {
    cachedCompressedPdfRef.current = null;
    setPreparedSharePdf((prev) => (prev?.mode === "compressed" ? null : prev));
    setLastCompressedPdfInfo(null);
  }, [compressionPreset]);

  const getOrCompileOriginalPdf = async (): Promise<RawImagePdfExportResult> => {
    if (cachedOriginalPdfRef.current) {
      return cachedOriginalPdfRef.current;
    }
    const result = await compileRawImagesToCleanPdf({
      pages,
      globalEnhancements,
      globalColorFilter,
      globalWatermark,
      pageLayout,
      quality: exportDpi === 600 ? 0.98 : 0.92,
      onProgress: (p) => setProgress(p),
    });
    cachedOriginalPdfRef.current = result;
    return result;
  };

  const getOrCompileCompressedPdf = async (): Promise<RawImageCompressedPdfExportResult> => {
    if (cachedCompressedPdfRef.current) {
      return cachedCompressedPdfRef.current;
    }
    const result = await compileCompressedRawImagesToPdf({
      pages,
      globalEnhancements,
      globalColorFilter,
      globalWatermark,
      pageLayout,
      preset: compressionPreset,
      onProgress: (p) => setProgress(p),
    });
    cachedCompressedPdfRef.current = result;
    return result;
  };

  // Handle Download Print-Ready PDF (Original)
  const handleDownloadPdf = async () => {
    if (pages.length === 0 || isBusy) return;

    setIsGeneratingPdf(true);
    setErrorNotice(null);
    setSuccessNotice(null);

    try {
      const result = await getOrCompileOriginalPdf();

      setLastOriginalPdfBytes(result.sizeBytes);
      downloadExportBlob(result.blob, result.fileName);
      setHasUnsavedChanges(false);
      removeNotification("pdf-ready-toast");
      notify({
        id: "download-started-toast",
        type: "success",
        icon: <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />,
        title: "Download started! 🚀",
        message: "Your files, your device, your control.",
        duration: 4500,
      });

      const sizeFormatted = formatFileSizeDisplay(result.sizeBytes);

      setSuccessNotice(
        `Print-ready PDF downloaded: ${result.fileName} (${sizeFormatted}, ${result.pageCount} ${
          result.pageCount === 1 ? "page" : "pages"
        }).`
      );
    } catch (err: any) {
      setErrorNotice(err?.message || "Failed to generate print-ready PDF.");
    } finally {
      setIsGeneratingPdf(false);
      setProgress(null);
    }
  };

  // Handle Download Compressed PDF
  const handleDownloadCompressedPdf = async () => {
    if (pages.length === 0 || isBusy) return;

    setIsGeneratingCompressedPdf(true);
    setErrorNotice(null);
    setSuccessNotice(null);

    try {
      const result = await getOrCompileCompressedPdf();

      setLastCompressedPdfInfo({
        sizeBytes: result.sizeBytes,
        sourceTotalBytes: result.sourceTotalBytes,
        preset: result.preset,
      });

      downloadExportBlob(result.blob, result.fileName);
      setHasUnsavedChanges(false);
      removeNotification("pdf-ready-toast");
      notify({
        id: "download-started-toast",
        type: "success",
        icon: <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />,
        title: "Download started! 🚀",
        message: "Your files, your device, your control.",
        duration: 4500,
      });

      const sizeFormatted = formatFileSizeDisplay(result.sizeBytes);
      const presetLabel = PDF_COMPRESSION_PRESETS[result.preset].label;

      setSuccessNotice(
        `Compressed PDF (${presetLabel}) downloaded: ${result.fileName} (${sizeFormatted}, ${
          result.pageCount
        } ${result.pageCount === 1 ? "page" : "pages"}).`
      );
    } catch (err: any) {
      setErrorNotice(err?.message || "Failed to generate compressed PDF.");
    } finally {
      setIsGeneratingCompressedPdf(false);
      setProgress(null);
    }
  };

  // Handle Download Single-Page PNG
  const handleDownloadPng = async () => {
    if (pages.length === 0 || isBusy) return;

    setIsGeneratingPng(true);
    setErrorNotice(null);
    setSuccessNotice(null);

    try {
      const targetPage = pages[activePageIndex] || pages[0];
      const result = await exportSinglePageImage(
        targetPage,
        globalEnhancements,
        globalColorFilter,
        "image/png",
        1.0,
        globalWatermark
      );

      downloadExportBlob(result.blob, result.fileName);
      setHasUnsavedChanges(false);
      notify({
        id: "download-started-toast",
        type: "success",
        icon: <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />,
        title: "Download started! 🚀",
        message: "Your files, your device, your control.",
        duration: 4500,
      });

      const sizeFormatted = `${(result.sizeBytes / 1024).toFixed(1)} KB`;
      setSuccessNotice(
        `High-resolution PNG downloaded: ${result.fileName} (${sizeFormatted}, ${result.width} × ${result.height} px).`
      );
    } catch (err: any) {
      setErrorNotice(err?.message || "Failed to generate PNG image.");
    } finally {
      setIsGeneratingPng(false);
    }
  };

  // Handle Print via Browser
  const handlePrint = async () => {
    if (pages.length === 0 || isBusy) return;

    setIsPrinting(true);
    setErrorNotice(null);
    setSuccessNotice(null);

    try {
      const result = await getOrCompileOriginalPdf();

      setLastOriginalPdfBytes(result.sizeBytes);
      const blobUrl = URL.createObjectURL(result.blob);
      const iframe = document.createElement("iframe");
      iframe.style.position = "fixed";
      iframe.style.right = "0";
      iframe.style.bottom = "0";
      iframe.style.width = "0";
      iframe.style.height = "0";
      iframe.style.border = "0";
      iframe.src = blobUrl;
      document.body.appendChild(iframe);

      iframe.onload = () => {
        try {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
        } catch {
          window.open(blobUrl, "_blank");
        }
        setTimeout(() => {
          try {
            if (document.body.contains(iframe)) document.body.removeChild(iframe);
          } catch {}
          URL.revokeObjectURL(blobUrl);
        }, 60000);
      };

      setSuccessNotice(
        `Print dialog launched for ${result.pageCount} ${
          result.pageCount === 1 ? "page" : "pages"
        }.`
      );
    } catch (err: any) {
      setErrorNotice(err?.message || "Failed to prepare document for printing.");
    } finally {
      setIsPrinting(false);
      setProgress(null);
    }
  };

  // Handle Native PDF File Sharing (WhatsApp / OS Share Menu)
  const handleSharePdf = async () => {
    if (pages.length === 0 || isBusy) return;

    setErrorNotice(null);
    setSuccessNotice(null);
    setShareMessage(null);

    if (!isNativeShareSupported) {
      setShareState("unsupported");
      setShareMessage(
        "Native PDF file sharing is unavailable in this browser. Download the PDF below and attach it manually."
      );
      return;
    }

    // 1. Reuse prepared or cached PDF if available for instant user-activated sharing
    let targetFile: File | null =
      preparedSharePdf && preparedSharePdf.mode === shareQualityMode
        ? preparedSharePdf.file
        : null;

    if (!targetFile) {
      const cached =
        shareQualityMode === "original"
          ? cachedOriginalPdfRef.current
          : cachedCompressedPdfRef.current;
      if (cached) {
        targetFile = createShareablePdfFile(cached.blob, cached.fileName);
        setPreparedSharePdf({
          mode: shareQualityMode,
          file: targetFile,
          sizeBytes: cached.sizeBytes,
        });
      }
    }

    // 2. Otherwise compile the selected quality mode first
    if (!targetFile) {
      setShareState("preparing");
      try {
        if (shareQualityMode === "original") {
          const result = await getOrCompileOriginalPdf();
          setLastOriginalPdfBytes(result.sizeBytes);
          targetFile = createShareablePdfFile(result.blob, result.fileName);
          setPreparedSharePdf({
            mode: "original",
            file: targetFile,
            sizeBytes: result.sizeBytes,
          });
        } else {
          const result = await getOrCompileCompressedPdf();
          setLastCompressedPdfInfo({
            sizeBytes: result.sizeBytes,
            sourceTotalBytes: result.sourceTotalBytes,
            preset: result.preset,
          });
          targetFile = createShareablePdfFile(result.blob, result.fileName);
          setPreparedSharePdf({
            mode: "compressed",
            file: targetFile,
            sizeBytes: result.sizeBytes,
          });
        }
      } catch (err: any) {
        setShareState("error");
        setShareMessage(err?.message || "Failed to prepare PDF for sharing.");
        return;
      } finally {
        setProgress(null);
      }

      notify({
        id: "share-ready-toast",
        type: "success",
        icon: <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />,
        title: "Ready to share! ✨",
        message: "Pick your favorite app.",
        duration: 4500,
      });
    }

    // 3. Invoke navigator.share() with the actual PDF File
    setShareState("opening");
    const shareOutcome = await sharePdfFile(targetFile);

    if (shareOutcome.status === "shared") {
      setShareState("ready");
      setHasUnsavedChanges(false);
      removeNotification("pdf-ready-toast");
      setSuccessNotice(
        `Share menu completed for ${targetFile.name} (${formatFileSizeDisplay(targetFile.size)}).`
      );
    } else if (shareOutcome.status === "cancelled") {
      // Normal cancellation: keep prepared PDF ready, no error, no auto-download
      setShareState("ready");
    } else if (shareOutcome.status === "unsupported") {
      setShareState("unsupported");
      setShareMessage(
        shareOutcome.message ||
          "Native PDF file sharing is unavailable in this browser. Download the PDF instead."
      );
    } else {
      setShareState("ready");
      setShareMessage(
        shareOutcome.message ||
          "PDF is ready to share. Tap 'Share Ready PDF' to open your device's share menu."
      );
    }
  };

  const handleDownloadPdfRef = useRef(handleDownloadPdf);
  const handleDownloadCompressedRef = useRef(handleDownloadCompressedPdf);
  const handleSharePdfRef = useRef(handleSharePdf);
  handleDownloadPdfRef.current = handleDownloadPdf;
  handleDownloadCompressedRef.current = handleDownloadCompressedPdf;
  handleSharePdfRef.current = handleSharePdf;

  // Show Document Ready notification once when entering export workspace with completed pages
  useEffect(() => {
    if (disabled || pages.length === 0 || hasShownReadyToastRef.current) {
      return;
    }

    hasShownReadyToastRef.current = true;
    const isPdfPrepared = Boolean(
      preparedSharePdf || cachedOriginalPdfRef.current || cachedCompressedPdfRef.current
    );

    notify({
      id: "pdf-ready-toast",
      type: "success",
      icon: <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />,
      title: isPdfPrepared
        ? "Your PDF is ready! 🎉"
        : "Your documents are ready to export! 🎉",
      message:
        "Save it or share it before you go. We don't keep your files — privacy is our thing. 😎",
      supportingText:
        "Leaving or refreshing this page will clear your current session.",
      duration: 0,
      actions: [
        {
          label: "Download PDF",
          variant: "primary",
          onClick: () => {
            removeNotification("pdf-ready-toast");
            if (shareQualityMode === "compressed") {
              handleDownloadCompressedRef.current();
            } else {
              handleDownloadPdfRef.current();
            }
          },
        },
        {
          label: "Share PDF",
          variant: "success",
          onClick: () => {
            removeNotification("pdf-ready-toast");
            handleSharePdfRef.current();
          },
        },
      ],
    });
  }, [disabled, pages.length, preparedSharePdf, shareQualityMode, notify, removeNotification]);

  // Unsaved-session protection: beforeunload + in-app link guard
  useEffect(() => {
    if (!hasUnsavedChanges || pages.length === 0) return;

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };

    const handleDocumentClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (
        !href ||
        href.startsWith("#") ||
        href.startsWith("javascript:") ||
        anchor.target === "_blank"
      ) {
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      setPendingLeaveHref(anchor.href);
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    document.addEventListener("click", handleDocumentClick, true);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      document.removeEventListener("click", handleDocumentClick, true);
    };
  }, [hasUnsavedChanges, pages.length]);

  return (
    <section
      id="print-studio-section"
      data-testid="print-studio-section"
      className={cn(
        "bg-white dark:bg-surface-900 rounded-2xl border border-surface-200 dark:border-surface-800 shadow-xs transition-all overflow-hidden",
        className
      )}
      aria-label="WhatsApp Image to Clean PDF Print & Export Studio"
    >
      {/* 1. Header Bar with Expand/Collapse */}
      <div
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full px-4 py-3 sm:px-5 sm:py-3.5 flex items-center justify-between cursor-pointer select-none bg-surface-50/70 dark:bg-surface-850 hover:bg-surface-100/70 dark:hover:bg-surface-800/80 transition-colors gap-3"
        role="button"
        tabIndex={0}
        aria-expanded={isOpen}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setIsOpen((prev) => !prev);
          }
        }}
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center border border-blue-200/80 dark:border-blue-800/80 shrink-0">
            <Printer className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm sm:text-base font-extrabold text-surface-900 dark:text-surface-100 tracking-tight">
                Print & Export Studio
              </h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/50 uppercase tracking-wider">
                A4 Vector PDF Ready
              </span>
            </div>
            <p className="text-xs text-surface-500 dark:text-surface-400 mt-0.5">
              Compile all edited pages into one print-ready vector-calibrated A4 PDF document
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Active Settings Summary Badge in Header */}
          <span className="hidden sm:inline-flex text-[11px] font-bold px-2.5 py-1 rounded-lg bg-surface-200/70 dark:bg-surface-800 text-surface-700 dark:text-surface-300 border border-surface-300/60 dark:border-surface-700">
            {pageLayout.paperSize.toUpperCase()}{" "}
            {pageLayout.orientation === "portrait" ? "Portrait" : "Landscape"} • {totalPages}{" "}
            {totalPages === 1 ? "Page" : "Pages"} •{" "}
            {exportFormat === "pdf" ? "Multi-Page PDF" : "Lossless PNG"}
          </span>

          <button
            type="button"
            className="p-1 rounded-lg text-surface-400 hover:text-surface-600 dark:hover:text-surface-200"
            aria-label={isOpen ? "Collapse Print Studio" : "Expand Print Studio"}
          >
            <ChevronDown
              className={cn("w-4 h-4 transition-transform duration-200", isOpen && "rotate-180")}
            />
          </button>
        </div>
      </div>

      {/* 2. Collapsible Body */}
      {isOpen && (
        <div className="p-4 sm:p-5 space-y-4 border-t border-surface-200/80 dark:border-surface-800">
          {/* Action Bar (Print Document, Download PDF, Download PNG) */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-gradient-to-r from-blue-50/80 to-indigo-50/60 dark:from-blue-950/30 dark:to-indigo-950/20 border border-blue-200/80 dark:border-blue-900/60 shadow-2xs">
            <div>
              <h4 className="text-sm font-extrabold text-surface-900 dark:text-surface-100 flex items-center gap-2">
                <Printer className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>Print & Export Studio</span>
              </h4>
              <p className="text-xs text-surface-600 dark:text-surface-400 mt-0.5">
                Output physical prints via browser dialog or download vector-sized print-ready PDFs
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Print Document via Browser Print */}
              <button
                type="button"
                onClick={handlePrint}
                disabled={isBusy}
                data-testid="print-document-button"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-white dark:bg-surface-800 hover:bg-surface-100 dark:hover:bg-surface-700 text-surface-800 dark:text-surface-200 border border-surface-200 dark:border-surface-700 shadow-2xs transition-all disabled:opacity-50 cursor-pointer"
                title="Print document directly using browser print dialog"
              >
                <Printer className="w-3.5 h-3.5 text-surface-600 dark:text-surface-400" />
                <span>{isPrinting ? "Preparing Print..." : "Print Document"}</span>
              </button>

              {/* Download Primary Action (PDF or PNG) */}
              {exportFormat === "pdf" ? (
                <>
                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    disabled={isBusy}
                    data-testid="download-pdf-button"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white shadow-xs transition-all disabled:opacity-50 cursor-pointer"
                    title="Download combined vector-calibrated A4 Original PDF"
                  >
                    {isGeneratingPdf ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Download className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {isGeneratingPdf
                        ? "Compiling PDF..."
                        : `Download Original PDF (${totalPages}p)`}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadCompressedPdf}
                    disabled={isBusy}
                    data-testid="download-compressed-pdf-button"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white shadow-xs transition-all disabled:opacity-50 cursor-pointer"
                    title={`Download compressed A4 PDF (${PDF_COMPRESSION_PRESETS[compressionPreset].label})`}
                  >
                    {isGeneratingCompressedPdf ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Minimize2 className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {isGeneratingCompressedPdf
                        ? "Compressing PDF..."
                        : `Download Compressed PDF (${totalPages}p)`}
                    </span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={handleDownloadPng}
                  disabled={isBusy}
                  data-testid="download-png-button"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white shadow-xs transition-all disabled:opacity-50 cursor-pointer"
                  title="Download active page as lossless PNG"
                >
                  {isGeneratingPng ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  <span>{isGeneratingPng ? "Generating PNG..." : `Download Page ${activePageIndex + 1} PNG`}</span>
                </button>
              )}
            </div>
          </div>

          {/* Download Format & Resolution Selection Area */}
          <div
            data-testid="download-format-selection-area"
            className="p-4 rounded-xl bg-surface-50/80 dark:bg-surface-850 border border-surface-200/90 dark:border-surface-800 text-xs shadow-2xs space-y-3"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-surface-900 dark:text-surface-100 text-sm">
                      Export Format & Quality
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                      High-Resolution Export
                    </span>
                  </div>
                  <p className="text-[11px] text-surface-600 dark:text-surface-400 mt-0.5">
                    Recommended for high-quality document downloads. Choose 600 DPI for the best available detail.
                  </p>
                </div>
              </div>

              {/* Format Switcher (PDF vs PNG) */}
              <div className="inline-flex items-center gap-1 p-1 bg-surface-200/70 dark:bg-surface-800 rounded-xl shrink-0">
                <button
                  type="button"
                  onClick={() => setExportFormat("pdf")}
                  data-testid="format-select-pdf"
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer",
                    exportFormat === "pdf"
                      ? "bg-white dark:bg-surface-900 text-blue-700 dark:text-blue-300 shadow-2xs font-extrabold ring-1 ring-blue-500/20"
                      : "text-surface-600 dark:text-surface-400 hover:text-surface-900 dark:hover:text-surface-100"
                  )}
                  title="PDF Document: Print-ready vector calibrated document"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>PDF Document</span>
                  <span className="text-[9px] font-bold px-1 py-0.2 rounded bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300">
                    Rec
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setExportFormat("png")}
                  data-testid="format-select-png"
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer",
                    exportFormat === "png"
                      ? "bg-white dark:bg-surface-900 text-blue-700 dark:text-blue-300 shadow-2xs font-extrabold ring-1 ring-blue-500/20"
                      : "text-surface-600 dark:text-surface-400 hover:text-surface-900 dark:hover:text-surface-100"
                  )}
                  title="Lossless PNG: Recommended for high-quality image downloads"
                >
                  <FileImage className="w-3.5 h-3.5" />
                  <span>PNG Image</span>
                </button>
              </div>
            </div>

            {/* Resolution Selector & Dimension Details */}
            <div className="pt-2.5 border-t border-surface-200/70 dark:border-surface-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-surface-700 dark:text-surface-300">
                  Export Resolution:
                </span>
                <div className="inline-flex items-center gap-1 p-0.5 bg-surface-200/60 dark:bg-surface-800 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setExportDpi(600)}
                    data-testid="dpi-select-600"
                    className={cn(
                      "px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer",
                      exportDpi === 600
                        ? "bg-white dark:bg-surface-900 text-blue-700 dark:text-blue-300 shadow-2xs font-bold ring-1 ring-blue-500/20"
                        : "text-surface-600 dark:text-surface-400 hover:text-surface-900 dark:hover:text-surface-100"
                    )}
                    title="600 DPI — High quality (recommended for sharp text and clean document lines)"
                  >
                    600 DPI (High Quality - Recommended)
                  </button>
                  <button
                    type="button"
                    onClick={() => setExportDpi(300)}
                    data-testid="dpi-select-300"
                    className={cn(
                      "px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer",
                      exportDpi === 300
                        ? "bg-white dark:bg-surface-900 text-blue-700 dark:text-blue-300 shadow-2xs font-bold"
                        : "text-surface-600 dark:text-surface-400 hover:text-surface-900 dark:hover:text-surface-100"
                    )}
                    title="300 DPI — Standard print quality"
                  >
                    300 DPI (Standard)
                  </button>
                </div>
              </div>

              {/* Pixel / Page Dimension Info Pill */}
              <div className="flex items-center gap-1.5 text-[11px] font-mono text-surface-500 dark:text-surface-400">
                <span className="font-semibold text-surface-700 dark:text-surface-300">
                  A4:
                </span>
                <span>595 × 842 pt</span>
                <span className="text-[10px] uppercase font-sans text-surface-400">
                  • {totalPages} {totalPages === 1 ? "page" : "pages"} ({exportFormat.toUpperCase()})
                </span>
              </div>
            </div>

            {/* PDF Compression Preset Selector */}
            {exportFormat === "pdf" && (
              <div
                data-testid="compression-preset-selector"
                className="pt-2.5 border-t border-surface-200/70 dark:border-surface-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-bold text-surface-700 dark:text-surface-300">
                    Compressed PDF Preset:
                  </span>
                  <div className="inline-flex items-center gap-1 p-0.5 bg-surface-200/60 dark:bg-surface-800 rounded-lg">
                    {(["high", "balanced", "small"] as PdfCompressionPresetId[]).map((presetId) => {
                      const presetCfg = PDF_COMPRESSION_PRESETS[presetId];
                      const isSelected = compressionPreset === presetId;
                      return (
                        <button
                          key={presetId}
                          type="button"
                          onClick={() => setCompressionPreset(presetId)}
                          disabled={isBusy}
                          data-testid={`compression-preset-${presetId}`}
                          className={cn(
                            "px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer disabled:opacity-50",
                            isSelected
                              ? "bg-white dark:bg-surface-900 text-emerald-700 dark:text-emerald-300 shadow-2xs font-bold ring-1 ring-emerald-500/20"
                              : "text-surface-600 dark:text-surface-400 hover:text-surface-900 dark:hover:text-surface-100"
                          )}
                          title={`${presetCfg.label} (max ${presetCfg.maxDimensionPx}px, JPEG ${Math.round(
                            presetCfg.jpegQuality * 100
                          )}%)`}
                        >
                          {presetCfg.label}
                          {presetId === "balanced" ? " (Default)" : ""}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <span className="text-[11px] text-surface-500 dark:text-surface-400">
                  {PDF_COMPRESSION_PRESETS[compressionPreset].description}
                </span>
              </div>
            )}
          </div>

          {/* Page Settings & Live Paper Layout Preview (PDF Mode) */}
          {exportFormat === "pdf" && pages.length > 0 && (() => {
            const previewPage = pages[previewPageIndex] || pages[0];
            const previewDocW = previewPage.croppedWidth || previewPage.originalWidth || 1200;
            const previewDocH = previewPage.croppedHeight || previewPage.originalHeight || 1600;
            const layoutFit = calculatePageLayoutGeometry(previewDocW, previewDocH, pageLayout);
            const paperSpec = PDF_PAPER_SIZES[pageLayout.paperSize];
            const paperMmW =
              pageLayout.orientation === "landscape" ? paperSpec.heightMm : paperSpec.widthMm;
            const paperMmH =
              pageLayout.orientation === "landscape" ? paperSpec.widthMm : paperSpec.heightMm;

            const marginLeftPct = ((layoutFit.marginPt ?? 0) / layoutFit.pageWidthPt) * 100;
            const marginTopPct = ((layoutFit.marginPt ?? 0) / layoutFit.pageHeightPt) * 100;
            const docLeftPct = (layoutFit.contentX / layoutFit.pageWidthPt) * 100;
            const docTopPct =
              ((layoutFit.contentTopPt ?? layoutFit.marginPt ?? 0) / layoutFit.pageHeightPt) * 100;
            const docWidthPct = (layoutFit.contentWidthPt / layoutFit.pageWidthPt) * 100;
            const docHeightPct = (layoutFit.contentHeightPt / layoutFit.pageHeightPt) * 100;

            const previewSrc =
              previewPage.editedPreviewUrl ||
              (previewPage.isCropped &&
                (previewPage.croppedThumbnailUrl || previewPage.croppedPreviewUrl)) ||
              previewPage.thumbnailUrl;
            const previewCssFilter =
              (previewPage.applyGlobalEdits ?? true)
                ? getCombinedDocumentFilter(globalEnhancements, globalColorFilter)
                : "none";
            const effectiveWatermark = resolveEffectivePageWatermark(
              previewPage,
              globalWatermark
            );
            const paperPreviewWidthPx = layoutFit.isLandscape ? 270 : 195;
            const watermarkScaleInPreview =
              ((paperPreviewWidthPx * (docWidthPct / 100)) / previewDocW) || 0.1;

            return (
              <div
                data-testid="pdf-page-layout-section"
                className="p-4 rounded-xl bg-surface-50/80 dark:bg-surface-850 border border-surface-200/90 dark:border-surface-800 text-xs shadow-2xs grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
              >
                {/* Left: Compact Page Settings */}
                <div className="lg:col-span-7 space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Layout className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                      <span className="font-extrabold text-surface-900 dark:text-surface-100 text-sm">
                        Page Settings
                      </span>
                    </div>
                    <span className="text-[11px] font-mono text-surface-500 dark:text-surface-400">
                      {paperMmW} × {paperMmH} mm ({layoutFit.pageWidthPt} × {layoutFit.pageHeightPt} pt)
                    </span>
                  </div>

                  {/* Paper Size & Orientation */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <span className="text-[11px] font-semibold text-surface-600 dark:text-surface-400">
                        Paper Size
                      </span>
                      <div className="grid grid-cols-4 gap-1.5">
                        {(["a4", "a5", "letter", "legal"] as PdfPaperSizeId[]).map((sizeId) => (
                          <button
                            key={sizeId}
                            type="button"
                            onClick={() =>
                              setPageLayout((prev) => ({ ...prev, paperSize: sizeId }))
                            }
                            className={cn(
                              "py-1.5 px-2 rounded-lg text-[11px] font-bold border transition-all cursor-pointer uppercase",
                              pageLayout.paperSize === sizeId
                                ? "bg-blue-600 border-blue-600 text-white shadow-2xs"
                                : "bg-white dark:bg-surface-900 border-surface-200 dark:border-surface-700 text-surface-700 dark:text-surface-300 hover:border-blue-400"
                            )}
                          >
                            {sizeId}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <span className="text-[11px] font-semibold text-surface-600 dark:text-surface-400">
                        Orientation
                      </span>
                      <div className="grid grid-cols-2 gap-1.5">
                        {(["portrait", "landscape"] as const).map((orient) => (
                          <button
                            key={orient}
                            type="button"
                            onClick={() =>
                              setPageLayout((prev) => ({ ...prev, orientation: orient }))
                            }
                            className={cn(
                              "py-1.5 px-2.5 rounded-lg text-[11px] font-bold border transition-all cursor-pointer capitalize",
                              pageLayout.orientation === orient
                                ? "bg-blue-600 border-blue-600 text-white shadow-2xs"
                                : "bg-white dark:bg-surface-900 border-surface-200 dark:border-surface-700 text-surface-700 dark:text-surface-300 hover:border-blue-400"
                            )}
                          >
                            {orient}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Margins & Alignment */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <span className="text-[11px] font-semibold text-surface-600 dark:text-surface-400">
                        Margins
                      </span>
                      <div className="grid grid-cols-4 gap-1.5">
                        {([0, 5, 10, 15] as PdfMarginMm[]).map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() =>
                              setPageLayout((prev) => ({ ...prev, marginMm: m }))
                            }
                            className={cn(
                              "py-1.5 px-1.5 rounded-lg text-[11px] font-bold border transition-all cursor-pointer",
                              pageLayout.marginMm === m
                                ? "bg-blue-600 border-blue-600 text-white shadow-2xs"
                                : "bg-white dark:bg-surface-900 border-surface-200 dark:border-surface-700 text-surface-700 dark:text-surface-300 hover:border-blue-400"
                            )}
                          >
                            {m === 0 ? "None" : `${m} mm`}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <span className="text-[11px] font-semibold text-surface-600 dark:text-surface-400">
                        Alignment
                      </span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(
                          [
                            { id: "top-center", label: "Top" },
                            { id: "center", label: "Center" },
                            { id: "bottom-center", label: "Bottom" },
                          ] as { id: PdfDocumentAlignment; label: string }[]
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              setPageLayout((prev) => ({ ...prev, alignment: opt.id }))
                            }
                            className={cn(
                              "py-1.5 px-2 rounded-lg text-[11px] font-bold border transition-all cursor-pointer",
                              pageLayout.alignment === opt.id
                                ? "bg-blue-600 border-blue-600 text-white shadow-2xs"
                                : "bg-white dark:bg-surface-900 border-surface-200 dark:border-surface-700 text-surface-700 dark:text-surface-300 hover:border-blue-400"
                            )}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Document Fitting & Custom Scale */}
                  <div className="p-3 rounded-lg bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-surface-700 dark:text-surface-300">
                        Document Fitting
                      </span>
                      <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-surface-100 dark:bg-surface-800">
                        <button
                          type="button"
                          onClick={() =>
                            setPageLayout((prev) => ({
                              ...prev,
                              fitMode: "fit",
                              scalePercent: 100,
                            }))
                          }
                          className={cn(
                            "px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer",
                            pageLayout.fitMode === "fit"
                              ? "bg-white dark:bg-surface-900 text-blue-600 dark:text-blue-400 shadow-2xs"
                              : "text-surface-600 dark:text-surface-400"
                          )}
                        >
                          Fit to Page
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPageLayout((prev) => ({ ...prev, fitMode: "custom" }))
                          }
                          className={cn(
                            "px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer",
                            pageLayout.fitMode === "custom"
                              ? "bg-white dark:bg-surface-900 text-blue-600 dark:text-blue-400 shadow-2xs"
                              : "text-surface-600 dark:text-surface-400"
                          )}
                        >
                          Custom Scale
                        </button>
                      </div>
                    </div>

                    {pageLayout.fitMode === "custom" && (
                      <div className="flex items-center gap-3">
                        <span className="text-[11px] text-surface-500 dark:text-surface-400 shrink-0">
                          Scale:
                        </span>
                        <input
                          type="range"
                          aria-label="Document scale percentage"
                          min={25}
                          max={100}
                          value={pageLayout.scalePercent}
                          onChange={(e) =>
                            setPageLayout((prev) => ({
                              ...prev,
                              scalePercent: Number(e.target.value),
                            }))
                          }
                          className="flex-1 accent-blue-600 cursor-pointer"
                        />
                        <span className="font-mono font-bold text-blue-600 dark:text-blue-400 w-10 text-right">
                          {pageLayout.scalePercent}%
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Right: Real-Time Paper Layout Preview */}
                <div className="lg:col-span-5 flex flex-col items-center space-y-2.5">
                  <div className="w-full flex items-center justify-between text-[11px] text-surface-600 dark:text-surface-400">
                    <span className="font-bold text-surface-800 dark:text-surface-200">
                      Live Paper Preview
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewPageIndex((idx) => Math.max(0, idx - 1))
                        }
                        disabled={previewPageIndex === 0}
                        aria-label="Previous preview page"
                        className="p-1 rounded-md border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 disabled:opacity-35 cursor-pointer"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <span className="font-semibold">
                        Page {previewPageIndex + 1} of {totalPages}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewPageIndex((idx) =>
                            Math.min(totalPages - 1, idx + 1)
                          )
                        }
                        disabled={previewPageIndex >= totalPages - 1}
                        aria-label="Next preview page"
                        className="p-1 rounded-md border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 disabled:opacity-35 cursor-pointer"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* White Paper Sheet */}
                  <div className="w-full flex items-center justify-center p-3 rounded-xl bg-surface-200/70 dark:bg-surface-900/80 border border-surface-300/60 dark:border-surface-800">
                    <div
                      className="relative bg-white shadow-md border border-surface-300 overflow-hidden transition-all duration-150"
                      style={{
                        aspectRatio: `${layoutFit.pageWidthPt} / ${layoutFit.pageHeightPt}`,
                        width:
                          layoutFit.isLandscape
                            ? "min(100%, 270px)"
                            : "min(100%, 195px)",
                      }}
                    >
                      {/* Printable Margin Guide */}
                      {pageLayout.marginMm > 0 && (
                        <div
                          className="absolute border border-dashed border-blue-300/70 pointer-events-none"
                          style={{
                            left: `${marginLeftPct}%`,
                            right: `${marginLeftPct}%`,
                            top: `${marginTopPct}%`,
                            bottom: `${marginTopPct}%`,
                          }}
                        />
                      )}

                      {/* Fitted Document Image + Effective Watermark Preview */}
                      {previewSrc && (
                        <div
                          className="absolute overflow-hidden pointer-events-none"
                          style={{
                            left: `${docLeftPct}%`,
                            top: `${docTopPct}%`,
                            width: `${docWidthPct}%`,
                            height: `${docHeightPct}%`,
                          }}
                        >
                          <img
                            src={previewSrc}
                            alt={previewPage.name}
                            className="w-full h-full object-contain"
                            style={{ filter: previewCssFilter }}
                          />
                          {effectiveWatermark &&
                            effectiveWatermark.enabled &&
                            effectiveWatermark.text.trim() && (
                              <span
                                className="absolute font-bold whitespace-nowrap select-none pointer-events-none"
                                style={{
                                  left: `${effectiveWatermark.xPercent}%`,
                                  top: `${effectiveWatermark.yPercent}%`,
                                  transform: `translate(-50%, -50%) rotate(${effectiveWatermark.rotation}deg)`,
                                  color: effectiveWatermark.color || "#64748b",
                                  opacity: Math.max(
                                    0.05,
                                    Math.min(1, effectiveWatermark.opacity || 0.25)
                                  ),
                                  fontSize: `${Math.max(
                                    6,
                                    Math.round(effectiveWatermark.fontSize * watermarkScaleInPreview)
                                  )}px`,
                                  lineHeight: 1,
                                }}
                              >
                                {effectiveWatermark.text}
                              </span>
                            )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Phase 07: Direct WhatsApp & Native PDF File Sharing */}
          {exportFormat === "pdf" && pages.length > 0 && (
            <div
              data-testid="pdf-native-share-section"
              className="p-4 rounded-xl bg-surface-50/80 dark:bg-surface-850 border border-surface-200/90 dark:border-surface-800 text-xs shadow-2xs space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <Share2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-surface-900 dark:text-surface-100 text-sm">
                        Share PDF / Share via WhatsApp
                      </span>
                      {preparedSharePdf && preparedSharePdf.mode === shareQualityMode && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                          Ready ({formatFileSizeDisplay(preparedSharePdf.sizeBytes)})
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-surface-600 dark:text-surface-400 mt-0.5">
                      Select WhatsApp or another application from your device&apos;s share menu.
                    </p>
                  </div>
                </div>

                {/* Quality Mode Toggle for Sharing */}
                <div className="inline-flex items-center gap-1 p-1 bg-surface-200/70 dark:bg-surface-800 rounded-xl shrink-0 self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={() => setShareQualityMode("compressed")}
                    className={cn(
                      "px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-all cursor-pointer",
                      shareQualityMode === "compressed"
                        ? "bg-white dark:bg-surface-900 text-emerald-700 dark:text-emerald-300 shadow-2xs font-bold"
                        : "text-surface-600 dark:text-surface-400"
                    )}
                  >
                    Compressed ({PDF_COMPRESSION_PRESETS[compressionPreset].label})
                  </button>
                  <button
                    type="button"
                    onClick={() => setShareQualityMode("original")}
                    className={cn(
                      "px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-all cursor-pointer",
                      shareQualityMode === "original"
                        ? "bg-white dark:bg-surface-900 text-blue-700 dark:text-blue-300 shadow-2xs font-bold"
                        : "text-surface-600 dark:text-surface-400"
                    )}
                  >
                    High Quality ({exportDpi} DPI)
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleSharePdf}
                  disabled={isBusy}
                  data-testid="share-pdf-button"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white shadow-xs transition-all disabled:opacity-50 cursor-pointer w-full sm:w-auto"
                >
                  {shareState === "preparing" || shareState === "opening" ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Share2 className="w-4 h-4" />
                  )}
                  <span>
                    {shareState === "preparing"
                      ? "Preparing PDF..."
                      : shareState === "opening"
                      ? "Opening Share Menu..."
                      : preparedSharePdf && preparedSharePdf.mode === shareQualityMode
                      ? "Share Ready PDF"
                      : "Share PDF via WhatsApp / Apps"}
                  </span>
                </button>

                {!isNativeShareSupported && (
                  <button
                    type="button"
                    onClick={
                      shareQualityMode === "original"
                        ? handleDownloadPdf
                        : handleDownloadCompressedPdf
                    }
                    disabled={isBusy}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[42px] rounded-xl text-xs font-bold bg-white dark:bg-surface-900 hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-800 dark:text-surface-200 border border-surface-300 dark:border-surface-700 transition-all disabled:opacity-50 cursor-pointer w-full sm:w-auto"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download PDF Instead</span>
                  </button>
                )}
              </div>

              {(shareMessage || !isNativeShareSupported) && (
                <p className="text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 rounded-lg px-3 py-2">
                  {shareMessage ||
                    "Direct PDF file sharing is not supported on this desktop/browser. Download the selected PDF and attach it manually in WhatsApp Web or your preferred app."}
                </p>
              )}
            </div>
          )}

          {/* Compressed vs Source / Original PDF Size Comparison */}
          {exportFormat === "pdf" && lastCompressedPdfInfo && (
            <div
              data-testid="compression-size-comparison"
              className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-900/60 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-surface-800 dark:text-surface-200">
                <span>
                  <strong className="font-bold text-emerald-700 dark:text-emerald-300">
                    Compressed ({PDF_COMPRESSION_PRESETS[lastCompressedPdfInfo.preset].label}):
                  </strong>{" "}
                  {formatFileSizeDisplay(lastCompressedPdfInfo.sizeBytes)}
                </span>
                <span>
                  <strong className="font-semibold text-surface-600 dark:text-surface-400">
                    Source Input:
                  </strong>{" "}
                  {formatFileSizeDisplay(lastCompressedPdfInfo.sourceTotalBytes || sourceTotalBytes)}
                </span>
                {lastOriginalPdfBytes !== null && (
                  <span>
                    <strong className="font-semibold text-blue-700 dark:text-blue-300">
                      Original PDF:
                    </strong>{" "}
                    {formatFileSizeDisplay(lastOriginalPdfBytes)}
                  </span>
                )}
              </div>

              {lastOriginalPdfBytes !== null && lastOriginalPdfBytes > 0 ? (
                (() => {
                  const diff = lastOriginalPdfBytes - lastCompressedPdfInfo.sizeBytes;
                  const pct = Math.round((diff / lastOriginalPdfBytes) * 100);
                  return (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 shrink-0 self-start sm:self-auto">
                      {pct > 0
                        ? `${pct}% smaller than Original`
                        : pct === 0
                        ? "Same size as Original"
                        : `${Math.abs(pct)}% larger than Original`}
                    </span>
                  );
                })()
              ) : (
                <span className="text-[11px] text-surface-500 dark:text-surface-400 shrink-0">
                  Download Original PDF to compare exact PDF-to-PDF savings
                </span>
              )}
            </div>
          )}

          {/* Real-time PDF Compilation Progress Bar */}
          {progress && (
            <div
              data-testid="export-progress-bar"
              className="p-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/60 space-y-2 animate-in fade-in"
            >
              <div className="flex items-center justify-between text-xs text-blue-900 dark:text-blue-200">
                <span className="font-semibold flex items-center gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-600 dark:text-blue-400" />
                  {progress.statusText}
                </span>
                <span className="font-mono font-bold">{progress.percentage}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-blue-200/70 dark:bg-blue-900/50 overflow-hidden">
                <div
                  className="h-full bg-blue-600 transition-all duration-300 rounded-full"
                  style={{ width: `${progress.percentage}%` }}
                />
              </div>
            </div>
          )}

          {/* Error Feedback Banner */}
          {errorNotice && (
            <div
              data-testid="print-error-banner"
              className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200 text-xs flex items-start gap-2.5 animate-in fade-in"
            >
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <div className="flex-1 font-medium leading-relaxed">{errorNotice}</div>
              <button
                type="button"
                onClick={() => setErrorNotice(null)}
                className="text-xs font-bold hover:underline shrink-0 text-rose-700 dark:text-rose-300 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Success Feedback Banner */}
          {successNotice && (
            <div
              data-testid="print-success-banner"
              className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs flex items-start gap-2.5 animate-in fade-in"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div className="flex-1 font-medium leading-relaxed">{successNotice}</div>
              <button
                type="button"
                onClick={() => setSuccessNotice(null)}
                className="text-xs font-bold hover:underline shrink-0 text-emerald-700 dark:text-emerald-300 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}
        </div>
      )}

      {/* Privacy-First Toast Notifications */}
      <NotificationBanner
        notifications={notifications}
        onDismiss={removeNotification}
      />

      {/* In-App Unsaved Session Navigation Warning */}
      {pendingLeaveHref && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="unsaved-session-heading"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 p-5 shadow-2xl space-y-4">
            <div className="space-y-1.5">
              <h4
                id="unsaved-session-heading"
                className="text-base font-bold text-surface-900 dark:text-surface-100"
              >
                Hold up! 👀
              </h4>
              <p className="text-xs text-surface-600 dark:text-surface-400 leading-relaxed">
                Don&apos;t forget to save your PDF before leaving. Your session is temporary.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingLeaveHref(null)}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer"
              >
                Stay &amp; Save
              </button>
              <button
                type="button"
                onClick={() => {
                  const dest = pendingLeaveHref;
                  setHasUnsavedChanges(false);
                  setPendingLeaveHref(null);
                  if (dest) window.location.assign(dest);
                }}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-surface-100 dark:bg-surface-800 hover:bg-surface-200 dark:hover:bg-surface-700 text-surface-700 dark:text-surface-300 cursor-pointer"
              >
                Leave Anyway
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
