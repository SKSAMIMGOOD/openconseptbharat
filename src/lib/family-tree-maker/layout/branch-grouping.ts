/**
 * Free Family Tree Maker — Deterministic Family Branch Grouping
 *
 * Groups members within each branch by generation and family unit:
 * - Places spouses beside one another where possible.
 * - Keeps siblings grouped under their explicitly recorded parents.
 * - Never invents parent-child links between a child and a spouse
 *   unless that relationship exists in `tree.relationships`.
 */

import type {
  FamilyMember,
  FamilyTreeData,
  MemberId,
  ParentChildRelationship,
  SpouseRelationship,
} from "../types/family.ts";

export interface GenerationRowGroup {
  generation: number;
  orderedMemberIds: MemberId[];
}

export interface GroupedBranch {
  branchIndex: number;
  memberIds: MemberId[];
  generations: GenerationRowGroup[];
}

export function groupFamilyBranches(
  tree: FamilyTreeData,
  branches: MemberId[][],
  generations: Map<MemberId, number>
): GroupedBranch[] {
  const memberOrder = new Map<MemberId, number>();
  tree.members.forEach((m: FamilyMember, idx: number) => {
    memberOrder.set(m.id, idx);
  });

  const spouseAdj = new Map<MemberId, MemberId[]>();
  for (const rel of tree.relationships) {
    if (rel.kind !== "spouse") continue;
    const sp = rel as SpouseRelationship;
    const listA = spouseAdj.get(sp.memberAId) ?? [];
    listA.push(sp.memberBId);
    spouseAdj.set(sp.memberAId, listA);
    const listB = spouseAdj.get(sp.memberBId) ?? [];
    listB.push(sp.memberAId);
    spouseAdj.set(sp.memberBId, listB);
  }

  const parentsOf = new Map<MemberId, MemberId[]>();
  for (const rel of tree.relationships) {
    if (rel.kind !== "parent-child") continue;
    const pc = rel as ParentChildRelationship;
    const list = parentsOf.get(pc.childId) ?? [];
    list.push(pc.parentId);
    parentsOf.set(pc.childId, list);
  }

  return branches.map((branchMemberIds, branchIndex) => {
    const genBuckets = new Map<number, MemberId[]>();
    for (const id of branchMemberIds) {
      const g = generations.get(id) ?? 0;
      const list = genBuckets.get(g) ?? [];
      list.push(id);
      genBuckets.set(g, list);
    }

    const sortedGens = Array.from(genBuckets.keys()).sort((a, b) => a - b);
    const prevPosition = new Map<MemberId, number>();

    const generationRows: GenerationRowGroup[] = sortedGens.map((gen) => {
      const rawIds = genBuckets.get(gen) ?? [];

      // Sort deterministically by:
      // 1. Average parent X-order from previous generation (keeps children under parents)
      // 2. Original member insertion order (stable ordering across unrelated edits)
      const sorted = [...rawIds].sort((a, b) => {
        const parentsA = parentsOf.get(a) ?? [];
        const parentsB = parentsOf.get(b) ?? [];

        const avgParentA =
          parentsA.length > 0
            ? parentsA.reduce(
                (sum, pid) => sum + (prevPosition.get(pid) ?? 0),
                0
              ) / parentsA.length
            : Infinity;
        const avgParentB =
          parentsB.length > 0
            ? parentsB.reduce(
                (sum, pid) => sum + (prevPosition.get(pid) ?? 0),
                0
              ) / parentsB.length
            : Infinity;

        if (avgParentA !== avgParentB) {
          return avgParentA - avgParentB;
        }

        return (memberOrder.get(a) ?? 0) - (memberOrder.get(b) ?? 0);
      });

      // Place spouses adjacent to each other on the same generation row
      const placed = new Set<MemberId>();
      const orderedMemberIds: MemberId[] = [];
      const rowSet = new Set(sorted);

      for (const id of sorted) {
        if (placed.has(id)) continue;
        placed.add(id);
        orderedMemberIds.push(id);

        const spouses = (spouseAdj.get(id) ?? [])
          .filter((sid) => rowSet.has(sid) && !placed.has(sid))
          .sort(
            (x, y) => (memberOrder.get(x) ?? 0) - (memberOrder.get(y) ?? 0)
          );

        for (const sid of spouses) {
          placed.add(sid);
          orderedMemberIds.push(sid);
        }
      }

      orderedMemberIds.forEach((id, idx) => {
        prevPosition.set(id, idx);
      });

      return {
        generation: gen,
        orderedMemberIds,
      };
    });

    return {
      branchIndex,
      memberIds: branchMemberIds,
      generations: generationRows,
    };
  });
}
