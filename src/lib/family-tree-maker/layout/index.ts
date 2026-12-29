/**
 * Free Family Tree Maker — Layout Engine Entry Point
 *
 * Pure, deterministic layout computation independent of React rendering.
 * Delegates to `runAdaptiveLayoutOptimizer` so Smart Auto, Flexible Branches,
 * and Traditional modes share one unified pipeline.
 */

import type { FamilyTreeDocumentSettings } from "../types/document.ts";
import type { FamilyTreeData } from "../types/family.ts";
import { applyManualOverridesToLayout } from "./manual-overrides.ts";
import {
  runAdaptiveLayoutOptimizer,
  type ComputeLayoutOptions,
} from "./optimizer.ts";
import type { FamilyTreeLayoutResult } from "./types.ts";

export * from "./types.ts";
export * from "./generation-resolver.ts";
export * from "./branch-grouping.ts";
export * from "./node-measurement.ts";
export * from "./tree-layout.ts";
export * from "./flexible-layout.ts";
export * from "./edge-router.ts";
export * from "./connector-geometry.ts";
export * from "./page-fit.ts";
export * from "./pagination.ts";
export * from "./optimizer.ts";
export * from "./manual-overrides.ts";

export function computeFamilyTreeLayout(
  tree: FamilyTreeData,
  settings: FamilyTreeDocumentSettings,
  options?: ComputeLayoutOptions
): FamilyTreeLayoutResult {
  const base = runAdaptiveLayoutOptimizer(tree, settings, options);
  return applyManualOverridesToLayout(
    tree,
    settings,
    base,
    options?.measureWidth
  );
}
