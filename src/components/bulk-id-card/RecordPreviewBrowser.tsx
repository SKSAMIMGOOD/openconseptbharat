"use client";
/* eslint-disable @next/next/no-img-element */

import React, { useState, useMemo, useCallback, useRef } from "react";
import {
  Search,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ZoomIn,
  ZoomOut,
  Maximize2,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Ban,
  Undo2,
  ArrowLeft,
  ArrowRight,
  Sliders,
  Image as ImageIcon,
  Type,
  FileSpreadsheet,
  X,
  Upload,
} from "lucide-react";
import type { DesignAsset, DesignDocument } from "@/types/design-studio";
import type {
  BulkDataset,
  BulkRecordOverride,
  BulkValidationConfig,
  BulkValidationSummary,
  FieldBindingMap,
  PhotoAssetEntry,
  PhotoMatchAssignment,
  PhotoPositionOverride,
  RecordValidationResult,
} from "@/types/bulk-id-card";
import { CanvasStage } from "@/components/design-studio/CanvasStage";
import {
  getEffectiveRecord,
  materializeCardDocument,
} from "@/lib/bulk-id-card/binding-engine";
import { hasDynamicPhotoTargets } from "@/lib/bulk-id-card/photo-matcher";
import { ingestUploadedPhotoFiles } from "@/lib/bulk-id-card/photo-ingestor";
import {
  computeRecordReviewSignature,
  DEFAULT_BULK_VALIDATION_CONFIG,
  validateBulkProjectRecords,
} from "@/lib/bulk-id-card/validation-engine";

const LIST_PAGE_SIZE = 25;

type ReviewFilter =
  | "all"
  | "ready"
  | "needs-review"
  | "blocking-error"
  | "missing-photo"
  | "ambiguous-photo"
  | "text-overflow"
  | "low-res"
  | "modified"
  | "excluded"
  | "reviewed";

type SortMode = "sheet-order" | "label-asc" | "row-desc";

export interface RecordPreviewBrowserProps {
  masterDoc: DesignDocument;
  dataset: BulkDataset;
  bindings: FieldBindingMap;
  photos: Record<string, PhotoAssetEntry>;
  photoAssignments: Record<string, PhotoMatchAssignment>;
  recordOverrides: Record<string, BulkRecordOverride>;
  excludedRecordIds: string[];
  onUpdateOverride: (
    recordId: string,
    updater: (prev: BulkRecordOverride) => BulkRecordOverride
  ) => void;
  onResetOverride: (recordId: string) => void;
  onSetExclusion: (recordIds: string[], excluded: boolean) => void;
  onAddPhotos: (newAssets: PhotoAssetEntry[]) => void;
  onBackToPhotos: () => void;
  onProceedToPrint: (summary: BulkValidationSummary) => void;
}

export const RecordPreviewBrowser: React.FC<RecordPreviewBrowserProps> = ({
  masterDoc,
  dataset,
  bindings,
  photos,
  photoAssignments,
  recordOverrides,
  excludedRecordIds,
  onUpdateOverride,
  onResetOverride,
  onSetExclusion,
  onAddPhotos,
  onBackToPhotos,
  onProceedToPrint,
}) => {
  const singlePhotoInputRef = useRef<HTMLInputElement>(null);

  const [validationConfig, setValidationConfig] = useState<BulkValidationConfig>(
    DEFAULT_BULK_VALIDATION_CONFIG
  );
  const [showSettings, setShowSettings] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [filterMode, setFilterMode] = useState<ReviewFilter>("all");
  const [sortMode, setSortMode] = useState<SortMode>("sheet-order");
  const [displayColId, setDisplayColId] = useState<string>(
    dataset.columns[0]?.id || ""
  );
  const [listPage, setListPage] = useState(0);
  const [selectedIdsForBulk, setSelectedIdsForBulk] = useState<Set<string>>(new Set());

  const [activeRecordId, setActiveRecordId] = useState<string>(
    dataset.records[0]?.id || ""
  );
  const [activePageIdx, setActivePageIdx] = useState(0);
  const [zoom, setZoom] = useState(1.0);
  const [rightTab, setRightTab] = useState<"fields" | "elements" | "photo">("fields");

  const [showPhotoPicker, setShowPhotoPicker] = useState(false);
  const [photoPickerSearch, setPhotoPickerSearch] = useState("");
  const [showWarningConfirmModal, setShowWarningConfirmModal] = useState(false);

  const hasPhotoTarget = useMemo(() => hasDynamicPhotoTargets(bindings), [bindings]);

  // Compute full validation across all records in original spreadsheet order
  const { resultsByRecordId, summary } = useMemo(
    () =>
      validateBulkProjectRecords(
        masterDoc,
        dataset,
        bindings,
        photos,
        photoAssignments,
        recordOverrides,
        excludedRecordIds,
        validationConfig
      ),
    [
      masterDoc,
      dataset,
      bindings,
      photos,
      photoAssignments,
      recordOverrides,
      excludedRecordIds,
      validationConfig,
    ]
  );

  const getRecordDisplayLabel = useCallback(
    (recId: string): string => {
      const rec = dataset.records.find((r) => r.id === recId);
      if (!rec) return recId;
      const eff = getEffectiveRecord(rec, recordOverrides[rec.id]);
      if (displayColId && eff.cells[displayColId]?.trim()) {
        return eff.cells[displayColId];
      }
      const firstNonEmpty = dataset.columns
        .map((c) => eff.cells[c.id])
        .find((v) => v && v.trim() !== "");
      return firstNonEmpty || `Row ${rec.sourceRowIndex}`;
    },
    [dataset.records, dataset.columns, displayColId, recordOverrides]
  );

  // Filter & sort for browser list ONLY (never alters print order in summary.eligibleRecordIds)
  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const matched = dataset.records.filter((rec) => {
      const res: RecordValidationResult | undefined = resultsByRecordId[rec.id];
      if (!res) return false;

      if (filterMode === "ready" && res.status !== "ready") return false;
      if (filterMode === "needs-review" && res.status !== "needs-review") return false;
      if (filterMode === "blocking-error" && res.status !== "blocking-error") return false;
      if (filterMode === "excluded" && !res.isExcluded) return false;
      if (filterMode === "reviewed" && res.status !== "reviewed") return false;
      if (filterMode === "missing-photo" && !res.hasMissingPhoto) return false;
      if (filterMode === "ambiguous-photo" && !res.hasAmbiguousPhoto) return false;
      if (filterMode === "text-overflow" && !res.hasTextOverflow) return false;
      if (filterMode === "low-res" && !res.hasLowResPhoto) return false;
      if (filterMode === "modified" && !res.isModified) return false;

      if (!q) return true;
      if (String(rec.sourceRowIndex).includes(q)) return true;

      const eff = getEffectiveRecord(rec, recordOverrides[rec.id]);
      const anyCellMatches = Object.values(eff.cells).some((v) =>
        v.toLowerCase().includes(q)
      );
      if (anyCellMatches) return true;

      const override = recordOverrides[rec.id];
      const photoId =
        override?.photoAssetIdOverride !== undefined
          ? override.photoAssetIdOverride
          : photoAssignments[rec.id]?.photoAssetId;
      const photoName = photoId ? photos[photoId]?.fileName.toLowerCase() : "";
      return Boolean(photoName && photoName.includes(q));
    });

    if (sortMode === "sheet-order") return matched;
    if (sortMode === "row-desc") {
      return [...matched].sort((a, b) => b.sourceRowIndex - a.sourceRowIndex);
    }
    return [...matched].sort((a, b) =>
      getRecordDisplayLabel(a.id).localeCompare(getRecordDisplayLabel(b.id))
    );
  }, [
    dataset.records,
    resultsByRecordId,
    filterMode,
    searchQuery,
    sortMode,
    recordOverrides,
    photoAssignments,
    photos,
    getRecordDisplayLabel,
  ]);

  const totalListPages = Math.max(1, Math.ceil(filteredRecords.length / LIST_PAGE_SIZE));
  const safeListPage = Math.min(listPage, totalListPages - 1);
  const visibleRecords = filteredRecords.slice(
    safeListPage * LIST_PAGE_SIZE,
    (safeListPage + 1) * LIST_PAGE_SIZE
  );

  const activeIndexInFiltered = filteredRecords.findIndex((r) => r.id === activeRecordId);
  const activeRecord =
    dataset.records.find((r) => r.id === activeRecordId) || dataset.records[0];
  const activeOverride = activeRecord ? recordOverrides[activeRecord.id] : undefined;
  const activeValidation = activeRecord ? resultsByRecordId[activeRecord.id] : undefined;
  const effectiveRecord = activeRecord
    ? getEffectiveRecord(activeRecord, activeOverride)
    : undefined;

  const activeAssignment = activeRecord
    ? photoAssignments[activeRecord.id]
    : undefined;
  const effectivePhotoId =
    activeOverride?.photoAssetIdOverride !== undefined
      ? activeOverride.photoAssetIdOverride
      : activeAssignment?.photoAssetId;
  const effectivePhoto = effectivePhotoId ? photos[effectivePhotoId] : undefined;

  // Lazy single-record materialization
  const previewDoc = useMemo(() => {
    if (!activeRecord) return masterDoc;
    const resolvedAssets: Record<string, DesignAsset> = {};
    if (effectivePhoto) {
      resolvedAssets[effectivePhoto.id] = {
        id: effectivePhoto.id,
        name: effectivePhoto.fileName,
        type: "image",
        mimeType: effectivePhoto.mimeType,
        url: effectivePhoto.objectUrl,
        width: effectivePhoto.width,
        height: effectivePhoto.height,
        sizeBytes: effectivePhoto.sizeBytes,
      };
    }
    return materializeCardDocument(
      masterDoc,
      activeRecord,
      bindings,
      activeOverride,
      resolvedAssets,
      effectivePhoto?.id || null
    );
  }, [masterDoc, activeRecord, bindings, activeOverride, effectivePhoto]);

  const activePreviewPage =
    previewDoc.pages[Math.min(activePageIdx, previewDoc.pages.length - 1)] ||
    previewDoc.pages[0];

  const handleToggleReviewed = () => {
    if (!activeRecord || !activeValidation) return;
    const nextReviewed = !(activeValidation.isReviewed && !activeValidation.isReviewStale);
    const sig = computeRecordReviewSignature(
      masterDoc,
      activeRecord,
      bindings,
      activeOverride,
      effectivePhotoId,
      validationConfig
    );
    onUpdateOverride(activeRecord.id, (prev) => ({
      ...prev,
      reviewed: nextReviewed,
      reviewSignature: nextReviewed ? sig : undefined,
    }));
  };

  const handleSinglePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !activeRecord) return;
    const { assets } = await ingestUploadedPhotoFiles([file], { sourceKind: "file" });
    if (assets[0]) {
      onAddPhotos(assets);
      onUpdateOverride(activeRecord.id, (prev) => ({
        ...prev,
        photoAssetIdOverride: assets[0].id,
      }));
      setShowPhotoPicker(false);
    }
  };

  const photoPos: PhotoPositionOverride = activeOverride?.photoPositionOverride || {
    fit: "cover",
    zoom: 1,
    offsetX: 0,
    offsetY: 0,
  };

  const dynamicTextElements = useMemo(() => {
    const list: Array<{ pageName: string; elementId: string; name: string }> = [];
    for (const p of masterDoc.pages) {
      for (const el of p.elements) {
        if (el.type === "text" && bindings[el.id] && bindings[el.id].bindingType !== "static") {
          list.push({ pageName: p.name, elementId: el.id, name: el.name });
        }
      }
    }
    return list;
  }, [masterDoc.pages, bindings]);

  const canProceed =
    summary.includedRecords > 0 && summary.blockingErrorRecords === 0;

  return (
    <main
      className="max-w-[1680px] mx-auto w-full p-4 sm:p-5 flex flex-col gap-4"
      data-testid="record-preview-browser"
    >
      <input
        ref={singlePhotoInputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={handleSinglePhotoUpload}
      />

      {/* Top Validation Dashboard */}
      <div className="bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl p-4 shadow-xs flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-surface-900 dark:text-white">
              Step 5 — Review, Correct &amp; Validate ID Cards
            </h2>
            <p className="text-xs text-surface-500 dark:text-surface-400">
              Inspect individual cards, fix typos or photo framing, and exclude unwanted rows.
              Original spreadsheet &amp; master design remain untouched.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowSettings((s) => !s)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-surface-200 dark:border-surface-700 text-xs font-semibold hover:bg-surface-50 dark:hover:bg-surface-800"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Validation Rules</span>
          </button>
        </div>

        {/* Validation Summary Pills */}
        <div className="flex flex-wrap gap-2 text-xs">
          <button
            type="button"
            onClick={() => setFilterMode("all")}
            className={`px-2.5 py-1 rounded-lg border font-semibold ${
              filterMode === "all"
                ? "bg-surface-900 text-white border-surface-900 dark:bg-white dark:text-surface-900"
                : "bg-surface-50 dark:bg-surface-800 border-surface-200 dark:border-surface-700"
            }`}
          >
            Total: {summary.totalRecords} (Included: {summary.includedRecords})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode("ready")}
            className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-semibold"
          >
            Ready: {summary.readyRecords}
          </button>
          <button
            type="button"
            onClick={() => setFilterMode("reviewed")}
            className="px-2.5 py-1 rounded-lg bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800 font-semibold"
          >
            Reviewed: {summary.reviewedRecords}
          </button>
          <button
            type="button"
            onClick={() => setFilterMode("needs-review")}
            className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 font-semibold"
          >
            Needs Review: {summary.needsReviewRecords}
          </button>
          <button
            type="button"
            onClick={() => setFilterMode("blocking-error")}
            className="px-2.5 py-1 rounded-lg bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800 font-semibold"
          >
            Blocking Errors: {summary.blockingErrorRecords}
          </button>
          <button
            type="button"
            onClick={() => setFilterMode("excluded")}
            className="px-2.5 py-1 rounded-lg bg-surface-100 dark:bg-surface-800 text-surface-600 dark:text-surface-300 border border-surface-200 dark:border-surface-700 font-semibold"
          >
            Excluded: {summary.excludedRecords}
          </button>
          {summary.textOverflowRecords > 0 && (
            <button
              type="button"
              onClick={() => setFilterMode("text-overflow")}
              className="px-2.5 py-1 rounded-lg bg-amber-50/60 dark:bg-amber-950/20 text-amber-700 dark:text-amber-300 border border-amber-200/70 text-[11px]"
            >
              Overflow: {summary.textOverflowRecords}
            </button>
          )}
          {summary.lowResPhotoRecords > 0 && (
            <button
              type="button"
              onClick={() => setFilterMode("low-res")}
              className="px-2.5 py-1 rounded-lg bg-amber-50/60 dark:bg-amber-950/20 text-amber-700 dark:text-amber-300 border border-amber-200/70 text-[11px]"
            >
              Low-Res Photo: {summary.lowResPhotoRecords}
            </button>
          )}
        </div>

        {/* Optional Validation Rules Drawer */}
        {showSettings && (
          <div className="pt-3 border-t border-surface-200 dark:border-surface-800 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-surface-600 dark:text-surface-300 mb-1">
                Required Spreadsheet Fields
              </label>
              <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                {dataset.columns.map((c) => {
                  const checked = validationConfig.requiredColumnIds.includes(c.id);
                  return (
                    <label
                      key={c.id}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          setValidationConfig((prev) => ({
                            ...prev,
                            requiredColumnIds: e.target.checked
                              ? [...prev.requiredColumnIds, c.id]
                              : prev.requiredColumnIds.filter((id) => id !== c.id),
                          }));
                        }}
                      />
                      <span>{c.displayLabel}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block font-semibold text-surface-600 dark:text-surface-300 mb-1">
                Duplicate Identifier Check Column
              </label>
              <select
                value={validationConfig.duplicateIdentifierColumnId || ""}
                onChange={(e) =>
                  setValidationConfig((prev) => ({
                    ...prev,
                    duplicateIdentifierColumnId: e.target.value || undefined,
                  }))
                }
                className="w-full px-2.5 py-1.5 rounded-lg border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-800"
              >
                <option value="">None (disabled)</option>
                {dataset.columns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.displayLabel}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-2">
              {hasPhotoTarget && (
                <label className="flex items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    checked={validationConfig.requirePhoto}
                    onChange={(e) =>
                      setValidationConfig((prev) => ({
                        ...prev,
                        requirePhoto: e.target.checked,
                      }))
                    }
                  />
                  <span>Require photograph for every included card</span>
                </label>
              )}
              <div>
                <label className="block font-semibold text-surface-600 dark:text-surface-300 mb-1">
                  Minimum Recommended Photo DPI
                </label>
                <input
                  type="number"
                  min={72}
                  max={600}
                  value={validationConfig.minRecommendedDpi}
                  onChange={(e) =>
                    setValidationConfig((prev) => ({
                      ...prev,
                      minRecommendedDpi: Math.max(72, parseInt(e.target.value, 10) || 200),
                    }))
                  }
                  className="w-28 px-2.5 py-1 rounded border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-800"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 3-Panel Review Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[580px]">
        {/* LEFT PANEL: Record Browser */}
        <section className="lg:col-span-3 bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl p-3.5 shadow-xs flex flex-col gap-3 max-h-[680px]">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-surface-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setListPage(0);
              }}
              placeholder="Search name, ID, row, photo..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800 text-xs"
              data-testid="record-search-input"
            />
          </div>

          <div className="grid grid-cols-2 gap-1.5 text-[11px]">
            <select
              value={displayColId}
              onChange={(e) => setDisplayColId(e.target.value)}
              className="px-2 py-1 rounded border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-800"
              title="Display Column"
            >
              {dataset.columns.map((c) => (
                <option key={c.id} value={c.id}>
                  Show: {c.displayLabel}
                </option>
              ))}
            </select>
            <select
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              className="px-2 py-1 rounded border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-800"
              title="Sort view (print order stays spreadsheet order)"
            >
              <option value="sheet-order">Sheet Order</option>
              <option value="label-asc">Name A–Z</option>
              <option value="row-desc">Row Desc</option>
            </select>
          </div>

          {selectedIdsForBulk.size > 0 && (
            <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-surface-100 dark:bg-surface-800 text-[11px]">
              <span className="font-semibold">{selectedIdsForBulk.size} selected</span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onSetExclusion(Array.from(selectedIdsForBulk), true);
                    setSelectedIdsForBulk(new Set());
                  }}
                  className="px-2 py-0.5 rounded bg-red-600 text-white font-semibold"
                >
                  Exclude
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSetExclusion(Array.from(selectedIdsForBulk), false);
                    setSelectedIdsForBulk(new Set());
                  }}
                  className="px-2 py-0.5 rounded bg-emerald-600 text-white font-semibold"
                >
                  Restore
                </button>
              </div>
            </div>
          )}

          <div className="flex-1 overflow-y-auto flex flex-col gap-1.5 pr-1">
            {visibleRecords.map((rec) => {
              const res = resultsByRecordId[rec.id];
              const isSelected = rec.id === activeRecord?.id;
              const ov = recordOverrides[rec.id];
              const pId =
                ov?.photoAssetIdOverride !== undefined
                  ? ov.photoAssetIdOverride
                  : photoAssignments[rec.id]?.photoAssetId;
              const photo = pId ? photos[pId] : undefined;

              return (
                <div
                  key={rec.id}
                  onClick={() => setActiveRecordId(rec.id)}
                  className={`p-2 rounded-lg border cursor-pointer flex items-center gap-2 transition-colors ${
                    isSelected
                      ? "border-brand-500 bg-brand-50/70 dark:bg-brand-950/30"
                      : "border-surface-200 dark:border-surface-800 hover:bg-surface-50 dark:hover:bg-surface-800/40"
                  } ${res?.isExcluded ? "opacity-60" : ""}`}
                >
                  <input
                    type="checkbox"
                    checked={selectedIdsForBulk.has(rec.id)}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => {
                      const next = new Set(selectedIdsForBulk);
                      if (e.target.checked) next.add(rec.id);
                      else next.delete(rec.id);
                      setSelectedIdsForBulk(next);
                    }}
                  />
                  {photo ? (
                    <img
                      src={photo.thumbnailUrl || photo.objectUrl}
                      alt={photo.fileName}
                      className="w-8 h-8 rounded object-cover shrink-0 bg-surface-100"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded bg-surface-100 dark:bg-surface-800 flex items-center justify-center shrink-0 text-surface-400">
                      <ImageIcon className="w-4 h-4" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold truncate">
                      {getRecordDisplayLabel(rec.id)}
                    </div>
                    <div className="flex items-center gap-1.5 text-[10px] text-surface-500">
                      <span>Row {rec.sourceRowIndex}</span>
                      <span>•</span>
                      <span
                        className={
                          res?.status === "blocking-error"
                            ? "text-red-600 font-semibold"
                            : res?.status === "needs-review"
                              ? "text-amber-600 font-semibold"
                              : res?.status === "excluded"
                                ? "text-surface-500"
                                : "text-emerald-600 font-semibold"
                        }
                      >
                        {res?.status}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between text-[11px] pt-2 border-t border-surface-200 dark:border-surface-800">
            <span>
              Page {safeListPage + 1}/{totalListPages} ({filteredRecords.length})
            </span>
            <div className="flex gap-1">
              <button
                type="button"
                disabled={safeListPage === 0}
                onClick={() => setListPage((p) => Math.max(0, p - 1))}
                className="p-1 rounded border border-surface-200 dark:border-surface-700 disabled:opacity-40"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={safeListPage >= totalListPages - 1}
                onClick={() => setListPage((p) => Math.min(totalListPages - 1, p + 1))}
                className="p-1 rounded border border-surface-200 dark:border-surface-700 disabled:opacity-40"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </section>

        {/* CENTER PANEL: Live Card Preview */}
        <section className="lg:col-span-5 bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl p-4 shadow-xs flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-surface-200 dark:border-surface-800">
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={activeIndexInFiltered <= 0}
                onClick={() =>
                  filteredRecords[0] && setActiveRecordId(filteredRecords[0].id)
                }
                className="p-1 rounded border border-surface-200 dark:border-surface-700 disabled:opacity-40"
              >
                <ChevronsLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={activeIndexInFiltered <= 0}
                onClick={() =>
                  filteredRecords[activeIndexInFiltered - 1] &&
                  setActiveRecordId(filteredRecords[activeIndexInFiltered - 1].id)
                }
                className="p-1 rounded border border-surface-200 dark:border-surface-700 disabled:opacity-40"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="text-xs font-semibold px-2">
                {activeIndexInFiltered >= 0 ? activeIndexInFiltered + 1 : 1} of{" "}
                {filteredRecords.length}
              </span>
              <button
                type="button"
                disabled={
                  activeIndexInFiltered < 0 ||
                  activeIndexInFiltered >= filteredRecords.length - 1
                }
                onClick={() =>
                  filteredRecords[activeIndexInFiltered + 1] &&
                  setActiveRecordId(filteredRecords[activeIndexInFiltered + 1].id)
                }
                className="p-1 rounded border border-surface-200 dark:border-surface-700 disabled:opacity-40"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={
                  activeIndexInFiltered < 0 ||
                  activeIndexInFiltered >= filteredRecords.length - 1
                }
                onClick={() => {
                  const last = filteredRecords[filteredRecords.length - 1];
                  if (last) setActiveRecordId(last.id);
                }}
                className="p-1 rounded border border-surface-200 dark:border-surface-700 disabled:opacity-40"
              >
                <ChevronsRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.4, Number((z - 0.15).toFixed(2))))}
                className="p-1 rounded border border-surface-200 dark:border-surface-700"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="text-[11px] font-semibold w-10 text-center">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.15).toFixed(2))))}
                className="p-1 rounded border border-surface-200 dark:border-surface-700"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoom(1.0)}
                className="p-1 rounded border border-surface-200 dark:border-surface-700"
                title="Fit"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {previewDoc.pages.length > 1 && (
            <div className="flex gap-1.5">
              {previewDoc.pages.map((p, idx) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setActivePageIdx(idx)}
                  className={`flex-1 py-1 rounded-lg text-xs font-semibold border ${
                    idx === activePageIdx
                      ? "bg-brand-600 border-brand-600 text-white"
                      : "border-surface-200 dark:border-surface-700"
                  }`}
                >
                  {p.name}
                </button>
              ))}
            </div>
          )}

          <div className="flex-1 bg-surface-100 dark:bg-surface-950 rounded-xl p-4 flex items-center justify-center border border-surface-200 dark:border-surface-800 overflow-auto min-h-[340px]">
            {activePreviewPage && (
              <div className="pointer-events-none shadow-lg rounded overflow-hidden">
                <CanvasStage
                  page={activePreviewPage}
                  dimensions={previewDoc.dimensions}
                  orientation={previewDoc.orientation}
                  assets={previewDoc.assets}
                  showBleedAndGuides={false}
                  zoom={zoom}
                />
              </div>
            )}
          </div>

          {activeRecord && activeValidation && (
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-surface-200 dark:border-surface-800 text-xs">
              <button
                type="button"
                onClick={handleToggleReviewed}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-semibold ${
                  activeValidation.isReviewed && !activeValidation.isReviewStale
                    ? "bg-brand-600 border-brand-600 text-white"
                    : "border-surface-200 dark:border-surface-700"
                }`}
                data-testid="toggle-reviewed-btn"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  {activeValidation.isReviewed && !activeValidation.isReviewStale
                    ? "Reviewed"
                    : "Mark Reviewed"}
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onSetExclusion([activeRecord.id], !activeValidation.isExcluded)
                }
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-semibold ${
                  activeValidation.isExcluded
                    ? "bg-emerald-600 border-emerald-600 text-white"
                    : "border-red-200 text-red-600 hover:bg-red-50 dark:border-red-900/60"
                }`}
                data-testid="toggle-exclude-record-btn"
              >
                {activeValidation.isExcluded ? (
                  <>
                    <Undo2 className="w-3.5 h-3.5" />
                    <span>Restore Record</span>
                  </>
                ) : (
                  <>
                    <Ban className="w-3.5 h-3.5" />
                    <span>Exclude Record</span>
                  </>
                )}
              </button>
            </div>
          )}
        </section>

        {/* RIGHT PANEL: Individual Corrections & Validation */}
        <section className="lg:col-span-4 bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl p-4 shadow-xs flex flex-col gap-3 max-h-[680px] overflow-y-auto">
          {!activeRecord || !effectiveRecord || !activeValidation ? (
            <div className="text-xs text-surface-500">Select a record to inspect.</div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-surface-200 dark:border-surface-800">
                <div className="text-xs font-bold truncate">
                  Corrections • Row {activeRecord.sourceRowIndex}
                </div>
                {activeValidation.isModified && (
                  <button
                    type="button"
                    onClick={() => onResetOverride(activeRecord.id)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-600 hover:underline"
                    data-testid="reset-record-overrides-btn"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset All</span>
                  </button>
                )}
              </div>

              {/* Correction Tabs */}
              <div className="grid grid-cols-3 gap-1 text-xs">
                <button
                  type="button"
                  onClick={() => setRightTab("fields")}
                  className={`py-1.5 rounded-lg border font-semibold flex items-center justify-center gap-1 ${
                    rightTab === "fields"
                      ? "bg-brand-600 border-brand-600 text-white"
                      : "border-surface-200 dark:border-surface-700"
                  }`}
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Fields</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRightTab("elements")}
                  className={`py-1.5 rounded-lg border font-semibold flex items-center justify-center gap-1 ${
                    rightTab === "elements"
                      ? "bg-brand-600 border-brand-600 text-white"
                      : "border-surface-200 dark:border-surface-700"
                  }`}
                >
                  <Type className="w-3.5 h-3.5" />
                  <span>Card Text</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRightTab("photo")}
                  className={`py-1.5 rounded-lg border font-semibold flex items-center justify-center gap-1 ${
                    rightTab === "photo"
                      ? "bg-brand-600 border-brand-600 text-white"
                      : "border-surface-200 dark:border-surface-700"
                  }`}
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>Photo</span>
                </button>
              </div>

              {/* TAB 1: Spreadsheet Field Corrections */}
              {rightTab === "fields" && (
                <div className="flex flex-col gap-3 text-xs">
                  {dataset.columns.map((col) => {
                    const origVal = activeRecord.cells[col.id] ?? "";
                    const effVal = effectiveRecord.cells[col.id] ?? "";
                    const isFieldModified =
                      activeOverride?.fieldOverrides?.[col.id] !== undefined;

                    return (
                      <div key={col.id} className="flex flex-col gap-1">
                        <div className="flex items-center justify-between">
                          <label className="font-semibold text-surface-700 dark:text-surface-200">
                            {col.displayLabel}
                          </label>
                          {isFieldModified && (
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateOverride(activeRecord.id, (prev) => {
                                  const nextFields = { ...(prev.fieldOverrides || {}) };
                                  delete nextFields[col.id];
                                  return { ...prev, fieldOverrides: nextFields };
                                })
                              }
                              className="text-[10px] text-brand-600 hover:underline font-semibold"
                            >
                              Reset
                            </button>
                          )}
                        </div>
                        <textarea
                          rows={origVal.includes("\n") || effVal.includes("\n") ? 2 : 1}
                          value={effVal}
                          onChange={(e) => {
                            const val = e.target.value;
                            onUpdateOverride(activeRecord.id, (prev) => {
                              const nextFields = { ...(prev.fieldOverrides || {}) };
                              if (val === origVal) delete nextFields[col.id];
                              else nextFields[col.id] = val;
                              return { ...prev, fieldOverrides: nextFields };
                            });
                          }}
                          className={`w-full px-2.5 py-1.5 rounded-lg border bg-white dark:bg-surface-800 text-xs ${
                            isFieldModified
                              ? "border-brand-500 ring-1 ring-brand-500/30"
                              : "border-surface-200 dark:border-surface-700"
                          }`}
                        />
                      </div>
                    );
                  })}
                </div>
              )}

              {/* TAB 2: Design Element Text Overrides */}
              {rightTab === "elements" && (
                <div className="flex flex-col gap-3 text-xs">
                  {dynamicTextElements.length === 0 ? (
                    <p className="text-surface-500">
                      No dynamic text elements are mapped on this master design.
                    </p>
                  ) : (
                    dynamicTextElements.map((item) => {
                      const isOverridden =
                        activeOverride?.textOverrides[item.elementId] !== undefined;
                      const foundTextEl = previewDoc.pages
                        .flatMap((p) => p.elements)
                        .find(
                          (e): e is Extract<typeof e, { type: "text" }> =>
                            e.id === item.elementId && e.type === "text"
                        );
                      const currentRenderedText = foundTextEl?.text || "";

                      return (
                        <div key={item.elementId} className="flex flex-col gap-1">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold">
                              {item.name}{" "}
                              <span className="text-[10px] text-surface-400">
                                ({item.pageName})
                              </span>
                            </span>
                            {isOverridden && (
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateOverride(activeRecord.id, (prev) => {
                                    const nextText = { ...prev.textOverrides };
                                    delete nextText[item.elementId];
                                    return { ...prev, textOverrides: nextText };
                                  })
                                }
                                className="text-[10px] text-brand-600 hover:underline font-semibold"
                              >
                                Reset to Mapped
                              </button>
                            )}
                          </div>
                          <textarea
                            rows={2}
                            value={currentRenderedText}
                            onChange={(e) => {
                              const val = e.target.value;
                              onUpdateOverride(activeRecord.id, (prev) => ({
                                ...prev,
                                textOverrides: {
                                  ...prev.textOverrides,
                                  [item.elementId]: val,
                                },
                              }));
                            }}
                            className={`w-full px-2.5 py-1.5 rounded-lg border bg-white dark:bg-surface-800 text-xs ${
                              isOverridden
                                ? "border-brand-500 ring-1 ring-brand-500/30"
                                : "border-surface-200 dark:border-surface-700"
                            }`}
                          />
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {/* TAB 3: Photograph Replacement & Positioning */}
              {rightTab === "photo" && (
                <div className="flex flex-col gap-3 text-xs">
                  {!hasPhotoTarget ? (
                    <p className="text-surface-500">
                      This master design has no photograph target configured.
                    </p>
                  ) : (
                    <>
                      <div className="p-2.5 rounded-lg bg-surface-50 dark:bg-surface-800/60 border border-surface-200 dark:border-surface-700 flex items-center gap-3">
                        {effectivePhoto ? (
                          <img
                            src={effectivePhoto.thumbnailUrl || effectivePhoto.objectUrl}
                            alt={effectivePhoto.fileName}
                            className="w-12 h-12 rounded object-cover"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded bg-surface-200 dark:bg-surface-700 flex items-center justify-center">
                            <ImageIcon className="w-5 h-5 text-surface-400" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="font-bold truncate">
                            {effectivePhoto ? effectivePhoto.fileName : "No Photo Assigned"}
                          </div>
                          {effectivePhoto && (
                            <div className="text-[11px] text-surface-500">
                              {effectivePhoto.width}×{effectivePhoto.height} px
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => setShowPhotoPicker(true)}
                          className="px-2.5 py-1.5 rounded-lg bg-brand-600 text-white font-semibold"
                        >
                          Choose Photo
                        </button>
                        <button
                          type="button"
                          onClick={() => singlePhotoInputRef.current?.click()}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-surface-200 dark:border-surface-700 font-semibold"
                        >
                          <Upload className="w-3 h-3" />
                          <span>Upload New</span>
                        </button>
                        {effectivePhoto && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateOverride(activeRecord.id, (prev) => ({
                                ...prev,
                                photoAssetIdOverride: null,
                              }))
                            }
                            className="px-2.5 py-1.5 rounded-lg border border-red-200 text-red-600 font-semibold"
                          >
                            Remove
                          </button>
                        )}
                        {activeOverride?.photoAssetIdOverride !== undefined && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateOverride(activeRecord.id, (prev) => ({
                                ...prev,
                                photoAssetIdOverride: undefined,
                              }))
                            }
                            className="px-2.5 py-1.5 rounded-lg border border-surface-200 dark:border-surface-700 font-semibold"
                          >
                            Restore Auto-Match
                          </button>
                        )}
                      </div>

                      {effectivePhoto && (
                        <div className="flex flex-col gap-2.5 pt-2 border-t border-surface-200 dark:border-surface-800">
                          <div className="flex items-center justify-between">
                            <span className="font-bold">Position &amp; Fit</span>
                            {activeOverride?.photoPositionOverride && (
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateOverride(activeRecord.id, (prev) => ({
                                    ...prev,
                                    photoPositionOverride: undefined,
                                  }))
                                }
                                className="text-[10px] text-brand-600 hover:underline font-semibold"
                              >
                                Reset Position
                              </button>
                            )}
                          </div>

                          <div className="grid grid-cols-2 gap-1.5">
                            {(["cover", "contain"] as const).map((fitMode) => (
                              <button
                                key={fitMode}
                                type="button"
                                onClick={() =>
                                  onUpdateOverride(activeRecord.id, (prev) => ({
                                    ...prev,
                                    photoPositionOverride: {
                                      ...photoPos,
                                      fit: fitMode,
                                    },
                                  }))
                                }
                                className={`py-1 rounded border font-semibold capitalize ${
                                  photoPos.fit === fitMode
                                    ? "bg-brand-600 border-brand-600 text-white"
                                    : "border-surface-200 dark:border-surface-700"
                                }`}
                              >
                                {fitMode}
                              </button>
                            ))}
                          </div>

                          <div>
                            <label className="flex justify-between text-[11px] mb-0.5">
                              <span>Zoom</span>
                              <span>{photoPos.zoom.toFixed(2)}×</span>
                            </label>
                            <input
                              type="range"
                              min={1}
                              max={2.5}
                              step={0.05}
                              value={photoPos.zoom}
                              onChange={(e) =>
                                onUpdateOverride(activeRecord.id, (prev) => ({
                                  ...prev,
                                  photoPositionOverride: {
                                    ...photoPos,
                                    zoom: parseFloat(e.target.value),
                                  },
                                }))
                              }
                              className="w-full"
                            />
                          </div>

                          <div>
                            <label className="flex justify-between text-[11px] mb-0.5">
                              <span>Horizontal Pan</span>
                              <span>{Math.round(photoPos.offsetX * 100)}%</span>
                            </label>
                            <input
                              type="range"
                              min={-1}
                              max={1}
                              step={0.05}
                              value={photoPos.offsetX}
                              onChange={(e) =>
                                onUpdateOverride(activeRecord.id, (prev) => ({
                                  ...prev,
                                  photoPositionOverride: {
                                    ...photoPos,
                                    offsetX: parseFloat(e.target.value),
                                  },
                                }))
                              }
                              className="w-full"
                            />
                          </div>

                          <div>
                            <label className="flex justify-between text-[11px] mb-0.5">
                              <span>Vertical Pan</span>
                              <span>{Math.round(photoPos.offsetY * 100)}%</span>
                            </label>
                            <input
                              type="range"
                              min={-1}
                              max={1}
                              step={0.05}
                              value={photoPos.offsetY}
                              onChange={(e) =>
                                onUpdateOverride(activeRecord.id, (prev) => ({
                                  ...prev,
                                  photoPositionOverride: {
                                    ...photoPos,
                                    offsetY: parseFloat(e.target.value),
                                  },
                                }))
                              }
                              className="w-full"
                            />
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              {/* Record Validation Issues */}
              {activeValidation.issues.length > 0 && (
                <div className="mt-auto pt-3 border-t border-surface-200 dark:border-surface-800 flex flex-col gap-1.5 text-[11px]">
                  <div className="font-bold text-surface-700 dark:text-surface-200">
                    Validation Notices
                  </div>
                  {activeValidation.issues.map((issue) => (
                    <div
                      key={issue.id}
                      className={`p-2 rounded-lg border flex items-start justify-between gap-2 ${
                        issue.severity === "error"
                          ? "bg-red-50 border-red-200 text-red-700 dark:bg-red-950/30 dark:border-red-800 dark:text-red-300"
                          : issue.severity === "warning"
                            ? "bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-950/30 dark:border-amber-800 dark:text-amber-300"
                            : "bg-surface-50 border-surface-200 text-surface-600 dark:bg-surface-800 dark:border-surface-700 dark:text-surface-300"
                      }`}
                    >
                      <span>• {issue.message}</span>
                      {issue.severity === "warning" &&
                        !activeOverride?.acceptedWarningCodes?.includes(issue.code) && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateOverride(activeRecord.id, (prev) => ({
                                ...prev,
                                acceptedWarningCodes: [
                                  ...(prev.acceptedWarningCodes || []),
                                  issue.code,
                                ],
                              }))
                            }
                            className="underline font-semibold shrink-0"
                          >
                            Accept
                          </button>
                        )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {/* Footer Navigation */}
      <div className="bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToPhotos}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-surface-200 dark:border-surface-700 text-xs font-semibold"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Match Photos</span>
        </button>

        <div className="flex items-center gap-3">
          {!canProceed && (
            <span className="text-xs text-red-600 font-semibold">
              {summary.includedRecords === 0
                ? "At least 1 included record is required."
                : `Resolve or exclude ${summary.blockingErrorRecords} blocking error(s) to continue.`}
            </span>
          )}
          <button
            type="button"
            disabled={!canProceed}
            onClick={() => {
              if (summary.needsReviewRecords > 0) {
                setShowWarningConfirmModal(true);
              } else {
                onProceedToPrint(summary);
              }
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-xs font-semibold shadow-xs"
            data-testid="proceed-to-print-btn"
          >
            <span>Continue to Print Layout</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Photo Picker Modal */}
      {showPhotoPicker && activeRecord && (
        <div className="fixed inset-0 z-50 bg-surface-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl max-w-2xl w-full p-5 shadow-xl flex flex-col gap-4 max-h-[80vh]">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Select Photograph</h3>
              <button type="button" onClick={() => setShowPhotoPicker(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              value={photoPickerSearch}
              onChange={(e) => setPhotoPickerSearch(e.target.value)}
              placeholder="Search uploaded photographs..."
              className="w-full px-3 py-2 rounded-lg border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800 text-xs"
            />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 overflow-y-auto">
              {Object.values(photos)
                .filter((p) =>
                  p.fileName.toLowerCase().includes(photoPickerSearch.toLowerCase())
                )
                .slice(0, 80)
                .map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      onUpdateOverride(activeRecord.id, (prev) => ({
                        ...prev,
                        photoAssetIdOverride: p.id,
                      }));
                      setShowPhotoPicker(false);
                    }}
                    className="border border-surface-200 dark:border-surface-800 rounded-lg p-2 text-left hover:border-brand-500"
                  >
                    <img
                      src={p.thumbnailUrl || p.objectUrl}
                      alt={p.fileName}
                      className="w-full h-20 object-cover rounded bg-surface-100"
                    />
                    <div className="text-[11px] font-semibold truncate mt-1">
                      {p.fileName}
                    </div>
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Non-Blocking Warning Acknowledgement Modal */}
      {showWarningConfirmModal && (
        <div className="fixed inset-0 z-50 bg-surface-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl max-w-md w-full p-5 shadow-xl flex flex-col gap-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-bold">Proceed with Non-Blocking Warnings?</h3>
                <p className="text-xs text-surface-600 dark:text-surface-300 mt-1">
                  {summary.needsReviewRecords} included record(s) have non-blocking warnings (such
                  as potential text overflow, missing optional photo, or low-resolution photo).
                  Do you want to continue with {summary.eligibleRecordIds.length} eligible cards?
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowWarningConfirmModal(false)}
                className="px-3.5 py-1.5 rounded-lg border border-surface-200 dark:border-surface-700 text-xs font-semibold"
              >
                Review Warnings
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowWarningConfirmModal(false);
                  onProceedToPrint(summary);
                }}
                className="px-3.5 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
              >
                Acknowledge &amp; Continue
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};

export default RecordPreviewBrowser;
