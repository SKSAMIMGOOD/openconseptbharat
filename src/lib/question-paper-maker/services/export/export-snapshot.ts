/**
 * Question Paper Maker — Immutable Export Snapshot
 *
 * Captures a consistent revision of document, marks, layout, and Blob assets
 * so edits made while an export is running never mix pages from different revisions.
 */

import type { DocumentLayout } from "../../engines/layout/types.ts";
import type { PaperMarksResult } from "../../engines/marks/types.ts";
import type { QuestionPaperDocument } from "../../types/document.ts";
import type { SessionAssetReference } from "../../types/state.ts";
import type { ExportOptions, ImmutableExportSnapshot } from "./types.ts";

export function createImmutableExportSnapshot(params: {
  document: QuestionPaperDocument;
  paperMarks: PaperMarksResult;
  documentLayout: DocumentLayout;
  sessionAssets: ReadonlyMap<string, SessionAssetReference>;
  options: ExportOptions;
}): ImmutableExportSnapshot {
  const assetBlobs = new Map<string, Blob>();
  if (params.document.institution.logoAssetId) {
    const ref = params.sessionAssets.get(params.document.institution.logoAssetId);
    if (ref) {
      assetBlobs.set(ref.id, ref.blob);
    }
  }

  return {
    capturedAtIso: new Date().toISOString(),
    document: JSON.parse(JSON.stringify(params.document)) as QuestionPaperDocument,
    paperMarks: params.paperMarks,
    documentLayout: params.documentLayout,
    assetBlobs,
    options: { ...params.options },
  };
}
