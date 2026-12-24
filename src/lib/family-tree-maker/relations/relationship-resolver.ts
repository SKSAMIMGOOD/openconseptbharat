/**
 * Free Family Tree Maker — Relationship Label Resolver
 *
 * Calculates human-readable relationship labels from a reference member
 * (either the currently selected member or the starting ancestor) to a target member.
 *
 * Design guarantees:
 * - Distinguishes clearly between "relative to selected member" and
 *   "relative to starting ancestor".
 * - Never guesses gender, biological nature, or legal heir status.
 * - Uses explicit fallbacks when multiple paths exist or semantics are ambiguous.
 * - Localizes labels through the Family Tree Maker dictionary with English fallback.
 */

import type { LanguageId } from "../../question-paper-maker/types/language.ts";
import {
  getFamilyTreeDictionary,
  type RelationshipLabelKey,
} from "../languages/dictionary.ts";
import type {
  FamilyMember,
  FamilyRelationship,
  FamilyTreeData,
  MemberId,
  ParentChildRelationship,
} from "../types/family.ts";

export interface ResolvedRelationship {
  key: RelationshipLabelKey;
  label: string;
  customLabel?: string;
  isDirect: boolean;
  isAmbiguous: boolean;
}

function getMemberById(
  tree: FamilyTreeData,
  memberId: MemberId
): FamilyMember | undefined {
  return tree.members.find((m) => m.id === memberId);
}

function resolveGenderedParentKey(member?: FamilyMember): RelationshipLabelKey {
  if (member?.gender === "male") return "father";
  if (member?.gender === "female") return "mother";
  return "parent";
}

function resolveGenderedChildKey(member?: FamilyMember): RelationshipLabelKey {
  if (member?.gender === "male") return "son";
  if (member?.gender === "female") return "daughter";
  return "child";
}

function resolveGenderedSiblingKey(member?: FamilyMember): RelationshipLabelKey {
  if (member?.gender === "male") return "brother";
  if (member?.gender === "female") return "sister";
  return "sibling";
}

function resolveGenderedGrandparentKey(
  member?: FamilyMember
): RelationshipLabelKey {
  if (member?.gender === "male") return "grandfather";
  if (member?.gender === "female") return "grandmother";
  return "grandparent";
}

function resolveGenderedGrandchildKey(
  member?: FamilyMember
): RelationshipLabelKey {
  if (member?.gender === "male") return "grandson";
  if (member?.gender === "female") return "granddaughter";
  return "grandchild";
}

function getParentsOf(
  edges: readonly ParentChildRelationship[],
  memberId: MemberId
): MemberId[] {
  return edges.filter((e) => e.childId === memberId).map((e) => e.parentId);
}

function getChildrenOf(
  edges: readonly ParentChildRelationship[],
  memberId: MemberId
): MemberId[] {
  return edges.filter((e) => e.parentId === memberId).map((e) => e.childId);
}

function isReachableUndirected(
  relationships: readonly FamilyRelationship[],
  fromId: MemberId,
  toId: MemberId
): boolean {
  if (fromId === toId) return true;
  const adj = new Map<MemberId, MemberId[]>();
  for (const rel of relationships) {
    let a: MemberId;
    let b: MemberId;
    if (rel.kind === "parent-child") {
      a = rel.parentId;
      b = rel.childId;
    } else if (rel.kind === "spouse") {
      a = rel.memberAId;
      b = rel.memberBId;
    } else {
      a = rel.fromMemberId;
      b = rel.toMemberId;
    }
    const listA = adj.get(a) ?? [];
    listA.push(b);
    adj.set(a, listA);
    const listB = adj.get(b) ?? [];
    listB.push(a);
    adj.set(b, listB);
  }

  const visited = new Set<MemberId>([fromId]);
  const queue: MemberId[] = [fromId];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const next of adj.get(cur) ?? []) {
      if (next === toId) return true;
      if (!visited.has(next)) {
        visited.add(next);
        queue.push(next);
      }
    }
  }
  return false;
}

/**
 * Resolves the relationship of `targetMemberId` relative to `referenceMemberId`.
 * Example: if `referenceMemberId` is parent of `targetMemberId`, returns Son/Daughter/Child.
 */
export function resolveRelationshipToMember(
  tree: FamilyTreeData,
  referenceMemberId: MemberId | null,
  targetMemberId: MemberId,
  language: LanguageId = "en"
): ResolvedRelationship {
  const dict = getFamilyTreeDictionary(language);

  if (!referenceMemberId) {
    return {
      key: "connectedRelative",
      label: dict.relationships.connectedRelative,
      isDirect: false,
      isAmbiguous: false,
    };
  }

  if (referenceMemberId === targetMemberId) {
    return {
      key: "self",
      label: dict.relationships.self,
      isDirect: true,
      isAmbiguous: false,
    };
  }

  const targetMember = getMemberById(tree, targetMemberId);
  const parentChildEdges = tree.relationships.filter(
    (r): r is ParentChildRelationship => r.kind === "parent-child"
  );

  // Collect all direct matches between reference and target
  const directMatches: { key: RelationshipLabelKey; customLabel?: string }[] =
    [];

  // 1. Target is parent of reference
  const parentEdge = parentChildEdges.find(
    (e) => e.parentId === targetMemberId && e.childId === referenceMemberId
  );
  if (parentEdge) {
    directMatches.push({
      key: resolveGenderedParentKey(targetMember),
      customLabel: parentEdge.customLabel,
    });
  }

  // 2. Target is child of reference
  const childEdge = parentChildEdges.find(
    (e) => e.parentId === referenceMemberId && e.childId === targetMemberId
  );
  if (childEdge) {
    directMatches.push({
      key: resolveGenderedChildKey(targetMember),
      customLabel: childEdge.customLabel,
    });
  }

  // 3. Target is spouse of reference
  const spouseEdge = tree.relationships.find(
    (r) =>
      r.kind === "spouse" &&
      ((r.memberAId === referenceMemberId && r.memberBId === targetMemberId) ||
        (r.memberBId === referenceMemberId && r.memberAId === targetMemberId))
  );
  if (spouseEdge) {
    directMatches.push({
      key: "spouse",
      customLabel: spouseEdge.customLabel,
    });
  }

  // 4. Unspecified direct edge
  const unspecifiedEdge = tree.relationships.find(
    (r) =>
      r.kind === "unspecified" &&
      ((r.fromMemberId === referenceMemberId &&
        r.toMemberId === targetMemberId) ||
        (r.toMemberId === referenceMemberId &&
          r.fromMemberId === targetMemberId))
  );
  if (unspecifiedEdge) {
    directMatches.push({
      key: "connectedRelative",
      customLabel: unspecifiedEdge.customLabel,
    });
  }

  if (directMatches.length === 1) {
    const match = directMatches[0];
    return {
      key: match.key,
      label: match.customLabel?.trim() || dict.relationships[match.key],
      customLabel: match.customLabel,
      isDirect: true,
      isAmbiguous: false,
    };
  }

  if (directMatches.length > 1) {
    return {
      key: "multipleConnections",
      label: dict.relationships.multipleConnections,
      isDirect: true,
      isAmbiguous: true,
    };
  }

  // 5. Sibling check (shared explicit parent)
  const refParents = new Set(getParentsOf(parentChildEdges, referenceMemberId));
  const targetParents = getParentsOf(parentChildEdges, targetMemberId);
  const sharesParent = targetParents.some((pid) => refParents.has(pid));
  if (sharesParent) {
    const key = resolveGenderedSiblingKey(targetMember);
    return {
      key,
      label: dict.relationships[key],
      isDirect: false,
      isAmbiguous: false,
    };
  }

  // 6. Grandparent check (target is parent of reference's parent)
  const isGrandparent = Array.from(refParents).some((pid) =>
    getParentsOf(parentChildEdges, pid).includes(targetMemberId)
  );
  if (isGrandparent) {
    const key = resolveGenderedGrandparentKey(targetMember);
    return {
      key,
      label: dict.relationships[key],
      isDirect: false,
      isAmbiguous: false,
    };
  }

  // 7. Grandchild check (target is child of reference's child)
  const refChildren = getChildrenOf(parentChildEdges, referenceMemberId);
  const isGrandchild = refChildren.some((cid) =>
    getChildrenOf(parentChildEdges, cid).includes(targetMemberId)
  );
  if (isGrandchild) {
    const key = resolveGenderedGrandchildKey(targetMember);
    return {
      key,
      label: dict.relationships[key],
      isDirect: false,
      isAmbiguous: false,
    };
  }

  // 8. Connected vs Disconnected fallback
  if (
    isReachableUndirected(
      tree.relationships,
      referenceMemberId,
      targetMemberId
    )
  ) {
    return {
      key: "connectedRelative",
      label: dict.relationships.connectedRelative,
      isDirect: false,
      isAmbiguous: false,
    };
  }

  return {
    key: "unrelated",
    label: dict.relationships.unrelated,
    isDirect: false,
    isAmbiguous: false,
  };
}

/**
 * Resolves the relationship of `targetMemberId` relative to the starting ancestor (`tree.rootMemberId`).
 */
export function resolveRelationshipToRoot(
  tree: FamilyTreeData,
  targetMemberId: MemberId,
  language: LanguageId = "en"
): ResolvedRelationship {
  return resolveRelationshipToMember(
    tree,
    tree.rootMemberId,
    targetMemberId,
    language
  );
}

/**
 * Resolves the direct branch relationship label for a member box from the
 * stored `FamilyRelationship` graph (e.g., Son/Daughter relative to their
 * directly connected parent, rather than Grandson/Granddaughter relative to root).
 */
export function resolveDirectBranchRelationshipLabel(
  tree: FamilyTreeData,
  targetMemberId: MemberId,
  language: LanguageId = "en"
): ResolvedRelationship {
  if (tree.rootMemberId === targetMemberId) {
    return resolveRelationshipToRoot(tree, targetMemberId, language);
  }

  const parentEdges = tree.relationships.filter(
    (r): r is ParentChildRelationship =>
      r.kind === "parent-child" && r.childId === targetMemberId
  );
  if (parentEdges.length > 0) {
    const preferred =
      parentEdges.find((e) => Boolean(e.customLabel?.trim())) ??
      parentEdges.find((e) => e.parentId === tree.rootMemberId) ??
      parentEdges[0];
    return resolveRelationshipToMember(
      tree,
      preferred.parentId,
      targetMemberId,
      language
    );
  }

  const childEdges = tree.relationships.filter(
    (r): r is ParentChildRelationship =>
      r.kind === "parent-child" && r.parentId === targetMemberId
  );
  if (childEdges.length > 0) {
    const preferred =
      childEdges.find((e) => Boolean(e.customLabel?.trim())) ??
      childEdges.find((e) => e.childId === tree.rootMemberId) ??
      childEdges[0];
    return resolveRelationshipToMember(
      tree,
      preferred.childId,
      targetMemberId,
      language
    );
  }

  const spouseEdges = tree.relationships.filter(
    (r) =>
      r.kind === "spouse" &&
      (r.memberAId === targetMemberId || r.memberBId === targetMemberId)
  );
  if (spouseEdges.length > 0) {
    const preferred =
      spouseEdges.find(
        (e) =>
          e.kind === "spouse" &&
          (e.memberAId === tree.rootMemberId ||
            e.memberBId === tree.rootMemberId)
      ) ?? spouseEdges[0];
    if (preferred.kind === "spouse") {
      const otherId =
        preferred.memberAId === targetMemberId
          ? preferred.memberBId
          : preferred.memberAId;
      return resolveRelationshipToMember(tree, otherId, targetMemberId, language);
    }
  }

  const unspecifiedEdge = tree.relationships.find(
    (r) =>
      r.kind === "unspecified" &&
      (r.fromMemberId === targetMemberId || r.toMemberId === targetMemberId)
  );
  if (unspecifiedEdge && unspecifiedEdge.kind === "unspecified") {
    const otherId =
      unspecifiedEdge.fromMemberId === targetMemberId
        ? unspecifiedEdge.toMemberId
        : unspecifiedEdge.fromMemberId;
    return resolveRelationshipToMember(tree, otherId, targetMemberId, language);
  }

  return resolveRelationshipToRoot(tree, targetMemberId, language);
}
