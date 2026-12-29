/**
 * Free Family Tree Maker — Manual Overrides, Boundary Protection, Snapping & Recalculation
 *
 * Applies per-member `MemberNodeOverride`s (position, size, custom display text,
 * typography, box borders, locks) on top of the automatic `FamilyTreeLayoutResult`
 * without ever mutating `FamilyTreeData` or relationship semantics.
 */

import {
  defaultTextWidthMeasurer,
  measureMemberNode,
  type NodeStyleOverride,
  type TextWidthMeasurer,
} from "./node-measurement.ts";
export type { NodeStyleOverride };
import { routeRelationshipEdgesWithDiagnostics } from "./edge-router.ts";
import type {
  FamilyTreeLayoutResult,
  LayoutNode,
  LayoutWarning,
  RectBounds,
} from "./types.ts";
import type {
  FamilyTreeDocumentSettings,
  MemberNodeOverride,
} from "../types/document.ts";
import type { FamilyTreeData } from "../types/family.ts";

export interface SnapGuide {
  axis: "x" | "y";
  positionPt: number;
}

export interface SnapResult {
  x: number;
  y: number;
  guides: SnapGuide[];
}

export function computeSnapPosition(
  rect: RectBounds,
  pageBounds: RectBounds,
  otherRects: readonly RectBounds[],
  options?: { enabled?: boolean; gridPt?: number; thresholdPt?: number }
): SnapResult {
  if (options?.enabled === false) {
    return { x: rect.x, y: rect.y, guides: [] };
  }

  const gridPt = options?.gridPt ?? 6;
  const threshold = options?.thresholdPt ?? 5;
  const guides: SnapGuide[] = [];

  let snappedX = Math.round(rect.x / gridPt) * gridPt;
  let snappedY = Math.round(rect.y / gridPt) * gridPt;

  const myCenterX = rect.x + rect.width / 2;
  const myCenterY = rect.y + rect.height / 2;
  const myRight = rect.x + rect.width;
  const myBottom = rect.y + rect.height;

  // Snap to page center X
  const pageCenterX = pageBounds.x + pageBounds.width / 2;
  if (Math.abs(myCenterX - pageCenterX) <= threshold) {
    snappedX = pageCenterX - rect.width / 2;
    guides.push({ axis: "x", positionPt: pageCenterX });
  }

  let bestDx = threshold + 1;
  let bestDy = threshold + 1;
  let guideX: number | null = guides.length > 0 ? pageCenterX : null;
  let guideY: number | null = null;

  for (const other of otherRects) {
    const oCenterX = other.x + other.width / 2;
    const oCenterY = other.y + other.height / 2;
    const oRight = other.x + other.width;
    const oBottom = other.y + other.height;

    // X alignments: left-left, center-center, right-right
    const xCandidates: [number, number, number][] = [
      [Math.abs(rect.x - other.x), other.x, other.x],
      [Math.abs(myCenterX - oCenterX), oCenterX - rect.width / 2, oCenterX],
      [Math.abs(myRight - oRight), oRight - rect.width, oRight],
    ];
    for (const [dist, targetX, gX] of xCandidates) {
      if (dist < bestDx) {
        bestDx = dist;
        snappedX = targetX;
        guideX = gX;
      }
    }

    // Y alignments: top-top, center-center, bottom-bottom
    const yCandidates: [number, number, number][] = [
      [Math.abs(rect.y - other.y), other.y, other.y],
      [Math.abs(myCenterY - oCenterY), oCenterY - rect.height / 2, oCenterY],
      [Math.abs(myBottom - oBottom), oBottom - rect.height, oBottom],
    ];
    for (const [dist, targetY, gY] of yCandidates) {
      if (dist < bestDy) {
        bestDy = dist;
        snappedY = targetY;
        guideY = gY;
      }
    }
  }

  const finalGuides: SnapGuide[] = [];
  if (guideX !== null) finalGuides.push({ axis: "x", positionPt: guideX });
  if (guideY !== null) finalGuides.push({ axis: "y", positionPt: guideY });

  return { x: snappedX, y: snappedY, guides: finalGuides };
}

export function validateManualNodePlacement(
  rect: RectBounds,
  pageBounds: RectBounds,
  otherRects: readonly RectBounds[]
): { valid: boolean; reason?: string } {
  if (
    !Number.isFinite(rect.x) ||
    !Number.isFinite(rect.y) ||
    !Number.isFinite(rect.width) ||
    !Number.isFinite(rect.height)
  ) {
    return { valid: false, reason: "Invalid numeric coordinates." };
  }

  if (
    rect.x < pageBounds.x - 0.5 ||
    rect.y < pageBounds.y - 0.5 ||
    rect.x + rect.width > pageBounds.x + pageBounds.width + 0.5 ||
    rect.y + rect.height > pageBounds.y + pageBounds.height + 0.5
  ) {
    return {
      valid: false,
      reason: "Position extends outside the printable page area.",
    };
  }

  for (const other of otherRects) {
    const ox =
      rect.x < other.x + other.width - 1 &&
      rect.x + rect.width > other.x + 1;
    const oy =
      rect.y < other.y + other.height - 1 &&
      rect.y + rect.height > other.y + 1;
    if (ox && oy) {
      return {
        valid: false,
        reason: "Position overlaps another object on the same page.",
      };
    }
  }

  return { valid: true };
}

export function applyManualOverridesToLayout(
  tree: FamilyTreeData,
  settings: FamilyTreeDocumentSettings,
  baseLayout: FamilyTreeLayoutResult,
  measureWidth: TextWidthMeasurer = defaultTextWidthMeasurer
): FamilyTreeLayoutResult {
  const overrides = settings.layoutOverrides;
  if (!overrides || Object.keys(overrides).length === 0) {
    return baseLayout;
  }

  const memberById = new Map(tree.members.map((m) => [m.id, m]));
  const isCompact =
    settings.templateId === "compact-hierarchy" ||
    settings.display.layoutDensity === "compact";
  const warnings: LayoutWarning[] = [...baseLayout.warnings];

  const updatedNodes: LayoutNode[] = baseLayout.nodes.map((node) => {
    const ov: MemberNodeOverride | undefined = overrides[node.memberId];
    const member = memberById.get(node.memberId);
    if (!ov || !member) return node;

    const measured = measureMemberNode(
      member,
      tree,
      settings,
      isCompact,
      measureWidth
    );

    const targetPage =
      ov.pageNumber &&
      baseLayout.pages.some((p) => p.pageNumber === ov.pageNumber)
        ? ov.pageNumber
        : node.pageNumber;

    const finalX = ov.xPt !== undefined ? ov.xPt : node.x;
    const finalY = ov.yPt !== undefined ? ov.yPt : node.y;

    // Warn if user explicitly constrained height smaller than required content
    if (
      ov.autoHeight === false &&
      ov.heightPt !== undefined &&
      measured.height > ov.heightPt + 1
    ) {
      warnings.push({
        code: "OVERSIZED_NODE",
        severity: "info",
        message: `Member "${member.fullName}" expanded vertically to fit all visible text without clipping.`,
      });
    }

    return {
      ...node,
      x: finalX,
      y: finalY,
      width: measured.width,
      height: measured.height,
      pageNumber: targetPage,
      nameLines: measured.nameLines,
      relationshipLabel: measured.relationshipLabel,
      statusLabel: measured.statusLabel,
      additionalLines: measured.additionalLines,
      isCustomRelationshipLabel: measured.isCustomRelationshipLabel,
      isLocked: Boolean(ov.locked),
      isManuallyPositioned: ov.xPt !== undefined || ov.yPt !== undefined,
      fontSizePt: measured.fontSizePt,
      lineHeightPt: measured.lineHeightPt,
      paddingPt: measured.paddingPt,
      styleOverride: measured.styleOverride,
    };
  });

  // Update page nodeIds to reflect any pageNumber overrides
  const updatedPages = baseLayout.pages.map((p) => ({
    ...p,
    nodeIds: updatedNodes
      .filter((n) => n.pageNumber === p.pageNumber)
      .map((n) => n.memberId),
  }));

  // Validate manual placements against page bounds and overlaps (emit warnings only, never drop nodes)
  for (const n of updatedNodes) {
    if (!n.isManuallyPositioned && !n.isLocked) continue;
    const page = updatedPages.find((p) => p.pageNumber === n.pageNumber);
    if (!page) continue;
    const others = updatedNodes.filter(
      (o) => o.pageNumber === n.pageNumber && o.memberId !== n.memberId
    );
    const check = validateManualNodePlacement(n, page.availableAreaPt, others);
    if (!check.valid && check.reason) {
      warnings.push({
        code: "PAGE_OVERFLOW",
        severity: "warning",
        message: `Manual placement for "${n.fullName}": ${check.reason}`,
      });
    }
  }

  // Recalculate all relationship connectors for updated node positions/sizes
  const pageBoundsByPage = new Map(
    updatedPages.map((p) => [p.pageNumber, p.availableAreaPt])
  );
  const textObstacles = (settings.independentTextObjects ?? []).map((t) => ({
    id: t.id,
    pageNumber: t.pageNumber,
    x: t.xPt,
    y: t.yPt,
    width: Math.max(48, t.widthPt),
    height: Math.max(22, t.heightPt),
  }));
  const { edges: updatedEdges, conflicts } =
    routeRelationshipEdgesWithDiagnostics(
      tree,
      updatedNodes,
      baseLayout.orientationMode,
      {
        textObjects: textObstacles,
        pageBoundsByPage,
      }
    );

  // Replace base routing conflict warnings with post-override conflict warnings
  const filteredWarnings = warnings.filter(
    (w) => w.code !== "CONNECTOR_ROUTING_CONFLICT"
  );
  for (const c of conflicts) {
    filteredWarnings.push({
      code: "CONNECTOR_ROUTING_CONFLICT",
      severity: "warning",
      message: c.message,
    });
  }

  return {
    ...baseLayout,
    nodes: updatedNodes,
    edges: updatedEdges,
    pages: updatedPages,
    warnings: filteredWarnings,
  };
}
