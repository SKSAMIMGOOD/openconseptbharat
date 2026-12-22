/**
 * Design Studio — Wedding & Traditional Decorative Asset Catalog Metadata
 */

import type { WeddingDecorativeCategoryId } from "./types.ts";

export const WEDDING_DECORATIVE_PARENT_COLLECTION = "wedding-traditional-elements" as const;

export interface WeddingDecorativeCategoryMeta {
  id: WeddingDecorativeCategoryId;
  label: string;
  description: string;
  targetCount: number;
}

export const WEDDING_DECORATIVE_CATEGORIES: readonly WeddingDecorativeCategoryMeta[] = [
  {
    id: "hindu-traditional",
    label: "Hindu Traditional",
    description: "Ganesha medallions, Mangal Kalash, Diya, Peacock, Mandap & Toran motifs",
    targetCount: 20,
  },
  {
    id: "muslim-traditional",
    label: "Muslim Traditional",
    description: "Crescent & lanterns, Islamic geometric stars, Arabesque & Mehrab arches",
    targetCount: 15,
  },
  {
    id: "bengali-traditional",
    label: "Bengali Traditional",
    description: "Alpana mandalas, Topor & Mukut, Shankha-Pola, Palki & terracotta motifs",
    targetCount: 15,
  },
  {
    id: "floral-botanical",
    label: "Floral & Botanical",
    description: "Layered roses, marigold clusters, jasmine garlands, eucalyptus & lotus",
    targetCount: 20,
  },
  {
    id: "borders-frames",
    label: "Borders & Frames",
    description: "Transparent-center ornamental wedding borders and cultural arch frames",
    targetCount: 20,
  },
  {
    id: "decorative-corners",
    label: "Decorative Corners",
    description: "Mirror-compatible traditional & floral corner ornaments",
    targetCount: 15,
  },
  {
    id: "dividers-flourishes",
    label: "Dividers & Flourishes",
    description: "Symmetrical horizontal dividers, paisley & filigree flourishes",
    targetCount: 15,
  },
  {
    id: "royal-vintage",
    label: "Royal & Vintage",
    description: "Crowns, royal crests, palace medallions, ribbons & monogram frames",
    targetCount: 10,
  },
] as const;

/**
 * Existing unique asset IDs reused from vector-library.ts & wedding-ornaments.ts
 * (no duplicate SVG markup).
 */
export const REUSED_DECORATIVE_ASSET_IDS: Record<
  WeddingDecorativeCategoryId,
  readonly { id: string; source: "vector-library" | "wedding-ornaments" }[]
> = {
  "hindu-traditional": [
    { id: "wed-kalash", source: "vector-library" },
    { id: "wed-diya", source: "vector-library" },
    { id: "orn-ganesha", source: "wedding-ornaments" },
    { id: "orn-peacock", source: "wedding-ornaments" },
    { id: "orn-mango-toran", source: "wedding-ornaments" },
    { id: "orn-marigold-garland", source: "wedding-ornaments" },
    { id: "orn-mandap-arch", source: "wedding-ornaments" },
  ],
  "muslim-traditional": [
    { id: "orn-crescent-lantern", source: "wedding-ornaments" },
    { id: "orn-arabesque-arch", source: "wedding-ornaments" },
    { id: "orn-islamic-star", source: "wedding-ornaments" },
  ],
  "bengali-traditional": [
    { id: "wed-mandala", source: "vector-library" },
    { id: "orn-topor-mukut", source: "wedding-ornaments" },
    { id: "orn-alpana-corner", source: "wedding-ornaments" },
    { id: "orn-lotus", source: "wedding-ornaments" },
  ],
  "floral-botanical": [
    { id: "nat-flower", source: "vector-library" },
    { id: "nat-leaf", source: "vector-library" },
    { id: "nat-branch", source: "vector-library" },
    { id: "nat-vine-corner", source: "vector-library" },
    { id: "nat-sunflower", source: "vector-library" },
    { id: "wed-garland", source: "vector-library" },
    { id: "orn-rose-corner", source: "wedding-ornaments" },
    { id: "orn-eucalyptus-branch", source: "wedding-ornaments" },
    { id: "orn-lavender-sprig", source: "wedding-ornaments" },
    { id: "orn-tropical-leaf", source: "wedding-ornaments" },
  ],
  "borders-frames": [{ id: "wed-frame", source: "vector-library" }],
  "decorative-corners": [
    { id: "wed-royal-corner", source: "vector-library" },
    { id: "orn-artdeco-corner", source: "wedding-ornaments" },
  ],
  "dividers-flourishes": [
    { id: "div-diamond", source: "vector-library" },
    { id: "div-floral", source: "vector-library" },
    { id: "div-royal", source: "vector-library" },
    { id: "div-wave", source: "vector-library" },
    { id: "div-geometric", source: "vector-library" },
    { id: "orn-ornate-divider", source: "wedding-ornaments" },
  ],
  "royal-vintage": [
    { id: "gen-crown", source: "vector-library" },
    { id: "gen-banner", source: "vector-library" },
    { id: "gen-badge", source: "vector-library" },
    { id: "wed-rings", source: "vector-library" },
    { id: "wed-paisley", source: "vector-library" },
  ],
};
