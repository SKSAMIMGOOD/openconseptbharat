/**
 * Free Family Tree Maker — Direct Browser Print Adapter
 *
 * Prints only the composed genealogy document inside an isolated hidden iframe
 * with `@page` physical dimensions and zero app chrome, toolbars, or global CSS changes.
 */

import { pointsToMm } from "../../../constants/design-dimensions.ts";
import { releaseCanvasBuffer } from "../../utils/memory.ts";
import type { ComposedDocument } from "../templates/types.ts";
import type { FamilyTreeDocumentSettings } from "../types/document.ts";
import {
  canvasToPngBytesWithDpi,
  renderComposedPageToCanvas,
} from "./page-renderer.ts";

export const FAMILY_TREE_PRINT_NOTE =
  "Note: Browser and printer settings may override requested paper size or margins. Select Actual Size (100%) and disable browser headers/footers.";

export async function printFamilyTreeDocument(
  doc: ComposedDocument,
  settings: FamilyTreeDocumentSettings
): Promise<{ ok: boolean; error?: string }> {
  if (typeof document === "undefined" || typeof window === "undefined") {
    return { ok: false, error: "Direct printing requires a browser." };
  }
  if (doc.pages.length === 0) {
    return { ok: false, error: "No pages available to print." };
  }

  const firstW = pointsToMm(doc.pages[0].widthPt);
  const firstH = pointsToMm(doc.pages[0].heightPt);

  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  iframe.setAttribute("aria-hidden", "true");
  document.body.appendChild(iframe);

  const objectUrls: string[] = [];

  try {
    const iframeDoc = iframe.contentDocument;
    const iframeWin = iframe.contentWindow;
    if (!iframeDoc || !iframeWin) {
      throw new Error("Unable to initialize print frame.");
    }

    const pageEntries: { url: string; wMm: number; hMm: number }[] = [];
    for (const page of doc.pages) {
      const canvas = await renderComposedPageToCanvas(page, settings, 300);
      try {
        const pngBytes = await canvasToPngBytesWithDpi(canvas, 300);
        const blob = new Blob([pngBytes.slice().buffer], { type: "image/png" });
        const url = URL.createObjectURL(blob);
        objectUrls.push(url);
        pageEntries.push({
          url,
          wMm: pointsToMm(page.widthPt),
          hMm: pointsToMm(page.heightPt),
        });
      } finally {
        releaseCanvasBuffer(canvas);
      }
    }

    const pagesHtml = pageEntries
      .map(
        (p, idx) =>
          `<div class="ftm-print-page" style="width:${p.wMm}mm;height:${p.hMm}mm;">
            <img src="${p.url}" alt="Page ${idx + 1}" style="width:100%;height:100%;display:block;" />
          </div>`
      )
      .join("");

    iframeDoc.open();
    iframeDoc.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${settings.documentTitle || "Family Genealogy"}</title>
  <style>
    @page { size: ${firstW}mm ${firstH}mm; margin: 0; }
    html, body { margin: 0; padding: 0; background: #ffffff; }
    .ftm-print-page { page-break-after: always; break-after: page; overflow: hidden; }
    .ftm-print-page:last-child { page-break-after: auto; break-after: auto; }
  </style>
</head>
<body>${pagesHtml}</body>
</html>`);
    iframeDoc.close();

    // Wait for embedded images to decode inside iframe before printing
    await new Promise<void>((resolve) => {
      const imgs = Array.from(iframeDoc.images);
      if (imgs.length === 0) {
        resolve();
        return;
      }
      let loaded = 0;
      const done = () => {
        loaded++;
        if (loaded >= imgs.length) resolve();
      };
      imgs.forEach((img) => {
        if (img.complete) done();
        else {
          img.onload = done;
          img.onerror = done;
        }
      });
    });

    iframeWin.focus();
    iframeWin.print();
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Printing failed.",
    };
  } finally {
    setTimeout(() => {
      objectUrls.forEach((url) => {
        try {
          URL.revokeObjectURL(url);
        } catch {
          // Ignore cleanup errors
        }
      });
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    }, 1500);
  }
}
