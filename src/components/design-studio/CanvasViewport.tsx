"use client";

import React, { useRef, useState, useEffect, useCallback } from "react";
import dynamic from "next/dynamic";
import type { CanvasStageProps } from "./CanvasStage";
import type { ElementTransform } from "@/types/design-studio";

/**
 * Loading fallback skeleton rendered while Konva chunks hydrate in the browser.
 */
const CanvasStageSkeleton: React.FC<{ widthPx?: number; heightPx?: number }> = ({
  widthPx = 400,
  heightPx = 250,
}) => {
  return (
    <div
      className="flex flex-col items-center justify-center rounded-lg border border-dashed border-surface-300 dark:border-surface-700 bg-surface-50 dark:bg-surface-900/50 animate-pulse text-surface-400"
      style={{
        width: widthPx,
        height: heightPx,
        maxWidth: "100%",
      }}
      aria-busy="true"
      aria-label="Loading interactive canvas editor"
    >
      <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mb-3" />
      <span className="text-xs font-medium">Initializing Design Studio Canvas...</span>
    </div>
  );
};

/**
 * Dynamically imported CanvasStage with server-side rendering disabled.
 * Protects Next.js SSR pipelines from accessing window/document/HTMLCanvasElement.
 */
const DynamicCanvasStage = dynamic<CanvasStageProps>(
  () => import("./CanvasStage").then((mod) => mod.CanvasStage),
  {
    ssr: false,
    loading: () => <CanvasStageSkeleton />,
  }
);

export interface CanvasViewportProps extends Omit<CanvasStageProps, "containerWidth" | "containerHeight"> {
  containerClassName?: string;
  /** Explicit container width override in CSS pixels */
  containerWidth?: number;
  /** Explicit container height override in CSS pixels */
  containerHeight?: number;
  /** Whether CanvasStage should auto-fit to container bounds (default true; false when parent manages zoom) */
  fitToContainer?: boolean;
  /** Callback fired when measured viewport dimensions change */
  onViewportResize?: (bounds: { width: number; height: number }) => void;
  /** Selection callback pass-through */
  onSelectElement?: (elementId: string | null) => void;
  /** Selected element ID pass-through */
  selectedElementId?: string | null;
  /** Transform updates pass-through */
  onUpdateElementTransform?: (elementId: string, transform: Partial<ElementTransform>) => void;
  /** Text content update pass-through */
  onUpdateElementText?: (elementId: string, newText: string) => void;
}

/**
 * Next.js SSR-Safe Canvas Viewport wrapper.
 * Automatically measures available container bounds to enable responsive fitting.
 */
export const CanvasViewport: React.FC<CanvasViewportProps> = ({
  containerClassName,
  containerWidth: explicitWidth,
  containerHeight: explicitHeight,
  fitToContainer = true,
  onViewportResize,
  ...stageProps
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [measuredBounds, setMeasuredBounds] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });
  const onViewportResizeRef = useRef(onViewportResize);
  onViewportResizeRef.current = onViewportResize;

  const updateDimensions = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const nextWidth = el.clientWidth;
    const nextHeight = el.clientHeight;
    setMeasuredBounds((prev) => {
      if (Math.abs(prev.width - nextWidth) <= 1 && Math.abs(prev.height - nextHeight) <= 1) {
        return prev;
      }
      return { width: nextWidth, height: nextHeight };
    });
  }, []);

  useEffect(() => {
    if (measuredBounds.width > 0 && measuredBounds.height > 0) {
      onViewportResizeRef.current?.(measuredBounds);
    }
  }, [measuredBounds]);

  useEffect(() => {
    if (!containerRef.current) return;

    updateDimensions();

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        updateDimensions();
      });
      resizeObserver.observe(containerRef.current);
    } else {
      window.addEventListener("resize", updateDimensions);
    }

    return () => {
      if (resizeObserver) {
        resizeObserver.disconnect();
      } else {
        window.removeEventListener("resize", updateDimensions);
      }
    };
  }, [updateDimensions]);

  const activeWidth = explicitWidth || measuredBounds.width;
  const activeHeight = explicitHeight || measuredBounds.height;
  const isMeasured = activeWidth > 0 && activeHeight > 0;

  return (
    <div
      ref={containerRef}
      className={`w-full h-full min-h-[300px] flex p-4 sm:p-6 overflow-auto ${
        containerClassName || ""
      }`}
    >
      <div className="m-auto flex-shrink-0">
        {isMeasured ? (
          <DynamicCanvasStage
            {...stageProps}
            containerWidth={fitToContainer ? activeWidth : undefined}
            containerHeight={fitToContainer ? activeHeight : undefined}
          />
        ) : (
          <CanvasStageSkeleton />
        )}
      </div>
    </div>
  );
};

export default CanvasViewport;
