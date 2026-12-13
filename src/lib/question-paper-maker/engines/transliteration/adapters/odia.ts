/**
 * Question Paper Maker — Odia Phonetic Adapter
 */

import type { TransliterationAdapter } from "../types.ts";
import {
  buildPhoneticCandidates,
  type BrahmicScriptConfig,
} from "./brahmic-phonetic.ts";

const ODIA_CONFIG: BrahmicScriptConfig = {
  halant: "୍",
  punctuation: {
    ".": "।",
  },
  vowels: [
    { roman: "ri", independent: "ଋ", matra: "ୃ" },
    { roman: "au", independent: "ଔ", matra: "ୌ" },
    { roman: "ai", independent: "ଐ", matra: "ୈ" },
    { roman: "ee", independent: "ଈ", matra: "ୀ" },
    { roman: "oo", independent: "ଊ", matra: "ୂ" },
    { roman: "aa", independent: "ଆ", matra: "ା" },
    { roman: "a", independent: "ଅ", matra: "" },
    { roman: "A", independent: "ଆ", matra: "ା" },
    { roman: "i", independent: "ଇ", matra: "ି" },
    { roman: "u", independent: "ଉ", matra: "ୁ" },
    { roman: "e", independent: "ଏ", matra: "େ" },
    { roman: "o", independent: "ଓ", matra: "ୋ" },
  ],
  consonants: [
    { roman: "ksh", glyph: "କ୍ଷ" },
    { roman: "chh", glyph: "ଛ" },
    { roman: "ng", glyph: "ଂ", isModifier: true },
    { roman: "kh", glyph: "ଖ" },
    { roman: "gh", glyph: "ଘ" },
    { roman: "ch", glyph: "ଚ" },
    { roman: "jh", glyph: "ଝ" },
    { roman: "Th", glyph: "ଠ" },
    { roman: "Dh", glyph: "ଢ" },
    { roman: "th", glyph: "ଥ" },
    { roman: "dh", glyph: "ଧ" },
    { roman: "ph", glyph: "ଫ" },
    { roman: "bh", glyph: "ଭ" },
    { roman: "sh", glyph: "ଶ" },
    { roman: "Sh", glyph: "ଷ" },
    { roman: "k", glyph: "କ" },
    { roman: "g", glyph: "ଗ" },
    { roman: "j", glyph: "ଜ" },
    { roman: "T", glyph: "ଟ" },
    { roman: "D", glyph: "ଡ" },
    { roman: "N", glyph: "ଣ" },
    { roman: "t", glyph: "ତ" },
    { roman: "d", glyph: "ଦ" },
    { roman: "n", glyph: "ନ" },
    { roman: "p", glyph: "ପ" },
    { roman: "f", glyph: "ଫ" },
    { roman: "b", glyph: "ବ" },
    { roman: "m", glyph: "ମ" },
    { roman: "y", glyph: "ଯ" },
    { roman: "r", glyph: "ର" },
    { roman: "l", glyph: "ଲ" },
    { roman: "L", glyph: "ଳ" },
    { roman: "s", glyph: "ସ" },
    { roman: "h", glyph: "ହ" },
  ],
  lexicon: {
    bharat: ["ଭାରତ"],
    pariksha: ["ପରୀକ୍ଷା"],
    prashna: ["ପ୍ରଶ୍ନ"],
    uttara: ["ଉତ୍ତର"],
    sathika: ["ସଠିକ୍"],
    satya: ["ସତ୍ୟ"],
    mithya: ["ମିଥ୍ୟା"],
    bibhaga: ["ବିଭାଗ"],
    shreni: ["ଶ୍ରେଣୀ"],
  },
};

export const odiaTransliterationAdapter: TransliterationAdapter = {
  languageId: "or",
  displayName: "Odia Phonetic",
  async initialize() {},
  async suggest(input: string) {
    return buildPhoneticCandidates(input, ODIA_CONFIG, 5);
  },
};
