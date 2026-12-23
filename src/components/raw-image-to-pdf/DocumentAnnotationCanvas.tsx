/* eslint-disable @next/next/no-img-element */
"use client";

import React, { useRef, useState, useEffect, useLayoutEffect, useCallback, useMemo } from "react";
import { Pencil, Trash2, Check, Crop, X, ZoomIn, ZoomOut, Maximize2 } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import type {
  RawDocumentPage,
  AnnotationStroke,
  AnnotationToolType,
  DocumentEnhancementSettings,
  ColorFilterSettings,
  DrawingPoint,
  TextAnnotationElement,
  ImageAnnotationElement,
  ImageAnnotationCrop,
  WatermarkConfig,
} from "@/types/raw-image-to-pdf";
import { resolveEffectivePageWatermark } from "@/types/raw-image-to-pdf";
import {
  TEXT_LINE_HEIGHT_MULTIPLIER,
  getCombinedDocumentFilter,
  renderStrokesToCanvas,
  renderWatermarkToCanvas,
} from "@/lib/raw-image-to-pdf/annotation-engine";
import type { AnnotationTransitionOptions } from "@/lib/raw-image-to-pdf/annotation-history";
import {
  DEFAULT_TEXT_CONTENT,
  computeDraggedTextPosition,
  computeResizedTextWidthBox,
  computeScaledTextBoxFromCorner,
} from "@/lib/raw-image-to-pdf/text-annotation-utils";
import {
  type ImageCornerHandle,
  MIN_IMAGE_CROP_SOURCE_PX,
  computeDraggedImagePosition,
  computeAspectResizedImageBox,
  normalizeImageCrop,
  convertScreenRectToNativeRect,
  extractRegionFromSourceImage,
} from "@/lib/raw-image-to-pdf/image-annotation-utils";
import { releaseCanvasBuffer } from "@/lib/utils/memory";

const MAX_PREVIEW_ANNOTATION_DIMENSION = 1600;

export interface DocumentAnnotationCanvasProps {
  page: RawDocumentPage;
  activeTool: AnnotationToolType;
  eraserSize: number;
  eraserColor: string;
  highlighterSize: number;
  highlighterColor: string;
  highlighterOpacity: number;
  globalEnhancements: DocumentEnhancementSettings;
  globalColorFilter?: ColorFilterSettings;
  globalWatermark?: WatermarkConfig | null;
  onAddStroke: (stroke: AnnotationStroke) => void;
  onToggleApplyGlobalEdits?: (enabled: boolean) => void;
  // Text overlay props
  selectedTextId?: string | null;
  editingTextId?: string | null;
  draftText?: string;
  onSelectText?: (elementId: string | null) => void;
  onStartEditText?: (elementId: string) => void;
  onChangeDraftText?: (text: string) => void;
  onCommitTextEdit?: () => void;
  onUpdateTextElement?: (
    elementId: string,
    updates: Partial<Omit<TextAnnotationElement, "id" | "kind">>,
    options?: AnnotationTransitionOptions
  ) => void;
  onDeleteTextElement?: (elementId: string) => void;
  // Image / Signature overlay & extraction props
  selectedImageId?: string | null;
  croppingImageId?: string | null;
  draftImageCrop?: ImageAnnotationCrop | null;
  isExtractingFromDoc?: boolean;
  onSelectImage?: (elementId: string | null) => void;
  onUpdateImageElement?: (
    elementId: string,
    updates: Partial<Omit<ImageAnnotationElement, "id" | "kind">>,
    options?: AnnotationTransitionOptions
  ) => void;
  onDeleteImageElement?: (elementId: string) => void;
  onStartCropImage?: (elementId: string) => void;
  onChangeDraftImageCrop?: (crop: ImageAnnotationCrop) => void;
  onApplyCropImage?: () => void;
  onCancelCropImage?: () => void;
  onExtractDocumentRegionComplete?: (
    nativeRect: { x: number; y: number; width: number; height: number },
    extracted: {
      blob: Blob;
      previewUrl: string;
      naturalWidth: number;
      naturalHeight: number;
    }
  ) => void;
  onExtractDocumentRegionError?: (error: string) => void;
  className?: string;
}

type ImageInteractionMode = "move" | ImageCornerHandle;

interface ImageInteractionPreview {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

interface ActiveImageInteraction {
  elementId: string;
  mode: ImageInteractionMode;
  pointerId: number;
  startClientX: number;
  startClientY: number;
  startElement: ImageAnnotationElement;
  preview: ImageInteractionPreview;
  hasMoved: boolean;
}

interface ActiveCropCornerDrag {
  elementId: string;
  corner: ImageCornerHandle;
  pointerId: number;
  startClientX: number;
  startClientY: number;
  startCrop: ImageAnnotationCrop;
  srcPerDisplayX: number;
  srcPerDisplayY: number;
  naturalWidth: number;
  naturalHeight: number;
}

interface ExtractMarqueeBox {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
}

type TextInteractionMode = "move" | "resize-left" | "resize-right" | "scale-corner";

interface TextInteractionPreview {
  id: string;
  x: number;
  y: number;
  width: number;
  fontSize: number;
}

interface ActiveTextInteraction {
  elementId: string;
  mode: TextInteractionMode;
  pointerId: number;
  startClientX: number;
  startClientY: number;
  startElement: TextAnnotationElement;
  preview: TextInteractionPreview;
  estimatedHeight: number;
  hasMoved: boolean;
}

export const DocumentAnnotationCanvas: React.FC<DocumentAnnotationCanvasProps> = ({
  page,
  activeTool,
  eraserSize,
  eraserColor,
  highlighterSize,
  highlighterColor,
  highlighterOpacity,
  globalEnhancements,
  globalColorFilter,
  globalWatermark = null,
  onAddStroke,
  onToggleApplyGlobalEdits,
  selectedTextId = null,
  editingTextId = null,
  draftText = "",
  onSelectText,
  onStartEditText,
  onChangeDraftText,
  onCommitTextEdit,
  onUpdateTextElement,
  onDeleteTextElement,
  selectedImageId = null,
  croppingImageId = null,
  draftImageCrop = null,
  isExtractingFromDoc = false,
  onSelectImage,
  onUpdateImageElement,
  onDeleteImageElement,
  onStartCropImage,
  onChangeDraftImageCrop,
  onApplyCropImage,
  onCancelCropImage,
  onExtractDocumentRegionComplete,
  onExtractDocumentRegionError,
  className,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const annotationCanvasRef = useRef<HTMLCanvasElement>(null);
  const liveCanvasRef = useRef<HTMLCanvasElement>(null);

  // Active Drawing State
  const [isDrawing, setIsDrawing] = useState(false);
  const currentStrokePointsRef = useRef<DrawingPoint[]>([]);

  // Preview-only Zoom & Pan State (never modifies export dimensions or source image)
  const [previewZoom, setPreviewZoom] = useState<number>(1);
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStateRef = useRef<{
    initialDistance: number;
    initialZoom: number;
    initialMidX: number;
    initialMidY: number;
    initialPanX: number;
    initialPanY: number;
  } | null>(null);
  const panStateRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    initialPanX: number;
    initialPanY: number;
  } | null>(null);
  const suppressStrokeUntilReleaseRef = useRef<boolean>(false);

  // Viewport Container Dimensions
  const [viewportDims, setViewportDims] = useState<{ width: number; height: number }>({
    width: 800,
    height: 600,
  });

  const [imageLoaded, setImageLoaded] = useState(false);

  // The source image to display: if cropped, prioritize croppedPreviewUrl; otherwise original file
  const [displayUrl, setDisplayUrl] = useState<string>("");
  const isEphemeralUrlRef = useRef(false);

  useEffect(() => {
    setImageLoaded(false);
    if (page.isCropped && page.croppedPreviewUrl) {
      setDisplayUrl(page.croppedPreviewUrl);
      isEphemeralUrlRef.current = false;
      return;
    }

    const blobSource = page.isCropped && page.croppedBlob ? page.croppedBlob : page.file;
    const url = URL.createObjectURL(blobSource);
    setDisplayUrl(url);
    isEphemeralUrlRef.current = true;
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [page.isCropped, page.croppedPreviewUrl, page.croppedBlob, page.file]);

  // Determine native dimensions and capped preview canvas dimensions
  const nativeW = page.croppedWidth || page.originalWidth || 1200;
  const nativeH = page.croppedHeight || page.originalHeight || 1600;
  const previewScale = Math.min(1, MAX_PREVIEW_ANNOTATION_DIMENSION / Math.max(nativeW, nativeH));
  const canvasW = Math.max(1, Math.round(nativeW * previewScale));
  const canvasH = Math.max(1, Math.round(nativeH * previewScale));

  // Deterministically release annotation & live stroke canvas buffers on unmount / page switch
  useEffect(() => {
    if (!imageLoaded) return;
    const annotationCanvas = annotationCanvasRef.current;
    const liveCanvas = liveCanvasRef.current;
    const imgEl = imageRef.current;
    return () => {
      releaseCanvasBuffer(annotationCanvas);
      releaseCanvasBuffer(liveCanvas);
      if (imgEl) {
        imgEl.src = "";
      }
    };
  }, [imageLoaded, displayUrl]);

  // Track container size cleanly across window resize and contextual toolbar toggles
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      if (!containerRef.current) return;
      const nextW = containerRef.current.clientWidth;
      const nextH = containerRef.current.clientHeight;
      setViewportDims((prev) =>
        prev.width === nextW && prev.height === nextH
          ? prev
          : { width: nextW, height: nextH }
      );
    };

    updateSize();
    window.addEventListener("resize", updateSize);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(() => updateSize());
      observer.observe(el);
    }

    return () => {
      window.removeEventListener("resize", updateSize);
      observer?.disconnect();
    };
  }, []);

  // Compute base fit-to-screen layout and apply preview-only zoom & pan
  const baseLayout = useMemo(() => {
    if (viewportDims.width === 0 || viewportDims.height === 0 || nativeW === 0 || nativeH === 0) {
      return { scale: 1, offsetX: 0, offsetY: 0, dispW: 0, dispH: 0 };
    }

    const padding = viewportDims.width < 640 ? 8 : 20;
    const availW = Math.max(100, viewportDims.width - padding * 2);
    const availH = Math.max(100, viewportDims.height - padding * 2);

    const scale = Math.min(availW / nativeW, availH / nativeH);
    const dispW = nativeW * scale;
    const dispH = nativeH * scale;
    const offsetX = (viewportDims.width - dispW) / 2;
    const offsetY = (viewportDims.height - dispH) / 2;

    return { scale, offsetX, offsetY, dispW, dispH };
  }, [viewportDims, nativeW, nativeH]);

  const clampPanOffset = useCallback(
    (rawX: number, rawY: number, zoom: number) => {
      if (zoom <= 1) return { x: 0, y: 0 };
      const zoomedW = baseLayout.dispW * zoom;
      const zoomedH = baseLayout.dispH * zoom;
      const maxPanX = Math.max(0, (zoomedW - viewportDims.width) / 2 + 48);
      const maxPanY = Math.max(0, (zoomedH - viewportDims.height) / 2 + 48);
      return {
        x: Math.max(-maxPanX, Math.min(maxPanX, rawX)),
        y: Math.max(-maxPanY, Math.min(maxPanY, rawY)),
      };
    },
    [baseLayout.dispW, baseLayout.dispH, viewportDims.width, viewportDims.height]
  );

  const layout = useMemo(() => {
    const scale = baseLayout.scale * previewZoom;
    const dispW = baseLayout.dispW * previewZoom;
    const dispH = baseLayout.dispH * previewZoom;
    const clampedPan = clampPanOffset(panOffset.x, panOffset.y, previewZoom);
    const offsetX = (viewportDims.width - dispW) / 2 + clampedPan.x;
    const offsetY = (viewportDims.height - dispH) / 2 + clampedPan.y;
    return { scale, offsetX, offsetY, dispW, dispH };
  }, [baseLayout, previewZoom, panOffset, clampPanOffset, viewportDims.width, viewportDims.height]);

  const handleResetPreviewZoom = useCallback(() => {
    setPreviewZoom(1);
    setPanOffset({ x: 0, y: 0 });
  }, []);

  const handleStepPreviewZoom = useCallback(
    (delta: number) => {
      setPreviewZoom((prev) => {
        const next = Math.max(1, Math.min(3, Number((prev + delta).toFixed(2))));
        if (next <= 1) {
          setPanOffset({ x: 0, y: 0 });
        } else {
          setPanOffset((curPan) => clampPanOffset(curPan.x, curPan.y, next));
        }
        return next;
      });
    },
    [clampPanOffset]
  );

  // Coordinate Conversion: display screen coords -> native image coords
  const screenToImageCoords = useCallback(
    (screenX: number, screenY: number): DrawingPoint => {
      const imgX = (screenX - layout.offsetX) / layout.scale;
      const imgY = (screenY - layout.offsetY) / layout.scale;

      return {
        x: Math.max(0, Math.min(nativeW, Math.round(imgX))),
        y: Math.max(0, Math.min(nativeH, Math.round(imgY))),
      };
    },
    [layout, nativeW, nativeH]
  );

  // Redraw committed annotations and watermark onto the main annotation canvas
  useEffect(() => {
    const canvas = annotationCanvasRef.current;
    if (!canvas || !imageLoaded) return;

    if (canvas.width !== canvasW || canvas.height !== canvasH) {
      canvas.width = canvasW;
      canvas.height = canvasH;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvasW, canvasH);

    // Render committed strokes (eraser and highlighter)
    if (page.annotations && page.annotations.length > 0) {
      renderStrokesToCanvas(ctx, page.annotations, previewScale, previewScale);
    }

    // Render effective watermark (page-specific override, exclusion, or global watermark)
    const effectiveWatermark = resolveEffectivePageWatermark(page, globalWatermark);
    if (effectiveWatermark && effectiveWatermark.enabled) {
      renderWatermarkToCanvas(ctx, effectiveWatermark, canvasW, canvasH, previewScale);
    }
  }, [
    page,
    globalWatermark,
    canvasW,
    canvasH,
    previewScale,
    imageLoaded,
  ]);

  // Text overlay drag/resize & inline editing refs/state
  const activeTextInteractionRef = useRef<ActiveTextInteraction | null>(null);
  const [textInteractionPreview, setTextInteractionPreview] =
    useState<TextInteractionPreview | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const lastFocusedEditIdRef = useRef<string | null>(null);

  // Focus & initialize caret cleanly once when entering inline text editing
  useEffect(() => {
    if (!editingTextId) {
      lastFocusedEditIdRef.current = null;
      return;
    }

    const textarea = textareaRef.current;
    if (!textarea || lastFocusedEditIdRef.current === editingTextId) return;

    lastFocusedEditIdRef.current = editingTextId;
    textarea.focus();
    const len = textarea.value.length;
    if (textarea.value === DEFAULT_TEXT_CONTENT) {
      textarea.select();
    } else {
      textarea.setSelectionRange(len, len);
    }
  }, [editingTextId]);

  // Auto-size inline multiline textarea height cleanly without internal scrollbars
  useLayoutEffect(() => {
    const textarea = textareaRef.current;
    if (!editingTextId || !textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${textarea.scrollHeight}px`;
  }, [editingTextId, draftText, layout.scale, page.textElements, textInteractionPreview]);

  // Global pointer tracking for smooth text drag & resize even outside handle bounds
  useEffect(() => {
    const handleWindowPointerMove = (e: PointerEvent) => {
      const current = activeTextInteractionRef.current;
      if (!current || e.pointerId !== current.pointerId) return;

      const dx = e.clientX - current.startClientX;
      const dy = e.clientY - current.startClientY;
      if (!current.hasMoved && Math.hypot(dx, dy) < 3) return;
      current.hasMoved = true;

      let nextPreview: TextInteractionPreview = { ...current.preview };
      if (current.mode === "move") {
        const pos = computeDraggedTextPosition(
          current.startElement,
          dx,
          dy,
          layout.scale,
          nativeW,
          nativeH,
          current.estimatedHeight
        );
        nextPreview = { ...nextPreview, x: pos.x, y: pos.y };
      } else if (current.mode === "resize-left" || current.mode === "resize-right") {
        const edge = current.mode === "resize-left" ? "left" : "right";
        const resized = computeResizedTextWidthBox(
          current.startElement,
          edge,
          dx,
          layout.scale,
          nativeW
        );
        nextPreview = { ...nextPreview, x: resized.x, width: resized.width };
      } else if (current.mode === "scale-corner") {
        const scaled = computeScaledTextBoxFromCorner(
          current.startElement,
          dx,
          layout.scale,
          nativeW
        );
        nextPreview = {
          ...nextPreview,
          width: scaled.width,
          fontSize: scaled.fontSize,
        };
      }

      current.preview = nextPreview;
      setTextInteractionPreview(nextPreview);
    };

    const handleWindowPointerEnd = (e: PointerEvent) => {
      const current = activeTextInteractionRef.current;
      if (!current || e.pointerId !== current.pointerId) return;

      activeTextInteractionRef.current = null;
      setTextInteractionPreview(null);

      if (current.hasMoved && onUpdateTextElement) {
        const { startElement, preview } = current;
        const updates: Partial<Omit<TextAnnotationElement, "id" | "kind">> = {};
        if (preview.x !== startElement.x) updates.x = preview.x;
        if (preview.y !== startElement.y) updates.y = preview.y;
        if (preview.width !== startElement.width) updates.width = preview.width;
        if (preview.fontSize !== startElement.fontSize) updates.fontSize = preview.fontSize;

        if (Object.keys(updates).length > 0) {
          onUpdateTextElement(current.elementId, updates);
        }
      }
    };

    window.addEventListener("pointermove", handleWindowPointerMove);
    window.addEventListener("pointerup", handleWindowPointerEnd);
    window.addEventListener("pointercancel", handleWindowPointerEnd);
    return () => {
      window.removeEventListener("pointermove", handleWindowPointerMove);
      window.removeEventListener("pointerup", handleWindowPointerEnd);
      window.removeEventListener("pointercancel", handleWindowPointerEnd);
    };
  }, [layout.scale, nativeW, nativeH, onUpdateTextElement]);

  const startTextInteraction = useCallback(
    (
      e: React.PointerEvent,
      el: TextAnnotationElement,
      mode: TextInteractionMode
    ) => {
      if (activeTool === "eraser" || activeTool === "highlighter") return;
      e.preventDefault();
      e.stopPropagation();

      if (editingTextId && editingTextId !== el.id) {
        onCommitTextEdit?.();
      }
      onSelectImage?.(null);
      onSelectText?.(el.id);

      const overlayNode = (e.currentTarget as HTMLElement).closest(
        "[data-text-overlay-box]"
      ) as HTMLElement | null;
      const estimatedHeight = overlayNode
        ? Math.max(el.fontSize * 1.25, overlayNode.offsetHeight / Math.max(0.05, layout.scale))
        : el.fontSize * 1.5;

      const initialPreview: TextInteractionPreview = {
        id: el.id,
        x: el.x,
        y: el.y,
        width: el.width,
        fontSize: el.fontSize,
      };

      activeTextInteractionRef.current = {
        elementId: el.id,
        mode,
        pointerId: e.pointerId,
        startClientX: e.clientX,
        startClientY: e.clientY,
        startElement: el,
        preview: initialPreview,
        estimatedHeight,
        hasMoved: false,
      };
    },
    [activeTool, editingTextId, layout.scale, onCommitTextEdit, onSelectImage, onSelectText]
  );

  // Image overlay drag / resize / crop & Document region extraction refs/state
  const activeImageInteractionRef = useRef<ActiveImageInteraction | null>(null);
  const [imageInteractionPreview, setImageInteractionPreview] =
    useState<ImageInteractionPreview | null>(null);
  const activeCropCornerRef = useRef<ActiveCropCornerDrag | null>(null);
  const extractMarqueeRef = useRef<ExtractMarqueeBox | null>(null);
  const [extractMarquee, setExtractMarquee] = useState<ExtractMarqueeBox | null>(null);

  // Global pointer tracking for image drag, aspect-preserving corner resize & non-destructive crop handles
  useEffect(() => {
    const handleWindowPointerMove = (e: PointerEvent) => {
      const cropDrag = activeCropCornerRef.current;
      if (cropDrag && e.pointerId === cropDrag.pointerId) {
        const dxSrc = (e.clientX - cropDrag.startClientX) * cropDrag.srcPerDisplayX;
        const dySrc = (e.clientY - cropDrag.startClientY) * cropDrag.srcPerDisplayY;
        const s = cropDrag.startCrop;
        const natW = cropDrag.naturalWidth;
        const natH = cropDrag.naturalHeight;
        const minW = Math.min(natW, MIN_IMAGE_CROP_SOURCE_PX);
        const minH = Math.min(natH, MIN_IMAGE_CROP_SOURCE_PX);
        const rightEdge = s.x + s.width;
        const bottomEdge = s.y + s.height;

        let nextX = s.x;
        let nextY = s.y;
        let nextW = s.width;
        let nextH = s.height;

        if (cropDrag.corner === "nw" || cropDrag.corner === "sw") {
          nextX = Math.max(0, Math.min(rightEdge - minW, Math.round(s.x + dxSrc)));
          nextW = rightEdge - nextX;
        } else {
          nextW = Math.max(minW, Math.min(natW - s.x, Math.round(s.width + dxSrc)));
        }

        if (cropDrag.corner === "nw" || cropDrag.corner === "ne") {
          nextY = Math.max(0, Math.min(bottomEdge - minH, Math.round(s.y + dySrc)));
          nextH = bottomEdge - nextY;
        } else {
          nextH = Math.max(minH, Math.min(natH - s.y, Math.round(s.height + dySrc)));
        }

        onChangeDraftImageCrop?.(normalizeImageCrop({ x: nextX, y: nextY, width: nextW, height: nextH }, natW, natH));
        return;
      }

      const current = activeImageInteractionRef.current;
      if (!current || e.pointerId !== current.pointerId) return;

      const dx = e.clientX - current.startClientX;
      const dy = e.clientY - current.startClientY;
      if (!current.hasMoved && Math.hypot(dx, dy) < 3) return;
      current.hasMoved = true;

      let nextPreview: ImageInteractionPreview;
      if (current.mode === "move") {
        const pos = computeDraggedImagePosition(
          current.startElement,
          dx,
          dy,
          layout.scale,
          nativeW,
          nativeH
        );
        nextPreview = {
          id: current.elementId,
          x: pos.x,
          y: pos.y,
          width: current.startElement.width,
          height: current.startElement.height,
        };
      } else {
        const resized = computeAspectResizedImageBox(
          current.startElement,
          current.mode,
          dx,
          dy,
          layout.scale,
          nativeW,
          nativeH
        );
        nextPreview = {
          id: current.elementId,
          ...resized,
        };
      }

      current.preview = nextPreview;
      setImageInteractionPreview(nextPreview);
    };

    const handleWindowPointerEnd = (e: PointerEvent) => {
      const cropDrag = activeCropCornerRef.current;
      if (cropDrag && e.pointerId === cropDrag.pointerId) {
        activeCropCornerRef.current = null;
        return;
      }

      const current = activeImageInteractionRef.current;
      if (!current || e.pointerId !== current.pointerId) return;

      activeImageInteractionRef.current = null;
      setImageInteractionPreview(null);

      if (current.hasMoved && onUpdateImageElement) {
        const { startElement, preview } = current;
        const updates: Partial<Omit<ImageAnnotationElement, "id" | "kind">> = {};
        if (preview.x !== startElement.x) updates.x = preview.x;
        if (preview.y !== startElement.y) updates.y = preview.y;
        if (preview.width !== startElement.width) updates.width = preview.width;
        if (preview.height !== startElement.height) updates.height = preview.height;

        if (Object.keys(updates).length > 0) {
          onUpdateImageElement(current.elementId, updates);
        }
      }
    };

    window.addEventListener("pointermove", handleWindowPointerMove);
    window.addEventListener("pointerup", handleWindowPointerEnd);
    window.addEventListener("pointercancel", handleWindowPointerEnd);
    return () => {
      window.removeEventListener("pointermove", handleWindowPointerMove);
      window.removeEventListener("pointerup", handleWindowPointerEnd);
      window.removeEventListener("pointercancel", handleWindowPointerEnd);
    };
  }, [layout.scale, nativeW, nativeH, onChangeDraftImageCrop, onUpdateImageElement]);

  const startImageInteraction = useCallback(
    (
      e: React.PointerEvent,
      el: ImageAnnotationElement,
      mode: ImageInteractionMode
    ) => {
      if (activeTool === "eraser" || activeTool === "highlighter" || isExtractingFromDoc) return;
      if (croppingImageId && croppingImageId !== el.id) {
        onCancelCropImage?.();
      }
      e.preventDefault();
      e.stopPropagation();

      if (editingTextId) {
        onCommitTextEdit?.();
      }
      onSelectText?.(null);
      onSelectImage?.(el.id);

      activeImageInteractionRef.current = {
        elementId: el.id,
        mode,
        pointerId: e.pointerId,
        startClientX: e.clientX,
        startClientY: e.clientY,
        startElement: el,
        preview: {
          id: el.id,
          x: el.x,
          y: el.y,
          width: el.width,
          height: el.height,
        },
        hasMoved: false,
      };
    },
    [
      activeTool,
      croppingImageId,
      editingTextId,
      isExtractingFromDoc,
      onCancelCropImage,
      onCommitTextEdit,
      onSelectImage,
      onSelectText,
    ]
  );

  // Pointer Down (Start two-finger pinch/pan, 1-finger pan when zoomed in select mode, drawing, extract marquee, OR deselect overlays)
  const handlePointerDown = (e: React.PointerEvent) => {
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Two-finger pinch-to-zoom & pan: cancel any active single-finger drawing immediately
    if (activePointersRef.current.size >= 2) {
      suppressStrokeUntilReleaseRef.current = true;
      panStateRef.current = null;
      if (isDrawing) {
        setIsDrawing(false);
        currentStrokePointsRef.current = [];
        const liveCanvas = liveCanvasRef.current;
        if (liveCanvas) {
          const ctx = liveCanvas.getContext("2d");
          if (ctx) ctx.clearRect(0, 0, canvasW, canvasH);
        }
      }
      if (extractMarqueeRef.current) {
        extractMarqueeRef.current = null;
        setExtractMarquee(null);
      }

      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.max(10, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      pinchStateRef.current = {
        initialDistance: dist,
        initialZoom: previewZoom,
        initialMidX: midX,
        initialMidY: midY,
        initialPanX: panOffset.x,
        initialPanY: panOffset.y,
      };
      return;
    }

    if (isExtractingFromDoc) {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const screenX = e.clientX - rect.left;
      const screenY = e.clientY - rect.top;

      if (
        screenX < layout.offsetX ||
        screenX > layout.offsetX + layout.dispW ||
        screenY < layout.offsetY ||
        screenY > layout.offsetY + layout.dispH
      ) {
        return;
      }

      e.preventDefault();
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
      const initialBox: ExtractMarqueeBox = {
        startX: screenX,
        startY: screenY,
        endX: screenX,
        endY: screenY,
      };
      extractMarqueeRef.current = initialBox;
      setExtractMarquee(initialBox);
      return;
    }

    if (activeTool !== "eraser" && activeTool !== "highlighter") {
      if (editingTextId) {
        onCommitTextEdit?.();
      }
      if (croppingImageId) {
        onCancelCropImage?.();
      }
      if (selectedTextId) {
        onSelectText?.(null);
      }
      if (selectedImageId) {
        onSelectImage?.(null);
      }
      // Allow 1-finger panning when zoomed in and not drawing
      if (previewZoom > 1) {
        panStateRef.current = {
          pointerId: e.pointerId,
          startClientX: e.clientX,
          startClientY: e.clientY,
          initialPanX: panOffset.x,
          initialPanY: panOffset.y,
        };
      }
      return;
    }
    if (!containerRef.current) return;

    e.preventDefault();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);

    const rect = containerRef.current.getBoundingClientRect();
    const screenX = e.clientX - rect.left;
    const screenY = e.clientY - rect.top;

    // Check if within image bounds
    if (
      screenX < layout.offsetX ||
      screenX > layout.offsetX + layout.dispW ||
      screenY < layout.offsetY ||
      screenY > layout.offsetY + layout.dispH
    ) {
      return;
    }

    const pt = screenToImageCoords(screenX, screenY);
    currentStrokePointsRef.current = [pt];
    setIsDrawing(true);

    // Initial dot draw on live canvas
    const liveCanvas = liveCanvasRef.current;
    if (liveCanvas) {
      if (liveCanvas.width !== canvasW || liveCanvas.height !== canvasH) {
        liveCanvas.width = canvasW;
        liveCanvas.height = canvasH;
      }
      const ctx = liveCanvas.getContext("2d");
      if (ctx) {
        ctx.clearRect(0, 0, canvasW, canvasH);
        const tempStroke: AnnotationStroke = {
          id: "temp",
          tool: activeTool,
          points: [pt],
          size: activeTool === "eraser" ? eraserSize : highlighterSize,
          color: activeTool === "eraser" ? eraserColor : highlighterColor,
          opacity: activeTool === "eraser" ? 1.0 : highlighterOpacity,
        };
        renderStrokesToCanvas(ctx, [tempStroke], previewScale, previewScale);
      }
    }
  };

  // Pointer Move (Continue pinch/pan, drawing, OR extraction marquee)
  const handlePointerMove = (e: React.PointerEvent) => {
    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (activePointersRef.current.size >= 2 && pinchStateRef.current) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.max(10, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      const pinch = pinchStateRef.current;

      const nextZoom = Math.max(
        1,
        Math.min(3, Number((pinch.initialZoom * (dist / pinch.initialDistance)).toFixed(3)))
      );
      const nextPan = clampPanOffset(
        pinch.initialPanX + (midX - pinch.initialMidX),
        pinch.initialPanY + (midY - pinch.initialMidY),
        nextZoom
      );
      setPreviewZoom(nextZoom);
      setPanOffset(nextPan);
      return;
    }

    if (suppressStrokeUntilReleaseRef.current) {
      return;
    }

    if (panStateRef.current && panStateRef.current.pointerId === e.pointerId) {
      const pan = panStateRef.current;
      const nextPan = clampPanOffset(
        pan.initialPanX + (e.clientX - pan.startClientX),
        pan.initialPanY + (e.clientY - pan.startClientY),
        previewZoom
      );
      setPanOffset(nextPan);
      return;
    }

    if (isExtractingFromDoc && extractMarqueeRef.current && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const clampedX = Math.max(
        layout.offsetX,
        Math.min(layout.offsetX + layout.dispW, e.clientX - rect.left)
      );
      const clampedY = Math.max(
        layout.offsetY,
        Math.min(layout.offsetY + layout.dispH, e.clientY - rect.top)
      );
      const nextBox: ExtractMarqueeBox = {
        ...extractMarqueeRef.current,
        endX: clampedX,
        endY: clampedY,
      };
      extractMarqueeRef.current = nextBox;
      setExtractMarquee(nextBox);
      return;
    }

    if (!isDrawing || !containerRef.current) return;
    if (activeTool !== "eraser" && activeTool !== "highlighter") return;

    const rect = containerRef.current.getBoundingClientRect();
    const screenX = e.clientX - rect.left;
    const screenY = e.clientY - rect.top;
    const pt = screenToImageCoords(screenX, screenY);

    currentStrokePointsRef.current.push(pt);

    // Render live stroke
    const liveCanvas = liveCanvasRef.current;
    if (liveCanvas) {
      const ctx = liveCanvas.getContext("2d");
      if (ctx) {
        ctx.clearRect(0, 0, canvasW, canvasH);
        const tempStroke: AnnotationStroke = {
          id: "temp",
          tool: activeTool,
          points: currentStrokePointsRef.current,
          size: activeTool === "eraser" ? eraserSize : highlighterSize,
          color: activeTool === "eraser" ? eraserColor : highlighterColor,
          opacity: activeTool === "eraser" ? 1.0 : highlighterOpacity,
        };
        renderStrokesToCanvas(ctx, [tempStroke], previewScale, previewScale);
      }
    }
  };

  // Pointer Up (End pinch/pan, commit stroke OR finalize document region extraction)
  const handlePointerUp = async (e: React.PointerEvent) => {
    activePointersRef.current.delete(e.pointerId);

    if (activePointersRef.current.size < 2) {
      pinchStateRef.current = null;
    }
    if (panStateRef.current?.pointerId === e.pointerId) {
      panStateRef.current = null;
    }
    if (activePointersRef.current.size === 0 && suppressStrokeUntilReleaseRef.current) {
      suppressStrokeUntilReleaseRef.current = false;
      return;
    }

    if (extractMarqueeRef.current) {
      const box = extractMarqueeRef.current;
      extractMarqueeRef.current = null;
      setExtractMarquee(null);

      try {
        (e.target as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {}

      const nativeRect = convertScreenRectToNativeRect(
        box.startX,
        box.startY,
        box.endX,
        box.endY,
        layout,
        nativeW,
        nativeH
      );

      if (!nativeRect || !imageRef.current || !imageLoaded) {
        return;
      }

      try {
        const extracted = await extractRegionFromSourceImage(
          imageRef.current,
          nativeRect,
          nativeW,
          nativeH
        );
        onExtractDocumentRegionComplete?.(
          {
            x: nativeRect.x,
            y: nativeRect.y,
            width: nativeRect.width,
            height: nativeRect.height,
          },
          extracted
        );
      } catch (err) {
        onExtractDocumentRegionError?.(
          err instanceof Error
            ? err.message
            : "Failed to extract region from the document image."
        );
      }
      return;
    }

    if (!isDrawing) return;

    try {
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {}

    setIsDrawing(false);

    // Clear live canvas
    const liveCanvas = liveCanvasRef.current;
    if (liveCanvas) {
      const ctx = liveCanvas.getContext("2d");
      if (ctx) ctx.clearRect(0, 0, canvasW, canvasH);
    }

    if (currentStrokePointsRef.current.length > 0) {
      const completedStroke: AnnotationStroke = {
        id: `stroke-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        tool: activeTool as "eraser" | "highlighter",
        points: [...currentStrokePointsRef.current],
        size: activeTool === "eraser" ? eraserSize : highlighterSize,
        color: activeTool === "eraser" ? eraserColor : highlighterColor,
        opacity: activeTool === "eraser" ? 1.0 : highlighterOpacity,
      };

      onAddStroke(completedStroke);
    }

    currentStrokePointsRef.current = [];
  };

  // Check if current page applies global enhancements and color filters (default true)
  const isGlobalEditsEnabled = page.applyGlobalEdits ?? true;

  // Real-time CSS filter for global enhancements and color filter (only if opted-in)
  const cssFilter = useMemo(
    () =>
      isGlobalEditsEnabled
        ? getCombinedDocumentFilter(globalEnhancements, globalColorFilter)
        : "none",
    [isGlobalEditsEnabled, globalEnhancements, globalColorFilter]
  );

  const isStrokeTool = activeTool === "eraser" || activeTool === "highlighter";
  const overlaysLocked = isStrokeTool || isExtractingFromDoc;
  const imageElements = page.imageElements || [];
  const textElements = page.textElements || [];

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative flex-1 w-full h-full bg-slate-950 overflow-hidden flex items-center justify-center select-none touch-none",
        (activeTool === "eraser" || isExtractingFromDoc) && "cursor-crosshair",
        activeTool === "highlighter" && "cursor-cell",
        className
      )}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      {/* Top Floating Controls: Preview Zoom & Apply Global Edits Toggle */}
      <div
        className="absolute top-2.5 left-2.5 z-30 pointer-events-auto flex items-center gap-1 px-1.5 py-1 rounded-full bg-slate-900/90 border border-slate-700/80 shadow-md backdrop-blur-sm text-xs text-slate-200"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => handleStepPreviewZoom(-0.25)}
          disabled={previewZoom <= 1}
          aria-label="Zoom out preview"
          title="Zoom out"
          className="p-1 rounded-full hover:bg-slate-800 disabled:opacity-35 transition-colors"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={handleResetPreviewZoom}
          title="Reset preview zoom (Fit to screen)"
          className="px-1.5 py-0.5 rounded-full hover:bg-slate-800 font-mono text-[11px] font-semibold transition-colors"
        >
          {Math.round(previewZoom * 100)}%
        </button>
        <button
          type="button"
          onClick={() => handleStepPreviewZoom(0.25)}
          disabled={previewZoom >= 3}
          aria-label="Zoom in preview"
          title="Zoom in"
          className="p-1 rounded-full hover:bg-slate-800 disabled:opacity-35 transition-colors"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
        {previewZoom > 1 && (
          <button
            type="button"
            onClick={handleResetPreviewZoom}
            aria-label="Fit to screen"
            title="Fit to screen"
            className="p-1 rounded-full text-blue-400 hover:bg-slate-800 transition-colors"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {onToggleApplyGlobalEdits && (
        <div
          className="absolute top-2.5 right-2.5 z-30 pointer-events-auto"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <label className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-slate-900/90 hover:bg-slate-900 border border-slate-700/80 shadow-md backdrop-blur-sm text-xs font-medium text-slate-200 cursor-pointer select-none transition-all">
            <input
              type="checkbox"
              checked={isGlobalEditsEnabled}
              onChange={(e) => onToggleApplyGlobalEdits(e.target.checked)}
              className="rounded border-slate-600 bg-slate-800 text-blue-600 focus:ring-0 focus:ring-offset-0 cursor-pointer w-3.5 h-3.5"
            />
            <span className="text-[11px] sm:text-xs">Apply global edits</span>
          </label>
        </div>
      )}
      {/* Centered Document Stage */}
      {layout.dispW > 0 && layout.dispH > 0 && displayUrl && (
        <div
          className="absolute"
          style={{
            left: layout.offsetX,
            top: layout.offsetY,
            width: layout.dispW,
            height: layout.dispH,
          }}
        >
          {/* Raster Document, Stroke & Watermark Layers */}
          <div className="absolute inset-0 shadow-2xl rounded-sm overflow-hidden">
            {/* Base Image Layer (with instantaneous CSS filter enhancements) */}
            <img
              ref={imageRef}
              src={displayUrl}
              alt={page.name}
              className="w-full h-full object-contain pointer-events-none transition-filter duration-75"
              style={{ filter: cssFilter }}
              onLoad={() => setImageLoaded(true)}
            />

            {/* Committed Annotations & Watermark Layer */}
            <canvas
              ref={annotationCanvasRef}
              width={canvasW}
              height={canvasH}
              className="absolute inset-0 w-full h-full pointer-events-none"
            />

            {/* Active Live Stroke Canvas */}
            <canvas
              ref={liveCanvasRef}
              width={canvasW}
              height={canvasH}
              className="absolute inset-0 w-full h-full pointer-events-none"
            />
          </div>

          {/* Interactive Image & Text Annotation Overlays Layer (Matches export z-order: images below text) */}
          <div
            className={cn(
              "absolute inset-0 z-20",
              overlaysLocked ? "pointer-events-none" : "pointer-events-auto"
            )}
          >
            {/* Inserted Image / Signature Overlays */}
            {imageElements.map((el) => {
              const live =
                imageInteractionPreview && imageInteractionPreview.id === el.id
                  ? imageInteractionPreview
                  : el;
              const isSelected = selectedImageId === el.id;
              const isCropping = croppingImageId === el.id;
              const dispLeft = live.x * layout.scale;
              const dispTop = live.y * layout.scale;
              const dispWidth = Math.max(12, live.width * layout.scale);
              const dispHeight = Math.max(12, live.height * layout.scale);
              const placePillBelow = dispTop < 36;
              const natW = Math.max(1, el.naturalWidth);
              const natH = Math.max(1, el.naturalHeight);
              const opacity = Math.max(0.05, Math.min(1, el.opacity ?? 1));

              if (isCropping) {
                const baseCrop = el.crop || { x: 0, y: 0, width: natW, height: natH };
                const activeCrop = draftImageCrop || baseCrop;
                const scaleX = live.width / Math.max(1, baseCrop.width);
                const scaleY = live.height / Math.max(1, baseCrop.height);
                const fullDispW = Math.max(16, natW * scaleX * layout.scale);
                const fullDispH = Math.max(16, natH * scaleY * layout.scale);
                const fullDispLeft = (live.x - baseCrop.x * scaleX) * layout.scale;
                const fullDispTop = (live.y - baseCrop.y * scaleY) * layout.scale;
                const srcPerDisplayX = natW / fullDispW;
                const srcPerDisplayY = natH / fullDispH;

                const cropLeftDisp = (activeCrop.x / natW) * fullDispW;
                const cropTopDisp = (activeCrop.y / natH) * fullDispH;
                const cropWDisp = (activeCrop.width / natW) * fullDispW;
                const cropHDisp = (activeCrop.height / natH) * fullDispH;

                const startCropCornerDrag = (
                  e: React.PointerEvent,
                  corner: ImageCornerHandle
                ) => {
                  e.preventDefault();
                  e.stopPropagation();
                  activeCropCornerRef.current = {
                    elementId: el.id,
                    corner,
                    pointerId: e.pointerId,
                    startClientX: e.clientX,
                    startClientY: e.clientY,
                    startCrop: { ...activeCrop },
                    srcPerDisplayX,
                    srcPerDisplayY,
                    naturalWidth: natW,
                    naturalHeight: natH,
                  };
                };

                return (
                  <div
                    key={el.id}
                    data-image-crop-box={el.id}
                    className="absolute z-30 touch-none"
                    style={{
                      left: fullDispLeft,
                      top: fullDispTop,
                      width: fullDispW,
                      height: fullDispH,
                    }}
                    onPointerDown={(e) => e.stopPropagation()}
                  >
                    {/* Quick Crop Confirm / Cancel Pill */}
                    <div
                      className={cn(
                        "absolute left-0 flex items-center gap-1.5 px-2 py-1 rounded-md bg-slate-900/95 border border-slate-700 shadow-lg text-[11px] text-white z-40 whitespace-nowrap",
                        fullDispTop < 36 ? "top-full mt-2" : "-top-9"
                      )}
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onApplyCropImage?.();
                        }}
                        className="flex items-center gap-1 text-emerald-300 hover:text-emerald-200 font-semibold"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Apply Crop</span>
                      </button>
                      <div className="w-[1px] h-3 bg-slate-700" />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onCancelCropImage?.();
                        }}
                        className="flex items-center gap-0.5 text-slate-300 hover:text-white"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Cancel</span>
                      </button>
                    </div>

                    {/* Full Uncropped Image Reference clipped cleanly with outside dark scrim */}
                    <div className="relative w-full h-full overflow-hidden rounded-xs border border-slate-500/70">
                      <img
                        src={el.previewUrl}
                        alt="Cropping image preview"
                        className="w-full h-full object-fill pointer-events-none select-none"
                        style={{ opacity }}
                      />
                      <div
                        className="absolute border-2 border-emerald-400 pointer-events-none"
                        style={{
                          left: cropLeftDisp,
                          top: cropTopDisp,
                          width: cropWDisp,
                          height: cropHDisp,
                          boxShadow: "0 0 0 9999px rgba(15, 23, 42, 0.6)",
                        }}
                      />
                    </div>

                    {/* 4 Corner Crop Handles */}
                    {(
                      [
                        { corner: "nw" as const, cursor: "cursor-nwse-resize", x: cropLeftDisp, y: cropTopDisp },
                        { corner: "ne" as const, cursor: "cursor-nesw-resize", x: cropLeftDisp + cropWDisp, y: cropTopDisp },
                        { corner: "sw" as const, cursor: "cursor-nesw-resize", x: cropLeftDisp, y: cropTopDisp + cropHDisp },
                        { corner: "se" as const, cursor: "cursor-nwse-resize", x: cropLeftDisp + cropWDisp, y: cropTopDisp + cropHDisp },
                      ] as const
                    ).map(({ corner, cursor, x, y }) => (
                      <button
                        key={corner}
                        type="button"
                        aria-label={`Adjust image crop ${corner}`}
                        onPointerDown={(e) => startCropCornerDrag(e, corner)}
                        style={{ left: x, top: y }}
                        className={cn(
                          "absolute -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white shadow z-40 touch-none",
                          cursor
                        )}
                      />
                    ))}
                  </div>
                );
              }

              return (
                <div
                  key={el.id}
                  data-image-overlay-box={el.id}
                  className={cn(
                    "absolute touch-none transition-shadow",
                    !overlaysLocked && "cursor-move",
                    !overlaysLocked && !isSelected && "hover:ring-1 hover:ring-emerald-400/60 rounded-xs"
                  )}
                  style={{
                    left: dispLeft,
                    top: dispTop,
                    width: dispWidth,
                    height: dispHeight,
                  }}
                  onPointerDown={(e) => startImageInteraction(e, el, "move")}
                >
                  {/* External Selection Border */}
                  {isSelected && (
                    <div className="pointer-events-none absolute -inset-1 rounded-xs border-2 border-emerald-500" />
                  )}

                  {/* Quick Floating Action Pill when Selected */}
                  {isSelected && !overlaysLocked && (
                    <div
                      className={cn(
                        "absolute left-0 flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-slate-900/95 border border-slate-700 shadow-lg text-[11px] text-white z-30 whitespace-nowrap",
                        placePillBelow ? "top-full mt-2" : "-top-8"
                      )}
                      onPointerDown={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onStartCropImage?.(el.id);
                        }}
                        className="flex items-center gap-1 text-emerald-300 hover:text-emerald-200 font-medium px-1"
                        title="Crop image"
                      >
                        <Crop className="w-3 h-3" />
                        <span>Crop</span>
                      </button>
                      <div className="w-[1px] h-3 bg-slate-700" />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteImageElement?.(el.id);
                        }}
                        className="flex items-center gap-1 text-red-400 hover:text-red-300 font-medium px-1"
                        title="Delete image element"
                        aria-label="Delete image overlay"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  )}

                  {/* Image Content Viewport (Preserves PNG Transparency, Opacity & Non-Destructive Crop) */}
                  <div className="relative w-full h-full overflow-hidden rounded-xs">
                    {el.crop && el.crop.width > 0 && el.crop.height > 0 ? (
                      <img
                        src={el.previewUrl}
                        alt="Document annotation image"
                        draggable={false}
                        className="max-w-none pointer-events-none select-none"
                        style={{
                          position: "absolute",
                          width: `${(natW / el.crop.width) * dispWidth}px`,
                          height: `${(natH / el.crop.height) * dispHeight}px`,
                          left: `${-(el.crop.x / el.crop.width) * dispWidth}px`,
                          top: `${-(el.crop.y / el.crop.height) * dispHeight}px`,
                          opacity,
                        }}
                      />
                    ) : (
                      <img
                        src={el.previewUrl}
                        alt="Document annotation image"
                        draggable={false}
                        className="w-full h-full object-fill pointer-events-none select-none"
                        style={{ opacity }}
                      />
                    )}
                  </div>

                  {/* 4 Aspect-Ratio-Preserving Corner Resize Handles */}
                  {isSelected && !overlaysLocked && (
                    <>
                      <button
                        type="button"
                        aria-label="Resize image top-left"
                        title="Drag corner to resize preserving aspect ratio"
                        onPointerDown={(e) => startImageInteraction(e, el, "nw")}
                        className="absolute -top-2 -left-2 w-3.5 h-3.5 rounded-full bg-white border-2 border-emerald-500 shadow cursor-nwse-resize z-30 touch-none"
                      />
                      <button
                        type="button"
                        aria-label="Resize image top-right"
                        title="Drag corner to resize preserving aspect ratio"
                        onPointerDown={(e) => startImageInteraction(e, el, "ne")}
                        className="absolute -top-2 -right-2 w-3.5 h-3.5 rounded-full bg-white border-2 border-emerald-500 shadow cursor-nesw-resize z-30 touch-none"
                      />
                      <button
                        type="button"
                        aria-label="Resize image bottom-left"
                        title="Drag corner to resize preserving aspect ratio"
                        onPointerDown={(e) => startImageInteraction(e, el, "sw")}
                        className="absolute -bottom-2 -left-2 w-3.5 h-3.5 rounded-full bg-white border-2 border-emerald-500 shadow cursor-nesw-resize z-30 touch-none"
                      />
                      <button
                        type="button"
                        aria-label="Resize image bottom-right"
                        title="Drag corner to resize preserving aspect ratio"
                        onPointerDown={(e) => startImageInteraction(e, el, "se")}
                        className="absolute -bottom-2 -right-2 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white shadow cursor-nwse-resize z-30 touch-none"
                      />
                    </>
                  )}
                </div>
              );
            })}

            {textElements.map((el) => {
              const live =
                textInteractionPreview && textInteractionPreview.id === el.id
                  ? textInteractionPreview
                  : el;
              const isSelected = selectedTextId === el.id;
              const isEditing = editingTextId === el.id;
              const dispLeft = live.x * layout.scale;
              const dispTop = live.y * layout.scale;
              const dispWidth = Math.max(16, live.width * layout.scale);
              const dispFontSize = Math.max(6, live.fontSize * layout.scale);
              const placePillBelow = dispTop < 36;

              return (
                <div
                  key={el.id}
                  data-text-overlay-box={el.id}
                  className={cn(
                    "absolute touch-none transition-shadow",
                    !isStrokeTool && !isEditing && "cursor-move",
                    !isStrokeTool && !isSelected && "hover:ring-1 hover:ring-blue-400/50 rounded-xs"
                  )}
                  style={{
                    left: dispLeft,
                    top: dispTop,
                    width: dispWidth,
                  }}
                  onPointerDown={(e) => {
                    if (isEditing) {
                      e.stopPropagation();
                      return;
                    }
                    startTextInteraction(e, el, "move");
                  }}
                  onDoubleClick={(e) => {
                    if (isStrokeTool) return;
                    e.preventDefault();
                    e.stopPropagation();
                    onSelectText?.(el.id);
                    onStartEditText?.(el.id);
                  }}
                >
                  {/* External Selection Chrome (outside exact text width so wrapping stays parity-aligned) */}
                  {isSelected && (
                    <div
                      className={cn(
                        "pointer-events-none absolute -inset-1 rounded-xs border-2",
                        isEditing ? "border-emerald-400 bg-white/10" : "border-blue-500"
                      )}
                    />
                  )}

                  {/* Quick Action Pill when Selected */}
                  {isSelected && !isStrokeTool && (
                    <div
                      className={cn(
                        "absolute left-0 flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-slate-900/95 border border-slate-700 shadow-lg text-[11px] text-white z-30 whitespace-nowrap",
                        placePillBelow ? "top-full mt-2" : "-top-8"
                      )}
                      onPointerDown={(e) => e.stopPropagation()}
                    >
                      {isEditing ? (
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={(e) => {
                            e.stopPropagation();
                            onCommitTextEdit?.();
                          }}
                          className="flex items-center gap-1 text-emerald-300 hover:text-emerald-200 font-semibold px-1"
                          title="Finish editing text"
                        >
                          <Check className="w-3 h-3" />
                          <span>Done</span>
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onStartEditText?.(el.id);
                            }}
                            className="flex items-center gap-1 text-blue-300 hover:text-blue-200 font-medium px-1"
                            title="Edit text"
                          >
                            <Pencil className="w-3 h-3" />
                            <span>Edit</span>
                          </button>
                          <div className="w-[1px] h-3 bg-slate-700" />
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteTextElement?.(el.id);
                            }}
                            className="flex items-center gap-1 text-red-400 hover:text-red-300 font-medium px-1"
                            title="Delete text element"
                            aria-label="Delete text overlay"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </>
                      )}
                    </div>
                  )}

                  {/* Text Content / Inline Multiline Editor */}
                  {isEditing ? (
                    <textarea
                      ref={textareaRef}
                      aria-label="Edit annotation text"
                      value={draftText}
                      rows={1}
                      onChange={(e) => onChangeDraftText?.(e.target.value)}
                      onBlur={() => onCommitTextEdit?.()}
                      onPointerDown={(e) => e.stopPropagation()}
                      onKeyDown={(e) => {
                        e.stopPropagation();
                        if (e.key === "Escape") {
                          e.preventDefault();
                          onCommitTextEdit?.();
                        } else if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                          e.preventDefault();
                          onCommitTextEdit?.();
                        }
                      }}
                      className="relative z-10 block w-full bg-transparent border-0 outline-none resize-none overflow-hidden p-0 m-0 select-text touch-auto"
                      style={{
                        fontFamily: el.fontFamily,
                        fontSize: `${dispFontSize}px`,
                        lineHeight: TEXT_LINE_HEIGHT_MULTIPLIER,
                        color: el.color,
                        textAlign: el.align,
                        whiteSpace: "pre-wrap",
                        overflowWrap: "anywhere",
                        wordBreak: "break-word",
                        minHeight: `${Math.ceil(dispFontSize * TEXT_LINE_HEIGHT_MULTIPLIER)}px`,
                      }}
                    />
                  ) : (
                    <div
                      className="relative z-10 w-full select-none"
                      style={{
                        fontFamily: el.fontFamily,
                        fontSize: `${dispFontSize}px`,
                        lineHeight: TEXT_LINE_HEIGHT_MULTIPLIER,
                        color: el.color,
                        textAlign: el.align,
                        whiteSpace: "pre-wrap",
                        overflowWrap: "anywhere",
                        wordBreak: "break-word",
                      }}
                    >
                      {el.text}
                    </div>
                  )}

                  {/* Bounding-Width & Corner Scale Handles (Only when selected and not actively typing) */}
                  {isSelected && !isEditing && !isStrokeTool && (
                    <>
                      {/* Left Edge Width Handle */}
                      <button
                        type="button"
                        aria-label="Resize text width left"
                        title="Drag to resize box width"
                        onPointerDown={(e) => startTextInteraction(e, el, "resize-left")}
                        className="absolute top-1/2 -left-2.5 -translate-y-1/2 w-2.5 h-6 rounded-full bg-white border-2 border-blue-600 shadow cursor-ew-resize z-30 touch-none"
                      />
                      {/* Right Edge Width Handle */}
                      <button
                        type="button"
                        aria-label="Resize text width right"
                        title="Drag to resize box width"
                        onPointerDown={(e) => startTextInteraction(e, el, "resize-right")}
                        className="absolute top-1/2 -right-2.5 -translate-y-1/2 w-2.5 h-6 rounded-full bg-white border-2 border-blue-600 shadow cursor-ew-resize z-30 touch-none"
                      />
                      {/* Bottom-Right Corner Scale Handle */}
                      <button
                        type="button"
                        aria-label="Scale text size and width"
                        title="Drag corner to resize text scale"
                        onPointerDown={(e) => startTextInteraction(e, el, "scale-corner")}
                        className="absolute -bottom-2 -right-2 w-3.5 h-3.5 rounded-full bg-blue-600 border-2 border-white shadow cursor-nwse-resize z-30 touch-none"
                      />
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Extract-from-Document Selection Marquee & Helper Pill */}
      {isExtractingFromDoc && (
        <div className="pointer-events-none absolute top-3 left-3 z-30 px-3 py-1.5 rounded-full bg-emerald-600/95 text-white text-xs font-semibold shadow-lg border border-emerald-400/60">
          Drag a rectangle over the document to extract a signature or stamp
        </div>
      )}

      {isExtractingFromDoc && extractMarquee && (
        <div
          className="pointer-events-none absolute border-2 border-dashed border-emerald-400 bg-emerald-400/20 z-30"
          style={{
            left: Math.min(extractMarquee.startX, extractMarquee.endX),
            top: Math.min(extractMarquee.startY, extractMarquee.endY),
            width: Math.abs(extractMarquee.endX - extractMarquee.startX),
            height: Math.abs(extractMarquee.endY - extractMarquee.startY),
          }}
        />
      )}
    </div>
  );
};
