/**
 * Design Studio — Wedding Gallery Filtering, Multilingual Search & Thumbnail Cache
 *
 * Provides:
 * 1. Dynamic subcategory filters & counts derived from registered templates
 * 2. Unicode-normalized multilingual & motif search matching
 * 3. Bounded, session-level, concurrency-limited low-res thumbnail cache
 */

import type {
  DesignOrientation,
  DesignTemplateDefinition,
  PhysicalDimensions,
  WeddingSubCategory,
} from "../../types/design-studio.ts";
import { renderPageToCanvas } from "./export/raster-adapter.ts";
import { releaseCanvasBuffer } from "../utils/memory.ts";
import { resolveOrientedDimensionsMm } from "./wedding-sizing.ts";

export type WeddingFilterId = "all" | WeddingSubCategory;

export interface WeddingFilterOption {
  id: WeddingFilterId;
  label: string;
}

export const WEDDING_GALLERY_FILTERS: readonly WeddingFilterOption[] = [
  { id: "all", label: "All Templates" },
  { id: "hindu-traditional", label: "Hindu Traditional" },
  { id: "muslim-nikah", label: "Muslim Nikah" },
  { id: "bengali-traditional", label: "Bengali Traditional" },
  { id: "floral-botanical", label: "Floral & Botanical" },
  { id: "royal-luxury", label: "Royal & Luxury" },
  { id: "modern-minimalist", label: "Modern & Minimalist" },
] as const;

export function getWeddingSubCategoryLabel(subCategory?: WeddingSubCategory): string {
  const found = WEDDING_GALLERY_FILTERS.find((f) => f.id === subCategory);
  return found ? found.label : "Wedding Invitation";
}

/**
 * Dynamically computes template counts per filter from the actual registry list.
 */
export function computeWeddingCategoryCounts(
  templates: readonly DesignTemplateDefinition[]
): Record<WeddingFilterId, number> {
  const counts: Record<WeddingFilterId, number> = {
    all: templates.length,
    "hindu-traditional": 0,
    "muslim-nikah": 0,
    "bengali-traditional": 0,
    "floral-botanical": 0,
    "royal-luxury": 0,
    "modern-minimalist": 0,
  };

  for (const tpl of templates) {
    if (tpl.subCategory && tpl.subCategory in counts) {
      counts[tpl.subCategory]++;
    }
  }

  return counts;
}

/**
 * Multilingual & motif synonym map so users can search in English, Hindi, or Bengali.
 */
const SUBCATEGORY_KEYWORDS: Record<WeddingSubCategory, string[]> = {
  "hindu-traditional": [
    "hindu",
    "vivah",
    "shubh",
    "mangal",
    "शादी",
    "विवाह",
    "शुभ विवाह",
    "गणेश",
    "कलश",
  ],
  "muslim-nikah": [
    "muslim",
    "nikah",
    "walima",
    "islamic",
    "निकाह",
    "वलीमा",
    "নিকাহ",
  ],
  "bengali-traditional": [
    "bengali",
    "bangla",
    "shubho bibaho",
    "শুভ বিবাহ",
    "বিবাহ",
    "আলপনা",
    "টপর",
    "মুকুট",
  ],
  "floral-botanical": ["floral", "botanical", "flower", "rose", "garden", "फूल"],
  "royal-luxury": ["royal", "luxury", "palace", "gold", "imperial", "शाही"],
  "modern-minimalist": ["modern", "minimal", "minimalist", "contemporary", "pastel"],
};

export function normalizeSearchText(input: string): string {
  return input.normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase();
}

export function matchesWeddingTemplateSearch(
  template: DesignTemplateDefinition,
  rawQuery: string
): boolean {
  const q = normalizeSearchText(rawQuery);
  if (!q) return true;

  const subLabel = template.subCategory
    ? getWeddingSubCategoryLabel(template.subCategory)
    : "";
  const extraKeywords = template.subCategory
    ? SUBCATEGORY_KEYWORDS[template.subCategory] || []
    : [];

  const haystackParts = [
    template.title,
    template.description,
    template.subCategory || "",
    subLabel,
    ...template.tags,
    ...extraKeywords,
  ];

  const normalizedHaystack = normalizeSearchText(haystackParts.join(" "));
  return normalizedHaystack.includes(q);
}

// ============================================================================
// Bounded Session-Level Wedding Thumbnail Cache & Concurrency Queue
// ============================================================================

export interface WeddingThumbnailKeyParams {
  templateId: string;
  revision?: string;
  dimensions: PhysicalDimensions;
  orientation: DesignOrientation;
  pageCount: 1 | 2;
  maxEdgePx?: number;
}

export const WEDDING_THUMBNAIL_REVISION = "p4-v2";
const DEFAULT_THUMBNAIL_MAX_EDGE_PX = 480;

export function buildWeddingThumbnailCacheKey(params: WeddingThumbnailKeyParams): string {
  const oriented = resolveOrientedDimensionsMm(params.dimensions, params.orientation);
  const w = Number(oriented.widthMm.toFixed(2));
  const h = Number(oriented.heightMm.toFixed(2));
  const maxEdge = params.maxEdgePx || DEFAULT_THUMBNAIL_MAX_EDGE_PX;
  return `${params.templateId}|rev:${params.revision || WEDDING_THUMBNAIL_REVISION}|${w}x${h}|${params.orientation}|p:${params.pageCount}|px:${maxEdge}`;
}

const MAX_CACHE_ENTRIES = 60;
const MAX_CONCURRENT_RENDERS = 3;

class WeddingThumbnailCacheManager {
  private cache = new Map<string, string>();
  private inFlight = new Map<string, Promise<string | null>>();
  private activeRenders = 0;
  private queue: Array<() => void> = [];

  public get(key: string): string | undefined {
    const val = this.cache.get(key);
    if (val !== undefined) {
      // Refresh LRU order
      this.cache.delete(key);
      this.cache.set(key, val);
    }
    return val;
  }

  private set(key: string, dataUrl: string) {
    if (this.cache.has(key)) {
      this.cache.delete(key);
    }
    this.cache.set(key, dataUrl);
    while (this.cache.size > MAX_CACHE_ENTRIES) {
      const oldestKey = this.cache.keys().next().value;
      if (oldestKey !== undefined) {
        this.cache.delete(oldestKey);
      } else {
        break;
      }
    }
  }

  private acquireSlot(): Promise<void> {
    if (this.activeRenders < MAX_CONCURRENT_RENDERS) {
      this.activeRenders++;
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      this.queue.push(() => {
        this.activeRenders++;
        resolve();
      });
    });
  }

  private releaseSlot() {
    this.activeRenders = Math.max(0, this.activeRenders - 1);
    const next = this.queue.shift();
    if (next) next();
  }

  /**
   * Renders and caches a low-resolution thumbnail using the existing raster-adapter.
   * Deduplicates concurrent requests and limits active canvas allocations.
   */
  public getOrRender(
    key: string,
    template: DesignTemplateDefinition,
    options: {
      dimensions: PhysicalDimensions;
      orientation: DesignOrientation;
      pageCount: 1 | 2;
    }
  ): Promise<string | null> {
    const cached = this.get(key);
    if (cached) return Promise.resolve(cached);

    const existingPromise = this.inFlight.get(key);
    if (existingPromise) return existingPromise;

    const promise = (async (): Promise<string | null> => {
      if (typeof window === "undefined") return null;
      await this.acquireSlot();
      try {
        // Re-check cache after waiting in queue
        const afterWait = this.get(key);
        if (afterWait) return afterWait;

        const doc = template.createAdaptiveDocument
          ? template.createAdaptiveDocument(options)
          : template.createDocument();
        const page = doc.pages[0];
        if (!page) return null;

        // Compute bounded thumbnail DPI (~480px on longest edge for crisp 2x/retina card previews, never 300 DPI)
        const oriented = resolveOrientedDimensionsMm(doc.dimensions, doc.orientation);
        const maxSideMm = Math.max(oriented.widthMm, oriented.heightMm, 20);
        const targetDpi = Math.max(
          48,
          Math.min(120, Math.round((DEFAULT_THUMBNAIL_MAX_EDGE_PX / maxSideMm) * 25.4))
        );

        const canvas = await renderPageToCanvas(doc, page, targetDpi);
        try {
          const dataUrl = canvas.toDataURL("image/png");
          this.set(key, dataUrl);
          return dataUrl;
        } finally {
          releaseCanvasBuffer(canvas);
        }
      } catch {
        return null;
      } finally {
        this.releaseSlot();
        this.inFlight.delete(key);
      }
    })();

    this.inFlight.set(key, promise);
    return promise;
  }

  public clear() {
    this.cache.clear();
    this.inFlight.clear();
  }
}

export const weddingThumbnailCache = new WeddingThumbnailCacheManager();
