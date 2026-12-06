/**
 * Document Studio — PDF Enhancement Preservation Verification Suite
 *
 * Verifies end-to-end that Document Enhancement adjustments (Brightness, Contrast,
 * Saturation, Sharpness, Grayscale, Invert) visible in the Document Studio preview
 * are preserved pixel-for-pixel in the downloaded PDF across:
 * 1. Brightness adjustments
 * 2. Contrast adjustments
 * 3. Saturation & Sharpness adjustments
 * 4. Combined multi-adjustment configurations (+ Grayscale / Invert)
 * 5. Independent Front and Back side enhancements
 * 6. All 5 document types: Ration Card, Aadhaar Card, PAN Card, Voter ID, Custom Document
 * 7. All PDF pipeline modes: 600 DPI PNG (default), 300 DPI PNG, and Standard (Auto) for both image & PDF sources
 * 8. 4×6 foldable layout preservation (1 mm fold gap, 180° back rotation)
 * 9. Stale/pending async enhancement recovery (snapshot mismatch & missing enhancedBlob)
 * 10. Neutral/inactive enhancements (0, 0, 0, 0, false, false) preserving unenhanced & vector PDF behavior
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import zlib from "node:zlib";
import { PDFDocument, PDFName, PDFRawStream } from "pdf-lib";
import pdfjs from "pdfjs-dist/legacy/build/pdf.js";

import {
  applyPixelEnhancements,
  resolveSideExportPngBytes,
} from "../src/lib/document/document-enhancer.ts";
import { generatePrintReadyPdf } from "../src/lib/document/document-print-pdf.ts";
import { resolvePrintStudioLayout } from "../src/lib/document/document-print-studio.ts";
import {
  createDefaultEnhancementSettings,
  createDefaultPrintLayoutSettings,
  createDefaultPrintSettings,
} from "../src/types/document-studio.ts";
import { DOCUMENT_TYPES } from "../src/constants/document-studio.ts";

// ============================================================================
// Minimal Pure-Node PNG Encoder & PDF Embedded XObject Inspector
// ============================================================================

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makePngChunk(type, data) {
  const typeBytes = Buffer.from(type, "ascii");
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBytes, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBytes, data, crcBuf]);
}

function encodeRgbaToPng(rgba, width, height) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const rawScanlines = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    rawScanlines[rowStart] = 0; // filter type 0
    Buffer.from(rgba.buffer, rgba.byteOffset + y * stride, stride).copy(
      rawScanlines,
      rowStart + 1
    );
  }

  const compressed = zlib.deflateSync(rawScanlines);
  return new Uint8Array(
    Buffer.concat([
      signature,
      makePngChunk("IHDR", ihdr),
      makePngChunk("IDAT", compressed),
      makePngChunk("IEND", Buffer.alloc(0)),
    ])
  );
}

/**
 * Extracts all embedded /XObject /Image RGB pixel arrays from a generated PDF.
 * Note: pdf-lib embedPng strips PNG scanline filter bytes and stores raw RGB bytes
 * compressed with FlateDecode in the Image XObject stream.
 */
async function extractEmbeddedPdfImageStreams(pdfBytes) {
  const pdfDoc = await PDFDocument.load(pdfBytes);
  const images = [];

  for (const [, obj] of pdfDoc.context.enumerateIndirectObjects()) {
    if (obj instanceof PDFRawStream) {
      const subtype = obj.dict.get(PDFName.of("Subtype"));
      if (subtype === PDFName.of("Image")) {
        const width = obj.dict.get(PDFName.of("Width"))?.numberValue;
        const height = obj.dict.get(PDFName.of("Height"))?.numberValue;
        const colorSpace = obj.dict.get(PDFName.of("ColorSpace"))?.toString();
        // Skip soft-mask alpha streams (DeviceGray) if any; inspect RGB image streams
        if (colorSpace === "/DeviceRGB") {
          const rgbBytes = new Uint8Array(zlib.inflateSync(obj.contents));
          images.push({ width, height, rgbBytes });
        }
      }
    }
  }

  return images;
}

function rgbaToRgbBytes(rgba) {
  const pixelCount = rgba.length / 4;
  const rgb = new Uint8Array(pixelCount * 3);
  for (let i = 0, j = 0; i < rgba.length; i += 4, j += 3) {
    rgb[j] = rgba[i];
    rgb[j + 1] = rgba[i + 1];
    rgb[j + 2] = rgba[i + 2];
  }
  return rgb;
}

/**
 * Creates a deterministic 8x8 RGBA test card image with colorful regions + sharp black/white edges.
 */
function createTestCardRgba(width = 8, height = 8, variant = "front") {
  const rgba = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const isDarkText = x >= 2 && x <= 5 && y >= 2 && y <= 3;
      if (isDarkText) {
        rgba[idx] = 20;
        rgba[idx + 1] = 25;
        rgba[idx + 2] = 30;
      } else if (variant === "front") {
        rgba[idx] = 180;
        rgba[idx + 1] = 120;
        rgba[idx + 2] = 75;
      } else {
        rgba[idx] = 80;
        rgba[idx + 1] = 150;
        rgba[idx + 2] = 200;
      }
      rgba[idx + 3] = 255;
    }
  }
  return rgba;
}

function buildSideResult({
  side = "front",
  docType = "aadhaar",
  rawRgba,
  width = 8,
  height = 8,
  enhancements,
  includeEnhancedBlob = true,
  snapshotOverride,
}) {
  const rawPng = encodeRgbaToPng(rawRgba, width, height);
  const croppedBlob = new Blob([rawPng], { type: "image/png" });

  const enhancedRgba = applyPixelEnhancements(rawRgba, width, height, enhancements);
  const enhancedPng = encodeRgbaToPng(enhancedRgba, width, height);
  const enhancedBlob = includeEnhancedBlob
    ? new Blob([enhancedPng], { type: "image/png" })
    : null;

  return {
    side: {
      crop: { x: 0, y: 0, width, height },
      rotation: 0,
      zoom: 1,
      aspectRatioLocked: true,
      targetAspectRatio: 85.6 / 53.98,
      croppedPreviewUrl: `blob:mock-${side}-cropped`,
      croppedBlob,
      croppedDimensions: { width, height, aspectRatio: width / height },
      enhancedPreviewUrl: enhancedBlob ? `blob:mock-${side}-enhanced` : null,
      enhancedBlob,
      enhancedSettingsSnapshot:
        snapshotOverride !== undefined
          ? snapshotOverride
          : enhancedBlob
          ? { ...enhancements }
          : null,
      isCropped: true,
      isManualCrop: false,
      isCropEditorOpen: false,
      activeView: "cropped",
      enhancements,
      showBefore: false,
      printSettings: createDefaultPrintSettings(docType),
    },
    rawRgb: rgbaToRgbBytes(rawRgba),
    expectedEnhancedRgb: rgbaToRgbBytes(enhancedRgba),
  };
}

// ============================================================================
// Verification Test Suites
// ============================================================================

describe("PDF ENHANCEMENT PRESERVATION: 1. Individual & Combined Adjustments", () => {
  const NEUTRAL = {
    brightness: 0,
    contrast: 0,
    saturation: 0,
    sharpness: 0,
    grayscale: false,
    invert: false,
  };

  it("1.1 preserves brightness adjustments (+60 and -60) in downloaded 600 DPI PDF", async () => {
    for (const brightness of [60, -60]) {
      const rawRgba = createTestCardRgba(8, 8, "front");
      const settings = { ...NEUTRAL, brightness };
      const { side: front, rawRgb, expectedEnhancedRgb } = buildSideResult({
        side: "front",
        rawRgba,
        enhancements: settings,
      });
      const { side: back } = buildSideResult({
        side: "back",
        rawRgba: createTestCardRgba(8, 8, "back"),
        enhancements: { ...NEUTRAL },
      });

      const layout = createDefaultPrintLayoutSettings();
      const { paperLayout } = resolvePrintStudioLayout({
        mode: "front-only",
        arrangement: "vertical",
        layout,
        front,
        back,
        isSingleSided: false,
      });

      const pdfRes = await generatePrintReadyPdf({
        paperLayout,
        front,
        back,
        isSingleSided: false,
        pipelineMode: "experimental-png-600",
        dpi: 600,
      });

      const pdfBytes = new Uint8Array(await pdfRes.blob.arrayBuffer());
      const embeddedImages = await extractEmbeddedPdfImageStreams(pdfBytes);

      assert.equal(embeddedImages.length, 1);
      assert.deepEqual(embeddedImages[0].rgbBytes, expectedEnhancedRgb);
      assert.notDeepEqual(embeddedImages[0].rgbBytes, rawRgb);
    }
  });

  it("1.2 preserves contrast adjustments (+70 and -50) in downloaded PDF", async () => {
    for (const contrast of [70, -50]) {
      const rawRgba = createTestCardRgba(8, 8, "front");
      const settings = { ...NEUTRAL, contrast };
      const { side: front, rawRgb, expectedEnhancedRgb } = buildSideResult({
        side: "front",
        rawRgba,
        enhancements: settings,
      });
      const { side: back } = buildSideResult({
        side: "back",
        rawRgba: createTestCardRgba(8, 8, "back"),
        enhancements: { ...NEUTRAL },
      });

      const layout = createDefaultPrintLayoutSettings();
      const { paperLayout } = resolvePrintStudioLayout({
        mode: "front-only",
        arrangement: "vertical",
        layout,
        front,
        back,
      });

      const pdfRes = await generatePrintReadyPdf({
        paperLayout,
        front,
        back,
        pipelineMode: "experimental-png-600",
        dpi: 600,
      });

      const embeddedImages = await extractEmbeddedPdfImageStreams(
        new Uint8Array(await pdfRes.blob.arrayBuffer())
      );
      assert.equal(embeddedImages.length, 1);
      assert.deepEqual(embeddedImages[0].rgbBytes, expectedEnhancedRgb);
      assert.notDeepEqual(embeddedImages[0].rgbBytes, rawRgb);
    }
  });

  it("1.3 preserves saturation (-100, +80) and sharpness (+85) adjustments in downloaded PDF", async () => {
    const cases = [
      { ...NEUTRAL, saturation: -100 },
      { ...NEUTRAL, saturation: 80 },
      { ...NEUTRAL, sharpness: 85 },
    ];

    for (const settings of cases) {
      const rawRgba = createTestCardRgba(8, 8, "front");
      const { side: front, rawRgb, expectedEnhancedRgb } = buildSideResult({
        side: "front",
        rawRgba,
        enhancements: settings,
      });
      const { side: back } = buildSideResult({
        side: "back",
        rawRgba: createTestCardRgba(8, 8, "back"),
        enhancements: { ...NEUTRAL },
      });

      const layout = createDefaultPrintLayoutSettings();
      const { paperLayout } = resolvePrintStudioLayout({
        mode: "front-only",
        arrangement: "vertical",
        layout,
        front,
        back,
      });

      const pdfRes = await generatePrintReadyPdf({
        paperLayout,
        front,
        back,
        pipelineMode: "experimental-png-600",
        dpi: 600,
      });

      const embeddedImages = await extractEmbeddedPdfImageStreams(
        new Uint8Array(await pdfRes.blob.arrayBuffer())
      );
      assert.equal(embeddedImages.length, 1);
      assert.deepEqual(embeddedImages[0].rgbBytes, expectedEnhancedRgb);
      assert.notDeepEqual(embeddedImages[0].rgbBytes, rawRgb);
    }
  });

  it("1.4 preserves combined adjustments (brightness + contrast + saturation + sharpness + grayscale/invert)", async () => {
    const combinedSettings = {
      brightness: 25,
      contrast: 45,
      saturation: 40,
      sharpness: 65,
      grayscale: true,
      invert: true,
    };

    const rawRgba = createTestCardRgba(8, 8, "front");
    const { side: front, rawRgb, expectedEnhancedRgb } = buildSideResult({
      side: "front",
      rawRgba,
      enhancements: combinedSettings,
    });
    const { side: back } = buildSideResult({
      side: "back",
      rawRgba: createTestCardRgba(8, 8, "back"),
      enhancements: { ...NEUTRAL },
    });

    const layout = createDefaultPrintLayoutSettings();
    const { paperLayout } = resolvePrintStudioLayout({
      mode: "front-only",
      arrangement: "vertical",
      layout,
      front,
      back,
    });

    const pdfRes = await generatePrintReadyPdf({
      paperLayout,
      front,
      back,
      pipelineMode: "experimental-png-600",
      dpi: 600,
    });

    const embeddedImages = await extractEmbeddedPdfImageStreams(
      new Uint8Array(await pdfRes.blob.arrayBuffer())
    );
    assert.equal(embeddedImages.length, 1);
    assert.deepEqual(embeddedImages[0].rgbBytes, expectedEnhancedRgb);
    assert.notDeepEqual(embeddedImages[0].rgbBytes, rawRgb);
  });
});

describe("PDF ENHANCEMENT PRESERVATION: 2. Front & Back Independence + All 5 Document Types", () => {
  it("2.1 preserves distinct independent enhancements on Front and Back sides", async () => {
    const frontEnh = {
      brightness: 35,
      contrast: 50,
      saturation: 20,
      sharpness: 40,
      grayscale: false,
      invert: false,
    };
    const backEnh = {
      brightness: -25,
      contrast: 60,
      saturation: -100,
      sharpness: 75,
      grayscale: true,
      invert: true,
    };

    const frontBuild = buildSideResult({
      side: "front",
      rawRgba: createTestCardRgba(8, 8, "front"),
      enhancements: frontEnh,
    });
    const backBuild = buildSideResult({
      side: "back",
      rawRgba: createTestCardRgba(8, 8, "back"),
      enhancements: backEnh,
    });

    const layout = createDefaultPrintLayoutSettings();
    const { paperLayout } = resolvePrintStudioLayout({
      mode: "combined",
      arrangement: "vertical",
      layout,
      front: frontBuild.side,
      back: backBuild.side,
      isSingleSided: false,
    });

    const pdfRes = await generatePrintReadyPdf({
      paperLayout,
      front: frontBuild.side,
      back: backBuild.side,
      isSingleSided: false,
      pipelineMode: "experimental-png-600",
      dpi: 600,
    });

    const embeddedImages = await extractEmbeddedPdfImageStreams(
      new Uint8Array(await pdfRes.blob.arrayBuffer())
    );
    assert.equal(embeddedImages.length, 2);
    assert.deepEqual(embeddedImages[0].rgbBytes, frontBuild.expectedEnhancedRgb);
    assert.deepEqual(embeddedImages[1].rgbBytes, backBuild.expectedEnhancedRgb);
    assert.notDeepEqual(embeddedImages[0].rgbBytes, frontBuild.rawRgb);
    assert.notDeepEqual(embeddedImages[1].rgbBytes, backBuild.rawRgb);
  });

  it("2.2 preserves enhancements across all 5 document types (Ration, Aadhaar, PAN, Voter ID, Custom)", async () => {
    const allDocTypes = ["ration-card", "aadhaar", "pan", "voter-id", "custom"];

    for (const docType of allDocTypes) {
      const docDef = DOCUMENT_TYPES.find((d) => d.id === docType);
      assert.ok(docDef, `Expected docDef for ${docType}`);
      const isSingleSided = !docDef.supportedSides.includes("back");

      const frontEnh = {
        ...createDefaultEnhancementSettings(),
        brightness: 30,
        contrast: 55,
      };
      const backEnh = {
        ...createDefaultEnhancementSettings(),
        brightness: -20,
        grayscale: true,
      };

      const frontBuild = buildSideResult({
        side: "front",
        docType,
        rawRgba: createTestCardRgba(8, 8, "front"),
        enhancements: frontEnh,
      });
      const backBuild = buildSideResult({
        side: "back",
        docType,
        rawRgba: createTestCardRgba(8, 8, "back"),
        enhancements: backEnh,
      });

      const layout = createDefaultPrintLayoutSettings();
      const { paperLayout } = resolvePrintStudioLayout({
        mode: isSingleSided ? "front-only" : "combined",
        arrangement: "vertical",
        layout,
        front: frontBuild.side,
        back: backBuild.side,
        isSingleSided,
      });

      const pdfRes = await generatePrintReadyPdf({
        paperLayout,
        front: frontBuild.side,
        back: backBuild.side,
        isSingleSided,
        docDef,
        pipelineMode: "experimental-png-600",
        dpi: 600,
      });

      const embeddedImages = await extractEmbeddedPdfImageStreams(
        new Uint8Array(await pdfRes.blob.arrayBuffer())
      );

      if (isSingleSided) {
        assert.equal(embeddedImages.length, 1, `${docType} should embed 1 image`);
        assert.deepEqual(embeddedImages[0].rgbBytes, frontBuild.expectedEnhancedRgb);
      } else {
        assert.equal(embeddedImages.length, 2, `${docType} should embed 2 images`);
        assert.deepEqual(embeddedImages[0].rgbBytes, frontBuild.expectedEnhancedRgb);
        assert.deepEqual(embeddedImages[1].rgbBytes, backBuild.expectedEnhancedRgb);
      }
    }
  });

  it("2.3 preserves 4x6 foldable layout (1 mm fold gap, 180° back rotation) with enhanced images", async () => {
    const frontBuild = buildSideResult({
      side: "front",
      rawRgba: createTestCardRgba(8, 8, "front"),
      enhancements: { ...createDefaultEnhancementSettings(), brightness: 45 },
    });
    const backBuild = buildSideResult({
      side: "back",
      rawRgba: createTestCardRgba(8, 8, "back"),
      enhancements: { ...createDefaultEnhancementSettings(), contrast: 60 },
    });

    const layout = { ...createDefaultPrintLayoutSettings(), paperSize: "4x6" };
    const { paperLayout } = resolvePrintStudioLayout({
      mode: "combined",
      arrangement: "vertical",
      layout,
      front: frontBuild.side,
      back: backBuild.side,
      isSingleSided: false,
    });

    assert.equal(paperLayout.isFoldable4x6, true);
    const frontItem = paperLayout.items.find((i) => i.side === "front");
    const backItem = paperLayout.items.find((i) => i.side === "back");
    assert.ok(frontItem && backItem);
    assert.equal(backItem.rotation, 180);
    // 1 mm fold gap check: backItem.yMm - (frontItem.yMm + frontItem.heightMm) === 1.0
    const gapMm = Number((backItem.yMm - (frontItem.yMm + frontItem.heightMm)).toFixed(2));
    assert.equal(gapMm, 1.0);

    const pdfRes = await generatePrintReadyPdf({
      paperLayout,
      front: frontBuild.side,
      back: backBuild.side,
      isSingleSided: false,
      pipelineMode: "experimental-png-600",
      dpi: 600,
    });

    assert.equal(pdfRes.pageWidthPt, 288);
    assert.equal(pdfRes.pageHeightPt, 432);

    const embeddedImages = await extractEmbeddedPdfImageStreams(
      new Uint8Array(await pdfRes.blob.arrayBuffer())
    );
    assert.equal(embeddedImages.length, 2);
    assert.deepEqual(embeddedImages[0].rgbBytes, frontBuild.expectedEnhancedRgb);
    assert.deepEqual(embeddedImages[1].rgbBytes, backBuild.expectedEnhancedRgb);
  });
});

describe("PDF ENHANCEMENT PRESERVATION: 3. All Pipeline Modes & Source Types", () => {
  it("3.1 preserves enhancements across 300 DPI PNG, 600 DPI PNG, and Standard (Auto) pipelines", async () => {
    const frontBuild = buildSideResult({
      side: "front",
      rawRgba: createTestCardRgba(8, 8, "front"),
      enhancements: { ...createDefaultEnhancementSettings(), brightness: 40, invert: true },
    });
    const backBuild = buildSideResult({
      side: "back",
      rawRgba: createTestCardRgba(8, 8, "back"),
      enhancements: { ...createDefaultEnhancementSettings(), saturation: -80 },
    });

    const layout = createDefaultPrintLayoutSettings();
    const { paperLayout } = resolvePrintStudioLayout({
      mode: "combined",
      arrangement: "vertical",
      layout,
      front: frontBuild.side,
      back: backBuild.side,
      isSingleSided: false,
    });

    for (const pipelineMode of ["experimental-png-600", "experimental-png-300", "standard"]) {
      const pdfRes = await generatePrintReadyPdf({
        paperLayout,
        front: frontBuild.side,
        back: backBuild.side,
        isSingleSided: false,
        pipelineMode,
        dpi: pipelineMode === "experimental-png-600" ? 600 : 300,
      });

      const embeddedImages = await extractEmbeddedPdfImageStreams(
        new Uint8Array(await pdfRes.blob.arrayBuffer())
      );
      assert.equal(embeddedImages.length, 2, `Mode ${pipelineMode} should embed 2 images`);
      assert.deepEqual(embeddedImages[0].rgbBytes, frontBuild.expectedEnhancedRgb);
      assert.deepEqual(embeddedImages[1].rgbBytes, backBuild.expectedEnhancedRgb);
    }
  });

  it("3.2 in Standard mode with PDF source, bypasses raw vector Form XObject when enhancements are active", async () => {
    // Create a genuine vector source PDF
    const srcDoc = await PDFDocument.create();
    const srcPage = srcDoc.addPage([595.28, 841.89]);
    srcPage.drawText("ORIGINAL UNENHANCED VECTOR TEXT", { x: 100, y: 180, size: 12 });
    const srcPdfBytes = await srcDoc.save();

    const source = {
      file: {
        name: "aadhaar.pdf",
        size: srcPdfBytes.length,
        arrayBuffer: async () =>
          srcPdfBytes.buffer.slice(
            srcPdfBytes.byteOffset,
            srcPdfBytes.byteOffset + srcPdfBytes.byteLength
          ),
      },
      fileType: "pdf",
      previewUrl: "blob:mock-pdf",
      dimensions: { width: 4961, height: 7016, aspectRatio: 4961 / 7016 },
      fileSizeFormatted: "5 KB",
      fileName: "aadhaar.pdf",
      pageCount: 1,
      currentPage: 1,
      isLoading: false,
      error: null,
    };

    const frontBuild = buildSideResult({
      side: "front",
      rawRgba: createTestCardRgba(8, 8, "front"),
      enhancements: { ...createDefaultEnhancementSettings(), brightness: 50, contrast: 50 },
    });
    const backBuild = buildSideResult({
      side: "back",
      rawRgba: createTestCardRgba(8, 8, "back"),
      enhancements: { brightness: 0, contrast: 0, saturation: 0, sharpness: 0, grayscale: false, invert: false },
    });

    const layout = createDefaultPrintLayoutSettings();
    const { paperLayout } = resolvePrintStudioLayout({
      mode: "front-only",
      arrangement: "vertical",
      layout,
      front: frontBuild.side,
      back: backBuild.side,
      isSingleSided: true,
    });

    const pdfRes = await generatePrintReadyPdf({
      paperLayout,
      front: frontBuild.side,
      back: backBuild.side,
      isSingleSided: true,
      source,
      pipelineMode: "standard",
      dpi: 300,
    });

    const embeddedImages = await extractEmbeddedPdfImageStreams(
      new Uint8Array(await pdfRes.blob.arrayBuffer())
    );
    assert.equal(embeddedImages.length, 1);
    assert.deepEqual(embeddedImages[0].rgbBytes, frontBuild.expectedEnhancedRgb);
  });

  it("3.3 in Standard mode with PDF source and all enhancements zeroed (inactive), preserves vector PDF output", async () => {
    const srcDoc = await PDFDocument.create();
    const srcPage = srcDoc.addPage([595.28, 841.89]);
    srcPage.drawText("SELECTABLE VECTOR AADHAAR", { x: 100, y: 180, size: 12 });
    const srcPdfBytes = await srcDoc.save();

    const source = {
      file: {
        name: "aadhaar.pdf",
        size: srcPdfBytes.length,
        arrayBuffer: async () =>
          srcPdfBytes.buffer.slice(
            srcPdfBytes.byteOffset,
            srcPdfBytes.byteOffset + srcPdfBytes.byteLength
          ),
      },
      fileType: "pdf",
      previewUrl: "blob:mock-pdf",
      dimensions: { width: 4961, height: 7016, aspectRatio: 4961 / 7016 },
      fileSizeFormatted: "5 KB",
      fileName: "aadhaar.pdf",
      pageCount: 1,
      currentPage: 1,
      isLoading: false,
      error: null,
    };

    const neutral = {
      brightness: 0,
      contrast: 0,
      saturation: 0,
      sharpness: 0,
      grayscale: false,
      invert: false,
    };

    const frontBuild = buildSideResult({
      side: "front",
      rawRgba: createTestCardRgba(8, 8, "front"),
      enhancements: neutral,
      includeEnhancedBlob: false,
    });
    frontBuild.side.crop = {
      x: Math.round(0.0796 * 4961),
      y: Math.round(0.7224 * 7016),
      width: Math.round((0.4922 - 0.0796) * 4961),
      height: Math.round((0.9261 - 0.7224) * 7016),
    };

    const backBuild = buildSideResult({
      side: "back",
      rawRgba: createTestCardRgba(8, 8, "back"),
      enhancements: neutral,
      includeEnhancedBlob: false,
    });

    const layout = createDefaultPrintLayoutSettings();
    const { paperLayout } = resolvePrintStudioLayout({
      mode: "front-only",
      arrangement: "vertical",
      layout,
      front: frontBuild.side,
      back: backBuild.side,
      isSingleSided: true,
    });

    const pdfRes = await generatePrintReadyPdf({
      paperLayout,
      front: frontBuild.side,
      back: backBuild.side,
      isSingleSided: true,
      source,
      pipelineMode: "standard",
      dpi: 300,
    });

    const pdfBytes = new Uint8Array(await pdfRes.blob.arrayBuffer());
    const task = pdfjs.getDocument({ data: pdfBytes });
    const loaded = await task.promise;
    const page = await loaded.getPage(1);
    const textContent = await page.getTextContent();
    const text = textContent.items.map((i) => i.str).join(" ");
    assert.ok(text.includes("SELECTABLE VECTOR AADHAAR"));
  });
});

describe("PDF ENHANCEMENT PRESERVATION: 4. Stale / Pending Async Enhancement Recovery", () => {
  it("4.1 ignores stale enhancedBlob when enhancements were reset to neutral (0,0,0,0,false,false)", async () => {
    const rawRgba = createTestCardRgba(8, 8, "front");
    const staleEnh = {
      brightness: 80,
      contrast: 80,
      saturation: 80,
      sharpness: 80,
      grayscale: true,
      invert: true,
    };
    const neutral = {
      brightness: 0,
      contrast: 0,
      saturation: 0,
      sharpness: 0,
      grayscale: false,
      invert: false,
    };

    const staleEnhancedPng = encodeRgbaToPng(
      applyPixelEnhancements(rawRgba, 8, 8, staleEnh),
      8,
      8
    );

    const { side: front, rawRgb } = buildSideResult({
      side: "front",
      rawRgba,
      enhancements: neutral,
      includeEnhancedBlob: false,
    });
    // Simulate a lingering stale enhancedBlob when enhancements are neutral
    front.enhancedBlob = new Blob([staleEnhancedPng], { type: "image/png" });

    const { side: back } = buildSideResult({
      side: "back",
      rawRgba: createTestCardRgba(8, 8, "back"),
      enhancements: neutral,
      includeEnhancedBlob: false,
    });

    const layout = createDefaultPrintLayoutSettings();
    const { paperLayout } = resolvePrintStudioLayout({
      mode: "front-only",
      arrangement: "vertical",
      layout,
      front,
      back,
    });

    const pdfRes = await generatePrintReadyPdf({
      paperLayout,
      front,
      back,
      pipelineMode: "experimental-png-600",
      dpi: 600,
    });

    const embeddedImages = await extractEmbeddedPdfImageStreams(
      new Uint8Array(await pdfRes.blob.arrayBuffer())
    );
    assert.equal(embeddedImages.length, 1);
    assert.deepEqual(embeddedImages[0].rgbBytes, rawRgb);
  });

  it("4.2 re-renders enhanced PNG on-demand when enhancedSettingsSnapshot mismatches current enhancements (e.g. during 35ms debounce)", async () => {
    const width = 4;
    const height = 4;
    const rawRgba = createTestCardRgba(width, height, "front");
    const staleEnh = {
      brightness: -50,
      contrast: 10,
      saturation: 0,
      sharpness: 0,
      grayscale: false,
      invert: false,
    };
    const latestEnh = {
      brightness: 55,
      contrast: 45,
      saturation: 25,
      sharpness: 40,
      grayscale: false,
      invert: true,
    };

    const expectedEnhancedRgba = applyPixelEnhancements(rawRgba, width, height, latestEnh);
    const expectedRgb = rgbaToRgbBytes(expectedEnhancedRgba);

    const { side: front } = buildSideResult({
      side: "front",
      rawRgba,
      width,
      height,
      enhancements: staleEnh,
      includeEnhancedBlob: true,
      snapshotOverride: staleEnh,
    });
    // Simulate user updating slider to latestEnh right before 35ms debounce renders new enhancedBlob
    front.enhancements = latestEnh;

    // Mock OffscreenCanvas + createImageBitmap for Node test environment
    const origOffscreenCanvas = globalThis.OffscreenCanvas;
    const origCreateImageBitmap = globalThis.createImageBitmap;

    class MockOffscreenCanvas {
      constructor(w, h) {
        this.width = w;
        this.height = h;
        this._data = new Uint8ClampedArray(w * h * 4);
      }
      getContext() {
        const self = this;
        return {
          imageSmoothingEnabled: true,
          imageSmoothingQuality: "high",
          drawImage(src) {
            self._data.set(src._rgba);
          },
          getImageData() {
            return { data: new Uint8ClampedArray(self._data) };
          },
          putImageData(imgData) {
            self._data.set(imgData.data);
          },
        };
      }
      async convertToBlob() {
        return new Blob([encodeRgbaToPng(this._data, this.width, this.height)], {
          type: "image/png",
        });
      }
    }

    globalThis.OffscreenCanvas = MockOffscreenCanvas;
    globalThis.createImageBitmap = async () => ({
      width,
      height,
      _rgba: rawRgba,
      close() {},
    });

    try {
      const resolvedBytes = await resolveSideExportPngBytes(front);
      assert.ok(resolvedBytes);

      const { side: back } = buildSideResult({
        side: "back",
        rawRgba: createTestCardRgba(width, height, "back"),
        width,
        height,
        enhancements: staleEnh,
      });

      const layout = createDefaultPrintLayoutSettings();
      const { paperLayout } = resolvePrintStudioLayout({
        mode: "front-only",
        arrangement: "vertical",
        layout,
        front,
        back,
      });

      const pdfRes = await generatePrintReadyPdf({
        paperLayout,
        front,
        back,
        pipelineMode: "experimental-png-600",
        dpi: 600,
      });

      const embeddedImages = await extractEmbeddedPdfImageStreams(
        new Uint8Array(await pdfRes.blob.arrayBuffer())
      );
      assert.equal(embeddedImages.length, 1);
      assert.deepEqual(embeddedImages[0].rgbBytes, expectedRgb);
    } finally {
      globalThis.OffscreenCanvas = origOffscreenCanvas;
      globalThis.createImageBitmap = origCreateImageBitmap;
    }
  });
});
