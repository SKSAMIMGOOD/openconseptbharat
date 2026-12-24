/**
 * Free Family Tree Maker — Relationship Connector Router
 *
 * Routes orthogonal parent-child bus lines, horizontal/vertical spouse links,
 * and distinguishable non-biological or unspecified connectors.
 * Connectors attach to node boundaries and never invent missing links.
 */

import type {
  FamilyRelationship,
  FamilyTreeData,
  MemberId,
  ParentChildRelationship,
} from "../types/family.ts";
import type { ConnectorStyle, LayoutEdge, LayoutNode, Point2D } from "./types.ts";

function getParentChildStyle(
  rel: ParentChildRelationship
): ConnectorStyle {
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

export function routeRelationshipEdges(
  tree: FamilyTreeData,
  nodes: LayoutNode[],
  orientationMode: "vertical" | "horizontal"
): LayoutEdge[] {
  const nodeById = new Map(nodes.map((n) => [n.memberId, n]));
  const edges: LayoutEdge[] = [];

  for (const rel of tree.relationships) {
    const [fromId, toId] = getEndpoints(rel);
    const fromNode = nodeById.get(fromId);
    const toNode = nodeById.get(toId);
    if (!fromNode || !toNode) continue;

    const isCrossPage = fromNode.pageNumber !== toNode.pageNumber;

    if (rel.kind === "spouse") {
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

      edges.push({
        relationshipId: rel.id,
        kind: "spouse",
        fromMemberId: fromId,
        toMemberId: toId,
        points: [p1, p2],
        style: "spouse",
        label: rel.customLabel,
        isCrossPage,
      });
      continue;
    }

    if (rel.kind === "parent-child") {
      let points: Point2D[];
      if (orientationMode === "vertical") {
        const startX = fromNode.x + fromNode.width / 2;
        const startY = fromNode.y + fromNode.height;
        const endX = toNode.x + toNode.width / 2;
        const endY = toNode.y;

        // Check if another node lies directly between startY and endY (multi-row folded sub-rows)
        const hasIntermediateRow = nodes.some(
          (n) =>
            n.memberId !== fromId &&
            n.memberId !== toId &&
            n.pageNumber === fromNode.pageNumber &&
            n.y >= startY &&
            n.y + n.height <= endY
        );

        if (hasIntermediateRow) {
          // Route cleanly via a left-side orthogonal trunk outside intermediate row boxes
          const minIntermediateX = nodes
            .filter(
              (n) =>
                n.pageNumber === fromNode.pageNumber &&
                n.y >= startY &&
                n.y + n.height <= endY
            )
            .reduce((minX, n) => Math.min(minX, n.x), startX);
          const trunkX = Math.max(6, minIntermediateX - 10);
          const dropY = startY + 8;
          const entryY = endY - 8;
          points = [
            { x: startX, y: startY },
            { x: startX, y: dropY },
            { x: trunkX, y: dropY },
            { x: trunkX, y: entryY },
            { x: endX, y: entryY },
            { x: endX, y: endY },
          ];
        } else {
          const midY = startY + (endY - startY) / 2;
          points =
            Math.abs(startX - endX) < 0.5
              ? [
                  { x: startX, y: startY },
                  { x: endX, y: endY },
                ]
              : [
                  { x: startX, y: startY },
                  { x: startX, y: midY },
                  { x: endX, y: midY },
                  { x: endX, y: endY },
                ];
        }
      } else {
        const startX = fromNode.x + fromNode.width;
        const startY = fromNode.y + fromNode.height / 2;
        const endX = toNode.x;
        const endY = toNode.y + toNode.height / 2;
        const midX = startX + (endX - startX) / 2;
        points =
          Math.abs(startY - endY) < 0.5
            ? [
                { x: startX, y: startY },
                { x: endX, y: endY },
              ]
            : [
                { x: startX, y: startY },
                { x: midX, y: startY },
                { x: midX, y: endY },
                { x: endX, y: endY },
              ];
      }

      edges.push({
        relationshipId: rel.id,
        kind: "parent-child",
        nature: rel.nature,
        fromMemberId: fromId,
        toMemberId: toId,
        points,
        style: getParentChildStyle(rel),
        label:
          rel.customLabel ||
          (rel.nature !== "biological" ? rel.nature : undefined),
        isCrossPage,
      });
      continue;
    }

    // Unspecified / other relationship
    const p1: Point2D = {
      x: fromNode.x + fromNode.width / 2,
      y: fromNode.y + fromNode.height / 2,
    };
    const p2: Point2D = {
      x: toNode.x + toNode.width / 2,
      y: toNode.y + toNode.height / 2,
    };
    edges.push({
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

  return edges;
}

function segmentIntersectsBox(
  p1: Point2D,
  p2: Point2D,
  node: LayoutNode
): boolean {
  const minX = Math.min(p1.x, p2.x);
  const maxX = Math.max(p1.x, p2.x);
  const minY = Math.min(p1.y, p2.y);
  const maxY = Math.max(p1.y, p2.y);

  const boxLeft = node.x + 1;
  const boxRight = node.x + node.width - 1;
  const boxTop = node.y + 1;
  const boxBottom = node.y + node.height - 1;

  return maxX > boxLeft && minX < boxRight && maxY > boxTop && minY < boxBottom;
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
          node.memberId === edge.toMemberId
        ) {
          continue;
        }
        if (segmentIntersectsBox(p1, p2, node)) {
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
          const p1 = e1.points[a];
          const p2 = e1.points[a + 1];
          const q1 = e2.points[b];
          const q2 = e2.points[b + 1];
          const e1Horiz = Math.abs(p1.y - p2.y) < 0.5;
          const e2Horiz = Math.abs(q1.y - q2.y) < 0.5;
          if (e1Horiz !== e2Horiz) {
            const h = e1Horiz ? [p1, p2] : [q1, q2];
            const v = e1Horiz ? [q1, q2] : [p1, p2];
            const hxMin = Math.min(h[0].x, h[1].x);
            const hxMax = Math.max(h[0].x, h[1].x);
            const vyMin = Math.min(v[0].y, v[1].y);
            const vyMax = Math.max(v[0].y, v[1].y);
            if (
              v[0].x > hxMin + 1 &&
              v[0].x < hxMax - 1 &&
              h[0].y > vyMin + 1 &&
              h[0].y < vyMax - 1
            ) {
              crossings++;
            }
          }
        }
      }
    }
  }
  return crossings;
}
