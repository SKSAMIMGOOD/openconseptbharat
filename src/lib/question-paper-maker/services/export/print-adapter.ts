/**
 * Question Paper Maker — Direct Browser Print Adapter
 *
 * Prints only the authoritative Phase 08 `DocumentLayout` pages inside an
 * isolated print iframe with `@page` physical dimensions and zero app UI.
 */

import type { DocumentLayout } from "../../engines/layout/types.ts";
import { renderPageLayoutToCanvas } from "./page-renderer.ts";
import type { ImmutableExportSnapshot } from "./types.ts";

export const PRINT_INSTRUCTION_TEXT =
  "Select the matching paper size and use Actual Size or 100% scale. Disable browser headers and footers where applicable.";

export async function printFromSnapshot(
  snapshot: ImmutableExportSnapshot
): Promise<{ ok: boolean; error?: string }> {
  if (typeof document === "undefined" || typeof window === "undefined") {
    return { ok: false, error: "Printing is only supported in a browser." };
  }

  const pages = snapshot.documentLayout.pages;
  if (pages.length === 0) {
    return { ok: false, error: "No pages to print." };
  }

  const firstGeo = pages[0].geometry;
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

    // Render each page at 300 DPI for crisp, 1:1 complex-script print output
    const imageUrls: string[] = [];
    for (const page of pages) {
      const canvas = await renderPageLayoutToCanvas({
        page,
        layout: snapshot.documentLayout,
        dpi: 300,
        assetBlobs: snapshot.assetBlobs,
      });
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error("Print page render failed."))),
          "image/png"
        );
      });
      canvas.width = 0;
      canvas.height = 0;
      const url = URL.createObjectURL(blob);
      objectUrls.push(url);
      imageUrls.push(url);
    }

    const pagesHtml = imageUrls
      .map(
        (url, idx) => `
      <div class="qpm-print-page" style="width:${pages[idx].geometry.widthMm}mm;height:${pages[idx].geometry.heightMm}mm;">
        <img src="${url}" alt="Page ${idx + 1}" style="width:100%;height:100%;display:block;" />
      </div>`
      )
      .join("");

    iframeDoc.open();
    iframeDoc.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${snapshot.document.exam.examinationName || "Question Paper"}</title>
  <style>
    @page {
      size: ${firstGeo.widthMm}mm ${firstGeo.heightMm}mm;
      margin: 0;
    }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
    }
    .qpm-print-page {
      page-break-after: always;
      break-after: page;
      overflow: hidden;
    }
    .qpm-print-page:last-child {
      page-break-after: auto;
      break-after: auto;
    }
  </style>
</head>
<body>${pagesHtml}</body>
</html>`);
    iframeDoc.close();

    // Wait for images to decode before triggering print dialog
    await Promise.all(
      Array.from(iframeDoc.images).map(
        (img) =>
          new Promise<void>((res) => {
            if (img.complete) res();
            else {
              img.onload = () => res();
              img.onerror = () => res();
            }
          })
      )
    );

    iframeWin.focus();
    iframeWin.print();

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Print preparation failed.",
    };
  } finally {
    setTimeout(() => {
      objectUrls.forEach((u) => {
        try {
          URL.revokeObjectURL(u);
        } catch {
          // Ignore cleanup errors
        }
      });
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    }, 2000);
  }
}

export type { DocumentLayout };
