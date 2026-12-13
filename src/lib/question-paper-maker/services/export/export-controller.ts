/**
 * Question Paper Maker — Centralized Export Controller
 */

import { awaitFontsReady } from "../../languages/font-manager.ts";
import { parsePageRangeString } from "./download-utils.ts";
import { exportSnapshotToImages } from "./image-exporter.ts";
import { exportSnapshotToPdf } from "./pdf-exporter.ts";
import type {
  ExportExecutionResult,
  ExportProgressState,
  ImmutableExportSnapshot,
} from "./types.ts";

export function resolveExportPageIndices(
  snapshot: ImmutableExportSnapshot
): { isValid: boolean; pageIndices: number[]; error?: string } {
  const totalPages = snapshot.documentLayout.pages.length;
  if (totalPages === 0) {
    return { isValid: false, pageIndices: [], error: "No pages available to export." };
  }

  const { pageRangeMode, currentPageIndex, customPageRange } = snapshot.options;
  if (pageRangeMode === "all") {
    return {
      isValid: true,
      pageIndices: Array.from({ length: totalPages }, (_, i) => i),
    };
  }

  if (pageRangeMode === "current") {
    const safeIdx = Math.max(0, Math.min(totalPages - 1, currentPageIndex));
    return { isValid: true, pageIndices: [safeIdx] };
  }

  return parsePageRangeString(customPageRange, totalPages);
}

export async function executeExportSnapshot(params: {
  snapshot: ImmutableExportSnapshot;
  onProgress?: (state: ExportProgressState) => void;
  isCancelled?: () => boolean;
}): Promise<ExportExecutionResult> {
  const { snapshot, onProgress, isCancelled } = params;

  onProgress?.({
    phase: "preparing-fonts",
    currentPage: 0,
    totalPages: snapshot.documentLayout.pages.length,
    message: "Verifying required fonts...",
  });

  await awaitFontsReady(snapshot.documentLayout.requiredFonts);

  if (isCancelled?.()) {
    return { status: "cancelled" };
  }

  const range = resolveExportPageIndices(snapshot);
  if (!range.isValid) {
    return { status: "failed", error: range.error };
  }

  if (snapshot.options.format === "pdf") {
    return exportSnapshotToPdf(
      snapshot,
      range.pageIndices,
      onProgress,
      isCancelled
    );
  }

  return exportSnapshotToImages(
    snapshot,
    range.pageIndices,
    snapshot.options.format,
    onProgress,
    isCancelled
  );
}
