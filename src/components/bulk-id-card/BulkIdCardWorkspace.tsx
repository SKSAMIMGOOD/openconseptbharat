"use client";

import React, { useState, useMemo, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Edit3,
  Layers,
  Lock,
  ShieldCheck,
  Sparkles,
  AlertTriangle,
  ArrowLeft,
  RefreshCw,
  FileSpreadsheet,
  Image as ImageIcon,
  Type,
  Square,
} from "lucide-react";
import type { DesignDocument } from "@/types/design-studio";
import type {
  BulkDataset,
  BulkPrintConfig,
  BulkProjectState,
  BulkValidationSummary,
  FieldBindingMap,
} from "@/types/bulk-id-card";
import { InMemoryAssetManager } from "@/lib/design-studio/asset-manager";
import { TemplateGallery } from "@/components/design-studio/TemplateGallery";
import { DesignEditorLayout } from "@/components/design-studio/DesignEditorLayout";
import { CanvasStage } from "@/components/design-studio/CanvasStage";
import { SpreadsheetImporter } from "@/components/bulk-id-card/SpreadsheetImporter";
import { FieldMappingPanel } from "@/components/bulk-id-card/FieldMappingPanel";
import { PhotoCollectionPanel } from "@/components/bulk-id-card/PhotoCollectionPanel";
import { RecordPreviewBrowser } from "@/components/bulk-id-card/RecordPreviewBrowser";
import { BulkPrintSheetModal } from "@/components/bulk-id-card/BulkPrintSheetModal";
import { createDefaultBulkPrintConfig } from "@/lib/bulk-id-card/bulk-print-layout";
import { releasePhotoCollection } from "@/lib/bulk-id-card/photo-ingestor";
import {
  BULK_WORKSPACE_STEPS,
  confirmMasterDesign,
  createEmptyBulkProjectState,
  hasDependentDatasetRisk,
  hasDestructiveMasterChangeRisk,
  inspectMasterDesignTargets,
  resetRecordOverride,
  setBulkDataset,
  setFieldBindings,
  setManualPhotoAssignment,
  setMasterDesignDocument,
  setRecordsExclusion,
  updateBulkPrintConfig,
  updatePhotoCollectionState,
  updateRecordOverride,
} from "@/lib/bulk-id-card/project-state";

export interface BulkIdCardWorkspaceProps {
  /** Optional pre-selected master document from the landing page TemplateGallery */
  initialMasterDocument?: DesignDocument | null;
  /** Optional callback when user exits back to the landing template gallery */
  onExitToTemplates?: () => void;
}

export const BulkIdCardWorkspace: React.FC<BulkIdCardWorkspaceProps> = ({
  initialMasterDocument = null,
  onExitToTemplates,
}) => {
  const [projectState, setProjectState] = useState<BulkProjectState>(() => {
    const base = createEmptyBulkProjectState();
    if (initialMasterDocument) {
      return setMasterDesignDocument(base, initialMasterDocument, {
        sourceTemplateId: initialMasterDocument.metadata.templateId,
        confirmed: false,
        resetBindings: true,
      });
    }
    return base;
  });
  const [isEditingMaster, setIsEditingMaster] = useState<boolean>(
    Boolean(initialMasterDocument)
  );
  const [showResetConfirm, setShowResetConfirm] = useState<boolean>(false);

  // Owned InMemoryAssetManager for master design assets; disposed on unmount.
  const masterAssetManager = useMemo(() => new InMemoryAssetManager(), []);
  const photosRef = React.useRef(projectState.photos);
  photosRef.current = projectState.photos;

  useEffect(() => {
    return () => {
      masterAssetManager.dispose();
      releasePhotoCollection(photosRef.current);
    };
  }, [masterAssetManager]);

  const masterDoc = projectState.masterDesign?.document ?? null;
  const isMasterConfirmed = Boolean(projectState.masterDesign?.confirmed);

  // Open a newly instantiated template or blank canvas into the Master Editor
  const handleSelectMasterDocument = useCallback((doc: DesignDocument) => {
    setProjectState((prev) =>
      setMasterDesignDocument(prev, doc, {
        sourceTemplateId: doc.metadata.templateId,
        confirmed: false,
        resetBindings: true,
      })
    );
    setIsEditingMaster(true);
  }, []);

  // Sync edits from DesignEditorLayout without reinstantiating or losing element IDs
  const handleMasterDocumentChange = useCallback((updatedDoc: DesignDocument) => {
    setProjectState((prev) =>
      setMasterDesignDocument(prev, updatedDoc, {
        confirmed: false,
      })
    );
  }, []);

  // Confirm master design and return to the workspace summary
  const handleConfirmMaster = useCallback(() => {
    setProjectState((prev) => confirmMasterDesign(prev));
    setIsEditingMaster(false);
  }, []);

  const [mappingConfirmed, setMappingConfirmed] = useState<boolean>(false);
  const [photosConfirmed, setPhotosConfirmed] = useState<boolean>(false);
  const [reviewSummary, setReviewSummary] = useState<BulkValidationSummary | null>(null);

  const handleConfirmDataset = useCallback((dataset: BulkDataset) => {
    releasePhotoCollection(photosRef.current);
    setProjectState((prev) => ({
      ...setBulkDataset(prev, dataset),
      photos: {},
      photoAssignments: {},
      currentStep: "map-fields",
    }));
    setMappingConfirmed(false);
    setPhotosConfirmed(false);
    setReviewSummary(null);
  }, []);

  const handleClearDataset = useCallback(() => {
    releasePhotoCollection(photosRef.current);
    setProjectState((prev) => ({
      ...setBulkDataset(prev, null),
      photos: {},
      photoAssignments: {},
    }));
    setMappingConfirmed(false);
    setPhotosConfirmed(false);
    setReviewSummary(null);
  }, []);

  const handleBindingsChange = useCallback((nextBindings: FieldBindingMap) => {
    setProjectState((prev) => setFieldBindings(prev, nextBindings));
    setMappingConfirmed(false);
    setReviewSummary(null);
  }, []);

  // Request changing template (requires confirmation if edits/data exist)
  const handleRequestChangeTemplate = useCallback(() => {
    if (hasDestructiveMasterChangeRisk(projectState)) {
      setShowResetConfirm(true);
      return;
    }
    masterAssetManager.dispose();
    setProjectState((prev) => ({
      ...createEmptyBulkProjectState(),
      id: prev.id,
    }));
    setIsEditingMaster(false);
  }, [projectState, masterAssetManager]);

  const handleConfirmResetTemplate = useCallback(() => {
    masterAssetManager.dispose();
    releasePhotoCollection(photosRef.current);
    setProjectState((prev) => ({
      ...createEmptyBulkProjectState(),
      id: prev.id,
    }));
    setIsEditingMaster(false);
    setShowResetConfirm(false);
    onExitToTemplates?.();
  }, [masterAssetManager, onExitToTemplates]);

  const targetSummary = useMemo(() => {
    if (!masterDoc) return [];
    return inspectMasterDesignTargets(masterDoc);
  }, [masterDoc]);

  return (
    <div
      className="w-full min-h-[calc(100vh-64px)] flex flex-col bg-surface-50 dark:bg-surface-950 text-surface-900 dark:text-surface-100"
      data-testid="bulk-id-card-workspace"
    >
      {/* Top Bulk Workspace Header & Stepper */}
      <header className="bg-white dark:bg-surface-900 border-b border-surface-200 dark:border-surface-800 px-4 sm:px-6 py-3">
        <div className="max-w-7xl mx-auto flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <Link
                href="/tools/design-studio"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-surface-500 dark:text-surface-400 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Design Studio</span>
              </Link>
              <span className="text-surface-300 dark:text-surface-700">|</span>
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-brand-600 dark:text-brand-400" />
                <h1 className="text-sm sm:text-base font-extrabold tracking-tight text-surface-900 dark:text-white">
                  Free Bulk ID Card Maker
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[11px] font-medium text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 px-2.5 py-1 rounded-full">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>100% In-Browser • 0 Bytes Uploaded</span>
            </div>
          </div>

          {/* 6-Step Workflow Indicator */}
          <nav aria-label="Bulk ID Card Workflow Steps" className="overflow-x-auto pb-1">
            <ol className="flex items-center gap-2 min-w-max">
              {BULK_WORKSPACE_STEPS.map((step) => {
                const isCurrent = projectState.currentStep === step.id;
                const hasDataset = Boolean(
                  projectState.dataset && projectState.dataset.records.length > 0
                );
                const isCompleted =
                  (step.id === "master-design" && isMasterConfirmed && !isEditingMaster) ||
                  (step.id === "upload-data" && hasDataset) ||
                  (step.id === "map-fields" && mappingConfirmed) ||
                  (step.id === "upload-photos" && photosConfirmed) ||
                  (step.id === "preview-cards" && Boolean(reviewSummary));
                const isStepAccessible =
                  step.implemented &&
                  (step.id === "master-design" ||
                    (step.id === "upload-data" && isMasterConfirmed && !isEditingMaster) ||
                    (step.id === "map-fields" &&
                      isMasterConfirmed &&
                      !isEditingMaster &&
                      hasDataset) ||
                    (step.id === "upload-photos" &&
                      isMasterConfirmed &&
                      !isEditingMaster &&
                      hasDataset &&
                      mappingConfirmed) ||
                    (step.id === "preview-cards" &&
                      isMasterConfirmed &&
                      !isEditingMaster &&
                      hasDataset &&
                      mappingConfirmed &&
                      photosConfirmed) ||
                    (step.id === "print-export" &&
                      isMasterConfirmed &&
                      !isEditingMaster &&
                      hasDataset &&
                      mappingConfirmed &&
                      photosConfirmed &&
                      Boolean(reviewSummary)));
                const isDisabled = !isStepAccessible;

                return (
                  <li key={step.id} className="flex items-center">
                    <button
                      type="button"
                      disabled={isDisabled}
                      onClick={() => {
                        if (isStepAccessible) {
                          setProjectState((prev) => ({
                            ...prev,
                            currentStep: step.id,
                          }));
                        }
                      }}
                      className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all ${
                        isCurrent
                          ? "bg-brand-600 border-brand-600 text-white shadow-xs"
                          : isCompleted
                            ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300"
                            : "bg-surface-100 dark:bg-surface-800/60 border-surface-200 dark:border-surface-800 text-surface-400 dark:text-surface-500 cursor-not-allowed opacity-75"
                      }`}
                      title={
                        isDisabled
                          ? `${step.title} (Upcoming phase)`
                          : step.description
                      }
                    >
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold ${
                          isCurrent
                            ? "bg-white/20 text-white"
                            : isCompleted
                              ? "bg-emerald-600 text-white"
                              : "bg-surface-200 dark:bg-surface-700 text-surface-500 dark:text-surface-400"
                        }`}
                      >
                        {isCompleted ? "✓" : step.stepNumber}
                      </span>
                      <span>{step.shortTitle}</span>
                      {!step.implemented && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-medium px-1.5 py-0.5 rounded bg-surface-200/70 dark:bg-surface-700/70 text-surface-500 dark:text-surface-400">
                          <Lock className="w-2.5 h-2.5" />
                          <span>Next</span>
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-h-0">
        {/* View A: Choose ID Card Template or Blank Canvas */}
        {projectState.currentStep === "master-design" && !masterDoc && (
          <TemplateGallery
            initialCategory="id-card"
            allowedCategories={["id-card"]}
            eyebrowText="Step 1 • Bulk ID Card Master Design"
            headingText="Choose an ID Card Template or Blank Canvas"
            subtitleText="Pick a standard CR80 ID card template or start from a custom size. You will customize this shared master design before importing Excel or CSV records."
            onOpenDocument={handleSelectMasterDocument}
            className="min-h-0 flex-1"
          />
        )}

        {/* View B: Edit Master Design using existing DesignEditorLayout */}
        {projectState.currentStep === "master-design" && masterDoc && isEditingMaster && (
          <div className="flex-1 flex flex-col min-h-[680px]">
            <DesignEditorLayout
              key={masterDoc.id}
              initialDocument={masterDoc}
              assetManager={masterAssetManager}
              onDocumentChange={handleMasterDocumentChange}
              onBackToGallery={handleRequestChangeTemplate}
              backToGalleryLabel="← Change Template"
              hideExportActions={true}
              primaryActionLabel="Confirm Master Design →"
              onPrimaryAction={handleConfirmMaster}
              className="flex-1"
            />
          </div>
        )}

        {/* View C: Confirmed Master Design Summary & Continue to Step 2 */}
        {projectState.currentStep === "master-design" && masterDoc && !isEditingMaster && (
          <main className="max-w-7xl mx-auto w-full p-4 sm:p-6 lg:p-8 flex flex-col gap-6">
            {/* Master Design Confirmed Banner */}
            <div className="bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-lg font-bold text-surface-900 dark:text-white">
                      {masterDoc.metadata.title}
                    </h2>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300">
                      Master Design Ready
                    </span>
                  </div>
                  <p className="text-xs text-surface-500 dark:text-surface-400 mt-1">
                    {masterDoc.dimensions.widthMm} × {masterDoc.dimensions.heightMm} mm •{" "}
                    {masterDoc.orientation === "landscape" ? "Landscape" : "Portrait"} •{" "}
                    {masterDoc.pages.length}{" "}
                    {masterDoc.pages.length === 1 ? "Side" : "Sides (Front & Back)"} •{" "}
                    {masterDoc.dimensions.targetDpi} DPI
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 flex-wrap">
                <button
                  type="button"
                  onClick={handleRequestChangeTemplate}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-800 hover:bg-surface-50 dark:hover:bg-surface-700 text-xs font-semibold text-surface-700 dark:text-surface-200 transition-colors"
                  data-testid="change-master-template-btn"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Change Template</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditingMaster(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shadow-xs transition-colors"
                  data-testid="edit-master-design-btn"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Master Design</span>
                </button>
              </div>
            </div>

            {/* Preview + Detected Bindable Elements */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Live Front / Back Preview */}
              <div className="lg:col-span-2 bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl p-5 shadow-xs flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-surface-900 dark:text-white flex items-center gap-2">
                    <Layers className="w-4 h-4 text-brand-500" />
                    <span>Master Design Preview</span>
                  </h3>
                  <span className="text-[11px] text-surface-500 dark:text-surface-400">
                    Shared layout for all generated cards
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {masterDoc.pages.map((page) => (
                    <div
                      key={page.id}
                      className="bg-surface-100 dark:bg-surface-950 rounded-xl p-4 flex flex-col items-center justify-center gap-2 border border-surface-200 dark:border-surface-800"
                    >
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-surface-500 dark:text-surface-400">
                        {page.name}
                      </span>
                      <div className="pointer-events-none shadow-md rounded overflow-hidden">
                        <CanvasStage
                          page={page}
                          dimensions={masterDoc.dimensions}
                          orientation={masterDoc.orientation}
                          assets={masterDoc.assets}
                          showBleedAndGuides={false}
                          zoom={0.75}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Sidecar Binding Readiness Summary */}
              <div className="bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl p-5 shadow-xs flex flex-col gap-4">
                <div>
                  <h3 className="text-sm font-bold text-surface-900 dark:text-white">
                    Detected Design Elements
                  </h3>
                  <p className="text-xs text-surface-500 dark:text-surface-400 mt-1">
                    Stable element IDs are preserved for dynamic spreadsheet and photo mapping.
                  </p>
                </div>

                <div className="flex flex-col gap-3 max-h-[340px] overflow-y-auto pr-1">
                  {targetSummary.map((pageInfo) => (
                    <div
                      key={pageInfo.pageId}
                      className="p-3 rounded-lg bg-surface-50 dark:bg-surface-800/50 border border-surface-200 dark:border-surface-800 flex flex-col gap-2"
                    >
                      <span className="text-xs font-bold text-surface-800 dark:text-surface-200">
                        {pageInfo.pageName}
                      </span>
                      <div className="flex flex-wrap gap-2 text-[11px] text-surface-600 dark:text-surface-300">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-700">
                          <Type className="w-3 h-3 text-brand-500" />
                          {pageInfo.textElements.length} Text
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-700">
                          <ImageIcon className="w-3 h-3 text-emerald-500" />
                          {pageInfo.imageElements.length} Image
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-700">
                          <Square className="w-3 h-3 text-amber-500" />
                          {pageInfo.rectangularShapeElements.length} Frame/Shape
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Step 2 CTA */}
                <div className="mt-auto p-3.5 rounded-lg bg-brand-50/70 dark:bg-brand-950/30 border border-brand-200 dark:border-brand-800/60 flex flex-col gap-3">
                  <div className="flex items-start gap-2.5">
                    <FileSpreadsheet className="w-4 h-4 text-brand-600 dark:text-brand-400 shrink-0 mt-0.5" />
                    <div className="text-xs text-surface-700 dark:text-surface-200">
                      <p className="font-semibold text-surface-900 dark:text-white">
                        Step 2: Upload Excel or CSV
                      </p>
                      <p className="mt-0.5 leading-relaxed text-surface-600 dark:text-surface-300">
                        {projectState.dataset
                          ? `Dataset loaded: ${projectState.dataset.fileName} (${projectState.dataset.records.length} records).`
                          : "Import your student, employee, or attendee spreadsheet locally in your browser."}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setProjectState((prev) => ({
                        ...prev,
                        currentStep: "upload-data",
                      }))
                    }
                    className="w-full py-2 px-3 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shadow-xs transition-colors"
                    data-testid="proceed-to-upload-data-btn"
                  >
                    {projectState.dataset
                      ? "Review Imported Spreadsheet →"
                      : "Continue to Upload Excel / CSV →"}
                  </button>
                </div>
              </div>
            </div>
          </main>
        )}

        {/* View D: Step 2 — Upload Excel or CSV */}
        {projectState.currentStep === "upload-data" && masterDoc && (
          <SpreadsheetImporter
            confirmedDataset={projectState.dataset}
            hasDependentDataRisk={hasDependentDatasetRisk(projectState)}
            onConfirmDataset={handleConfirmDataset}
            onClearDataset={handleClearDataset}
            onBackToMaster={() =>
              setProjectState((prev) => ({
                ...prev,
                currentStep: "master-design",
              }))
            }
          />
        )}

        {/* View E: Step 3 — Map Dynamic Fields */}
        {projectState.currentStep === "map-fields" &&
          masterDoc &&
          projectState.dataset && (
            <FieldMappingPanel
              masterDoc={masterDoc}
              dataset={projectState.dataset}
              bindings={projectState.bindings}
              validationIssues={projectState.validationIssues}
              onBindingsChange={handleBindingsChange}
              onBackToUpload={() =>
                setProjectState((prev) => ({
                  ...prev,
                  currentStep: "upload-data",
                }))
              }
              onEditMasterDesign={() => {
                setProjectState((prev) => ({
                  ...prev,
                  currentStep: "master-design",
                }));
                setIsEditingMaster(true);
              }}
              onConfirmMapping={() => {
                setMappingConfirmed(true);
                setProjectState((prev) => ({
                  ...prev,
                  currentStep: "upload-photos",
                }));
              }}
            />
          )}

        {/* View F: Step 4 — Upload & Match Photographs */}
        {projectState.currentStep === "upload-photos" &&
          masterDoc &&
          projectState.dataset && (
            <PhotoCollectionPanel
              masterDoc={masterDoc}
              dataset={projectState.dataset}
              bindings={projectState.bindings}
              photos={projectState.photos}
              matchingConfig={projectState.photoMatchingConfig}
              assignments={projectState.photoAssignments}
              onUpdateState={(updates) =>
                setProjectState((prev) => updatePhotoCollectionState(prev, updates))
              }
              onAssignManual={(recordId, photoAssetId) =>
                setProjectState((prev) =>
                  setManualPhotoAssignment(prev, recordId, photoAssetId)
                )
              }
              onBackToMapping={() =>
                setProjectState((prev) => ({
                  ...prev,
                  currentStep: "map-fields",
                }))
              }
              onSkipOrContinue={() => {
                setPhotosConfirmed(true);
                setProjectState((prev) => ({
                  ...prev,
                  currentStep: "preview-cards",
                }));
              }}
            />
          )}

        {/* View G: Step 5 — Review & Preview ID Cards */}
        {projectState.currentStep === "preview-cards" &&
          masterDoc &&
          projectState.dataset && (
            <RecordPreviewBrowser
              masterDoc={masterDoc}
              dataset={projectState.dataset}
              bindings={projectState.bindings}
              photos={projectState.photos}
              photoAssignments={projectState.photoAssignments}
              recordOverrides={projectState.recordOverrides}
              excludedRecordIds={projectState.excludedRecordIds}
              onUpdateOverride={(recordId, updater) => {
                setReviewSummary(null);
                setProjectState((prev) =>
                  updateRecordOverride(prev, recordId, updater)
                );
              }}
              onResetOverride={(recordId) => {
                setReviewSummary(null);
                setProjectState((prev) => resetRecordOverride(prev, recordId));
              }}
              onSetExclusion={(recordIds, excluded) => {
                setReviewSummary(null);
                setProjectState((prev) =>
                  setRecordsExclusion(prev, recordIds, excluded)
                );
              }}
              onAddPhotos={(newAssets) => {
                setProjectState((prev) => {
                  const nextPhotos = { ...prev.photos };
                  for (const a of newAssets) nextPhotos[a.id] = a;
                  return updatePhotoCollectionState(prev, { photos: nextPhotos });
                });
              }}
              onBackToPhotos={() =>
                setProjectState((prev) => ({
                  ...prev,
                  currentStep: "upload-photos",
                }))
              }
              onProceedToPrint={(summary) => {
                setReviewSummary(summary);
                setProjectState((prev) => ({
                  ...prev,
                  printConfig:
                    prev.printConfig || createDefaultBulkPrintConfig(masterDoc),
                  currentStep: "print-export",
                }));
              }}
            />
          )}

        {/* View H: Step 6 — Bulk Print Sheet Layout Preview */}
        {projectState.currentStep === "print-export" &&
          masterDoc &&
          projectState.dataset &&
          reviewSummary && (
            <BulkPrintSheetModal
              masterDoc={masterDoc}
              dataset={projectState.dataset}
              bindings={projectState.bindings}
              photos={projectState.photos}
              photoAssignments={projectState.photoAssignments}
              recordOverrides={projectState.recordOverrides}
              validationSummary={reviewSummary}
              printConfig={
                projectState.printConfig || createDefaultBulkPrintConfig(masterDoc)
              }
              onPrintConfigChange={(nextConfig: BulkPrintConfig) =>
                setProjectState((prev) => updateBulkPrintConfig(prev, nextConfig))
              }
              onBackToReview={() =>
                setProjectState((prev) => ({
                  ...prev,
                  currentStep: "preview-cards",
                }))
              }
            />
          )}
      </div>

      {/* Destructive Template Replacement Confirmation Modal */}
      {showResetConfirm && (
        <div
          className="fixed inset-0 z-50 bg-surface-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-master-title"
        >
          <div className="bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl max-w-md w-full p-5 shadow-xl flex flex-col gap-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3
                  id="reset-master-title"
                  className="text-sm font-bold text-surface-900 dark:text-white"
                >
                  Replace Master Design?
                </h3>
                <p className="text-xs text-surface-600 dark:text-surface-300 mt-1 leading-relaxed">
                  Switching templates will discard your current master design customizations and any
                  associated field bindings.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="px-3.5 py-1.5 rounded-lg border border-surface-200 dark:border-surface-700 text-xs font-semibold text-surface-700 dark:text-surface-200 hover:bg-surface-50 dark:hover:bg-surface-800"
              >
                Keep Current Design
              </button>
              <button
                type="button"
                onClick={handleConfirmResetTemplate}
                className="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold"
                data-testid="confirm-reset-master-btn"
              >
                Discard & Change Template
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BulkIdCardWorkspace;
