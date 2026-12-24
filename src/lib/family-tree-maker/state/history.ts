/**
 * Free Family Tree Maker — Pure In-Memory Undo/Redo History Engine
 *
 * Follows the same immutable `past -> present -> future` pattern used in
 * `src/lib/question-paper-maker/state/history.ts`:
 * - Default maximum history length: 50 entries.
 * - Never records transient UI state (zoom, selection, dirty flags).
 * - Zero persistent storage (no localStorage, sessionStorage, or IndexedDB).
 */

import type {
  FamilyTreeAuthoritativeState,
  FamilyTreeHistoryState,
  FamilyTreeHistoryTransactionOptions,
} from "../types/state.ts";

export const DEFAULT_MAX_HISTORY_LENGTH = 50;

export function createInitialFamilyTreeHistory(
  initialState: FamilyTreeAuthoritativeState,
  maxLength: number = DEFAULT_MAX_HISTORY_LENGTH
): FamilyTreeHistoryState {
  return {
    past: [],
    present: initialState,
    future: [],
    maxLength: Math.max(1, maxLength),
    activeTransactionId: null,
  };
}

export function canUndoFamilyTreeHistory(
  history: FamilyTreeHistoryState
): boolean {
  return history.past.length > 0;
}

export function canRedoFamilyTreeHistory(
  history: FamilyTreeHistoryState
): boolean {
  return history.future.length > 0;
}

export function pushFamilyTreeHistory(
  history: FamilyTreeHistoryState,
  nextState: FamilyTreeAuthoritativeState,
  options?: FamilyTreeHistoryTransactionOptions
): FamilyTreeHistoryState {
  if (nextState === history.present) {
    return history;
  }

  const transactionId = options?.transactionId ?? null;
  if (transactionId && transactionId === history.activeTransactionId) {
    return {
      ...history,
      present: nextState,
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
    present: nextState,
    future: [],
    activeTransactionId: transactionId,
  };
}

export function undoFamilyTreeHistory(
  history: FamilyTreeHistoryState
): FamilyTreeHistoryState {
  if (!canUndoFamilyTreeHistory(history)) {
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

export function redoFamilyTreeHistory(
  history: FamilyTreeHistoryState
): FamilyTreeHistoryState {
  if (!canRedoFamilyTreeHistory(history)) {
    return history;
  }

  const next = history.future[0];
  const nextFuture = history.future.slice(1);

  return {
    ...history,
    past: [...history.past, history.present],
    present: next,
    future: nextFuture,
    activeTransactionId: null,
  };
}
