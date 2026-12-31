/**
 * Question Paper Maker — Shared High-Resolution Canvas Page Renderer
 *
 * Renders an authoritative `PageLayout` onto an HTMLCanvasElement at exact
 * physical DPI (`round(mm / 25.4 * DPI)`), preserving all Phase 08 geometry,
 * line wrapping, font stacks, and RTL/LTR direction without recomposition.
 */

import { mmToPixels, pointsToMm } from "../../engines/layout/geometry.ts";
import type {
  DocumentLayout,
  LayoutBlock,
  PageLayout,
} from "../../engines/layout/types.ts";

export const MAX_SAFE_RASTER_DIMENSION = 10000;
export const MAX_SAFE_RASTER_PIXELS = 50_000_000;

export function calculateRasterDimensions(
  widthMm: number,
  heightMm: number,
  dpi: number
): { widthPx: number; heightPx: number } {
  return {
    widthPx: mmToPixels(widthMm, dpi),
    heightPx: mmToPixels(heightMm, dpi),
  };
}

export function validateRasterMemoryBudget(
  widthPx: number,
  heightPx: number
): { ok: boolean; error?: string } {
  if (
    widthPx > MAX_SAFE_RASTER_DIMENSION ||
    heightPx > MAX_SAFE_RASTER_DIMENSION ||
    widthPx * heightPx > MAX_SAFE_RASTER_PIXELS
  ) {
    return {
      ok: false,
      error: `Requested resolution (${widthPx} × ${heightPx} px) exceeds safe browser canvas memory limits. Try 300 DPI or 150 DPI.`,
    };
  }
  return { ok: true };
}

function loadBlobImage(blob: Blob): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (typeof window === "undefined" || typeof URL === "undefined") {
      resolve(null);
      return;
    }
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}

export function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: "image/png" | "image/jpeg",
  quality?: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error(`Failed to encode canvas as ${mimeType}.`));
        }
      },
      mimeType,
      quality
    );
  });
}

export async function renderPageLayoutToCanvas(params: {
  page: PageLayout;
  layout: DocumentLayout;
  dpi: number;
  assetBlobs: ReadonlyMap<string, Blob>;
}): Promise<HTMLCanvasElement> {
  if (typeof document === "undefined") {
    throw new Error("Canvas rendering requires a browser environment.");
  }

  const { page, layout, dpi, assetBlobs } = params;
  const { geometry } = page;
  const { widthPx, heightPx } = calculateRasterDimensions(
    geometry.widthMm,
    geometry.heightMm,
    dpi
  );

  const budget = validateRasterMemoryBudget(widthPx, heightPx);
  if (!budget.ok) {
    throw new Error(budget.error);
  }

  const canvas = document.createElement("canvas");
  canvas.width = widthPx;
  canvas.height = heightPx;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Unable to acquire 2D canvas context.");
  }

  const pxPerMm = widthPx / geometry.widthMm;
  const ptToPx = (pt: number) => pointsToMm(pt) * pxPerMm;
  const isRtl = layout.direction === "rtl";

  // White paper background
  ctx.fillStyle = layout.backgroundColor || "#FFFFFF";
  ctx.fillRect(0, 0, widthPx, heightPx);

  const borderInsetMm = Math.max(
    4,
    Math.min(
      geometry.marginsMm.leftMm,
      geometry.marginsMm.rightMm,
      geometry.marginsMm.topMm,
      geometry.marginsMm.bottomMm
    ) - 7
  );

  if (layout.showWorksheetBorder) {
    ctx.strokeStyle = "#404040";
    ctx.lineWidth = Math.max(1, 0.45 * pxPerMm);
    const pad = borderInsetMm * pxPerMm;
    ctx.strokeRect(pad, pad, widthPx - pad * 2, heightPx - pad * 2);
  }

  ctx.fillStyle = layout.textColor || "#000000";
  ctx.textBaseline = "top";
  ctx.direction = isRtl ? "rtl" : "ltr";

  // Compact repeated header on pages 2+
  if (page.header?.compactHeaderText) {
    ctx.font = `normal ${ptToPx(8.5)}px ${layout.fontFallbackStack}`;
    ctx.fillStyle = "#525252";
    const hdrY = Math.max(4, geometry.marginsMm.topMm - 5) * pxPerMm;
    const hdrX = isRtl
      ? (geometry.widthMm - geometry.marginsMm.rightMm) * pxPerMm
      : geometry.marginsMm.leftMm * pxPerMm;
    ctx.textAlign = isRtl ? "right" : "left";
    ctx.fillText(page.header.compactHeaderText, hdrX, hdrY);
    ctx.fillStyle = layout.textColor || "#000000";
  }

  for (const block of page.blocks) {
    await drawLayoutBlock({
      ctx,
      block,
      layout,
      pxPerMm,
      ptToPx,
      isRtl,
      assetBlobs,
    });
  }

  // Footer & Page Numbering
  if (page.footer) {
    ctx.font = `normal ${ptToPx(8.5)}px ${layout.fontFallbackStack}`;
    ctx.fillStyle = "#525252";
    const footerBottomMm = layout.showWorksheetBorder
      ? borderInsetMm + 2.5
      : Math.max(4, geometry.marginsMm.bottomMm - 6);
    const footerY =
      (geometry.heightMm - footerBottomMm) * pxPerMm - ptToPx(8.5);
    const leftX = geometry.marginsMm.leftMm * pxPerMm;
    const rightX = (geometry.widthMm - geometry.marginsMm.rightMm) * pxPerMm;
    const centerX = (leftX + rightX) / 2;

    if (page.footer.footerText) {
      ctx.textAlign = "left";
      ctx.fillText(page.footer.footerText, leftX, footerY);
    }

    if (page.footer.pageNumberText && page.footer.pageNumberPosition) {
      if (page.footer.pageNumberPosition === "bottom-left") {
        ctx.textAlign = "left";
        ctx.fillText(page.footer.pageNumberText, leftX, footerY);
      } else if (page.footer.pageNumberPosition === "bottom-right") {
        ctx.textAlign = "right";
        ctx.fillText(page.footer.pageNumberText, rightX, footerY);
      } else {
        ctx.textAlign = "center";
        ctx.fillText(page.footer.pageNumberText, centerX, footerY);
      }
    }
  }

  return canvas;
}

async function drawLayoutBlock(params: {
  ctx: CanvasRenderingContext2D;
  block: LayoutBlock;
  layout: DocumentLayout;
  pxPerMm: number;
  ptToPx: (pt: number) => number;
  isRtl: boolean;
  assetBlobs: ReadonlyMap<string, Blob>;
}): Promise<void> {
  const { ctx, block, layout, pxPerMm, ptToPx, isRtl, assetBlobs } = params;
  const x = block.xMm * pxPerMm;
  const y = block.yMm * pxPerMm;
  const w = block.widthMm * pxPerMm;

  ctx.fillStyle = layout.textColor || "#000000";

  if (block.kind === "exam-header") {
    const style = block.headerStyle ?? "classic-centered";
    const isLeftAligned = style === "modern-clean" || style === "compact-inline";
    const isTopLogo = block.logoPlacement === "top-center";
    const textLeftOffset = style === "modern-clean" ? 3.5 * pxPerMm : 0;

    if (style === "coaching-banner") {
      ctx.fillStyle = "#F5F5F5";
      ctx.fillRect(x, y, w, block.heightMm * pxPerMm);
      ctx.fillStyle = layout.textColor || "#000000";
    }
    if (style === "modern-clean") {
      ctx.fillStyle = "#171717";
      ctx.fillRect(x, y, Math.max(2, 1.2 * pxPerMm), block.heightMm * pxPerMm);
      ctx.fillStyle = layout.textColor || "#000000";
    }

    let curY = y + (style === "coaching-banner" ? 1.5 * pxPerMm : 0);
    if (block.logoAssetId) {
      const logoBlob = assetBlobs.get(block.logoAssetId);
      if (logoBlob) {
        const img = await loadBlobImage(logoBlob);
        if (img) {
          if (isTopLogo) {
            const maxH = 13.5 * pxPerMm;
            const maxW = 28 * pxPerMm;
            const natW = img.naturalWidth || maxH;
            const natH = img.naturalHeight || maxH;
            const scale = Math.min(maxW / natW, maxH / natH);
            const drawW = natW * scale;
            const drawH = natH * scale;
            ctx.drawImage(img, x + (w - drawW) / 2, curY, drawW, drawH);
            curY += 15 * pxPerMm;
          } else {
            const logoSize = 11 * pxPerMm;
            ctx.drawImage(img, x + textLeftOffset, curY, logoSize, logoSize);
          }
        }
      }
    }

    const alignX = isLeftAligned
      ? x +
        textLeftOffset +
        (!isTopLogo && block.logoAssetId ? 14 * pxPerMm : 0)
      : x + w / 2;
    const centerX = x + w / 2;
    ctx.textAlign = isLeftAligned ? "left" : "center";

    if (block.setLabel) {
      ctx.font = `bold ${ptToPx(8.5)}px ${layout.fontFallbackStack}`;
      ctx.textAlign = "right";
      ctx.fillText(block.setLabel.toUpperCase(), x + w - 1 * pxPerMm, y + 1 * pxPerMm);
      ctx.textAlign = isLeftAligned ? "left" : "center";
    }

    ctx.font = `bold ${ptToPx(block.institutionFontSizePt)}px ${layout.fontFallbackStack}`;
    const instTitle =
      style === "university-formal"
        ? block.institutionName.toUpperCase()
        : block.institutionName;
    ctx.fillText(instTitle, alignX, curY);
    curY += ptToPx(block.institutionFontSizePt) * 1.25;

    if (block.secondaryInstitutionName) {
      ctx.font = `600 ${ptToPx(block.institutionFontSizePt * 0.85)}px ${layout.fontFallbackStack}`;
      ctx.fillStyle = "#262626";
      ctx.fillText(block.secondaryInstitutionName, alignX, curY);
      curY += ptToPx(block.institutionFontSizePt * 0.85) * 1.25;
      ctx.fillStyle = layout.textColor || "#000000";
    }

    if (block.departmentLine) {
      ctx.font = `bold ${ptToPx(10)}px ${layout.fontFallbackStack}`;
      ctx.fillText(block.departmentLine, alignX, curY);
      curY += 5 * pxPerMm;
    }

    if (block.institutionAddress) {
      ctx.font = `normal ${ptToPx(9.5)}px ${layout.fontFallbackStack}`;
      ctx.fillStyle = "#404040";
      ctx.fillText(block.institutionAddress, alignX, curY);
      curY += (style === "compact-inline" ? 4 : 5) * pxPerMm;
      ctx.fillStyle = layout.textColor || "#000000";
    }

    const examTitleLines =
      block.examTitleLines && block.examTitleLines.length > 0
        ? block.examTitleLines
        : block.examTitle
        ? [block.examTitle]
        : [];
    if (examTitleLines.length > 0) {
      ctx.font = `bold ${ptToPx(block.examFontSizePt)}px ${layout.fontFallbackStack}`;
      const examLinePx = ptToPx(block.examFontSizePt) * 1.25;
      for (const eLine of examTitleLines) {
        ctx.fillText(eLine, alignX, curY);
        curY += examLinePx;
      }
      curY += 1.5 * pxPerMm;
    }

    if (block.secondaryExamTitleLines && block.secondaryExamTitleLines.length > 0) {
      const secExamPt = block.examFontSizePt * 0.92;
      ctx.font = `600 ${ptToPx(secExamPt)}px ${layout.fontFallbackStack}`;
      const secExamLinePx = ptToPx(secExamPt) * 1.25;
      for (const seLine of block.secondaryExamTitleLines) {
        ctx.fillText(seLine, alignX, curY);
        curY += secExamLinePx;
      }
      curY += 1 * pxPerMm;
    }

    const subLines =
      block.academicSublineLines && block.academicSublineLines.length > 0
        ? block.academicSublineLines
        : block.academicSubline
        ? [block.academicSubline]
        : [];
    if (subLines.length > 0) {
      ctx.font = `normal ${ptToPx(9.5)}px ${layout.fontFallbackStack}`;
      const subLinePx = ptToPx(9.5) * 1.3;
      for (const sLine of subLines) {
        ctx.fillText(sLine, alignX, curY);
        curY += subLinePx;
      }
      curY += 1 * pxPerMm;
    }

    if (block.secondarySubjectLine) {
      ctx.font = `normal ${ptToPx(9.5)}px ${layout.fontFallbackStack}`;
      ctx.fillStyle = "#404040";
      ctx.fillText(block.secondarySubjectLine, alignX, curY);
      curY += ptToPx(9.5) * 1.3;
      ctx.fillStyle = layout.textColor || "#000000";
    }

    if (block.metadataRows && block.metadataRows.length > 0) {
      ctx.font = `bold ${ptToPx(9.5)}px ${layout.fontFallbackStack}`;
      for (const row of block.metadataRows) {
        for (const item of row.items) {
          ctx.textAlign = item.textAlign;
          const itemX = x + item.xOffsetMm * pxPerMm;
          if (item.wrappedLines && item.wrappedLines.length > 0) {
            let lineY = curY;
            for (const line of item.wrappedLines) {
              ctx.fillText(line, itemX, lineY);
              lineY += 4.6 * pxPerMm;
            }
          } else {
            ctx.fillText(`${item.label}: ${item.value}`, itemX, curY);
          }
        }
        curY += row.heightMm * pxPerMm;
      }
    } else if (block.metadataItems.length > 0) {
      ctx.font = `bold ${ptToPx(9.5)}px ${layout.fontFallbackStack}`;
      const count = block.metadataItems.length;
      block.metadataItems.forEach((item, idx) => {
        const text = `${item.label}: ${item.value}`;
        if (count === 1) {
          ctx.textAlign = "center";
          ctx.fillText(text, centerX, curY);
        } else if (idx === 0) {
          ctx.textAlign = isRtl ? "right" : "left";
          ctx.fillText(text, isRtl ? x + w : x, curY);
        } else if (idx === count - 1) {
          ctx.textAlign = isRtl ? "left" : "right";
          ctx.fillText(text, isRtl ? x : x + w, curY);
        } else {
          const frac = idx / (count - 1);
          ctx.textAlign = "center";
          ctx.fillText(text, x + w * frac, curY);
        }
      });
    }

    if (block.showBorder) {
      ctx.strokeStyle = "#171717";
      ctx.lineWidth = Math.max(1, 0.35 * pxPerMm);
      ctx.beginPath();
      ctx.moveTo(x, y + block.heightMm * pxPerMm);
      ctx.lineTo(x + w, y + block.heightMm * pxPerMm);
      ctx.stroke();
    }
    return;
  }

  if (block.kind === "student-fields") {
    ctx.font = `normal ${ptToPx(9.5)}px ${layout.fontFallbackStack}`;
    ctx.textAlign = isRtl ? "right" : "left";
    const colW = w / 2;
    let row = 0;
    let col = 0;
    block.fields.forEach((f) => {
      if (f.widthRatio === "full" && col === 1) {
        row += 1;
        col = 0;
      }
      const fx = isRtl ? x + w - col * colW : x + col * colW;
      const fy = y + row * 6.5 * pxPerMm;
      ctx.fillText(`${f.label}: ______________________`, fx, fy);
      if (f.widthRatio === "full") {
        row += 1;
        col = 0;
      } else {
        col += 1;
        if (col >= 2) {
          col = 0;
          row += 1;
        }
      }
    });
    return;
  }

  if (block.kind === "instructions") {
    ctx.font = `bold ${ptToPx(block.fontSizePt)}px ${layout.fontFallbackStack}`;
    ctx.textAlign = isRtl ? "right" : "left";
    const textX = isRtl ? x + w : x;
    ctx.fillText(`${block.heading}:`, textX, y);
    ctx.font = `normal ${ptToPx(block.fontSizePt)}px ${layout.fontFallbackStack}`;
    block.lines.forEach((line, idx) => {
      ctx.fillText(
        line,
        textX,
        y + (5.5 + idx * block.lineHeightMm) * pxPerMm
      );
    });
    if (block.secondaryLines && block.secondaryLines.length > 0) {
      const secStartY =
        y + (5.5 + block.lines.length * block.lineHeightMm + 1.5) * pxPerMm;
      const secFontPt = layout.secondaryFontSizePt ?? block.fontSizePt * 0.95;
      const secLineMm = layout.secondaryLineHeightMm ?? block.lineHeightMm;
      let curInstY = secStartY;
      if (block.secondaryHeading) {
        ctx.font = `bold ${ptToPx(secFontPt)}px ${layout.fontFallbackStack}`;
        ctx.fillText(`${block.secondaryHeading}:`, textX, curInstY);
        curInstY += 4.5 * pxPerMm;
      }
      ctx.font = `normal ${ptToPx(secFontPt)}px ${layout.fontFallbackStack}`;
      block.secondaryLines.forEach((line, idx) => {
        ctx.fillText(line, textX, curInstY + idx * secLineMm * pxPerMm);
      });
    }
    return;
  }

  if (block.kind === "section-header") {
    const headingLines =
      block.headingLines && block.headingLines.length > 0
        ? block.headingLines
        : [`${block.heading} ${block.attemptLabel}`.trim()];
    const headingLinePx =
      (block.headingLineHeightMm
        ? block.headingLineHeightMm * pxPerMm
        : ptToPx(block.fontSizePt) * 1.25);
    const instFontPt = block.instructionFontSizePt ?? block.fontSizePt - 1;

    ctx.font = `bold ${ptToPx(block.fontSizePt)}px ${layout.fontFallbackStack}`;
    ctx.textAlign = isRtl ? "right" : "left";
    headingLines.forEach((hLine, hIdx) => {
      ctx.fillText(hLine, isRtl ? x + w : x, y + hIdx * headingLinePx);
    });

    ctx.textAlign = isRtl ? "left" : "right";
    ctx.fillText(`[${block.marksExpression}]`, isRtl ? x : x + w, y);

    const lineY = y + headingLines.length * headingLinePx + 0.5 * pxPerMm;
    ctx.strokeStyle = "#737373";
    ctx.lineWidth = Math.max(0.75, 0.25 * pxPerMm);
    ctx.beginPath();
    ctx.moveTo(x, lineY);
    ctx.lineTo(x + w, lineY);
    ctx.stroke();

    if (block.instructionLines.length > 0) {
      ctx.font = `italic ${ptToPx(instFontPt)}px ${layout.fontFallbackStack}`;
      ctx.textAlign = isRtl ? "right" : "left";
      ctx.fillStyle = "#404040";
      block.instructionLines.forEach((line, idx) => {
        ctx.fillText(
          line,
          isRtl ? x + w : x,
          lineY + (1.2 + idx * block.lineHeightMm) * pxPerMm
        );
      });
    }
    return;
  }

  if (block.kind === "question") {
    const fontPx = ptToPx(block.fontSizePt);
    const linePx = block.lineHeightMm * pxPerMm;
    const numColPx = block.numberColumnWidthMm * pxPerMm;

    if (block.numberLabel) {
      ctx.font = `bold ${fontPx}px ${layout.fontFallbackStack}`;
      ctx.textAlign = isRtl ? "right" : "left";
      ctx.fillText(block.numberLabel, isRtl ? x + w : x, y);
    }

    if (block.marksLabel) {
      ctx.font = `bold ${fontPx}px ${layout.fontFallbackStack}`;
      ctx.textAlign = isRtl ? "left" : "right";
      ctx.fillText(block.marksLabel, isRtl ? x : x + w, y);
    }

    ctx.font = `normal ${fontPx}px ${layout.fontFallbackStack}`;
    ctx.textAlign = isRtl ? "right" : "left";
    const textX = isRtl ? x + w - numColPx : x + numColPx;
    const secFontPx = ptToPx(block.secondaryFontSizePt ?? block.fontSizePt * 0.95);
    const secLinePx =
      (block.secondaryLineHeightMm ?? block.lineHeightMm) * pxPerMm;
    const secSpacingPx = (block.secondarySpacingMm ?? 1) * pxPerMm;

    let extraY = y;
    if (
      block.bilingualDisplayOrder === "secondary-first" &&
      block.secondaryPromptLines &&
      block.secondaryPromptLines.length > 0
    ) {
      ctx.font = `normal ${secFontPx}px ${layout.fontFallbackStack}`;
      ctx.fillStyle = "#262626";
      block.secondaryPromptLines.forEach((line) => {
        ctx.fillText(line, textX, extraY);
        extraY += secLinePx;
      });
      extraY += secSpacingPx;
      ctx.fillStyle = layout.textColor || "#000000";
      ctx.font = `normal ${fontPx}px ${layout.fontFallbackStack}`;
      block.promptLines.forEach((line) => {
        ctx.fillText(line, textX, extraY);
        extraY += linePx;
      });
    } else {
      block.promptLines.forEach((line) => {
        ctx.fillText(line, textX, extraY);
        extraY += linePx;
      });
      if (block.secondaryPromptLines && block.secondaryPromptLines.length > 0) {
        extraY += secSpacingPx;
        ctx.font = `normal ${secFontPx}px ${layout.fontFallbackStack}`;
        ctx.fillStyle = "#262626";
        block.secondaryPromptLines.forEach((line) => {
          ctx.fillText(line, textX, extraY);
          extraY += secLinePx;
        });
        ctx.fillStyle = layout.textColor || "#000000";
        ctx.font = `normal ${fontPx}px ${layout.fontFallbackStack}`;
      }
    }

    if (block.mathItems && block.mathItems.length > 0) {
      for (const m of block.mathItems) {
        const mathImg = await loadSvgDataUrlImage(m.svgDataUrl);
        if (mathImg) {
          const mw = m.widthMm * pxPerMm;
          const mh = m.heightMm * pxPerMm;
          const mx =
            m.displayMode === "block"
              ? isRtl
                ? x + w - numColPx - mw
                : x + numColPx + Math.max(0, (w - numColPx - mw) / 2)
              : isRtl
              ? x + w - numColPx - mw
              : textX;
          ctx.drawImage(mathImg, mx, extraY, mw, mh);
          extraY += (m.heightMm + 1.5) * pxPerMm;
        }
      }
    }

    if (block.assertionLines && block.assertionLines.length > 0) {
      ctx.font = `normal ${fontPx}px ${layout.fontFallbackStack}`;
      for (const line of block.assertionLines) {
        ctx.fillText(line, textX, extraY);
        extraY += linePx;
      }
      extraY += 1 * pxPerMm;
    }

    if (block.reasonLines && block.reasonLines.length > 0) {
      ctx.font = `normal ${fontPx}px ${layout.fontFallbackStack}`;
      for (const line of block.reasonLines) {
        ctx.fillText(line, textX, extraY);
        extraY += linePx;
      }
      extraY += 1 * pxPerMm;
    }

    if (block.givenValuesLines && block.givenValuesLines.length > 0) {
      ctx.fillStyle = "#404040";
      ctx.font = `italic ${fontPx * 0.92}px ${layout.fontFallbackStack}`;
      for (const line of block.givenValuesLines) {
        ctx.fillText(line, textX, extraY);
        extraY += linePx;
      }
      ctx.fillStyle = layout.textColor || "#000000";
      ctx.font = `normal ${fontPx}px ${layout.fontFallbackStack}`;
      extraY += 1 * pxPerMm;
    }

    if (block.arrangeItems && block.arrangeItems.length > 0) {
      ctx.font = `normal ${fontPx}px ${layout.fontFallbackStack}`;
      for (const item of block.arrangeItems) {
        ctx.fillText(
          `${item.label} ${item.lines.join(" ")}`,
          isRtl ? textX - 4 * pxPerMm : textX + 4 * pxPerMm,
          extraY
        );
        extraY += item.lines.length * linePx + 0.8 * pxPerMm;
      }
    }

    if (block.subQuestions && block.subQuestions.length > 0) {
      for (const sq of block.subQuestions) {
        const sqX = isRtl ? textX - 3 * pxPerMm : textX + 3 * pxPerMm;
        ctx.font = `bold ${fontPx}px ${layout.fontFallbackStack}`;
        ctx.textAlign = isRtl ? "right" : "left";
        ctx.fillText(sq.label, sqX, extraY);
        if (sq.marksLabel) {
          ctx.textAlign = isRtl ? "left" : "right";
          ctx.fillText(sq.marksLabel, isRtl ? x : x + w, extraY);
        }
        ctx.font = `normal ${fontPx}px ${layout.fontFallbackStack}`;
        ctx.textAlign = isRtl ? "right" : "left";
        const sqTextX = isRtl ? sqX - 8 * pxPerMm : sqX + 8 * pxPerMm;
        sq.promptLines.forEach((l, lIdx) => {
          ctx.fillText(l, sqTextX, extraY + lIdx * linePx);
        });
        let sqCurY = extraY + sq.promptLines.length * linePx;
        if (sq.mathItems) {
          for (const m of sq.mathItems) {
            const mImg = await loadSvgDataUrlImage(m.svgDataUrl);
            if (mImg) {
              ctx.drawImage(mImg, sqTextX, sqCurY, m.widthMm * pxPerMm, m.heightMm * pxPerMm);
              sqCurY += (m.heightMm + 1) * pxPerMm;
            }
          }
        }
        if (sq.mcqOptions && sq.mcqOptions.length > 0) {
          sq.mcqOptions.forEach((opt) => {
            const ox = isRtl
              ? sqTextX - opt.xOffsetMm * pxPerMm
              : sqTextX + opt.xOffsetMm * pxPerMm;
            const oy = sqCurY + opt.yOffsetMm * pxPerMm;
            opt.lines.forEach((l, lIdx) => {
              ctx.fillText(l, ox, oy + lIdx * linePx);
            });
          });
        }
        extraY += sq.heightMm * pxPerMm;
      }
    }

    const optBaseY = extraY;
    if (block.mcqOptions && block.mcqOptions.length > 0) {
      block.mcqOptions.forEach((opt) => {
        const ox = isRtl
          ? x + w - numColPx - opt.xOffsetMm * pxPerMm
          : x + numColPx + opt.xOffsetMm * pxPerMm;
        const oy = optBaseY + opt.yOffsetMm * pxPerMm;
        ctx.font = `normal ${fontPx}px ${layout.fontFallbackStack}`;
        ctx.fillStyle = layout.textColor || "#000000";
        opt.lines.forEach((l, lIdx) => {
          ctx.fillText(l, ox, oy + lIdx * linePx);
        });
        if (opt.secondaryLines && opt.secondaryLines.length > 0) {
          const secOptY = oy + opt.lines.length * linePx + 0.3 * pxPerMm;
          ctx.font = `normal ${secFontPx}px ${layout.fontFallbackStack}`;
          ctx.fillStyle = "#404040";
          opt.secondaryLines.forEach((sl, sIdx) => {
            ctx.fillText(sl, ox, secOptY + sIdx * secLinePx);
          });
          ctx.fillStyle = layout.textColor || "#000000";
        }
      });
    }

    if (block.trueFalseLabel) {
      ctx.fillStyle = "#404040";
      ctx.fillText(block.trueFalseLabel, textX, optBaseY);
    }
    return;
  }

  if (block.kind === "image-block") {
    const blob = assetBlobs.get(block.assetId);
    const imgW = block.imageWidthMm * pxPerMm;
    const imgH = block.imageHeightMm * pxPerMm;
    const imgX =
      block.alignment === "left"
        ? x
        : block.alignment === "right"
        ? x + w - imgW
        : x + (w - imgW) / 2;
    if (blob) {
      const img = await loadBlobImage(blob);
      if (img) {
        ctx.save();
        if (block.grayscale) {
          ctx.filter = "grayscale(100%)";
        }
        ctx.drawImage(img, imgX, y, imgW, imgH);
        ctx.restore();
      }
    }
    if (block.showBorder) {
      ctx.strokeStyle = "#737373";
      ctx.lineWidth = Math.max(1, 0.25 * pxPerMm);
      ctx.strokeRect(imgX, y, imgW, imgH);
    }
    let belowY = y + imgH + 1 * pxPerMm;
    if (block.labels && block.labels.length > 0) {
      ctx.font = `normal ${ptToPx(8.5)}px ${layout.fontFallbackStack}`;
      ctx.textAlign = "center";
      ctx.fillStyle = "#404040";
      ctx.fillText(block.labels.join("  •  "), x + w / 2, belowY);
      belowY += 4 * pxPerMm;
    }
    if (block.caption) {
      ctx.font = `italic ${ptToPx(8.5)}px ${layout.fontFallbackStack}`;
      ctx.textAlign = "center";
      ctx.fillStyle = "#404040";
      ctx.fillText(block.caption, x + w / 2, belowY);
    }
    ctx.fillStyle = layout.textColor || "#000000";
    return;
  }

  if (block.kind === "passage-block") {
    const fontPx = ptToPx(block.fontSizePt);
    const linePx = block.lineHeightMm * pxPerMm;
    ctx.fillStyle = "#FAFAFA";
    ctx.fillRect(x, y, w, block.heightMm * pxPerMm);
    ctx.strokeStyle = "#D4D4D4";
    ctx.lineWidth = Math.max(1, 0.25 * pxPerMm);
    ctx.strokeRect(x, y, w, block.heightMm * pxPerMm);

    ctx.fillStyle = layout.textColor || "#000000";
    ctx.textAlign = isRtl ? "right" : "left";
    const padX = 3 * pxPerMm;
    const textX = isRtl ? x + w - padX : x + padX;
    let curY = y + 2 * pxPerMm;

    if (block.title) {
      ctx.font = `bold ${fontPx}px ${layout.fontFallbackStack}`;
      ctx.fillText(block.title, textX, curY);
      curY += linePx + 1.5 * pxPerMm;
    } else if (block.isContinuation) {
      ctx.font = `italic ${fontPx * 0.9}px ${layout.fontFallbackStack}`;
      ctx.fillStyle = "#525252";
      ctx.fillText("(Continued...)", textX, curY);
      curY += linePx + 1 * pxPerMm;
      ctx.fillStyle = layout.textColor || "#000000";
    }

    ctx.font = `normal ${fontPx}px ${layout.fontFallbackStack}`;
    for (const line of block.lines) {
      ctx.fillText(line, textX, curY);
      curY += linePx;
    }
    if (block.sourceAttribution) {
      ctx.font = `italic ${fontPx * 0.85}px ${layout.fontFallbackStack}`;
      ctx.fillStyle = "#525252";
      ctx.textAlign = isRtl ? "left" : "right";
      ctx.fillText(`— ${block.sourceAttribution}`, isRtl ? x + padX : x + w - padX, curY);
      ctx.fillStyle = layout.textColor || "#000000";
    }
    return;
  }

  if (block.kind === "table-block") {
    const fontPx = ptToPx(block.fontSizePt * 0.92);
    const rowH = (block.lineHeightMm + 2) * pxPerMm;
    const colCount = Math.max(1, block.headers.length);
    const cellW = w / colCount;
    ctx.strokeStyle = "#A3A3A3";
    ctx.lineWidth = Math.max(0.75, 0.2 * pxPerMm);

    let curY = y;
    // Header row
    ctx.fillStyle = "#F5F5F5";
    ctx.fillRect(x, curY, w, rowH);
    ctx.strokeRect(x, curY, w, rowH);
    ctx.fillStyle = layout.textColor || "#000000";
    ctx.font = `bold ${fontPx}px ${layout.fontFallbackStack}`;
    ctx.textAlign = "left";
    block.headers.forEach((h, cIdx) => {
      if (cIdx > 0) {
        ctx.beginPath();
        ctx.moveTo(x + cIdx * cellW, curY);
        ctx.lineTo(x + cIdx * cellW, curY + rowH);
        ctx.stroke();
      }
      ctx.fillText(h, x + cIdx * cellW + 2 * pxPerMm, curY + 1.5 * pxPerMm);
    });
    curY += rowH;

    ctx.font = `normal ${fontPx}px ${layout.fontFallbackStack}`;
    for (const r of block.rows) {
      ctx.strokeRect(x, curY, w, rowH);
      for (let cIdx = 0; cIdx < colCount; cIdx++) {
        if (cIdx > 0) {
          ctx.beginPath();
          ctx.moveTo(x + cIdx * cellW, curY);
          ctx.lineTo(x + cIdx * cellW, curY + rowH);
          ctx.stroke();
        }
        ctx.fillText(r[cIdx] ?? "", x + cIdx * cellW + 2 * pxPerMm, curY + 1.5 * pxPerMm);
      }
      curY += rowH;
    }
    return;
  }

  if (block.kind === "or-separator") {
    const fontPx = ptToPx(block.fontSizePt * 0.9);
    ctx.font = `bold ${fontPx}px ${layout.fontFallbackStack}`;
    ctx.textAlign = "center";
    ctx.fillStyle = "#404040";
    ctx.fillText(`— ${block.label} —`, x + w / 2, y + 0.5 * pxPerMm);
    ctx.fillStyle = layout.textColor || "#000000";
    return;
  }

  if (block.kind === "match-table") {
    const fontPx = ptToPx(block.fontSizePt);
    const linePx = block.lineHeightMm * pxPerMm;
    const halfW = w / 2;

    ctx.font = `bold ${fontPx}px ${layout.fontFallbackStack}`;
    ctx.textAlign = isRtl ? "right" : "left";
    ctx.fillText(block.leftHeading, isRtl ? x + w : x, y);
    ctx.fillText(
      block.rightHeading,
      isRtl ? x + w - halfW : x + halfW,
      y
    );

    const ruleY = y + linePx;
    ctx.strokeStyle = "#737373";
    ctx.lineWidth = Math.max(0.75, 0.25 * pxPerMm);
    ctx.beginPath();
    ctx.moveTo(x, ruleY);
    ctx.lineTo(x + w, ruleY);
    ctx.stroke();

    ctx.font = `normal ${fontPx}px ${layout.fontFallbackStack}`;
    let curY = ruleY + 1.2 * pxPerMm;
    block.rows.forEach((r) => {
      ctx.fillText(
        `${r.leftLabel} ${r.leftLines.join(" ")}`,
        isRtl ? x + w : x,
        curY
      );
      ctx.fillText(
        `${r.rightLabel} ${r.rightLines.join(" ")}`,
        isRtl ? x + w - halfW : x + halfW,
        curY
      );
      curY += r.rowHeightMm * pxPerMm;
    });
    return;
  }

  if (block.kind === "answer-space" && block.style !== "blank") {
    ctx.strokeStyle = "#A3A3A3";
    ctx.lineWidth = Math.max(0.75, 0.2 * pxPerMm);
    for (let i = 1; i <= block.lineCount; i++) {
      const ly = y + i * block.lineSpacingMm * pxPerMm;
      ctx.beginPath();
      ctx.setLineDash([2 * pxPerMm, 1.5 * pxPerMm]);
      ctx.moveTo(x, ly);
      ctx.lineTo(x + w, ly);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    return;
  }

  if (block.kind === "manual-text") {
    const fontPx = ptToPx(block.fontSizePt);
    const linePx = block.lineHeightMm * pxPerMm;
    const styleStr = `${block.italic ? "italic " : ""}${
      block.bold ? "bold " : "normal "
    }`;
    ctx.font = `${styleStr}${fontPx}px ${block.fontFamily || layout.fontFallbackStack}`;
    ctx.fillStyle = block.color || layout.textColor || "#000000";
    ctx.textAlign =
      block.align === "center"
        ? "center"
        : block.align === "right"
        ? "right"
        : "left";
    const textX =
      block.align === "center"
        ? x + w / 2
        : block.align === "right"
        ? x + w - 1 * pxPerMm
        : x + 1 * pxPerMm;

    block.lines.forEach((line, idx) => {
      const ly = y + 1 * pxPerMm + idx * linePx;
      ctx.fillText(line, textX, ly);
      if (block.underline && line.trim()) {
        const tw = ctx.measureText(line).width;
        const ux =
          block.align === "center"
            ? textX - tw / 2
            : block.align === "right"
            ? textX - tw
            : textX;
        ctx.strokeStyle = block.color || layout.textColor || "#000000";
        ctx.lineWidth = Math.max(0.75, 0.2 * pxPerMm);
        ctx.beginPath();
        ctx.moveTo(ux, ly + fontPx * 1.05);
        ctx.lineTo(ux + tw, ly + fontPx * 1.05);
        ctx.stroke();
      }
    });
    ctx.fillStyle = layout.textColor || "#000000";
    return;
  }

  if (block.kind === "manual-answer-line") {
    ctx.strokeStyle = "#404040";
    ctx.lineWidth = Math.max(0.75, block.strokeWidthMm * pxPerMm);
    if (block.lineStyle === "blank-box") {
      ctx.strokeRect(x, y, w, block.heightMm * pxPerMm);
      return;
    }
    if (block.lineStyle === "dotted") {
      ctx.setLineDash([0.8 * pxPerMm, 1.4 * pxPerMm]);
    } else if (block.lineStyle === "dashed") {
      ctx.setLineDash([3 * pxPerMm, 1.8 * pxPerMm]);
    } else {
      ctx.setLineDash([]);
    }
    for (let i = 0; i < block.lineCount; i++) {
      const ly = y + (i + 1) * block.lineSpacingMm * pxPerMm;
      if (ly > y + block.heightMm * pxPerMm + 0.5) break;
      ctx.beginPath();
      ctx.moveTo(x, ly);
      ctx.lineTo(x + w, ly);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    return;
  }

  if (block.kind === "end-of-paper") {
    ctx.font = `bold ${ptToPx(9.5)}px ${layout.fontFallbackStack}`;
    ctx.textAlign = "center";
    ctx.fillStyle = "#404040";
    ctx.fillText(block.text, x + w / 2, y);
  }
}

function loadSvgDataUrlImage(dataUrl: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}
