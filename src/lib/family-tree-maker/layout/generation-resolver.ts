/**
 * Free Family Tree Maker — Deterministic Generation Resolver
 *
 * Assigns integer generation levels per connected branch:
 * - Parents are placed at least 1 generation above children (`gen(child) >= gen(parent) + 1`).
 * - Spouses are placed on compatible (equal) generation levels where possible.
 * - Starting ancestor is a reference point (not assumed to be the oldest member).
 * - Adding a parent above the starting ancestor shifts generations upward cleanly.
 * - Uses bounded relaxation so cyclic or contradictory graphs never cause infinite loops.
 */

import type {
  FamilyTreeData,
  MemberId,
  ParentChildRelationship,
  SpouseRelationship,
} from "../types/family.ts";
import { findFamilyBranches } from "../validation/graph-validator.ts";

export interface GenerationResolutionResult {
  generations: Map<MemberId, number>;
  branchByMember: Map<MemberId, number>;
  branches: MemberId[][];
  hasContradictoryConstraints: boolean;
}

export function resolveGenerations(
  tree: FamilyTreeData
): GenerationResolutionResult {
  const branches = findFamilyBranches(tree.members, tree.relationships);
  const generations = new Map<MemberId, number>();
  const branchByMember = new Map<MemberId, number>();
  let hasContradictoryConstraints = false;

  const parentChildEdges = tree.relationships.filter(
    (r): r is ParentChildRelationship => r.kind === "parent-child"
  );
  const spouseEdges = tree.relationships.filter(
    (r): r is SpouseRelationship => r.kind === "spouse"
  );

  branches.forEach((branchMembers, branchIndex) => {
    const branchSet = new Set(branchMembers);
    for (const id of branchMembers) {
      branchByMember.set(id, branchIndex);
    }

    const branchGen = new Map<MemberId, number>();
    const anchorId =
      tree.rootMemberId && branchSet.has(tree.rootMemberId)
        ? tree.rootMemberId
        : branchMembers[0];

    if (!anchorId) return;
    branchGen.set(anchorId, 0);

    const branchPC = parentChildEdges.filter(
      (e) => branchSet.has(e.parentId) && branchSet.has(e.childId)
    );
    const branchSpouses = spouseEdges.filter(
      (e) => branchSet.has(e.memberAId) && branchSet.has(e.memberBId)
    );

    // Bounded BFS/relaxation to assign initial generations in both directions
    const maxPasses = Math.max(4, branchMembers.length * 2);
    for (let pass = 0; pass < maxPasses; pass++) {
      let changed = false;

      for (const edge of branchPC) {
        const pGen = branchGen.get(edge.parentId);
        const cGen = branchGen.get(edge.childId);

        if (pGen !== undefined && cGen === undefined) {
          branchGen.set(edge.childId, pGen + 1);
          changed = true;
        } else if (cGen !== undefined && pGen === undefined) {
          branchGen.set(edge.parentId, cGen - 1);
          changed = true;
        } else if (pGen !== undefined && cGen !== undefined && cGen <= pGen) {
          branchGen.set(edge.childId, pGen + 1);
          changed = true;
        }
      }

      for (const sp of branchSpouses) {
        const aGen = branchGen.get(sp.memberAId);
        const bGen = branchGen.get(sp.memberBId);
        if (aGen !== undefined && bGen === undefined) {
          branchGen.set(sp.memberBId, aGen);
          changed = true;
        } else if (bGen !== undefined && aGen === undefined) {
          branchGen.set(sp.memberAId, bGen);
          changed = true;
        } else if (aGen !== undefined && bGen !== undefined && aGen !== bGen) {
          const target = Math.max(aGen, bGen);
          if (aGen !== target) branchGen.set(sp.memberAId, target);
          if (bGen !== target) branchGen.set(sp.memberBId, target);
          changed = true;
        }
      }

      if (!changed) break;
      if (pass === maxPasses - 1) {
        hasContradictoryConstraints = true;
      }
    }

    // Ensure every member in branch has a generation
    let minGen = Infinity;
    for (const id of branchMembers) {
      const g = branchGen.get(id) ?? 0;
      branchGen.set(id, g);
      if (g < minGen) minGen = g;
    }

    // Normalize so minimum generation in branch is 0
    const offset = Number.isFinite(minGen) ? -minGen : 0;
    for (const id of branchMembers) {
      generations.set(id, (branchGen.get(id) ?? 0) + offset);
    }
  });

  return {
    generations,
    branchByMember,
    branches,
    hasContradictoryConstraints,
  };
}
