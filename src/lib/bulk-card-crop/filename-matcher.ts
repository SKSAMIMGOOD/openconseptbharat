/**
 * Bulk Card Crop — Lightweight Filename Detection Utility
 *
 * Strictly uses deterministic filename keyword matching only.
 * Zero AI, zero OCR, zero visual document-type recognition.
 *
 * Rules:
 * - aadhaar -> Aadhaar Card
 * - pan + uti / utiitsl -> UTIITSL PAN Card
 * - pan + nsdl / protean -> NSDL PAN Card
 * - voter / epic -> Voter Card
 * - ration -> Ration Card
 * - Ambiguous or unmatched filenames -> null ("Select Card Type")
 */

import type {
  BulkCardTypeId,
  FilenameMatchResult,
} from "../../types/bulk-card-crop.ts";

const AADHAAR_KEYWORDS = new Set([
  "aadhaar",
  "aadhar",
  "eaadhaar",
  "eaadhar",
  "aadhaarcard",
  "aadharcard",
]);

const PAN_KEYWORDS = new Set([
  "pan",
  "epan",
  "pancard",
  "epancard",
]);

const PAN_UTI_KEYWORDS = new Set([
  "uti",
  "utiitsl",
]);

const PAN_NSDL_KEYWORDS = new Set([
  "nsdl",
  "protean",
]);

const VOTER_KEYWORDS = new Set([
  "voter",
  "votercard",
  "epic",
  "eepic",
  "epiccard",
]);

const RATION_KEYWORDS = new Set([
  "ration",
  "rationcard",
  "eration",
  "erationcard",
]);

/**
 * Normalizes a filename (ignoring its extension) into lowercase alphanumeric tokens.
 * Splits across separators, camelCase transitions, and letter-digit boundaries
 * without matching substrings embedded inside unrelated words (e.g., "company", "japan").
 */
export function tokenizeFilename(fileName: string): string[] {
  if (!fileName || typeof fileName !== "string") {
    return [];
  }

  const baseName = fileName.trim().replace(/\.[^/.]+$/, "");
  if (!baseName) {
    return [];
  }

  const normalized = baseName
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([a-zA-Z])([0-9])/g, "$1 $2")
    .replace(/([0-9])([a-zA-Z])/g, "$1 $2")
    .toLowerCase();

  return normalized.split(/[^a-z0-9]+/).filter(Boolean);
}

/**
 * Matches a filename to a supported Bulk Card Crop document type.
 * Returns null if the filename is ambiguous or does not match any supported document type.
 */
export function matchFilenameToCardType(fileName: string): FilenameMatchResult {
  const tokens = tokenizeFilename(fileName);
  if (tokens.length === 0) {
    return {
      suggestedType: null,
      confidence: "none",
      matchedKeywords: [],
      reason: "Filename could not be analyzed.",
    };
  }

  const aadhaarHits = tokens.filter((t) => AADHAAR_KEYWORDS.has(t));
  const panHits = tokens.filter((t) => PAN_KEYWORDS.has(t));
  const utiHits = tokens.filter((t) => PAN_UTI_KEYWORDS.has(t));
  const nsdlHits = tokens.filter((t) => PAN_NSDL_KEYWORDS.has(t));
  const voterHits = tokens.filter((t) => VOTER_KEYWORDS.has(t));
  const rationHits = tokens.filter((t) => RATION_KEYWORDS.has(t));

  const candidates = new Set<BulkCardTypeId>();
  const matchedKeywords: string[] = [];
  let hasAmbiguousPan = false;

  if (aadhaarHits.length > 0) {
    candidates.add("aadhaar");
    matchedKeywords.push(...aadhaarHits);
  }

  if (panHits.length > 0) {
    const hasUti = utiHits.length > 0;
    const hasNsdl = nsdlHits.length > 0;

    if (hasUti && hasNsdl) {
      hasAmbiguousPan = true;
      matchedKeywords.push(...panHits, ...utiHits, ...nsdlHits);
    } else if (hasUti) {
      candidates.add("pan-utiitsl");
      matchedKeywords.push(...panHits, ...utiHits);
    } else if (hasNsdl) {
      candidates.add("pan-nsdl");
      matchedKeywords.push(...panHits, ...nsdlHits);
    } else {
      // PAN without NSDL/Protean or UTI/UTIITSL qualifier is ambiguous
      hasAmbiguousPan = true;
      matchedKeywords.push(...panHits);
    }
  }

  if (voterHits.length > 0) {
    candidates.add("voter-id");
    matchedKeywords.push(...voterHits);
  }

  if (rationHits.length > 0) {
    candidates.add("ration-card");
    matchedKeywords.push(...rationHits);
  }

  const uniqueKeywords = Array.from(new Set(matchedKeywords));

  if (hasAmbiguousPan) {
    return {
      suggestedType: null,
      confidence: "ambiguous",
      matchedKeywords: uniqueKeywords,
      reason:
        "Filename mentions PAN without a clear NSDL/Protean or UTI/UTIITSL format. Please select the PAN Card type manually.",
    };
  }

  if (candidates.size > 1) {
    return {
      suggestedType: null,
      confidence: "ambiguous",
      matchedKeywords: uniqueKeywords,
      reason: `Filename matched multiple card types (${uniqueKeywords.join(", ")}). Please select manually.`,
    };
  }

  if (candidates.size === 1) {
    const [suggestedType] = Array.from(candidates);
    return {
      suggestedType,
      confidence: "matched",
      matchedKeywords: uniqueKeywords,
      reason: `Matched filename keyword${uniqueKeywords.length > 1 ? "s" : ""}: ${uniqueKeywords.join(", ")}.`,
    };
  }

  return {
    suggestedType: null,
    confidence: "none",
    matchedKeywords: [],
    reason: "No card type keyword found in filename.",
  };
}
