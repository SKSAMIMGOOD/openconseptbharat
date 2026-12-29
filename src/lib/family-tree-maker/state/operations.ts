/**
 * Free Family Tree Maker — Atomic State Operations & Validation Integration
 *
 * Every operation validates inputs and runs Phase 1's `validateFamilyTreeData`
 * before committing. Invalid operations leave existing project data unchanged
 * and return human-friendly messages (never internal error codes).
 */

import { createInitialAuthoritativeState } from "../constants/defaults.ts";
import { getFamilyTreeDictionary } from "../languages/dictionary.ts";
import type { FamilyTreeDocumentSettings } from "../types/document.ts";
import type {
  FamilyMember,
  FamilyRelationship,
  FamilyTreeData,
  LivingStatus,
  MemberGender,
  MemberId,
  ParentChildNature,
  RelationshipId,
  SpouseRelationshipStatus,
} from "../types/family.ts";
import type { FamilyTreeAuthoritativeState } from "../types/state.ts";
import {
  analyzeMemberDeletion,
  removeMemberSafely,
  validateFamilyTreeData,
  type FamilyValidationIssue,
  type MemberDeletionImpact,
} from "../validation/graph-validator.ts";
import { createMemberId, createRelationshipId } from "./id-generator.ts";

export type SequentialRelationshipAction =
  | "son"
  | "daughter"
  | "child"
  | "spouse"
  | "father"
  | "mother"
  | "sibling"
  | "other";

export interface MemberInputFields {
  fullName: string;
  gender?: MemberGender;
  livingStatus?: LivingStatus;
  dateOfBirth?: string;
  dateOfDeath?: string;
  age?: string;
  address?: string;
  remarks?: string;
}

export interface AddRelatedMemberParams {
  anchorMemberId: MemberId;
  action: SequentialRelationshipAction;
  member: MemberInputFields;
  nature?: ParentChildNature;
  spouseStatus?: SpouseRelationshipStatus;
  customLabel?: string;
  /** Explicit co-parent ID when adding a child (never auto-inferred across spouses) */
  coParentId?: MemberId | null;
  /** Explicit shared parent IDs when adding a sibling */
  sharedParentIds?: MemberId[];
}

export interface ConnectExistingMembersParams {
  anchorMemberId: MemberId;
  targetMemberId: MemberId;
  action: SequentialRelationshipAction;
  nature?: ParentChildNature;
  spouseStatus?: SpouseRelationshipStatus;
  customLabel?: string;
  coParentId?: MemberId | null;
  sharedParentIds?: MemberId[];
}

export interface OperationResult {
  ok: boolean;
  nextState: FamilyTreeAuthoritativeState;
  error?: string;
  createdMemberId?: MemberId;
  deletionImpact?: MemberDeletionImpact;
}

function formatValidationIssue(
  issue: FamilyValidationIssue,
  state: FamilyTreeAuthoritativeState
): string {
  const dict = getFamilyTreeDictionary(state.settings.language);
  switch (issue.code) {
    case "SELF_REFERENCING_RELATIONSHIP":
      return dict.validation.selfReferencing;
    case "CIRCULAR_ANCESTRY":
      return dict.validation.circularAncestry;
    case "DUPLICATE_RELATIONSHIP_CONNECTION":
    case "DUPLICATE_RELATIONSHIP_ID":
      return dict.validation.duplicateConnection;
    case "INVALID_PARENT_CHILD_CONFLICT":
      return dict.validation.parentSpouseConflict;
    case "MISSING_MEMBER_REFERENCE":
    case "MISSING_ROOT_MEMBER":
      return dict.validation.missingMember;
    default:
      return issue.message;
  }
}

function validateOptionalMemberFields(
  input: MemberInputFields,
  state: FamilyTreeAuthoritativeState
): string | null {
  const dict = getFamilyTreeDictionary(state.settings.language);
  if (!input.fullName || input.fullName.trim().length === 0) {
    return dict.validation.nameRequired;
  }

  if (input.age !== undefined && input.age.trim() !== "") {
    const parsedAge = Number(input.age.trim());
    if (!Number.isFinite(parsedAge) || parsedAge < 0 || parsedAge > 150) {
      return dict.validation.invalidAge;
    }
  }

  if (
    input.dateOfBirth &&
    input.dateOfDeath &&
    input.dateOfBirth.trim() !== "" &&
    input.dateOfDeath.trim() !== ""
  ) {
    const dob = Date.parse(input.dateOfBirth);
    const dod = Date.parse(input.dateOfDeath);
    if (!Number.isNaN(dob) && !Number.isNaN(dod) && dod < dob) {
      return dict.validation.invalidDateOrder;
    }
  }

  return null;
}

function buildMemberRecord(
  id: MemberId,
  input: MemberInputFields,
  defaultGender?: MemberGender
): FamilyMember {
  return {
    id,
    fullName: input.fullName.trim(),
    gender: input.gender ?? defaultGender ?? "unspecified",
    livingStatus: input.livingStatus ?? "unknown",
    dateOfBirth: input.dateOfBirth?.trim() || undefined,
    dateOfDeath: input.dateOfDeath?.trim() || undefined,
    age: input.age?.trim() || undefined,
    address: input.address?.trim() || undefined,
    remarks: input.remarks?.trim() || undefined,
  };
}

function inferDefaultGenderForAction(
  action: SequentialRelationshipAction
): MemberGender | undefined {
  if (action === "son" || action === "father") return "male";
  if (action === "daughter" || action === "mother") return "female";
  return undefined;
}

function buildRelationshipsForAction(params: {
  anchorMemberId: MemberId;
  targetMemberId: MemberId;
  action: SequentialRelationshipAction;
  nature?: ParentChildNature;
  spouseStatus?: SpouseRelationshipStatus;
  customLabel?: string;
  coParentId?: MemberId | null;
  sharedParentIds?: MemberId[];
}): FamilyRelationship[] {
  const {
    anchorMemberId,
    targetMemberId,
    action,
    nature = "biological",
    spouseStatus = "married",
    customLabel,
    coParentId,
    sharedParentIds,
  } = params;

  const trimmedLabel = customLabel?.trim() || undefined;

  switch (action) {
    case "son":
    case "daughter":
    case "child": {
      const edges: FamilyRelationship[] = [
        {
          id: createRelationshipId(),
          kind: "parent-child",
          parentId: anchorMemberId,
          childId: targetMemberId,
          nature,
          customLabel: trimmedLabel,
        },
      ];
      if (coParentId && coParentId !== anchorMemberId) {
        edges.push({
          id: createRelationshipId(),
          kind: "parent-child",
          parentId: coParentId,
          childId: targetMemberId,
          nature,
          customLabel: trimmedLabel,
        });
      }
      return edges;
    }

    case "father":
    case "mother":
      return [
        {
          id: createRelationshipId(),
          kind: "parent-child",
          parentId: targetMemberId,
          childId: anchorMemberId,
          nature,
          customLabel: trimmedLabel,
        },
      ];

    case "spouse":
      return [
        {
          id: createRelationshipId(),
          kind: "spouse",
          memberAId: anchorMemberId,
          memberBId: targetMemberId,
          status: spouseStatus,
          customLabel: trimmedLabel,
        },
      ];

    case "sibling": {
      if (sharedParentIds && sharedParentIds.length > 0) {
        return sharedParentIds.map((parentId) => ({
          id: createRelationshipId(),
          kind: "parent-child",
          parentId,
          childId: targetMemberId,
          nature,
          customLabel: trimmedLabel,
        }));
      }
      return [
        {
          id: createRelationshipId(),
          kind: "unspecified",
          fromMemberId: anchorMemberId,
          toMemberId: targetMemberId,
          customLabel: trimmedLabel || "Sibling",
        },
      ];
    }

    case "other":
      return [
        {
          id: createRelationshipId(),
          kind: "unspecified",
          fromMemberId: anchorMemberId,
          toMemberId: targetMemberId,
          customLabel: trimmedLabel,
        },
      ];
  }
}

function commitTreeIfValid(
  prevState: FamilyTreeAuthoritativeState,
  candidateTree: FamilyTreeData,
  createdMemberId?: MemberId
): OperationResult {
  const validation = validateFamilyTreeData(candidateTree);
  if (!validation.isValid) {
    return {
      ok: false,
      nextState: prevState,
      error: formatValidationIssue(validation.errors[0], prevState),
    };
  }

  return {
    ok: true,
    nextState: {
      ...prevState,
      tree: candidateTree,
    },
    createdMemberId,
  };
}

export function createInitialMemberOperation(
  prevState: FamilyTreeAuthoritativeState,
  input: MemberInputFields
): OperationResult {
  const fieldError = validateOptionalMemberFields(input, prevState);
  if (fieldError) {
    return { ok: false, nextState: prevState, error: fieldError };
  }

  const newId = createMemberId();
  const newMember = buildMemberRecord(newId, input);
  const candidateTree: FamilyTreeData = {
    ...prevState.tree,
    rootMemberId: newId,
    members: [...prevState.tree.members, newMember],
  };

  return commitTreeIfValid(prevState, candidateTree, newId);
}

export function setRootMemberOperation(
  prevState: FamilyTreeAuthoritativeState,
  memberId: MemberId
): OperationResult {
  const candidateTree: FamilyTreeData = {
    ...prevState.tree,
    rootMemberId: memberId,
  };
  return commitTreeIfValid(prevState, candidateTree);
}

export function addRelatedMemberOperation(
  prevState: FamilyTreeAuthoritativeState,
  params: AddRelatedMemberParams
): OperationResult {
  const fieldError = validateOptionalMemberFields(params.member, prevState);
  if (fieldError) {
    return { ok: false, nextState: prevState, error: fieldError };
  }

  const newId = createMemberId();
  const newMember = buildMemberRecord(
    newId,
    params.member,
    inferDefaultGenderForAction(params.action)
  );
  const newRelationships = buildRelationshipsForAction({
    anchorMemberId: params.anchorMemberId,
    targetMemberId: newId,
    action: params.action,
    nature: params.nature,
    spouseStatus: params.spouseStatus,
    customLabel: params.customLabel,
    coParentId: params.coParentId,
    sharedParentIds: params.sharedParentIds,
  });

  const candidateTree: FamilyTreeData = {
    ...prevState.tree,
    members: [...prevState.tree.members, newMember],
    relationships: [...prevState.tree.relationships, ...newRelationships],
  };

  return commitTreeIfValid(prevState, candidateTree, newId);
}

export function connectExistingMembersOperation(
  prevState: FamilyTreeAuthoritativeState,
  params: ConnectExistingMembersParams
): OperationResult {
  const newRelationships = buildRelationshipsForAction({
    anchorMemberId: params.anchorMemberId,
    targetMemberId: params.targetMemberId,
    action: params.action,
    nature: params.nature,
    spouseStatus: params.spouseStatus,
    customLabel: params.customLabel,
    coParentId: params.coParentId,
    sharedParentIds: params.sharedParentIds,
  });

  const candidateTree: FamilyTreeData = {
    ...prevState.tree,
    relationships: [...prevState.tree.relationships, ...newRelationships],
  };

  return commitTreeIfValid(prevState, candidateTree);
}

export function updateMemberOperation(
  prevState: FamilyTreeAuthoritativeState,
  memberId: MemberId,
  updates: MemberInputFields
): OperationResult {
  const fieldError = validateOptionalMemberFields(updates, prevState);
  if (fieldError) {
    return { ok: false, nextState: prevState, error: fieldError };
  }

  const exists = prevState.tree.members.some((m) => m.id === memberId);
  if (!exists) {
    return {
      ok: false,
      nextState: prevState,
      error: getFamilyTreeDictionary(prevState.settings.language).validation
        .missingMember,
    };
  }

  const nextMembers = prevState.tree.members.map((member) => {
    if (member.id !== memberId) return member;
    return {
      ...member,
      fullName: updates.fullName.trim(),
      gender: updates.gender ?? member.gender,
      livingStatus: updates.livingStatus ?? member.livingStatus,
      dateOfBirth: updates.dateOfBirth?.trim() || undefined,
      dateOfDeath: updates.dateOfDeath?.trim() || undefined,
      age: updates.age?.trim() || undefined,
      address: updates.address?.trim() || undefined,
      remarks: updates.remarks?.trim() || undefined,
    };
  });

  const candidateTree: FamilyTreeData = {
    ...prevState.tree,
    members: nextMembers,
  };

  return commitTreeIfValid(prevState, candidateTree);
}

export function removeMemberOperation(
  prevState: FamilyTreeAuthoritativeState,
  memberId: MemberId,
  replacementRootId?: MemberId | null
): OperationResult {
  const dict = getFamilyTreeDictionary(prevState.settings.language);
  const impact = analyzeMemberDeletion(prevState.tree, memberId);
  if (!impact.memberExists) {
    return {
      ok: false,
      nextState: prevState,
      error: dict.validation.missingMember,
    };
  }

  const remainingCount = prevState.tree.members.length - 1;
  if (impact.clearsRootMember && remainingCount > 0) {
    if (
      !replacementRootId ||
      replacementRootId === memberId ||
      !prevState.tree.members.some((m) => m.id === replacementRootId)
    ) {
      return {
        ok: false,
        nextState: prevState,
        error: dict.validation.replacementRootRequired,
        deletionImpact: impact,
      };
    }
  }

  const removal = removeMemberSafely(prevState.tree, memberId);
  const nextTree: FamilyTreeData = {
    ...removal.tree,
    rootMemberId:
      impact.clearsRootMember && remainingCount > 0
        ? replacementRootId ?? null
        : removal.tree.rootMemberId,
  };

  const result = commitTreeIfValid(prevState, nextTree);
  if (result.ok && result.nextState.settings.independentTextObjects) {
    const cleanedTextObjects = result.nextState.settings.independentTextObjects.map(
      (obj) =>
        obj.connection?.targetMemberId === memberId
          ? { ...obj, connection: undefined }
          : obj
    );
    result.nextState = {
      ...result.nextState,
      settings: {
        ...result.nextState.settings,
        independentTextObjects: cleanedTextObjects,
      },
    };
  }
  return {
    ...result,
    deletionImpact: removal.impact,
  };
}

export function addRelationshipOperation(
  prevState: FamilyTreeAuthoritativeState,
  relationship: FamilyRelationship
): OperationResult {
  const candidateTree: FamilyTreeData = {
    ...prevState.tree,
    relationships: [...prevState.tree.relationships, relationship],
  };
  return commitTreeIfValid(prevState, candidateTree);
}

export function updateRelationshipOperation(
  prevState: FamilyTreeAuthoritativeState,
  relationshipId: RelationshipId,
  updater: (rel: FamilyRelationship) => FamilyRelationship
): OperationResult {
  const candidateTree: FamilyTreeData = {
    ...prevState.tree,
    relationships: prevState.tree.relationships.map((rel) =>
      rel.id === relationshipId ? updater(rel) : rel
    ),
  };
  return commitTreeIfValid(prevState, candidateTree);
}

export function removeRelationshipOperation(
  prevState: FamilyTreeAuthoritativeState,
  relationshipId: RelationshipId
): OperationResult {
  const candidateTree: FamilyTreeData = {
    ...prevState.tree,
    relationships: prevState.tree.relationships.filter(
      (rel) => rel.id !== relationshipId
    ),
  };
  return commitTreeIfValid(prevState, candidateTree);
}

export function updateDocumentSettingsOperation(
  prevState: FamilyTreeAuthoritativeState,
  updates: Partial<FamilyTreeDocumentSettings>
): OperationResult {
  return {
    ok: true,
    nextState: {
      ...prevState,
      settings: {
        ...prevState.settings,
        ...updates,
      },
    },
  };
}

export function resetProjectOperation(): FamilyTreeAuthoritativeState {
  return createInitialAuthoritativeState();
}
