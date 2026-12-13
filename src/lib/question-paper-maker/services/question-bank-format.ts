/**
 * Question Paper Maker — Versioned Question Bank (.qbank) Format & Validator
 *
 * Defines the `.qbank` format contract and untrusted-data structural validator.
 * Actual file import/export execution is deferred to later phases.
 */

import {
  QBANK_FORMAT_ID,
  QBANK_SCHEMA_VERSION,
  type FormatValidationResult,
  type QuestionBankFileV1,
} from "../types/project-file.ts";

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Validates an untrusted parsed payload against QuestionBankFileV1.
 */
export function validateQuestionBankPayload(
  raw: unknown
): FormatValidationResult<QuestionBankFileV1> {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!isPlainObject(raw)) {
    return {
      isValid: false,
      errors: ["Question bank payload must be a JSON object."],
      warnings,
    };
  }

  if (raw.format !== QBANK_FORMAT_ID) {
    errors.push(`Invalid format identifier. Expected "${QBANK_FORMAT_ID}".`);
  }

  if (raw.schemaVersion !== QBANK_SCHEMA_VERSION) {
    errors.push(
      `Unsupported schemaVersion "${String(raw.schemaVersion)}". Expected ${QBANK_SCHEMA_VERSION}.`
    );
  }

  if (typeof raw.bankTitle !== "string") {
    errors.push("Missing or invalid bankTitle.");
  }

  if (!Array.isArray(raw.items)) {
    errors.push("Question bank items must be an array.");
  } else {
    raw.items.forEach((item, index) => {
      if (!isPlainObject(item)) {
        errors.push(`Question bank item at index ${index} must be an object.`);
        return;
      }
      if (typeof item.id !== "string" || item.id.trim().length === 0) {
        errors.push(`Question bank item at index ${index} is missing a valid id.`);
      }
      if (typeof item.questionType !== "string") {
        errors.push(`Question bank item at index ${index} is missing questionType.`);
      }
      if (!isPlainObject(item.question)) {
        errors.push(`Question bank item at index ${index} is missing question payload.`);
      }
    });
  }

  if (!isPlainObject(raw.assets)) {
    warnings.push("Question bank assets map missing; assuming empty assets.");
  }

  if (errors.length > 0) {
    return { isValid: false, errors, warnings };
  }

  return {
    isValid: true,
    data: raw as unknown as QuestionBankFileV1,
    errors,
    warnings,
  };
}
