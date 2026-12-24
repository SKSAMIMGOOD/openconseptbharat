/**
 * Free Family Tree Maker — Data Integrity & Graph Validation Utilities
 *
 * Pure validation functions for genealogy graphs:
 * - Duplicate member IDs & duplicate relationship IDs
 * - Missing relationship references
 * - Self-referencing relationships
 * - Circular ancestry relationships (parent -> child cycles)
 * - Duplicate relationship connections
 * - Invalid parent-child connections (e.g. spouse/parent-child conflict)
 * - Disconnected family branches
 * - Safe member deletion analysis & execution (never silently deletes branches)
 */

import type {
  FamilyMember,
  FamilyRelationship,
  FamilyTreeData,
  MemberId,
  ParentChildRelationship,
  RelationshipId,
} from "../types/family.ts";

export type ValidationSeverity = "error" | "warning";

export type FamilyValidationCode =
  | "DUPLICATE_MEMBER_ID"
  | "EMPTY_MEMBER_ID"
  | "DUPLICATE_RELATIONSHIP_ID"
  | "MISSING_ROOT_MEMBER"
  | "MISSING_MEMBER_REFERENCE"
  | "SELF_REFERENCING_RELATIONSHIP"
  | "CIRCULAR_ANCESTRY"
  | "DUPLICATE_RELATIONSHIP_CONNECTION"
  | "INVALID_PARENT_CHILD_CONFLICT"
  | "MULTIPLE_BIOLOGICAL_PARENTS_EXCEEDED"
  | "DISCONNECTED_BRANCHES";

export interface FamilyValidationIssue {
  code: FamilyValidationCode;
  severity: ValidationSeverity;
  message: string;
  memberIds?: MemberId[];
  relationshipIds?: RelationshipId[];
}

export interface FamilyTreeValidationResult {
  isValid: boolean;
  errors: FamilyValidationIssue[];
  warnings: FamilyValidationIssue[];
  branches: MemberId[][];
}

export interface MemberDeletionImpact {
  memberExists: boolean;
  affectedRelationships: FamilyRelationship[];
  disconnectedBranchesAfterRemoval: MemberId[][];
  clearsRootMember: boolean;
}

export interface SafeMemberRemovalResult {
  tree: FamilyTreeData;
  impact: MemberDeletionImpact;
}

function getRelationshipEndpoints(rel: FamilyRelationship): [MemberId, MemberId] {
  switch (rel.kind) {
    case "parent-child":
      return [rel.parentId, rel.childId];
    case "spouse":
      return [rel.memberAId, rel.memberBId];
    case "unspecified":
      return [rel.fromMemberId, rel.toMemberId];
  }
}

function normalizePairKey(a: MemberId, b: MemberId): string {
  return a < b ? `${a}::${b}` : `${b}::${a}`;
}

/**
 * Returns all relationships connected to a given member ID.
 */
export function getRelationshipsForMember(
  tree: FamilyTreeData,
  memberId: MemberId
): FamilyRelationship[] {
  return tree.relationships.filter((rel) => {
    const [a, b] = getRelationshipEndpoints(rel);
    return a === memberId || b === memberId;
  });
}

/**
 * Computes connected components (branches) across all valid member references.
 */
export function findFamilyBranches(
  members: readonly FamilyMember[],
  relationships: readonly FamilyRelationship[]
): MemberId[][] {
  const memberIds = new Set(members.map((m) => m.id));
  const adjacency = new Map<MemberId, Set<MemberId>>();

  for (const id of Array.from(memberIds)) {
    adjacency.set(id, new Set());
  }

  for (const rel of relationships) {
    const [a, b] = getRelationshipEndpoints(rel);
    if (memberIds.has(a) && memberIds.has(b) && a !== b) {
      adjacency.get(a)?.add(b);
      adjacency.get(b)?.add(a);
    }
  }

  const visited = new Set<MemberId>();
  const branches: MemberId[][] = [];

  for (const member of members) {
    if (!member.id || visited.has(member.id)) continue;

    const component: MemberId[] = [];
    const queue: MemberId[] = [member.id];
    visited.add(member.id);

    while (queue.length > 0) {
      const current = queue.shift()!;
      component.push(current);

      const neighbors = adjacency.get(current);
      if (!neighbors) continue;
      for (const neighbor of Array.from(neighbors)) {
        if (!visited.has(neighbor)) {
          visited.add(neighbor);
          queue.push(neighbor);
        }
      }
    }

    branches.push(component);
  }

  return branches;
}

/**
 * Detects directed cycles in parent -> child relationships.
 */
function detectAncestryCycles(
  parentChildEdges: readonly ParentChildRelationship[]
): MemberId[][] {
  const childrenMap = new Map<MemberId, MemberId[]>();
  const nodes = new Set<MemberId>();

  for (const edge of parentChildEdges) {
    if (edge.parentId === edge.childId) continue;
    nodes.add(edge.parentId);
    nodes.add(edge.childId);
    const list = childrenMap.get(edge.parentId) ?? [];
    list.push(edge.childId);
    childrenMap.set(edge.parentId, list);
  }

  const state = new Map<MemberId, "visiting" | "visited">();
  const stack: MemberId[] = [];
  const cycles: MemberId[][] = [];
  const seenCycleKeys = new Set<string>();

  function dfs(node: MemberId): void {
    state.set(node, "visiting");
    stack.push(node);

    const children = childrenMap.get(node) ?? [];
    for (const child of children) {
      const childState = state.get(child);
      if (childState === "visiting") {
        const startIndex = stack.indexOf(child);
        if (startIndex !== -1) {
          const cycle = stack.slice(startIndex);
          const key = [...cycle].sort().join("|");
          if (!seenCycleKeys.has(key)) {
            seenCycleKeys.add(key);
            cycles.push(cycle);
          }
        }
      } else if (!childState) {
        dfs(child);
      }
    }

    stack.pop();
    state.set(node, "visited");
  }

  for (const node of Array.from(nodes)) {
    if (!state.has(node)) {
      dfs(node);
    }
  }

  return cycles;
}

/**
 * Validates a complete FamilyTreeData graph for structural and referential integrity.
 */
export function validateFamilyTreeData(
  tree: FamilyTreeData
): FamilyTreeValidationResult {
  const errors: FamilyValidationIssue[] = [];
  const warnings: FamilyValidationIssue[] = [];

  // 1. Member ID uniqueness & emptiness
  const memberIds = new Set<MemberId>();
  const duplicateMemberIds = new Set<MemberId>();

  for (const member of tree.members) {
    if (!member.id || member.id.trim() === "") {
      errors.push({
        code: "EMPTY_MEMBER_ID",
        severity: "error",
        message: "A family member entry is missing a valid unique ID.",
      });
      continue;
    }
    if (memberIds.has(member.id)) {
      duplicateMemberIds.add(member.id);
    } else {
      memberIds.add(member.id);
    }
  }

  for (const dupId of Array.from(duplicateMemberIds)) {
    errors.push({
      code: "DUPLICATE_MEMBER_ID",
      severity: "error",
      message: `Duplicate member ID detected: "${dupId}".`,
      memberIds: [dupId],
    });
  }

  // Root member check
  if (tree.rootMemberId !== null && !memberIds.has(tree.rootMemberId)) {
    errors.push({
      code: "MISSING_ROOT_MEMBER",
      severity: "error",
      message: `Selected starting member "${tree.rootMemberId}" does not exist in members.`,
      memberIds: [tree.rootMemberId],
    });
  }

  // 2. Relationship validation
  const seenRelationshipIds = new Set<RelationshipId>();
  const seenParentChildPairs = new Set<string>();
  const seenSpousePairs = new Set<string>();
  const seenUnspecifiedPairs = new Set<string>();
  const spousePairSet = new Set<string>();
  const biologicalParentCounts = new Map<MemberId, number>();
  const parentChildEdges: ParentChildRelationship[] = [];

  for (const rel of tree.relationships) {
    if (seenRelationshipIds.has(rel.id)) {
      errors.push({
        code: "DUPLICATE_RELATIONSHIP_ID",
        severity: "error",
        message: `Duplicate relationship ID detected: "${rel.id}".`,
        relationshipIds: [rel.id],
      });
    } else {
      seenRelationshipIds.add(rel.id);
    }

    const [a, b] = getRelationshipEndpoints(rel);

    if (a === b) {
      errors.push({
        code: "SELF_REFERENCING_RELATIONSHIP",
        severity: "error",
        message: `Relationship "${rel.id}" references the same member "${a}" twice.`,
        memberIds: [a],
        relationshipIds: [rel.id],
      });
      continue;
    }

    if (!memberIds.has(a) || !memberIds.has(b)) {
      const missing: MemberId[] = [];
      if (!memberIds.has(a)) missing.push(a);
      if (!memberIds.has(b)) missing.push(b);
      errors.push({
        code: "MISSING_MEMBER_REFERENCE",
        severity: "error",
        message: `Relationship "${rel.id}" references missing member ID(s): ${missing.join(", ")}.`,
        memberIds: missing,
        relationshipIds: [rel.id],
      });
      continue;
    }

    if (rel.kind === "spouse") {
      const pairKey = normalizePairKey(a, b);
      spousePairSet.add(pairKey);
      if (seenSpousePairs.has(pairKey)) {
        errors.push({
          code: "DUPLICATE_RELATIONSHIP_CONNECTION",
          severity: "error",
          message: `Duplicate spouse relationship between "${a}" and "${b}".`,
          memberIds: [a, b],
          relationshipIds: [rel.id],
        });
      } else {
        seenSpousePairs.add(pairKey);
      }
    } else if (rel.kind === "parent-child") {
      parentChildEdges.push(rel);
      const directedKey = `${rel.parentId}->${rel.childId}::${rel.nature}`;
      if (seenParentChildPairs.has(directedKey)) {
        errors.push({
          code: "DUPLICATE_RELATIONSHIP_CONNECTION",
          severity: "error",
          message: `Duplicate parent-child relationship (${rel.nature}) from "${rel.parentId}" to "${rel.childId}".`,
          memberIds: [rel.parentId, rel.childId],
          relationshipIds: [rel.id],
        });
      } else {
        seenParentChildPairs.add(directedKey);
      }

      if (rel.nature === "biological") {
        const nextCount = (biologicalParentCounts.get(rel.childId) ?? 0) + 1;
        biologicalParentCounts.set(rel.childId, nextCount);
        if (nextCount > 2) {
          warnings.push({
            code: "MULTIPLE_BIOLOGICAL_PARENTS_EXCEEDED",
            severity: "warning",
            message: `Member "${rel.childId}" has more than 2 biological parents assigned.`,
            memberIds: [rel.childId],
            relationshipIds: [rel.id],
          });
        }
      }
    } else {
      const pairKey = normalizePairKey(a, b);
      if (seenUnspecifiedPairs.has(pairKey)) {
        errors.push({
          code: "DUPLICATE_RELATIONSHIP_CONNECTION",
          severity: "error",
          message: `Duplicate unspecified relationship between "${a}" and "${b}".`,
          memberIds: [a, b],
          relationshipIds: [rel.id],
        });
      } else {
        seenUnspecifiedPairs.add(pairKey);
      }
    }
  }

  // 3. Invalid parent-child + spouse conflict
  for (const rel of parentChildEdges) {
    const pairKey = normalizePairKey(rel.parentId, rel.childId);
    if (spousePairSet.has(pairKey)) {
      errors.push({
        code: "INVALID_PARENT_CHILD_CONFLICT",
        severity: "error",
        message: `Members "${rel.parentId}" and "${rel.childId}" cannot simultaneously have both a parent-child and a spouse relationship.`,
        memberIds: [rel.parentId, rel.childId],
        relationshipIds: [rel.id],
      });
    }
  }

  // 4. Circular ancestry check
  const cycles = detectAncestryCycles(parentChildEdges);
  for (const cycle of cycles) {
    errors.push({
      code: "CIRCULAR_ANCESTRY",
      severity: "error",
      message: `Circular ancestry detected involving members: ${cycle.join(" -> ")}.`,
      memberIds: cycle,
    });
  }

  // 5. Disconnected family branches
  const branches = findFamilyBranches(tree.members, tree.relationships);
  if (branches.length > 1) {
    warnings.push({
      code: "DISCONNECTED_BRANCHES",
      severity: "warning",
      message: `Family tree contains ${branches.length} disconnected branches.`,
    });
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    branches,
  };
}

/**
 * Analyzes the impact of removing a single member without mutating data.
 */
export function analyzeMemberDeletion(
  tree: FamilyTreeData,
  memberId: MemberId
): MemberDeletionImpact {
  const memberExists = tree.members.some((m) => m.id === memberId);
  const affectedRelationships = getRelationshipsForMember(tree, memberId);
  const remainingMembers = tree.members.filter((m) => m.id !== memberId);
  const remainingRelationships = tree.relationships.filter((rel) => {
    const [a, b] = getRelationshipEndpoints(rel);
    return a !== memberId && b !== memberId;
  });

  return {
    memberExists,
    affectedRelationships,
    disconnectedBranchesAfterRemoval: findFamilyBranches(
      remainingMembers,
      remainingRelationships
    ),
    clearsRootMember: tree.rootMemberId === memberId,
  };
}

/**
 * Safely removes only the specified member and its directly attached
 * relationship edges. Never silently deletes descendants or entire branches.
 */
export function removeMemberSafely(
  tree: FamilyTreeData,
  memberId: MemberId
): SafeMemberRemovalResult {
  const impact = analyzeMemberDeletion(tree, memberId);
  if (!impact.memberExists) {
    return { tree, impact };
  }

  const nextMembers = tree.members.filter((m) => m.id !== memberId);
  const nextRelationships = tree.relationships.filter((rel) => {
    const [a, b] = getRelationshipEndpoints(rel);
    return a !== memberId && b !== memberId;
  });

  return {
    tree: {
      ...tree,
      rootMemberId: tree.rootMemberId === memberId ? null : tree.rootMemberId,
      members: nextMembers,
      relationships: nextRelationships,
    },
    impact,
  };
}
