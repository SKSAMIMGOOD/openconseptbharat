/**
 * Design Studio — Ornamental Borders & Frames SVG Assets (19 New)
 *
 * All frames keep the center area 100% transparent for editable invitation content,
 * contain zero invitation text, and specify `frameAdaptability` metadata.
 */

import { makeDecorativeEntry } from "./asset-builder.ts";
import type { WeddingDecorativeCatalogEntry } from "./types.ts";

export const BORDERS_FRAMES_ASSETS: readonly WeddingDecorativeCatalogEntry[] = [
  makeDecorativeEntry({
    id: "dec-frame-alpana-red-gold",
    name: "Red & Gold Alpana Frame",
    decorativeCategory: "borders-frames",
    frameAdaptability: "corner-modular",
    tags: ["frame", "border", "alpana", "bengali", "red", "gold"],
    defaultPrimary: "#A51C30",
    defaultSecondary: "#D4AF37",
    width: 360,
    height: 504,
    body: `
      <rect x="14" y="14" width="332" height="476" fill="none" stroke="{{primary}}" stroke-width="2.4"/>
      <rect x="24" y="24" width="312" height="456" fill="none" stroke="{{secondary}}" stroke-width="1.4" stroke-dasharray="4 3"/>
      <g fill="none" stroke="{{secondary}}" stroke-width="1.8">
        <path d="M24 68 C24 38 38 24 68 24"/><path d="M292 24 C322 24 336 38 336 68"/>
        <path d="M24 436 C24 466 38 480 68 480"/><path d="M292 480 C322 480 336 466 336 436"/>
      </g>
      <g fill="{{primary}}">
        <circle cx="24" cy="24" r="5"/><circle cx="336" cy="24" r="5"/><circle cx="24" cy="480" r="5"/><circle cx="336" cy="480" r="5"/>
      </g>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-frame-marigold",
    name: "Marigold Decorative Frame",
    decorativeCategory: "borders-frames",
    frameAdaptability: "edge-repeatable",
    tags: ["frame", "border", "marigold", "haldi", "festive"],
    defaultPrimary: "#E99A21",
    defaultSecondary: "#527344",
    width: 360,
    height: 504,
    body: `
      <rect x="18" y="18" width="324" height="468" rx="6" fill="none" stroke="{{secondary}}" stroke-width="2"/>
      <g fill="{{primary}}" stroke="#C2410C" stroke-width="1">
        <circle cx="24" cy="24" r="10"/><circle cx="180" cy="18" r="9"/><circle cx="336" cy="24" r="10"/>
        <circle cx="24" cy="480" r="10"/><circle cx="180" cy="486" r="9"/><circle cx="336" cy="480" r="10"/>
      </g>
      <g fill="{{secondary}}">
        <ellipse cx="98" cy="18" rx="9" ry="4"/><ellipse cx="262" cy="18" rx="9" ry="4"/>
        <ellipse cx="98" cy="486" rx="9" ry="4"/><ellipse cx="262" cy="486" rx="9" ry="4"/>
      </g>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-frame-paisley",
    name: "Paisley Ornamental Frame",
    decorativeCategory: "borders-frames",
    frameAdaptability: "corner-modular",
    tags: ["frame", "border", "paisley", "indian", "traditional"],
    defaultPrimary: "#9B2435",
    defaultSecondary: "#D4AF37",
    width: 360,
    height: 504,
    body: `
      <rect x="16" y="16" width="328" height="472" fill="none" stroke="{{secondary}}" stroke-width="2.2"/>
      <rect x="24" y="24" width="312" height="456" fill="none" stroke="{{primary}}" stroke-width="1"/>
      <g fill="{{primary}}" stroke="{{secondary}}" stroke-width="1.2">
        <path d="M26 56 C26 32 42 24 58 26 C46 38 40 46 26 56 Z"/>
        <path d="M334 56 C334 32 318 24 302 26 C314 38 320 46 334 56 Z"/>
        <path d="M26 448 C26 472 42 480 58 478 C46 466 40 458 26 448 Z"/>
        <path d="M334 448 C334 472 318 480 302 478 C314 466 320 458 334 448 Z"/>
      </g>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-frame-lotus",
    name: "Lotus Ornamental Frame",
    decorativeCategory: "borders-frames",
    frameAdaptability: "proportional",
    tags: ["frame", "border", "lotus", "hindu", "padma"],
    defaultPrimary: "#B91C1C",
    defaultSecondary: "#F59E0B",
    width: 360,
    height: 504,
    body: `
      <rect x="16" y="16" width="328" height="472" fill="none" stroke="{{secondary}}" stroke-width="2"/>
      <path d="M180 12 Q188 26 180 36 Q172 26 180 12 Z" fill="{{primary}}"/>
      <path d="M180 36 Q162 30 160 18 Q172 20 180 36 Z M180 36 Q198 30 200 18 Q188 20 180 36 Z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="1.2"/>
      <path d="M180 492 Q188 478 180 468 Q172 478 180 492 Z" fill="{{primary}}"/>
      <path d="M180 468 Q162 474 160 486 Q172 484 180 468 Z M180 468 Q198 474 200 486 Q188 484 180 468 Z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="1.2"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-frame-mango-leaf",
    name: "Mango Leaf Frame",
    decorativeCategory: "borders-frames",
    frameAdaptability: "edge-repeatable",
    tags: ["frame", "border", "mango", "toran", "hindu"],
    defaultPrimary: "#15803D",
    defaultSecondary: "#E3A127",
    width: 360,
    height: 504,
    body: `
      <rect x="18" y="18" width="324" height="468" fill="none" stroke="{{secondary}}" stroke-width="2"/>
      <g fill="{{primary}}">
        <path d="M60 18 Q54 34 60 44 Q66 34 60 18 Z"/><path d="M120 18 Q114 34 120 44 Q126 34 120 18 Z"/>
        <path d="M180 18 Q174 34 180 44 Q186 34 180 18 Z"/><path d="M240 18 Q234 34 240 44 Q246 34 240 18 Z"/>
        <path d="M300 18 Q294 34 300 44 Q306 34 300 18 Z"/>
      </g>
      <circle cx="90" cy="18" r="4.5" fill="{{secondary}}"/><circle cx="150" cy="18" r="4.5" fill="{{secondary}}"/>
      <circle cx="210" cy="18" r="4.5" fill="{{secondary}}"/><circle cx="270" cy="18" r="4.5" fill="{{secondary}}"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-frame-scalloped",
    name: "Traditional Scalloped Frame",
    decorativeCategory: "borders-frames",
    frameAdaptability: "proportional",
    tags: ["frame", "border", "scalloped", "arch", "traditional"],
    defaultPrimary: "#8B1728",
    defaultSecondary: "#D4AF37",
    width: 360,
    height: 504,
    body: `
      <rect x="14" y="14" width="332" height="476" fill="none" stroke="{{secondary}}" stroke-width="2"/>
      <path d="M36 480 V78 Q36 56 64 56 Q96 56 128 38 Q154 24 180 24 Q206 24 232 38 Q264 56 296 56 Q324 56 324 78 V480" fill="none" stroke="{{primary}}" stroke-width="2.2"/>
      <circle cx="180" cy="24" r="5" fill="{{secondary}}"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-frame-mandala-corner",
    name: "Mandala Corner Frame",
    decorativeCategory: "borders-frames",
    frameAdaptability: "corner-modular",
    tags: ["frame", "border", "mandala", "corner", "indian"],
    defaultPrimary: "#72263E",
    defaultSecondary: "#C9A45C",
    width: 360,
    height: 504,
    body: `
      <rect x="20" y="20" width="320" height="464" fill="none" stroke="{{secondary}}" stroke-width="1.8"/>
      <g fill="none" stroke="{{secondary}}" stroke-width="1.6">
        <circle cx="20" cy="20" r="18"/><circle cx="340" cy="20" r="18"/>
        <circle cx="20" cy="484" r="18"/><circle cx="340" cy="484" r="18"/>
      </g>
      <g fill="{{primary}}">
        <circle cx="20" cy="20" r="7"/><circle cx="340" cy="20" r="7"/>
        <circle cx="20" cy="484" r="7"/><circle cx="340" cy="484" r="7"/>
      </g>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-frame-royal-palace",
    name: "Royal Palace-Inspired Frame",
    decorativeCategory: "borders-frames",
    frameAdaptability: "proportional",
    tags: ["frame", "border", "palace", "royal", "jharokha"],
    defaultPrimary: "#B69A61",
    defaultSecondary: "#67513C",
    width: 360,
    height: 504,
    body: `
      <rect x="14" y="14" width="332" height="476" fill="none" stroke="{{primary}}" stroke-width="2"/>
      <path d="M32 482 V88 Q32 54 90 54 Q140 54 180 26 Q220 54 270 54 Q328 54 328 88 V482 Z" fill="none" stroke="{{secondary}}" stroke-width="1.8"/>
      <circle cx="180" cy="26" r="6" fill="{{primary}}"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-frame-gold-filigree",
    name: "Ornate Gold Filigree Frame",
    decorativeCategory: "borders-frames",
    frameAdaptability: "corner-modular",
    tags: ["frame", "border", "gold", "filigree", "luxury"],
    defaultPrimary: "#D4AF37",
    defaultSecondary: "#F8E8BF",
    width: 360,
    height: 504,
    body: `
      <rect x="14" y="14" width="332" height="476" fill="none" stroke="{{primary}}" stroke-width="2.4"/>
      <rect x="22" y="22" width="316" height="460" fill="none" stroke="{{secondary}}" stroke-width="0.9"/>
      <g fill="none" stroke="{{primary}}" stroke-width="1.6">
        <path d="M22 58 C42 58 58 42 58 22"/><path d="M338 58 C318 58 302 42 302 22"/>
        <path d="M22 446 C42 446 58 462 58 482"/><path d="M338 446 C318 446 302 462 302 482"/>
      </g>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-frame-mughal-mehrab",
    name: "Mughal Mehrab Frame",
    decorativeCategory: "borders-frames",
    frameAdaptability: "proportional",
    tags: ["frame", "border", "mehrab", "mughal", "nikah"],
    defaultPrimary: "#D4AF37",
    defaultSecondary: "#064E3B",
    width: 360,
    height: 504,
    body: `
      <rect x="14" y="14" width="332" height="476" fill="none" stroke="{{primary}}" stroke-width="1.8"/>
      <path d="M28 478 V96 C28 56 108 52 180 22 C252 52 332 56 332 96 V478 Z" fill="none" stroke="{{primary}}" stroke-width="2.2"/>
      <polygon points="180,16 186,24 180,32 174,24" fill="{{primary}}"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-frame-islamic-geometric",
    name: "Islamic Geometric Frame",
    decorativeCategory: "borders-frames",
    frameAdaptability: "corner-modular",
    tags: ["frame", "border", "islamic", "geometric", "nikah"],
    defaultPrimary: "#C8A96B",
    defaultSecondary: "#168A91",
    width: 360,
    height: 504,
    body: `
      <rect x="16" y="16" width="328" height="472" fill="none" stroke="{{primary}}" stroke-width="2"/>
      <rect x="26" y="26" width="308" height="452" fill="none" stroke="{{primary}}" stroke-width="1" stroke-dasharray="4 4"/>
      <g fill="none" stroke="{{primary}}" stroke-width="1.4">
        <rect x="16" y="16" width="24" height="24"/><rect x="16" y="16" width="24" height="24" transform="rotate(45 28 28)"/>
        <rect x="320" y="16" width="24" height="24"/><rect x="320" y="16" width="24" height="24" transform="rotate(45 332 28)"/>
        <rect x="16" y="464" width="24" height="24"/><rect x="16" y="464" width="24" height="24" transform="rotate(45 28 476)"/>
        <rect x="320" y="464" width="24" height="24"/><rect x="320" y="464" width="24" height="24" transform="rotate(45 332 476)"/>
      </g>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-frame-arabesque-floral",
    name: "Arabesque Floral Frame",
    decorativeCategory: "borders-frames",
    frameAdaptability: "proportional",
    tags: ["frame", "border", "arabesque", "floral", "nikah"],
    defaultPrimary: "#B89B5E",
    defaultSecondary: "#536B55",
    width: 360,
    height: 504,
    body: `
      <rect x="18" y="18" width="324" height="468" rx="12" fill="none" stroke="{{primary}}" stroke-width="2"/>
      <path d="M180 18 Q196 34 180 44 Q164 34 180 18 Z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="1.2"/>
      <path d="M180 486 Q196 470 180 460 Q164 470 180 486 Z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="1.2"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-frame-lantern",
    name: "Lantern Decorative Frame",
    decorativeCategory: "borders-frames",
    frameAdaptability: "proportional",
    tags: ["frame", "border", "lantern", "nikah", "walima"],
    defaultPrimary: "#D7B56D",
    defaultSecondary: "#101C3D",
    width: 360,
    height: 504,
    body: `
      <rect x="16" y="16" width="328" height="472" fill="none" stroke="{{primary}}" stroke-width="2"/>
      <line x1="56" y1="16" x2="56" y2="44" stroke="{{primary}}" stroke-width="1.4"/>
      <polygon points="48,44 64,44 66,62 56,72 46,62" fill="{{secondary}}" stroke="{{primary}}" stroke-width="1.5"/>
      <line x1="304" y1="16" x2="304" y2="44" stroke="{{primary}}" stroke-width="1.4"/>
      <polygon points="296,44 312,44 314,62 304,72 294,62" fill="{{secondary}}" stroke="{{primary}}" stroke-width="1.5"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-frame-bengali-terracotta",
    name: "Bengali Terracotta Frame",
    decorativeCategory: "borders-frames",
    frameAdaptability: "edge-repeatable",
    tags: ["frame", "border", "terracotta", "bengali", "bishnupur"],
    defaultPrimary: "#A84D32",
    defaultSecondary: "#59734A",
    width: 360,
    height: 504,
    body: `
      <rect x="14" y="14" width="332" height="476" fill="none" stroke="{{primary}}" stroke-width="2.6"/>
      <rect x="24" y="24" width="312" height="456" fill="none" stroke="{{secondary}}" stroke-width="1.2"/>
      <rect x="18" y="18" width="14" height="14" fill="{{primary}}"/><rect x="328" y="18" width="14" height="14" fill="{{primary}}"/>
      <rect x="18" y="472" width="14" height="14" fill="{{primary}}"/><rect x="328" y="472" width="14" height="14" fill="{{primary}}"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-frame-rose-floral",
    name: "Rose Floral Frame",
    decorativeCategory: "borders-frames",
    frameAdaptability: "corner-modular",
    tags: ["frame", "border", "rose", "floral", "blush"],
    defaultPrimary: "#D99BA8",
    defaultSecondary: "#75866C",
    width: 360,
    height: 504,
    body: `
      <rect x="18" y="18" width="324" height="468" rx="10" fill="none" stroke="{{primary}}" stroke-width="1.8"/>
      <circle cx="24" cy="24" r="10" fill="{{primary}}"/><circle cx="336" cy="24" r="10" fill="{{primary}}"/>
      <circle cx="24" cy="480" r="10" fill="{{primary}}"/><circle cx="336" cy="480" r="10" fill="{{primary}}"/>
      <ellipse cx="42" cy="20" rx="7" ry="3.5" fill="{{secondary}}"/><ellipse cx="318" cy="20" rx="7" ry="3.5" fill="{{secondary}}"/>
      <ellipse cx="42" cy="484" rx="7" ry="3.5" fill="{{secondary}}"/><ellipse cx="318" cy="484" rx="7" ry="3.5" fill="{{secondary}}"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-frame-botanical-leaf",
    name: "Botanical Leaf Frame",
    decorativeCategory: "borders-frames",
    frameAdaptability: "corner-modular",
    tags: ["frame", "border", "botanical", "leaf", "sage"],
    defaultPrimary: "#536B55",
    defaultSecondary: "#839B80",
    width: 360,
    height: 504,
    body: `
      <rect x="20" y="20" width="320" height="464" fill="none" stroke="{{primary}}" stroke-width="1.4"/>
      <g fill="{{secondary}}">
        <ellipse cx="32" cy="20" rx="8" ry="4" transform="rotate(-20 32 20)"/>
        <ellipse cx="328" cy="20" rx="8" ry="4" transform="rotate(20 328 20)"/>
        <ellipse cx="32" cy="484" rx="8" ry="4" transform="rotate(20 32 484)"/>
        <ellipse cx="328" cy="484" rx="8" ry="4" transform="rotate(-20 328 484)"/>
      </g>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-frame-vintage-baroque",
    name: "Vintage Baroque Frame",
    decorativeCategory: "borders-frames",
    frameAdaptability: "corner-modular",
    tags: ["frame", "border", "vintage", "baroque", "royal"],
    defaultPrimary: "#67513C",
    defaultSecondary: "#B69A61",
    width: 360,
    height: 504,
    body: `
      <rect x="16" y="16" width="328" height="472" rx="14" fill="none" stroke="{{secondary}}" stroke-width="2.4"/>
      <rect x="24" y="24" width="312" height="456" rx="10" fill="none" stroke="{{primary}}" stroke-width="1"/>
      <path d="M16 48 Q48 48 48 16 M344 48 Q312 48 312 16 M16 456 Q48 456 48 488 M344 456 Q312 456 312 488" fill="none" stroke="{{secondary}}" stroke-width="1.8"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-frame-art-deco",
    name: "Art Deco Ornamental Frame",
    decorativeCategory: "borders-frames",
    frameAdaptability: "corner-modular",
    tags: ["frame", "border", "art deco", "gold", "luxury"],
    defaultPrimary: "#D4AF37",
    defaultSecondary: "#F8E8BF",
    width: 360,
    height: 504,
    body: `
      <rect x="14" y="14" width="332" height="476" fill="none" stroke="{{primary}}" stroke-width="2.2"/>
      <rect x="24" y="24" width="312" height="456" fill="none" stroke="{{secondary}}" stroke-width="1"/>
      <path d="M14 48 L48 14 M312 14 L346 48 M14 456 L48 490 M312 490 L346 456" stroke="{{primary}}" stroke-width="1.8"/>
    `,
  }),
  makeDecorativeEntry({
    id: "dec-frame-royal-crest",
    name: "Elegant Royal Crest Frame",
    decorativeCategory: "borders-frames",
    frameAdaptability: "proportional",
    tags: ["frame", "border", "royal", "crest", "gold"],
    defaultPrimary: "#D4AF37",
    defaultSecondary: "#43265F",
    width: 360,
    height: 504,
    body: `
      <rect x="16" y="24" width="328" height="464" rx="8" fill="none" stroke="{{primary}}" stroke-width="2"/>
      <path d="M140 24 Q180 4 220 24" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2"/>
      <circle cx="180" cy="14" r="5" fill="{{primary}}"/>
    `,
  }),
];
