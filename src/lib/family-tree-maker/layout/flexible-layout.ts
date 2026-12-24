/**
 * Free Family Tree Maker — Flexible Branch Layout Engine
 *
 * Allows a single logical generation to fold across balanced visual sub-rows
 * (or sub-columns in horizontal mode) when a generation row exceeds the
 * available printable width/height, utilizing vertical paper space without
 * changing underlying `generation` numbers or `FamilyRelationship` data.
 */

import type {
  FamilyTreeData,
  MemberId,
  ParentChildRelationship,
  SpouseRelationship,
} from "../types/family.ts";
import type { GroupedBranch } from "./branch-grouping.ts";
import type { MeasuredNodeContent } from "./node-measurement.ts";
import {
  getSpacingForMode,
  type PlacedNodeDraft,
  type PlacementSpacing,
} from "./tree-layout.ts";

function chunkIntoBalancedSubRows(
  ids: MemberId[],
  measuredById: Map<MemberId, MeasuredNodeContent>,
  orientationMode: "vertical" | "horizontal",
  maxCrossSpanPt: number,
  siblingGapPt: number
): MemberId[][] {
  if (ids.length <= 1) return [ids];

  const getSpan = (id: MemberId) => {
    const m = measuredById.get(id);
    if (!m) return 76;
    return orientationMode === "vertical" ? m.width : m.height;
  };

  // Check if all fit on one row
  const totalSingle =
    ids.reduce((sum, id) => sum + getSpan(id), 0) +
    Math.max(0, ids.length - 1) * siblingGapPt;

  if (totalSingle <= maxCrossSpanPt) {
    return [ids];
  }

  // Greedy balanced packing into sub-rows <= maxCrossSpanPt
  const rows: MemberId[][] = [];
  let current: MemberId[] = [];
  let currentSpan = 0;

  for (const id of ids) {
    const w = getSpan(id);
    const needed = current.length === 0 ? w : currentSpan + siblingGapPt + w;
    if (current.length > 0 && needed > maxCrossSpanPt) {
      rows.push(current);
      current = [id];
      currentSpan = w;
    } else {
      current.push(id);
      currentSpan = needed;
    }
  }
  if (current.length > 0) {
    rows.push(current);
  }

  // Rebalance 2-row splits like [4, 1] -> [3, 2] when both fit <= maxCrossSpanPt
  if (rows.length >= 2) {
    for (let r = 0; r < rows.length - 1; r++) {
      while (rows[r].length - rows[r + 1].length > 1) {
        const moved = rows[r][rows[r].length - 1];
        const candidateNext = [moved, ...rows[r + 1]];
        const candidateSpan =
          candidateNext.reduce((s, id) => s + getSpan(id), 0) +
          Math.max(0, candidateNext.length - 1) * siblingGapPt;
        if (candidateSpan <= maxCrossSpanPt) {
          rows[r].pop();
          rows[r + 1] = candidateNext;
        } else {
          break;
        }
      }
    }
  }

  return rows;
}

export function placeFlexibleFamilyBranches(
  tree: FamilyTreeData,
  groupedBranches: GroupedBranch[],
  measuredById: Map<MemberId, MeasuredNodeContent>,
  orientationMode: "vertical" | "horizontal",
  isCompact: boolean,
  maxCrossSpanPt: number,
  spacingOverride?: Partial<PlacementSpacing>
): {
  nodes: PlacedNodeDraft[];
  contentBoundsPt: { width: number; height: number };
} {
  const spacing = getSpacingForMode(isCompact, spacingOverride);
  const subRowGapPt = isCompact ? 18 : 24;
  const memberById = new Map(tree.members.map((m) => [m.id, m]));
  const childrenOf = new Map<MemberId, MemberId[]>();
  const spouseSet = new Set<string>();

  for (const rel of tree.relationships) {
    if (rel.kind === "parent-child") {
      const pc = rel as ParentChildRelationship;
      const list = childrenOf.get(pc.parentId) ?? [];
      list.push(pc.childId);
      childrenOf.set(pc.parentId, list);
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
    const genBands: { generation: number; drafts: PlacedNodeDraft[] }[] = [];

    let cursorAxis = 0;

    for (const row of branch.generations) {
      const subRows = chunkIntoBalancedSubRows(
        row.orderedMemberIds,
        measuredById,
        orientationMode,
        Math.max(120, maxCrossSpanPt - 18),
        spacing.siblingGapPt
      );

      const genAllDrafts: PlacedNodeDraft[] = [];

      subRows.forEach((subIds, subIdx) => {
        let maxThick = 0;
        for (const id of subIds) {
          const m = measuredById.get(id);
          if (!m) continue;
          maxThick = Math.max(
            maxThick,
            orientationMode === "vertical" ? m.height : m.width
          );
        }

        // Compute sub-row width to center sub-rows relative to each other
        let crossCursor = 0;
        const subDrafts: PlacedNodeDraft[] = [];
        for (const id of subIds) {
          const measured = measuredById.get(id);
          const member = memberById.get(id);
          if (!measured || !member) continue;
          const crossSize =
            orientationMode === "vertical" ? measured.width : measured.height;

          const draft: PlacedNodeDraft = {
            memberId: id,
            x: orientationMode === "vertical" ? crossCursor : cursorAxis,
            y: orientationMode === "vertical" ? cursorAxis : crossCursor,
            width: measured.width,
            height: measured.height,
            generation: row.generation,
            branchIndex: branch.branchIndex,
            measured,
          };
          subDrafts.push(draft);
          coordById.set(id, draft);
          crossCursor += crossSize + spacing.siblingGapPt;
        }

        // Center each sub-row around 0 initially so multiple sub-rows align cleanly
        if (subDrafts.length > 0) {
          const span =
            getCrossStart(subDrafts[subDrafts.length - 1]) +
            getCrossSize(subDrafts[subDrafts.length - 1]) -
            getCrossStart(subDrafts[0]);
          const shift = -span / 2;
          for (const d of subDrafts) {
            setCrossStart(d, getCrossStart(d) + shift);
          }
        }

        genAllDrafts.push(...subDrafts);
        branchDrafts.push(...subDrafts);

        cursorAxis +=
          (maxThick || 40) +
          (subIdx < subRows.length - 1 ? subRowGapPt : spacing.generationGapPt);
      });

      genBands.push({ generation: row.generation, drafts: genAllDrafts });
    }

    // Bottom-up centering of parent / spouse units over their folded child blocks
    for (let gIdx = genBands.length - 2; gIdx >= 0; gIdx--) {
      const band = genBands[gIdx];
      if (band.drafts.length === 0) continue;

      const units: PlacedNodeDraft[][] = [];
      for (const node of band.drafts) {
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

      const desiredUnitStarts = units.map((unit) => {
        const unitLeft = getCrossStart(unit[0]);
        const unitLast = unit[unit.length - 1];
        const unitSpan =
          getCrossStart(unitLast) + getCrossSize(unitLast) - unitLeft;

        const childDrafts: PlacedNodeDraft[] = [];
        for (const memberNode of unit) {
          for (const cid of childrenOf.get(memberNode.memberId) ?? []) {
            const cd = coordById.get(cid);
            if (cd && cd.generation > memberNode.generation) {
              childDrafts.push(cd);
            }
          }
        }

        if (childDrafts.length === 0) return unitLeft;

        let minChild = Infinity;
        let maxChild = -Infinity;
        for (const cd of childDrafts) {
          minChild = Math.min(minChild, getCrossStart(cd));
          maxChild = Math.max(maxChild, getCrossStart(cd) + getCrossSize(cd));
        }

        return (minChild + maxChild) / 2 - unitSpan / 2;
      });

      const resolved = [...desiredUnitStarts];
      for (let u = 1; u < units.length; u++) {
        const prev = units[u - 1];
        const prevSpan =
          getCrossStart(prev[prev.length - 1]) +
          getCrossSize(prev[prev.length - 1]) -
          getCrossStart(prev[0]);
        const minAllowed = resolved[u - 1] + prevSpan + spacing.siblingGapPt;
        if (resolved[u] < minAllowed) {
          resolved[u] = minAllowed;
        }
      }

      for (let u = 0; u < units.length; u++) {
        const unit = units[u];
        const delta = resolved[u] - getCrossStart(unit[0]);
        if (Math.abs(delta) > 0.01) {
          for (const n of unit) {
            setCrossStart(n, getCrossStart(n) + delta);
          }
        }
      }
    }

    // Normalize branch cross-axis so minimum starts at branchOffsetPt (no negative coords)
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
