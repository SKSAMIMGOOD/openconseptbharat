/**
 * Free Family Tree Maker — Connector Geometry & Obstacle Detection Utilities
 *
 * Pure, framework-agnostic 2D orthogonal geometry, anchor calculation,
 * obstacle extraction, and segment-intersection helpers.
 * Designed for reuse across member-to-member and future object-to-member connectors.
 */

import type { LayoutNode, Point2D, RectBounds } from "./types.ts";

export type ObstacleKind = "member" | "text-box" | "document-section";

export interface RoutingObstacle {
  id: string;
  kind: ObstacleKind;
  pageNumber: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Segment2D {
  p1: Point2D;
  p2: Point2D;
}

export type AnchorSide = "top" | "bottom" | "left" | "right" | "junction";

export interface AnchorPoint {
  x: number;
  y: number;
  side: AnchorSide;
  /** True when attaching to an existing segment of the same parent's branch. */
  isJunction?: boolean;
}

const EPS = 0.25;

/**
 * Extracts consecutive 2D segments from a polyline.
 */
export function extractSegments(points: readonly Point2D[]): Segment2D[] {
  const segments: Segment2D[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p1 = points[i];
    const p2 = points[i + 1];
    if (Math.hypot(p2.x - p1.x, p2.y - p1.y) > 0.05) {
      segments.push({ p1, p2 });
    }
  }
  return segments;
}

/**
 * Removes zero-length segments and redundant collinear intermediate vertices
 * from an orthogonal polyline.
 */
export function simplifyOrthogonalPoints(points: readonly Point2D[]): Point2D[] {
  if (points.length <= 2) {
    return points.map((p) => ({ x: p.x, y: p.y }));
  }

  const deduped: Point2D[] = [{ x: points[0].x, y: points[0].y }];
  for (let i = 1; i < points.length; i++) {
    const prev = deduped[deduped.length - 1];
    const curr = points[i];
    if (Math.hypot(curr.x - prev.x, curr.y - prev.y) > 0.1) {
      deduped.push({ x: curr.x, y: curr.y });
    }
  }

  if (deduped.length <= 2) return deduped;

  const result: Point2D[] = [deduped[0]];
  for (let i = 1; i < deduped.length - 1; i++) {
    const a = result[result.length - 1];
    const b = deduped[i];
    const c = deduped[i + 1];
    const sameX = Math.abs(a.x - b.x) < EPS && Math.abs(b.x - c.x) < EPS;
    const sameY = Math.abs(a.y - b.y) < EPS && Math.abs(b.y - c.y) < EPS;
    if (!sameX && !sameY) {
      result.push(b);
    }
  }
  result.push(deduped[deduped.length - 1]);
  return result;
}

/**
 * Checks whether an axis-aligned or general segment intersects an expanded rectangle.
 * Positive `clearancePt` inflates the obstacle; negative values inset it (used for anchor touch tolerance).
 */
export function segmentIntersectsRect(
  p1: Point2D,
  p2: Point2D,
  rect: RectBounds,
  clearancePt = 0
): boolean {
  const left = rect.x - clearancePt;
  const right = rect.x + rect.width + clearancePt;
  const top = rect.y - clearancePt;
  const bottom = rect.y + rect.height + clearancePt;

  const minX = Math.min(p1.x, p2.x);
  const maxX = Math.max(p1.x, p2.x);
  const minY = Math.min(p1.y, p2.y);
  const maxY = Math.max(p1.y, p2.y);

  if (maxX <= left || minX >= right || maxY <= top || minY >= bottom) {
    return false;
  }

  // Axis-aligned fast path
  if (Math.abs(p1.x - p2.x) < EPS || Math.abs(p1.y - p2.y) < EPS) {
    return true;
  }

  // General segment (e.g. unspecified diagonal): Liang-Barsky / parametric clip
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  let t0 = 0;
  let t1 = 1;
  const checks: [number, number][] = [
    [-dx, p1.x - left],
    [dx, right - p1.x],
    [-dy, p1.y - top],
    [dy, bottom - p1.y],
  ];
  for (const [p, q] of checks) {
    if (Math.abs(p) < 1e-6) {
      if (q < 0) return false;
    } else {
      const r = q / p;
      if (p < 0) {
        if (r > t1) return false;
        if (r > t0) t0 = r;
      } else {
        if (r < t0) return false;
        if (r < t1) t1 = r;
      }
    }
  }
  return t0 <= t1;
}

/**
 * Checks whether a point lies inside (or within `clearancePt` of) a rectangle.
 */
export function pointInsideRect(
  pt: Point2D,
  rect: RectBounds,
  clearancePt = 0
): boolean {
  return (
    pt.x > rect.x - clearancePt &&
    pt.x < rect.x + rect.width + clearancePt &&
    pt.y > rect.y - clearancePt &&
    pt.y < rect.y + rect.height + clearancePt
  );
}

/**
 * Determines whether two orthogonal segments cross perpendicularly or overlap collinearly.
 */
export function segmentsCrossOrOverlap(
  s1: Segment2D,
  s2: Segment2D,
  tolerancePt = 1
): { crosses: boolean; overlaps: boolean } {
  const s1Horiz = Math.abs(s1.p1.y - s1.p2.y) < EPS;
  const s1Vert = Math.abs(s1.p1.x - s1.p2.x) < EPS;
  const s2Horiz = Math.abs(s2.p1.y - s2.p2.y) < EPS;
  const s2Vert = Math.abs(s2.p1.x - s2.p2.x) < EPS;

  if (s1Horiz && s2Vert) {
    const hxMin = Math.min(s1.p1.x, s1.p2.x);
    const hxMax = Math.max(s1.p1.x, s1.p2.x);
    const vyMin = Math.min(s2.p1.y, s2.p2.y);
    const vyMax = Math.max(s2.p1.y, s2.p2.y);
    const crosses =
      s2.p1.x > hxMin + tolerancePt &&
      s2.p1.x < hxMax - tolerancePt &&
      s1.p1.y > vyMin + tolerancePt &&
      s1.p1.y < vyMax - tolerancePt;
    return { crosses, overlaps: false };
  }

  if (s1Vert && s2Horiz) {
    const hxMin = Math.min(s2.p1.x, s2.p2.x);
    const hxMax = Math.max(s2.p1.x, s2.p2.x);
    const vyMin = Math.min(s1.p1.y, s1.p2.y);
    const vyMax = Math.max(s1.p1.y, s1.p2.y);
    const crosses =
      s1.p1.x > hxMin + tolerancePt &&
      s1.p1.x < hxMax - tolerancePt &&
      s2.p1.y > vyMin + tolerancePt &&
      s2.p1.y < vyMax - tolerancePt;
    return { crosses, overlaps: false };
  }

  if (s1Horiz && s2Horiz && Math.abs(s1.p1.y - s2.p1.y) <= tolerancePt) {
    const aMin = Math.min(s1.p1.x, s1.p2.x);
    const aMax = Math.max(s1.p1.x, s1.p2.x);
    const bMin = Math.min(s2.p1.x, s2.p2.x);
    const bMax = Math.max(s2.p1.x, s2.p2.x);
    const overlapLen = Math.min(aMax, bMax) - Math.max(aMin, bMin);
    return { crosses: false, overlaps: overlapLen > tolerancePt };
  }

  if (s1Vert && s2Vert && Math.abs(s1.p1.x - s2.p1.x) <= tolerancePt) {
    const aMin = Math.min(s1.p1.y, s1.p2.y);
    const aMax = Math.max(s1.p1.y, s1.p2.y);
    const bMin = Math.min(s2.p1.y, s2.p2.y);
    const bMax = Math.max(s2.p1.y, s2.p2.y);
    const overlapLen = Math.min(aMax, bMax) - Math.max(aMin, bMin);
    return { crosses: false, overlaps: overlapLen > tolerancePt };
  }

  return { crosses: false, overlaps: false };
}

/**
 * Checks whether all points of a polyline remain inside the given page bounds.
 */
export function isWithinPageBounds(
  points: readonly Point2D[],
  bounds: RectBounds,
  marginPt = 1
): boolean {
  const minX = bounds.x + marginPt;
  const maxX = bounds.x + bounds.width - marginPt;
  const minY = bounds.y + marginPt;
  const maxY = bounds.y + bounds.height - marginPt;
  for (const pt of points) {
    if (pt.x < minX || pt.x > maxX || pt.y < minY || pt.y > maxY) {
      return false;
    }
  }
  return true;
}

/**
 * Computes total Manhattan / Euclidean length of a polyline.
 */
export function computePolylineLength(points: readonly Point2D[]): number {
  let total = 0;
  for (let i = 0; i < points.length - 1; i++) {
    total += Math.hypot(
      points[i + 1].x - points[i].x,
      points[i + 1].y - points[i].y
    );
  }
  return total;
}

/**
 * Counts the number of 90-degree bends in a simplified polyline.
 */
export function countPolylineBends(points: readonly Point2D[]): number {
  return Math.max(0, points.length - 2);
}

/**
 * Returns the 4 standard boundary anchors (top, bottom, left, right) for a box.
 */
export function getBoxAnchors(rect: RectBounds): Record<
  Exclude<AnchorSide, "junction">,
  AnchorPoint
> {
  return {
    top: { x: rect.x + rect.width / 2, y: rect.y, side: "top" },
    bottom: {
      x: rect.x + rect.width / 2,
      y: rect.y + rect.height,
      side: "bottom",
    },
    left: { x: rect.x, y: rect.y + rect.height / 2, side: "left" },
    right: {
      x: rect.x + rect.width,
      y: rect.y + rect.height / 2,
      side: "right",
    },
  };
}

/**
 * Projects a target point orthogonally onto an existing segment (clamped to segment bounds).
 */
export function projectPointOnSegment(
  pt: Point2D,
  seg: Segment2D
): Point2D {
  const isHoriz = Math.abs(seg.p1.y - seg.p2.y) < EPS;
  if (isHoriz) {
    const minX = Math.min(seg.p1.x, seg.p2.x);
    const maxX = Math.max(seg.p1.x, seg.p2.x);
    return {
      x: Math.max(minX, Math.min(maxX, pt.x)),
      y: seg.p1.y,
    };
  }
  const minY = Math.min(seg.p1.y, seg.p2.y);
  const maxY = Math.max(seg.p1.y, seg.p2.y);
  return {
    x: seg.p1.x,
    y: Math.max(minY, Math.min(maxY, pt.y)),
  };
}

/**
 * Collects printable obstacles on a given page from member boxes and custom text objects.
 * Excludes editor-only overlays, selection outlines, resize handles, and planning slots.
 */
export function buildPageObstacles(
  nodes: readonly LayoutNode[],
  textObjects: readonly (RectBounds & { id: string; pageNumber: number })[] = [],
  pageNumber: number
): RoutingObstacle[] {
  const obstacles: RoutingObstacle[] = [];

  for (const n of nodes) {
    if (n.pageNumber !== pageNumber) continue;
    obstacles.push({
      id: n.memberId,
      kind: "member",
      pageNumber: n.pageNumber,
      x: n.x,
      y: n.y,
      width: n.width,
      height: n.height,
    });
  }

  for (const t of textObjects) {
    if (t.pageNumber !== pageNumber) continue;
    obstacles.push({
      id: t.id,
      kind: "text-box",
      pageNumber: t.pageNumber,
      x: t.x,
      y: t.y,
      width: t.width,
      height: t.height,
    });
  }

  return obstacles;
}
