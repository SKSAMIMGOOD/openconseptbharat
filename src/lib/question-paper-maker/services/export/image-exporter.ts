/**
 * Question Paper Maker — High-Quality PNG, JPG & ZIP Exporter
 *
 * Renders pages sequentially, releases canvas buffers immediately after each page,
 * and reuses `createZipArchive` (`src/lib/utils/zip.ts`) for multi-page bundles.
 */

import { releaseCanvasBuffer } from "../../../utils/memory.ts";
import { createZipArchive, type ZipEntry } from "../../../utils/zip.ts";
import { buildPaperFilename, triggerBlobDownload } from "./download-utils.ts";
import { canvasToBlob, renderPageLayoutToCanvas } from "./page-renderer.ts";
import type {
  ExportExecutionResult,
  ExportProgressState,
  ImmutableExportSnapshot,
} from "./types.ts";

function zeroPadPage(pageNumber: number): string {
  return String(pageNumber).padStart(2, "0");
}

export async function exportSnapshotToImages(
  snapshot: ImmutableExportSnapshot,
  pageIndices: readonly number[],
  format: "png" | "jpg",
  onProgress?: (state: ExportProgressState) => void,
  isCancelled?: () => boolean
): Promise<ExportExecutionResult> {
  try {
    const mimeType = format === "png" ? "image/png" : "image/jpeg";
    const quality = format === "jpg" ? snapshot.options.jpgQuality : undefined;
    const total = pageIndices.length;

    if (total === 1) {
      const pageIdx = pageIndices[0];
      const page = snapshot.documentLayout.pages[pageIdx];
      if (!page) {
        return { status: "failed", error: "Selected page not found." };
      }

      onProgress?.({
        phase: "rendering-page",
        currentPage: 1,
        totalPages: 1,
        message: "Rendering page...",
      });

      const canvas = await renderPageLayoutToCanvas({
        page,
        layout: snapshot.documentLayout,
        dpi: snapshot.options.dpi,
        assetBlobs: snapshot.assetBlobs,
      });

      try {
        if (isCancelled?.()) return { status: "cancelled" };
        onProgress?.({
          phase: "encoding-page",
          currentPage: 1,
          totalPages: 1,
          message: `Encoding ${format.toUpperCase()} image...`,
        });

        const blob = await canvasToBlob(canvas, mimeType, quality);
        if (isCancelled?.()) return { status: "cancelled" };

        const fileName = buildPaperFilename(
          snapshot.document,
          format,
          `Page_${zeroPadPage(page.pageNumber)}`
        );
        triggerBlobDownload(blob, fileName);

        onProgress?.({
          phase: "completed",
          currentPage: 1,
          totalPages: 1,
          message: `${format.toUpperCase()} download started.`,
        });

        return { status: "completed", fileName, pageCount: 1 };
      } finally {
        releaseCanvasBuffer(canvas);
      }
    }

    // Multi-page sequential ZIP packaging
    const entries: ZipEntry[] = [];
    for (let i = 0; i < total; i++) {
      if (isCancelled?.()) return { status: "cancelled" };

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
          message: `Encoding page ${i + 1} of ${total}...`,
        });

        const blob = await canvasToBlob(canvas, mimeType, quality);
        const bytes = new Uint8Array(await blob.arrayBuffer());
        const entryName = buildPaperFilename(
          snapshot.document,
          format,
          `Page_${zeroPadPage(page.pageNumber)}`
        );
        entries.push({ name: entryName, data: bytes });
      } finally {
        releaseCanvasBuffer(canvas);
      }
    }

    if (isCancelled?.()) return { status: "cancelled" };

    onProgress?.({
      phase: "creating-zip",
      currentPage: total,
      totalPages: total,
      message: "Creating ZIP archive...",
    });

    const zipBlob = createZipArchive(entries);
    const zipFileName = buildPaperFilename(
      snapshot.document,
      "zip",
      format.toUpperCase()
    );
    triggerBlobDownload(zipBlob, zipFileName);

    onProgress?.({
      phase: "completed",
      currentPage: total,
      totalPages: total,
      message: "ZIP download started.",
    });

    return { status: "completed", fileName: zipFileName, pageCount: total };
  } catch (err) {
    return {
      status: "failed",
      error: err instanceof Error ? err.message : "Image export failed.",
    };
  }
}
