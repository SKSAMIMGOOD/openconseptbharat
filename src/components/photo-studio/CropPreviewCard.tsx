"use client";

import React, { useRef, useEffect, useState, useCallback } from "react";
import {
  Maximize2,
  Sparkles,
  Info,
  CheckCircle2,
  AlertTriangle,
  Layers,
  ZoomIn,
  Printer,
  ArrowRight,
  Download,
  RefreshCw,
  FileImage,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import type { PhotoPreset } from "@/types/crop-preset";
import type { CropCoordinates } from "@/types/crop";
import type { ImageDimensions } from "@/types/image-engine";
import { renderCropCanvas } from "@/lib/crop/crop-geometry";
import { formatDimension, unitToMm } from "@/lib/crop/unit-converter";
import {
  calculatePixelDimensions,
  assessResolutionQuality,
  getFriendlyAspectRatioName,
} from "@/lib/photo-studio/dpi-calculator";
import { exportCanvasToBlob, downloadImageBlob } from "@/lib/image/exporter";
import { releaseCanvasBuffer } from "@/lib/utils/memory";
import { usePreferences } from "@/hooks/usePreferences";

export interface CropPreviewCardProps {
  imageElement: HTMLImageElement | ImageBitmap | null;
  crop: CropCoordinates;
  preset: PhotoPreset;
  dpi: number;
  backgroundColor: string;
  originalDimensions?: ImageDimensions | null;
  currentZoom: number;
  cropMode: "fixed" | "free";
  onNavigateToSheet?: () => void;
  className?: string;
}

export const CropPreviewCard: React.FC<CropPreviewCardProps> = ({
  imageElement,
  crop,
  preset,
  dpi,
  backgroundColor,
  originalDimensions,
  currentZoom,
  cropMode,
  onNavigateToSheet,
  className,
}) => {
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const { settings: userPreferences } = usePreferences();
  const hasUserChangedExportRef = useRef(false);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportFeedback, setExportFeedback] = useState<string | null>(null);
  const [exportFormat, setExportFormat] = useState<"image/png" | "image/jpeg">(
    userPreferences.defaultExportFormat || "image/png"
  );
  const [jpegQuality, setJpegQuality] = useState<number>(
    userPreferences.defaultJpegQuality || 0.95
  );

  useEffect(() => {
    if (!hasUserChangedExportRef.current) {
      if (userPreferences.defaultExportFormat) {
        setExportFormat(userPreferences.defaultExportFormat);
      }
      if (userPreferences.defaultJpegQuality) {
        setJpegQuality(userPreferences.defaultJpegQuality);
      }
    }
  }, [userPreferences.defaultExportFormat, userPreferences.defaultJpegQuality]);

  // Physical dimensions in mm
  const targetWidthMm = unitToMm(preset.width, preset.unit);
  const targetHeightMm = unitToMm(preset.height, preset.unit);

  const targetCalculation = calculatePixelDimensions({
    widthMm: targetWidthMm,
    heightMm: targetHeightMm,
    dpi,
    roundingStrategy: "round",
  });

  // Calculate optical print resolution quality
  const qualityAssessment =
    originalDimensions && targetCalculation.isValid
      ? assessResolutionQuality(
          originalDimensions.width,
          originalDimensions.height,
          targetWidthMm,
          targetHeightMm,
          dpi,
          { width: crop.width, height: crop.height }
        )
      : null;

  // Render live crop slice onto preview canvas
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas || !imageElement) return;

    try {
      setRenderError(null);

      // Render at a crisp preview size (preserving aspect ratio)
      const previewMax = 320;
      const cropRatio = crop.width / Math.max(1, crop.height);

      let outW: number;
      let outH: number;

      if (cropRatio > 1) {
        outW = previewMax;
        outH = Math.max(1, Math.round(outW / cropRatio));
      } else {
        outH = previewMax;
        outW = Math.max(1, Math.round(outH * cropRatio));
      }

      canvas.width = outW;
      canvas.height = outH;

      const renderedBuffer = renderCropCanvas(
        imageElement,
        crop,
        outW,
        outH,
        backgroundColor
      );

      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.clearRect(0, 0, outW, outH);
        ctx.drawImage(renderedBuffer as any, 0, 0);
      }
    } catch (err) {
      setRenderError(
        err instanceof Error ? err.message : "Failed to render crop preview"
      );
    }
  }, [imageElement, crop, backgroundColor]);

  // Export cropped photo at exact calculated pixel dimensions with embedded DPI metadata
  const handleExportCroppedPhoto = useCallback(async () => {
    if (!imageElement || !targetCalculation.isValid || isExporting) return;

    setIsExporting(true);
    setExportFeedback(null);
    let exportCanvas: any = null;

    try {
      const outW = targetCalculation.widthPx;
      const outH = targetCalculation.heightPx;

      // Preserving transparency: for PNG, if backgroundColor is "transparent", do not paint background.
      // For JPEG, since alpha is unsupported, flatten with white if transparent.
      const isJpeg = exportFormat === "image/jpeg";
      const effectiveBgColor = isJpeg
        ? backgroundColor !== "transparent"
          ? backgroundColor
          : "#ffffff"
        : backgroundColor;

      // Render at exact target pixel dimensions without stretching or distortion
      exportCanvas = renderCropCanvas(
        imageElement,
        crop,
        outW,
        outH,
        effectiveBgColor
      );

      const blob = await exportCanvasToBlob(exportCanvas, {
        format: exportFormat,
        quality: isJpeg ? jpegQuality : 1.0,
        backgroundColor: effectiveBgColor,
        dpi,
      });

      const cleanUnit = preset.unit === "inch" ? "in" : preset.unit;
      const cleanPresetName = (preset.id || "photo").toLowerCase().replace(/[^a-z0-9_-]/g, "_");
      const ext = exportFormat === "image/png" ? ".png" : ".jpg";
      const fileName = `photo-${cleanPresetName}-${preset.width}${cleanUnit}x${preset.height}${cleanUnit}-${dpi}dpi-${outW}x${outH}px${ext}`;

      downloadImageBlob(blob, fileName);

      const metaType = exportFormat === "image/png" ? "PNG pHYs" : "JFIF APP0";
      setExportFeedback(
        `Downloaded ${outW} × ${outH} px @ ${dpi} DPI (${metaType} metadata embedded)`
      );
      setTimeout(() => setExportFeedback(null), 5000);
    } catch (err) {
      setRenderError(err instanceof Error ? err.message : "Export failed.");
    } finally {
      if (exportCanvas && exportCanvas instanceof HTMLCanvasElement) {
        releaseCanvasBuffer(exportCanvas);
      }
      setIsExporting(false);
    }
  }, [
    imageElement,
    targetCalculation,
    crop,
    backgroundColor,
    preset,
    dpi,
    exportFormat,
    jpegQuality,
    isExporting,
  ]);

  const activeAspectRatio = crop.width / Math.max(1, crop.height);
  const friendlyRatio = getFriendlyAspectRatioName(activeAspectRatio);

  return (
    <div
      className={cn(
        "bg-white rounded-3xl border border-surface-200 p-5 sm:p-6 shadow-card space-y-5",
        className
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-surface-100 pb-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-brand-600 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Crop Preview</span>
          </span>
          <h3 className="text-base sm:text-lg font-bold text-surface-900 mt-0.5">
            Final Composition
          </h3>
        </div>

        <span
          className={cn(
            "px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold border",
            cropMode === "fixed"
              ? "bg-brand-50 text-brand-700 border-brand-200"
              : "bg-surface-100 text-surface-700 border-surface-200"
          )}
        >
          {cropMode === "fixed" ? "Fixed Aspect Ratio" : "Free Crop"}
        </span>
      </div>

      {/* Preview Viewport */}
      <div className="relative w-full aspect-[4/5] max-h-[340px] lg:max-h-[clamp(200px,28vh,320px)] bg-surface-100 rounded-2xl border border-surface-200 flex items-center justify-center overflow-hidden shadow-inner p-4 select-none">
        {/* Transparency Checkerboard */}
        <div className="absolute inset-0 bg-[linear-gradient(45deg,#e2e8f0_25%,transparent_25%),linear-gradient(-45deg,#e2e8f0_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#e2e8f0_75%),linear-gradient(-45deg,transparent_75%,#e2e8f0_75%)] [background-size:14px_14px] [background-position:0_0,0_7px,7px_-7px,-7px_0px] opacity-60 pointer-events-none" />

        {/* Live Canvas with photo border effect */}
        {imageElement ? (
          <div className="relative z-10 shadow-xl rounded-md overflow-hidden border-2 border-white ring-1 ring-surface-900/10 max-h-full max-w-full flex items-center justify-center">
            <canvas
              ref={previewCanvasRef}
              className="block max-h-[300px] lg:max-h-[calc(clamp(200px,28vh,320px)-2rem)] max-w-full object-contain"
            />
          </div>
        ) : (
          <div className="relative z-10 text-center text-surface-400 p-4">
            <Info className="w-6 h-6 mx-auto mb-1.5 opacity-40" />
            <p className="text-xs">No active image crop</p>
          </div>
        )}

        {/* Background Color Indicator Tag */}
        {backgroundColor !== "transparent" && (
          <div className="absolute bottom-2.5 right-2.5 z-20 flex items-center gap-1.5 bg-white/90 backdrop-blur-md px-2.5 py-1 rounded-lg border border-surface-200 text-[10px] font-mono text-surface-700 shadow-sm">
            <span
              className="w-2.5 h-2.5 rounded-full border border-surface-300 shrink-0"
              style={{ backgroundColor }}
            />
            <span>Backdrop: {backgroundColor}</span>
          </div>
        )}
      </div>

      {renderError && (
        <div className="text-xs text-rose-600 bg-rose-50 p-2.5 rounded-xl border border-rose-200">
          {renderError}
        </div>
      )}

      {/* Preset & Dimension Badges */}
      <div className="bg-surface-50 rounded-2xl p-4 border border-surface-200/80 space-y-3 font-mono text-xs">
        <div className="flex items-center justify-between pb-2 border-b border-surface-200/60">
          <span className="text-surface-500 font-sans font-medium">Selected Preset:</span>
          <span className="font-bold text-surface-900 truncate max-w-[190px]">
            {preset.name}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-surface-500 font-sans font-medium">Physical Size:</span>
          <span className="font-semibold text-surface-900">
            {formatDimension(preset.width, preset.unit)} ×{" "}
            {formatDimension(preset.height, preset.unit)}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-surface-500 font-sans font-medium">Aspect Ratio:</span>
          <span className="font-semibold text-surface-900">{friendlyRatio}</span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-surface-500 font-sans font-medium">Crop Region:</span>
          <span className="font-semibold text-surface-800">
            {crop.width} × {crop.height} px
          </span>
        </div>

        {originalDimensions && (
          <div className="flex items-center justify-between">
            <span className="text-surface-500 font-sans font-medium">Original Photo:</span>
            <span className="text-surface-600">
              {originalDimensions.width} × {originalDimensions.height} px
            </span>
          </div>
        )}

        <div className="flex items-center justify-between">
          <span className="text-surface-500 font-sans font-medium">Target @ {dpi} DPI:</span>
          <span className="font-bold text-brand-700">
            {targetCalculation.widthPx} × {targetCalculation.heightPx} px
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-surface-500 font-sans font-medium">Viewport Zoom:</span>
          <span className="text-surface-700">{Math.round(currentZoom * 100)}%</span>
        </div>
      </div>

      {/* Optical Quality Grade */}
      {qualityAssessment && (
        <div
          className={cn(
            "p-3.5 rounded-2xl border flex items-start gap-3",
            qualityAssessment.badgeVariant === "emerald"
              ? "bg-emerald-50/90 border-emerald-200 text-emerald-950"
              : qualityAssessment.badgeVariant === "amber"
              ? "bg-amber-50/90 border-amber-200 text-amber-950"
              : "bg-rose-50/90 border-rose-200 text-rose-950"
          )}
        >
          {qualityAssessment.badgeVariant === "emerald" && (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          )}
          {qualityAssessment.badgeVariant === "amber" && (
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          )}
          {qualityAssessment.badgeVariant === "rose" && (
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          )}

          <div className="space-y-0.5 flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold">{qualityAssessment.title}</span>
              <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-white/70 border border-current">
                {qualityAssessment.scaleFactor <= 1.0
                  ? "100% Optical"
                  : `${Math.round(qualityAssessment.scaleFactor * 100)}% Scaled`}
              </span>
            </div>
            <p className="text-[11px] opacity-90 leading-relaxed font-sans">
              {qualityAssessment.description}
            </p>
          </div>
        </div>
      )}

      {/* Export Cropped Photo Actions (Phase 03G Requirement 4) */}
      {imageElement && (
        <div className="space-y-3 pt-1">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <div className="flex-1 flex items-center p-1 bg-surface-100 rounded-xl border border-surface-200 text-xs">
              <button
                type="button"
                onClick={() => {
                  hasUserChangedExportRef.current = true;
                  setExportFormat("image/png");
                }}
                className={cn(
                  "flex-1 py-1 px-2 rounded-lg font-semibold transition-all text-center",
                  exportFormat === "image/png"
                    ? "bg-white text-surface-900 shadow-xs font-bold"
                    : "text-surface-600 hover:text-surface-900"
                )}
              >
                PNG (Lossless)
              </button>
              <button
                type="button"
                onClick={() => {
                  hasUserChangedExportRef.current = true;
                  setExportFormat("image/jpeg");
                }}
                className={cn(
                  "flex-1 py-1 px-2 rounded-lg font-semibold transition-all text-center",
                  exportFormat === "image/jpeg"
                    ? "bg-white text-surface-900 shadow-xs font-bold"
                    : "text-surface-600 hover:text-surface-900"
                )}
              >
                JPEG
              </button>
            </div>

            <button
              type="button"
              onClick={handleExportCroppedPhoto}
              disabled={isExporting || !targetCalculation.isValid}
              className="w-full sm:w-auto py-2.5 px-4 rounded-xl bg-surface-900 hover:bg-black text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-all disabled:opacity-50 shrink-0"
              title="Download cropped photo at exact calculated pixel dimensions"
            >
              {isExporting ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>
                Download Photo ({targetCalculation.widthPx} × {targetCalculation.heightPx} px)
              </span>
            </button>
          </div>

          {/* Configurable JPEG Quality Slider when JPEG format is active */}
          {exportFormat === "image/jpeg" && (
            <div className="bg-surface-50 p-3 rounded-xl border border-surface-200 space-y-1.5 animate-in fade-in">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-surface-700">JPEG Compression Quality:</span>
                <span className="font-mono font-bold text-brand-700">
                  {Math.round(jpegQuality * 100)}% ({jpegQuality >= 0.9 ? "High Quality" : "Standard"})
                </span>
              </div>
              <input
                type="range"
                min={0.7}
                max={1.0}
                step={0.01}
                value={jpegQuality}
                onChange={(e) => {
                  hasUserChangedExportRef.current = true;
                  setJpegQuality(parseFloat(e.target.value));
                }}
                className="w-full accent-brand-600 cursor-pointer"
              />
            </div>
          )}

          {/* Embedded DPI indicator */}
          <div className="text-[11px] font-mono text-surface-500 flex items-center justify-between px-1">
            <span>DPI Output: {dpi} DPI</span>
            <span className="text-emerald-700 font-semibold">
              ✓ Embedded {exportFormat === "image/png" ? "PNG pHYs" : "JFIF APP0"} Metadata
            </span>
          </div>

          {exportFeedback && (
            <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{exportFeedback}</span>
            </div>
          )}
        </div>
      )}

      {/* Action CTA: Move to Print Sheet Generator */}
      {onNavigateToSheet && imageElement && (
        <button
          type="button"
          onClick={onNavigateToSheet}
          className="w-full py-3.5 px-4 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md shadow-brand-600/20 transition-all hover:scale-[1.01] active:scale-[0.99]"
        >
          <Printer className="w-4 h-4" />
          <span>Arrange on Print Sheet (A4 & 4×6″) →</span>
        </button>
      )}

      {/* Memory Integrity Note */}
      <div className="text-[11px] text-surface-500 font-mono text-center pt-1 border-t border-surface-100 flex items-center justify-center gap-1.5">
        <Info className="w-3.5 h-3.5 text-brand-600 shrink-0" />
        <span>Master source photo is kept 100% unmodified in browser RAM.</span>
      </div>
    </div>
  );
};
