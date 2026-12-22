/**
 * Design Studio — Decorative Corner SVG Assets (13 New)
 *
 * All corners follow top-left (0,0) orientation conventions for seamless
 * horizontal/vertical mirroring via Corner Decorations Mode.
 */

import { makeDecorativeEntry } from "./asset-builder.ts";
import type { WeddingDecorativeCatalogEntry } from "./types.ts";

export const DECORATIVE_CORNERS_ASSETS: readonly WeddingDecorativeCatalogEntry[] = [
  makeDecorativeEntry({
    id: "dec-corner-paisley",
    name: "Paisley Corner",
    decorativeCategory: "decorative-corners",
    tags: ["paisley", "ambi", "corner", "traditional", "indian"],
    defaultPrimary: "#9B2435",
    defaultSecondary: "#D4AF37",
    width: 100,
    height: 100,
    body: `
      <path d="M10 88 V20 C10 14 14 10 20 10 H88" fill="none" stroke="{{secondary}}" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M22 58 C20 32 38 18 58 22 C46 34 40 44 22 58 Z" fill="{{primary}}" stroke="{{secondary}}" stroke-width="1.6"/>
      <circle cx="34" cy="34" r="4.5" fill="{{secondary}}"/>
      <circle cx="72" cy="18" r="2.8" fill="{{primary}}"/><circle cx="18" cy="72" r="2.8" fill="{{primary}}"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-corner-lotus",
    name: "Lotus Corner",
    decorativeCategory: "decorative-corners",
    tags: ["lotus", "corner", "hindu", "bengali", "padma"],
    defaultPrimary: "#B91C1C",
    defaultSecondary: "#F59E0B",
    width: 100,
    height: 100,
    body: `
      <path d="M10 86 V18 C10 12 12 10 18 10 H86" fill="none" stroke="{{secondary}}" stroke-width="2"/>
      <path d="M20 20 Q42 22 46 46 Q22 42 20 20 Z" fill="{{primary}}"/>
      <path d="M20 20 Q52 14 64 26 Q42 30 20 20 Z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="1.2"/>
      <path d="M20 20 Q14 52 26 64 Q30 42 20 20 Z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="1.2"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-corner-alpana",
    name: "Detailed Alpana Corner",
    decorativeCategory: "decorative-corners",
    alsoInCategories: ["bengali-traditional"],
    tags: ["alpana", "alpona", "corner", "bengali", "আলপনা"],
    defaultPrimary: "#FFF8E9",
    defaultSecondary: "#A51C30",
    width: 100,
    height: 100,
    body: `
      <path d="M8 90 V14 H90" fill="none" stroke="{{primary}}" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M14 14 Q48 16 54 54 Q16 48 14 14 Z" fill="none" stroke="{{primary}}" stroke-width="1.8"/>
      <circle cx="28" cy="28" r="5" fill="{{primary}}"/>
      <circle cx="58" cy="22" r="3" fill="{{primary}}"/><circle cx="22" cy="58" r="3" fill="{{primary}}"/>
      <circle cx="76" cy="20" r="2.5" fill="{{secondary}}" stroke="{{primary}}" stroke-width="1.2"/>
      <circle cx="20" cy="76" r="2.5" fill="{{secondary}}" stroke="{{primary}}" stroke-width="1.2"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-corner-marigold",
    name: "Marigold Corner",
    decorativeCategory: "decorative-corners",
    tags: ["marigold", "corner", "haldi", "festive", "floral"],
    defaultPrimary: "#E99A21",
    defaultSecondary: "#527344",
    width: 100,
    height: 100,
    body: `
      <path d="M14 82 Q24 38 82 14" fill="none" stroke="{{secondary}}" stroke-width="2"/>
      <ellipse cx="22" cy="60" rx="9" ry="4.5" transform="rotate(-35 22 60)" fill="{{secondary}}"/>
      <ellipse cx="60" cy="22" rx="9" ry="4.5" transform="rotate(20 60 22)" fill="{{secondary}}"/>
      <circle cx="28" cy="28" r="14" fill="{{primary}}" stroke="#C2410C" stroke-width="1.2"/>
      <circle cx="28" cy="28" r="6" fill="#FFF8E7" opacity="0.6"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-corner-peacock",
    name: "Peacock Feather Corner",
    decorativeCategory: "decorative-corners",
    tags: ["peacock", "feather", "corner", "royal", "hindu"],
    defaultPrimary: "#12645C",
    defaultSecondary: "#D4AF37",
    width: 100,
    height: 100,
    body: `
      <path d="M14 84 Q24 24 84 14" fill="none" stroke="{{secondary}}" stroke-width="2"/>
      <ellipse cx="32" cy="32" rx="14" ry="18" transform="rotate(-45 32 32)" fill="{{primary}}" stroke="{{secondary}}" stroke-width="1.8"/>
      <circle cx="32" cy="32" r="5" fill="{{secondary}}"/>
      <ellipse cx="62" cy="22" rx="6" ry="9" transform="rotate(75 62 22)" fill="{{primary}}" stroke="{{secondary}}" stroke-width="1.2"/>
      <ellipse cx="22" cy="62" rx="6" ry="9" transform="rotate(15 22 62)" fill="{{primary}}" stroke="{{secondary}}" stroke-width="1.2"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-corner-mango-leaf",
    name: "Mango Leaf Corner",
    decorativeCategory: "decorative-corners",
    tags: ["mango", "leaf", "toran", "corner", "hindu"],
    defaultPrimary: "#15803D",
    defaultSecondary: "#F59E0B",
    width: 100,
    height: 100,
    body: `
      <path d="M12 86 V18 C12 14 14 12 18 12 H86" fill="none" stroke="{{secondary}}" stroke-width="2"/>
      <path d="M22 22 Q44 26 42 46 Q24 44 22 22 Z" fill="{{primary}}"/>
      <path d="M44 18 Q62 24 58 38 Q44 34 44 18 Z" fill="{{primary}}"/>
      <path d="M18 44 Q24 62 38 58 Q34 44 18 44 Z" fill="{{primary}}"/>
      <circle cx="22" cy="22" r="5" fill="{{secondary}}"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-corner-arabesque",
    name: "Arabesque Corner",
    decorativeCategory: "decorative-corners",
    tags: ["arabesque", "corner", "nikah", "islamic", "gold"],
    defaultPrimary: "#D4AF37",
    defaultSecondary: "#064E3B",
    width: 100,
    height: 100,
    body: `
      <path d="M10 88 V14 H88" fill="none" stroke="{{primary}}" stroke-width="2.2"/>
      <path d="M18 70 C18 38 38 18 70 18" fill="none" stroke="{{primary}}" stroke-width="1.6"/>
      <path d="M24 24 Q42 22 46 46 Q22 42 24 24 Z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="1.6"/>
      <circle cx="20" cy="20" r="3.5" fill="{{primary}}"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-corner-islamic-geometric",
    name: "Islamic Geometric Corner",
    decorativeCategory: "decorative-corners",
    tags: ["islamic", "geometric", "corner", "nikah", "tile"],
    defaultPrimary: "#C8A96B",
    defaultSecondary: "#168A91",
    width: 100,
    height: 100,
    body: `
      <path d="M10 88 V10 H88" fill="none" stroke="{{primary}}" stroke-width="2.2"/>
      <rect x="18" y="18" width="28" height="28" fill="{{secondary}}" stroke="{{primary}}" stroke-width="1.6"/>
      <rect x="18" y="18" width="28" height="28" transform="rotate(45 32 32)" fill="none" stroke="{{primary}}" stroke-width="1.6"/>
      <line x1="48" y1="22" x2="82" y2="22" stroke="{{primary}}" stroke-width="1.4" stroke-dasharray="3 3"/>
      <line x1="22" y1="48" x2="22" y2="82" stroke="{{primary}}" stroke-width="1.4" stroke-dasharray="3 3"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-corner-mughal-floral",
    name: "Mughal Floral Corner",
    decorativeCategory: "decorative-corners",
    tags: ["mughal", "floral", "corner", "walima", "royal"],
    defaultPrimary: "#D4AF37",
    defaultSecondary: "#6D1838",
    width: 100,
    height: 100,
    body: `
      <path d="M10 88 V14 H88" fill="none" stroke="{{primary}}" stroke-width="2"/>
      <path d="M22 22 C36 22 44 30 44 44 C30 44 22 36 22 22 Z" fill="{{primary}}"/>
      <path d="M48 18 Q64 20 68 30 Q54 30 48 18 Z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="1.4"/>
      <path d="M18 48 Q20 64 30 68 Q30 54 18 48 Z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="1.4"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-corner-rose-cluster",
    name: "Rose Cluster Corner",
    decorativeCategory: "decorative-corners",
    tags: ["rose", "cluster", "corner", "floral", "pink"],
    defaultPrimary: "#D99BA8",
    defaultSecondary: "#75866C",
    width: 100,
    height: 100,
    body: `
      <path d="M14 82 Q28 36 82 14" fill="none" stroke="{{secondary}}" stroke-width="2"/>
      <circle cx="28" cy="28" r="12" fill="{{primary}}"/>
      <circle cx="46" cy="22" r="8" fill="{{primary}}" opacity="0.85"/>
      <circle cx="22" cy="46" r="8" fill="{{primary}}" opacity="0.85"/>
      <path d="M24 28 C24 23 32 23 32 28" fill="none" stroke="#FFF6F4" stroke-width="1.4" stroke-linecap="round"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-corner-botanical-vine",
    name: "Botanical Vine Corner",
    decorativeCategory: "decorative-corners",
    vectorCategory: "nature",
    tags: ["botanical", "vine", "eucalyptus", "corner", "sage"],
    defaultPrimary: "#536B55",
    defaultSecondary: "#839B80",
    width: 100,
    height: 100,
    body: `
      <path d="M14 88 Q20 20 88 14" fill="none" stroke="{{primary}}" stroke-width="2" stroke-linecap="round"/>
      <g fill="{{secondary}}" stroke="{{primary}}" stroke-width="1">
        <ellipse cx="22" cy="64" rx="8" ry="4.5" transform="rotate(-35 22 64)"/>
        <ellipse cx="32" cy="42" rx="8" ry="4.5" transform="rotate(-35 32 42)"/>
        <ellipse cx="44" cy="30" rx="8" ry="4.5" transform="rotate(20 44 30)"/>
        <ellipse cx="66" cy="20" rx="8" ry="4.5" transform="rotate(20 66 20)"/>
      </g>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-corner-royal-filigree",
    name: "Royal Filigree Corner",
    decorativeCategory: "decorative-corners",
    tags: ["royal", "filigree", "corner", "gold", "luxury"],
    defaultPrimary: "#D4AF37",
    defaultSecondary: "#F8E8BF",
    width: 100,
    height: 100,
    body: `
      <path d="M10 88 V14 H88" fill="none" stroke="{{primary}}" stroke-width="2.2"/>
      <path d="M18 72 V24 C18 20 20 18 24 18 H72" fill="none" stroke="{{secondary}}" stroke-width="1.4"/>
      <path d="M18 44 C30 44 44 30 44 18" fill="none" stroke="{{primary}}" stroke-width="1.8"/>
      <circle cx="24" cy="24" r="4.5" fill="{{primary}}"/>
      <circle cx="56" cy="18" r="2.5" fill="{{primary}}"/><circle cx="18" cy="56" r="2.5" fill="{{primary}}"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-corner-terracotta-floral",
    name: "Terracotta Floral Corner",
    decorativeCategory: "decorative-corners",
    alsoInCategories: ["bengali-traditional"],
    tags: ["terracotta", "floral", "corner", "bengali", "heritage"],
    defaultPrimary: "#A84D32",
    defaultSecondary: "#F4E3C7",
    width: 100,
    height: 100,
    body: `
      <path d="M10 86 V14 H86" fill="none" stroke="{{primary}}" stroke-width="2.4"/>
      <path d="M18 18 H46 L40 40 L18 46 Z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="1.6"/>
      <circle cx="30" cy="30" r="5.5" fill="{{primary}}"/>
      <circle cx="62" cy="18" r="2.8" fill="{{primary}}"/><circle cx="18" cy="62" r="2.8" fill="{{primary}}"/>
    `,
  }),
];
