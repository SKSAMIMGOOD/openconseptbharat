/**
 * Question Paper Maker — Production Multi-Page PDF Exporter
 *
 * Uses `pdf-lib` + sequential high-resolution Canvas PNG embedding so
 * Bengali, Hindi, Assamese, Odia, and Urdu RTL complex-script shaping
 * matches the authoritative Phase 08 layout 1:1.
 * Note: Raster PDF output is not text-selectable for complex scripts.
 */

import { PDFDocument } from "pdf-lib";
import { releaseCanvasBuffer } from "../../../utils/memory.ts";
import { buildPaperFilename, triggerBlobDownload } from "./download-utils.ts";
import { canvasToBlob, renderPageLayoutToCanvas } from "./page-renderer.ts";
import type {
  ExportExecutionResult,
  ExportProgressState,
  ImmutableExportSnapshot,
} from "./types.ts";

export async function generatePdfBytesFromSnapshot(
  snapshot: ImmutableExportSnapshot,
  pageIndices: readonly number[],
  onProgress?: (state: ExportProgressState) => void,
  isCancelled?: () => boolean
): Promise<{ bytes: Uint8Array | null; cancelled: boolean }> {
  const pdfDoc = await PDFDocument.create();
  const total = pageIndices.length;

  for (let i = 0; i < total; i++) {
    if (isCancelled?.()) {
      return { bytes: null, cancelled: true };
    }

    const pageIdx = pageIndices[i];
    const page = snapshot.documentLayout.pages[pageIdx];
    if (!page) continue;

    onProgress?.({
      phase: "rendering-page",
      currentPage: i + 1,
      totalPages: total,
      message: `Rendering page ${i + 1} of ${total}...`,
    });

    const canvas = await renderPageLayoutToCanvas({
      page,
      layout: snapshot.documentLayout,
      dpi: snapshot.options.dpi,
      assetBlobs: snapshot.assetBlobs,
    });

    try {
      onProgress?.({
        phase: "encoding-page",
        currentPage: i + 1,
        totalPages: total,
        message: `Embedding page ${i + 1} of ${total} into PDF...`,
      });

      const pngBlob = await canvasToBlob(canvas, "image/png");
      const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());
      const embeddedPng = await pdfDoc.embedPng(pngBytes);

      const pdfPage = pdfDoc.addPage([
        page.geometry.widthPt,
        page.geometry.heightPt,
      ]);
      pdfPage.drawImage(embeddedPng, {
        x: 0,
        y: 0,
        width: page.geometry.widthPt,
        height: page.geometry.heightPt,
      });
    } finally {
      releaseCanvasBuffer(canvas);
    }
  }

  if (isCancelled?.()) {
    return { bytes: null, cancelled: true };
  }

  onProgress?.({
    phase: "assembling-pdf",
    currentPage: total,
    totalPages: total,
    message: "Assembling PDF document...",
  });

  const bytes = await pdfDoc.save();
  return { bytes, cancelled: false };
}

export async function exportSnapshotToPdf(
  snapshot: ImmutableExportSnapshot,
  pageIndices: readonly number[],
  onProgress?: (state: ExportProgressState) => void,
  isCancelled?: () => boolean
): Promise<ExportExecutionResult> {
  try {
    const { bytes, cancelled } = await generatePdfBytesFromSnapshot(
      snapshot,
      pageIndices,
      onProgress,
      isCancelled
    );

    if (cancelled || !bytes) {
      return { status: "cancelled" };
    }

    const fileName = buildPaperFilename(snapshot.document, "pdf");
    onProgress?.({
      phase: "preparing-download",
      currentPage: pageIndices.length,
      totalPages: pageIndices.length,
      message: "Preparing PDF download...",
    });

    const blob = new Blob([bytes.buffer as ArrayBuffer], {
      type: "application/pdf",
    });
    triggerBlobDownload(blob, fileName);

    onProgress?.({
      phase: "completed",
      currentPage: pageIndices.length,
      totalPages: pageIndices.length,
      message: "PDF download started.",
    });

    return {
      status: "completed",
      fileName,
      pageCount: pageIndices.length,
    };
  } catch (err) {
    return {
      status: "failed",
      error: err instanceof Error ? err.message : "PDF export failed.",
    };
  }
}
