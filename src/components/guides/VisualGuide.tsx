"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Maximize2, RotateCcw, X, ZoomIn, ZoomOut } from "lucide-react";

export interface VisualGuideProps {
  src: string;
  width: number;
  height: number;
  alt: string;
  heading: string;
  description?: string;
  caption?: string;
  enableFullscreen?: boolean;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 3.5;
const ZOOM_STEP = 0.5;

export const VisualGuide: React.FC<VisualGuideProps> = ({
  src,
  width,
  height,
  alt,
  heading,
  description,
  caption,
  enableFullscreen = true,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartZoomRef = useRef<number>(1);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  const clampZoom = (value: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value));

  const resetView = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const closeModal = useCallback(() => {
    setIsOpen(false);
    resetView();
    setTimeout(() => {
      triggerRef.current?.focus();
    }, 0);
  }, [resetView]);

  const handleZoomIn = useCallback(() => {
    setZoom((prev) => clampZoom(Number((prev + ZOOM_STEP).toFixed(2))));
  }, []);

  const handleZoomOut = useCallback(() => {
    setZoom((prev) => {
      const next = clampZoom(Number((prev - ZOOM_STEP).toFixed(2)));
      if (next === 1) {
        setPan({ x: 0, y: 0 });
      }
      return next;
    });
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    closeButtonRef.current?.focus();

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeModal();
      } else if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        handleZoomIn();
      } else if (e.key === "-") {
        e.preventDefault();
        handleZoomOut();
      } else if (e.key === "0") {
        e.preventDefault();
        resetView();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, closeModal, handleZoomIn, handleZoomOut, resetView]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (zoom <= 1) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setPan({
      x: dragStartRef.current.panX + dx,
      y: dragStartRef.current.panY + dy,
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDragging) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture was already released
      }
    }
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const getTouchDistance = (touches: React.TouchList) => {
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.hypot(dx, dy);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      pinchStartDistRef.current = getTouchDistance(e.touches);
      pinchStartZoomRef.current = zoom;
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && pinchStartDistRef.current) {
      const currentDist = getTouchDistance(e.touches);
      const scale = currentDist / pinchStartDistRef.current;
      const nextZoom = clampZoom(Number((pinchStartZoomRef.current * scale).toFixed(2)));
      setZoom(nextZoom);
      if (nextZoom === 1) {
        setPan({ x: 0, y: 0 });
      }
    }
  };

  const handleTouchEnd = () => {
    pinchStartDistRef.current = null;
  };

  return (
    <section
      id="visual-step-by-step-guide"
      aria-label={heading}
      className="bg-white dark:bg-surface-900 border border-surface-200/90 dark:border-surface-800 rounded-2xl p-5 sm:p-7 shadow-xs space-y-4"
    >
      <div className="space-y-1.5">
        <h2 className="text-xl sm:text-2xl font-bold text-surface-900 dark:text-surface-100 tracking-tight">
          {heading}
        </h2>
        {description && (
          <p className="text-xs sm:text-sm text-surface-600 dark:text-surface-400 leading-relaxed">
            {description}
          </p>
        )}
      </div>

      <figure className="space-y-2.5">
        {enableFullscreen ? (
          <button
            ref={triggerRef}
            type="button"
            onClick={() => setIsOpen(true)}
            aria-label={`${heading} — Click to open full-screen zoomable view`}
            className="group relative block w-full overflow-hidden rounded-xl border border-surface-200/90 dark:border-surface-700/80 bg-surface-50 dark:bg-surface-950 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 transition-colors cursor-zoom-in"
          >
            <Image
              src={src}
              width={width}
              height={height}
              alt={alt}
              priority
              sizes="(max-width: 768px) 100vw, 896px"
              className="w-full h-auto object-contain block"
            />
            <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-900/80 dark:bg-surface-950/85 text-white text-xs font-semibold shadow-sm backdrop-blur-xs opacity-90 group-hover:opacity-100 transition-opacity">
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Zoom</span>
            </span>
          </button>
        ) : (
          <div className="overflow-hidden rounded-xl border border-surface-200/90 dark:border-surface-700/80 bg-surface-50 dark:bg-surface-950">
            <Image
              src={src}
              width={width}
              height={height}
              alt={alt}
              priority
              sizes="(max-width: 768px) 100vw, 896px"
              className="w-full h-auto object-contain block"
            />
          </div>
        )}

        <figcaption className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-xs text-surface-500 dark:text-surface-400">
          {enableFullscreen && (
            <span className="font-medium text-brand-700 dark:text-brand-300">
              Tap or click the image to zoom and view detailed instructions.
            </span>
          )}
          {caption && <span>{caption}</span>}
        </figcaption>
      </figure>

      {enableFullscreen && isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Full-screen view: ${heading}`}
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-xs flex flex-col"
        >
          {/* Top Toolbar */}
          <div className="flex items-center justify-between gap-3 px-4 py-3 bg-surface-950/90 border-b border-white/10 text-white">
            <p className="text-xs sm:text-sm font-semibold truncate">{heading}</p>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={handleZoomOut}
                disabled={zoom <= MIN_ZOOM}
                aria-label="Zoom out"
                title="Zoom out (-)"
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <ZoomOut className="w-4 h-4" />
              </button>

              <span className="text-xs font-mono min-w-[3.25rem] text-center">
                {Math.round(zoom * 100)}%
              </span>

              <button
                type="button"
                onClick={handleZoomIn}
                disabled={zoom >= MAX_ZOOM}
                aria-label="Zoom in"
                title="Zoom in (+)"
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <ZoomIn className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={resetView}
                aria-label="Reset zoom"
                title="Reset zoom (0)"
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Reset</span>
              </button>

              <button
                ref={closeButtonRef}
                type="button"
                onClick={closeModal}
                aria-label="Close full-screen viewer"
                title="Close (Esc)"
                className="p-2 rounded-lg bg-white/15 hover:bg-rose-600 text-white transition-colors ml-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Interactive Pan & Zoom Viewport */}
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onClick={(e) => {
              if (e.target === e.currentTarget && zoom === 1) {
                closeModal();
              }
            }}
            className={`flex-1 overflow-hidden flex items-center justify-center p-3 sm:p-6 select-none touch-none ${
              zoom > 1 ? (isDragging ? "cursor-grabbing" : "cursor-grab") : "cursor-default"
            }`}
          >
            <div
              style={{
                transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                transition: isDragging ? "none" : "transform 150ms ease-out",
              }}
              className="max-w-full max-h-full flex items-center justify-center"
            >
              <Image
                src={src}
                width={width}
                height={height}
                alt={alt}
                className="max-w-full max-h-[calc(100vh-7rem)] w-auto h-auto object-contain rounded-lg shadow-2xl pointer-events-none"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
