/**
 * Raw Image to Clean PDF — A4 Page Fitting & Multi-Page PDF Compiler
 * Phase 4: A4 Page Fitting & Multi-Page PDF Compiler
 *
 * 100% Client-Side vector-calibrated PDF generation powered by pdf-lib:
 * - A4 default paper size (595.28 × 841.89 pt portrait, 841.89 × 595.28 pt landscape)
 * - Proportional aspect-ratio fitting with zero distortion or stretching
 * - Automatic centering and long-document fitting
 * - Sequential memory-conscious processing (releasing canvas buffers after each page)
 * - Full fidelity preservation: perspective crop, brightness/contrast, color filter,
 *   per-page opt-out, pixel-retouching eraser, highlighter, and watermarks
 */

import { PDFDocument } from "pdf-lib";
import type {
  RawDocumentPage,
  RawImagePdfExportOptions,
  RawImagePdfExportResult,
  RawImageCompressedPdfExportOptions,
  RawImageCompressedPdfExportResult,
  A4PageFitGeometry,
  PdfPageLayoutSettings,
  DocumentEnhancementSettings,
  ColorFilterSettings,
  ImageAnnotationElement,
} from "../../types/raw-image-to-pdf.ts";
import {
  A4_WIDTH_PT,
  A4_HEIGHT_PT,
  DEFAULT_A4_MARGIN_PT,
  PDF_PAPER_SIZES,
  DEFAULT_PDF_PAGE_LAYOUT_SETTINGS,
  DEFAULT_ENHANCEMENT_SETTINGS,
  NEUTRAL_ENHANCEMENT_SETTINGS,
  DEFAULT_COLOR_FILTER_SETTINGS,
  DEFAULT_PDF_COMPRESSION_PRESET,
  PDF_COMPRESSION_PRESETS,
  resolveEffectivePageWatermark,
} from "../../types/raw-image-to-pdf.ts";
import { compositeDocumentLayers } from "./annotation-engine.ts";
import { releaseCanvasBuffer } from "../utils/memory.ts";

export const mmToPt = (mm: number): number => (mm / 25.4) * 72;

/**
 * Authoritative page composition model shared by Live Layout Preview, PDF Export,
 * Compressed PDF Export, and Direct Print.
 * Never auto-rotates paper orientation from image aspect ratio.
 */
export function calculatePageLayoutGeometry(
  docWidth: number,
  docHeight: number,
  settings: PdfPageLayoutSettings = DEFAULT_PDF_PAGE_LAYOUT_SETTINGS
): A4PageFitGeometry {
  const paper = PDF_PAPER_SIZES[settings.paperSize] || PDF_PAPER_SIZES.a4;
  const isLandscape = settings.orientation === "landscape";

  const paperWidthMm = isLandscape ? paper.heightMm : paper.widthMm;
  const paperHeightMm = isLandscape ? paper.widthMm : paper.heightMm;

  const pageWidthPt = Number(mmToPt(paperWidthMm).toFixed(2));
  const pageHeightPt = Number(mmToPt(paperHeightMm).toFixed(2));

  const rawMarginPt = mmToPt(Math.max(0, settings.marginMm));
  const maxAllowedMarginPt = Math.min(pageWidthPt, pageHeightPt) * 0.4;
  const marginPt = Math.min(rawMarginPt, maxAllowedMarginPt);

  const availableWidthPt = Math.max(10, pageWidthPt - 2 * marginPt);
  const availableHeightPt = Math.max(10, pageHeightPt - 2 * marginPt);

  if (docWidth <= 0 || docHeight <= 0) {
    return {
      pageWidthPt,
      pageHeightPt,
      isLandscape,
      marginPt,
      contentX: marginPt,
      contentY: marginPt,
      contentTopPt: marginPt,
      contentWidthPt: availableWidthPt,
      contentHeightPt: availableHeightPt,
      scale: 1,
    };
  }

  const fitScale = Math.min(
    availableWidthPt / docWidth,
    availableHeightPt / docHeight
  );
  const scaleFactor =
    settings.fitMode === "custom"
      ? Math.max(25, Math.min(100, settings.scalePercent)) / 100
      : 1;
  const finalScale = fitScale * scaleFactor;

  const contentWidthPt = docWidth * finalScale;
  const contentHeightPt = docHeight * finalScale;

  // Horizontal center within printable area
  const contentX = marginPt + (availableWidthPt - contentWidthPt) / 2;

  // Vertical alignment: compute both top-down (CSS preview) and bottom-up (pdf-lib)
  const remainingH = Math.max(0, availableHeightPt - contentHeightPt);
  let contentTopPt = marginPt + remainingH / 2;
  let contentY = marginPt + remainingH / 2;

  if (settings.alignment === "top-center") {
    contentTopPt = marginPt;
    contentY = pageHeightPt - marginPt - contentHeightPt;
  } else if (settings.alignment === "bottom-center") {
    contentTopPt = pageHeightPt - marginPt - contentHeightPt;
    contentY = marginPt;
  }

  return {
    pageWidthPt,
    pageHeightPt,
    isLandscape,
    marginPt,
    contentX,
    contentY,
    contentTopPt,
    contentWidthPt,
    contentHeightPt,
    scale: finalScale,
  };
}

/**
 * Legacy helper preserved for backward compatibility with existing Phase 4 unit tests.
 */
export function calculateA4FitGeometry(
  docWidth: number,
  docHeight: number,
  marginPt = DEFAULT_A4_MARGIN_PT
): A4PageFitGeometry {
  if (docWidth <= 0 || docHeight <= 0) {
    return {
      pageWidthPt: A4_WIDTH_PT,
      pageHeightPt: A4_HEIGHT_PT,
      isLandscape: false,
      contentX: marginPt,
      contentY: marginPt,
      contentWidthPt: Math.max(0, A4_WIDTH_PT - 2 * marginPt),
      contentHeightPt: Math.max(0, A4_HEIGHT_PT - 2 * marginPt),
      scale: 1,
    };
  }

  // Document orientation determines A4 page orientation
  const isLandscape = docWidth > docHeight;
  const pageWidthPt = isLandscape ? A4_HEIGHT_PT : A4_WIDTH_PT; // 841.89 if landscape, 595.28 if portrait
  const pageHeightPt = isLandscape ? A4_WIDTH_PT : A4_HEIGHT_PT; // 595.28 if landscape, 841.89 if portrait

  const maxContentW = Math.max(10, pageWidthPt - 2 * marginPt);
  const maxContentH = Math.max(10, pageHeightPt - 2 * marginPt);

  // Proportional fit scale (never stretch or distort)
  const scale = Math.min(maxContentW / docWidth, maxContentH / docHeight);
  const contentWidthPt = docWidth * scale;
  const contentHeightPt = docHeight * scale;

  // Center horizontally and vertically
  const contentX = (pageWidthPt - contentWidthPt) / 2;
  const contentY = (pageHeightPt - contentHeightPt) / 2;

  return {
    pageWidthPt,
    pageHeightPt,
    isLandscape,
    contentX,
    contentY,
    contentWidthPt,
    contentHeightPt,
    scale,
  };
}

/**
 * Loads an image from a URL into an HTMLImageElement (client-side only).
 */
function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    if (typeof Image === "undefined") {
      reject(new Error("loadImageElement requires browser DOM environment"));
      return;
    }
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Failed to load document image for PDF compilation"));
    img.src = src;
  });
}

/**
 * Encodes an HTMLCanvasElement to a Uint8Array of bytes (image/jpeg or image/png).
 */
function canvasToBytes(
  canvas: HTMLCanvasElement,
  mimeType: "image/jpeg" | "image/png",
  quality = 0.95
): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      async (blob) => {
        if (!blob) {
          reject(new Error("Canvas toBlob encoding failed"));
          return;
        }
        try {
          const buffer = await blob.arrayBuffer();
          resolve(new Uint8Array(buffer));
        } catch (err) {
          reject(err);
        }
      },
      mimeType,
      quality
    );
  });
}

/**
 * Yields control back to the browser event loop so progress UI repaints and GC can run.
 */
function yieldToEventLoop(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

interface DecodedOverlayBundle {
  imagesMap: Map<string, CanvasImageSource>;
  release: () => void;
}

/**
 * Decodes a single page's ImageAnnotationElement assets sequentially and provides
 * deterministic cleanup for ImageBitmaps, HTMLImageElements, and ephemeral Object URLs.
 */
async function decodePageOverlayImages(
  imageElements?: ImageAnnotationElement[]
): Promise<DecodedOverlayBundle> {
  const imagesMap = new Map<string, CanvasImageSource>();
  if (!imageElements || imageElements.length === 0) {
    return { imagesMap, release: () => {} };
  }

  const bitmaps: ImageBitmap[] = [];
  const imgElements: HTMLImageElement[] = [];
  const ephemeralUrls: string[] = [];

  const release = () => {
    for (const bmp of bitmaps) {
      try {
        bmp.close();
      } catch {}
    }
    bitmaps.length = 0;

    for (const el of imgElements) {
      el.onload = null;
      el.onerror = null;
      el.src = "";
    }
    imgElements.length = 0;

    for (const url of ephemeralUrls) {
      URL.revokeObjectURL(url);
    }
    ephemeralUrls.length = 0;

    imagesMap.clear();
  };

  try {
    for (const el of imageElements) {
      if (typeof createImageBitmap === "function" && el.blob) {
        try {
          const bitmap = await createImageBitmap(el.blob);
          bitmaps.push(bitmap);
          imagesMap.set(el.id, bitmap);
          continue;
        } catch {
          // Fall through to HTMLImageElement decode
        }
      }

      let url = el.previewUrl;
      if (!url && el.blob) {
        url = URL.createObjectURL(el.blob);
        ephemeralUrls.push(url);
      }
      if (!url) continue;

      const decodedImg = await loadImageElement(url);
      imgElements.push(decodedImg);
      imagesMap.set(el.id, decodedImg);
    }

    return { imagesMap, release };
  } catch (err) {
    release();
    throw err;
  }
}

/**
 * Compiles an array of RawDocumentPages into one combined, print-ready vector PDF document.
 * Exactly one document per PDF page, sequentially processed to minimize peak browser memory.
 */
export async function compileRawImagesToCleanPdf(
  options: RawImagePdfExportOptions
): Promise<RawImagePdfExportResult> {
  const {
    pages,
    globalEnhancements,
    globalColorFilter,
    globalWatermark = null,
    pageLayout = DEFAULT_PDF_PAGE_LAYOUT_SETTINGS,
    quality = 0.95,
    fileName: customFileName,
    onProgress,
  } = options;

  if (!pages || pages.length === 0) {
    throw new Error("No pages available to compile into PDF.");
  }

  // 1. Initialize vector PDF document via pdf-lib
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle("Clean Document — Browser Utility Studio");
  pdfDoc.setAuthor("Browser Utility Studio (100% In-Browser)");
  pdfDoc.setCreator("Raw Image to Clean PDF Compiler");
  pdfDoc.setProducer("pdf-lib Vector Embedding Engine");

  const totalPages = pages.length;

  // 2. Process each page sequentially
  for (let i = 0; i < totalPages; i++) {
    const page = pages[i];
    const pageNum = i + 1;

    onProgress?.({
      currentPage: pageNum,
      totalPages,
      percentage: Math.round(((pageNum - 0.5) / totalPages) * 100),
      statusText: `Compositing page ${pageNum} of ${totalPages}...`,
    });
    await yieldToEventLoop();

    let srcUrl = "";
    let isEphemeral = false;

    if (page.isCropped && page.croppedPreviewUrl) {
      srcUrl = page.croppedPreviewUrl;
    } else if (page.isCropped && page.croppedBlob) {
      srcUrl = URL.createObjectURL(page.croppedBlob);
      isEphemeral = true;
    } else {
      srcUrl = URL.createObjectURL(page.file);
      isEphemeral = true;
    }

    let pageCanvas: HTMLCanvasElement | null = null;
    let img: HTMLImageElement | null = null;
    let overlayBundle: DecodedOverlayBundle | null = null;

    try {
      img = await loadImageElement(srcUrl);
      overlayBundle = await decodePageOverlayImages(page.imageElements);

      const width = page.isCropped
        ? (page.croppedWidth || img.naturalWidth)
        : (page.originalWidth || img.naturalWidth);
      const height = page.isCropped
        ? (page.croppedHeight || img.naturalHeight)
        : (page.originalHeight || img.naturalHeight);

      pageCanvas = document.createElement("canvas");
      pageCanvas.width = width;
      pageCanvas.height = height;

      const ctx = pageCanvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) {
        throw new Error(`Failed to create canvas context for page ${pageNum}`);
      }

      // Check per-page opt-out: if disabled, use neutral default settings
      const isGlobalEditsEnabled = page.applyGlobalEdits ?? true;
      const effectiveEnhancements = isGlobalEditsEnabled
        ? globalEnhancements
        : { ...NEUTRAL_ENHANCEMENT_SETTINGS };
      const effectiveColorFilter = isGlobalEditsEnabled
        ? globalColorFilter
        : { ...DEFAULT_COLOR_FILTER_SETTINGS };

      const effectiveWatermark = resolveEffectivePageWatermark(page, globalWatermark);

      // Render composite document layers (base image + filters + strokes + image/text overlays + watermark)
      compositeDocumentLayers(
        ctx,
        img,
        width,
        height,
        effectiveEnhancements,
        page.annotations || [],
        effectiveWatermark,
        effectiveColorFilter,
        1,
        1,
        {
          imageElements: page.imageElements,
          textElements: page.textElements,
          decodedOverlayImages: overlayBundle.imagesMap,
        }
      );

      // Release decoded overlay images and HTMLImageElement immediately after compositing
      overlayBundle.release();
      overlayBundle = null;
      img.onload = null;
      img.onerror = null;
      img.src = "";
      img = null;

      onProgress?.({
        currentPage: pageNum,
        totalPages,
        percentage: Math.round((pageNum / totalPages) * 100),
        statusText: `Embedding page ${pageNum} of ${totalPages} into A4 vector layout...`,
      });
      await yieldToEventLoop();

      // Encode to JPEG bytes (95% quality: high-fidelity document reproduction)
      const imageBytes = await canvasToBytes(pageCanvas, "image/jpeg", quality);

      // Immediately free the high-resolution canvas buffer to maintain minimal peak memory
      releaseCanvasBuffer(pageCanvas);
      pageCanvas = null;

      // Calculate authoritative page layout geometry
      const fit = calculatePageLayoutGeometry(width, height, pageLayout);

      // Embed image in PDF
      const embeddedImage = await pdfDoc.embedJpg(imageBytes);

      // Add calibrated page to PDF document
      const pdfPage = pdfDoc.addPage([fit.pageWidthPt, fit.pageHeightPt]);

      // Draw document centered and proportionally scaled
      pdfPage.drawImage(embeddedImage, {
        x: fit.contentX,
        y: fit.contentY,
        width: fit.contentWidthPt,
        height: fit.contentHeightPt,
      });
    } finally {
      if (overlayBundle) {
        overlayBundle.release();
        overlayBundle = null;
      }
      if (img) {
        img.onload = null;
        img.onerror = null;
        img.src = "";
        img = null;
      }
      if (pageCanvas) {
        releaseCanvasBuffer(pageCanvas);
        pageCanvas = null;
      }
      if (isEphemeral && srcUrl) {
        URL.revokeObjectURL(srcUrl);
      }
    }

    await yieldToEventLoop();
  }

  onProgress?.({
    currentPage: totalPages,
    totalPages,
    percentage: 100,
    statusText: "Finalizing print-ready PDF binary...",
  });
  await yieldToEventLoop();

  // 3. Serialize vector PDF binary
  const pdfBytes = await pdfDoc.save();
  const pdfBlob = new Blob([pdfBytes as any], { type: "application/pdf" });

  const fileName =
    customFileName ||
    `clean-document-${Date.now()}-${totalPages}p.pdf`;

  return {
    blob: pdfBlob,
    fileName,
    sizeBytes: pdfBlob.size,
    pageCount: totalPages,
    format: "application/pdf",
  };
}

/**
 * Computes aspect-ratio-preserving target dimensions for compressed PDF rendering.
 * Never upscales images whose longest edge is already <= maxDimensionPx.
 */
export function calculateCompressedTargetDimensions(
  sourceWidth: number,
  sourceHeight: number,
  maxDimensionPx: number
): { width: number; height: number; scaleX: number; scaleY: number } {
  if (sourceWidth <= 0 || sourceHeight <= 0) {
    return { width: 1, height: 1, scaleX: 1, scaleY: 1 };
  }

  const longEdge = Math.max(sourceWidth, sourceHeight);
  if (maxDimensionPx <= 0 || longEdge <= maxDimensionPx) {
    return {
      width: Math.round(sourceWidth),
      height: Math.round(sourceHeight),
      scaleX: 1,
      scaleY: 1,
    };
  }

  const scale = maxDimensionPx / longEdge;
  const width = Math.max(1, Math.round(sourceWidth * scale));
  const height = Math.max(1, Math.round(sourceHeight * scale));

  return {
    width,
    height,
    scaleX: width / sourceWidth,
    scaleY: height / sourceHeight,
  };
}

/**
 * Compiles RawDocumentPages into a size-optimized A4 PDF using the selected compression preset.
 * Operates completely independently from compileRawImagesToCleanPdf().
 * Renders directly at target dimensions to avoid full-resolution canvas allocations.
 */
export async function compileCompressedRawImagesToPdf(
  options: RawImageCompressedPdfExportOptions
): Promise<RawImageCompressedPdfExportResult> {
  const {
    pages,
    globalEnhancements,
    globalColorFilter,
    globalWatermark = null,
    pageLayout = DEFAULT_PDF_PAGE_LAYOUT_SETTINGS,
    preset = DEFAULT_PDF_COMPRESSION_PRESET,
    fileName: customFileName,
    onProgress,
  } = options;

  if (!pages || pages.length === 0) {
    throw new Error("No pages available to compile into compressed PDF.");
  }

  const presetConfig =
    PDF_COMPRESSION_PRESETS[preset] || PDF_COMPRESSION_PRESETS[DEFAULT_PDF_COMPRESSION_PRESET];

  const sourceTotalBytes = pages.reduce((sum, p) => {
    if (p.isCropped && p.croppedBlob) {
      return sum + p.croppedBlob.size;
    }
    return sum + (p.file?.size || p.size || 0);
  }, 0);

  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle("Clean Document (Compressed) — Browser Utility Studio");
  pdfDoc.setAuthor("Browser Utility Studio (100% In-Browser)");
  pdfDoc.setCreator("Raw Image to Clean PDF Compressed Compiler");
  pdfDoc.setProducer("pdf-lib Vector Embedding Engine");

  const totalPages = pages.length;

  for (let i = 0; i < totalPages; i++) {
    const page = pages[i];
    const pageNum = i + 1;

    onProgress?.({
      currentPage: pageNum,
      totalPages,
      percentage: Math.round(((pageNum - 0.5) / totalPages) * 100),
      statusText: `Compressing page ${pageNum} of ${totalPages} (${presetConfig.label})...`,
    });
    await yieldToEventLoop();

    let srcUrl = "";
    let isEphemeral = false;

    if (page.isCropped && page.croppedPreviewUrl) {
      srcUrl = page.croppedPreviewUrl;
    } else if (page.isCropped && page.croppedBlob) {
      srcUrl = URL.createObjectURL(page.croppedBlob);
      isEphemeral = true;
    } else {
      srcUrl = URL.createObjectURL(page.file);
      isEphemeral = true;
    }

    let pageCanvas: HTMLCanvasElement | null = null;
    let img: HTMLImageElement | null = null;
    let overlayBundle: DecodedOverlayBundle | null = null;

    try {
      img = await loadImageElement(srcUrl);
      overlayBundle = await decodePageOverlayImages(page.imageElements);

      const sourceWidth = page.isCropped
        ? (page.croppedWidth || img.naturalWidth)
        : (page.originalWidth || img.naturalWidth);
      const sourceHeight = page.isCropped
        ? (page.croppedHeight || img.naturalHeight)
        : (page.originalHeight || img.naturalHeight);

      const target = calculateCompressedTargetDimensions(
        sourceWidth,
        sourceHeight,
        presetConfig.maxDimensionPx
      );

      pageCanvas = document.createElement("canvas");
      pageCanvas.width = target.width;
      pageCanvas.height = target.height;

      const ctx = pageCanvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) {
        throw new Error(`Failed to create canvas context for compressed page ${pageNum}`);
      }

      const isGlobalEditsEnabled = page.applyGlobalEdits ?? true;
      const effectiveEnhancements = isGlobalEditsEnabled
        ? globalEnhancements
        : { ...NEUTRAL_ENHANCEMENT_SETTINGS };
      const effectiveColorFilter = isGlobalEditsEnabled
        ? globalColorFilter
        : { ...DEFAULT_COLOR_FILTER_SETTINGS };

      const effectiveWatermark = resolveEffectivePageWatermark(page, globalWatermark);

      compositeDocumentLayers(
        ctx,
        img,
        target.width,
        target.height,
        effectiveEnhancements,
        page.annotations || [],
        effectiveWatermark,
        effectiveColorFilter,
        target.scaleX,
        target.scaleY,
        {
          imageElements: page.imageElements,
          textElements: page.textElements,
          decodedOverlayImages: overlayBundle.imagesMap,
        }
      );

      overlayBundle.release();
      overlayBundle = null;
      img.onload = null;
      img.onerror = null;
      img.src = "";
      img = null;

      onProgress?.({
        currentPage: pageNum,
        totalPages,
        percentage: Math.round((pageNum / totalPages) * 100),
        statusText: `Embedding compressed page ${pageNum} of ${totalPages}...`,
      });
      await yieldToEventLoop();

      const imageBytes = await canvasToBytes(
        pageCanvas,
        "image/jpeg",
        presetConfig.jpegQuality
      );

      releaseCanvasBuffer(pageCanvas);
      pageCanvas = null;

      const fit = calculatePageLayoutGeometry(target.width, target.height, pageLayout);
      const embeddedImage = await pdfDoc.embedJpg(imageBytes);
      const pdfPage = pdfDoc.addPage([fit.pageWidthPt, fit.pageHeightPt]);

      pdfPage.drawImage(embeddedImage, {
        x: fit.contentX,
        y: fit.contentY,
        width: fit.contentWidthPt,
        height: fit.contentHeightPt,
      });
    } finally {
      if (overlayBundle) {
        overlayBundle.release();
        overlayBundle = null;
      }
      if (img) {
        img.onload = null;
        img.onerror = null;
        img.src = "";
        img = null;
      }
      if (pageCanvas) {
        releaseCanvasBuffer(pageCanvas);
        pageCanvas = null;
      }
      if (isEphemeral && srcUrl) {
        URL.revokeObjectURL(srcUrl);
      }
    }

    await yieldToEventLoop();
  }

  onProgress?.({
    currentPage: totalPages,
    totalPages,
    percentage: 100,
    statusText: "Finalizing compressed PDF binary...",
  });
  await yieldToEventLoop();

  const pdfBytes = await pdfDoc.save({ useObjectStreams: true });
  const pdfBlob = new Blob([pdfBytes as any], { type: "application/pdf" });

  const fileName =
    customFileName ||
    `clean-document-compressed-${presetConfig.id}-${Date.now()}-${totalPages}p.pdf`;

  return {
    blob: pdfBlob,
    fileName,
    sizeBytes: pdfBlob.size,
    pageCount: totalPages,
    format: "application/pdf",
    preset: presetConfig.id,
    sourceTotalBytes,
  };
}

/**
 * Exports a single page as a high-resolution lossless PNG or JPEG image.
 */
export async function exportSinglePageImage(
  page: RawDocumentPage,
  globalEnhancements: DocumentEnhancementSettings,
  globalColorFilter?: ColorFilterSettings,
  format: "image/png" | "image/jpeg" = "image/png",
  quality = 0.95,
  globalWatermark?: RawImagePdfExportOptions["globalWatermark"]
): Promise<{ blob: Blob; fileName: string; width: number; height: number; sizeBytes: number }> {
  let srcUrl = "";
  let isEphemeral = false;

  if (page.isCropped && page.croppedPreviewUrl) {
    srcUrl = page.croppedPreviewUrl;
  } else if (page.isCropped && page.croppedBlob) {
    srcUrl = URL.createObjectURL(page.croppedBlob);
    isEphemeral = true;
  } else {
    srcUrl = URL.createObjectURL(page.file);
    isEphemeral = true;
  }

  const canvas = document.createElement("canvas");
  let img: HTMLImageElement | null = null;
  let overlayBundle: DecodedOverlayBundle | null = null;

  try {
    img = await loadImageElement(srcUrl);
    overlayBundle = await decodePageOverlayImages(page.imageElements);

    const width = page.isCropped
      ? (page.croppedWidth || img.naturalWidth)
      : (page.originalWidth || img.naturalWidth);
    const height = page.isCropped
      ? (page.croppedHeight || img.naturalHeight)
      : (page.originalHeight || img.naturalHeight);

    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) {
      throw new Error("Failed to create canvas context for page export");
    }

    const isGlobalEditsEnabled = page.applyGlobalEdits ?? true;
    const effectiveEnhancements = isGlobalEditsEnabled
      ? globalEnhancements
      : { ...NEUTRAL_ENHANCEMENT_SETTINGS };
    const effectiveColorFilter = isGlobalEditsEnabled
      ? globalColorFilter
      : { ...DEFAULT_COLOR_FILTER_SETTINGS };

    const effectiveWatermark = resolveEffectivePageWatermark(page, globalWatermark);

    compositeDocumentLayers(
      ctx,
      img,
      width,
      height,
      effectiveEnhancements,
      page.annotations || [],
      effectiveWatermark,
      effectiveColorFilter,
      1,
      1,
      {
        imageElements: page.imageElements,
        textElements: page.textElements,
        decodedOverlayImages: overlayBundle.imagesMap,
      }
    );

    overlayBundle.release();
    overlayBundle = null;

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("Canvas toBlob encoding failed"))),
        format,
        quality
      );
    });

    const ext = format === "image/png" ? "png" : "jpg";
    const baseName = page.name.replace(/\.[^/.]+$/, "");
    const fileName = `${baseName}-clean.${ext}`;

    return {
      blob,
      fileName,
      width,
      height,
      sizeBytes: blob.size,
    };
  } finally {
    if (overlayBundle) {
      overlayBundle.release();
      overlayBundle = null;
    }
    if (img) {
      img.onload = null;
      img.onerror = null;
      img.src = "";
      img = null;
    }
    releaseCanvasBuffer(canvas);
    if (isEphemeral && srcUrl) {
      URL.revokeObjectURL(srcUrl);
    }
  }
}

/**
 * Downloads a generated Blob file to the user's disk with automatic cleanup.
 */
export function downloadExportBlob(blob: Blob, fileName: string): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();

  setTimeout(() => {
    try {
      if (document.body.contains(link)) {
        document.body.removeChild(link);
      }
    } catch {}
    URL.revokeObjectURL(url);
  }, 1500);
}
