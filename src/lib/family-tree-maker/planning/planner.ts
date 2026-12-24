/**
 * Free Family Tree Maker — Smart Family Planning Recommendation Helper
 *
 * Pure, non-mutating planning summary generator.
 * Never creates fake members, never enforces estimated counts as hard limits,
 * and respects manually locked paper size / orientation preferences.
 */

import type {
  FamilyPlanningSettings,
  FamilyTreeDocumentSettings,
} from "../types/document.ts";
import type { PageOrientation, PaperSizeId } from "../../question-paper-maker/types/page-layout.ts";

export interface PlanningRecommendationSummary {
  estimatedCount: number | null;
  effectiveReferenceCount: number | null;
  expectedGenerationsLabel: string;
  recommendedPaperSize: PaperSizeId;
  recommendedOrientation: PageOrientation;
  autoOptimizeEnabled: boolean;
  isPaperLocked: boolean;
  isOrientationLocked: boolean;
  note: string;
}

export function resolveEstimatedMemberCount(
  planning?: FamilyPlanningSettings
): number | null {
  if (!planning || planning.skipped) return null;
  if (planning.estimatedMembers === "unsure") return null;
  if (planning.estimatedMembers === "custom") {
    const val = planning.customEstimatedMembers;
    return typeof val === "number" && Number.isFinite(val) && val > 0
      ? Math.round(val)
      : null;
  }
  return planning.estimatedMembers;
}

export function computePlanningRecommendation(
  settings: FamilyTreeDocumentSettings,
  actualMemberCount: number
): PlanningRecommendationSummary {
  const planning = settings.planning;
  const estimatedCount = resolveEstimatedMemberCount(planning);
  const effectiveReferenceCount =
    estimatedCount !== null
      ? Math.max(estimatedCount, actualMemberCount)
      : actualMemberCount > 0
        ? actualMemberCount
        : null;

  const isPaperLocked = Boolean(planning?.isPaperSizeLocked);
  const isOrientationLocked = Boolean(planning?.isOrientationLocked);
  const autoOptimizeEnabled = planning?.autoOptimizeLayout ?? true;

  let recommendedPaperSize: PaperSizeId = settings.page.paperSize;
  if (!isPaperLocked && planning?.preferredPaperSize && planning.preferredPaperSize !== "auto") {
    recommendedPaperSize = planning.preferredPaperSize;
  } else if (
    !isPaperLocked &&
    autoOptimizeEnabled &&
    effectiveReferenceCount !== null &&
    effectiveReferenceCount >= 40
  ) {
    recommendedPaperSize = "A3";
  }

  let recommendedOrientation: PageOrientation = settings.page.orientation;
  if (
    !isOrientationLocked &&
    planning?.preferredOrientation &&
    planning.preferredOrientation !== "auto"
  ) {
    recommendedOrientation = planning.preferredOrientation;
  } else if (
    !isOrientationLocked &&
    settings.templateId === "horizontal-hierarchy"
  ) {
    recommendedOrientation = "landscape";
  } else if (
    !isOrientationLocked &&
    autoOptimizeEnabled &&
    estimatedCount !== null &&
    effectiveReferenceCount !== null
  ) {
    recommendedOrientation =
      effectiveReferenceCount >= 10 ? "landscape" : "portrait";
  }

  const genVal = planning?.expectedGenerations ?? "unsure";
  const expectedGenerationsLabel =
    genVal === "unsure"
      ? "Not sure"
      : genVal === 5
        ? "5 or more"
        : String(genVal);

  const note =
    actualMemberCount > 0 &&
    estimatedCount !== null &&
    actualMemberCount > estimatedCount
      ? `Actual members (${actualMemberCount}) exceed initial estimate (${estimatedCount}); layout adapts to actual data.`
      : "Planning hints guide paper setup without limiting or inventing members.";

  return {
    estimatedCount,
    effectiveReferenceCount,
    expectedGenerationsLabel,
    recommendedPaperSize,
    recommendedOrientation,
    autoOptimizeEnabled,
    isPaperLocked,
    isOrientationLocked,
    note,
  };
}

export interface PlanningSlotPlaceholder {
  readonly slotId: string;
  readonly slotIndex: number;
  readonly pageNumber: number;
  readonly label: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface PlanningSlotRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

const MAX_RENDERED_PLANNING_SLOTS = 24;

function overlapsAnyRect(
  candidate: PlanningSlotRect,
  blocked: readonly PlanningSlotRect[],
  pad = 4
): boolean {
  for (const b of blocked) {
    if (
      candidate.x < b.x + b.width + pad &&
      candidate.x + candidate.width + pad > b.x &&
      candidate.y < b.y + b.height + pad &&
      candidate.y + candidate.height + pad > b.y
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Generates lightweight, strictly non-data visual placeholder slots for the
 * preview stage only. Respects page bounds, reserved sections, and existing
 * member boxes. Never included in FamilyTreeData, tables, PDF, PNG, or Print.
 */
export function computeOptionalPlanningSlots(params: {
  settings: FamilyTreeDocumentSettings;
  actualMemberCount: number;
  startX: number;
  startY: number;
  availableWidth: number;
  maxBottomY?: number;
  pageNumber?: number;
  blockedRects?: readonly PlanningSlotRect[];
}): PlanningSlotPlaceholder[] {
  const {
    settings,
    actualMemberCount,
    startX,
    startY,
    availableWidth,
    maxBottomY = Number.POSITIVE_INFINITY,
    pageNumber = 1,
    blockedRects = [],
  } = params;
  const est = resolveEstimatedMemberCount(settings.planning);
  if (!est || est <= actualMemberCount) return [];

  const remaining = Math.min(
    MAX_RENDERED_PLANNING_SLOTS,
    est - actualMemberCount
  );
  const slotW = Math.min(78, Math.max(60, availableWidth));
  const slotH = 26;
  const gap = 8;
  const cols = Math.max(1, Math.floor((availableWidth + gap) / (slotW + gap)));
  const overrides = settings.planning?.slotOverrides;

  const slots: PlanningSlotPlaceholder[] = [];
  const placedRects: PlanningSlotRect[] = [...blockedRects];
  let row = 0;
  let col = 0;

  for (let i = 0; i < remaining; i++) {
    const slotId = `slot-${actualMemberCount + i + 1}`;
    const label = `Planned Slot ${actualMemberCount + i + 1}`;
    const ov = overrides?.[slotId];

    if (
      ov &&
      ov.pageNumber === pageNumber &&
      Number.isFinite(ov.xPt) &&
      Number.isFinite(ov.yPt)
    ) {
      const clampedX = Math.max(
        startX,
        Math.min(ov.xPt, startX + availableWidth - slotW)
      );
      const clampedY = Math.max(
        startY,
        Math.min(ov.yPt, maxBottomY - slotH)
      );
      const rect: PlanningSlotRect = {
        x: clampedX,
        y: clampedY,
        width: slotW,
        height: slotH,
      };
      if (!overlapsAnyRect(rect, placedRects, 1)) {
        placedRects.push(rect);
        slots.push({
          slotId,
          slotIndex: i + 1,
          pageNumber,
          label,
          ...rect,
        });
        continue;
      }
    }

    // Find next non-overlapping grid cell within [startY, maxBottomY]
    let placed = false;
    while (startY + row * (slotH + gap) + slotH <= maxBottomY) {
      const rect: PlanningSlotRect = {
        x: startX + col * (slotW + gap),
        y: startY + row * (slotH + gap),
        width: slotW,
        height: slotH,
      };
      col++;
      if (col >= cols) {
        col = 0;
        row++;
      }
      if (!overlapsAnyRect(rect, placedRects, 3)) {
        placedRects.push(rect);
        slots.push({
          slotId,
          slotIndex: i + 1,
          pageNumber,
          label,
          ...rect,
        });
        placed = true;
        break;
      }
    }
    if (!placed) {
      break;
    }
  }
  return slots;
}
