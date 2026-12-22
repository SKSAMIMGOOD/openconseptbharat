/**
 * Design Studio — Traditional Wedding Decorative Asset Types & Provenance
 *
 * Uses type-only imports from vector-library.ts to prevent circular dependencies.
 */

import type { VectorElementDefinition } from "../vector-library.ts";

export type WeddingDecorativeCategoryId =
  | "hindu-traditional"
  | "muslim-traditional"
  | "bengali-traditional"
  | "floral-botanical"
  | "borders-frames"
  | "decorative-corners"
  | "dividers-flourishes"
  | "royal-vintage";

export type FrameAdaptabilityMode =
  | "proportional"
  | "corner-modular"
  | "edge-repeatable";

export interface DecorativeAssetProvenance {
  assetId: string;
  origin: "original-project-svg" | "reused-vector-library" | "reused-wedding-ornaments";
  creationMethod: string;
  externalSourceUrl?: string;
  licenseStatus: "project-original-unrestricted";
  attributionRequired: false;
  redistributionVerified: true;
}

export interface WeddingDecorativeCatalogEntry {
  /** Underlying vector definition (compatible with VectorElementDefinition) */
  definition: VectorElementDefinition;
  /** Primary wedding decorative category */
  decorativeCategory: WeddingDecorativeCategoryId;
  /** Optional secondary classifications without duplicating SVG markup */
  alsoInCategories?: WeddingDecorativeCategoryId[];
  /** Parent collection identifier */
  parentCollection: "wedding-traditional-elements";
  /** For borders/frames: indicates how the frame adapts to different aspect ratios */
  frameAdaptability?: FrameAdaptabilityMode;
  /** Provenance & licensing record */
  provenance: DecorativeAssetProvenance;
}
