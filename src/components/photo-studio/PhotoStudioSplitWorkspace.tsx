"use client";

import React, { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils/cn";

export interface PhotoStudioSplitWorkspaceProps {
  /** Settings panel content (independently scrollable on desktop) */
  settingsPanel: React.ReactNode;
  /** Preview panel content (sticky on desktop) */
  previewPanel: React.ReactNode;
  /** Side where the settings panel appears on desktop */
  settingsPosition: "left" | "right";
  /** Optional identifier for semantic clarity */
  workspaceId?: string;
  className?: string;
}

const DEFAULT_STICKY_TOP_PX = 80; // 64px sticky site header + 16px breathing room
const BOTTOM_VIEWPORT_GUTTER_PX = 20;
const MIN_PANE_HEIGHT_PX = 360;

/**
 * Shared responsive two-column workspace for Photo Studio (Step 1 & Step 2).
 *
 * - On desktop / sufficiently tall landscape tablets (>=1024px wide and >=620px tall),
 *   calculates available pane height from the actual header height and viewport height,
 *   keeping the live preview sticky and settings independently scrollable.
 * - On mobile and narrower tablets, falls back to normal single-column page scrolling
 *   with no sticky or nested scroll traps.
 */
export const PhotoStudioSplitWorkspace: React.FC<PhotoStudioSplitWorkspaceProps> = ({
  settingsPanel,
  previewPanel,
  settingsPosition,
  workspaceId,
  className,
}) => {
  const workspaceRef = useRef<HTMLDivElement>(null);
  const [layoutMetrics, setLayoutMetrics] = useState<{
    stickyTop: number;
    paneHeight: number | null;
  }>({
    stickyTop: DEFAULT_STICKY_TOP_PX,
    paneHeight: null,
  });

  useEffect(() => {
    if (typeof window === "undefined") return;

    const updateMetrics = () => {
      const headerEl = document.querySelector("header");
      const headerHeight = headerEl
        ? Math.round(headerEl.getBoundingClientRect().height)
        : 64;
      const stickyTop = Math.max(16, headerHeight + 16);
      const viewportHeight = Math.round(
        window.visualViewport?.height ?? window.innerHeight
      );

      // Available height once the workspace reaches its sticky top offset beneath the header
      const paneHeight = Math.max(
        MIN_PANE_HEIGHT_PX,
        viewportHeight - stickyTop - BOTTOM_VIEWPORT_GUTTER_PX
      );

      setLayoutMetrics((prev) =>
        prev.stickyTop === stickyTop && prev.paneHeight === paneHeight
          ? prev
          : { stickyTop, paneHeight }
      );
    };

    updateMetrics();

    window.addEventListener("resize", updateMetrics, { passive: true });
    window.visualViewport?.addEventListener("resize", updateMetrics, {
      passive: true,
    });

    const headerEl = document.querySelector("header");
    let headerObserver: ResizeObserver | null = null;
    if (headerEl && typeof ResizeObserver !== "undefined") {
      headerObserver = new ResizeObserver(updateMetrics);
      headerObserver.observe(headerEl);
    }

    return () => {
      window.removeEventListener("resize", updateMetrics);
      window.visualViewport?.removeEventListener("resize", updateMetrics);
      headerObserver?.disconnect();
    };
  }, []);

  const cssVars = {
    "--studio-sticky-top": `${layoutMetrics.stickyTop}px`,
    "--studio-pane-height":
      layoutMetrics.paneHeight !== null
        ? `${layoutMetrics.paneHeight}px`
        : `calc(100dvh - ${layoutMetrics.stickyTop + BOTTOM_VIEWPORT_GUTTER_PX}px)`,
  } as React.CSSProperties;

  const settingsColumn = (
    <div
      data-studio-pane="settings"
      className="lg:col-span-6 xl:col-span-5 min-w-0 studio-scroll-pane space-y-6"
    >
      {settingsPanel}
    </div>
  );

  const previewColumn = (
    <div
      data-studio-pane="preview"
      className="lg:col-span-6 xl:col-span-7 min-w-0 studio-scroll-pane space-y-6"
    >
      {previewPanel}
    </div>
  );

  return (
    <div
      ref={workspaceRef}
      data-studio-workspace={workspaceId}
      style={cssVars}
      className={cn(
        "grid grid-cols-1 lg:grid-cols-12 gap-6 xl:gap-8 items-start",
        className
      )}
    >
      {settingsPosition === "left" ? (
        <>
          {settingsColumn}
          {previewColumn}
        </>
      ) : (
        <>
          {previewColumn}
          {settingsColumn}
        </>
      )}
    </div>
  );
};
