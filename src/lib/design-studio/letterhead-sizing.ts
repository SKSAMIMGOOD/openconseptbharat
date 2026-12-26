/**
 * Design Studio — Letterhead Page Sizing Helpers
 *
 * Reuses existing dimension conversion & validation utilities from
 * design-dimensions.ts and wedding-sizing.ts without duplicating logic.
 */

import {
  LETTERHEAD_PRESETS,
  getDefaultDimensionsForCategory,
} from "../../constants/design-dimensions.ts";
import type {
  DesignOrientation,
  PhysicalDimensions,
} from "../../types/design-studio.ts";
import {
  type WeddingPageSetupState,
  resolveOrientedDimensionsMm,
} from "./wedding-sizing.ts";

export const LETTERHEAD_DEFAULT_BLEED_MM = 0;
export const LETTERHEAD_DEFAULT_SAFE_MARGIN_MM = 10.0;
export const LETTERHEAD_DEFAULT_DPI = 300;

/**
 * Creates the default Letterhead page setup (ISO A4, Portrait, 1 page).
 */
export function createDefaultLetterheadPageSetup(): WeddingPageSetupState {
  const defaultDims = getDefaultDimensionsForCategory("letterhead");
  return {
    presetId: "letterhead-a4",
    dimensions: { ...defaultDims },
    orientation: "portrait",
    pageCount: 1,
    displayUnit: "mm",
  };
}

/**
 * Builds PhysicalDimensions for custom letterhead sizes with 10 mm safe margin.
 */
export function createCustomLetterheadPhysicalDimensions(
  widthMm: number,
  heightMm: number
): PhysicalDimensions {
  return {
    widthMm,
    heightMm,
    bleedMm: LETTERHEAD_DEFAULT_BLEED_MM,
    safeMarginMm: LETTERHEAD_DEFAULT_SAFE_MARGIN_MM,
    targetDpi: LETTERHEAD_DEFAULT_DPI,
  };
}

/**
 * Matches a PhysicalDimensions object to a known Letterhead preset ID, or "custom".
 */
export function matchLetterheadPresetId(
  dimensions: Pick<PhysicalDimensions, "widthMm" | "heightMm">
): string {
  const shortMm = Math.min(dimensions.widthMm, dimensions.heightMm);
  const longMm = Math.max(dimensions.widthMm, dimensions.heightMm);

  for (const preset of LETTERHEAD_PRESETS) {
    const pShort = Math.min(preset.widthMm, preset.heightMm);
    const pLong = Math.max(preset.widthMm, preset.heightMm);
    if (Math.abs(shortMm - pShort) < 0.3 && Math.abs(longMm - pLong) < 0.3) {
      return preset.id;
    }
  }
  return "custom";
}

/**
 * Short display label for Letterhead dimension presets.
 */
export function getLetterheadShortPresetLabel(presetId: string, fallbackName: string): string {
  switch (presetId) {
    case "letterhead-a4":
      return "A4";
    case "letterhead-letter":
      return "US Letter";
    case "letterhead-a5":
      return "A5";
    case "letterhead-8x10":
      return "8 × 10 in";
    default:
      return fallbackName;
  }
}

export { resolveOrientedDimensionsMm };
export type { DesignOrientation };
