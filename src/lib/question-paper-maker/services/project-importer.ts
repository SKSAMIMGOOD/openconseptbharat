/**
 * Question Paper Maker — Untrusted .qpaper Project Importer & Security Validator
 *
 * Validates file size, magic bytes (JSON vs ZIP), schema version, nesting depth,
 * prototype-pollution safety, duplicate IDs, question records, and embedded image
 * magic bytes before reconstructing an editable in-memory document.
 */

import { createTrackedObjectURL } from "../../utils/memory.ts";
import type { QuestionPaperDocument } from "../types/document.ts";
import {
  extractDocumentFromProjectFile,
  QPAPER_FORMAT_ID,
  QPAPER_SCHEMA_VERSION,
} from "../types/project-file.ts";
import type { SessionAssetReference } from "../types/state.ts";
import { validateProjectFilePayload } from "./project-format.ts";
import { mimeTypeToExtension } from "./project-serializer.ts";
import {
  isZipMagicBytes,
  MAX_ZIP_TOTAL_BYTES,
  readStoreZipArchive,
} from "./zip-reader.ts";

const MAX_SECTIONS = 200;
const MAX_QUESTIONS = 2000;
const MAX_JSON_DEPTH = 32;

export interface ProjectImportResult {
  isValid: boolean;
  document?: QuestionPaperDocument;
  restoredAssets?: SessionAssetReference[];
  errors: string[];
  warnings: string[];
}

function sanitizeParsedJson(value: unknown, depth: number = 0): unknown {
  if (depth > MAX_JSON_DEPTH) {
    throw new Error("Project JSON exceeds maximum allowed nesting depth.");
  }
  if (value === null || typeof value !== "object") {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeParsedJson(item, depth + 1));
  }
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (k === "__proto__" || k === "constructor" || k === "prototype") {
      continue;
    }
    clean[k] = sanitizeParsedJson(v, depth + 1);
  }
  return clean;
}

function isValidImageBytes(bytes: Uint8Array, mimeType: string): boolean {
  if (mimeType === "image/png") {
    return (
      bytes.length >= 4 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47
    );
  }
  if (mimeType === "image/jpeg") {
    return (
      bytes.length >= 3 &&
      bytes[0] === 0xff &&
      bytes[1] === 0xd8 &&
      bytes[2] === 0xff
    );
  }
  if (mimeType === "image/webp") {
    return (
      bytes.length >= 4 &&
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46
    );
  }
  if (mimeType === "image/svg+xml") {
    const text = new TextDecoder("utf-8", { fatal: false }).decode(bytes);
    const lower = text.toLowerCase();
    return lower.includes("<svg") && !lower.includes("<script");
  }
  return false;
}

function validateDocumentIntegrity(doc: QuestionPaperDocument): string[] {
  const errors: string[] = [];

  if (doc.sections.length > MAX_SECTIONS) {
    errors.push(`Too many sections (max ${MAX_SECTIONS}).`);
  }

  const sectionIds = new Set<string>();
  const questionIds = new Set<string>();
  let totalQuestions = 0;

  for (const sec of doc.sections) {
    if (!sec || typeof sec.id !== "string" || !sec.id) {
      errors.push("A section is missing a valid ID.");
      continue;
    }
    if (sectionIds.has(sec.id)) {
      errors.push(`Duplicate section ID "${sec.id}".`);
    }
    sectionIds.add(sec.id);

    if (!Array.isArray(sec.questions)) {
      errors.push(`Section "${sec.id}" has invalid questions array.`);
      continue;
    }

    for (const q of sec.questions) {
      totalQuestions += 1;
      if (totalQuestions > MAX_QUESTIONS) {
        errors.push(`Too many questions (max ${MAX_QUESTIONS}).`);
        return errors;
      }
      if (!q || typeof q.id !== "string" || !q.id) {
        errors.push("A question is missing a valid ID.");
        continue;
      }
      if (questionIds.has(q.id)) {
        errors.push(`Duplicate question ID "${q.id}".`);
      }
      questionIds.add(q.id);
    }
  }

  return errors;
}

export async function importProjectFromBytes(
  bytes: Uint8Array
): Promise<ProjectImportResult> {
  if (bytes.length === 0) {
    return { isValid: false, errors: ["File is empty."], warnings: [] };
  }
  if (bytes.length > MAX_ZIP_TOTAL_BYTES) {
    return {
      isValid: false,
      errors: ["Project file exceeds maximum size limit (50 MB)."],
      warnings: [],
    };
  }

  const decoder = new TextDecoder("utf-8", { fatal: true });

  try {
    if (isZipMagicBytes(bytes)) {
      const entries = readStoreZipArchive(bytes);
      const manifestRaw = entries.get("manifest.json");
      const docRaw = entries.get("document.json");
      if (!manifestRaw || !docRaw) {
        return {
          isValid: false,
          errors: ["Project archive is missing manifest.json or document.json."],
          warnings: [],
        };
      }

      const manifest = sanitizeParsedJson(
        JSON.parse(decoder.decode(manifestRaw))
      ) as Record<string, unknown>;
      const parsedDoc = sanitizeParsedJson(
        JSON.parse(decoder.decode(docRaw))
      );

      if (
        typeof manifest.schemaVersion === "number" &&
        manifest.schemaVersion > QPAPER_SCHEMA_VERSION
      ) {
        return {
          isValid: false,
          errors: [
            `Project schema version ${manifest.schemaVersion} is newer than supported version ${QPAPER_SCHEMA_VERSION}.`,
          ],
          warnings: [],
        };
      }

      const combined = {
        ...manifest,
        document: parsedDoc,
      };
      const validation = validateProjectFilePayload(combined);
      if (!validation.isValid || !validation.data) {
        return {
          isValid: false,
          errors: validation.errors,
          warnings: validation.warnings,
        };
      }

      const doc = extractDocumentFromProjectFile(validation.data);
      const integrityErrors = validateDocumentIntegrity(doc);
      if (integrityErrors.length > 0) {
        return {
          isValid: false,
          errors: integrityErrors,
          warnings: validation.warnings,
        };
      }

      const restoredAssets: SessionAssetReference[] = [];
      for (const [assetId, meta] of Object.entries(doc.assets)) {
        const ext = mimeTypeToExtension(meta.mimeType);
        const assetBytes = entries.get(`assets/${assetId}.${ext}`);
        if (!assetBytes) {
          validation.warnings.push(
            `Embedded asset "${meta.fileName}" was not found in archive.`
          );
          continue;
        }
        if (!isValidImageBytes(assetBytes, meta.mimeType)) {
          return {
            isValid: false,
            errors: [
              `Embedded asset "${meta.fileName}" failed image signature validation.`,
            ],
            warnings: validation.warnings,
          };
        }
        const blob = new Blob([assetBytes.buffer as ArrayBuffer], {
          type: meta.mimeType,
        });
        restoredAssets.push({
          id: assetId,
          objectUrl: createTrackedObjectURL(blob),
          blob,
          mimeType: meta.mimeType,
          sizeBytes: blob.size,
        });
      }

      return {
        isValid: true,
        document: doc,
        restoredAssets,
        errors: [],
        warnings: validation.warnings,
      };
    }

    // Plain JSON project file
    const parsed = sanitizeParsedJson(
      JSON.parse(decoder.decode(bytes))
    ) as Record<string, unknown>;

    if (
      parsed.format === QPAPER_FORMAT_ID &&
      typeof parsed.schemaVersion === "number" &&
      parsed.schemaVersion > QPAPER_SCHEMA_VERSION
    ) {
      return {
        isValid: false,
        errors: [
          `Project schema version ${parsed.schemaVersion} is newer than supported version ${QPAPER_SCHEMA_VERSION}.`,
        ],
        warnings: [],
      };
    }

    const validation = validateProjectFilePayload(parsed);
    if (!validation.isValid || !validation.data) {
      return {
        isValid: false,
        errors: validation.errors,
        warnings: validation.warnings,
      };
    }

    const doc = extractDocumentFromProjectFile(validation.data);
    const integrityErrors = validateDocumentIntegrity(doc);
    if (integrityErrors.length > 0) {
      return {
        isValid: false,
        errors: integrityErrors,
        warnings: validation.warnings,
      };
    }

    return {
      isValid: true,
      document: doc,
      restoredAssets: [],
      errors: [],
      warnings: validation.warnings,
    };
  } catch (err) {
    return {
      isValid: false,
      errors: [
        err instanceof Error
          ? err.message
          : "Failed to parse or validate project file.",
      ],
      warnings: [],
    };
  }
}

export async function importProjectFromFile(
  file: File
): Promise<ProjectImportResult> {
  const buffer = await file.arrayBuffer();
  return importProjectFromBytes(new Uint8Array(buffer));
}
