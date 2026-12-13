/**
 * Question Paper Maker — Regional Numeral Formatting, Input Normalization & Unicode Segmentation
 *
 * Canonical marks, counts, and page numbers always remain numeric internally.
 * Localized numerals are display values only.
 */

import type {
  LanguageId,
  NumeralMode,
  NumberingSystemId,
} from "../types/language.ts";
import { getPaperLabels } from "./paper-labels.ts";

const DIGIT_MAPS: Partial<Record<NumberingSystemId, readonly string[]>> = {
  latn: ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"],
  beng: ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"],
  deva: ["०", "१", "२", "३", "४", "५", "६", "७", "८", "९"],
  orya: ["୦", "୧", "୨", "୩", "୪", "୫", "୬", "୭", "୮", "୯"],
  arabext: ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"],
  arab: ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"],
  tamldec: ["௦", "௧", "௨", "௩", "௪", "௫", "௬", "௭", "௮", "௯"],
  telu: ["౦", "౧", "౨", "౩", "౪", "౫", "౬", "౭", "౮", "౯"],
  gujr: ["૦", "૧", "૨", "૩", "૪", "૫", "૬", "૭", "૮", "૯"],
  knda: ["೦", "೧", "೨", "೩", "೪", "೫", "೬", "೭", "೮", "೯"],
  mlym: ["൦", "൧", "൨", "൩", "൪", "൫", "൬", "൭", "൮", "൯"],
  guru: ["੦", "੧", "੨", "੩", "੪", "੫", "੬", "੭", "੮", "੯"],
};

const REVERSE_DIGIT_MAP: Record<string, string> = (() => {
  const map: Record<string, string> = {};
  Object.values(DIGIT_MAPS).forEach((digits) => {
    if (!digits) return;
    digits.forEach((char, idx) => {
      map[char] = String(idx);
    });
  });
  return map;
})();

export function resolveNumberingSystem(
  languageId: LanguageId,
  numeralMode: NumeralMode = "auto"
): NumberingSystemId {
  if (numeralMode === "english") return "latn";
  switch (languageId) {
    case "bn":
    case "as":
      return "beng";
    case "hi":
    case "mr":
    case "sa":
    case "ne":
      return "deva";
    case "or":
      return "orya";
    case "ur":
      return "arabext";
    case "ta":
      return "tamldec";
    case "te":
      return "telu";
    case "gu":
      return "gujr";
    case "kn":
      return "knda";
    case "ml":
      return "mlym";
    case "pa":
      return "guru";
    default:
      return "latn";
  }
}

export function formatLocalizedDigitsString(
  raw: string,
  languageId: LanguageId,
  numeralMode: NumeralMode = "auto"
): string {
  const system = resolveNumberingSystem(languageId, numeralMode);
  const digits = DIGIT_MAPS[system];
  if (!digits || system === "latn") return raw;

  return raw.replace(/[0-9]/g, (d) => digits[Number(d)] ?? d);
}

export function formatLocalizedNumber(
  value: number,
  languageId: LanguageId,
  numeralMode: NumeralMode = "auto"
): string {
  if (!Number.isFinite(value)) return "";
  const canonical = Number(value.toFixed(2)).toString();
  return formatLocalizedDigitsString(canonical, languageId, numeralMode);
}

export function formatLocalizedDuration(
  totalMinutes: number | null,
  languageId: LanguageId,
  numeralMode: NumeralMode = "auto"
): string {
  if (
    totalMinutes === null ||
    !Number.isFinite(totalMinutes) ||
    totalMinutes <= 0
  ) {
    return "";
  }

  const normalized = Math.round(totalMinutes);
  const hours = Math.floor(normalized / 60);
  const minutes = normalized % 60;
  const labels = getPaperLabels(languageId);

  const parts: string[] = [];
  if (hours > 0) {
    parts.push(
      `${formatLocalizedNumber(hours, languageId, numeralMode)} ${
        hours === 1 ? labels.hourSingular : labels.hourPlural
      }`
    );
  }
  if (minutes > 0) {
    parts.push(
      `${formatLocalizedNumber(minutes, languageId, numeralMode)} ${
        minutes === 1 ? labels.minuteSingular : labels.minutePlural
      }`
    );
  }
  return parts.join(" ");
}

export interface ParsedRegionalNumberResult {
  isValid: boolean;
  value: number | null;
  error?: string;
}

/**
 * Normalizes supported regional digits (Bengali, Devanagari, Assamese, Odia, Urdu/Arabic)
 * into canonical numeric values without treating localized zero as missing.
 */
export function parseRegionalNumber(
  rawInput: string,
  options?: { allowDecimal?: boolean; min?: number }
): ParsedRegionalNumberResult {
  const trimmed = rawInput.trim();
  if (trimmed.length === 0) {
    return { isValid: true, value: null };
  }

  // Convert regional digits to ASCII 0-9; reject ambiguous grouping commas
  let normalized = "";
  for (const ch of trimmed) {
    if (ch in REVERSE_DIGIT_MAP) {
      normalized += REVERSE_DIGIT_MAP[ch];
    } else if (
      (ch >= "0" && ch <= "9") ||
      ch === "." ||
      ch === "-" ||
      ch === "+"
    ) {
      normalized += ch;
    } else {
      return { isValid: false, value: null, error: "Invalid numeric characters." };
    }
  }

  const allowDecimal = options?.allowDecimal ?? true;
  const pattern = allowDecimal ? /^\d+(\.\d{1,2})?$/ : /^\d+$/;
  if (!pattern.test(normalized)) {
    return {
      isValid: false,
      value: null,
      error: allowDecimal
        ? "Enter a valid non-negative number (up to 2 decimals)."
        : "Enter a valid whole number.",
    };
  }

  const parsed = Number(normalized);
  if (!Number.isFinite(parsed) || Number.isNaN(parsed)) {
    return { isValid: false, value: null, error: "Invalid number." };
  }

  const min = options?.min ?? 0;
  if (parsed < min) {
    return {
      isValid: false,
      value: null,
      error: `Value must be at least ${min}.`,
    };
  }

  return { isValid: true, value: parsed };
}

/**
 * Unicode-aware grapheme segmentation helper (avoids splitting Indic conjuncts
 * or combining marks into UTF-16 code units).
 */
export function segmentUnicodeGraphemes(text: string): string[] {
  if (
    typeof Intl !== "undefined" &&
    typeof (Intl as unknown as { Segmenter?: unknown }).Segmenter === "function"
  ) {
    const SegmenterCtor = (
      Intl as unknown as {
        Segmenter: new (
          locale?: string,
          opts?: { granularity: "grapheme" }
        ) => { segment: (input: string) => Iterable<{ segment: string }> };
      }
    ).Segmenter;
    const segmenter = new SegmenterCtor(undefined, { granularity: "grapheme" });
    return Array.from(segmenter.segment(text), (s) => s.segment);
  }
  return Array.from(text);
}
