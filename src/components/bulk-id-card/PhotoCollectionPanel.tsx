"use client";
/* eslint-disable @next/next/no-img-element */

import React, { useState, useRef, useMemo, useCallback } from "react";
import {
  FolderOpen,
  FileArchive,
  Image as ImageIcon,
  Upload,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  Search,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  ArrowRight,
  Loader2,
  X,
  UserCheck,
  Layers,
  SkipForward,
} from "lucide-react";
import type { DesignAsset, DesignDocument } from "@/types/design-studio";
import type {
  BulkDataset,
  BulkRecord,
  FieldBindingMap,
  PhotoAssetEntry,
  PhotoIngestReport,
  PhotoMatchAssignment,
  PhotoMatchingConfig,
  PhotoMatchingMode,
} from "@/types/bulk-id-card";
import { CanvasStage } from "@/components/design-studio/CanvasStage";
import { materializeCardDocument } from "@/lib/bulk-id-card/binding-engine";
import {
  extractImagesFromZipBytes,
  ingestPhotoCandidates,
  ingestUploadedPhotoFiles,
  releasePhotoAssetEntry,
  releasePhotoCollection,
  type PhotoIngestProgress,
} from "@/lib/bulk-id-card/photo-ingestor";
import {
  hasDynamicPhotoTargets,
  runDeterministicPhotoMatching,
} from "@/lib/bulk-id-card/photo-matcher";

const RESULTS_PAGE_SIZE = 25;

type FilterTab = "all" | "matched" | "missing" | "ambiguous" | "conflicting" | "unused";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export interface PhotoCollectionPanelProps {
  masterDoc: DesignDocument;
  dataset: BulkDataset;
  bindings: FieldBindingMap;
  photos: Record<string, PhotoAssetEntry>;
  matchingConfig: PhotoMatchingConfig;
  assignments: Record<string, PhotoMatchAssignment>;
  onUpdateState: (updates: {
    photos?: Record<string, PhotoAssetEntry>;
    photoMatchingConfig?: PhotoMatchingConfig;
    photoAssignments?: Record<string, PhotoMatchAssignment>;
  }) => void;
  onAssignManual: (recordId: string, photoAssetId: string | null) => void;
  onBackToMapping: () => void;
  onSkipOrContinue: () => void;
}

export const PhotoCollectionPanel: React.FC<PhotoCollectionPanelProps> = ({
  masterDoc,
  dataset,
  bindings,
  photos,
  matchingConfig,
  assignments,
  onUpdateState,
  onAssignManual,
  onBackToMapping,
  onSkipOrContinue,
}) => {
  const imagesInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const zipInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [isIngesting, setIsIngesting] = useState(false);
  const [progress, setProgress] = useState<PhotoIngestProgress | null>(null);
  const [ingestReport, setIngestReport] = useState<PhotoIngestReport | null>(null);
  const [ingestError, setIngestError] = useState<string | null>(null);

  const [activeFilter, setActiveFilter] = useState<FilterTab>("all");
  const [pageIndex, setPageIndex] = useState(0);
  const [previewRecordIdx, setPreviewRecordIdx] = useState(0);
  const [previewPageIdx, setPreviewPageIdx] = useState(0);

  const [pickerRecordId, setPickerRecordId] = useState<string | null>(null);
  const [pickerSearch, setPickerSearch] = useState("");
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const hasPhotoTarget = useMemo(
    () => hasDynamicPhotoTargets(bindings),
    [bindings]
  );

  const photoList = useMemo(() => Object.values(photos), [photos]);
  const totalPhotoBytes = useMemo(
    () => photoList.reduce((acc, p) => acc + p.sizeBytes, 0),
    [photoList]
  );

  // Merge newly ingested photos and run deterministic matching
  const commitIngestedBatch = useCallback(
    (newAssets: PhotoAssetEntry[], report: PhotoIngestReport) => {
      const mergedPhotos: Record<string, PhotoAssetEntry> = { ...photos };
      for (const a of newAssets) {
        mergedPhotos[a.id] = a;
      }

      const matchRes = runDeterministicPhotoMatching(
        dataset,
        mergedPhotos,
        matchingConfig,
        assignments
      );

      onUpdateState({
        photos: mergedPhotos,
        photoAssignments: matchRes.assignments,
      });
      setIngestReport(report);
    },
    [photos, dataset, matchingConfig, assignments, onUpdateState]
  );

  const handleFilesSelected = useCallback(
    async (files: File[], sourceKind: "file" | "folder") => {
      if (!files.length || isIngesting) return;
      const controller = new AbortController();
      abortRef.current = controller;
      setIsIngesting(true);
      setIngestError(null);
      setProgress({ processed: 0, total: files.length, validCount: 0 });

      try {
        const { assets, report } = await ingestUploadedPhotoFiles(files, {
          sourceKind,
          existingCount: Object.keys(photos).length,
          signal: controller.signal,
          onProgress: (p) => setProgress(p),
        });
        commitIngestedBatch(assets, report);
      } catch (err) {
        setIngestError(
          err instanceof Error ? err.message : "Failed to import photographs."
        );
      } finally {
        setIsIngesting(false);
        setProgress(null);
        abortRef.current = null;
      }
    },
    [isIngesting, photos, commitIngestedBatch]
  );

  const handleZipSelected = useCallback(
    async (file: File) => {
      if (!file || isIngesting) return;
      const controller = new AbortController();
      abortRef.current = controller;
      setIsIngesting(true);
      setIngestError(null);
      setProgress(null);

      try {
        const buffer = await file.arrayBuffer();
        const bytes = new Uint8Array(buffer);
        const { candidates, skipped, warnings } = await extractImagesFromZipBytes(bytes);

        setProgress({ processed: 0, total: candidates.length, validCount: 0 });
        const { assets, report } = await ingestPhotoCandidates(candidates, {
          existingCount: Object.keys(photos).length,
          preSkipped: skipped,
          signal: controller.signal,
          onProgress: (p) => setProgress(p),
        });
        report.warnings.push(...warnings);
        commitIngestedBatch(assets, report);
      } catch (err) {
        setIngestError(
          err instanceof Error ? err.message : "Failed to extract ZIP archive."
        );
      } finally {
        setIsIngesting(false);
        setProgress(null);
        abortRef.current = null;
      }
    },
    [isIngesting, photos, commitIngestedBatch]
  );

  const handleRunMatching = useCallback(
    (nextConfig?: PhotoMatchingConfig) => {
      const cfg = nextConfig || matchingConfig;
      const res = runDeterministicPhotoMatching(dataset, photos, cfg, assignments);
      onUpdateState({
        photoMatchingConfig: cfg,
        photoAssignments: res.assignments,
      });
    },
    [dataset, photos, matchingConfig, assignments, onUpdateState]
  );

  const handleClearCollection = useCallback(() => {
    releasePhotoCollection(photos);
    const cleared = runDeterministicPhotoMatching(
      dataset,
      {},
      matchingConfig,
      {}
    );
    onUpdateState({
      photos: {},
      photoAssignments: cleared.assignments,
    });
    setIngestReport(null);
    setShowClearConfirm(false);
  }, [photos, dataset, matchingConfig, onUpdateState]);

  const handleDeleteSinglePhoto = useCallback(
    (photoId: string) => {
      const target = photos[photoId];
      if (target) releasePhotoAssetEntry(target);
      const nextPhotos = { ...photos };
      delete nextPhotos[photoId];

      const res = runDeterministicPhotoMatching(
        dataset,
        nextPhotos,
        matchingConfig,
        assignments
      );
      onUpdateState({
        photos: nextPhotos,
        photoAssignments: res.assignments,
      });
    },
    [photos, dataset, matchingConfig, assignments, onUpdateState]
  );

  // Summary counts
  const counts = useMemo(() => {
    let matched = 0;
    let missing = 0;
    let ambiguous = 0;
    let conflicting = 0;
    const usedIds = new Set<string>();

    for (const rec of dataset.records) {
      const a = assignments[rec.id];
      const status = a?.status || "missing";
      if (a?.photoAssetId) usedIds.add(a.photoAssetId);

      if (
        status === "matched-filename" ||
        status === "matched-id" ||
        status === "matched-name" ||
        status === "manual"
      ) {
        matched++;
      } else if (status === "ambiguous") {
        ambiguous++;
      } else if (status === "conflicting") {
        conflicting++;
      } else {
        missing++;
      }
    }

    const unusedPhotos = photoList.filter((p) => !usedIds.has(p.id));
    return { matched, missing, ambiguous, conflicting, unusedPhotos };
  }, [dataset.records, assignments, photoList]);

  // Filtered records for table
  const filteredRecords = useMemo(() => {
    if (activeFilter === "unused") return [];
    return dataset.records.filter((rec) => {
      if (activeFilter === "all") return true;
      const status = assignments[rec.id]?.status || "missing";
      if (activeFilter === "matched") {
        return (
          status === "matched-filename" ||
          status === "matched-id" ||
          status === "matched-name" ||
          status === "manual"
        );
      }
      if (activeFilter === "missing") {
        return status === "missing" || status === "unmatched";
      }
      return status === activeFilter;
    });
  }, [dataset.records, assignments, activeFilter]);

  const totalItems =
    activeFilter === "unused" ? counts.unusedPhotos.length : filteredRecords.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / RESULTS_PAGE_SIZE));
  const safePage = Math.min(pageIndex, totalPages - 1);

  const getRecordLabel = (rec: BulkRecord): string => {
    const firstNonEmpty = dataset.columns
      .map((c) => rec.cells[c.id])
      .find((v) => v && v.trim() !== "");
    return firstNonEmpty || `Row ${rec.sourceRowIndex}`;
  };

  // Live personalized preview for selected previewRecordIdx
  const previewRecord = dataset.records[
    Math.min(previewRecordIdx, Math.max(0, dataset.records.length - 1))
  ];
  const previewDoc = useMemo(() => {
    if (!previewRecord) return masterDoc;
    const assignment = assignments[previewRecord.id];
    const photoId = assignment?.photoAssetId;
    const photoEntry = photoId ? photos[photoId] : undefined;

    const resolvedAssets: Record<string, DesignAsset> = {};
    if (photoEntry) {
      resolvedAssets[photoEntry.id] = {
        id: photoEntry.id,
        name: photoEntry.fileName,
        type: "image",
        mimeType: photoEntry.mimeType,
        url: photoEntry.objectUrl,
        width: photoEntry.width,
        height: photoEntry.height,
        sizeBytes: photoEntry.sizeBytes,
      };
    }

    return materializeCardDocument(
      masterDoc,
      previewRecord,
      bindings,
      undefined,
      resolvedAssets,
      photoEntry?.id || null
    );
  }, [masterDoc, previewRecord, bindings, assignments, photos]);

  const activePreviewPage =
    previewDoc.pages[Math.min(previewPageIdx, previewDoc.pages.length - 1)] ||
    previewDoc.pages[0];

  // Reverse map photoId -> assigned record labels for picker warnings
  const photoToRecordLabel = useMemo(() => {
    const map = new Map<string, string>();
    for (const rec of dataset.records) {
      const a = assignments[rec.id];
      if (a?.photoAssetId) {
        const firstNonEmpty = dataset.columns
          .map((c) => rec.cells[c.id])
          .find((v) => v && v.trim() !== "");
        map.set(a.photoAssetId, firstNonEmpty || `Row ${rec.sourceRowIndex}`);
      }
    }
    return map;
  }, [dataset.records, dataset.columns, assignments]);

  const pickerCandidates = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    const assignment = pickerRecordId ? assignments[pickerRecordId] : undefined;
    const candidateSet = new Set(assignment?.candidateAssetIds || []);

    const list = photoList.filter((p) => {
      if (!q) return true;
      return (
        p.fileName.toLowerCase().includes(q) ||
        (p.relativePath || "").toLowerCase().includes(q)
      );
    });

    return list.sort((a, b) => {
      const aCand = candidateSet.has(a.id) ? 1 : 0;
      const bCand = candidateSet.has(b.id) ? 1 : 0;
      return bCand - aCand;
    });
  }, [photoList, pickerSearch, pickerRecordId, assignments]);

  const mode = matchingConfig.mode || "priority";

  return (
    <main
      className="max-w-[1600px] mx-auto w-full p-4 sm:p-6 flex flex-col gap-5"
      data-testid="photo-collection-panel"
    >
      {/* Hidden File Inputs */}
      <input
        ref={imagesInputRef}
        type="file"
        multiple
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const list = Array.from(e.target.files || []);
          e.target.value = "";
          void handleFilesSelected(list, "file");
        }}
        data-testid="photo-files-input"
      />
      <input
        ref={folderInputRef}
        type="file"
        multiple
        // @ts-expect-error webkitdirectory is supported in Chromium/Firefox/Safari for directory selection
        webkitdirectory=""
        directory=""
        className="hidden"
        onChange={(e) => {
          const list = Array.from(e.target.files || []);
          e.target.value = "";
          void handleFilesSelected(list, "folder");
        }}
        data-testid="photo-folder-input"
      />
      <input
        ref={zipInputRef}
        type="file"
        accept=".zip,application/zip,application/x-zip-compressed"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void handleZipSelected(file);
        }}
        data-testid="photo-zip-input"
      />

      {/* Optional Photo Step Banner (e.g., Event Pass without photo target) */}
      {!hasPhotoTarget && (
        <div className="bg-brand-50/80 dark:bg-brand-950/30 border border-brand-200 dark:border-brand-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-brand-900 dark:text-brand-100">
            <p className="font-bold">
              No Dynamic Photograph Target Configured
            </p>
            <p className="mt-0.5 text-brand-700 dark:text-brand-300">
              Your current master design does not have a mapped photograph placeholder. You can skip
              this step or go back to Step 3 to mark an image/shape as a photograph target.
            </p>
          </div>
          <button
            type="button"
            onClick={onSkipOrContinue}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shrink-0"
            data-testid="skip-photos-btn"
          >
            <SkipForward className="w-3.5 h-3.5" />
            <span>Skip Photograph Step</span>
          </button>
        </div>
      )}

      {/* Instructions & Upload Dropzone */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl p-5 shadow-xs flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-surface-900 dark:text-white">
                Step 4 — Upload &amp; Match Photographs
              </h2>
              <p className="text-xs text-surface-500 dark:text-surface-400 mt-0.5">
                All photographs are processed locally in your browser. Original resolution is
                preserved for 300 DPI print output.
              </p>
            </div>
            {photoList.length > 0 && (
              <button
                type="button"
                onClick={() => setShowClearConfirm(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-900/60 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear Collection</span>
              </button>
            )}
          </div>

          {/* Drag & Drop + 3 Upload Buttons */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const dropped = Array.from(e.dataTransfer.files || []);
              if (dropped.length === 1 && dropped[0].name.toLowerCase().endsWith(".zip")) {
                void handleZipSelected(dropped[0]);
              } else if (dropped.length > 0) {
                void handleFilesSelected(dropped, "file");
              }
            }}
            className={`border-2 border-dashed rounded-xl p-6 text-center transition-all flex flex-col items-center gap-3 ${
              isDragging
                ? "border-brand-500 bg-brand-50/40 dark:bg-brand-950/20"
                : "border-surface-300 dark:border-surface-700 bg-surface-50/60 dark:bg-surface-950/40"
            }`}
          >
            {isIngesting ? (
              <div className="flex flex-col items-center gap-2">
                <Loader2 className="w-6 h-6 animate-spin text-brand-600" />
                <p className="text-xs font-semibold">
                  {progress
                    ? `Validating photographs (${progress.processed}/${progress.total})...`
                    : "Extracting ZIP archive..."}
                </p>
                <button
                  type="button"
                  onClick={() => abortRef.current?.abort()}
                  className="px-3 py-1 rounded border border-surface-300 dark:border-surface-700 text-xs font-semibold"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <>
                <Upload className="w-6 h-6 text-brand-500" />
                <p className="text-xs font-semibold text-surface-800 dark:text-surface-200">
                  Drag &amp; drop photographs or a ZIP archive here, or choose an upload method:
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => folderInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shadow-xs"
                    data-testid="upload-photo-folder-btn"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    <span>Select Folder</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => zipInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-800 hover:bg-surface-50 dark:hover:bg-surface-700 text-xs font-semibold"
                    data-testid="upload-photo-zip-btn"
                  >
                    <FileArchive className="w-3.5 h-3.5 text-amber-500" />
                    <span>Upload ZIP</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => imagesInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-800 hover:bg-surface-50 dark:hover:bg-surface-700 text-xs font-semibold"
                    data-testid="upload-photo-images-btn"
                  >
                    <ImageIcon className="w-3.5 h-3.5 text-emerald-500" />
                    <span>{photoList.length > 0 ? "Add More Photos" : "Select Images"}</span>
                  </button>
                </div>
                <p className="text-[11px] text-surface-500 dark:text-surface-400">
                  Supports JPG, JPEG, PNG, and WebP (max 25 MB/photo, 150 MB ZIP).
                </p>
              </>
            )}
          </div>

          {ingestError && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{ingestError}</span>
            </div>
          )}

          {/* Collection Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
            <div className="p-2.5 rounded-lg bg-surface-50 dark:bg-surface-800/50 border border-surface-200 dark:border-surface-800">
              <div className="text-[10px] text-surface-500">Valid Photos</div>
              <div className="text-sm font-bold">{photoList.length}</div>
            </div>
            <div className="p-2.5 rounded-lg bg-surface-50 dark:bg-surface-800/50 border border-surface-200 dark:border-surface-800">
              <div className="text-[10px] text-surface-500">Matched</div>
              <div className="text-sm font-bold text-emerald-600">{counts.matched}</div>
            </div>
            <div className="p-2.5 rounded-lg bg-surface-50 dark:bg-surface-800/50 border border-surface-200 dark:border-surface-800">
              <div className="text-[10px] text-surface-500">Missing</div>
              <div className="text-sm font-bold text-amber-600">{counts.missing}</div>
            </div>
            <div className="p-2.5 rounded-lg bg-surface-50 dark:bg-surface-800/50 border border-surface-200 dark:border-surface-800">
              <div className="text-[10px] text-surface-500">Ambiguous / Conflict</div>
              <div className="text-sm font-bold text-red-600">
                {counts.ambiguous + counts.conflicting}
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-surface-50 dark:bg-surface-800/50 border border-surface-200 dark:border-surface-800">
              <div className="text-[10px] text-surface-500">Total Size</div>
              <div className="text-sm font-bold">{formatBytes(totalPhotoBytes)}</div>
            </div>
          </div>

          {ingestReport && ingestReport.skippedFiles.length > 0 && (
            <details className="text-xs bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg p-3">
              <summary className="font-semibold text-amber-900 dark:text-amber-200 cursor-pointer">
                {ingestReport.skippedFiles.length} skipped/invalid file(s) during last import
              </summary>
              <ul className="mt-2 flex flex-col gap-1 text-[11px] text-amber-800 dark:text-amber-300 max-h-28 overflow-y-auto">
                {ingestReport.skippedFiles.slice(0, 50).map((s, i) => (
                  <li key={i}>
                    • <span className="font-mono">{s.relativePath || s.fileName}</span>: {s.reason}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>

        {/* Right: Instructions + Matching Configuration */}
        <div className="lg:col-span-5 bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl p-5 shadow-xs flex flex-col gap-4">
          <h3 className="text-sm font-bold text-surface-900 dark:text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-brand-500" />
            <span>Deterministic Matching Rules</span>
          </h3>

          <div className="text-[11px] text-surface-600 dark:text-surface-300 bg-surface-50 dark:bg-surface-800/50 border border-surface-200 dark:border-surface-800 rounded-lg p-3 space-y-1">
            <p className="font-semibold text-surface-800 dark:text-surface-100">
              How to name &amp; match photographs:
            </p>
            <p>• <strong>Explicit Filename:</strong> e.g. <span className="font-mono">photo_001.jpg</span></p>
            <p>• <strong>Unique ID:</strong> e.g. <span className="font-mono">00241.jpg</span> (leading zeros preserved)</p>
            <p>• <strong>Person Name:</strong> e.g. <span className="font-mono">Aarav Sharma.jpg</span> or <span className="font-mono">aarav_sharma.png</span></p>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-surface-500 mb-1">
              Matching Mode
            </label>
            <select
              value={mode}
              onChange={(e) => {
                const nextCfg: PhotoMatchingConfig = {
                  ...matchingConfig,
                  mode: e.target.value as PhotoMatchingMode,
                };
                handleRunMatching(nextCfg);
              }}
              className="w-full px-3 py-2 rounded-lg border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-800 text-xs font-medium"
            >
              <option value="priority">Priority: Filename → Unique ID → Name</option>
              <option value="filename">Explicit Filename Column Only</option>
              <option value="identifier">Unique Identifier Column Only</option>
              <option value="name">Person Name Column Only</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-2.5 text-xs">
            {(mode === "priority" || mode === "filename") && (
              <div>
                <label className="block text-[11px] font-semibold text-surface-500 mb-1">
                  Filename Column
                </label>
                <select
                  value={matchingConfig.filenameColumnId || ""}
                  onChange={(e) =>
                    handleRunMatching({
                      ...matchingConfig,
                      filenameColumnId: e.target.value || undefined,
                    })
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-800"
                >
                  <option value="">— None —</option>
                  {dataset.columns.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.displayLabel}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {(mode === "priority" || mode === "identifier") && (
              <div>
                <label className="block text-[11px] font-semibold text-surface-500 mb-1">
                  Unique ID Column (Roll No / Emp ID)
                </label>
                <select
                  value={matchingConfig.identifierColumnId || ""}
                  onChange={(e) =>
                    handleRunMatching({
                      ...matchingConfig,
                      identifierColumnId: e.target.value || undefined,
                    })
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-800"
                >
                  <option value="">— None —</option>
                  {dataset.columns.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.displayLabel}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {(mode === "priority" || mode === "name") && (
              <div>
                <label className="block text-[11px] font-semibold text-surface-500 mb-1">
                  Person Name Column
                </label>
                <select
                  value={matchingConfig.nameColumnId || ""}
                  onChange={(e) =>
                    handleRunMatching({
                      ...matchingConfig,
                      nameColumnId: e.target.value || undefined,
                    })
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-800"
                >
                  <option value="">— None —</option>
                  {dataset.columns.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.displayLabel}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={photoList.length === 0}
            onClick={() => handleRunMatching()}
            className="w-full py-2 px-4 rounded-lg bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-xs font-semibold shadow-xs"
            data-testid="run-photo-match-btn"
          >
            Run / Re-run Automatic Matching
          </button>
        </div>
      </div>

      {/* Matching Results + Live Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Results Table */}
        <div className="lg:col-span-7 bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl shadow-xs overflow-hidden flex flex-col">
          <div className="p-3.5 border-b border-surface-200 dark:border-surface-800 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5 text-xs">
              {(
                [
                  { id: "all", label: `All (${dataset.records.length})` },
                  { id: "matched", label: `Matched (${counts.matched})` },
                  { id: "missing", label: `Missing (${counts.missing})` },
                  { id: "ambiguous", label: `Ambiguous (${counts.ambiguous})` },
                  { id: "conflicting", label: `Conflicting (${counts.conflicting})` },
                  { id: "unused", label: `Unused (${counts.unusedPhotos.length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveFilter(tab.id);
                    setPageIndex(0);
                  }}
                  className={`px-2.5 py-1 rounded-lg font-semibold transition-colors ${
                    activeFilter === tab.id
                      ? "bg-brand-600 text-white"
                      : "bg-surface-100 dark:bg-surface-800 text-surface-600 dark:text-surface-300"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 text-xs">
              <button
                type="button"
                disabled={safePage === 0}
                onClick={() => setPageIndex((p) => Math.max(0, p - 1))}
                className="p-1 rounded border border-surface-200 dark:border-surface-700 disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span>
                {safePage + 1}/{totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages - 1}
                onClick={() => setPageIndex((p) => Math.min(totalPages - 1, p + 1))}
                className="p-1 rounded border border-surface-200 dark:border-surface-700 disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {activeFilter === "unused" ? (
            <div className="p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 max-h-[420px] overflow-y-auto">
              {counts.unusedPhotos
                .slice(safePage * RESULTS_PAGE_SIZE, (safePage + 1) * RESULTS_PAGE_SIZE)
                .map((p) => (
                  <div
                    key={p.id}
                    className="border border-surface-200 dark:border-surface-800 rounded-lg p-2 flex flex-col gap-1.5 text-xs"
                  >
                    <img
                      src={p.thumbnailUrl || p.objectUrl}
                      alt={p.fileName}
                      className="w-full h-24 object-cover rounded bg-surface-100"
                    />
                    <div className="truncate font-medium" title={p.relativePath || p.fileName}>
                      {p.fileName}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteSinglePhoto(p.id)}
                      className="text-[11px] text-red-600 hover:underline self-start"
                    >
                      Remove
                    </button>
                  </div>
                ))}
            </div>
          ) : (
            <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-surface-50 dark:bg-surface-800/70 border-b border-surface-200 dark:border-surface-800 sticky top-0">
                  <tr>
                    <th className="px-3 py-2">Row</th>
                    <th className="px-3 py-2">Record</th>
                    <th className="px-3 py-2">Photo</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-100 dark:divide-surface-800">
                  {filteredRecords
                    .slice(safePage * RESULTS_PAGE_SIZE, (safePage + 1) * RESULTS_PAGE_SIZE)
                    .map((rec) => {
                      const assignment = assignments[rec.id];
                      const status = assignment?.status || "missing";
                      const matchedPhoto = assignment?.photoAssetId
                        ? photos[assignment.photoAssetId]
                        : undefined;
                      const globalIdx = dataset.records.findIndex((r) => r.id === rec.id);

                      return (
                        <tr
                          key={rec.id}
                          onClick={() => {
                            if (globalIdx >= 0) setPreviewRecordIdx(globalIdx);
                          }}
                          className={`cursor-pointer hover:bg-surface-50 dark:hover:bg-surface-800/40 ${
                            globalIdx === previewRecordIdx
                              ? "bg-brand-50/50 dark:bg-brand-950/20"
                              : ""
                          }`}
                        >
                          <td className="px-3 py-2 font-mono text-[11px] text-surface-400">
                            {rec.sourceRowIndex}
                          </td>
                          <td className="px-3 py-2 font-semibold">{getRecordLabel(rec)}</td>
                          <td className="px-3 py-2">
                            {matchedPhoto ? (
                              <div className="flex items-center gap-2">
                                <img
                                  src={matchedPhoto.thumbnailUrl || matchedPhoto.objectUrl}
                                  alt={matchedPhoto.fileName}
                                  className="w-7 h-7 rounded object-cover border border-surface-200"
                                />
                                <span className="truncate max-w-[120px]">
                                  {matchedPhoto.fileName}
                                </span>
                              </div>
                            ) : (
                              <span className="text-surface-400 italic">None</span>
                            )}
                          </td>
                          <td className="px-3 py-2">
                            <span
                              className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                                status === "manual" || status.startsWith("matched-")
                                  ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                                  : status === "ambiguous" || status === "conflicting"
                                    ? "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                                    : "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                              }`}
                            >
                              {status === "manual"
                                ? "Manual"
                                : status === "matched-filename"
                                  ? "Matched (File)"
                                  : status === "matched-id"
                                    ? "Matched (ID)"
                                    : status === "matched-name"
                                      ? "Matched (Name)"
                                      : status === "ambiguous"
                                        ? "Ambiguous"
                                        : status === "conflicting"
                                          ? "Conflicting"
                                          : "Missing"}
                            </span>
                          </td>
                          <td
                            className="px-3 py-2 text-right space-x-2"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setPickerRecordId(rec.id);
                                setPickerSearch("");
                              }}
                              className="text-brand-600 dark:text-brand-400 font-semibold hover:underline"
                            >
                              {matchedPhoto ? "Change" : "Assign"}
                            </button>
                            {matchedPhoto && (
                              <button
                                type="button"
                                onClick={() => onAssignManual(rec.id, null)}
                                className="text-red-600 dark:text-red-400 font-semibold hover:underline"
                              >
                                Clear
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Live Card Preview */}
        <div className="lg:col-span-5 bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl p-4 shadow-xs flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-surface-900 dark:text-white flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-brand-500" />
              <span>
                Live Photo Preview ({previewRecord ? getRecordLabel(previewRecord) : "—"})
              </span>
            </h3>
            {previewDoc.pages.length > 1 && (
              <div className="flex gap-1">
                {previewDoc.pages.map((p, idx) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPreviewPageIdx(idx)}
                    className={`px-2 py-1 rounded text-[11px] font-semibold border ${
                      idx === previewPageIdx
                        ? "bg-brand-600 border-brand-600 text-white"
                        : "border-surface-200 dark:border-surface-700"
                    }`}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex-1 bg-surface-100 dark:bg-surface-950 rounded-xl p-4 flex items-center justify-center border border-surface-200 dark:border-surface-800 min-h-[280px]">
            {activePreviewPage && (
              <div className="pointer-events-none shadow-lg rounded overflow-hidden">
                <CanvasStage
                  page={activePreviewPage}
                  dimensions={previewDoc.dimensions}
                  orientation={previewDoc.orientation}
                  assets={previewDoc.assets}
                  showBleedAndGuides={false}
                  zoom={1.0}
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Footer Navigation */}
      <div className="bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToMapping}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-surface-200 dark:border-surface-700 text-xs font-semibold"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Map Fields</span>
        </button>

        <div className="flex items-center gap-3">
          {hasPhotoTarget && counts.missing + counts.ambiguous + counts.conflicting > 0 && (
            <span className="text-xs text-amber-600 dark:text-amber-400 font-medium">
              {counts.missing + counts.ambiguous + counts.conflicting} record(s) need photo review
            </span>
          )}
          <button
            type="button"
            onClick={onSkipOrContinue}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shadow-xs"
            data-testid="confirm-photos-btn"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Continue to Review</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Manual Photo Picker Modal */}
      {pickerRecordId && (
        <div className="fixed inset-0 z-50 bg-surface-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl max-w-2xl w-full p-5 shadow-xl flex flex-col gap-4 max-h-[80vh]">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-brand-500" />
                <span>Assign Photograph Manually</span>
              </h3>
              <button type="button" onClick={() => setPickerRecordId(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-surface-400" />
              <input
                type="text"
                value={pickerSearch}
                onChange={(e) => setPickerSearch(e.target.value)}
                placeholder="Search photographs by filename or folder path..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 overflow-y-auto pr-1">
              {pickerCandidates.slice(0, 80).map((p) => {
                const assignedTo = photoToRecordLabel.get(p.id);
                const isCandidate =
                  assignments[pickerRecordId]?.candidateAssetIds?.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      onAssignManual(pickerRecordId, p.id);
                      setPickerRecordId(null);
                    }}
                    className={`text-left border rounded-lg p-2 flex flex-col gap-1.5 hover:border-brand-500 transition-colors ${
                      isCandidate
                        ? "border-amber-400 bg-amber-50/40 dark:bg-amber-950/20"
                        : "border-surface-200 dark:border-surface-800"
                    }`}
                  >
                    <img
                      src={p.thumbnailUrl || p.objectUrl}
                      alt={p.fileName}
                      className="w-full h-20 object-cover rounded bg-surface-100"
                    />
                    <div className="text-[11px] font-semibold truncate" title={p.relativePath || p.fileName}>
                      {p.fileName}
                    </div>
                    {assignedTo && (
                      <div className="text-[10px] text-amber-600 truncate">
                        Used by: {assignedTo}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Clear Collection Confirmation */}
      {showClearConfirm && (
        <div className="fixed inset-0 z-50 bg-surface-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl max-w-md w-full p-5 shadow-xl flex flex-col gap-4">
            <h3 className="text-sm font-bold">Clear All Uploaded Photographs?</h3>
            <p className="text-xs text-surface-600 dark:text-surface-300">
              This will remove all {photoList.length} photographs and reset photo assignments. Your
              master design and spreadsheet records will be preserved.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowClearConfirm(false)}
                className="px-3.5 py-1.5 rounded-lg border border-surface-200 dark:border-surface-700 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleClearCollection}
                className="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold"
              >
                Clear Photographs
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};

export default PhotoCollectionPanel;
