/**
 * Design Studio — Traditional Wedding Decorative Asset Catalog (130 Unique Assets)
 *
 * Combines:
 * - 92 genuinely new hand-authored SVG assets across 8 categories
 * - 38 reused existing assets referenced by ID from vector-library.ts & wedding-ornaments.ts
 *
 * Zero duplicate SVG markup; zero circular imports.
 */

import {
  VECTOR_ELEMENTS_LIBRARY,
  type VectorElementDefinition,
} from "../vector-library.ts";
import { CUSTOM_WEDDING_VECTORS } from "./legacy-wedding-vectors.ts";
import { NEW_WEDDING_DECORATIVE_ENTRIES } from "./new-catalog.ts";
import {
  REUSED_DECORATIVE_ASSET_IDS,
  WEDDING_DECORATIVE_CATEGORIES,
  WEDDING_DECORATIVE_PARENT_COLLECTION,
} from "./catalog-metadata.ts";
import type {
  DecorativeAssetProvenance,
  WeddingDecorativeCatalogEntry,
  WeddingDecorativeCategoryId,
} from "./types.ts";
import { HINDU_TRADITIONAL_ASSETS } from "./hindu-traditional.ts";
import { MUSLIM_TRADITIONAL_ASSETS } from "./muslim-traditional.ts";
import { BENGALI_TRADITIONAL_ASSETS } from "./bengali-traditional.ts";
import { FLORAL_BOTANICAL_ASSETS } from "./floral-botanical.ts";
import { BORDERS_FRAMES_ASSETS } from "./borders-frames.ts";
import { DECORATIVE_CORNERS_ASSETS } from "./decorative-corners.ts";
import { DIVIDERS_FLOURISHES_ASSETS } from "./dividers-flourishes.ts";
import { ROYAL_VINTAGE_ASSETS } from "./royal-vintage.ts";

export {
  WEDDING_DECORATIVE_CATEGORIES,
  WEDDING_DECORATIVE_PARENT_COLLECTION,
  REUSED_DECORATIVE_ASSET_IDS,
  NEW_WEDDING_DECORATIVE_ENTRIES,
};
export type {
  WeddingDecorativeCategoryId,
  WeddingDecorativeCatalogEntry,
  DecorativeAssetProvenance,
};

/**
 * Resolves the 38 reused existing assets into catalog entries by reference
 * without duplicating their SVG definitions.
 */
function buildReusedEntries(): WeddingDecorativeCatalogEntry[] {
  const entries: WeddingDecorativeCatalogEntry[] = [];
  const seenIds = new Set<string>();

  for (const catMeta of WEDDING_DECORATIVE_CATEGORIES) {
    const refs = REUSED_DECORATIVE_ASSET_IDS[catMeta.id] || [];
    for (const ref of refs) {
      if (seenIds.has(ref.id)) continue;
      let def: VectorElementDefinition | undefined;
      if (ref.source === "vector-library") {
        def = VECTOR_ELEMENTS_LIBRARY.find((v) => v.id === ref.id);
      } else {
        def = CUSTOM_WEDDING_VECTORS[ref.id];
      }
      if (!def) continue;
      seenIds.add(ref.id);
      entries.push({
        definition: def,
        decorativeCategory: catMeta.id,
        parentCollection: WEDDING_DECORATIVE_PARENT_COLLECTION,
        provenance: {
          assetId: def.id,
          origin:
            ref.source === "vector-library"
              ? "reused-vector-library"
              : "reused-wedding-ornaments",
          creationMethod:
            ref.source === "vector-library"
              ? "Reused from existing vector-library.ts"
              : "Reused from existing wedding-ornaments.ts",
          licenseStatus: "project-original-unrestricted",
          attributionRequired: false,
          redistributionVerified: true,
        },
      });
    }
  }

  return entries;
}

export const REUSED_WEDDING_DECORATIVE_ENTRIES: readonly WeddingDecorativeCatalogEntry[] =
  buildReusedEntries();

/**
 * Complete catalog of 130 unique decorative assets (92 new + 38 reused).
 */
export const ALL_WEDDING_DECORATIVE_ENTRIES: readonly WeddingDecorativeCatalogEntry[] = [
  ...REUSED_WEDDING_DECORATIVE_ENTRIES,
  ...NEW_WEDDING_DECORATIVE_ENTRIES,
];

/**
 * Complete provenance manifest for all 130 assets.
 */
export const WEDDING_DECORATIVE_PROVENANCE_MANIFEST: readonly DecorativeAssetProvenance[] =
  ALL_WEDDING_DECORATIVE_ENTRIES.map((e) => e.provenance);

/**
 * Returns unique catalog entries matching a decorative category
 * (includes secondary category references without duplicating definitions).
 */
export function getWeddingDecorativeEntriesByCategory(
  category: WeddingDecorativeCategoryId
): WeddingDecorativeCatalogEntry[] {
  return ALL_WEDDING_DECORATIVE_ENTRIES.filter(
    (entry) =>
      entry.decorativeCategory === category ||
      Boolean(entry.alsoInCategories?.includes(category))
  );
}

/**
 * Looks up a decorative asset by ID across all 130 entries.
 */
export function getWeddingDecorativeAssetById(
  assetId: string
): WeddingDecorativeCatalogEntry | undefined {
  return ALL_WEDDING_DECORATIVE_ENTRIES.find((e) => e.definition.id === assetId);
}
