/**
 * Design Studio — Bengali Traditional Decorative SVG Assets (11 New)
 */

import { makeDecorativeEntry } from "./asset-builder.ts";
import type { WeddingDecorativeCatalogEntry } from "./types.ts";

export const BENGALI_TRADITIONAL_ASSETS: readonly WeddingDecorativeCatalogEntry[] = [
  makeDecorativeEntry({
    id: "dec-bengali-shankha-pola",
    name: "Traditional Shankha & Pola",
    decorativeCategory: "bengali-traditional",
    tags: ["shankha", "pola", "bengali", "shubho bibaho", "শাঁখা", "পলা"],
    defaultPrimary: "#A51C30",
    defaultSecondary: "#FFF8E9",
    width: 120,
    height: 100,
    body: `
      <circle cx="46" cy="52" r="24" fill="none" stroke="{{secondary}}" stroke-width="7"/>
      <circle cx="46" cy="52" r="24" fill="none" stroke="{{primary}}" stroke-width="1.5"/>
      <circle cx="74" cy="52" r="24" fill="none" stroke="{{primary}}" stroke-width="6.5"/>
      <circle cx="74" cy="52" r="24" fill="none" stroke="#D4AF37" stroke-width="1.4" stroke-dasharray="4 4"/>
      <circle cx="60" cy="20" r="5" fill="#D4AF37"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-bengali-conch-betel",
    name: "Conch Shell & Betel Leaf",
    decorativeCategory: "bengali-traditional",
    tags: ["shankha", "conch", "betel", "paan", "bengali", "শঙ্খ"],
    defaultPrimary: "#15803D",
    defaultSecondary: "#FFF8E9",
    width: 140,
    height: 100,
    body: `
      <path d="M26 78 C16 56 26 30 46 22 C60 36 62 60 44 78 Z" fill="{{primary}}" stroke="#D4AF37" stroke-width="1.5"/>
      <path d="M114 78 C124 56 114 30 94 22 C80 36 78 60 96 78 Z" fill="{{primary}}" stroke="#D4AF37" stroke-width="1.5"/>
      <path d="M44 58 C44 38 60 28 74 28 C88 28 98 42 92 58 C86 72 68 78 52 74 Z" fill="{{secondary}}" stroke="#A51C30" stroke-width="2.2"/>
      <path d="M58 46 Q70 38 82 46 M56 58 Q70 50 84 58" fill="none" stroke="#A51C30" stroke-width="1.4"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-bengali-sindoor-kouto",
    name: "Sindoor Kouto Motif",
    decorativeCategory: "bengali-traditional",
    tags: ["sindoor", "kouto", "bengali", "wedding", "traditional"],
    defaultPrimary: "#B91C1C",
    defaultSecondary: "#D4AF37",
    width: 100,
    height: 110,
    body: `
      <path d="M30 56 H70 L66 86 H34 Z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2"/>
      <path d="M26 56 Q50 32 74 56 Z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2"/>
      <circle cx="50" cy="30" r="6" fill="{{primary}}" stroke="{{secondary}}" stroke-width="1.6"/>
      <circle cx="50" cy="71" r="6" fill="{{primary}}"/>
      <rect x="28" y="86" width="44" height="7" rx="3" fill="{{primary}}"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-bengali-palki",
    name: "Traditional Bengali Palki",
    decorativeCategory: "bengali-traditional",
    tags: ["palki", "palanquin", "bengali", "wedding", "বরযাত্রী"],
    defaultPrimary: "#8C1D32",
    defaultSecondary: "#D0A65E",
    width: 160,
    height: 100,
    body: `
      <line x1="8" y1="54" x2="152" y2="54" stroke="{{primary}}" stroke-width="3" stroke-linecap="round"/>
      <path d="M38 34 C56 16 104 16 122 34 L126 42 H34 Z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2"/>
      <rect x="42" y="42" width="76" height="36" rx="4" fill="{{primary}}" stroke="{{secondary}}" stroke-width="2"/>
      <path d="M52 46 Q80 62 108 46" fill="none" stroke="{{secondary}}" stroke-width="2"/>
      <path d="M42 78 Q60 88 80 78 Q100 88 118 78" fill="none" stroke="{{secondary}}" stroke-width="2"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-bengali-alpana-mandala",
    name: "Detailed Circular Alpana Mandala",
    decorativeCategory: "bengali-traditional",
    tags: ["alpana", "alpona", "mandala", "bengali", "আলপনা"],
    defaultPrimary: "#FFF8E9",
    defaultSecondary: "#A51C30",
    width: 140,
    height: 140,
    body: `
      <circle cx="70" cy="70" r="62" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2"/>
      <circle cx="70" cy="70" r="52" fill="none" stroke="{{primary}}" stroke-width="1.5" stroke-dasharray="3 4"/>
      <g fill="none" stroke="{{primary}}" stroke-width="1.8">
        <path d="M70 20 Q84 44 70 70 Q56 44 70 20 Z"/>
        <path d="M70 120 Q84 96 70 70 Q56 96 70 120 Z"/>
        <path d="M20 70 Q44 84 70 70 Q44 56 20 70 Z"/>
        <path d="M120 70 Q96 84 70 70 Q96 56 120 70 Z"/>
        <path d="M34 34 Q56 44 70 70 Q44 56 34 34 Z"/>
        <path d="M106 34 Q96 56 70 70 Q84 44 106 34 Z"/>
        <path d="M34 106 Q44 84 70 70 Q56 96 34 106 Z"/>
        <path d="M106 106 Q84 96 70 70 Q96 84 106 106 Z"/>
      </g>
      <circle cx="70" cy="70" r="10" fill="{{primary}}"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-bengali-lotus-alpana-bar",
    name: "Lotus-Alpana Horizontal Ornament",
    decorativeCategory: "bengali-traditional",
    alsoInCategories: ["dividers-flourishes"],
    tags: ["lotus", "alpana", "bengali", "border", "horizontal"],
    defaultPrimary: "#A51C30",
    defaultSecondary: "#FFF8E9",
    width: 280,
    height: 54,
    body: `
      <path d="M14 27 Q44 12 74 27 Q104 42 134 27" fill="none" stroke="{{primary}}" stroke-width="2"/>
      <path d="M146 27 Q176 42 206 27 Q236 12 266 27" fill="none" stroke="{{primary}}" stroke-width="2"/>
      <path d="M140 8 Q148 22 140 34 Q132 22 140 8 Z" fill="{{primary}}"/>
      <path d="M140 34 Q124 26 122 14 Q134 18 140 34 Z M140 34 Q156 26 158 14 Q146 18 140 34 Z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="1.6"/>
      <circle cx="44" cy="27" r="3" fill="{{primary}}"/><circle cx="236" cy="27" r="3" fill="{{primary}}"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-bengali-detailed-topor",
    name: "Detailed Bengali Topor",
    decorativeCategory: "bengali-traditional",
    tags: ["topor", "groom", "bengali", "টোপর", "শুভ বিবাহ"],
    defaultPrimary: "#D0A65E",
    defaultSecondary: "#FFF8E9",
    width: 100,
    height: 120,
    body: `
      <path d="M50 10 L54 20 L46 20 Z" fill="{{primary}}"/>
      <path d="M28 96 L38 42 L50 20 L62 42 L72 96 Z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2.2"/>
      <path d="M35 66 H65 M32 80 H68 M41 50 H59" stroke="{{primary}}" stroke-width="1.6"/>
      <ellipse cx="50" cy="96" rx="26" ry="7" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2"/>
      <circle cx="50" cy="34" r="3.5" fill="{{primary}}"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-bengali-detailed-mukut",
    name: "Detailed Bengali Mukut",
    decorativeCategory: "bengali-traditional",
    tags: ["mukut", "bride", "bengali", "মুকুট"],
    defaultPrimary: "#D0A65E",
    defaultSecondary: "#FFF8E9",
    width: 120,
    height: 90,
    body: `
      <path d="M18 68 C18 38 38 22 60 22 C82 22 102 38 102 68 Z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2.2"/>
      <path d="M30 68 C30 46 44 34 60 34 C76 34 90 46 90 68" fill="none" stroke="{{primary}}" stroke-width="1.6" stroke-dasharray="3 3"/>
      <circle cx="60" cy="18" r="5" fill="{{primary}}"/>
      <circle cx="40" cy="32" r="3.5" fill="{{primary}}"/><circle cx="80" cy="32" r="3.5" fill="{{primary}}"/>
      <line x1="14" y1="68" x2="106" y2="68" stroke="{{primary}}" stroke-width="2.8" stroke-linecap="round"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-bengali-terracotta-floral",
    name: "Terracotta Floral Ornament",
    decorativeCategory: "bengali-traditional",
    tags: ["terracotta", "bishnupur", "floral", "bengali", "heritage"],
    defaultPrimary: "#A84D32",
    defaultSecondary: "#F4E3C7",
    width: 120,
    height: 120,
    body: `
      <rect x="16" y="16" width="88" height="88" rx="8" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2.4"/>
      <rect x="24" y="24" width="72" height="72" rx="4" fill="none" stroke="{{primary}}" stroke-width="1.2"/>
      <g fill="{{primary}}">
        <path d="M60 30 Q68 46 60 56 Q52 46 60 30 Z"/><path d="M60 90 Q68 74 60 64 Q52 74 60 90 Z"/>
        <path d="M30 60 Q46 52 56 60 Q46 68 30 60 Z"/><path d="M90 60 Q74 52 64 60 Q74 68 90 60 Z"/>
      </g>
      <circle cx="60" cy="60" r="7" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-bengali-rice-pattern",
    name: "Bengali Dhan & Kulo Motif",
    decorativeCategory: "bengali-traditional",
    tags: ["dhan", "rice", "bengali", "auspicious", "ashirbad"],
    defaultPrimary: "#C8A45D",
    defaultSecondary: "#701C2C",
    width: 110,
    height: 120,
    body: `
      <path d="M55 104 Q55 58 26 24 M55 104 Q55 58 84 24" fill="none" stroke="{{primary}}" stroke-width="2" stroke-linecap="round"/>
      <g fill="{{primary}}">
        <ellipse cx="40" cy="68" rx="6" ry="3.2" transform="rotate(-35 40 68)"/>
        <ellipse cx="34" cy="52" rx="6" ry="3.2" transform="rotate(-35 34 52)"/>
        <ellipse cx="28" cy="36" rx="6" ry="3.2" transform="rotate(-35 28 36)"/>
        <ellipse cx="70" cy="68" rx="6" ry="3.2" transform="rotate(35 70 68)"/>
        <ellipse cx="76" cy="52" rx="6" ry="3.2" transform="rotate(35 76 52)"/>
        <ellipse cx="82" cy="36" rx="6" ry="3.2" transform="rotate(35 82 36)"/>
      </g>
      <circle cx="55" cy="104" r="5" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-bengali-wedding-canopy",
    name: "Bengali Chadnatola Canopy",
    decorativeCategory: "bengali-traditional",
    tags: ["chadnatola", "canopy", "bengali", "wedding"],
    defaultPrimary: "#A51C30",
    defaultSecondary: "#FFF8E9",
    width: 260,
    height: 88,
    body: `
      <path d="M16 18 H244 L232 34 H28 Z" fill="{{primary}}" stroke="{{secondary}}" stroke-width="1.8"/>
      <path d="M28 34 Q68 62 108 34 Q130 52 152 34 Q192 62 232 34" fill="none" stroke="{{secondary}}" stroke-width="2.2"/>
      <circle cx="68" cy="50" r="4" fill="{{secondary}}"/><circle cx="130" cy="44" r="5" fill="{{secondary}}"/><circle cx="192" cy="50" r="4" fill="{{secondary}}"/>
      <line x1="28" y1="34" x2="28" y2="78" stroke="{{primary}}" stroke-width="2.2"/>
      <line x1="232" y1="34" x2="232" y2="78" stroke="{{primary}}" stroke-width="2.2"/>
    `,
  }),
];
