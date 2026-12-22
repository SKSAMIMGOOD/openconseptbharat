/**
 * Design Studio — Wedding Card Page Sizing, Unit Conversion & Validation
 *
 * Pure, deterministic helpers for wedding card page setup:
 * - Standard preset lookup & custom dimension validation (20–1000 mm)
 * - Accurate mm <-> inch conversion without rounding drift
 * - Orientation synchronization with getPageDimensionsPt
 * - Native 5x7 portrait detection for Phase 2 template compatibility guard
 */

import {
  MM_PER_INCH,
  WEDDING_CARD_PRESETS,
  getDefaultDimensionsForCategory,
} from "../../constants/design-dimensions.ts";
import type {
  DesignOrientation,
  PhysicalDimensions,
} from "../../types/design-studio.ts";

export type WeddingSizeUnit = "mm" | "in";

export const WEDDING_MIN_DIMENSION_MM = 20;
export const WEDDING_MAX_DIMENSION_MM = 1000;
export const WEDDING_DEFAULT_BLEED_MM = 3.0;
export const WEDDING_DEFAULT_SAFE_MARGIN_MM = 5.0;
export const WEDDING_DEFAULT_DPI = 300;

export interface WeddingPageSetupState {
  /** Selected preset ID from WEDDING_CARD_PRESETS or "custom" */
  presetId: string;
  /** Canonical physical dimensions (always stored in mm) */
  dimensions: PhysicalDimensions;
  /** Page orientation */
  orientation: DesignOrientation;
  /** Number of pages (1 = Main Invitation, 2 = Main Invitation + Ceremony Details) */
  pageCount: 1 | 2;
  /** Active display unit for custom dimension inputs */
  displayUnit: WeddingSizeUnit;
}

export interface DimensionValidationResult {
  valid: boolean;
  valueMm?: number;
  error?: string;
}

/**
 * Creates the default Wedding Card page setup (5 × 7 inch, Portrait, 1 page).
 */
export function createDefaultWeddingPageSetup(): WeddingPageSetupState {
  const defaultDims = getDefaultDimensionsForCategory("wedding-card");
  return {
    presetId: "wedding-card-5x7",
    dimensions: { ...defaultDims },
    orientation: "portrait",
    pageCount: 1,
    displayUnit: "in",
  };
}

/**
 * Returns true if width and height are equal within floating-point tolerance.
 */
export function isSquareDimensions(dimensions: Pick<PhysicalDimensions, "widthMm" | "heightMm">): boolean {
  return Math.abs(dimensions.widthMm - dimensions.heightMm) < 0.05;
}

/**
 * Resolves effective physical width and height in mm accounting for orientation,
 * matching getPageDimensionsPt's shortMm/longMm convention.
 */
export function resolveOrientedDimensionsMm(
  dimensions: Pick<PhysicalDimensions, "widthMm" | "heightMm">,
  orientation: DesignOrientation
): { widthMm: number; heightMm: number } {
  const shortMm = Math.min(dimensions.widthMm, dimensions.heightMm);
  const longMm = Math.max(dimensions.widthMm, dimensions.heightMm);
  return orientation === "landscape"
    ? { widthMm: longMm, heightMm: shortMm }
    : { widthMm: shortMm, heightMm: longMm };
}

/**
 * Converts millimetres to inches for display without mutating canonical mm values.
 */
export function mmToInchesDisplay(mm: number): string {
  const inches = mm / MM_PER_INCH;
  return Number(inches.toFixed(2)).toString();
}

/**
 * Formats millimetres cleanly for display.
 */
export function formatMmDisplay(mm: number): string {
  return Number(mm.toFixed(1)).toString();
}

/**
 * Validates a user-entered dimension string in the active display unit ("mm" or "in")
 * against the 20–1000 mm supported range.
 */
export function validateWeddingDimensionInput(
  rawValue: string,
  unit: WeddingSizeUnit
): DimensionValidationResult {
  const trimmed = rawValue.trim();
  if (!trimmed) {
    return { valid: false, error: "Dimension is required." };
  }

  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || Number.isNaN(parsed)) {
    return { valid: false, error: "Enter a valid number." };
  }

  if (parsed <= 0) {
    return { valid: false, error: "Dimension must be greater than 0." };
  }

  const valueMm = unit === "in" ? Number((parsed * MM_PER_INCH).toFixed(2)) : Number(parsed.toFixed(2));

  if (valueMm < WEDDING_MIN_DIMENSION_MM || valueMm > WEDDING_MAX_DIMENSION_MM) {
    const minDisplay =
      unit === "in"
        ? `${(WEDDING_MIN_DIMENSION_MM / MM_PER_INCH).toFixed(2)} in`
        : `${WEDDING_MIN_DIMENSION_MM} mm`;
    const maxDisplay =
      unit === "in"
        ? `${(WEDDING_MAX_DIMENSION_MM / MM_PER_INCH).toFixed(2)} in`
        : `${WEDDING_MAX_DIMENSION_MM} mm`;
    return {
      valid: false,
      error: `Must be between ${minDisplay} and ${maxDisplay} (20–1000 mm).`,
    };
  }

  return { valid: true, valueMm };
}

/**
 * Builds PhysicalDimensions for custom wedding card sizes using wedding defaults.
 */
export function createCustomWeddingPhysicalDimensions(
  widthMm: number,
  heightMm: number
): PhysicalDimensions {
  return {
    widthMm,
    heightMm,
    bleedMm: WEDDING_DEFAULT_BLEED_MM,
    safeMarginMm: WEDDING_DEFAULT_SAFE_MARGIN_MM,
    targetDpi: WEDDING_DEFAULT_DPI,
  };
}

/**
 * Matches an existing document's dimensions against WEDDING_CARD_PRESETS or returns "custom".
 */
export function matchWeddingPresetId(dimensions: PhysicalDimensions): string {
  const shortMm = Math.min(dimensions.widthMm, dimensions.heightMm);
  const longMm = Math.max(dimensions.widthMm, dimensions.heightMm);

  const match = WEDDING_CARD_PRESETS.find((preset) => {
    const pShort = Math.min(preset.widthMm, preset.heightMm);
    const pLong = Math.max(preset.widthMm, preset.heightMm);
    return Math.abs(shortMm - pShort) < 0.2 && Math.abs(longMm - pLong) < 0.2;
  });

  return match ? match.id : "custom";
}

/**
 * Returns true if the setup matches the native 5 × 7 inch portrait single-page
 * format of the existing Phase 1 wedding templates.
 */
export function isNativeWeddingTemplateSetup(setup: {
  dimensions: PhysicalDimensions;
  orientation: DesignOrientation;
  pageCount?: 1 | 2;
}): boolean {
  const { widthMm, heightMm } = resolveOrientedDimensionsMm(
    setup.dimensions,
    setup.orientation
  );
  const is5x7Portrait =
    Math.abs(widthMm - 127.0) < 0.2 &&
    Math.abs(heightMm - 177.8) < 0.2 &&
    setup.orientation === "portrait";
  const isSinglePage = (setup.pageCount ?? 1) === 1;
  return is5x7Portrait && isSinglePage;
}
