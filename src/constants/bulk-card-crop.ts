/**
 * Bulk Card Crop — Configuration & Supported Document Type Registry
 *
 * Reuses Document Studio's authoritative validation limits, MIME types,
 * extensions, enhancement defaults, and DocumentTypeId / PanCardFormat definitions.
 */

import type {
  BulkA4PdfSettings,
  BulkCardTypeId,
  BulkCardTypeOption,
  BulkOutputDpi,
  BulkOutputImageFormat,
  BulkProcessingSettings,
} from "../types/bulk-card-crop.ts";
import {
  DEFAULT_BORDER_SETTINGS,
  DEFAULT_PRINT_STUDIO_STATE,
  MARGIN_PRESET_VALUES,
  areEnhancementSettingsEqual,
  createDefaultEnhancementSettings,
} from "../types/document-studio.ts";
import {
  ALLOWED_DOCUMENT_EXTENSIONS,
  ALLOWED_DOCUMENT_MIME_TYPES,
  MAX_DOCUMENT_FILE_SIZE_MB,
  CR80_STANDARD_SPEC,
} from "./document-studio.ts";

export {
  ALLOWED_DOCUMENT_EXTENSIONS,
  ALLOWED_DOCUMENT_MIME_TYPES,
  MAX_DOCUMENT_FILE_SIZE_MB,
  CR80_STANDARD_SPEC,
};

/**
 * Supported formats for the Bulk Card Crop upload UI accept attribute.
 * Validation itself delegates directly to Document Studio's validateDocumentFile().
 */
export const BULK_CARD_ACCEPTED_EXTENSIONS: ReadonlyArray<string> = [
  ".pdf",
  ".jpg",
  ".jpeg",
  ".png",
];

export const BULK_CARD_ACCEPTED_MIME_TYPES: ReadonlyArray<string> = [
  "application/pdf",
  "image/jpeg",
  "image/png",
];

export const BULK_CARD_ACCEPTED_INPUT_STRING = [
  ...BULK_CARD_ACCEPTED_EXTENSIONS,
  ...BULK_CARD_ACCEPTED_MIME_TYPES,
].join(",");

export const UNSELECTED_CARD_TYPE_LABEL = "Select Card Type";

/**
 * Phase 3 — Supported Output DPI & Image Format options.
 */
export const BULK_OUTPUT_DPI_OPTIONS: ReadonlyArray<{
  value: BulkOutputDpi;
  label: string;
  description: string;
}> = [
  {
    value: 300,
    label: "300 DPI",
    description: "Standard commercial print quality (1011 × 638 px CR80)",
  },
  {
    value: 600,
    label: "600 DPI",
    description: "High-definition crisp card print (2022 × 1276 px CR80)",
  },
  {
    value: 1200,
    label: "1200 DPI",
    description: "Ultra-high print metadata (when source resolution supports it)",
  },
];

export const BULK_OUTPUT_FORMAT_OPTIONS: ReadonlyArray<{
  value: BulkOutputImageFormat;
  label: string;
  extension: string;
}> = [
  { value: "image/png", label: "PNG (Lossless)", extension: "png" },
  { value: "image/jpeg", label: "JPEG (High Quality)", extension: "jpg" },
];

export const BULK_JPEG_EXPORT_QUALITY = 0.95;

/**
 * Creates default Bulk Card Crop processing settings reusing Document Studio's
 * existing calibrated enhancement defaults without mutating them.
 */
export function createDefaultBulkProcessingSettings(): BulkProcessingSettings {
  return {
    dpi: 300,
    outputFormat: "image/png",
    enhancementEnabled: true,
    enhancements: createDefaultEnhancementSettings(),
  };
}

export function cloneBulkProcessingSettings(
  settings: BulkProcessingSettings
): BulkProcessingSettings {
  return {
    dpi: settings.dpi,
    outputFormat: settings.outputFormat,
    enhancementEnabled: settings.enhancementEnabled,
    enhancements: { ...settings.enhancements },
  };
}

export function areBulkProcessingSettingsEqual(
  a?: BulkProcessingSettings | null,
  b?: BulkProcessingSettings | null
): boolean {
  if (!a || !b) return a === b;
  return (
    a.dpi === b.dpi &&
    a.outputFormat === b.outputFormat &&
    Boolean(a.enhancementEnabled) === Boolean(b.enhancementEnabled) &&
    areEnhancementSettingsEqual(a.enhancements, b.enhancements)
  );
}

/**
 * Ordered list of all supported Bulk Card Crop document types.
 * Retains the explicit NSDL vs UTIITSL PAN Card distinction.
 */
export const BULK_CARD_TYPE_OPTIONS: ReadonlyArray<BulkCardTypeOption> = [
  {
    id: "aadhaar",
    label: "Aadhaar Card",
    shortLabel: "Aadhaar",
    docTypeId: "aadhaar",
    description: "Standard UIDAI e-Aadhaar letter or scan (Front & Back CR80).",
    badge: "UIDAI / Aadhaar",
  },
  {
    id: "pan-utiitsl",
    label: "UTIITSL PAN Card",
    shortLabel: "UTIITSL PAN",
    docTypeId: "pan",
    panFormat: "utiitsl",
    description: "UTIITSL e-PAN A4 portrait PDF or scan (Front & Back CR80).",
    badge: "UTIITSL e-PAN",
  },
  {
    id: "pan-nsdl",
    label: "NSDL PAN Card",
    shortLabel: "NSDL PAN",
    docTypeId: "pan",
    panFormat: "nsdl",
    description: "NSDL / Protean e-PAN PDF or scan (Front & Back CR80).",
    badge: "NSDL / Protean",
  },
  {
    id: "voter-id",
    label: "Voter Card",
    shortLabel: "Voter Card",
    docTypeId: "voter-id",
    description: "Election Commission e-EPIC PDF or Voter ID scan (Front & Back CR80).",
    badge: "e-EPIC / Voter",
  },
  {
    id: "ration-card",
    label: "Ration Card",
    shortLabel: "Ration Card",
    docTypeId: "ration-card",
    description: "Digital e-Ration / NFSA slip or booklet scan (Front & Back CR80).",
    badge: "e-Ration",
  },
  {
    id: "custom",
    label: "Custom Document",
    shortLabel: "Custom",
    docTypeId: "custom",
    customSidesMode: "both",
    description: "Any other government ID, certificate, or custom card document.",
    badge: "Custom",
  },
];

export function getBulkCardTypeOption(
  id: BulkCardTypeId | null | undefined
): BulkCardTypeOption | null {
  if (!id) return null;
  return BULK_CARD_TYPE_OPTIONS.find((opt) => opt.id === id) ?? null;
}

export function isBulkCardTypeId(value: string): value is BulkCardTypeId {
  return BULK_CARD_TYPE_OPTIONS.some((opt) => opt.id === value);
}

export const DEFAULT_BULK_A4_SPACING_MM = 6;

export function createDefaultBulkA4PdfSettings(): BulkA4PdfSettings {
  return {
    paperSize: "a4",
    customPaper: {
      width: 210,
      height: 297,
      unit: "mm",
    },
    orientation: "portrait",
    sideMode: "front-and-back",
    arrangement: DEFAULT_PRINT_STUDIO_STATE.arrangement,
    marginPreset: "normal",
    margins: { ...MARGIN_PRESET_VALUES.normal },
    alignment: "center",
    customPosition: {
      xMm: 0,
      yMm: 0,
    },
    spacingMm: DEFAULT_BULK_A4_SPACING_MM,
    scaleMode: "actual",
    customScalePercentage: 100,
    preserveAspectRatio: true,
    border: { ...DEFAULT_BORDER_SETTINGS },
  };
}

export const createDefaultBulkCombinedPdfSettings = createDefaultBulkA4PdfSettings;
