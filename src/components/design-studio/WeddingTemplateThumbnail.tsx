"use client";
/* eslint-disable @next/next/no-img-element */

import React, { useEffect, useMemo, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import type {
  DesignOrientation,
  DesignTemplateDefinition,
  PhysicalDimensions,
} from "@/types/design-studio";
import {
  calculateResponsiveFitScale,
  getPageDimensionsPt,
} from "@/lib/design-studio/coordinate-converter";
import {
  WEDDING_THUMBNAIL_REVISION,
  buildWeddingThumbnailCacheKey,
  weddingThumbnailCache,
} from "@/lib/design-studio/wedding-gallery-helpers";

export interface WeddingTemplateThumbnailProps {
  template: DesignTemplateDefinition;
  dimensions: PhysicalDimensions;
  orientation: DesignOrientation;
  pageCount: 1 | 2;
}

const DEFAULT_CONTAINER_WIDTH = 260;

export const WeddingTemplateThumbnail: React.FC<WeddingTemplateThumbnailProps> = ({
  template,
  dimensions,
  orientation,
  pageCount,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState<boolean>(false);
  const [containerWidth, setContainerWidth] = useState<number>(DEFAULT_CONTAINER_WIDTH);
  const [retryNonce, setRetryNonce] = useState<number>(0);
  const [hasError, setHasError] = useState<boolean>(false);

  const cacheKey = useMemo(
    () =>
      buildWeddingThumbnailCacheKey({
        templateId: template.id,
        revision: WEDDING_THUMBNAIL_REVISION,
        dimensions,
        orientation,
        pageCount,
      }),
    [template.id, dimensions, orientation, pageCount]
  );

  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(
    () => weddingThumbnailCache.get(cacheKey) || null
  );

  // Measure actual available card width so thumbnails fill the card cleanly on every viewport
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateWidth = () => {
      const nextW = Math.floor(el.getBoundingClientRect().width);
      if (nextW > 40) {
        setContainerWidth((prev) => (Math.abs(prev - nextW) > 2 ? nextW : prev));
      }
    };

    updateWidth();

    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => updateWidth());
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Compute aspect-ratio-preserving preview box & stable container height
  const { boxSize, slotHeight } = useMemo(() => {
    const { widthPt, heightPt } = getPageDimensionsPt(dimensions, orientation);
    const safeW = Math.max(160, containerWidth);
    const isPortrait = heightPt > widthPt * 1.05;
    const isSquare = Math.abs(widthPt - heightPt) <= Math.min(widthPt, heightPt) * 0.05;

    const targetSlotH = isPortrait
      ? Math.max(220, Math.min(300, Math.round(safeW * 1.15)))
      : isSquare
        ? Math.max(200, Math.min(265, Math.round(safeW * 0.96)))
        : Math.max(165, Math.min(230, Math.round(safeW * 0.78)));

    const scale = calculateResponsiveFitScale(widthPt, heightPt, safeW, targetSlotH, 4);
    return {
      boxSize: {
        width: Math.max(24, Math.round(widthPt * scale)),
        height: Math.max(24, Math.round(heightPt * scale)),
      },
      slotHeight: targetSlotH,
    };
  }, [dimensions, orientation, containerWidth]);

  // Lazy-observe card visibility
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    if (typeof IntersectionObserver === "undefined") {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Load or render thumbnail when visible (or immediately if cached)
  useEffect(() => {
    const cached = weddingThumbnailCache.get(cacheKey);
    if (cached) {
      setThumbnailUrl(cached);
      setHasError(false);
      return;
    }

    if (!isVisible) return;

    let active = true;
    setThumbnailUrl(null);
    setHasError(false);

    void weddingThumbnailCache
      .getOrRender(cacheKey, template, {
        dimensions,
        orientation,
        pageCount,
      })
      .then((url) => {
        if (!active) return;
        if (url) {
          setThumbnailUrl(url);
          setHasError(false);
        } else {
          setHasError(true);
        }
      });

    return () => {
      active = false;
    };
  }, [cacheKey, isVisible, template, dimensions, orientation, pageCount, retryNonce]);

  return (
    <div
      ref={containerRef}
      className="flex items-center justify-center w-full"
      style={{ height: `${slotHeight}px` }}
      data-testid={`wedding-thumbnail-${template.id}`}
    >
      <div
        className="relative rounded-sm shadow-sm border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-800 overflow-hidden flex items-center justify-center"
        style={{ width: `${boxSize.width}px`, height: `${boxSize.height}px` }}
      >
        {thumbnailUrl ? (
          <img
            src={thumbnailUrl}
            alt={`${template.title} wedding invitation preview`}
            className="w-full h-full object-contain select-none"
            draggable={false}
          />
        ) : hasError ? (
          <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 p-2 text-center bg-surface-100 dark:bg-surface-800">
            <span className="text-[11px] font-medium text-surface-600 dark:text-surface-300 line-clamp-2">
              {template.title}
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setRetryNonce((n) => n + 1);
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded text-[10px] font-semibold bg-surface-200 dark:bg-surface-700 text-surface-700 dark:text-surface-200 hover:bg-surface-300 dark:hover:bg-surface-600"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Retry</span>
            </button>
          </div>
        ) : (
          <div
            className="w-full h-full animate-pulse bg-surface-200/80 dark:bg-surface-800 flex items-center justify-center"
            aria-label={`Loading ${template.title} preview`}
          >
            <span className="text-[11px] font-medium text-surface-400 dark:text-surface-500 px-2 text-center truncate">
              {template.title}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
