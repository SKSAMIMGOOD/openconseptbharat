/**
 * Design Studio — Royal & Vintage Decorative SVG Assets (5 New)
 */

import { makeDecorativeEntry } from "./asset-builder.ts";
import type { WeddingDecorativeCatalogEntry } from "./types.ts";

export const ROYAL_VINTAGE_ASSETS: readonly WeddingDecorativeCatalogEntry[] = [
  makeDecorativeEntry({
    id: "dec-royal-ornate-crown",
    name: "Ornate Royal Crown",
    decorativeCategory: "royal-vintage",
    tags: ["crown", "royal", "king", "queen", "luxury"],
    defaultPrimary: "#D4AF37",
    defaultSecondary: "#8B1728",
    width: 140,
    height: 90,
    body: `
      <path d="M18 68 L14 28 L44 46 L70 18 L96 46 L126 28 L122 68 Z" fill="{{primary}}" stroke="{{secondary}}" stroke-width="2" stroke-linejoin="round"/>
      <circle cx="14" cy="24" r="4.5" fill="{{primary}}"/><circle cx="70" cy="14" r="5.5" fill="{{primary}}"/><circle cx="126" cy="24" r="4.5" fill="{{primary}}"/>
      <rect x="18" y="68" width="104" height="10" rx="3" fill="{{secondary}}" stroke="{{primary}}" stroke-width="1.8"/>
      <circle cx="70" cy="52" r="5" fill="{{secondary}}"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-royal-vintage-crest",
    name: "Vintage Decorative Crest",
    decorativeCategory: "royal-vintage",
    tags: ["crest", "vintage", "heraldic", "royal", "wedding"],
    defaultPrimary: "#B69A61",
    defaultSecondary: "#67513C",
    width: 130,
    height: 130,
    body: `
      <path d="M65 14 C86 24 102 44 102 68 C102 92 84 110 65 118 C46 110 28 92 28 68 C28 44 44 24 65 14 Z" fill="none" stroke="{{primary}}" stroke-width="2.4"/>
      <path d="M65 24 C80 32 92 48 92 68 C92 86 78 100 65 106 C52 100 38 86 38 68 C38 48 50 32 65 24 Z" fill="none" stroke="{{secondary}}" stroke-width="1.2" stroke-dasharray="3 3"/>
      <path d="M24 44 Q10 64 26 92 M106 44 Q120 64 104 92" fill="none" stroke="{{primary}}" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="65" cy="14" r="4.5" fill="{{primary}}"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-royal-palace-medallion",
    name: "Palace-Inspired Medallion",
    decorativeCategory: "royal-vintage",
    tags: ["palace", "medallion", "royal", "gold", "heritage"],
    defaultPrimary: "#D4AF37",
    defaultSecondary: "#1E1B18",
    width: 120,
    height: 120,
    body: `
      <circle cx="60" cy="60" r="52" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2.4"/>
      <polygon points="60,14 72,34 94,28 86,50 106,60 86,70 94,92 72,86 60,106 48,86 26,92 34,70 14,60 34,50 26,28 48,34" fill="none" stroke="{{primary}}" stroke-width="1.6"/>
      <circle cx="60" cy="60" r="18" fill="none" stroke="{{primary}}" stroke-width="1.8"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-royal-baroque-ribbon",
    name: "Baroque Ornamental Ribbon",
    decorativeCategory: "royal-vintage",
    tags: ["ribbon", "banner", "baroque", "vintage", "scroll"],
    defaultPrimary: "#8B1728",
    defaultSecondary: "#D4AF37",
    width: 260,
    height: 70,
    body: `
      <path d="M36 16 H224 L216 44 H44 Z" fill="{{primary}}" stroke="{{secondary}}" stroke-width="2"/>
      <path d="M12 26 H36 L44 44 L16 44 L24 35 Z" fill="{{secondary}}"/>
      <path d="M248 26 H224 L216 44 L244 44 L236 35 Z" fill="{{secondary}}"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-royal-monogram-frame",
    name: "Decorative Monogram Frame",
    decorativeCategory: "royal-vintage",
    tags: ["monogram", "frame", "crest", "empty center", "royal"],
    defaultPrimary: "#D4AF37",
    defaultSecondary: "#43265F",
    width: 140,
    height: 140,
    body: `
      <circle cx="70" cy="70" r="54" fill="none" stroke="{{primary}}" stroke-width="2.4"/>
      <circle cx="70" cy="70" r="46" fill="none" stroke="{{primary}}" stroke-width="1" stroke-dasharray="4 3"/>
      <path d="M32 32 Q70 8 108 32 M32 108 Q70 132 108 108" fill="none" stroke="{{primary}}" stroke-width="2"/>
      <circle cx="70" cy="14" r="5" fill="{{primary}}"/><circle cx="70" cy="126" r="5" fill="{{primary}}"/>
    `,
  }),
];
