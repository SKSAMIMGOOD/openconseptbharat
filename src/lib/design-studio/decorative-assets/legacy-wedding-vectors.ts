/**
 * Pure definitions for the 17 existing wedding-ornaments.ts vector motifs.
 * Isolated here so both vector-library.ts and wedding-ornaments.ts can
 * reference them without circular imports.
 */

import type { VectorElementDefinition } from "../vector-library.ts";

export const CUSTOM_WEDDING_VECTORS: Record<string, VectorElementDefinition> = {
  "orn-ganesha": {
    id: "orn-ganesha",
    name: "Stylized Ganesha Motif",
    category: "wedding-traditional",
    tags: ["ganesha", "hindu", "auspicious"],
    defaultPrimary: "#D4AF37",
    defaultSecondary: "#FFF4DC",
    width: 100,
    height: 100,
    body: `
      <circle cx="50" cy="50" r="44" fill="none" stroke="{{primary}}" stroke-width="1.5" stroke-dasharray="3 3" opacity="0.55"/>
      <path d="M36 26 L50 12 L64 26 Z" fill="{{primary}}"/>
      <path d="M30 42 C22 40 18 52 26 58 C30 61 34 55 34 46 Z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2"/>
      <path d="M70 42 C78 40 82 52 74 58 C70 61 66 55 66 46 Z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2"/>
      <circle cx="50" cy="45" r="15" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2.2"/>
      <path d="M47 48 C47 62 52 74 62 72 C65 71 65 66 61 66 C56 66 54 58 54 48" fill="none" stroke="{{primary}}" stroke-width="4" stroke-linecap="round"/>
      <circle cx="44" cy="41" r="1.8" fill="{{primary}}"/>
      <circle cx="56" cy="41" r="1.8" fill="{{primary}}"/>
      <path d="M46 34 L54 34 M50 31 L50 37" stroke="{{primary}}" stroke-width="1.8" stroke-linecap="round"/>
    `,
  },
  "orn-lotus": {
    id: "orn-lotus",
    name: "Sacred Lotus",
    category: "wedding-traditional",
    tags: ["lotus", "floral", "indian"],
    defaultPrimary: "#C6A15B",
    defaultSecondary: "#FFF3D6",
    width: 120,
    height: 80,
    body: `
      <path d="M60 12 C68 28 68 46 60 58 C52 46 52 28 60 12 Z" fill="{{primary}}"/>
      <path d="M60 58 C46 50 36 36 38 22 C48 28 56 42 60 58 Z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="1.8"/>
      <path d="M60 58 C74 50 84 36 82 22 C72 28 64 42 60 58 Z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="1.8"/>
      <path d="M60 58 C38 56 22 46 18 34 C30 34 46 44 60 58 Z" fill="{{primary}}" opacity="0.75"/>
      <path d="M60 58 C82 56 98 46 102 34 C90 34 74 44 60 58 Z" fill="{{primary}}" opacity="0.75"/>
      <path d="M26 64 Q60 72 94 64" fill="none" stroke="{{primary}}" stroke-width="2" stroke-linecap="round"/>
    `,
  },
  "orn-mango-toran": {
    id: "orn-mango-toran",
    name: "Mango Leaf Toran",
    category: "wedding-traditional",
    tags: ["toran", "mango", "marigold"],
    defaultPrimary: "#527344",
    defaultSecondary: "#E99A21",
    width: 300,
    height: 48,
    body: `
      <path d="M10 8 Q150 22 290 8" fill="none" stroke="{{secondary}}" stroke-width="2.5"/>
      <path d="M30 12 Q24 28 30 40 Q36 28 30 12 Z" fill="{{primary}}"/>
      <path d="M70 15 Q64 31 70 43 Q76 31 70 15 Z" fill="{{primary}}"/>
      <path d="M110 17 Q104 33 110 45 Q116 33 110 17 Z" fill="{{primary}}"/>
      <path d="M150 18 Q144 34 150 46 Q156 34 150 18 Z" fill="{{primary}}"/>
      <path d="M190 17 Q184 33 190 45 Q196 33 190 17 Z" fill="{{primary}}"/>
      <path d="M230 15 Q224 31 230 43 Q236 31 230 15 Z" fill="{{primary}}"/>
      <path d="M270 12 Q264 28 270 40 Q276 28 270 12 Z" fill="{{primary}}"/>
      <circle cx="50" cy="14" r="6" fill="{{secondary}}"/>
      <circle cx="90" cy="17" r="6" fill="{{secondary}}"/>
      <circle cx="130" cy="18" r="7" fill="{{secondary}}"/>
      <circle cx="170" cy="18" r="7" fill="{{secondary}}"/>
      <circle cx="210" cy="17" r="6" fill="{{secondary}}"/>
      <circle cx="250" cy="14" r="6" fill="{{secondary}}"/>
    `,
  },
  "orn-marigold-garland": {
    id: "orn-marigold-garland",
    name: "Marigold Garland Accent",
    category: "wedding-traditional",
    tags: ["marigold", "garland", "festive"],
    defaultPrimary: "#E99A21",
    defaultSecondary: "#527344",
    width: 60,
    height: 140,
    body: `
      <line x1="30" y1="4" x2="30" y2="122" stroke="{{secondary}}" stroke-width="2"/>
      <circle cx="30" cy="18" r="10" fill="{{primary}}"/>
      <circle cx="30" cy="44" r="11" fill="{{primary}}"/>
      <circle cx="30" cy="70" r="11" fill="{{primary}}"/>
      <circle cx="30" cy="96" r="10" fill="{{primary}}"/>
      <path d="M22 114 L30 132 L38 114 Z" fill="{{secondary}}"/>
      <circle cx="30" cy="18" r="4" fill="#FFF8E7" opacity="0.5"/>
      <circle cx="30" cy="44" r="4" fill="#FFF8E7" opacity="0.5"/>
      <circle cx="30" cy="70" r="4" fill="#FFF8E7" opacity="0.5"/>
      <circle cx="30" cy="96" r="4" fill="#FFF8E7" opacity="0.5"/>
    `,
  },
  "orn-peacock": {
    id: "orn-peacock",
    name: "Royal Peacock Motif",
    category: "wedding-traditional",
    tags: ["peacock", "feather", "heritage"],
    defaultPrimary: "#D4AF37",
    defaultSecondary: "#12645C",
    width: 120,
    height: 90,
    body: `
      <path d="M60 76 C44 68 38 50 48 36 C54 28 60 24 60 14 C60 24 66 28 72 36 C82 50 76 68 60 76 Z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2"/>
      <path d="M44 66 C26 62 16 44 24 28 C34 38 42 52 44 66 Z" fill="{{primary}}" opacity="0.85"/>
      <path d="M76 66 C94 62 104 44 96 28 C86 38 78 52 76 66 Z" fill="{{primary}}" opacity="0.85"/>
      <circle cx="32" cy="40" r="4" fill="{{secondary}}" stroke="{{primary}}" stroke-width="1.2"/>
      <circle cx="88" cy="40" r="4" fill="{{secondary}}" stroke="{{primary}}" stroke-width="1.2"/>
      <circle cx="60" cy="44" r="5" fill="{{primary}}"/>
      <path d="M56 16 L60 8 L64 16" fill="none" stroke="{{primary}}" stroke-width="1.8"/>
    `,
  },
  "orn-mandap-arch": {
    id: "orn-mandap-arch",
    name: "Royal Mandap Arch",
    category: "wedding-traditional",
    tags: ["mandap", "arch", "pavilion"],
    defaultPrimary: "#C9A45C",
    defaultSecondary: "#E9D3A5",
    width: 280,
    height: 90,
    body: `
      <path d="M16 84 L16 46 Q46 14 140 12 Q234 14 264 46 L264 84" fill="none" stroke="{{primary}}" stroke-width="2.5"/>
      <path d="M26 84 L26 50 Q54 24 140 22 Q226 24 254 50 L254 84" fill="none" stroke="{{secondary}}" stroke-width="1.2"/>
      <circle cx="140" cy="14" r="6" fill="{{primary}}"/>
      <circle cx="80" cy="24" r="3.5" fill="{{secondary}}"/>
      <circle cx="200" cy="24" r="3.5" fill="{{secondary}}"/>
    `,
  },
  "orn-crescent-lantern": {
    id: "orn-crescent-lantern",
    name: "Crescent & Lantern",
    category: "wedding-traditional",
    tags: ["crescent", "lantern", "nikah"],
    defaultPrimary: "#D4AF37",
    defaultSecondary: "#FFF8E7",
    width: 100,
    height: 100,
    body: `
      <path d="M56 16 A24 24 0 1 0 76 54 A19 19 0 1 1 56 16 Z" fill="{{primary}}"/>
      <line x1="50" y1="42" x2="50" y2="54" stroke="{{primary}}" stroke-width="1.5"/>
      <polygon points="42,56 58,56 62,74 50,86 38,74" fill="{{secondary}}" stroke="{{primary}}" stroke-width="1.8"/>
      <circle cx="50" cy="68" r="3.5" fill="{{primary}}"/>
    `,
  },
  "orn-arabesque-arch": {
    id: "orn-arabesque-arch",
    name: "Arabesque Arch",
    category: "wedding-traditional",
    tags: ["arabesque", "arch", "nikah", "islamic"],
    defaultPrimary: "#B89B5E",
    defaultSecondary: "#536B55",
    width: 280,
    height: 84,
    body: `
      <path d="M20 80 L20 52 C20 26 88 26 140 8 C192 26 260 26 260 52 L260 80" fill="none" stroke="{{primary}}" stroke-width="2.2"/>
      <path d="M30 80 L30 54 C30 34 92 34 140 18 C188 34 250 34 250 54 L250 80" fill="none" stroke="{{secondary}}" stroke-width="1" opacity="0.7"/>
      <polygon points="140,4 145,10 140,16 135,10" fill="{{primary}}"/>
    `,
  },
  "orn-islamic-star": {
    id: "orn-islamic-star",
    name: "Geometric Eight-Point Star",
    category: "wedding-traditional",
    tags: ["geometric", "star", "tile", "nikah"],
    defaultPrimary: "#D7B56D",
    defaultSecondary: "#101C3D",
    width: 80,
    height: 80,
    body: `
      <rect x="20" y="20" width="40" height="40" fill="none" stroke="{{primary}}" stroke-width="1.8"/>
      <rect x="20" y="20" width="40" height="40" transform="rotate(45 40 40)" fill="none" stroke="{{primary}}" stroke-width="1.8"/>
      <circle cx="40" cy="40" r="8" fill="{{primary}}" opacity="0.35"/>
      <circle cx="40" cy="40" r="3" fill="{{primary}}"/>
    `,
  },
  "orn-topor-mukut": {
    id: "orn-topor-mukut",
    name: "Topor & Mukut Motif",
    category: "wedding-traditional",
    tags: ["topor", "mukut", "bengali"],
    defaultPrimary: "#D0A65E",
    defaultSecondary: "#F9EEDB",
    width: 140,
    height: 80,
    body: `
      <path d="M32 64 L38 30 L50 14 L62 30 L68 64 Z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2"/>
      <path d="M74 64 C74 44 88 32 106 32 C114 32 118 44 114 64 Z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2"/>
      <line x1="24" y1="66" x2="120" y2="66" stroke="{{primary}}" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="50" cy="12" r="3.5" fill="{{primary}}"/>
      <circle cx="98" cy="28" r="3.5" fill="{{primary}}"/>
    `,
  },
  "orn-alpana-corner": {
    id: "orn-alpana-corner",
    name: "Bengali Alpana Corner",
    category: "wedding-traditional",
    tags: ["alpana", "bengali", "corner"],
    defaultPrimary: "#FFF8E9",
    defaultSecondary: "#C8A45D",
    width: 90,
    height: 90,
    body: `
      <path d="M8 8 L78 8 M8 8 L8 78" stroke="{{primary}}" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M8 8 Q40 12 48 48 Q12 40 8 8 Z" fill="none" stroke="{{secondary}}" stroke-width="1.6"/>
      <circle cx="24" cy="24" r="3.5" fill="{{primary}}"/>
      <circle cx="52" cy="14" r="2.5" fill="{{secondary}}"/>
      <circle cx="14" cy="52" r="2.5" fill="{{secondary}}"/>
      <circle cx="68" cy="14" r="2" fill="{{primary}}"/>
      <circle cx="14" cy="68" r="2" fill="{{primary}}"/>
    `,
  },
  "orn-rose-corner": {
    id: "orn-rose-corner",
    name: "Rose Floral Corner",
    category: "wedding-traditional",
    tags: ["rose", "floral", "corner"],
    defaultPrimary: "#D99BA8",
    defaultSecondary: "#75866C",
    width: 90,
    height: 90,
    body: `
      <path d="M12 72 Q22 36 52 22" fill="none" stroke="{{secondary}}" stroke-width="2" stroke-linecap="round"/>
      <path d="M22 48 Q10 40 14 30 Q26 36 22 48 Z" fill="{{secondary}}"/>
      <path d="M40 28 Q46 14 58 18 Q52 30 40 28 Z" fill="{{secondary}}"/>
      <circle cx="26" cy="26" r="12" fill="{{primary}}"/>
      <path d="M20 26 C20 20 32 20 32 26 C32 31 22 31 22 25" fill="none" stroke="#FFF6F4" stroke-width="1.6" stroke-linecap="round"/>
    `,
  },
  "orn-eucalyptus-branch": {
    id: "orn-eucalyptus-branch",
    name: "Eucalyptus Branch",
    category: "wedding-traditional",
    tags: ["eucalyptus", "botanical", "leaf"],
    defaultPrimary: "#839B80",
    defaultSecondary: "#536B55",
    width: 100,
    height: 120,
    body: `
      <path d="M20 108 Q44 64 78 14" fill="none" stroke="{{secondary}}" stroke-width="2" stroke-linecap="round"/>
      <ellipse cx="30" cy="86" rx="10" ry="6" transform="rotate(-35 30 86)" fill="{{primary}}"/>
      <ellipse cx="46" cy="84" rx="10" ry="6" transform="rotate(20 46 84)" fill="{{primary}}"/>
      <ellipse cx="42" cy="60" rx="10" ry="6" transform="rotate(-35 42 60)" fill="{{primary}}"/>
      <ellipse cx="60" cy="56" rx="10" ry="6" transform="rotate(25 60 56)" fill="{{primary}}"/>
      <ellipse cx="56" cy="36" rx="9" ry="5" transform="rotate(-30 56 36)" fill="{{primary}}"/>
      <ellipse cx="72" cy="32" rx="8" ry="5" transform="rotate(20 72 32)" fill="{{primary}}"/>
    `,
  },
  "orn-lavender-sprig": {
    id: "orn-lavender-sprig",
    name: "Lavender Floral Sprig",
    category: "wedding-traditional",
    tags: ["lavender", "floral", "purple"],
    defaultPrimary: "#A58BC5",
    defaultSecondary: "#69567F",
    width: 80,
    height: 120,
    body: `
      <line x1="40" y1="112" x2="40" y2="24" stroke="{{secondary}}" stroke-width="1.8" stroke-linecap="round"/>
      <ellipse cx="40" cy="20" rx="5" ry="7" fill="{{primary}}"/>
      <ellipse cx="32" cy="34" rx="5" ry="7" transform="rotate(-25 32 34)" fill="{{primary}}"/>
      <ellipse cx="48" cy="34" rx="5" ry="7" transform="rotate(25 48 34)" fill="{{primary}}"/>
      <ellipse cx="31" cy="50" rx="5" ry="7" transform="rotate(-25 31 50)" fill="{{primary}}"/>
      <ellipse cx="49" cy="50" rx="5" ry="7" transform="rotate(25 49 50)" fill="{{primary}}"/>
      <ellipse cx="32" cy="66" rx="5" ry="7" transform="rotate(-25 32 66)" fill="{{primary}}"/>
      <ellipse cx="48" cy="66" rx="5" ry="7" transform="rotate(25 48 66)" fill="{{primary}}"/>
    `,
  },
  "orn-tropical-leaf": {
    id: "orn-tropical-leaf",
    name: "Tropical Foliage & Blossom",
    category: "wedding-traditional",
    tags: ["tropical", "botanical", "blossom"],
    defaultPrimary: "#D3B577",
    defaultSecondary: "#FFF9EC",
    width: 100,
    height: 100,
    body: `
      <path d="M14 86 Q44 48 82 18" fill="none" stroke="{{primary}}" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M26 70 Q12 52 24 38 Q36 50 26 70 Z" fill="{{primary}}" opacity="0.8"/>
      <path d="M46 52 Q34 32 48 20 Q60 36 46 52 Z" fill="{{primary}}" opacity="0.85"/>
      <path d="M60 44 Q78 36 86 48 Q72 60 60 44 Z" fill="{{primary}}" opacity="0.75"/>
      <circle cx="34" cy="34" r="7" fill="{{secondary}}"/>
      <circle cx="34" cy="34" r="2.5" fill="{{primary}}"/>
    `,
  },
  "orn-artdeco-corner": {
    id: "orn-artdeco-corner",
    name: "Art Deco Geometric Corner",
    category: "wedding-traditional",
    tags: ["art-deco", "luxury", "geometric"],
    defaultPrimary: "#D4AF37",
    defaultSecondary: "#F8E8BF",
    width: 80,
    height: 80,
    body: `
      <path d="M8 72 L8 8 L72 8" fill="none" stroke="{{primary}}" stroke-width="2.5"/>
      <path d="M16 64 L16 16 L64 16" fill="none" stroke="{{primary}}" stroke-width="1.2"/>
      <path d="M8 32 L32 8 M8 48 L48 8" stroke="{{secondary}}" stroke-width="1.2" opacity="0.85"/>
      <rect x="12" y="12" width="8" height="8" fill="{{primary}}"/>
    `,
  },
  "orn-ornate-divider": {
    id: "orn-ornate-divider",
    name: "Ornamental Wedding Divider",
    category: "wedding-traditional",
    tags: ["divider", "ornament", "flourish"],
    defaultPrimary: "#D4AF37",
    defaultSecondary: "#FFF4DC",
    width: 240,
    height: 24,
    body: `
      <line x1="12" y1="12" x2="100" y2="12" stroke="{{primary}}" stroke-width="1.5"/>
      <line x1="140" y1="12" x2="228" y2="12" stroke="{{primary}}" stroke-width="1.5"/>
      <polygon points="120,4 128,12 120,20 112,12" fill="{{primary}}"/>
      <circle cx="104" cy="12" r="2.5" fill="{{secondary}}" stroke="{{primary}}" stroke-width="1"/>
      <circle cx="136" cy="12" r="2.5" fill="{{secondary}}" stroke="{{primary}}" stroke-width="1"/>
    `,
  },
};
