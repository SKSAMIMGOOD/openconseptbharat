/**
 * Question Paper Maker — Urdu Basic Phonetic Adapter
 *
 * Uses a compact educational lexicon + best-effort Roman-to-Urdu character
 * mapping. Because Urdu omits many short vowels in standard orthography,
 * native RTL keyboard input remains available alongside phonetic suggestions.
 */

import type {
  TransliterationAdapter,
  TransliterationCandidate,
} from "../types.ts";

const URDU_LEXICON: Record<string, readonly string[]> = {
  sawal: ["سوال"],
  sawalat: ["سوالات"],
  jawab: ["جواب"],
  jawabat: ["جوابات"],
  imtehan: ["امتحان"],
  imtihan: ["امتحان"],
  bharat: ["بھارت"],
  hindustan: ["ہندوستان"],
  science: ["سائنس"],
  hisab: ["حساب"],
  riazi: ["ریاضی"],
  tarikh: ["تاریخ"],
  jغرافیہ: ["جغرافیہ"],
  sahih: ["صحیح"],
  galat: ["غلط"],
  ghalat: ["غلط"],
  waqt: ["وقت"],
  number: ["نمبر"],
  hissa: ["حصہ"],
  jamaat: ["جماعت"],
  mazmoon: ["مضمون"],
  pani: ["پانی"],
  quwat: ["قوت"],
};

const URDU_RULES: ReadonlyArray<[string, string]> = [
  ["kh", "خ"],
  ["gh", "غ"],
  ["sh", "ش"],
  ["ch", "چ"],
  ["th", "تھ"],
  ["ph", "پھ"],
  ["bh", "بھ"],
  ["aa", "آ"],
  ["ee", "ی"],
  ["oo", "و"],
  ["a", "ا"],
  ["b", "ب"],
  ["p", "پ"],
  ["t", "ت"],
  ["j", "ج"],
  ["d", "د"],
  ["r", "ر"],
  ["z", "ز"],
  ["s", "س"],
  ["f", "ف"],
  ["q", "ق"],
  ["k", "ک"],
  ["g", "گ"],
  ["l", "ل"],
  ["m", "م"],
  ["n", "ن"],
  ["w", "و"],
  ["v", "و"],
  ["h", "ہ"],
  ["y", "ی"],
  ["i", "ی"],
  ["u", "و"],
  ["o", "و"],
  ["e", "ے"],
];

function parseBasicUrduPhonetic(input: string): string {
  let idx = 0;
  let out = "";
  const lower = input.toLowerCase();
  while (idx < lower.length) {
    const slice = lower.slice(idx);
    const match = URDU_RULES.find(([roman]) => slice.startsWith(roman));
    if (match) {
      out += match[1];
      idx += match[0].length;
    } else {
      out += input[idx];
      idx += 1;
    }
  }
  return out;
}

export const urduTransliterationAdapter: TransliterationAdapter = {
  languageId: "ur",
  displayName: "Urdu Phonetic (Basic)",
  async initialize() {},
  async suggest(input: string): Promise<TransliterationCandidate[]> {
    const trimmed = input.trim();
    if (!trimmed) return [];
    const seen = new Set<string>();
    const out: TransliterationCandidate[] = [];

    const dict = URDU_LEXICON[trimmed.toLowerCase()];
    if (dict) {
      for (const word of dict) {
        if (!seen.has(word)) {
          seen.add(word);
          out.push({ text: word, source: "dictionary" });
        }
      }
    }

    const parsed = parseBasicUrduPhonetic(trimmed);
    if (parsed && !seen.has(parsed)) {
      seen.add(parsed);
      out.push({ text: parsed, source: "phonetic" });
    }

    if (!seen.has(trimmed)) {
      out.push({ text: trimmed, source: "original" });
    }

    return out.slice(0, 6);
  },
};
