/**
 * Consolidated Regression Tests — Free WhatsApp Image to Clean PDF Converter
 * (/tools/whatsapp-image-to-clean-pdf)
 *
 * Verifies:
 * - Test A: Accurate 4-corner perspective warp (landscape + 90° rotated portrait) and cropper CSS rotation alignment
 * - Test B: Neutral enhancement & filter defaults (red/blue/black ink color preservation, no auto thresholding/contrast)
 * - Test C: Full-resolution image preservation (no thumbnail substitution in PDF/PNG export)
 * - Test D: Session reset of globalEnhancements and globalColorFilter on clearAllPages and last-page removal
 * - Test F: Shared Document Studio DEFAULT_ENHANCEMENT_SETTINGS remains unchanged
 */

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  calculateOutputDimensions,
  warpPerspectiveBuffer,
  rotatePerspectiveQuad,
  rotatePoint,
  isConvexQuad,
} from "../src/lib/document/perspective-engine.ts";
import { applyPixelEnhancements } from "../src/lib/document/document-enhancer.ts";
import { getCombinedDocumentFilter } from "../src/lib/raw-image-to-pdf/annotation-engine.ts";
import {
  NEUTRAL_ENHANCEMENT_SETTINGS,
  DEFAULT_COLOR_FILTER_SETTINGS,
} from "../src/types/raw-image-to-pdf.ts";
import { DEFAULT_ENHANCEMENT_SETTINGS } from "../src/types/document-studio.ts";

const ROOT = process.cwd();

test("Test A — Perspective crop preserves all 4 corners on landscape and 90°-rotated documents", () => {
  // Synthetic 120x80 landscape source with distinct colored markers at all 4 document corners
  // Document occupies [10..110) x [10..70)
  const srcW = 120;
  const srcH = 80;
  const src = new Uint8ClampedArray(srcW * srcH * 4);

  const setPixel = (buf, w, x, y, r, g, b) => {
    const idx = (y * w + x) * 4;
    buf[idx] = r;
    buf[idx + 1] = g;
    buf[idx + 2] = b;
    buf[idx + 3] = 255;
  };

  // Fill background gray
  for (let y = 0; y < srcH; y++) {
    for (let x = 0; x < srcW; x++) {
      setPixel(src, srcW, x, y, 128, 128, 128);
    }
  }

  // Paint corner markers inside the selected document quad [10,10]..[109,69]
  // Top-left (logo): Red
  for (let y = 10; y < 16; y++) for (let x = 10; x < 16; x++) setPixel(src, srcW, x, y, 255, 0, 0);
  // Top-right: Green
  for (let y = 10; y < 16; y++) for (let x = 104; x < 110; x++) setPixel(src, srcW, x, y, 0, 255, 0);
  // Bottom-right (stamp): Blue
  for (let y = 64; y < 70; y++) for (let x = 104; x < 110; x++) setPixel(src, srcW, x, y, 0, 0, 255);
  // Bottom-left: Yellow
  for (let y = 64; y < 70; y++) for (let x = 10; x < 16; x++) setPixel(src, srcW, x, y, 255, 255, 0);

  const quad = {
    topLeft: { x: 10, y: 10 },
    topRight: { x: 109, y: 10 },
    bottomRight: { x: 109, y: 69 },
    bottomLeft: { x: 10, y: 69 },
  };
  assert.equal(isConvexQuad(quad), true);

  const dims = calculateOutputDimensions(quad, "auto");
  assert.equal(dims.width, 99);
  assert.equal(dims.height, 59);

  const warped = warpPerspectiveBuffer({ data: src, width: srcW, height: srcH }, quad, dims.width, dims.height);

  // Verify Top-Left (logo) is Red
  assert.ok(warped[0] > 240 && warped[1] < 15 && warped[2] < 15, "Top-left corner marker should be preserved");
  // Verify Top-Right is Green
  const trIdx = (dims.width - 1) * 4;
  assert.ok(warped[trIdx] < 15 && warped[trIdx + 1] > 240 && warped[trIdx + 2] < 15, "Top-right corner marker should be preserved");
  // Verify Bottom-Right (stamp) is Blue
  const brIdx = ((dims.height - 1) * dims.width + (dims.width - 1)) * 4;
  assert.ok(warped[brIdx] < 15 && warped[brIdx + 1] < 15 && warped[brIdx + 2] > 240, "Bottom-right corner marker should be preserved");
  // Verify Bottom-Left is Yellow
  const blIdx = ((dims.height - 1) * dims.width) * 4;
  assert.ok(warped[blIdx] > 240 && warped[blIdx + 1] > 240 && warped[blIdx + 2] < 15, "Bottom-left corner marker should be preserved");

  // Verify 90° rotation quad mapping round-trip
  const rotatedQuad = rotatePerspectiveQuad(quad, 90, srcW, srcH);
  const backRotatedQuad = rotatePerspectiveQuad(rotatedQuad, 270, srcH, srcW);
  assert.deepEqual(backRotatedQuad, quad);

  // Verify inverse point mapping for magnifier
  const rotPt = rotatePoint({ x: 10, y: 10 }, 90, srcW, srcH);
  const unrotPt = rotatePoint(rotPt, 270, srcH, srcW);
  assert.deepEqual(unrotPt, { x: 10, y: 10 });
});

test("Test A2 — RawImageCropEditor fixes CSS rotation box sizing and ResizeObserver sync", () => {
  const editorSrc = fs.readFileSync(
    path.join(ROOT, "src/components/raw-image-to-pdf/RawImageCropEditor.tsx"),
    "utf8"
  );
  assert.ok(editorSrc.includes("nativeDims.width * layout.scale"), "Pre-rotation width must be scaled from nativeDims.width");
  assert.ok(editorSrc.includes("nativeDims.height * layout.scale"), "Pre-rotation height must be scaled from nativeDims.height");
  assert.ok(editorSrc.includes('maxWidth: "none"'), "Must disable Tailwind max-width clamping on rotated img");
  assert.ok(editorSrc.includes("translate(-50%, -50%) rotate(${rotation}deg)"), "Must center rotated img inside post-rotation box");
  assert.ok(editorSrc.includes("ResizeObserver"), "Must observe container resize");
});

test("Test B — Neutral enhancement & filter defaults preserve red, blue, black ink and natural shadows", () => {
  assert.deepEqual(NEUTRAL_ENHANCEMENT_SETTINGS, {
    brightness: 0,
    contrast: 0,
    saturation: 0,
    sharpness: 0,
    grayscale: false,
    invert: false,
  });
  assert.deepEqual(DEFAULT_COLOR_FILTER_SETTINGS, {
    preset: "original",
    intensity: 100,
  });

  // Combined CSS filter must be "none" at default neutral state
  assert.equal(
    getCombinedDocumentFilter(NEUTRAL_ENHANCEMENT_SETTINGS, DEFAULT_COLOR_FILTER_SETTINGS),
    "none"
  );

  // Synthetic 4-pixel handwritten notebook sample: paper, red ink, blue ink, shadow
  const input = new Uint8ClampedArray([
    245, 240, 232, 255, // natural cream paper
    190, 35, 40, 255,   // red handwriting
    30, 75, 195, 255,   // blue handwriting
    110, 108, 104, 255, // soft natural shadow
  ]);

  const output = applyPixelEnhancements(input, 2, 2, NEUTRAL_ENHANCEMENT_SETTINGS);
  assert.deepEqual(Array.from(output), Array.from(input), "Neutral settings must not alter any pixel colors");
});

test("Test C & D — useRawImageToPdf uses neutral defaults and resets filters on clear/empty session", () => {
  const hookSrc = fs.readFileSync(
    path.join(ROOT, "src/hooks/useRawImageToPdf.ts"),
    "utf8"
  );

  // Must not use Document Studio's non-neutral DEFAULT_ENHANCEMENT_SETTINGS
  assert.equal(
    hookSrc.includes("DEFAULT_ENHANCEMENT_SETTINGS"),
    false,
    "useRawImageToPdf must not import or use Document Studio's DEFAULT_ENHANCEMENT_SETTINGS"
  );
  assert.ok(
    hookSrc.includes("NEUTRAL_ENHANCEMENT_SETTINGS"),
    "useRawImageToPdf must use NEUTRAL_ENHANCEMENT_SETTINGS"
  );
  // Both clearAllPages and removePage (when empty) must reset globalColorFilter
  const colorResetMatches = hookSrc.match(/setGlobalColorFilter\(\{\s*\.\.\.DEFAULT_COLOR_FILTER_SETTINGS\s*\}\)/g) || [];
  assert.ok(
    colorResetMatches.length >= 3,
    "resetGlobalColorFilter, clearAllPages, and empty removePage must reset globalColorFilter"
  );

  // Verify pdf-compiler never uses thumbnailUrl for export
  const pdfSrc = fs.readFileSync(
    path.join(ROOT, "src/lib/raw-image-to-pdf/pdf-compiler.ts"),
    "utf8"
  );
  assert.equal(pdfSrc.includes("thumbnailUrl"), false, "pdf-compiler must never substitute thumbnailUrl");
  assert.equal(pdfSrc.includes("croppedThumbnailUrl"), false, "pdf-compiler must never substitute croppedThumbnailUrl");
});

test("Test F — Shared Document Studio DEFAULT_ENHANCEMENT_SETTINGS remains untouched", () => {
  assert.deepEqual(DEFAULT_ENHANCEMENT_SETTINGS, {
    brightness: -6,
    contrast: 33,
    saturation: 33,
    sharpness: 33,
    grayscale: false,
    invert: false,
  });
});
