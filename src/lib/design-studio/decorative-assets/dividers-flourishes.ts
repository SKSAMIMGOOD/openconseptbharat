/**
 * Design Studio — Decorative Dividers & Flourishes SVG Assets (9 New)
 */

import { makeDecorativeEntry } from "./asset-builder.ts";
import type { WeddingDecorativeCatalogEntry } from "./types.ts";

export const DIVIDERS_FLOURISHES_ASSETS: readonly WeddingDecorativeCatalogEntry[] = [
  makeDecorativeEntry({
    id: "dec-div-lotus",
    name: "Traditional Lotus Divider",
    decorativeCategory: "dividers-flourishes",
    vectorCategory: "dividers",
    tags: ["divider", "lotus", "hindu", "bengali", "padma"],
    defaultPrimary: "#B91C1C",
    defaultSecondary: "#F59E0B",
    width: 320,
    height: 40,
    body: `
      <line x1="12" y1="22" x2="128" y2="22" stroke="{{secondary}}" stroke-width="2"/>
      <line x1="192" y1="22" x2="308" y2="22" stroke="{{secondary}}" stroke-width="2"/>
      <path d="M160 6 Q167 18 160 28 Q153 18 160 6 Z" fill="{{primary}}"/>
      <path d="M160 28 Q144 22 142 12 Q152 14 160 28 Z M160 28 Q176 22 178 12 Q168 14 160 28 Z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="1.4"/>
      <circle cx="128" cy="22" r="3" fill="{{primary}}"/><circle cx="192" cy="22" r="3" fill="{{primary}}"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-div-paisley-flourish",
    name: "Paisley Flourish Divider",
    decorativeCategory: "dividers-flourishes",
    vectorCategory: "dividers",
    tags: ["divider", "paisley", "flourish", "indian"],
    defaultPrimary: "#9B2435",
    defaultSecondary: "#D4AF37",
    width: 320,
    height: 40,
    body: `
      <path d="M14 20 H120" stroke="{{secondary}}" stroke-width="1.8"/>
      <path d="M200 20 H306" stroke="{{secondary}}" stroke-width="1.8"/>
      <path d="M126 20 C134 10 148 12 152 20 C144 28 132 26 126 20 Z" fill="{{primary}}" stroke="{{secondary}}" stroke-width="1.2"/>
      <path d="M194 20 C186 10 172 12 168 20 C176 28 188 26 194 20 Z" fill="{{primary}}" stroke="{{secondary}}" stroke-width="1.2"/>
      <circle cx="160" cy="20" r="5" fill="{{secondary}}"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-div-alpana",
    name: "Alpana Divider",
    decorativeCategory: "dividers-flourishes",
    alsoInCategories: ["bengali-traditional"],
    vectorCategory: "dividers",
    tags: ["divider", "alpana", "bengali", "আলপনা"],
    defaultPrimary: "#FFF8E9",
    defaultSecondary: "#A51C30",
    width: 320,
    height: 36,
    body: `
      <path d="M16 18 Q48 8 80 18 Q112 28 144 18" fill="none" stroke="{{primary}}" stroke-width="2"/>
      <path d="M176 18 Q208 28 240 18 Q272 8 304 18" fill="none" stroke="{{primary}}" stroke-width="2"/>
      <polygon points="160,6 170,18 160,30 150,18" fill="{{primary}}"/>
      <circle cx="80" cy="18" r="3" fill="{{primary}}"/><circle cx="240" cy="18" r="3" fill="{{primary}}"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-div-marigold",
    name: "Marigold Divider",
    decorativeCategory: "dividers-flourishes",
    vectorCategory: "dividers",
    tags: ["divider", "marigold", "haldi", "festive"],
    defaultPrimary: "#E99A21",
    defaultSecondary: "#527344",
    width: 320,
    height: 38,
    body: `
      <line x1="16" y1="19" x2="304" y2="19" stroke="{{secondary}}" stroke-width="2"/>
      <circle cx="96" cy="19" r="6" fill="{{primary}}"/><circle cx="160" cy="19" r="9" fill="{{primary}}"/><circle cx="224" cy="19" r="6" fill="{{primary}}"/>
      <circle cx="160" cy="19" r="3" fill="#FFF8E7"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-div-arabesque",
    name: "Arabesque Divider",
    decorativeCategory: "dividers-flourishes",
    alsoInCategories: ["muslim-traditional"],
    vectorCategory: "dividers",
    tags: ["divider", "arabesque", "nikah", "islamic"],
    defaultPrimary: "#B89B5E",
    defaultSecondary: "#064E3B",
    width: 320,
    height: 38,
    body: `
      <path d="M16 19 H128 C140 8 150 8 160 19 C170 8 180 8 192 19 H304" fill="none" stroke="{{primary}}" stroke-width="2"/>
      <path d="M160 8 L167 19 L160 30 L153 19 Z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="1.6"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-div-islamic-geometric",
    name: "Islamic Geometric Divider",
    decorativeCategory: "dividers-flourishes",
    alsoInCategories: ["muslim-traditional"],
    vectorCategory: "dividers",
    tags: ["divider", "geometric", "islamic", "nikah"],
    defaultPrimary: "#D7B56D",
    defaultSecondary: "#101C3D",
    width: 320,
    height: 38,
    body: `
      <line x1="16" y1="19" x2="132" y2="19" stroke="{{primary}}" stroke-width="1.8"/>
      <line x1="188" y1="19" x2="304" y2="19" stroke="{{primary}}" stroke-width="1.8"/>
      <rect x="150" y="9" width="20" height="20" fill="{{secondary}}" stroke="{{primary}}" stroke-width="1.6"/>
      <rect x="150" y="9" width="20" height="20" transform="rotate(45 160 19)" fill="none" stroke="{{primary}}" stroke-width="1.6"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-div-floral-vine",
    name: "Floral Vine Divider",
    decorativeCategory: "dividers-flourishes",
    vectorCategory: "dividers",
    tags: ["divider", "floral", "vine", "botanical"],
    defaultPrimary: "#536B55",
    defaultSecondary: "#D99BA8",
    width: 320,
    height: 36,
    body: `
      <path d="M16 18 Q88 10 160 18 Q232 26 304 18" fill="none" stroke="{{primary}}" stroke-width="1.8"/>
      <ellipse cx="96" cy="14" rx="7" ry="3.5" fill="{{primary}}"/>
      <ellipse cx="224" cy="22" rx="7" ry="3.5" fill="{{primary}}"/>
      <circle cx="160" cy="18" r="7" fill="{{secondary}}"/>
      <circle cx="160" cy="18" r="2.5" fill="#FFF6F4"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-div-royal-filigree",
    name: "Royal Gold Filigree Divider",
    decorativeCategory: "dividers-flourishes",
    vectorCategory: "dividers",
    tags: ["divider", "royal", "gold", "filigree", "luxury"],
    defaultPrimary: "#D4AF37",
    defaultSecondary: "#F8E8BF",
    width: 320,
    height: 40,
    body: `
      <line x1="16" y1="20" x2="124" y2="20" stroke="{{primary}}" stroke-width="1.8"/>
      <line x1="196" y1="20" x2="304" y2="20" stroke="{{primary}}" stroke-width="1.8"/>
      <path d="M132 20 C142 8 152 8 160 20 C168 8 178 8 188 20 C178 32 168 32 160 20 C152 32 142 32 132 20 Z" fill="none" stroke="{{primary}}" stroke-width="1.8"/>
      <circle cx="160" cy="20" r="4" fill="{{secondary}}" stroke="{{primary}}" stroke-width="1.4"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-div-vintage-flourish",
    name: "Vintage Ornamental Flourish",
    decorativeCategory: "dividers-flourishes",
    vectorCategory: "dividers",
    tags: ["flourish", "vintage", "divider", "scroll"],
    defaultPrimary: "#67513C",
    defaultSecondary: "#B69A61",
    width: 320,
    height: 42,
    body: `
      <path d="M24 21 C56 6 88 36 124 21 C140 14 152 14 160 21 C168 14 180 14 196 21 C232 36 264 6 296 21" fill="none" stroke="{{primary}}" stroke-width="2" stroke-linecap="round"/>
      <circle cx="160" cy="21" r="4.5" fill="{{secondary}}"/>
      <circle cx="24" cy="21" r="3" fill="{{secondary}}"/><circle cx="296" cy="21" r="3" fill="{{secondary}}"/>
    `,
  }),
];
