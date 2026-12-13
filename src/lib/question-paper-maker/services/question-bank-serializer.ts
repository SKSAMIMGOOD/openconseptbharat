/**
 * Question Paper Maker — .qbank Question Bank Serialization & Import Services
 *
 * Service-level foundation for Phase 11 Question Bank management.
 * Keeps imported question bank items strictly in memory.
 */

import {
  QBANK_FORMAT_ID,
  QBANK_SCHEMA_VERSION,
  type QuestionBankFileV1,
  type QuestionBankItemV1,
} from "../types/project-file.ts";

function validateQuestionBankPayload(raw: unknown): {
  isValid: boolean;
  data?: QuestionBankFileV1;
  errors: string[];
  warnings: string[];
} {
  const errors: string[] = [];
  const warnings: string[] = [];
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return { isValid: false, errors: ["Question bank payload must be a JSON object."], warnings };
  }
  const obj = raw as Record<string, unknown>;
  if (obj.format !== QBANK_FORMAT_ID) {
    errors.push(`Invalid format identifier. Expected "${QBANK_FORMAT_ID}".`);
  }
  if (obj.schemaVersion !== QBANK_SCHEMA_VERSION) {
    errors.push(`Unsupported schemaVersion "${String(obj.schemaVersion)}". Expected ${QBANK_SCHEMA_VERSION}.`);
  }
  if (!Array.isArray(obj.items)) {
    errors.push("Question bank items must be an array.");
  }
  if (errors.length > 0) {
    return { isValid: false, errors, warnings };
  }
  return { isValid: true, data: raw as QuestionBankFileV1, errors, warnings };
}

export function buildQuestionBankPayloadV1(params: {
  bankTitle: string;
  items: QuestionBankItemV1[];
}): QuestionBankFileV1 {
  return {
    format: QBANK_FORMAT_ID,
    schemaVersion: QBANK_SCHEMA_VERSION,
    packaging: "json",
    exportedAtIso: new Date().toISOString(),
    bankTitle: params.bankTitle.trim() || "Question Bank",
    items: JSON.parse(JSON.stringify(params.items)) as QuestionBankItemV1[],
    assets: {},
  };
}

export function serializeQuestionBankToBlob(params: {
  bankTitle: string;
  items: QuestionBankItemV1[];
}): Blob {
  const payload = buildQuestionBankPayloadV1(params);
  const bytes = new TextEncoder().encode(JSON.stringify(payload, null, 2));
  return new Blob([bytes], { type: "application/json" });
}

export function importQuestionBankFromBytes(bytes: Uint8Array): {
  isValid: boolean;
  bank?: QuestionBankFileV1;
  errors: string[];
  warnings: string[];
} {
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    const parsed = JSON.parse(text);
    const validation = validateQuestionBankPayload(parsed);
    if (!validation.isValid || !validation.data) {
      return {
        isValid: false,
        errors: validation.errors,
        warnings: validation.warnings,
      };
    }
    return {
      isValid: true,
      bank: validation.data,
      errors: [],
      warnings: validation.warnings,
    };
  } catch (err) {
    return {
      isValid: false,
      errors: [
        err instanceof Error ? err.message : "Invalid question bank file.",
      ],
      warnings: [],
    };
  }
}
