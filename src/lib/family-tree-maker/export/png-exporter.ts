/**
 * Free Family Tree Maker — High-Resolution PNG & Multipage ZIP Exporter
 *
 * Supports 150, 300 (default), and 600 DPI with embedded PNG `pHYs` DPI metadata.
 * Single-page documents download directly as PNG; multipage selections bundle
 * sequentially into a single ZIP archive via `createZipArchive`.
 */

import { createZipArchive, type ZipEntry } from "../../utils/zip.ts";
import { releaseCanvasBuffer } from "../../utils/memory.ts";
import type { ComposedDocument } from "../templates/types.ts";
import type { FamilyTreeDocumentSettings } from "../types/document.ts";
import {
  canvasToPngBytesWithDpi,
  renderComposedPageToCanvas,
} from "./page-renderer.ts";
import type { ExportDpi, ExportProgressState } from "./types.ts";

export interface PngExportResult {
  blob: Blob | null;
  fileName: string;
  isZip: boolean;
  cancelled: boolean;
}

export async function generateFamilyTreePngExport(params: {
  document: ComposedDocument;
  settings: FamilyTreeDocumentSettings;
  pageIndices: number[];
  dpi: ExportDpi;
  baseFileName: string;
  onProgress?: (state: ExportProgressState) => void;
  isCancelled?: () => boolean;
}): Promise<PngExportResult> {
  const {
    document: doc,
    settings,
    pageIndices,
    dpi,
    baseFileName,
    onProgress,
    isCancelled,
  } = params;

  const cleanBase = baseFileName.replace(/\.(png|zip)$/i, "") || "Family-Genealogy";
  const total = pageIndices.length;

  if (total === 1) {
    const page = doc.pages[pageIndices[0]];
    if (!page) {
      throw new Error("Selected page not found.");
    }
    onProgress?.({
      phase: "rendering-page",
      currentPage: 1,
      totalPages: 1,
      message: `Rendering PNG at ${dpi} DPI...`,
    });

    const canvas = await renderComposedPageToCanvas(page, settings, dpi);
    try {
      const pngBytes = await canvasToPngBytesWithDpi(canvas, dpi);
      if (isCancelled?.()) {
        return { blob: null, fileName: "", isZip: false, cancelled: true };
      }
      const buffer = pngBytes.slice().buffer;
      return {
        blob: new Blob([buffer], { type: "image/png" }),
        fileName:
          doc.pages.length > 1
            ? `${cleanBase}-Page-${String(page.pageNumber).padStart(2, "0")}.png`
            : `${cleanBase}.png`,
        isZip: false,
        cancelled: false,
      };
    } finally {
      releaseCanvasBuffer(canvas);
    }
  }

  // Multipage sequential rendering into ZIP
  const entries: ZipEntry[] = [];
  for (let i = 0; i < total; i++) {
    if (isCancelled?.()) {
      return { blob: null, fileName: "", isZip: true, cancelled: true };
    }

    const page = doc.pages[pageIndices[i]];
    if (!page) continue;

    onProgress?.({
      phase: "rendering-page",
      currentPage: i + 1,
      totalPages: total,
      message: `Rendering page ${i + 1} of ${total} at ${dpi} DPI...`,
    });

    const canvas = await renderComposedPageToCanvas(page, settings, dpi);
    try {
      const pngBytes = await canvasToPngBytesWithDpi(canvas, dpi);
      entries.push({
        name: `${cleanBase}-Page-${String(page.pageNumber).padStart(2, "0")}.png`,
        data: pngBytes,
      });
    } finally {
      releaseCanvasBuffer(canvas);
    }
  }

  if (isCancelled?.()) {
    return { blob: null, fileName: "", isZip: true, cancelled: true };
  }

  onProgress?.({
    phase: "preparing-zip",
    currentPage: total,
    totalPages: total,
    message: "Preparing PNG ZIP archive...",
  });

  const zipBlob = createZipArchive(entries);
  return {
    blob: zipBlob,
    fileName: `${cleanBase}-PNG.zip`,
    isZip: true,
    cancelled: false,
  };
}
