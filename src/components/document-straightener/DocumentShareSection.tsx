"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Share2,
  Download,
  CheckCircle2,
  AlertCircle,
  Info,
  RefreshCw,
  ShieldCheck,
  FileImage,
  FileText,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import {
  generatePrintReadyPdf,
  generatePrintReadyPng,
  downloadPdfBlob,
  downloadPngBlob,
} from "@/lib/document/document-print-pdf";
import {
  canShareDocumentFile,
  createShareableDocumentFile,
  shareDocumentFileNative,
  SHARE_UNSUPPORTED_MESSAGE,
  type DocumentShareStatus,
  type ShareFormat,
} from "@/lib/document/document-share";
import type { DocumentPrintStudioController } from "@/components/document-studio/DocumentPrintStudio";

export interface DocumentShareSectionProps {
  controller: DocumentPrintStudioController;
}

export const DocumentShareSection: React.FC<DocumentShareSectionProps> = ({
  controller,
}) => {
  const {
    front,
    back,
    docDef,
    isSingleSided,
    source,
    paperLayout,
    activeLayout,
    mode,
    arrangement,
    exportFormat,
    exportDpi,
    pipelineMode,
    isGeneratingPdf,
    isGeneratingPng,
    isPrinting,
  } = controller;

  const [shareFormat, setShareFormat] = useState<ShareFormat>(exportFormat);
  const [shareStatus, setShareStatus] = useState<DocumentShareStatus>("idle");
  const [shareMessage, setShareMessage] = useState<string | null>(null);
  const [preparedFile, setPreparedFile] = useState<{
    file: File;
    format: ShareFormat;
    dpi: number;
    signature: string;
    sizeBytes: number;
  } | null>(null);

  // Sync default share format with selected exportFormat when idle
  useEffect(() => {
    if (shareStatus === "idle") {
      setShareFormat(exportFormat);
    }
  }, [exportFormat, shareStatus]);

  // Signature of all output-affecting settings so stale prepared files are always invalidated
  const exportSignature = useMemo(
    () =>
      JSON.stringify({
        frontUrl: front.enhancedPreviewUrl || front.croppedPreviewUrl,
        frontRot: front.rotation,
        frontEnh: front.enhancements,
        frontPrint: front.printSettings,
        backUrl: back.enhancedPreviewUrl || back.croppedPreviewUrl,
        backRot: back.rotation,
        backEnh: back.enhancements,
        backPrint: back.printSettings,
        isSingleSided,
        mode,
        arrangement,
        activeLayout,
        exportDpi,
        pipelineMode,
        shareFormat,
      }),
    [
      front.enhancedPreviewUrl,
      front.croppedPreviewUrl,
      front.rotation,
      front.enhancements,
      front.printSettings,
      back.enhancedPreviewUrl,
      back.croppedPreviewUrl,
      back.rotation,
      back.enhancements,
      back.printSettings,
      isSingleSided,
      mode,
      arrangement,
      activeLayout,
      exportDpi,
      pipelineMode,
      shareFormat,
    ]
  );

  // Invalidate prepared file whenever any output-affecting setting changes
  useEffect(() => {
    setPreparedFile(null);
    setShareStatus("idle");
    setShareMessage(null);
  }, [exportSignature]);

  // Clear temporary file references on unmount
  useEffect(() => {
    return () => {
      setPreparedFile(null);
    };
  }, []);

  const activeResolutionLabel =
    shareFormat === "png"
      ? `${exportDpi} DPI Lossless PNG`
      : pipelineMode === "experimental-png-600"
        ? "600 DPI Print-Ready PDF"
        : `${front.printSettings?.dpi || 300} DPI Print-Ready PDF`;

  const invokeNativeShare = async (file: File) => {
    setShareStatus("opening");
    const result = await shareDocumentFileNative(file);

    if (result.status === "shared") {
      setShareStatus("shared");
      setShareMessage(result.message || "Document handed over for sharing.");
    } else if (result.status === "cancelled") {
      setShareStatus("cancelled");
      setShareMessage(
        result.message || "Sharing cancelled. Your document edits are preserved."
      );
    } else if (result.status === "activation-expired") {
      setShareStatus("ready");
      setShareMessage("Your document is ready to share!");
    } else if (result.status === "unsupported") {
      setShareStatus("unsupported");
      setShareMessage(result.message || SHARE_UNSUPPORTED_MESSAGE);
    } else {
      setShareStatus("error");
      setShareMessage(
        result.message || "Couldn't prepare your document. Please try again."
      );
    }
  };

  const handleShareClick = async () => {
    if (
      shareStatus === "preparing" ||
      shareStatus === "opening" ||
      isGeneratingPdf ||
      isGeneratingPng ||
      isPrinting
    ) {
      return;
    }

    // Fast path: already prepared for the current signature — invoke directly with fresh user activation
    if (preparedFile && preparedFile.signature === exportSignature) {
      if (!canShareDocumentFile(preparedFile.file)) {
        setShareStatus("unsupported");
        setShareMessage(SHARE_UNSUPPORTED_MESSAGE);
        return;
      }
      await invokeNativeShare(preparedFile.file);
      return;
    }

    setShareStatus("preparing");
    setShareMessage("Preparing your document…");
    const startedAt = typeof performance !== "undefined" ? performance.now() : Date.now();

    try {
      let blob: Blob;
      const effectiveDpi =
        shareFormat === "png"
          ? exportDpi
          : pipelineMode === "experimental-png-600"
            ? 600
            : front.printSettings?.dpi || 300;

      if (shareFormat === "png") {
        const result = await generatePrintReadyPng({
          paperLayout,
          front,
          back,
          isSingleSided,
          docDef,
          dpi: exportDpi,
          source,
        });
        blob = result.blob;
      } else {
        const result = await generatePrintReadyPdf({
          paperLayout,
          front,
          back,
          isSingleSided,
          docDef,
          dpi: effectiveDpi,
          source,
          pipelineMode,
        });
        blob = result.blob;
      }

      const file = createShareableDocumentFile(blob, shareFormat);
      const nextPrepared = {
        file,
        format: shareFormat,
        dpi: effectiveDpi,
        signature: exportSignature,
        sizeBytes: blob.size,
      };
      setPreparedFile(nextPrepared);

      if (!canShareDocumentFile(file)) {
        setShareStatus("unsupported");
        setShareMessage(SHARE_UNSUPPORTED_MESSAGE);
        return;
      }

      const elapsed =
        (typeof performance !== "undefined" ? performance.now() : Date.now()) -
        startedAt;

      // If async generation took > 1200ms, transient user activation may have expired:
      // show File Ready + explicit Share Now button so navigator.share runs on direct click.
      if (elapsed > 1200) {
        setShareStatus("ready");
        setShareMessage("Your document is ready to share!");
        return;
      }

      await invokeNativeShare(file);
    } catch {
      setShareStatus("error");
      setShareMessage("Couldn't prepare your document. Please try again.");
    }
  };

  const handleFallbackDownload = () => {
    if (!preparedFile) return;
    if (preparedFile.format === "png") {
      downloadPngBlob(preparedFile.file, preparedFile.file.name);
    } else {
      downloadPdfBlob(preparedFile.file, preparedFile.file.name);
    }
  };

  const isBusy =
    shareStatus === "preparing" ||
    shareStatus === "opening" ||
    isGeneratingPdf ||
    isGeneratingPng ||
    isPrinting;

  return (
    <div className="pt-2.5 mt-1 border-t border-brand-200/70 dark:border-brand-800/50 space-y-2">
      {/* Share Format Selection */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-bold uppercase tracking-wider text-surface-600 dark:text-surface-400">
          Direct File Share
        </span>
        <span className="text-[10px] font-mono text-surface-500 dark:text-surface-400">
          {activeResolutionLabel}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-white/80 dark:bg-surface-800/80 border border-surface-200 dark:border-surface-700 text-[11px]">
        <button
          type="button"
          onClick={() => setShareFormat("png")}
          disabled={isBusy}
          data-testid="share-format-png"
          className={cn(
            "py-1 px-2 rounded-md font-semibold transition-all flex items-center justify-center gap-1",
            shareFormat === "png"
              ? "bg-emerald-600 text-white shadow-2xs"
              : "text-surface-600 dark:text-surface-300 hover:bg-surface-100 dark:hover:bg-surface-700"
          )}
        >
          <FileImage className="w-3 h-3 shrink-0" />
          <span>Share PNG ({exportDpi})</span>
        </button>

        <button
          type="button"
          onClick={() => setShareFormat("pdf")}
          disabled={isBusy}
          data-testid="share-format-pdf"
          className={cn(
            "py-1 px-2 rounded-md font-semibold transition-all flex items-center justify-center gap-1",
            shareFormat === "pdf"
              ? "bg-emerald-600 text-white shadow-2xs"
              : "text-surface-600 dark:text-surface-300 hover:bg-surface-100 dark:hover:bg-surface-700"
          )}
        >
          <FileText className="w-3 h-3 shrink-0" />
          <span>Share PDF</span>
        </button>
      </div>

      {/* Primary Share Document / Share Now Button */}
      {shareStatus === "ready" && preparedFile ? (
        <button
          type="button"
          onClick={handleShareClick}
          disabled={isBusy}
          data-testid="share-now-button"
          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-extrabold bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/20 transition-all disabled:opacity-50"
        >
          <Share2 className="w-3.5 h-3.5" />
          <span>
            Share Now ({preparedFile.format.toUpperCase()} •{" "}
            {(preparedFile.sizeBytes / 1024).toFixed(0)} KB)
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleShareClick}
          disabled={isBusy}
          data-testid="share-document-button"
          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-extrabold bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/20 transition-all disabled:opacity-50"
          title={`Share ${shareFormat.toUpperCase()} document using your device's native share sheet`}
        >
          {shareStatus === "preparing" ? (
            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Share2 className="w-3.5 h-3.5" />
          )}
          <span>
            {shareStatus === "preparing"
              ? "Preparing your document…"
              : shareStatus === "opening"
                ? "Opening share sheet…"
                : `Share Document (${shareFormat.toUpperCase()})`}
          </span>
        </button>
      )}

      {/* Share Status & Fallback Banners */}
      {shareStatus === "unsupported" && (
        <div
          data-testid="share-unsupported-banner"
          className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-[10px] space-y-2"
        >
          <div className="flex items-start gap-1.5">
            <Info className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-semibold">{SHARE_UNSUPPORTED_MESSAGE}</p>
              <p className="text-amber-800/90 dark:text-amber-300/90">
                Download your document to share it manually.
              </p>
            </div>
          </div>

          {preparedFile && (
            <button
              type="button"
              onClick={handleFallbackDownload}
              data-testid="share-fallback-download-button"
              className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-amber-600 hover:bg-amber-700 text-white transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download File ({preparedFile.file.name})</span>
            </button>
          )}
        </div>
      )}

      {(shareStatus === "ready" || shareStatus === "shared") && shareMessage && (
        <div
          data-testid="share-status-banner"
          className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-[10px] flex items-start gap-1.5"
        >
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
          <span>{shareMessage}</span>
        </div>
      )}

      {shareStatus === "cancelled" && shareMessage && (
        <div
          data-testid="share-cancelled-banner"
          className="p-2 rounded-xl bg-surface-100 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 text-surface-700 dark:text-surface-300 text-[10px] flex items-start gap-1.5"
        >
          <Info className="w-3.5 h-3.5 text-surface-500 shrink-0 mt-0.5" />
          <span>{shareMessage}</span>
        </div>
      )}

      {shareStatus === "error" && shareMessage && (
        <div
          data-testid="share-error-banner"
          className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200 text-[10px] flex items-start gap-1.5"
        >
          <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
          <span>{shareMessage}</span>
        </div>
      )}

      {/* Privacy Note */}
      <p className="text-[10px] text-surface-500 dark:text-surface-400 flex items-start gap-1.5 leading-snug pt-0.5">
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.2" />
        <span>
          Your files are processed locally and shared only with the app you choose.
        </span>
      </p>
    </div>
  );
};
