/**
 * Question Paper Maker — Assamese Phonetic Adapter
 *
 * Explicitly maps Assamese-specific characters ৰ (r) and ৱ (w/v) and
 * provides Assamese examination vocabulary distinct from Bengali.
 */

import type { TransliterationAdapter } from "../types.ts";
import {
  buildPhoneticCandidates,
  type BrahmicScriptConfig,
} from "./brahmic-phonetic.ts";

const ASSAMESE_CONFIG: BrahmicScriptConfig = {
  halant: "্",
  punctuation: {
    ".": "।",
  },
  vowels: [
    { roman: "ri", independent: "ঋ", matra: "ৃ" },
    { roman: "ou", independent: "ঔ", matra: "ৌ" },
    { roman: "oi", independent: "ঐ", matra: "ৈ" },
    { roman: "ee", independent: "ঈ", matra: "ী" },
    { roman: "oo", independent: "ঊ", matra: "ূ" },
    { roman: "aa", independent: "আ", matra: "া" },
    { roman: "a", independent: "আ", matra: "া" },
    { roman: "i", independent: "ই", matra: "ি" },
    { roman: "u", independent: "উ", matra: "ু" },
    { roman: "e", independent: "এ", matra: "ে" },
    { roman: "o", independent: "অ", matra: "" },
    { roman: "O", independent: "ও", matra: "ো" },
  ],
  consonants: [
    { roman: "ksh", glyph: "ক্ষ" },
    { roman: "chh", glyph: "ছ" },
    { roman: "ng", glyph: "ং", isModifier: true },
    { roman: "kh", glyph: "খ" },
    { roman: "gh", glyph: "ঘ" },
    { roman: "ch", glyph: "চ" },
    { roman: "jh", glyph: "ঝ" },
    { roman: "Th", glyph: "ঠ" },
    { roman: "Dh", glyph: "ঢ" },
    { roman: "th", glyph: "থ" },
    { roman: "dh", glyph: "ধ" },
    { roman: "ph", glyph: "ফ" },
    { roman: "bh", glyph: "ভ" },
    { roman: "sh", glyph: "শ" },
    { roman: "Sh", glyph: "ষ" },
    { roman: "k", glyph: "ক" },
    { roman: "g", glyph: "গ" },
    { roman: "j", glyph: "জ" },
    { roman: "T", glyph: "ট" },
    { roman: "D", glyph: "ড" },
    { roman: "N", glyph: "ণ" },
    { roman: "t", glyph: "ত" },
    { roman: "d", glyph: "দ" },
    { roman: "n", glyph: "ন" },
    { roman: "p", glyph: "প" },
    { roman: "f", glyph: "ফ" },
    { roman: "b", glyph: "ব" },
    { roman: "v", glyph: "ৱ" },
    { roman: "w", glyph: "ৱ" },
    { roman: "m", glyph: "ম" },
    { roman: "r", glyph: "ৰ" },
    { roman: "l", glyph: "ল" },
    { roman: "s", glyph: "স" },
    { roman: "h", glyph: "হ" },
    { roman: "y", glyph: "য়" },
  ],
  lexicon: {
    asom: ["অসম"],
    bharat: ["ভাৰত"],
    porikkha: ["পৰীক্ষা"],
    proshno: ["প্ৰশ্ন"],
    uttor: ["উত্তৰ"],
    sothik: ["সঠিক"],
    nirbachon: ["নিৰ্বাচন"],
    likha: ["লিখা"],
    sotto: ["সত্য"],
    osotto: ["অসত্য"],
    nombor: ["নম্বৰ"],
    shreni: ["শ্ৰেণী"],
  },
};

export const assameseTransliterationAdapter: TransliterationAdapter = {
  languageId: "as",
  displayName: "Assamese Phonetic (ৰ/ৱ)",
  async initialize() {},
  async suggest(input: string) {
    return buildPhoneticCandidates(input, ASSAMESE_CONFIG, 5);
  },
};
