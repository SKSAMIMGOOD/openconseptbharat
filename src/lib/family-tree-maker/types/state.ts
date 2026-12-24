/**
 * Free Family Tree Maker — Editor & Undo/Redo State Types
 *
 * Separates authoritative document/genealogy state (tracked by undo/redo)
 * from transient UI state (selection, zoom, active panel).
 */

import type { FamilyTreeDocumentSettings } from "./document.ts";
import type { FamilyTreeData, MemberId, RelationshipId } from "./family.ts";

export interface FamilyTreeAuthoritativeState {
  tree: FamilyTreeData;
  settings: FamilyTreeDocumentSettings;
}

export interface FamilyTreeHistoryState {
  past: FamilyTreeAuthoritativeState[];
  present: FamilyTreeAuthoritativeState;
  future: FamilyTreeAuthoritativeState[];
  maxLength: number;
  activeTransactionId: string | null;
}

export interface FamilyTreeHistoryTransactionOptions {
  transactionId?: string;
}

export interface FamilyTreeUiState {
  selectedMemberId: MemberId | null;
  selectedRelationshipId: RelationshipId | null;
  selectedTextObjectId: string | null;
  zoomPercent: number;
  isDirty: boolean;
}

export interface FamilyTreeWorkspaceState {
  history: FamilyTreeHistoryState;
  ui: FamilyTreeUiState;
}
