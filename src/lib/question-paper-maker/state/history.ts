/**
 * Question Paper Maker — Foundation-Level In-Memory Undo/Redo Engine
 *
 * Implements a pure, immutable `past -> present -> future` history model:
 * - Default maximum history length: 50 entries (configurable).
 * - Undo restores previous document state; Redo restores undone state.
 * - New edits after Undo clear the future (redo) branch.
 * - Supports grouped typing operations via `transactionId` so rapid keystrokes
 *   collapse into a single undoable step.
 * - Never records preview zoom, scrolling, or unrelated UI state.
 * - Stores only lightweight asset IDs in document snapshots; binary blobs
 *   live separately in session-only memory.
 * - Zero persistent storage (no LocalStorage, SessionStorage, or IndexedDB).
 */

import type { QuestionPaperDocument } from "../types/document.ts";
import type {
  DocumentHistoryState,
  HistoryTransactionOptions,
} from "../types/state.ts";

export const DEFAULT_MAX_HISTORY_LENGTH = 50;

export function createInitialHistoryState(
  initialDocument: QuestionPaperDocument,
  maxLength: number = DEFAULT_MAX_HISTORY_LENGTH
): DocumentHistoryState {
  return {
    past: [],
    present: initialDocument,
    future: [],
    maxLength: Math.max(1, maxLength),
    activeTransactionId: null,
  };
}

export function canUndoHistory(history: DocumentHistoryState): boolean {
  return history.past.length > 0;
}

export function canRedoHistory(history: DocumentHistoryState): boolean {
  return history.future.length > 0;
}

/**
 * Records a new authoritative document state into history.
 * If `options.transactionId` matches `history.activeTransactionId`, the present
 * state is updated in-place without pushing another past snapshot, grouping
 * consecutive typing operations into a single Undo step.
 */
export function pushDocumentHistory(
  history: DocumentHistoryState,
  nextDocument: QuestionPaperDocument,
  options?: HistoryTransactionOptions
): DocumentHistoryState {
  if (nextDocument === history.present) {
    return history;
  }

  const transactionId = options?.transactionId ?? null;

  if (transactionId && transactionId === history.activeTransactionId) {
    return {
      ...history,
      present: nextDocument,
      future: [],
    };
  }

  const nextPast = [...history.past, history.present];
  if (nextPast.length > history.maxLength) {
    nextPast.shift();
  }

  return {
    ...history,
    past: nextPast,
    present: nextDocument,
    future: [],
    activeTransactionId: transactionId,
  };
}

export function undoDocumentHistory(
  history: DocumentHistoryState
): DocumentHistoryState {
  if (!canUndoHistory(history)) {
    return history;
  }

  const previous = history.past[history.past.length - 1];
  const nextPast = history.past.slice(0, -1);

  return {
    ...history,
    past: nextPast,
    present: previous,
    future: [history.present, ...history.future],
    activeTransactionId: null,
  };
}

export function redoDocumentHistory(
  history: DocumentHistoryState
): DocumentHistoryState {
  if (!canRedoHistory(history)) {
    return history;
  }

  const [nextPresent, ...restFuture] = history.future;

  const nextPast = [...history.past, history.present];
  if (nextPast.length > history.maxLength) {
    nextPast.shift();
  }

  return {
    ...history,
    past: nextPast,
    present: nextPresent,
    future: restFuture,
    activeTransactionId: null,
  };
}

export function commitHistoryTransaction(
  history: DocumentHistoryState
): DocumentHistoryState {
  if (history.activeTransactionId === null) {
    return history;
  }
  return {
    ...history,
    activeTransactionId: null,
  };
}

export function resetDocumentHistory(
  initialDocument: QuestionPaperDocument,
  maxLength: number = DEFAULT_MAX_HISTORY_LENGTH
): DocumentHistoryState {
  return createInitialHistoryState(initialDocument, maxLength);
}
