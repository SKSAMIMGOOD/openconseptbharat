/**
 * Phase 08A — Centralized Document Configuration Registry
 * Single source of truth for document definitions, available sides, and upload constraints.
 */

import type {
  DocumentTypeDefinition,
  DocumentTypeId,
  PanCardFormat,
  DocumentSide,
  CustomSidesMode,
  DocumentReferenceMeasurement,
  NormalizedCardCoordinates,
} from "@/types/document-studio";

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

export const ALLOWED_DOCUMENT_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
];

export const ALLOWED_DOCUMENT_EXTENSIONS = [
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".pdf",
];

export const MAX_DOCUMENT_FILE_SIZE_MB = 30;

/**
 * Standard ISO/IEC 7810 ID-1 (CR80) Standard Output Specifications
 * Universal standard applied to all 4 identity documents (PAN, Aadhaar, Ration, Voter ID).
 */
export const CR80_STANDARD_SPEC = {
  widthMm: 85.6,
  heightMm: 53.98,
  aspectRatio: 85.6 / 53.98, // ~1.58577
  standardDpi: 300,
  targetWidthPx: 1011, // Math.round((85.60 / 25.4) * 300) = 1011
  targetHeightPx: 638, // Math.round((53.98 / 25.4) * 300) = 638
  cornerRadiusMm: 3.18,
  cornerRadiusPx: 38, // Math.round((3.18 / 25.4) * 300) = 38
  format: "ISO/IEC 7810 ID-1 (CR80)",
  orientation: "landscape" as const,
};

/**
 * Exact Measured Normalized Coordinates for PAN Card (A4 4959 x 7017 px at 600 DPI)
 * Reference document: 881133260233122_signed__1__unlocked.pdf (A4: 595 x 842 pt)
 * Reference measurements:
 * - Dashed cut box: X 544–4547, Y 5386–6691
 * - Vertical fold: X 2545.5 (normalized ~0.5133)
 * - Front blue card: X 571–2522, Y 5425–6652 (1951 x 1227 px, aspect ~1.58989 / 1.590)
 * - Back blue card:  X 2571–4522, Y 5425–6652 (1951 x 1227 px, aspect ~1.58989 / 1.590)
 * Fallback fractions:
 * - Front: X [0.1151, 0.5086], Y [0.7731, 0.9480]
 * - Back:  X [0.5185, 0.9119], Y [0.7731, 0.9480]
 */
export const PAN_CARD_MEASUREMENTS: DocumentReferenceMeasurement & {
  cutBox: NormalizedCardCoordinates & { fold: number };
} = {
  front: {
    xMin: 0.1151, // 571 / 4959
    xMax: 0.5086, // 2522 / 4959
    yMin: 0.7731, // 5425 / 7017
    yMax: 0.9480, // 6652 / 7017
  },
  back: {
    xMin: 0.5185, // 2571 / 4959
    xMax: 0.9119, // 4522 / 4959
    yMin: 0.7731, // 5425 / 7017
    yMax: 0.9480, // 6652 / 7017
  },
  approxWidthPx: 1951,
  approxHeightPx: 1227,
  aspectRatio: 1951 / 1227, // ~1.58989 (1.590)
  description: "PAN Card A4 reference layout with blue Front and Back panels inside dashed cut box",
  cutBox: {
    xMin: 544 / 4959, // ~0.1097
    xMax: 4547 / 4959, // ~0.9169
    yMin: 0.7676, // 5386 / 7017
    yMax: 0.9535, // 6691 / 7017
    fold: 0.5133, // 2545.5 / 4959
  },
};

/**
 * Standard Capture Area Specifications for PAN Card in Document Studio:
 * Exact A4 Reference Dimensions (600 DPI):
 * - Target blue panel width: 1951 px
 * - Target blue panel height: 1227 px
 * - Aspect ratio: 1951 / 1227 ~ 1.58989 (1.590)
 */
export const PAN_CARD_CAPTURE_SPEC = {
  widthPx: 1951,
  heightPx: 1227,
  baseWidthPx: 1951,
  baseHeightPx: 1227,
  aspectRatio: 1951 / 1227, // ~1.58989 (~1.590)
  scaleWidth: 1.0,
  scaleHeight: 1.0,
} as const;

/**
 * Exact Measured Normalized Coordinates for Aadhaar Card (US Letter 5100 x 6600 px at 600 DPI)
 * Reference measurements:
 * - Dashed cut line: Y ~ 4766–4770 (normalized ~0.7224)
 * - Vertical fold: X ~ 2551.5 (normalized ~0.5004)
 * - Front card: X 406–2511, Y 4771–6112 (norm: X 0.0796–0.4922, Y 0.7224–0.9261)
 * - Back card: X 2594–4698, Y 4771–6112 (norm: X 0.5086–0.9212, Y 0.7224–0.9261)
 */
export const AADHAAR_CARD_MEASUREMENTS: DocumentReferenceMeasurement = {
  front: {
    xMin: 0.0796, // 406 / 5100
    xMax: 0.4922, // 2510 / 5100
    yMin: 0.7224, // 4768 / 6600
    yMax: 0.9261, // 6112 / 6600
  },
  back: {
    xMin: 0.5086, // 2594 / 5100
    xMax: 0.9212, // 4698 / 5100
    yMin: 0.7224, // 4768 / 6600
    yMax: 0.9261, // 6112 / 6600
  },
  approxWidthPx: 2105,
  approxHeightPx: 1341,
  aspectRatio: 1011 / 638, // ISO CR80 aspect ratio ~1.5846
  description: "Aadhaar Card lower PVC card section with dashed cut line Y~0.7224 and solid card borders",
};

/**
 * Exact Measured Normalized Coordinates for Aadhaar Card on A4 (4961 x 7016 px at 600 DPI)
 * Reference measurements:
 * - Dashed cut line: Y ~ 4973–4977 (normalized ~0.7091)
 * - Vertical fold: X ~ 2482 (normalized ~0.5003)
 * - Front card capture: X 351–2427, Y 4994–6304 (2076 x 1310 px)
 * - Back card capture: X 2539–4615, Y 4994–6304 (2076 x 1310 px)
 */
export const AADHAAR_CARD_MEASUREMENTS_A4: DocumentReferenceMeasurement = {
  front: {
    xMin: 0.0707, // 351 / 4961
    xMax: 0.4892, // 2427 / 4961
    yMin: 0.7118, // 4994 / 7016
    yMax: 0.8985, // 6304 / 7016
  },
  back: {
    xMin: 0.5118, // 2539 / 4961
    xMax: 0.9303, // 4615 / 4961
    yMin: 0.7118, // 4994 / 7016
    yMax: 0.8985, // 6304 / 7016
  },
  approxWidthPx: 2076,
  approxHeightPx: 1310,
  aspectRatio: 1011 / 638, // ISO CR80 aspect ratio ~1.5846
  description: "Aadhaar Card lower PVC card section on A4 (4961 x 7016 px at 600 DPI)",
};

/**
 * Selects Aadhaar reference measurements based on document aspect ratio:
 * - A4 (W/H < 0.74): AADHAAR_CARD_MEASUREMENTS_A4
 * - US Letter (W/H >= 0.74): AADHAAR_CARD_MEASUREMENTS
 */
export function getAadhaarReferenceMeasurements(width: number, height: number): DocumentReferenceMeasurement {
  const isA4 = (width / height) < 0.74;
  return isA4 ? AADHAAR_CARD_MEASUREMENTS_A4 : AADHAAR_CARD_MEASUREMENTS;
}

/**
 * Standard Capture Area Specifications for Aadhaar Card in Document Studio:
 * - Target aspect ratio: ISO/IEC 7810 ID-1 CR80 standard (1011 / 638 ~ 1.5846)
 */
export const AADHAAR_CARD_CAPTURE_SPEC = {
  aspectRatio: 1011 / 638, // ~1.5846 (CR80 standard: 85.60 mm x 53.98 mm)
} as const;

/**
 * Exact Measured Normalized Coordinates for Ration Card (US Letter 2550 x 3300 px at 300 DPI)
 * Reference measurements:
 * - Dashed cut box: X 269–2280, Y 2570–3205
 * - Vertical fold: X ~ 1280 (normalized ~0.5020)
 * - Front card: X 317–1239, Y 2616–3168 (approx 923 x 553 px, aspect ~1.669)
 * - Back card: X 1317–2239, Y 2616–3168 (approx 923 x 553 px, aspect ~1.669)
 * - Bottom-left normalized coordinates (Y inverted):
 *   Front: X 0.1243–0.4859, Y 0.0400–0.2073
 *   Back:  X 0.5165–0.8780, Y 0.0400–0.2073
 */
export const RATION_CARD_MEASUREMENTS: DocumentReferenceMeasurement = {
  front: {
    xMin: 0.1243, // 317 / 2550
    xMax: 0.4859, // 1239 / 2550
    yMin: 0.7927, // 2616 / 3300
    yMax: 0.96, // 3168 / 3300
  },
  back: {
    xMin: 0.5165, // 1317 / 2550
    xMax: 0.878, // 2239 / 2550
    yMin: 0.7927, // 2616 / 3300
    yMax: 0.96, // 3168 / 3300
  },
  approxWidthPx: 923,
  approxHeightPx: 553,
  aspectRatio: 1.669,
  description: "Ration Card lower 35% cut box with dashed boundaries and central fold",
  cutBox: {
    xMin: 0.1055, // 269 / 2550
    xMax: 0.8941, // 2280 / 2550
    yMin: 0.7788, // 2570 / 3300
    yMax: 0.9712, // 3205 / 3300
  },
  bottomLeft: {
    front: {
      xMin: 0.1243,
      xMax: 0.4859,
      yMin: 0.04, // 1 - 0.9600
      yMax: 0.2073, // 1 - 0.7927
    },
    back: {
      xMin: 0.5165,
      xMax: 0.878,
      yMin: 0.04, // 1 - 0.9600
      yMax: 0.2073, // 1 - 0.7927
    },
  },
};

/**
 * Standard Capture Area Specifications for Ration Card in Document Studio:
 * - Base auto-detected core region: ~1640 × 1034 px (aspect ratio ~1.586)
 * - Expanded capturing area: 1925 × 1214 px (aspect ratio ~1.5857 ISO/IEC 7810 ID-1 CR80)
 * - Captures the full card including bottom-right QR code, central fold margin, top header & bottom notice
 */
export const RATION_CARD_CAPTURE_SPEC = {
  widthPx: 1925,
  heightPx: 1214,
  baseWidthPx: 1640,
  baseHeightPx: 1034,
  aspectRatio: 1925 / 1214, // ~1.58567 (CR80 standard: 85.60 mm x 53.98 mm)
  scaleWidth: 1925 / 1640, // ~1.17378
  scaleHeight: 1214 / 1034, // ~1.17408
} as const;

/**
 * Exact Measured Coordinates for Voter ID Card (e-EPIC Reference 2313 x 3274 px, A4-relative)
 * Reference measurements (outer black border boundaries):
 * - Top dashed guide: Y ~ 273 px (rows 272-274, normalized ~0.0834)
 * - Bottom dashed guide: Y ~ 1070 px (rows 1069-1071, normalized ~0.3268)
 * - Vertical dashed divider: X ~ 1175.5 px (normalized ~0.5082)
 * - Front outer box: X 124.5-1081.5 px, Y 367.5-970.5 px (957 x 603 px, aspect ~1.587)
 * - Back outer box: X 1269.5-2226.5 px, Y 367.5-970.5 px (957 x 603 px, aspect ~1.587)
 * Normalized outer box fractions:
 * - Front: X 0.053827-0.467575, Y 0.112252-0.296427
 * - Back: X 0.548854-0.962603, Y 0.112252-0.296427
 * Notice: Located at TOP of page! Final capture applies 0.2 mm inward inset.
 */
export const VOTER_ID_MEASUREMENTS: DocumentReferenceMeasurement = {
  front: {
    xMin: 0.053827, // 124.5 / 2313
    xMax: 0.467575, // 1081.5 / 2313
    yMin: 0.112252, // 367.5 / 3274
    yMax: 0.296427, // 970.5 / 3274
  },
  back: {
    xMin: 0.548854, // 1269.5 / 2313
    xMax: 0.962603, // 2226.5 / 2313
    yMin: 0.112252, // 367.5 / 3274
    yMax: 0.296427, // 970.5 / 3274
  },
  approxWidthPx: 957,
  approxHeightPx: 603,
  aspectRatio: 957 / 603,
  description: "Voter ID Card (e-EPIC) top-aligned outer boxes (norm X: 0.053827-0.467575 / 0.548854-0.962603, Y: 0.112252-0.296427)",
};

/**
 * Centralized Document Type Definitions.
 * All 4 primary documents (PAN, Aadhaar, Voter ID, Ration Card) configure
 * standardized ISO/IEC 7810 ID-1 CR80 dimensions (85.60 mm x 53.98 mm)
 * and provide document-specific auto-detection strategies.
 */
export const DOCUMENT_TYPES: DocumentTypeDefinition[] = [
  {
    id: "aadhaar",
    name: "Aadhaar Card",
    shortName: "Aadhaar",
    category: "Identity & Resident",
    description: "Standard UIDAI identity card featuring biometric photo and address with QR code.",
    supportedSides: ["front", "back"],
    defaultSides: ["front", "back"],
    allowsSideSelection: false,
    targetDimensions: {
      widthMm: CR80_STANDARD_SPEC.widthMm,
      heightMm: CR80_STANDARD_SPEC.heightMm,
      aspectRatio: CR80_STANDARD_SPEC.aspectRatio,
      standardDpi: CR80_STANDARD_SPEC.standardDpi,
      note: "Standard UIDAI wallet card format (ISO/IEC 7810 ID-1 CR80: 85.60 mm x 53.98 mm).",
    },
    frontNotes: "Contains resident name, DOB/Year, gender, photo, and 12-digit Aadhaar number.",
    backNotes: "Contains resident address, secure QR code, and UIDAI contact helpline.",
    badge: "UIDAI / Identity",
    iconName: "Fingerprint",
  },
  {
    id: "pan",
    name: "PAN Card",
    shortName: "PAN",
    category: "Tax & Financial",
    description: "Permanent Account Number card issued by the Indian Income Tax Department. Both front and back cards extracted from lower dashed cut box.",
    supportedSides: ["front", "back"],
    defaultSides: ["front", "back"],
    allowsSideSelection: false,
    targetDimensions: {
      widthMm: CR80_STANDARD_SPEC.widthMm,
      heightMm: CR80_STANDARD_SPEC.heightMm,
      aspectRatio: CR80_STANDARD_SPEC.aspectRatio,
      standardDpi: CR80_STANDARD_SPEC.standardDpi,
      note: "Standard financial card specification (ISO/IEC 7810 ID-1 CR80: 85.60 mm x 53.98 mm).",
    },
    frontNotes: "Front card containing PAN number, cardholder photo, name, father/parent name, and DOB.",
    backNotes: "Back card containing informational text, QR/barcode, and Income Tax Department helpline.",
    badge: "Income Tax Dept",
    iconName: "CreditCard",
  },
  {
    id: "voter-id",
    name: "Voter ID Card",
    shortName: "Voter ID",
    category: "Electoral Identity",
    description: "Electors Photo Identity Card (e-EPIC) vector PDF with top-aligned embedded card placements.",
    supportedSides: ["front", "back"],
    defaultSides: ["front", "back"],
    allowsSideSelection: false,
    targetDimensions: {
      widthMm: CR80_STANDARD_SPEC.widthMm,
      heightMm: CR80_STANDARD_SPEC.heightMm,
      aspectRatio: CR80_STANDARD_SPEC.aspectRatio,
      standardDpi: CR80_STANDARD_SPEC.standardDpi,
      note: "Modern PVC EPIC conforms to ISO/IEC 7810 ID-1 CR80: 85.60 mm x 53.98 mm.",
    },
    frontNotes: "Displays EPIC number, voter photograph, voter name, and father/husband name.",
    backNotes: "Displays residential address, assembly constituency, polling station, and electoral officer signature.",
    badge: "Election Commission",
    iconName: "Award",
  },
  {
    id: "ration-card",
    name: "Ration Card",
    shortName: "Ration Card",
    category: "Food & Public Distribution",
    description: "Digital ration card / NFSA e-Ration document with dashed cut box in lower 35% of page.",
    supportedSides: ["front", "back"],
    defaultSides: ["front", "back"],
    allowsSideSelection: false,
    targetDimensions: {
      widthMm: CR80_STANDARD_SPEC.widthMm,
      heightMm: CR80_STANDARD_SPEC.heightMm,
      aspectRatio: CR80_STANDARD_SPEC.aspectRatio,
      standardDpi: CR80_STANDARD_SPEC.standardDpi,
      note: "Standardized to ISO/IEC 7810 ID-1 CR80 format (85.60 mm x 53.98 mm) for wallet card printing. State booklet designs vary across Indian states.",
    },
    frontNotes: "Displays digital ration card number, category (NFSA/SPHH), family head, dealer name & QR.",
    backNotes: "Displays full family address, registered members, issuing authority signature & helpline.",
    badge: "Food & Supplies",
    iconName: "FileCheck",
  },
  {
    id: "custom",
    name: "Custom Document",
    shortName: "Custom",
    category: "Generic & Other",
    description: "Any government ID, certificate, student card, driving licence, or custom printed card.",
    supportedSides: ["front", "back"],
    defaultSides: ["front", "back"],
    allowsSideSelection: true,
    targetDimensions: undefined, // Configured interactively
    frontNotes: "Primary or front side of your custom document.",
    backNotes: "Secondary or reverse side of your custom document (optional).",
    badge: "Custom Document",
    iconName: "FileText",
  },
];

export const DEFAULT_DOCUMENT_TYPE_ID: DocumentTypeId = "aadhaar";

export interface PanCardFormatDefinition {
  id: PanCardFormat;
  label: string;
  shortLabel: string;
  workspaceDescription: string;
  uploadDescription: string;
  badge: string;
}

export const DEFAULT_PAN_FORMAT: PanCardFormat = "nsdl";

export const PAN_CARD_FORMATS: ReadonlyArray<PanCardFormatDefinition> = [
  {
    id: "nsdl",
    label: "NSDL (Protean) e-PAN",
    shortLabel: "NSDL (Protean)",
    workspaceDescription:
      "NSDL (Protean) e-PAN: Upload ONE e-PAN scan or PDF. Front and back blue card panels are detected from the lower cut box and separated into standard CR80 format automatically.",
    uploadDescription:
      "Select an NSDL (Protean) e-PAN PDF or scan containing both Front and Back sides. Both sides are detected and cropped into separate standard CR80 images (85.60 × 53.98 mm) in browser memory.",
    badge: "NSDL (Protean) e-PAN",
  },
  {
    id: "utiitsl",
    label: "UTIITSL e-PAN",
    shortLabel: "UTIITSL",
    workspaceDescription:
      "UTIITSL e-PAN: Upload ONE UTIITSL A4 portrait e-PAN PDF. Front and back cards are extracted using fixed UTIITSL A4 coordinates and separated into standard CR80 format.",
    uploadDescription:
      "Select a UTIITSL A4 portrait e-PAN PDF (595 × 842 pt). Front and back card areas are extracted cleanly using calibrated UTIITSL normalized coordinates in browser memory.",
    badge: "UTIITSL e-PAN",
  },
];

/**
 * Retrieves a PAN card format definition by ID with fallback to NSDL (Protean).
 */
export function getPanFormatDefinition(format?: PanCardFormat | null): PanCardFormatDefinition {
  const found = PAN_CARD_FORMATS.find((item) => item.id === format);
  return found || PAN_CARD_FORMATS[0];
}

/**
 * Document types that support client-side password-protected PDF unlocking.
 * Strictly scoped to PAN Card, Aadhaar Card, and Custom Document.
 */
export const PASSWORD_PROTECTED_PDF_SUPPORTED_DOC_TYPES: ReadonlyArray<DocumentTypeId> = [
  "pan",
  "aadhaar",
  "custom",
];

/**
 * Checks whether a document type supports password-protected PDF unlocking.
 */
export function supportsPasswordProtectedPdf(docType: DocumentTypeId): boolean {
  return PASSWORD_PROTECTED_PDF_SUPPORTED_DOC_TYPES.includes(docType);
}

/**
 * Retrieves a document type definition by ID with fallback to Aadhaar.
 */
export function getDocumentTypeDefinition(id: DocumentTypeId): DocumentTypeDefinition {
  const found = DOCUMENT_TYPES.find((d) => d.id === id);
  return found || DOCUMENT_TYPES[0];
}

/**
 * Derives the active sides for a given document type and custom mode.
 */
export function getAvailableSides(
  docType: DocumentTypeDefinition,
  customMode: CustomSidesMode = "both"
): DocumentSide[] {
  if (docType.allowsSideSelection) {
    if (customMode === "front-only") return ["front"];
    if (customMode === "back-only") return ["back"];
    return ["front", "back"];
  }

  return docType.defaultSides;
}

/**
 * Checks if a specific side is currently active for the selected configuration.
 */
export function isSideActive(
  side: DocumentSide,
  docType: DocumentTypeDefinition,
  customMode: CustomSidesMode = "both"
): boolean {
  const sides = getAvailableSides(docType, customMode);
  return sides.includes(side);
}
