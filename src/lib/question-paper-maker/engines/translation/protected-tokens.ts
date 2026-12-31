/**
 * Question Paper Maker — Smart Translation Token Protection & Fingerprinting
 *
 * Extracts and protects mathematical expressions, LaTeX, chemical formulas,
 * numerical values, units, URLs, and blank placeholders before translation,
 * and validates that they remain intact after translation.
 */

export interface ProtectedToken {
  index: number;
  placeholder: string;
  original: string;
}

export interface ProtectedTextPayload {
  maskedText: string;
  tokens: ProtectedToken[];
}

export interface RestoredTextResult {
  ok: boolean;
  text: string;
  reason?: string;
}

/**
 * Fast deterministic 32-bit FNV-1a fingerprint for source-change detection.
 */
export function computeSourceFingerprint(text: string): string {
  const normalized = text.trim();
  let hash = 0x811c9dc5;
  for (let i = 0; i < normalized.length; i++) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36);
}

/**
 * Detects pure numerical, symbolic, or formula-only text (e.g. "42", "3.14 cm", "H2O", "x + y = 5")
 * that should NOT be sent for translation or duplicated in bilingual options.
 */
export function isNonTranslatableSymbolicText(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;

  // Pure numbers, fractions, percentages, ratios, signs, decimals
  if (/^[+\-−±]?\d+(?:[.,:/]\d+)*(?:\s*%|\s*°[CF]?)?$/.test(trimmed)) {
    return true;
  }

  // Number + short SI/common unit only (e.g. "9.8 m/s²", "10 cm", "250 ml", "5 kg")
  if (
    /^[+\-−±]?\d+(?:[.,]\d+)?(?:\s*[×x*]\s*10\^?[+\-−]?\d+)?\s*(?:mm|cm|m|km|mg|g|kg|ml|l|s|ms|min|hr|h|Hz|kHz|MHz|N|J|W|V|A|Ω|Pa|kPa|mol|K|°C|°F|rad|deg|m\/s|m\/s²|m\/s\^2|cm²|cm³|m²|m³)$/i.test(
      trimmed
    )
  ) {
    return true;
  }

  // Pure LaTeX expression
  if (
    (/^\$\$[\s\S]+\$\$$/.test(trimmed) ||
      /^\$[^$]+\$$/.test(trimmed) ||
      /^\\\([\s\S]+\\\)$/.test(trimmed) ||
      /^\\\[[\s\S]+\\\]$/.test(trimmed))
  ) {
    return true;
  }

  // No letters at all (punctuation/numbers/math symbols only)
  if (!/[A-Za-z\u00C0-\u024F\u0600-\u06FF\u0900-\u0D7F]/.test(trimmed)) {
    return true;
  }

  return false;
}

const PROTECTED_PATTERNS: RegExp[] = [
  // Display & inline LaTeX
  /\$\$[\s\S]*?\$\$/g,
  /\$[^$\n]+?\$/g,
  /\\\([\s\S]*?\\\)/g,
  /\\\[[\s\S]*?\\\]/g,
  // URLs
  /https?:\/\/[^\s)]+/gi,
  // Blank placeholders: ___ or [___]
  /\[?_{2,}\]?/g,
  // Math function calls like HCF(306, 657), LCM(12, 18), sin(30°), f(x)
  /\b(?:HCF|LCM|GCD|sin|cos|tan|cot|sec|csc|log|ln|exp|sqrt|lim)\s*\([^)]+\)/gi,
  // Chemical formulas / reactions with subscripts/digits or arrows (e.g. H2O, CO2, H2SO4, Ca(OH)2)
  /\b(?:[A-Z][a-z]?\d*){2,}(?:\([A-Z][a-z]?\d*\)\d*)?\b/g,
  // Standalone numbers, decimals, percentages, ratios, scientific notation, and units
  /(?<![A-Za-z0-9_\u0900-\u0D7F])[+\-−±]?\d+(?:[.,:/]\d+)*(?:\s*[×x*]\s*10\^?[+\-−]?\d+)?(?:\s*%|\s*°[CF]?)?(?![A-Za-z0-9_\u0900-\u0D7F])/g,
];

interface SpanMatch {
  start: number;
  end: number;
  text: string;
}

/**
 * Masks protected tokens with `[[QPM0]]`, `[[QPM1]]`, ... before translation.
 */
export function protectTranslatableText(input: string): ProtectedTextPayload {
  if (!input) {
    return { maskedText: input, tokens: [] };
  }

  const spans: SpanMatch[] = [];
  for (const regex of PROTECTED_PATTERNS) {
    const re = new RegExp(regex.source, regex.flags);
    let match: RegExpExecArray | null;
    while ((match = re.exec(input)) !== null) {
      if (match[0].length === 0) {
        re.lastIndex += 1;
        continue;
      }
      spans.push({
        start: match.index,
        end: match.index + match[0].length,
        text: match[0],
      });
    }
  }

  if (spans.length === 0) {
    return { maskedText: input, tokens: [] };
  }

  // Sort by start ascending, then longer match first, and merge/drop overlaps
  spans.sort((a, b) => a.start - b.start || b.end - a.end);
  const nonOverlapping: SpanMatch[] = [];
  let lastEnd = -1;
  for (const span of spans) {
    if (span.start >= lastEnd) {
      nonOverlapping.push(span);
      lastEnd = span.end;
    }
  }

  const tokens: ProtectedToken[] = [];
  let maskedText = "";
  let cursor = 0;

  nonOverlapping.forEach((span, idx) => {
    const placeholder = `[[QPM${idx}]]`;
    maskedText += input.slice(cursor, span.start) + placeholder;
    tokens.push({
      index: idx,
      placeholder,
      original: span.text,
    });
    cursor = span.end;
  });
  maskedText += input.slice(cursor);

  return { maskedText, tokens };
}

/**
 * Restores protected tokens and validates that none were dropped or corrupted.
 */
export function restoreAndValidateProtectedText(
  translatedMasked: string,
  tokens: readonly ProtectedToken[]
): RestoredTextResult {
  if (tokens.length === 0) {
    return { ok: true, text: translatedMasked };
  }

  let output = translatedMasked;
  for (const token of tokens) {
    const pattern = new RegExp(
      `\\[\\[\\s*QPM\\s*${token.index}\\s*\\]\\]`,
      "gi"
    );
    const matches = output.match(pattern);
    if (!matches || matches.length === 0) {
      return {
        ok: false,
        text: "",
        reason: `Protected token "${token.original}" was missing or altered in translation.`,
      };
    }
    output = output.replace(pattern, token.original);
  }

  // Ensure no stray unreplaced QPM placeholders remain
  if (/\[\[\s*QPM\s*\d+\s*\]\]/i.test(output)) {
    return {
      ok: false,
      text: "",
      reason: "Translation contained unexpected placeholder tokens.",
    };
  }

  return { ok: true, text: output };
}
