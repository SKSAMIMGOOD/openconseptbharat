/**
 * Question Paper Maker — .qpaper Project Serializer
 *
 * Serializes authoritative `QuestionPaperDocument` to JSON (text-only) or
 * a self-contained ZIP bundle (`manifest.json`, `document.json`, `assets/*`)
 * when embedded assets (logos/images) are present.
 * Never includes Undo/Redo history, UI state, or derived layouts/marks.
 */

import { createZipArchive, type ZipEntry } from "../../utils/zip.ts";
import type { QuestionPaperDocument } from "../types/document.ts";
import {
  QPAPER_FORMAT_ID,
  QPAPER_SCHEMA_VERSION,
  type QuestionPaperProjectFileV1,
} from "../types/project-file.ts";
import type { SessionAssetReference } from "../types/state.ts";
import { selectRecommendedPackagingMode } from "./project-format.ts";

export function mimeTypeToExtension(mimeType: string): string {
  switch (mimeType) {
    case "image/png":
      return "png";
    case "image/jpeg":
      return "jpg";
    case "image/webp":
      return "webp";
    case "image/svg+xml":
      return "svg";
    default:
      return "bin";
  }
}

export function buildProjectPayloadV1(
  document: QuestionPaperDocument
): QuestionPaperProjectFileV1 {
  const packaging = selectRecommendedPackagingMode(document);
  const clonedDoc = JSON.parse(
    JSON.stringify(document)
  ) as QuestionPaperDocument;

  return {
    format: QPAPER_FORMAT_ID,
    schemaVersion: QPAPER_SCHEMA_VERSION,
    packaging,
    exportedAtIso: new Date().toISOString(),
    document: {
      id: clonedDoc.id,
      institution: clonedDoc.institution,
      exam: clonedDoc.exam,
      sections: clonedDoc.sections,
      languageConfig: clonedDoc.languageConfig,
      pageLayout: clonedDoc.pageLayout,
      typography: clonedDoc.typography,
      template: clonedDoc.template,
      studentFields: clonedDoc.studentFields,
      ...(clonedDoc.studentFieldsLayout !== undefined
        ? { studentFieldsLayout: clonedDoc.studentFieldsLayout }
        : {}),
      assets: clonedDoc.assets,
      ...(clonedDoc.workspaceMode !== undefined
        ? { workspaceMode: clonedDoc.workspaceMode }
        : {}),
      ...(clonedDoc.manualPageObjects !== undefined
        ? { manualPageObjects: clonedDoc.manualPageObjects }
        : {}),
    },
    answerKeyIncluded: clonedDoc.sections.some((s) =>
      s.questions.some((q) => q.answerKey !== null)
    ),
  };
}

export async function serializeProjectToBlob(
  document: QuestionPaperDocument,
  sessionAssets: ReadonlyMap<string, SessionAssetReference>
): Promise<Blob> {
  const payload = buildProjectPayloadV1(document);
  const encoder = new TextEncoder();

  if (payload.packaging === "json") {
    const jsonBytes = encoder.encode(JSON.stringify(payload, null, 2));
    return new Blob([jsonBytes], { type: "application/json" });
  }

  // Image-heavy project: ZIP bundle with manifest.json + document.json + assets/*
  const entries: ZipEntry[] = [
    {
      name: "manifest.json",
      data: encoder.encode(
        JSON.stringify(
          {
            format: payload.format,
            schemaVersion: payload.schemaVersion,
            packaging: "zip-bundle",
            exportedAtIso: payload.exportedAtIso,
            answerKeyIncluded: payload.answerKeyIncluded,
          },
          null,
          2
        )
      ),
    },
    {
      name: "document.json",
      data: encoder.encode(JSON.stringify(payload.document, null, 2)),
    },
  ];

  for (const [assetId, meta] of Object.entries(payload.document.assets)) {
    const ref = sessionAssets.get(assetId);
    if (!ref) continue;
    const ext = mimeTypeToExtension(meta.mimeType);
    const bytes = new Uint8Array(await ref.blob.arrayBuffer());
    entries.push({
      name: `assets/${assetId}.${ext}`,
      data: bytes,
    });
  }

  return createZipArchive(entries);
}
