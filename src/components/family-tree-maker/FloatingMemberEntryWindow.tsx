"use client";

import React, { useEffect, useRef, useState } from "react";
import { GripHorizontal, X } from "lucide-react";

interface FloatingMemberEntryWindowProps {
  isOpen: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

const DEFAULT_WIDTH_PX = 500;
const MIN_VISIBLE_HEADER_PX = 56;

function clampPosition(x: number, y: number, panelWidth: number) {
  if (typeof window === "undefined") return { x, y };
  const maxX = Math.max(8, window.innerWidth - Math.min(panelWidth, window.innerWidth - 16) - 8);
  const maxY = Math.max(8, window.innerHeight - MIN_VISIBLE_HEADER_PX);
  return {
    x: Math.max(8, Math.min(x, maxX)),
    y: Math.max(8, Math.min(y, maxY)),
  };
}

export const FloatingMemberEntryWindow: React.FC<
  FloatingMemberEntryWindowProps
> = ({ isOpen, title, onClose, children }) => {
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.innerWidth >= 1024 : true
  );
  const [position, setPosition] = useState<{ x: number; y: number }>(() =>
    clampPosition(24, 112, DEFAULT_WIDTH_PX)
  );
  const panelRef = useRef<HTMLDivElement>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleResize = () => {
      setIsDesktop(window.innerWidth >= 1024);
      setPosition((prev) =>
        clampPosition(
          prev.x,
          prev.y,
          panelRef.current?.offsetWidth ?? DEFAULT_WIDTH_PX
        )
      );
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    if (!isOpen || typeof document === "undefined") return;
    previouslyFocusedRef.current = document.activeElement as HTMLElement | null;
    return () => {
      const prev = previouslyFocusedRef.current;
      if (prev && typeof prev.focus === "function" && document.contains(prev)) {
        prev.focus();
      }
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || typeof window === "undefined") return;
    const handlePointerMove = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;
      const dx = e.clientX - d.startX;
      const dy = e.clientY - d.startY;
      const width = panelRef.current?.offsetWidth ?? DEFAULT_WIDTH_PX;
      setPosition(clampPosition(d.origX + dx, d.origY + dy, width));
    };
    const handlePointerUp = () => {
      dragRef.current = null;
    };
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  // Mobile / Tablet: retain responsive centered modal
  if (!isDesktop) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.stopPropagation();
            onClose();
          }
        }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4"
      >
        <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl shadow-2xl">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close member form"
            className="absolute right-4 top-4 z-10 p-1.5 rounded-lg text-surface-400 hover:text-surface-700 dark:hover:text-surface-200 bg-white/80 dark:bg-surface-900/80"
          >
            <X className="w-4 h-4" />
          </button>
          {children}
        </div>
      </div>
    );
  }

  // Desktop: movable, non-blocking floating window
  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-modal="false"
      aria-label={title}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          onClose();
        }
      }}
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
        width: `${DEFAULT_WIDTH_PX}px`,
      }}
      className="fixed z-40 flex flex-col max-h-[calc(100dvh-2rem)] rounded-2xl border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 shadow-2xl overflow-hidden"
    >
      {/* Draggable Header Handle */}
      <div
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest("button")) return;
          e.preventDefault();
          dragRef.current = {
            startX: e.clientX,
            startY: e.clientY,
            origX: position.x,
            origY: position.y,
          };
        }}
        style={{ cursor: "move", touchAction: "none" }}
        className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-surface-200 dark:border-surface-800 bg-surface-100/90 dark:bg-surface-950/90 select-none shrink-0"
      >
        <div className="flex items-center gap-2 min-w-0">
          <GripHorizontal className="w-4 h-4 text-surface-400 shrink-0" />
          <span className="text-xs font-bold text-surface-800 dark:text-surface-100 truncate">
            {title}
          </span>
        </div>
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={onClose}
          aria-label="Close member form"
          className="p-1 rounded-lg text-surface-500 hover:text-surface-800 dark:hover:text-surface-100 hover:bg-surface-200/70 dark:hover:bg-surface-800 shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Form Body */}
      <div className="flex-1 min-h-0 overflow-y-auto">{children}</div>
    </div>
  );
};
