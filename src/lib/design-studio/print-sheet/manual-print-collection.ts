/**
 * Design Studio — Manual Multi-ID Print Collection State & Snapshot Utilities
 *
 * Manages an isolated, session-only collection of independent DesignDocument
 * snapshots for ID card printing, with:
 * - Deep-cloned document snapshots (isolated from active editor & undo/redo)
 * - Content fingerprinting for duplicate-add detection
 * - Asset reference tracking & safe lifetime pruning
 */

import type { DesignAsset, DesignDocument } from "../../../types/design-studio.ts";
import type {
  ManualPrintCollectionState,
  ManualPrintItem,
} from "../../../types/design-print-sheet.ts";
import { cloneDesignDocument } from "../template-foundation.ts";
import type { InMemoryAssetManager } from "../asset-manager.ts";

export const MAX_COLLECTION_ITEM_COPIES = 100;

export function createEmptyManualPrintCollection(): ManualPrintCollectionState {
  return {
    items: [],
    editingItemId: null,
  };
}

/**
 * Resolves effective physical dimensions in mm accounting for document orientation.
 */
export function resolveDocumentPhysicalDimensionsMm(doc: DesignDocument): {
  widthMm: number;
  heightMm: number;
} {
  const isLandscape = doc.orientation === "landscape";
  const w = doc.dimensions.widthMm;
  const h = doc.dimensions.heightMm;
  return {
    widthMm: isLandscape ? Math.max(w, h) : Math.min(w, h),
    heightMm: isLandscape ? Math.min(w, h) : Math.max(w, h),
  };
}

/**
 * Collects all asset IDs referenced by a DesignDocument (elements, backgrounds, and asset map).
 */
export function getReferencedAssetIds(doc: DesignDocument | null | undefined): string[] {
  if (!doc) return [];
  const ids = new Set<string>();
  for (const key of Object.keys(doc.assets || {})) {
    ids.add(key);
  }
  for (const page of doc.pages || []) {
    if (page.background?.type === "image" && page.background.assetId) {
      ids.add(page.background.assetId);
    }
    for (const el of page.elements || []) {
      if (el.type === "image" && el.assetId) {
        ids.add(el.assetId);
      }
    }
  }
  return Array.from(ids);
}

/**
 * Creates a completely independent deep-cloned DesignDocument snapshot and
 * ensures all referenced assets from the assetManager are retained inside `snapshot.assets`.
 */
export function snapshotDocumentForCollection(
  doc: DesignDocument,
  assetManager?: InMemoryAssetManager
): DesignDocument {
  const snapshot = cloneDesignDocument(doc);
  if (!snapshot.assets) {
    snapshot.assets = {};
  }

  if (assetManager) {
    for (const page of snapshot.pages) {
      if (page.background?.type === "image" && page.background.assetId) {
        const asset = assetManager.getAsset(page.background.assetId);
        if (asset && !snapshot.assets[asset.id]) {
          snapshot.assets[asset.id] = { ...asset };
        }
      }
      for (const el of page.elements) {
        if (el.type === "image" && el.assetId) {
          const asset = assetManager.getAsset(el.assetId);
          if (asset && !snapshot.assets[asset.id]) {
            snapshot.assets[asset.id] = { ...asset };
          }
        }
      }
    }
  }

  return snapshot;
}

/**
 * Computes a deterministic content fingerprint for a DesignDocument, ignoring
 * volatile document IDs and timestamps so identical unchanged designs are detected.
 */
export function computeDocumentFingerprint(doc: DesignDocument): string {
  const canonical = {
    category: doc.category,
    orientation: doc.orientation,
    dimensions: {
      widthMm: doc.dimensions.widthMm,
      heightMm: doc.dimensions.heightMm,
    },
    pages: doc.pages.map((p) => ({
      name: p.name,
      background: p.background,
      elements: p.elements,
    })),
    assetUrls: Object.keys(doc.assets || {})
      .sort()
      .map((id) => ({
        id,
        name: doc.assets[id]?.name,
        sizeBytes: doc.assets[id]?.sizeBytes,
        url: doc.assets[id]?.url,
      })),
  };
  const json = JSON.stringify(canonical);
  // FNV-1a 32-bit hash + length for compact, deterministic comparison
  let hash = 0x811c9dc5;
  for (let i = 0; i < json.length; i++) {
    hash ^= json.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `fp-${(hash >>> 0).toString(16)}-${json.length}`;
}

/**
 * Derives a human-readable default display name for a newly added ID card.
 */
export function deriveDefaultCardDisplayName(
  doc: DesignDocument,
  itemIndex: number
): string {
  const firstPage = doc.pages[0];
  if (firstPage) {
    // Look for a prominent text element that looks like a person/holder name
    const nameEl = firstPage.elements.find(
      (el) =>
        el.type === "text" &&
        el.visible &&
        /name|holder|student|employee|attendee|staff|doctor/i.test(el.name) &&
        el.text.trim().length > 0
    );
    if (nameEl && nameEl.type === "text") {
      const clean = nameEl.text.trim().split(/\r?\n/)[0].slice(0, 40);
      if (clean) return clean;
    }
  }
  const baseTitle = doc.metadata.title?.trim() || "ID Card";
  return `${baseTitle} #${itemIndex + 1}`;
}

/**
 * Finds an existing collection item whose content fingerprint matches the given document.
 */
export function findDuplicateCollectionItem(
  state: ManualPrintCollectionState,
  doc: DesignDocument
): ManualPrintItem | undefined {
  const fp = computeDocumentFingerprint(doc);
  return state.items.find((item) => item.contentFingerprint === fp);
}

/**
 * Adds a DesignDocument snapshot to the manual Print Collection (default 1 copy).
 */
export function addDocumentToCollection(
  state: ManualPrintCollectionState,
  doc: DesignDocument,
  options?: {
    assetManager?: InMemoryAssetManager;
    displayName?: string;
    copies?: number;
  }
): { nextState: ManualPrintCollectionState; addedItem: ManualPrintItem } {
  const snapshot = snapshotDocumentForCollection(doc, options?.assetManager);
  const { widthMm, heightMm } = resolveDocumentPhysicalDimensionsMm(snapshot);
  const now = new Date().toISOString();
  const safeCopies = Math.max(
    1,
    Math.min(MAX_COLLECTION_ITEM_COPIES, Math.floor(options?.copies ?? 1))
  );

  const addedItem: ManualPrintItem = {
    id: `mpi-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    document: snapshot,
    displayName:
      options?.displayName?.trim() ||
      deriveDefaultCardDisplayName(snapshot, state.items.length),
    frontPageId: snapshot.pages[0]?.id || "page-1",
    backPageId: snapshot.pages[1]?.id,
    hasBackSide: snapshot.pages.length > 1,
    widthMm,
    heightMm,
    orientation: snapshot.orientation,
    assetIds: getReferencedAssetIds(snapshot),
    copies: safeCopies,
    order: state.items.length,
    revision: 1,
    contentFingerprint: computeDocumentFingerprint(snapshot),
    createdAt: now,
    updatedAt: now,
  };

  return {
    nextState: {
      ...state,
      items: [...state.items, addedItem],
    },
    addedItem,
  };
}

/**
 * Updates an existing saved collection item with a new document snapshot,
 * preserving its ID, order, and copy count while bumping its revision.
 */
export function updateCollectionItem(
  state: ManualPrintCollectionState,
  itemId: string,
  updatedDoc: DesignDocument,
  assetManager?: InMemoryAssetManager
): ManualPrintCollectionState {
  const snapshot = snapshotDocumentForCollection(updatedDoc, assetManager);
  const { widthMm, heightMm } = resolveDocumentPhysicalDimensionsMm(snapshot);
  const now = new Date().toISOString();
  const fp = computeDocumentFingerprint(snapshot);

  return {
    ...state,
    editingItemId: state.editingItemId === itemId ? null : state.editingItemId,
    items: state.items.map((item) =>
      item.id === itemId
        ? {
            ...item,
            document: snapshot,
            frontPageId: snapshot.pages[0]?.id || "page-1",
            backPageId: snapshot.pages[1]?.id,
            hasBackSide: snapshot.pages.length > 1,
            widthMm,
            heightMm,
            orientation: snapshot.orientation,
            assetIds: getReferencedAssetIds(snapshot),
            revision: item.revision + 1,
            contentFingerprint: fp,
            updatedAt: now,
          }
        : item
    ),
  };
}

/**
 * Updates the requested copy quantity for a single collection item.
 */
export function setCollectionItemCopies(
  state: ManualPrintCollectionState,
  itemId: string,
  copies: number
): ManualPrintCollectionState {
  const safeCopies = Math.max(
    1,
    Math.min(MAX_COLLECTION_ITEM_COPIES, Math.floor(Number.isFinite(copies) ? copies : 1))
  );
  return {
    ...state,
    items: state.items.map((item) =>
      item.id === itemId ? { ...item, copies: safeCopies } : item
    ),
  };
}

/**
 * Renames a collection item.
 */
export function renameCollectionItem(
  state: ManualPrintCollectionState,
  itemId: string,
  displayName: string
): ManualPrintCollectionState {
  const trimmed = displayName.trim();
  if (!trimmed) return state;
  return {
    ...state,
    items: state.items.map((item) =>
      item.id === itemId ? { ...item, displayName: trimmed } : item
    ),
  };
}

/**
 * Removes an item from the collection and normalizes order indices.
 */
export function removeCollectionItem(
  state: ManualPrintCollectionState,
  itemId: string
): ManualPrintCollectionState {
  const remaining = state.items
    .filter((item) => item.id !== itemId)
    .map((item, idx) => ({ ...item, order: idx }));
  return {
    ...state,
    editingItemId: state.editingItemId === itemId ? null : state.editingItemId,
    items: remaining,
  };
}

/**
 * Moves a collection item up or down in print order.
 */
export function reorderCollectionItem(
  state: ManualPrintCollectionState,
  itemId: string,
  direction: "up" | "down"
): ManualPrintCollectionState {
  const idx = state.items.findIndex((i) => i.id === itemId);
  if (idx === -1) return state;
  const targetIdx = direction === "up" ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= state.items.length) return state;

  const next = [...state.items];
  const [moved] = next.splice(idx, 1);
  next.splice(targetIdx, 0, moved);
  return {
    ...state,
    items: next.map((item, order) => ({ ...item, order })),
  };
}

/**
 * Computes the set of all asset IDs currently protected by either the active
 * editor document or any saved collection item.
 */
export function getProtectedAssetIds(
  activeDoc: DesignDocument | null | undefined,
  items: ManualPrintItem[]
): Set<string> {
  const protectedIds = new Set<string>(getReferencedAssetIds(activeDoc));
  for (const item of items) {
    for (const assetId of item.assetIds) {
      protectedIds.add(assetId);
    }
    for (const assetId of Object.keys(item.document.assets || {})) {
      protectedIds.add(assetId);
    }
  }
  return protectedIds;
}

/**
 * Releases assets from `assetManager` that are no longer referenced by either
 * the active editor document or any item in the Print Collection.
 */
export function pruneUnreferencedAssets(
  assetManager: InMemoryAssetManager | undefined,
  activeDoc: DesignDocument | null | undefined,
  items: ManualPrintItem[]
): string[] {
  if (!assetManager) return [];
  const protectedIds = getProtectedAssetIds(activeDoc, items);
  const released: string[] = [];
  for (const asset of assetManager.getAllAssets()) {
    if (!protectedIds.has(asset.id)) {
      assetManager.releaseAsset(asset.id);
      released.push(asset.id);
    }
  }
  return released;
}

/**
 * Ensures any assets stored inside a collection item's snapshot are registered
 * back into `assetManager` if needed (for example when opening a saved item for editing).
 */
export function hydrateAssetManagerFromDocument(
  assetManager: InMemoryAssetManager | undefined,
  doc: DesignDocument
): void {
  if (!assetManager || !doc.assets) return;
  for (const asset of Object.values(doc.assets) as DesignAsset[]) {
    if (asset && asset.id && !assetManager.getAsset(asset.id)) {
      assetManager.registerAsset(asset);
    }
  }
}
