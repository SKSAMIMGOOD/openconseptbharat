/**
 * Free Family Tree Maker — Staged Adaptive Candidate Optimizer
 *
 * Evaluates bounded layout candidates across Stages 1–5:
 * - Stage 1: Current paper & orientation with adaptive node widths & elastic spacing.
 * - Stage 2: Flexible branch folding on current paper & orientation.
 * - Stage 3: Alternate orientation (if unlocked and permitted).
 * - Stage 4: Permitted larger paper (A3 / Legal, if unlocked and auto-optimize enabled).
 * - Stage 5: Branch-aware multipage arrangement (if multipageEnabled).
 *
 * Never mutates user settings or creates undo entries; returns derived
 * `effectiveMeta` alongside the winning `FamilyTreeLayoutResult`.
 */

import { getFamilyTreeDictionary } from "../languages/dictionary.ts";
import { computePlanningRecommendation } from "../planning/planner.ts";
import { resolveRelationshipToRoot } from "../relations/relationship-resolver.ts";
import type {
  AdaptiveLayoutMode,
  FamilyTreeDocumentSettings,
} from "../types/document.ts";
import type { FamilyTreeData, MemberId } from "../types/family.ts";
import type {
  PageOrientation,
  PaperSizeId,
} from "../../question-paper-maker/types/page-layout.ts";
import { groupFamilyBranches, type GroupedBranch } from "./branch-grouping.ts";
import {
  countConnectorCrossings,
  countConnectorNodeObstructions,
  routeRelationshipEdgesWithDiagnostics,
} from "./edge-router.ts";
import { placeFlexibleFamilyBranches } from "./flexible-layout.ts";
import { resolveGenerations } from "./generation-resolver.ts";
import {
  defaultTextWidthMeasurer,
  measureMemberNode,
  type MeasuredNodeContent,
  type TextWidthMeasurer,
} from "./node-measurement.ts";
import {
  computePageGeometry,
  DEFAULT_RESERVED_DOCUMENT_SPACE_PT,
  evaluatePageFit,
} from "./page-fit.ts";
import { paginatePlacedNodes } from "./pagination.ts";
import { placeFamilyBranches, type PlacedNodeDraft } from "./tree-layout.ts";
import type {
  EffectiveLayoutMeta,
  FamilyTreeLayoutResult,
  LayoutNode,
  LayoutWarning,
  MemberTableRow,
  ReservedDocumentSpacePt,
} from "./types.ts";

export interface ComputeLayoutOptions {
  measureWidth?: TextWidthMeasurer;
  reservedSpacePt?: ReservedDocumentSpacePt;
  /** Stability hint: previous effective orientation to avoid flip-flopping */
  previousEffectiveOrientation?: PageOrientation;
}

interface CandidateSpec {
  strategy: Exclude<AdaptiveLayoutMode, "manual-positioning">;
  paperSize: PaperSizeId;
  orientation: PageOrientation;
  siblingGapPt: number;
  minNodeWidthPt: number;
  allowMultipage: boolean;
}

function hasOverlappingNodesOnPage(nodes: readonly LayoutNode[]): boolean {
  const byPage = new Map<number, LayoutNode[]>();
  for (const n of nodes) {
    if (
      !Number.isFinite(n.x) ||
      !Number.isFinite(n.y) ||
      !Number.isFinite(n.width) ||
      !Number.isFinite(n.height)
    ) {
      return true;
    }
    const list = byPage.get(n.pageNumber) ?? [];
    list.push(n);
    byPage.set(n.pageNumber, list);
  }
  for (const list of Array.from(byPage.values())) {
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i];
        const b = list[j];
        const overlapX = a.x < b.x + b.width - 0.5 && a.x + a.width > b.x + 0.5;
        const overlapY =
          a.y < b.y + b.height - 0.5 && a.y + a.height > b.y + 0.5;
        if (overlapX && overlapY) return true;
      }
    }
  }
  return false;
}

function evaluateCandidate(params: {
  spec: CandidateSpec;
  tree: FamilyTreeData;
  baseSettings: FamilyTreeDocumentSettings;
  groupedBranches: GroupedBranch[];
  baseWarnings: LayoutWarning[];
  measureWidth: TextWidthMeasurer;
  reservedSpace: ReservedDocumentSpacePt;
  previousOrientation: PageOrientation;
}): {
  result: FamilyTreeLayoutResult;
  isValidPrintable: boolean;
  score: number;
} {
  const {
    spec,
    tree,
    baseSettings,
    groupedBranches,
    baseWarnings,
    measureWidth,
    reservedSpace,
    previousOrientation,
  } = params;

  const effectiveSettings: FamilyTreeDocumentSettings = {
    ...baseSettings,
    page: {
      ...baseSettings.page,
      paperSize: spec.paperSize,
      orientation: spec.orientation,
      multipageEnabled: spec.allowMultipage,
    },
  };

  const orientationMode: "vertical" | "horizontal" =
    baseSettings.templateId === "horizontal-hierarchy"
      ? "horizontal"
      : "vertical";
  const isCompact =
    baseSettings.templateId === "compact-hierarchy" ||
    baseSettings.display.layoutDensity === "compact";

  const measuredById = new Map<MemberId, MeasuredNodeContent>();
  for (const member of tree.members) {
    measuredById.set(
      member.id,
      measureMemberNode(member, tree, effectiveSettings, isCompact, measureWidth, {
        minWidthPt: spec.minNodeWidthPt,
      })
    );
  }

  const { paperDimensionsPt, availableAreaPt } = computePageGeometry(
    effectiveSettings,
    reservedSpace
  );

  const maxCrossSpanPt =
    orientationMode === "vertical"
      ? availableAreaPt.width
      : availableAreaPt.height;

  let placedNodes: PlacedNodeDraft[];
  let contentBoundsPt: { width: number; height: number };

  if (spec.strategy === "flexible-branches") {
    const flex = placeFlexibleFamilyBranches(
      tree,
      groupedBranches,
      measuredById,
      orientationMode,
      isCompact,
      maxCrossSpanPt,
      { siblingGapPt: spec.siblingGapPt }
    );
    placedNodes = flex.nodes;
    contentBoundsPt = flex.contentBoundsPt;
  } else {
    const trad = placeFamilyBranches(
      tree,
      groupedBranches,
      measuredById,
      orientationMode,
      isCompact,
      { siblingGapPt: spec.siblingGapPt }
    );
    placedNodes = trad.nodes;
    contentBoundsPt = trad.contentBoundsPt;
  }

  const { overflowsPage, centerOffsetPt, suggestions } = evaluatePageFit(
    contentBoundsPt,
    availableAreaPt,
    effectiveSettings
  );

  const pagination = paginatePlacedNodes({
    tree,
    settings: effectiveSettings,
    placedNodes,
    paperDimensionsPt,
    availableAreaPt,
    centerOffsetPt,
  });

  const pageBoundsByPage = new Map(
    pagination.pages.map((p) => [p.pageNumber, p.availableAreaPt])
  );
  const textObstacles = (effectiveSettings.independentTextObjects ?? []).map(
    (t) => ({
      id: t.id,
      pageNumber: t.pageNumber,
      x: t.xPt,
      y: t.yPt,
      width: Math.max(48, t.widthPt),
      height: Math.max(22, t.heightPt),
    })
  );

  const { edges, conflicts } = routeRelationshipEdgesWithDiagnostics(
    tree,
    pagination.nodes,
    orientationMode,
    {
      textObjects: textObstacles,
      pageBoundsByPage,
    }
  );

  const obstructions = countConnectorNodeObstructions(edges, pagination.nodes);
  const crossings = countConnectorCrossings(edges);
  const hasOverlap = hasOverlappingNodesOnPage(pagination.nodes);

  // Check if any single page exceeds printable bounds when multipage is off
  const fitsSinglePage = !overflowsPage;
  const isValidPrintable =
    pagination.nodes.length === tree.members.length &&
    !hasOverlap &&
    obstructions === 0 &&
    (spec.allowMultipage || fitsSinglePage);

  const warnings: LayoutWarning[] = [...baseWarnings, ...pagination.warnings];
  if (conflicts.length > 0) {
    for (const c of conflicts) {
      warnings.push({
        code: "CONNECTOR_ROUTING_CONFLICT",
        severity: "warning",
        message: c.message,
      });
    }
  }
  if (overflowsPage && !spec.allowMultipage) {
    warnings.push({
      code: "PAGE_OVERFLOW",
      severity: "warning",
      message:
        "The genealogy chart exceeds the selected single-page printable area.",
    });
  }

  const dict = getFamilyTreeDictionary(effectiveSettings.language);
  const memberTableRows: MemberTableRow[] = pagination.nodes.map((n, idx) => ({
    index: idx + 1,
    memberId: n.memberId,
    fullName: n.fullName,
    relationshipToRoot: resolveRelationshipToRoot(
      tree,
      n.memberId,
      effectiveSettings.language
    ).label,
    livingStatusLabel: dict.livingStatus[n.livingStatus],
    generation: n.generation,
  }));

  const autoAdjustedOrientation =
    spec.orientation !== baseSettings.page.orientation;
  const autoAdjustedPaper = spec.paperSize !== baseSettings.page.paperSize;

  const effectiveMeta: EffectiveLayoutMeta = {
    effectivePaperSize: spec.paperSize,
    effectiveOrientation: spec.orientation,
    effectiveLayoutMode: spec.strategy,
    autoAdjustedOrientation,
    autoAdjustedPaper,
    statusSummary: `${spec.paperSize} ${spec.orientation === "portrait" ? "Portrait" : "Landscape"} · ${
      spec.strategy === "flexible-branches" ? "Flexible Branches" : "Standard"
    } · ${pagination.pages.length} page(s)`,
  };

  // Weighted penalty score (lower is better)
  let score = 0;
  if (!isValidPrintable) score += 100000;
  if (overflowsPage && !spec.allowMultipage) score += 10000;
  score += (pagination.pages.length - 1) * 400;
  if (spec.orientation !== previousOrientation) score += 150;
  if (spec.paperSize !== baseSettings.page.paperSize) score += 300;
  if (spec.strategy === "flexible-branches") score += 15;
  score += crossings * 35;
  score += obstructions * 100;
  score += Math.max(0, 14 - spec.siblingGapPt) * 2;

  return {
    result: {
      templateId: baseSettings.templateId,
      orientationMode,
      nodes: pagination.nodes,
      edges,
      pages: pagination.pages,
      paperDimensionsPt,
      availableAreaPt,
      contentBoundsPt,
      overflowsPage: spec.allowMultipage ? false : overflowsPage,
      warnings,
      suggestions:
        spec.allowMultipage && pagination.pages.length >= 1 ? [] : suggestions,
      memberTableRows,
      effectiveMeta,
    },
    isValidPrintable,
    score,
  };
}

export function runAdaptiveLayoutOptimizer(
  tree: FamilyTreeData,
  settings: FamilyTreeDocumentSettings,
  options?: ComputeLayoutOptions
): FamilyTreeLayoutResult {
  const measureWidth = options?.measureWidth ?? defaultTextWidthMeasurer;
  const reservedSpace =
    options?.reservedSpacePt ?? DEFAULT_RESERVED_DOCUMENT_SPACE_PT;

  const baseWarnings: LayoutWarning[] = [];
  const genResult = resolveGenerations(tree);
  if (genResult.hasContradictoryConstraints) {
    baseWarnings.push({
      code: "CONTRADICTORY_GENERATIONS",
      severity: "warning",
      message:
        "Some relationships contain cyclic or contradictory generation constraints. Affected members were placed using bounded fallback.",
    });
  }
  if (genResult.branches.length > 1) {
    baseWarnings.push({
      code: "DISCONNECTED_BRANCHES",
      severity: "info",
      message: `Family data contains ${genResult.branches.length} disconnected branches.`,
    });
  }

  const groupedBranches = groupFamilyBranches(
    tree,
    genResult.branches,
    genResult.generations
  );

  const mode = settings.layoutMode ?? "smart-auto";
  const planning = settings.planning;
  const isPaperLocked = Boolean(planning?.isPaperSizeLocked);
  const isOrientationLocked = Boolean(planning?.isOrientationLocked);
  const autoOptimize = planning?.autoOptimizeLayout ?? true;
  const planningRec = computePlanningRecommendation(settings, tree.members.length);
  const basePaper =
    !isPaperLocked &&
    autoOptimize &&
    (!planning?.preferredPaperSize || planning.preferredPaperSize === "auto")
      ? planningRec.recommendedPaperSize
      : settings.page.paperSize;
  const baseOrient =
    !isOrientationLocked &&
    autoOptimize &&
    (!planning?.preferredOrientation || planning.preferredOrientation === "auto")
      ? planningRec.recommendedOrientation
      : settings.page.orientation;
  const prevOrient = options?.previousEffectiveOrientation ?? baseOrient;

  // Traditional mode: single deterministic pass on user's exact settings
  if (mode === "traditional" || tree.members.length <= 1) {
    return evaluateCandidate({
      spec: {
        strategy: "traditional",
        paperSize: basePaper,
        orientation: baseOrient,
        siblingGapPt: settings.templateId === "compact-hierarchy" ? 10 : 14,
        minNodeWidthPt: settings.templateId === "compact-hierarchy" ? 72 : 76,
        allowMultipage: settings.page.multipageEnabled,
      },
      tree,
      baseSettings: settings,
      groupedBranches,
      baseWarnings,
      measureWidth,
      reservedSpace,
      previousOrientation: prevOrient,
    }).result;
  }

  const candidates: CandidateSpec[] = [];

  // Stage 1: Current paper & orientation (traditional elastic)
  if (mode === "smart-auto") {
    candidates.push({
      strategy: "traditional",
      paperSize: basePaper,
      orientation: baseOrient,
      siblingGapPt: 14,
      minNodeWidthPt: 76,
      allowMultipage: false,
    });
    candidates.push({
      strategy: "traditional",
      paperSize: basePaper,
      orientation: baseOrient,
      siblingGapPt: 10,
      minNodeWidthPt: 72,
      allowMultipage: false,
    });
  }

  // Stage 2: Flexible Branches on current paper & orientation
  candidates.push({
    strategy: "flexible-branches",
    paperSize: basePaper,
    orientation: baseOrient,
    siblingGapPt: 12,
    minNodeWidthPt: 74,
    allowMultipage: false,
  });

  // Stage 3: Alternate orientation if unlocked and permitted
  const allowOrientSwitch =
    !isOrientationLocked &&
    (autoOptimize || planning?.preferredOrientation === "auto");
  if (allowOrientSwitch) {
    const altOrient: PageOrientation =
      baseOrient === "portrait" ? "landscape" : "portrait";
    candidates.push({
      strategy: "traditional",
      paperSize: basePaper,
      orientation: altOrient,
      siblingGapPt: 12,
      minNodeWidthPt: 74,
      allowMultipage: false,
    });
    candidates.push({
      strategy: "flexible-branches",
      paperSize: basePaper,
      orientation: altOrient,
      siblingGapPt: 10,
      minNodeWidthPt: 72,
      allowMultipage: false,
    });
  }

  // Stage 4: Larger permitted paper if unlocked and auto
  const allowPaperSwitch =
    !isPaperLocked &&
    autoOptimize &&
    (planning?.preferredPaperSize === "auto" || !planning?.preferredPaperSize);
  if (allowPaperSwitch && basePaper !== "A3" && basePaper !== "CUSTOM") {
    candidates.push({
      strategy: "flexible-branches",
      paperSize: "A3",
      orientation: baseOrient,
      siblingGapPt: 12,
      minNodeWidthPt: 76,
      allowMultipage: false,
    });
    if (allowOrientSwitch) {
      candidates.push({
        strategy: "flexible-branches",
        paperSize: "A3",
        orientation: "landscape",
        siblingGapPt: 12,
        minNodeWidthPt: 76,
        allowMultipage: false,
      });
    }
  }

  // Stage 5: Branch-aware multipage on user's paper & orientation (or alt orientation)
  if (settings.page.multipageEnabled) {
    candidates.push({
      strategy: "flexible-branches",
      paperSize: basePaper,
      orientation: baseOrient,
      siblingGapPt: 10,
      minNodeWidthPt: 74,
      allowMultipage: true,
    });
  }

  let best = evaluateCandidate({
    spec: candidates[0],
    tree,
    baseSettings: settings,
    groupedBranches,
    baseWarnings,
    measureWidth,
    reservedSpace,
    previousOrientation: prevOrient,
  });

  // Short-circuit if Stage 1 already fits cleanly on single page
  if (best.isValidPrintable && best.result.pages.length === 1) {
    return best.result;
  }

  for (let i = 1; i < candidates.length; i++) {
    const evaluated = evaluateCandidate({
      spec: candidates[i],
      tree,
      baseSettings: settings,
      groupedBranches,
      baseWarnings,
      measureWidth,
      reservedSpace,
      previousOrientation: prevOrient,
    });

    if (evaluated.score < best.score) {
      best = evaluated;
    }

    // Early exit if a single-page valid solution on user's preferred paper is found
    if (
      best.isValidPrintable &&
      best.result.pages.length === 1 &&
      best.result.effectiveMeta?.effectivePaperSize === basePaper &&
      best.result.effectiveMeta?.effectiveOrientation === baseOrient
    ) {
      break;
    }
  }

  return best.result;
}
