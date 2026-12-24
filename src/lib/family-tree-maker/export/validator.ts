/**
 * Free Family Tree Maker — Pre-Export Validation
 *
 * Validates family data, composed document geometry, and pagination
 * before starting PDF, PNG, or Print output.
 */

import type { ComposedDocument } from "../templates/types.ts";
import type { FamilyTreeDocumentSettings } from "../types/document.ts";
import type { FamilyTreeData } from "../types/family.ts";
import { validateFamilyTreeData } from "../validation/graph-validator.ts";
import type { ExportValidationResult } from "./types.ts";

function rectsOverlap(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number },
  tolerance = 0.5
): boolean {
  return (
    a.x + tolerance < b.x + b.width &&
    a.x + a.width - tolerance > b.x &&
    a.y + tolerance < b.y + b.height &&
    a.y + a.height - tolerance > b.y
  );
}

export function validateForFamilyTreeExport(
  tree: FamilyTreeData,
  settings: FamilyTreeDocumentSettings,
  composedDoc: ComposedDocument
): ExportValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (tree.members.length === 0) {
    errors.push("Add at least one family member before exporting.");
    return { canExport: false, errors, warnings };
  }

  const graphValidation = validateFamilyTreeData(tree);
  if (!graphValidation.isValid) {
    for (const err of graphValidation.errors) {
      errors.push(err.message);
    }
  }

  if (composedDoc.pages.length === 0) {
    errors.push("Document has no printable pages.");
  }

  const pageMap = new Map(
    composedDoc.pages.map((p) => [p.pageNumber, p])
  );

  // Check layout nodes: coordinates, dimensions, and page boundaries
  for (const node of composedDoc.layout.nodes) {
    if (
      !Number.isFinite(node.x) ||
      !Number.isFinite(node.y) ||
      !Number.isFinite(node.width) ||
      !Number.isFinite(node.height) ||
      node.width <= 0 ||
      node.height <= 0
    ) {
      errors.push(
        `Invalid layout coordinates or dimensions detected for "${node.fullName}".`
      );
      break;
    }

    const page = pageMap.get(node.pageNumber);
    if (!page) {
      errors.push(
        `Member "${node.fullName}" is assigned to missing page ${node.pageNumber}.`
      );
      continue;
    }

    if (
      node.x < 0 ||
      node.y < 0 ||
      node.x + node.width > page.widthPt + 1 ||
      node.y + node.height > page.heightPt + 1
    ) {
      warnings.push(
        `Member "${node.fullName}" extends near or beyond page ${node.pageNumber} boundaries.`
      );
    }
  }

  // Check overlapping member boxes per page & overlapping text objects
  for (const page of composedDoc.pages) {
    for (let i = 0; i < page.chartNodes.length; i++) {
      for (let j = i + 1; j < page.chartNodes.length; j++) {
        const a = page.chartNodes[i];
        const b = page.chartNodes[j];
        if (rectsOverlap(a, b, 1)) {
          warnings.push(
            `Member boxes "${a.fullName}" and "${b.fullName}" overlap on page ${page.pageNumber}.`
          );
        }
      }
    }

    for (const tObj of page.textObjects ?? []) {
      if (
        !Number.isFinite(tObj.x) ||
        !Number.isFinite(tObj.y) ||
        !Number.isFinite(tObj.width) ||
        !Number.isFinite(tObj.height) ||
        tObj.width <= 0 ||
        tObj.height <= 0
      ) {
        errors.push("An independent text object has invalid coordinates or dimensions.");
        continue;
      }

      if (
        tObj.x < 0 ||
        tObj.y < 0 ||
        tObj.x + tObj.width > page.widthPt + 1 ||
        tObj.y + tObj.height > page.heightPt + 1
      ) {
        warnings.push(
          `Text object "${tObj.lines[0] || tObj.id}" extends beyond page ${page.pageNumber} boundaries.`
        );
      }

      const overlapsSection =
        (page.heading && rectsOverlap(tObj, page.heading, 1)) ||
        (page.address && rectsOverlap(tObj, page.address, 1)) ||
        (page.memberTable && rectsOverlap(tObj, page.memberTable, 1)) ||
        (page.declaration && rectsOverlap(tObj, page.declaration, 1)) ||
        (page.signature && rectsOverlap(tObj, page.signature, 1));
      if (overlapsSection) {
        warnings.push(
          `Text object "${tObj.lines[0] || tObj.id}" overlaps a formal document section on page ${page.pageNumber}.`
        );
      }
    }
  }

  // Check for independent text objects assigned to non-existent pages
  for (const rawObj of settings.independentTextObjects ?? []) {
    if (
      !Number.isInteger(rawObj.pageNumber) ||
      rawObj.pageNumber < 1 ||
      rawObj.pageNumber > composedDoc.pages.length
    ) {
      warnings.push(
        `Text object "${rawObj.text.slice(0, 24) || rawObj.id}" is assigned to page ${rawObj.pageNumber}, which does not exist in this ${composedDoc.pages.length}-page document.`
      );
    }
  }

  // Verify every explicit relationship between placed members has a connector edge
  const placedMemberIds = new Set(composedDoc.layout.nodes.map((n) => n.memberId));
  const edgePairs = new Set(
    composedDoc.layout.edges.flatMap((e) => [
      `${e.fromMemberId}->${e.toMemberId}`,
      `${e.toMemberId}->${e.fromMemberId}`,
    ])
  );
  for (const rel of tree.relationships) {
    if (rel.kind === "parent-child") {
      if (
        placedMemberIds.has(rel.parentId) &&
        placedMemberIds.has(rel.childId) &&
        !edgePairs.has(`${rel.parentId}->${rel.childId}`)
      ) {
        warnings.push("One or more parent-child connectors could not be routed.");
        break;
      }
    } else if (rel.kind === "spouse") {
      if (
        placedMemberIds.has(rel.memberAId) &&
        placedMemberIds.has(rel.memberBId) &&
        !edgePairs.has(`${rel.memberAId}->${rel.memberBId}`)
      ) {
        warnings.push("One or more spouse connectors could not be routed.");
        break;
      }
    }
  }

  for (const w of composedDoc.warnings) {
    warnings.push(w.message);
  }

  return {
    canExport: errors.length === 0,
    errors,
    warnings,
  };
}
