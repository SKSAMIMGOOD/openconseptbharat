/**
 * Question Paper Maker — General-Purpose Brahmic Phonetic Parser
 *
 * Implements a greedy longest-match Avro-style Roman-to-Brahmic phonetic
 * parser with consonant-cluster halant/hasanta joining, independent vs.
 * dependent vowel (matra) resolution, and multi-candidate ranking.
 */

import type { TransliterationCandidate } from "../types.ts";

export interface PhoneticVowelRule {
  readonly roman: string;
  readonly independent: string;
  /** Empty string "" represents the inherent vowel (no explicit matra) */
  readonly matra: string;
}

export interface PhoneticConsonantRule {
  readonly roman: string;
  readonly glyph: string;
  /** If true, this glyph is already a standalone modifier/conjunct (e.g. anusvara/chandrabindu) and should not take halant */
  readonly isModifier?: boolean;
}

export interface BrahmicScriptConfig {
  readonly halant: string;
  readonly vowels: readonly PhoneticVowelRule[];
  readonly consonants: readonly PhoneticConsonantRule[];
  readonly punctuation?: Record<string, string>;
  readonly lexicon?: Record<string, readonly string[]>;
}

/**
 * Parses an arbitrary Roman word into a Brahmic Unicode string using
 * longest-match greedy rules and automatic halant insertion for clusters.
 */
export function parseBrahmicPhonetic(
  input: string,
  config: BrahmicScriptConfig
): string {
  if (!input) return "";

  // Sort rules by descending Roman length for greedy longest-match
  const vowelRules = [...config.vowels].sort(
    (a, b) => b.roman.length - a.roman.length
  );
  const consonantRules = [...config.consonants].sort(
    (a, b) => b.roman.length - a.roman.length
  );

  let idx = 0;
  let output = "";
  let prevWasConsonant = false;

  while (idx < input.length) {
    const slice = input.slice(idx);

    if (config.punctuation && slice[0] in config.punctuation) {
      output += config.punctuation[slice[0]];
      idx += 1;
      prevWasConsonant = false;
      continue;
    }

    // Check consonant rules first (longer matches win over shorter vowel matches)
    const cMatch = consonantRules.find((r) => slice.startsWith(r.roman));
    const vMatch = vowelRules.find((r) => slice.startsWith(r.roman));

    if (cMatch && (!vMatch || cMatch.roman.length >= vMatch.roman.length)) {
      if (prevWasConsonant && !cMatch.isModifier) {
        output += config.halant;
      }
      output += cMatch.glyph;
      idx += cMatch.roman.length;
      prevWasConsonant = !cMatch.isModifier;
      continue;
    }

    if (vMatch) {
      if (prevWasConsonant) {
        output += vMatch.matra;
      } else {
        output += vMatch.independent;
      }
      idx += vMatch.roman.length;
      prevWasConsonant = false;
      continue;
    }

    // Preserve unknown characters (digits, apostrophes, etc.)
    output += input[idx];
    idx += 1;
    prevWasConsonant = false;
  }

  return output;
}

export function buildPhoneticCandidates(
  input: string,
  config: BrahmicScriptConfig,
  maxCandidates: number = 5
): TransliterationCandidate[] {
  const trimmed = input.trim();
  if (!trimmed) return [];

  const seen = new Set<string>();
  const results: TransliterationCandidate[] = [];

  const addCandidate = (
    text: string,
    source: TransliterationCandidate["source"]
  ) => {
    if (!text || seen.has(text)) return;
    seen.add(text);
    results.push({ text, source });
  };

  // 1. Dictionary lookup (case-insensitive) for high-accuracy common academic words
  const lower = trimmed.toLowerCase();
  const dictMatches = config.lexicon?.[trimmed] ?? config.lexicon?.[lower];
  if (dictMatches) {
    for (const word of dictMatches) {
      addCandidate(word, "dictionary");
    }
  }

  // 2. General rule-based phonetic parse (exact case + lowercase)
  const parsedExact = parseBrahmicPhonetic(trimmed, config);
  addCandidate(parsedExact, "phonetic");

  if (lower !== trimmed) {
    const parsedLower = parseBrahmicPhonetic(lower, config);
    addCandidate(parsedLower, "phonetic");
  }

  // 3. Always cap phonetic candidates and append original Roman option
  const capped = results.slice(0, maxCandidates);
  if (!seen.has(trimmed)) {
    capped.push({ text: trimmed, source: "original" });
  }
  return capped;
}
