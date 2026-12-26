"use client";

import React from "react";
import {
  Undo2,
  Redo2,
  ZoomIn,
  ZoomOut,
  Maximize2,
  RotateCcw,
  Download,
  Printer,
  FileText,
  PlusSquare,
  Check,
  X as XIcon,
  Languages,
  Keyboard,
  Frame,
  Shapes,
  Sparkles,
} from "lucide-react";
import {
  LANGUAGE_REGISTRY,
  type LanguageId,
} from "@/lib/design-studio/multilingual";
import {
  STUDIO_FOCUS_RING,
  TOOLBAR_ACTION_COLORS,
} from "@/lib/design-studio/action-colors";

export interface EditorNavigationToolbarProps {
  /** Whether Undo is available */
  canUndo: boolean;
  /** Whether Redo is available */
  canRedo: boolean;
  /** Undo action callback */
  onUndo: () => void;
  /** Redo action callback */
  onRedo: () => void;
  /** Current zoom ratio (e.g. 1.0 = 100%) */
  zoom: number;
  /** Zoom in callback */
  onZoomIn: () => void;
  /** Zoom out callback */
  onZoomOut: () => void;
  /** Reset zoom to 100% callback */
  onZoomReset: () => void;
  /** Auto fit to workspace container callback */
  onZoomFit: () => void;
  /** Optional back to gallery callback */
  onBackToGallery?: () => void;
  /** Optional label for the back-to-gallery button */
  backToGalleryLabel?: string;
  /** Optional wedding-specific Resize Design callback */
  onResizeDesign?: () => void;
  /** Optional wedding-specific Apply Decorative Theme callback */
  onApplyDecorativeTheme?: () => void;
  /** Optional trigger export callback */
  onExport?: () => void;
  /** Optional trigger multi-copy print sheet callback */
  onPrintMultiple?: () => void;
  /** Optional override label for print sheet button (e.g. "Print Setup" for Wedding Cards) */
  printButtonLabel?: string;
  /** Optional override tooltip for print sheet button */
  printButtonTitle?: string;
  /** Optional trigger direct full-page PDF download modal (e.g. Project Covers) */
  onDownloadPdf?: () => void;
  /** Hide default Export / Print Copies buttons (e.g. in bulk master-design mode) */
  hideExportActions?: boolean;
  /** Optional primary action button label (e.g. "Confirm Master Design") */
  primaryActionLabel?: string;
  /** Optional primary action callback */
  onPrimaryAction?: () => void;
  /** Optional ID card collection actions */
  onAddToPrintCollection?: () => void;
  printCollectionCount?: number;
  editingCollectionItemName?: string | null;
  onUpdateSavedCollectionItem?: () => void;
  onAddAsNewCollectionItem?: () => void;
  onCancelEditCollectionItem?: () => void;
  /** Optional title / document name */
  documentTitle?: string;
  /** Active Design Language for template labels */
  designLanguage?: LanguageId;
  /** Design Language change callback */
  onChangeDesignLanguage?: (lang: LanguageId) => void;
  /** Whether the Typing Language / Phonetic bar is expanded */
  showTypingToolbar?: boolean;
  /** Toggle Typing Language / Phonetic bar */
  onToggleTypingToolbar?: () => void;
  /** Active Left Sidebar tab ("objects" | "borders" | "elements") */
  activeLeftTab?: "objects" | "borders" | "elements";
  /** Callback to switch Left Sidebar tab */
  onSelectLeftTab?: (tab: "objects" | "borders" | "elements") => void;
  /** Active editor mode ("quick" | "advanced") */
  editorMode?: "quick" | "advanced";
  /** Optional label override for quick edit mode button */
  quickEditLabel?: string;
  /** Callback to switch editor mode */
  onChangeEditorMode?: (mode: "quick" | "advanced") => void;
  /** Optional container class name */
  className?: string;
}

/**
 * Top navigation toolbar for Design Studio providing accessible Undo, Redo,
 * and Zoom controls with tooltips, keyboard hint badges, and disabled states.
 */
export const EditorNavigationToolbar: React.FC<EditorNavigationToolbarProps> = ({
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  zoom,
  onZoomIn,
  onZoomOut,
  onZoomReset,
  onZoomFit,
  onBackToGallery,
  backToGalleryLabel = "← Templates",
  onResizeDesign,
  onApplyDecorativeTheme,
  onExport,
  onPrintMultiple,
  printButtonLabel = "Print Sheet",
  printButtonTitle = "Print Sheet on A4 or 4x6 Paper",
  onDownloadPdf,
  hideExportActions = false,
  primaryActionLabel,
  onPrimaryAction,
  onAddToPrintCollection,
  printCollectionCount = 0,
  editingCollectionItemName,
  onUpdateSavedCollectionItem,
  onAddAsNewCollectionItem,
  onCancelEditCollectionItem,
  documentTitle,
  designLanguage = "en",
  onChangeDesignLanguage,
  showTypingToolbar = false,
  onToggleTypingToolbar,
  activeLeftTab = "objects",
  onSelectLeftTab,
  editorMode = "advanced",
  quickEditLabel = "Quick Edit",
  onChangeEditorMode,
  className = "",
}) => {
  const zoomPercent = Math.round(zoom * 100);

  return (
    <div
      className={`flex items-center justify-between px-3 py-2 bg-white dark:bg-surface-900 border-b border-surface-200 dark:border-surface-800 text-surface-700 dark:text-surface-200 ${className}`}
      role="toolbar"
      aria-label="Editor navigation controls"
      data-testid="editor-navigation-toolbar"
    >
      {/* Left: Back to Templates & Document Title */}
      <div className="flex items-center gap-2.5 min-w-0">
        {onBackToGallery && (
          <button
            type="button"
            onClick={onBackToGallery}
            className={`flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors shadow-xs ${TOOLBAR_ACTION_COLORS.templates} ${STUDIO_FOCUS_RING}`}
            title="Browse all design templates"
            data-testid="back-to-gallery-btn"
          >
            <span>{backToGalleryLabel}</span>
          </button>
        )}
        <span className="text-xs font-semibold text-surface-900 dark:text-white truncate max-w-[160px] sm:max-w-[260px]">
          {documentTitle || "Design Studio"}
        </span>
      </div>

        {/* Center / Right: Undo / Redo & Zoom Controls */}
      <div className="flex items-center gap-2 sm:gap-3 flex-wrap justify-end">
        {/* Multilingual Controls: Design Language + Typing Bar Toggle */}
        {onChangeDesignLanguage && (
          <div className={`flex items-center gap-1 rounded-lg px-1.5 py-0.5 shadow-xs ${TOOLBAR_ACTION_COLORS.languageContainer}`}>
            <Languages className="w-3.5 h-3.5 shrink-0" />
            <select
              aria-label="Design Language"
              title="Design Language (template headings & labels)"
              value={designLanguage}
              onChange={(e) => onChangeDesignLanguage(e.target.value as LanguageId)}
              className={TOOLBAR_ACTION_COLORS.languageSelect}
              data-testid="nav-design-language-select"
            >
              {LANGUAGE_REGISTRY.map((lang) => (
                <option key={lang.id} value={lang.id}>
                  {lang.englishName} ({lang.nativeName})
                </option>
              ))}
            </select>
            {onToggleTypingToolbar && (
              <button
                type="button"
                onClick={onToggleTypingToolbar}
                aria-pressed={showTypingToolbar}
                title="Toggle Typing Language & Phonetic Input"
                className={`p-1 rounded transition-colors ${STUDIO_FOCUS_RING} ${
                  showTypingToolbar
                    ? TOOLBAR_ACTION_COLORS.typingKeyboardActive
                    : TOOLBAR_ACTION_COLORS.typingKeyboardInactive
                }`}
                data-testid="nav-toggle-typing-bar-btn"
              >
                <Keyboard className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {/* Undo / Redo Group */}
        <div className="flex items-center gap-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-lg p-0.5 shadow-xs">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            className={`flex items-center gap-1 px-2 py-1 text-xs font-medium rounded transition-colors ${TOOLBAR_ACTION_COLORS.undo} ${STUDIO_FOCUS_RING}`}
            title="Undo (Ctrl+Z)"
            aria-label="Undo last change"
            data-testid="undo-btn"
          >
            <Undo2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Undo</span>
          </button>

          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            className={`flex items-center gap-1 px-2 py-1 text-xs font-medium rounded transition-colors ${TOOLBAR_ACTION_COLORS.redo} ${STUDIO_FOCUS_RING}`}
            title="Redo (Ctrl+Y or Ctrl+Shift+Z)"
            aria-label="Redo last change"
            data-testid="redo-btn"
          >
            <Redo2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Redo</span>
          </button>
        </div>

        <div className="w-px h-4 bg-surface-200 dark:bg-surface-700" />

        {/* Quick Edit / Advanced Design Mode Switcher */}
        {onChangeEditorMode && (
          <div
            className="flex items-center gap-0.5 bg-surface-100 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-lg p-0.5 shadow-xs"
            role="group"
            aria-label="Editor mode"
          >
            <button
              type="button"
              onClick={() => onChangeEditorMode("quick")}
              aria-pressed={editorMode === "quick"}
              className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors ${STUDIO_FOCUS_RING} ${
                editorMode === "quick"
                  ? TOOLBAR_ACTION_COLORS.quickEditActive
                  : TOOLBAR_ACTION_COLORS.quickEditInactive
              }`}
              data-testid="mode-quick-edit-btn"
            >
              {quickEditLabel}
            </button>
            <button
              type="button"
              onClick={() => onChangeEditorMode("advanced")}
              aria-pressed={editorMode === "advanced"}
              className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors ${STUDIO_FOCUS_RING} ${
                editorMode === "advanced"
                  ? TOOLBAR_ACTION_COLORS.advancedDesignActive
                  : TOOLBAR_ACTION_COLORS.advancedDesignInactive
              }`}
              data-testid="mode-advanced-design-btn"
            >
              Advanced Design
            </button>
          </div>
        )}

        {/* Quick Borders & Elements Panel Switchers */}
        {onSelectLeftTab && (
          <div className="flex items-center gap-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-lg p-0.5 shadow-xs">
            {onResizeDesign && (
              <button
                type="button"
                onClick={onResizeDesign}
                className={`flex items-center gap-1 px-2 py-1 text-xs font-medium rounded transition-colors ${STUDIO_FOCUS_RING} ${TOOLBAR_ACTION_COLORS.bordersInactive}`}
                title="Resize Wedding Card Page & Orientation"
                data-testid="nav-resize-design-btn"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Resize Design</span>
              </button>
            )}
            {onApplyDecorativeTheme && (
              <button
                type="button"
                onClick={onApplyDecorativeTheme}
                className={`flex items-center gap-1 px-2 py-1 text-xs font-medium rounded transition-colors ${STUDIO_FOCUS_RING} ${TOOLBAR_ACTION_COLORS.elementsInactive}`}
                title="Apply Decorative Theme (Non-Destructive)"
                data-testid="nav-apply-decorative-theme-btn"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Apply Decorative Theme</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onSelectLeftTab(activeLeftTab === "borders" ? "objects" : "borders")}
              aria-pressed={activeLeftTab === "borders"}
              className={`flex items-center gap-1 px-2 py-1 text-xs font-medium rounded transition-colors ${STUDIO_FOCUS_RING} ${
                activeLeftTab === "borders"
                  ? TOOLBAR_ACTION_COLORS.bordersActive
                  : TOOLBAR_ACTION_COLORS.bordersInactive
              }`}
              title="Page Borders Designer"
              data-testid="nav-borders-btn"
            >
              <Frame className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Borders</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectLeftTab(activeLeftTab === "elements" ? "objects" : "elements")}
              aria-pressed={activeLeftTab === "elements"}
              className={`flex items-center gap-1 px-2 py-1 text-xs font-medium rounded transition-colors ${STUDIO_FOCUS_RING} ${
                activeLeftTab === "elements"
                  ? TOOLBAR_ACTION_COLORS.elementsActive
                  : TOOLBAR_ACTION_COLORS.elementsInactive
              }`}
              title="Vector Elements & Dividers Library"
              data-testid="nav-elements-btn"
            >
              <Shapes className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Elements</span>
            </button>
          </div>
        )}

        {/* Zoom Controls Group */}
        <div className={`flex items-center gap-1 rounded-lg p-0.5 shadow-xs ${TOOLBAR_ACTION_COLORS.zoomContainer}`}>
          <button
            type="button"
            onClick={onZoomOut}
            disabled={zoom <= 0.2}
            className={`p-1 rounded transition-colors ${TOOLBAR_ACTION_COLORS.zoomControl} ${STUDIO_FOCUS_RING}`}
            title="Zoom Out (Ctrl+-)"
            aria-label="Zoom out"
            data-testid="nav-zoom-out-btn"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onZoomReset}
            className={`px-2 py-0.5 text-xs font-semibold min-w-[48px] text-center rounded transition-colors ${TOOLBAR_ACTION_COLORS.zoomControl} ${STUDIO_FOCUS_RING}`}
            title="Reset Zoom to 100%"
            aria-label="Reset zoom to 100 percent"
            data-testid="nav-zoom-percent-btn"
          >
            {zoomPercent}%
          </button>

          <button
            type="button"
            onClick={onZoomIn}
            disabled={zoom >= 4.0}
            className={`p-1 rounded transition-colors ${TOOLBAR_ACTION_COLORS.zoomControl} ${STUDIO_FOCUS_RING}`}
            title="Zoom In (Ctrl++)"
            aria-label="Zoom in"
            data-testid="nav-zoom-in-btn"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>

          <div className="w-px h-3.5 bg-cyan-200 dark:bg-cyan-800 mx-0.5" />

          <button
            type="button"
            onClick={onZoomFit}
            className={`p-1 rounded transition-colors ${TOOLBAR_ACTION_COLORS.fullscreen} ${STUDIO_FOCUS_RING}`}
            title="Fit Page to Workspace"
            aria-label="Fit page to workspace"
            data-testid="nav-zoom-fit-btn"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Action Buttons: Collection / Print Sheet / Single Export / Optional Primary Action */}
        <div className="flex items-center gap-1.5 ml-1">
          {!hideExportActions && editingCollectionItemName ? (
            <>
              <span className="hidden md:inline-flex items-center px-2 py-1 rounded bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-[11px] font-semibold max-w-[140px] truncate">
                Editing: {editingCollectionItemName}
              </span>
              {onUpdateSavedCollectionItem && (
                <button
                  type="button"
                  onClick={onUpdateSavedCollectionItem}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-all"
                  data-testid="nav-update-saved-card-btn"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Update Saved Card</span>
                </button>
              )}
              {onAddAsNewCollectionItem && (
                <button
                  type="button"
                  onClick={onAddAsNewCollectionItem}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-all"
                  data-testid="nav-add-as-new-card-btn"
                >
                  <PlusSquare className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Add as New Card</span>
                </button>
              )}
              {onCancelEditCollectionItem && (
                <button
                  type="button"
                  onClick={onCancelEditCollectionItem}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-surface-100 hover:bg-surface-200 dark:bg-surface-800 dark:hover:bg-surface-700 text-surface-700 dark:text-surface-200 border border-surface-200 dark:border-surface-700 transition-all"
                  data-testid="nav-cancel-edit-card-btn"
                >
                  <XIcon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Cancel</span>
                </button>
              )}
            </>
          ) : (
            <>
              {!hideExportActions && onAddToPrintCollection && (
                <button
                  type="button"
                  onClick={onAddToPrintCollection}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold shadow-xs transition-all ${TOOLBAR_ACTION_COLORS.addToCollection} ${STUDIO_FOCUS_RING}`}
                  title="Capture current ID card into your Print Collection"
                  data-testid="nav-add-to-collection-btn"
                >
                  <PlusSquare className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Add to Print Collection</span>
                  {printCollectionCount > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full bg-[#6D28D9] text-white text-[10px] font-bold">
                      {printCollectionCount}
                    </span>
                  )}
                </button>
              )}

              {!hideExportActions && onDownloadPdf && (
                <button
                  type="button"
                  onClick={onDownloadPdf}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold shadow-sm transition-all ${TOOLBAR_ACTION_COLORS.downloadExport} ${STUDIO_FOCUS_RING}`}
                  title="Download Full-Page Print-Ready PDF"
                  aria-label="Download PDF"
                  data-testid="nav-download-pdf-btn"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Download PDF</span>
                </button>
              )}

              {!hideExportActions && onPrintMultiple && (
                <button
                  type="button"
                  onClick={onPrintMultiple}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold shadow-sm transition-all ${TOOLBAR_ACTION_COLORS.printSheet} ${STUDIO_FOCUS_RING}`}
                  title={printButtonTitle}
                  aria-label={printButtonLabel}
                  data-testid="nav-print-multiple-btn"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">
                    {printButtonLabel}{printCollectionCount > 0 ? ` (${printCollectionCount})` : ""}
                  </span>
                </button>
              )}

              {!hideExportActions && onExport && (
                <button
                  type="button"
                  onClick={onExport}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold shadow-sm transition-all ${TOOLBAR_ACTION_COLORS.downloadExport} ${STUDIO_FOCUS_RING}`}
                  title="Export & Download Design"
                  aria-label="Export design"
                  data-testid="nav-export-btn"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export</span>
                </button>
              )}
            </>
          )}

          {onPrimaryAction && primaryActionLabel && (
            <button
              type="button"
              onClick={onPrimaryAction}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-brand-600 hover:bg-brand-700 active:bg-brand-800 text-white shadow-sm shadow-brand-500/20 transition-all"
              data-testid="nav-primary-action-btn"
            >
              <span>{primaryActionLabel}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default EditorNavigationToolbar;
