"use client";

import React, { useEffect, useState, useMemo } from "react";
import { Image as KonvaImage, Rect, Text, Group, Shape as KonvaShape } from "react-konva";
import type { ImageDesignElement, DesignAsset, ElementTransform } from "@/types/design-studio";
import {
  buildImageMaskPath2D,
  calculateMaskedImageDrawRect,
  resolveClampedCornerRadius,
  resolveEffectiveImageShape,
} from "@/lib/design-studio/image-mask";

export interface ImageElementRendererProps {
  element: ImageDesignElement;
  asset?: DesignAsset;
  scaleFactor?: number;
  isSelected?: boolean;
  isCropEditing?: boolean;
  onSelect?: (id: string) => void;
  onDragEnd?: (id: string, x: number, y: number) => void;
  onTransformEnd?: (id: string, transform: ElementTransform) => void;
  onUpdateCropOffset?: (id: string, offsetX: number, offsetY: number) => void;
}

// In-memory cache for decoded HTMLImageElement instances to avoid reloading across page toggles
const HTML_IMAGE_CACHE = new Map<string, HTMLImageElement>();

/**
 * Placeholder frame rendered when an asset is missing, loading, or corrupt.
 */
const PlaceholderFrame: React.FC<{
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  scaleX: number;
  scaleY: number;
  opacity: number;
  borderRadius?: number;
  roleHint?: string;
  isError?: boolean;
  onClick?: () => void;
}> = ({
  x,
  y,
  width,
  height,
  rotation,
  scaleX,
  scaleY,
  opacity,
  borderRadius = 4,
  roleHint = "Image",
  isError = false,
  onClick,
}) => {
  const label = isError ? "Asset Unavailable" : `[ ${roleHint} ]`;
  const fontSize = Math.max(9, Math.min(14, Math.round(width * 0.08)));

  return (
    <Group
      x={x}
      y={y}
      rotation={rotation}
      scaleX={scaleX}
      scaleY={scaleY}
      opacity={opacity}
      onClick={onClick}
      onTap={onClick}
    >
      {/* Dashed placeholder container */}
      <Rect
        x={0}
        y={0}
        width={width}
        height={height}
        fill={isError ? "#fef2f2" : "#f8fafc"}
        stroke={isError ? "#f87171" : "#94a3b8"}
        strokeWidth={1}
        dash={[4, 4]}
        cornerRadius={borderRadius}
      />
      {/* Center label */}
      <Text
        x={4}
        y={(height - fontSize * 1.3) / 2}
        width={Math.max(10, width - 8)}
        text={label}
        fontSize={fontSize}
        fontFamily="sans-serif"
        fill={isError ? "#dc2626" : "#64748b"}
        align="center"
        verticalAlign="middle"
      />
    </Group>
  );
};

/**
 * Modular Konva Image Element Renderer.
 * Resolves assets via Document Asset Registry with aspect-ratio fitting and graceful fallbacks.
 */
export const ImageElementRenderer: React.FC<ImageElementRendererProps> = React.memo(
  ({
    element,
    asset,
    scaleFactor = 1.0,
    isSelected = false,
    isCropEditing = false,
    onSelect,
    onDragEnd,
    onTransformEnd,
    onUpdateCropOffset,
  }) => {
    const cropDragStartRef = React.useRef<{
      x: number;
      y: number;
      origOffsetX: number;
      origOffsetY: number;
    } | null>(null);
    const [imageObj, setImageObj] = useState<HTMLImageElement | null>(null);
    const [loadFailed, setLoadFailed] = useState<boolean>(false);

    const assetUrl = asset?.url;

    // Load and cache the image element
    useEffect(() => {
      if (!assetUrl) {
        setImageObj(null);
        setLoadFailed(false);
        return;
      }

      const cached = HTML_IMAGE_CACHE.get(assetUrl);
      if (cached && cached.complete && cached.naturalWidth > 0) {
        setImageObj(cached);
        setLoadFailed(false);
        return;
      }

      let isMounted = true;
      const img = new window.Image();
      img.crossOrigin = "anonymous";
      img.src = assetUrl;

      img.onload = () => {
        if (!isMounted) return;
        HTML_IMAGE_CACHE.set(assetUrl, img);
        setImageObj(img);
        setLoadFailed(false);
      };

      img.onerror = () => {
        if (!isMounted) return;
        setImageObj(null);
        setLoadFailed(true);
      };

      return () => {
        isMounted = false;
        img.onload = null;
        img.onerror = null;
      };
    }, [assetUrl]);

    if (!element.visible) {
      return null;
    }

    const x = element.transform.x * scaleFactor;
    const y = element.transform.y * scaleFactor;
    const width = element.transform.width * scaleFactor;
    const height = element.transform.height * scaleFactor;
    const rotation = element.transform.rotation;
    const scaleX = element.transform.scaleX;
    const scaleY = element.transform.scaleY;
    const opacity = element.opacity;
    const borderRadius = (element.borderRadius || 0) * scaleFactor;

    const handleClick = (e: any) => {
      e.cancelBubble = true;
      onSelect?.(element.id);
    };

    const handleDragEnd = (e: any) => {
      e.cancelBubble = true;
      onDragEnd?.(element.id, Number(e.target.x().toFixed(2)), Number(e.target.y().toFixed(2)));
    };

    const handleTransformEnd = (e: any) => {
      e.cancelBubble = true;
      const node = e.target;
      const sX = node.scaleX();
      const sY = node.scaleY();

      const newWidth = Math.max(10, Math.round(node.width() * sX * 100) / 100);
      const newHeight = Math.max(10, Math.round(node.height() * sY * 100) / 100);

      node.scaleX(1);
      node.scaleY(1);
      node.width(newWidth);
      node.height(newHeight);

      onTransformEnd?.(element.id, {
        x: Number(node.x().toFixed(2)),
        y: Number(node.y().toFixed(2)),
        width: newWidth,
        height: newHeight,
        rotation: Math.round(((node.rotation() % 360) + 360) % 360),
        scaleX: 1,
        scaleY: 1,
      });
    };

    const isDraggable = !element.locked && isSelected && !isCropEditing;

    // If no asset is associated or loading failed
    if (!asset || loadFailed || !imageObj) {
      return (
        <Group
          id={element.id}
          name={element.name}
          x={x}
          y={y}
          width={width}
          height={height}
          rotation={rotation}
          scaleX={scaleX}
          scaleY={scaleY}
          draggable={isDraggable}
          onClick={handleClick}
          onTap={handleClick}
          onDragEnd={handleDragEnd}
          onTransformEnd={handleTransformEnd}
        >
          <PlaceholderFrame
            x={0}
            y={0}
            width={width}
            height={height}
            rotation={0}
            scaleX={1}
            scaleY={1}
            opacity={opacity}
            borderRadius={borderRadius}
            roleHint={element.placeholderRole || element.name || "Image"}
            isError={loadFailed || (!asset && Boolean(element.assetId))}
          />
        </Group>
      );
    }

    // Calculate aspect-ratio fitting ("contain", "cover", "fill") + internal zoom & offset
    const fit = element.fit || "contain";
    const naturalW = imageObj.naturalWidth || width;
    const naturalH = imageObj.naturalHeight || height;
    const fitted = calculateMaskedImageDrawRect(
      width,
      height,
      naturalW,
      naturalH,
      fit,
      element.imageZoom,
      element.imageOffsetX,
      element.imageOffsetY
    );

    const effectiveShape = resolveEffectiveImageShape(element);
    const clampedRadius = resolveClampedCornerRadius(width, height, borderRadius);
    const borderWidthPx = Math.max(0, (element.borderWidth || 0) * scaleFactor);
    const borderColor = element.borderColor || "#0f172a";
    const borderOpacity = element.borderOpacity ?? 1;
    const shadow = element.imageShadow?.enabled ? element.imageShadow : undefined;

    return (
      <Group
        id={element.id}
        name={element.name}
        x={x}
        y={y}
        width={width}
        height={height}
        rotation={rotation}
        scaleX={scaleX}
        scaleY={scaleY}
        opacity={opacity}
        draggable={isDraggable}
        onClick={handleClick}
        onTap={handleClick}
        onDragEnd={handleDragEnd}
        onTransformEnd={handleTransformEnd}
        onMouseDown={(e) => {
          if (!isCropEditing) return;
          e.cancelBubble = true;
          const pos = e.target.getStage()?.getPointerPosition();
          if (pos) {
            cropDragStartRef.current = {
              x: pos.x,
              y: pos.y,
              origOffsetX: element.imageOffsetX ?? 0,
              origOffsetY: element.imageOffsetY ?? 0,
            };
          }
        }}
        onMouseMove={(e) => {
          if (!isCropEditing || !cropDragStartRef.current) return;
          const pos = e.target.getStage()?.getPointerPosition();
          if (!pos) return;
          const dx = pos.x - cropDragStartRef.current.x;
          const dy = pos.y - cropDragStartRef.current.y;
          const nextX = Math.max(
            -100,
            Math.min(100, Math.round(cropDragStartRef.current.origOffsetX + (dx / Math.max(20, width)) * 150))
          );
          const nextY = Math.max(
            -100,
            Math.min(100, Math.round(cropDragStartRef.current.origOffsetY + (dy / Math.max(20, height)) * 150))
          );
          onUpdateCropOffset?.(element.id, nextX, nextY);
        }}
        onMouseUp={() => {
          cropDragStartRef.current = null;
        }}
        onMouseLeave={() => {
          cropDragStartRef.current = null;
        }}
      >
        <Group
          clipFunc={(ctx) => {
            buildImageMaskPath2D(
              ctx as unknown as CanvasRenderingContext2D,
              width,
              height,
              effectiveShape,
              clampedRadius
            );
          }}
        >
          <KonvaImage
            image={imageObj}
            x={element.flipX ? fitted.x + fitted.width : fitted.x}
            y={element.flipY ? fitted.y + fitted.height : fitted.y}
            width={fitted.width}
            height={fitted.height}
            scaleX={element.flipX ? -1 : 1}
            scaleY={element.flipY ? -1 : 1}
            crop={element.cropRect}
            shadowEnabled={Boolean(shadow)}
            shadowColor={shadow?.color}
            shadowOpacity={shadow?.opacity ?? 0.35}
            shadowBlur={(shadow?.blur ?? 4) * scaleFactor}
            shadowOffsetX={(shadow?.offsetX ?? 2) * scaleFactor}
            shadowOffsetY={(shadow?.offsetY ?? 2) * scaleFactor}
          />
        </Group>
        {borderWidthPx > 0 && (
          <KonvaShape
            listening={false}
            stroke={borderColor}
            strokeWidth={borderWidthPx}
            opacity={borderOpacity}
            sceneFunc={(ctx, shape) => {
              buildImageMaskPath2D(
                ctx as unknown as CanvasRenderingContext2D,
                width,
                height,
                effectiveShape,
                clampedRadius
              );
              ctx.fillStrokeShape(shape);
            }}
          />
        )}
        {isCropEditing && (
          <Rect
            x={0}
            y={0}
            width={width}
            height={height}
            stroke="#06b6d4"
            strokeWidth={2}
            dash={[6, 4]}
            listening={false}
          />
        )}
      </Group>
    );
  }
);

ImageElementRenderer.displayName = "ImageElementRenderer";
