"use client";
/* eslint-disable @next/next/no-img-element */

import React, { useMemo, useState } from "react";
import { AlertTriangle, Check, Search, Sparkles, X } from "lucide-react";
import type { DesignDocument } from "@/types/design-studio";
import {
  VECTOR_ELEMENTS_LIBRARY,
  renderVectorSvg,
  sanitizeSvgMarkup,
  svgToDataUrl,
} from "@/lib/design-studio/vector-library";
import { CUSTOM_WEDDING_VECTORS } from "@/lib/design-studio/decorative-assets/legacy-wedding-vectors";
import {
  WEDDING_DECORATIVE_THEMES,
  WEDDING_THEME_CATEGORIES,
  getWeddingThemeById,
  type WeddingDecorativeTheme,
  type WeddingThemeCategoryId,
} from "@/lib/design-studio/wedding-templates/decorative-themes";
import {
  applyDecorativeThemeToDocument,
  inspectWeddingThemeSafety,
} from "@/lib/design-studio/wedding-templates/apply-decorative-theme";
import { STUDIO_FOCUS_RING } from "@/lib/design-studio/action-colors";
import { CanvasViewport } from "./CanvasViewport";

export interface WeddingThemeModalProps {
  isOpen: boolean;
  onClose: () => void;
  document: DesignDocument;
  activePageId: string;
  onApplyTheme: (updatedDocument: DesignDocument) => void;
}

function getOrnamentDataUrl(
  ornamentId: string,
  primaryColor: string,
  secondaryColor: string
): string {
  const def =
    CUSTOM_WEDDING_VECTORS[ornamentId] ||
    VECTOR_ELEMENTS_LIBRARY.find((item) => item.id === ornamentId);
  if (!def) return "";
  const svg = sanitizeSvgMarkup(renderVectorSvg(def, primaryColor, secondaryColor));
  return svgToDataUrl(svg);
}

const ThemeThumbnailCard: React.FC<{
  theme: WeddingDecorativeTheme;
  isSelected: boolean;
  isActiveOnDoc: boolean;
  onSelect: () => void;
}> = ({ theme, isSelected, isActiveOnDoc, onSelect }) => {
  const headerUrl = useMemo(
    () =>
      getOrnamentDataUrl(
        theme.headerOrnament.ornamentId,
        theme.palette.primary,
        theme.palette.secondary
      ),
    [theme]
  );
  const cornerUrl = useMemo(
    () =>
      getOrnamentDataUrl(
        theme.cornerOrnament.ornamentId,
        theme.palette.primary,
        theme.palette.secondary
      ),
    [theme]
  );
  const dividerUrl = useMemo(
    () =>
      getOrnamentDataUrl(
        theme.dividerOrnament.ornamentId,
        theme.palette.primary,
        theme.palette.secondary
      ),
    [theme]
  );

  return (
    <button
      type="button"
      onClick={onSelect}
      data-testid={`wedding-theme-card-${theme.id}`}
      className={`group text-left rounded-xl border p-2 transition-all flex flex-col gap-1.5 ${STUDIO_FOCUS_RING} ${
        isSelected
          ? "border-brand-600 ring-2 ring-brand-500/30 bg-brand-50/40 dark:bg-brand-950/30"
          : "border-surface-200 dark:border-surface-700 hover:border-brand-400 dark:hover:border-brand-500 bg-white dark:bg-surface-900"
      }`}
    >
      <div
        className="relative w-full aspect-[5/7] rounded-lg overflow-hidden flex flex-col items-center justify-between p-2.5 shadow-inner"
        style={{
          backgroundColor: theme.palette.background,
          border: `2px solid ${theme.frame.outerStroke}`,
        }}
      >
        <div
          className="absolute inset-1.5 pointer-events-none rounded-sm"
          style={{ border: `1px solid ${theme.frame.innerStroke}` }}
        />

        {cornerUrl && (
          <>
            <img
              src={cornerUrl}
              alt=""
              className="absolute top-1.5 left-1.5 w-6 h-6 object-contain pointer-events-none"
            />
            <img
              src={cornerUrl}
              alt=""
              className="absolute top-1.5 right-1.5 w-6 h-6 object-contain pointer-events-none -scale-x-100"
            />
            <img
              src={cornerUrl}
              alt=""
              className="absolute bottom-1.5 left-1.5 w-6 h-6 object-contain pointer-events-none -scale-y-100"
            />
            <img
              src={cornerUrl}
              alt=""
              className="absolute bottom-1.5 right-1.5 w-6 h-6 object-contain pointer-events-none -scale-x-100 -scale-y-100"
            />
          </>
        )}

        <div className="relative z-10 w-full flex justify-center pt-1.5">
          {headerUrl && (
            <img
              src={headerUrl}
              alt=""
              className="max-h-9 max-w-[74%] object-contain pointer-events-none"
            />
          )}
        </div>

        <div className="relative z-10 flex flex-col items-center gap-1 text-center px-1">
          <div
            className="w-14 h-1.5 rounded-full opacity-75"
            style={{ backgroundColor: theme.palette.headingColor }}
          />
          {dividerUrl && (
            <img
              src={dividerUrl}
              alt=""
              className="max-h-3.5 max-w-[80%] object-contain pointer-events-none"
            />
          )}
          <div
            className="w-10 h-1 rounded-full opacity-50"
            style={{ backgroundColor: theme.palette.bodyColor }}
          />
        </div>

        <div className="relative z-10 flex items-center gap-1 pb-0.5">
          <span
            className="w-2.5 h-2.5 rounded-full border border-black/15"
            style={{ backgroundColor: theme.palette.primary }}
          />
          <span
            className="w-2.5 h-2.5 rounded-full border border-black/15"
            style={{ backgroundColor: theme.palette.secondary }}
          />
          <span
            className="w-2.5 h-2.5 rounded-full border border-black/15"
            style={{ backgroundColor: theme.palette.background }}
          />
        </div>

        {isActiveOnDoc && (
          <span className="absolute top-1.5 right-1.5 z-20 px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[9px] font-bold shadow-xs">
            Active
          </span>
        )}
      </div>

      <div className="px-0.5">
        <div className="flex items-center justify-between gap-1">
          <span className="text-xs font-semibold text-surface-900 dark:text-white truncate">
            {theme.name}
          </span>
          {isSelected && <Check className="w-3.5 h-3.5 text-brand-600 shrink-0" />}
        </div>
        <span className="text-[10px] text-surface-500 dark:text-surface-400 block truncate">
          {WEDDING_THEME_CATEGORIES.find((c) => c.id === theme.category)?.label}
        </span>
      </div>
    </button>
  );
};

export const WeddingThemeModal: React.FC<WeddingThemeModalProps> = ({
  isOpen,
  onClose,
  document: doc,
  activePageId,
  onApplyTheme,
}) => {
  const [activeCategory, setActiveCategory] = useState<WeddingThemeCategoryId | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedThemeId, setSelectedThemeId] = useState<string>(
    () =>
      getWeddingThemeById(doc.metadata.weddingThemeId)?.id ||
      WEDDING_DECORATIVE_THEMES[0].id
  );

  // Application settings
  const [replaceTemplateDecorations, setReplaceTemplateDecorations] = useState(true);
  const [applyBackground, setApplyBackground] = useState(true);
  const [applyBorder, setApplyBorder] = useState(true);
  const [applyTextColors, setApplyTextColors] = useState(false);
  const [applyToAllPages, setApplyToAllPages] = useState(false);
  const [confirmReplaceCustomBackground, setConfirmReplaceCustomBackground] = useState(false);
  const [confirmReplaceCustomBorder, setConfirmReplaceCustomBorder] = useState(false);
  const [forceReplaceModifiedDecorations, setForceReplaceModifiedDecorations] = useState(false);
  const [previewPageId, setPreviewPageId] = useState(activePageId);

  const safety = useMemo(
    () => inspectWeddingThemeSafety(doc, applyToAllPages ? undefined : activePageId),
    [doc, applyToAllPages, activePageId]
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<WeddingThemeCategoryId | "all", number> = {
      all: WEDDING_DECORATIVE_THEMES.length,
      "hindu-traditional": 0,
      "muslim-traditional": 0,
      "bengali-traditional": 0,
      "floral-botanical": 0,
      "royal-luxury": 0,
    };
    for (const t of WEDDING_DECORATIVE_THEMES) {
      counts[t.category] += 1;
    }
    return counts;
  }, []);

  const filteredThemes = useMemo(() => {
    const q = searchQuery.normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase();
    return WEDDING_DECORATIVE_THEMES.filter((theme) => {
      if (activeCategory !== "all" && theme.category !== activeCategory) return false;
      if (!q) return true;
      const catLabel =
        WEDDING_THEME_CATEGORIES.find((c) => c.id === theme.category)?.label || "";
      const haystack = `${theme.name} ${theme.description} ${catLabel} ${theme.tags.join(" ")}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [activeCategory, searchQuery]);

  const selectedTheme = useMemo(
    () => getWeddingThemeById(selectedThemeId) || WEDDING_DECORATIVE_THEMES[0],
    [selectedThemeId]
  );

  // Independent, non-mutating live preview on user's actual current invitation
  const previewResult = useMemo(() => {
    if (!isOpen) return null;
    return applyDecorativeThemeToDocument(doc, selectedTheme, {
      replaceTemplateDecorations,
      applyBackground,
      applyBorder,
      applyTextColors,
      applyToAllPages,
      activePageId,
      confirmReplaceCustomBackground,
      confirmReplaceCustomBorder,
      forceReplaceModifiedDecorations,
    });
  }, [
    isOpen,
    doc,
    selectedTheme,
    replaceTemplateDecorations,
    applyBackground,
    applyBorder,
    applyTextColors,
    applyToAllPages,
    activePageId,
    confirmReplaceCustomBackground,
    confirmReplaceCustomBorder,
    forceReplaceModifiedDecorations,
  ]);

  if (!isOpen || !previewResult) return null;

  const previewPage =
    previewResult.document.pages.find((p) => p.id === previewPageId) ||
    previewResult.document.pages[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wedding-theme-modal-title"
      data-testid="wedding-theme-modal"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-2xl shadow-2xl w-full max-w-6xl max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-surface-200 dark:border-surface-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2
                id="wedding-theme-modal-title"
                className="text-base font-bold text-surface-900 dark:text-white"
              >
                Apply Decorative Theme
              </h2>
              <p className="text-xs text-surface-500 dark:text-surface-400">
                Switch traditional ornaments, borders, and backdrop while preserving all your text, uploaded photos, and layout size.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-surface-500 hover:bg-surface-100 dark:hover:bg-surface-800"
            aria-label="Close theme modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body: Left Theme Picker + Right Live Preview & Settings */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden">
          {/* Left: Category Filters, Search & Lightweight Theme Grid */}
          <div className="lg:col-span-7 flex flex-col min-h-0 border-b lg:border-b-0 lg:border-r border-surface-200 dark:border-surface-800 p-4 gap-3 overflow-hidden">
            {/* Search */}
            <div className="relative">
              <Search className="w-4 h-4 text-surface-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search themes (e.g. Marigold, Mehrab, Alpana, Rose, Royal)..."
                data-testid="wedding-theme-search-input"
                className="w-full pl-9 pr-8 py-2 text-xs rounded-lg border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-950 text-surface-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-surface-400 hover:text-surface-600"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Category Filter Pills */}
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setActiveCategory("all")}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                  activeCategory === "all"
                    ? "bg-brand-600 text-white shadow-xs"
                    : "bg-surface-100 dark:bg-surface-800 text-surface-600 dark:text-surface-300 hover:bg-surface-200 dark:hover:bg-surface-700"
                }`}
              >
                All Themes ({categoryCounts.all})
              </button>
              {WEDDING_THEME_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                    activeCategory === cat.id
                      ? "bg-brand-600 text-white shadow-xs"
                      : "bg-surface-100 dark:bg-surface-800 text-surface-600 dark:text-surface-300 hover:bg-surface-200 dark:hover:bg-surface-700"
                  }`}
                >
                  {cat.label} ({categoryCounts[cat.id]})
                </button>
              ))}
            </div>

            {/* Grid */}
            <div className="flex-1 overflow-y-auto pr-1">
              {filteredThemes.length === 0 ? (
                <div className="py-12 text-center text-xs text-surface-500 dark:text-surface-400 space-y-2">
                  <p>No decorative themes match your search.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setActiveCategory("all");
                    }}
                    className="px-3 py-1.5 rounded-lg bg-brand-600 text-white font-semibold"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {filteredThemes.map((theme) => (
                    <ThemeThumbnailCard
                      key={theme.id}
                      theme={theme}
                      isSelected={theme.id === selectedTheme.id}
                      isActiveOnDoc={doc.metadata.weddingThemeId === theme.id}
                      onSelect={() => setSelectedThemeId(theme.id)}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right: Live Invitation Preview & Safe Application Settings */}
          <div className="lg:col-span-5 flex flex-col min-h-0 p-4 gap-3 bg-surface-50/70 dark:bg-surface-950/60 overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-surface-900 dark:text-white">
                  Live Preview: {selectedTheme.name}
                </div>
                <div className="text-[11px] text-surface-500 dark:text-surface-400">
                  {selectedTheme.description}
                </div>
              </div>
              {previewResult.document.pages.length > 1 && (
                <div className="flex items-center gap-1 shrink-0">
                  {previewResult.document.pages.map((p, idx) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPreviewPageId(p.id)}
                      className={`px-2 py-1 rounded text-[10px] font-semibold ${
                        p.id === previewPage.id
                          ? "bg-brand-600 text-white"
                          : "bg-white dark:bg-surface-800 text-surface-600 dark:text-surface-300 border border-surface-200 dark:border-surface-700"
                      }`}
                    >
                      P{idx + 1}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Single Live CanvasViewport Preview */}
            <div className="w-full h-[270px] sm:h-[300px] rounded-xl border border-surface-200 dark:border-surface-800 bg-surface-200/50 dark:bg-surface-900 overflow-hidden flex items-center justify-center">
              {previewPage && (
                <CanvasViewport
                  page={previewPage}
                  dimensions={previewResult.document.dimensions}
                  orientation={previewResult.document.orientation}
                  assets={previewResult.document.assets}
                  fitToContainer={true}
                />
              )}
            </div>

            {/* Layout Warnings */}
            {previewResult.warnings.length > 0 && (
              <div
                className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-[11px] flex items-start gap-2"
                role="alert"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  {previewResult.warnings.map((w, i) => (
                    <div key={i}>{w}</div>
                  ))}
                </div>
              </div>
            )}

            {/* Theme Application Settings */}
            <div className="rounded-xl border border-surface-200 dark:border-surface-800 bg-white dark:bg-surface-900 p-3 space-y-2 text-xs">
              <div className="text-[11px] font-bold uppercase tracking-wider text-surface-400">
                Theme Application Settings
              </div>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={replaceTemplateDecorations}
                  onChange={(e) => setReplaceTemplateDecorations(e.target.checked)}
                  className="rounded border-surface-300 text-brand-600 focus:ring-brand-500"
                />
                <span className="text-surface-800 dark:text-surface-200">
                  Replace template decorations
                </span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={applyBackground}
                  onChange={(e) => setApplyBackground(e.target.checked)}
                  className="rounded border-surface-300 text-brand-600 focus:ring-brand-500"
                />
                <span className="text-surface-800 dark:text-surface-200">
                  Apply theme background
                </span>
              </label>

              {applyBackground && safety.hasCustomOrUnknownBackground && (
                <label className="ml-5 flex items-center gap-2 cursor-pointer text-[11px] text-amber-700 dark:text-amber-300">
                  <input
                    type="checkbox"
                    checked={confirmReplaceCustomBackground}
                    onChange={(e) => setConfirmReplaceCustomBackground(e.target.checked)}
                    className="rounded border-amber-400 text-amber-600 focus:ring-amber-500"
                  />
                  <span>Replace my customized / existing background</span>
                </label>
              )}

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={applyBorder}
                  onChange={(e) => setApplyBorder(e.target.checked)}
                  className="rounded border-surface-300 text-brand-600 focus:ring-brand-500"
                />
                <span className="text-surface-800 dark:text-surface-200">
                  Apply theme border
                </span>
              </label>

              {applyBorder && safety.hasCustomOrLockedBorder && (
                <label className="ml-5 flex items-center gap-2 cursor-pointer text-[11px] text-amber-700 dark:text-amber-300">
                  <input
                    type="checkbox"
                    checked={confirmReplaceCustomBorder}
                    onChange={(e) => setConfirmReplaceCustomBorder(e.target.checked)}
                    className="rounded border-amber-400 text-amber-600 focus:ring-amber-500"
                  />
                  <span>Replace my customized / locked page border</span>
                </label>
              )}

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={applyTextColors}
                  onChange={(e) => setApplyTextColors(e.target.checked)}
                  className="rounded border-surface-300 text-brand-600 focus:ring-brand-500"
                />
                <span className="text-surface-800 dark:text-surface-200">
                  Apply theme text colors (unlocked text only)
                </span>
              </label>

              {doc.pages.length > 1 && (
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={applyToAllPages}
                    onChange={(e) => setApplyToAllPages(e.target.checked)}
                    className="rounded border-surface-300 text-brand-600 focus:ring-brand-500"
                  />
                  <span className="text-surface-800 dark:text-surface-200">
                    Apply to all pages ({doc.pages.length} pages)
                  </span>
                </label>
              )}

              {safety.modifiedTemplateDecorationCount > 0 && replaceTemplateDecorations && (
                <label className="flex items-center gap-2 cursor-pointer text-[11px] text-amber-700 dark:text-amber-300">
                  <input
                    type="checkbox"
                    checked={forceReplaceModifiedDecorations}
                    onChange={(e) => setForceReplaceModifiedDecorations(e.target.checked)}
                    className="rounded border-amber-400 text-amber-600 focus:ring-amber-500"
                  />
                  <span>
                    Also replace {safety.modifiedTemplateDecorationCount} user-modified decoration(s)
                  </span>
                </label>
              )}

              <div className="pt-1 text-[11px] text-surface-500 dark:text-surface-400 border-t border-surface-100 dark:border-surface-800">
                Preserving {previewResult.stats.preservedProtectedElements} content/user element(s)
                {previewResult.stats.preservedModifiedDecorations > 0
                  ? ` and ${previewResult.stats.preservedModifiedDecorations} modified decoration(s)`
                  : ""}
                .
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-surface-200 dark:border-surface-800 bg-white dark:bg-surface-900">
          <button
            type="button"
            onClick={onClose}
            data-testid="wedding-theme-cancel-btn"
            className="px-4 py-2 text-xs font-semibold rounded-lg text-surface-600 dark:text-surface-300 hover:bg-surface-100 dark:hover:bg-surface-800"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onApplyTheme(previewResult.document);
              onClose();
            }}
            data-testid="wedding-theme-apply-btn"
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-brand-600 hover:bg-brand-700 text-white shadow-xs transition-colors"
          >
            Apply Theme
          </button>
        </div>
      </div>
    </div>
  );
};

export default WeddingThemeModal;
