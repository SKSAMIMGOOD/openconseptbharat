"use client";

import { useCallback, useMemo, useReducer } from "react";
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
import { canRedoFamilyTreeHistory, canUndoFamilyTreeHistory } from "../state/history.ts";
import type {
  AddRelatedMemberParams,
  ConnectExistingMembersParams,
  MemberInputFields,
} from "../state/operations.ts";
import {
  createInitialManagedState,
  familyTreeReducer,
} from "../state/reducer.ts";
import { validateFamilyTreeData } from "../validation/graph-validator.ts";

export function useFamilyTreeState() {
  const [managed, dispatch] = useReducer(
    familyTreeReducer,
    undefined,
    createInitialManagedState
  );

  const { workspace, lastError } = managed;
  const present = workspace.history.present;
  const validation = useMemo(
    () => validateFamilyTreeData(present.tree),
    [present.tree]
  );

  const createInitialMember = useCallback((payload: MemberInputFields) => {
    dispatch({ type: "CREATE_INITIAL_MEMBER", payload });
  }, []);

  const setRootMember = useCallback((memberId: MemberId) => {
    dispatch({ type: "SET_ROOT_MEMBER", payload: { memberId } });
  }, []);

  const addRelatedMember = useCallback((payload: AddRelatedMemberParams) => {
    dispatch({ type: "ADD_RELATED_MEMBER", payload });
  }, []);

  const connectExistingMembers = useCallback(
    (payload: ConnectExistingMembersParams) => {
      dispatch({ type: "CONNECT_EXISTING_MEMBERS", payload });
    },
    []
  );

  const updateMember = useCallback(
    (memberId: MemberId, updates: MemberInputFields) => {
      dispatch({ type: "UPDATE_MEMBER", payload: { memberId, updates } });
    },
    []
  );

  const removeMember = useCallback(
    (memberId: MemberId, replacementRootId?: MemberId | null) => {
      dispatch({
        type: "REMOVE_MEMBER",
        payload: { memberId, replacementRootId },
      });
    },
    []
  );

  const addRelationship = useCallback((payload: FamilyRelationship) => {
    dispatch({ type: "ADD_RELATIONSHIP", payload });
  }, []);

  const updateRelationship = useCallback(
    (
      relationshipId: RelationshipId,
      updater: (rel: FamilyRelationship) => FamilyRelationship
    ) => {
      dispatch({
        type: "UPDATE_RELATIONSHIP",
        payload: { relationshipId, updater },
      });
    },
    []
  );

  const removeRelationship = useCallback((relationshipId: RelationshipId) => {
    dispatch({ type: "REMOVE_RELATIONSHIP", payload: { relationshipId } });
  }, []);

  const updateDocumentSettings = useCallback(
    (payload: Partial<FamilyTreeDocumentSettings>) => {
      dispatch({ type: "UPDATE_DOCUMENT_SETTINGS", payload });
    },
    []
  );

  const selectMember = useCallback((memberId: MemberId | null) => {
    dispatch({ type: "SELECT_MEMBER", payload: { memberId } });
  }, []);

  const selectTextObject = useCallback((textObjectId: string | null) => {
    dispatch({ type: "SELECT_TEXT_OBJECT", payload: { textObjectId } });
  }, []);

  const updateMemberOverride = useCallback(
    (
      memberId: MemberId,
      patch: Partial<MemberNodeOverride>,
      transactionId?: string
    ) => {
      dispatch({
        type: "UPDATE_MEMBER_OVERRIDE",
        payload: { memberId, patch, transactionId },
      });
    },
    []
  );

  const resetMemberPosition = useCallback((memberId: MemberId) => {
    dispatch({ type: "RESET_MEMBER_POSITION", payload: { memberId } });
  }, []);

  const resetMemberAppearance = useCallback((memberId: MemberId) => {
    dispatch({ type: "RESET_MEMBER_APPEARANCE", payload: { memberId } });
  }, []);

  const resetAllPositions = useCallback(() => {
    dispatch({ type: "RESET_ALL_POSITIONS" });
  }, []);

  const clearAllCustomizations = useCallback(() => {
    dispatch({ type: "CLEAR_ALL_CUSTOMIZATIONS" });
  }, []);

  const addTextObject = useCallback((obj: IndependentTextObject) => {
    dispatch({ type: "ADD_TEXT_OBJECT", payload: obj });
  }, []);

  const updateTextObject = useCallback(
    (
      id: string,
      patch: Partial<IndependentTextObject>,
      transactionId?: string
    ) => {
      dispatch({
        type: "UPDATE_TEXT_OBJECT",
        payload: { id, patch, transactionId },
      });
    },
    []
  );

  const deleteTextObject = useCallback((id: string) => {
    dispatch({ type: "DELETE_TEXT_OBJECT", payload: { id } });
  }, []);

  const undo = useCallback(() => dispatch({ type: "UNDO" }), []);
  const redo = useCallback(() => dispatch({ type: "REDO" }), []);
  const resetProject = useCallback(() => dispatch({ type: "RESET_PROJECT" }), []);
  const loadProject = useCallback(
    (tree: FamilyTreeData, settings: FamilyTreeDocumentSettings) => {
      dispatch({ type: "LOAD_PROJECT", payload: { tree, settings } });
    },
    []
  );
  const markProjectSaved = useCallback(
    () => dispatch({ type: "MARK_PROJECT_SAVED" }),
    []
  );
  const clearError = useCallback(() => dispatch({ type: "CLEAR_ERROR" }), []);

  return {
    workspace,
    tree: present.tree,
    settings: present.settings,
    ui: workspace.ui,
    validation,
    lastError,
    canUndo: canUndoFamilyTreeHistory(workspace.history),
    canRedo: canRedoFamilyTreeHistory(workspace.history),
    createInitialMember,
    setRootMember,
    addRelatedMember,
    connectExistingMembers,
    updateMember,
    removeMember,
    addRelationship,
    updateRelationship,
    removeRelationship,
    updateDocumentSettings,
    selectMember,
    selectTextObject,
    updateMemberOverride,
    resetMemberPosition,
    resetMemberAppearance,
    resetAllPositions,
    clearAllCustomizations,
    addTextObject,
    updateTextObject,
    deleteTextObject,
    undo,
    redo,
    resetProject,
    loadProject,
    markProjectSaved,
    clearError,
  };
}
