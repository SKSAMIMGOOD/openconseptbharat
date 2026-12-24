/**
 * Free Family Tree Maker — Unified Vertical, Horizontal & Compact Tree Placement
 *
 * Positions nodes deterministically without overlaps:
 * - Vertical mode: generations flow top -> bottom; spouses sit side-by-side.
 * - Horizontal mode: generations flow left -> right; spouses stack in the generation column.
 * - Compact mode: tighter spacing while preserving readable node dimensions.
 * - Two-pass placement per branch:
 *   1. Top-down placement with parent-midpoint nudging and non-overlap clamping.
 *   2. Bottom-up centering of each parent / spouse-unit over its recorded
 *      descendant bounding box, preserving collision-free spacing.
 */

import type {
  FamilyTreeData,
  MemberId,
  ParentChildRelationship,
  SpouseRelationship,
} from "../types/family.ts";
import type { GroupedBranch } from "./branch-grouping.ts";
import type { MeasuredNodeContent } from "./node-measurement.ts";

export interface PlacedNodeDraft {
  memberId: MemberId;
  x: number;
  y: number;
  width: number;
  height: number;
  generation: number;
  branchIndex: number;
  measured: MeasuredNodeContent;
}

export interface PlacementSpacing {
  siblingGapPt: number;
  generationGapPt: number;
  branchGapPt: number;
}

export function getSpacingForMode(
  isCompact: boolean,
  override?: Partial<PlacementSpacing>
): PlacementSpacing {
  const base: PlacementSpacing = isCompact
    ? { siblingGapPt: 10, generationGapPt: 30, branchGapPt: 24 }
    : { siblingGapPt: 14, generationGapPt: 42, branchGapPt: 34 };
  return {
    siblingGapPt: override?.siblingGapPt ?? base.siblingGapPt,
    generationGapPt: override?.generationGapPt ?? base.generationGapPt,
    branchGapPt: override?.branchGapPt ?? base.branchGapPt,
  };
}

/**
 * Places all branches and returns raw node coordinates starting at (0, 0).
 */
export function placeFamilyBranches(
  tree: FamilyTreeData,
  groupedBranches: GroupedBranch[],
  measuredById: Map<MemberId, MeasuredNodeContent>,
  orientationMode: "vertical" | "horizontal",
  isCompact: boolean,
  spacingOverride?: Partial<PlacementSpacing>
): {
  nodes: PlacedNodeDraft[];
  contentBoundsPt: { width: number; height: number };
} {
  const spacing = getSpacingForMode(isCompact, spacingOverride);
  const memberById = new Map(tree.members.map((m) => [m.id, m]));
  const parentsOf = new Map<MemberId, MemberId[]>();
  const childrenOf = new Map<MemberId, MemberId[]>();
  const spouseSet = new Set<string>();

  for (const rel of tree.relationships) {
    if (rel.kind === "parent-child") {
      const pc = rel as ParentChildRelationship;
      const pList = parentsOf.get(pc.childId) ?? [];
      pList.push(pc.parentId);
      parentsOf.set(pc.childId, pList);

      const cList = childrenOf.get(pc.parentId) ?? [];
      cList.push(pc.childId);
      childrenOf.set(pc.parentId, cList);
    } else if (rel.kind === "spouse") {
      const sp = rel as SpouseRelationship;
      const key =
        sp.memberAId < sp.memberBId
          ? `${sp.memberAId}::${sp.memberBId}`
          : `${sp.memberBId}::${sp.memberAId}`;
      spouseSet.add(key);
    }
  }

  const areSpouses = (a: MemberId, b: MemberId) => {
    const key = a < b ? `${a}::${b}` : `${b}::${a}`;
    return spouseSet.has(key);
  };

  const getCrossStart = (d: PlacedNodeDraft) =>
    orientationMode === "vertical" ? d.x : d.y;
  const getCrossSize = (d: PlacedNodeDraft) =>
    orientationMode === "vertical" ? d.width : d.height;
  const setCrossStart = (d: PlacedNodeDraft, val: number) => {
    if (orientationMode === "vertical") d.x = val;
    else d.y = val;
  };

  const allPlaced: PlacedNodeDraft[] = [];
  let branchOffsetPt = 0;

  for (const branch of groupedBranches) {
    const branchDrafts: PlacedNodeDraft[] = [];
    const coordById = new Map<MemberId, PlacedNodeDraft>();

    // Determine max thickness (height in vertical, width in horizontal) per generation
    const genThickness = new Map<number, number>();
    for (const row of branch.generations) {
      let maxThick = 0;
      for (const id of row.orderedMemberIds) {
        const m = measuredById.get(id);
        if (!m) continue;
        maxThick = Math.max(
          maxThick,
          orientationMode === "vertical" ? m.height : m.width
        );
      }
      genThickness.set(row.generation, maxThick);
    }

    // Compute cumulative generation axis offset
    const genAxisStart = new Map<number, number>();
    let cursorAxis = 0;
    for (const row of branch.generations) {
      genAxisStart.set(row.generation, cursorAxis);
      cursorAxis +=
        (genThickness.get(row.generation) ?? 42) + spacing.generationGapPt;
    }

    // Pass 1: Top-down placement
    const rowDraftsList: PlacedNodeDraft[][] = [];
    for (const row of branch.generations) {
      const axisPos = genAxisStart.get(row.generation) ?? 0;
      const rowNodes: PlacedNodeDraft[] = [];

      let crossCursor = 0;
      for (const id of row.orderedMemberIds) {
        const measured = measuredById.get(id);
        const member = memberById.get(id);
        if (!measured || !member) continue;

        const crossSize =
          orientationMode === "vertical" ? measured.width : measured.height;

        const pIds = parentsOf.get(id) ?? [];
        const parentCenters = pIds
          .map((pid) => coordById.get(pid))
          .filter((p): p is PlacedNodeDraft => Boolean(p))
          .map((p) => getCrossStart(p) + getCrossSize(p) / 2);

        let desiredCross = crossCursor;
        if (parentCenters.length > 0) {
          const avgCenter =
            parentCenters.reduce((a, b) => a + b, 0) / parentCenters.length;
          desiredCross = Math.max(crossCursor, avgCenter - crossSize / 2);
        }

        const draft: PlacedNodeDraft = {
          memberId: id,
          x: orientationMode === "vertical" ? desiredCross : axisPos,
          y: orientationMode === "vertical" ? axisPos : desiredCross,
          width: measured.width,
          height: measured.height,
          generation: row.generation,
          branchIndex: branch.branchIndex,
          measured,
        };

        rowNodes.push(draft);
        coordById.set(id, draft);
        crossCursor = desiredCross + crossSize + spacing.siblingGapPt;
      }

      rowDraftsList.push(rowNodes);
      branchDrafts.push(...rowNodes);
    }

    // Pass 2: Bottom-up centering of parent / spouse units over their recorded children
    for (let rIdx = rowDraftsList.length - 2; rIdx >= 0; rIdx--) {
      const rowNodes = rowDraftsList[rIdx];
      if (rowNodes.length === 0) continue;

      // Group adjacent spouses into units so spouse pairs stay together
      const units: PlacedNodeDraft[][] = [];
      for (const node of rowNodes) {
        const prevUnit = units[units.length - 1];
        if (
          prevUnit &&
          areSpouses(prevUnit[prevUnit.length - 1].memberId, node.memberId)
        ) {
          prevUnit.push(node);
        } else {
          units.push([node]);
        }
      }

      // Compute desired start for each unit based on its recorded children's bounds
      const desiredUnitStarts: number[] = units.map((unit) => {
        const unitLeft = getCrossStart(unit[0]);
        const unitLast = unit[unit.length - 1];
        const unitRight = getCrossStart(unitLast) + getCrossSize(unitLast);
        const unitSpan = unitRight - unitLeft;

        const childDrafts: PlacedNodeDraft[] = [];
        for (const memberNode of unit) {
          for (const cid of childrenOf.get(memberNode.memberId) ?? []) {
            const cd = coordById.get(cid);
            if (cd && cd.generation > memberNode.generation) {
              childDrafts.push(cd);
            }
          }
        }

        if (childDrafts.length === 0) {
          return unitLeft;
        }

        let minChild = Infinity;
        let maxChild = -Infinity;
        for (const cd of childDrafts) {
          minChild = Math.min(minChild, getCrossStart(cd));
          maxChild = Math.max(maxChild, getCrossStart(cd) + getCrossSize(cd));
        }

        const branchCenter = (minChild + maxChild) / 2;
        return branchCenter - unitSpan / 2;
      });

      // Resolve any unit overlaps left-to-right
      const resolvedUnitStarts = [...desiredUnitStarts];
      for (let u = 1; u < units.length; u++) {
        const prevUnit = units[u - 1];
        const prevSpan =
          getCrossStart(prevUnit[prevUnit.length - 1]) +
          getCrossSize(prevUnit[prevUnit.length - 1]) -
          getCrossStart(prevUnit[0]);
        const minAllowed = resolvedUnitStarts[u - 1] + prevSpan + spacing.siblingGapPt;
        if (resolvedUnitStarts[u] < minAllowed) {
          resolvedUnitStarts[u] = minAllowed;
        }
      }

      // Apply resolved shifts to each node in each unit
      for (let u = 0; u < units.length; u++) {
        const unit = units[u];
        const oldStart = getCrossStart(unit[0]);
        const delta = resolvedUnitStarts[u] - oldStart;
        if (Math.abs(delta) > 0.01) {
          for (const n of unit) {
            setCrossStart(n, getCrossStart(n) + delta);
          }
        }
      }
    }

    // Normalize branch cross-axis so its minimum starts at branchOffsetPt (no negative coords)
    let minCross = Infinity;
    let maxCross = -Infinity;
    for (const d of branchDrafts) {
      const start = getCrossStart(d);
      const size = getCrossSize(d);
      minCross = Math.min(minCross, start);
      maxCross = Math.max(maxCross, start + size);
    }

    const shift = Number.isFinite(minCross) ? branchOffsetPt - minCross : 0;
    for (const d of branchDrafts) {
      setCrossStart(d, getCrossStart(d) + shift);
      allPlaced.push(d);
    }

    const branchSpan = Number.isFinite(maxCross) ? maxCross - minCross : 0;
    branchOffsetPt += branchSpan + spacing.branchGapPt;
  }

  // Compute tight content bounds
  let maxX = 0;
  let maxY = 0;
  for (const n of allPlaced) {
    maxX = Math.max(maxX, n.x + n.width);
    maxY = Math.max(maxY, n.y + n.height);
  }

  return {
    nodes: allPlaced,
    contentBoundsPt: {
      width: Math.ceil(maxX),
      height: Math.ceil(maxY),
    },
  };
}
