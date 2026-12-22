/**
 * Design Studio — Wedding Decorative Theme Registry (23 Themes)
 *
 * Reusable, lightweight decorative themes derived from the Phase 4
 * redesigned traditional & luxury wedding templates.
 * Themes reference existing SVG assets by stable ID and never duplicate SVG
 * markup or store full replacement DesignDocuments.
 */

import type { PageBackgroundConfig } from "../../../types/design-studio.ts";

export type WeddingThemeCategoryId =
  | "hindu-traditional"
  | "muslim-traditional"
  | "bengali-traditional"
  | "floral-botanical"
  | "royal-luxury";

export interface WeddingThemeCategoryMeta {
  id: WeddingThemeCategoryId;
  label: string;
}

export const WEDDING_THEME_CATEGORIES: readonly WeddingThemeCategoryMeta[] = [
  { id: "hindu-traditional", label: "Hindu Traditional" },
  { id: "muslim-traditional", label: "Muslim Traditional" },
  { id: "bengali-traditional", label: "Bengali Traditional" },
  { id: "floral-botanical", label: "Floral & Botanical" },
  { id: "royal-luxury", label: "Royal & Luxury" },
] as const;

export interface WeddingDecorativeThemePalette {
  primary: string;
  secondary: string;
  background: string;
  outerFrameColor: string;
  innerFrameColor: string;
  headingColor: string;
  bodyColor: string;
  accentColor: string;
}

export interface WeddingDecorativeTheme {
  id: string;
  name: string;
  category: WeddingThemeCategoryId;
  description: string;
  tags: string[];
  sourceTemplateId?: string;
  palette: WeddingDecorativeThemePalette;
  background: PageBackgroundConfig;
  frame: {
    outerStroke: string;
    outerWidth: number;
    innerStroke: string;
    innerWidth: number;
    cornerRadius?: number;
  };
  headerOrnament: {
    ornamentId: string;
    width: number;
    height: number;
    opacity?: number;
  };
  footerOrnament: {
    ornamentId: string;
    width: number;
    height: number;
    opacity?: number;
  };
  cornerOrnament: {
    ornamentId: string;
    size: number;
    inset: number;
    opacity?: number;
  };
  dividerOrnament: {
    ornamentId: string;
    width: number;
    height: number;
    opacity?: number;
  };
}

export const WEDDING_DECORATIVE_THEMES: readonly WeddingDecorativeTheme[] = [
  // =========================================================================
  // HINDU TRADITIONAL (6)
  // =========================================================================
  {
    id: "theme-hindu-marigold-heritage",
    name: "Marigold Heritage",
    category: "hindu-traditional",
    sourceTemplateId: "wed-hindu-marigold-toran",
    description:
      "Warm ivory backdrop with festive marigold toran, mango leaf corners, and Mangal Kalash accents.",
    tags: ["hindu", "marigold", "toran", "kalash", "mango leaf", "festive"],
    palette: {
      primary: "#E88B1A",
      secondary: "#3E7A3E",
      background: "#FFFAEE",
      outerFrameColor: "#D97706",
      innerFrameColor: "#3E7A3E",
      headingColor: "#9A3412",
      bodyColor: "#3F2A1D",
      accentColor: "#B45309",
    },
    background: { type: "solid", color: "#FFFAEE" },
    frame: { outerStroke: "#D97706", outerWidth: 2, innerStroke: "#3E7A3E", innerWidth: 1 },
    headerOrnament: { ornamentId: "dec-hindu-multi-tier-toran", width: 280, height: 50 },
    footerOrnament: { ornamentId: "dec-hindu-detailed-kalash", width: 46, height: 50 },
    cornerOrnament: { ornamentId: "dec-corner-mango-leaf", size: 42, inset: 14 },
    dividerOrnament: { ornamentId: "dec-div-marigold", width: 196, height: 22 },
  },
  {
    id: "theme-hindu-vedic-crimson",
    name: "Vedic Crimson",
    category: "hindu-traditional",
    sourceTemplateId: "wed-hindu-divine-ganesh",
    description:
      "Deep crimson and antique gold ceremonial frame with Ganesha medallion and paisley corners.",
    tags: ["hindu", "crimson", "vedic", "ganesha", "gold", "paisley"],
    palette: {
      primary: "#D4AF37",
      secondary: "#FFF3D6",
      background: "#8B1728",
      outerFrameColor: "#D4AF37",
      innerFrameColor: "#F3D98B",
      headingColor: "#FFF3D6",
      bodyColor: "#FCECD2",
      accentColor: "#EAB308",
    },
    background: { type: "solid", color: "#8B1728" },
    frame: { outerStroke: "#D4AF37", outerWidth: 2, innerStroke: "#F3D98B", innerWidth: 1 },
    headerOrnament: { ornamentId: "dec-hindu-ganesha-medallion", width: 56, height: 56 },
    footerOrnament: { ornamentId: "dec-hindu-lotus-diya", width: 64, height: 42 },
    cornerOrnament: { ornamentId: "dec-corner-paisley", size: 44, inset: 14 },
    dividerOrnament: { ornamentId: "dec-div-paisley-flourish", width: 188, height: 22 },
  },
  {
    id: "theme-hindu-peacock-celebration",
    name: "Peacock Celebration",
    category: "hindu-traditional",
    sourceTemplateId: "wed-hindu-peacock-heritage",
    description:
      "Ivory, peacock teal, and royal gold framing with peacock feather corners and lotus ornaments.",
    tags: ["hindu", "peacock", "teal", "gold", "lotus", "feather"],
    palette: {
      primary: "#12645C",
      secondary: "#D4AF37",
      background: "#FCF9F0",
      outerFrameColor: "#12645C",
      innerFrameColor: "#D4AF37",
      headingColor: "#0F4C46",
      bodyColor: "#1E3A38",
      accentColor: "#B78B28",
    },
    background: { type: "solid", color: "#FCF9F0" },
    frame: { outerStroke: "#12645C", outerWidth: 2, innerStroke: "#D4AF37", innerWidth: 1.1 },
    headerOrnament: { ornamentId: "dec-hindu-peacock-fan", width: 84, height: 52 },
    footerOrnament: { ornamentId: "dec-floral-lotus-cluster", width: 76, height: 44 },
    cornerOrnament: { ornamentId: "dec-corner-peacock", size: 46, inset: 14 },
    dividerOrnament: { ornamentId: "dec-div-lotus", width: 192, height: 20 },
  },
  {
    id: "theme-hindu-sacred-mandap",
    name: "Sacred Mandap",
    category: "hindu-traditional",
    sourceTemplateId: "wed-hindu-royal-mandap",
    description:
      "Cream and burgundy palette framed with traditional wedding canopy, mandala corners, and temple bells.",
    tags: ["hindu", "mandap", "burgundy", "canopy", "bells", "traditional"],
    palette: {
      primary: "#72263E",
      secondary: "#C9A45C",
      background: "#FDF6E9",
      outerFrameColor: "#72263E",
      innerFrameColor: "#C9A45C",
      headingColor: "#72263E",
      bodyColor: "#3D1F28",
      accentColor: "#A67C32",
    },
    background: { type: "solid", color: "#FDF6E9" },
    frame: { outerStroke: "#72263E", outerWidth: 2, innerStroke: "#C9A45C", innerWidth: 1 },
    headerOrnament: { ornamentId: "dec-hindu-ceremonial-canopy", width: 180, height: 54 },
    footerOrnament: { ornamentId: "dec-hindu-mandap-pillars", width: 120, height: 46 },
    cornerOrnament: { ornamentId: "dec-corner-lotus", size: 44, inset: 14 },
    dividerOrnament: { ornamentId: "dec-div-paisley-flourish", width: 188, height: 22 },
  },
  {
    id: "theme-hindu-lotus-blessings",
    name: "Lotus Blessings",
    category: "hindu-traditional",
    sourceTemplateId: "wed-hindu-shubh-mangal",
    description:
      "Soft ivory and rose-crimson invitation adorned with lotus floral clusters and Mangal Kalash.",
    tags: ["hindu", "lotus", "kalash", "pink", "ivory", "shubh"],
    palette: {
      primary: "#A52B35",
      secondary: "#C6A15B",
      background: "#FFF7F4",
      outerFrameColor: "#A52B35",
      innerFrameColor: "#C6A15B",
      headingColor: "#8C1E28",
      bodyColor: "#4A2327",
      accentColor: "#B88A38",
    },
    background: { type: "solid", color: "#FFF7F4" },
    frame: { outerStroke: "#A52B35", outerWidth: 1.8, innerStroke: "#C6A15B", innerWidth: 1 },
    headerOrnament: { ornamentId: "dec-hindu-detailed-kalash", width: 48, height: 52 },
    footerOrnament: { ornamentId: "dec-floral-lotus-cluster", width: 82, height: 46 },
    cornerOrnament: { ornamentId: "dec-corner-lotus", size: 44, inset: 14 },
    dividerOrnament: { ornamentId: "dec-div-lotus", width: 192, height: 20 },
  },
  {
    id: "theme-hindu-golden-temple",
    name: "Golden Temple Heritage",
    category: "hindu-traditional",
    sourceTemplateId: "wed-hindu-royal-vivah",
    description:
      "Antique gold and warm cream ornamental temple frame with sacred Om emblem and temple bells.",
    tags: ["hindu", "temple", "gold", "om", "bells", "royal vivah"],
    palette: {
      primary: "#B48327",
      secondary: "#7A1C24",
      background: "#FFF6E0",
      outerFrameColor: "#B48327",
      innerFrameColor: "#7A1C24",
      headingColor: "#7A1C24",
      bodyColor: "#422719",
      accentColor: "#9A6B16",
    },
    background: { type: "solid", color: "#FFF6E0" },
    frame: { outerStroke: "#B48327", outerWidth: 2.2, innerStroke: "#7A1C24", innerWidth: 1 },
    headerOrnament: { ornamentId: "dec-hindu-om-emblem", width: 48, height: 48 },
    footerOrnament: { ornamentId: "dec-hindu-temple-bell", width: 58, height: 48 },
    cornerOrnament: { ornamentId: "dec-corner-royal-filigree", size: 46, inset: 14 },
    dividerOrnament: { ornamentId: "dec-div-royal-filigree", width: 196, height: 20 },
  },

  // =========================================================================
  // MUSLIM TRADITIONAL (6)
  // =========================================================================
  {
    id: "theme-muslim-emerald-mehrab",
    name: "Emerald Mehrab",
    category: "muslim-traditional",
    sourceTemplateId: "wed-muslim-emerald-nikah",
    description:
      "Deep emerald and burnished gold theme with Mehrab arch, Fanous lanterns, and arabesque borders.",
    tags: ["muslim", "nikah", "emerald", "mehrab", "lantern", "gold"],
    palette: {
      primary: "#D4AF37",
      secondary: "#FFF8E7",
      background: "#064E3B",
      outerFrameColor: "#D4AF37",
      innerFrameColor: "#A7F3D0",
      headingColor: "#FFF8E7",
      bodyColor: "#ECFDF5",
      accentColor: "#FCD34D",
    },
    background: { type: "solid", color: "#064E3B" },
    frame: { outerStroke: "#D4AF37", outerWidth: 2, innerStroke: "#93C5AA", innerWidth: 0.9 },
    headerOrnament: { ornamentId: "dec-muslim-mehrab-arch", width: 120, height: 56 },
    footerOrnament: { ornamentId: "dec-muslim-fanous-lantern", width: 44, height: 54 },
    cornerOrnament: { ornamentId: "dec-corner-arabesque", size: 46, inset: 14 },
    dividerOrnament: { ornamentId: "dec-div-islamic-geometric", width: 196, height: 20 },
  },
  {
    id: "theme-muslim-crescent-celebration",
    name: "Crescent Celebration",
    category: "muslim-traditional",
    sourceTemplateId: "wed-muslim-midnight-nikah",
    description:
      "Midnight navy and gold crescent medallion composition with double lanterns and Mughal floral corners.",
    tags: ["muslim", "nikah", "crescent", "navy", "midnight", "lantern"],
    palette: {
      primary: "#D7B56D",
      secondary: "#F8F4E8",
      background: "#101C3D",
      outerFrameColor: "#D7B56D",
      innerFrameColor: "#64748B",
      headingColor: "#F8E7B9",
      bodyColor: "#E2E8F0",
      accentColor: "#D7B56D",
    },
    background: { type: "solid", color: "#101C3D" },
    frame: { outerStroke: "#D7B56D", outerWidth: 1.8, innerStroke: "#8B7340", innerWidth: 0.9 },
    headerOrnament: { ornamentId: "dec-muslim-crescent-medallion", width: 56, height: 56 },
    footerOrnament: { ornamentId: "dec-muslim-double-lanterns", width: 76, height: 52 },
    cornerOrnament: { ornamentId: "dec-corner-mughal-floral", size: 46, inset: 14 },
    dividerOrnament: { ornamentId: "dec-div-arabesque", width: 196, height: 20 },
  },
  {
    id: "theme-muslim-mughal-jali",
    name: "Mughal Jali",
    category: "muslim-traditional",
    sourceTemplateId: "wed-muslim-turquoise-heritage",
    description:
      "Warm ivory and turquoise palette with Mughal Jali latticework and twelve-point geometric rosettes.",
    tags: ["muslim", "mughal", "jali", "turquoise", "rosette", "geometric"],
    palette: {
      primary: "#137B82",
      secondary: "#C8A96B",
      background: "#FAF8F2",
      outerFrameColor: "#137B82",
      innerFrameColor: "#C8A96B",
      headingColor: "#0E5D63",
      bodyColor: "#243B3E",
      accentColor: "#B38E47",
    },
    background: { type: "solid", color: "#FAF8F2" },
    frame: { outerStroke: "#137B82", outerWidth: 1.8, innerStroke: "#C8A96B", innerWidth: 1 },
    headerOrnament: { ornamentId: "dec-muslim-mughal-jali", width: 120, height: 50 },
    footerOrnament: { ornamentId: "dec-muslim-12pt-rosette", width: 48, height: 48 },
    cornerOrnament: { ornamentId: "dec-corner-islamic-geometric", size: 44, inset: 14 },
    dividerOrnament: { ornamentId: "dec-div-islamic-geometric", width: 196, height: 20 },
  },
  {
    id: "theme-muslim-ivory-arabesque",
    name: "Ivory Arabesque",
    category: "muslim-traditional",
    sourceTemplateId: "wed-muslim-noor-nikah",
    description:
      "Soft ivory and antique gold theme with Nikah arch, arabesque spandrels, and Mughal floral medallion.",
    tags: ["muslim", "arabesque", "ivory", "noor", "nikah", "gold"],
    palette: {
      primary: "#B89B5E",
      secondary: "#536B55",
      background: "#FFF9EE",
      outerFrameColor: "#B89B5E",
      innerFrameColor: "#536B55",
      headingColor: "#6B5228",
      bodyColor: "#3B4A3C",
      accentColor: "#9A7B3E",
    },
    background: { type: "solid", color: "#FFF9EE" },
    frame: { outerStroke: "#B89B5E", outerWidth: 1.8, innerStroke: "#536B55", innerWidth: 0.9 },
    headerOrnament: { ornamentId: "dec-muslim-nikah-header-arch", width: 136, height: 56 },
    footerOrnament: { ornamentId: "dec-muslim-floral-medallion", width: 56, height: 48 },
    cornerOrnament: { ornamentId: "dec-corner-arabesque", size: 46, inset: 14 },
    dividerOrnament: { ornamentId: "dec-div-arabesque", width: 192, height: 20 },
  },
  {
    id: "theme-muslim-royal-nikah",
    name: "Royal Nikah",
    category: "muslim-traditional",
    sourceTemplateId: "wed-muslim-royal-walima",
    description:
      "Deep burgundy and gold Walima & Nikah theme with mosque dome silhouette and double lanterns.",
    tags: ["muslim", "walima", "royal", "burgundy", "gold", "dome"],
    palette: {
      primary: "#D4AF37",
      secondary: "#FFF4DF",
      background: "#6D1838",
      outerFrameColor: "#D4AF37",
      innerFrameColor: "#F3D78A",
      headingColor: "#FFF4DF",
      bodyColor: "#FDEBD2",
      accentColor: "#D4AF37",
    },
    background: { type: "solid", color: "#6D1838" },
    frame: { outerStroke: "#D4AF37", outerWidth: 2, innerStroke: "#F3D78A", innerWidth: 0.9 },
    headerOrnament: { ornamentId: "dec-muslim-mosque-dome", width: 120, height: 54 },
    footerOrnament: { ornamentId: "dec-muslim-double-lanterns", width: 76, height: 50 },
    cornerOrnament: { ornamentId: "dec-corner-mughal-floral", size: 46, inset: 14 },
    dividerOrnament: { ornamentId: "dec-div-royal-filigree", width: 196, height: 20 },
  },
  {
    id: "theme-muslim-islamic-geometry",
    name: "Islamic Geometry",
    category: "muslim-traditional",
    sourceTemplateId: "wed-muslim-ivory-serenity",
    description:
      "Crisp ivory, sage, and gold theme showcasing eight-point and twelve-point Islamic geometric stars.",
    tags: ["muslim", "geometry", "star", "tile", "rosette", "ivory"],
    palette: {
      primary: "#2F6B5D",
      secondary: "#B79B68",
      background: "#FAF8F1",
      outerFrameColor: "#2F6B5D",
      innerFrameColor: "#B79B68",
      headingColor: "#224F44",
      bodyColor: "#334742",
      accentColor: "#A0824E",
    },
    background: { type: "solid", color: "#FAF8F1" },
    frame: { outerStroke: "#2F6B5D", outerWidth: 1.8, innerStroke: "#B79B68", innerWidth: 1 },
    headerOrnament: { ornamentId: "dec-muslim-8pt-tile", width: 54, height: 54 },
    footerOrnament: { ornamentId: "dec-muslim-12pt-rosette", width: 50, height: 50 },
    cornerOrnament: { ornamentId: "dec-corner-islamic-geometric", size: 44, inset: 14 },
    dividerOrnament: { ornamentId: "dec-div-islamic-geometric", width: 196, height: 20 },
  },

  // =========================================================================
  // BENGALI TRADITIONAL (4)
  // =========================================================================
  {
    id: "theme-bengali-lal-alpana",
    name: "Lal Alpana",
    category: "bengali-traditional",
    sourceTemplateId: "wed-bengali-shubho-bibaho",
    description:
      "Classic Bengali crimson and cream theme with Shankha-Pola crest, Alpana corners, and lotus-alpana bar.",
    tags: ["bengali", "alpana", "lal", "shankha", "pola", "shubho bibaho"],
    palette: {
      primary: "#9E1B2B",
      secondary: "#C8A45D",
      background: "#FFF8EC",
      outerFrameColor: "#9E1B2B",
      innerFrameColor: "#C8A45D",
      headingColor: "#8A1424",
      bodyColor: "#3E1B20",
      accentColor: "#B08238",
    },
    background: { type: "solid", color: "#FFF8EC" },
    frame: { outerStroke: "#9E1B2B", outerWidth: 2, innerStroke: "#C8A45D", innerWidth: 1 },
    headerOrnament: { ornamentId: "dec-bengali-shankha-pola", width: 64, height: 40 },
    footerOrnament: { ornamentId: "dec-bengali-alpana-mandala", width: 46, height: 46 },
    cornerOrnament: { ornamentId: "dec-corner-alpana", size: 46, inset: 14 },
    dividerOrnament: { ornamentId: "dec-bengali-lotus-alpana-bar", width: 208, height: 22 },
  },
  {
    id: "theme-bengali-genda-toran",
    name: "Genda Toran",
    category: "bengali-traditional",
    sourceTemplateId: "wed-bengali-royal-bangla",
    description:
      "Festive Royal Bangla theme with marigold toran, mango leaf corners, and Mangal Kalash.",
    tags: ["bengali", "genda", "marigold", "toran", "kalash", "royal bangla"],
    palette: {
      primary: "#E88B1A",
      secondary: "#3E7A3E",
      background: "#FFF6E4",
      outerFrameColor: "#701C2C",
      innerFrameColor: "#D4AF37",
      headingColor: "#701C2C",
      bodyColor: "#3E1B20",
      accentColor: "#C89524",
    },
    background: { type: "solid", color: "#FFF6E4" },
    frame: { outerStroke: "#701C2C", outerWidth: 2, innerStroke: "#D4AF37", innerWidth: 1.1 },
    headerOrnament: { ornamentId: "dec-hindu-multi-tier-toran", width: 280, height: 50 },
    footerOrnament: { ornamentId: "dec-bengali-alpana-mandala", width: 46, height: 46 },
    cornerOrnament: { ornamentId: "dec-corner-mango-leaf", size: 40, inset: 14 },
    dividerOrnament: { ornamentId: "dec-div-alpana", width: 192, height: 18 },
  },
  {
    id: "theme-bengali-shankha-topor",
    name: "Shankha & Topor",
    category: "bengali-traditional",
    sourceTemplateId: "wed-bengali-topor-mukut",
    description:
      "Traditional Bengali Topor & Mukut theme with conch-betel ornament and rice-pattern divider.",
    tags: ["bengali", "topor", "mukut", "shankha", "betel", "crimson"],
    palette: {
      primary: "#8C1D32",
      secondary: "#D0A65E",
      background: "#FBF1DF",
      outerFrameColor: "#8C1D32",
      innerFrameColor: "#D0A65E",
      headingColor: "#8C1D32",
      bodyColor: "#4A1C24",
      accentColor: "#A67C32",
    },
    background: { type: "solid", color: "#FBF1DF" },
    frame: { outerStroke: "#8C1D32", outerWidth: 2, innerStroke: "#D0A65E", innerWidth: 1 },
    headerOrnament: { ornamentId: "dec-bengali-detailed-topor", width: 52, height: 48 },
    footerOrnament: { ornamentId: "dec-bengali-conch-betel", width: 60, height: 52 },
    cornerOrnament: { ornamentId: "orn-alpana-corner", size: 42, inset: 15 },
    dividerOrnament: { ornamentId: "dec-bengali-rice-pattern", width: 196, height: 20 },
  },
  {
    id: "theme-bengali-rajbari",
    name: "Bengali Rajbari",
    category: "bengali-traditional",
    sourceTemplateId: "wed-bengali-heritage",
    description:
      "Terracotta and sandalwood Rajbari heritage theme with wedding canopy, Palki, and terracotta florals.",
    tags: ["bengali", "rajbari", "terracotta", "palki", "canopy", "heritage"],
    palette: {
      primary: "#9C4328",
      secondary: "#5A7348",
      background: "#F6E9D2",
      outerFrameColor: "#9C4328",
      innerFrameColor: "#5A7348",
      headingColor: "#8A351D",
      bodyColor: "#3E2A1E",
      accentColor: "#5A7348",
    },
    background: { type: "solid", color: "#F6E9D2" },
    frame: { outerStroke: "#9C4328", outerWidth: 2, innerStroke: "#5A7348", innerWidth: 1 },
    headerOrnament: { ornamentId: "dec-bengali-wedding-canopy", width: 170, height: 52 },
    footerOrnament: { ornamentId: "dec-bengali-palki", width: 132, height: 68 },
    cornerOrnament: { ornamentId: "dec-corner-terracotta-floral", size: 46, inset: 14 },
    dividerOrnament: { ornamentId: "dec-bengali-terracotta-floral", width: 132, height: 22 },
  },

  // =========================================================================
  // FLORAL & BOTANICAL (4)
  // =========================================================================
  {
    id: "theme-floral-rose-garden",
    name: "Rose Garden",
    category: "floral-botanical",
    sourceTemplateId: "wed-floral-blushing-roses",
    description:
      "Blush pink and sage rose garden theme with layered rose bouquets and hanging floral vines.",
    tags: ["floral", "rose", "blush", "pink", "sage", "garden"],
    palette: {
      primary: "#D47A8D",
      secondary: "#6B8263",
      background: "#FFF6F5",
      outerFrameColor: "#75866C",
      innerFrameColor: "#D48C9B",
      headingColor: "#7D3244",
      bodyColor: "#4A3A3D",
      accentColor: "#9E475B",
    },
    background: { type: "solid", color: "#FFF6F5" },
    frame: { outerStroke: "#75866C", outerWidth: 1.5, innerStroke: "#D48C9B", innerWidth: 0.9 },
    headerOrnament: { ornamentId: "dec-floral-rose-bouquet", width: 96, height: 56 },
    footerOrnament: { ornamentId: "dec-floral-hanging-vine", width: 132, height: 46 },
    cornerOrnament: { ornamentId: "dec-floral-layered-pink-corner", size: 50, inset: 14 },
    dividerOrnament: { ornamentId: "dec-div-floral-vine", width: 192, height: 20 },
  },
  {
    id: "theme-floral-lotus-jasmine",
    name: "Lotus & Jasmine",
    category: "floral-botanical",
    sourceTemplateId: "wed-floral-lavender-dreams",
    description:
      "Soft cream and pastel floral theme pairing lotus clusters, jasmine garlands, and rose corners.",
    tags: ["floral", "lotus", "jasmine", "garland", "pastel", "soft"],
    palette: {
      primary: "#8D6BB8",
      secondary: "#758E72",
      background: "#FAF6FD",
      outerFrameColor: "#7C5FA6",
      innerFrameColor: "#B79CD9",
      headingColor: "#4E3573",
      bodyColor: "#5A4A6E",
      accentColor: "#8D6BB8",
    },
    background: { type: "solid", color: "#FAF6FD" },
    frame: { outerStroke: "#7C5FA6", outerWidth: 1.5, innerStroke: "#B79CD9", innerWidth: 0.9 },
    headerOrnament: { ornamentId: "dec-floral-lotus-cluster", width: 88, height: 50 },
    footerOrnament: { ornamentId: "dec-floral-jasmine-garland", width: 180, height: 26 },
    cornerOrnament: { ornamentId: "dec-corner-rose-cluster", size: 46, inset: 14 },
    dividerOrnament: { ornamentId: "dec-div-floral-vine", width: 192, height: 18 },
  },
  {
    id: "theme-floral-botanical-wreath",
    name: "Botanical Wreath",
    category: "floral-botanical",
    sourceTemplateId: "wed-floral-garden-love",
    description:
      "Fresh ivory and eucalyptus greenery theme featuring botanical vines and organic side ornaments.",
    tags: ["botanical", "wreath", "eucalyptus", "greenery", "sage", "ivory"],
    palette: {
      primary: "#536B55",
      secondary: "#8BA888",
      background: "#F8F7EF",
      outerFrameColor: "#536B55",
      innerFrameColor: "#8BA888",
      headingColor: "#2F4531",
      bodyColor: "#4A5E4B",
      accentColor: "#6B826D",
    },
    background: { type: "solid", color: "#F8F7EF" },
    frame: { outerStroke: "#536B55", outerWidth: 1.4, innerStroke: "#8BA888", innerWidth: 0.8 },
    headerOrnament: { ornamentId: "dec-floral-botanical-wreath", width: 84, height: 64 },
    footerOrnament: { ornamentId: "dec-floral-side-ornament", width: 96, height: 46 },
    cornerOrnament: { ornamentId: "dec-corner-botanical-vine", size: 48, inset: 14 },
    dividerOrnament: { ornamentId: "dec-div-floral-vine", width: 192, height: 18 },
  },
  {
    id: "theme-floral-tropical-floral",
    name: "Tropical Floral",
    category: "floral-botanical",
    sourceTemplateId: "wed-floral-tropical-blossom",
    description:
      "Emerald and coral destination floral theme with tropical foliage arrangements and jasmine garlands.",
    tags: ["tropical", "floral", "emerald", "coral", "destination", "foliage"],
    palette: {
      primary: "#1E6B52",
      secondary: "#E06D53",
      background: "#FFFDF7",
      outerFrameColor: "#1E6B52",
      innerFrameColor: "#E06D53",
      headingColor: "#154D3B",
      bodyColor: "#2A3E36",
      accentColor: "#E06D53",
    },
    background: { type: "solid", color: "#FFFDF7" },
    frame: { outerStroke: "#1E6B52", outerWidth: 1.8, innerStroke: "#E06D53", innerWidth: 1 },
    headerOrnament: { ornamentId: "dec-floral-tropical-arrangement", width: 132, height: 56 },
    footerOrnament: { ornamentId: "dec-floral-jasmine-garland", width: 188, height: 26 },
    cornerOrnament: { ornamentId: "dec-corner-botanical-vine", size: 46, inset: 14 },
    dividerOrnament: { ornamentId: "dec-div-floral-vine", width: 192, height: 18 },
  },

  // =========================================================================
  // ROYAL & LUXURY (3)
  // =========================================================================
  {
    id: "theme-royal-imperial-gold",
    name: "Imperial Gold",
    category: "royal-luxury",
    sourceTemplateId: "wed-luxury-imperial-gold",
    description:
      "Opulent obsidian and burnished gold theme with royal crown, filigree corners, and baroque ribbon.",
    tags: ["royal", "imperial", "gold", "obsidian", "crown", "luxury"],
    palette: {
      primary: "#D4AF37",
      secondary: "#FFF0B8",
      background: "#16141A",
      outerFrameColor: "#D4AF37",
      innerFrameColor: "#8C7228",
      headingColor: "#F4DA84",
      bodyColor: "#EAE2D0",
      accentColor: "#D4AF37",
    },
    background: { type: "solid", color: "#16141A" },
    frame: { outerStroke: "#D4AF37", outerWidth: 1.8, innerStroke: "#8C7228", innerWidth: 0.9 },
    headerOrnament: { ornamentId: "dec-royal-ornate-crown", width: 76, height: 46 },
    footerOrnament: { ornamentId: "dec-royal-baroque-ribbon", width: 184, height: 42 },
    cornerOrnament: { ornamentId: "dec-corner-royal-filigree", size: 48, inset: 14 },
    dividerOrnament: { ornamentId: "dec-div-royal-filigree", width: 200, height: 20 },
  },
  {
    id: "theme-royal-purple",
    name: "Royal Purple",
    category: "royal-luxury",
    sourceTemplateId: "wed-luxury-royal-amethyst",
    description:
      "Regal amethyst plum and champagne gold theme with vintage crest, Mughal corners, and palace medallion.",
    tags: ["royal", "purple", "amethyst", "plum", "crest", "champagne"],
    palette: {
      primary: "#E3C578",
      secondary: "#FFF2C9",
      background: "#2E153B",
      outerFrameColor: "#E3C578",
      innerFrameColor: "#9E7E38",
      headingColor: "#FFF5D6",
      bodyColor: "#F5EDF9",
      accentColor: "#E3C578",
    },
    background: { type: "solid", color: "#2E153B" },
    frame: { outerStroke: "#E3C578", outerWidth: 1.6, innerStroke: "#9E7E38", innerWidth: 0.9 },
    headerOrnament: { ornamentId: "dec-royal-vintage-crest", width: 92, height: 54 },
    footerOrnament: { ornamentId: "dec-royal-palace-medallion", width: 54, height: 54 },
    cornerOrnament: { ornamentId: "dec-corner-mughal-floral", size: 48, inset: 14 },
    dividerOrnament: { ornamentId: "dec-div-vintage-flourish", width: 196, height: 20 },
  },
  {
    id: "theme-royal-palace-heritage",
    name: "Palace Heritage",
    category: "royal-luxury",
    sourceTemplateId: "wed-luxury-palace-elegance",
    description:
      "Ivory, burgundy, and antique gold palace theme with heraldic medallion, royal filigree, and baroque ribbon.",
    tags: ["royal", "palace", "ivory", "burgundy", "gold", "filigree"],
    palette: {
      primary: "#6E1D2F",
      secondary: "#C8A048",
      background: "#FCF7EC",
      outerFrameColor: "#6E1D2F",
      innerFrameColor: "#C8A048",
      headingColor: "#6E1D2F",
      bodyColor: "#4A1824",
      accentColor: "#A67C2E",
    },
    background: { type: "solid", color: "#FCF7EC" },
    frame: { outerStroke: "#6E1D2F", outerWidth: 1.8, innerStroke: "#C8A048", innerWidth: 1 },
    headerOrnament: { ornamentId: "dec-royal-palace-medallion", width: 58, height: 58 },
    footerOrnament: { ornamentId: "dec-royal-baroque-ribbon", width: 180, height: 42 },
    cornerOrnament: { ornamentId: "dec-corner-royal-filigree", size: 46, inset: 14 },
    dividerOrnament: { ornamentId: "dec-div-royal-filigree", width: 196, height: 20 },
  },
] as const;

export function getWeddingThemeById(themeId?: string): WeddingDecorativeTheme | undefined {
  if (!themeId) return undefined;
  return WEDDING_DECORATIVE_THEMES.find((t) => t.id === themeId);
}
