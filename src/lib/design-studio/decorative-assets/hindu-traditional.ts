/**
 * Design Studio — Hindu Traditional Decorative SVG Assets (13 New)
 */

import { makeDecorativeEntry } from "./asset-builder.ts";
import type { WeddingDecorativeCatalogEntry } from "./types.ts";

export const HINDU_TRADITIONAL_ASSETS: readonly WeddingDecorativeCatalogEntry[] = [
  makeDecorativeEntry({
    id: "dec-hindu-ganesha-medallion",
    name: "Ornate Ganesha Medallion",
    decorativeCategory: "hindu-traditional",
    tags: ["ganesha", "ganesh", "medallion", "hindu", "auspicious", "गणेश"],
    defaultPrimary: "#B45309",
    defaultSecondary: "#FEF3C7",
    width: 140,
    height: 140,
    body: `
      <circle cx="70" cy="70" r="62" fill="none" stroke="{{primary}}" stroke-width="2.2"/>
      <circle cx="70" cy="70" r="56" fill="none" stroke="{{primary}}" stroke-width="1.2" stroke-dasharray="3 3"/>
      <path d="M70 6 L75 16 L65 16 Z M70 134 L75 124 L65 124 Z M6 70 L16 65 L16 75 Z M134 70 L124 65 L124 75 Z" fill="{{primary}}"/>
      <path d="M52 34 L70 18 L88 34 L82 40 L58 40 Z" fill="{{primary}}"/>
      <path d="M44 56 C30 50 24 68 35 78 C42 84 48 76 48 64 Z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2.2"/>
      <path d="M96 56 C110 50 116 68 105 78 C98 84 92 76 92 64 Z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2.2"/>
      <ellipse cx="70" cy="62" rx="20" ry="22" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2.4"/>
      <path d="M66 64 C66 84 74 98 88 94 C93 92 92 85 86 85 C79 85 75 76 75 64" fill="none" stroke="{{primary}}" stroke-width="5.2" stroke-linecap="round"/>
      <path d="M55 72 C51 77 52 83 58 83 M85 72 C88 76 88 80 84 82" fill="none" stroke="{{primary}}" stroke-width="2" stroke-linecap="round"/>
      <circle cx="62" cy="56" r="2.2" fill="{{primary}}"/><circle cx="78" cy="56" r="2.2" fill="{{primary}}"/>
      <path d="M65 48 Q70 52 75 48 M70 43 L70 51" stroke="{{primary}}" stroke-width="1.8" stroke-linecap="round" fill="none"/>
      <path d="M36 106 Q70 120 104 106" fill="none" stroke="{{primary}}" stroke-width="1.8" stroke-linecap="round"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-hindu-om-emblem",
    name: "Decorative Om Emblem",
    decorativeCategory: "hindu-traditional",
    tags: ["om", "aum", "sacred", "hindu", "emblem", "ॐ"],
    defaultPrimary: "#9B2435",
    defaultSecondary: "#FDE68A",
    width: 120,
    height: 120,
    body: `
      <circle cx="60" cy="60" r="52" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2.4"/>
      <circle cx="60" cy="60" r="46" fill="none" stroke="{{primary}}" stroke-width="1" stroke-dasharray="2.5 3.5"/>
      <path d="M36 42 C46 34 62 38 56 50 C52 57 44 57 48 58 C62 59 64 76 48 80 C38 82 32 76 32 69" fill="none" stroke="{{primary}}" stroke-width="4.2" stroke-linecap="round"/>
      <path d="M58 60 C68 54 82 54 84 68 C86 80 74 86 64 80" fill="none" stroke="{{primary}}" stroke-width="4.2" stroke-linecap="round"/>
      <path d="M54 32 Q66 40 78 30" fill="none" stroke="{{primary}}" stroke-width="3" stroke-linecap="round"/>
      <circle cx="66" cy="24" r="3.2" fill="{{primary}}"/>
      <path d="M60 12 L63 17 L57 17 Z M60 108 L63 103 L57 103 Z M12 60 L17 57 L17 63 Z M108 60 L103 57 L103 63 Z" fill="{{primary}}"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-hindu-shubh-labh",
    name: "Traditional Swastika & Diya Crest",
    decorativeCategory: "hindu-traditional",
    tags: ["shubh", "auspicious", "crest", "hindu", "traditional"],
    defaultPrimary: "#B91C1C",
    defaultSecondary: "#F59E0B",
    width: 120,
    height: 120,
    body: `
      <polygon points="60,8 74,26 96,24 94,46 112,60 94,74 96,96 74,94 60,112 46,94 24,96 26,74 8,60 26,46 24,24 46,26" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2.2"/>
      <circle cx="60" cy="60" r="32" fill="none" stroke="{{primary}}" stroke-width="1.5"/>
      <path d="M60 38 V82 M38 60 H82 M60 38 H76 M82 60 V76 M60 82 H44 M38 60 V44" fill="none" stroke="{{primary}}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="49" cy="49" r="2.2" fill="{{primary}}"/><circle cx="71" cy="49" r="2.2" fill="{{primary}}"/>
      <circle cx="49" cy="71" r="2.2" fill="{{primary}}"/><circle cx="71" cy="71" r="2.2" fill="{{primary}}"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-hindu-dhol-shehnai",
    name: "Dhol & Shehnai Composition",
    decorativeCategory: "hindu-traditional",
    tags: ["dhol", "shehnai", "music", "barat", "wedding", "hindu"],
    defaultPrimary: "#8B1728",
    defaultSecondary: "#D4AF37",
    width: 160,
    height: 110,
    body: `
      <path d="M24 22 L116 46 L128 38 L128 58 L114 52 L24 28 Z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2"/>
      <path d="M136 22 L44 46 L32 38 L32 58 L46 52 L136 28 Z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2"/>
      <ellipse cx="80" cy="74" rx="34" ry="20" fill="{{primary}}" stroke="{{secondary}}" stroke-width="2.4"/>
      <ellipse cx="48" cy="74" rx="7" ry="18" fill="{{secondary}}" stroke="{{primary}}" stroke-width="1.8"/>
      <ellipse cx="112" cy="74" rx="7" ry="18" fill="{{secondary}}" stroke="{{primary}}" stroke-width="1.8"/>
      <path d="M54 58 L64 90 L74 56 L84 90 L94 56 L104 90" fill="none" stroke="{{secondary}}" stroke-width="2" stroke-linejoin="round"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-hindu-temple-bell",
    name: "Temple Bell Ornament",
    decorativeCategory: "hindu-traditional",
    tags: ["bell", "ghanti", "temple", "hanging", "hindu"],
    defaultPrimary: "#B45309",
    defaultSecondary: "#FDE68A",
    width: 90,
    height: 130,
    body: `
      <line x1="45" y1="4" x2="45" y2="26" stroke="{{primary}}" stroke-width="2.4"/>
      <circle cx="45" cy="28" r="6" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2"/>
      <path d="M45 34 C28 36 24 56 22 76 L14 92 H76 L68 76 C66 56 62 36 45 34 Z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M22 78 H68 M25 64 H65" stroke="{{primary}}" stroke-width="1.6"/>
      <circle cx="45" cy="98" r="5" fill="{{primary}}"/>
      <path d="M45 103 V114 M39 114 L45 124 L51 114 Z" fill="{{primary}}" stroke="{{primary}}" stroke-width="1.2"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-hindu-doli-silhouette",
    name: "Traditional Doli Silhouette",
    decorativeCategory: "hindu-traditional",
    tags: ["doli", "palanquin", "bride", "barat", "wedding"],
    defaultPrimary: "#9B2435",
    defaultSecondary: "#E3A127",
    width: 160,
    height: 110,
    body: `
      <line x1="10" y1="54" x2="150" y2="54" stroke="{{primary}}" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M40 36 Q80 12 120 36 L124 44 H36 Z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2.2"/>
      <path d="M80 12 L84 20 H76 Z" fill="{{primary}}"/>
      <rect x="44" y="44" width="72" height="38" rx="4" fill="{{primary}}" stroke="{{secondary}}" stroke-width="2"/>
      <path d="M52 44 C52 60 58 68 68 72 M108 44 C108 60 102 68 92 72" fill="none" stroke="{{secondary}}" stroke-width="2.2"/>
      <path d="M40 82 Q60 94 80 82 Q100 94 120 82" fill="none" stroke="{{secondary}}" stroke-width="2.4"/>
      <circle cx="40" cy="86" r="3" fill="{{secondary}}"/><circle cx="80" cy="90" r="3" fill="{{secondary}}"/><circle cx="120" cy="86" r="3" fill="{{secondary}}"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-hindu-detailed-kalash",
    name: "Detailed Mangal Kalash",
    decorativeCategory: "hindu-traditional",
    tags: ["kalash", "mangal kalash", "coconut", "mango", "कलश", "ঘট"],
    defaultPrimary: "#B91C1C",
    defaultSecondary: "#F59E0B",
    width: 120,
    height: 130,
    body: `
      <path d="M60 44 C42 28 24 30 16 42 C28 42 40 46 50 54 Z" fill="#15803D" stroke="{{secondary}}" stroke-width="1.2"/>
      <path d="M60 44 C78 28 96 30 104 42 C92 42 80 46 70 54 Z" fill="#15803D" stroke="{{secondary}}" stroke-width="1.2"/>
      <path d="M60 44 C46 20 34 14 26 20 C36 26 46 34 54 48 Z" fill="#16A34A"/>
      <path d="M60 44 C74 20 86 14 94 20 C84 26 74 34 66 48 Z" fill="#16A34A"/>
      <ellipse cx="60" cy="36" rx="14" ry="17" fill="#78350F" stroke="{{secondary}}" stroke-width="1.8"/>
      <path d="M44 50 H76 L72 60 H48 Z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="1.6"/>
      <path d="M48 60 C28 66 26 102 44 114 H76 C94 102 92 66 72 60 Z" fill="{{primary}}" stroke="{{secondary}}" stroke-width="2.2"/>
      <path d="M60 72 V96 M48 84 H72 M60 72 H69 M72 84 V93 M60 96 H51 M48 84 V75" fill="none" stroke="{{secondary}}" stroke-width="2.4" stroke-linecap="round"/>
      <rect x="40" y="114" width="40" height="6" rx="3" fill="{{secondary}}"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-hindu-multi-tier-toran",
    name: "Multi-Tier Marigold Toran",
    decorativeCategory: "hindu-traditional",
    alsoInCategories: ["dividers-flourishes"],
    tags: ["toran", "marigold", "garland", "festive", "hindu"],
    defaultPrimary: "#E99A21",
    defaultSecondary: "#15803D",
    width: 320,
    height: 76,
    body: `
      <path d="M8 10 Q84 36 160 10 Q236 36 312 10" fill="none" stroke="{{secondary}}" stroke-width="2.5"/>
      <path d="M8 10 Q160 54 312 10" fill="none" stroke="{{primary}}" stroke-width="2"/>
      <g fill="{{secondary}}">
        <path d="M36 18 Q30 34 36 44 Q42 34 36 18 Z"/><path d="M84 22 Q78 38 84 48 Q90 38 84 22 Z"/>
        <path d="M132 18 Q126 34 132 44 Q138 34 132 18 Z"/><path d="M188 18 Q182 34 188 44 Q194 34 188 18 Z"/>
        <path d="M236 22 Q230 38 236 48 Q242 38 236 22 Z"/><path d="M284 18 Q278 34 284 44 Q290 34 284 18 Z"/>
      </g>
      <g fill="{{primary}}">
        <circle cx="60" cy="22" r="8"/><circle cx="108" cy="22" r="8"/><circle cx="160" cy="14" r="9"/>
        <circle cx="212" cy="22" r="8"/><circle cx="260" cy="22" r="8"/>
        <circle cx="160" cy="48" r="8"/><circle cx="160" cy="64" r="6"/>
      </g>
      <circle cx="160" cy="14" r="3" fill="#FFF8E7"/><circle cx="60" cy="22" r="2.5" fill="#FFF8E7"/><circle cx="260" cy="22" r="2.5" fill="#FFF8E7"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-hindu-peacock-fan",
    name: "Ornate Peacock Feather Fan",
    decorativeCategory: "hindu-traditional",
    tags: ["peacock", "feather", "fan", "royal", "hindu"],
    defaultPrimary: "#12645C",
    defaultSecondary: "#D4AF37",
    width: 140,
    height: 110,
    body: `
      <path d="M70 96 C62 84 62 66 70 52 C78 66 78 84 70 96 Z" fill="{{primary}}" stroke="{{secondary}}" stroke-width="2"/>
      <g stroke="{{secondary}}" stroke-width="1.6" fill="none">
        <path d="M70 92 L24 44"/><path d="M70 92 L42 26"/><path d="M70 92 L70 18"/>
        <path d="M70 92 L98 26"/><path d="M70 92 L116 44"/>
      </g>
      <g fill="{{primary}}" stroke="{{secondary}}" stroke-width="1.8">
        <ellipse cx="22" cy="42" rx="10" ry="13" transform="rotate(-40 22 42)"/>
        <ellipse cx="42" cy="24" rx="10" ry="13" transform="rotate(-20 42 24)"/>
        <ellipse cx="70" cy="18" rx="10" ry="13"/>
        <ellipse cx="98" cy="24" rx="10" ry="13" transform="rotate(20 98 24)"/>
        <ellipse cx="118" cy="42" rx="10" ry="13" transform="rotate(40 118 42)"/>
      </g>
      <g fill="{{secondary}}">
        <circle cx="22" cy="42" r="4"/><circle cx="42" cy="24" r="4"/><circle cx="70" cy="18" r="4.5"/>
        <circle cx="98" cy="24" r="4"/><circle cx="118" cy="42" r="4"/>
      </g>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-hindu-mandap-pillars",
    name: "Decorative Mandap Pillars",
    decorativeCategory: "hindu-traditional",
    tags: ["mandap", "pillars", "pavilion", "arch", "hindu"],
    defaultPrimary: "#72263E",
    defaultSecondary: "#D4AF37",
    width: 260,
    height: 160,
    body: `
      <rect x="18" y="34" width="16" height="112" fill="{{primary}}" stroke="{{secondary}}" stroke-width="1.8"/>
      <rect x="226" y="34" width="16" height="112" fill="{{primary}}" stroke="{{secondary}}" stroke-width="1.8"/>
      <rect x="12" y="144" width="28" height="10" rx="2" fill="{{secondary}}"/>
      <rect x="220" y="144" width="28" height="10" rx="2" fill="{{secondary}}"/>
      <path d="M34 46 C64 14 108 14 130 28 C152 14 196 14 226 46" fill="none" stroke="{{secondary}}" stroke-width="3"/>
      <path d="M34 54 C64 24 108 24 130 38 C152 24 196 24 226 54" fill="none" stroke="{{primary}}" stroke-width="1.8"/>
      <circle cx="130" cy="22" r="7" fill="{{secondary}}" stroke="{{primary}}" stroke-width="1.8"/>
      <path d="M18 58 L34 68 M18 88 L34 98 M226 68 L242 58 M226 98 L242 88" stroke="{{secondary}}" stroke-width="1.6"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-hindu-lotus-diya",
    name: "Lotus & Diya Composition",
    decorativeCategory: "hindu-traditional",
    tags: ["lotus", "diya", "lamp", "padma", "कमल", "পদ্ম"],
    defaultPrimary: "#B91C1C",
    defaultSecondary: "#FBBF24",
    width: 130,
    height: 110,
    body: `
      <path d="M65 10 C73 24 75 38 65 48 C55 38 57 24 65 10 Z" fill="{{secondary}}" stroke="#EA580C" stroke-width="1.6"/>
      <path d="M40 50 C40 66 52 74 65 74 C78 74 90 66 90 50 Z" fill="{{primary}}" stroke="{{secondary}}" stroke-width="2"/>
      <path d="M65 74 C44 74 26 84 18 96 C36 96 52 88 65 74 Z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="1.8"/>
      <path d="M65 74 C86 74 104 84 112 96 C94 96 78 88 65 74 Z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="1.8"/>
      <path d="M42 96 Q65 106 88 96" fill="none" stroke="{{primary}}" stroke-width="2.2" stroke-linecap="round"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-hindu-mango-side-garland",
    name: "Mango Leaf Side Garland",
    decorativeCategory: "hindu-traditional",
    tags: ["mango", "garland", "side", "hanging", "toran"],
    defaultPrimary: "#15803D",
    defaultSecondary: "#F59E0B",
    width: 64,
    height: 180,
    body: `
      <line x1="32" y1="6" x2="32" y2="160" stroke="{{primary}}" stroke-width="2.4"/>
      <path d="M32 28 Q12 24 14 40 Q26 42 32 28 Z M32 28 Q52 24 50 40 Q38 42 32 28 Z" fill="{{primary}}"/>
      <circle cx="32" cy="54" r="9" fill="{{secondary}}"/>
      <path d="M32 74 Q12 70 14 86 Q26 88 32 74 Z M32 74 Q52 70 50 86 Q38 88 32 74 Z" fill="{{primary}}"/>
      <circle cx="32" cy="100" r="9" fill="{{secondary}}"/>
      <path d="M32 120 Q12 116 14 132 Q26 134 32 120 Z M32 120 Q52 116 50 132 Q38 134 32 120 Z" fill="{{primary}}"/>
      <path d="M22 148 L32 174 L42 148 Z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="1.5"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-hindu-ceremonial-canopy",
    name: "Wedding Ceremonial Canopy",
    decorativeCategory: "hindu-traditional",
    tags: ["canopy", "mandap", "wedding", "hindu", "drape"],
    defaultPrimary: "#8B1728",
    defaultSecondary: "#D4AF37",
    width: 280,
    height: 92,
    body: `
      <path d="M12 16 Q76 48 140 16 Q204 48 268 16" fill="{{primary}}" stroke="{{secondary}}" stroke-width="2.2"/>
      <path d="M12 16 Q44 58 76 16 M76 16 Q108 58 140 16 M140 16 Q172 58 204 16 M204 16 Q236 58 268 16" fill="none" stroke="{{secondary}}" stroke-width="2"/>
      <path d="M12 16 L8 78 L22 66 M268 16 L272 78 L258 66" fill="{{primary}}" stroke="{{secondary}}" stroke-width="1.8"/>
      <circle cx="44" cy="48" r="4.5" fill="{{secondary}}"/><circle cx="108" cy="48" r="4.5" fill="{{secondary}}"/>
      <circle cx="172" cy="48" r="4.5" fill="{{secondary}}"/><circle cx="236" cy="48" r="4.5" fill="{{secondary}}"/>
      <circle cx="140" cy="14" r="6" fill="{{secondary}}"/>
    `,
  }),
];
