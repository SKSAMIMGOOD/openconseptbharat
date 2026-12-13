/**
 * Question Paper Maker — Versioned Project File (.qpaper) Format & Validator
 *
 * Defines the `.qpaper` format contract and untrusted-data structural validator.
 * Actual file import/export UI and ZIP packaging execution are deferred to later phases.
 */

import type { QuestionPaperDocument } from "../types/document.ts";
import {
  QPAPER_FORMAT_ID,
  QPAPER_SCHEMA_VERSION,
  type FormatValidationResult,
  type ProjectPackagingMode,
  type QuestionPaperProjectFileV1,
} from "../types/project-file.ts";

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Recommends JSON for text-only papers and ZIP packaging (via `src/lib/utils/zip.ts`)
 * for image-heavy projects containing embedded assets.
 */
export function selectRecommendedPackagingMode(
  document: QuestionPaperDocument
): ProjectPackagingMode {
  const hasAssets = Object.keys(document.assets).length > 0;
  return hasAssets ? "zip-bundle" : "json";
}

/**
 * Validates an untrusted parsed payload against QuestionPaperProjectFileV1.
 * Never executes code or trusts unvalidated prototype properties.
 */
export function validateProjectFilePayload(
  raw: unknown
): FormatValidationResult<QuestionPaperProjectFileV1> {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!isPlainObject(raw)) {
    return {
      isValid: false,
      errors: ["Project payload must be a JSON object."],
      warnings,
    };
  }

  if (raw.format !== QPAPER_FORMAT_ID) {
    errors.push(`Invalid format identifier. Expected "${QPAPER_FORMAT_ID}".`);
  }

  if (raw.schemaVersion !== QPAPER_SCHEMA_VERSION) {
    errors.push(
      `Unsupported schemaVersion "${String(raw.schemaVersion)}". Expected ${QPAPER_SCHEMA_VERSION}.`
    );
  }

  if (raw.packaging !== "json" && raw.packaging !== "zip-bundle") {
    errors.push(`Invalid packaging mode "${String(raw.packaging)}".`);
  }

  if (!isPlainObject(raw.document)) {
    errors.push("Missing or invalid document object.");
  } else {
    const doc = raw.document;
    if (typeof doc.id !== "string" || doc.id.trim().length === 0) {
      errors.push("Document is missing a valid string ID.");
    }
    if (!isPlainObject(doc.institution)) {
      errors.push("Document is missing institution metadata.");
    }
    if (!isPlainObject(doc.exam)) {
      errors.push("Document is missing exam metadata.");
    }
    if (!Array.isArray(doc.sections)) {
      errors.push("Document sections must be an array.");
    }
    if (!isPlainObject(doc.languageConfig)) {
      errors.push("Document is missing languageConfig.");
    }
    if (!isPlainObject(doc.pageLayout)) {
      errors.push("Document is missing pageLayout.");
    }
    if (!isPlainObject(doc.typography)) {
      errors.push("Document is missing typography.");
    }
    if (!isPlainObject(doc.template)) {
      errors.push("Document is missing template configuration.");
    }
    if (!Array.isArray(doc.studentFields)) {
      warnings.push("Document studentFields missing; defaults may be applied on import.");
    }
    if (!isPlainObject(doc.assets)) {
      warnings.push("Document assets map missing; assuming empty assets.");
    }
  }

  if (errors.length > 0) {
    return { isValid: false, errors, warnings };
  }

  return {
    isValid: true,
    data: raw as unknown as QuestionPaperProjectFileV1,
    errors,
    warnings,
  };
}
