/**
 * Question Paper Maker — Centralized Section, Question, MCQ & Match Numbering
 *
 * Pure formatting helpers; generated numbers are display-only and never
 * stored as permanent document IDs.
 */

import type {
  LanguageId,
  McqOptionNumberingStyle,
  NumeralMode,
  QuestionNumberingStyle,
  SectionNumberingStyle,
} from "../types/language.ts";
import { formatLocalizedNumber } from "./numerals.ts";
import { getPaperLabels } from "./paper-labels.ts";

const BENGALI_ALPHA = ["ক", "খ", "গ", "ঘ", "ঙ", "চ", "ছ", "জ", "ঝ", "ঞ"];
const HINDI_ALPHA = ["क", "ख", "ग", "घ", "ङ", "च", "छ", "ज", "झ", "ञ"];
const ODIA_ALPHA = ["କ", "ଖ", "ଗ", "ଘ", "ଙ", "ଚ", "ଛ", "ଜ", "ଝ", "ଞ"];
const URDU_ALPHA = ["ا", "ب", "ج", "د", "ہ", "و", "ز", "ح", "ط", "ی"];
const TAMIL_ALPHA = ["அ", "ஆ", "இ", "ஈ", "உ", "ஊ", "எ", "ஏ", "ஐ", "ஒ"];
const TELUGU_ALPHA = ["అ", "ఆ", "ఇ", "ఈ", "ఉ", "ఊ", "ఎ", "ఏ", "ఐ", "ఒ"];
const GUJARATI_ALPHA = ["ક", "ખ", "ગ", "ઘ", "ઙ", "ચ", "છ", "જ", "ઝ", "ઞ"];
const KANNADA_ALPHA = ["ಅ", "ಆ", "ಇ", "ಈ", "ಉ", "ಊ", "ಎ", "ಏ", "ಐ", "ಒ"];
const MALAYALAM_ALPHA = ["അ", "ആ", "ഇ", "ഈ", "ഉ", "ഊ", "എ", "ഏ", "ഐ", "ഒ"];
const GURMUKHI_ALPHA = ["ੳ", "ਅ", "ੲ", "ਸ", "ਹ", "ਕ", "ਖ", "ਗ", "ਘ", "ਙ"];

export function toRomanNumeral(num: number, lowercase: boolean = false): string {
  if (!Number.isInteger(num) || num <= 0) return String(num);
  const table: ReadonlyArray<[number, string]> = [
    [1000, "M"],
    [900, "CM"],
    [500, "D"],
    [400, "CD"],
    [100, "C"],
    [90, "XC"],
    [50, "L"],
    [40, "XL"],
    [10, "X"],
    [9, "IX"],
    [5, "V"],
    [4, "IV"],
    [1, "I"],
  ];
  let rem = num;
  let out = "";
  for (const [val, sym] of table) {
    while (rem >= val) {
      out += sym;
      rem -= val;
    }
  }
  return lowercase ? out.toLowerCase() : out;
}

export function toExcelAlpha(indexZeroBased: number, uppercase: boolean): string {
  let n = indexZeroBased;
  let result = "";
  do {
    result = String.fromCharCode((uppercase ? 65 : 97) + (n % 26)) + result;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return result;
}

function getRegionalAlphaLabel(
  indexZeroBased: number,
  languageId: LanguageId,
  numeralMode: NumeralMode = "auto"
): string {
  const list =
    languageId === "bn" || languageId === "as"
      ? BENGALI_ALPHA
      : languageId === "hi" ||
        languageId === "mr" ||
        languageId === "sa" ||
        languageId === "ne"
      ? HINDI_ALPHA
      : languageId === "or"
      ? ODIA_ALPHA
      : languageId === "ur"
      ? URDU_ALPHA
      : languageId === "ta"
      ? TAMIL_ALPHA
      : languageId === "te"
      ? TELUGU_ALPHA
      : languageId === "gu"
      ? GUJARATI_ALPHA
      : languageId === "kn"
      ? KANNADA_ALPHA
      : languageId === "ml"
      ? MALAYALAM_ALPHA
      : languageId === "pa"
      ? GURMUKHI_ALPHA
      : null;

  if (list && indexZeroBased < list.length) {
    return list[indexZeroBased];
  }
  return formatLocalizedNumber(indexZeroBased + 1, languageId, numeralMode);
}

export function formatSectionLabel(params: {
  indexZeroBased: number;
  style?: SectionNumberingStyle;
  languageId: LanguageId;
  numeralMode?: NumeralMode;
}): string {
  const { indexZeroBased, style = "alpha-upper", languageId, numeralMode = "auto" } = params;
  const labels = getPaperLabels(languageId);
  const oneBased = indexZeroBased + 1;

  let token = "";
  switch (style) {
    case "numeric":
      token = formatLocalizedNumber(oneBased, languageId, numeralMode);
      break;
    case "roman-upper":
      token = toRomanNumeral(oneBased, false);
      break;
    case "roman-lower":
      token = toRomanNumeral(oneBased, true);
      break;
    case "alpha-lower":
      token = toExcelAlpha(indexZeroBased, false);
      break;
    case "localized":
      token = getRegionalAlphaLabel(indexZeroBased, languageId, numeralMode);
      break;
    case "alpha-upper":
    default:
      token = toExcelAlpha(indexZeroBased, true);
      break;
  }

  return `${labels.section} ${token}`;
}

export function formatQuestionNumber(params: {
  oneBasedNumber: number;
  style?: QuestionNumberingStyle;
  languageId: LanguageId;
  numeralMode?: NumeralMode;
}): string {
  const { oneBasedNumber, style = "auto", languageId, numeralMode = "auto" } = params;
  if (style === "roman-upper") {
    return toRomanNumeral(oneBasedNumber, false);
  }
  if (style === "english") {
    return String(oneBasedNumber);
  }
  if (style === "native") {
    return formatLocalizedNumber(oneBasedNumber, languageId, "native");
  }
  return formatLocalizedNumber(oneBasedNumber, languageId, numeralMode);
}

export function formatMcqOptionLabel(params: {
  indexZeroBased: number;
  style?: McqOptionNumberingStyle;
  languageId: LanguageId;
  numeralMode?: NumeralMode;
}): string {
  const { indexZeroBased, style = "alpha-lower", languageId, numeralMode = "auto" } = params;
  switch (style) {
    case "alpha-upper":
      return toExcelAlpha(indexZeroBased, true);
    case "numeric":
      return formatLocalizedNumber(indexZeroBased + 1, languageId, numeralMode);
    case "localized":
      return getRegionalAlphaLabel(indexZeroBased, languageId, numeralMode);
    case "alpha-lower":
    default:
      return toExcelAlpha(indexZeroBased, false);
  }
}
