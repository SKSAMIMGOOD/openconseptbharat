"use client";

import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import {
  Crop,
  RefreshCw,
  Trash2,
  Play,
  ShieldCheck,
  FileImage,
  Lock,
  Unlock,
  RotateCcw,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { ImageDropzone } from "@/components/image-engine/ImageDropzone";
import { decodeImage } from "@/lib/image/decoder";
import {
  renderResizedOutputCanvas,
  resolveResizeOutput,
} from "@/lib/image/resize-engine";
import {
  BYTES_PER_KB,
  compressCanvasToTargetSize,
  kbToBytes,
  validateCompressionRange,
  type CompressionStatus,
  type QualityTier,
} from "@/lib/image/target-compression";
import { validateProcessedOutput } from "@/lib/image/output-validator";
import { downloadImageBlob } from "@/lib/image/exporter";
import {
  buildResizerDownloadFilename,
  validateBlobForDownload,
} from "@/lib/image/resizer-export";
import {
  createTrackedObjectURL,
  releaseCanvasBuffer,
  revokeObjectUrlSafely,
} from "@/lib/utils/memory";
import type { CropCoordinates } from "@/types/crop";
import type { SupportedImageFormat, ValidatedImageFile } from "@/types/image-engine";
import type {
  CompressionOperationState,
  CropOperationState,
  OutputSummaryState,
  ResizeOperationState,
  SourceImageState,
} from "@/types/image-resizer";
import { ResizeControlsPanel } from "./ResizeControlsPanel";
import { CompressionControlsPanel } from "./CompressionControlsPanel";
import { OutputPreviewPanel } from "./OutputPreviewPanel";

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  const kb = bytes / BYTES_PER_KB;
  if (kb < 1024) {
    return `${kb < 100 ? kb.toFixed(1) : Math.round(kb)} KB`;
  }
  const mb = kb / 1024;
  return `${mb.toFixed(1)} MB`;
}

function formatImageFormatLabel(format: SupportedImageFormat): string {
  switch (format) {
    case "image/jpeg":
      return "JPEG";
    case "image/png":
      return "PNG";
    case "image/webp":
      return "WebP";
    default:
      return "Image";
  }
}

function computeSizeDiffLabel(originalBytes: number, finalBytes: number): string {
  if (originalBytes <= 0) return "—";
  const pct = ((originalBytes - finalBytes) / originalBytes) * 100;
  if (Math.abs(pct) < 0.5) return "No significant change";
  if (pct > 0) {
    return `${Math.round(pct)}% smaller`;
  }
  return `Output is ${Math.round(Math.abs(pct))}% larger than original`;
}

const DEFAULT_CROP_STATE: CropOperationState = {
  enabled: false,
  region: null,
  aspectLocked: false,
  aspectRatio: null,
};

const DEFAULT_RESIZE_STATE: ResizeOperationState = {
  enabled: false,
  width: 0,
  height: 0,
  unit: "px",
  maintainAspectRatio: true,
  dpi: 300,
  isCustomModified: false,
};

const DEFAULT_COMPRESSION_STATE: CompressionOperationState = {
  enabled: false,
  format: "image/jpeg",
  sizeMode: "none",
  maxSizeKB: 50,
  minRangeKB: 20,
  maxRangeKB: 50,
  qualityMode: "smart",
  manualQuality: 92,
};

interface ProcessedSnapshot {
  expectedWidth: number;
  expectedHeight: number;
  actualWidth: number;
  actualHeight: number;
  requestedFormat: SupportedImageFormat;
  actualBlobMime: string;
  sizeMode: CompressionOperationState["sizeMode"];
  maxSizeKB: number;
  minRangeKB: number;
  maxRangeKB: number;
  actualSizeBytes: number;
  compressionStatus: CompressionStatus;
  qualityUsed: number | null;
  qualityTier: QualityTier | null;
  engineWarning: string | null;
  resizeEnabled: boolean;
  cropEnabled: boolean;
  compressEnabled: boolean;
  resizeWidth: number;
  resizeHeight: number;
  resizeUnit: ResizeOperationState["unit"];
  dpi: number;
  cropSummary: string | null;
}

const DEFAULT_OUTPUT_STATE: OutputSummaryState = {
  status: "idle",
  statusMessage: "Configure processing options to generate an output.",
  warning: null,
  sourceLabel: null,
  cropLabel: null,
  requestedLabel: null,
  dimensionsLabel: null,
  fileSizeLabel: null,
  sizeDiffLabel: null,
  formatLabel: null,
  dpiLabel: null,
  qualityUsedLabel: null,
  outputWidth: null,
  outputHeight: null,
  previewUrl: null,
};

export const ImageResizerWorkspace: React.FC = () => {
  const [source, setSource] = useState<SourceImageState | null>(null);
  const [isReplacing, setIsReplacing] = useState<boolean>(false);
  const [dropzoneKey, setDropzoneKey] = useState<number>(0);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [processingLabel, setProcessingLabel] = useState<string>("Processing...");

  const [cropState, setCropState] = useState<CropOperationState>(DEFAULT_CROP_STATE);
  const [resizeState, setResizeState] = useState<ResizeOperationState>(DEFAULT_RESIZE_STATE);
  const [compressionState, setCompressionState] = useState<CompressionOperationState>(
    DEFAULT_COMPRESSION_STATE
  );
  const [outputState, setOutputState] = useState<OutputSummaryState>(DEFAULT_OUTPUT_STATE);
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null);
  const [processedSnapshot, setProcessedSnapshot] =
    useState<ProcessedSnapshot | null>(null);
  const [isOutputStale, setIsOutputStale] = useState<boolean>(false);
  const [downloadFeedback, setDownloadFeedback] = useState<string | null>(null);
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Stale-result protection & URL cleanup refs
  const jobCounterRef = useRef<number>(0);
  const activeProcessIdRef = useRef<number>(0);
  const sourceUrlRef = useRef<string | null>(null);
  const outputUrlRef = useRef<string | null>(null);

  useEffect(() => {
    sourceUrlRef.current = source?.validated.previewUrl ?? null;
  }, [source]);

  useEffect(() => {
    outputUrlRef.current = outputState.previewUrl;
  }, [outputState.previewUrl]);

  // Invalidate any in-flight job and mark existing output stale whenever settings change
  useEffect(() => {
    jobCounterRef.current += 1;
    setDownloadFeedback(null);
    if (processedSnapshot) {
      setIsOutputStale(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cropState, resizeState, compressionState]);

  useEffect(() => {
    return () => {
      jobCounterRef.current += 1;
      if (feedbackTimerRef.current) {
        clearTimeout(feedbackTimerRef.current);
      }
      if (sourceUrlRef.current) {
        revokeObjectUrlSafely(sourceUrlRef.current);
      }
      if (outputUrlRef.current) {
        revokeObjectUrlSafely(outputUrlRef.current);
      }
    };
  }, []);

  const effectiveSourceWidth = useMemo(() => {
    if (!source) return 0;
    return cropState.enabled && cropState.region
      ? cropState.region.width
      : source.naturalWidth;
  }, [source, cropState.enabled, cropState.region]);

  const effectiveSourceHeight = useMemo(() => {
    if (!source) return 0;
    return cropState.enabled && cropState.region
      ? cropState.region.height
      : source.naturalHeight;
  }, [source, cropState.enabled, cropState.region]);

  useEffect(() => {
    if (!source) return;
    if (!resizeState.isCustomModified && resizeState.unit === "px") {
      setResizeState((prev) => {
        if (
          prev.width === effectiveSourceWidth &&
          prev.height === effectiveSourceHeight
        ) {
          return prev;
        }
        return {
          ...prev,
          width: effectiveSourceWidth,
          height: effectiveSourceHeight,
        };
      });
    }
  }, [
    source,
    effectiveSourceWidth,
    effectiveSourceHeight,
    resizeState.isCustomModified,
    resizeState.unit,
  ]);

  const resizeResolution = useMemo(() => {
    return resolveResizeOutput({
      resizeEnabled: resizeState.enabled,
      width: resizeState.width,
      height: resizeState.height,
      unit: resizeState.unit,
      dpi: resizeState.dpi,
      effectiveSourceWidth,
      effectiveSourceHeight,
    });
  }, [
    resizeState.enabled,
    resizeState.width,
    resizeState.height,
    resizeState.unit,
    resizeState.dpi,
    effectiveSourceWidth,
    effectiveSourceHeight,
  ]);

  const compressionRangeError = useMemo(() => {
    if (!compressionState.enabled) return null;
    return validateCompressionRange(
      compressionState.sizeMode,
      compressionState.maxSizeKB,
      compressionState.minRangeKB,
      compressionState.maxRangeKB
    );
  }, [
    compressionState.enabled,
    compressionState.sizeMode,
    compressionState.maxSizeKB,
    compressionState.minRangeKB,
    compressionState.maxRangeKB,
  ]);

  const handleImagesSelected = useCallback(
    (images: ValidatedImageFile[]) => {
      const selected = images[0];
      if (!selected) return;

      jobCounterRef.current += 1;

      if (source?.validated.previewUrl) {
        revokeObjectUrlSafely(source.validated.previewUrl);
      }
      if (outputState.previewUrl) {
        revokeObjectUrlSafely(outputState.previewUrl);
      }

      const nextSource: SourceImageState = {
        file: selected.file,
        validated: selected,
        name: selected.name,
        format: selected.type,
        sizeBytes: selected.size,
        naturalWidth: selected.dimensions.width,
        naturalHeight: selected.dimensions.height,
      };

      setSource(nextSource);
      setIsReplacing(false);
      setDropzoneKey((k) => k + 1);
      setOutputBlob(null);
      setProcessedSnapshot(null);
      setIsOutputStale(false);
      setDownloadFeedback(null);

      setCropState({
        ...DEFAULT_CROP_STATE,
        region: {
          x: 0,
          y: 0,
          width: selected.dimensions.width,
          height: selected.dimensions.height,
        },
      });
      setResizeState({
        ...DEFAULT_RESIZE_STATE,
        width: selected.dimensions.width,
        height: selected.dimensions.height,
      });
      setCompressionState({
        ...DEFAULT_COMPRESSION_STATE,
        format: selected.type,
        qualityMode: selected.type === "image/png" ? "lossless" : "smart",
      });
      setOutputState(DEFAULT_OUTPUT_STATE);
    },
    [source, outputState.previewUrl]
  );

  const handleReset = useCallback(() => {
    jobCounterRef.current += 1;

    if (source?.validated.previewUrl) {
      revokeObjectUrlSafely(source.validated.previewUrl);
    }
    if (outputState.previewUrl) {
      revokeObjectUrlSafely(outputState.previewUrl);
    }

    setSource(null);
    setIsReplacing(false);
    setDropzoneKey((k) => k + 1);
    setOutputBlob(null);
    setProcessedSnapshot(null);
    setIsOutputStale(false);
    setDownloadFeedback(null);
    setCropState(DEFAULT_CROP_STATE);
    setResizeState(DEFAULT_RESIZE_STATE);
    setCompressionState(DEFAULT_COMPRESSION_STATE);
    setOutputState(DEFAULT_OUTPUT_STATE);
  }, [source, outputState.previewUrl]);

  const handleCropChange = useCallback((region: CropCoordinates) => {
    setCropState((prev) => ({ ...prev, region }));
  }, []);

  const handleCropAspectLockToggle = useCallback(
    (locked: boolean) => {
      setCropState((prev) => {
        if (!locked) {
          return { ...prev, aspectLocked: false, aspectRatio: null };
        }
        const w = prev.region?.width ?? source?.naturalWidth ?? 1;
        const h = prev.region?.height ?? source?.naturalHeight ?? 1;
        return {
          ...prev,
          aspectLocked: true,
          aspectRatio: w / Math.max(1, h),
        };
      });
    },
    [source]
  );

  const handleResetCrop = useCallback(() => {
    if (!source) return;
    setCropState((prev) => ({
      ...prev,
      region: {
        x: 0,
        y: 0,
        width: source.naturalWidth,
        height: source.naturalHeight,
      },
      aspectLocked: false,
      aspectRatio: null,
    }));
  }, [source]);

  const handleResetResize = useCallback(() => {
    setResizeState({
      enabled: true,
      width: effectiveSourceWidth,
      height: effectiveSourceHeight,
      unit: "px",
      maintainAspectRatio: true,
      dpi: 300,
      isCustomModified: false,
    });
  }, [effectiveSourceWidth, effectiveSourceHeight]);

  const handleProcessImage = useCallback(async () => {
    if (!source) return;
    if (!resizeResolution.isValid || compressionRangeError) return;

    const currentJobId = ++jobCounterRef.current;
    activeProcessIdRef.current = currentJobId;
    const isCancelled = () => jobCounterRef.current !== currentJobId;

    setIsProcessing(true);
    setProcessingLabel(
      compressionState.enabled &&
        compressionState.sizeMode !== "none" &&
        compressionState.qualityMode === "smart"
        ? "Optimizing image quality..."
        : "Processing image..."
    );

    let decoded: Awaited<ReturnType<typeof decodeImage>> | null = null;
    let renderedCanvas: ReturnType<typeof renderResizedOutputCanvas> | null = null;

    try {
      // 1. Decode from immutable original master File
      decoded = await decodeImage(source.file, {
        targetFormat: source.format,
      });

      if (isCancelled()) return;

      // 2. Render Crop + Resize ONCE onto a single final-resolution canvas
      renderedCanvas = renderResizedOutputCanvas(decoded.source, {
        cropEnabled: cropState.enabled,
        cropRegion: cropState.region,
        resizeEnabled: resizeState.enabled,
        targetWidthPx: resizeResolution.widthPx,
        targetHeightPx: resizeResolution.heightPx,
      });

      decoded.close();
      decoded = null;

      if (isCancelled()) return;

      const finalWidth = renderedCanvas.width;
      const finalHeight = renderedCanvas.height;

      const targetFormat = compressionState.enabled
        ? compressionState.format
        : source.format;
      const dpiValue = resizeState.enabled ? resizeState.dpi : 300;

      // 3. Compress / encode the single rendered canvas
      const compressionResult = await compressCanvasToTargetSize({
        canvas: renderedCanvas,
        format: targetFormat,
        sizeMode: compressionState.enabled ? compressionState.sizeMode : "none",
        minBytes: kbToBytes(compressionState.minRangeKB),
        maxBytes: kbToBytes(
          compressionState.sizeMode === "range"
            ? compressionState.maxRangeKB
            : compressionState.maxSizeKB
        ),
        qualityMode: compressionState.enabled
          ? compressionState.qualityMode
          : targetFormat === "image/png"
          ? "lossless"
          : "smart",
        manualQuality: compressionState.manualQuality,
        dpi: dpiValue,
        isCancelled,
      });

      if (isCancelled()) return;

      // 4. Create preview Object URL ONLY for the final selected Blob
      if (outputUrlRef.current) {
        revokeObjectUrlSafely(outputUrlRef.current);
      }
      const nextPreviewUrl = createTrackedObjectURL(compressionResult.blob);

      setOutputBlob(compressionResult.blob);
      setIsOutputStale(false);
      setProcessedSnapshot({
        expectedWidth: resizeResolution.widthPx,
        expectedHeight: resizeResolution.heightPx,
        actualWidth: finalWidth,
        actualHeight: finalHeight,
        requestedFormat: targetFormat,
        actualBlobMime: compressionResult.blob.type,
        sizeMode: compressionState.enabled ? compressionState.sizeMode : "none",
        maxSizeKB: compressionState.maxSizeKB,
        minRangeKB: compressionState.minRangeKB,
        maxRangeKB: compressionState.maxRangeKB,
        actualSizeBytes: compressionResult.sizeBytes,
        compressionStatus: compressionResult.status,
        qualityUsed: compressionResult.qualityUsed,
        qualityTier: compressionResult.qualityTier,
        engineWarning: compressionResult.warning ?? null,
        resizeEnabled: resizeState.enabled,
        cropEnabled: cropState.enabled,
        compressEnabled: compressionState.enabled,
        resizeWidth: resizeState.width,
        resizeHeight: resizeState.height,
        resizeUnit: resizeState.unit,
        dpi: dpiValue,
        cropSummary: cropState.enabled
          ? `Crop: ${effectiveSourceWidth} × ${effectiveSourceHeight} px from original`
          : null,
      });

      const formatText = formatImageFormatLabel(compressionResult.format);
      const qualityText =
        compressionResult.qualityUsed !== null
          ? `${Math.round(compressionResult.qualityUsed * 100)}% (${compressionResult.qualityTier ?? "custom"})`
          : "Lossless";

      const dpiText =
        compressionResult.format === "image/webp"
          ? `${dpiValue} DPI (calc only; WebP metadata unsupported)`
          : `${dpiValue} DPI`;

      setOutputState({
        status: "ready",
        statusMessage:
          compressionResult.status === "success"
            ? "Target size achieved with highest practical quality."
            : compressionResult.status === "no_target"
            ? "Processed cleanly from original source."
            : "Processed with advisory notice (see warning above).",
        warning: compressionResult.warning ?? null,
        sourceLabel: `${source.naturalWidth} × ${source.naturalHeight} px`,
        cropLabel: cropState.enabled
          ? `${effectiveSourceWidth} × ${effectiveSourceHeight} px`
          : "Full image",
        requestedLabel: resizeState.enabled
          ? `${resizeState.width} × ${resizeState.height} ${resizeState.unit}`
          : "Original size",
        dimensionsLabel: `${finalWidth} × ${finalHeight} px`,
        fileSizeLabel: formatFileSize(compressionResult.sizeBytes),
        sizeDiffLabel: computeSizeDiffLabel(
          source.sizeBytes,
          compressionResult.sizeBytes
        ),
        formatLabel: formatText,
        dpiLabel: dpiText,
        qualityUsedLabel: qualityText,
        outputWidth: finalWidth,
        outputHeight: finalHeight,
        previewUrl: nextPreviewUrl,
      });
    } catch (err) {
      if (err instanceof Error && err.message === "COMPRESSION_CANCELLED") {
        return;
      }
      if (!isCancelled()) {
        setProcessedSnapshot(null);
        setIsOutputStale(false);
        setOutputState((prev) => ({
          ...prev,
          status: "error",
          warning: null,
          statusMessage:
            err instanceof Error ? err.message : "Unable to process this image.",
        }));
      }
    } finally {
      if (decoded) {
        decoded.close();
      }
      if (renderedCanvas) {
        releaseCanvasBuffer(renderedCanvas);
      }
      if (activeProcessIdRef.current === currentJobId) {
        setIsProcessing(false);
      }
    }
  }, [
    source,
    cropState.enabled,
    cropState.region,
    resizeState.enabled,
    resizeState.width,
    resizeState.height,
    resizeState.unit,
    resizeState.dpi,
    compressionState,
    resizeResolution,
    compressionRangeError,
    effectiveSourceWidth,
    effectiveSourceHeight,
  ]);

  const validationSummary = useMemo(() => {
    if (outputState.status === "error") {
      return validateProcessedOutput({
        isStale: false,
        hasError: true,
        errorMessage: outputState.statusMessage,
        expectedWidth: 0,
        expectedHeight: 0,
        actualWidth: 0,
        actualHeight: 0,
        requestedFormat: source?.format ?? "image/jpeg",
        actualBlobMime: "",
        sizeMode: "none",
        maxSizeKB: 0,
        minRangeKB: 0,
        maxRangeKB: 0,
        actualSizeBytes: 0,
        compressionStatus: "no_target",
        qualityUsed: null,
        qualityTier: null,
        resizeEnabled: false,
        resizeWidth: 0,
        resizeHeight: 0,
        resizeUnit: "px",
        dpi: 300,
      });
    }
    if (!processedSnapshot) return null;
    return validateProcessedOutput({
      isStale: isOutputStale,
      hasError: false,
      ...processedSnapshot,
    });
  }, [outputState.status, outputState.statusMessage, processedSnapshot, isOutputStale, source?.format]);

  const downloadCheck = useMemo(() => {
    return validateBlobForDownload({
      blob: outputBlob,
      requestedFormat: processedSnapshot?.requestedFormat ?? source?.format ?? "image/jpeg",
      width: outputState.outputWidth,
      height: outputState.outputHeight,
      isStale: isOutputStale,
      isProcessing,
    });
  }, [
    outputBlob,
    processedSnapshot?.requestedFormat,
    source?.format,
    outputState.outputWidth,
    outputState.outputHeight,
    isOutputStale,
    isProcessing,
  ]);

  const handleDownload = useCallback(() => {
    if (!source || !processedSnapshot || !outputBlob) return;

    const check = validateBlobForDownload({
      blob: outputBlob,
      requestedFormat: processedSnapshot.requestedFormat,
      width: outputState.outputWidth,
      height: outputState.outputHeight,
      isStale: isOutputStale,
      isProcessing,
    });

    if (!check.canDownload) {
      setOutputState((prev) => ({
        ...prev,
        status: "error",
        statusMessage: check.error || "Unable to download this image.",
      }));
      return;
    }

    const fileName = buildResizerDownloadFilename({
      originalName: source.name,
      finalMime: outputBlob.type,
      width: processedSnapshot.actualWidth,
      height: processedSnapshot.actualHeight,
      cropEnabled: processedSnapshot.cropEnabled,
      resizeEnabled: processedSnapshot.resizeEnabled,
      compressEnabled: processedSnapshot.compressEnabled,
    });

    // Reuse existing exporter download helper with the exact validated Blob
    downloadImageBlob(outputBlob, fileName);

    setDownloadFeedback("Download started");
    if (feedbackTimerRef.current) {
      clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = setTimeout(() => {
      setDownloadFeedback(null);
    }, 3000);
  }, [
    source,
    processedSnapshot,
    outputBlob,
    outputState.outputWidth,
    outputState.outputHeight,
    isOutputStale,
    isProcessing,
  ]);

  const anyOperationEnabled =
    cropState.enabled || resizeState.enabled || compressionState.enabled;
  const canProcess =
    anyOperationEnabled && resizeResolution.isValid && !compressionRangeError;

  if (!source) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="bg-white dark:bg-surface-900 rounded-2xl border border-surface-200 dark:border-surface-800 p-6 sm:p-8 shadow-card space-y-5">
          <ImageDropzone
            key={dropzoneKey}
            multiple={false}
            onImagesSelected={handleImagesSelected}
            label="Drop your image here or click to browse"
            hint="Supports JPEG, PNG, and WebP up to 25 MB. Processed 100% locally in your browser."
          />

          <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-surface-500 dark:text-surface-400 pt-1">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              No server uploads
            </span>
            <span>•</span>
            <span>Original quality preserved</span>
            <span>•</span>
            <span>Independent Crop, Resize &amp; Compress</span>
          </div>
        </div>
      </div>
    );
  }

  const readableSize = formatFileSize(source.sizeBytes);
  const readableFormat = formatImageFormatLabel(source.format);

  return (
    <div className="space-y-6">
      {/* Source File Summary Bar */}
      <div className="bg-white dark:bg-surface-900 rounded-2xl border border-surface-200 dark:border-surface-800 p-4 sm:p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-950/50 text-brand-600 dark:text-brand-400 flex items-center justify-center shrink-0 border border-brand-200/60 dark:border-brand-800/60">
              <FileImage className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-surface-900 dark:text-surface-100 truncate">
                {source.name}
              </h2>
              <p className="text-xs text-surface-500 dark:text-surface-400 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="font-mono">
                  {source.naturalWidth} × {source.naturalHeight} px
                </span>
                <span>•</span>
                <span className="font-mono">{readableSize}</span>
                <span>•</span>
                <span className="font-semibold text-surface-700 dark:text-surface-300">
                  {readableFormat}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsReplacing((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 text-xs font-semibold text-surface-700 dark:text-surface-200 hover:bg-surface-50 dark:hover:bg-surface-800 transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{isReplacing ? "Cancel Replace" : "Replace Image"}</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/40 transition-colors focus:outline-none focus:ring-2 focus:ring-rose-500"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {isReplacing && (
          <div className="mt-4 pt-4 border-t border-surface-100 dark:border-surface-800">
            <ImageDropzone
              key={`replace-${dropzoneKey}`}
              multiple={false}
              onImagesSelected={handleImagesSelected}
              label="Select a replacement image"
              hint="Replaces the current master file. JPEG, PNG, WebP up to 25 MB."
            />
          </div>
        )}
      </div>

      {/* Main Responsive Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Independent Operation Controls */}
        <div className="lg:col-span-5 space-y-4">
          {/* 1. Crop Section */}
          <section
            aria-labelledby="crop-section-heading"
            className="bg-white dark:bg-surface-900 rounded-2xl border border-surface-200 dark:border-surface-800 p-5 shadow-xs space-y-4"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-brand-50 dark:bg-brand-950/50 text-brand-600 dark:text-brand-400 flex items-center justify-center border border-brand-200/60 dark:border-brand-800/60">
                  <Crop className="w-4 h-4" />
                </div>
                <div>
                  <h3
                    id="crop-section-heading"
                    className="text-sm font-bold text-surface-900 dark:text-surface-100"
                  >
                    Crop
                  </h3>
                  <p className="text-xs text-surface-500 dark:text-surface-400">
                    Select a custom region in source pixels
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={cropState.enabled}
                aria-label="Enable Crop"
                onClick={() =>
                  setCropState((prev) => ({ ...prev, enabled: !prev.enabled }))
                }
                className={cn(
                  "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2",
                  cropState.enabled
                    ? "bg-brand-600"
                    : "bg-surface-300 dark:bg-surface-700"
                )}
              >
                <span
                  className={cn(
                    "pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform",
                    cropState.enabled ? "translate-x-5" : "translate-x-0"
                  )}
                />
              </button>
            </div>

            {cropState.enabled && (
              <div className="pt-3 border-t border-surface-100 dark:border-surface-800 space-y-3">
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-surface-50 dark:bg-surface-950/60 border border-surface-200/70 dark:border-surface-800">
                    <span className="block text-[11px] text-surface-500 dark:text-surface-400">
                      Selected Area
                    </span>
                    <span className="font-mono font-semibold text-surface-900 dark:text-surface-100">
                      {effectiveSourceWidth} × {effectiveSourceHeight} px
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-surface-50 dark:bg-surface-950/60 border border-surface-200/70 dark:border-surface-800">
                    <span className="block text-[11px] text-surface-500 dark:text-surface-400">
                      Aspect Ratio
                    </span>
                    <span className="font-mono font-semibold text-surface-900 dark:text-surface-100">
                      {(
                        effectiveSourceWidth / Math.max(1, effectiveSourceHeight)
                      ).toFixed(2)}{" "}
                      : 1
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCropAspectLockToggle(!cropState.aspectLocked)}
                    aria-pressed={cropState.aspectLocked}
                    className={cn(
                      "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500",
                      cropState.aspectLocked
                        ? "border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300"
                        : "border-surface-200 dark:border-surface-700 text-surface-700 dark:text-surface-300 hover:bg-surface-50 dark:hover:bg-surface-800"
                    )}
                  >
                    {cropState.aspectLocked ? (
                      <Lock className="w-3.5 h-3.5" />
                    ) : (
                      <Unlock className="w-3.5 h-3.5" />
                    )}
                    <span>{cropState.aspectLocked ? "Ratio Locked" : "Free Ratio"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleResetCrop}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-surface-200 dark:border-surface-700 text-xs font-semibold text-surface-700 dark:text-surface-300 hover:bg-surface-50 dark:hover:bg-surface-800 transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Crop</span>
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* 2. Resize Section */}
          <ResizeControlsPanel
            state={resizeState}
            effectiveSourceWidth={effectiveSourceWidth}
            effectiveSourceHeight={effectiveSourceHeight}
            onChange={setResizeState}
            onResetResize={handleResetResize}
          />

          {/* 3. Compression Section */}
          <CompressionControlsPanel
            state={compressionState}
            onChange={setCompressionState}
          />

          {/* Primary Process Action */}
          <div className="bg-white dark:bg-surface-900 rounded-2xl border border-surface-200 dark:border-surface-800 p-4 shadow-xs space-y-2">
            <button
              type="button"
              disabled={!canProcess || isProcessing}
              onClick={handleProcessImage}
              className={cn(
                "w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-brand-600 text-white text-sm font-bold transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2",
                !canProcess || isProcessing
                  ? "opacity-50 cursor-not-allowed"
                  : "hover:bg-brand-700 shadow-sm"
              )}
            >
              <Play className="w-4 h-4" />
              <span>
                {isProcessing
                  ? processingLabel
                  : isOutputStale
                  ? "Process Again"
                  : "Process Image"}
              </span>
            </button>
            <p className="text-[11px] text-center text-surface-500 dark:text-surface-400">
              {canProcess
                ? "Renders from your original image with highest practical quality."
                : "Enable Crop, Resize, or Compress with valid settings to process."}
            </p>
          </div>
        </div>

        {/* Right Column: Preview, Crop Workspace & Output Summary */}
        <div className="lg:col-span-7">
          <OutputPreviewPanel
            source={source}
            cropState={cropState}
            onCropChange={handleCropChange}
            onAspectLockToggle={handleCropAspectLockToggle}
            onResetCrop={handleResetCrop}
            output={outputState}
            outputSizeBytes={outputBlob?.size}
            validation={validationSummary}
            isOutputStale={isOutputStale}
            isProcessing={isProcessing}
            canDownload={downloadCheck.canDownload}
            downloadBlockedReason={downloadCheck.error}
            downloadFeedback={downloadFeedback}
            onDownload={handleDownload}
            cropSummary={processedSnapshot?.cropSummary ?? null}
            formatLabel={readableFormat}
            formattedSize={readableSize}
          />
        </div>
      </div>
    </div>
  );
};
