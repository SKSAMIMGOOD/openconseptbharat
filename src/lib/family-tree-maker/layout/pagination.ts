/**
 * Free Family Tree Maker — Multipage Pagination Foundation
 *
 * Assigns nodes to pages without splitting individual member boxes:
 * - Preserves every member and relationship across pages.
 * - Generates explicit continuation references for cross-page links.
 * - Emits warnings if a single node exceeds the page's printable area.
 */

import { resolveRelationshipToMember } from "../relations/relationship-resolver.ts";
import type { FamilyTreeDocumentSettings } from "../types/document.ts";
import type { FamilyRelationship, FamilyTreeData, MemberId } from "../types/family.ts";
import type { PlacedNodeDraft } from "./tree-layout.ts";
import type {
  CrossPageContinuation,
  LayoutNode,
  LayoutPage,
  LayoutWarning,
  RectBounds,
} from "./types.ts";

function getRelPair(rel: FamilyRelationship): [MemberId, MemberId] {
  switch (rel.kind) {
    case "parent-child":
      return [rel.parentId, rel.childId];
    case "spouse":
      return [rel.memberAId, rel.memberBId];
    case "unspecified":
      return [rel.fromMemberId, rel.toMemberId];
  }
}

export function paginatePlacedNodes(params: {
  tree: FamilyTreeData;
  settings: FamilyTreeDocumentSettings;
  placedNodes: PlacedNodeDraft[];
  paperDimensionsPt: { width: number; height: number };
  availableAreaPt: RectBounds;
  centerOffsetPt: { dx: number; dy: number };
}): {
  nodes: LayoutNode[];
  pages: LayoutPage[];
  warnings: LayoutWarning[];
} {
  const {
    tree,
    settings,
    placedNodes,
    paperDimensionsPt,
    availableAreaPt,
    centerOffsetPt,
  } = params;

  const warnings: LayoutWarning[] = [];
  const memberById = new Map(tree.members.map((m) => [m.id, m]));

  if (!settings.page.multipageEnabled || placedNodes.length === 0) {
    const singlePageNodes: LayoutNode[] = placedNodes.map((d) => ({
      memberId: d.memberId,
      x: d.x + centerOffsetPt.dx,
      y: d.y + centerOffsetPt.dy,
      width: d.width,
      height: d.height,
      generation: d.generation,
      branchIndex: d.branchIndex,
      fullName: memberById.get(d.memberId)?.fullName ?? "",
      nameLines: d.measured.nameLines,
      relationshipLabel: d.measured.relationshipLabel,
      statusLabel: d.measured.statusLabel,
      additionalLines: d.measured.additionalLines,
      isCustomRelationshipLabel: d.measured.isCustomRelationshipLabel,
      styleOverride: d.measured.styleOverride,
      livingStatus: memberById.get(d.memberId)?.livingStatus ?? "unknown",
      isRoot: d.memberId === tree.rootMemberId,
      fontSizePt: d.measured.fontSizePt,
      lineHeightPt: d.measured.lineHeightPt,
      paddingPt: d.measured.paddingPt,
      pageNumber: 1,
    }));

    return {
      nodes: singlePageNodes,
      pages: [
        {
          pageNumber: 1,
          widthPt: paperDimensionsPt.width,
          heightPt: paperDimensionsPt.height,
          availableAreaPt,
          nodeIds: singlePageNodes.map((n) => n.memberId),
          continuationNotes: [],
        },
      ],
      warnings,
    };
  }

  // Branch- & row-aware non-splitting page assignment:
  // Groups nodes into horizontal row bands per branch so sibling rows and
  // small branches stay together on a page without splitting any member box.
  const tileW = Math.max(100, availableAreaPt.width);
  const tileH = Math.max(100, availableAreaPt.height);

  for (const d of placedNodes) {
    if (d.width > tileW || d.height > tileH) {
      warnings.push({
        code: "OVERSIZED_NODE",
        severity: "warning",
        message: `Member box for "${memberById.get(d.memberId)?.fullName ?? d.memberId}" exceeds the printable area of a single page.`,
      });
    }
  }

  // Group placed nodes by y-band (rounded to 2 pt)
  const yBands = new Map<number, PlacedNodeDraft[]>();
  for (const d of placedNodes) {
    const key = Math.round(d.y / 2) * 2;
    const list = yBands.get(key) ?? [];
    list.push(d);
    yBands.set(key, list);
  }
  const sortedBandKeys = Array.from(yBands.keys()).sort((a, b) => a - b);

  // Assign vertical page index by packing whole row bands without splitting
  const bandPageRow = new Map<number, number>();
  const pageRowOriginY = new Map<number, number>();
  let currentRowPage = 0;
  let pageStartY = sortedBandKeys[0] ?? 0;
  pageRowOriginY.set(0, pageStartY);

  for (const yKey of sortedBandKeys) {
    const band = yBands.get(yKey)!;
    const bandBottom = Math.max(...band.map((d) => d.y + d.height));
    if (bandBottom - pageStartY > tileH && yKey > pageStartY) {
      currentRowPage++;
      pageStartY = yKey;
      pageRowOriginY.set(currentRowPage, pageStartY);
    }
    bandPageRow.set(yKey, currentRowPage);
  }

  let maxCol = 0;
  const maxRow = currentRowPage;
  const nodeTile = new Map<MemberId, { col: number; row: number; yKey: number }>();

  for (const d of placedNodes) {
    const yKey = Math.round(d.y / 2) * 2;
    const row = bandPageRow.get(yKey) ?? 0;
    const col = Math.max(0, Math.floor(d.x / tileW));
    maxCol = Math.max(maxCol, col);
    nodeTile.set(d.memberId, { col, row, yKey });
  }

  const colsCount = maxCol + 1;
  const pageNumberForTile = (col: number, row: number) =>
    row * colsCount + col + 1;

  const nodes: LayoutNode[] = placedNodes.map((d) => {
    const tile = nodeTile.get(d.memberId) ?? { col: 0, row: 0, yKey: 0 };
    const pageNumber = pageNumberForTile(tile.col, tile.row);
    const originY = pageRowOriginY.get(tile.row) ?? 0;
    const localX = d.x - tile.col * tileW + availableAreaPt.x;
    const localY = d.y - originY + availableAreaPt.y + 8;

    return {
      memberId: d.memberId,
      x: localX,
      y: localY,
      width: d.width,
      height: d.height,
      generation: d.generation,
      branchIndex: d.branchIndex,
      fullName: memberById.get(d.memberId)?.fullName ?? "",
      nameLines: d.measured.nameLines,
      relationshipLabel: d.measured.relationshipLabel,
      statusLabel: d.measured.statusLabel,
      additionalLines: d.measured.additionalLines,
      isCustomRelationshipLabel: d.measured.isCustomRelationshipLabel,
      styleOverride: d.measured.styleOverride,
      livingStatus: memberById.get(d.memberId)?.livingStatus ?? "unknown",
      isRoot: d.memberId === tree.rootMemberId,
      fontSizePt: d.measured.fontSizePt,
      lineHeightPt: d.measured.lineHeightPt,
      paddingPt: d.measured.paddingPt,
      pageNumber,
    };
  });

  const nodeById = new Map(nodes.map((n) => [n.memberId, n]));
  const totalPages = (maxRow + 1) * colsCount;
  const pages: LayoutPage[] = [];

  for (let p = 1; p <= totalPages; p++) {
    const pageNodes = nodes.filter((n) => n.pageNumber === p);
    const pageNodeSet = new Set(pageNodes.map((n) => n.memberId));
    const continuationNotes: CrossPageContinuation[] = [];

    for (const rel of tree.relationships) {
      const [a, b] = getRelPair(rel);
      const aOnPage = pageNodeSet.has(a);
      const bOnPage = pageNodeSet.has(b);
      if (aOnPage === bOnPage) continue;

      const localId = aOnPage ? a : b;
      const remoteId = aOnPage ? b : a;
      const remoteNode = nodeById.get(remoteId);
      const localNode = nodeById.get(localId);
      if (!remoteNode || !localNode) continue;

      const resolved = resolveRelationshipToMember(
        tree,
        localId,
        remoteId,
        settings.language
      );

      continuationNotes.push({
        memberId: localId,
        memberName: localNode.fullName,
        targetMemberId: remoteId,
        targetMemberName: remoteNode.fullName,
        targetPage: remoteNode.pageNumber,
        relationshipLabel: resolved.label,
      });
    }

    pages.push({
      pageNumber: p,
      widthPt: paperDimensionsPt.width,
      heightPt: paperDimensionsPt.height,
      availableAreaPt,
      nodeIds: pageNodes.map((n) => n.memberId),
      continuationNotes,
    });
  }

  return {
    nodes,
    pages,
    warnings,
  };
}
