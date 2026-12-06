"use client";

import React from "react";
import {
  FileText,
  Image as ImageIcon,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Lock,
  Loader2,
  Sparkles,
  Copy,
  Edit3,
  HelpCircle,
  RefreshCw,
  Crop as CropIcon,
  Download,
  Maximize2,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  UploadCloud,
  Layers,
  SlidersHorizontal,
  Eye,
} from "lucide-react";
import type {
  BulkCardFileItem,
  BulkCardTypeId,
  BulkFilePageResult,
  BulkProcessingSettings,
  BulkProcessingSettingsUpdate,
} from "@/types/bulk-card-crop";
import type {
  CustomSidesMode,
  DocumentSide,
} from "@/types/document-studio";
import { isEnhancementActive } from "@/types/document-studio";
import {
  BULK_CARD_TYPE_OPTIONS,
  UNSELECTED_CARD_TYPE_LABEL,
  getBulkCardTypeOption,
} from "@/constants/bulk-card-crop";
import {
  getDocumentTypeDefinition,
  isSideActive,
} from "@/constants/document-studio";
import {
  getEffectiveFileSettings,
  isBulkItemExportEligible,
} from "@/lib/bulk-card-crop/batch-state";
import { PdfPasswordPrompt } from "@/components/document-studio/PdfPasswordPrompt";
import { BulkFileSettingsPanel } from "./BulkFileSettingsPanel";
import { cn } from "@/lib/utils/cn";

export interface BulkFileCardProps {
  item: BulkCardFileItem;
  index: number;
  globalSettings: BulkProcessingSettings;
  isBatchRunning: boolean;
  onSelectCardType: (itemId: string, cardType: BulkCardTypeId | null) => void;
  onSelectCustomSidesMode: (itemId: string, mode: CustomSidesMode) => void;
  onToggleSettingsOpen: (itemId: string) => void;
  onChangeFileSettingsOverride: (
    itemId: string,
    updates: BulkProcessingSettingsUpdate
  ) => void;
  onResetFileSettingsToGlobal: (itemId: string) => void;
  onUnlockPdfPassword: (itemId: string, password: string) => Promise<boolean>;
  onReprocess: (itemId: string) => void;
  onToggleExpand: (itemId: string) => void;
  onSelectResultPage: (itemId: string, pageNumber: number) => void;
  onToggleSideBeforeAfter: (
    itemId: string,
    pageNumber: number,
    side: DocumentSide
  ) => void;
  onOpenCropEditor: (
    itemId: string,
    pageNumber: number,
    side: DocumentSide
  ) => void;
  onResetSideCrop: (
    itemId: string,
    pageNumber: number,
    side: DocumentSide
  ) => void;
  activeIndividualDownloadKey: string | null;
  onToggleSelectForExport: (itemId: string) => void;
  onApproveReviewRequired: (itemId: string) => void;
  onDownloadSide: (
    itemId: string,
    pageNumber: number,
    side: DocumentSide
  ) => void;
  onDownloadSidePdf: (
    itemId: string,
    pageNumber: number,
    side: DocumentSide
  ) => void;
  onDownloadCombinedPdf: (itemId: string, pageNumber: number) => void;
  onOpenLightbox: (payload: {
    imageUrl: string;
    title: string;
    subtitle?: string;
    dimensions?: { width: number; height: number; aspectRatio: number } | null;
  }) => void;
  onRemove: (itemId: string) => void;
}

const CUSTOM_SIDE_OPTIONS: Array<{ id: CustomSidesMode; label: string }> = [
  { id: "both", label: "Front & Back" },
  { id: "front-only", label: "Front Only" },
  { id: "back-only", label: "Back Only" },
];

export const BulkFileCard: React.FC<BulkFileCardProps> = ({
  item,
  index,
  globalSettings,
  isBatchRunning,
  activeIndividualDownloadKey,
  onSelectCardType,
  onSelectCustomSidesMode,
  onToggleSettingsOpen,
  onChangeFileSettingsOverride,
  onResetFileSettingsToGlobal,
  onUnlockPdfPassword,
  onReprocess,
  onToggleExpand,
  onSelectResultPage,
  onToggleSideBeforeAfter,
  onOpenCropEditor,
  onResetSideCrop,
  onToggleSelectForExport,
  onApproveReviewRequired,
  onDownloadSide,
  onDownloadSidePdf,
  onDownloadCombinedPdf,
  onOpenLightbox,
  onRemove,
}) => {
  const selectId = `bulk-card-type-${item.id}`;
  const selectedOption = getBulkCardTypeOption(item.selectedCardType);
  const isCustomType = item.selectedCardType === "custom";
  const hasResults = item.pages.length > 0;
  const effectiveSettings = getEffectiveFileSettings(item, globalSettings);
  const hasCustomOverride = item.overrideSettings !== null;

  const activePageResult: BulkFilePageResult | null = hasResults
    ? item.pages.find((p) => p.pageNumber === item.activeResultPage) ??
      item.pages[0]
    : null;

  const docDef = selectedOption
    ? getDocumentTypeDefinition(selectedOption.docTypeId)
    : null;
  const isFrontActive = docDef
    ? isSideActive("front", docDef, item.customSidesMode)
    : true;
  const isBackActive = docDef
    ? isSideActive("back", docDef, item.customSidesMode)
    : true;

  const canReprocess =
    item.status === "ready" &&
    item.selectedCardType !== null &&
    item.processingStatus !== "processing" &&
    !isBatchRunning;

  const formatShort =
    effectiveSettings.outputFormat === "image/jpeg" ? "JPG" : "PNG";
  const isEligibleForExport = isBulkItemExportEligible(item);
  const canApproveReview =
    item.processingStatus === "review-required" &&
    !item.needsReprocess &&
    item.pages.some((p) => p.front.isCropped || p.back.isCropped);

  const handleCardTypeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    onSelectCardType(item.id, value ? (value as BulkCardTypeId) : null);
  };

  const renderProcessingStatusBadge = () => {
    if (item.status === "password-required") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
          <Lock className="w-3 h-3" />
          Password Required
        </span>
      );
    }

    switch (item.processingStatus) {
      case "uploaded":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-surface-100 dark:bg-surface-700 text-surface-700 dark:text-surface-200 border border-surface-200 dark:border-surface-600">
            {item.status === "validating" || item.status === "loading" ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <UploadCloud className="w-3 h-3" />
            )}
            Uploaded
          </span>
        );
      case "waiting-for-type":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
            <HelpCircle className="w-3 h-3" />
            Waiting for document type
          </span>
        );
      case "ready-to-process":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800">
            <CropIcon className="w-3 h-3" />
            {item.needsReprocess
              ? "Ready to process (Settings changed)"
              : "Ready to process"}
          </span>
        );
      case "processing":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
            <Loader2 className="w-3 h-3 animate-spin" />
            Processing
          </span>
        );
      case "review-required":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700">
            <AlertTriangle className="w-3 h-3" />
            Review required
          </span>
        );
      case "completed":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
            <CheckCircle2 className="w-3 h-3" />
            Completed
          </span>
        );
      case "failed":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
            <AlertCircle className="w-3 h-3" />
            Failed
          </span>
        );
    }
  };

  const renderCroppedSidePanel = (
    pageResult: BulkFilePageResult,
    side: DocumentSide
  ) => {
    const sideResult = side === "front" ? pageResult.front : pageResult.back;
    const resolutionDiag =
      side === "front"
        ? pageResult.frontResolution
        : pageResult.backResolution;
    const sideTitle = side === "front" ? "Front Side" : "Back Side";
    const hasEnhanced =
      Boolean(sideResult.enhancedPreviewUrl) &&
      isEnhancementActive(sideResult.enhancements);
    const showingBefore = Boolean(sideResult.showBefore);
    const activePreviewUrl =
      sideResult.isCropped && sideResult.croppedPreviewUrl
        ? !showingBefore && hasEnhanced
          ? sideResult.enhancedPreviewUrl!
          : sideResult.croppedPreviewUrl
        : null;
    const dims = sideResult.croppedDimensions;

    return (
      <div className="rounded-xl border border-surface-200 dark:border-surface-700 bg-surface-50/70 dark:bg-surface-900/50 p-3 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
            <span
              className={cn(
                "w-6 h-6 rounded-md text-[11px] font-bold flex items-center justify-center shrink-0",
                side === "front"
                  ? "bg-brand-100 dark:bg-brand-900/60 text-brand-700 dark:text-brand-300"
                  : "bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300"
              )}
            >
              {side === "front" ? "F" : "B"}
            </span>
            <span className="text-xs font-bold text-surface-900 dark:text-surface-100 truncate">
              {sideTitle} Crop
            </span>
            {hasEnhanced && !showingBefore && (
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                Enhanced
              </span>
            )}
            {hasEnhanced && showingBefore && (
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                Original Crop
              </span>
            )}
            {sideResult.isManualCrop && (
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-brand-100 dark:bg-brand-900/50 text-brand-700 dark:text-brand-300">
                Manual
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 text-[10px] font-mono text-surface-500 dark:text-surface-400 shrink-0">
            {dims && (
              <span>
                {dims.width}×{dims.height}px
              </span>
            )}
            {sideResult.printSettings && (
              <span>• {sideResult.printSettings.dpi} DPI</span>
            )}
          </div>
        </div>

        {/* Preview Image */}
        <div className="relative h-40 rounded-lg bg-white dark:bg-surface-950 border border-surface-200 dark:border-surface-800 flex items-center justify-center overflow-hidden">
          {item.needsReprocess ? (
            <div className="text-center px-3 space-y-1.5">
              <RefreshCw className="w-5 h-5 text-brand-600 dark:text-brand-400 mx-auto" />
              <p className="text-[11px] font-semibold text-surface-700 dark:text-surface-300">
                Settings updated — Reprocess required to refresh preview
              </p>
            </div>
          ) : activePreviewUrl ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activePreviewUrl}
                alt={`${item.fileName} page ${pageResult.pageNumber} ${sideTitle}`}
                className="max-w-full max-h-full object-contain p-1.5"
              />
              <button
                type="button"
                onClick={() =>
                  onOpenLightbox({
                    imageUrl: activePreviewUrl,
                    title: `${sideTitle} — ${item.fileName}`,
                    subtitle: `${selectedOption?.label || "Document"} • Page ${pageResult.pageNumber} • ${sideResult.printSettings?.dpi || effectiveSettings.dpi} DPI`,
                    dimensions: dims,
                  })
                }
                aria-label={`Enlarge ${sideTitle} preview for ${item.fileName}`}
                title="Enlarge preview"
                className="absolute top-2 right-2 p-1.5 rounded-lg bg-surface-900/70 hover:bg-surface-900 text-white transition-colors"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </>
          ) : (
            <div className="text-center px-3 space-y-1">
              <AlertTriangle className="w-5 h-5 text-amber-500 mx-auto" />
              <p className="text-[11px] font-medium text-surface-600 dark:text-surface-400">
                No {side} crop generated. Use Adjust Crop to select manually.
              </p>
            </div>
          )}
        </div>

        {/* Resolution Sufficiency Warning (honest DPI check without artificial upscaling) */}
        {!item.needsReprocess && resolutionDiag?.isInsufficient && (
          <div className="flex items-start gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 text-[10px] text-amber-900 dark:text-amber-200">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
            <span>
              Source ~{resolutionDiag.effectiveDpi} DPI (below{" "}
              {resolutionDiag.targetDpi} DPI target). Native detail preserved without artificial upscaling.
            </span>
          </div>
        )}

        {/* Side Actions: Adjust Crop, Before/After, Reset, Download */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={
              !pageResult.sourcePreviewUrl ||
              !pageResult.sourceDimensions ||
              item.processingStatus === "processing"
            }
            onClick={() =>
              onOpenCropEditor(item.id, pageResult.pageNumber, side)
            }
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-surface-800 border border-surface-300 dark:border-surface-600 text-[11px] font-semibold text-surface-800 dark:text-surface-100 hover:bg-surface-100 dark:hover:bg-surface-700 disabled:opacity-50 transition-colors"
          >
            <CropIcon className="w-3 h-3 text-brand-600 dark:text-brand-400" />
            <span>Adjust Crop</span>
          </button>

          {hasEnhanced && !item.needsReprocess && (
            <button
              type="button"
              onClick={() =>
                onToggleSideBeforeAfter(item.id, pageResult.pageNumber, side)
              }
              className={cn(
                "inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors",
                showingBefore
                  ? "bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 border-amber-300 dark:border-amber-700"
                  : "bg-white dark:bg-surface-800 text-surface-700 dark:text-surface-200 border-surface-200 dark:border-surface-700 hover:bg-surface-100"
              )}
              title="Compare original crop vs enhanced output"
            >
              <Eye className="w-3 h-3" />
              <span>{showingBefore ? "After" : "Before"}</span>
            </button>
          )}

          <button
            type="button"
            disabled={
              !pageResult.sourcePreviewUrl ||
              item.processingStatus === "processing" ||
              (!pageResult.initialFrontCrop && side === "front") ||
              (!pageResult.initialBackCrop && side === "back")
            }
            onClick={() =>
              onResetSideCrop(item.id, pageResult.pageNumber, side)
            }
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-surface-800 border border-surface-200 dark:border-surface-700 text-[11px] font-medium text-surface-700 dark:text-surface-300 hover:bg-surface-100 dark:hover:bg-surface-700 disabled:opacity-40 transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>

          {(() => {
            const imgDownloadKey = `${item.id}:${pageResult.pageNumber}:${side}:image`;
            const pdfDownloadKey = `${item.id}:${pageResult.pageNumber}:${side}:pdf`;
            const isImgDownloading =
              activeIndividualDownloadKey === imgDownloadKey;
            const isPdfDownloading =
              activeIndividualDownloadKey === pdfDownloadKey;
            const downloadDisabled =
              !isEligibleForExport ||
              !activePreviewUrl ||
              item.needsReprocess ||
              item.processingStatus === "processing" ||
              activeIndividualDownloadKey !== null;

            return (
              <div className="flex items-center gap-1 ml-auto">
                <button
                  type="button"
                  disabled={downloadDisabled}
                  title={
                    !isEligibleForExport
                      ? "Complete or approve review before downloading"
                      : `Download ${sideTitle} ${formatShort}`
                  }
                  onClick={() =>
                    onDownloadSide(item.id, pageResult.pageNumber, side)
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-[11px] font-semibold disabled:opacity-40 transition-colors"
                >
                  {isImgDownloading ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Download className="w-3 h-3" />
                  )}
                  <span>{formatShort}</span>
                </button>
                <button
                  type="button"
                  disabled={downloadDisabled}
                  title={
                    !isEligibleForExport
                      ? "Complete or approve review before downloading"
                      : `Download ${sideTitle} PDF`
                  }
                  onClick={() =>
                    onDownloadSidePdf(item.id, pageResult.pageNumber, side)
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-800 hover:bg-surface-900 dark:bg-surface-700 dark:hover:bg-surface-600 text-white text-[11px] font-semibold disabled:opacity-40 transition-colors"
                >
                  {isPdfDownloading ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <FileText className="w-3 h-3" />
                  )}
                  <span>PDF</span>
                </button>
              </div>
            );
          })()}
        </div>
      </div>
    );
  };

  return (
    <article
      aria-label={`Uploaded file ${item.fileName}`}
      className={cn(
        "bg-white dark:bg-surface-800/90 rounded-2xl border p-4 sm:p-5 shadow-subtle transition-colors flex flex-col gap-4",
        item.processingStatus === "failed"
          ? "border-rose-300 dark:border-rose-800/80"
          : item.processingStatus === "review-required" ||
            item.status === "password-required" ||
            item.needsReprocess
          ? "border-amber-300 dark:border-amber-800/80"
          : item.processingStatus === "completed"
          ? "border-emerald-300/80 dark:border-emerald-800/70"
          : "border-surface-200 dark:border-surface-700/80"
      )}
    >
      {/* Top Row: Thumbnail + Metadata + Controls */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0 flex-1">
          {isEligibleForExport && (
            <label
              className="pt-1 flex items-center cursor-pointer shrink-0"
              title="Include in Download All ZIP and Combined A4 PDF"
            >
              <input
                type="checkbox"
                checked={item.selectedForExport}
                disabled={isBatchRunning || activeIndividualDownloadKey !== null}
                onChange={() => onToggleSelectForExport(item.id)}
                aria-label={`Select ${item.fileName} for bulk export`}
                className="h-4 w-4 rounded border-surface-300 text-brand-600 focus:ring-brand-500 cursor-pointer"
              />
            </label>
          )}
          {/* Thumbnail / Format Icon */}
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-surface-100 dark:bg-surface-900 border border-surface-200 dark:border-surface-700 overflow-hidden flex items-center justify-center shrink-0 relative">
            {item.previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={item.previewUrl}
                alt={`Preview of ${item.fileName}`}
                className="w-full h-full object-contain bg-white dark:bg-surface-900"
              />
            ) : item.status === "password-required" ? (
              <Lock className="w-6 h-6 text-amber-600 dark:text-amber-400" />
            ) : item.status === "error" ? (
              <AlertCircle className="w-6 h-6 text-rose-500" />
            ) : item.fileType === "pdf" ||
              item.fileName.toLowerCase().endsWith(".pdf") ? (
              <FileText className="w-7 h-7 text-brand-600 dark:text-brand-400" />
            ) : (
              <ImageIcon className="w-7 h-7 text-surface-400" />
            )}

            <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-surface-900/75 text-white text-[10px] font-bold">
              #{index + 1}
            </span>
          </div>

          {/* File Metadata & Status Badges */}
          <div className="flex-1 min-w-0 space-y-1.5">
            <h4
              className="text-sm sm:text-base font-bold text-surface-900 dark:text-surface-100 truncate"
              title={item.fileName}
            >
              {item.fileName}
            </h4>

            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-surface-500 dark:text-surface-400">
              <span>{item.fileSizeFormatted}</span>
              {item.fileType && (
                <>
                  <span>•</span>
                  <span className="uppercase font-semibold">
                    {item.fileType}
                  </span>
                </>
              )}
              {item.fileType === "pdf" && item.pageCount > 0 && (
                <>
                  <span>•</span>
                  <span>
                    {item.pageCount} page{item.pageCount === 1 ? "" : "s"}
                  </span>
                </>
              )}
              {item.fileType === "image" && item.dimensions && (
                <>
                  <span>•</span>
                  <span>
                    {item.dimensions.width} × {item.dimensions.height} px
                  </span>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {renderProcessingStatusBadge()}

              <span
                className={cn(
                  "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border",
                  hasCustomOverride
                    ? "bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 border-brand-200 dark:border-brand-800"
                    : "bg-surface-100 dark:bg-surface-700/60 text-surface-600 dark:text-surface-300 border-surface-200 dark:border-surface-600"
                )}
              >
                <SlidersHorizontal className="w-3 h-3" />
                {hasCustomOverride
                  ? `Custom (${effectiveSettings.dpi} DPI • ${formatShort})`
                  : `Global (${effectiveSettings.dpi} DPI • ${formatShort})`}
              </span>

              {item.isDuplicate && (
                <span
                  title={item.duplicateReason ?? "Duplicate file"}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800"
                >
                  <Copy className="w-3 h-3" />
                  Duplicate
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Document Type Selector + Action Buttons */}
        <div className="flex flex-col sm:flex-row lg:items-start gap-3 lg:w-[520px] shrink-0">
          <div className="flex-1 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor={selectId}
                className="text-xs font-bold text-surface-700 dark:text-surface-200"
              >
                Document Type
              </label>

              {item.selectionSource === "manual" ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-brand-700 dark:text-brand-300">
                  <Edit3 className="w-3 h-3" />
                  Manual
                </span>
              ) : item.selectionSource === "filename-suggestion" ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                  <Sparkles className="w-3 h-3" />
                  Filename match
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 dark:text-amber-400">
                  <HelpCircle className="w-3 h-3" />
                  Required
                </span>
              )}
            </div>

            <select
              id={selectId}
              value={item.selectedCardType ?? ""}
              onChange={handleCardTypeChange}
              disabled={item.processingStatus === "processing"}
              aria-label={`Document type for ${item.fileName}`}
              className={cn(
                "w-full rounded-xl border px-3 py-2 text-xs sm:text-sm font-semibold focus:outline-none focus:ring-2 transition-colors cursor-pointer disabled:opacity-60",
                item.selectedCardType === null
                  ? "border-amber-300 dark:border-amber-700 bg-amber-50/40 dark:bg-amber-950/20 text-surface-800 dark:text-surface-100 focus:ring-amber-500/30"
                  : "border-surface-300 dark:border-surface-600 bg-surface-50/70 dark:bg-surface-900/70 text-surface-900 dark:text-surface-100 focus:border-brand-500 focus:ring-brand-500/20"
              )}
            >
              <option value="">{UNSELECTED_CARD_TYPE_LABEL}</option>
              {BULK_CARD_TYPE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>

            {isCustomType && (
              <div className="pt-1 space-y-1">
                <div className="flex items-center gap-1 text-[11px] font-semibold text-surface-600 dark:text-surface-300">
                  <Layers className="w-3 h-3 text-brand-600 dark:text-brand-400" />
                  <span>Custom Sides</span>
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {CUSTOM_SIDE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={item.processingStatus === "processing"}
                      onClick={() => onSelectCustomSidesMode(item.id, opt.id)}
                      className={cn(
                        "py-1 px-1.5 rounded-lg text-[10px] font-semibold border transition-colors",
                        item.customSidesMode === opt.id
                          ? "bg-brand-600 text-white border-brand-600"
                          : "bg-white dark:bg-surface-800 text-surface-700 dark:text-surface-300 border-surface-200 dark:border-surface-600 hover:bg-surface-50 dark:hover:bg-surface-700"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:pt-6 shrink-0">
            <button
              type="button"
              onClick={() => onToggleSettingsOpen(item.id)}
              aria-expanded={item.isSettingsOpen}
              aria-label={`Customize processing settings for ${item.fileName}`}
              className={cn(
                "inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border text-xs font-semibold transition-colors",
                item.isSettingsOpen || hasCustomOverride
                  ? "border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300"
                  : "border-surface-300 dark:border-surface-600 bg-white dark:bg-surface-800 text-surface-700 dark:text-surface-200 hover:bg-surface-50 dark:hover:bg-surface-700"
              )}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Settings</span>
            </button>

            <button
              type="button"
              disabled={!canReprocess}
              onClick={() => onReprocess(item.id)}
              title="Process or reprocess this file"
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold disabled:opacity-45 disabled:cursor-not-allowed transition-colors",
                item.needsReprocess
                  ? "bg-brand-600 hover:bg-brand-700 text-white border-brand-600"
                  : "border-surface-300 dark:border-surface-600 bg-white dark:bg-surface-800 text-surface-800 dark:text-surface-100 hover:bg-surface-50 dark:hover:bg-surface-700"
              )}
            >
              <RefreshCw
                className={cn(
                  "w-3.5 h-3.5",
                  item.needsReprocess
                    ? "text-white"
                    : "text-brand-600 dark:text-brand-400",
                  item.processingStatus === "processing" && "animate-spin"
                )}
              />
              <span>
                {item.processingStatus === "failed"
                  ? "Retry"
                  : hasResults
                  ? "Reprocess"
                  : "Crop"}
              </span>
            </button>

            {hasResults && (
              <button
                type="button"
                onClick={() => onToggleExpand(item.id)}
                aria-expanded={item.isExpanded}
                aria-label={
                  item.isExpanded
                    ? `Collapse crop previews for ${item.fileName}`
                    : `Expand crop previews for ${item.fileName}`
                }
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border border-surface-300 dark:border-surface-600 bg-surface-50 dark:bg-surface-700/60 text-xs font-semibold text-surface-700 dark:text-surface-200 hover:bg-surface-100 dark:hover:bg-surface-700 transition-colors"
              >
                {item.isExpanded ? (
                  <>
                    <ChevronUp className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Hide</span>
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Results</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => onRemove(item.id)}
              aria-label={`Remove ${item.fileName}`}
              title={`Remove ${item.fileName}`}
              className="inline-flex items-center justify-center p-2 rounded-xl text-surface-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Per-File Settings Override Panel */}
      {item.isSettingsOpen && (
        <BulkFileSettingsPanel
          itemId={item.id}
          fileName={item.fileName}
          effectiveSettings={effectiveSettings}
          hasCustomOverride={hasCustomOverride}
          disabled={item.processingStatus === "processing"}
          onChangeOverride={(updates) =>
            onChangeFileSettingsOverride(item.id, updates)
          }
          onResetToGlobal={() => onResetFileSettingsToGlobal(item.id)}
        />
      )}

      {/* Needs Reprocessing Notice (prevents stale previews from being treated as current) */}
      {item.needsReprocess && item.processingStatus !== "processing" && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/80 dark:bg-amber-950/30 text-xs text-amber-900 dark:text-amber-200"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>
              Settings changed after last run. Previous output was cleared—reprocess to refresh previews.
            </span>
          </div>
          {canReprocess && (
            <button
              type="button"
              onClick={() => onReprocess(item.id)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-[11px] font-semibold transition-colors"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Reprocess Now</span>
            </button>
          )}
        </div>
      )}

      {/* Individual File Progress Indicator */}
      {item.processingStatus === "processing" && (
        <div className="rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-800/60 p-3 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-indigo-900 dark:text-indigo-200">
            <span className="flex items-center gap-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600 dark:text-indigo-400" />
              {item.progress.message || "Processing document..."}
            </span>
            {item.progress.totalPages > 0 && (
              <span className="font-mono text-[11px]">
                Page {Math.max(1, item.progress.currentPage)} /{" "}
                {item.progress.totalPages}
              </span>
            )}
          </div>
          <div className="w-full h-1.5 rounded-full bg-indigo-200/70 dark:bg-indigo-900 overflow-hidden">
            <div
              className="h-full rounded-full bg-indigo-600 dark:bg-indigo-400 transition-all duration-200"
              style={{
                width: `${
                  item.progress.totalPages > 0
                    ? Math.round(
                        (Math.max(1, item.progress.currentPage) /
                          item.progress.totalPages) *
                          100
                      )
                    : 40
                }%`,
              }}
            />
          </div>
        </div>
      )}

      {/* Duplicate Notice */}
      {item.isDuplicate && item.duplicateReason && (
        <div className="flex items-start gap-2 px-3 py-2 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-800/60 text-[11px] text-indigo-800 dark:text-indigo-200">
          <Copy className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
          <span>{item.duplicateReason}</span>
        </div>
      )}

      {/* Per-File Password Prompt for Protected PDFs */}
      {item.status === "password-required" && item.pdfPassword && (
        <PdfPasswordPrompt
          promptState={item.pdfPassword}
          onUnlock={(password) => onUnlockPdfPassword(item.id, password)}
          onCancel={() => onRemove(item.id)}
          className="border-amber-200 dark:border-amber-800/70 bg-amber-50/30 dark:bg-surface-900/60 shadow-none"
        />
      )}

      {/* Per-File Validation / Processing Error Indicator */}
      {(item.status === "error" || item.processingStatus === "failed") &&
        item.error && (
          <div
            role="alert"
            className="flex items-start gap-2 px-3 py-2.5 rounded-xl border border-rose-200 dark:border-rose-800/70 bg-rose-50/80 dark:bg-rose-950/30 text-xs text-rose-800 dark:text-rose-200"
          >
            <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <span>{item.error}</span>
          </div>
        )}

      {/* Expandable Result Card: Original + Front + Back Previews */}
      {item.isExpanded && activePageResult && (
        <div className="pt-3 border-t border-surface-200/80 dark:border-surface-700/70 space-y-3">
          {/* Multi-Page PDF Page Switcher */}
          {item.pages.length > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-2 bg-surface-50 dark:bg-surface-900/60 px-3 py-2 rounded-xl border border-surface-200/80 dark:border-surface-700">
              <span className="text-xs font-bold text-surface-700 dark:text-surface-200">
                Source Pages ({item.pages.length}):
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {item.pages.map((p) => {
                  const isActive = p.pageNumber === activePageResult.pageNumber;
                  return (
                    <button
                      key={p.pageNumber}
                      type="button"
                      onClick={() =>
                        onSelectResultPage(item.id, p.pageNumber)
                      }
                      className={cn(
                        "inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors",
                        isActive
                          ? "bg-brand-600 text-white border-brand-600"
                          : "bg-white dark:bg-surface-800 text-surface-700 dark:text-surface-200 border-surface-200 dark:border-surface-600 hover:bg-surface-100 dark:hover:bg-surface-700"
                      )}
                    >
                      <span>Page {p.pageNumber}</span>
                      {(p.needsReview || p.error) && (
                        <AlertTriangle
                          className={cn(
                            "w-3 h-3",
                            isActive ? "text-amber-200" : "text-amber-500"
                          )}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Review Required / Detection Message */}
          {(activePageResult.needsReview || activePageResult.error) && (
            <div
              role="status"
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/80 dark:bg-amber-950/30 text-xs text-amber-900 dark:text-amber-200"
            >
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <span>
                  {activePageResult.error ||
                    activePageResult.autoDetectStatus.message ||
                    "Automatic detection requires review. Please adjust crop boundaries manually."}
                </span>
              </div>
              {canApproveReview && (
                <button
                  type="button"
                  onClick={() => onApproveReviewRequired(item.id)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-semibold shrink-0 self-start sm:self-center transition-colors"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Approve &amp; Mark Completed</span>
                </button>
              )}
            </div>
          )}

          {/* Page Combined Both-Sides PDF Action */}
          {isFrontActive &&
            isBackActive &&
            activePageResult.front.isCropped &&
            activePageResult.back.isCropped && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl border border-surface-200 dark:border-surface-700 bg-surface-50/80 dark:bg-surface-900/60">
                <span className="text-xs font-medium text-surface-700 dark:text-surface-300">
                  Both Front &amp; Back cropped for Page{" "}
                  {activePageResult.pageNumber}
                </span>
                {(() => {
                  const combinedKey = `${item.id}:${activePageResult.pageNumber}:combined:pdf`;
                  const isCombinedDownloading =
                    activeIndividualDownloadKey === combinedKey;
                  return (
                    <button
                      type="button"
                      disabled={
                        !isEligibleForExport ||
                        item.needsReprocess ||
                        item.processingStatus === "processing" ||
                        activeIndividualDownloadKey !== null
                      }
                      onClick={() =>
                        onDownloadCombinedPdf(
                          item.id,
                          activePageResult.pageNumber
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold disabled:opacity-40 transition-colors"
                    >
                      {isCombinedDownloading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <FileText className="w-3.5 h-3.5" />
                      )}
                      <span>Download Front + Back PDF</span>
                    </button>
                  );
                })()}
              </div>
            )}

          {/* Responsive Preview Grid: Original Page + Front Crop + Back Crop */}
          <div
            className={cn(
              "grid grid-cols-1 gap-3",
              isFrontActive && isBackActive
                ? "md:grid-cols-3"
                : "md:grid-cols-2"
            )}
          >
            {/* Original Page Preview */}
            <div className="rounded-xl border border-surface-200 dark:border-surface-700 bg-surface-50/70 dark:bg-surface-900/50 p-3 flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-surface-900 dark:text-surface-100">
                  Original Page{" "}
                  {item.pages.length > 1
                    ? `(${activePageResult.pageNumber}/${item.pages.length})`
                    : ""}
                </span>
                {activePageResult.sourceDimensions && (
                  <span className="text-[10px] font-mono text-surface-500 dark:text-surface-400">
                    {activePageResult.sourceDimensions.width}×
                    {activePageResult.sourceDimensions.height}px
                  </span>
                )}
              </div>

              <div className="relative h-40 rounded-lg bg-white dark:bg-surface-950 border border-surface-200 dark:border-surface-800 flex items-center justify-center overflow-hidden">
                {activePageResult.sourcePreviewUrl ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={activePageResult.sourcePreviewUrl}
                      alt={`Original source page ${activePageResult.pageNumber} of ${item.fileName}`}
                      className="max-w-full max-h-full object-contain p-1.5"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onOpenLightbox({
                          imageUrl: activePageResult.sourcePreviewUrl!,
                          title: `Original Page ${activePageResult.pageNumber} — ${item.fileName}`,
                          subtitle: selectedOption?.label || "Source Document",
                          dimensions: activePageResult.sourceDimensions,
                        })
                      }
                      aria-label={`Enlarge original page preview for ${item.fileName}`}
                      title="Enlarge original page"
                      className="absolute top-2 right-2 p-1.5 rounded-lg bg-surface-900/70 hover:bg-surface-900 text-white transition-colors"
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                    </button>
                  </>
                ) : (
                  <span className="text-xs text-surface-400">
                    Source preview unavailable
                  </span>
                )}
              </div>

              <p className="text-[11px] text-surface-500 dark:text-surface-400 truncate">
                {selectedOption?.label || "Document"}
                {activePageResult.autoDetectStatus.layout
                  ? ` • Layout: ${activePageResult.autoDetectStatus.layout}`
                  : ""}
              </p>
            </div>

            {/* Front Crop Preview */}
            {isFrontActive && renderCroppedSidePanel(activePageResult, "front")}

            {/* Back Crop Preview */}
            {isBackActive && renderCroppedSidePanel(activePageResult, "back")}
          </div>
        </div>
      )}
    </article>
  );
};
