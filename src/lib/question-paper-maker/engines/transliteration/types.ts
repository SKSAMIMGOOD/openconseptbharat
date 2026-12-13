/**
 * Question Paper Maker — Unified Transliteration Engine Types
 */

import type { LanguageId } from "../../types/language.ts";

export type TransliterationCandidateSource =
  | "phonetic"
  | "dictionary"
  | "original";

export interface TransliterationCandidate {
  readonly text: string;
  readonly source: TransliterationCandidateSource;
}

export interface TransliterationAdapter {
  readonly languageId: LanguageId;
  readonly displayName: string;
  initialize(): Promise<void>;
  suggest(input: string): Promise<TransliterationCandidate[]>;
}

export type TransliterationEngineStatus =
  | "idle"
  | "initializing"
  | "ready"
  | "error"
  | "unsupported";

export interface ActiveRomanToken {
  token: string;
  start: number;
  end: number;
}
