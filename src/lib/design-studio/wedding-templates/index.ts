/**
 * Design Studio — Modular Indian Wedding Invitation Templates Catalog (26 New)
 *
 * Counts by subcategory:
 * - Hindu Traditional: 6
 * - Muslim Nikah: 6
 * - Bengali Traditional: 4
 * - Floral & Botanical: 4
 * - Royal & Luxury: 3
 * - Modern & Minimalist: 3
 * Total new templates: 26 (combined with 4 existing = 30 wedding templates)
 */

import type { DesignTemplateDefinition } from "../../../types/design-studio.ts";
import { HINDU_TRADITIONAL_TEMPLATES } from "./hindu-traditional.ts";
import { MUSLIM_NIKAH_TEMPLATES } from "./muslim-nikah.ts";
import { BENGALI_TRADITIONAL_TEMPLATES } from "./bengali-traditional.ts";
import { FLORAL_BOTANICAL_TEMPLATES } from "./floral-botanical.ts";
import { ROYAL_LUXURY_TEMPLATES } from "./royal-luxury.ts";
import { MODERN_MINIMALIST_TEMPLATES } from "./modern-minimalist.ts";

export const NEW_WEDDING_CARD_TEMPLATES: DesignTemplateDefinition[] = [
  ...HINDU_TRADITIONAL_TEMPLATES,
  ...MUSLIM_NIKAH_TEMPLATES,
  ...BENGALI_TRADITIONAL_TEMPLATES,
  ...FLORAL_BOTANICAL_TEMPLATES,
  ...ROYAL_LUXURY_TEMPLATES,
  ...MODERN_MINIMALIST_TEMPLATES,
];

export {
  HINDU_TRADITIONAL_TEMPLATES,
  MUSLIM_NIKAH_TEMPLATES,
  BENGALI_TRADITIONAL_TEMPLATES,
  FLORAL_BOTANICAL_TEMPLATES,
  ROYAL_LUXURY_TEMPLATES,
  MODERN_MINIMALIST_TEMPLATES,
};
