/**
 * Raw Image to Clean PDF — Unified Page Annotation History & State Helpers
 *
 * Pure, DOM-free state transitions for:
 * - Image & Text annotation element CRUD
 * - Chronological per-page undo/redo across strokes, image elements, and text elements
 * - Bounded history stacks (MAX_ANNOTATION_HISTORY_ENTRIES = 30) without duplicating Blobs
 * - Safe Object URL reference tracking so previewUrls in active state or undo/redo are never prematurely revoked
 */

import type {
  AnnotationStroke,
  AnnotationHistorySnapshot,
  ImageAnnotationElement,
  TextAnnotationElement,
  RawDocumentPage,
} from "../../types/raw-image-to-pdf.ts";
import { MAX_ANNOTATION_HISTORY_ENTRIES } from "../../types/raw-image-to-pdf.ts";

export interface AnnotationTransitionOptions {
  recordHistory?: boolean;
}

/**
 * Collects every blob: previewUrl currently referenced by a page's active imageElements
 * or its annotationHistory / annotationRedoStack snapshots.
 */
export function collectPageOverlayImageUrls(
  page:
    | Pick<
        RawDocumentPage,
        "imageElements" | "annotationHistory" | "annotationRedoStack"
      >
    | null
    | undefined
): Set<string> {
  const urls = new Set<string>();
  if (!page) return urls;

  const addFromList = (list?: ImageAnnotationElement[]) => {
    if (!list) return;
    for (const el of list) {
      if (el.previewUrl && el.previewUrl.startsWith("blob:")) {
        urls.add(el.previewUrl);
      }
    }
  };

  addFromList(page.imageElements);

  if (page.annotationHistory) {
    for (const snap of page.annotationHistory) {
      addFromList(snap.imageElements);
    }
  }

  if (page.annotationRedoStack) {
    for (const snap of page.annotationRedoStack) {
      addFromList(snap.imageElements);
    }
  }

  return urls;
}

/**
 * Returns blob: URLs that were referenced in `beforePage` but are no longer referenced
 * anywhere in `afterPage` (neither active state nor undo/redo history).
 */
export function findOrphanedOverlayUrls<
  T extends Pick<
    RawDocumentPage,
    "imageElements" | "annotationHistory" | "annotationRedoStack"
  >,
>(beforePage: T, afterPage: T): string[] {
  const beforeUrls = collectPageOverlayImageUrls(beforePage);
  const afterUrls = collectPageOverlayImageUrls(afterPage);
  const orphaned: string[] = [];

  beforeUrls.forEach((url) => {
    if (!afterUrls.has(url)) {
      orphaned.push(url);
    }
  });

  return orphaned;
}

function createSnapshot<
  T extends Pick<
    RawDocumentPage,
    "annotations" | "imageElements" | "textElements"
  >,
>(page: T): AnnotationHistorySnapshot {
  return {
    annotations: [...(page.annotations || [])],
    imageElements: [...(page.imageElements || [])],
    textElements: [...(page.textElements || [])],
  };
}

function pushHistorySnapshot<
  T extends Pick<
    RawDocumentPage,
    "annotations" | "imageElements" | "textElements" | "annotationHistory"
  >,
>(page: T, maxEntries = MAX_ANNOTATION_HISTORY_ENTRIES): AnnotationHistorySnapshot[] {
  const prevHistory = page.annotationHistory || [];
  const next = [...prevHistory, createSnapshot(page)];
  if (next.length > maxEntries) {
    return next.slice(next.length - maxEntries);
  }
  return next;
}

/**
 * Appends a stroke to a page and records a unified history snapshot.
 * Preserves undoStack reset behavior on new strokes.
 */
export function applyAddPageStroke<T extends RawDocumentPage>(
  page: T,
  stroke: AnnotationStroke
): { page: T; orphanedUrls: string[] } {
  const nextHistory = pushHistorySnapshot(page);
  const nextPage: T = {
    ...page,
    annotations: [...(page.annotations || []), stroke],
    undoStack: [],
    annotationHistory: nextHistory,
    annotationRedoStack: [],
  };
  return {
    page: nextPage,
    orphanedUrls: findOrphanedOverlayUrls(page, nextPage),
  };
}

/**
 * Adds an ImageAnnotationElement to a page and records a unified history snapshot.
 */
export function applyAddImageElement<T extends RawDocumentPage>(
  page: T,
  element: ImageAnnotationElement
): { page: T; orphanedUrls: string[] } {
  const nextHistory = pushHistorySnapshot(page);
  const nextPage: T = {
    ...page,
    imageElements: [...(page.imageElements || []), element],
    undoStack: [],
    annotationHistory: nextHistory,
    annotationRedoStack: [],
  };
  return {
    page: nextPage,
    orphanedUrls: findOrphanedOverlayUrls(page, nextPage),
  };
}

/**
 * Updates an existing ImageAnnotationElement on a page.
 * Defaults to recording a history snapshot unless `options.recordHistory === false`.
 */
export function applyUpdateImageElement<T extends RawDocumentPage>(
  page: T,
  elementId: string,
  updates: Partial<Omit<ImageAnnotationElement, "id" | "kind">>,
  options: AnnotationTransitionOptions = { recordHistory: true }
): { page: T; orphanedUrls: string[] } {
  const current = page.imageElements || [];
  const targetExists = current.some((el) => el.id === elementId);
  if (!targetExists) {
    return { page, orphanedUrls: [] };
  }

  const shouldRecord = options.recordHistory !== false;
  const nextElements = current.map((el) =>
    el.id === elementId ? { ...el, ...updates, id: el.id, kind: "image" as const } : el
  );

  const nextPage: T = shouldRecord
    ? {
        ...page,
        imageElements: nextElements,
        undoStack: [],
        annotationHistory: pushHistorySnapshot(page),
        annotationRedoStack: [],
      }
    : {
        ...page,
        imageElements: nextElements,
      };

  return {
    page: nextPage,
    orphanedUrls: findOrphanedOverlayUrls(page, nextPage),
  };
}

/**
 * Removes an ImageAnnotationElement from active page state while retaining it in history for Undo.
 */
export function applyRemoveImageElement<T extends RawDocumentPage>(
  page: T,
  elementId: string
): { page: T; orphanedUrls: string[] } {
  const current = page.imageElements || [];
  if (!current.some((el) => el.id === elementId)) {
    return { page, orphanedUrls: [] };
  }

  const nextHistory = pushHistorySnapshot(page);
  const nextPage: T = {
    ...page,
    imageElements: current.filter((el) => el.id !== elementId),
    undoStack: [],
    annotationHistory: nextHistory,
    annotationRedoStack: [],
  };

  return {
    page: nextPage,
    orphanedUrls: findOrphanedOverlayUrls(page, nextPage),
  };
}

/**
 * Adds a TextAnnotationElement to a page and records a unified history snapshot.
 */
export function applyAddTextElement<T extends RawDocumentPage>(
  page: T,
  element: TextAnnotationElement
): { page: T; orphanedUrls: string[] } {
  const nextHistory = pushHistorySnapshot(page);
  const nextPage: T = {
    ...page,
    textElements: [...(page.textElements || []), element],
    undoStack: [],
    annotationHistory: nextHistory,
    annotationRedoStack: [],
  };
  return {
    page: nextPage,
    orphanedUrls: findOrphanedOverlayUrls(page, nextPage),
  };
}

/**
 * Updates an existing TextAnnotationElement on a page.
 * Defaults to recording a history snapshot unless `options.recordHistory === false`.
 */
export function applyUpdateTextElement<T extends RawDocumentPage>(
  page: T,
  elementId: string,
  updates: Partial<Omit<TextAnnotationElement, "id" | "kind">>,
  options: AnnotationTransitionOptions = { recordHistory: true }
): { page: T; orphanedUrls: string[] } {
  const current = page.textElements || [];
  if (!current.some((el) => el.id === elementId)) {
    return { page, orphanedUrls: [] };
  }

  const shouldRecord = options.recordHistory !== false;
  const nextElements = current.map((el) =>
    el.id === elementId ? { ...el, ...updates, id: el.id, kind: "text" as const } : el
  );

  const nextPage: T = shouldRecord
    ? {
        ...page,
        textElements: nextElements,
        undoStack: [],
        annotationHistory: pushHistorySnapshot(page),
        annotationRedoStack: [],
      }
    : {
        ...page,
        textElements: nextElements,
      };

  return {
    page: nextPage,
    orphanedUrls: findOrphanedOverlayUrls(page, nextPage),
  };
}

/**
 * Removes a TextAnnotationElement from active page state while retaining it in history for Undo.
 */
export function applyRemoveTextElement<T extends RawDocumentPage>(
  page: T,
  elementId: string
): { page: T; orphanedUrls: string[] } {
  const current = page.textElements || [];
  if (!current.some((el) => el.id === elementId)) {
    return { page, orphanedUrls: [] };
  }

  const nextHistory = pushHistorySnapshot(page);
  const nextPage: T = {
    ...page,
    textElements: current.filter((el) => el.id !== elementId),
    undoStack: [],
    annotationHistory: nextHistory,
    annotationRedoStack: [],
  };

  return {
    page: nextPage,
    orphanedUrls: findOrphanedOverlayUrls(page, nextPage),
  };
}

/**
 * Undoes the most recent annotation change on a page (strokes, image elements, or text elements).
 * Falls back to legacy stroke-only popping if annotationHistory is empty but annotations exist.
 */
export function applyUndoPageAnnotation<T extends RawDocumentPage>(
  page: T
): { page: T; orphanedUrls: string[] } {
  const history = page.annotationHistory || [];

  if (history.length > 0) {
    const restored = history[history.length - 1];
    const remainingHistory = history.slice(0, -1);
    const redoEntry = createSnapshot(page);
    const nextRedoStack = [...(page.annotationRedoStack || []), redoEntry].slice(
      -MAX_ANNOTATION_HISTORY_ENTRIES
    );

    // Maintain legacy undoStack when the undone step removed the latest stroke
    const prevStrokes = page.annotations || [];
    const nextStrokes = restored.annotations;
    let nextStrokeUndoStack = page.undoStack || [];
    if (
      prevStrokes.length === nextStrokes.length + 1 &&
      restored.imageElements.length === (page.imageElements || []).length &&
      restored.textElements.length === (page.textElements || []).length
    ) {
      nextStrokeUndoStack = [...nextStrokeUndoStack, prevStrokes[prevStrokes.length - 1]];
    }

    const nextPage: T = {
      ...page,
      annotations: [...restored.annotations],
      imageElements: [...restored.imageElements],
      textElements: [...restored.textElements],
      undoStack: nextStrokeUndoStack,
      annotationHistory: remainingHistory,
      annotationRedoStack: nextRedoStack,
    };

    return {
      page: nextPage,
      orphanedUrls: findOrphanedOverlayUrls(page, nextPage),
    };
  }

  // Legacy stroke-only fallback for pages constructed without annotationHistory
  const currentStrokes = page.annotations || [];
  if (currentStrokes.length === 0) {
    return { page, orphanedUrls: [] };
  }

  const updatedStrokes = [...currentStrokes];
  const poppedStroke = updatedStrokes.pop()!;
  const currentUndoStack = page.undoStack || [];

  return {
    page: {
      ...page,
      annotations: updatedStrokes,
      undoStack: [...currentUndoStack, poppedStroke],
    },
    orphanedUrls: [],
  };
}

/**
 * Redoes the most recently undone annotation change on a page.
 * Falls back to legacy stroke-only undoStack restoration when annotationRedoStack is empty.
 */
export function applyRedoPageAnnotation<T extends RawDocumentPage>(
  page: T
): { page: T; orphanedUrls: string[] } {
  const redoStack = page.annotationRedoStack || [];

  if (redoStack.length > 0) {
    const restored = redoStack[redoStack.length - 1];
    const remainingRedo = redoStack.slice(0, -1);
    const nextHistory = pushHistorySnapshot(page);

    const prevStrokes = page.annotations || [];
    const nextStrokes = restored.annotations;
    let nextStrokeUndoStack = page.undoStack || [];
    if (
      nextStrokes.length === prevStrokes.length + 1 &&
      nextStrokeUndoStack.length > 0 &&
      restored.imageElements.length === (page.imageElements || []).length &&
      restored.textElements.length === (page.textElements || []).length
    ) {
      nextStrokeUndoStack = nextStrokeUndoStack.slice(0, -1);
    }

    const nextPage: T = {
      ...page,
      annotations: [...restored.annotations],
      imageElements: [...restored.imageElements],
      textElements: [...restored.textElements],
      undoStack: nextStrokeUndoStack,
      annotationHistory: nextHistory,
      annotationRedoStack: remainingRedo,
    };

    return {
      page: nextPage,
      orphanedUrls: findOrphanedOverlayUrls(page, nextPage),
    };
  }

  // Legacy stroke-only fallback
  const currentUndoStack = page.undoStack || [];
  if (currentUndoStack.length === 0) {
    return { page, orphanedUrls: [] };
  }

  const updatedUndoStack = [...currentUndoStack];
  const restoredStroke = updatedUndoStack.pop()!;
  const currentStrokes = page.annotations || [];

  return {
    page: {
      ...page,
      annotations: [...currentStrokes, restoredStroke],
      undoStack: updatedUndoStack,
    },
    orphanedUrls: [],
  };
}

/**
 * Returns whether undo or redo is currently available on a page.
 */
export function getPageHistoryAvailability(
  page:
    | Pick<
        RawDocumentPage,
        "annotations" | "undoStack" | "annotationHistory" | "annotationRedoStack"
      >
    | null
    | undefined
): { canUndo: boolean; canRedo: boolean } {
  if (!page) return { canUndo: false, canRedo: false };
  return {
    canUndo:
      (page.annotationHistory?.length || 0) > 0 || (page.annotations?.length || 0) > 0,
    canRedo:
      (page.annotationRedoStack?.length || 0) > 0 || (page.undoStack?.length || 0) > 0,
  };
}
