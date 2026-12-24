/**
 * Free Family Tree Maker — Workspace Reducer
 *
 * Manages authoritative undo/redo history and transient UI state cleanly.
 * Authoritative operations are validated via `operations.ts` before pushing
 * to history; invalid operations leave authoritative state unchanged.
 */

import {
  createInitialAuthoritativeState,
  createInitialUiState,
} from "../constants/defaults.ts";
import type {
  FamilyTreeDocumentSettings,
  IndependentTextObject,
  MemberNodeOverride,
} from "../types/document.ts";
import type {
  FamilyRelationship,
  FamilyTreeData,
  MemberId,
  RelationshipId,
} from "../types/family.ts";
import type { FamilyTreeWorkspaceState } from "../types/state.ts";
import {
  createInitialFamilyTreeHistory,
  pushFamilyTreeHistory,
  redoFamilyTreeHistory,
  undoFamilyTreeHistory,
} from "./history.ts";
import {
  addRelatedMemberOperation,
  addRelationshipOperation,
  connectExistingMembersOperation,
  createInitialMemberOperation,
  removeMemberOperation,
  removeRelationshipOperation,
  resetProjectOperation,
  setRootMemberOperation,
  updateDocumentSettingsOperation,
  updateMemberOperation,
  updateRelationshipOperation,
  type AddRelatedMemberParams,
  type ConnectExistingMembersParams,
  type MemberInputFields,
} from "./operations.ts";

export interface FamilyTreeManagedState {
  workspace: FamilyTreeWorkspaceState;
  lastError: string | null;
}

export type FamilyTreeAction =
  | { type: "CREATE_INITIAL_MEMBER"; payload: MemberInputFields }
  | { type: "SET_ROOT_MEMBER"; payload: { memberId: MemberId } }
  | { type: "ADD_RELATED_MEMBER"; payload: AddRelatedMemberParams }
  | { type: "CONNECT_EXISTING_MEMBERS"; payload: ConnectExistingMembersParams }
  | {
      type: "UPDATE_MEMBER";
      payload: { memberId: MemberId; updates: MemberInputFields };
    }
  | {
      type: "REMOVE_MEMBER";
      payload: { memberId: MemberId; replacementRootId?: MemberId | null };
    }
  | { type: "ADD_RELATIONSHIP"; payload: FamilyRelationship }
  | {
      type: "UPDATE_RELATIONSHIP";
      payload: {
        relationshipId: RelationshipId;
        updater: (rel: FamilyRelationship) => FamilyRelationship;
      };
    }
  | { type: "REMOVE_RELATIONSHIP"; payload: { relationshipId: RelationshipId } }
  | {
      type: "UPDATE_DOCUMENT_SETTINGS";
      payload: Partial<FamilyTreeDocumentSettings>;
    }
  | { type: "UNDO" }
  | { type: "REDO" }
  | { type: "RESET_PROJECT" }
  | {
      type: "LOAD_PROJECT";
      payload: { tree: FamilyTreeData; settings: FamilyTreeDocumentSettings };
    }
  | { type: "MARK_PROJECT_SAVED" }
  | { type: "SELECT_MEMBER"; payload: { memberId: MemberId | null } }
  | { type: "SELECT_TEXT_OBJECT"; payload: { textObjectId: string | null } }
  | {
      type: "UPDATE_MEMBER_OVERRIDE";
      payload: {
        memberId: MemberId;
        patch: Partial<MemberNodeOverride>;
        transactionId?: string;
      };
    }
  | { type: "RESET_MEMBER_POSITION"; payload: { memberId: MemberId } }
  | { type: "RESET_MEMBER_APPEARANCE"; payload: { memberId: MemberId } }
  | { type: "RESET_ALL_POSITIONS" }
  | { type: "CLEAR_ALL_CUSTOMIZATIONS" }
  | { type: "ADD_TEXT_OBJECT"; payload: IndependentTextObject }
  | {
      type: "UPDATE_TEXT_OBJECT";
      payload: {
        id: string;
        patch: Partial<IndependentTextObject>;
        transactionId?: string;
      };
    }
  | { type: "DELETE_TEXT_OBJECT"; payload: { id: string } }
  | {
      type: "SELECT_RELATIONSHIP";
      payload: { relationshipId: RelationshipId | null };
    }
  | { type: "CLEAR_ERROR" };

export function createInitialManagedState(): FamilyTreeManagedState {
  return {
    workspace: {
      history: createInitialFamilyTreeHistory(createInitialAuthoritativeState()),
      ui: createInitialUiState(),
    },
    lastError: null,
  };
}

export function familyTreeReducer(
  state: FamilyTreeManagedState,
  action: FamilyTreeAction
): FamilyTreeManagedState {
  const { workspace } = state;
  const present = workspace.history.present;

  switch (action.type) {
    case "CREATE_INITIAL_MEMBER": {
      const res = createInitialMemberOperation(present, action.payload);
      if (!res.ok) return { ...state, lastError: res.error ?? null };
      return {
        workspace: {
          history: pushFamilyTreeHistory(workspace.history, res.nextState),
          ui: {
            ...workspace.ui,
            selectedMemberId: res.createdMemberId ?? null,
            isDirty: true,
          },
        },
        lastError: null,
      };
    }

    case "SET_ROOT_MEMBER": {
      const res = setRootMemberOperation(present, action.payload.memberId);
      if (!res.ok) return { ...state, lastError: res.error ?? null };
      return {
        workspace: {
          history: pushFamilyTreeHistory(workspace.history, res.nextState),
          ui: { ...workspace.ui, isDirty: true },
        },
        lastError: null,
      };
    }

    case "ADD_RELATED_MEMBER": {
      const res = addRelatedMemberOperation(present, action.payload);
      if (!res.ok) return { ...state, lastError: res.error ?? null };
      return {
        workspace: {
          history: pushFamilyTreeHistory(workspace.history, res.nextState),
          ui: { ...workspace.ui, isDirty: true },
        },
        lastError: null,
      };
    }

    case "CONNECT_EXISTING_MEMBERS": {
      const res = connectExistingMembersOperation(present, action.payload);
      if (!res.ok) return { ...state, lastError: res.error ?? null };
      return {
        workspace: {
          history: pushFamilyTreeHistory(workspace.history, res.nextState),
          ui: { ...workspace.ui, isDirty: true },
        },
        lastError: null,
      };
    }

    case "UPDATE_MEMBER": {
      const res = updateMemberOperation(
        present,
        action.payload.memberId,
        action.payload.updates
      );
      if (!res.ok) return { ...state, lastError: res.error ?? null };
      return {
        workspace: {
          history: pushFamilyTreeHistory(workspace.history, res.nextState),
          ui: { ...workspace.ui, isDirty: true },
        },
        lastError: null,
      };
    }

    case "REMOVE_MEMBER": {
      const res = removeMemberOperation(
        present,
        action.payload.memberId,
        action.payload.replacementRootId
      );
      if (!res.ok) return { ...state, lastError: res.error ?? null };
      const nextSelected =
        workspace.ui.selectedMemberId === action.payload.memberId
          ? res.nextState.tree.rootMemberId ??
            res.nextState.tree.members[0]?.id ??
            null
          : workspace.ui.selectedMemberId;
      // Clean up orphaned override for deleted member
      const prevOverrides = res.nextState.settings.layoutOverrides;
      let nextStateWithCleanOverrides = res.nextState;
      if (prevOverrides && prevOverrides[action.payload.memberId]) {
        const cleaned = { ...prevOverrides };
        delete cleaned[action.payload.memberId];
        nextStateWithCleanOverrides = {
          ...res.nextState,
          settings: {
            ...res.nextState.settings,
            layoutOverrides: cleaned,
          },
        };
      }
      return {
        workspace: {
          history: pushFamilyTreeHistory(
            workspace.history,
            nextStateWithCleanOverrides
          ),
          ui: {
            ...workspace.ui,
            selectedMemberId: nextSelected,
            selectedRelationshipId: null,
            isDirty: true,
          },
        },
        lastError: null,
      };
    }

    case "ADD_RELATIONSHIP": {
      const res = addRelationshipOperation(present, action.payload);
      if (!res.ok) return { ...state, lastError: res.error ?? null };
      return {
        workspace: {
          history: pushFamilyTreeHistory(workspace.history, res.nextState),
          ui: { ...workspace.ui, isDirty: true },
        },
        lastError: null,
      };
    }

    case "UPDATE_RELATIONSHIP": {
      const res = updateRelationshipOperation(
        present,
        action.payload.relationshipId,
        action.payload.updater
      );
      if (!res.ok) return { ...state, lastError: res.error ?? null };
      return {
        workspace: {
          history: pushFamilyTreeHistory(workspace.history, res.nextState),
          ui: { ...workspace.ui, isDirty: true },
        },
        lastError: null,
      };
    }

    case "REMOVE_RELATIONSHIP": {
      const res = removeRelationshipOperation(
        present,
        action.payload.relationshipId
      );
      if (!res.ok) return { ...state, lastError: res.error ?? null };
      return {
        workspace: {
          history: pushFamilyTreeHistory(workspace.history, res.nextState),
          ui: {
            ...workspace.ui,
            selectedRelationshipId: null,
            isDirty: true,
          },
        },
        lastError: null,
      };
    }

    case "UPDATE_DOCUMENT_SETTINGS": {
      const res = updateDocumentSettingsOperation(present, action.payload);
      return {
        workspace: {
          history: pushFamilyTreeHistory(workspace.history, res.nextState),
          ui: { ...workspace.ui, isDirty: true },
        },
        lastError: null,
      };
    }

    case "UNDO": {
      const nextHistory = undoFamilyTreeHistory(workspace.history);
      const validIds = new Set(nextHistory.present.tree.members.map((m) => m.id));
      const nextSelected =
        workspace.ui.selectedMemberId &&
        validIds.has(workspace.ui.selectedMemberId)
          ? workspace.ui.selectedMemberId
          : nextHistory.present.tree.rootMemberId ??
            nextHistory.present.tree.members[0]?.id ??
            null;
      return {
        workspace: {
          history: nextHistory,
          ui: { ...workspace.ui, selectedMemberId: nextSelected },
        },
        lastError: null,
      };
    }

    case "REDO": {
      const nextHistory = redoFamilyTreeHistory(workspace.history);
      const validIds = new Set(nextHistory.present.tree.members.map((m) => m.id));
      const nextSelected =
        workspace.ui.selectedMemberId &&
        validIds.has(workspace.ui.selectedMemberId)
          ? workspace.ui.selectedMemberId
          : nextHistory.present.tree.rootMemberId ??
            nextHistory.present.tree.members[0]?.id ??
            null;
      return {
        workspace: {
          history: nextHistory,
          ui: { ...workspace.ui, selectedMemberId: nextSelected },
        },
        lastError: null,
      };
    }

    case "RESET_PROJECT":
      return {
        workspace: {
          history: createInitialFamilyTreeHistory(resetProjectOperation()),
          ui: createInitialUiState(),
        },
        lastError: null,
      };

    case "LOAD_PROJECT": {
      const { tree, settings } = action.payload;
      return {
        workspace: {
          history: createInitialFamilyTreeHistory({ tree, settings }),
          ui: {
            ...createInitialUiState(),
            selectedMemberId:
              tree.rootMemberId ?? tree.members[0]?.id ?? null,
            isDirty: false,
          },
        },
        lastError: null,
      };
    }

    case "MARK_PROJECT_SAVED":
      return {
        ...state,
        workspace: {
          ...workspace,
          ui: { ...workspace.ui, isDirty: false },
        },
      };

    case "SELECT_MEMBER":
      return {
        ...state,
        workspace: {
          ...workspace,
          ui: {
            ...workspace.ui,
            selectedMemberId: action.payload.memberId,
            selectedTextObjectId: action.payload.memberId
              ? null
              : workspace.ui.selectedTextObjectId,
          },
        },
      };

    case "SELECT_TEXT_OBJECT":
      return {
        ...state,
        workspace: {
          ...workspace,
          ui: {
            ...workspace.ui,
            selectedTextObjectId: action.payload.textObjectId,
            selectedMemberId: action.payload.textObjectId
              ? null
              : workspace.ui.selectedMemberId,
          },
        },
      };

    case "UPDATE_MEMBER_OVERRIDE": {
      const { memberId, patch, transactionId } = action.payload;
      const existingOverrides = present.settings.layoutOverrides ?? {};
      const current = existingOverrides[memberId] ?? { memberId };
      const nextState = {
        ...present,
        settings: {
          ...present.settings,
          layoutOverrides: {
            ...existingOverrides,
            [memberId]: { ...current, ...patch, memberId },
          },
        },
      };
      return {
        workspace: {
          history: pushFamilyTreeHistory(
            workspace.history,
            nextState,
            transactionId ? { transactionId } : undefined
          ),
          ui: { ...workspace.ui, isDirty: true },
        },
        lastError: null,
      };
    }

    case "RESET_MEMBER_POSITION": {
      const { memberId } = action.payload;
      const existingOverrides = present.settings.layoutOverrides ?? {};
      const current = existingOverrides[memberId];
      if (!current) return state;
      const nextOverride: MemberNodeOverride = {
        ...current,
        xPt: undefined,
        yPt: undefined,
        pageNumber: undefined,
        locked: false,
      };
      const nextState = {
        ...present,
        settings: {
          ...present.settings,
          layoutOverrides: {
            ...existingOverrides,
            [memberId]: nextOverride,
          },
        },
      };
      return {
        workspace: {
          history: pushFamilyTreeHistory(workspace.history, nextState),
          ui: { ...workspace.ui, isDirty: true },
        },
        lastError: null,
      };
    }

    case "RESET_MEMBER_APPEARANCE": {
      const { memberId } = action.payload;
      const existingOverrides = present.settings.layoutOverrides ?? {};
      const current = existingOverrides[memberId];
      if (!current) return state;
      const nextOverride: MemberNodeOverride = {
        memberId,
        pageNumber: current.pageNumber,
        xPt: current.xPt,
        yPt: current.yPt,
        locked: current.locked,
        customDisplayName: current.customDisplayName,
        showNameOverride: current.showNameOverride,
        customDisplayLabel: current.customDisplayLabel,
        additionalText: current.additionalText,
      };
      const nextState = {
        ...present,
        settings: {
          ...present.settings,
          layoutOverrides: {
            ...existingOverrides,
            [memberId]: nextOverride,
          },
        },
      };
      return {
        workspace: {
          history: pushFamilyTreeHistory(workspace.history, nextState),
          ui: { ...workspace.ui, isDirty: true },
        },
        lastError: null,
      };
    }

    case "RESET_ALL_POSITIONS": {
      const existingOverrides = present.settings.layoutOverrides ?? {};
      const nextOverrides: Record<string, MemberNodeOverride> = {};
      for (const [id, ov] of Object.entries(existingOverrides)) {
        nextOverrides[id] = {
          ...ov,
          xPt: undefined,
          yPt: undefined,
          pageNumber: undefined,
          locked: false,
        };
      }
      const nextState = {
        ...present,
        settings: {
          ...present.settings,
          layoutMode:
            present.settings.layoutMode === "manual-positioning"
              ? ("smart-auto" as const)
              : present.settings.layoutMode,
          layoutOverrides: nextOverrides,
        },
      };
      return {
        workspace: {
          history: pushFamilyTreeHistory(workspace.history, nextState),
          ui: { ...workspace.ui, isDirty: true },
        },
        lastError: null,
      };
    }

    case "CLEAR_ALL_CUSTOMIZATIONS": {
      const nextState = {
        ...present,
        settings: {
          ...present.settings,
          layoutMode: "smart-auto" as const,
          layoutOverrides: {},
          independentTextObjects: [],
        },
      };
      return {
        workspace: {
          history: pushFamilyTreeHistory(workspace.history, nextState),
          ui: {
            ...workspace.ui,
            selectedTextObjectId: null,
            isDirty: true,
          },
        },
        lastError: null,
      };
    }

    case "ADD_TEXT_OBJECT": {
      const prevObjects = present.settings.independentTextObjects ?? [];
      const nextState = {
        ...present,
        settings: {
          ...present.settings,
          independentTextObjects: [...prevObjects, action.payload],
        },
      };
      return {
        workspace: {
          history: pushFamilyTreeHistory(workspace.history, nextState),
          ui: {
            ...workspace.ui,
            selectedTextObjectId: action.payload.id,
            selectedMemberId: null,
            isDirty: true,
          },
        },
        lastError: null,
      };
    }

    case "UPDATE_TEXT_OBJECT": {
      const { id, patch, transactionId } = action.payload;
      const prevObjects = present.settings.independentTextObjects ?? [];
      const nextObjects = prevObjects.map((obj) =>
        obj.id === id ? { ...obj, ...patch, id } : obj
      );
      const nextState = {
        ...present,
        settings: {
          ...present.settings,
          independentTextObjects: nextObjects,
        },
      };
      return {
        workspace: {
          history: pushFamilyTreeHistory(
            workspace.history,
            nextState,
            transactionId ? { transactionId } : undefined
          ),
          ui: { ...workspace.ui, isDirty: true },
        },
        lastError: null,
      };
    }

    case "DELETE_TEXT_OBJECT": {
      const prevObjects = present.settings.independentTextObjects ?? [];
      const nextState = {
        ...present,
        settings: {
          ...present.settings,
          independentTextObjects: prevObjects.filter(
            (o) => o.id !== action.payload.id
          ),
        },
      };
      return {
        workspace: {
          history: pushFamilyTreeHistory(workspace.history, nextState),
          ui: {
            ...workspace.ui,
            selectedTextObjectId:
              workspace.ui.selectedTextObjectId === action.payload.id
                ? null
                : workspace.ui.selectedTextObjectId,
            isDirty: true,
          },
        },
        lastError: null,
      };
    }

    case "SELECT_RELATIONSHIP":
      return {
        ...state,
        workspace: {
          ...workspace,
          ui: {
            ...workspace.ui,
            selectedRelationshipId: action.payload.relationshipId,
          },
        },
      };

    case "CLEAR_ERROR":
      return { ...state, lastError: null };
  }
}
