"use client";

import React, { useRef, useState, useEffect, useMemo } from "react";
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  RotateCcw,
  Lock,
  Unlock,
  Grid,
  Hand,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import type { CropCoordinates } from "@/types/crop";
import type { CropHandle } from "@/types/crop-preset";
import {
  moveCrop,
  resizeCropFromHandle,
  fitCropToImage,
} from "@/lib/crop/crop-geometry";
import { releaseCanvasBuffer } from "@/lib/utils/memory";

/** Cap interactive preview canvas to keep 12-48 MP mobile photos fast & low-RAM */
const MAX_CROP_PREVIEW_DIMENSION = 1600;

export interface ImageCropWorkspaceProps {
  imageUrl: string;
  naturalWidth: number;
  naturalHeight: number;
  crop: CropCoordinates;
  aspectLocked: boolean;
  aspectRatio: number | null;
  onCropChange: (crop: CropCoordinates) => void;
  onAspectLockToggle: (locked: boolean) => void;
  onResetCrop: () => void;
  className?: string;
}

type DragMode =
  | { type: "none" }
  | { type: "crop"; startX: number; startY: number; initialCrop: CropCoordinates }
  | {
      type: "handle";
      handle: CropHandle;
      startX: number;
      startY: number;
      initialCrop: CropCoordinates;
    }
  | { type: "pan"; startX: number; startY: number; initialPan: { x: number; y: number } };

export const ImageCropWorkspace: React.FC<ImageCropWorkspaceProps> = ({
  imageUrl,
  naturalWidth,
  naturalHeight,
  crop,
  aspectLocked,
  aspectRatio,
  onCropChange,
  onAspectLockToggle,
  onResetCrop,
  className,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Local draft crop keeps 60fps pointer drags isolated from parent workspace rerenders
  const [draftCrop, setDraftCrop] = useState<CropCoordinates>(crop);
  const draftCropRef = useRef<CropCoordinates>(crop);

  useEffect(() => {
    setDraftCrop(crop);
    draftCropRef.current = crop;
  }, [crop]);

  // Viewport-only zoom & pan (never mutates source crop coordinates)
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPanToolActive, setIsPanToolActive] = useState<boolean>(false);
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [dragMode, setDragMode] = useState<DragMode>({ type: "none" });

  const [containerSize, setContainerSize] = useState<{ width: number; height: number }>({
    width: 640,
    height: 440,
  });

  // Allow small signature/stamp crops while preventing collapse to zero
  const minCropSize = Math.max(1, Math.min(16, naturalWidth, naturalHeight));

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.width > 0 && entry.contentRect.height > 0) {
          setContainerSize({
            width: Math.round(entry.contentRect.width),
            height: Math.round(entry.contentRect.height),
          });
        }
      }
    });

    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  const fitScale = useMemo(() => {
    if (!naturalWidth || !naturalHeight || !containerSize.width || !containerSize.height) {
      return 1;
    }
    const availW = Math.max(16, containerSize.width - 48);
    const availH = Math.max(16, containerSize.height - 48);
    return Math.min(availW / naturalWidth, availH / naturalHeight);
  }, [naturalWidth, naturalHeight, containerSize]);

  const scale = fitScale * zoom;
  const imgDisplayW = naturalWidth * scale;
  const imgDisplayH = naturalHeight * scale;

  const originX = (containerSize.width - imgDisplayW) / 2 + pan.x;
  const originY = (containerSize.height - imgDisplayH) / 2 + pan.y;

  const cropBoxScreen = useMemo(() => {
    return {
      left: originX + draftCrop.x * scale,
      top: originY + draftCrop.y * scale,
      width: Math.max(6, draftCrop.width * scale),
      height: Math.max(6, draftCrop.height * scale),
    };
  }, [originX, originY, draftCrop, scale]);

  // Draw lightweight capped-resolution display preview; CSS scales it to imgDisplayW × imgDisplayH
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !imageUrl || !naturalWidth || !naturalHeight) return;

    let isMounted = true;
    const downscale = Math.min(
      1,
      MAX_CROP_PREVIEW_DIMENSION / Math.max(naturalWidth, naturalHeight)
    );
    const previewW = Math.max(1, Math.round(naturalWidth * downscale));
    const previewH = Math.max(1, Math.round(naturalHeight * downscale));

    canvas.width = previewW;
    canvas.height = previewH;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, previewW, previewH);

    const img = new Image();
    img.onload = () => {
      if (isMounted) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, previewW, previewH);
      }
    };
    img.src = imageUrl;

    return () => {
      isMounted = false;
      releaseCanvasBuffer(canvas);
    };
  }, [imageUrl, naturalWidth, naturalHeight]);

  const handleZoomIn = () => {
    setZoom((prev) => Math.min(5, Math.round((prev + 0.25) * 100) / 100));
  };

  const handleZoomOut = () => {
    setZoom((prev) => Math.max(0.25, Math.round((prev - 0.25) * 100) / 100));
  };

  const handleFitView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    setZoom((prev) => Math.max(0.25, Math.min(5, Math.round((prev + delta) * 100) / 100)));
  };

  const handleCropPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 || isPanToolActive) return;
    e.stopPropagation();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    setDragMode({
      type: "crop",
      startX: e.clientX,
      startY: e.clientY,
      initialCrop: { ...draftCropRef.current },
    });
  };

  const handleHandlePointerDown = (handle: CropHandle, e: React.PointerEvent) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    setDragMode({
      type: "handle",
      handle,
      startX: e.clientX,
      startY: e.clientY,
      initialCrop: { ...draftCropRef.current },
    });
  };

  const handleContainerPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 && e.button !== 1) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDragMode({
      type: "pan",
      startX: e.clientX,
      startY: e.clientY,
      initialPan: { ...pan },
    });
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (dragMode.type === "none") return;

    if (dragMode.type === "crop") {
      const deltaImgX = (e.clientX - dragMode.startX) / scale;
      const deltaImgY = (e.clientY - dragMode.startY) / scale;
      const moved = moveCrop(
        dragMode.initialCrop,
        deltaImgX,
        deltaImgY,
        naturalWidth,
        naturalHeight
      );
      draftCropRef.current = moved;
      setDraftCrop(moved);
    } else if (dragMode.type === "handle") {
      const deltaImgX = (e.clientX - dragMode.startX) / scale;
      const deltaImgY = (e.clientY - dragMode.startY) / scale;
      const resized = resizeCropFromHandle(
        dragMode.initialCrop,
        dragMode.handle,
        deltaImgX,
        deltaImgY,
        naturalWidth,
        naturalHeight,
        aspectLocked ? aspectRatio : null,
        minCropSize
      );
      draftCropRef.current = resized;
      setDraftCrop(resized);
    } else if (dragMode.type === "pan") {
      setPan({
        x: dragMode.initialPan.x + (e.clientX - dragMode.startX),
        y: dragMode.initialPan.y + (e.clientY - dragMode.startY),
      });
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (dragMode.type !== "none") {
      try {
        (e.target as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {
        // Safe ignore if capture already released
      }
      if (dragMode.type === "crop" || dragMode.type === "handle") {
        onCropChange(draftCropRef.current);
      }
      setDragMode({ type: "none" });
    }
  };

  const handleFitCropToFullImage = () => {
    const fitted = fitCropToImage(
      naturalWidth,
      naturalHeight,
      aspectLocked ? aspectRatio : null
    );
    draftCropRef.current = fitted;
    setDraftCrop(fitted);
    onCropChange(fitted);
  };

  const currentAspectRatio = draftCrop.width / Math.max(1, draftCrop.height);
  // Prevent edge midpoint handles from overlapping corners on tiny signature selections
  const showHorizontalEdges = cropBoxScreen.width >= 40;
  const showVerticalEdges = cropBoxScreen.height >= 40;

  return (
    <div
      className={cn(
        "rounded-2xl border border-surface-200 dark:border-surface-800 bg-white dark:bg-surface-900 overflow-hidden flex flex-col",
        className
      )}
    >
      {/* Crop Toolbar */}
      <div className="bg-surface-50 dark:bg-surface-950/60 border-b border-surface-200 dark:border-surface-800 px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 select-none">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onAspectLockToggle(!aspectLocked)}
            aria-pressed={aspectLocked}
            aria-label={aspectLocked ? "Unlock aspect ratio" : "Lock aspect ratio"}
            className={cn(
              "inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500",
              aspectLocked
                ? "bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300 border-brand-300 dark:border-brand-700"
                : "bg-white dark:bg-surface-900 text-surface-700 dark:text-surface-300 border-surface-200 dark:border-surface-700 hover:bg-surface-100 dark:hover:bg-surface-800"
            )}
          >
            {aspectLocked ? (
              <Lock className="w-3.5 h-3.5" />
            ) : (
              <Unlock className="w-3.5 h-3.5" />
            )}
            <span>{aspectLocked ? "Locked Ratio" : "Free"}</span>
          </button>

          <button
            type="button"
            onClick={handleFitCropToFullImage}
            className="px-2.5 py-1.5 rounded-lg border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs font-semibold text-surface-700 dark:text-surface-300 hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500"
            aria-label="Maximize crop to image"
          >
            Max
          </button>

          <button
            type="button"
            onClick={onResetCrop}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs font-semibold text-surface-700 dark:text-surface-300 hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500"
            aria-label="Reset crop"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Crop</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowGrid((prev) => !prev)}
            aria-pressed={showGrid}
            aria-label="Toggle rule-of-thirds grid"
            title="Toggle rule-of-thirds grid"
            className={cn(
              "p-1.5 rounded-lg border transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500",
              showGrid
                ? "bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300 border-brand-200 dark:border-brand-800"
                : "bg-white dark:bg-surface-900 text-surface-600 dark:text-surface-400 border-surface-200 dark:border-surface-700"
            )}
          >
            <Grid className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setIsPanToolActive((prev) => !prev)}
            aria-pressed={isPanToolActive}
            aria-label="Toggle pan tool"
            title="Pan view (drag without moving crop)"
            className={cn(
              "p-1.5 rounded-lg border transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500",
              isPanToolActive
                ? "bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300 border-brand-200 dark:border-brand-800"
                : "bg-white dark:bg-surface-900 text-surface-600 dark:text-surface-400 border-surface-200 dark:border-surface-700"
            )}
          >
            <Hand className="w-3.5 h-3.5" />
          </button>

          <div className="flex items-center gap-0.5 bg-white dark:bg-surface-900 px-1.5 py-0.5 rounded-lg border border-surface-200 dark:border-surface-700 font-mono">
            <button
              type="button"
              onClick={handleZoomOut}
              disabled={zoom <= 0.25}
              aria-label="Zoom out"
              title="Zoom out"
              className="p-1 rounded hover:bg-surface-100 dark:hover:bg-surface-800 disabled:opacity-30 text-surface-700 dark:text-surface-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>

            <span className="text-[11px] px-1 min-w-[42px] text-center font-semibold text-surface-800 dark:text-surface-200">
              {Math.round(zoom * 100)}%
            </span>

            <button
              type="button"
              onClick={handleZoomIn}
              disabled={zoom >= 5}
              aria-label="Zoom in"
              title="Zoom in"
              className="p-1 rounded hover:bg-surface-100 dark:hover:bg-surface-800 disabled:opacity-30 text-surface-700 dark:text-surface-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={handleFitView}
              aria-label="Fit image to viewport"
              title="Fit view"
              className="px-1.5 py-0.5 text-[11px] font-sans font-semibold rounded hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-700 dark:text-surface-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <span className="inline-flex items-center gap-1">
                <Maximize2 className="w-3 h-3" />
                Fit
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Crop Viewport (touch-none isolates pan/drag from page scroll) */}
      <div
        ref={containerRef}
        onWheel={handleWheel}
        onPointerDown={handleContainerPointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative w-full h-[300px] sm:h-[400px] lg:h-[460px] bg-surface-950 overflow-hidden select-none touch-none"
        style={{
          cursor:
            dragMode.type === "pan" || isPanToolActive
              ? "grabbing"
              : dragMode.type === "crop"
              ? "move"
              : "default",
        }}
      >
        <div className="absolute inset-0 bg-[linear-gradient(45deg,#1e293b_25%,transparent_25%),linear-gradient(-45deg,#1e293b_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#1e293b_75%),linear-gradient(-45deg,transparent_75%,#1e293b_75%)] [background-size:16px_16px] [background-position:0_0,0_8px,8px_-8px,-8px_0px] opacity-25 pointer-events-none" />

        <canvas
          ref={canvasRef}
          className="absolute block pointer-events-none shadow-2xl"
          style={{
            left: `${originX}px`,
            top: `${originY}px`,
            width: `${imgDisplayW}px`,
            height: `${imgDisplayH}px`,
            imageRendering: zoom > 2 ? "pixelated" : "auto",
          }}
        />

        <svg
          className="absolute inset-0 pointer-events-none w-full h-full"
          width="100%"
          height="100%"
        >
          <path
            fill="rgba(15, 23, 42, 0.62)"
            fillRule="evenodd"
            d={`M 0 0 L ${containerSize.width} 0 L ${containerSize.width} ${containerSize.height} L 0 ${containerSize.height} Z M ${cropBoxScreen.left} ${cropBoxScreen.top} L ${cropBoxScreen.left + cropBoxScreen.width} ${cropBoxScreen.top} L ${cropBoxScreen.left + cropBoxScreen.width} ${cropBoxScreen.top + cropBoxScreen.height} L ${cropBoxScreen.left} ${cropBoxScreen.top + cropBoxScreen.height} Z`}
          />
        </svg>

        <div
          onPointerDown={handleCropPointerDown}
          className="absolute border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.5)] touch-none select-none z-10"
          style={{
            left: `${cropBoxScreen.left}px`,
            top: `${cropBoxScreen.top}px`,
            width: `${cropBoxScreen.width}px`,
            height: `${cropBoxScreen.height}px`,
            cursor: isPanToolActive ? "grab" : "move",
          }}
        >
          {showGrid && (
            <div className="absolute inset-0 pointer-events-none grid grid-cols-3 grid-rows-3">
              <div className="border-r border-b border-white/30 border-dashed" />
              <div className="border-r border-b border-white/30 border-dashed" />
              <div className="border-b border-white/30 border-dashed" />
              <div className="border-r border-b border-white/30 border-dashed" />
              <div className="border-r border-b border-white/30 border-dashed" />
              <div className="border-b border-white/30 border-dashed" />
              <div className="border-r border-white/30 border-dashed" />
              <div className="border-r border-white/30 border-dashed" />
              <div />
            </div>
          )}

          {/* 4 Corner Handles (expanded touch hit-box via before:-inset-3.5) */}
          <div
            onPointerDown={(e) => handleHandlePointerDown("nw", e)}
            className="absolute -top-1.5 -left-1.5 w-3.5 h-3.5 bg-white border border-surface-900 rounded-sm cursor-nwse-resize shadow-md before:absolute before:-inset-3.5 before:content-['']"
            title="Resize top-left"
          />
          <div
            onPointerDown={(e) => handleHandlePointerDown("ne", e)}
            className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 bg-white border border-surface-900 rounded-sm cursor-nesw-resize shadow-md before:absolute before:-inset-3.5 before:content-['']"
            title="Resize top-right"
          />
          <div
            onPointerDown={(e) => handleHandlePointerDown("se", e)}
            className="absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 bg-white border border-surface-900 rounded-sm cursor-nwse-resize shadow-md before:absolute before:-inset-3.5 before:content-['']"
            title="Resize bottom-right"
          />
          <div
            onPointerDown={(e) => handleHandlePointerDown("sw", e)}
            className="absolute -bottom-1.5 -left-1.5 w-3.5 h-3.5 bg-white border border-surface-900 rounded-sm cursor-nesw-resize shadow-md before:absolute before:-inset-3.5 before:content-['']"
            title="Resize bottom-left"
          />

          {/* 4 Side Midpoint Handles (hidden only on tiny <40px selections so corners stay reachable) */}
          {showHorizontalEdges && (
            <>
              <div
                onPointerDown={(e) => handleHandlePointerDown("n", e)}
                className="absolute -top-1 left-1/2 -translate-x-1/2 w-5 h-2.5 bg-white border border-surface-900 rounded-sm cursor-ns-resize shadow-md before:absolute before:-inset-3 before:content-['']"
                title="Resize top"
              />
              <div
                onPointerDown={(e) => handleHandlePointerDown("s", e)}
                className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-5 h-2.5 bg-white border border-surface-900 rounded-sm cursor-ns-resize shadow-md before:absolute before:-inset-3 before:content-['']"
                title="Resize bottom"
              />
            </>
          )}
          {showVerticalEdges && (
            <>
              <div
                onPointerDown={(e) => handleHandlePointerDown("w", e)}
                className="absolute top-1/2 -left-1 -translate-y-1/2 w-2.5 h-5 bg-white border border-surface-900 rounded-sm cursor-ew-resize shadow-md before:absolute before:-inset-3 before:content-['']"
                title="Resize left"
              />
              <div
                onPointerDown={(e) => handleHandlePointerDown("e", e)}
                className="absolute top-1/2 -right-1 -translate-y-1/2 w-2.5 h-5 bg-white border border-surface-900 rounded-sm cursor-ew-resize shadow-md before:absolute before:-inset-3 before:content-['']"
                title="Resize right"
              />
            </>
          )}
        </div>
      </div>

      {/* Live Source-Coordinate Readout Bar */}
      <div className="bg-surface-50 dark:bg-surface-950/60 border-t border-surface-200 dark:border-surface-800 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="text-surface-600 dark:text-surface-400">
            Original:{" "}
            <strong className="font-mono text-surface-900 dark:text-surface-100">
              {naturalWidth} × {naturalHeight} px
            </strong>
          </span>
          <span className="text-surface-600 dark:text-surface-400">
            Selected area:{" "}
            <strong className="font-mono text-brand-700 dark:text-brand-300">
              {draftCrop.width} × {draftCrop.height} px
            </strong>
          </span>
        </div>

        <span className="text-surface-600 dark:text-surface-400">
          Aspect ratio:{" "}
          <strong className="font-mono text-surface-900 dark:text-surface-100">
            {currentAspectRatio.toFixed(2)} : 1
          </strong>
        </span>
      </div>
    </div>
  );
};
