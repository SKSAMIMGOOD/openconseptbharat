/**
 * Pure catalog of the 92 newly authored wedding decorative SVG entries.
 * Kept separate from decorative-assets/index.ts so vector-library.ts can
 * import it without creating a circular dependency.
 */

import type { WeddingDecorativeCatalogEntry } from "./types.ts";
import { HINDU_TRADITIONAL_ASSETS } from "./hindu-traditional.ts";
import { MUSLIM_TRADITIONAL_ASSETS } from "./muslim-traditional.ts";
import { BENGALI_TRADITIONAL_ASSETS } from "./bengali-traditional.ts";
import { FLORAL_BOTANICAL_ASSETS } from "./floral-botanical.ts";
import { BORDERS_FRAMES_ASSETS } from "./borders-frames.ts";
import { DECORATIVE_CORNERS_ASSETS } from "./decorative-corners.ts";
import { DIVIDERS_FLOURISHES_ASSETS } from "./dividers-flourishes.ts";
import { ROYAL_VINTAGE_ASSETS } from "./royal-vintage.ts";

export const NEW_WEDDING_DECORATIVE_ENTRIES: readonly WeddingDecorativeCatalogEntry[] = [
  ...HINDU_TRADITIONAL_ASSETS,
  ...MUSLIM_TRADITIONAL_ASSETS,
  ...BENGALI_TRADITIONAL_ASSETS,
  ...FLORAL_BOTANICAL_ASSETS,
  ...BORDERS_FRAMES_ASSETS,
  ...DECORATIVE_CORNERS_ASSETS,
  ...DIVIDERS_FLOURISHES_ASSETS,
  ...ROYAL_VINTAGE_ASSETS,
];
