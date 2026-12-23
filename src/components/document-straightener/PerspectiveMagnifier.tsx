"use client";

import React, { useRef, useEffect } from "react";
import type { Point2D, CornerHandleKey, EdgeHandleKey } from "@/types/document-straightener";
import { rotatePoint } from "@/lib/document/perspective-engine";

export interface PerspectiveMagnifierProps {
  imageElement: HTMLImageElement | null;
  targetPoint: Point2D | null; // In source native image coordinates (post-rotation)
  displayPoint: Point2D | null; // In viewport display coordinates
  activeCorner: CornerHandleKey | null;
  activeEdge?: EdgeHandleKey | null;
  rotation?: number; // 0, 90, 180, 270
  isVisible: boolean;
  zoom?: number; // Visual zoom relative to displayed image when displayScale is provided (e.g. 1.75)
  displayScale?: number; // Rendered CSS px / native px scale from crop editor layout
  size?: number; // Diameter in CSS pixels (e.g. 120 mobile, 152 desktop)
  containerWidth?: number;
  containerHeight?: number;
}

export const PerspectiveMagnifier: React.FC<PerspectiveMagnifierProps> = ({
  imageElement,
  targetPoint,
  displayPoint,
  activeCorner,
  activeEdge = null,
  rotation = 0,
  isVisible,
  zoom = 3.0,
  displayScale,
  size = 128,
  containerWidth = 800,
  containerHeight = 600,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafIdRef = useRef<number | null>(null);

  // Smart positioning: keep magnifier away from the active handle and within container bounds
  const isTargetInTopLeft =
    displayPoint &&
    displayPoint.x < containerWidth * 0.5 &&
    displayPoint.y < Math.max(containerHeight * 0.45, size + 48);

  const positionClasses = isTargetInTopLeft
    ? "top-3 right-3 sm:top-4 sm:right-4"
    : "top-3 left-3 sm:top-4 sm:left-4";

  useEffect(() => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }

    if (!isVisible || !imageElement || !targetPoint || !canvasRef.current) return;

    rafIdRef.current = requestAnimationFrame(() => {
      rafIdRef.current = null;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const rawDpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
      const dpr = Math.min(Math.max(rawDpr, 1), 2.5);
      const backingSize = Math.round(size * dpr);

      if (canvas.width !== backingSize || canvas.height !== backingSize) {
        canvas.width = backingSize;
        canvas.height = backingSize;
      }

      // Normalize transform so scale never accumulates between frames
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);

      ctx.save();

      // 1. Circular clipping mask
      const radius = size / 2;
      ctx.beginPath();
      ctx.arc(radius, radius, radius - 0.5, 0, Math.PI * 2);
      ctx.clip();

      // 2. High-resolution source slice (map rotated targetPoint back to unrotated imageElement)
      const normRot = ((rotation % 360) + 360) % 360;
      const natW = imageElement.naturalWidth || imageElement.width;
      const natH = imageElement.naturalHeight || imageElement.height;
      const is90or270 = normRot === 90 || normRot === 270;
      const rotW = is90or270 ? natH : natW;
      const rotH = is90or270 ? natW : natH;
      const samplePt =
        normRot === 0
          ? targetPoint
          : rotatePoint(targetPoint, (360 - normRot) % 360, rotW, rotH);

      // Compute source region relative to displayed image scale when provided
      const effectiveScale =
        displayScale && displayScale > 0 ? displayScale * zoom : zoom;
      const srcRadius = radius / effectiveScale;
      const sx = samplePt.x - srcRadius;
      const sy = samplePt.y - srcRadius;
      const sWidth = srcRadius * 2;
      const sHeight = srcRadius * 2;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      // Neutral background for out-of-bounds areas near image corners/edges
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(0, 0, size, size);

      // Clamp source rectangle strictly within [0, natW] x [0, natH] to prevent edge pixel stretching
      const clampedSx = Math.max(0, sx);
      const clampedSy = Math.max(0, sy);
      const clampedEx = Math.min(natW, sx + sWidth);
      const clampedEy = Math.min(natH, sy + sHeight);
      const clampedSw = clampedEx - clampedSx;
      const clampedSh = clampedEy - clampedSy;

      if (clampedSw > 0 && clampedSh > 0 && sWidth > 0 && sHeight > 0) {
        const scaleToDest = size / sWidth;
        const dx = (clampedSx - sx) * scaleToDest;
        const dy = (clampedSy - sy) * scaleToDest;
        const dw = clampedSw * scaleToDest;
        const dh = clampedSh * scaleToDest;

        ctx.save();
        if (normRot !== 0) {
          ctx.translate(radius, radius);
          ctx.rotate((normRot * Math.PI) / 180);
          ctx.translate(-radius, -radius);
        }
        ctx.drawImage(
          imageElement,
          clampedSx,
          clampedSy,
          clampedSw,
          clampedSh,
          dx,
          dy,
          dw,
          dh
        );
        ctx.restore();
      }

      // 3. Full-span thin crosshair intersecting at exact (radius, radius)
      const center = radius;

      // Subtle light halo for contrast on dark regions
      ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
      ctx.lineWidth = 2.25;
      ctx.beginPath();
      ctx.moveTo(0, center);
      ctx.lineTo(size, center);
      ctx.moveTo(center, 0);
      ctx.lineTo(center, size);
      ctx.stroke();

      // Crisp brand blue crosshair lines
      ctx.strokeStyle = "#2563eb";
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(0, center);
      ctx.lineTo(size, center);
      ctx.moveTo(center, 0);
      ctx.lineTo(center, size);
      ctx.stroke();

      // Small center intersection dot
      ctx.fillStyle = "#2563eb";
      ctx.beginPath();
      ctx.arc(center, center, 1.75, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    });

    return () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, [isVisible, imageElement, targetPoint, rotation, zoom, displayScale, size]);

  if (!isVisible || !targetPoint) return null;

  const cornerLabels: Record<CornerHandleKey, string> = {
    topLeft: "Top-Left",
    topRight: "Top-Right",
    bottomRight: "Bottom-Right",
    bottomLeft: "Bottom-Left",
  };

  const edgeLabels: Record<EdgeHandleKey, string> = {
    top: "Top Edge",
    right: "Right Edge",
    bottom: "Bottom Edge",
    left: "Left Edge",
  };

  const cornerName = activeCorner
    ? cornerLabels[activeCorner]
    : activeEdge
      ? edgeLabels[activeEdge]
      : "Corner";

  return (
    <div
      className={`absolute z-30 pointer-events-none transition-all duration-150 ease-out ${positionClasses}`}
      style={{
        width: size,
        height: size,
      }}
      aria-hidden="true"
    >
      <div className="relative w-full h-full rounded-full ring-4 ring-blue-600/90 shadow-2xl overflow-hidden bg-slate-900 border-2 border-white">
        <canvas
          ref={canvasRef}
          style={{ width: size, height: size }}
          className="w-full h-full block"
        />

        {/* Small corner name pill badge */}
        <div className="absolute bottom-1 inset-x-0 flex justify-center">
          <span className="px-2 py-0.5 rounded-full bg-slate-900/80 text-[10px] font-semibold text-white tracking-wide shadow-sm backdrop-blur-xs">
            {cornerName}
          </span>
        </div>
      </div>
    </div>
  );
};
