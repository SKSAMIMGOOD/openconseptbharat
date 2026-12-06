/**
 * Bulk Card Crop — Document Studio Processing Integration Boundary
 *
 * Maps Bulk Card Crop selections to Document Studio's existing DocumentTypeId,
 * PanCardFormat, and CustomSidesMode definitions, and exposes the reusable
 * Document Studio validation/PDF/processing primitives for Phase 2 without
 * duplicating algorithms or executing cropping/export in Phase 1.
 */

import type {
  BulkCardFileItem,
  BulkCardTypeId,
  BulkDocumentStudioMapping,
  BulkProcessingJobInput,
} from "../../types/bulk-card-crop.ts";
import { getBulkCardTypeOption } from "../../constants/bulk-card-crop.ts";
import {
  getDocumentTypeDefinition,
  getPanFormatDefinition,
  supportsPasswordProtectedPdf,
} from "../../constants/document-studio.ts";
import {
  validateDocumentFile,
  openPdfDocumentSession,
  renderPdfDocumentPageToBlob,
  processDocumentFile,
  extractImageDimensions,
  classifyPdfLoadError,
  formatFileSize,
} from "../document/document-processor.ts";

/**
 * Explicit re-exports of existing Document Studio processing primitives
 * prepared for reuse in Phase 1 (validation/PDF inspection) and Phase 2 (rendering/cropping).
 */
export const DOCUMENT_STUDIO_REUSE_BOUNDARY = {
  validateDocumentFile,
  openPdfDocumentSession,
  renderPdfDocumentPageToBlob,
  processDocumentFile,
  extractImageDimensions,
  classifyPdfLoadError,
  formatFileSize,
  getDocumentTypeDefinition,
  getPanFormatDefinition,
  supportsPasswordProtectedPdf,
} as const;

/**
 * Resolves a BulkCardTypeId into the corresponding Document Studio configuration.
 * Retains the PAN NSDL vs UTIITSL distinction.
 */
export function resolveDocumentStudioMapping(
  cardTypeId: BulkCardTypeId | null | undefined
): BulkDocumentStudioMapping | null {
  const option = getBulkCardTypeOption(cardTypeId);
  if (!option) return null;

  return {
    cardTypeId: option.id,
    docTypeId: option.docTypeId,
    ...(option.panFormat ? { panFormat: option.panFormat } : {}),
    ...(option.customSidesMode ? { customSidesMode: option.customSidesMode } : {}),
    supportsPasswordPdf: supportsPasswordProtectedPdf(option.docTypeId),
  };
}

/**
 * Checks whether an uploaded item has met all Phase 1 prerequisites to enter
 * Phase 2 Document Studio crop processing.
 */
export function isBulkItemReadyForProcessing(item: BulkCardFileItem): boolean {
  return Boolean(
    item.status === "ready" &&
      item.fileType !== null &&
      item.selectedCardType !== null &&
      item.processingBoundary.resolvedMapping !== null
  );
}

/**
 * Constructs a Phase 2 processing payload for a single BulkCardFileItem.
 * Returns null if the item is invalid, locked, still loading, or missing a card type selection.
 */
export function createProcessingBoundaryPayload(
  item: BulkCardFileItem
): BulkProcessingJobInput | null {
  if (!isBulkItemReadyForProcessing(item) || !item.fileType) {
    return null;
  }

  const mapping =
    item.processingBoundary.resolvedMapping ??
    resolveDocumentStudioMapping(item.selectedCardType);

  if (!mapping) {
    return null;
  }

  return {
    itemId: item.id,
    file: item.file,
    fileType: item.fileType,
    pageNumber: item.currentPage || 1,
    mapping,
  };
}
