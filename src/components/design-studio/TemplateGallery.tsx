"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  Search,
  Sparkles,
  Plus,
  CreditCard,
  Heart,
  BookOpen,
  UserCheck,
  FileText,
  Eye,
  Check,
  X,
  Layers,
} from "lucide-react";
import type {
  DesignCategory,
  DesignDocument,
  DesignTemplateDefinition,
  PhysicalDimensions,
} from "@/types/design-studio";
import {
  ALL_DESIGN_TEMPLATES,
  getTemplatesByCategory,
  instantiateTemplate,
} from "@/lib/design-studio/template-registry";
import { createEmptyDesignDocument } from "@/lib/design-studio/template-foundation";
import {
  LETTERHEAD_PRESETS,
  getDefaultDimensionsForCategory,
  getDimensionPresetsByCategory,
} from "@/constants/design-dimensions";
import {
  calculateResponsiveFitScale,
  getPageDimensionsPt,
} from "@/lib/design-studio/coordinate-converter";
import {
  createCustomWeddingPhysicalDimensions,
  createDefaultWeddingPageSetup,
  formatMmDisplay,
  isNativeWeddingTemplateSetup,
  mmToInchesDisplay,
  resolveOrientedDimensionsMm,
  type WeddingPageSetupState,
} from "@/lib/design-studio/wedding-sizing";
import {
  WEDDING_GALLERY_FILTERS,
  computeWeddingCategoryCounts,
  getWeddingSubCategoryLabel,
  matchesWeddingTemplateSearch,
  type WeddingFilterId,
} from "@/lib/design-studio/wedding-gallery-helpers";
import {
  createCustomLetterheadPhysicalDimensions,
  createDefaultLetterheadPageSetup,
  getLetterheadShortPresetLabel,
} from "@/lib/design-studio/letterhead-sizing";
import { STUDIO_FOCUS_RING } from "@/lib/design-studio/action-colors";
import { CanvasStage } from "./CanvasStage";
import { WeddingPageSetupControls } from "./WeddingPageSetupControls";
import { WeddingTemplateThumbnail } from "./WeddingTemplateThumbnail";

export interface TemplateGalleryProps {
  /** Initial category filter (defaults to "visiting-card") */
  initialCategory?: DesignCategory;
  /** Optional category allowlist (defaults to all Design Studio categories) */
  allowedCategories?: DesignCategory[];
  /** Optional header eyebrow override */
  eyebrowText?: string;
  /** Optional main heading override */
  headingText?: string;
  /** Optional subtitle override */
  subtitleText?: string;
  /** Callback fired when user selects and opens a template or blank document */
  onOpenDocument: (doc: DesignDocument) => void;
  /** Optional container class name */
  className?: string;
}

const CATEGORY_TABS: Array<{
  id: DesignCategory;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  tagline: string;
}> = [
  {
    id: "visiting-card",
    label: "Visiting Cards",
    icon: CreditCard,
    tagline: "Standard 3.5×2 inch business calling cards with Front & Back editing",
  },
  {
    id: "wedding-card",
    label: "Wedding Cards",
    icon: Heart,
    tagline: "Royal 5×7 inch wedding invitations and festive ceremonial announcements",
  },
  {
    id: "project-cover",
    label: "Project Covers",
    icon: BookOpen,
    tagline: "Academic A4 assignment & capstone covers for schools and universities",
  },
  {
    id: "id-card",
    label: "ID Cards",
    icon: UserCheck,
    tagline: "Standard CR80 85.6×54 mm staff, student, and event badges",
  },
  {
    id: "letterhead",
    label: "Letterheads",
    icon: FileText,
    tagline:
      "Create professional A4 letterheads for businesses, schools, organizations and personal use with fully editable designs.",
  },
];

export const TemplateGallery: React.FC<TemplateGalleryProps> = ({
  initialCategory = "visiting-card",
  allowedCategories,
  eyebrowText = "Design Studio Template Catalog",
  headingText = "Choose a Template or Blank Canvas",
  subtitleText = "Every template is 100% editable with vector shapes, live text reflow, and high-DPI print precision.",
  onOpenDocument,
  className = "",
}) => {
  const visibleCategoryTabs = useMemo(() => {
    if (!allowedCategories || allowedCategories.length === 0) {
      return CATEGORY_TABS;
    }
    return CATEGORY_TABS.filter((tab) => allowedCategories.includes(tab.id));
  }, [allowedCategories]);

  const effectiveInitialCategory =
    visibleCategoryTabs.some((t) => t.id === initialCategory)
      ? initialCategory
      : visibleCategoryTabs[0]?.id || initialCategory;

  const [activeCategory, setActiveCategory] = useState<DesignCategory>(effectiveInitialCategory);

  useEffect(() => {
    if (visibleCategoryTabs.some((t) => t.id === initialCategory)) {
      setActiveCategory(initialCategory);
    }
  }, [initialCategory, visibleCategoryTabs]);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [previewTemplate, setPreviewTemplate] = useState<DesignTemplateDefinition | null>(null);

  // Custom blank canvas sizing modal state
  const [showBlankCustomModal, setShowBlankCustomModal] = useState<boolean>(false);
  const [customWidthMm, setCustomWidthMm] = useState<number>(88.9);
  const [customHeightMm, setCustomHeightMm] = useState<number>(50.8);

  // Wedding card pre-design page setup state (persists across browsing/searching)
  const [weddingSetup, setWeddingSetup] = useState<WeddingPageSetupState>(() =>
    createDefaultWeddingPageSetup()
  );
  // Letterhead pre-design page setup state (defaults to A4 Portrait)
  const [letterheadSetup, setLetterheadSetup] = useState<WeddingPageSetupState>(() =>
    createDefaultLetterheadPageSetup()
  );
  const [isLetterheadSetupValid, setIsLetterheadSetupValid] = useState<boolean>(true);
  const [weddingSubFilter, setWeddingSubFilter] = useState<WeddingFilterId>("all");
  const [previewPageIndex, setPreviewPageIndex] = useState<number>(0);
  const [isWeddingSetupValid, setIsWeddingSetupValid] = useState<boolean>(true);
  const [weddingTemplateWarning, setWeddingTemplateWarning] = useState<string | null>(null);

  const weddingCategoryCounts = useMemo(
    () => computeWeddingCategoryCounts(getTemplatesByCategory("wedding-card")),
    []
  );

  // Filter templates by category, wedding subcategory, and search
  const filteredTemplates = useMemo(() => {
    let list = getTemplatesByCategory(activeCategory);
    if (activeCategory === "wedding-card") {
      if (weddingSubFilter !== "all") {
        list = list.filter((t) => t.subCategory === weddingSubFilter);
      }
      if (searchQuery.trim()) {
        list = list.filter((t) => matchesWeddingTemplateSearch(t, searchQuery));
      }
      return list;
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.tags.some((tag) => tag.toLowerCase().includes(q))
      );
    }
    return list;
  }, [activeCategory, weddingSubFilter, searchQuery]);

  // Cache instantiated CanvasStage preview documents only for non-wedding categories
  // (Wedding cards use lazy low-res cached raster thumbnails via WeddingTemplateThumbnail)
  const templatePreviews = useMemo(() => {
    const map = new Map<string, DesignDocument>();
    if (activeCategory === "wedding-card") {
      return map;
    }
    for (const tpl of filteredTemplates) {
      if (activeCategory === "letterhead" && tpl.createAdaptiveDocument) {
        map.set(
          tpl.id,
          tpl.createAdaptiveDocument({
            dimensions: letterheadSetup.dimensions,
            orientation: letterheadSetup.orientation,
          })
        );
      } else {
        map.set(tpl.id, tpl.createDocument());
      }
    }
    return map;
  }, [activeCategory, filteredTemplates, letterheadSetup.dimensions, letterheadSetup.orientation]);

  // On-demand adaptive preview document for the expanded Preview Modal
  const expandedPreviewDoc = useMemo(() => {
    if (!previewTemplate) return null;
    if (previewTemplate.category === "wedding-card" && previewTemplate.createAdaptiveDocument) {
      return previewTemplate.createAdaptiveDocument({
        dimensions: weddingSetup.dimensions,
        orientation: weddingSetup.orientation,
        pageCount: weddingSetup.pageCount,
      });
    }
    if (previewTemplate.category === "letterhead" && previewTemplate.createAdaptiveDocument) {
      return previewTemplate.createAdaptiveDocument({
        dimensions: letterheadSetup.dimensions,
        orientation: letterheadSetup.orientation,
      });
    }
    return templatePreviews.get(previewTemplate.id) || previewTemplate.createDocument();
  }, [previewTemplate, templatePreviews, weddingSetup.dimensions, weddingSetup.orientation, weddingSetup.pageCount, letterheadSetup.dimensions, letterheadSetup.orientation]);

  useEffect(() => {
    setPreviewPageIndex(0);
  }, [previewTemplate]);

  // Open Template Action
  const handleSelectTemplate = (template: DesignTemplateDefinition) => {
    if (template.category === "wedding-card") {
      if (!isWeddingSetupValid) {
        setWeddingTemplateWarning("Please fix invalid custom dimensions before opening a design.");
        return;
      }
      const isNative = isNativeWeddingTemplateSetup(weddingSetup);
      if (!isNative && !template.createAdaptiveDocument) {
        const oriented = resolveOrientedDimensionsMm(
          weddingSetup.dimensions,
          weddingSetup.orientation
        );
        setWeddingTemplateWarning(
          `"${template.title}" is calibrated for 5 × 7 in Portrait (1 page). Adaptive template layouts for ${formatMmDisplay(oriented.widthMm)} × ${formatMmDisplay(oriented.heightMm)} mm (${weddingSetup.orientation}, ${weddingSetup.pageCount} page${weddingSetup.pageCount > 1 ? "s" : ""}) will be enabled in Phase 3. You can start a Blank Canvas at your selected size or switch to 5 × 7 in Portrait.`
        );
        return;
      }
      setWeddingTemplateWarning(null);
      const instantiated = instantiateTemplate(template, {
        dimensions: weddingSetup.dimensions,
        orientation: weddingSetup.orientation,
        pageCount: weddingSetup.pageCount,
      });
      onOpenDocument(instantiated);
      return;
    }

    if (template.category === "letterhead") {
      if (!isLetterheadSetupValid) return;
      const instantiated = instantiateTemplate(template, {
        dimensions: letterheadSetup.dimensions,
        orientation: letterheadSetup.orientation,
      });
      onOpenDocument(instantiated);
      return;
    }

    const instantiated = instantiateTemplate(template);
    onOpenDocument(instantiated);
  };

  // Open Blank Canvas Action
  const handleOpenBlankDefault = () => {
    if (activeCategory === "letterhead") {
      if (!isLetterheadSetupValid) return;
      const emptyDoc = createEmptyDesignDocument(
        "letterhead",
        undefined,
        letterheadSetup.orientation,
        letterheadSetup.dimensions
      );
      onOpenDocument(emptyDoc);
      return;
    }
    if (activeCategory === "wedding-card") {
      if (!isWeddingSetupValid) {
        setWeddingTemplateWarning("Please enter valid dimensions (20–1000 mm) before creating a blank canvas.");
        return;
      }
      setWeddingTemplateWarning(null);
      const emptyDoc = createEmptyDesignDocument(
        "wedding-card",
        undefined,
        weddingSetup.orientation,
        weddingSetup.dimensions,
        weddingSetup.pageCount
      );
      onOpenDocument(emptyDoc);
      return;
    }
    const emptyDoc = createEmptyDesignDocument(activeCategory);
    onOpenDocument(emptyDoc);
  };

  const handleOpenBlankCustom = () => {
    const validW = Math.min(1000, Math.max(20, customWidthMm));
    const validH = Math.min(1000, Math.max(20, customHeightMm));

    if (activeCategory === "wedding-card") {
      const dimensions = createCustomWeddingPhysicalDimensions(validW, validH);
      const orientation = validW > validH ? "landscape" : "portrait";
      const emptyDoc = createEmptyDesignDocument(
        "wedding-card",
        "Custom Wedding Card",
        orientation,
        dimensions,
        weddingSetup.pageCount
      );
      setWeddingSetup((prev) => ({
        ...prev,
        presetId: "custom",
        dimensions,
        orientation,
      }));
      onOpenDocument(emptyDoc);
      setShowBlankCustomModal(false);
      return;
    }

    if (activeCategory === "letterhead") {
      const dimensions = createCustomLetterheadPhysicalDimensions(validW, validH);
      const orientation = validW > validH ? "landscape" : "portrait";
      const emptyDoc = createEmptyDesignDocument(
        "letterhead",
        "Custom Letterhead",
        orientation,
        dimensions
      );
      setLetterheadSetup((prev) => ({
        ...prev,
        presetId: "custom",
        dimensions,
        orientation,
      }));
      onOpenDocument(emptyDoc);
      setShowBlankCustomModal(false);
      return;
    }

    const dimensions: PhysicalDimensions = {
      widthMm: validW,
      heightMm: validH,
      bleedMm: 2.0,
      safeMarginMm: 3.0,
      targetDpi: 300,
    };
    const emptyDoc = createEmptyDesignDocument(
      activeCategory,
      `Custom ${activeCategory} Design`,
      validW >= validH ? "landscape" : "portrait",
      dimensions
    );
    onOpenDocument(emptyDoc);
    setShowBlankCustomModal(false);
  };

  const activeCategoryMeta = CATEGORY_TABS.find((c) => c.id === activeCategory);

  return (
    <div
      className={`flex flex-col w-full min-h-screen bg-surface-50 dark:bg-surface-950 text-surface-900 dark:text-surface-100 p-4 sm:p-6 lg:p-8 ${className}`}
      data-testid="template-gallery"
    >
      {/* 1. Gallery Header */}
      <div className="max-w-7xl mx-auto w-full mb-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-surface-200 dark:border-surface-800">
          <div>
            <div className="flex items-center gap-2 text-brand-600 dark:text-brand-400 font-semibold text-xs tracking-wider uppercase mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{eyebrowText}</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-surface-900 dark:text-white">
              {headingText}
            </h2>
            <p className="text-xs sm:text-sm text-surface-500 dark:text-surface-400 mt-1">
              {subtitleText}
            </p>
          </div>

          {/* Search Input */}
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-surface-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search templates, tags..."
              className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 text-surface-800 dark:text-surface-100 placeholder-surface-400 focus:outline-none focus:ring-2 focus:ring-brand-500 shadow-xs"
              data-testid="gallery-search-input"
            />
          </div>
        </div>

        {/* 2. Category Filter Tabs (hidden when restricted to a single category) */}
        {visibleCategoryTabs.length > 1 && (
          <div className="flex items-center gap-2 overflow-x-auto py-4 scrollbar-none">
            {visibleCategoryTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveCategory(tab.id);
                    setSearchQuery("");
                  }}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all shadow-xs ${
                    isActive
                      ? "bg-brand-600 text-white shadow-brand-500/20"
                      : "bg-white dark:bg-surface-900 text-surface-600 dark:text-surface-300 hover:bg-surface-100 dark:hover:bg-surface-800 border border-surface-200 dark:border-surface-800"
                  }`}
                  data-testid={`category-tab-${tab.id}`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? "text-white" : "text-brand-500"}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Category Description Banner */}
        {activeCategoryMeta && (
          <div className="text-xs text-surface-500 dark:text-surface-400 pb-2">
            {activeCategoryMeta.tagline}
          </div>
        )}

        {/* Letterhead Pre-Design Page Size & Orientation Setup */}
        {activeCategory === "letterhead" && (
          <div className="mt-3">
            <WeddingPageSetupControls
              value={letterheadSetup}
              onChange={setLetterheadSetup}
              showPageCount={false}
              heading="Letterhead Paper Size & Orientation"
              onValidityChange={setIsLetterheadSetupValid}
              presets={LETTERHEAD_PRESETS}
              createCustomDimensions={createCustomLetterheadPhysicalDimensions}
              getPresetLabel={(p) => getLetterheadShortPresetLabel(p.id, p.name)}
            />
          </div>
        )}

        {/* Wedding Card Pre-Design Page Size & Orientation Setup + Subcategory Filters */}
        {activeCategory === "wedding-card" && (
          <div className="mt-3 space-y-3">
            <WeddingPageSetupControls
              value={weddingSetup}
              onChange={(next) => {
                setWeddingSetup(next);
                setWeddingTemplateWarning(null);
              }}
              onValidityChange={setIsWeddingSetupValid}
            />

            {/* Wedding Subcategory Filter Pills */}
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label="Wedding template categories"
              data-testid="wedding-subcategory-filters"
            >
              {WEDDING_GALLERY_FILTERS.map((filter) => {
                const isActive = weddingSubFilter === filter.id;
                const count = weddingCategoryCounts[filter.id] ?? 0;
                return (
                  <button
                    key={filter.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setWeddingSubFilter(filter.id)}
                    data-testid={`wedding-filter-${filter.id}`}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all border ${STUDIO_FOCUS_RING} ${
                      isActive
                        ? "bg-brand-600 text-white border-brand-600 shadow-xs"
                        : "bg-white dark:bg-surface-900 text-surface-600 dark:text-surface-300 border-surface-200 dark:border-surface-800 hover:border-brand-400 dark:hover:border-brand-500"
                    }`}
                  >
                    <span>{filter.label}</span>
                    <span
                      className={`ml-1.5 text-[10px] px-1.5 py-0.2 rounded-full ${
                        isActive
                          ? "bg-white/20 text-white"
                          : "bg-surface-100 dark:bg-surface-800 text-surface-500 dark:text-surface-400"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
            {weddingTemplateWarning && (
              <div
                className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/60 text-amber-900 dark:text-amber-100 text-xs"
                role="alert"
                data-testid="wedding-template-phase-notice"
              >
                <span className="flex-1 min-w-[220px]">{weddingTemplateWarning}</span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setWeddingSetup(createDefaultWeddingPageSetup());
                      setWeddingTemplateWarning(null);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white dark:bg-surface-900 border border-amber-300 dark:border-amber-700 font-semibold hover:bg-amber-100 dark:hover:bg-amber-900/40"
                  >
                    Reset to 5 × 7 Portrait
                  </button>
                  <button
                    type="button"
                    onClick={handleOpenBlankDefault}
                    className="px-2.5 py-1 rounded-lg bg-brand-600 hover:bg-brand-700 text-white font-semibold"
                  >
                    Open Blank Canvas
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 3. Templates Grid */}
      <div
        className={
          activeCategory === "wedding-card"
            ? "max-w-[1600px] mx-auto w-full grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4 sm:gap-5"
            : "max-w-7xl mx-auto w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
        }
      >
        {/* Card 1: Start From Blank Canvas */}
        <div className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-surface-300 dark:border-surface-700 rounded-xl bg-white/50 dark:bg-surface-900/40 hover:border-brand-500 dark:hover:border-brand-500 hover:bg-brand-50/20 transition-all text-center min-h-[300px] group shadow-xs">
          <div className="w-12 h-12 rounded-full bg-surface-100 dark:bg-surface-800 group-hover:bg-brand-100 dark:group-hover:bg-brand-900/50 flex items-center justify-center text-surface-500 dark:text-surface-400 group-hover:text-brand-600 transition-colors mb-4">
            <Plus className="w-6 h-6" />
          </div>
          <h2 className="text-sm font-bold text-surface-900 dark:text-white mb-1">
            Start Blank Canvas
          </h2>
          <p className="text-xs text-surface-500 dark:text-surface-400 max-w-[200px] mb-6">
            {activeCategory === "wedding-card"
              ? `Create a blank ${formatMmDisplay(resolveOrientedDimensionsMm(weddingSetup.dimensions, weddingSetup.orientation).widthMm)} × ${formatMmDisplay(resolveOrientedDimensionsMm(weddingSetup.dimensions, weddingSetup.orientation).heightMm)} mm (${weddingSetup.pageCount} page${weddingSetup.pageCount > 1 ? "s" : ""}) canvas.`
              : activeCategory === "letterhead"
                ? `Create a blank ${formatMmDisplay(resolveOrientedDimensionsMm(letterheadSetup.dimensions, letterheadSetup.orientation).widthMm)} × ${formatMmDisplay(resolveOrientedDimensionsMm(letterheadSetup.dimensions, letterheadSetup.orientation).heightMm)} mm (${letterheadSetup.orientation}) letterhead.`
                : "Create a custom layout using standard category dimensions."}
          </p>

          <div className="flex flex-col gap-2 w-full max-w-[200px]">
            <button
              type="button"
              onClick={handleOpenBlankDefault}
              className="w-full py-2 px-3 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-xs font-semibold transition-colors shadow-xs"
              data-testid="blank-default-btn"
            >
              {activeCategory === "wedding-card" || activeCategory === "letterhead"
                ? "Create Blank Canvas"
                : "Standard Size"}
            </button>
            <button
              type="button"
              onClick={() => {
                if (activeCategory === "wedding-card") {
                  const oriented = resolveOrientedDimensionsMm(
                    weddingSetup.dimensions,
                    weddingSetup.orientation
                  );
                  setCustomWidthMm(oriented.widthMm);
                  setCustomHeightMm(oriented.heightMm);
                } else if (activeCategory === "letterhead") {
                  const oriented = resolveOrientedDimensionsMm(
                    letterheadSetup.dimensions,
                    letterheadSetup.orientation
                  );
                  setCustomWidthMm(oriented.widthMm);
                  setCustomHeightMm(oriented.heightMm);
                } else {
                  const def = getDefaultDimensionsForCategory(activeCategory);
                  setCustomWidthMm(def.widthMm);
                  setCustomHeightMm(def.heightMm);
                }
                setShowBlankCustomModal(true);
              }}
              className="w-full py-1.5 px-3 bg-surface-100 dark:bg-surface-800 hover:bg-surface-200 dark:hover:bg-surface-700 text-surface-700 dark:text-surface-200 rounded-lg text-xs font-medium transition-colors"
              data-testid="blank-custom-btn"
            >
              Custom Sizing
            </button>
          </div>
        </div>

        {/* Empty Search / Filter State (Wedding Cards) */}
        {activeCategory === "wedding-card" && filteredTemplates.length === 0 && (
          <div
            className="col-span-full flex flex-col items-center justify-center p-10 rounded-xl border border-surface-200 dark:border-surface-800 bg-white dark:bg-surface-900 text-center space-y-3"
            data-testid="wedding-empty-search-state"
          >
            <p className="text-sm font-bold text-surface-900 dark:text-white">
              No wedding templates match your search or category filter.
            </p>
            <p className="text-xs text-surface-500 dark:text-surface-400 max-w-md">
              Try searching for keywords like Hindu, Nikah, Bengali, Floral, Royal, Marigold, Ganesha, Peacock, or শুভ বিবাহ. Your selected page size and orientation will be preserved.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              {searchQuery.trim() && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  data-testid="wedding-clear-search-btn"
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-surface-100 dark:bg-surface-800 text-surface-700 dark:text-surface-200 hover:bg-surface-200 dark:hover:bg-surface-700 ${STUDIO_FOCUS_RING}`}
                >
                  Clear Search
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setWeddingSubFilter("all");
                }}
                data-testid="wedding-reset-filters-btn"
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-brand-600 hover:bg-brand-700 text-white ${STUDIO_FOCUS_RING}`}
              >
                Reset Filters
              </button>
            </div>
          </div>
        )}

        {/* Empty Search / Filter State (Other Categories) */}
        {activeCategory !== "wedding-card" && filteredTemplates.length === 0 && (
          <div
            className="sm:col-span-1 lg:col-span-2 xl:col-span-3 flex flex-col items-center justify-center p-10 rounded-xl border border-surface-200 dark:border-surface-800 bg-white dark:bg-surface-900 text-center space-y-3"
            data-testid="category-empty-state"
          >
            <p className="text-sm font-bold text-surface-900 dark:text-white">
              {searchQuery.trim()
                ? "No templates match your search."
                : "No templates available in this category yet."}
            </p>
            <p className="text-xs text-surface-500 dark:text-surface-400 max-w-md">
              {searchQuery.trim()
                ? "Try another keyword or clear your search filter, or start from a blank canvas."
                : "You can start designing right away using the Start Blank Canvas card."}
            </p>
            {searchQuery.trim() && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-surface-100 dark:bg-surface-800 text-surface-700 dark:text-surface-200 hover:bg-surface-200 dark:hover:bg-surface-700 ${STUDIO_FOCUS_RING}`}
              >
                Clear Search
              </button>
            )}
          </div>
        )}

        {/* Template Cards */}
        {filteredTemplates.map((template) => {
          const isWeddingCard = template.category === "wedding-card";
          const docPreview = isWeddingCard
            ? null
            : templatePreviews.get(template.id) || template.createDocument();
          const cardDimensions = isWeddingCard
            ? weddingSetup.dimensions
            : docPreview!.dimensions;
          const cardOrientation = isWeddingCard
            ? weddingSetup.orientation
            : docPreview!.orientation;
          const pageCount = isWeddingCard
            ? weddingSetup.pageCount
            : docPreview!.pages.length;
          const oriented = resolveOrientedDimensionsMm(cardDimensions, cardOrientation);
          const { widthPt, heightPt } = getPageDimensionsPt(cardDimensions, cardOrientation);
          const fitScale = calculateResponsiveFitScale(widthPt, heightPt, 230, 165, 8);
          const previewZoom = Math.max(0.1, Math.min(2.0, fitScale / (96 / 72)));

          return (
            <div
              key={template.id}
              className="flex flex-col bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl overflow-hidden shadow-xs hover:shadow-md transition-all group"
              data-testid={`template-card-${template.id}`}
            >
              {/* Card Preview Container */}
              <div
                className={`relative bg-surface-100 dark:bg-surface-950 flex items-center justify-center cursor-pointer overflow-hidden ${
                  isWeddingCard ? "p-2" : "p-4 min-h-[190px]"
                }`}
                onClick={() => setPreviewTemplate(template)}
              >
                {/* Live Mini Preview Render (Lazy Raster for Wedding, CanvasStage for others) */}
                {isWeddingCard ? (
                  <div className="pointer-events-none w-full transition-transform duration-200 group-hover:scale-[1.015]">
                    <WeddingTemplateThumbnail
                      template={template}
                      dimensions={weddingSetup.dimensions}
                      orientation={weddingSetup.orientation}
                      pageCount={weddingSetup.pageCount}
                    />
                  </div>
                ) : (
                  <div className="pointer-events-none transform scale-90 transition-transform group-hover:scale-95 duration-200">
                    <CanvasStage
                      page={docPreview!.pages[0]}
                      dimensions={docPreview!.dimensions}
                      orientation={docPreview!.orientation}
                      assets={docPreview!.assets}
                      showBleedAndGuides={false}
                      zoom={previewZoom}
                    />
                  </div>
                )}

                {/* Hover Action Overlay */}
                <div className="absolute inset-0 bg-surface-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPreviewTemplate(template);
                    }}
                    className="p-2 bg-white text-surface-800 hover:text-brand-600 rounded-full shadow-md text-xs font-semibold"
                    title="Inspect Preview"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelectTemplate(template);
                    }}
                    className="py-1.5 px-3 bg-brand-600 hover:bg-brand-700 text-white rounded-lg shadow-md text-xs font-semibold flex items-center gap-1"
                  >
                    <span>Use Template</span>
                  </button>
                </div>

                {/* Page Count Badge */}
                {pageCount > 1 && (
                  <div className="absolute top-2 right-2 bg-surface-900/80 text-white text-[10px] font-semibold px-2 py-0.5 rounded-full flex items-center gap-1 backdrop-blur-xs">
                    <Layers className="w-3 h-3" />
                    <span>{pageCount} Pages</span>
                  </div>
                )}
              </div>

              {/* Card Body */}
              {isWeddingCard ? (
                <div className="p-3 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2 text-[10.5px] text-surface-500 dark:text-surface-400">
                    {template.subCategory ? (
                      <span className="font-semibold text-brand-700 dark:text-brand-300 truncate">
                        {getWeddingSubCategoryLabel(template.subCategory)}
                      </span>
                    ) : (
                      <span className="font-semibold text-brand-700 dark:text-brand-300 truncate">
                        Classic Wedding
                      </span>
                    )}
                    <span className="shrink-0 tabular-nums">
                      {formatMmDisplay(oriented.widthMm)}×{formatMmDisplay(oriented.heightMm)} mm
                    </span>
                  </div>

                  <h2
                    className="text-sm font-bold text-surface-900 dark:text-white truncate"
                    title={template.description}
                  >
                    {template.title}
                  </h2>

                  <button
                    type="button"
                    onClick={() => handleSelectTemplate(template)}
                    className="w-full py-2 px-3 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-brand-500"
                    data-testid={`use-template-btn-${template.id}`}
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Use Template</span>
                  </button>
                </div>
              ) : (
                <div className="p-4 flex flex-col flex-1">
                  <div className="flex items-center justify-between text-[11px] text-surface-400 mb-1">
                    <span className="font-medium">
                      {formatMmDisplay(oriented.widthMm)} × {formatMmDisplay(oriented.heightMm)} mm
                    </span>
                    <span className="capitalize">{cardOrientation}</span>
                  </div>
                  <h2 className="text-sm font-bold text-surface-900 dark:text-white truncate">
                    {template.title}
                  </h2>
                  <p className="text-xs text-surface-500 dark:text-surface-400 mt-1 line-clamp-2 flex-1">
                    {template.description}
                  </p>

                  {/* Tags */}
                  <div className="flex flex-wrap gap-1 mt-3">
                    {template.tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="text-[10px] px-1.5 py-0.5 rounded bg-surface-100 dark:bg-surface-800 text-surface-600 dark:text-surface-400 font-medium"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>

                  {/* Action Button */}
                  <button
                    type="button"
                    onClick={() => handleSelectTemplate(template)}
                    className="w-full mt-4 py-2 px-3 bg-surface-50 dark:bg-surface-800 hover:bg-brand-600 hover:text-white dark:hover:bg-brand-600 text-surface-700 dark:text-surface-200 rounded-lg text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 border border-surface-200 dark:border-surface-700"
                    data-testid={`use-template-btn-${template.id}`}
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Customize Template</span>
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* 4. Full Template Preview Modal */}
      {previewTemplate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-surface-950/70 backdrop-blur-xs p-4 animate-fadeIn"
          onClick={() => setPreviewTemplate(null)}
          data-testid="template-preview-modal"
        >
          <div
            className="bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-2xl max-w-2xl w-full p-6 shadow-2xl overflow-hidden relative flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-surface-100 dark:border-surface-800">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold text-surface-900 dark:text-white">
                    {previewTemplate.title}
                  </h2>
                  {previewTemplate.subCategory && (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800">
                      {getWeddingSubCategoryLabel(previewTemplate.subCategory)}
                    </span>
                  )}
                </div>
                <p className="text-xs text-surface-500 dark:text-surface-400 mt-0.5">
                  {previewTemplate.description}
                </p>
                {expandedPreviewDoc && (
                  <p className="text-[11px] font-medium text-surface-500 dark:text-surface-400 mt-1">
                    {(() => {
                      const o = resolveOrientedDimensionsMm(
                        expandedPreviewDoc.dimensions,
                        expandedPreviewDoc.orientation
                      );
                      return `${formatMmDisplay(o.widthMm)} × ${formatMmDisplay(o.heightMm)} mm (${mmToInchesDisplay(o.widthMm)} × ${mmToInchesDisplay(o.heightMm)} in) • ${expandedPreviewDoc.orientation} • ${expandedPreviewDoc.pages.length} Page${expandedPreviewDoc.pages.length > 1 ? "s" : ""}`;
                    })()}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setPreviewTemplate(null)}
                aria-label="Close template preview"
                className="p-1 rounded-full text-surface-400 hover:text-surface-700 dark:hover:text-surface-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Optional Multi-Page Toggle inside Preview Modal */}
            {expandedPreviewDoc && expandedPreviewDoc.pages.length > 1 && (
              <div className="flex items-center justify-center gap-2">
                {expandedPreviewDoc.pages.map((p, idx) => (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={previewPageIndex === idx}
                    onClick={() => setPreviewPageIndex(idx)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-colors ${STUDIO_FOCUS_RING} ${
                      previewPageIndex === idx
                        ? "bg-brand-600 text-white border-brand-600"
                        : "bg-surface-50 dark:bg-surface-800 text-surface-600 dark:text-surface-300 border-surface-200 dark:border-surface-700"
                    }`}
                  >
                    {p.name || `Page ${idx + 1}`}
                  </button>
                ))}
              </div>
            )}

            {/* Modal Canvas Preview */}
            <div className="bg-surface-100 dark:bg-surface-950 p-6 rounded-xl flex items-center justify-center min-h-[300px] max-h-[60vh] overflow-auto">
              {expandedPreviewDoc && (() => {
                const doc = expandedPreviewDoc;
                const activePage = doc.pages[previewPageIndex] || doc.pages[0];
                const { widthPt, heightPt } = getPageDimensionsPt(
                  doc.dimensions,
                  doc.orientation
                );
                const modalFitScale = calculateResponsiveFitScale(widthPt, heightPt, 500, 340, 16);
                const modalZoom = Math.max(0.15, Math.min(2.0, modalFitScale / (96 / 72)));
                return (
                  <CanvasStage
                    page={activePage}
                    dimensions={doc.dimensions}
                    orientation={doc.orientation}
                    assets={doc.assets}
                    showBleedAndGuides={true}
                    zoom={modalZoom}
                  />
                );
              })()}
            </div>

            {/* Modal Footer Actions */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setPreviewTemplate(null)}
                className="px-4 py-2 text-xs font-semibold text-surface-600 dark:text-surface-300 hover:bg-surface-100 dark:hover:bg-surface-800 rounded-lg transition-colors"
              >
                Back to Catalog
              </button>
              <button
                type="button"
                onClick={() => {
                  handleSelectTemplate(previewTemplate);
                  setPreviewTemplate(null);
                }}
                className="px-5 py-2 text-xs font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-lg transition-colors shadow-sm flex items-center gap-1.5"
                data-testid="modal-use-template-btn"
              >
                <Check className="w-4 h-4" />
                <span>Open in Design Studio</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. Blank Canvas Custom Dimensions Modal */}
      {showBlankCustomModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-surface-950/70 backdrop-blur-xs p-4 animate-fadeIn"
          onClick={() => setShowBlankCustomModal(false)}
          data-testid="custom-dimensions-modal"
        >
          <div
            className="bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl max-w-sm w-full p-6 shadow-2xl relative flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-surface-100 dark:border-surface-800">
              <h2 className="text-sm font-bold text-surface-900 dark:text-white">
                Custom Page Dimensions (mm)
              </h2>
              <button
                type="button"
                onClick={() => setShowBlankCustomModal(false)}
                className="text-surface-400 hover:text-surface-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-medium text-surface-500">Width (mm)</label>
                <input
                  type="number"
                  min={20}
                  max={1000}
                  step={0.1}
                  value={customWidthMm}
                  onChange={(e) => setCustomWidthMm(Number(e.target.value) || 20)}
                  className="px-2.5 py-1.5 border border-surface-200 dark:border-surface-700 rounded bg-surface-50 dark:bg-surface-800 text-xs font-medium"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-medium text-surface-500">Height (mm)</label>
                <input
                  type="number"
                  min={20}
                  max={1000}
                  step={0.1}
                  value={customHeightMm}
                  onChange={(e) => setCustomHeightMm(Number(e.target.value) || 20)}
                  className="px-2.5 py-1.5 border border-surface-200 dark:border-surface-700 rounded bg-surface-50 dark:bg-surface-800 text-xs font-medium"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowBlankCustomModal(false)}
                className="px-3 py-1.5 text-xs text-surface-600 hover:bg-surface-100 rounded"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleOpenBlankCustom}
                className="px-4 py-1.5 text-xs font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-lg shadow-sm"
              >
                Create Document
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TemplateGallery;
