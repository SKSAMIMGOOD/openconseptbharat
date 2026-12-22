/**
 * Design Studio — Built-in Lightweight Vector Elements & Dividers Library
 *
 * Provides 95 original, self-contained, sanitized local SVG vector assets
 * across 10 categories (9 illustration categories + 10 decorative dividers),
 * plus Smart Corner Decoration placement & grouping helpers.
 */

import { mmToPoints } from "../../constants/design-dimensions.ts";
import type {
  DesignAsset,
  DesignDocument,
  ImageDesignElement,
} from "../../types/design-studio.ts";
import { getPageDimensionsPt } from "./coordinate-converter.ts";
import { CUSTOM_WEDDING_VECTORS } from "./decorative-assets/legacy-wedding-vectors.ts";
import { NEW_WEDDING_DECORATIVE_ENTRIES } from "./decorative-assets/new-catalog.ts";

export type VectorCategoryId =
  | "education"
  | "science"
  | "mathematics"
  | "geography"
  | "nature"
  | "technology"
  | "wedding-traditional"
  | "business-contact"
  | "general"
  | "dividers";

export interface VectorCategoryMeta {
  id: VectorCategoryId;
  label: string;
}

export const VECTOR_CATEGORIES: readonly VectorCategoryMeta[] = [
  { id: "education", label: "Education" },
  { id: "science", label: "Science" },
  { id: "mathematics", label: "Mathematics" },
  { id: "geography", label: "Geography" },
  { id: "nature", label: "Nature" },
  { id: "technology", label: "Technology" },
  { id: "wedding-traditional", label: "Wedding & Traditional" },
  { id: "business-contact", label: "Business & Contact" },
  { id: "general", label: "General" },
  { id: "dividers", label: "Dividers" },
] as const;

export interface VectorElementDefinition {
  id: string;
  name: string;
  category: VectorCategoryId;
  tags: string[];
  defaultPrimary: string;
  defaultSecondary: string;
  width: number;
  height: number;
  /** Inner SVG body using {{primary}} and {{secondary}} color tokens */
  body: string;
}

/**
 * Strips any unsafe scripts, event handlers, foreignObjects, or external references
 * from SVG markup before encoding to a local data URL.
 */
export function sanitizeSvgMarkup(rawSvg: string): string {
  return rawSvg
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<foreignObject[\s\S]*?>[\s\S]*?<\/foreignObject>/gi, "")
    .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "");
}

export function renderVectorSvg(
  item: Pick<VectorElementDefinition, "width" | "height" | "body" | "defaultPrimary" | "defaultSecondary">,
  primaryColor?: string,
  secondaryColor?: string
): string {
  const p = primaryColor || item.defaultPrimary || "#1e3a8a";
  const s = secondaryColor || item.defaultSecondary || "#60a5fa";
  const raw = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${item.width} ${item.height}">${item.body
    .replace(/\{\{primary\}\}/g, p)
    .replace(/\{\{secondary\}\}/g, s)}</svg>`;
  return sanitizeSvgMarkup(raw);
}

export function svgToDataUrl(svgMarkup: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(sanitizeSvgMarkup(svgMarkup).trim())}`;
}

function v(
  id: string,
  name: string,
  category: VectorCategoryId,
  tags: string[],
  defaultPrimary: string,
  defaultSecondary: string,
  body: string,
  width: number = 100,
  height: number = 100
): VectorElementDefinition {
  return { id, name, category, tags, defaultPrimary, defaultSecondary, width, height, body };
}

function divItem(
  id: string,
  name: string,
  tags: string[],
  defaultPrimary: string,
  defaultSecondary: string,
  body: string
): VectorElementDefinition {
  return v(id, name, "dividers", tags, defaultPrimary, defaultSecondary, body, 320, 32);
}

/**
 * 95 Lightweight Local Vector Elements & Dividers
 */
export const VECTOR_ELEMENTS_LIBRARY: readonly VectorElementDefinition[] = [
  // ── 1. Education (10) ─────────────────────────────────────────────────────
  v("edu-pencil", "Pencil", "education", ["pencil", "write", "school"], "#7c3aed", "#fde68a",
    `<g transform="rotate(-45 50 50)"><rect x="38" y="18" width="24" height="54" rx="3" fill="{{primary}}"/><rect x="38" y="12" width="24" height="10" rx="2" fill="{{secondary}}"/><polygon points="38,72 62,72 50,92" fill="{{secondary}}"/><polygon points="46,85 54,85 50,92" fill="#1e293b"/></g>`),
  v("edu-pen", "Fountain Pen", "education", ["pen", "ink", "write"], "#1e3a8a", "#93c5fd",
    `<g transform="rotate(-45 50 50)"><path d="M40 20h20v46l-10 22-10-22z" fill="{{primary}}"/><rect x="38" y="14" width="24" height="10" rx="2" fill="{{secondary}}"/><circle cx="50" cy="64" r="3" fill="#fff"/></g>`),
  v("edu-book", "Open Book", "education", ["book", "read", "study"], "#1d4ed8", "#dbeafe",
    `<path d="M14 26c14-6 26-4 36 4 10-8 22-10 36-4v50c-14-6-26-4-36 4-10-8-22-10-36-4z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="4"/><line x1="50" y1="30" x2="50" y2="80" stroke="{{primary}}" stroke-width="3"/>`),
  v("edu-notebook", "Notebook", "education", ["notebook", "diary", "notes"], "#0f766e", "#99f6e4",
    `<rect x="24" y="14" width="56" height="72" rx="6" fill="{{secondary}}" stroke="{{primary}}" stroke-width="4"/><line x1="36" y1="14" x2="36" y2="86" stroke="{{primary}}" stroke-width="3"/><line x1="46" y1="34" x2="68" y2="34" stroke="{{primary}}" stroke-width="3"/><line x1="46" y1="48" x2="68" y2="48" stroke="{{primary}}" stroke-width="3"/>`),
  v("edu-ruler", "Ruler", "education", ["ruler", "scale", "measure"], "#d97706", "#fef3c7",
    `<g transform="rotate(-30 50 50)"><rect x="14" y="38" width="72" height="24" rx="3" fill="{{secondary}}" stroke="{{primary}}" stroke-width="3"/><path d="M26 38v8M38 38v12M50 38v8M62 38v12M74 38v8" stroke="{{primary}}" stroke-width="2.5"/></g>`),
  v("edu-grad-cap", "Graduation Cap", "education", ["graduation", "cap", "degree"], "#1e293b", "#f59e0b",
    `<polygon points="50,20 90,40 50,60 10,40" fill="{{primary}}"/><path d="M26 48v18c0 8 48 8 48 0V48" fill="{{primary}}"/><line x1="82" y1="44" x2="82" y2="72" stroke="{{secondary}}" stroke-width="3"/><circle cx="82" cy="74" r="4" fill="{{secondary}}"/>`),
  v("edu-school", "School Building", "education", ["school", "building", "campus"], "#b91c1c", "#fecaca",
    `<polygon points="50,14 86,38 14,38" fill="{{primary}}"/><rect x="18" y="38" width="64" height="46" fill="{{secondary}}" stroke="{{primary}}" stroke-width="3"/><rect x="42" y="56" width="16" height="28" fill="{{primary}}"/><circle cx="50" cy="28" r="5" fill="#fff"/>`),
  v("edu-certificate", "Certificate", "education", ["certificate", "award", "diploma"], "#b45309", "#fef08a",
    `<rect x="14" y="22" width="72" height="52" rx="4" fill="{{secondary}}" stroke="{{primary}}" stroke-width="3.5"/><line x1="26" y1="38" x2="64" y2="38" stroke="{{primary}}" stroke-width="3"/><line x1="26" y1="50" x2="54" y2="50" stroke="{{primary}}" stroke-width="2.5"/><circle cx="72" cy="64" r="10" fill="{{primary}}"/>`),
  v("edu-backpack", "School Bag", "education", ["bag", "backpack", "student"], "#2563eb", "#93c5fd",
    `<rect x="24" y="28" width="52" height="56" rx="12" fill="{{primary}}"/><path d="M38 28v-6c0-6 24-6 24 0v6" fill="none" stroke="{{primary}}" stroke-width="4"/><rect x="34" y="52" width="32" height="22" rx="4" fill="{{secondary}}"/>`),
  v("edu-board", "Chalkboard", "education", ["board", "classroom", "teach"], "#15803d", "#92400e",
    `<rect x="12" y="20" width="76" height="52" rx="4" fill="{{primary}}" stroke="{{secondary}}" stroke-width="5"/><line x1="26" y1="38" x2="64" y2="38" stroke="#fff" stroke-width="3"/><line x1="26" y1="52" x2="52" y2="52" stroke="#fff" stroke-width="2.5"/>`),

  // ── 2. Science (10) ───────────────────────────────────────────────────────
  v("sci-atom", "Atom", "science", ["atom", "physics", "science"], "#0f766e", "#0284c7",
    `<ellipse cx="50" cy="50" rx="38" ry="15" fill="none" stroke="{{secondary}}" stroke-width="3" transform="rotate(30 50 50)"/><ellipse cx="50" cy="50" rx="38" ry="15" fill="none" stroke="{{primary}}" stroke-width="3" transform="rotate(-30 50 50)"/><ellipse cx="50" cy="50" rx="38" ry="15" fill="none" stroke="{{secondary}}" stroke-width="3" transform="rotate(90 50 50)"/><circle cx="50" cy="50" r="7" fill="{{primary}}"/>`),
  v("sci-flask", "Conical Flask", "science", ["flask", "chemistry", "lab"], "#0f766e", "#2dd4bf",
    `<path d="M40 14h20M44 14v22L22 76c-3 5 1 12 7 12h42c6 0 10-7 7-12L56 36V14" fill="none" stroke="{{primary}}" stroke-width="4"/><path d="M28 66h44l7 10c2 3 0 8-5 8H26c-5 0-7-5-5-8z" fill="{{secondary}}"/>`),
  v("sci-test-tube", "Test Tube", "science", ["test tube", "lab", "chemistry"], "#0369a1", "#7dd3fc",
    `<rect x="38" y="14" width="24" height="68" rx="12" fill="none" stroke="{{primary}}" stroke-width="4"/><path d="M40 50h20v20c0 6-4 10-10 10s-10-4-10-10z" fill="{{secondary}}"/><line x1="34" y1="14" x2="66" y2="14" stroke="{{primary}}" stroke-width="4"/>`),
  v("sci-microscope", "Microscope", "science", ["microscope", "biology", "lab"], "#1e293b", "#38bdf8",
    `<path d="M46 18h14v32H46z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="3"/><path d="M60 32c16 4 22 26 8 44H24" fill="none" stroke="{{primary}}" stroke-width="5" stroke-linecap="round"/><line x1="20" y1="84" x2="80" y2="84" stroke="{{primary}}" stroke-width="5"/>`),
  v("sci-magnet", "Magnet", "science", ["magnet", "physics", "force"], "#dc2626", "#94a3b8",
    `<path d="M26 20v34c0 14 10 26 24 26s24-12 24-26V20" fill="none" stroke="{{primary}}" stroke-width="14" stroke-linecap="butt"/><rect x="19" y="16" width="14" height="14" fill="{{secondary}}"/><rect x="67" y="16" width="14" height="14" fill="{{secondary}}"/>`),
  v("sci-dna", "DNA Helix", "science", ["dna", "biology", "genetics"], "#7c3aed", "#38bdf8",
    `<path d="M30 14c0 24 40 24 40 48s-40 24-40 24M70 14c0 24-40 24-40 48s40 24 40 24" fill="none" stroke="{{primary}}" stroke-width="4"/><line x1="34" y1="26" x2="66" y2="26" stroke="{{secondary}}" stroke-width="3"/><line x1="34" y1="50" x2="66" y2="50" stroke="{{secondary}}" stroke-width="3"/><line x1="34" y1="74" x2="66" y2="74" stroke="{{secondary}}" stroke-width="3"/>`),
  v("sci-beaker", "Beaker", "science", ["beaker", "chemistry", "liquid"], "#0284c7", "#bae6fd",
    `<path d="M26 20h48v58c0 6-4 10-10 10H36c-6 0-10-4-10-10z" fill="none" stroke="{{primary}}" stroke-width="4"/><rect x="28" y="54" width="44" height="32" rx="4" fill="{{secondary}}"/><line x1="22" y1="20" x2="78" y2="20" stroke="{{primary}}" stroke-width="4"/>`),
  v("sci-molecule", "Molecule", "science", ["molecule", "chemistry", "bond"], "#0d9488", "#99f6e4",
    `<line x1="50" y1="50" x2="24" y2="28" stroke="{{primary}}" stroke-width="4"/><line x1="50" y1="50" x2="78" y2="30" stroke="{{primary}}" stroke-width="4"/><line x1="50" y1="50" x2="50" y2="82" stroke="{{primary}}" stroke-width="4"/><circle cx="50" cy="50" r="12" fill="{{primary}}"/><circle cx="24" cy="28" r="8" fill="{{secondary}}"/><circle cx="78" cy="30" r="8" fill="{{secondary}}"/><circle cx="50" cy="82" r="8" fill="{{secondary}}"/>`),
  v("sci-telescope", "Telescope", "science", ["telescope", "astronomy", "space"], "#334155", "#38bdf8",
    `<g transform="rotate(-25 50 45)"><rect x="20" y="34" width="58" height="16" rx="3" fill="{{primary}}"/><rect x="74" y="32" width="10" height="20" rx="2" fill="{{secondary}}"/></g><line x1="50" y1="48" x2="30" y2="86" stroke="{{primary}}" stroke-width="4"/><line x1="50" y1="48" x2="70" y2="86" stroke="{{primary}}" stroke-width="4"/>`),
  v("sci-planet", "Planet Saturn", "science", ["planet", "space", "astronomy"], "#4f46e5", "#fbbf24",
    `<circle cx="50" cy="50" r="22" fill="{{primary}}"/><ellipse cx="50" cy="50" rx="42" ry="12" fill="none" stroke="{{secondary}}" stroke-width="4" transform="rotate(-20 50 50)"/>`),

  // ── 3. Mathematics (9) ────────────────────────────────────────────────────
  v("math-pi", "Pi Symbol", "mathematics", ["pi", "math", "symbol"], "#3730a3", "#c7d2fe",
    `<circle cx="50" cy="50" r="40" fill="{{secondary}}"/><text x="50" y="66" font-family="serif" font-size="56" font-weight="bold" fill="{{primary}}" text-anchor="middle">π</text>`),
  v("math-sigma", "Sigma Sum", "mathematics", ["sigma", "sum", "math"], "#3730a3", "#c7d2fe",
    `<rect x="12" y="12" width="76" height="76" rx="12" fill="{{secondary}}" stroke="{{primary}}" stroke-width="3"/><text x="50" y="68" font-family="serif" font-size="52" font-weight="bold" fill="{{primary}}" text-anchor="middle">∑</text>`),
  v("math-sqrt", "Square Root", "mathematics", ["root", "algebra", "math"], "#4338ca", "#e0e7ff",
    `<path d="M16 56l12 22 18-50h38" fill="none" stroke="{{primary}}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><text x="64" y="70" font-family="serif" font-size="34" font-weight="bold" fill="{{primary}}" text-anchor="middle">x</text>`),
  v("math-infinity", "Infinity", "mathematics", ["infinity", "calculus", "math"], "#4f46e5", "#818cf8",
    `<path d="M32 50c0-10 14-10 18 0s18 10 18 0-14-10-18 0-18 10-18 0z" fill="none" stroke="{{primary}}" stroke-width="6"/>`),
  v("math-calculator", "Calculator", "mathematics", ["calculator", "arithmetic", "math"], "#1e293b", "#93c5fd",
    `<rect x="22" y="12" width="56" height="76" rx="8" fill="{{primary}}"/><rect x="30" y="20" width="40" height="16" rx="2" fill="{{secondary}}"/><g fill="#fff"><circle cx="34" cy="48" r="4"/><circle cx="50" cy="48" r="4"/><circle cx="66" cy="48" r="4"/><circle cx="34" cy="62" r="4"/><circle cx="50" cy="62" r="4"/><circle cx="66" cy="62" r="4"/><circle cx="34" cy="76" r="4"/><circle cx="50" cy="76" r="4"/><circle cx="66" cy="76" r="4"/></g>`),
  v("math-compass", "Geometry Compass", "mathematics", ["compass", "geometry", "math"], "#334155", "#6366f1",
    `<circle cx="50" cy="20" r="7" fill="{{secondary}}" stroke="{{primary}}" stroke-width="3"/><line x1="46" y1="26" x2="26" y2="84" stroke="{{primary}}" stroke-width="4.5"/><line x1="54" y1="26" x2="74" y2="84" stroke="{{primary}}" stroke-width="4.5"/><path d="M30 62c12 6 28 6 40 0" fill="none" stroke="{{secondary}}" stroke-width="3"/>`),
  v("math-protractor", "Protractor", "mathematics", ["protractor", "angle", "geometry"], "#0284c7", "#bae6fd",
    `<path d="M12 72a38 38 0 0 1 76 0z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="3.5"/><path d="M28 72a22 22 0 0 1 44 0z" fill="#fff" stroke="{{primary}}" stroke-width="2.5"/>`),
  v("math-graph", "Bar Graph", "mathematics", ["graph", "chart", "statistics"], "#2563eb", "#60a5fa",
    `<path d="M16 16v68h68" fill="none" stroke="{{primary}}" stroke-width="4" stroke-linecap="round"/><rect x="26" y="52" width="12" height="28" fill="{{secondary}}"/><rect x="44" y="36" width="12" height="44" fill="{{primary}}"/><rect x="62" y="24" width="12" height="56" fill="{{secondary}}"/>`),
  v("math-triangle", "Set Square", "mathematics", ["triangle", "geometry", "math"], "#4f46e5", "#c7d2fe",
    `<polygon points="16,84 16,18 82,84" fill="{{secondary}}" stroke="{{primary}}" stroke-width="4"/><polygon points="28,72 28,44 56,72" fill="#fff" stroke="{{primary}}" stroke-width="2.5"/>`),

  // ── 4. Geography (9) ──────────────────────────────────────────────────────
  v("geo-globe", "Globe", "geography", ["globe", "world", "earth", "geography"], "#0369a1", "#bae6fd",
    `<circle cx="50" cy="46" r="30" fill="{{secondary}}" stroke="{{primary}}" stroke-width="3.5"/><ellipse cx="50" cy="46" rx="14" ry="30" fill="none" stroke="{{primary}}" stroke-width="2.5"/><line x1="20" y1="46" x2="80" y2="46" stroke="{{primary}}" stroke-width="2.5"/><path d="M32 86h36M50 76v10" stroke="{{primary}}" stroke-width="4" stroke-linecap="round"/>`),
  v("geo-compass", "Compass Rose", "geography", ["compass", "north", "direction"], "#0f766e", "#dc2626",
    `<circle cx="50" cy="50" r="38" fill="#f0fdfa" stroke="{{primary}}" stroke-width="3.5"/><polygon points="50,16 58,50 50,44 42,50" fill="{{secondary}}"/><polygon points="50,84 58,50 50,56 42,50" fill="{{primary}}"/><circle cx="50" cy="50" r="4" fill="#0f172a"/>`),
  v("geo-pin", "Location Pin", "geography", ["location", "map", "pin"], "#dc2626", "#fecaca",
    `<path d="M50 14c-16 0-28 12-28 28 0 20 28 46 28 46s28-26 28-46c0-16-12-28-28-28z" fill="{{primary}}"/><circle cx="50" cy="42" r="10" fill="{{secondary}}"/>`),
  v("geo-mountain", "Mountains", "geography", ["mountain", "nature", "geography"], "#0f766e", "#99f6e4",
    `<polygon points="10,80 42,26 74,80" fill="{{primary}}"/><polygon points="46,80 70,40 92,80" fill="{{secondary}}" stroke="{{primary}}" stroke-width="3"/><polygon points="34,40 42,26 50,40" fill="#fff"/>`),
  v("geo-map", "Folded Map", "geography", ["map", "atlas", "geography"], "#0284c7", "#bae6fd",
    `<polygon points="14,24 38,16 62,24 86,16 86,76 62,84 38,76 14,84" fill="{{secondary}}" stroke="{{primary}}" stroke-width="3.5"/><line x1="38" y1="16" x2="38" y2="76" stroke="{{primary}}" stroke-width="2.5"/><line x1="62" y1="24" x2="62" y2="84" stroke="{{primary}}" stroke-width="2.5"/>`),
  v("geo-sun", "Sun", "geography", ["sun", "climate", "weather"], "#ea580c", "#fde047",
    `<circle cx="50" cy="50" r="20" fill="{{secondary}}" stroke="{{primary}}" stroke-width="3"/><path d="M50 12v10M50 78v10M12 50h10M78 50h10M23 23l7 7M70 70l7 7M77 23l-7 7M30 70l-7 7" stroke="{{primary}}" stroke-width="4" stroke-linecap="round"/>`),
  v("geo-cloud", "Cloud", "geography", ["cloud", "weather", "rain"], "#0284c7", "#e0f2fe",
    `<path d="M28 70h46c10 0 16-7 16-16 0-8-6-15-14-16-3-12-14-20-26-20-14 0-24 10-26 22-8 1-14 8-14 16 0 8 7 14 18 14z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="3.5"/>`),
  v("geo-waves", "Ocean Waves", "geography", ["ocean", "river", "water"], "#0369a1", "#38bdf8",
    `<path d="M12 38c10-10 18-10 26 0s16 10 24 0 16-10 26 0" fill="none" stroke="{{primary}}" stroke-width="5" stroke-linecap="round"/><path d="M12 58c10-10 18-10 26 0s16 10 24 0 16-10 26 0" fill="none" stroke="{{secondary}}" stroke-width="5" stroke-linecap="round"/>`),
  v("geo-tree-palm", "Island Palm", "geography", ["island", "tropical", "geography"], "#15803d", "#86efac",
    `<path d="M46 84c4-22 6-34 4-46" fill="none" stroke="#92400e" stroke-width="6" stroke-linecap="round"/><path d="M50 38c-14-10-28-6-34 4 12-2 22 0 34 4zM50 38c14-10 28-6 34 4-12-2-22 0-34 4zM50 38c-8-16-20-20-30-16 12 4 20 8 30 16z" fill="{{primary}}"/>`),

  // ── 5. Nature (10) ────────────────────────────────────────────────────────
  v("nat-flower", "Blossom Flower", "nature", ["flower", "floral", "petal"], "#be185d", "#f472b6",
    `<g fill="{{secondary}}" stroke="{{primary}}" stroke-width="2.5"><circle cx="50" cy="24" r="14"/><circle cx="74" cy="42" r="14"/><circle cx="65" cy="70" r="14"/><circle cx="35" cy="70" r="14"/><circle cx="26" cy="42" r="14"/></g><circle cx="50" cy="50" r="11" fill="#fde047" stroke="{{primary}}" stroke-width="2.5"/>`),
  v("nat-leaf", "Botanical Leaf", "nature", ["leaf", "eco", "green", "plant"], "#15803d", "#4ade80",
    `<path d="M20 82C25 48 52 24 82 18c-6 30-30 56-62 64z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="3.5"/><path d="M20 82L76 24" stroke="{{primary}}" stroke-width="2.5" stroke-linecap="round"/>`),
  v("nat-branch", "Olive Branch", "nature", ["branch", "leaves", "eco"], "#166534", "#86efac",
    `<path d="M16 78c20-16 44-34 68-56" fill="none" stroke="{{primary}}" stroke-width="3.5" stroke-linecap="round"/><ellipse cx="36" cy="54" rx="10" ry="6" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2" transform="rotate(-30 36 54)"/><ellipse cx="56" cy="38" rx="10" ry="6" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2" transform="rotate(-30 56 38)"/><ellipse cx="52" cy="60" rx="10" ry="6" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2" transform="rotate(20 52 60)"/>`),
  v("nat-tree", "Tree", "nature", ["tree", "forest", "eco"], "#15803d", "#92400e",
    `<rect x="44" y="56" width="12" height="28" fill="{{secondary}}"/><circle cx="50" cy="38" r="22" fill="{{primary}}"/><circle cx="34" cy="48" r="14" fill="{{primary}}"/><circle cx="66" cy="48" r="14" fill="{{primary}}"/>`),
  v("nat-butterfly", "Butterfly", "nature", ["butterfly", "nature", "spring"], "#7c3aed", "#f472b6",
    `<path d="M48 48C30 20 12 28 18 46c4 10 18 10 30 2zM52 48c18-28 36-20 30-2-4 10-18 10-30 2z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2.5"/><path d="M48 52c-16 4-24 22-12 28 10 4 12-12 12-28zM52 52c16 4 24 22 12 28-10 4-12-12-12-28z" fill="{{primary}}"/><line x1="50" y1="34" x2="50" y2="74" stroke="#1e293b" stroke-width="3" stroke-linecap="round"/>`),
  v("nat-lotus", "Lotus", "nature", ["lotus", "flower", "traditional"], "#b91c1c", "#fed7aa",
    `<path d="M50 18c10 18 14 34 0 54-14-20-10-36 0-54z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2.5"/><path d="M50 72C32 64 22 48 24 30c14 8 22 22 26 42zM50 72c18-8 28-24 26-42-14 8-22 22-26 42z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2.5"/>`),
  v("nat-sunflower", "Sunflower", "nature", ["sunflower", "flower", "nature"], "#ca8a04", "#fde047",
    `<g fill="{{secondary}}" stroke="{{primary}}" stroke-width="2"><ellipse cx="50" cy="20" rx="8" ry="14"/><ellipse cx="50" cy="80" rx="8" ry="14"/><ellipse cx="20" cy="50" rx="14" ry="8"/><ellipse cx="80" cy="50" rx="14" ry="8"/><ellipse cx="28" cy="28" rx="10" ry="10"/><ellipse cx="72" cy="72" rx="10" ry="10"/><ellipse cx="72" cy="28" rx="10" ry="10"/><ellipse cx="28" cy="72" rx="10" ry="10"/></g><circle cx="50" cy="50" r="16" fill="#78350f"/>`),
  v("nat-sprout", "Sprout", "nature", ["sprout", "seedling", "eco"], "#16a34a", "#bbf7d0",
    `<path d="M50 84V44" stroke="{{primary}}" stroke-width="4" stroke-linecap="round"/><path d="M50 48c-18 0-28-14-24-26 14 0 24 10 24 26zM50 56c18 0 28-14 24-26-14 0-24 10-24 26z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="3"/>`),
  v("nat-vine-corner", "Vine Corner", "nature", ["vine", "corner", "botanical"], "#15803d", "#86efac",
    `<path d="M14 86V26c0-8 6-12 14-12h58" fill="none" stroke="{{primary}}" stroke-width="3.5" stroke-linecap="round"/><ellipse cx="28" cy="48" rx="9" ry="5" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2" transform="rotate(-35 28 48)"/><ellipse cx="48" cy="26" rx="9" ry="5" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2" transform="rotate(20 48 26)"/>`),
  v("nat-feather", "Feather", "nature", ["feather", "quill", "nature"], "#0f766e", "#99f6e4",
    `<path d="M22 82C28 46 52 20 82 16c-6 30-24 54-60 66z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="3"/><line x1="18" y1="84" x2="74" y2="24" stroke="{{primary}}" stroke-width="3" stroke-linecap="round"/>`),

  // ── 6. Technology (9) ─────────────────────────────────────────────────────
  v("tech-laptop", "Laptop", "technology", ["laptop", "computer", "tech"], "#0f172a", "#38bdf8",
    `<rect x="20" y="22" width="60" height="42" rx="4" fill="{{secondary}}" stroke="{{primary}}" stroke-width="4"/><path d="M10 72h80l-6 10H16z" fill="{{primary}}"/>`),
  v("tech-circuit", "Circuit Trace", "technology", ["circuit", "tech", "pcb"], "#0f172a", "#06b6d4",
    `<path d="M10 20h34l12 12h28M10 46h22l10 10h20M22 80V58l14-14" fill="none" stroke="{{secondary}}" stroke-width="3.5" stroke-linecap="round"/><circle cx="84" cy="32" r="5" fill="{{primary}}" stroke="{{secondary}}" stroke-width="2.5"/><circle cx="62" cy="56" r="5" fill="{{primary}}" stroke="{{secondary}}" stroke-width="2.5"/><circle cx="22" cy="80" r="5" fill="{{primary}}" stroke="{{secondary}}" stroke-width="2.5"/>`),
  v("tech-chip", "Processor Chip", "technology", ["cpu", "processor", "chip"], "#1e293b", "#06b6d4",
    `<rect x="26" y="26" width="48" height="48" rx="6" fill="{{primary}}"/><rect x="36" y="36" width="28" height="28" rx="3" fill="{{secondary}}"/><path d="M36 14v12M50 14v12M64 14v12M36 74v12M50 74v12M64 74v12M14 36h12M14 50h12M14 64h12M74 36h12M74 50h12M74 64h12" stroke="{{primary}}" stroke-width="3.5"/>`),
  v("tech-code", "Code Brackets", "technology", ["code", "programming", "cs"], "#0f172a", "#22d3ee",
    `<rect x="10" y="18" width="80" height="64" rx="10" fill="{{primary}}" stroke="{{secondary}}" stroke-width="3"/><text x="50" y="59" font-family="monospace" font-size="28" font-weight="bold" fill="{{secondary}}" text-anchor="middle">&lt;/&gt;</text>`),
  v("tech-keyboard", "Keyboard", "technology", ["keyboard", "typing", "computer"], "#334155", "#cbd5e1",
    `<rect x="10" y="28" width="80" height="44" rx="6" fill="{{primary}}"/><rect x="18" y="36" width="12" height="8" rx="1" fill="{{secondary}}"/><rect x="34" y="36" width="12" height="8" rx="1" fill="{{secondary}}"/><rect x="50" y="36" width="12" height="8" rx="1" fill="{{secondary}}"/><rect x="66" y="36" width="16" height="8" rx="1" fill="{{secondary}}"/><rect x="26" y="52" width="48" height="8" rx="2" fill="{{secondary}}"/>`),
  v("tech-wifi", "Wi-Fi Signal", "technology", ["wifi", "wireless", "network"], "#0284c7", "#38bdf8",
    `<path d="M16 40c20-18 48-18 68 0" fill="none" stroke="{{primary}}" stroke-width="5" stroke-linecap="round"/><path d="M28 54c14-12 30-12 44 0" fill="none" stroke="{{secondary}}" stroke-width="5" stroke-linecap="round"/><circle cx="50" cy="72" r="6" fill="{{primary}}"/>`),
  v("tech-cloud", "Cloud Server", "technology", ["cloud", "server", "data"], "#1d4ed8", "#bfdbfe",
    `<path d="M28 64h46c10 0 16-7 16-16 0-8-6-15-14-16-3-12-14-20-26-20-14 0-24 10-26 22-8 1-14 8-14 16 0 8 7 14 18 14z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="3.5"/><line x1="34" y1="76" x2="66" y2="76" stroke="{{primary}}" stroke-width="4" stroke-linecap="round"/>`),
  v("tech-terminal", "Terminal", "technology", ["terminal", "cli", "coding"], "#0f172a", "#4ade80",
    `<rect x="12" y="18" width="76" height="64" rx="8" fill="{{primary}}"/><polyline points="28,40 42,50 28,60" fill="none" stroke="{{secondary}}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><line x1="48" y1="60" x2="68" y2="60" stroke="{{secondary}}" stroke-width="4" stroke-linecap="round"/>`),
  v("tech-robot", "AI Bot", "technology", ["robot", "ai", "tech"], "#334155", "#22d3ee",
    `<rect x="22" y="30" width="56" height="48" rx="10" fill="{{primary}}"/><line x1="50" y1="16" x2="50" y2="30" stroke="{{primary}}" stroke-width="4"/><circle cx="50" cy="14" r="5" fill="{{secondary}}"/><circle cx="38" cy="50" r="6" fill="{{secondary}}"/><circle cx="62" cy="50" r="6" fill="{{secondary}}"/><rect x="36" y="64" width="28" height="5" rx="2" fill="{{secondary}}"/>`),

  // ── 7. Wedding & Traditional (10) ─────────────────────────────────────────
  v("wed-heart", "Ornate Heart", "wedding-traditional", ["heart", "love", "wedding"], "#be123c", "#fda4af",
    `<path d="M50 84S16 60 16 36c0-11 9-20 20-20 7 0 12 4 14 8 2-4 7-8 14-8 11 0 20 9 20 20 0 24-34 48-34 48z" fill="{{primary}}" stroke="{{secondary}}" stroke-width="3"/>`),
  v("wed-rings", "Wedding Rings", "wedding-traditional", ["rings", "wedding", "marriage"], "#b45309", "#fde68a",
    `<circle cx="38" cy="54" r="20" fill="none" stroke="{{primary}}" stroke-width="5"/><circle cx="62" cy="54" r="20" fill="none" stroke="{{primary}}" stroke-width="5"/><polygon points="50,18 58,28 50,36 42,28" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2"/>`),
  v("wed-ribbon", "Ribbon Bow", "wedding-traditional", ["ribbon", "bow", "gift"], "#be185d", "#f9a8d4",
    `<path d="M46 48C26 28 14 34 18 48c4 12 18 8 28 0zM54 48c20-20 32-14 28 0-4 12-18 8-28 0z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="3"/><circle cx="50" cy="48" r="7" fill="{{primary}}"/><path d="M44 54L32 82M56 54l12 28" stroke="{{primary}}" stroke-width="5" stroke-linecap="round"/>`),
  v("wed-royal-corner", "Royal Corner", "wedding-traditional", ["royal", "corner", "ornament"], "#b45309", "#d97706",
    `<path d="M12 88V24c0-7 5-12 12-12h64" fill="none" stroke="{{primary}}" stroke-width="4"/><path d="M24 88V36c0-7 5-12 12-12h52" fill="none" stroke="{{secondary}}" stroke-width="2.5"/><circle cx="24" cy="24" r="6" fill="{{secondary}}"/>`),
  v("wed-mandala", "Alpona Mandala", "wedding-traditional", ["mandala", "alpona", "traditional"], "#b91c1c", "#fed7aa",
    `<circle cx="50" cy="50" r="36" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2.5"/><circle cx="50" cy="50" r="22" fill="none" stroke="{{primary}}" stroke-width="2.5" stroke-dasharray="6 4"/><circle cx="50" cy="50" r="8" fill="{{primary}}"/>`),
  v("wed-diya", "Diya Lamp", "wedding-traditional", ["diya", "lamp", "festive"], "#b45309", "#fbbf24",
    `<path d="M18 58c0 16 14 26 32 26s32-10 32-26z" fill="{{primary}}"/><path d="M50 18c8 12 12 22 0 34-12-12-8-22 0-34z" fill="{{secondary}}" stroke="#ea580c" stroke-width="2"/>`),
  v("wed-kalash", "Mangal Kalash", "wedding-traditional", ["kalash", "wedding", "indian"], "#b91c1c", "#f59e0b",
    `<ellipse cx="50" cy="64" rx="22" ry="20" fill="{{primary}}"/><rect x="40" y="38" width="20" height="10" fill="{{secondary}}"/><circle cx="50" cy="30" r="9" fill="#92400e"/><path d="M26 36c8-6 16-4 20 2M74 36c-8-6-16-4-20 2" fill="none" stroke="#15803d" stroke-width="4" stroke-linecap="round"/>`),
  v("wed-paisley", "Paisley Motif", "wedding-traditional", ["paisley", "traditional", "indian"], "#9d174d", "#fbcfe8",
    `<path d="M54 16c18 4 28 22 22 42-6 18-24 28-40 22-14-6-18-22-10-32 8-8 22-4 24 6" fill="{{secondary}}" stroke="{{primary}}" stroke-width="3.5"/><circle cx="42" cy="58" r="6" fill="{{primary}}"/>`),
  v("wed-garland", "Floral Garland", "wedding-traditional", ["garland", "floral", "wedding"], "#db2777", "#86efac",
    `<path d="M12 28c22 34 54 34 76 0" fill="none" stroke="{{primary}}" stroke-width="4"/><circle cx="24" cy="40" r="7" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2"/><circle cx="50" cy="52" r="8" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2"/><circle cx="76" cy="40" r="7" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2"/>`),
  v("wed-frame", "Ornamental Frame", "wedding-traditional", ["frame", "ornate", "wedding"], "#b45309", "#fef3c7",
    `<rect x="14" y="14" width="72" height="72" rx="8" fill="none" stroke="{{primary}}" stroke-width="3.5"/><rect x="22" y="22" width="56" height="56" rx="4" fill="none" stroke="{{secondary}}" stroke-width="2.5"/><circle cx="14" cy="14" r="5" fill="{{primary}}"/><circle cx="86" cy="14" r="5" fill="{{primary}}"/><circle cx="14" cy="86" r="5" fill="{{primary}}"/><circle cx="86" cy="86" r="5" fill="{{primary}}"/>`),

  // ── 8. Business & Contact (9) ─────────────────────────────────────────────
  v("biz-phone", "Phone", "business-contact", ["phone", "call", "contact"], "#1e3a8a", "#93c5fd",
    `<path d="M26 20h14l6 16-10 8c4 10 12 18 22 22l8-10 16 6v14c0 6-6 10-12 10-30-2-52-24-54-54 0-6 4-12 10-12z" fill="{{primary}}"/>`),
  v("biz-email", "Email Envelope", "business-contact", ["email", "mail", "contact"], "#1d4ed8", "#dbeafe",
    `<rect x="12" y="24" width="76" height="52" rx="6" fill="{{secondary}}" stroke="{{primary}}" stroke-width="4"/><polyline points="14,26 50,54 86,26" fill="none" stroke="{{primary}}" stroke-width="4"/>`),
  v("biz-website", "Website Globe", "business-contact", ["website", "web", "url"], "#0284c7", "#bae6fd",
    `<circle cx="50" cy="50" r="34" fill="{{secondary}}" stroke="{{primary}}" stroke-width="3.5"/><ellipse cx="50" cy="50" rx="16" ry="34" fill="none" stroke="{{primary}}" stroke-width="2.5"/><line x1="16" y1="50" x2="84" y2="50" stroke="{{primary}}" stroke-width="2.5"/>`),
  v("biz-location", "Office Pin", "business-contact", ["address", "location", "office"], "#dc2626", "#fecaca",
    `<path d="M50 14c-16 0-28 12-28 28 0 20 28 46 28 46s28-26 28-46c0-16-12-28-28-28z" fill="{{primary}}"/><circle cx="50" cy="42" r="9" fill="#fff"/>`),
  v("biz-briefcase", "Briefcase", "business-contact", ["briefcase", "business", "work"], "#334155", "#94a3b8",
    `<rect x="14" y="32" width="72" height="50" rx="6" fill="{{primary}}"/><path d="M36 32v-8c0-4 4-6 8-6h12c4 0 8 2 8 6v8" fill="none" stroke="{{primary}}" stroke-width="4"/><rect x="44" y="50" width="12" height="8" rx="2" fill="{{secondary}}"/>`),
  v("biz-clock", "Business Hours", "business-contact", ["clock", "time", "hours"], "#0f172a", "#38bdf8",
    `<circle cx="50" cy="50" r="36" fill="#fff" stroke="{{primary}}" stroke-width="4"/><polyline points="50,28 50,50 66,58" fill="none" stroke="{{secondary}}" stroke-width="4" stroke-linecap="round"/>`),
  v("biz-award", "Award Trophy", "business-contact", ["trophy", "award", "winner"], "#b45309", "#fde047",
    `<path d="M28 20h44v24c0 14-10 22-22 22s-22-8-22-22z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="3.5"/><line x1="50" y1="66" x2="50" y2="82" stroke="{{primary}}" stroke-width="5"/><line x1="34" y1="84" x2="66" y2="84" stroke="{{primary}}" stroke-width="5"/>`),
  v("biz-id-badge", "ID Badge", "business-contact", ["badge", "card", "id"], "#2563eb", "#dbeafe",
    `<rect x="14" y="24" width="72" height="52" rx="6" fill="{{secondary}}" stroke="{{primary}}" stroke-width="3.5"/><circle cx="34" cy="48" r="10" fill="{{primary}}"/><line x1="52" y1="42" x2="76" y2="42" stroke="{{primary}}" stroke-width="3.5"/><line x1="52" y1="54" x2="70" y2="54" stroke="{{primary}}" stroke-width="3.5"/>`),
  v("biz-qr", "QR Placeholder", "business-contact", ["qr", "scan", "business"], "#0f172a", "#cbd5e1",
    `<rect x="14" y="14" width="28" height="28" fill="none" stroke="{{primary}}" stroke-width="4"/><rect x="22" y="22" width="12" height="12" fill="{{primary}}"/><rect x="58" y="14" width="28" height="28" fill="none" stroke="{{primary}}" stroke-width="4"/><rect x="66" y="22" width="12" height="12" fill="{{primary}}"/><rect x="14" y="58" width="28" height="28" fill="none" stroke="{{primary}}" stroke-width="4"/><rect x="22" y="66" width="12" height="12" fill="{{primary}}"/><rect x="58" y="58" width="12" height="12" fill="{{primary}}"/><rect x="74" y="74" width="12" height="12" fill="{{primary}}"/>`),

  // ── 9. General Decorations (9) ────────────────────────────────────────────
  v("gen-star", "Star", "general", ["star", "rating", "decor"], "#eab308", "#fef08a",
    `<polygon points="50,12 61,36 88,40 68,58 73,85 50,72 27,85 32,58 12,40 39,36" fill="{{secondary}}" stroke="{{primary}}" stroke-width="3"/>`),
  v("gen-arrow", "Arrow Right", "general", ["arrow", "direction", "pointer"], "#2563eb", "#93c5fd",
    `<line x1="14" y1="50" x2="78" y2="50" stroke="{{primary}}" stroke-width="6" stroke-linecap="round"/><polyline points="58,28 82,50 58,72" fill="none" stroke="{{primary}}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`),
  v("gen-badge", "Seal Badge", "general", ["badge", "seal", "ribbon"], "#1d4ed8", "#fde047",
    `<circle cx="50" cy="42" r="24" fill="{{primary}}" stroke="{{secondary}}" stroke-width="4"/><polygon points="38,62 32,88 50,78 68,88 62,62" fill="{{secondary}}"/>`),
  v("gen-banner", "Banner Scroll", "general", ["banner", "ribbon", "title"], "#1e3a8a", "#93c5fd",
    `<rect x="18" y="30" width="64" height="32" rx="4" fill="{{primary}}"/><polygon points="10,38 18,38 18,62 10,62 14,50" fill="{{secondary}}"/><polygon points="90,38 82,38 82,62 90,62 86,50" fill="{{secondary}}"/>`),
  v("gen-bubble", "Speech Bubble", "general", ["speech", "bubble", "quote"], "#0284c7", "#e0f2fe",
    `<path d="M16 22h68c4 0 8 4 8 8v34c0 4-4 8-8 8H42L24 86V72H16c-4 0-8-4-8-8V30c0-4 4-8 8-8z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="3.5"/>`),
  v("gen-sparkle", "Sparkle Burst", "general", ["sparkle", "shine", "star"], "#f59e0b", "#fef08a",
    `<path d="M50 12L58 42 88 50 58 58 50 88 42 58 12 50 42 42z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2.5"/>`),
  v("gen-shield", "Check Shield", "general", ["shield", "verified", "crest"], "#0f766e", "#99f6e4",
    `<path d="M50 14l30 12v24c0 18-12 32-30 38-18-6-30-20-30-38V26z" fill="{{secondary}}" stroke="{{primary}}" stroke-width="3.5"/><polyline points="36,50 46,60 66,38" fill="none" stroke="{{primary}}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>`),
  v("gen-crown", "Crown", "general", ["crown", "royal", "king"], "#b45309", "#fde047",
    `<polygon points="14,74 18,30 38,50 50,24 62,50 82,30 86,74" fill="{{secondary}}" stroke="{{primary}}" stroke-width="3.5"/><rect x="14" y="74" width="72" height="10" rx="2" fill="{{primary}}"/>`),
  v("gen-diamond", "Diamond Gem", "general", ["diamond", "gem", "shape"], "#0284c7", "#7dd3fc",
    `<polygon points="30,22 70,22 88,44 50,84 12,44" fill="{{secondary}}" stroke="{{primary}}" stroke-width="3.5"/><line x1="12" y1="44" x2="88" y2="44" stroke="{{primary}}" stroke-width="2.5"/>`),

  // ── 10. Decorative Dividers (10) ──────────────────────────────────────────
  divItem("div-single", "Single Line", ["divider", "line", "single"], "#1e293b", "#94a3b8",
    `<line x1="8" y1="16" x2="312" y2="16" stroke="{{primary}}" stroke-width="3" stroke-linecap="round"/>`),
  divItem("div-double", "Double Line", ["divider", "line", "double"], "#1e3a8a", "#93c5fd",
    `<line x1="8" y1="12" x2="312" y2="12" stroke="{{primary}}" stroke-width="2.5"/><line x1="8" y1="20" x2="312" y2="20" stroke="{{secondary}}" stroke-width="1.5"/>`),
  divItem("div-dashed", "Dashed Line", ["divider", "dashed"], "#334155", "#94a3b8",
    `<line x1="8" y1="16" x2="312" y2="16" stroke="{{primary}}" stroke-width="3" stroke-dasharray="10 6"/>`),
  divItem("div-dotted", "Dotted Line", ["divider", "dotted"], "#334155", "#94a3b8",
    `<line x1="8" y1="16" x2="312" y2="16" stroke="{{primary}}" stroke-width="3.5" stroke-dasharray="2 8" stroke-linecap="round"/>`),
  divItem("div-diamond", "Diamond Divider", ["divider", "diamond", "ornament"], "#1e3a8a", "#60a5fa",
    `<line x1="8" y1="16" x2="144" y2="16" stroke="{{primary}}" stroke-width="2"/><polygon points="160,6 172,16 160,26 148,16" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2"/><line x1="176" y1="16" x2="312" y2="16" stroke="{{primary}}" stroke-width="2"/>`),
  divItem("div-floral", "Floral Divider", ["divider", "floral", "flower"], "#be185d", "#f472b6",
    `<line x1="8" y1="16" x2="136" y2="16" stroke="{{primary}}" stroke-width="2"/><circle cx="160" cy="16" r="8" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2"/><circle cx="144" cy="16" r="4" fill="{{primary}}"/><circle cx="176" cy="16" r="4" fill="{{primary}}"/><line x1="184" y1="16" x2="312" y2="16" stroke="{{primary}}" stroke-width="2"/>`),
  divItem("div-royal", "Royal Ornamental Divider", ["divider", "royal", "gold"], "#b45309", "#f59e0b",
    `<path d="M8 16h126c8-8 14-8 26 0 12-8 18-8 26 0h126" fill="none" stroke="{{primary}}" stroke-width="2.5"/><circle cx="160" cy="16" r="5" fill="{{secondary}}" stroke="{{primary}}" stroke-width="2"/>`),
  divItem("div-wave", "Wave Divider", ["divider", "wave"], "#0284c7", "#38bdf8",
    `<path d="M8 16q19-10 38 0t38 0 38 0 38 0 38 0 38 0 38 0 38 0" fill="none" stroke="{{primary}}" stroke-width="3" stroke-linecap="round"/>`),
  divItem("div-geometric", "Geometric Divider", ["divider", "geometric"], "#1d4ed8", "#0ea5e9",
    `<line x1="8" y1="16" x2="132" y2="16" stroke="{{primary}}" stroke-width="2.5"/><polygon points="148,8 156,24 140,24" fill="{{secondary}}"/><polygon points="172,24 180,8 164,8" fill="{{primary}}"/><line x1="188" y1="16" x2="312" y2="16" stroke="{{primary}}" stroke-width="2.5"/>`),
  divItem("div-signature", "Signature Line", ["divider", "signature", "teacher"], "#1e293b", "#64748b",
    `<line x1="8" y1="22" x2="312" y2="22" stroke="{{primary}}" stroke-width="2"/><line x1="8" y1="26" x2="312" y2="26" stroke="{{secondary}}" stroke-width="0.75"/>`),
  ...Object.values(CUSTOM_WEDDING_VECTORS),
  ...NEW_WEDDING_DECORATIVE_ENTRIES.map((entry) => entry.definition),
];

export interface CornerDecorationOptions {
  target: "top-left" | "top-right" | "bottom-left" | "bottom-right" | "all-four";
  sizeMm: number;
  insetMm: number;
  autoMirror: boolean;
  primaryColor: string;
  secondaryColor: string;
  linkedGroup: boolean;
}

/**
 * Inserts a single vector element or divider onto the active page.
 */
export function insertVectorElementToDocument(
  doc: DesignDocument,
  pageId: string,
  item: VectorElementDefinition,
  opts?: { primaryColor?: string; secondaryColor?: string }
): { document: DesignDocument; element: ImageDesignElement } {
  const { widthPt, heightPt } = getPageDimensionsPt(doc.dimensions, doc.orientation);
  const svg = renderVectorSvg(item, opts?.primaryColor, opts?.secondaryColor);
  const assetId = `vec-${item.id}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const asset: DesignAsset = {
    id: assetId,
    name: item.name,
    type: "svg",
    mimeType: "image/svg+xml",
    url: svgToDataUrl(svg),
    width: item.width,
    height: item.height,
  };

  const isFrame = item.id.startsWith("dec-frame-");
  const isDivider = item.category === "dividers";
  const isWideOrnament = !isFrame && !isDivider && item.width / Math.max(1, item.height) >= 2.2;
  const isTallOrnament = !isFrame && !isDivider && item.height / Math.max(1, item.width) >= 2.0;

  let targetW: number;
  let targetH: number;

  if (isFrame) {
    const fitScale = Math.min((widthPt * 0.94) / item.width, (heightPt * 0.94) / item.height);
    targetW = Math.max(40, Math.round(item.width * fitScale));
    targetH = Math.max(40, Math.round(item.height * fitScale));
  } else if (isDivider || isWideOrnament) {
    targetW = Math.min(280, Math.round(widthPt * 0.65));
    targetH = Math.max(12, Math.round((targetW / item.width) * item.height));
  } else if (isTallOrnament) {
    targetH = Math.min(180, Math.round(heightPt * 0.36));
    targetW = Math.max(20, Math.round((targetH / item.height) * item.width));
  } else {
    targetW = Math.min(90, Math.round(widthPt * 0.22));
    targetH = Math.max(16, Math.round((targetW / item.width) * item.height));
  }

  const page = doc.pages.find((p) => p.id === pageId) || doc.pages[0];
  const maxZ = page ? page.elements.reduce((m, e) => Math.max(m, e.zIndex || 0), 0) : 0;
  const minTextZ = page
    ? page.elements
        .filter((e) => e.type === "text")
        .reduce((m, e) => Math.min(m, e.zIndex ?? 1), Infinity)
    : Infinity;

  const element: ImageDesignElement = {
    id: `el-vec-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name: item.name,
    type: "image",
    assetId,
    fit: "contain",
    decorationRole: isFrame ? "page-border" : isDivider ? "divider" : "vector-element",
    elementSource: "user",
    decorationZone: isFrame ? "border" : isDivider ? "divider" : undefined,
    opacity: 1,
    locked: false,
    visible: true,
    zIndex: isFrame && Number.isFinite(minTextZ) ? Math.max(0, minTextZ - 1) : maxZ + 1,
    transform: {
      x: Math.round((widthPt - targetW) / 2),
      y: Math.round((heightPt - targetH) / 2),
      width: targetW,
      height: targetH,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
    },
  };

  const nextPages = doc.pages.map((p) =>
    p.id === page?.id ? { ...p, elements: [...p.elements, element] } : p
  );

  return {
    document: {
      ...doc,
      assets: { ...doc.assets, [assetId]: asset },
      pages: nextPages,
      metadata: { ...doc.metadata, updatedAt: new Date().toISOString() },
    },
    element,
  };
}

/**
 * Applies Smart Corner Decorations to one or all four corners with optional
 * automatic mirroring, symmetrical positioning, and linked group ID.
 */
export function applyCornerDecorationsToDocument(
  doc: DesignDocument,
  pageId: string,
  item: VectorElementDefinition,
  options: CornerDecorationOptions
): DesignDocument {
  const { widthPt, heightPt } = getPageDimensionsPt(doc.dimensions, doc.orientation);
  const sizePt = Math.max(12, Math.min(Math.min(widthPt, heightPt) * 0.35, mmToPoints(options.sizeMm)));
  const insetPt = Math.max(0, Math.min(Math.min(widthPt, heightPt) * 0.25, mmToPoints(options.insetMm)));

  const svg = renderVectorSvg(item, options.primaryColor, options.secondaryColor);
  const assetId = `corner-${item.id}-${Date.now().toString(36)}`;
  const asset: DesignAsset = {
    id: assetId,
    name: `${item.name} Corner`,
    type: "svg",
    mimeType: "image/svg+xml",
    url: svgToDataUrl(svg),
    width: item.width,
    height: item.height,
  };

  const corners: Array<{
    key: "top-left" | "top-right" | "bottom-left" | "bottom-right";
    x: number;
    y: number;
    flipX: boolean;
    flipY: boolean;
  }> = [
    { key: "top-left", x: insetPt, y: insetPt, flipX: false, flipY: false },
    { key: "top-right", x: widthPt - insetPt - sizePt, y: insetPt, flipX: options.autoMirror, flipY: false },
    { key: "bottom-left", x: insetPt, y: heightPt - insetPt - sizePt, flipX: false, flipY: options.autoMirror },
    { key: "bottom-right", x: widthPt - insetPt - sizePt, y: heightPt - insetPt - sizePt, flipX: options.autoMirror, flipY: options.autoMirror },
  ];

  const selectedCorners =
    options.target === "all-four"
      ? corners
      : corners.filter((c) => c.key === options.target);

  const groupId = options.linkedGroup
    ? `corner-group-${Date.now().toString(36)}`
    : undefined;

  const page = doc.pages.find((p) => p.id === pageId) || doc.pages[0];
  const baseZ = page ? page.elements.reduce((m, e) => Math.max(m, e.zIndex || 0), 0) : 0;

  const newElements: ImageDesignElement[] = selectedCorners.map((c, idx) => ({
    id: `el-corner-${c.key}-${Date.now().toString(36)}-${idx}`,
    name: `${item.name} (${c.key})`,
    type: "image",
    assetId,
    fit: "contain",
    flipX: c.flipX,
    flipY: c.flipY,
    groupId,
    decorationRole: "corner-ornament",
    elementSource: "user",
    decorationZone: "corner",
    opacity: 1,
    locked: false,
    visible: true,
    zIndex: baseZ + idx + 1,
    transform: {
      x: Number(c.x.toFixed(2)),
      y: Number(c.y.toFixed(2)),
      width: Number(sizePt.toFixed(2)),
      height: Number(sizePt.toFixed(2)),
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
    },
  }));

  const nextPages = doc.pages.map((p) =>
    p.id === page?.id
      ? { ...p, elements: [...p.elements, ...newElements] }
      : p
  );

  return {
    ...doc,
    assets: { ...doc.assets, [assetId]: asset },
    pages: nextPages,
    metadata: { ...doc.metadata, updatedAt: new Date().toISOString() },
  };
}

/**
 * Unlinks a grouped set of corner decorations so each corner can be edited independently.
 */
export function unlinkElementGroup(
  doc: DesignDocument,
  pageId: string,
  groupId: string
): DesignDocument {
  return {
    ...doc,
    pages: doc.pages.map((p) =>
      p.id === pageId
        ? {
            ...p,
            elements: p.elements.map((el) =>
              el.groupId === groupId ? { ...el, groupId: undefined } : el
            ),
          }
        : p
    ),
    metadata: { ...doc.metadata, updatedAt: new Date().toISOString() },
  };
}
