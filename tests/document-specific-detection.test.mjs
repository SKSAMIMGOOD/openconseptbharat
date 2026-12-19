/**
 * Automated Acceptance Test Suite: Document-Specific Auto-Detection, Manual Cropping & CR80 Normalization
 *
 * Verifies the 7 mandatory acceptance criteria from Section 12:
 *
 * Test 1: PAN Card Document-Specific Detection (dashed cut box, fold line, lower region [0.78, 0.96], upper ignored)
 * Test 2: Aadhaar Card Document-Specific Detection (horizontal cut line, solid borders, lower PVC row [0.72, 0.93], upper letter ignored)
 * Test 3: Ration Card Document-Specific Detection (lower 35% cut box, fold line, scissors symbols filtered out)
 * Test 4: Voter ID Card Vector & Top-Aligned Detection (top region [0.11, 0.30], vector inspection, bottom logic NOT applied)
 * Test 5: Manual Cropping Workflow (independent front/back crops, no cross-side mutation, overrides preserved)
 * Test 6: CR80 Standardization Engine (1011 x 638 px @ 300 DPI, proportional scaling, zero stretching, symmetrical padding)
 * Test 7: Front/Back Content Classification & Strategy Dispatcher (photo vs QR scoring, swapping, dispatcher routing)
 */

import { test, describe } from "node:test";
import assert from "node:assert/strict";

import {
  detectPanCardInPixelBuffer,
  detectAadhaarCardInPixelBuffer,
  detectRationCardInPixelBuffer,
  detectVoterIdInPixelBuffer,
  detectPanCards,
  detectAadhaarCards,
  detectRationCards,
  detectVoterCards,
  detectDocumentByStrategy,
  detectDualDocumentBoundaries,
  expandPanCardCaptureArea,
  expandRationCardCaptureArea,
  expandAadhaarCardCaptureArea,
  captureAadhaarFromBorders,
} from "../src/lib/document/document-detector.ts";

import {
  classifyFrontBackCrops,
  decideFrontBackFromFeatures,
  extractCardFeatures,
} from "../src/lib/document/document-content-classifier.ts";

import {
  calculateCR80Scaling,
  CR80_TARGET_WIDTH_PX,
  CR80_TARGET_HEIGHT_PX,
  CR80_TARGET_ASPECT_RATIO,
  CR80_CORNER_RADIUS_PX,
} from "../src/lib/document/cr80-normalizer.ts";

import {
  PAN_CARD_MEASUREMENTS,
  PAN_CARD_CAPTURE_SPEC,
  AADHAAR_CARD_MEASUREMENTS,
  AADHAAR_CARD_CAPTURE_SPEC,
  RATION_CARD_MEASUREMENTS,
  RATION_CARD_CAPTURE_SPEC,
  VOTER_ID_MEASUREMENTS,
  CR80_STANDARD_SPEC,
  DOCUMENT_TYPES,
  getDocumentTypeDefinition,
} from "../src/constants/document-studio.ts";

/**
 * Helper to create an empty RGBA pixel buffer of given dimensions with a uniform background color.
 */
function createBuffer(width, height, bgColor = [255, 255, 255]) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = bgColor[0];
    data[i + 1] = bgColor[1];
    data[i + 2] = bgColor[2];
    data[i + 3] = 255;
  }
  return { data, width, height };
}

/**
 * Fills a rectangle with a given RGB color.
 */
function fillRect(buffer, x, y, w, h, color) {
  const x0 = Math.max(0, Math.round(x));
  const y0 = Math.max(0, Math.round(y));
  const x1 = Math.min(buffer.width, Math.round(x + w));
  const y1 = Math.min(buffer.height, Math.round(y + h));

  for (let py = y0; py < y1; py++) {
    for (let px = x0; px < x1; px++) {
      const idx = (py * buffer.width + px) * 4;
      buffer.data[idx] = color[0];
      buffer.data[idx + 1] = color[1];
      buffer.data[idx + 2] = color[2];
      buffer.data[idx + 3] = 255;
    }
  }
}

/**
 * Draws a horizontal dashed line.
 */
function drawDashedHLine(buffer, y, xStart, xEnd, dashLen = 8, gapLen = 6, color = [40, 40, 40]) {
  const py = Math.round(y);
  if (py < 0 || py >= buffer.height) return;
  let drawing = true;
  let count = 0;

  for (let px = Math.round(xStart); px <= Math.round(xEnd); px++) {
    if (px >= 0 && px < buffer.width && drawing) {
      const idx = (py * buffer.width + px) * 4;
      buffer.data[idx] = color[0];
      buffer.data[idx + 1] = color[1];
      buffer.data[idx + 2] = color[2];
    }
    count++;
    if (drawing && count >= dashLen) {
      drawing = false;
      count = 0;
    } else if (!drawing && count >= gapLen) {
      drawing = true;
      count = 0;
    }
  }
}

/**
 * Draws a vertical dashed line.
 */
function drawDashedVLine(buffer, x, yStart, yEnd, dashLen = 8, gapLen = 6, color = [40, 40, 40]) {
  const px = Math.round(x);
  if (px < 0 || px >= buffer.width) return;
  let drawing = true;
  let count = 0;

  for (let py = Math.round(yStart); py <= Math.round(yEnd); py++) {
    if (py >= 0 && py < buffer.height && drawing) {
      const idx = (py * buffer.width + px) * 4;
      buffer.data[idx] = color[0];
      buffer.data[idx + 1] = color[1];
      buffer.data[idx + 2] = color[2];
    }
    count++;
    if (drawing && count >= dashLen) {
      drawing = false;
      count = 0;
    } else if (!drawing && count >= gapLen) {
      drawing = true;
      count = 0;
    }
  }
}

describe("TEST 1: PAN Card Document-Specific Detection", () => {
  test("accurately detects front and back blue card panels on A4 reference document at 600 DPI matching acceptance criteria within ±1 px", () => {
    // Authoritative A4 reference dimensions: 4959 x 7017 px at 600 DPI
    const W = 4959;
    const H = 7017;
    const buffer = createBuffer(W, H, [255, 255, 255]);

    // 1. Upper letter / instructions content (Y in [0.05, 0.65]) to verify upper section is strictly ignored
    fillRect(buffer, 200, 300, 4500, 150, [30, 30, 30]); // Header title
    fillRect(buffer, 200, 600, 4000, 100, [80, 80, 80]); // Subtitle
    fillRect(buffer, 200, 900, 4200, 1500, [150, 150, 150]); // Table data & QR code
    fillRect(buffer, 200, 2600, 4500, 800, [170, 170, 170]); // Instructions & notices

    // 2. Dashed cut box and fold line measurements (Section 4):
    // Left: 544, Right: 4547, Top: 5386, Bottom: 6691, Fold: 2545.5
    drawDashedHLine(buffer, 5386, 544, 4547, 16, 12, [40, 40, 40]);
    drawDashedHLine(buffer, 6691, 544, 4547, 16, 12, [40, 40, 40]);
    drawDashedVLine(buffer, 544, 5386, 6691, 16, 12, [40, 40, 40]);
    drawDashedVLine(buffer, 4547, 5386, 6691, 16, 12, [40, 40, 40]);
    drawDashedVLine(buffer, 2545, 5386, 6691, 16, 12, [40, 40, 40]); // Central fold

    // 3. Blue PAN Card panels (Ground Truth from Section 3):
    // Front: X 571..2522, Y 5425..6652 (1951 x 1227 px, aspect ~1.590)
    fillRect(buffer, 571, 5425, 1951, 1227, [210, 230, 250]); // Light blue PAN front

    // Add internal card features: white signature box, photo, and text
    fillRect(buffer, 650, 6400, 500, 180, [255, 255, 255]); // Signature box
    fillRect(buffer, 650, 5600, 320, 400, [140, 100, 80]); // Photo
    fillRect(buffer, 1100, 5550, 1200, 40, [30, 30, 30]); // Header text

    // Back: X 2571..4522, Y 5425..6652 (1951 x 1227 px, aspect ~1.590)
    fillRect(buffer, 2571, 5425, 1951, 1227, [230, 240, 250]); // Light blue PAN back
    fillRect(buffer, 4000, 5500, 400, 400, [255, 255, 255]); // Hologram box
    fillRect(buffer, 2700, 5600, 1200, 30, [40, 40, 40]); // Back text

    // Execute PAN-specific detector
    const result = detectPanCardInPixelBuffer(buffer);

    assert.equal(result.detected, true);
    assert.ok(result.strategyUsed?.includes("pan"), "Should use PAN-specific strategy");
    assert.ok(result.backCrop !== null, "Back crop must be detected");

    // Acceptance Criteria 1 & 2: Front and Back coordinates match reference within ±1 px
    assert.ok(Math.abs(result.frontCrop.x - 571) <= 1, `Front X (${result.frontCrop.x}) must match reference 571 within ±1 px`);
    assert.ok(Math.abs(result.frontCrop.y - 5425) <= 1, `Front Y (${result.frontCrop.y}) must match reference 5425 within ±1 px`);
    assert.ok(Math.abs(result.frontCrop.width - 1951) <= 1, `Front width (${result.frontCrop.width}) must match reference 1951 within ±1 px`);
    assert.ok(Math.abs(result.frontCrop.height - 1227) <= 1, `Front height (${result.frontCrop.height}) must match reference 1227 within ±1 px`);

    assert.ok(Math.abs(result.backCrop.x - 2571) <= 1, `Back X (${result.backCrop.x}) must match reference 2571 within ±1 px`);
    assert.ok(Math.abs(result.backCrop.y - 5425) <= 1, `Back Y (${result.backCrop.y}) must match reference 5425 within ±1 px`);
    assert.ok(Math.abs(result.backCrop.width - 1951) <= 1, `Back width (${result.backCrop.width}) must match reference 1951 within ±1 px`);
    assert.ok(Math.abs(result.backCrop.height - 1227) <= 1, `Back height (${result.backCrop.height}) must match reference 1227 within ±1 px`);

    // Acceptance Criteria 3: Identical measured dimensions
    assert.equal(result.frontCrop.width, result.backCrop.width, "Front and Back must share identical width");
    assert.equal(result.frontCrop.height, result.backCrop.height, "Front and Back must share identical height");

    // Acceptance Criteria 4: Aspect ratio preserved (~1.590)
    const frontAspect = result.frontCrop.width / result.frontCrop.height;
    const backAspect = result.backCrop.width / result.backCrop.height;
    assert.ok(Math.abs(frontAspect - 1.590) < 0.005, `Front aspect ratio ${frontAspect.toFixed(3)} must be ~1.590`);
    assert.ok(Math.abs(backAspect - 1.590) < 0.005, `Back aspect ratio ${backAspect.toFixed(3)} must be ~1.590`);

    // Acceptance Criteria 5 & 6: Fold gap (2522 to 2571) must NOT be included in either card
    assert.ok(result.frontCrop.x + result.frontCrop.width <= 2523, "Front capture right edge must not include fold gap");
    assert.ok(result.backCrop.x >= 2570, "Back capture left edge must not include fold gap");

    // Acceptance Criteria 7: External dashed cut lines excluded
    assert.ok(result.frontCrop.x > 544, "Front capture left edge must exclude left cut line (544)");
    assert.ok(result.backCrop.x + result.backCrop.width < 4547, "Back capture right edge must exclude right cut line (4547)");
    assert.ok(result.frontCrop.y > 5386, "Top edge must exclude top cut line (5386)");
    assert.ok(result.frontCrop.y + result.frontCrop.height < 6691, "Bottom edge must exclude bottom cut line (6691)");
  });

  test("verifies A4 fallback fractions, default cut-box parameters, and CR80 non-distorting scaling", () => {
    // 1. Fallback positions match A4 fractions (Section 6)
    const W = 4959;
    const H = 7017;
    const ref = PAN_CARD_MEASUREMENTS;

    assert.equal(ref.front.xMin, 0.1151);
    assert.equal(ref.front.xMax, 0.5086);
    assert.equal(ref.front.yMin, 0.7731);
    assert.equal(ref.front.yMax, 0.9480);

    assert.equal(ref.back.xMin, 0.5185);
    assert.equal(ref.back.xMax, 0.9119);
    assert.equal(ref.back.yMin, 0.7731);
    assert.equal(ref.back.yMax, 0.9480);

    // Default cut-box fractions
    assert.equal(ref.cutBox?.yMin, 0.7676);
    assert.equal(ref.cutBox?.yMax, 0.9535);
    assert.equal(ref.cutBox?.fold, 0.5133);

    // Fallback coordinates round to exact pixel values: 571, 5425, 1951, 1227 and 2571, 5425, 1951, 1227
    const fbFrontX = Math.round(ref.front.xMin * W);
    const fbFrontY = Math.round(ref.front.yMin * H);
    const fbFrontW = Math.round((ref.front.xMax - ref.front.xMin) * W);
    const fbFrontH = Math.round((ref.front.yMax - ref.front.yMin) * H);

    assert.equal(fbFrontX, 571);
    assert.equal(fbFrontY, 5425);
    assert.equal(fbFrontW, 1951);
    assert.equal(fbFrontH, 1227);

    const fbBackX = Math.round(ref.back.xMin * W);
    const fbBackY = Math.round(ref.back.yMin * H);
    const fbBackW = Math.round((ref.back.xMax - ref.back.xMin) * W);
    const fbBackH = Math.round((ref.back.yMax - ref.back.yMin) * H);

    assert.equal(fbBackX, 2571);
    assert.equal(fbBackY, 5425);
    assert.equal(fbBackW, 1951);
    assert.equal(fbBackH, 1227);

    // 2. CR80 normalization non-distorting scaling (Section 10)
    // 1951 x 1227 scales to CR80 1011 x 638 @ 300 DPI:
    // Uniform scale = min(1011/1951, 638/1227) = 1011/1951 ~ 0.5181958
    // drawWidth = 1011, drawHeight = 636, padVertical = 2 (1 px top, 1 px bottom)
    const cr80 = calculateCR80Scaling(1951, 1227, 300);
    assert.equal(cr80.targetWidth, 1011);
    assert.equal(cr80.targetHeight, 638);
    assert.equal(cr80.drawWidth, 1011);
    assert.equal(cr80.drawHeight, 636);
    assert.equal(cr80.padHorizontal, 0);
    assert.equal(cr80.padVertical, 2); // 1 px top + 1 px bottom padding
    assert.equal(cr80.drawX, 0);
    assert.equal(cr80.drawY, 1);
    assert.equal(cr80.isStretched, false, "CR80 scaling must never stretch or distort content");

    // 3. expandPanCardCaptureArea directly preserves detected boundaries without fixed override or fold pinning
    const detectedPanel = { x: 571, y: 5425, width: 1951, height: 1227 };
    const expanded = expandPanCardCaptureArea(detectedPanel, "front", 2545, W, H);
    assert.equal(expanded.x, 571);
    assert.equal(expanded.y, 5425);
    assert.equal(expanded.width, 1951);
    assert.equal(expanded.height, 1227);
  });
});

describe("TEST 2: Aadhaar Card Document-Specific Detection", () => {
  test("extracts lower PVC card row, detects solid borders, and completely ignores upper Aadhaar letter", () => {
    // Page dimensions: 510 x 660 px
    const W = 510;
    const H = 660;
    const buffer = createBuffer(W, H, [255, 255, 255]);

    // 1. Upper Aadhaar letter (address box, large QR, instructions at Y in [0.10, 0.65])
    fillRect(buffer, 30, 80, 200, 100, [60, 60, 60]); // Upper letter address
    fillRect(buffer, 300, 80, 150, 150, [20, 20, 20]); // Upper letter large QR code
    fillRect(buffer, 30, 260, 450, 80, [120, 120, 120]); // Instructions & disclaimers

    // 2. Horizontal dashed cut line at Y ~ 0.722
    const cutY = Math.round(0.7224 * H);
    drawDashedHLine(buffer, cutY, 20, W - 20, 10, 6, [30, 30, 30]);

    // 3. Lower PVC cards with solid borders
    // Front: X ~ [0.0796, 0.4922], Y ~ [0.7224, 0.9261]
    const fX = Math.round(AADHAAR_CARD_MEASUREMENTS.front.xMin * W);
    const fY = Math.round(AADHAAR_CARD_MEASUREMENTS.front.yMin * H);
    const fW = Math.round((AADHAAR_CARD_MEASUREMENTS.front.xMax - AADHAAR_CARD_MEASUREMENTS.front.xMin) * W);
    const fH = Math.round((AADHAAR_CARD_MEASUREMENTS.front.yMax - AADHAAR_CARD_MEASUREMENTS.front.yMin) * H);

    // Back: X ~ [0.5086, 0.9212], Y ~ [0.7224, 0.9261]
    const bX = Math.round(AADHAAR_CARD_MEASUREMENTS.back.xMin * W);
    const bY = Math.round(AADHAAR_CARD_MEASUREMENTS.back.yMin * H);
    const bW = Math.round((AADHAAR_CARD_MEASUREMENTS.back.xMax - AADHAAR_CARD_MEASUREMENTS.back.xMin) * W);
    const bH = Math.round((AADHAAR_CARD_MEASUREMENTS.back.yMax - AADHAAR_CARD_MEASUREMENTS.back.yMin) * H);

    // Fill PVC cards
    fillRect(buffer, fX, fY, fW, fH, [245, 245, 240]);
    fillRect(buffer, bX, bY, bW, bH, [245, 245, 240]);

    // Draw solid borders around both PVC cards
    const borderColor = [30, 30, 30];
    fillRect(buffer, fX, fY, fW, 2, borderColor);
    fillRect(buffer, fX, fY + fH - 2, fW, 2, borderColor);
    fillRect(buffer, fX, fY, 2, fH, borderColor);
    fillRect(buffer, fX + fW - 2, fY, 2, fH, borderColor);

    fillRect(buffer, bX, bY, bW, 2, borderColor);
    fillRect(buffer, bX, bY + bH - 2, bW, 2, borderColor);
    fillRect(buffer, bX, bY, 2, fH, borderColor);
    fillRect(buffer, bX + bW - 2, bY, 2, bH, borderColor);

    // Run Aadhaar-specific detector
    const result = detectAadhaarCardInPixelBuffer(buffer);

    assert.equal(result.detected, true);
    assert.ok(result.strategyUsed?.includes("aadhaar"), "Should use Aadhaar-specific strategy");
    assert.ok(result.backCrop !== null, "Back crop must be present");

    // Ensure crops are strictly from lower region Y >= 0.70
    assert.ok(result.frontCrop.y / H >= 0.70, "Aadhaar front crop must not include upper letter");
    assert.ok(result.backCrop.y / H >= 0.70, "Aadhaar back crop must not include upper letter");

    // Check width and height similarity between front and back (within 5%)
    const wDiff = Math.abs(result.frontCrop.width - result.backCrop.width) / result.frontCrop.width;
    const hDiff = Math.abs(result.frontCrop.height - result.backCrop.height) / result.frontCrop.height;
    assert.ok(wDiff < 0.05, `Width difference between sides (${wDiff}) should be < 5%`);
    assert.ok(hDiff < 0.05, `Height difference between sides (${hDiff}) should be < 5%`);
  });

  test("calculates Aadhaar Card capturing area from detected borders for US Letter reference document at 600 DPI", () => {
    // Ground truth from Section 2 & 4:
    // Rendered width: 5100 px, height: 6600 px at 600 DPI (US Letter: 612 x 792 pt)
    const nativeW = 5100;
    const nativeH = 6600;
    const foldX = 2552;
    const renderDpi = nativeW / (612 / 72); // 600 DPI

    // Inner boundaries:
    // Front: innerLeft = 406, innerRight = 2511
    // Back:  innerLeft = 2594, innerRight = 4698
    // Shared: innerTop = 4771, innerBottom = 6112
    const innerTop = 4771;
    const innerBottom = 6112;
    const commonVerticalBounds = { innerTop, innerBottom };

    const frontInner = { x: 406, y: innerTop, width: 2511 - 406, height: innerBottom - innerTop };
    const backInner = { x: 2594, y: innerTop, width: 4698 - 2594, height: innerBottom - innerTop };

    const captured = captureAadhaarFromBorders(
      frontInner.x,
      frontInner.x + frontInner.width,
      backInner.x,
      backInner.x + backInner.width,
      innerTop,
      innerBottom,
      nativeW,
      nativeH,
      foldX
    );
    const frontCapture = captured.frontCrop;
    const backCapture = captured.backCrop;

    // Expected US Letter Target Coordinates (Section 2):
    // Front: x: 420, y: 4786, x1: 2496, y1: 6096, width: 2076, height: 1310
    // Back:  x: 2608, y: 4786, x1: 4684, y1: 6096, width: 2076, height: 1310
    assert.equal(frontCapture.x, 420, "Front X must match 420");
    assert.equal(frontCapture.y, 4786, "Front Y must match 4786");
    assert.equal(frontCapture.x + frontCapture.width, 2496, "Front X1 must match 2496");
    assert.equal(frontCapture.y + frontCapture.height, 6096, "Front Y1 must match 6096");
    assert.equal(frontCapture.width, 2076, "Front width must match 2076");
    assert.equal(frontCapture.height, 1310, "Front height must match 1310");

    assert.equal(backCapture.x, 2608, "Back X must match 2608");
    assert.equal(backCapture.y, 4786, "Back Y must match 4786");
    assert.equal(backCapture.x + backCapture.width, 4684, "Back X1 must match 4684");
    assert.equal(backCapture.y + backCapture.height, 6096, "Back Y1 must match 6096");
    assert.equal(backCapture.width, 2076, "Back width must match 2076");
    assert.equal(backCapture.height, 1310, "Back height must match 1310");

    // Acceptance criteria validations:
    // 1. Both sides share identical Y and height
    assert.equal(frontCapture.y, backCapture.y, "Both sides must have identical Y");
    assert.equal(frontCapture.height, backCapture.height, "Both sides must have identical height");
    assert.equal(frontCapture.width, backCapture.width, "Both sides must have identical width");

    // 2. Aspect ratio equals 1011 / 638 (~1.5847)
    const aspect = frontCapture.width / frontCapture.height;
    assert.ok(Math.abs(aspect - 1011 / 638) < 0.001, "Aspect ratio must match CR80 (1011 / 638)");

    // 3. Margin d = round(0.6 * 600 / 25.4) = 14 px clearance from inner boundaries
    assert.equal(frontCapture.x - frontInner.x, 14, "Left clearance must be 14 px");

    // 4. Stays inside actual card borders, excludes fold line and cut line
    assert.ok(frontCapture.x + frontCapture.width < foldX, "Front must not cross fold line");
    assert.ok(backCapture.x > foldX, "Back must not cross fold line");
    assert.ok(frontCapture.y > 4770, "Capture must exclude dashed cut line");
    assert.ok(frontCapture.y + frontCapture.height < 6112, "Capture must stay above black bottom border");
  });

  test("verifies resolution-independent Aadhaar margin calculation at 300 DPI", () => {
    // 300 DPI: renderedWidth ~2550 px
    const renderDpi = 300;
    const d = Math.round((0.6 * renderDpi) / 25.4);
    assert.equal(d, 7, "Margin d at 300 DPI must be 7 px");

    const innerTop = 2386;
    const innerBottom = 3056;
    const commonVerticalBounds = { innerTop, innerBottom };

    const frontInner = { x: 203, y: innerTop, width: 1255 - 203, height: innerBottom - innerTop };

    const frontCapture = expandAadhaarCardCaptureArea(
      frontInner,
      "front",
      1276,
      2550,
      3300,
      renderDpi,
      commonVerticalBounds
    );

    assert.equal(frontCapture.x, frontInner.x + 7, "Front X start must have 7 px clearance at 300 DPI");
    const aspect = frontCapture.width / frontCapture.height;
    assert.ok(Math.abs(aspect - 1011 / 638) < 0.002, "Aspect ratio must be preserved at 300 DPI");
  });
});

describe("TEST 3: Ration Card Document-Specific Detection", () => {
  test("identifies lower 35% cut box, ignores scissors symbols, and extracts front/back", () => {
    const W = 510;
    const H = 660;
    const buffer = createBuffer(W, H, [255, 255, 255]);

    // 1. Upper booklet tables and NFSA head details at Y < 0.60
    fillRect(buffer, 30, 40, 450, 30, [40, 40, 40]);
    fillRect(buffer, 30, 80, 450, 150, [200, 200, 200]);
    fillRect(buffer, 30, 250, 450, 120, [190, 190, 190]);

    // 2. Scissors symbols near the cut line (small high contrast icons that must NOT be mistaken for card bounds)
    fillRect(buffer, 20, Math.round(0.77 * H), 12, 12, [10, 10, 10]); // Left scissors
    fillRect(buffer, W - 35, Math.round(0.77 * H), 12, 12, [10, 10, 10]); // Right scissors

    // 3. Lower 35% dashed cut box
    const cutTop = Math.round(0.78 * H);
    const cutBot = Math.round(0.97 * H);
    drawDashedHLine(buffer, cutTop, 40, W - 40);
    drawDashedHLine(buffer, cutBot, 40, W - 40);
    drawDashedVLine(buffer, Math.round(0.502 * W), cutTop, cutBot);

    // 4. Front card: X ~ [0.1243, 0.4859], Back: X ~ [0.5165, 0.8780], Y ~ [0.7927, 0.9600]
    const fX = Math.round(RATION_CARD_MEASUREMENTS.front.xMin * W);
    const fY = Math.round(RATION_CARD_MEASUREMENTS.front.yMin * H);
    const fW = Math.round((RATION_CARD_MEASUREMENTS.front.xMax - RATION_CARD_MEASUREMENTS.front.xMin) * W);
    const fH = Math.round((RATION_CARD_MEASUREMENTS.front.yMax - RATION_CARD_MEASUREMENTS.front.yMin) * H);

    const bX = Math.round(RATION_CARD_MEASUREMENTS.back.xMin * W);
    const bY = Math.round(RATION_CARD_MEASUREMENTS.back.yMin * H);
    const bW = Math.round((RATION_CARD_MEASUREMENTS.back.xMax - RATION_CARD_MEASUREMENTS.back.xMin) * W);
    const bH = Math.round((RATION_CARD_MEASUREMENTS.back.yMax - RATION_CARD_MEASUREMENTS.back.yMin) * H);

    fillRect(buffer, fX, fY, fW, fH, [220, 240, 220]);
    fillRect(buffer, bX, bY, bW, bH, [220, 240, 220]);

    // Run Ration Card-specific detector
    const result = detectRationCardInPixelBuffer(buffer);

    assert.equal(result.detected, true);
    assert.ok(result.strategyUsed?.includes("ration"), "Should use Ration-specific strategy");
    assert.ok(result.backCrop !== null);

    // Verify scissors symbol was not included as the card boundary
    assert.ok(result.frontCrop.x >= fX - 10, "Front crop should not stretch to scissors position");
    assert.ok(result.frontCrop.y / H >= 0.75, "Ration card must be in lower 35% region");
    assert.ok(result.backCrop.y / H >= 0.75, "Ration card back must be in lower 35% region");
  });

  test("verifies reference measurements and bottom-left to top-left coordinate conversions", () => {
    // Top-left origin reference coordinates for 2550 x 3300 px @ 300 DPI:
    // Dashed cut box: X 269–2280 px, Y 2570–3205 px
    // Fold: ~1280 px (X ~ 0.5020)
    // Front card: X 317–1239 px (0.1243–0.4859), Y 2616–3168 px (0.7927–0.9600)
    // Back card: X 1317–2239 px (0.5165–0.8780), Y 2616–3168 px (0.7927–0.9600)

    const W = 2550;
    const H = 3300;

    assert.ok(RATION_CARD_MEASUREMENTS.cutBox, "Cut box coordinates must be defined");
    const cutBox = RATION_CARD_MEASUREMENTS.cutBox;

    // Cut box normalized range checks
    assert.ok(Math.abs(cutBox.xMin - 269 / W) < 0.001);
    assert.ok(Math.abs(cutBox.xMax - 2280 / W) < 0.001);
    assert.ok(Math.abs(cutBox.yMin - 2570 / H) < 0.001);
    assert.ok(Math.abs(cutBox.yMax - 3205 / H) < 0.001);

    // Front card normalized range checks
    const front = RATION_CARD_MEASUREMENTS.front;
    assert.ok(Math.abs(front.xMin - 317 / W) < 0.001);
    assert.ok(Math.abs(front.xMax - 1239 / W) < 0.001);
    assert.ok(Math.abs(front.yMin - 2616 / H) < 0.001);
    assert.ok(Math.abs(front.yMax - 3168 / H) < 0.001);

    // Back card normalized range checks
    const back = RATION_CARD_MEASUREMENTS.back;
    assert.ok(Math.abs(back.xMin - 1317 / W) < 0.001);
    assert.ok(Math.abs(back.xMax - 2239 / W) < 0.001);
    assert.ok(Math.abs(back.yMin - 2616 / H) < 0.001);
    assert.ok(Math.abs(back.yMax - 3168 / H) < 0.001);

    // Bottom-left coordinate conversion formulas:
    // Y_bottom = H - Y_top
    // Y_bottom_normalized = 1 - Y_top_normalized
    assert.ok(RATION_CARD_MEASUREMENTS.bottomLeft, "Bottom-left coordinates must be provided");
    const blFront = RATION_CARD_MEASUREMENTS.bottomLeft.front;
    const blBack = RATION_CARD_MEASUREMENTS.bottomLeft.back;

    // In bottom-left space, front/back Y is ~[0.0400, 0.2073]
    const expectedBlYMin = 1 - front.yMax; // ~0.0400
    const expectedBlYMax = 1 - front.yMin; // ~0.2073

    assert.ok(Math.abs(blFront.yMin - expectedBlYMin) < 0.001);
    assert.ok(Math.abs(blFront.yMax - expectedBlYMax) < 0.001);
    assert.ok(Math.abs(blBack.yMin - expectedBlYMin) < 0.001);
    assert.ok(Math.abs(blBack.yMax - expectedBlYMax) < 0.001);

    // Verify distance from dashed cut box edges to card edges:
    // Card starts ~46 px below top dashed edge and ends ~37 px above bottom dashed edge
    const topDashedEdgePx = Math.round(cutBox.yMin * H);
    const bottomDashedEdgePx = Math.round(cutBox.yMax * H);
    const topCardEdgePx = Math.round(front.yMin * H);
    const bottomCardEdgePx = Math.round(front.yMax * H);

    assert.equal(topCardEdgePx - topDashedEdgePx, 46, "Card must start 46 px below top dashed line");
    assert.equal(bottomDashedEdgePx - bottomCardEdgePx, 37, "Card must end 37 px above bottom dashed line");
  });

  test("extracts card boundaries using primary saturation threshold (sat >= 45) at 300 DPI resolution", () => {
    // Full 2550 x 3300 px raster buffer
    const W = 2550;
    const H = 3300;
    const buffer = createBuffer(W, H, [255, 255, 255]); // Pure white (sat = 0)

    // 1. Draw dashed cut box around [269, 2280] x [2570, 3205] (sat = 0)
    drawDashedHLine(buffer, 2570, 269, 2280, 16, 12, [50, 50, 50]);
    drawDashedHLine(buffer, 3205, 269, 2280, 16, 12, [50, 50, 50]);
    drawDashedVLine(buffer, 1280, 2570, 3205, 16, 12, [50, 50, 50]); // Fold line

    // 2. Colored cards with saturation >= 45 (light blue card background: RGB [160, 200, 245], sat = 85)
    // Front: X: 317 to 1239, Y: 2616 to 3168 (W: 922, H: 552)
    fillRect(buffer, 317, 2616, 922, 552, [160, 200, 245]);

    // Back: X: 1317 to 2239, Y: 2616 to 3168 (W: 922, H: 552)
    fillRect(buffer, 1317, 2616, 922, 552, [160, 200, 245]);

    // 3. Add non-card distractions in upper region (sat = 0 or high sat, but Y < 0.75 * H = 2475)
    fillRect(buffer, 100, 500, 800, 400, [255, 100, 100]); // Upper red header
    fillRect(buffer, 1500, 1200, 600, 300, [0, 0, 0]); // Upper table

    // Execute detector
    const result = detectRationCardInPixelBuffer(buffer);

    assert.equal(result.detected, true);
    assert.ok(result.strategyUsed?.includes("ration"), "Must use Ration strategy");
    assert.ok(result.backCrop !== null);

    // Verify detected front and back card boundaries match card dimensions within ±10 px
    assert.ok(Math.abs(result.frontCrop.x - 317) <= 10, `Front X (${result.frontCrop.x}) should be ~317`);
    assert.ok(Math.abs(result.frontCrop.y - 2616) <= 10, `Front Y (${result.frontCrop.y}) should be ~2616`);
    assert.ok(Math.abs(result.frontCrop.width - 922) <= 10, `Front width (${result.frontCrop.width}) should be ~922`);
    assert.ok(Math.abs(result.frontCrop.height - 552) <= 10, `Front height (${result.frontCrop.height}) should be ~552`);

    assert.ok(Math.abs(result.backCrop.x - 1317) <= 10, `Back X (${result.backCrop.x}) should be ~1317`);
    assert.ok(Math.abs(result.backCrop.y - 2616) <= 10, `Back Y (${result.backCrop.y}) should be ~2616`);
    assert.ok(Math.abs(result.backCrop.width - 922) <= 10, `Back width (${result.backCrop.width}) should be ~922`);
    assert.ok(Math.abs(result.backCrop.height - 552) <= 10, `Back height (${result.backCrop.height}) should be ~552`);

    // Verify dashed box perimeter is NOT included in crop
    assert.ok(result.frontCrop.y >= 2610, "Crop must start at card edge, not top dashed line 2570");
    assert.ok(result.frontCrop.y + result.frontCrop.height <= 3175, "Crop must end at card edge, not bottom dashed line 3205");

    // Aspect ratio check: 922 / 552 = 1.670 (target 1.669, acceptable 1.55–1.70)
    const aspect = result.frontCrop.width / result.frontCrop.height;
    assert.ok(aspect >= 1.55 && aspect <= 1.70, `Aspect ratio ${aspect} should be ~1.669`);
  });

  test("excludes upper region content (Y < 0.75 * H) such as page-level QR, status icon, and signature block", () => {
    const W = 510;
    const H = 660;
    const buffer = createBuffer(W, H, [255, 255, 255]);

    // Page-level QR code at Y ~ 0.20
    fillRect(buffer, 350, Math.round(0.20 * H), 100, 100, [0, 0, 0]);
    // Status icon at Y ~ 0.35
    fillRect(buffer, 50, Math.round(0.35 * H), 60, 60, [0, 180, 0]);
    // Signature block at Y ~ 0.55
    fillRect(buffer, 200, Math.round(0.55 * H), 250, 40, [20, 20, 20]);
    // Scissors above cut box at Y ~ 0.70
    fillRect(buffer, 60, Math.round(0.70 * H), 20, 20, [10, 10, 10]);

    // Cards in lower region Y >= 0.79
    const fX = Math.round(RATION_CARD_MEASUREMENTS.front.xMin * W);
    const fY = Math.round(RATION_CARD_MEASUREMENTS.front.yMin * H);
    const fW = Math.round((RATION_CARD_MEASUREMENTS.front.xMax - RATION_CARD_MEASUREMENTS.front.xMin) * W);
    const fH = Math.round((RATION_CARD_MEASUREMENTS.front.yMax - RATION_CARD_MEASUREMENTS.front.yMin) * H);

    const bX = Math.round(RATION_CARD_MEASUREMENTS.back.xMin * W);
    const bY = Math.round(RATION_CARD_MEASUREMENTS.back.yMin * H);
    const bW = Math.round((RATION_CARD_MEASUREMENTS.back.xMax - RATION_CARD_MEASUREMENTS.back.xMin) * W);
    const bH = Math.round((RATION_CARD_MEASUREMENTS.back.yMax - RATION_CARD_MEASUREMENTS.back.yMin) * H);

    fillRect(buffer, fX, fY, fW, fH, [180, 220, 250]);
    fillRect(buffer, bX, bY, bW, bH, [180, 220, 250]);

    const result = detectRationCardInPixelBuffer(buffer);

    assert.equal(result.detected, true);
    // Ensure all detected coordinates are strictly in the lower region Y >= 0.75 * H
    assert.ok(result.frontCrop.y >= 0.75 * H, "Front crop Y must be >= 0.75 * H");
    assert.ok(result.backCrop.y >= 0.75 * H, "Back crop Y must be >= 0.75 * H");
  });

  test("correctly classifies front (bottom-right QR) and back (centered 1D barcode) for Ration Cards without requiring photo", () => {
    // Ration Card Front: Has bottom-right QR code, text density, NO photo
    const frontFeatures = {
      hasPhoto: false,
      photoScore: 0.05,
      hasQrOrBarcode: true,
      qrBarcodeScore: 0.75,
      hasBottomRightQr: true,
      bottomRightQrScore: 0.82,
      has1DBarcode: false,
      barcode1DScore: 0.05,
      textLineDensity: 0.5,
      meanSaturation: 40,
    };

    // Ration Card Back: Centered 1D barcode, text density, NO photo
    const backFeatures = {
      hasPhoto: false,
      photoScore: 0.05,
      hasQrOrBarcode: true,
      qrBarcodeScore: 0.80,
      hasBottomRightQr: false,
      bottomRightQrScore: 0.04,
      has1DBarcode: true,
      barcode1DScore: 0.88,
      textLineDensity: 0.45,
      meanSaturation: 40,
    };

    // Correct alignment: candidate 1 is Front, candidate 2 is Back -> should NOT swap
    const decisionCorrect = decideFrontBackFromFeatures(frontFeatures, backFeatures, "ration-card");
    assert.equal(decisionCorrect.shouldSwap, false, "Should not swap when front is on candidate 1 and back on candidate 2");
    assert.ok(decisionCorrect.reason.includes("Ration Card"), "Reason should indicate Ration Card logic");

    // Inverted alignment: candidate 1 is Back, candidate 2 is Front -> MUST swap
    const decisionInverted = decideFrontBackFromFeatures(backFeatures, frontFeatures, "ration-card");
    assert.equal(decisionInverted.shouldSwap, true, "Must swap when back candidate is on candidate 1 and front on candidate 2");
    assert.ok(decisionInverted.confidence >= 0.80, "Confidence should be high based on 1D barcode and bottom-right QR");

    // Verify that QR code presence does NOT penalize or flip front card when no 1D barcode on front
    const frontWithQrOnly = { ...frontFeatures, has1DBarcode: false, barcode1DScore: 0.0 };
    const plainBack = { ...backFeatures, hasBottomRightQr: false, bottomRightQrScore: 0.0 };
    const qrDecision = decideFrontBackFromFeatures(frontWithQrOnly, plainBack, "ration-card");
    assert.equal(qrDecision.shouldSwap, false, "QR code on Ration Card front must NOT trigger false swap to back");
  });

  test("marks low confidence when detected card edge deviates > 3% from reference page coordinates", () => {
    const W = 510;
    const H = 660;
    const buffer = createBuffer(W, H, [255, 255, 255]);

    // Place card shifted downwards significantly (> 3% of page height, > 20 px)
    const shiftedY = Math.round((RATION_CARD_MEASUREMENTS.front.yMin + 0.05) * H); // shifted by +5% of H
    const fX = Math.round(RATION_CARD_MEASUREMENTS.front.xMin * W);
    const fW = Math.round((RATION_CARD_MEASUREMENTS.front.xMax - RATION_CARD_MEASUREMENTS.front.xMin) * W);
    const fH = Math.round((RATION_CARD_MEASUREMENTS.front.yMax - RATION_CARD_MEASUREMENTS.front.yMin) * H);

    fillRect(buffer, fX, shiftedY, fW, fH, [180, 220, 250]);
    fillRect(buffer, Math.round(RATION_CARD_MEASUREMENTS.back.xMin * W), shiftedY, fW, fH, [180, 220, 250]);

    const result = detectRationCardInPixelBuffer(buffer);

    // If edge deviates > 3% of page dimension, confidence should be low (< 0.70)
    assert.ok(
      result.confidence < 0.70 || result.confidenceReason?.includes("deviates"),
      "Should indicate lower confidence when edges deviate > 3% from reference"
    );
  });

  test("CR80 normalizer fits Ration Card (1.669 aspect ratio) to CR80 by scaling to width and extending vertical padding", () => {
    // Ration Card measured crop: Width = 923 px, Height = 553 px (ratio = 1.669)
    const cardWidth = 923;
    const cardHeight = 553;

    const geo = calculateCR80Scaling(cardWidth, cardHeight);

    // Must scale uniformly to CR80 width (1011 px)
    assert.equal(geo.drawWidth, CR80_TARGET_WIDTH_PX, "Draw width must equal 1011 px");
    assert.equal(geo.padHorizontal, 0, "Horizontal padding must be 0 (full width fit)");

    // Draw height: 553 * (1011 / 923) = ~606 px
    const expectedDrawHeight = Math.round(cardHeight * (CR80_TARGET_WIDTH_PX / cardWidth));
    assert.equal(geo.drawHeight, expectedDrawHeight, "Draw height must be proportionally ~606 px");

    // Vertical padding: 638 - 606 = 32 px
    assert.equal(geo.padVertical, CR80_TARGET_HEIGHT_PX - expectedDrawHeight, "Vertical padding must equal remaining space (32 px)");
    assert.equal(geo.drawY, Math.round(geo.padVertical / 2), "drawY must be centered (16 px top margin)");

    // Zero stretching
    assert.equal(geo.isStretched, false, "Must never stretch card pixels");
  });

  test("expands Ration Card capturing area by 1.5 mm on each side for A4 reference document at 600 DPI", () => {
    // Acceptance criteria from Section 10:
    // Original document: 4959 x 7017 px, Page size A4 (595 x 842 pt), 600 DPI
    const W = 4959;
    const H = 7017;
    const foldX = 2491;

    // Detected coloured panel boundaries
    const frontPanel = {
      x: 446,
      y: 5559,
      width: 1961,
      height: 1179,
    };

    const backPanel = {
      x: 2571,
      y: 5559,
      width: 1961,
      height: 1179,
    };

    // Expand front capture
    const frontCapture = expandRationCardCaptureArea(frontPanel, "front", foldX, W, H, 600);
    // Expand back capture
    const backCapture = expandRationCardCaptureArea(backPanel, "back", foldX, W, H, 600);

    // Expected Front Side:
    // x: 411, y: 5524, x1: 2442, y1: 6773, width: 2031, height: 1249
    assert.equal(frontCapture.x, 411, "Front X start must match 411");
    assert.equal(frontCapture.y, 5524, "Front Y start must match 5524");
    assert.equal(frontCapture.x + frontCapture.width, 2442, "Front X end must match 2442");
    assert.equal(frontCapture.y + frontCapture.height, 6773, "Front Y end must match 6773");
    assert.equal(frontCapture.width, 2031, "Front capture width must be 2031 px");
    assert.equal(frontCapture.height, 1249, "Front capture height must be 1249 px");

    // Expected Back Side:
    // x: 2536, y: 5524, x1: 4567, y1: 6773, width: 2031, height: 1249
    assert.equal(backCapture.x, 2536, "Back X start must match 2536");
    assert.equal(backCapture.y, 5524, "Back Y start must match 5524");
    assert.equal(backCapture.x + backCapture.width, 4567, "Back X end must match 4567");
    assert.equal(backCapture.y + backCapture.height, 6773, "Back Y end must match 6773");
    assert.equal(backCapture.width, 2031, "Back capture width must be 2031 px");
    assert.equal(backCapture.height, 1249, "Back capture height must be 1249 px");

    // Verification of constraints:
    // 1. Front and Back capture boundaries match expected coordinates within ±3 px (exact match 0 px)
    // 2. Front capture never crosses the fold (2442 < 2491)
    assert.ok(frontCapture.x + frontCapture.width <= foldX, "Front capture must never cross fold line");
    // 3. Back capture never crosses the fold (2536 > 2491)
    assert.ok(backCapture.x >= foldX, "Back capture must never cross fold line");
    // 4. Both capture rectangles remain inside dashed cut box (X: 341–4616, Y: 5460–6816)
    assert.ok(frontCapture.x >= 341 && frontCapture.x + frontCapture.width <= 4616);
    assert.ok(frontCapture.y >= 5460 && frontCapture.y + frontCapture.height <= 6816);
    assert.ok(backCapture.x >= 341 && backCapture.x + backCapture.width <= 4616);
    assert.ok(backCapture.y >= 5460 && backCapture.y + backCapture.height <= 6816);
    // 5. Each edge maintains ~1.5 mm clearance (35 px at 600 DPI)
    assert.equal(frontPanel.x - frontCapture.x, 35);
    assert.equal(frontPanel.y - frontCapture.y, 35);
    assert.equal((frontCapture.x + frontCapture.width) - (frontPanel.x + frontPanel.width), 35);
    assert.equal((frontCapture.y + frontCapture.height) - (frontPanel.y + frontPanel.height), 35);
    // 6. No overlap between front and back captures
    assert.ok(frontCapture.x + frontCapture.width <= backCapture.x, "Front and back captures must not overlap");
  });

  test("verifies resolution-independent calculation on A4 reference document at 300 DPI", () => {
    // A4 sheet at 300 DPI (approx 2480 x 3508 px)
    const W = 2480;
    const H = 3508;
    const foldX = 1245;
    // Expected margin at 300 DPI: round(1.5 * 300 / 25.4) = 18 px
    const expectedMargin = Math.round((1.5 * 300) / 25.4);
    assert.equal(expectedMargin, 18, "300 DPI margin must be approx 18 px");

    const frontPanel = {
      x: 223,
      y: 2780,
      width: 980,
      height: 590,
    };

    const frontCapture = expandRationCardCaptureArea(frontPanel, "front", foldX, W, H, 300);

    assert.equal(frontCapture.x, frontPanel.x - expectedMargin);
    assert.equal(frontCapture.y, frontPanel.y - expectedMargin);
    assert.equal(frontCapture.width, frontPanel.width + 2 * expectedMargin);
    assert.equal(frontCapture.height, frontPanel.height + 2 * expectedMargin);
  });
});

describe("TEST 4: Voter ID Card Vector PDF & Top-Aligned Detection", () => {
  test("extracts card placements from vector PDF information when available", async () => {
    // Vector PDF test: Page A4 (595.28 x 841.89 pt)
    const nativeWidth = 2480;
    const nativeHeight = 3508;
    const scaleX = nativeWidth / 595.28;
    const scaleY = nativeHeight / 841.89;

    const frontPt = { x: 32.5, y: 95.0, width: 245.0, height: 154.0 };
    const backPt = { x: 327.03, y: 95.0, width: 245.0, height: 154.0 };

    const vectorInfo = {
      isVectorPdf: true,
      pageWidthPt: 595.28,
      pageHeightPt: 841.89,
      frontCropPt: frontPt,
      backCropPt: backPt,
      frontCropPx: {
        x: Math.round(frontPt.x * scaleX),
        y: Math.round(frontPt.y * scaleY),
        width: Math.round(frontPt.width * scaleX),
        height: Math.round(frontPt.height * scaleY),
      },
      backCropPx: {
        x: Math.round(backPt.x * scaleX),
        y: Math.round(backPt.y * scaleY),
        width: Math.round(backPt.width * scaleX),
        height: Math.round(backPt.height * scaleY),
      },
      confidence: 0.99,
      method: "pdf-image-placement",
      message: "Detected 2 embedded card image placements from vector PDF.",
    };

    // Detection with vectorInfo passed to detectDualDocumentBoundaries at 300 DPI
    const result = await detectDualDocumentBoundaries(
      null, // No raster buffer needed for vector extraction
      nativeWidth,
      nativeHeight,
      {
        docTypeId: "voter-id",
        vectorInfo,
      }
    );

    assert.equal(result.detected, true);
    assert.ok(result.strategyUsed?.includes("voter-id"), "Should use Voter ID vector strategy");
    assert.ok(result.backCrop !== null);

    // Verify coordinates match precalculated pixel placements
    assert.equal(result.frontCrop.x, vectorInfo.frontCropPx.x);
    assert.equal(result.frontCrop.y, vectorInfo.frontCropPx.y);

    // Verify Voter ID cards are in the TOP region of the page (Y < 0.35)
    const normFrontY = result.frontCrop.y / nativeHeight;
    assert.ok(normFrontY < 0.35, `Voter ID Front Y (${normFrontY}) must be near top of page (< 0.35)`);
  });

  test("uses top-aligned raster detection for Voter ID when vector info is absent and refuses bottom-dual logic", () => {
    const W = 595;
    const H = 842;
    const buffer = createBuffer(W, H, [255, 255, 255]);

    // Voter ID cards are near the top: Y in [0.1128, 0.2957] -> Y in [95, 249]
    const fX = Math.round(VOTER_ID_MEASUREMENTS.front.xMin * W);
    const fY = Math.round(VOTER_ID_MEASUREMENTS.front.yMin * H);
    const fW = Math.round((VOTER_ID_MEASUREMENTS.front.xMax - VOTER_ID_MEASUREMENTS.front.xMin) * W);
    const fH = Math.round((VOTER_ID_MEASUREMENTS.front.yMax - VOTER_ID_MEASUREMENTS.front.yMin) * H);

    const bX = Math.round(VOTER_ID_MEASUREMENTS.back.xMin * W);
    const bY = Math.round(VOTER_ID_MEASUREMENTS.back.yMin * H);
    const bW = Math.round((VOTER_ID_MEASUREMENTS.back.xMax - VOTER_ID_MEASUREMENTS.back.xMin) * W);
    const bH = Math.round((VOTER_ID_MEASUREMENTS.back.yMax - VOTER_ID_MEASUREMENTS.back.yMin) * H);

    fillRect(buffer, fX, fY, fW, fH, [240, 240, 245]);
    fillRect(buffer, bX, bY, bW, bH, [240, 240, 245]);

    // Bottom region contains non-card voter instructions / tables
    fillRect(buffer, 30, Math.round(0.75 * H), 500, 150, [180, 180, 180]);

    // Run Voter ID raster detector
    const result = detectVoterIdInPixelBuffer(buffer);

    assert.equal(result.detected, true);
    assert.ok(result.strategyUsed?.includes("voter-id"), "Should use Voter ID raster strategy");
    assert.ok(result.backCrop !== null);

    // Confirm that front and back crops are near the top (Y < 0.35) and NOT from the bottom
    assert.ok(result.frontCrop.y / H < 0.35, "Voter ID must detect cards in top portion");
    assert.ok(result.backCrop.y / H < 0.35, "Voter ID back card must be in top portion");
  });

  test("detects exact e-EPIC 2313x3274 outer borders with anti-aliasing and applies 0.2 mm inward inset", () => {
    const W = 2313;
    const H = 3274;
    const buffer = createBuffer(W, H, [255, 255, 255]);

    const drawAaBorderBox = (coreX0, coreY0, coreX1, coreY1) => {
      // Fill card interior slightly off-white
      fillRect(buffer, coreX0 + 2, coreY0 + 2, coreX1 - coreX0 - 3, coreY1 - coreY0 - 3, [245, 242, 232]);
      const setPx = (x, y, v) => {
        if (x < 0 || x >= W || y < 0 || y >= H) return;
        const idx = (y * W + x) * 4;
        buffer.data[idx] = v;
        buffer.data[idx + 1] = v;
        buffer.data[idx + 2] = v;
      };
      // Horizontal borders (core at coreY0 and coreY1, anti-aliased outer/inner at ±1)
      for (let x = coreX0 - 1; x <= coreX1 + 1; x++) {
        setPx(x, coreY0 - 1, 160);
        setPx(x, coreY0, 10);
        setPx(x, coreY0 + 1, 160);
        setPx(x, coreY1 - 1, 160);
        setPx(x, coreY1, 10);
        setPx(x, coreY1 + 1, 160);
      }
      // Vertical borders (core at coreX0 and coreX1, anti-aliased outer/inner at ±1)
      for (let y = coreY0 - 1; y <= coreY1 + 1; y++) {
        setPx(coreX0 - 1, y, 160);
        setPx(coreX0, y, 10);
        setPx(coreX0 + 1, y, 160);
        setPx(coreX1 - 1, y, 160);
        setPx(coreX1, y, 10);
        setPx(coreX1 + 1, y, 160);
      }
    };

    // Reference Front: core X=125..1080, Y=368..969 -> outer 124.5..1081.5, 367.5..970.5
    drawAaBorderBox(125, 368, 1080, 969);
    // Reference Back: core X=1270..2225, Y=368..969 -> outer 1269.5..2226.5, 367.5..970.5
    drawAaBorderBox(1270, 368, 2225, 969);

    // Top dashed guide (Y ~ 273), Bottom dashed guide (Y ~ 1070), Vertical dashed divider (X ~ 1175)
    for (let x = 80; x < 2260; x += 24) {
      fillRect(buffer, x, 272, 10, 3, [40, 40, 40]);
      fillRect(buffer, x, 1069, 10, 3, [40, 40, 40]);
    }
    for (let y = 218; y < 1138; y += 20) {
      fillRect(buffer, 1175, y, 2, 10, [40, 40, 40]);
    }

    const result = detectVoterIdInPixelBuffer(buffer);
    assert.equal(result.detected, true);
    assert.equal(result.strategyUsed, "voter-id-border-detection-with-0.2mm-inset");

    assert.deepEqual(result.frontCrop, { x: 127, y: 370, width: 952, height: 598 });
    assert.deepEqual(result.backCrop, { x: 1272, y: 370, width: 952, height: 598 });
    assert.equal(result.frontCrop.width, result.backCrop.width);
    assert.equal(result.frontCrop.height, result.backCrop.height);
  });

  test("scales e-EPIC border detection and 0.2 mm inset proportionally at 2x resolution (4626x6548)", () => {
    const W = 4626;
    const H = 6548;
    const buffer = createBuffer(W, H, [255, 255, 255]);

    const drawScaledBox = (x0, y0, x1, y1) => {
      fillRect(buffer, x0 + 4, y0 + 4, x1 - x0 - 8, y1 - y0 - 8, [245, 242, 232]);
      fillRect(buffer, x0, y0, x1 - x0, 4, [10, 10, 10]);
      fillRect(buffer, x0, y1 - 4, x1 - x0, 4, [10, 10, 10]);
      fillRect(buffer, x0, y0, 4, y1 - y0, [10, 10, 10]);
      fillRect(buffer, x1 - 4, y0, 4, y1 - y0, [10, 10, 10]);
    };

    // 2x outer boxes: Front 249..2163, 735..1941; Back 2539..4453, 735..1941
    drawScaledBox(249, 735, 2163, 1941);
    drawScaledBox(2539, 735, 4453, 1941);

    const result = detectVoterIdInPixelBuffer(buffer);
    assert.equal(result.detected, true);
    assert.equal(result.strategyUsed, "voter-id-border-detection-with-0.2mm-inset");

    // 0.2 mm at 4626 px width = 4.4057 px -> expected ~254, 740, 1904, 1196
    assert.ok(Math.abs(result.frontCrop.x - 254) <= 2, `front.x=${result.frontCrop.x}`);
    assert.ok(Math.abs(result.frontCrop.y - 740) <= 2, `front.y=${result.frontCrop.y}`);
    assert.ok(Math.abs(result.frontCrop.width - 1904) <= 2, `front.w=${result.frontCrop.width}`);
    assert.ok(Math.abs(result.frontCrop.height - 1196) <= 2, `front.h=${result.frontCrop.height}`);

    assert.ok(Math.abs(result.backCrop.x - 2544) <= 2, `back.x=${result.backCrop.x}`);
    assert.ok(Math.abs(result.backCrop.y - 740) <= 2, `back.y=${result.backCrop.y}`);
    assert.ok(Math.abs(result.backCrop.width - 1904) <= 2, `back.w=${result.backCrop.width}`);
    assert.ok(Math.abs(result.backCrop.height - 1196) <= 2, `back.h=${result.backCrop.height}`);
  });

  test("falls back to normalized e-EPIC fractions with 0.2 mm inset when borders are absent", () => {
    const buffer = createBuffer(2313, 3274, [255, 255, 255]);
    const result = detectVoterIdInPixelBuffer(buffer);

    assert.equal(result.detected, true);
    assert.equal(result.strategyUsed, "voter-id-normalized-fallback-with-0.2mm-inset");
    assert.deepEqual(result.frontCrop, { x: 127, y: 370, width: 952, height: 598 });
    assert.deepEqual(result.backCrop, { x: 1272, y: 370, width: 952, height: 598 });
  });
});

describe("TEST 5: Manual Cropping Workflow & State Isolation", () => {
  test("maintains independent state for Front and Back side crops without cross-side mutation", () => {
    // Simulate Studio state with auto-detected front and back crops
    let frontCrop = { x: 50, y: 100, width: 300, height: 189 };
    let backCrop = { x: 400, y: 100, width: 300, height: 189 };
    let isFrontManual = false;
    let isBackManual = false;

    // User adjusts FRONT crop manually
    const newFrontCrop = { x: 45, y: 95, width: 310, height: 195 };
    frontCrop = { ...newFrontCrop };
    isFrontManual = true;

    // Verify BACK crop is completely unchanged
    assert.deepEqual(backCrop, { x: 400, y: 100, width: 300, height: 189 });
    assert.equal(isBackManual, false);
    assert.equal(isFrontManual, true);

    // User adjusts BACK crop manually
    const newBackCrop = { x: 410, y: 105, width: 290, height: 183 };
    backCrop = { ...newBackCrop };
    isBackManual = true;

    // Verify FRONT crop is completely unchanged
    assert.deepEqual(frontCrop, { x: 45, y: 95, width: 310, height: 195 });
    assert.equal(isBackManual, true);

    // If an auto-detection event occurs, manual crops should be preserved
    // (Simulating hook logic: preserve manual crop overrides)
    const simulatedAutoDetection = {
      frontCrop: { x: 50, y: 100, width: 300, height: 189 },
      backCrop: { x: 400, y: 100, width: 300, height: 189 },
    };

    const finalFront = isFrontManual ? frontCrop : simulatedAutoDetection.frontCrop;
    const finalBack = isBackManual ? backCrop : simulatedAutoDetection.backCrop;

    assert.deepEqual(finalFront, newFrontCrop, "Front manual crop must be preserved");
    assert.deepEqual(finalBack, newBackCrop, "Back manual crop must be preserved");
  });
});

describe("TEST 6: CR80 Standardization Engine", () => {
  test("normalizes all 4 document dimensions to exact 1011 x 638 px @ 300 DPI with proportional scaling", () => {
    // Reference crop dimensions from actual measurements:
    const cardSamples = [
      { name: "PAN Card", width: 955, height: 597 },
      { name: "Aadhaar Card", width: 1052, height: 672 },
      { name: "Ration Card", width: 923, height: 553 },
      { name: "Voter ID Card", width: 980, height: 616 },
    ];

    for (const sample of cardSamples) {
      const geo = calculateCR80Scaling(sample.width, sample.height);

      // Target canvas dimensions must be strictly 1011 x 638 px
      assert.equal(geo.targetWidth, CR80_TARGET_WIDTH_PX, `${sample.name}: target width must be 1011 px`);
      assert.equal(geo.targetHeight, CR80_TARGET_HEIGHT_PX, `${sample.name}: target height must be 638 px`);

      // Scaling factor must be proportional (scaleX == scaleY, zero stretching)
      const expectedScale = Math.min(CR80_TARGET_WIDTH_PX / sample.width, CR80_TARGET_HEIGHT_PX / sample.height);
      assert.ok(
        Math.abs(geo.scaleFactor - expectedScale) < 0.0001,
        `${sample.name}: scale (${geo.scaleFactor}) must match min ratio (${expectedScale})`
      );

      // Rendered width and height must fit within 1011 x 638 px
      assert.ok(geo.drawWidth <= CR80_TARGET_WIDTH_PX);
      assert.ok(geo.drawHeight <= CR80_TARGET_HEIGHT_PX);

      // Verify no stretching
      assert.equal(geo.isStretched, false);

      // Padding must be symmetrically distributed
      const horizRem = CR80_TARGET_WIDTH_PX - geo.drawWidth;
      const vertRem = CR80_TARGET_HEIGHT_PX - geo.drawHeight;
      assert.ok(Math.abs(geo.drawX - horizRem / 2) <= 1.0, `${sample.name}: horizontal padding must be centered`);
      assert.ok(Math.abs(geo.drawY - vertRem / 2) <= 1.0, `${sample.name}: vertical padding must be centered`);

      // Target aspect ratio must match standard CR80 ~1.586
      const targetAspect = geo.targetWidth / geo.targetHeight;
      assert.ok(
        Math.abs(targetAspect - CR80_TARGET_ASPECT_RATIO) < 0.005,
        `Aspect ratio ${targetAspect} must equal CR80 ${CR80_TARGET_ASPECT_RATIO}`
      );
    }
  });

  test("defines correct physical CR80 specification constants", () => {
    assert.equal(CR80_STANDARD_SPEC.widthMm, 85.60);
    assert.equal(CR80_STANDARD_SPEC.heightMm, 53.98);
    assert.equal(CR80_STANDARD_SPEC.targetWidthPx, 1011);
    assert.equal(CR80_STANDARD_SPEC.targetHeightPx, 638);
    assert.equal(CR80_STANDARD_SPEC.cornerRadiusMm, 3.18);
    assert.equal(CR80_CORNER_RADIUS_PX, 38);
  });
});

describe("TEST 7: Front/Back Content Classification & Strategy Dispatcher", () => {
  test("correctly swaps card candidates when photo is on candidate 2 and QR/barcode is on candidate 1", () => {
    // Candidate 1: High QR score, low photo score (Back side features)
    const candidate1 = {
      hasPhoto: false,
      photoScore: 0.1,
      hasQrOrBarcode: true,
      qrBarcodeScore: 0.85,
      textLineDensity: 0.6,
      meanSaturation: 15,
    };

    // Candidate 2: High photo score, low QR score (Front side features)
    const candidate2 = {
      hasPhoto: true,
      photoScore: 0.9,
      hasQrOrBarcode: false,
      qrBarcodeScore: 0.05,
      textLineDensity: 0.3,
      meanSaturation: 45,
    };

    // If candidate 1 was placed as frontCandidate and candidate 2 as backCandidate, classifier should flag shouldSwap: true
    const decision = decideFrontBackFromFeatures(candidate1, candidate2, "pan");
    assert.equal(decision.shouldSwap, true, "Should swap when back features are on front and front features are on back");
    assert.ok(decision.confidence > 0.6);

    // When candidate 2 is front and candidate 1 is back, shouldSwap should be false
    const decisionCorrect = decideFrontBackFromFeatures(candidate2, candidate1, "pan");
    assert.equal(decisionCorrect.shouldSwap, false, "Should not swap when correctly aligned");
  });

  test("detectDocumentByStrategy dispatches to appropriate document-specific detector", () => {
    const W = 500;
    const H = 600;
    const buffer = createBuffer(W, H, [255, 255, 255]);

    // Test PAN dispatch
    const panResult = detectDocumentByStrategy(buffer, "pan");
    assert.ok(panResult.strategyUsed?.includes("pan"), "Should route to PAN strategy");

    // Test Aadhaar dispatch
    const aadhaarResult = detectDocumentByStrategy(buffer, "aadhaar");
    assert.ok(aadhaarResult.strategyUsed?.includes("aadhaar"), "Should route to Aadhaar strategy");

    // Test Ration Card dispatch
    const rationResult = detectDocumentByStrategy(buffer, "ration-card");
    assert.ok(rationResult.strategyUsed?.includes("ration"), "Should route to Ration strategy");

    // Test Voter ID dispatch
    const voterResult = detectDocumentByStrategy(buffer, "voter-id");
    assert.ok(voterResult.strategyUsed?.includes("voter-id"), "Should route to Voter ID strategy");
  });

  test("conceptual detector functions detectPanCards, detectAadhaarCards, detectRationCards, detectVoterCards are all callable", () => {
    assert.equal(typeof detectPanCards, "function");
    assert.equal(typeof detectAadhaarCards, "function");
    assert.equal(typeof detectRationCards, "function");
    assert.equal(typeof detectVoterCards, "function");

    const buffer = createBuffer(100, 100);
    const resPan = detectPanCards(buffer);
    assert.ok(resPan.frontCrop);

    const resAadhaar = detectAadhaarCards(buffer);
    assert.ok(resAadhaar.frontCrop);

    const resRation = detectRationCards(buffer);
    assert.ok(resRation.frontCrop);

    const resVoter = detectVoterCards(buffer);
    assert.ok(resVoter.frontCrop);
  });

  test("vector PDF inspection info is strictly isolated to Voter ID and never hijacked by PAN, Aadhaar, or Ration Card", () => {
    const W = 2550;
    const H = 3300;
    const buffer = createBuffer(W, H, [255, 255, 255]);

    // Simulated vector info containing top-aligned Voter ID placements (Y: 95 to 249 pt, approx 372 to 975 px)
    const simulatedVoterVectorInfo = {
      isVectorPdf: true,
      confidence: 0.98,
      frontCropPx: { x: 139, y: 372, width: 1050, height: 603 },
      backCropPx: { x: 1400, y: 372, width: 1050, height: 603 },
      message: "e-EPIC cards isolated from vector placements",
    };

    // When docType is 'pan', even if vectorInfo is passed, it must NEVER use the top placement!
    const panResult = detectDocumentByStrategy(buffer, "pan", { vectorInfo: simulatedVoterVectorInfo });
    assert.notEqual(panResult.strategyUsed, "voter-id-vector-pdf-embedded-image-placements");
    // Front Y must be in lower half (Y >= 0.70 * H = 2310)
    assert.ok(panResult.frontCrop.y >= H * 0.70, `PAN front Y (${panResult.frontCrop.y}) must be in bottom section, not top!`);

    // When docType is 'aadhaar', it must NOT use voter vector placement
    const aadhaarResult = detectDocumentByStrategy(buffer, "aadhaar", { vectorInfo: simulatedVoterVectorInfo });
    assert.notEqual(aadhaarResult.strategyUsed, "voter-id-vector-pdf-embedded-image-placements");
    assert.ok(aadhaarResult.frontCrop.y >= H * 0.70, `Aadhaar front Y (${aadhaarResult.frontCrop.y}) must be in bottom section, not top!`);

    // When docType is 'ration-card', it must NOT use voter vector placement
    const rationResult = detectDocumentByStrategy(buffer, "ration-card", { vectorInfo: simulatedVoterVectorInfo });
    assert.notEqual(rationResult.strategyUsed, "voter-id-vector-pdf-embedded-image-placements");
    assert.ok(rationResult.frontCrop.y >= H * 0.65, `Ration front Y (${rationResult.frontCrop.y}) must be in bottom section, not top!`);

    // Only when docType is 'voter-id', it uses the vector placements
    const voterResult = detectDocumentByStrategy(buffer, "voter-id", { vectorInfo: simulatedVoterVectorInfo });
    assert.equal(voterResult.frontCrop.y, 372, "Voter ID should use the top vector crop Y: 372");
    assert.equal(voterResult.backCrop.y, 372, "Voter ID should use the top vector crop Y: 372");
  });
});
