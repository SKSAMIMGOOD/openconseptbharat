"use client";

import React, { useState, useCallback, useMemo, useEffect, useRef } from "react";
import type {
  DesignDocument,
  DesignPage,
  DesignElement,
  ElementTransform,
} from "@/types/design-studio";
import type { ManualPrintItem } from "@/types/design-print-sheet";
import {
  updateElementInDocument,
  updateElementTransform,
  deleteElementFromDocument,
  duplicateElementInDocument,
  reorderElementLayer,
} from "@/lib/design-studio/template-foundation";
import {
  getPageDimensionsPt,
  calculateResponsiveFitScale,
} from "@/lib/design-studio/coordinate-converter";
import {
  applyDesignLanguageToDocument,
  ensureDocumentFontsLoaded,
  getFontForLanguage,
  requestFontFamily,
  type LanguageId,
} from "@/lib/design-studio/multilingual";
import { TransliterationProvider } from "@/components/question-paper-maker/transliteration/TransliterationProvider";
import { LanguageInputToolbar } from "@/components/question-paper-maker/transliteration/LanguageInputToolbar";
import { HistoryManager } from "@/lib/design-studio/history-manager";
import { ensureEditorFontsLoaded } from "@/lib/utils/editor-fonts";
import type { InMemoryAssetManager } from "@/lib/design-studio/asset-manager";
import { CanvasViewport } from "./CanvasViewport";
import { ObjectInsertionToolbar } from "./ObjectInsertionToolbar";
import { BordersPanel } from "./BordersPanel";
import { ElementsPanel } from "./ElementsPanel";
import { QuickCustomizePanel } from "./QuickCustomizePanel";
import { LetterheadOrganizationPanel } from "./LetterheadOrganizationPanel";
import { PropertiesPanel } from "./PropertiesPanel";
import { extractSmartFields } from "@/lib/design-studio/smart-fields";
import {
  STUDIO_FOCUS_RING,
  SIDEBAR_TAB_COLORS,
  getPageTabColorClasses,
} from "@/lib/design-studio/action-colors";
import { LayersPanel } from "./LayersPanel";
import { EditorNavigationToolbar } from "./EditorNavigationToolbar";
import { ExportPreviewModal } from "./ExportPreviewModal";
import { MultiCopyPrintSheetModal } from "./MultiCopyPrintSheetModal";
import { WeddingPageSetupControls } from "./WeddingPageSetupControls";
import { WeddingThemeModal } from "./WeddingThemeModal";
import {
  formatMmDisplay,
  matchWeddingPresetId,
  mmToInchesDisplay,
  resolveOrientedDimensionsMm,
  type WeddingPageSetupState,
} from "@/lib/design-studio/wedding-sizing";
import { resizeWeddingDocument } from "@/lib/design-studio/wedding-layout-adapter";
import { LETTERHEAD_PRESETS } from "@/constants/design-dimensions";
import {
  createCustomLetterheadPhysicalDimensions,
  getLetterheadShortPresetLabel,
  matchLetterheadPresetId,
} from "@/lib/design-studio/letterhead-sizing";
import { resizeLetterheadDocument } from "@/lib/design-studio/letterhead-layout-adapter";

export interface DesignEditorLayoutProps {
  /** The design document state */
  initialDocument: DesignDocument;
  /** In-memory asset manager instance */
  assetManager?: InMemoryAssetManager;
  /** Document change callback */
  onDocumentChange?: (doc: DesignDocument) => void;
  /** Maximum number of undo states kept in history */
  maxHistoryLimit?: number;
  /** Optional callback to return to the template catalog */
  onBackToGallery?: () => void;
  /** Optional label for the back-to-gallery button */
  backToGalleryLabel?: string;
  /** Hide default Export / Print Copies actions in toolbar */
  hideExportActions?: boolean;
  /** Optional primary action button label (e.g. "Confirm Master Design") */
  primaryActionLabel?: string;
  /** Optional primary action callback */
  onPrimaryAction?: () => void;
  /** Optional Manual Print Collection integration (ID cards) */
  collectionItems?: ManualPrintItem[];
  editingCollectionItemName?: string | null;
  onAddToPrintCollection?: (doc: DesignDocument) => void;
  onUpdateSavedCollectionItem?: (doc: DesignDocument) => void;
  onAddAsNewCollectionItem?: (doc: DesignDocument) => void;
  onCancelEditCollectionItem?: () => void;
  onEditCollectionItem?: (itemId: string) => void;
  onSetCollectionItemCopies?: (itemId: string, copies: number) => void;
  onRenameCollectionItem?: (itemId: string, displayName: string) => void;
  onRemoveCollectionItem?: (itemId: string) => void;
  onReorderCollectionItem?: (itemId: string, direction: "up" | "down") => void;
  onClearCollection?: () => void;
  onChooseAnotherIdTemplate?: () => void;
  openPrintSheetSignal?: number;
  /** Optional container class name */
  className?: string;
}

/**
 * Unified responsive workspace layout for Design Studio.
 * Integrates:
 * - Top navigation bar: Undo, Redo, Zoom controls, Document Title
 * - Left/Top side panel: Insertion tools & Layers management
 * - Center workspace: Interactive Konva canvas with auto-fit, wheel zoom & pan
 * - Right/Bottom side panel: Contextual Properties panel
 */
export const DesignEditorLayout: React.FC<DesignEditorLayoutProps> = ({
  initialDocument,
  assetManager,
  onDocumentChange,
  maxHistoryLimit = 50,
  onBackToGallery,
  backToGalleryLabel,
  hideExportActions = false,
  primaryActionLabel,
  onPrimaryAction,
  collectionItems = [],
  editingCollectionItemName = null,
  onAddToPrintCollection,
  onUpdateSavedCollectionItem,
  onAddAsNewCollectionItem,
  onCancelEditCollectionItem,
  onEditCollectionItem,
  onSetCollectionItemCopies,
  onRenameCollectionItem,
  onRemoveCollectionItem,
  onReorderCollectionItem,
  onClearCollection,
  onChooseAnotherIdTemplate,
  openPrintSheetSignal = 0,
  className = "",
}) => {
  useEffect(() => {
    ensureEditorFontsLoaded();
  }, []);

  // 1. History Manager instance ref
  const historyRef = useRef<HistoryManager>(
    new HistoryManager(initialDocument, maxHistoryLimit)
  );

  const [doc, setDoc] = useState<DesignDocument>(initialDocument);
  const [canUndo, setCanUndo] = useState<boolean>(false);
  const [canRedo, setCanRedo] = useState<boolean>(false);

  const [activePageId, setActivePageId] = useState<string>(
    initialDocument.pages[0]?.id || "page-1"
  );
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [zoom, setZoom] = useState<number>(1.0);
  const [viewportBounds, setViewportBounds] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });
  const initializedFitKeyRef = useRef<string | null>(null);
  const [showExportModal, setShowExportModal] = useState<boolean>(false);
  const [exportInitialFormat, setExportInitialFormat] = useState<"png" | "jpeg" | "pdf">("png");
  const [showPrintSheetModal, setShowPrintSheetModal] = useState<boolean>(false);
  const [showWeddingThemeModal, setShowWeddingThemeModal] = useState<boolean>(false);
  const [showResizeModal, setShowResizeModal] = useState<boolean>(false);
  const [resizeDraft, setResizeDraft] = useState<WeddingPageSetupState>(() => ({
    presetId: matchWeddingPresetId(initialDocument.dimensions),
    dimensions: { ...initialDocument.dimensions },
    orientation: initialDocument.orientation,
    pageCount: initialDocument.pages.length > 1 ? 2 : 1,
    displayUnit: "in",
  }));
  const [isResizeValid, setIsResizeValid] = useState<boolean>(true);
  const [showTypingToolbar, setShowTypingToolbar] = useState<boolean>(false);
  const [leftSidebarTab, setLeftSidebarTab] = useState<"objects" | "borders" | "elements">("objects");
  const [editorMode, setEditorMode] = useState<"quick" | "advanced">(() =>
    (initialDocument.category === "project-cover" ||
      initialDocument.category === "letterhead") &&
    extractSmartFields(initialDocument).length > 0
      ? "quick"
      : "advanced"
  );
  const [cropEditingState, setCropEditingState] = useState<{
    elementId: string;
    snapshot: DesignDocument;
  } | null>(null);
  const [pendingLanguageConfirm, setPendingLanguageConfirm] = useState<{
    targetLang: LanguageId;
    skippedCount: number;
  } | null>(null);

  const designLanguage: LanguageId = doc.metadata.designLanguage || "en";
  const typingLanguage: LanguageId = doc.metadata.typingLanguage || "en";

  useEffect(() => {
    void ensureDocumentFontsLoaded(doc, designLanguage);
  }, [doc, designLanguage]);

  const isProjectCover = doc.category === "project-cover";
  const isLetterhead = doc.category === "letterhead";
  const isFullPageDocument = isProjectCover || isLetterhead;

  const computeFitZoom = useCallback(
    (bounds: { width: number; height: number }) => {
      if (bounds.width <= 0 || bounds.height <= 0) return 1.0;
      const { widthPt, heightPt } = getPageDimensionsPt(doc.dimensions, doc.orientation);
      const fitScale = calculateResponsiveFitScale(
        widthPt,
        heightPt,
        bounds.width,
        bounds.height,
        28
      );
      const fitZoom = fitScale / (96 / 72);
      return Math.max(0.2, Math.min(4.0, Number(fitZoom.toFixed(2))));
    },
    [doc.dimensions, doc.orientation]
  );

  const docFitKey = `${doc.id}:${doc.dimensions.widthMm}x${doc.dimensions.heightMm}:${doc.orientation}`;

  useEffect(() => {
    if (viewportBounds.width <= 0 || viewportBounds.height <= 0) return;
    if (initializedFitKeyRef.current === docFitKey) return;
    initializedFitKeyRef.current = docFitKey;
    setZoom(computeFitZoom(viewportBounds));
  }, [viewportBounds, docFitKey, computeFitZoom]);

  const handleZoomFit = useCallback(() => {
    if (viewportBounds.width > 0 && viewportBounds.height > 0) {
      setZoom(computeFitZoom(viewportBounds));
    } else {
      setZoom(1.0);
    }
  }, [viewportBounds, computeFitZoom]);

  useEffect(() => {
    if (openPrintSheetSignal > 0 && !hideExportActions && !isFullPageDocument) {
      setShowPrintSheetModal(true);
    }
  }, [openPrintSheetSignal, hideExportActions, isFullPageDocument]);

  // Sync undo/redo availability state
  const syncHistoryState = useCallback(() => {
    if (historyRef.current) {
      setCanUndo(historyRef.current.canUndo());
      setCanRedo(historyRef.current.canRedo());
    }
  }, []);

  // Commit document change and register history entry
  const commitDocChange = useCallback(
    (newDoc: DesignDocument) => {
      setDoc(newDoc);
      historyRef.current.pushState(newDoc);
      syncHistoryState();
      onDocumentChange?.(newDoc);
    },
    [onDocumentChange, syncHistoryState]
  );

  // Undo Handler
  const handleUndo = useCallback(() => {
    const prevDoc = historyRef.current.undo();
    if (prevDoc) {
      setDoc(prevDoc);
      syncHistoryState();
      onDocumentChange?.(prevDoc);
      // Validate whether current selectedElementId still exists in restored page
      const page = prevDoc.pages.find((p) => p.id === activePageId) || prevDoc.pages[0];
      if (selectedElementId && page && !page.elements.some((el) => el.id === selectedElementId)) {
        setSelectedElementId(null);
      }
    }
  }, [activePageId, onDocumentChange, selectedElementId, syncHistoryState]);

  // Redo Handler
  const handleRedo = useCallback(() => {
    const nextDoc = historyRef.current.redo();
    if (nextDoc) {
      setDoc(nextDoc);
      syncHistoryState();
      onDocumentChange?.(nextDoc);
    }
  }, [onDocumentChange, syncHistoryState]);

  // 2. Global Keyboard Shortcuts: Ctrl+Z (Undo), Ctrl+Y / Ctrl+Shift+Z (Redo), Delete / Backspace
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept if user is typing inside an input or textarea
      const targetTag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (targetTag === "input" || targetTag === "textarea" || targetTag === "select") {
        return;
      }

      const isMac = typeof navigator !== "undefined" && navigator.platform?.toUpperCase().indexOf("MAC") >= 0;
      const cmdOrCtrl = isMac ? e.metaKey : e.ctrlKey;

      if (cmdOrCtrl && !e.shiftKey && e.key.toLowerCase() === "z") {
        e.preventDefault();
        handleUndo();
      } else if (
        (cmdOrCtrl && e.shiftKey && e.key.toLowerCase() === "z") ||
        (cmdOrCtrl && e.key.toLowerCase() === "y")
      ) {
        e.preventDefault();
        handleRedo();
      } else if (cmdOrCtrl && (e.key === "=" || e.key === "+")) {
        e.preventDefault();
        setZoom((z) => Math.min(4.0, Number((z + 0.15).toFixed(2))));
      } else if (cmdOrCtrl && (e.key === "-" || e.key === "_")) {
        e.preventDefault();
        setZoom((z) => Math.max(0.2, Number((z - 0.15).toFixed(2))));
      } else if (cmdOrCtrl && e.key === "0") {
        e.preventDefault();
        setZoom(1.0);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleUndo, handleRedo]);

  const activePage: DesignPage | undefined = useMemo(
    () => doc.pages.find((p) => p.id === activePageId) || doc.pages[0],
    [doc.pages, activePageId]
  );

  const selectedElement: DesignElement | null = useMemo(() => {
    if (!selectedElementId || !activePage) return null;
    return activePage.elements.find((el) => el.id === selectedElementId) || null;
  }, [activePage, selectedElementId]);

  // 3. Transform Updates from Canvas Stage (Committed on DragEnd / TransformEnd)
  const handleUpdateTransform = useCallback(
    (elementId: string, transform: Partial<ElementTransform>) => {
      let updated = updateElementTransform(doc, activePage.id, elementId, transform);
      const targetEl = activePage?.elements.find((el) => el.id === elementId);
      if (targetEl?.elementSource === "template" && !targetEl.userModified) {
        updated = updateElementInDocument(updated, activePage.id, elementId, {
          userModified: true,
        });
      }
      commitDocChange(updated);
    },
    [doc, activePage?.id, activePage?.elements, commitDocChange]
  );

  // 4. Generic Element Property Updates
  const handleUpdateElement = useCallback(
    (elementId: string, updates: Partial<DesignElement>) => {
      const colorChanged =
        "fill" in updates || "stroke" in updates || "borderColor" in updates;
      const targetEl = activePage?.elements.find((el) => el.id === elementId);
      const shouldMarkModified =
        targetEl?.elementSource === "template" &&
        !targetEl.userModified &&
        ("fill" in updates ||
          "stroke" in updates ||
          "borderColor" in updates ||
          "opacity" in updates ||
          "visible" in updates ||
          "locked" in updates);

      const finalUpdates: Partial<DesignElement> = {
        ...updates,
        ...(colorChanged && !("themeLocked" in updates) ? { themeLocked: true } : {}),
        ...(shouldMarkModified ? { userModified: true } : {}),
      };
      const updated = updateElementInDocument(doc, activePage.id, elementId, finalUpdates);
      commitDocChange(updated);
    },
    [doc, activePage?.id, activePage?.elements, commitDocChange]
  );

  // 5. Delete Element
  const handleDeleteElement = useCallback(
    (elementId: string) => {
      const updated = deleteElementFromDocument(doc, activePage.id, elementId);
      commitDocChange(updated);
      if (selectedElementId === elementId) {
        setSelectedElementId(null);
      }
    },
    [doc, activePage?.id, selectedElementId, commitDocChange]
  );

  // 6. Duplicate Element
  const handleDuplicateElement = useCallback(
    (elementId: string) => {
      const { document: updated, element } = duplicateElementInDocument(doc, activePage.id, elementId);
      commitDocChange(updated);
      if (element) {
        setSelectedElementId(element.id);
      }
    },
    [doc, activePage?.id, commitDocChange]
  );

  // 7. Layer Reorder
  const handleReorderLayer = useCallback(
    (elementId: string, direction: "up" | "down" | "top" | "bottom") => {
      const updated = reorderElementLayer(doc, activePage.id, elementId, direction);
      commitDocChange(updated);
    },
    [doc, activePage?.id, commitDocChange]
  );

  // 8. Layer Renaming
  const handleRenameElement = useCallback(
    (elementId: string, newName: string) => {
      handleUpdateElement(elementId, { name: newName });
    },
    [handleUpdateElement]
  );

  // 9. Layer Visibility Toggle
  const handleToggleVisibility = useCallback(
    (elementId: string, visible: boolean) => {
      handleUpdateElement(elementId, { visible });
      if (!visible && selectedElementId === elementId) {
        setSelectedElementId(null);
      }
    },
    [handleUpdateElement, selectedElementId]
  );

  // 10. Layer Lock Toggle
  const handleToggleLock = useCallback(
    (elementId: string, locked: boolean) => {
      handleUpdateElement(elementId, { locked });
      if (locked && selectedElementId === elementId) {
        setSelectedElementId(null);
      }
    },
    [handleUpdateElement, selectedElementId]
  );

  // 11. Mouse Wheel Zoom in Workspace Canvas
  const handleWorkspaceWheel = useCallback((e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.08 : -0.08;
      setZoom((z) => Math.max(0.2, Math.min(4.0, Number((z + delta).toFixed(2)))));
    }
  }, []);

  // 12. Independent Design Language & Typing Language Handlers
  const handleChangeDesignLanguage = useCallback(
    (nextLang: LanguageId) => {
      void requestFontFamily(getFontForLanguage(nextLang));
      const { document: nextDoc, skippedCustomCount } = applyDesignLanguageToDocument(
        doc,
        nextLang,
        "untouched-only"
      );
      commitDocChange(nextDoc);
      if (skippedCustomCount > 0) {
        setPendingLanguageConfirm({ targetLang: nextLang, skippedCount: skippedCustomCount });
      } else {
        setPendingLanguageConfirm(null);
      }
    },
    [doc, commitDocChange]
  );

  const handleConfirmReplaceCustomLabels = useCallback(() => {
    if (!pendingLanguageConfirm) return;
    const { document: nextDoc } = applyDesignLanguageToDocument(
      doc,
      pendingLanguageConfirm.targetLang,
      "replace-all"
    );
    commitDocChange(nextDoc);
    setPendingLanguageConfirm(null);
  }, [doc, pendingLanguageConfirm, commitDocChange]);

  // 13. Edit Crop & Replace Image Handlers
  const handleEnterCropMode = useCallback(
    (elementId: string) => {
      setCropEditingState({ elementId, snapshot: doc });
    },
    [doc]
  );

  const handleUpdateImageCropOffset = useCallback(
    (elementId: string, offsetX: number, offsetY: number) => {
      setDoc((prev) =>
        updateElementInDocument(prev, activePage.id, elementId, {
          imageOffsetX: offsetX,
          imageOffsetY: offsetY,
        })
      );
    },
    [activePage?.id]
  );

  const handleApplyCrop = useCallback(() => {
    if (!cropEditingState) return;
    commitDocChange(doc);
    setCropEditingState(null);
  }, [cropEditingState, doc, commitDocChange]);

  const handleCancelCrop = useCallback(() => {
    if (!cropEditingState) return;
    setDoc(cropEditingState.snapshot);
    onDocumentChange?.(cropEditingState.snapshot);
    setCropEditingState(null);
  }, [cropEditingState, onDocumentChange]);

  const handleResetCrop = useCallback(
    (elementId: string) => {
      const updated = updateElementInDocument(doc, activePage.id, elementId, {
        imageZoom: 100,
        imageOffsetX: 0,
        imageOffsetY: 0,
      });
      if (cropEditingState?.elementId === elementId) {
        setDoc(updated);
      } else {
        commitDocChange(updated);
      }
    },
    [doc, activePage?.id, cropEditingState, commitDocChange]
  );

  const handleReplaceImage = useCallback(
    async (elementId: string, file: File) => {
      if (!activePage) return;
      let newAsset;
      if (assetManager) {
        newAsset = await assetManager.ingestImageFile(file);
      } else {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ""));
          reader.onerror = () => reject(new Error("Failed to read file"));
          reader.readAsDataURL(file);
        });
        newAsset = {
          id: `asset-${Date.now().toString(36)}`,
          name: file.name,
          type: "image" as const,
          mimeType: file.type || "image/png",
          url: dataUrl,
          width: 400,
          height: 400,
        };
      }
      const docWithAsset: DesignDocument = {
        ...doc,
        assets: { ...doc.assets, [newAsset.id]: newAsset },
      };
      const updated = updateElementInDocument(docWithAsset, activePage.id, elementId, {
        assetId: newAsset.id,
        isPlaceholder: false,
        imageZoom: 100,
        imageOffsetX: 0,
        imageOffsetY: 0,
      });
      commitDocChange(updated);
    },
    [doc, activePage, assetManager, commitDocChange]
  );

  const handleChangeTypingLanguage = useCallback(
    (nextLang: LanguageId) => {
      void requestFontFamily(getFontForLanguage(nextLang));
      const updatedDoc: DesignDocument = {
        ...doc,
        metadata: {
          ...doc.metadata,
          typingLanguage: nextLang,
          updatedAt: new Date().toISOString(),
        },
      };
      commitDocChange(updatedDoc);
    },
    [doc, commitDocChange]
  );

  return (
    <TransliterationProvider
      typingLanguage={typingLanguage}
      onChangeTypingLanguage={handleChangeTypingLanguage}
    >
    <div
      className={`flex flex-col h-full min-h-[540px] lg:min-h-0 w-full bg-surface-100 dark:bg-surface-950 text-surface-900 dark:text-surface-100 select-none overflow-hidden ${className}`}
      data-testid="design-editor-layout"
    >
      {/* 1. TOP NAVIGATION TOOLBAR: Undo, Redo, Zoom Controls */}
      <EditorNavigationToolbar
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={handleUndo}
        onRedo={handleRedo}
        zoom={zoom}
        onZoomIn={() => setZoom((z) => Math.min(4.0, Number((z + 0.15).toFixed(2))))}
        onZoomOut={() => setZoom((z) => Math.max(0.2, Number((z - 0.15).toFixed(2))))}
        onZoomReset={() => setZoom(1.0)}
        onZoomFit={handleZoomFit}
        onBackToGallery={onBackToGallery}
        backToGalleryLabel={backToGalleryLabel}
        onResizeDesign={
          doc.category === "wedding-card" || doc.category === "letterhead"
            ? () => {
                setResizeDraft({
                  presetId:
                    doc.category === "letterhead"
                      ? matchLetterheadPresetId(doc.dimensions)
                      : matchWeddingPresetId(doc.dimensions),
                  dimensions: { ...doc.dimensions },
                  orientation: doc.orientation,
                  pageCount: doc.pages.length > 1 ? 2 : 1,
                  displayUnit: doc.category === "letterhead" ? "mm" : "in",
                });
                setIsResizeValid(true);
                setShowResizeModal(true);
              }
            : undefined
        }
        onApplyDecorativeTheme={
          doc.category === "wedding-card"
            ? () => setShowWeddingThemeModal(true)
            : undefined
        }
        hideExportActions={hideExportActions}
        primaryActionLabel={primaryActionLabel}
        onPrimaryAction={onPrimaryAction}
        onAddToPrintCollection={
          doc.category === "id-card" && onAddToPrintCollection
            ? () => onAddToPrintCollection(doc)
            : undefined
        }
        printCollectionCount={collectionItems.length}
        editingCollectionItemName={editingCollectionItemName}
        onUpdateSavedCollectionItem={
          onUpdateSavedCollectionItem ? () => onUpdateSavedCollectionItem(doc) : undefined
        }
        onAddAsNewCollectionItem={
          onAddAsNewCollectionItem ? () => onAddAsNewCollectionItem(doc) : undefined
        }
        onCancelEditCollectionItem={onCancelEditCollectionItem}
        onExport={
          hideExportActions
            ? undefined
            : () => {
                setExportInitialFormat("png");
                setShowExportModal(true);
              }
        }
        onPrintMultiple={
          hideExportActions || isFullPageDocument ? undefined : () => setShowPrintSheetModal(true)
        }
        printButtonLabel={doc.category === "wedding-card" ? "Print Setup" : undefined}
        printButtonTitle={
          doc.category === "wedding-card"
            ? "Wedding Card Print Setup (Original Size, Fit to Paper, Multi-Copy)"
            : undefined
        }
        onDownloadPdf={
          hideExportActions || !isFullPageDocument
            ? undefined
            : () => {
                setExportInitialFormat("pdf");
                setShowExportModal(true);
              }
        }
        documentTitle={doc.metadata.title}
        designLanguage={designLanguage}
        onChangeDesignLanguage={handleChangeDesignLanguage}
        showTypingToolbar={showTypingToolbar}
        onToggleTypingToolbar={() => setShowTypingToolbar((v) => !v)}
        activeLeftTab={leftSidebarTab}
        onSelectLeftTab={(tab) => {
          setEditorMode("advanced");
          setLeftSidebarTab(tab);
        }}
        editorMode={editorMode}
        quickEditLabel={isLetterhead ? "Organization Details" : undefined}
        onChangeEditorMode={setEditorMode}
      />

      {/* Optional Typing Language & Phonetic Input Bar */}
      {showTypingToolbar && (
        <div className="px-3 py-1.5 bg-surface-50 dark:bg-surface-900/90 border-b border-surface-200 dark:border-surface-800">
          <LanguageInputToolbar />
        </div>
      )}

      {/* Safe Language Switching Confirmation Banner */}
      {pendingLanguageConfirm && (
        <div className="px-3 py-2 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-800 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900 dark:text-amber-200">
          <span>
            Updated untouched template labels. {pendingLanguageConfirm.skippedCount} customized text field(s) were preserved.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleConfirmReplaceCustomLabels}
              className="px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-700 text-white font-semibold"
            >
              Replace Customized Labels Too
            </button>
            <button
              type="button"
              onClick={() => setPendingLanguageConfirm(null)}
              className="px-2.5 py-1 rounded border border-amber-300 dark:border-amber-700 hover:bg-amber-100 dark:hover:bg-amber-900/40 font-medium"
            >
              Keep My Text
            </button>
          </div>
        </div>
      )}

      {/* 2. MAIN WORKSPACE AREA: Sidebars + Center Canvas */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
        {/* LEFT SIDEBAR: Quick Edit OR Advanced Tools, Borders, Elements & Layers */}
        <aside className="w-full lg:w-80 flex-shrink-0 flex flex-col gap-3 p-3 bg-white dark:bg-surface-900 border-b lg:border-b-0 lg:border-r border-surface-200 dark:border-surface-800 overflow-y-auto max-h-[420px] lg:max-h-full">
          {editorMode === "quick" ? (
            isLetterhead ? (
              <LetterheadOrganizationPanel
                document={doc}
                assetManager={assetManager}
                onLiveDocumentChange={(nextDoc) => {
                  setDoc(nextDoc);
                  onDocumentChange?.(nextDoc);
                }}
                onCommitDocumentChange={commitDocChange}
                onSwitchToAdvanced={() => setEditorMode("advanced")}
              />
            ) : (
              <QuickCustomizePanel
                document={doc}
                onLiveDocumentChange={(nextDoc) => {
                  setDoc(nextDoc);
                  onDocumentChange?.(nextDoc);
                }}
                onCommitDocumentChange={commitDocChange}
                onReplaceImageElement={handleReplaceImage}
                onSwitchToAdvanced={() => setEditorMode("advanced")}
              />
            )
          ) : (
            <>
              {/* Sidebar Mode Tabs */}
          <div className="grid grid-cols-3 gap-1 bg-surface-100 dark:bg-surface-800 p-1 rounded-lg">
            {(
              [
                ["objects", "Objects"],
                ["borders", "Borders"],
                ["elements", "Elements"],
              ] as const
            ).map(([tabId, label]) => (
              <button
                key={tabId}
                type="button"
                aria-pressed={leftSidebarTab === tabId}
                onClick={() => setLeftSidebarTab(tabId)}
                className={`py-1 px-2 rounded-md text-[11px] font-semibold transition-colors ${STUDIO_FOCUS_RING} ${
                  leftSidebarTab === tabId
                    ? SIDEBAR_TAB_COLORS[tabId].active
                    : SIDEBAR_TAB_COLORS[tabId].inactive
                }`}
                data-testid={`left-tab-${tabId}`}
              >
                {label}
              </button>
            ))}
          </div>

          {leftSidebarTab === "borders" && (
            <BordersPanel
              document={doc}
              activePage={activePage}
              onDocumentChange={commitDocChange}
            />
          )}

          {leftSidebarTab === "elements" && (
            <ElementsPanel
              document={doc}
              activePage={activePage}
              onDocumentChange={commitDocChange}
              onSelectElement={(id) => setSelectedElementId(id)}
            />
          )}

          {leftSidebarTab === "objects" && (
            <>
              {/* Object Insertion Toolbar */}
              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] font-semibold text-surface-400 uppercase tracking-wider px-1">
                  Insert Objects
                </span>
                <ObjectInsertionToolbar
                  document={doc}
                  activePageId={activePage.id}
                  assetManager={assetManager}
                  onDocumentChange={commitDocChange}
                  onSelectElement={(id) => setSelectedElementId(id)}
                />
              </div>

              {/* Page Switcher (if multi-page) */}
              {doc.pages.length > 1 && (
                <div className="flex flex-col gap-1.5 border-t border-surface-100 dark:border-surface-800 pt-2.5">
                  <span className="text-[11px] font-semibold text-surface-400 uppercase tracking-wider px-1">
                    Pages
                  </span>
                  <div className="flex items-center gap-1.5">
                    {doc.pages.map((p, idx) => (
                      <button
                        key={p.id}
                        type="button"
                        aria-pressed={p.id === activePage.id}
                        onClick={() => {
                          setActivePageId(p.id);
                          setSelectedElementId(null);
                        }}
                        className={`flex-1 py-1.5 px-2 text-xs font-medium rounded border transition-colors ${STUDIO_FOCUS_RING} ${getPageTabColorClasses(
                          idx,
                          p.id === activePage.id
                        )}`}
                      >
                        {p.name || `Page ${idx + 1}`}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Layers Management Panel */}
              <div className="flex flex-col gap-1.5 border-t border-surface-100 dark:border-surface-800 pt-2.5 flex-1">
                <LayersPanel
                  elements={activePage.elements}
                  selectedElementId={selectedElementId}
                  onSelectElement={(id) => setSelectedElementId(id)}
                  onRenameElement={handleRenameElement}
                  onToggleVisibility={handleToggleVisibility}
                  onToggleLock={handleToggleLock}
                  onReorderLayer={handleReorderLayer}
                  onDeleteElement={handleDeleteElement}
                  onDuplicateElement={handleDuplicateElement}
                />
              </div>
            </>
          )}
            </>
          )}
        </aside>

        {/* CENTER WORKSPACE: Interactive Konva Canvas Viewport */}
        <main
          className="flex-1 flex flex-col relative min-w-0 min-h-0 bg-surface-100/80 dark:bg-surface-950 overflow-hidden"
          onWheel={handleWorkspaceWheel}
        >
          <CanvasViewport
            page={activePage}
            dimensions={doc.dimensions}
            orientation={doc.orientation}
            assets={doc.assets}
            zoom={zoom}
            fitToContainer={false}
            onViewportResize={setViewportBounds}
            selectedElementId={selectedElementId}
            cropEditingElementId={cropEditingState?.elementId || null}
            onSelectElement={(id) => {
              if (cropEditingState && id !== cropEditingState.elementId) {
                setCropEditingState(null);
              }
              setSelectedElementId(id);
            }}
            onUpdateElementTransform={handleUpdateTransform}
            onUpdateElementText={(id, newText) => handleUpdateElement(id, { text: newText })}
            onUpdateImageCropOffset={handleUpdateImageCropOffset}
          />
        </main>

        {/* RIGHT SIDEBAR: Contextual Properties Panel (in Advanced Design mode) */}
        {editorMode === "advanced" && (
          <aside className="w-full lg:w-72 flex-shrink-0 p-3 bg-white dark:bg-surface-900 border-t lg:border-t-0 lg:border-l border-surface-200 dark:border-surface-800 overflow-y-auto max-h-[350px] lg:max-h-full">
            <PropertiesPanel
              element={selectedElement}
              onUpdateElement={handleUpdateElement}
              onUpdateTransform={handleUpdateTransform}
              onDuplicateElement={handleDuplicateElement}
              onDeleteElement={handleDeleteElement}
              onReplaceImage={handleReplaceImage}
              isCropEditing={Boolean(selectedElement && cropEditingState?.elementId === selectedElement.id)}
              onEnterCropMode={handleEnterCropMode}
              onApplyCrop={handleApplyCrop}
              onCancelCrop={handleCancelCrop}
              onResetCrop={handleResetCrop}
            />
          </aside>
        )}
      </div>

      {/* 3. EXPORT PREVIEW MODAL */}
      <ExportPreviewModal
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
        document={doc}
        initialFormat={exportInitialFormat}
      />

      {/* 4. MULTI-COPY PRINT SHEET MODAL */}
      <MultiCopyPrintSheetModal
        isOpen={showPrintSheetModal}
        onClose={() => setShowPrintSheetModal(false)}
        document={doc}
        collectionItems={collectionItems}
        onAddCurrentCard={
          onAddToPrintCollection ? () => onAddToPrintCollection(doc) : undefined
        }
        onEditCollectionItem={(itemId) => {
          setShowPrintSheetModal(false);
          onEditCollectionItem?.(itemId);
        }}
        onSetCollectionItemCopies={onSetCollectionItemCopies}
        onRenameCollectionItem={onRenameCollectionItem}
        onRemoveCollectionItem={onRemoveCollectionItem}
        onReorderCollectionItem={onReorderCollectionItem}
        onClearCollection={onClearCollection}
        onReuseCurrentDesign={() => setShowPrintSheetModal(false)}
        onChooseAnotherTemplate={
          onChooseAnotherIdTemplate
            ? () => {
                setShowPrintSheetModal(false);
                onChooseAnotherIdTemplate();
              }
            : undefined
        }
      />
      {/* 5. WEDDING CARD APPLY DECORATIVE THEME MODAL */}
      {showWeddingThemeModal && doc.category === "wedding-card" && activePage && (
        <WeddingThemeModal
          isOpen={showWeddingThemeModal}
          onClose={() => setShowWeddingThemeModal(false)}
          document={doc}
          activePageId={activePage.id}
          onApplyTheme={commitDocChange}
        />
      )}

      {/* 6. WEDDING CARD & LETTERHEAD RESIZE DESIGN MODAL */}
      {showResizeModal && (doc.category === "wedding-card" || doc.category === "letterhead") && (() => {
        const isLetterheadResize = doc.category === "letterhead";
        const currentOriented = resolveOrientedDimensionsMm(doc.dimensions, doc.orientation);
        const proposedOriented = resolveOrientedDimensionsMm(
          resizeDraft.dimensions,
          resizeDraft.orientation
        );
        const proposedAspect =
          proposedOriented.widthMm / Math.max(1, proposedOriented.heightMm);
        const isExtremeAspect = proposedAspect < 0.4 || proposedAspect > 2.5;

        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-labelledby="wedding-resize-modal-title"
            data-testid="wedding-resize-modal"
            onClick={() => setShowResizeModal(false)}
          >
            <div
              className="bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-2xl shadow-2xl w-full max-w-2xl p-5 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-surface-200 dark:border-surface-800 pb-3">
                <div>
                  <h2
                    id="wedding-resize-modal-title"
                    className="text-base font-bold text-surface-900 dark:text-white"
                  >
                    {isLetterheadResize ? "Resize Letterhead Design" : "Resize Wedding Card Design"}
                  </h2>
                  <p className="text-xs text-surface-500 dark:text-surface-400">
                    Choose a standard or custom page size and orientation. All your text, images, and layers are preserved.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowResizeModal(false)}
                  className="px-2.5 py-1 text-xs font-medium rounded-lg text-surface-500 hover:bg-surface-100 dark:hover:bg-surface-800"
                >
                  Close
                </button>
              </div>

              <WeddingPageSetupControls
                value={resizeDraft}
                onChange={setResizeDraft}
                showPageCount={false}
                heading="Proposed Page Size & Orientation"
                onValidityChange={setIsResizeValid}
                presets={isLetterheadResize ? LETTERHEAD_PRESETS : undefined}
                createCustomDimensions={
                  isLetterheadResize ? createCustomLetterheadPhysicalDimensions : undefined
                }
                getPresetLabel={
                  isLetterheadResize
                    ? (p) => getLetterheadShortPresetLabel(p.id, p.name)
                    : undefined
                }
              />

              {/* Current vs Proposed Dimension Comparison */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-surface-50 dark:bg-surface-950 border border-surface-200 dark:border-surface-800">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-surface-400">
                    Current Size
                  </div>
                  <div className="font-bold text-surface-900 dark:text-white mt-0.5">
                    {formatMmDisplay(currentOriented.widthMm)} × {formatMmDisplay(currentOriented.heightMm)} mm
                  </div>
                  <div className="text-surface-500 dark:text-surface-400">
                    {mmToInchesDisplay(currentOriented.widthMm)} × {mmToInchesDisplay(currentOriented.heightMm)} in •{" "}
                    <span className="capitalize">{doc.orientation}</span>
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-brand-50/50 dark:bg-brand-950/30 border border-brand-200 dark:border-brand-800">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-400">
                    Proposed Size
                  </div>
                  <div className="font-bold text-surface-900 dark:text-white mt-0.5">
                    {formatMmDisplay(proposedOriented.widthMm)} × {formatMmDisplay(proposedOriented.heightMm)} mm
                  </div>
                  <div className="text-surface-600 dark:text-surface-300">
                    {mmToInchesDisplay(proposedOriented.widthMm)} × {mmToInchesDisplay(proposedOriented.heightMm)} in •{" "}
                    <span className="capitalize">{resizeDraft.orientation}</span>
                  </div>
                </div>
              </div>

              {isExtremeAspect && (
                <div
                  className="p-3 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/60 text-amber-900 dark:text-amber-100 text-xs"
                  role="alert"
                  data-testid="wedding-resize-extreme-aspect-notice"
                >
                  Extreme aspect ratio detected. A safe proportional fallback will be applied; please review text spacing after resizing.
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-surface-200 dark:border-surface-800">
                <button
                  type="button"
                  onClick={() => setShowResizeModal(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-lg text-surface-600 dark:text-surface-300 hover:bg-surface-100 dark:hover:bg-surface-800"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!isResizeValid}
                  onClick={() => {
                    if (!isResizeValid) return;
                    const { document: resizedDoc } = isLetterheadResize
                      ? resizeLetterheadDocument(
                          doc,
                          resizeDraft.dimensions,
                          resizeDraft.orientation
                        )
                      : resizeWeddingDocument(
                          doc,
                          resizeDraft.dimensions,
                          resizeDraft.orientation
                        );
                    commitDocChange(resizedDoc);
                    setShowResizeModal(false);
                  }}
                  data-testid="wedding-resize-apply-btn"
                  className={`px-4 py-2 text-xs font-semibold rounded-lg text-white transition-colors ${
                    !isResizeValid
                      ? "bg-surface-300 dark:bg-surface-700 cursor-not-allowed text-surface-500 dark:text-surface-400"
                      : "bg-brand-600 hover:bg-brand-700 shadow-xs"
                  }`}
                >
                  Apply Resize
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
    </TransliterationProvider>
  );
};

export default DesignEditorLayout;
