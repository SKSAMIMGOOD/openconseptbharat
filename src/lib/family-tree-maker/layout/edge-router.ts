/**
 * Free Family Tree Maker — Smart Obstacle-Aware Relationship Connector Router
 *
 * Routes orthogonal parent-child bus/branch lines, horizontal/vertical spouse links,
 * and distinguishable non-biological or unspecified connectors.
 *
 * Routing priorities (in order):
 * 1. Preserve the actual parent-child relationship.
 * 2. Prevent connectors from passing through member boxes, text boxes, or page bounds.
 * 3. Avoid crossing or overlapping unrelated connector branches.
 * 4. Reuse the actual parent's existing connector branch (valid junction points).
 * 5. Prefer standard convention anchors (top-to-bottom / left-to-right), using
 *    side anchors only when necessary for a clean collision-free route.
 * 6. Select the shortest valid collision-free route.
 * 7. Minimize unnecessary bends.
 */

import type {
  FamilyRelationship,
  FamilyTreeData,
  MemberId,
  ParentChildRelationship,
  RelationshipId,
} from "../types/family.ts";
import type {
  TextBoxConnection,
  TextBoxConnectorAnchor,
  TextBoxConnectorStyle,
} from "../types/document.ts";
import {
  buildPageObstacles,
  computePolylineLength,
  countPolylineBends,
  extractSegments,
  getBoxAnchors,
  isWithinPageBounds,
  pointInsideRect,
  projectPointOnSegment,
  segmentIntersectsRect,
  segmentsCrossOrOverlap,
  simplifyOrthogonalPoints,
  type AnchorPoint,
  type RoutingObstacle,
  type Segment2D,
} from "./connector-geometry.ts";
import type {
  ConnectorStyle,
  LayoutEdge,
  LayoutNode,
  Point2D,
  RectBounds,
} from "./types.ts";

export interface EdgeRoutingOptions {
  /** Custom printable text objects on pages to treat as obstacles. */
  textObjects?: readonly (RectBounds & { id: string; pageNumber: number })[];
  /** Printable page boundaries per page number (1-indexed). */
  pageBoundsByPage?: ReadonlyMap<number, RectBounds>;
  /** Clearance around obstacles in points (default: 3.5 pt). */
  obstacleClearancePt?: number;
}

export interface ConnectorRoutingConflict {
  relationshipId: RelationshipId;
  fromMemberId: MemberId;
  toMemberId: MemberId;
  reason: "obstacle-collision" | "branch-crossing" | "out-of-bounds" | "cross-page";
  message: string;
}

export interface TextBoxConnectorInput {
  id: string;
  pageNumber: number;
  x: number;
  y: number;
  width: number;
  height: number;
  label?: string;
  connection?: TextBoxConnection;
}

export interface RoutedTextBoxConnector {
  textObjectId: string;
  targetMemberId: MemberId;
  pageNumber: number;
  points: Point2D[];
  style: TextBoxConnectorStyle;
  color: string;
  strokeWidth: number;
  hasCollision?: boolean;
}

export interface TextBoxConnectorRoutingResult {
  connectors: RoutedTextBoxConnector[];
  conflicts: ConnectorRoutingConflict[];
}

export interface EdgeRoutingResult {
  edges: LayoutEdge[];
  conflicts: ConnectorRoutingConflict[];
}

interface RoutedBranchRecord {
  relationshipId: RelationshipId;
  kind: FamilyRelationship["kind"];
  fromMemberId: MemberId;
  toMemberId: MemberId;
  pageNumber: number;
  segments: Segment2D[];
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

function makeBranchRecord(
  relationshipId: RelationshipId,
  kind: FamilyRelationship["kind"],
  fromMemberId: MemberId,
  toMemberId: MemberId,
  pageNumber: number,
  segments: Segment2D[]
): RoutedBranchRecord {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const s of segments) {
    minX = Math.min(minX, s.p1.x, s.p2.x);
    maxX = Math.max(maxX, s.p1.x, s.p2.x);
    minY = Math.min(minY, s.p1.y, s.p2.y);
    maxY = Math.max(maxY, s.p1.y, s.p2.y);
  }
  return {
    relationshipId,
    kind,
    fromMemberId,
    toMemberId,
    pageNumber,
    segments,
    minX,
    maxX,
    minY,
    maxY,
  };
}

interface CandidateEvaluation {
  points: Point2D[];
  obstacleHits: number;
  outOfBounds: boolean;
  unrelatedCrossings: number;
  unrelatedOverlaps: number;
  usesJunction: boolean;
  anchorPenalty: number;
  length: number;
  bends: number;
  score: number;
}

const DEFAULT_CLEARANCE_PT = 3.5;

function getParentChildStyle(rel: ParentChildRelationship): ConnectorStyle {
  return rel.nature === "biological"
    ? "parent-child-biological"
    : "parent-child-nonbiological";
}

function getEndpoints(rel: FamilyRelationship): [MemberId, MemberId] {
  switch (rel.kind) {
    case "parent-child":
      return [rel.parentId, rel.childId];
    case "spouse":
      return [rel.memberAId, rel.memberBId];
    case "unspecified":
      return [rel.fromMemberId, rel.toMemberId];
  }
}

function isSegmentClearOfObstacles(
  p1: Point2D,
  p2: Point2D,
  fromNode: LayoutNode,
  toNode: LayoutNode,
  otherObstacles: readonly RoutingObstacle[],
  clearancePt: number
): boolean {
  // Never cut through the interior of source or target boxes
  if (segmentIntersectsRect(p1, p2, fromNode, -1)) return false;
  if (segmentIntersectsRect(p1, p2, toNode, -1)) return false;

  for (const obs of otherObstacles) {
    if (segmentIntersectsRect(p1, p2, obs, clearancePt)) {
      return false;
    }
  }
  return true;
}

function countSegmentHits(
  segments: readonly Segment2D[],
  fromNode: LayoutNode,
  toNode: LayoutNode,
  otherObstacles: readonly RoutingObstacle[],
  clearancePt: number,
  polyMinX: number,
  polyMaxX: number,
  polyMinY: number,
  polyMaxY: number
): number {
  let hits = 0;
  for (const seg of segments) {
    if (segmentIntersectsRect(seg.p1, seg.p2, fromNode, -1)) hits++;
    if (segmentIntersectsRect(seg.p1, seg.p2, toNode, -1)) hits++;
  }
  for (const obs of otherObstacles) {
    if (
      obs.x + obs.width + clearancePt <= polyMinX ||
      obs.x - clearancePt >= polyMaxX ||
      obs.y + obs.height + clearancePt <= polyMinY ||
      obs.y - clearancePt >= polyMaxY
    ) {
      continue;
    }
    for (const seg of segments) {
      if (segmentIntersectsRect(seg.p1, seg.p2, obs, clearancePt)) {
        hits++;
      }
    }
  }
  return hits;
}

function countUnrelatedBranchInteractions(
  segments: readonly Segment2D[],
  parentId: MemberId,
  childId: MemberId,
  pageNumber: number,
  routedRecords: readonly RoutedBranchRecord[],
  polyMinX: number,
  polyMaxX: number,
  polyMinY: number,
  polyMaxY: number
): { crossings: number; overlaps: number } {
  let crossings = 0;
  let overlaps = 0;

  for (const rec of routedRecords) {
    if (rec.pageNumber !== pageNumber) continue;
    if (
      rec.maxX + 2 < polyMinX ||
      rec.minX - 2 > polyMaxX ||
      rec.maxY + 2 < polyMinY ||
      rec.minY - 2 > polyMaxY
    ) {
      continue;
    }
    // Same parent branch may share segments / form junctions cleanly
    const isSameParentBranch =
      rec.kind === "parent-child" && rec.fromMemberId === parentId;
    if (isSameParentBranch) continue;

    // Direct spouse link of the parent or child is part of the same family unit
    const isImmediateSpouse =
      rec.kind === "spouse" &&
      (rec.fromMemberId === parentId ||
        rec.toMemberId === parentId ||
        rec.fromMemberId === childId ||
        rec.toMemberId === childId);

    for (const s1 of segments) {
      for (const s2 of rec.segments) {
        const res = segmentsCrossOrOverlap(s1, s2, 1);
        if (res.crosses && !isImmediateSpouse) crossings++;
        if (res.overlaps) overlaps++;
      }
    }
  }

  return { crossings, overlaps };
}

function evaluateCandidate(
  rawPoints: readonly Point2D[],
  fromNode: LayoutNode,
  toNode: LayoutNode,
  otherObstacles: readonly RoutingObstacle[],
  routedRecords: readonly RoutedBranchRecord[],
  pageBounds: RectBounds | undefined,
  clearancePt: number,
  usesJunction: boolean,
  anchorPenalty: number
): CandidateEvaluation {
  const points = simplifyOrthogonalPoints(rawPoints);
  const segments = extractSegments(points);
  let polyMinX = Infinity;
  let polyMaxX = -Infinity;
  let polyMinY = Infinity;
  let polyMaxY = -Infinity;
  for (const pt of points) {
    if (pt.x < polyMinX) polyMinX = pt.x;
    if (pt.x > polyMaxX) polyMaxX = pt.x;
    if (pt.y < polyMinY) polyMinY = pt.y;
    if (pt.y > polyMaxY) polyMaxY = pt.y;
  }

  const obstacleHits = countSegmentHits(
    segments,
    fromNode,
    toNode,
    otherObstacles,
    clearancePt,
    polyMinX,
    polyMaxX,
    polyMinY,
    polyMaxY
  );
  const outOfBounds = pageBounds
    ? !isWithinPageBounds(points, pageBounds, 1)
    : false;
  const { crossings, overlaps } = countUnrelatedBranchInteractions(
    segments,
    fromNode.memberId,
    toNode.memberId,
    fromNode.pageNumber,
    routedRecords,
    polyMinX,
    polyMaxX,
    polyMinY,
    polyMaxY
  );
  const length = computePolylineLength(points);
  const bends = countPolylineBends(points);

  // Strict hierarchical scoring matching Section 3 priorities
  const score =
    obstacleHits * 100_000 +
    (outOfBounds ? 50_000 : 0) +
    overlaps * 20_000 +
    crossings * 8_000 +
    anchorPenalty * 60 +
    (usesJunction ? -35 : 0) +
    length +
    bends * 8;

  return {
    points,
    obstacleHits,
    outOfBounds,
    unrelatedCrossings: crossings,
    unrelatedOverlaps: overlaps,
    usesJunction,
    anchorPenalty,
    length,
    bends,
    score,
  };
}

/**
 * Generates candidate 0-, 1-, 2-, and 3-bend orthogonal paths between `src` and `dst`,
 * using obstacle edges as natural routing corridors.
 */
function generateFastCandidatePaths(
  src: AnchorPoint,
  dst: AnchorPoint,
  obstacles: readonly RoutingObstacle[],
  pageBounds: RectBounds | undefined,
  clearancePt: number
): Point2D[][] {
  const candidates: Point2D[][] = [];

  // 0-bend direct line if axis-aligned
  if (Math.abs(src.x - dst.x) < 0.5 || Math.abs(src.y - dst.y) < 0.5) {
    candidates.push([src, dst]);
  }

  // 1-bend L-shapes
  candidates.push([src, { x: dst.x, y: src.y }, dst]);
  candidates.push([src, { x: src.x, y: dst.y }, dst]);

  // 2-bend Z-shapes (midpoint + corridor coordinates around relevant obstacles)
  const minX = Math.min(src.x, dst.x) - 24;
  const maxX = Math.max(src.x, dst.x) + 24;
  const minY = Math.min(src.y, dst.y) - 24;
  const maxY = Math.max(src.y, dst.y) + 24;

  const midX = Math.round(((src.x + dst.x) / 2) * 2) / 2;
  const midY = Math.round(((src.y + dst.y) / 2) * 2) / 2;
  const xCorridors = new Set<number>([
    midX,
    midX - 3,
    midX + 3,
    midX - 6,
    midX + 6,
    midX - 9,
    midX + 9,
    midX - 12,
    midX + 12,
  ]);
  const yCorridors = new Set<number>([
    midY,
    midY - 3,
    midY + 3,
    midY - 6,
    midY + 6,
    midY - 9,
    midY + 9,
    midY - 12,
    midY + 12,
  ]);

  // Add small exit/entry stubs for clean orthogonal departures
  if (src.side === "bottom") yCorridors.add(src.y + 10);
  if (src.side === "top") yCorridors.add(src.y - 10);
  if (src.side === "right") xCorridors.add(src.x + 10);
  if (src.side === "left") xCorridors.add(src.x - 10);
  if (dst.side === "top") yCorridors.add(dst.y - 10);
  if (dst.side === "bottom") yCorridors.add(dst.y + 10);
  if (dst.side === "left") xCorridors.add(dst.x - 10);
  if (dst.side === "right") xCorridors.add(dst.x + 10);

  const nearbyObs = obstacles.filter(
    (o) =>
      o.x + o.width >= minX &&
      o.x <= maxX &&
      o.y + o.height >= minY &&
      o.y <= maxY
  );

  const pad = clearancePt + 4;
  for (const o of nearbyObs) {
    xCorridors.add(o.x - pad);
    xCorridors.add(o.x + o.width + pad);
    yCorridors.add(o.y - pad);
    yCorridors.add(o.y + o.height + pad);
  }

  // Add midpoints between adjacent nearby obstacles for clean channel centering
  const sortedObsX = [...nearbyObs].sort((a, b) => a.x - b.x);
  for (let i = 0; i < sortedObsX.length - 1; i++) {
    const gapStart = sortedObsX[i].x + sortedObsX[i].width;
    const gapEnd = sortedObsX[i + 1].x;
    if (gapEnd - gapStart >= clearancePt * 2) {
      xCorridors.add((gapStart + gapEnd) / 2);
    }
  }
  const sortedObsY = [...nearbyObs].sort((a, b) => a.y - b.y);
  for (let i = 0; i < sortedObsY.length - 1; i++) {
    const gapStart = sortedObsY[i].y + sortedObsY[i].height;
    const gapEnd = sortedObsY[i + 1].y;
    if (gapEnd - gapStart >= clearancePt * 2) {
      yCorridors.add((gapStart + gapEnd) / 2);
    }
  }

  const xCorridorList = Array.from(xCorridors);
  const yCorridorList = Array.from(yCorridors);

  for (const mx of xCorridorList) {
    if (
      pageBounds &&
      (mx < pageBounds.x + 2 || mx > pageBounds.x + pageBounds.width - 2)
    ) {
      continue;
    }
    candidates.push([
      src,
      { x: mx, y: src.y },
      { x: mx, y: dst.y },
      dst,
    ]);
  }

  for (const my of yCorridorList) {
    if (
      pageBounds &&
      (my < pageBounds.y + 2 || my > pageBounds.y + pageBounds.height - 2)
    ) {
      continue;
    }
    candidates.push([
      src,
      { x: src.x, y: my },
      { x: dst.x, y: my },
      dst,
    ]);
  }

  // 3-bend U-detours for cases where a box blocks the direct corridor between src and dst
  const stubY =
    src.side === "bottom"
      ? src.y + 8
      : src.side === "top"
        ? src.y - 8
        : src.y;
  const entryY =
    dst.side === "top"
      ? dst.y - 8
      : dst.side === "bottom"
        ? dst.y + 8
        : dst.y;

  if (Math.abs(stubY - src.y) > 0.5 && Math.abs(entryY - dst.y) > 0.5) {
    for (const mx of xCorridorList) {
      if (
        pageBounds &&
        (mx < pageBounds.x + 2 || mx > pageBounds.x + pageBounds.width - 2)
      ) {
        continue;
      }
      candidates.push([
        src,
        { x: src.x, y: stubY },
        { x: mx, y: stubY },
        { x: mx, y: entryY },
        { x: dst.x, y: entryY },
        dst,
      ]);
    }
  }

  const stubX =
    src.side === "right"
      ? src.x + 8
      : src.side === "left"
        ? src.x - 8
        : src.x;
  const entryX =
    dst.side === "left"
      ? dst.x - 8
      : dst.side === "right"
        ? dst.x + 8
        : dst.x;

  if (Math.abs(stubX - src.x) > 0.5 && Math.abs(entryY - dst.y) > 0.5) {
    for (const mx of xCorridorList) {
      if (
        pageBounds &&
        (mx < pageBounds.x + 2 || mx > pageBounds.x + pageBounds.width - 2)
      ) {
        continue;
      }
      candidates.push([
        src,
        { x: mx, y: src.y },
        { x: mx, y: entryY },
        { x: dst.x, y: entryY },
        dst,
      ]);
    }
  }

  if (Math.abs(stubX - src.x) > 0.5 && Math.abs(entryX - dst.x) > 0.5) {
    for (const my of yCorridorList) {
      if (
        pageBounds &&
        (my < pageBounds.y + 2 || my > pageBounds.y + pageBounds.height - 2)
      ) {
        continue;
      }
      candidates.push([
        src,
        { x: stubX, y: src.y },
        { x: stubX, y: my },
        { x: entryX, y: my },
        { x: entryX, y: dst.y },
        dst,
      ]);
    }
  }

  return candidates;
}

/**
 * Bounded Hanan-grid A* orthogonal pathfinder.
 * Used when simple 0–3 bend candidates are blocked by complex obstacle arrangements.
 */
function findPathOnHananGrid(
  src: AnchorPoint,
  dst: AnchorPoint,
  fromNode: LayoutNode,
  toNode: LayoutNode,
  otherObstacles: readonly RoutingObstacle[],
  routedRecords: readonly RoutedBranchRecord[],
  pageBounds: RectBounds | undefined,
  clearancePt: number
): Point2D[] | null {
  const xsRaw: number[] = [src.x, dst.x];
  const ysRaw: number[] = [src.y, dst.y];

  const pad = clearancePt + 3;
  // Include obstacles within an expanded search window
  const winPad = 140;
  const wMinX = Math.min(src.x, dst.x) - winPad;
  const wMaxX = Math.max(src.x, dst.x) + winPad;
  const wMinY = Math.min(src.y, dst.y) - winPad;
  const wMaxY = Math.max(src.y, dst.y) + winPad;

  const relevantObs = otherObstacles.filter(
    (o) =>
      o.x + o.width >= wMinX &&
      o.x <= wMaxX &&
      o.y + o.height >= wMinY &&
      o.y <= wMaxY
  );

  for (const o of relevantObs) {
    xsRaw.push(o.x - pad, o.x + o.width + pad);
    ysRaw.push(o.y - pad, o.y + o.height + pad);
  }
  xsRaw.push(fromNode.x - pad, fromNode.x + fromNode.width + pad);
  ysRaw.push(fromNode.y - pad, fromNode.y + fromNode.height + pad);
  xsRaw.push(toNode.x - pad, toNode.x + toNode.width + pad);
  ysRaw.push(toNode.y - pad, toNode.y + toNode.height + pad);

  if (pageBounds) {
    xsRaw.push(pageBounds.x + 3, pageBounds.x + pageBounds.width - 3);
    ysRaw.push(pageBounds.y + 3, pageBounds.y + pageBounds.height - 3);
  }

  const dedupSorted = (arr: number[], minBound?: number, maxBound?: number) => {
    const filtered = arr
      .filter((v) =>
        minBound !== undefined && maxBound !== undefined
          ? v >= minBound && v <= maxBound
          : true
      )
      .sort((a, b) => a - b);
    const out: number[] = [];
    for (const v of filtered) {
      if (out.length === 0 || v - out[out.length - 1] > 1.0) {
        out.push(v);
      }
    }
    return out;
  };

  const xs = dedupSorted(
    xsRaw,
    pageBounds ? pageBounds.x + 1 : undefined,
    pageBounds ? pageBounds.x + pageBounds.width - 1 : undefined
  );
  const ys = dedupSorted(
    ysRaw,
    pageBounds ? pageBounds.y + 1 : undefined,
    pageBounds ? pageBounds.y + pageBounds.height - 1 : undefined
  );

  const findNearestIdx = (arr: number[], val: number) => {
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < arr.length; i++) {
      const d = Math.abs(arr[i] - val);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    return bestIdx;
  };

  // Ensure exact src and dst coordinates are in xs/ys
  if (!xs.some((v) => Math.abs(v - src.x) < 0.5)) xs.push(src.x);
  if (!xs.some((v) => Math.abs(v - dst.x) < 0.5)) xs.push(dst.x);
  if (!ys.some((v) => Math.abs(v - src.y) < 0.5)) ys.push(src.y);
  if (!ys.some((v) => Math.abs(v - dst.y) < 0.5)) ys.push(dst.y);
  xs.sort((a, b) => a - b);
  ys.sort((a, b) => a - b);

  const startIx = findNearestIdx(xs, src.x);
  const startIy = findNearestIdx(ys, src.y);
  const goalIx = findNearestIdx(xs, dst.x);
  const goalIy = findNearestIdx(ys, dst.y);

  // dir: 0 = horizontal, 1 = vertical, 2 = start
  const keyOf = (ix: number, iy: number, dir: number) =>
    `${ix},${iy},${dir}`;

  interface AStarNode {
    ix: number;
    iy: number;
    dir: number;
    g: number;
    f: number;
    parentKey: string | null;
  }

  const open: AStarNode[] = [
    {
      ix: startIx,
      iy: startIy,
      dir: 2,
      g: 0,
      f: Math.abs(dst.x - src.x) + Math.abs(dst.y - src.y),
      parentKey: null,
    },
  ];
  const bestG = new Map<string, number>();
  const closed = new Map<string, AStarNode>();
  bestG.set(keyOf(startIx, startIy, 2), 0);

  const MAX_EXPANSIONS = 600;
  let expansions = 0;

  while (open.length > 0 && expansions < MAX_EXPANSIONS) {
    expansions++;
    // Pop lowest f
    let bestIdx = 0;
    for (let i = 1; i < open.length; i++) {
      if (open[i].f < open[bestIdx].f) bestIdx = i;
    }
    const curr = open.splice(bestIdx, 1)[0];
    const currKey = keyOf(curr.ix, curr.iy, curr.dir);
    if (closed.has(currKey)) continue;
    closed.set(currKey, curr);

    if (curr.ix === goalIx && curr.iy === goalIy) {
      // Reconstruct path
      const pts: Point2D[] = [];
      let trace: AStarNode | undefined = curr;
      while (trace) {
        pts.push({ x: xs[trace.ix], y: ys[trace.iy] });
        trace = trace.parentKey ? closed.get(trace.parentKey) : undefined;
      }
      pts.reverse();
      return simplifyOrthogonalPoints([src, ...pts, dst]);
    }

    const currPt = { x: xs[curr.ix], y: ys[curr.iy] };
    const neighbors: [number, number, number][] = [
      [curr.ix - 1, curr.iy, 0],
      [curr.ix + 1, curr.iy, 0],
      [curr.ix, curr.iy - 1, 1],
      [curr.ix, curr.iy + 1, 1],
    ];

    for (const [nx, ny, ndir] of neighbors) {
      if (nx < 0 || nx >= xs.length || ny < 0 || ny >= ys.length) continue;
      const nKey = keyOf(nx, ny, ndir);
      if (closed.has(nKey)) continue;

      const nextPt = { x: xs[nx], y: ys[ny] };
      if (
        !isSegmentClearOfObstacles(
          currPt,
          nextPt,
          fromNode,
          toNode,
          relevantObs,
          clearancePt
        )
      ) {
        continue;
      }

      const stepDist = Math.hypot(nextPt.x - currPt.x, nextPt.y - currPt.y);
      const bendCost = curr.dir !== 2 && curr.dir !== ndir ? 10 : 0;
      const { crossings, overlaps } = countUnrelatedBranchInteractions(
        [{ p1: currPt, p2: nextPt }],
        fromNode.memberId,
        toNode.memberId,
        fromNode.pageNumber,
        routedRecords,
        Math.min(currPt.x, nextPt.x),
        Math.max(currPt.x, nextPt.x),
        Math.min(currPt.y, nextPt.y),
        Math.max(currPt.y, nextPt.y)
      );
      const stepCost =
        stepDist + bendCost + crossings * 400 + overlaps * 1200;
      const ng = curr.g + stepCost;

      const prevBest = bestG.get(nKey);
      if (prevBest !== undefined && ng >= prevBest) continue;
      bestG.set(nKey, ng);

      const h = Math.abs(dst.x - nextPt.x) + Math.abs(dst.y - nextPt.y);
      open.push({
        ix: nx,
        iy: ny,
        dir: ndir,
        g: ng,
        f: ng + h,
        parentKey: currKey,
      });
    }
  }

  return null;
}

/**
 * Collects valid junction points on a parent's already-routed branch segments.
 */
function collectParentBranchJunctions(
  parentId: MemberId,
  pageNumber: number,
  dstAnchor: Point2D,
  routedRecords: readonly RoutedBranchRecord[],
  otherObstacles: readonly RoutingObstacle[],
  clearancePt: number
): AnchorPoint[] {
  const junctions: AnchorPoint[] = [];
  const seen = new Set<string>();

  const addIfValid = (pt: Point2D) => {
    const key = `${Math.round(pt.x * 2)},${Math.round(pt.y * 2)}`;
    if (seen.has(key)) return;
    seen.add(key);
    for (const obs of otherObstacles) {
      if (pointInsideRect(pt, obs, clearancePt * 0.5)) return;
    }
    junctions.push({ x: pt.x, y: pt.y, side: "junction", isJunction: true });
  };

  for (const rec of routedRecords) {
    if (
      rec.kind !== "parent-child" ||
      rec.fromMemberId !== parentId ||
      rec.pageNumber !== pageNumber
    ) {
      continue;
    }
    for (const seg of rec.segments) {
      // Orthogonal projection of child's anchor onto parent's bus/stem segment
      const proj = projectPointOnSegment(dstAnchor, seg);
      addIfValid(proj);
      addIfValid(seg.p1);
      addIfValid(seg.p2);
    }
  }

  return junctions
    .sort(
      (a, b) =>
        Math.hypot(a.x - dstAnchor.x, a.y - dstAnchor.y) -
        Math.hypot(b.x - dstAnchor.x, b.y - dstAnchor.y)
    )
    .slice(0, 3);
}

function routeSingleParentChildEdge(
  fromNode: LayoutNode,
  toNode: LayoutNode,
  orientationMode: "vertical" | "horizontal",
  otherObstacles: readonly RoutingObstacle[],
  routedRecords: readonly RoutedBranchRecord[],
  pageBounds: RectBounds | undefined,
  clearancePt: number
): CandidateEvaluation {
  const pAnchors = getBoxAnchors(fromNode);
  const cAnchors = getBoxAnchors(toNode);

  // Ordered target anchors: primary convention first, side anchors only when needed
  const orderedDst: { anchor: AnchorPoint; penalty: number }[] =
    orientationMode === "vertical"
      ? [
          { anchor: cAnchors.top, penalty: 0 },
          { anchor: cAnchors.left, penalty: 2 },
          { anchor: cAnchors.right, penalty: 2 },
          { anchor: cAnchors.bottom, penalty: 5 },
        ]
      : [
          { anchor: cAnchors.left, penalty: 0 },
          { anchor: cAnchors.top, penalty: 2 },
          { anchor: cAnchors.bottom, penalty: 2 },
          { anchor: cAnchors.right, penalty: 5 },
        ];

  const primarySrc =
    orientationMode === "vertical" ? pAnchors.bottom : pAnchors.right;
  const altSrcs: { anchor: AnchorPoint; penalty: number }[] =
    orientationMode === "vertical"
      ? [
          { anchor: primarySrc, penalty: 0 },
          { anchor: pAnchors.left, penalty: 2 },
          { anchor: pAnchors.right, penalty: 2 },
          { anchor: pAnchors.top, penalty: 5 },
        ]
      : [
          { anchor: primarySrc, penalty: 0 },
          { anchor: pAnchors.top, penalty: 2 },
          { anchor: pAnchors.bottom, penalty: 2 },
          { anchor: pAnchors.left, penalty: 5 },
        ];

  let best: CandidateEvaluation | null = null;

  // O(1) fast-path for clean standard primary-axis connections (when no junction is needed)
  const dstPrimary0 = orderedDst[0].anchor;
  const hasExistingParentBranch = routedRecords.some(
    (r) =>
      r.kind === "parent-child" &&
      r.fromMemberId === fromNode.memberId &&
      r.pageNumber === fromNode.pageNumber
  );
  if (!hasExistingParentBranch) {
    const quickPts =
      orientationMode === "vertical"
        ? Math.abs(primarySrc.x - dstPrimary0.x) < 0.5
          ? [primarySrc, dstPrimary0]
          : [
              primarySrc,
              { x: primarySrc.x, y: (primarySrc.y + dstPrimary0.y) / 2 },
              { x: dstPrimary0.x, y: (primarySrc.y + dstPrimary0.y) / 2 },
              dstPrimary0,
            ]
        : Math.abs(primarySrc.y - dstPrimary0.y) < 0.5
          ? [primarySrc, dstPrimary0]
          : [
              primarySrc,
              { x: (primarySrc.x + dstPrimary0.x) / 2, y: primarySrc.y },
              { x: (primarySrc.x + dstPrimary0.x) / 2, y: dstPrimary0.y },
              dstPrimary0,
            ];
    const quickEval = evaluateCandidate(
      quickPts,
      fromNode,
      toNode,
      otherObstacles,
      routedRecords,
      pageBounds,
      clearancePt,
      false,
      0
    );
    if (
      quickEval.obstacleHits === 0 &&
      !quickEval.outOfBounds &&
      quickEval.unrelatedCrossings === 0 &&
      quickEval.unrelatedOverlaps === 0
    ) {
      return quickEval;
    }
    best = quickEval;
  }

  for (let dIdx = 0; dIdx < orderedDst.length; dIdx++) {
    const dstEntry = orderedDst[dIdx];
    const curBest = best as CandidateEvaluation | null;
    // For dense trees, skip opposite-side fallback unless primary/side anchors failed
    if (
      dIdx > 0 &&
      curBest &&
      curBest.obstacleHits === 0 &&
      !curBest.outOfBounds &&
      (curBest.unrelatedCrossings === 0 || otherObstacles.length > 40)
    ) {
      break;
    }

    const junctions = collectParentBranchJunctions(
      fromNode.memberId,
      fromNode.pageNumber,
      dstEntry.anchor,
      routedRecords,
      otherObstacles,
      clearancePt
    );

    const srcPool: { anchor: AnchorPoint; penalty: number; isJunction: boolean }[] =
      [
        ...junctions.map((j) => ({
          anchor: j,
          penalty: dstEntry.penalty,
          isJunction: true,
        })),
        ...altSrcs.map((s) => ({
          anchor: s.anchor,
          penalty: s.penalty + dstEntry.penalty,
          isJunction: false,
        })),
      ];

    for (let sIdx = 0; sIdx < srcPool.length; sIdx++) {
      const srcEntry = srcPool[sIdx];
      // For very large trees (>40 nodes on page), skip alternative side-anchors on parent if primary/junction already avoided all boxes
      if (
        otherObstacles.length > 40 &&
        !srcEntry.isJunction &&
        srcEntry.penalty > 0 &&
        best &&
        best.obstacleHits === 0 &&
        !best.outOfBounds
      ) {
        continue;
      }
      const candidatePaths = generateFastCandidatePaths(
        srcEntry.anchor,
        dstEntry.anchor,
        otherObstacles,
        pageBounds,
        clearancePt
      );

      for (const pts of candidatePaths) {
        const evalResult = evaluateCandidate(
          pts,
          fromNode,
          toNode,
          otherObstacles,
          routedRecords,
          pageBounds,
          clearancePt,
          srcEntry.isJunction,
          srcEntry.penalty
        );
        if (!best || evalResult.score < best.score) {
          best = evalResult;
        }
      }

      // Early exit if we found a clean, collision-free, crossing-free route on this anchor
      if (
        best &&
        best.obstacleHits === 0 &&
        !best.outOfBounds &&
        best.unrelatedCrossings === 0 &&
        best.unrelatedOverlaps === 0 &&
        best.anchorPenalty <= 2
      ) {
        return best;
      }
    }
  }

  // If best candidate still has obstacle hits or is out of bounds, run bounded Hanan-grid A*
  const currentBest = best as CandidateEvaluation | null;
  if (
    !currentBest ||
    currentBest.obstacleHits > 0 ||
    currentBest.outOfBounds ||
    (currentBest.unrelatedOverlaps > 0 && otherObstacles.length <= 40)
  ) {
    const dstPrimary = orderedDst[0].anchor;
    const junctions = collectParentBranchJunctions(
      fromNode.memberId,
      fromNode.pageNumber,
      dstPrimary,
      routedRecords,
      otherObstacles,
      clearancePt
    );
    const astarSrcs: { anchor: AnchorPoint; isJunction: boolean; penalty: number }[] =
      [
        ...junctions.slice(0, 2).map((j) => ({
          anchor: j,
          isJunction: true,
          penalty: 0,
        })),
        { anchor: primarySrc, isJunction: false, penalty: 0 },
      ];

    for (const dstEntry of orderedDst.slice(0, 2)) {
      for (const srcEntry of astarSrcs) {
        const gridPath = findPathOnHananGrid(
          srcEntry.anchor,
          dstEntry.anchor,
          fromNode,
          toNode,
          otherObstacles,
          routedRecords,
          pageBounds,
          clearancePt
        );
        if (gridPath) {
          const evalResult = evaluateCandidate(
            gridPath,
            fromNode,
            toNode,
            otherObstacles,
            routedRecords,
            pageBounds,
            clearancePt,
            srcEntry.isJunction,
            srcEntry.penalty + dstEntry.penalty
          );
          if (!best || evalResult.score < best.score) {
            best = evalResult;
          }
          if (
            best.obstacleHits === 0 &&
            !best.outOfBounds &&
            best.unrelatedCrossings === 0 &&
            best.unrelatedOverlaps === 0
          ) {
            return best;
          }
        }
      }
    }
  }

  // Guaranteed fallback (never drops an edge)
  if (!best) {
    const fallbackPts = simplifyOrthogonalPoints([
      primarySrc,
      { x: primarySrc.x, y: (primarySrc.y + orderedDst[0].anchor.y) / 2 },
      { x: orderedDst[0].anchor.x, y: (primarySrc.y + orderedDst[0].anchor.y) / 2 },
      orderedDst[0].anchor,
    ]);
    return evaluateCandidate(
      fallbackPts,
      fromNode,
      toNode,
      otherObstacles,
      routedRecords,
      pageBounds,
      clearancePt,
      false,
      0
    );
  }

  return best;
}

/**
 * Routes all relationship connectors with obstacle awareness, branch reuse,
 * and diagnostic conflict reporting.
 */
export function routeRelationshipEdgesWithDiagnostics(
  tree: FamilyTreeData,
  nodes: LayoutNode[],
  orientationMode: "vertical" | "horizontal",
  options?: EdgeRoutingOptions
): EdgeRoutingResult {
  const clearancePt = options?.obstacleClearancePt ?? DEFAULT_CLEARANCE_PT;
  const nodeById = new Map(nodes.map((n) => [n.memberId, n]));
  const routedRecords: RoutedBranchRecord[] = [];
  const edgeByRelId = new Map<RelationshipId, LayoutEdge>();
  const conflicts: ConnectorRoutingConflict[] = [];

  // Precompute page obstacles per page
  const obstaclesByPage = new Map<number, RoutingObstacle[]>();
  const pageNumbers = Array.from(new Set(nodes.map((n) => n.pageNumber)));
  for (const pg of pageNumbers) {
    obstaclesByPage.set(
      pg,
      buildPageObstacles(nodes, options?.textObjects, pg)
    );
  }

  // 1. Route spouse relationships first
  for (const rel of tree.relationships) {
    if (rel.kind !== "spouse") continue;
    const [fromId, toId] = getEndpoints(rel);
    const fromNode = nodeById.get(fromId);
    const toNode = nodeById.get(toId);
    if (!fromNode || !toNode) continue;

    const isCrossPage = fromNode.pageNumber !== toNode.pageNumber;
    let p1: Point2D;
    let p2: Point2D;

    if (orientationMode === "vertical") {
      const left = fromNode.x <= toNode.x ? fromNode : toNode;
      const right = fromNode.x <= toNode.x ? toNode : fromNode;
      p1 = { x: left.x + left.width, y: left.y + left.height / 2 };
      p2 = { x: right.x, y: right.y + right.height / 2 };
    } else {
      const top = fromNode.y <= toNode.y ? fromNode : toNode;
      const bottom = fromNode.y <= toNode.y ? toNode : fromNode;
      p1 = { x: top.x + top.width / 2, y: top.y + top.height };
      p2 = { x: bottom.x + bottom.width / 2, y: bottom.y };
    }

    const points = [p1, p2];
    if (!isCrossPage) {
      routedRecords.push(
        makeBranchRecord(
          rel.id,
          "spouse",
          fromId,
          toId,
          fromNode.pageNumber,
          extractSegments(points)
        )
      );
    }

    edgeByRelId.set(rel.id, {
      relationshipId: rel.id,
      kind: "spouse",
      fromMemberId: fromId,
      toMemberId: toId,
      points,
      style: "spouse",
      label: rel.customLabel,
      isCrossPage,
    });
  }

  // 2. Group parent-child relationships by parentId; route direct/aligned/closest children first
  // so standard parent trunks/buses are established before manually displaced siblings attach.
  const pcByParent = new Map<MemberId, ParentChildRelationship[]>();
  for (const rel of tree.relationships) {
    if (rel.kind !== "parent-child") continue;
    const list = pcByParent.get(rel.parentId) ?? [];
    list.push(rel);
    pcByParent.set(rel.parentId, list);
  }

  // Process parents top-to-bottom / left-to-right deterministically
  const sortedParentIds = Array.from(pcByParent.keys()).sort((a, b) => {
    const na = nodeById.get(a);
    const nb = nodeById.get(b);
    if (!na || !nb) return a.localeCompare(b);
    return orientationMode === "vertical"
      ? na.y - nb.y || na.x - nb.x
      : na.x - nb.x || na.y - nb.y;
  });

  for (const parentId of sortedParentIds) {
    const rels = pcByParent.get(parentId) ?? [];
    const fromNode = nodeById.get(parentId);
    if (!fromNode) continue;

    // Sort children: unobstructed & closest in primary axis first, then by distance
    const sortedRels = [...rels].sort((ra, rb) => {
      const ca = nodeById.get(ra.childId);
      const cb = nodeById.get(rb.childId);
      if (!ca || !cb) return ra.childId.localeCompare(rb.childId);

      const daPrimary =
        orientationMode === "vertical"
          ? Math.abs(ca.y - (fromNode.y + fromNode.height))
          : Math.abs(ca.x - (fromNode.x + fromNode.width));
      const dbPrimary =
        orientationMode === "vertical"
          ? Math.abs(cb.y - (fromNode.y + fromNode.height))
          : Math.abs(cb.x - (fromNode.x + fromNode.width));

      if (Math.abs(daPrimary - dbPrimary) > 12) {
        return daPrimary - dbPrimary;
      }

      const distA = Math.hypot(
        ca.x + ca.width / 2 - (fromNode.x + fromNode.width / 2),
        ca.y + ca.height / 2 - (fromNode.y + fromNode.height / 2)
      );
      const distB = Math.hypot(
        cb.x + cb.width / 2 - (fromNode.x + fromNode.width / 2),
        cb.y + cb.height / 2 - (fromNode.y + fromNode.height / 2)
      );
      return distA - distB || ra.childId.localeCompare(rb.childId);
    });

    for (const rel of sortedRels) {
      const toNode = nodeById.get(rel.childId);
      if (!toNode) continue;

      const isCrossPage = fromNode.pageNumber !== toNode.pageNumber;
      const pageObstacles = obstaclesByPage.get(fromNode.pageNumber) ?? [];
      const otherObstacles = pageObstacles.filter(
        (o) => o.id !== fromNode.memberId && o.id !== toNode.memberId
      );
      const pageBounds = options?.pageBoundsByPage?.get(fromNode.pageNumber);

      let points: Point2D[];
      if (isCrossPage) {
        const pA = getBoxAnchors(fromNode);
        const cA = getBoxAnchors(toNode);
        points =
          orientationMode === "vertical"
            ? [pA.bottom, cA.top]
            : [pA.right, cA.left];
      } else {
        const best = routeSingleParentChildEdge(
          fromNode,
          toNode,
          orientationMode,
          otherObstacles,
          routedRecords,
          pageBounds,
          clearancePt
        );
        points = best.points;

        routedRecords.push(
          makeBranchRecord(
            rel.id,
            "parent-child",
            fromNode.memberId,
            toNode.memberId,
            fromNode.pageNumber,
            extractSegments(points)
          )
        );

        if (best.obstacleHits > 0) {
          conflicts.push({
            relationshipId: rel.id,
            fromMemberId: fromNode.memberId,
            toMemberId: toNode.memberId,
            reason: "obstacle-collision",
            message: `Connector between "${fromNode.fullName}" and "${toNode.fullName}" could not avoid all boxes. Try adjusting box spacing.`,
          });
        } else if (best.outOfBounds) {
          conflicts.push({
            relationshipId: rel.id,
            fromMemberId: fromNode.memberId,
            toMemberId: toNode.memberId,
            reason: "out-of-bounds",
            message: `Connector between "${fromNode.fullName}" and "${toNode.fullName}" approaches the page boundary.`,
          });
        }
      }

      edgeByRelId.set(rel.id, {
        relationshipId: rel.id,
        kind: "parent-child",
        nature: rel.nature,
        fromMemberId: fromNode.memberId,
        toMemberId: toNode.memberId,
        points,
        style: getParentChildStyle(rel),
        label:
          rel.customLabel ||
          (rel.nature !== "biological" ? rel.nature : undefined),
        isCrossPage,
      });
    }
  }

  // 3. Unspecified relationships
  for (const rel of tree.relationships) {
    if (rel.kind !== "unspecified") continue;
    const [fromId, toId] = getEndpoints(rel);
    const fromNode = nodeById.get(fromId);
    const toNode = nodeById.get(toId);
    if (!fromNode || !toNode) continue;

    const isCrossPage = fromNode.pageNumber !== toNode.pageNumber;
    const p1: Point2D = {
      x: fromNode.x + fromNode.width / 2,
      y: fromNode.y + fromNode.height / 2,
    };
    const p2: Point2D = {
      x: toNode.x + toNode.width / 2,
      y: toNode.y + toNode.height / 2,
    };
    edgeByRelId.set(rel.id, {
      relationshipId: rel.id,
      kind: "unspecified",
      fromMemberId: fromId,
      toMemberId: toId,
      points: [p1, p2],
      style: "unspecified",
      label: rel.customLabel,
      isCrossPage,
    });
  }

  // Preserve original relationship ordering in returned edges array
  const edges: LayoutEdge[] = [];
  for (const rel of tree.relationships) {
    const edge = edgeByRelId.get(rel.id);
    if (edge) edges.push(edge);
  }

  return { edges, conflicts };
}

export function routeRelationshipEdges(
  tree: FamilyTreeData,
  nodes: LayoutNode[],
  orientationMode: "vertical" | "horizontal",
  options?: EdgeRoutingOptions
): LayoutEdge[] {
  return routeRelationshipEdgesWithDiagnostics(
    tree,
    nodes,
    orientationMode,
    options
  ).edges;
}

function selectOrderedAnchorsForBox(
  rect: RectBounds,
  otherRect: RectBounds,
  preference: TextBoxConnectorAnchor
): { anchor: AnchorPoint; penalty: number }[] {
  const anchors = getBoxAnchors(rect);
  if (preference !== "auto") {
    return [{ anchor: anchors[preference], penalty: 0 }];
  }
  const cx = rect.x + rect.width / 2;
  const cy = rect.y + rect.height / 2;
  const ocx = otherRect.x + otherRect.width / 2;
  const ocy = otherRect.y + otherRect.height / 2;

  // Order all 4 anchors by proximity to target center so natural side is tried first
  return (["top", "bottom", "left", "right"] as const)
    .map((side) => ({
      anchor: anchors[side],
      penalty: 0,
      dist: Math.hypot(anchors[side].x - ocx, anchors[side].y - ocy) +
        Math.hypot(anchors[side].x - cx, anchors[side].y - cy) * 0.05,
    }))
    .sort((a, b) => a.dist - b.dist)
    .map(({ anchor, penalty }) => ({ anchor, penalty }));
}

/**
 * Routes custom text box-to-family member annotation connectors using the Phase 1
 * obstacle-aware orthogonal routing engine.
 *
 * Unlike family relationship edges, text box connectors:
 * - Connect directly to the target member box (never joining parent-child branches).
 * - Avoid all unrelated member boxes, other text boxes, and existing family connectors.
 * - Reject cross-page connections with a non-blocking diagnostic conflict.
 */
export function routeTextBoxConnectors(
  textBoxes: readonly TextBoxConnectorInput[],
  nodes: readonly LayoutNode[],
  familyEdges: readonly LayoutEdge[],
  options?: {
    pageBoundsByPage?: ReadonlyMap<number, RectBounds>;
    obstacleClearancePt?: number;
  }
): TextBoxConnectorRoutingResult {
  const clearancePt = options?.obstacleClearancePt ?? DEFAULT_CLEARANCE_PT;
  const nodeById = new Map(nodes.map((n) => [n.memberId, n]));
  const connectors: RoutedTextBoxConnector[] = [];
  const conflicts: ConnectorRoutingConflict[] = [];

  const connectedBoxes = textBoxes.filter((t) => Boolean(t.connection));
  if (connectedBoxes.length === 0) {
    return { connectors, conflicts };
  }

  // Register all existing family connectors as unrelated branches so text box
  // connectors never overlap or create false junctions with genealogy lines.
  const routedRecords: RoutedBranchRecord[] = [];
  for (const edge of familyEdges) {
    if (edge.isCrossPage) continue;
    const fromNode = nodeById.get(edge.fromMemberId);
    if (!fromNode) continue;
    routedRecords.push(
      makeBranchRecord(
        edge.relationshipId,
        "unspecified",
        `__family_${edge.relationshipId}` as MemberId,
        `__family_to_${edge.relationshipId}` as MemberId,
        fromNode.pageNumber,
        extractSegments(edge.points)
      )
    );
  }

  const obstaclesByPage = new Map<number, RoutingObstacle[]>();
  const pageNumbers = Array.from(
    new Set([
      ...nodes.map((n) => n.pageNumber),
      ...textBoxes.map((t) => t.pageNumber),
    ])
  );
  for (const pg of pageNumbers) {
    obstaclesByPage.set(pg, buildPageObstacles(nodes, textBoxes, pg));
  }

  for (const tBox of connectedBoxes) {
    const conn = tBox.connection!;
    const targetNode = nodeById.get(conn.targetMemberId);
    if (!targetNode) continue;

    if (targetNode.pageNumber !== tBox.pageNumber) {
      conflicts.push({
        relationshipId: `tb-${tBox.id}` as RelationshipId,
        fromMemberId: tBox.id as MemberId,
        toMemberId: targetNode.memberId,
        reason: "cross-page",
        message: `Text box "${tBox.label || tBox.id}" is on page ${tBox.pageNumber}, while "${targetNode.fullName}" is on page ${targetNode.pageNumber}. Move both to the same page to connect them.`,
      });
      continue;
    }

    const pageObstacles = obstaclesByPage.get(tBox.pageNumber) ?? [];
    const otherObstacles = pageObstacles.filter(
      (o) => o.id !== tBox.id && o.id !== targetNode.memberId
    );
    const pageBounds = options?.pageBoundsByPage?.get(tBox.pageNumber);

    // Virtual LayoutNode wrapper for the text box so Phase 1 evaluators apply directly
    const virtualFromNode = {
      ...targetNode,
      memberId: tBox.id as MemberId,
      x: tBox.x,
      y: tBox.y,
      width: tBox.width,
      height: tBox.height,
      pageNumber: tBox.pageNumber,
    };

    const srcAnchors = selectOrderedAnchorsForBox(
      tBox,
      targetNode,
      conn.sourceAnchor
    );
    const dstAnchors = selectOrderedAnchorsForBox(
      targetNode,
      tBox,
      conn.targetAnchor
    );

    let best: CandidateEvaluation | null = null;
    for (const dstEntry of dstAnchors) {
      for (const srcEntry of srcAnchors) {
        const candidates = generateFastCandidatePaths(
          srcEntry.anchor,
          dstEntry.anchor,
          otherObstacles,
          pageBounds,
          clearancePt
        );
        for (const pts of candidates) {
          const ev = evaluateCandidate(
            pts,
            virtualFromNode,
            targetNode,
            otherObstacles,
            routedRecords,
            pageBounds,
            clearancePt,
            false,
            srcEntry.penalty + dstEntry.penalty
          );
          if (!best || ev.score < best.score) {
            best = ev;
          }
        }
        if (
          best &&
          best.obstacleHits === 0 &&
          !best.outOfBounds &&
          best.unrelatedCrossings === 0 &&
          best.unrelatedOverlaps === 0
        ) {
          break;
        }
      }
      const curBest = best as CandidateEvaluation | null;
      if (
        curBest &&
        curBest.obstacleHits === 0 &&
        !curBest.outOfBounds &&
        curBest.unrelatedCrossings === 0 &&
        curBest.unrelatedOverlaps === 0
      ) {
        break;
      }
    }

    const afterFast = best as CandidateEvaluation | null;
    if (
      !afterFast ||
      afterFast.obstacleHits > 0 ||
      afterFast.outOfBounds ||
      afterFast.unrelatedOverlaps > 0
    ) {
      const gridPath = findPathOnHananGrid(
        srcAnchors[0].anchor,
        dstAnchors[0].anchor,
        virtualFromNode,
        targetNode,
        otherObstacles,
        routedRecords,
        pageBounds,
        clearancePt
      );
      if (gridPath) {
        const ev = evaluateCandidate(
          gridPath,
          virtualFromNode,
          targetNode,
          otherObstacles,
          routedRecords,
          pageBounds,
          clearancePt,
          false,
          0
        );
        if (!best || ev.score < best.score) {
          best = ev;
        }
      }
    }

    const finalEval =
      best ??
      evaluateCandidate(
        [
          srcAnchors[0].anchor,
          { x: srcAnchors[0].anchor.x, y: dstAnchors[0].anchor.y },
          dstAnchors[0].anchor,
        ],
        virtualFromNode,
        targetNode,
        otherObstacles,
        routedRecords,
        pageBounds,
        clearancePt,
        false,
        0
      );

    routedRecords.push(
      makeBranchRecord(
        `tb-${tBox.id}` as RelationshipId,
        "unspecified",
        `__textbox_${tBox.id}` as MemberId,
        targetNode.memberId,
        tBox.pageNumber,
        extractSegments(finalEval.points)
      )
    );

    if (finalEval.obstacleHits > 0) {
      conflicts.push({
        relationshipId: `tb-${tBox.id}` as RelationshipId,
        fromMemberId: tBox.id as MemberId,
        toMemberId: targetNode.memberId,
        reason: "obstacle-collision",
        message: `Connector from text box "${tBox.label || tBox.id}" to "${targetNode.fullName}" could not avoid all boxes.`,
      });
    } else if (finalEval.outOfBounds) {
      conflicts.push({
        relationshipId: `tb-${tBox.id}` as RelationshipId,
        fromMemberId: tBox.id as MemberId,
        toMemberId: targetNode.memberId,
        reason: "out-of-bounds",
        message: `Connector from text box "${tBox.label || tBox.id}" to "${targetNode.fullName}" approaches the page boundary.`,
      });
    }

    connectors.push({
      textObjectId: tBox.id,
      targetMemberId: targetNode.memberId,
      pageNumber: tBox.pageNumber,
      points: finalEval.points,
      style: conn.style,
      color: conn.color || "#111827",
      strokeWidth: conn.strokeWidth || 1,
      hasCollision: finalEval.obstacleHits > 0,
    });
  }

  return { connectors, conflicts };
}

export function countConnectorNodeObstructions(
  edges: readonly LayoutEdge[],
  nodes: readonly LayoutNode[]
): number {
  let obstructions = 0;
  for (const edge of edges) {
    if (edge.isCrossPage) continue;
    for (let i = 0; i < edge.points.length - 1; i++) {
      const p1 = edge.points[i];
      const p2 = edge.points[i + 1];
      for (const node of nodes) {
        if (
          node.memberId === edge.fromMemberId ||
          node.memberId === edge.toMemberId ||
          node.pageNumber !==
            nodes.find((n) => n.memberId === edge.fromMemberId)?.pageNumber
        ) {
          continue;
        }
        if (segmentIntersectsRect(p1, p2, node, -1)) {
          obstructions++;
        }
      }
    }
  }
  return obstructions;
}

export function countConnectorCrossings(edges: readonly LayoutEdge[]): number {
  let crossings = 0;
  for (let i = 0; i < edges.length; i++) {
    const e1 = edges[i];
    if (e1.isCrossPage) continue;
    for (let j = i + 1; j < edges.length; j++) {
      const e2 = edges[j];
      if (e2.isCrossPage) continue;
      if (
        e1.fromMemberId === e2.fromMemberId ||
        e1.toMemberId === e2.toMemberId
      ) {
        continue;
      }
      for (let a = 0; a < e1.points.length - 1; a++) {
        for (let b = 0; b < e2.points.length - 1; b++) {
          const res = segmentsCrossOrOverlap(
            { p1: e1.points[a], p2: e1.points[a + 1] },
            { p1: e2.points[b], p2: e2.points[b + 1] },
            1
          );
          if (res.crosses) crossings++;
        }
      }
    }
  }
  return crossings;
}
