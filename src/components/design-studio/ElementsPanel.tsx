"use client";
/* eslint-disable @next/next/no-img-element */

import React, { useMemo, useState } from "react";
import { Search, Sparkles } from "lucide-react";
import type { DesignDocument, DesignPage } from "@/types/design-studio";
import {
  VECTOR_CATEGORIES,
  VECTOR_ELEMENTS_LIBRARY,
  applyCornerDecorationsToDocument,
  insertVectorElementToDocument,
  renderVectorSvg,
  svgToDataUrl,
  type VectorCategoryId,
  type VectorElementDefinition,
} from "@/lib/design-studio/vector-library";
import {
  ALL_WEDDING_DECORATIVE_ENTRIES,
  WEDDING_DECORATIVE_CATEGORIES,
  getWeddingDecorativeEntriesByCategory,
  type WeddingDecorativeCategoryId,
} from "@/lib/design-studio/decorative-assets/index";
import { STUDIO_FOCUS_RING } from "@/lib/design-studio/action-colors";

export interface ElementsPanelProps {
  document: DesignDocument;
  activePage: DesignPage;
  onDocumentChange: (doc: DesignDocument) => void;
  onSelectElement?: (elementId: string) => void;
}

export const ElementsPanel: React.FC<ElementsPanelProps> = ({
  document: doc,
  activePage,
  onDocumentChange,
  onSelectElement,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<VectorCategoryId | "all">("all");
  const [weddingSubCategory, setWeddingSubCategory] = useState<
    WeddingDecorativeCategoryId | "all"
  >("all");
  const [primaryColor, setPrimaryColor] = useState("#1e3a8a");
  const [secondaryColor, setSecondaryColor] = useState("#60a5fa");
  const [useCustomColors, setUseCustomColors] = useState(false);

  // Corner Decorations state
  const [showCornerMode, setShowCornerMode] = useState(false);
  const [cornerTarget, setCornerTarget] = useState<
    "all-four" | "top-left" | "top-right" | "bottom-left" | "bottom-right"
  >("all-four");
  const [cornerSizeMm, setCornerSizeMm] = useState(14);
  const [cornerInsetMm, setCornerInsetMm] = useState(10);
  const [cornerMirror, setCornerMirror] = useState(true);
  const [cornerLinked, setCornerLinked] = useState(true);

  // Dynamic counts for Wedding & Traditional subcategories
  const weddingSubCounts = useMemo(() => {
    const map: Record<WeddingDecorativeCategoryId | "all", number> = {
      all: ALL_WEDDING_DECORATIVE_ENTRIES.length,
      "hindu-traditional": 0,
      "muslim-traditional": 0,
      "bengali-traditional": 0,
      "floral-botanical": 0,
      "borders-frames": 0,
      "decorative-corners": 0,
      "dividers-flourishes": 0,
      "royal-vintage": 0,
    };
    for (const cat of WEDDING_DECORATIVE_CATEGORIES) {
      map[cat.id] = getWeddingDecorativeEntriesByCategory(cat.id).length;
    }
    return map;
  }, []);

  const filteredItems = useMemo(() => {
    const q = searchQuery.normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase();

    if (activeCategory === "wedding-traditional") {
      const entries =
        weddingSubCategory === "all"
          ? ALL_WEDDING_DECORATIVE_ENTRIES
          : getWeddingDecorativeEntriesByCategory(weddingSubCategory);
      if (!q) return entries.map((e) => e.definition);
      return entries
        .filter((e) => {
          const def = e.definition;
          const catLabel =
            WEDDING_DECORATIVE_CATEGORIES.find((c) => c.id === e.decorativeCategory)?.label || "";
          const haystack = `${def.name} ${def.tags.join(" ")} ${catLabel} ${e.decorativeCategory}`
            .normalize("NFC")
            .toLowerCase();
          return haystack.includes(q);
        })
        .map((e) => e.definition);
    }

    return VECTOR_ELEMENTS_LIBRARY.filter((item) => {
      if (activeCategory !== "all" && item.category !== activeCategory) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [searchQuery, activeCategory, weddingSubCategory]);

  // Memoize rendered SVG preview URLs so unrelated UI toggles don't re-encode SVGs
  const previewEntries = useMemo(
    () =>
      filteredItems.map((item) => ({
        item,
        previewUrl: svgToDataUrl(
          renderVectorSvg(
            item,
            useCustomColors ? primaryColor : item.defaultPrimary,
            useCustomColors ? secondaryColor : item.defaultSecondary
          )
        ),
      })),
    [filteredItems, useCustomColors, primaryColor, secondaryColor]
  );

  const handleSelectItem = (item: VectorElementDefinition) => {
    const p = useCustomColors ? primaryColor : item.defaultPrimary;
    const s = useCustomColors ? secondaryColor : item.defaultSecondary;

    const isFrame = item.id.startsWith("dec-frame-");
    const isCornerEligible =
      item.category !== "dividers" &&
      !isFrame &&
      item.width / Math.max(1, item.height) < 2.0 &&
      item.height / Math.max(1, item.width) < 2.0;

    if (showCornerMode && isCornerEligible) {
      const nextDoc = applyCornerDecorationsToDocument(doc, activePage.id, item, {
        target: cornerTarget,
        sizeMm: cornerSizeMm,
        insetMm: cornerInsetMm,
        autoMirror: cornerMirror,
        primaryColor: p,
        secondaryColor: s,
        linkedGroup: cornerLinked,
      });
      onDocumentChange(nextDoc);
      return;
    }

    const { document: nextDoc, element } = insertVectorElementToDocument(
      doc,
      activePage.id,
      item,
      { primaryColor: p, secondaryColor: s }
    );
    onDocumentChange(nextDoc);
    onSelectElement?.(element.id);
  };

  return (
    <div className="flex flex-col gap-2.5 text-xs" data-testid="elements-panel">
      {/* Search */}
      <div className="relative">
        <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-surface-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={`Search ${VECTOR_ELEMENTS_LIBRARY.length} icons, motifs, frames...`}
          className="w-full pl-8 pr-2.5 py-1.5 text-xs rounded-md border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800 focus:outline-none focus:ring-1 focus:ring-brand-500"
          data-testid="elements-search-input"
        />
      </div>

      {/* Category Filter */}
      <select
        aria-label="Vector Element Category"
        value={activeCategory}
        onChange={(e) => setActiveCategory(e.target.value as VectorCategoryId | "all")}
        className="w-full px-2 py-1.5 text-xs rounded-md border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800"
        data-testid="elements-category-select"
      >
        <option value="all">All Categories ({VECTOR_ELEMENTS_LIBRARY.length})</option>
        {VECTOR_CATEGORIES.map((cat) => (
          <option key={cat.id} value={cat.id}>
            {cat.label}
            {cat.id === "wedding-traditional"
              ? ` (${ALL_WEDDING_DECORATIVE_ENTRIES.length})`
              : ""}
          </option>
        ))}
      </select>

      {/* Wedding & Traditional Subcategory Filter Pills */}
      {activeCategory === "wedding-traditional" && (
        <div
          className="flex flex-wrap gap-1 pt-0.5"
          role="group"
          aria-label="Wedding decorative subcategories"
          data-testid="wedding-elements-subfilters"
        >
          <button
            type="button"
            aria-pressed={weddingSubCategory === "all"}
            onClick={() => setWeddingSubCategory("all")}
            data-testid="wedding-subfilter-all"
            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border transition-colors ${STUDIO_FOCUS_RING} ${
              weddingSubCategory === "all"
                ? "bg-brand-600 text-white border-brand-600"
                : "bg-surface-50 dark:bg-surface-800 text-surface-600 dark:text-surface-300 border-surface-200 dark:border-surface-700 hover:border-brand-400"
            }`}
          >
            All ({weddingSubCounts.all})
          </button>
          {WEDDING_DECORATIVE_CATEGORIES.map((sub) => {
            const active = weddingSubCategory === sub.id;
            return (
              <button
                key={sub.id}
                type="button"
                aria-pressed={active}
                onClick={() => setWeddingSubCategory(sub.id)}
                data-testid={`wedding-subfilter-${sub.id}`}
                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border transition-colors ${STUDIO_FOCUS_RING} ${
                  active
                    ? "bg-brand-600 text-white border-brand-600"
                    : "bg-surface-50 dark:bg-surface-800 text-surface-600 dark:text-surface-300 border-surface-200 dark:border-surface-700 hover:border-brand-400"
                }`}
              >
                {sub.label} ({weddingSubCounts[sub.id]})
              </button>
            );
          })}
        </div>
      )}

      {/* Color Override Toggle */}
      <div className="flex items-center justify-between gap-2 bg-surface-50 dark:bg-surface-800/60 px-2 py-1.5 rounded border border-surface-200 dark:border-surface-700">
        <label className="flex items-center gap-1.5 text-[11px] cursor-pointer">
          <input
            type="checkbox"
            checked={useCustomColors}
            onChange={(e) => setUseCustomColors(e.target.checked)}
          />
          <span>Custom Colors</span>
        </label>
        {useCustomColors && (
          <div className="flex items-center gap-1.5">
            <input
              type="color"
              value={primaryColor}
              onChange={(e) => setPrimaryColor(e.target.value)}
              title="Primary color"
              className="w-5 h-5 p-0 border border-surface-300 rounded cursor-pointer"
            />
            <input
              type="color"
              value={secondaryColor}
              onChange={(e) => setSecondaryColor(e.target.value)}
              title="Secondary color"
              className="w-5 h-5 p-0 border border-surface-300 rounded cursor-pointer"
            />
          </div>
        )}
      </div>

      {/* Smart Corner Decorations Mode */}
      <div className="rounded-lg border border-surface-200 dark:border-surface-700 p-2 space-y-2 bg-surface-50/70 dark:bg-surface-800/40">
        <label className="flex items-center justify-between text-[11px] font-semibold cursor-pointer">
          <span className="flex items-center gap-1 text-brand-700 dark:text-brand-300">
            <Sparkles className="w-3.5 h-3.5" />
            Corner Decorations Mode
          </span>
          <input
            type="checkbox"
            checked={showCornerMode}
            onChange={(e) => setShowCornerMode(e.target.checked)}
            data-testid="corner-mode-toggle"
          />
        </label>
        {showCornerMode && (
          <div className="space-y-1.5 text-[10px]">
            <select
              value={cornerTarget}
              onChange={(e) => setCornerTarget(e.target.value as any)}
              className="w-full px-1.5 py-1 rounded border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900"
            >
              <option value="all-four">All Four Corners</option>
              <option value="top-left">Top-Left Only</option>
              <option value="top-right">Top-Right Only</option>
              <option value="bottom-left">Bottom-Left Only</option>
              <option value="bottom-right">Bottom-Right Only</option>
            </select>
            <div className="grid grid-cols-2 gap-1.5">
              <label className="flex items-center justify-between">
                <span className="text-surface-500">Size (mm)</span>
                <input
                  type="number"
                  min={4}
                  max={40}
                  value={cornerSizeMm}
                  onChange={(e) => setCornerSizeMm(Math.max(4, Number(e.target.value) || 14))}
                  className="w-11 px-1 py-0.5 border border-surface-200 dark:border-surface-700 rounded"
                />
              </label>
              <label className="flex items-center justify-between">
                <span className="text-surface-500">Inset (mm)</span>
                <input
                  type="number"
                  min={0}
                  max={40}
                  value={cornerInsetMm}
                  onChange={(e) => setCornerInsetMm(Math.max(0, Number(e.target.value) || 10))}
                  className="w-11 px-1 py-0.5 border border-surface-200 dark:border-surface-700 rounded"
                />
              </label>
            </div>
            <div className="flex items-center justify-between pt-0.5">
              <label className="flex items-center gap-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cornerMirror}
                  onChange={(e) => setCornerMirror(e.target.checked)}
                />
                Auto-mirror
              </label>
              <label className="flex items-center gap-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cornerLinked}
                  onChange={(e) => setCornerLinked(e.target.checked)}
                />
                Link group
              </label>
            </div>
            <p className="text-[10px] text-surface-500">
              Click any ornament below to place at selected corner(s).
            </p>
          </div>
        )}
      </div>

      {/* Compact Thumbnail Grid */}
      <div className="grid grid-cols-3 gap-1.5 max-h-[340px] overflow-y-auto pr-0.5">
        {previewEntries.length === 0 ? (
          <div className="col-span-3 py-6 px-3 text-center space-y-2 text-[11px] text-surface-500 dark:text-surface-400">
            <p>No decorative elements match your search.</p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                if (activeCategory === "wedding-traditional") {
                  setWeddingSubCategory("all");
                }
              }}
              className="px-2.5 py-1 rounded bg-surface-100 dark:bg-surface-800 text-surface-700 dark:text-surface-200 font-semibold hover:bg-surface-200 dark:hover:bg-surface-700"
            >
              Reset Search
            </button>
          </div>
        ) : (
          previewEntries.map(({ item, previewUrl }) => {
            const isFrame = item.id.startsWith("dec-frame-");
            const isWide =
              item.category === "dividers" ||
              (!isFrame && item.width / Math.max(1, item.height) >= 2.2);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectItem(item)}
                title={`Insert ${item.name}`}
                className={`flex flex-col items-center justify-center gap-1 p-1.5 rounded-lg border border-surface-200 dark:border-surface-700 hover:border-brand-500 hover:bg-brand-50/40 dark:hover:bg-brand-950/30 transition-colors ${STUDIO_FOCUS_RING} ${
                  isWide ? "col-span-3 flex-row justify-between px-2" : ""
                }`}
                data-testid={`vector-item-${item.id}`}
              >
                <img
                  src={previewUrl}
                  alt={item.name}
                  loading="lazy"
                  className={
                    isWide
                      ? "w-28 h-6 object-contain"
                      : isFrame
                      ? "w-9 h-12 object-contain"
                      : "w-9 h-9 object-contain"
                  }
                />
                <span className="text-[10px] text-surface-600 dark:text-surface-300 truncate max-w-full">
                  {item.name}
                </span>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};
