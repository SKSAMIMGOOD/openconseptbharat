/**
 * Question Paper Maker — Client-Side Bilingual Translation Types
 *
 * Defines provider contracts, availability states, progress reporting,
 * and batch translation options for zero-upload local translation.
 */

import type { FieldTranslationStatus, LanguageId } from "../../types/language.ts";

export type TranslationAvailability =
  | "available"
  | "downloadable"
  | "downloading"
  | "unsupported";

export type TranslationProviderId =
  | "browser-translator-api"
  | "custom-provider"
  | "none";

export interface TranslationAvailabilityResult {
  availability: TranslationAvailability;
  providerId: TranslationProviderId;
  reason?: string;
}

export interface TranslationProgressInfo {
  providerId: TranslationProviderId;
  stage:
    | "idle"
    | "checking"
    | "downloading-model"
    | "translating"
    | "completed"
    | "cancelled"
    | "error";
  completedItems: number;
  totalItems: number;
  /** 0..1 when browser is downloading an on-device language model */
  modelDownloadProgress?: number;
  message: string;
}

export interface TranslateTextOptions {
  signal?: AbortSignal;
  onDownloadProgress?: (progress01: number) => void;
}

export interface TranslationProvider {
  readonly id: TranslationProviderId;
  readonly label: string;
  checkAvailability(
    sourceLanguage: LanguageId,
    targetLanguage: LanguageId
  ): Promise<TranslationAvailabilityResult>;
  translateText(
    text: string,
    sourceLanguage: LanguageId,
    targetLanguage: LanguageId,
    options?: TranslateTextOptions
  ): Promise<string>;
  dispose?(): void;
}

export type TranslationScopeMode = "all" | "missing-only";

export interface FieldTranslationUpdate {
  fieldKey: string;
  status: FieldTranslationStatus;
  secondaryText?: string;
  errorMessage?: string;
}

export interface BatchTranslationSummary {
  status: "completed" | "cancelled" | "unsupported" | "error";
  totalFields: number;
  translatedCount: number;
  skippedCount: number;
  failedCount: number;
  unsupportedReason?: string;
}
