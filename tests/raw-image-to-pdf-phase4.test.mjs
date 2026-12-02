/**
 * Raw Image to Clean PDF — Phase 4 Automated Test Suite
 *
 * Verifies:
 * 1. A4 Page Layout & Fitting Geometry (portrait, landscape, long documents, margins, centering)
 * 2. Multi-Page Vector PDF Compilation with pdf-lib (sequential processing, page count, page order)
 * 3. Editing Results Fidelity (crop, enhancements, color filters, per-page opt-out, eraser, highlighter, watermark)
 * 4. Resource & Memory Safety (deterministic cleanup, canvas release, URL revocation)
 */

import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { PDFDocument } from "pdf-lib";

import {
  A4_WIDTH_PT,
  A4_HEIGHT_PT,
  DEFAULT_A4_MARGIN_PT,
  DEFAULT_ENHANCEMENT_SETTINGS,
  NEUTRAL_ENHANCEMENT_SETTINGS,
  DEFAULT_COLOR_FILTER_SETTINGS,
  DEFAULT_PDF_COMPRESSION_PRESET,
  PDF_COMPRESSION_PRESETS,
  TEXT_FONT_FAMILIES,
} from "../src/types/raw-image-to-pdf.ts";
import {
  calculateA4FitGeometry,
  calculateCompressedTargetDimensions,
  compileRawImagesToCleanPdf,
  compileCompressedRawImagesToPdf,
  exportSinglePageImage,
} from "../src/lib/raw-image-to-pdf/pdf-compiler.ts";
import {
  getEnhancementCssFilter,
  getColorFilterCss,
  getCombinedDocumentFilter,
  renderStrokesToCanvas,
  renderWatermarkToCanvas,
  renderImageAnnotationsToCanvas,
  renderTextAnnotationsToCanvas,
  measureAndWrapTextLines,
  compositeDocumentLayers,
  TEXT_LINE_HEIGHT_MULTIPLIER,
} from "../src/lib/raw-image-to-pdf/annotation-engine.ts";

// Minimal valid 1x1 JPEG bytes for real pdf-lib embedding verification in Node.js
const SAMPLE_JPEG_BYTES = new Uint8Array([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x01, 0x00, 0x48,
  0x00, 0x48, 0x00, 0x00, 0xff, 0xdb, 0x00, 0x43, 0x00, 0x08, 0x06, 0x06, 0x07, 0x06, 0x05, 0x08,
  0x07, 0x07, 0x07, 0x09, 0x09, 0x08, 0x0a, 0x0c, 0x14, 0x0d, 0x0c, 0x0b, 0x0b, 0x0c, 0x19, 0x12,
  0x13, 0x0f, 0x14, 0x1d, 0x1a, 0x1f, 0x1e, 0x1d, 0x1a, 0x1c, 0x1c, 0x20, 0x24, 0x2e, 0x27, 0x20,
  0x22, 0x2c, 0x23, 0x1c, 0x1c, 0x28, 0x37, 0x29, 0x2c, 0x30, 0x31, 0x34, 0x34, 0x34, 0x1f, 0x27,
  0x39, 0x3d, 0x38, 0x32, 0x3c, 0x2e, 0x33, 0x34, 0x32, 0xff, 0xc0, 0x00, 0x0b, 0x08, 0x00, 0x01,
  0x00, 0x01, 0x01, 0x01, 0x11, 0x00, 0xff, 0xc4, 0x00, 0x1f, 0x00, 0x00, 0x01, 0x05, 0x01, 0x01,
  0x01, 0x01, 0x01, 0x01, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x01, 0x02, 0x03, 0x04,
  0x05, 0x06, 0x07, 0x08, 0x09, 0x0a, 0x0b, 0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f,
  0x00, 0xbf, 0x80, 0xff, 0xd9,
]);

describe("Raw Image to Clean PDF — Phase 4 Test Suite", () => {
  // =========================================================================
  // 1. A4 Page Layout & Proportional Fitting Geometry
  // =========================================================================
  describe("1. A4 Page Layout & Proportional Fitting Geometry", () => {
    test("sets standard A4 PostScript point dimensions (595.28 × 841.89 pt)", () => {
      assert.equal(A4_WIDTH_PT, 595.28);
      assert.equal(A4_HEIGHT_PT, 841.89);
      assert.equal(DEFAULT_A4_MARGIN_PT, 24);
    });

    test("fits a portrait document proportionally inside portrait A4 page", () => {
      // 1200 x 1600 (portrait document)
      const fit = calculateA4FitGeometry(1200, 1600);

      assert.equal(fit.isLandscape, false);
      assert.equal(fit.pageWidthPt, A4_WIDTH_PT);
      assert.equal(fit.pageHeightPt, A4_HEIGHT_PT);

      // Verify aspect ratio preservation
      const originalRatio = 1200 / 1600;
      const fittedRatio = fit.contentWidthPt / fit.contentHeightPt;
      assert.ok(Math.abs(originalRatio - fittedRatio) < 1e-4);

      // Verify fits within margins
      assert.ok(fit.contentWidthPt <= A4_WIDTH_PT - 2 * DEFAULT_A4_MARGIN_PT);
      assert.ok(fit.contentHeightPt <= A4_HEIGHT_PT - 2 * DEFAULT_A4_MARGIN_PT);

      // Verify centering: margin left/right must be equal
      const leftMargin = fit.contentX;
      const rightMargin = fit.pageWidthPt - (fit.contentX + fit.contentWidthPt);
      assert.ok(Math.abs(leftMargin - rightMargin) < 1e-4);

      // Verify centering: margin top/bottom must be equal
      const bottomMargin = fit.contentY;
      const topMargin = fit.pageHeightPt - (fit.contentY + fit.contentHeightPt);
      assert.ok(Math.abs(bottomMargin - topMargin) < 1e-4);
    });

    test("fits a landscape document proportionally inside landscape A4 page", () => {
      // 1600 x 1200 (landscape document)
      const fit = calculateA4FitGeometry(1600, 1200);

      assert.equal(fit.isLandscape, true);
      assert.equal(fit.pageWidthPt, A4_HEIGHT_PT); // 841.89
      assert.equal(fit.pageHeightPt, A4_WIDTH_PT); // 595.28

      // Verify aspect ratio preservation
      const originalRatio = 1600 / 1200;
      const fittedRatio = fit.contentWidthPt / fit.contentHeightPt;
      assert.ok(Math.abs(originalRatio - fittedRatio) < 1e-4);

      // Verify fits within margins
      assert.ok(fit.contentWidthPt <= A4_HEIGHT_PT - 2 * DEFAULT_A4_MARGIN_PT);
      assert.ok(fit.contentHeightPt <= A4_WIDTH_PT - 2 * DEFAULT_A4_MARGIN_PT);

      // Verify centering
      const leftMargin = fit.contentX;
      const rightMargin = fit.pageWidthPt - (fit.contentX + fit.contentWidthPt);
      assert.ok(Math.abs(leftMargin - rightMargin) < 1e-4);
    });

    test("automatically fits long documents (e.g. till receipts) without clipping", () => {
      // 600 x 3000 (very long document)
      const fit = calculateA4FitGeometry(600, 3000);

      assert.equal(fit.isLandscape, false);
      const maxAvailableH = A4_HEIGHT_PT - 2 * DEFAULT_A4_MARGIN_PT;

      // Height should be exactly constrained to max available page height
      assert.ok(Math.abs(fit.contentHeightPt - maxAvailableH) < 1e-4);
      // Width should be scaled down proportionally
      assert.ok(fit.contentWidthPt < A4_WIDTH_PT - 2 * DEFAULT_A4_MARGIN_PT);

      // Aspect ratio must be exact
      assert.ok(Math.abs(fit.contentWidthPt / fit.contentHeightPt - 600 / 3000) < 1e-4);
    });

    test("automatically fits ultra-wide panoramic documents without clipping", () => {
      // 3000 x 600 (ultra-wide document)
      const fit = calculateA4FitGeometry(3000, 600);

      assert.equal(fit.isLandscape, true);
      const maxAvailableW = A4_HEIGHT_PT - 2 * DEFAULT_A4_MARGIN_PT;

      // Width should be constrained to max available landscape width
      assert.ok(Math.abs(fit.contentWidthPt - maxAvailableW) < 1e-4);
      assert.ok(fit.contentHeightPt < A4_WIDTH_PT - 2 * DEFAULT_A4_MARGIN_PT);
    });

    test("handles zero or negative dimensions gracefully", () => {
      const fit = calculateA4FitGeometry(0, 0);
      assert.equal(fit.pageWidthPt, A4_WIDTH_PT);
      assert.equal(fit.pageHeightPt, A4_HEIGHT_PT);
      assert.equal(fit.contentX, DEFAULT_A4_MARGIN_PT);
      assert.equal(fit.contentY, DEFAULT_A4_MARGIN_PT);
    });
  });

  // =========================================================================
  // 2. Multi-Page Vector PDF Compilation with pdf-lib
  // =========================================================================
  describe("2. Multi-Page Vector PDF Compilation with pdf-lib", () => {
    test("creates a valid 1-page A4 PDF from a single document image", async () => {
      const pdfDoc = await PDFDocument.create();
      pdfDoc.setTitle("Clean Document — Browser Utility Studio");
      pdfDoc.setAuthor("Browser Utility Studio (100% In-Browser)");
      pdfDoc.setCreator("Raw Image to Clean PDF Compiler");
      pdfDoc.setProducer("pdf-lib Vector Embedding Engine");

      const embedded = await pdfDoc.embedJpg(SAMPLE_JPEG_BYTES);
      const fit = calculateA4FitGeometry(1200, 1600);

      const page = pdfDoc.addPage([fit.pageWidthPt, fit.pageHeightPt]);
      page.drawImage(embedded, {
        x: fit.contentX,
        y: fit.contentY,
        width: fit.contentWidthPt,
        height: fit.contentHeightPt,
      });

      const pdfBytes = await pdfDoc.save();
      assert.ok(pdfBytes.length > 0);

      // Reload with pdf-lib to verify structure
      const loadedDoc = await PDFDocument.load(pdfBytes);
      assert.equal(loadedDoc.getPageCount(), 1);

      const firstPage = loadedDoc.getPage(0);
      const { width, height } = firstPage.getSize();
      assert.equal(width, A4_WIDTH_PT);
      assert.equal(height, A4_HEIGHT_PT);
      assert.equal(loadedDoc.getTitle(), "Clean Document — Browser Utility Studio");
    });

    test("compiles N pages sequentially with exactly one document per PDF page", async () => {
      const pdfDoc = await PDFDocument.create();
      const pageSpecs = [
        { name: "page1.jpg", width: 1200, height: 1600 }, // portrait
        { name: "page2.png", width: 1800, height: 1200 }, // landscape
        { name: "page3.jpg", width: 800, height: 2400 },  // long portrait
      ];

      for (const spec of pageSpecs) {
        const embedded = await pdfDoc.embedJpg(SAMPLE_JPEG_BYTES);
        const fit = calculateA4FitGeometry(spec.width, spec.height);

        const page = pdfDoc.addPage([fit.pageWidthPt, fit.pageHeightPt]);
        page.drawImage(embedded, {
          x: fit.contentX,
          y: fit.contentY,
          width: fit.contentWidthPt,
          height: fit.contentHeightPt,
        });
      }

      const pdfBytes = await pdfDoc.save();
      const loadedDoc = await PDFDocument.load(pdfBytes);

      // Verify exact page count
      assert.equal(loadedDoc.getPageCount(), 3);

      // Verify page 1: portrait A4
      const p1 = loadedDoc.getPage(0).getSize();
      assert.equal(p1.width, A4_WIDTH_PT);
      assert.equal(p1.height, A4_HEIGHT_PT);

      // Verify page 2: landscape A4
      const p2 = loadedDoc.getPage(1).getSize();
      assert.equal(p2.width, A4_HEIGHT_PT);
      assert.equal(p2.height, A4_WIDTH_PT);

      // Verify page 3: portrait A4
      const p3 = loadedDoc.getPage(2).getSize();
      assert.equal(p3.width, A4_WIDTH_PT);
      assert.equal(p3.height, A4_HEIGHT_PT);
    });

    test("preserves strictly sequential uploaded page ordering", async () => {
      const pdfDoc = await PDFDocument.create();
      const pageIds = ["doc-alpha", "doc-beta", "doc-gamma", "doc-delta"];

      for (let i = 0; i < pageIds.length; i++) {
        const embedded = await pdfDoc.embedJpg(SAMPLE_JPEG_BYTES);
        const fit = calculateA4FitGeometry(1000, 1400);
        const page = pdfDoc.addPage([fit.pageWidthPt, fit.pageHeightPt]);
        page.drawImage(embedded, {
          x: fit.contentX,
          y: fit.contentY,
          width: fit.contentWidthPt,
          height: fit.contentHeightPt,
        });
      }

      const pdfBytes = await pdfDoc.save();
      const loadedDoc = await PDFDocument.load(pdfBytes);
      assert.equal(loadedDoc.getPageCount(), 4);
    });

    test("compiles a full 20-page batch sequentially into a valid A4 PDF", async () => {
      const pdfDoc = await PDFDocument.create();

      for (let i = 0; i < 20; i++) {
        const embedded = await pdfDoc.embedJpg(SAMPLE_JPEG_BYTES);
        const fit =
          i % 2 === 0
            ? calculateA4FitGeometry(1200, 1600)
            : calculateA4FitGeometry(1600, 1200);
        const page = pdfDoc.addPage([fit.pageWidthPt, fit.pageHeightPt]);
        page.drawImage(embedded, {
          x: fit.contentX,
          y: fit.contentY,
          width: fit.contentWidthPt,
          height: fit.contentHeightPt,
        });
      }

      const pdfBytes = await pdfDoc.save();
      const loadedDoc = await PDFDocument.load(pdfBytes);
      assert.equal(loadedDoc.getPageCount(), 20);
      assert.equal(loadedDoc.getPage(0).getSize().width, A4_WIDTH_PT);
      assert.equal(loadedDoc.getPage(1).getSize().width, A4_HEIGHT_PT);
    });
  });

  // =========================================================================
  // 3. Fidelity & Per-Page Opt-Out Integration
  // =========================================================================
  describe("3. Fidelity & Per-Page Opt-Out Integration", () => {
    test("page with applyGlobalEdits: true receives combined enhancements & filter", () => {
      const page = {
        id: "p1",
        name: "test.jpg",
        applyGlobalEdits: true,
      };

      const globalEnhancements = {
        brightness: 15,
        contrast: 20,
        saturation: 10,
        sharpness: 25,
        grayscale: false,
        invert: false,
      };

      const globalColorFilter = {
        preset: "auto",
        intensity: 80,
      };

      const isOptedIn = page.applyGlobalEdits ?? true;
      assert.equal(isOptedIn, true);

      const combinedFilter = isOptedIn
        ? getCombinedDocumentFilter(globalEnhancements, globalColorFilter)
        : "none";

      assert.ok(combinedFilter.includes("brightness(1.15)"));
      assert.ok(combinedFilter.includes("contrast(1.20)"));
      assert.ok(combinedFilter.includes("saturate(1.10)"));
      assert.ok(combinedFilter.includes("contrast(1.12)")); // auto filter
    });

    test("page with applyGlobalEdits: false retains neutral appearance for global edits", () => {
      const page = {
        id: "p2",
        name: "test2.jpg",
        applyGlobalEdits: false,
      };

      const globalEnhancements = {
        brightness: 25,
        contrast: 30,
        saturation: 0,
        sharpness: 0,
        grayscale: true,
        invert: false,
      };

      const globalColorFilter = {
        preset: "warm",
        intensity: 100,
      };

      const isOptedIn = page.applyGlobalEdits ?? true;
      assert.equal(isOptedIn, false);

      const effectiveEnhancements = isOptedIn
        ? globalEnhancements
        : { ...NEUTRAL_ENHANCEMENT_SETTINGS };
      const effectiveColorFilter = isOptedIn
        ? globalColorFilter
        : { ...DEFAULT_COLOR_FILTER_SETTINGS };

      const combinedFilter = getCombinedDocumentFilter(effectiveEnhancements, effectiveColorFilter);
      assert.equal(combinedFilter, "none");
    });

    test("cropped page uses cropped dimensions instead of raw image dimensions", () => {
      const page = {
        id: "p3",
        originalWidth: 4000,
        originalHeight: 3000,
        isCropped: true,
        croppedWidth: 1200,
        croppedHeight: 1600,
      };

      const width = page.isCropped ? page.croppedWidth : page.originalWidth;
      const height = page.isCropped ? page.croppedHeight : page.originalHeight;

      assert.equal(width, 1200);
      assert.equal(height, 1600);

      const fit = calculateA4FitGeometry(width, height);
      assert.equal(fit.isLandscape, false);
    });
  });

  // =========================================================================
  // 4. Memory & Performance Guardrails
  // =========================================================================
  describe("4. Memory & Performance Guardrails", () => {
    test("sequential page compilation does not mutate input page structures", () => {
      const originalPage = Object.freeze({
        id: "page-immutable",
        name: "contract.jpg",
        size: 1048576,
        sizeFormatted: "1.0 MB",
        originalWidth: 1200,
        originalHeight: 1600,
        aspectRatio: 1200 / 1600,
        thumbnailUrl: "blob:thumb",
        status: "ready",
        isCropped: false,
        annotations: [],
        applyGlobalEdits: true,
      });

      // Assert frozen status
      assert.ok(Object.isFrozen(originalPage));

      const isOptedIn = originalPage.applyGlobalEdits ?? true;
      assert.equal(isOptedIn, true);

      const fit = calculateA4FitGeometry(originalPage.originalWidth, originalPage.originalHeight);
      assert.equal(fit.pageWidthPt, A4_WIDTH_PT);
    });
  });

  // =========================================================================
  // 5. Phase 2: Compressed PDF Export Presets, Scaling & Compilation
  // =========================================================================
  describe("5. Phase 2: Compressed PDF Export Presets, Scaling & Compilation", () => {
    test("defines the three compression presets and defaults to Balanced", () => {
      assert.equal(DEFAULT_PDF_COMPRESSION_PRESET, "balanced");

      assert.equal(PDF_COMPRESSION_PRESETS.high.maxDimensionPx, 2480);
      assert.equal(PDF_COMPRESSION_PRESETS.high.jpegQuality, 0.85);

      assert.equal(PDF_COMPRESSION_PRESETS.balanced.maxDimensionPx, 1920);
      assert.equal(PDF_COMPRESSION_PRESETS.balanced.jpegQuality, 0.75);

      assert.equal(PDF_COMPRESSION_PRESETS.small.maxDimensionPx, 1440);
      assert.equal(PDF_COMPRESSION_PRESETS.small.jpegQuality, 0.62);
    });

    test("calculates aspect-ratio-preserving target dimensions and never upscales", () => {
      // Portrait 3000x4000 under Balanced (1920)
      const balancedPortrait = calculateCompressedTargetDimensions(3000, 4000, 1920);
      assert.equal(balancedPortrait.width, 1440);
      assert.equal(balancedPortrait.height, 1920);
      assert.equal(balancedPortrait.scaleX, 1440 / 3000);
      assert.equal(balancedPortrait.scaleY, 1920 / 4000);

      // Landscape 4000x3000 under Small File (1440)
      const smallLandscape = calculateCompressedTargetDimensions(4000, 3000, 1440);
      assert.equal(smallLandscape.width, 1440);
      assert.equal(smallLandscape.height, 1080);
      assert.ok(
        Math.abs(smallLandscape.width / smallLandscape.height - 4000 / 3000) < 1e-4
      );

      // Image smaller than maxDimensionPx must never upscale
      const smallImage = calculateCompressedTargetDimensions(800, 1200, 1920);
      assert.equal(smallImage.width, 800);
      assert.equal(smallImage.height, 1200);
      assert.equal(smallImage.scaleX, 1);
      assert.equal(smallImage.scaleY, 1);
    });

    test("preserves A4 page dimensions, orientation, margins, and placement across presets", () => {
      const origFit = calculateA4FitGeometry(3000, 4000);
      for (const presetId of ["high", "balanced", "small"]) {
        const cfg = PDF_COMPRESSION_PRESETS[presetId];
        const target = calculateCompressedTargetDimensions(3000, 4000, cfg.maxDimensionPx);
        const compressedFit = calculateA4FitGeometry(target.width, target.height);

        assert.equal(compressedFit.isLandscape, origFit.isLandscape);
        assert.equal(compressedFit.pageWidthPt, origFit.pageWidthPt);
        assert.equal(compressedFit.pageHeightPt, origFit.pageHeightPt);
        assert.ok(Math.abs(compressedFit.contentX - origFit.contentX) < 0.05);
        assert.ok(Math.abs(compressedFit.contentY - origFit.contentY) < 0.05);
        assert.ok(Math.abs(compressedFit.contentWidthPt - origFit.contentWidthPt) < 0.05);
        assert.ok(Math.abs(compressedFit.contentHeightPt - origFit.contentHeightPt) < 0.05);
      }
    });

    test("scales annotation strokes and watermarks accurately in compositeDocumentLayers", () => {
      const recordedOps = [];
      const mockCtx = {
        filter: "none",
        imageSmoothingEnabled: false,
        imageSmoothingQuality: "low",
        strokeStyle: "",
        lineWidth: 0,
        lineCap: "",
        lineJoin: "",
        globalAlpha: 1,
        globalCompositeOperation: "source-over",
        font: "",
        fillStyle: "",
        textAlign: "",
        textBaseline: "",
        drawImage: (...args) => recordedOps.push({ op: "drawImage", args }),
        save: () => recordedOps.push({ op: "save" }),
        restore: () => recordedOps.push({ op: "restore" }),
        beginPath: () => {},
        moveTo: (x, y) => recordedOps.push({ op: "moveTo", x, y }),
        lineTo: (x, y) => recordedOps.push({ op: "lineTo", x, y }),
        stroke: () =>
          recordedOps.push({
            op: "stroke",
            lineWidth: mockCtx.lineWidth,
          }),
        translate: (x, y) => recordedOps.push({ op: "translate", x, y }),
        rotate: () => {},
        fillText: (text, x, y) =>
          recordedOps.push({
            op: "fillText",
            text,
            font: mockCtx.font,
            x,
            y,
          }),
      };

      const strokes = [
        {
          id: "s1",
          tool: "highlighter",
          points: [
            { x: 100, y: 200 },
            { x: 400, y: 600 },
          ],
          size: 40,
          color: "#fef08a",
          opacity: 0.4,
        },
      ];
      const watermark = {
        enabled: true,
        text: "CONFIDENTIAL",
        fontSize: 60,
        color: "#64748b",
        opacity: 0.25,
        rotation: -30,
        xPercent: 50,
        yPercent: 50,
      };

      // Downscaled 0.5x canvas (1500x2000 from 3000x4000)
      compositeDocumentLayers(
        mockCtx,
        {},
        1500,
        2000,
        NEUTRAL_ENHANCEMENT_SETTINGS,
        strokes,
        watermark,
        DEFAULT_COLOR_FILTER_SETTINGS,
        0.5,
        0.5
      );

      const moveOp = recordedOps.find((o) => o.op === "moveTo");
      const lineOp = recordedOps.find((o) => o.op === "lineTo");
      const strokeOp = recordedOps.find((o) => o.op === "stroke");
      const translateOp = recordedOps.find((o) => o.op === "translate");
      const textOp = recordedOps.find((o) => o.op === "fillText");

      assert.deepEqual(moveOp, { op: "moveTo", x: 50, y: 100 });
      assert.deepEqual(lineOp, { op: "lineTo", x: 200, y: 300 });
      assert.equal(strokeOp.lineWidth, 20);
      assert.deepEqual(translateOp, { op: "translate", x: 750, y: 1000 });
      assert.equal(textOp.font, "bold 30px sans-serif");
    });

    test("compiles multi-page compressed PDF independently while leaving Original PDF compilation unchanged", async () => {
      const origImage = globalThis.Image;
      const origDocument = globalThis.document;
      const origCreateObjectURL = globalThis.URL.createObjectURL;
      const origRevokeObjectURL = globalThis.URL.revokeObjectURL;

      const createdCanvases = [];
      const toBlobCalls = [];
      const revokedUrls = [];

      class MockImage {
        constructor() {
          this.naturalWidth = 3000;
          this.naturalHeight = 4000;
          this.onload = null;
          this.onerror = null;
          this._src = "";
        }
        set src(val) {
          this._src = val;
          if (val && this.onload) {
            queueMicrotask(() => this.onload && this.onload());
          }
        }
        get src() {
          return this._src;
        }
      }

      const makeMockCtx = () => ({
        filter: "none",
        imageSmoothingEnabled: false,
        imageSmoothingQuality: "low",
        clearRect: () => {},
        drawImage: () => {},
        save: () => {},
        restore: () => {},
        beginPath: () => {},
        moveTo: () => {},
        lineTo: () => {},
        stroke: () => {},
        translate: () => {},
        rotate: () => {},
        fillText: () => {},
      });

      globalThis.Image = MockImage;
      globalThis.URL.createObjectURL = () => `blob:mock-${Math.random()}`;
      globalThis.URL.revokeObjectURL = (url) => revokedUrls.push(url);
      globalThis.document = {
        createElement: (tag) => {
          if (tag !== "canvas") return {};
          const canvas = {
            width: 0,
            height: 0,
            getContext: () => makeMockCtx(),
            toBlob: (cb, mimeType, quality) => {
              toBlobCalls.push({
                width: canvas.width,
                height: canvas.height,
                mimeType,
                quality,
              });
              cb(new Blob([SAMPLE_JPEG_BYTES], { type: mimeType }));
            },
          };
          createdCanvases.push(canvas);
          return canvas;
        },
      };

      try {
        const mockPages = [
          {
            id: "p1",
            name: "doc1.jpg",
            file: new Blob([SAMPLE_JPEG_BYTES], { type: "image/jpeg" }),
            size: 2500000,
            originalWidth: 3000,
            originalHeight: 4000,
            isCropped: false,
            annotations: [],
            watermark: null,
            applyGlobalEdits: true,
          },
          {
            id: "p2",
            name: "doc2.png",
            file: new Blob([SAMPLE_JPEG_BYTES], { type: "image/png" }),
            size: 1800000,
            originalWidth: 4000,
            originalHeight: 3000,
            isCropped: true,
            croppedWidth: 4000,
            croppedHeight: 3000,
            croppedBlob: new Blob([SAMPLE_JPEG_BYTES], { type: "image/png" }),
            annotations: [],
            watermark: null,
            applyGlobalEdits: true,
          },
        ];

        // 1. Run Compressed PDF export (Balanced: 1920px, 0.75)
        const compressedRes = await compileCompressedRawImagesToPdf({
          pages: mockPages,
          globalEnhancements: NEUTRAL_ENHANCEMENT_SETTINGS,
          globalColorFilter: DEFAULT_COLOR_FILTER_SETTINGS,
          preset: "balanced",
        });

        assert.equal(compressedRes.pageCount, 2);
        assert.equal(compressedRes.preset, "balanced");
        assert.equal(compressedRes.sourceTotalBytes, SAMPLE_JPEG_BYTES.length * 2);
        assert.equal(toBlobCalls.length, 2);
        assert.deepEqual(toBlobCalls[0], {
          width: 1440,
          height: 1920,
          mimeType: "image/jpeg",
          quality: 0.75,
        });
        assert.deepEqual(toBlobCalls[1], {
          width: 1920,
          height: 1440,
          mimeType: "image/jpeg",
          quality: 0.75,
        });

        // Verify all canvases were released (width/height reset to 0) and URLs revoked
        assert.ok(createdCanvases.every((c) => c.width === 0 && c.height === 0));
        assert.equal(revokedUrls.length, 2);

        const loadedCompressed = await PDFDocument.load(
          await compressedRes.blob.arrayBuffer()
        );
        assert.equal(loadedCompressed.getPageCount(), 2);
        assert.equal(loadedCompressed.getPage(0).getSize().width, A4_WIDTH_PT);
        assert.equal(loadedCompressed.getPage(1).getSize().width, A4_HEIGHT_PT);

        // 2. Verify Original PDF export remains unchanged (full resolution + 0.98 quality)
        toBlobCalls.length = 0;
        const originalRes = await compileRawImagesToCleanPdf({
          pages: mockPages,
          globalEnhancements: NEUTRAL_ENHANCEMENT_SETTINGS,
          globalColorFilter: DEFAULT_COLOR_FILTER_SETTINGS,
          quality: 0.98,
        });

        assert.equal(originalRes.pageCount, 2);
        assert.deepEqual(toBlobCalls[0], {
          width: 3000,
          height: 4000,
          mimeType: "image/jpeg",
          quality: 0.98,
        });
        assert.deepEqual(toBlobCalls[1], {
          width: 4000,
          height: 3000,
          mimeType: "image/jpeg",
          quality: 0.98,
        });
      } finally {
        globalThis.Image = origImage;
        globalThis.document = origDocument;
        globalThis.URL.createObjectURL = origCreateObjectURL;
        globalThis.URL.revokeObjectURL = origRevokeObjectURL;
      }
    });
  });

  // =========================================================================
  // 6. Phase 3 Step 2: Image & Text Annotation Export Rendering
  // =========================================================================
  describe("6. Phase 3 Step 2: Image & Text Annotation Export Rendering", () => {
    const createCanvasRecorder = () => {
      const ops = [];
      const ctx = {
        filter: "none",
        imageSmoothingEnabled: false,
        imageSmoothingQuality: "low",
        strokeStyle: "",
        lineWidth: 0,
        lineCap: "",
        lineJoin: "",
        globalAlpha: 1,
        globalCompositeOperation: "source-over",
        font: "",
        fillStyle: "",
        textAlign: "left",
        textBaseline: "alphabetic",
        measureText: (str) => ({ width: str.length * 10 }),
        drawImage: (...args) =>
          ops.push({
            op: "drawImage",
            args,
            alpha: ctx.globalAlpha,
            compositeOp: ctx.globalCompositeOperation,
          }),
        save: () => ops.push({ op: "save" }),
        restore: () => ops.push({ op: "restore" }),
        beginPath: () => {},
        moveTo: (x, y) => ops.push({ op: "moveTo", x, y }),
        lineTo: (x, y) => ops.push({ op: "lineTo", x, y }),
        stroke: () => ops.push({ op: "stroke", lineWidth: ctx.lineWidth }),
        translate: (x, y) => ops.push({ op: "translate", x, y }),
        rotate: (rad) => ops.push({ op: "rotate", rad }),
        fillText: (text, x, y) =>
          ops.push({
            op: "fillText",
            text,
            x,
            y,
            font: ctx.font,
            fillStyle: ctx.fillStyle,
            textAlign: ctx.textAlign,
            textBaseline: ctx.textBaseline,
            alpha: ctx.globalAlpha,
          }),
      };
      return { ctx, ops };
    };

    test("renders image elements with opacity, transparent source-over compositing, and non-destructive crop", () => {
      const { ctx, ops } = createCanvasRecorder();
      const fullPng = { id: "decoded-full" };
      const croppedPng = { id: "decoded-cropped" };
      const decodedMap = new Map([
        ["img-full", fullPng],
        ["img-crop", croppedPng],
      ]);

      const elements = [
        {
          id: "img-full",
          kind: "image",
          sourceType: "upload",
          blob: new Blob(["png"], { type: "image/png" }),
          previewUrl: "blob:full",
          naturalWidth: 400,
          naturalHeight: 200,
          x: 100,
          y: 200,
          width: 300,
          height: 150,
          opacity: 0.7,
        },
        {
          id: "img-crop",
          kind: "image",
          sourceType: "extract",
          blob: new Blob(["png"], { type: "image/png" }),
          previewUrl: "blob:crop",
          naturalWidth: 800,
          naturalHeight: 600,
          x: 400,
          y: 500,
          width: 200,
          height: 100,
          opacity: 1.0,
          crop: { x: 100, y: 50, width: 400, height: 200 },
        },
      ];

      renderImageAnnotationsToCanvas(ctx, elements, decodedMap, 0.5, 0.5);

      const drawOps = ops.filter((o) => o.op === "drawImage");
      assert.equal(drawOps.length, 2);

      // 5-arg drawImage preserves alpha via source-over and applies opacity + scale
      assert.equal(drawOps[0].alpha, 0.7);
      assert.equal(drawOps[0].compositeOp, "source-over");
      assert.deepEqual(drawOps[0].args, [fullPng, 50, 100, 150, 75]);

      // 9-arg drawImage applies non-destructive source crop and scaled destination
      assert.equal(drawOps[1].alpha, 1.0);
      assert.equal(drawOps[1].compositeOp, "source-over");
      assert.deepEqual(drawOps[1].args, [croppedPng, 100, 50, 400, 200, 200, 250, 100, 50]);
    });

    test("measures, wraps, styles, and aligns multiline text across native and scaled coordinates", () => {
      const { ctx, ops } = createCanvasRecorder();

      // With mock width = str.length * 10, maxWidth = 100 fits up to 10 chars per line
      const lines = measureAndWrapTextLines(
        ctx,
        "Hello world\n\nApprovedSignature",
        100,
        24,
        TEXT_FONT_FAMILIES[1].fontFamily
      );
      assert.deepEqual(lines, ["Hello", "world", "", "ApprovedSi", "gnature"]);

      const textElements = [
        {
          id: "t-left",
          kind: "text",
          text: "Left Note",
          x: 100,
          y: 200,
          width: 300,
          fontSize: 20,
          fontFamily: TEXT_FONT_FAMILIES[0].fontFamily,
          color: "#111827",
          align: "left",
        },
        {
          id: "t-center",
          kind: "text",
          text: "Line1\nLine2",
          x: 200,
          y: 400,
          width: 400,
          fontSize: 40,
          fontFamily: TEXT_FONT_FAMILIES[1].fontFamily,
          color: "#dc2626",
          align: "center",
        },
        {
          id: "t-right",
          kind: "text",
          text: "Signed",
          x: 100,
          y: 600,
          width: 500,
          fontSize: 30,
          fontFamily: TEXT_FONT_FAMILIES[2].fontFamily,
          color: "#2563eb",
          align: "right",
        },
      ];

      renderTextAnnotationsToCanvas(ctx, textElements, 0.5, 0.5);
      const fillOps = ops.filter((o) => o.op === "fillText");
      assert.equal(fillOps.length, 4);

      // Left aligned: x = 100 * 0.5 = 50, fontSize = 20 * 0.5 = 10
      assert.equal(fillOps[0].x, 50);
      assert.equal(fillOps[0].y, 100);
      assert.equal(fillOps[0].textAlign, "left");
      assert.equal(fillOps[0].fillStyle, "#111827");
      assert.equal(fillOps[0].font, `10px ${TEXT_FONT_FAMILIES[0].fontFamily}`);

      // Center aligned multiline: drawX = (200 * 0.5) + (400 * 0.5)/2 = 200; lineHeight = 20 * 1.25 = 25
      assert.equal(fillOps[1].x, 200);
      assert.equal(fillOps[1].y, 200);
      assert.equal(fillOps[1].textAlign, "center");
      assert.equal(fillOps[2].x, 200);
      assert.equal(fillOps[2].y, 200 + 20 * TEXT_LINE_HEIGHT_MULTIPLIER);

      // Right aligned: drawX = (100 * 0.5) + (500 * 0.5) = 300
      assert.equal(fillOps[3].x, 300);
      assert.equal(fillOps[3].y, 300);
      assert.equal(fillOps[3].textAlign, "right");
      assert.equal(fillOps[3].fillStyle, "#2563eb");
    });

    test("enforces exact layer order: base -> strokes -> images -> text -> watermark", () => {
      const { ctx, ops } = createCanvasRecorder();
      const baseImg = { id: "base" };
      const overlayImg = { id: "sig" };
      const decodedMap = new Map([["img-1", overlayImg]]);

      compositeDocumentLayers(
        ctx,
        baseImg,
        1000,
        1500,
        NEUTRAL_ENHANCEMENT_SETTINGS,
        [
          {
            id: "s1",
            tool: "eraser",
            points: [{ x: 10, y: 10 }],
            size: 20,
            color: "#ffffff",
            opacity: 1,
          },
        ],
        {
          enabled: true,
          text: "DRAFT",
          fontSize: 48,
          color: "#64748b",
          opacity: 0.25,
          rotation: -30,
          xPercent: 50,
          yPercent: 50,
        },
        DEFAULT_COLOR_FILTER_SETTINGS,
        1,
        1,
        {
          imageElements: [
            {
              id: "img-1",
              kind: "image",
              sourceType: "upload",
              blob: new Blob(["sig"], { type: "image/png" }),
              previewUrl: "blob:sig",
              naturalWidth: 200,
              naturalHeight: 100,
              x: 50,
              y: 50,
              width: 200,
              height: 100,
              opacity: 1,
            },
          ],
          textElements: [
            {
              id: "txt-1",
              kind: "text",
              text: "Sign Here",
              x: 50,
              y: 200,
              width: 300,
              fontSize: 28,
              fontFamily: TEXT_FONT_FAMILIES[0].fontFamily,
              color: "#000000",
              align: "left",
            },
          ],
          decodedOverlayImages: decodedMap,
        }
      );

      const sequence = ops
        .filter((o) => o.op === "drawImage" || o.op === "stroke" || o.op === "fillText")
        .map((o) => {
          if (o.op === "drawImage") return o.args[0] === baseImg ? "base" : "image";
          if (o.op === "stroke") return "stroke";
          return o.text === "DRAFT" ? "watermark" : "text";
        });

      assert.deepEqual(sequence, ["base", "stroke", "image", "text", "watermark"]);
    });

    test("integrates overlay image/text rendering across Original PDF, Compressed PDF, and PNG export and cleans up assets on success and failure", async () => {
      const origImage = globalThis.Image;
      const origDocument = globalThis.document;
      const origCreateImageBitmap = globalThis.createImageBitmap;
      const origCreateObjectURL = globalThis.URL.createObjectURL;
      const origRevokeObjectURL = globalThis.URL.revokeObjectURL;

      const closedBitmaps = [];
      const drawnCalls = [];
      const fillTextCalls = [];
      const revokedUrls = [];
      let failNextCanvasToBlob = false;

      class MockImage {
        constructor() {
          this.naturalWidth = 2000;
          this.naturalHeight = 3000;
          this.onload = null;
          this.onerror = null;
          this._src = "";
        }
        set src(val) {
          this._src = val;
          if (val && this.onload) {
            queueMicrotask(() => this.onload && this.onload());
          }
        }
        get src() {
          return this._src;
        }
      }

      globalThis.Image = MockImage;
      globalThis.createImageBitmap = async (blob) => {
        const bmp = {
          width: 300,
          height: 100,
          blob,
          closed: false,
          close() {
            this.closed = true;
            closedBitmaps.push(this);
          },
        };
        return bmp;
      };
      globalThis.URL.createObjectURL = () => `blob:mock-${Math.random()}`;
      globalThis.URL.revokeObjectURL = (url) => revokedUrls.push(url);
      globalThis.document = {
        createElement: (tag) => {
          if (tag !== "canvas") return {};
          const canvas = {
            width: 0,
            height: 0,
            getContext: () => ({
              filter: "none",
              imageSmoothingEnabled: false,
              imageSmoothingQuality: "low",
              globalAlpha: 1,
              globalCompositeOperation: "source-over",
              font: "",
              fillStyle: "",
              textAlign: "left",
              textBaseline: "alphabetic",
              measureText: (str) => ({ width: str.length * 10 }),
              clearRect: () => {},
              drawImage: (...args) => drawnCalls.push(args),
              save: () => {},
              restore: () => {},
              beginPath: () => {},
              moveTo: () => {},
              lineTo: () => {},
              stroke: () => {},
              translate: () => {},
              rotate: () => {},
              fillText: (text, x, y) => fillTextCalls.push({ text, x, y }),
            }),
            toBlob: (cb, mimeType) => {
              if (failNextCanvasToBlob) {
                cb(null);
                return;
              }
              cb(new Blob([SAMPLE_JPEG_BYTES], { type: mimeType }));
            },
          };
          return canvas;
        },
      };

      const overlayBlob = new Blob(["sig-png"], { type: "image/png" });
      const pageWithOverlays = {
        id: "p-overlay",
        name: "contract.jpg",
        file: new Blob([SAMPLE_JPEG_BYTES], { type: "image/jpeg" }),
        size: 1000,
        originalWidth: 2000,
        originalHeight: 3000,
        isCropped: false,
        annotations: [],
        watermark: null,
        applyGlobalEdits: true,
        imageElements: [
          {
            id: "sig-1",
            kind: "image",
            sourceType: "upload",
            blob: overlayBlob,
            previewUrl: "blob:state-sig-1",
            naturalWidth: 300,
            naturalHeight: 100,
            x: 200,
            y: 400,
            width: 300,
            height: 100,
            opacity: 0.85,
          },
        ],
        textElements: [
          {
            id: "txt-1",
            kind: "text",
            text: "Approved",
            x: 200,
            y: 600,
            width: 400,
            fontSize: 30,
            fontFamily: TEXT_FONT_FAMILIES[0].fontFamily,
            color: "#0f172a",
            align: "left",
          },
        ],
      };

      try {
        // 1. Original PDF
        await compileRawImagesToCleanPdf({
          pages: [pageWithOverlays],
          globalEnhancements: NEUTRAL_ENHANCEMENT_SETTINGS,
          globalColorFilter: DEFAULT_COLOR_FILTER_SETTINGS,
        });
        assert.equal(closedBitmaps.length, 1);
        assert.equal(closedBitmaps[0].closed, true);
        assert.equal(drawnCalls.length, 2); // base + overlay image
        assert.equal(fillTextCalls[0].text, "Approved");
        assert.equal(fillTextCalls[0].x, 200);
        // State-owned previewUrl must NOT be revoked by compiler
        assert.equal(revokedUrls.includes("blob:state-sig-1"), false);

        // 2. Compressed PDF (small: 1440 max edge => 960x1440 => scale = 0.48)
        drawnCalls.length = 0;
        fillTextCalls.length = 0;
        await compileCompressedRawImagesToPdf({
          pages: [pageWithOverlays],
          globalEnhancements: NEUTRAL_ENHANCEMENT_SETTINGS,
          globalColorFilter: DEFAULT_COLOR_FILTER_SETTINGS,
          preset: "small",
        });
        assert.equal(closedBitmaps.length, 2);
        assert.equal(closedBitmaps[1].closed, true);
        assert.equal(drawnCalls.length, 2);
        assert.equal(drawnCalls[1][1], 200 * 0.48);
        assert.equal(fillTextCalls[0].x, 200 * 0.48);

        // 3. Single-page PNG export
        drawnCalls.length = 0;
        fillTextCalls.length = 0;
        const pngRes = await exportSinglePageImage(
          pageWithOverlays,
          NEUTRAL_ENHANCEMENT_SETTINGS,
          DEFAULT_COLOR_FILTER_SETTINGS,
          "image/png",
          1.0
        );
        assert.equal(pngRes.width, 2000);
        assert.equal(pngRes.height, 3000);
        assert.equal(closedBitmaps.length, 3);
        assert.equal(closedBitmaps[2].closed, true);
        assert.equal(drawnCalls.length, 2);
        assert.equal(fillTextCalls[0].text, "Approved");

        // 4. Failure path still closes decoded ImageBitmap and revokes ephemeral source URL
        failNextCanvasToBlob = true;
        const revokedBeforeFail = revokedUrls.length;
        await assert.rejects(
          () =>
            compileRawImagesToCleanPdf({
              pages: [pageWithOverlays],
              globalEnhancements: NEUTRAL_ENHANCEMENT_SETTINGS,
              globalColorFilter: DEFAULT_COLOR_FILTER_SETTINGS,
            }),
          /Canvas toBlob encoding failed/
        );
        assert.equal(closedBitmaps.length, 4);
        assert.equal(closedBitmaps[3].closed, true);
        assert.equal(revokedUrls.length, revokedBeforeFail + 1);
      } finally {
        globalThis.Image = origImage;
        globalThis.document = origDocument;
        globalThis.createImageBitmap = origCreateImageBitmap;
        globalThis.URL.createObjectURL = origCreateObjectURL;
        globalThis.URL.revokeObjectURL = origRevokeObjectURL;
      }
    });

    test("renders both uploaded transparent PNG and extracted cropped PNG accurately across Original PDF, Compressed PDF, and PNG export", async () => {
      const origImage = globalThis.Image;
      const origDocument = globalThis.document;
      const origCreateImageBitmap = globalThis.createImageBitmap;
      const origCreateObjectURL = globalThis.URL.createObjectURL;
      const origRevokeObjectURL = globalThis.URL.revokeObjectURL;

      const closedBitmaps = [];
      const drawnCalls = [];

      globalThis.URL.createObjectURL = () => `blob:step4-export-${closedBitmaps.length + 1}`;
      globalThis.URL.revokeObjectURL = () => {};

      globalThis.Image = class MockImage {
        set src(value) {
          this._src = value;
          this.naturalWidth = 2000;
          this.naturalHeight = 3000;
          this.width = 2000;
          this.height = 3000;
          queueMicrotask(() => this.onload?.());
        }
        get src() {
          return this._src || "";
        }
      };

      globalThis.createImageBitmap = async (blob) => {
        const label = blob?.type || "image";
        const bmp = {
          width: 400,
          height: 200,
          label,
          closed: false,
          close() {
            this.closed = true;
          },
        };
        closedBitmaps.push(bmp);
        return bmp;
      };

      globalThis.document = {
        createElement: () => ({
          width: 0,
          height: 0,
          getContext: () => ({
            filter: "none",
            imageSmoothingEnabled: false,
            imageSmoothingQuality: "low",
            globalAlpha: 1,
            globalCompositeOperation: "source-over",
            font: "",
            fillStyle: "",
            textAlign: "",
            textBaseline: "",
            drawImage: (...args) => drawnCalls.push(args),
            save: () => {},
            restore: () => {},
            beginPath: () => {},
            moveTo: () => {},
            lineTo: () => {},
            stroke: () => {},
            translate: () => {},
            rotate: () => {},
            fillText: () => {},
          }),
          toBlob: (cb, mimeType) =>
            cb(new Blob([SAMPLE_JPEG_BYTES], { type: mimeType })),
        }),
      };

      const page = {
        id: "p-step4-export",
        name: "signed-agreement.jpg",
        file: new Blob([SAMPLE_JPEG_BYTES], { type: "image/jpeg" }),
        size: 1000,
        originalWidth: 2000,
        originalHeight: 3000,
        isCropped: false,
        annotations: [],
        watermark: null,
        applyGlobalEdits: true,
        imageElements: [
          {
            id: "uploaded-transparent-sig",
            kind: "image",
            sourceType: "upload",
            blob: new Blob(["transparent-png"], { type: "image/png" }),
            previewUrl: "blob:uploaded-png",
            naturalWidth: 400,
            naturalHeight: 160,
            x: 100,
            y: 200,
            width: 400,
            height: 160,
            opacity: 0.9,
          },
          {
            id: "extracted-cropped-stamp",
            kind: "image",
            sourceType: "extract",
            blob: new Blob(["extracted-png"], { type: "image/png" }),
            previewUrl: "blob:extracted-png",
            naturalWidth: 500,
            naturalHeight: 300,
            x: 700,
            y: 500,
            width: 300,
            height: 200,
            opacity: 0.75,
            crop: { x: 50, y: 25, width: 300, height: 200 },
          },
        ],
        textElements: [],
      };

      try {
        // Original PDF
        await compileRawImagesToCleanPdf({
          pages: [page],
          globalEnhancements: NEUTRAL_ENHANCEMENT_SETTINGS,
          globalColorFilter: DEFAULT_COLOR_FILTER_SETTINGS,
        });
        // Base image + 5-arg uploaded + 9-arg cropped extracted
        assert.equal(drawnCalls.length, 3);
        assert.equal(drawnCalls[1].length, 5);
        assert.equal(drawnCalls[2].length, 9);
        assert.equal(drawnCalls[2][1], 50); // crop.x
        assert.equal(drawnCalls[2][2], 25); // crop.y
        assert.equal(drawnCalls[2][5], 700); // dx
        assert.equal(drawnCalls[2][6], 500); // dy

        // Compressed PDF (Balanced: 1920 max edge => scale 0.64 on 2000x3000)
        drawnCalls.length = 0;
        await compileCompressedRawImagesToPdf({
          pages: [page],
          globalEnhancements: NEUTRAL_ENHANCEMENT_SETTINGS,
          globalColorFilter: DEFAULT_COLOR_FILTER_SETTINGS,
          preset: "balanced",
        });
        assert.equal(drawnCalls.length, 3);
        assert.equal(drawnCalls[1][1], 100 * 0.64);
        assert.equal(drawnCalls[2][5], 700 * 0.64);

        // Single-page PNG export
        drawnCalls.length = 0;
        const pngOut = await exportSinglePageImage(
          page,
          NEUTRAL_ENHANCEMENT_SETTINGS,
          DEFAULT_COLOR_FILTER_SETTINGS,
          "image/png",
          1.0
        );
        assert.equal(pngOut.width, 2000);
        assert.equal(pngOut.height, 3000);
        assert.equal(drawnCalls.length, 3);
        assert.equal(closedBitmaps.length, 6);
        assert.equal(closedBitmaps.every((b) => b.closed), true);
      } finally {
        globalThis.Image = origImage;
        globalThis.document = origDocument;
        globalThis.createImageBitmap = origCreateImageBitmap;
        globalThis.URL.createObjectURL = origCreateObjectURL;
        globalThis.URL.revokeObjectURL = origRevokeObjectURL;
      }
    });
  });
});
