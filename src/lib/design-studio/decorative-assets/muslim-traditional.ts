/**
 * Design Studio — Muslim Traditional Decorative SVG Assets (12 New)
 */

import { makeDecorativeEntry } from "./asset-builder.ts";
import type { WeddingDecorativeCatalogEntry } from "./types.ts";

export const MUSLIM_TRADITIONAL_ASSETS: readonly WeddingDecorativeCatalogEntry[] = [
  makeDecorativeEntry({
    id: "dec-muslim-crescent-medallion",
    name: "Ornate Crescent & Star Medallion",
    decorativeCategory: "muslim-traditional",
    tags: ["crescent", "star", "nikah", "medallion", "निकाह", "নিকাহ"],
    defaultPrimary: "#064E3B",
    defaultSecondary: "#D4AF37",
    width: 120,
    height: 120,
    body: `
      <circle cx="60" cy="60" r="52" fill="{{primary}}" stroke="{{secondary}}" stroke-width="2.4"/>
      <circle cx="60" cy="60" r="45" fill="none" stroke="{{secondary}}" stroke-width="1.2" stroke-dasharray="4 3"/>
      <path d="M68 28 A28 28 0 1 0 86 80 A22 22 0 1 1 68 28 Z" fill="{{secondary}}"/>
      <polygon points="74,40 77,48 85,48 79,53 81,61 74,56 67,61 69,53 63,48 71,48" fill="{{secondary}}"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-muslim-fanous-lantern",
    name: "Traditional Hanging Fanous Lantern",
    decorativeCategory: "muslim-traditional",
    tags: ["lantern", "fanous", "nikah", "walima", "islamic"],
    defaultPrimary: "#B45309",
    defaultSecondary: "#FEF3C7",
    width: 80,
    height: 140,
    body: `
      <line x1="40" y1="4" x2="40" y2="24" stroke="{{primary}}" stroke-width="2"/>
      <circle cx="40" cy="27" r="4.5" fill="none" stroke="{{primary}}" stroke-width="2"/>
      <path d="M40 32 L24 48 H56 Z" fill="{{primary}}"/>
      <polygon points="22,48 58,48 64,84 52,110 28,110 16,84" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2.2"/>
      <path d="M40 54 C32 62 32 94 40 102 C48 94 48 62 40 54 Z" fill="none" stroke="{{primary}}" stroke-width="1.6"/>
      <line x1="28" y1="64" x2="52" y2="64" stroke="{{primary}}" stroke-width="1.2"/>
      <polygon points="28,110 52,110 40,126" fill="{{primary}}"/>
      <circle cx="40" cy="132" r="3" fill="{{primary}}"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-muslim-double-lanterns",
    name: "Double Hanging Lanterns",
    decorativeCategory: "muslim-traditional",
    tags: ["lantern", "double", "nikah", "walima", "festive"],
    defaultPrimary: "#D4AF37",
    defaultSecondary: "#FFF8E7",
    width: 120,
    height: 140,
    body: `
      <line x1="34" y1="4" x2="34" y2="30" stroke="{{primary}}" stroke-width="1.8"/>
      <polygon points="22,40 46,40 50,68 34,84 18,68" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2"/>
      <path d="M34 30 L22 40 H46 Z M34 84 L34 94" stroke="{{primary}}" stroke-width="1.8" fill="{{primary}}"/>
      <line x1="86" y1="4" x2="86" y2="54" stroke="{{primary}}" stroke-width="1.8"/>
      <polygon points="74,64 98,64 102,94 86,112 70,94" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2"/>
      <path d="M86 54 L74 64 H98 Z M86 112 L86 124" stroke="{{primary}}" stroke-width="1.8" fill="{{primary}}"/>
      <circle cx="34" cy="58" r="4" fill="{{primary}}"/><circle cx="86" cy="82" r="4.5" fill="{{primary}}"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-muslim-12pt-rosette",
    name: "Twelve-Point Islamic Rosette",
    decorativeCategory: "muslim-traditional",
    tags: ["rosette", "geometric", "islamic", "star", "nikah"],
    defaultPrimary: "#101C3D",
    defaultSecondary: "#D7B56D",
    width: 120,
    height: 120,
    body: `
      <g fill="none" stroke="{{secondary}}" stroke-width="1.8">
        <rect x="26" y="26" width="68" height="68"/>
        <rect x="26" y="26" width="68" height="68" transform="rotate(30 60 60)"/>
        <rect x="26" y="26" width="68" height="68" transform="rotate(60 60 60)"/>
      </g>
      <circle cx="60" cy="60" r="24" fill="{{primary}}" stroke="{{secondary}}" stroke-width="2"/>
      <circle cx="60" cy="60" r="10" fill="{{secondary}}"/>
      <circle cx="60" cy="60" r="4" fill="{{primary}}"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-muslim-8pt-tile",
    name: "Eight-Point Geometric Tile",
    decorativeCategory: "muslim-traditional",
    tags: ["tile", "geometric", "islamic", "pattern", "turquoise"],
    defaultPrimary: "#168A91",
    defaultSecondary: "#C8A96B",
    width: 100,
    height: 100,
    body: `
      <rect x="10" y="10" width="80" height="80" fill="none" stroke="{{secondary}}" stroke-width="2"/>
      <rect x="22" y="22" width="56" height="56" fill="{{primary}}" stroke="{{secondary}}" stroke-width="1.8"/>
      <rect x="22" y="22" width="56" height="56" transform="rotate(45 50 50)" fill="none" stroke="{{secondary}}" stroke-width="2"/>
      <circle cx="50" cy="50" r="14" fill="none" stroke="#FFFFFF" stroke-width="1.5"/>
      <polygon points="50,38 54,46 62,50 54,54 50,62 46,54 38,50 46,46" fill="{{secondary}}"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-muslim-arabesque-spandrel",
    name: "Arabesque Corner Spandrel",
    decorativeCategory: "muslim-traditional",
    alsoInCategories: ["decorative-corners"],
    tags: ["arabesque", "spandrel", "corner", "islamic", "nikah"],
    defaultPrimary: "#B89B5E",
    defaultSecondary: "#536B55",
    width: 100,
    height: 100,
    body: `
      <path d="M8 92 V16 C8 11 11 8 16 8 H92 C58 14 14 58 8 92 Z" fill="{{secondary}}" opacity="0.22" stroke="{{primary}}" stroke-width="2.2"/>
      <path d="M18 70 C18 40 40 18 70 18" fill="none" stroke="{{primary}}" stroke-width="1.8"/>
      <path d="M22 48 C28 34 34 28 48 22 C38 38 38 38 22 48 Z" fill="{{primary}}"/>
      <circle cx="20" cy="20" r="4" fill="{{primary}}"/><circle cx="56" cy="18" r="2.5" fill="{{secondary}}"/><circle cx="18" cy="56" r="2.5" fill="{{secondary}}"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-muslim-mughal-jali",
    name: "Mughal Jali Decorative Panel",
    decorativeCategory: "muslim-traditional",
    tags: ["mughal", "jali", "lattice", "panel", "nikah"],
    defaultPrimary: "#6D1838",
    defaultSecondary: "#D4AF37",
    width: 240,
    height: 60,
    body: `
      <rect x="6" y="6" width="228" height="48" rx="4" fill="none" stroke="{{secondary}}" stroke-width="2"/>
      <g fill="none" stroke="{{secondary}}" stroke-width="1.5">
        <path d="M18 50 L38 14 L58 50 L78 14 L98 50 L118 14 L138 50 L158 14 L178 50 L198 14 L218 50"/>
        <path d="M18 14 L38 50 L58 14 L78 50 L98 14 L118 50 L138 14 L158 50 L178 14 L198 50 L218 14"/>
      </g>
      <circle cx="120" cy="30" r="8" fill="{{primary}}" stroke="{{secondary}}" stroke-width="2"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-muslim-mehrab-arch",
    name: "Mehrab Ornamental Arch",
    decorativeCategory: "muslim-traditional",
    tags: ["mehrab", "arch", "mosque", "nikah", "islamic"],
    defaultPrimary: "#B89B5E",
    defaultSecondary: "#064E3B",
    width: 260,
    height: 110,
    body: `
      <path d="M20 104 V62 C20 34 86 30 130 10 C174 30 240 34 240 62 V104" fill="none" stroke="{{primary}}" stroke-width="2.6"/>
      <path d="M30 104 V65 C30 42 90 38 130 20 C170 38 230 42 230 65 V104" fill="none" stroke="{{secondary}}" stroke-width="1.4"/>
      <path d="M40 66 Q56 48 76 48 Q98 48 114 34 Q130 24 146 34 Q162 48 184 48 Q204 48 220 66" fill="none" stroke="{{primary}}" stroke-width="1.6" stroke-dasharray="3 3"/>
      <polygon points="130,4 136,12 130,20 124,12" fill="{{primary}}"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-muslim-mosque-dome",
    name: "Mosque Dome Silhouette",
    decorativeCategory: "muslim-traditional",
    tags: ["dome", "mosque", "nikah", "islamic", "architecture"],
    defaultPrimary: "#101C3D",
    defaultSecondary: "#D7B56D",
    width: 180,
    height: 100,
    body: `
      <line x1="90" y1="6" x2="90" y2="20" stroke="{{secondary}}" stroke-width="2.2"/>
      <circle cx="90" cy="10" r="3" fill="{{secondary}}"/>
      <path d="M42 74 C42 46 66 28 90 20 C114 28 138 46 138 74 Z" fill="{{primary}}" stroke="{{secondary}}" stroke-width="2"/>
      <path d="M18 82 V50 L24 38 L30 50 V82 M150 82 V50 L156 38 L162 50 V82" fill="{{primary}}" stroke="{{secondary}}" stroke-width="1.6"/>
      <rect x="12" y="82" width="156" height="8" rx="2" fill="{{secondary}}"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-muslim-floral-medallion",
    name: "Mughal Floral Medallion",
    decorativeCategory: "muslim-traditional",
    tags: ["mughal", "floral", "medallion", "arabesque", "walima"],
    defaultPrimary: "#6D1838",
    defaultSecondary: "#D4AF37",
    width: 120,
    height: 120,
    body: `
      <g fill="{{secondary}}" stroke="{{primary}}" stroke-width="1.6">
        <path d="M60 12 Q70 30 60 44 Q50 30 60 12 Z"/><path d="M60 108 Q70 90 60 76 Q50 90 60 108 Z"/>
        <path d="M12 60 Q30 50 44 60 Q30 70 12 60 Z"/><path d="M108 60 Q90 50 76 60 Q90 70 108 60 Z"/>
        <path d="M26 26 Q44 34 48 48 Q34 44 26 26 Z"/><path d="M94 26 Q76 34 72 48 Q86 44 94 26 Z"/>
        <path d="M26 94 Q44 86 48 72 Q34 76 26 94 Z"/><path d="M94 94 Q76 86 72 72 Q86 76 94 94 Z"/>
      </g>
      <circle cx="60" cy="60" r="14" fill="{{primary}}" stroke="{{secondary}}" stroke-width="2"/>
      <circle cx="60" cy="60" r="5" fill="{{secondary}}"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-muslim-crescent-floral",
    name: "Crescent Floral Composition",
    decorativeCategory: "muslim-traditional",
    tags: ["crescent", "floral", "nikah", "botanical", "ivory"],
    defaultPrimary: "#829B80",
    defaultSecondary: "#B79B68",
    width: 120,
    height: 120,
    body: `
      <path d="M64 16 A40 40 0 1 0 98 84 A32 32 0 1 1 64 16 Z" fill="{{secondary}}"/>
      <g fill="{{primary}}">
        <ellipse cx="32" cy="48" rx="9" ry="5" transform="rotate(-35 32 48)"/>
        <ellipse cx="36" cy="74" rx="9" ry="5" transform="rotate(25 36 74)"/>
        <ellipse cx="56" cy="96" rx="9" ry="5" transform="rotate(10 56 96)"/>
      </g>
      <circle cx="42" cy="60" r="6" fill="#FFFFFF" stroke="{{secondary}}" stroke-width="1.8"/>
      <polygon points="78,34 81,42 89,42 83,47 85,55 78,50 71,55 73,47 67,42 75,42" fill="{{secondary}}"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-muslim-nikah-header-arch",
    name: "Ornamental Nikah Heading Arch",
    decorativeCategory: "muslim-traditional",
    tags: ["nikah", "arch", "heading", "frame", "ornamental"],
    defaultPrimary: "#D4AF37",
    defaultSecondary: "#064E3B",
    width: 280,
    height: 80,
    body: `
      <path d="M16 74 L16 46 C16 24 84 22 140 8 C196 22 264 24 264 46 L264 74" fill="none" stroke="{{primary}}" stroke-width="2.2"/>
      <path d="M24 74 L24 48 C24 30 88 28 140 16 C192 28 256 30 256 48 L256 74" fill="none" stroke="{{primary}}" stroke-width="1" stroke-dasharray="4 3"/>
      <circle cx="140" cy="12" r="5" fill="{{primary}}"/>
      <circle cx="80" cy="24" r="3" fill="{{primary}}"/><circle cx="200" cy="24" r="3" fill="{{primary}}"/>
    `,
  }),
];
