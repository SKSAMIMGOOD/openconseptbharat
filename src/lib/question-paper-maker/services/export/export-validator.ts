/**
 * Question Paper Maker — Pre-Export Validation
 *
 * Consumes Phase 05 (`PaperMarksResult`) and Phase 08 (`DocumentLayout`)
 * without duplicating calculation or pagination logic.
 */

import type { DocumentLayout } from "../../engines/layout/types.ts";
import type { PaperMarksResult } from "../../engines/marks/types.ts";
import type { QuestionPaperDocument } from "../../types/document.ts";
import type { ExportValidationSummary } from "./types.ts";

export function validateForExport(
  document: QuestionPaperDocument,
  paperMarks: PaperMarksResult,
  documentLayout: DocumentLayout,
  availableAssetIds?: ReadonlySet<string>
): ExportValidationSummary {
  const blockingErrors: ExportValidationSummary["blockingErrors"] = [];
  const nonBlockingWarnings: ExportValidationSummary["nonBlockingWarnings"] = [];

  if (paperMarks.totalPopulatedQuestions === 0) {
    blockingErrors.push({
      code: "INCOMPLETE_QUESTION",
      severity: "error",
      message: "Add at least one populated question before exporting.",
    });
  }

  for (const issue of paperMarks.issues) {
    if (issue.severity === "error") {
      blockingErrors.push(issue);
    } else {
      nonBlockingWarnings.push(issue);
    }
  }

  for (const warn of documentLayout.warnings) {
    if (warn.severity === "error") {
      blockingErrors.push(warn);
    } else {
      nonBlockingWarnings.push(warn);
    }
  }

  if (
    document.institution.logoAssetId &&
    availableAssetIds &&
    !availableAssetIds.has(document.institution.logoAssetId)
  ) {
    nonBlockingWarnings.push({
      code: "FONT_LOAD_FAILED",
      severity: "warning",
      message: "Institution logo asset is missing from session memory and will be omitted.",
    });
  }

  return {
    canExport: blockingErrors.length === 0,
    blockingErrors,
    nonBlockingWarnings,
  };
}
