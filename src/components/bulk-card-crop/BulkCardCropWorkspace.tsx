"use client";

import React, { useState } from "react";
import { useBulkCardCrop } from "@/hooks/useBulkCardCrop";
import type { DocumentDimensions } from "@/types/document-studio";
import { getBulkCardTypeOption } from "@/constants/bulk-card-crop";
import { getDocumentTypeDefinition } from "@/constants/document-studio";
import { DocumentCropEditor } from "@/components/document-studio/DocumentCropEditor";
import { DocumentLightboxModal } from "@/components/document-studio/DocumentLightboxModal";
import { BulkCardCropHeader } from "./BulkCardCropHeader";
import { BulkCardDropzone } from "./BulkCardDropzone";
import { BulkGlobalSettingsPanel } from "./BulkGlobalSettingsPanel";
import { BulkUploadSummary } from "./BulkUploadSummary";
import { BulkExportPanel } from "./BulkExportPanel";
import { BulkFileCard } from "./BulkFileCard";

interface LightboxState {
  imageUrl: string;
  title: string;
  subtitle?: string;
  dimensions?: DocumentDimensions | null;
}

export const BulkCardCropWorkspace: React.FC = () => {
  const {
    items,
    summary,
    globalSettings,
    batchProgress,
    batchNotice,
    activeCropEditor,
    dismissBatchNotice,
    addFiles,
    updateGlobalSettings,
    resetGlobalSettings,
    setFileSettingsOverride,
    resetFileSettingsToGlobal,
    toggleFileSettingsOpen,
    setFileCardType,
    setFileCustomSidesMode,
    submitFilePdfPassword,
    toggleFileExpanded,
    setFileActiveResultPage,
    togglePageSideBeforeAfter,
    applyBulkCrop,
    reprocessFile,
    openPageCropEditor,
    closePageCropEditor,
    applyPageSideCrop,
    resetPageSideCrop,
    downloadPageSidePreview,
    downloadPageSidePdf,
    downloadPageCombinedPdf,
    zipSideMode,
    setZipSideMode,
    a4Settings,
    updateA4Settings,
    exportJob,
    zipValidation,
    a4Validation,
    a4LayoutPreview,
    combinedPdfPreview,
    individualPdfPreview,
    previewMode,
    setPreviewMode,
    selectedPreviewItemId,
    setSelectedPreviewItemId,
    toggleFileSelectedForExport,
    selectAllCompletedForExport,
    deselectAllForExport,
    approveReviewRequiredFile,
    downloadAllZip,
    createCombinedA4Pdf,
    clearExportStatus,
    removeFile,
    clearAll,
  } = useBulkCardCrop();

  const [lightboxState, setLightboxState] = useState<LightboxState | null>(
    null
  );

  const hasFiles = items.length > 0;

  // Resolve active DocumentCropEditor target safely
  const editorItem = activeCropEditor
    ? items.find((it) => it.id === activeCropEditor.itemId) ?? null
    : null;
  const editorPage =
    editorItem && activeCropEditor
      ? editorItem.pages.find(
          (p) => p.pageNumber === activeCropEditor.pageNumber
        ) ?? null
      : null;
  const editorSide =
    editorPage && activeCropEditor
      ? activeCropEditor.side === "front"
        ? editorPage.front
        : editorPage.back
      : null;
  const editorOtherSide =
    editorPage && activeCropEditor
      ? activeCropEditor.side === "front"
        ? editorPage.back
        : editorPage.front
      : null;
  const editorCardOption = editorItem
    ? getBulkCardTypeOption(editorItem.selectedCardType)
    : null;
  const editorDocDef = editorCardOption
    ? getDocumentTypeDefinition(editorCardOption.docTypeId)
    : null;

  const fallbackCrop =
    editorPage?.sourceDimensions &&
    editorPage.sourceDimensions.width > 0 &&
    editorPage.sourceDimensions.height > 0
      ? {
          x: Math.round(editorPage.sourceDimensions.width * 0.1),
          y: Math.round(editorPage.sourceDimensions.height * 0.1),
          width: Math.round(editorPage.sourceDimensions.width * 0.8),
          height: Math.round(editorPage.sourceDimensions.height * 0.8),
        }
      : { x: 0, y: 0, width: 100, height: 100 };

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6">
      {/* 1. Header explaining Bulk Card Crop */}
      <BulkCardCropHeader />

      {/* 2. Multiple-file upload area */}
      <BulkCardDropzone
        onFilesSelected={addFiles}
        hasFiles={hasFiles}
        disabled={batchProgress.isRunning}
      />

      {/* 3. Global Settings Panel (DPI, Format, Enhancement On/Off, Sliders) */}
      <BulkGlobalSettingsPanel
        globalSettings={globalSettings}
        totalFiles={summary.totalFiles}
        customOverrideCount={summary.customSettingsCount}
        disabled={batchProgress.isRunning}
        onChangeGlobalSettings={updateGlobalSettings}
        onResetGlobalSettings={resetGlobalSettings}
      />

      {/* 4. Overall upload & processing summary + Apply Bulk Crop */}
      {hasFiles && (
        <BulkUploadSummary
          summary={summary}
          batchProgress={batchProgress}
          batchNotice={batchNotice}
          onDismissNotice={dismissBatchNotice}
          onApplyBulkCrop={() => void applyBulkCrop()}
          onClearAll={clearAll}
        />
      )}

      {/* 5. Batch Export & Print Packaging (ZIP + Combined A4 PDF) */}
      {hasFiles && (
        <BulkExportPanel
          zipSideMode={zipSideMode}
          a4Settings={a4Settings}
          exportJob={exportJob}
          zipValidation={zipValidation}
          a4Validation={a4Validation}
          a4LayoutPreview={a4LayoutPreview}
          combinedPdfPreview={combinedPdfPreview}
          individualPdfPreview={individualPdfPreview}
          previewMode={previewMode}
          previewDocuments={items}
          selectedPreviewItemId={selectedPreviewItemId}
          isBatchRunning={batchProgress.isRunning}
          onChangeZipSideMode={setZipSideMode}
          onUpdateA4Settings={updateA4Settings}
          onChangePreviewMode={setPreviewMode}
          onSelectPreviewItem={setSelectedPreviewItemId}
          onSelectAllCompleted={selectAllCompletedForExport}
          onDeselectAll={deselectAllForExport}
          onDownloadAllZip={() => void downloadAllZip()}
          onCreateCombinedA4Pdf={() => void createCombinedA4Pdf()}
          onClearExportStatus={clearExportStatus}
        />
      )}

      {/* 6. Uploaded file cards with isolated state, per-file overrides, and Front/Back previews */}
      {hasFiles && (
        <section aria-label="Uploaded files list" className="space-y-4">
          {items.map((item, idx) => (
            <BulkFileCard
              key={item.id}
              item={item}
              index={idx}
              globalSettings={globalSettings}
              isBatchRunning={batchProgress.isRunning}
              activeIndividualDownloadKey={
                exportJob.activeIndividualDownloadKey
              }
              onSelectCardType={setFileCardType}
              onSelectCustomSidesMode={setFileCustomSidesMode}
              onToggleSettingsOpen={toggleFileSettingsOpen}
              onChangeFileSettingsOverride={setFileSettingsOverride}
              onResetFileSettingsToGlobal={resetFileSettingsToGlobal}
              onUnlockPdfPassword={submitFilePdfPassword}
              onReprocess={(id) => void reprocessFile(id)}
              onToggleExpand={toggleFileExpanded}
              onSelectResultPage={setFileActiveResultPage}
              onToggleSideBeforeAfter={togglePageSideBeforeAfter}
              onOpenCropEditor={openPageCropEditor}
              onResetSideCrop={(id, pageNum, side) =>
                void resetPageSideCrop(id, pageNum, side)
              }
              onToggleSelectForExport={toggleFileSelectedForExport}
              onApproveReviewRequired={approveReviewRequiredFile}
              onDownloadSide={(id, pageNum, side) =>
                void downloadPageSidePreview(id, pageNum, side)
              }
              onDownloadSidePdf={(id, pageNum, side) =>
                void downloadPageSidePdf(id, pageNum, side)
              }
              onDownloadCombinedPdf={(id, pageNum) =>
                void downloadPageCombinedPdf(id, pageNum)
              }
              onOpenLightbox={(payload) => setLightboxState(payload)}
              onRemove={removeFile}
            />
          ))}
        </section>
      )}

      {/* Shared Existing Document Crop Editor Modal */}
      {activeCropEditor &&
        editorItem &&
        editorPage &&
        editorSide &&
        editorPage.sourcePreviewUrl &&
        editorPage.sourceDimensions && (
          <DocumentCropEditor
            side={activeCropEditor.side}
            sideTitle={`${
              activeCropEditor.side === "front" ? "Front Side" : "Back Side"
            } — ${editorItem.fileName}${
              editorItem.pages.length > 1
                ? ` (Page ${editorPage.pageNumber})`
                : ""
            }`}
            previewUrl={editorPage.sourcePreviewUrl}
            nativeDimensions={editorPage.sourceDimensions}
            crop={editorSide.crop ?? fallbackCrop}
            otherCrop={editorOtherSide?.crop ?? null}
            otherSideTitle={
              activeCropEditor.side === "front" ? "Back Side" : "Front Side"
            }
            rotation={editorSide.rotation}
            zoom={editorSide.zoom}
            aspectRatioLocked={editorSide.aspectRatioLocked}
            targetAspectRatio={
              editorDocDef?.targetDimensions?.aspectRatio ??
              editorSide.targetAspectRatio
            }
            autoCropStatus={{
              status:
                editorPage.autoDetectStatus.status === "success"
                  ? "success"
                  : editorPage.autoDetectStatus.status === "failed"
                  ? "failed"
                  : "idle",
              confidence: editorPage.autoDetectStatus.confidence,
              message: editorPage.autoDetectStatus.message,
            }}
            onApplyCrop={(crop, rotation) =>
              void applyPageSideCrop(
                editorItem.id,
                editorPage.pageNumber,
                activeCropEditor.side,
                crop,
                rotation
              )
            }
            onResetCrop={() =>
              void resetPageSideCrop(
                editorItem.id,
                editorPage.pageNumber,
                activeCropEditor.side
              )
            }
            onClose={closePageCropEditor}
          />
        )}

      {/* Shared Existing Lightbox Preview Modal */}
      <DocumentLightboxModal
        isOpen={Boolean(lightboxState)}
        onClose={() => setLightboxState(null)}
        imageUrl={lightboxState?.imageUrl ?? null}
        title={lightboxState?.title ?? ""}
        subtitle={lightboxState?.subtitle}
        dimensions={lightboxState?.dimensions}
      />
    </div>
  );
};
