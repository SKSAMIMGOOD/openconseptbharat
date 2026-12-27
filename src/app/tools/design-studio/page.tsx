"use client";

import React, { useState, useMemo, useEffect, useCallback } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowRight, Users, Printer, Layers, X } from "lucide-react";
import type { DesignCategory, DesignDocument } from "@/types/design-studio";
import type { ManualPrintCollectionState, ManualPrintItem } from "@/types/design-print-sheet";
import { TemplateGallery } from "@/components/design-studio/TemplateGallery";

const DesignEditorLayout = dynamic(
  () => import("@/components/design-studio/DesignEditorLayout").then((m) => m.DesignEditorLayout),
  { ssr: false }
);
import { InMemoryAssetManager } from "@/lib/design-studio/asset-manager";
import { cloneDesignDocument } from "@/lib/design-studio/template-foundation";
import { getTemplateById, instantiateTemplate } from "@/lib/design-studio/template-registry";
import {
  addDocumentToCollection,
  createEmptyManualPrintCollection,
  findDuplicateCollectionItem,
  hydrateAssetManagerFromDocument,
  pruneUnreferencedAssets,
  removeCollectionItem,
  renameCollectionItem,
  reorderCollectionItem,
  setCollectionItemCopies,
  updateCollectionItem,
} from "@/lib/design-studio/print-sheet/manual-print-collection";
import { ModuleLayout } from "@/components/layout/ModuleLayout";
import { TOOLS } from "@/constants/tools";

export default function DesignStudioPage() {
  const [activeDoc, setActiveDoc] = useState<DesignDocument | null>(null);
  const [editorSessionKey, setEditorSessionKey] = useState<number>(1);
  const [galleryInitialCategory, setGalleryInitialCategory] = useState<
    DesignCategory | undefined
  >(undefined);

  const [collectionState, setCollectionState] =
    useState<ManualPrintCollectionState>(() => createEmptyManualPrintCollection());
  const [preEditDoc, setPreEditDoc] = useState<DesignDocument | null>(null);
  const [openPrintSheetSignal, setOpenPrintSheetSignal] = useState<number>(0);

  const [duplicateCandidate, setDuplicateCandidate] = useState<{
    doc: DesignDocument;
    existingItem: ManualPrintItem;
  } | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const assetManager = useMemo(() => new InMemoryAssetManager(), []);
  const tool = useMemo(() => TOOLS.find((t) => t.id === "design-studio")!, []);

  // Dispose all owned assets when leaving Design Studio
  useEffect(() => {
    return () => {
      assetManager.dispose();
    };
  }, [assetManager]);

  // Warn before unloading if a session Print Collection exists
  useEffect(() => {
    if (collectionState.items.length === 0) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [collectionState.items.length]);

  // Auto-dismiss status toast
  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const editingItem = useMemo(
    () =>
      collectionState.editingItemId
        ? collectionState.items.find(
            (i) => i.id === collectionState.editingItemId
          ) || null
        : null,
    [collectionState.editingItemId, collectionState.items]
  );

  const handleOpenDocument = useCallback(
    (doc: DesignDocument) => {
      hydrateAssetManagerFromDocument(assetManager, doc);
      setActiveDoc(doc);
      setEditorSessionKey((k) => k + 1);
      setCollectionState((prev) => ({ ...prev, editingItemId: null }));
    },
    [assetManager]
  );

  // Initialize category or template from URL search params (e.g. ?category=project-cover&template=...)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const cat = params.get("category");
    if (
      cat === "visiting-card" ||
      cat === "wedding-card" ||
      cat === "project-cover" ||
      cat === "id-card" ||
      cat === "letterhead"
    ) {
      setGalleryInitialCategory(cat);
    }
    const tplId = params.get("template");
    if (tplId) {
      const tpl = getTemplateById(tplId);
      if (tpl) {
        handleOpenDocument(instantiateTemplate(tpl));
      }
    }
  }, [handleOpenDocument]);

  const handleAddToPrintCollection = useCallback(
    (doc: DesignDocument) => {
      const duplicate = findDuplicateCollectionItem(collectionState, doc);
      if (duplicate) {
        setDuplicateCandidate({ doc, existingItem: duplicate });
        return;
      }
      const { nextState, addedItem } = addDocumentToCollection(
        collectionState,
        doc,
        { assetManager }
      );
      setCollectionState(nextState);
      setToastMessage(
        `Added "${addedItem.displayName}" to Print Collection (${nextState.items.length} card${nextState.items.length === 1 ? "" : "s"}).`
      );
    },
    [collectionState, assetManager]
  );

  const handleIncreaseDuplicateCopies = useCallback(() => {
    if (!duplicateCandidate) return;
    setCollectionState((prev) =>
      setCollectionItemCopies(
        prev,
        duplicateCandidate.existingItem.id,
        duplicateCandidate.existingItem.copies + 1
      )
    );
    setToastMessage(
      `Increased copies of "${duplicateCandidate.existingItem.displayName}" to ${duplicateCandidate.existingItem.copies + 1}.`
    );
    setDuplicateCandidate(null);
  }, [duplicateCandidate]);

  const handleAddDuplicateAsSeparate = useCallback(() => {
    if (!duplicateCandidate) return;
    const { nextState, addedItem } = addDocumentToCollection(
      collectionState,
      duplicateCandidate.doc,
      { assetManager }
    );
    setCollectionState(nextState);
    setToastMessage(`Added "${addedItem.displayName}" as a separate card.`);
    setDuplicateCandidate(null);
  }, [duplicateCandidate, collectionState, assetManager]);

  const handleEditCollectionItem = useCallback(
    (itemId: string) => {
      const target = collectionState.items.find((i) => i.id === itemId);
      if (!target) return;
      setPreEditDoc(activeDoc ? cloneDesignDocument(activeDoc) : null);
      const workingCopy = cloneDesignDocument(target.document);
      hydrateAssetManagerFromDocument(assetManager, workingCopy);
      setCollectionState((prev) => ({ ...prev, editingItemId: itemId }));
      setActiveDoc(workingCopy);
      setEditorSessionKey((k) => k + 1);
    },
    [collectionState.items, activeDoc, assetManager]
  );

  const handleUpdateSavedCollectionItem = useCallback(
    (doc: DesignDocument) => {
      if (!collectionState.editingItemId) return;
      const targetId = collectionState.editingItemId;
      setCollectionState((prev) => {
        const next = updateCollectionItem(prev, targetId, doc, assetManager);
        pruneUnreferencedAssets(assetManager, doc, next.items);
        return next;
      });
      setPreEditDoc(null);
      setToastMessage("Updated saved card in Print Collection.");
      setOpenPrintSheetSignal((s) => s + 1);
    },
    [collectionState.editingItemId, assetManager]
  );

  const handleAddAsNewCollectionItem = useCallback(
    (doc: DesignDocument) => {
      setCollectionState((prev) => {
        const { nextState } = addDocumentToCollection(
          { ...prev, editingItemId: null },
          doc,
          { assetManager }
        );
        return nextState;
      });
      setPreEditDoc(null);
      setToastMessage("Added edited card as a new item in Print Collection.");
      setOpenPrintSheetSignal((s) => s + 1);
    },
    [assetManager]
  );

  const handleCancelEditCollectionItem = useCallback(() => {
    setCollectionState((prev) => ({ ...prev, editingItemId: null }));
    if (preEditDoc) {
      setActiveDoc(preEditDoc);
      setEditorSessionKey((k) => k + 1);
    }
    setPreEditDoc(null);
    setOpenPrintSheetSignal((s) => s + 1);
  }, [preEditDoc]);

  const handleRemoveCollectionItem = useCallback(
    (itemId: string) => {
      setCollectionState((prev) => {
        const next = removeCollectionItem(prev, itemId);
        pruneUnreferencedAssets(assetManager, activeDoc, next.items);
        return next;
      });
    },
    [assetManager, activeDoc]
  );

  const handleClearCollection = useCallback(() => {
    setCollectionState(createEmptyManualPrintCollection());
    pruneUnreferencedAssets(assetManager, activeDoc, []);
  }, [assetManager, activeDoc]);

  const handleChooseAnotherIdTemplate = useCallback(() => {
    setGalleryInitialCategory("id-card");
    setActiveDoc(null);
  }, []);

  if (activeDoc) {
    return (
      <div className="w-full min-h-[calc(100vh-64px)] lg:h-[calc(100vh-64px)] lg:overflow-hidden flex flex-col bg-surface-50 dark:bg-surface-950 relative">
        <DesignEditorLayout
          key={`editor-session-${editorSessionKey}`}
          initialDocument={activeDoc}
          assetManager={assetManager}
          onBackToGallery={() => {
            setGalleryInitialCategory(activeDoc.category);
            setActiveDoc(null);
          }}
          onDocumentChange={(updated) => setActiveDoc(updated)}
          collectionItems={collectionState.items}
          editingCollectionItemName={editingItem?.displayName || null}
          onAddToPrintCollection={handleAddToPrintCollection}
          onUpdateSavedCollectionItem={handleUpdateSavedCollectionItem}
          onAddAsNewCollectionItem={handleAddAsNewCollectionItem}
          onCancelEditCollectionItem={handleCancelEditCollectionItem}
          onEditCollectionItem={handleEditCollectionItem}
          onSetCollectionItemCopies={(itemId, copies) =>
            setCollectionState((prev) =>
              setCollectionItemCopies(prev, itemId, copies)
            )
          }
          onRenameCollectionItem={(itemId, displayName) =>
            setCollectionState((prev) =>
              renameCollectionItem(prev, itemId, displayName)
            )
          }
          onRemoveCollectionItem={handleRemoveCollectionItem}
          onReorderCollectionItem={(itemId, direction) =>
            setCollectionState((prev) =>
              reorderCollectionItem(prev, itemId, direction)
            )
          }
          onClearCollection={handleClearCollection}
          onChooseAnotherIdTemplate={handleChooseAnotherIdTemplate}
          openPrintSheetSignal={openPrintSheetSignal}
          className="flex-1"
        />

        {/* Duplicate Card Detection Prompt */}
        {duplicateCandidate && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
          >
            <div className="bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-2xl shadow-xl max-w-md w-full p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-surface-900 dark:text-surface-100">
                    Card Already in Print Collection
                  </h3>
                  <p className="text-xs text-surface-600 dark:text-surface-400 mt-1">
                    An identical card (&ldquo;{duplicateCandidate.existingItem.displayName}&rdquo;) is already in your Print Collection with {duplicateCandidate.existingItem.copies} copy/copies.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDuplicateCandidate(null)}
                  className="p-1 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-500"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex flex-col sm:flex-row gap-2 justify-end">
                <button
                  type="button"
                  onClick={handleAddDuplicateAsSeparate}
                  className="px-3 py-2 rounded-xl border border-surface-200 dark:border-surface-700 text-xs font-semibold text-surface-700 dark:text-surface-200 hover:bg-surface-50 dark:hover:bg-surface-800"
                >
                  Add as Separate Card
                </button>
                <button
                  type="button"
                  onClick={handleIncreaseDuplicateCopies}
                  className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
                >
                  Increase Copies ({duplicateCandidate.existingItem.copies + 1})
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Status Toast */}
        {toastMessage && (
          <div className="fixed bottom-4 right-4 z-40 px-4 py-2.5 rounded-xl bg-surface-900 dark:bg-surface-100 text-white dark:text-surface-900 text-xs font-semibold shadow-lg flex items-center gap-3">
            <span>{toastMessage}</span>
            <button
              type="button"
              onClick={() => setOpenPrintSheetSignal((s) => s + 1)}
              className="underline font-bold text-indigo-300 dark:text-indigo-700"
            >
              Open Print Sheet
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <ModuleLayout tool={tool}>
      {/* Preserved Print Collection Banner when returning to Template Gallery */}
      {collectionState.items.length > 0 && (
        <div className="mb-4 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/80 dark:bg-emerald-950/30 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Layers className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <p className="text-xs sm:text-sm font-medium text-surface-800 dark:text-surface-200">
              Print Collection active:{" "}
              <strong>{collectionState.items.length} unique ID card(s)</strong> (
              {collectionState.items.reduce((s, i) => s + i.copies, 0)} physical copies). Select any ID card template below to add another card.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              const first = collectionState.items[0];
              if (first) {
                const doc = cloneDesignDocument(first.document);
                hydrateAssetManagerFromDocument(assetManager, doc);
                setActiveDoc(doc);
                setEditorSessionKey((k) => k + 1);
                setOpenPrintSheetSignal((s) => s + 1);
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shrink-0 self-start sm:self-auto"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Open Print Sheet</span>
          </button>
        </div>
      )}

      <div className="mb-6 rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/70 dark:bg-indigo-950/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <Users className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
          <p className="text-xs sm:text-sm text-surface-700 dark:text-surface-200">
            Need to create ID cards for an entire class or organization? Use our{" "}
            <Link
              href="/tools/bulk-id-card-maker"
              className="font-bold text-indigo-700 dark:text-indigo-300 underline hover:no-underline"
            >
              Free Bulk ID Card Maker
            </Link>{" "}
            to generate personalized cards from Excel or CSV data.
          </p>
        </div>
        <Link
          href="/tools/bulk-id-card-maker"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shrink-0 self-start sm:self-auto"
        >
          <span>Open Bulk ID Card Maker</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
      <TemplateGallery
        initialCategory={galleryInitialCategory}
        onOpenDocument={handleOpenDocument}
      />
    </ModuleLayout>
  );
}
