/* eslint-disable @next/next/no-img-element */
"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  X,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  FileImage,
  Layers,
  Sparkles,
  Sliders,
  Check,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import type {
  RawDocumentPage,
  AnnotationStroke,
  AnnotationToolType,
  DocumentEnhancementSettings,
  ColorFilterSettings,
  WatermarkConfig,
  WatermarkScope,
  TextAnnotationElement,
  ImageAnnotationElement,
  ImageAnnotationCrop,
} from "@/types/raw-image-to-pdf";
import { hasPageAnnotations, resolveEffectivePageWatermark } from "@/types/raw-image-to-pdf";
import {
  getPageHistoryAvailability,
  type AnnotationTransitionOptions,
} from "@/lib/raw-image-to-pdf/annotation-history";
import {
  createDefaultTextElement,
  resolveCommittedTextValue,
  canDeleteSelectedTextFromKeyboard,
} from "@/lib/raw-image-to-pdf/text-annotation-utils";
import {
  validateSignatureImageFile,
  decodeUploadedImageElementFile,
  createDefaultImageElement,
  computeReplacedImagePlacement,
  applyNonDestructiveCropGeometry,
  computeResetCropGeometry,
} from "@/lib/raw-image-to-pdf/image-annotation-utils";
import { revokeObjectUrlSafely } from "@/lib/utils/memory";
import { DocumentAnnotationCanvas } from "./DocumentAnnotationCanvas";
import { DocumentEditToolbar } from "./DocumentEditToolbar";

export interface MultiPageEditStudioModalProps {
  isOpen: boolean;
  pages: RawDocumentPage[];
  currentPageIndex: number;
  onSelectPage: (index: number) => void;
  // Global Enhancements
  globalEnhancements: DocumentEnhancementSettings;
  onUpdateEnhancement: <K extends keyof DocumentEnhancementSettings>(
    key: K,
    val: DocumentEnhancementSettings[K]
  ) => void;
  onResetEnhancements: () => void;
  // Global Color Filter
  globalColorFilter: ColorFilterSettings;
  onUpdateColorFilter: (filter: ColorFilterSettings) => void;
  onResetColorFilter: () => void;
  // Page Annotations & Watermark
  onAddStroke: (pageId: string, stroke: AnnotationStroke) => void;
  onUndoStroke: (pageId: string) => void;
  onRedoStroke: (pageId: string) => void;
  onClearStrokes: (pageId: string) => void;
  onSetWatermark: (pageId: string, watermark: WatermarkConfig | null) => void;
  globalWatermark?: WatermarkConfig | null;
  watermarkScope?: WatermarkScope;
  onChangeWatermarkScope?: (scope: WatermarkScope) => void;
  onSetGlobalWatermark?: (watermark: WatermarkConfig | null, clearOverrides?: boolean) => void;
  onRemoveAllWatermarks?: () => void;
  // Phase 3 Step 3: Text Annotation CRUD
  onAddTextElement?: (pageId: string, element: TextAnnotationElement) => void;
  onUpdateTextElement?: (
    pageId: string,
    elementId: string,
    updates: Partial<Omit<TextAnnotationElement, "id" | "kind">>,
    options?: AnnotationTransitionOptions
  ) => void;
  onRemoveTextElement?: (pageId: string, elementId: string) => void;
  // Phase 3 Step 4: Image / Signature Annotation CRUD
  onAddImageElement?: (pageId: string, element: ImageAnnotationElement) => void;
  onUpdateImageElement?: (
    pageId: string,
    elementId: string,
    updates: Partial<Omit<ImageAnnotationElement, "id" | "kind">>,
    options?: AnnotationTransitionOptions
  ) => void;
  onRemoveImageElement?: (pageId: string, elementId: string) => void;
  // Per-page opt-out for global edits
  onToggleApplyGlobalEdits?: (pageId: string, val?: boolean) => void;
  onClose: () => void;
}

export const MultiPageEditStudioModal: React.FC<MultiPageEditStudioModalProps> = ({
  isOpen,
  pages,
  currentPageIndex,
  onSelectPage,
  globalEnhancements,
  onUpdateEnhancement,
  onResetEnhancements,
  globalColorFilter,
  onUpdateColorFilter,
  onResetColorFilter,
  onAddStroke,
  onUndoStroke,
  onRedoStroke,
  onClearStrokes,
  onSetWatermark,
  globalWatermark = null,
  watermarkScope = "all",
  onChangeWatermarkScope,
  onSetGlobalWatermark,
  onRemoveAllWatermarks,
  onAddTextElement,
  onUpdateTextElement,
  onRemoveTextElement,
  onAddImageElement,
  onUpdateImageElement,
  onRemoveImageElement,
  onToggleApplyGlobalEdits,
  onClose,
}) => {
  const currentPage = pages[currentPageIndex] || null;
  const totalPages = pages.length;

  const isFirstPage = currentPageIndex === 0;
  const isLastPage = currentPageIndex === totalPages - 1;

  // Active Tool State
  const [activeTool, setActiveTool] = useState<AnnotationToolType>("select");

  // Eraser Settings
  const [eraserSize, setEraserSize] = useState<number>(24);
  const [eraserColor, setEraserColor] = useState<string>("#ffffff");

  // Highlighter Settings
  const [highlighterSize, setHighlighterSize] = useState<number>(28);
  const [highlighterColor, setHighlighterColor] = useState<string>("#fef08a");
  const [highlighterOpacity, setHighlighterOpacity] = useState<number>(0.4);

  // Text Annotation Selection & History-Safe Inline Editing State
  const [selectedTextId, setSelectedTextId] = useState<string | null>(null);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [draftText, setDraftText] = useState<string>("");
  const editingSessionRef = useRef<{ pageId: string; elementId: string } | null>(null);
  const draftTextRef = useRef<string>("");

  const handleChangeDraftText = useCallback((nextText: string) => {
    draftTextRef.current = nextText;
    setDraftText(nextText);
  }, []);

  const commitActiveTextEdit = useCallback(() => {
    const session = editingSessionRef.current;
    if (!session) {
      setEditingTextId(null);
      return;
    }

    // Clear session synchronously first so blur + click/close cannot double-commit
    editingSessionRef.current = null;
    setEditingTextId(null);

    const targetPage = pages.find((p) => p.id === session.pageId);
    const targetEl = (targetPage?.textElements || []).find(
      (el) => el.id === session.elementId
    );
    if (!targetEl || !onUpdateTextElement) return;

    const committed = resolveCommittedTextValue(draftTextRef.current, targetEl.text);
    if (committed !== targetEl.text) {
      onUpdateTextElement(session.pageId, session.elementId, { text: committed });
    }
  }, [pages, onUpdateTextElement]);

  const startEditText = useCallback(
    (elementId: string) => {
      if (!currentPage) return;
      if (editingSessionRef.current && editingSessionRef.current.elementId !== elementId) {
        commitActiveTextEdit();
      }
      const target = (currentPage.textElements || []).find((el) => el.id === elementId);
      if (!target) return;

      editingSessionRef.current = { pageId: currentPage.id, elementId: target.id };
      draftTextRef.current = target.text;
      setSelectedTextId(target.id);
      setEditingTextId(target.id);
      setDraftText(target.text);
    },
    [currentPage, commitActiveTextEdit]
  );

  const handleInsertText = useCallback(() => {
    if (!currentPage || !onAddTextElement) return;
    commitActiveTextEdit();

    const nativeW = currentPage.croppedWidth || currentPage.originalWidth || 1200;
    const nativeH = currentPage.croppedHeight || currentPage.originalHeight || 1600;
    const newEl = createDefaultTextElement(
      nativeW,
      nativeH,
      (currentPage.textElements || []).length
    );

    onAddTextElement(currentPage.id, newEl);
    setActiveTool("text");
    setSelectedImageId(null);
    setCroppingImageId(null);
    setDraftImageCrop(null);
    setIsExtractingFromDoc(false);
    editingSessionRef.current = { pageId: currentPage.id, elementId: newEl.id };
    draftTextRef.current = newEl.text;
    setSelectedTextId(newEl.id);
    setEditingTextId(newEl.id);
    setDraftText(newEl.text);
  }, [currentPage, onAddTextElement, commitActiveTextEdit]);

  // Image / Signature Selection, Upload, Replace, Extract & Non-Destructive Crop State
  const [selectedImageId, setSelectedImageId] = useState<string | null>(null);
  const [croppingImageId, setCroppingImageId] = useState<string | null>(null);
  const [draftImageCrop, setDraftImageCrop] = useState<ImageAnnotationCrop | null>(null);
  const [isExtractingFromDoc, setIsExtractingFromDoc] = useState<boolean>(false);
  const [imageAnnotationError, setImageAnnotationError] = useState<string | null>(null);
  const isOpenRef = useRef<boolean>(isOpen);
  isOpenRef.current = isOpen;
  const mobilePageButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    if (!isOpen || !currentPage) return;
    const btn = mobilePageButtonRefs.current[currentPage.id];
    if (btn && typeof btn.scrollIntoView === "function") {
      btn.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
        inline: "center",
      });
    }
  }, [isOpen, currentPage, currentPageIndex]);

  const selectedImageElement = useMemo(() => {
    if (!currentPage || !selectedImageId) return null;
    return (currentPage.imageElements || []).find((el) => el.id === selectedImageId) || null;
  }, [currentPage, selectedImageId]);

  const handleUploadImageFile = useCallback(
    async (file: File) => {
      if (!currentPage || !onAddImageElement) return;
      const targetPageId = currentPage.id;
      const nativeW = currentPage.croppedWidth || currentPage.originalWidth || 1200;
      const nativeH = currentPage.croppedHeight || currentPage.originalHeight || 1600;
      const existingCount = (currentPage.imageElements || []).length;

      setImageAnnotationError(null);
      const validation = await validateSignatureImageFile(file);
      if (!validation.isValid) {
        setImageAnnotationError(validation.error || "Invalid image file.");
        return;
      }

      try {
        const decoded = await decodeUploadedImageElementFile(file);
        if (!isOpenRef.current) {
          revokeObjectUrlSafely(decoded.previewUrl);
          return;
        }

        const newEl = createDefaultImageElement({
          sourceType: "upload",
          blob: decoded.blob,
          previewUrl: decoded.previewUrl,
          naturalWidth: decoded.naturalWidth,
          naturalHeight: decoded.naturalHeight,
          nativePageWidth: nativeW,
          nativePageHeight: nativeH,
          existingCount,
        });

        commitActiveTextEdit();
        setSelectedTextId(null);
        setIsExtractingFromDoc(false);
        setCroppingImageId(null);
        setDraftImageCrop(null);

        onAddImageElement(targetPageId, newEl);
        setSelectedImageId(newEl.id);
        setActiveTool("select");
      } catch (err) {
        setImageAnnotationError(
          err instanceof Error ? err.message : "Failed to decode uploaded image."
        );
      }
    },
    [currentPage, onAddImageElement, commitActiveTextEdit]
  );

  const handleReplaceSelectedImageFile = useCallback(
    async (elementId: string, file: File) => {
      if (!currentPage || !onUpdateImageElement) return;
      const targetPageId = currentPage.id;
      const existing = (currentPage.imageElements || []).find((el) => el.id === elementId);
      if (!existing) return;

      const nativeW = currentPage.croppedWidth || currentPage.originalWidth || 1200;
      const nativeH = currentPage.croppedHeight || currentPage.originalHeight || 1600;

      setImageAnnotationError(null);
      const validation = await validateSignatureImageFile(file);
      if (!validation.isValid) {
        setImageAnnotationError(validation.error || "Invalid image file.");
        return;
      }

      try {
        const decoded = await decodeUploadedImageElementFile(file);
        if (!isOpenRef.current) {
          revokeObjectUrlSafely(decoded.previewUrl);
          return;
        }

        const placement = computeReplacedImagePlacement(
          existing,
          decoded.naturalWidth,
          decoded.naturalHeight,
          nativeW,
          nativeH
        );

        setCroppingImageId(null);
        setDraftImageCrop(null);
        onUpdateImageElement(targetPageId, elementId, {
          sourceType: "upload",
          blob: decoded.blob,
          previewUrl: decoded.previewUrl,
          naturalWidth: decoded.naturalWidth,
          naturalHeight: decoded.naturalHeight,
          x: placement.x,
          y: placement.y,
          width: placement.width,
          height: placement.height,
          crop: undefined,
        });
      } catch (err) {
        setImageAnnotationError(
          err instanceof Error ? err.message : "Failed to decode replacement image."
        );
      }
    },
    [currentPage, onUpdateImageElement]
  );

  const handleToggleExtractFromDoc = useCallback(() => {
    commitActiveTextEdit();
    setSelectedTextId(null);
    setSelectedImageId(null);
    setCroppingImageId(null);
    setDraftImageCrop(null);
    setImageAnnotationError(null);
    setIsExtractingFromDoc((prev) => {
      const next = !prev;
      if (next) setActiveTool("image");
      return next;
    });
  }, [commitActiveTextEdit]);

  const handleExtractDocumentRegionComplete = useCallback(
    (
      nativeRect: { x: number; y: number; width: number; height: number },
      extracted: {
        blob: Blob;
        previewUrl: string;
        naturalWidth: number;
        naturalHeight: number;
      }
    ) => {
      if (!currentPage || !onAddImageElement || !isOpenRef.current) {
        revokeObjectUrlSafely(extracted.previewUrl);
        return;
      }

      const nativeW = currentPage.croppedWidth || currentPage.originalWidth || 1200;
      const nativeH = currentPage.croppedHeight || currentPage.originalHeight || 1600;
      const newEl = createDefaultImageElement({
        sourceType: "extract",
        blob: extracted.blob,
        previewUrl: extracted.previewUrl,
        naturalWidth: extracted.naturalWidth,
        naturalHeight: extracted.naturalHeight,
        nativePageWidth: nativeW,
        nativePageHeight: nativeH,
        placedRect: nativeRect,
      });

      onAddImageElement(currentPage.id, newEl);
      setIsExtractingFromDoc(false);
      setImageAnnotationError(null);
      setSelectedImageId(newEl.id);
      setActiveTool("select");
    },
    [currentPage, onAddImageElement]
  );

  const handleStartCropImage = useCallback(
    (elementId: string) => {
      if (!currentPage) return;
      const target = (currentPage.imageElements || []).find((el) => el.id === elementId);
      if (!target) return;

      commitActiveTextEdit();
      setSelectedTextId(null);
      setSelectedImageId(elementId);
      setCroppingImageId(elementId);
      setDraftImageCrop(
        target.crop
          ? { ...target.crop }
          : {
              x: 0,
              y: 0,
              width: Math.max(1, target.naturalWidth),
              height: Math.max(1, target.naturalHeight),
            }
      );
    },
    [currentPage, commitActiveTextEdit]
  );

  const handleApplyCropImage = useCallback(() => {
    if (!currentPage || !croppingImageId || !draftImageCrop || !onUpdateImageElement) {
      setCroppingImageId(null);
      setDraftImageCrop(null);
      return;
    }

    const target = (currentPage.imageElements || []).find((el) => el.id === croppingImageId);
    if (!target) {
      setCroppingImageId(null);
      setDraftImageCrop(null);
      return;
    }

    const nativeW = currentPage.croppedWidth || currentPage.originalWidth || 1200;
    const nativeH = currentPage.croppedHeight || currentPage.originalHeight || 1600;
    const result = applyNonDestructiveCropGeometry(target, draftImageCrop, nativeW, nativeH);

    onUpdateImageElement(currentPage.id, target.id, {
      crop: result.crop,
      x: result.x,
      y: result.y,
      width: result.width,
      height: result.height,
    });
    setCroppingImageId(null);
    setDraftImageCrop(null);
  }, [currentPage, croppingImageId, draftImageCrop, onUpdateImageElement]);

  const handleCancelCropImage = useCallback(() => {
    setCroppingImageId(null);
    setDraftImageCrop(null);
  }, []);

  const handleResetCropImage = useCallback(
    (elementId: string) => {
      if (!currentPage || !onUpdateImageElement) return;
      const target = (currentPage.imageElements || []).find((el) => el.id === elementId);
      if (!target || !target.crop) return;

      const nativeW = currentPage.croppedWidth || currentPage.originalWidth || 1200;
      const nativeH = currentPage.croppedHeight || currentPage.originalHeight || 1600;
      const restored = computeResetCropGeometry(target, nativeW, nativeH);

      setCroppingImageId(null);
      setDraftImageCrop(null);
      onUpdateImageElement(currentPage.id, elementId, {
        crop: undefined,
        x: restored.x,
        y: restored.y,
        width: restored.width,
        height: restored.height,
      });
    },
    [currentPage, onUpdateImageElement]
  );

  const handleDeleteImageElement = useCallback(
    (elementId: string) => {
      if (!currentPage || !onRemoveImageElement) return;
      if (croppingImageId === elementId) {
        setCroppingImageId(null);
        setDraftImageCrop(null);
      }
      if (selectedImageId === elementId) {
        setSelectedImageId(null);
      }
      onRemoveImageElement(currentPage.id, elementId);
    },
    [currentPage, croppingImageId, onRemoveImageElement, selectedImageId]
  );

  const handleDeleteTextElement = useCallback(
    (elementId: string) => {
      if (!currentPage || !onRemoveTextElement) return;
      if (editingSessionRef.current?.elementId === elementId) {
        editingSessionRef.current = null;
        setEditingTextId(null);
      }
      if (selectedTextId === elementId) {
        setSelectedTextId(null);
      }
      onRemoveTextElement(currentPage.id, elementId);
    },
    [currentPage, onRemoveTextElement, selectedTextId]
  );

  const selectedTextElement = useMemo(() => {
    if (!currentPage || !selectedTextId) return null;
    return (currentPage.textElements || []).find((el) => el.id === selectedTextId) || null;
  }, [currentPage, selectedTextId]);

  const handleSelectPageSafe = useCallback(
    (idx: number) => {
      commitActiveTextEdit();
      setSelectedTextId(null);
      setEditingTextId(null);
      setSelectedImageId(null);
      setCroppingImageId(null);
      setDraftImageCrop(null);
      setIsExtractingFromDoc(false);
      setImageAnnotationError(null);
      onSelectPage(idx);
    },
    [commitActiveTextEdit, onSelectPage]
  );

  const handleCloseSafe = useCallback(() => {
    commitActiveTextEdit();
    setSelectedTextId(null);
    setEditingTextId(null);
    setSelectedImageId(null);
    setCroppingImageId(null);
    setDraftImageCrop(null);
    setIsExtractingFromDoc(false);
    setImageAnnotationError(null);
    onClose();
  }, [commitActiveTextEdit, onClose]);

  const handleSelectToolSafe = useCallback(
    (tool: AnnotationToolType) => {
      commitActiveTextEdit();
      setCroppingImageId(null);
      setDraftImageCrop(null);
      setImageAnnotationError(null);
      if (tool !== "image") {
        setIsExtractingFromDoc(false);
      }
      if (tool === "eraser" || tool === "highlighter" || tool === "image") {
        setSelectedTextId(null);
        setSelectedImageId(null);
      }
      setActiveTool(tool);
    },
    [commitActiveTextEdit]
  );

  const handleUndoSafe = useCallback(() => {
    if (!currentPage) return;
    commitActiveTextEdit();
    setCroppingImageId(null);
    setDraftImageCrop(null);
    onUndoStroke(currentPage.id);
  }, [currentPage, commitActiveTextEdit, onUndoStroke]);

  const handleRedoSafe = useCallback(() => {
    if (!currentPage) return;
    commitActiveTextEdit();
    setCroppingImageId(null);
    setDraftImageCrop(null);
    onRedoStroke(currentPage.id);
  }, [currentPage, commitActiveTextEdit, onRedoStroke]);

  // Clear selection/edit state cleanly whenever modal closes
  useEffect(() => {
    if (!isOpen) {
      editingSessionRef.current = null;
      setSelectedTextId(null);
      setEditingTextId(null);
      setDraftText("");
      setSelectedImageId(null);
      setCroppingImageId(null);
      setDraftImageCrop(null);
      setIsExtractingFromDoc(false);
      setImageAnnotationError(null);
    }
  }, [isOpen]);

  // Keyboard navigation & shortcuts (preserving inline editing keys safely)
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement as HTMLElement | null;
      const activeTag = (activeEl?.tagName || "").toUpperCase();
      const isTextInputFocused =
        activeTag === "INPUT" || activeTag === "TEXTAREA" || activeTag === "SELECT";

      if (e.key === "Escape") {
        if (isExtractingFromDoc) {
          e.preventDefault();
          setIsExtractingFromDoc(false);
          return;
        }
        if (croppingImageId) {
          e.preventDefault();
          handleCancelCropImage();
          return;
        }
        if (editingTextId) {
          e.preventDefault();
          commitActiveTextEdit();
          return;
        }
        if (selectedTextId) {
          e.preventDefault();
          setSelectedTextId(null);
          return;
        }
        if (selectedImageId) {
          e.preventDefault();
          setSelectedImageId(null);
          return;
        }
        handleCloseSafe();
        return;
      }

      if (e.key === "Delete" || e.key === "Backspace") {
        if (
          selectedTextElement &&
          canDeleteSelectedTextFromKeyboard({
            selectedTextId,
            editingTextId,
            activeElementTagName: activeTag,
          })
        ) {
          e.preventDefault();
          handleDeleteTextElement(selectedTextElement.id);
          return;
        }
        if (
          selectedImageElement &&
          !editingTextId &&
          !croppingImageId &&
          !isTextInputFocused
        ) {
          e.preventDefault();
          handleDeleteImageElement(selectedImageElement.id);
        }
        return;
      }

      if ((e.key === "Enter" || e.key === "F2") && selectedTextElement && !editingTextId && !isTextInputFocused) {
        if (activeTag !== "BUTTON") {
          e.preventDefault();
          startEditText(selectedTextElement.id);
        }
        return;
      }

      // Defer Ctrl+Z / Ctrl+Y inside text inputs/textareas to browser text undo
      if (isTextInputFocused) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        if (!e.shiftKey && currentPage) {
          e.preventDefault();
          handleUndoSafe();
        } else if (e.shiftKey && currentPage) {
          e.preventDefault();
          handleRedoSafe();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y" && currentPage) {
        e.preventDefault();
        handleRedoSafe();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    isOpen,
    currentPage,
    selectedTextId,
    selectedTextElement,
    selectedImageId,
    selectedImageElement,
    editingTextId,
    croppingImageId,
    isExtractingFromDoc,
    commitActiveTextEdit,
    handleCancelCropImage,
    handleCloseSafe,
    handleDeleteImageElement,
    handleDeleteTextElement,
    startEditText,
    handleUndoSafe,
    handleRedoSafe,
  ]);

  const handlePrevPage = useCallback(() => {
    if (currentPageIndex > 0) {
      handleSelectPageSafe(currentPageIndex - 1);
    }
  }, [currentPageIndex, handleSelectPageSafe]);

  const handleNextPage = useCallback(() => {
    if (currentPageIndex < totalPages - 1) {
      handleSelectPageSafe(currentPageIndex + 1);
    }
  }, [currentPageIndex, totalPages, handleSelectPageSafe]);

  if (!isOpen || !currentPage) {
    return null;
  }

  const { canUndo, canRedo } = getPageHistoryAvailability(currentPage);
  const currentPageNativeWidth =
    currentPage.croppedWidth || currentPage.originalWidth || 1200;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative flex flex-col w-full h-screen h-[100dvh] sm:h-[94vh] sm:max-w-6xl sm:max-h-[920px] bg-slate-950 rounded-none sm:rounded-2xl border-0 sm:border sm:border-slate-800 shadow-2xl overflow-hidden">
        {/* 1. Compact Header: Title, Page Nav, Done, Close */}
        <div className="flex items-center justify-between gap-2 sm:gap-3 px-3 py-2 sm:px-4 sm:py-3 pt-[max(0.5rem,env(safe-area-inset-top))] sm:pt-3 bg-slate-900 border-b border-slate-800 z-30 shrink-0">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-blue-600/20 text-blue-400 flex items-center justify-center border border-blue-500/30 shrink-0">
              <Sliders className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <h3 className="text-xs sm:text-sm font-bold text-white truncate">
                  <span className="sm:hidden">Document Studio</span>
                  <span className="hidden sm:inline">Document Studio &amp; Annotations</span>
                </h3>
                <span className="px-1.5 sm:px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-semibold bg-blue-500/20 text-blue-400 border border-blue-500/30 shrink-0">
                  <span className="sm:hidden">{currentPageIndex + 1}/{totalPages}</span>
                  <span className="hidden sm:inline">Page {currentPageIndex + 1} of {totalPages}</span>
                </span>
              </div>
              <p className="text-[10px] sm:text-[11px] text-slate-400 truncate max-w-[140px] sm:max-w-md">
                {currentPage.name}
              </p>
            </div>
          </div>

          {/* Desktop Page Carousel / Thumbnail Strip */}
          <div className="hidden sm:flex items-center gap-1.5 overflow-x-auto py-0.5 scrollbar-thin">
            {pages.map((p, idx) => {
              const isActive = idx === currentPageIndex;
              const hasEdits = hasPageAnnotations(p, globalWatermark);

              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectPageSafe(idx)}
                  className={cn(
                    "relative group flex items-center gap-1.5 px-2 py-1 rounded-lg border text-xs font-medium transition-all shrink-0",
                    isActive
                      ? "bg-blue-600/30 border-blue-500 text-white shadow-xs ring-1 ring-blue-500/40"
                      : "bg-slate-850 hover:bg-slate-800 border-slate-700/80 text-slate-400 hover:text-slate-200"
                  )}
                  title={`Edit Page ${idx + 1}: ${p.name}`}
                >
                  <div className="w-5 h-6 bg-slate-900 rounded overflow-hidden flex items-center justify-center shrink-0">
                    {p.croppedThumbnailUrl || p.croppedPreviewUrl || p.thumbnailUrl ? (
                      <img
                        src={p.croppedThumbnailUrl || p.croppedPreviewUrl || p.thumbnailUrl}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <FileImage className="w-3 h-3 text-slate-500" />
                    )}
                  </div>

                  <span>P{idx + 1}</span>

                  {hasEdits && (
                    <CheckCircle2 className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Navigation Controls & Done / Close Buttons */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handlePrevPage}
              disabled={isFirstPage}
              className={cn(
                "p-1.5 rounded-lg border text-slate-300 transition-colors",
                isFirstPage
                  ? "opacity-30 cursor-not-allowed border-slate-800 bg-slate-900"
                  : "bg-slate-850 hover:bg-slate-800 border-slate-700 hover:text-white"
              )}
              title="Previous Page"
              aria-label="Previous Page"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleNextPage}
              disabled={isLastPage}
              className={cn(
                "p-1.5 rounded-lg border text-slate-300 transition-colors",
                isLastPage
                  ? "opacity-30 cursor-not-allowed border-slate-800 bg-slate-900"
                  : "bg-slate-850 hover:bg-slate-800 border-slate-700 hover:text-white"
              )}
              title="Next Page"
              aria-label="Next Page"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <div className="hidden sm:block h-4 w-[1px] bg-slate-800 mx-1" />

            <button
              type="button"
              onClick={handleCloseSafe}
              className="flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-xs transition-colors shrink-0"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Done</span>
            </button>

            <button
              type="button"
              onClick={handleCloseSafe}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0"
              title="Close Studio (Esc)"
              aria-label="Close Studio"
            >
              <X className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>
        </div>

        {/* 2. Mobile Single-Row Horizontally Scrollable Page Navigation */}
        <div className="flex sm:hidden items-center gap-1.5 px-3 py-1.5 bg-slate-900/95 border-b border-slate-800 overflow-x-auto scrollbar-none flex-nowrap shrink-0">
          {pages.map((p, idx) => {
            const isActive = idx === currentPageIndex;
            const hasEdits = hasPageAnnotations(p, globalWatermark);

            return (
              <button
                key={p.id}
                ref={(el) => {
                  mobilePageButtonRefs.current[p.id] = el;
                }}
                type="button"
                onClick={() => handleSelectPageSafe(idx)}
                className={cn(
                  "relative flex items-center gap-1.5 px-2 py-1 rounded-lg border text-[11px] font-medium transition-all shrink-0",
                  isActive
                    ? "bg-blue-600/30 border-blue-500 text-white ring-1 ring-blue-500/40"
                    : "bg-slate-850 border-slate-700/80 text-slate-400"
                )}
                title={`Edit Page ${idx + 1}: ${p.name}`}
              >
                <div className="w-4 h-5 bg-slate-900 rounded overflow-hidden flex items-center justify-center shrink-0">
                  {p.croppedThumbnailUrl || p.croppedPreviewUrl || p.thumbnailUrl ? (
                    <img
                      src={p.croppedThumbnailUrl || p.croppedPreviewUrl || p.thumbnailUrl}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <FileImage className="w-2.5 h-2.5 text-slate-500" />
                  )}
                </div>
                <span>P{idx + 1}</span>
                {hasEdits && (
                  <CheckCircle2 className="w-3 h-3 text-blue-400 shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        {/* 3. Modal Body: Large Flexible Document Preview Stage with Drawing Canvas */}
        <div className="relative flex-1 min-h-0 w-full overflow-hidden flex">
          <DocumentAnnotationCanvas
            key={currentPage.id}
            page={currentPage}
            activeTool={activeTool}
            eraserSize={eraserSize}
            eraserColor={eraserColor}
            highlighterSize={highlighterSize}
            highlighterColor={highlighterColor}
            highlighterOpacity={highlighterOpacity}
            globalEnhancements={globalEnhancements}
            globalColorFilter={globalColorFilter}
            globalWatermark={globalWatermark}
            onAddStroke={(stroke) => onAddStroke(currentPage.id, stroke)}
            onToggleApplyGlobalEdits={(val) =>
              onToggleApplyGlobalEdits?.(currentPage.id, val)
            }
            selectedTextId={selectedTextId}
            editingTextId={editingTextId}
            draftText={draftText}
            onSelectText={(elementId) => setSelectedTextId(elementId)}
            onStartEditText={startEditText}
            onChangeDraftText={handleChangeDraftText}
            onCommitTextEdit={commitActiveTextEdit}
            onUpdateTextElement={(elementId, updates, options) =>
              onUpdateTextElement?.(currentPage.id, elementId, updates, options)
            }
            onDeleteTextElement={handleDeleteTextElement}
            selectedImageId={selectedImageId}
            croppingImageId={croppingImageId}
            draftImageCrop={draftImageCrop}
            isExtractingFromDoc={isExtractingFromDoc}
            onSelectImage={(elementId) => setSelectedImageId(elementId)}
            onUpdateImageElement={(elementId, updates, options) =>
              onUpdateImageElement?.(currentPage.id, elementId, updates, options)
            }
            onDeleteImageElement={handleDeleteImageElement}
            onStartCropImage={handleStartCropImage}
            onChangeDraftImageCrop={setDraftImageCrop}
            onApplyCropImage={handleApplyCropImage}
            onCancelCropImage={handleCancelCropImage}
            onExtractDocumentRegionComplete={handleExtractDocumentRegionComplete}
            onExtractDocumentRegionError={(msg) => setImageAnnotationError(msg)}
          />
        </div>

        {/* Bottom Compact Editing Toolbar (Requirement 6) */}
        <DocumentEditToolbar
          activeTool={activeTool}
          onSelectTool={handleSelectToolSafe}
          globalEnhancements={globalEnhancements}
          onUpdateEnhancement={onUpdateEnhancement}
          onResetEnhancements={onResetEnhancements}
          globalColorFilter={globalColorFilter}
          onUpdateColorFilter={onUpdateColorFilter}
          onResetColorFilter={onResetColorFilter}
          applyGlobalEdits={currentPage.applyGlobalEdits ?? true}
          onToggleApplyGlobalEdits={(val) =>
            onToggleApplyGlobalEdits?.(currentPage.id, val)
          }
          eraserSize={eraserSize}
          onChangeEraserSize={setEraserSize}
          eraserColor={eraserColor}
          onChangeEraserColor={setEraserColor}
          highlighterSize={highlighterSize}
          onChangeHighlighterSize={setHighlighterSize}
          highlighterColor={highlighterColor}
          onChangeHighlighterColor={setHighlighterColor}
          highlighterOpacity={highlighterOpacity}
          onChangeHighlighterOpacity={setHighlighterOpacity}
          watermark={resolveEffectivePageWatermark(currentPage, globalWatermark)}
          watermarkScope={watermarkScope}
          totalPages={totalPages}
          hasGlobalWatermark={Boolean(globalWatermark?.enabled)}
          onChangeWatermarkScope={onChangeWatermarkScope}
          onUpdateWatermark={(wm) => {
            if (watermarkScope === "all" && onSetGlobalWatermark) {
              onSetGlobalWatermark(wm, true);
            } else {
              onSetWatermark(currentPage.id, wm);
            }
          }}
          onRemoveAllWatermarks={onRemoveAllWatermarks}
          selectedTextElement={selectedTextElement}
          isEditingText={Boolean(editingTextId)}
          pageNativeWidth={currentPageNativeWidth}
          onInsertText={handleInsertText}
          onUpdateSelectedText={(updates, options) => {
            if (!selectedTextElement || !onUpdateTextElement) return;
            onUpdateTextElement(currentPage.id, selectedTextElement.id, updates, options);
          }}
          onStartEditText={startEditText}
          onFinishEditText={commitActiveTextEdit}
          onDeleteSelectedText={handleDeleteTextElement}
          selectedImageElement={selectedImageElement}
          isExtractingFromDoc={isExtractingFromDoc}
          isCroppingImage={Boolean(croppingImageId)}
          imageAnnotationError={imageAnnotationError}
          onDismissImageError={() => setImageAnnotationError(null)}
          onUploadImageFile={handleUploadImageFile}
          onReplaceSelectedImageFile={handleReplaceSelectedImageFile}
          onToggleExtractFromDoc={handleToggleExtractFromDoc}
          onUpdateSelectedImage={(updates, options) => {
            if (!selectedImageElement || !onUpdateImageElement) return;
            onUpdateImageElement(currentPage.id, selectedImageElement.id, updates, options);
          }}
          onStartCropImage={handleStartCropImage}
          onApplyCropImage={handleApplyCropImage}
          onCancelCropImage={handleCancelCropImage}
          onResetCropImage={handleResetCropImage}
          onDeleteSelectedImage={handleDeleteImageElement}
          canUndo={canUndo}
          canRedo={canRedo}
          onUndo={handleUndoSafe}
          onRedo={handleRedoSafe}
          onResetPageEdits={() => {
            editingSessionRef.current = null;
            setSelectedTextId(null);
            setEditingTextId(null);
            setSelectedImageId(null);
            setCroppingImageId(null);
            setDraftImageCrop(null);
            setIsExtractingFromDoc(false);
            setImageAnnotationError(null);
            onClearStrokes(currentPage.id);
            onSetWatermark(currentPage.id, null);
          }}
        />
      </div>
    </div>
  );
};
