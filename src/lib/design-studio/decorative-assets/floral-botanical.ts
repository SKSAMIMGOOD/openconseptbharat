/**
 * Design Studio — Floral & Botanical Decorative SVG Assets (10 New)
 */

import { makeDecorativeEntry } from "./asset-builder.ts";
import type { WeddingDecorativeCatalogEntry } from "./types.ts";

export const FLORAL_BOTANICAL_ASSETS: readonly WeddingDecorativeCatalogEntry[] = [
  makeDecorativeEntry({
    id: "dec-floral-rose-bouquet",
    name: "Detailed Rose Bouquet",
    decorativeCategory: "floral-botanical",
    vectorCategory: "nature",
    tags: ["rose", "bouquet", "floral", "blush", "romantic"],
    defaultPrimary: "#D99BA8",
    defaultSecondary: "#75866C",
    width: 140,
    height: 110,
    body: `
      <g fill="{{secondary}}">
        <path d="M70 64 Q36 48 22 66 Q44 76 70 64 Z"/><path d="M70 64 Q104 48 118 66 Q96 76 70 64 Z"/>
        <path d="M70 64 Q44 26 30 34 Q44 54 70 64 Z"/><path d="M70 64 Q96 26 110 34 Q96 54 70 64 Z"/>
      </g>
      <circle cx="70" cy="48" r="20" fill="{{primary}}"/>
      <circle cx="46" cy="58" r="14" fill="{{primary}}" opacity="0.9"/>
      <circle cx="94" cy="58" r="14" fill="{{primary}}" opacity="0.9"/>
      <path d="M62 48 C62 39 78 39 78 48 C78 55 64 55 64 47" fill="none" stroke="#FFF6F4" stroke-width="2" stroke-linecap="round"/>
      <path d="M41 58 C41 52 51 52 51 58" fill="none" stroke="#FFF6F4" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M89 58 C89 52 99 52 99 58" fill="none" stroke="#FFF6F4" stroke-width="1.6" stroke-linecap="round"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-floral-marigold-cluster",
    name: "Marigold Floral Cluster",
    decorativeCategory: "floral-botanical",
    vectorCategory: "nature",
    tags: ["marigold", "genda", "haldi", "cluster", "floral"],
    defaultPrimary: "#E99A21",
    defaultSecondary: "#527344",
    width: 130,
    height: 110,
    body: `
      <g fill="{{secondary}}">
        <ellipse cx="32" cy="64" rx="14" ry="7" transform="rotate(-30 32 64)"/>
        <ellipse cx="98" cy="64" rx="14" ry="7" transform="rotate(30 98 64)"/>
        <ellipse cx="65" cy="84" rx="16" ry="7"/>
      </g>
      <g fill="{{primary}}" stroke="#C2410C" stroke-width="1.2">
        <circle cx="65" cy="44" r="18"/><circle cx="44" cy="62" r="14"/><circle cx="86" cy="62" r="14"/>
      </g>
      <g fill="none" stroke="#FFF8E7" stroke-width="1.4" stroke-dasharray="3 3">
        <circle cx="65" cy="44" r="12"/><circle cx="44" cy="62" r="9"/><circle cx="86" cy="62" r="9"/>
      </g>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-floral-lotus-cluster",
    name: "Lotus Floral Cluster",
    decorativeCategory: "floral-botanical",
    vectorCategory: "nature",
    tags: ["lotus", "padma", "floral", "कमल", "পদ্ম"],
    defaultPrimary: "#BE185D",
    defaultSecondary: "#FDE68A",
    width: 150,
    height: 100,
    body: `
      <path d="M75 14 Q86 38 75 58 Q64 38 75 14 Z" fill="{{primary}}"/>
      <path d="M75 58 Q54 44 50 24 Q66 32 75 58 Z M75 58 Q96 44 100 24 Q84 32 75 58 Z" fill="{{primary}}" opacity="0.85"/>
      <path d="M75 58 Q42 54 32 36 Q52 38 75 58 Z M75 58 Q108 54 118 36 Q98 38 75 58 Z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="1.6"/>
      <path d="M24 72 Q75 88 126 72" fill="none" stroke="#15803D" stroke-width="2.2" stroke-linecap="round"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-floral-jasmine-garland",
    name: "Jasmine Garland",
    decorativeCategory: "floral-botanical",
    vectorCategory: "nature",
    tags: ["jasmine", "mogra", "gajra", "garland", "floral"],
    defaultPrimary: "#15803D",
    defaultSecondary: "#FFFDF7",
    width: 240,
    height: 64,
    body: `
      <path d="M12 16 Q120 56 228 16" fill="none" stroke="{{primary}}" stroke-width="2.2"/>
      <g fill="{{secondary}}" stroke="{{primary}}" stroke-width="1.2">
        <circle cx="44" cy="28" r="7"/><circle cx="78" cy="37" r="7.5"/><circle cx="120" cy="41" r="8.5"/>
        <circle cx="162" cy="37" r="7.5"/><circle cx="196" cy="28" r="7"/>
      </g>
      <circle cx="120" cy="41" r="2.5" fill="#EAB308"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-floral-layered-pink-corner",
    name: "Layered Pink Floral Corner",
    decorativeCategory: "floral-botanical",
    alsoInCategories: ["decorative-corners"],
    vectorCategory: "nature",
    tags: ["floral", "pink", "corner", "rose", "layered"],
    defaultPrimary: "#DB2777",
    defaultSecondary: "#65A30D",
    width: 110,
    height: 110,
    body: `
      <path d="M14 96 Q24 44 96 14" fill="none" stroke="{{secondary}}" stroke-width="2.2" stroke-linecap="round"/>
      <g fill="{{secondary}}">
        <ellipse cx="22" cy="68" rx="10" ry="5" transform="rotate(-35 22 68)"/>
        <ellipse cx="68" cy="22" rx="10" ry="5" transform="rotate(20 68 22)"/>
      </g>
      <circle cx="32" cy="32" r="16" fill="{{primary}}"/>
      <circle cx="54" cy="26" r="10" fill="{{primary}}" opacity="0.85"/>
      <circle cx="26" cy="54" r="10" fill="{{primary}}" opacity="0.85"/>
      <circle cx="32" cy="32" r="5" fill="#FFF1F2"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-floral-botanical-wreath",
    name: "Green Botanical Wreath",
    decorativeCategory: "floral-botanical",
    vectorCategory: "nature",
    tags: ["wreath", "botanical", "eucalyptus", "sage", "floral"],
    defaultPrimary: "#536B55",
    defaultSecondary: "#A3B899",
    width: 140,
    height: 140,
    body: `
      <circle cx="70" cy="70" r="52" fill="none" stroke="{{primary}}" stroke-width="1.8"/>
      <g fill="{{secondary}}" stroke="{{primary}}" stroke-width="1">
        <ellipse cx="70" cy="18" rx="8" ry="4.5" transform="rotate(15 70 18)"/>
        <ellipse cx="106" cy="34" rx="8" ry="4.5" transform="rotate(55 106 34)"/>
        <ellipse cx="122" cy="70" rx="8" ry="4.5" transform="rotate(95 122 70)"/>
        <ellipse cx="106" cy="106" rx="8" ry="4.5" transform="rotate(135 106 106)"/>
        <ellipse cx="70" cy="122" rx="8" ry="4.5" transform="rotate(175 70 122)"/>
        <ellipse cx="34" cy="106" rx="8" ry="4.5" transform="rotate(-135 34 106)"/>
        <ellipse cx="18" cy="70" rx="8" ry="4.5" transform="rotate(-95 18 70)"/>
        <ellipse cx="34" cy="34" rx="8" ry="4.5" transform="rotate(-55 34 34)"/>
      </g>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-floral-lavender-bouquet",
    name: "Lavender Floral Bouquet",
    decorativeCategory: "floral-botanical",
    vectorCategory: "nature",
    tags: ["lavender", "bouquet", "purple", "floral"],
    defaultPrimary: "#8B5CF6",
    defaultSecondary: "#6D28D9",
    width: 110,
    height: 140,
    body: `
      <g stroke="{{secondary}}" stroke-width="1.8" fill="none">
        <path d="M55 128 L34 32"/><path d="M55 128 L55 20"/><path d="M55 128 L76 32"/>
      </g>
      <g fill="{{primary}}">
        <ellipse cx="34" cy="30" rx="5" ry="7" transform="rotate(-15 34 30)"/>
        <ellipse cx="38" cy="48" rx="5" ry="7" transform="rotate(-15 38 48)"/>
        <ellipse cx="55" cy="20" rx="5" ry="8"/><ellipse cx="55" cy="40" rx="5" ry="8"/>
        <ellipse cx="76" cy="30" rx="5" ry="7" transform="rotate(15 76 30)"/>
        <ellipse cx="72" cy="48" rx="5" ry="7" transform="rotate(15 72 48)"/>
      </g>
      <path d="M44 98 Q55 104 66 98" fill="none" stroke="{{secondary}}" stroke-width="3" stroke-linecap="round"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-floral-tropical-arrangement",
    name: "Tropical Foliage Arrangement",
    decorativeCategory: "floral-botanical",
    vectorCategory: "nature",
    tags: ["tropical", "palm", "monstera", "floral", "destination"],
    defaultPrimary: "#245C46",
    defaultSecondary: "#D3B577",
    width: 140,
    height: 120,
    body: `
      <path d="M70 98 C46 78 24 54 22 24 C46 28 62 52 70 98 Z" fill="{{primary}}"/>
      <path d="M70 98 C94 78 116 54 118 24 C94 28 78 52 70 98 Z" fill="{{secondary}}" opacity="0.85"/>
      <circle cx="70" cy="64" r="14" fill="#FFF9EC" stroke="{{secondary}}" stroke-width="2"/>
      <circle cx="70" cy="64" r="5" fill="{{secondary}}"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-floral-hanging-vine",
    name: "Delicate Floral Hanging Vine",
    decorativeCategory: "floral-botanical",
    vectorCategory: "nature",
    tags: ["vine", "hanging", "floral", "botanical"],
    defaultPrimary: "#536B55",
    defaultSecondary: "#F472B6",
    width: 80,
    height: 160,
    body: `
      <path d="M40 8 Q26 46 42 82 Q56 118 38 152" fill="none" stroke="{{primary}}" stroke-width="2" stroke-linecap="round"/>
      <g fill="{{primary}}">
        <ellipse cx="28" cy="36" rx="8" ry="4.5" transform="rotate(-30 28 36)"/>
        <ellipse cx="52" cy="68" rx="8" ry="4.5" transform="rotate(30 52 68)"/>
        <ellipse cx="28" cy="108" rx="8" ry="4.5" transform="rotate(-30 28 108)"/>
      </g>
      <circle cx="42" cy="82" r="7" fill="{{secondary}}"/>
      <circle cx="38" cy="148" r="6" fill="{{secondary}}"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-floral-side-ornament",
    name: "Traditional Floral Side Ornament",
    decorativeCategory: "floral-botanical",
    vectorCategory: "nature",
    tags: ["floral", "side", "vertical", "ornament", "traditional"],
    defaultPrimary: "#9B2435",
    defaultSecondary: "#E3A127",
    width: 70,
    height: 180,
    body: `
      <path d="M35 14 Q22 54 35 90 Q48 126 35 166" fill="none" stroke="{{secondary}}" stroke-width="2.2"/>
      <circle cx="35" cy="34" r="10" fill="{{primary}}" stroke="{{secondary}}" stroke-width="1.6"/>
      <circle cx="35" cy="90" r="12" fill="{{primary}}" stroke="{{secondary}}" stroke-width="1.8"/>
      <circle cx="35" cy="146" r="10" fill="{{primary}}" stroke="{{secondary}}" stroke-width="1.6"/>
      <circle cx="35" cy="90" r="4" fill="{{secondary}}"/>
    `,
  }),
];
