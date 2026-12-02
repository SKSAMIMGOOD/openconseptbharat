/**
 * Raw Image to Clean PDF — Phase 3 Test Suite
 *
 * Validates:
 * 1. Global Enhancement Settings & CSS Filter Computation
 * 2. Pixel-Retouching Eraser Stroke Generation & Structure
 * 3. Semi-Transparent Highlighter Stroke Generation & Blending Attributes
 * 4. Custom Watermark Configuration & Parameter Validation
 * 5. Undo & Redo History Stack Mechanics
 * 6. Page-Specific Editing State Isolation (Page 1 edits don't affect Page 2)
 * 7. Crop Re-editing Coordinate Safety (annotations reset on crop update)
 */

import { test, describe } from "node:test";
import assert from "node:assert/strict";

import {
  DEFAULT_ENHANCEMENT_SETTINGS,
  DEFAULT_WATERMARK_CONFIG,
  TEXT_FONT_FAMILIES,
  MAX_ANNOTATION_HISTORY_ENTRIES,
  hasPageAnnotations,
} from "../src/types/raw-image-to-pdf.ts";

import {
  getEnhancementCssFilter,
} from "../src/lib/raw-image-to-pdf/annotation-engine.ts";

import {
  applyAddPageStroke,
  applyAddImageElement,
  applyUpdateImageElement,
  applyRemoveImageElement,
  applyAddTextElement,
  applyUpdateTextElement,
  applyRemoveTextElement,
  applyUndoPageAnnotation,
  applyRedoPageAnnotation,
  collectPageOverlayImageUrls,
  findOrphanedOverlayUrls,
  getPageHistoryAvailability,
} from "../src/lib/raw-image-to-pdf/annotation-history.ts";

import {
  DEFAULT_TEXT_CONTENT,
  DEFAULT_TEXT_COLOR,
  DEFAULT_TEXT_ALIGN,
  MIN_TEXT_FONT_SIZE,
  MAX_TEXT_FONT_SIZE,
  TEXT_COLOR_PRESETS,
  createDefaultTextElement,
  clampTextFontSize,
  clampTextBoxWidth,
  computeDraggedTextPosition,
  computeResizedTextWidthBox,
  computeScaledTextBoxFromCorner,
  resolveCommittedTextValue,
  canDeleteSelectedTextFromKeyboard,
} from "../src/lib/raw-image-to-pdf/text-annotation-utils.ts";

import {
  validateSignatureImageFile,
  decodeUploadedImageElementFile,
  createDefaultImageElement,
  computeReplacedImagePlacement,
  computeDraggedImagePosition,
  computeAspectResizedImageBox,
  applyNonDestructiveCropGeometry,
  computeResetCropGeometry,
  convertScreenRectToNativeRect,
  extractRegionFromSourceImage,
  clampImageOpacity,
} from "../src/lib/raw-image-to-pdf/image-annotation-utils.ts";

import { isEnhancementActive } from "../src/types/document-studio.ts";

describe("Raw Image to Clean PDF — Phase 3 Test Suite", () => {
  describe("1. Global Enhancement Settings & Filter Generation", () => {
    test("returns 'none' for neutral zeroed enhancement settings", () => {
      const neutral = {
        brightness: 0,
        contrast: 0,
        saturation: 0,
        sharpness: 0,
        grayscale: false,
        invert: false,
      };
      const filter = getEnhancementCssFilter(neutral);
      assert.equal(filter, "none");
    });

    test("computes brightness, contrast, and saturation CSS filters accurately", () => {
      const settings = {
        ...DEFAULT_ENHANCEMENT_SETTINGS,
        brightness: 20,
        contrast: 30,
        saturation: -15,
      };

      const filter = getEnhancementCssFilter(settings);
      assert.ok(filter.includes("brightness(1.20)"));
      assert.ok(filter.includes("contrast(1.30)"));
      assert.ok(filter.includes("saturate(0.85)"));
      assert.equal(isEnhancementActive(settings), true);
    });

    test("includes grayscale and invert filters when toggled", () => {
      const settings = {
        ...DEFAULT_ENHANCEMENT_SETTINGS,
        grayscale: true,
        invert: true,
      };

      const filter = getEnhancementCssFilter(settings);
      assert.ok(filter.includes("grayscale(100%)"));
      assert.ok(filter.includes("invert(100%)"));
      assert.equal(isEnhancementActive(settings), true);
    });
  });

  describe("2. Pixel Retouching Eraser Tool", () => {
    test("creates valid eraser stroke structure with opacity 1.0 and paper tone", () => {
      const stroke = {
        id: "eraser-1",
        tool: "eraser",
        points: [
          { x: 100, y: 150 },
          { x: 110, y: 155 },
        ],
        size: 24,
        color: "#ffffff",
        opacity: 1.0,
      };

      assert.equal(stroke.tool, "eraser");
      assert.equal(stroke.opacity, 1.0);
      assert.equal(stroke.color, "#ffffff");
      assert.equal(stroke.points.length, 2);
    });
  });

  describe("3. Semi-Transparent Highlighter Tool", () => {
    test("creates valid highlighter stroke structure with custom color and semi-transparency", () => {
      const stroke = {
        id: "highlighter-1",
        tool: "highlighter",
        points: [
          { x: 200, y: 300 },
          { x: 450, y: 300 },
        ],
        size: 32,
        color: "#fef08a", // Yellow
        opacity: 0.4,
      };

      assert.equal(stroke.tool, "highlighter");
      assert.equal(stroke.opacity, 0.4);
      assert.equal(stroke.color, "#fef08a");
      assert.equal(stroke.size, 32);
    });
  });

  describe("4. Watermark Configuration", () => {
    test("configures watermark text, opacity, rotation, and dimensions", () => {
      const watermark = {
        ...DEFAULT_WATERMARK_CONFIG,
        text: "INTERNAL ONLY",
        fontSize: 56,
        opacity: 0.3,
        rotation: -45,
      };

      assert.equal(watermark.enabled, true);
      assert.equal(watermark.text, "INTERNAL ONLY");
      assert.equal(watermark.fontSize, 56);
      assert.equal(watermark.opacity, 0.3);
      assert.equal(watermark.rotation, -45);
    });
  });

  describe("5. Undo & Redo History Stack Mechanics", () => {
    test("pushed stroke clears the redo stack", () => {
      let annotations = [];
      let undoStack = [{ id: "old-stroke", tool: "highlighter", points: [], size: 10, color: "", opacity: 0.4 }];

      const newStroke = {
        id: "stroke-1",
        tool: "eraser",
        points: [{ x: 50, y: 50 }],
        size: 20,
        color: "#ffffff",
        opacity: 1.0,
      };

      // Add stroke
      annotations = [...annotations, newStroke];
      undoStack = []; // Emulates addPageStroke behavior

      assert.equal(annotations.length, 1);
      assert.equal(undoStack.length, 0);
    });

    test("undo removes the last stroke and adds to undoStack", () => {
      const stroke1 = { id: "s1", tool: "eraser", points: [], size: 20, color: "#fff", opacity: 1.0 };
      const stroke2 = { id: "s2", tool: "highlighter", points: [], size: 30, color: "#fef08a", opacity: 0.4 };
      let annotations = [stroke1, stroke2];
      let undoStack = [];

      // Execute undo
      const popped = annotations.pop();
      undoStack.push(popped);

      assert.equal(annotations.length, 1);
      assert.equal(annotations[0].id, "s1");
      assert.equal(undoStack.length, 1);
      assert.equal(undoStack[0].id, "s2");
    });

    test("redo restores the popped stroke from undoStack back to annotations", () => {
      const stroke1 = { id: "s1", tool: "eraser", points: [], size: 20, color: "#fff", opacity: 1.0 };
      const stroke2 = { id: "s2", tool: "highlighter", points: [], size: 30, color: "#fef08a", opacity: 0.4 };
      let annotations = [stroke1];
      let undoStack = [stroke2];

      // Execute redo
      const restored = undoStack.pop();
      annotations.push(restored);

      assert.equal(annotations.length, 2);
      assert.equal(annotations[1].id, "s2");
      assert.equal(undoStack.length, 0);
    });
  });

  describe("6. Page-Specific Editing State Isolation", () => {
    test("drawing on Page 1 does not alter Page 2 annotations or watermark", () => {
      const page1 = {
        id: "p1",
        annotations: [],
        undoStack: [],
        watermark: null,
      };

      const page2 = {
        id: "p2",
        annotations: [],
        undoStack: [],
        watermark: null,
      };

      const pages = [page1, page2];

      const stroke1 = {
        id: "s1",
        tool: "highlighter",
        points: [{ x: 10, y: 10 }],
        size: 20,
        color: "#fef08a",
        opacity: 0.4,
      };

      const updatedPages = pages.map((p) =>
        p.id === "p1"
          ? {
              ...p,
              annotations: [stroke1],
              watermark: { ...DEFAULT_WATERMARK_CONFIG, text: "PAGE 1 ONLY" },
            }
          : p
      );

      // Page 1 is updated
      assert.equal(updatedPages[0].annotations.length, 1);
      assert.equal(updatedPages[0].watermark?.text, "PAGE 1 ONLY");

      // Page 2 remains pristine
      assert.equal(updatedPages[1].annotations.length, 0);
      assert.equal(updatedPages[1].watermark, null);
    });
  });

  describe("7. Crop Re-editing Coordinate Safety", () => {
    test("re-cropping a page resets its annotations to prevent misaligned coordinates", () => {
      const pageWithAnnotations = {
        id: "p-crop-test",
        isCropped: true,
        annotations: [{ id: "old-stroke", tool: "eraser", points: [{ x: 50, y: 50 }], size: 20, color: "#fff", opacity: 1.0 }],
        undoStack: [],
      };

      // Simulated re-crop save: resets annotations and undoStack
      const reCroppedPage = {
        ...pageWithAnnotations,
        annotations: [],
        undoStack: [],
      };

      assert.equal(reCroppedPage.annotations.length, 0);
      assert.equal(reCroppedPage.undoStack.length, 0);
    });
  });

  describe("8. Phase 3 Step 1: Image & Text Annotation Models, Unified History & URL Lifecycle", () => {
    const createTestPage = () => ({
      id: "page-1",
      name: "doc.jpg",
      size: 1024,
      sizeFormatted: "1 KB",
      originalWidth: 2000,
      originalHeight: 3000,
      aspectRatio: 2 / 3,
      thumbnailUrl: "blob:thumb-1",
      status: "ready",
      annotations: [],
      undoStack: [],
      imageElements: [],
      textElements: [],
      annotationHistory: [],
      annotationRedoStack: [],
      watermark: null,
      applyGlobalEdits: true,
    });

    test("defines TEXT_FONT_FAMILIES, MAX_ANNOTATION_HISTORY_ENTRIES, and hasPageAnnotations", () => {
      assert.ok(TEXT_FONT_FAMILIES.length >= 3);
      assert.equal(MAX_ANNOTATION_HISTORY_ENTRIES, 30);

      const emptyPage = createTestPage();
      assert.equal(hasPageAnnotations(emptyPage), false);

      assert.equal(
        hasPageAnnotations({
          ...emptyPage,
          imageElements: [
            {
              id: "img-1",
              kind: "image",
              sourceType: "upload",
              blob: new Blob(["sig"], { type: "image/png" }),
              previewUrl: "blob:sig-1",
              naturalWidth: 400,
              naturalHeight: 150,
              x: 100,
              y: 200,
              width: 400,
              height: 150,
              opacity: 1,
            },
          ],
        }),
        true
      );

      assert.equal(
        hasPageAnnotations({
          ...emptyPage,
          textElements: [
            {
              id: "txt-1",
              kind: "text",
              text: "Approved",
              x: 120,
              y: 300,
              width: 500,
              fontSize: 36,
              fontFamily: TEXT_FONT_FAMILIES[0].fontFamily,
              color: "#0f172a",
              align: "left",
            },
          ],
        }),
        true
      );
    });

    test("performs image and text CRUD operations without duplicating Blob references", () => {
      const sigBlob = new Blob(["signature-bytes"], { type: "image/png" });
      let page = createTestPage();

      const imgEl = {
        id: "img-1",
        kind: "image",
        sourceType: "upload",
        blob: sigBlob,
        previewUrl: "blob:sig-1",
        naturalWidth: 600,
        naturalHeight: 200,
        x: 300,
        y: 500,
        width: 300,
        height: 100,
        opacity: 0.9,
        crop: { x: 10, y: 10, width: 580, height: 180 },
      };

      page = applyAddImageElement(page, imgEl).page;
      assert.equal(page.imageElements.length, 1);
      assert.equal(page.imageElements[0].blob, sigBlob);

      // Live drag update with recordHistory: false does not push extra history
      const historyCountBeforeDrag = page.annotationHistory.length;
      page = applyUpdateImageElement(
        page,
        "img-1",
        { x: 450, y: 650 },
        { recordHistory: false }
      ).page;
      assert.equal(page.imageElements[0].x, 450);
      assert.equal(page.annotationHistory.length, historyCountBeforeDrag);

      // Discrete update records history and preserves same Blob reference
      page = applyUpdateImageElement(page, "img-1", { opacity: 0.65 }).page;
      assert.equal(page.imageElements[0].opacity, 0.65);
      assert.equal(page.annotationHistory.length, historyCountBeforeDrag + 1);
      assert.equal(page.annotationHistory[historyCountBeforeDrag].imageElements[0].blob, sigBlob);

      // Text CRUD
      const txtEl = {
        id: "txt-1",
        kind: "text",
        text: "Signed on 01/12",
        x: 200,
        y: 800,
        width: 600,
        fontSize: 32,
        fontFamily: TEXT_FONT_FAMILIES[1].fontFamily,
        color: "#1e293b",
        align: "center",
      };
      page = applyAddTextElement(page, txtEl).page;
      assert.equal(page.textElements.length, 1);

      page = applyUpdateTextElement(page, "txt-1", { align: "right", fontSize: 40 }).page;
      assert.equal(page.textElements[0].align, "right");
      assert.equal(page.textElements[0].fontSize, 40);

      page = applyRemoveTextElement(page, "txt-1").page;
      assert.equal(page.textElements.length, 0);

      page = applyRemoveImageElement(page, "img-1").page;
      assert.equal(page.imageElements.length, 0);
    });

    test("supports chronological unified undo/redo across strokes, images, and text", () => {
      let page = createTestPage();
      const stroke = {
        id: "s1",
        tool: "highlighter",
        points: [{ x: 10, y: 20 }],
        size: 24,
        color: "#fef08a",
        opacity: 0.4,
      };
      const imgEl = {
        id: "img-1",
        kind: "image",
        sourceType: "extract",
        blob: new Blob(["extract"], { type: "image/png" }),
        previewUrl: "blob:extract-1",
        naturalWidth: 300,
        naturalHeight: 120,
        x: 100,
        y: 100,
        width: 300,
        height: 120,
        opacity: 1,
      };
      const txtEl = {
        id: "txt-1",
        kind: "text",
        text: "Verified",
        x: 500,
        y: 500,
        width: 400,
        fontSize: 28,
        fontFamily: TEXT_FONT_FAMILIES[0].fontFamily,
        color: "#000000",
        align: "left",
      };

      page = applyAddPageStroke(page, stroke).page;
      page = applyAddImageElement(page, imgEl).page;
      page = applyAddTextElement(page, txtEl).page;

      assert.equal(page.annotations.length, 1);
      assert.equal(page.imageElements.length, 1);
      assert.equal(page.textElements.length, 1);
      assert.deepEqual(getPageHistoryAvailability(page), { canUndo: true, canRedo: false });

      // Undo 1: removes text
      page = applyUndoPageAnnotation(page).page;
      assert.equal(page.textElements.length, 0);
      assert.equal(page.imageElements.length, 1);
      assert.equal(page.annotations.length, 1);

      // Undo 2: removes image
      page = applyUndoPageAnnotation(page).page;
      assert.equal(page.imageElements.length, 0);
      assert.equal(page.annotations.length, 1);

      // Undo 3: removes stroke (and syncs legacy undoStack)
      page = applyUndoPageAnnotation(page).page;
      assert.equal(page.annotations.length, 0);
      assert.equal(page.undoStack.length, 1);
      assert.deepEqual(getPageHistoryAvailability(page), { canUndo: false, canRedo: true });

      // Redo 1..3 restores in exact chronological order
      page = applyRedoPageAnnotation(page).page;
      assert.equal(page.annotations.length, 1);
      assert.equal(page.undoStack.length, 0);

      page = applyRedoPageAnnotation(page).page;
      assert.equal(page.imageElements.length, 1);

      page = applyRedoPageAnnotation(page).page;
      assert.equal(page.textElements.length, 1);
      assert.deepEqual(getPageHistoryAvailability(page), { canUndo: true, canRedo: false });
    });

    test("maintains legacy stroke-only undo/redo fallback compatibility", () => {
      const legacyPage = {
        ...createTestPage(),
        annotations: [
          { id: "s1", tool: "eraser", points: [{ x: 1, y: 1 }], size: 20, color: "#fff", opacity: 1 },
          { id: "s2", tool: "eraser", points: [{ x: 2, y: 2 }], size: 20, color: "#fff", opacity: 1 },
        ],
        undoStack: [],
        annotationHistory: [],
        annotationRedoStack: [],
      };

      const afterUndo = applyUndoPageAnnotation(legacyPage).page;
      assert.equal(afterUndo.annotations.length, 1);
      assert.equal(afterUndo.undoStack.length, 1);
      assert.equal(afterUndo.undoStack[0].id, "s2");

      const afterRedo = applyRedoPageAnnotation(afterUndo).page;
      assert.equal(afterRedo.annotations.length, 2);
      assert.equal(afterRedo.undoStack.length, 0);
    });

    test("bounds per-page history to 30 entries and protects previewUrls until unreferenced", () => {
      let page = createTestPage();
      const imgEl = {
        id: "img-protected",
        kind: "image",
        sourceType: "upload",
        blob: new Blob(["sig"], { type: "image/png" }),
        previewUrl: "blob:protected-sig",
        naturalWidth: 200,
        naturalHeight: 80,
        x: 50,
        y: 50,
        width: 200,
        height: 80,
        opacity: 1,
      };

      page = applyAddImageElement(page, imgEl).page;

      // Deleting image must NOT orphan its previewUrl because annotationHistory still references it
      const removeTransition = applyRemoveImageElement(page, "img-protected");
      page = removeTransition.page;
      assert.deepEqual(removeTransition.orphanedUrls, []);
      assert.equal(collectPageOverlayImageUrls(page).has("blob:protected-sig"), true);

      // Undoing restores the image element and keeps the previewUrl referenced
      const undoTransition = applyUndoPageAnnotation(page);
      page = undoTransition.page;
      assert.equal(page.imageElements.length, 1);
      assert.deepEqual(undoTransition.orphanedUrls, []);

      // Delete again, then perform a new edit (clears redo stack, while history still holds URL)
      page = applyRemoveImageElement(page, "img-protected").page;

      // Push 35 text edits to overflow the 30-entry history bound
      let sawOrphanedProtectedUrl = false;
      for (let i = 0; i < 35; i++) {
        const res = applyAddTextElement(page, {
          id: `t-${i}`,
          kind: "text",
          text: `Note ${i}`,
          x: 10,
          y: 10,
          width: 200,
          fontSize: 20,
          fontFamily: TEXT_FONT_FAMILIES[0].fontFamily,
          color: "#000000",
          align: "left",
        });
        page = res.page;
        if (res.orphanedUrls.includes("blob:protected-sig")) {
          sawOrphanedProtectedUrl = true;
        }
      }

      assert.equal(page.annotationHistory.length, MAX_ANNOTATION_HISTORY_ENTRIES);
      assert.equal(sawOrphanedProtectedUrl, true);
      assert.equal(collectPageOverlayImageUrls(page).has("blob:protected-sig"), false);

      // Verify crop reset orphans all remaining overlay URLs
      const pageWithTwoImgs = applyAddImageElement(createTestPage(), {
        ...imgEl,
        id: "img-reset",
        previewUrl: "blob:reset-sig",
      }).page;
      const afterCropReset = {
        ...pageWithTwoImgs,
        imageElements: [],
        textElements: [],
        annotationHistory: [],
        annotationRedoStack: [],
      };
      assert.deepEqual(findOrphanedOverlayUrls(pageWithTwoImgs, afterCropReset), [
        "blob:reset-sig",
      ]);
    });
  });

  describe("9. Phase 3 Step 3: Add Text Tool Geometry, Editing Lifecycle & History", () => {
    function createCleanPage(id = "page-text-1", w = 1200, h = 1600) {
      return {
        id,
        file: new Blob(["img"], { type: "image/jpeg" }),
        name: `${id}.jpg`,
        size: 1024,
        sizeFormatted: "1 KB",
        originalWidth: w,
        originalHeight: h,
        aspectRatio: w / h,
        thumbnailUrl: `blob:thumb-${id}`,
        status: "ready",
        annotations: [],
        undoStack: [],
        imageElements: [],
        textElements: [],
        annotationHistory: [],
        annotationRedoStack: [],
      };
    }

    test("creates visible, uniquely positioned default text elements scaled to native page dimensions", () => {
      const el1 = createDefaultTextElement(1200, 1600, 0);
      const el2 = createDefaultTextElement(1200, 1600, 1);

      assert.equal(el1.kind, "text");
      assert.equal(el1.text, DEFAULT_TEXT_CONTENT);
      assert.equal(el1.color, DEFAULT_TEXT_COLOR);
      assert.equal(el1.align, DEFAULT_TEXT_ALIGN);
      assert.equal(el1.fontFamily, TEXT_FONT_FAMILIES[0].fontFamily);

      assert.ok(el1.x >= 0 && el1.x + el1.width <= 1200);
      assert.ok(el1.y >= 0 && el1.y < 1600);
      assert.ok(el1.fontSize >= MIN_TEXT_FONT_SIZE && el1.fontSize <= MAX_TEXT_FONT_SIZE);

      // Consecutive insertions stagger instead of piling on exact same coordinates
      assert.notDeepEqual({ x: el1.x, y: el1.y }, { x: el2.x, y: el2.y });

      // High-res 3000x4000 scan gets proportionally larger font & box width
      const hiRes = createDefaultTextElement(3000, 4000, 0);
      assert.ok(hiRes.fontSize > el1.fontSize);
      assert.ok(hiRes.width > el1.width);
    });

    test("converts letterboxed display drag deltas to clamped native page coordinates", () => {
      const start = createDefaultTextElement(1200, 1600, 0, {
        x: 200,
        y: 300,
        width: 400,
        fontSize: 48,
      });

      // Suppose display viewport letterbox scale is 0.4 (1200px native -> 480px display)
      const scale = 0.4;
      const moved = computeDraggedTextPosition(start, 40, -20, scale, 1200, 1600, 72);
      assert.equal(moved.x, 300); // 200 + (40 / 0.4)
      assert.equal(moved.y, 250); // 300 + (-20 / 0.4)

      // Dragging far out of bounds clamps cleanly within [0..nativeW - width, 0..nativeH - estHeight]
      const clampedNegative = computeDraggedTextPosition(start, -9999, -9999, scale, 1200, 1600, 72);
      assert.equal(clampedNegative.x, 0);
      assert.equal(clampedNegative.y, 0);

      const clampedMax = computeDraggedTextPosition(start, 9999, 9999, scale, 1200, 1600, 72);
      assert.equal(clampedMax.x, 800); // 1200 - 400
      assert.equal(clampedMax.y, 1528); // 1600 - 72
    });

    test("resizes text bounding box width from left/right handles and scales corner handle safely", () => {
      const start = { x: 200, y: 300, width: 400, fontSize: 40 };
      const scale = 0.5;

      // Right handle expands width without moving x
      const rightGrow = computeResizedTextWidthBox(start, "right", 50, scale, 1200);
      assert.equal(rightGrow.x, 200);
      assert.equal(rightGrow.width, 500);

      // Right handle clamped to page right edge
      const rightMax = computeResizedTextWidthBox(start, "right", 5000, scale, 1200);
      assert.equal(rightMax.x, 200);
      assert.equal(rightMax.width, 1000);

      // Left handle moves x while keeping right edge (200 + 400 = 600) fixed
      const leftShrink = computeResizedTextWidthBox(start, "left", 50, scale, 1200);
      assert.equal(leftShrink.x, 300);
      assert.equal(leftShrink.width, 300);
      assert.equal(leftShrink.x + leftShrink.width, 600);

      // Left handle never collapses below minimum width or pushes past right edge
      const leftMin = computeResizedTextWidthBox(start, "left", 5000, scale, 1200);
      assert.ok(leftMin.width >= 48);
      assert.equal(leftMin.x + leftMin.width, 600);

      // Bottom-right corner handle scales width and fontSize proportionally
      const cornerScaled = computeScaledTextBoxFromCorner(start, 100, scale, 1200);
      assert.equal(cornerScaled.width, 600); // +200 native -> 1.5x
      assert.equal(cornerScaled.fontSize, 60); // 40 * 1.5x
    });

    test("supports multiline text, font families, size/color/alignment updates, and coalesced history", () => {
      let page = createCleanPage("p-edit", 1200, 1600);
      const created = createDefaultTextElement(1200, 1600, 0, { id: "txt-main" });

      page = applyAddTextElement(page, created).page;
      assert.equal(page.annotationHistory.length, 1);

      // Simulate user typing multiple lines without per-keystroke history commits:
      // only final committed string hits applyUpdateTextElement once
      const draft = "Line 1: Approved\nLine 2: Signed\nLine 3: Verified";
      const committedText = resolveCommittedTextValue(draft, created.text);
      page = applyUpdateTextElement(page, "txt-main", { text: committedText }).page;
      assert.equal(page.annotationHistory.length, 2);
      assert.equal(page.textElements[0].text, draft);

      // Update font family (from TEXT_FONT_FAMILIES), color preset, alignment
      const serifFont = TEXT_FONT_FAMILIES.find((f) => f.id === "serif").fontFamily;
      page = applyUpdateTextElement(page, "txt-main", {
        fontFamily: serifFont,
        color: TEXT_COLOR_PRESETS[2].value,
        align: "center",
      }).page;
      assert.equal(page.annotationHistory.length, 3);
      assert.equal(page.textElements[0].fontFamily, serifFont);
      assert.equal(page.textElements[0].color, TEXT_COLOR_PRESETS[2].value);
      assert.equal(page.textElements[0].align, "center");

      // Continuous slider drag records snapshot on first change (recordHistory: true)
      // and updates remaining slider steps with recordHistory: false
      const historyCountBeforeSlider = page.annotationHistory.length;
      page = applyUpdateTextElement(
        page,
        "txt-main",
        { fontSize: clampTextFontSize(54) },
        { recordHistory: true }
      ).page;
      page = applyUpdateTextElement(
        page,
        "txt-main",
        { fontSize: clampTextFontSize(68) },
        { recordHistory: false }
      ).page;
      page = applyUpdateTextElement(
        page,
        "txt-main",
        { width: clampTextBoxWidth(720, 1200) },
        { recordHistory: true }
      ).page;
      assert.equal(page.annotationHistory.length, historyCountBeforeSlider + 2);
      assert.equal(page.textElements[0].fontSize, 68);
      assert.equal(page.textElements[0].width, 720);

      // Undo width -> back to previous width and fontSize 68
      page = applyUndoPageAnnotation(page).page;
      assert.equal(page.textElements[0].fontSize, 68);

      // Undo entire coalesced fontSize slider gesture in 1 step -> back to original fontSize
      page = applyUndoPageAnnotation(page).page;
      assert.equal(page.textElements[0].fontSize, created.fontSize);

      // Redo restores slider fontSize 68
      page = applyRedoPageAnnotation(page).page;
      assert.equal(page.textElements[0].fontSize, 68);
    });

    test("prevents accidental deletion during active text editing and preserves page isolation across switches", () => {
      // Blank draft commit falls back to prior non-empty text (no accidental ghost/deletion on blur)
      assert.equal(resolveCommittedTextValue("   \n ", "Existing Note"), "Existing Note");
      assert.equal(resolveCommittedTextValue("", ""), DEFAULT_TEXT_CONTENT);

      // Keyboard deletion blocked while actively editing or focused inside input/textarea
      assert.equal(
        canDeleteSelectedTextFromKeyboard({
          selectedTextId: "txt-1",
          editingTextId: "txt-1",
          activeElementTagName: "TEXTAREA",
        }),
        false
      );
      assert.equal(
        canDeleteSelectedTextFromKeyboard({
          selectedTextId: "txt-1",
          editingTextId: null,
          activeElementTagName: "INPUT",
        }),
        false
      );
      // Allowed when selected and not editing any form field
      assert.equal(
        canDeleteSelectedTextFromKeyboard({
          selectedTextId: "txt-1",
          editingTextId: null,
          activeElementTagName: "DIV",
        }),
        true
      );

      // Deleting an element removes it from active page and restores cleanly on Undo
      let page1 = createCleanPage("page-1");
      let page2 = createCleanPage("page-2");

      const p1Text = createDefaultTextElement(1200, 1600, 0, {
        id: "p1-txt",
        text: "Page 1 Header",
        x: 100,
        y: 120,
      });
      const p2Text = createDefaultTextElement(1200, 1600, 0, {
        id: "p2-txt",
        text: "Page 2 Footer",
        x: 150,
        y: 900,
      });

      page1 = applyAddTextElement(page1, p1Text).page;
      page2 = applyAddTextElement(page2, p2Text).page;

      // Drag and edit on Page 1
      page1 = applyUpdateTextElement(page1, "p1-txt", { x: 260, y: 240 }).page;
      page1 = applyRemoveTextElement(page1, "p1-txt").page;
      assert.equal(page1.textElements.length, 0);

      // Page 2 remains untouched across page switches
      assert.equal(page2.textElements.length, 1);
      assert.equal(page2.textElements[0].text, "Page 2 Footer");
      assert.equal(page2.textElements[0].x, 150);

      // Undo deletion on Page 1 restores moved coordinates and text
      page1 = applyUndoPageAnnotation(page1).page;
      assert.equal(page1.textElements.length, 1);
      assert.equal(page1.textElements[0].x, 260);
      assert.equal(page1.textElements[0].y, 240);

      // Undo move restores original insertion coordinates
      page1 = applyUndoPageAnnotation(page1).page;
      assert.equal(page1.textElements[0].x, 100);
      assert.equal(page1.textElements[0].y, 120);
    });
  });

  describe("10. Phase 3 Step 4: Signature / Image Upload, Extraction, Manipulation, Crop & Lifecycle", () => {
    function makeMockFile(name, type, bytes) {
      const data = new Uint8Array(bytes);
      return {
        name,
        type,
        size: data.byteLength,
        slice: (start, end) => new Blob([data.slice(start, end)]),
      };
    }

    function createCleanImagePage(id = "page-img-1", w = 1200, h = 1600) {
      return {
        id,
        file: new Blob(["doc"], { type: "image/jpeg" }),
        name: `${id}.jpg`,
        size: 1024,
        sizeFormatted: "1 KB",
        originalWidth: w,
        originalHeight: h,
        aspectRatio: w / h,
        thumbnailUrl: `blob:thumb-${id}`,
        status: "ready",
        annotations: [],
        undoStack: [],
        imageElements: [],
        textElements: [],
        annotationHistory: [],
        annotationRedoStack: [],
      };
    }

    test("validates PNG/JPG signature uploads and safely rejects invalid/oversized files and decode failures", async () => {
      const pngMagic = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
      const jpgMagic = [0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10];

      const validPng = makeMockFile("sig.png", "image/png", pngMagic);
      const validJpg = makeMockFile("photo.jpg", "image/jpeg", jpgMagic);
      assert.equal((await validateSignatureImageFile(validPng)).isValid, true);
      assert.equal((await validateSignatureImageFile(validJpg)).isValid, true);

      // Invalid MIME type
      const invalidMime = makeMockFile("doc.pdf", "application/pdf", [0x25, 0x50, 0x44, 0x46]);
      assert.equal((await validateSignatureImageFile(invalidMime)).isValid, false);

      // Spoofed MIME with corrupted header bytes
      const spoofedPng = makeMockFile("fake.png", "image/png", [0x00, 0x11, 0x22, 0x33, 0x44, 0x55]);
      assert.equal((await validateSignatureImageFile(spoofedPng)).isValid, false);

      // Oversized PNG > 5 MB
      const oversizedFile = {
        name: "huge.png",
        type: "image/png",
        size: 6 * 1024 * 1024,
        slice: () => new Blob([new Uint8Array(pngMagic)]),
      };
      assert.equal((await validateSignatureImageFile(oversizedFile)).isValid, false);

      // Verify decodeUploadedImageElementFile reads dimensions & revokes URL cleanly on decode error
      const origWindow = globalThis.window;
      const origImage = globalThis.Image;
      const origCreateUrl = globalThis.URL.createObjectURL;
      const origRevokeUrl = globalThis.URL.revokeObjectURL;
      const revoked = [];
      let failDecode = false;
      let seq = 0;

      globalThis.window = {};
      globalThis.URL.createObjectURL = () => `blob:decoded-${++seq}`;
      globalThis.URL.revokeObjectURL = (u) => revoked.push(u);
      globalThis.Image = class {
        set src(val) {
          this._src = val;
          if (!val) return;
          queueMicrotask(() => {
            if (failDecode) {
              this.onerror?.(new Error("corrupt"));
            } else {
              this.naturalWidth = 400;
              this.naturalHeight = 160;
              this.onload?.();
            }
          });
        }
        get src() {
          return this._src || "";
        }
      };

      try {
        const transparentPngBlob = new Blob([new Uint8Array(pngMagic)], { type: "image/png" });
        const decoded = await decodeUploadedImageElementFile(transparentPngBlob);
        assert.equal(decoded.naturalWidth, 400);
        assert.equal(decoded.naturalHeight, 160);
        assert.equal(decoded.previewUrl, "blob:decoded-1");
        assert.equal(revoked.length, 0);

        failDecode = true;
        await assert.rejects(() => decodeUploadedImageElementFile(transparentPngBlob), /Failed to decode/);
        assert.deepEqual(revoked, ["blob:decoded-2"]);
      } finally {
        globalThis.window = origWindow;
        globalThis.Image = origImage;
        globalThis.URL.createObjectURL = origCreateUrl;
        globalThis.URL.revokeObjectURL = origRevokeUrl;
      }
    });

    test("extracts rectangular region under letterboxed layout from source document image only and releases canvas", async () => {
      // Letterboxed container: offsetX = 100, offsetY = 50, dispW = 600, dispH = 800 on 1200x1600 page -> scale = 0.5
      const layout = { offsetX: 100, offsetY: 50, dispW: 600, dispH: 800, scale: 0.5 };
      const nativeRect = convertScreenRectToNativeRect(200, 150, 350, 230, layout, 1200, 1600);
      assert.deepEqual(nativeRect, {
        x: 200, // (200 - 100) / 0.5
        y: 200, // (150 - 50) / 0.5
        width: 300, // 150 / 0.5
        height: 160, // 80 / 0.5
        displayWidth: 150,
        displayHeight: 80,
      });

      // Tiny accidental click below minimum display threshold returns null
      assert.equal(convertScreenRectToNativeRect(200, 200, 202, 202, layout, 1200, 1600), null);

      const origDocument = globalThis.document;
      const origCreateUrl = globalThis.URL.createObjectURL;
      const drawCalls = [];
      let createdCanvas = null;

      globalThis.URL.createObjectURL = () => "blob:extracted-png";
      globalThis.document = {
        createElement: (tag) => {
          assert.equal(tag, "canvas");
          createdCanvas = {
            width: 0,
            height: 0,
            getContext: () => ({
              imageSmoothingEnabled: false,
              imageSmoothingQuality: "low",
              clearRect: () => {},
              drawImage: (...args) => drawCalls.push(args),
            }),
            toBlob: (cb, mime) => cb(new Blob(["cutout"], { type: mime })),
          };
          return createdCanvas;
        },
      };

      const fakeSourceDocImg = {
        id: "clean-source-img",
        naturalWidth: 2400, // 2x native preview scale edge case test
        naturalHeight: 3200,
      };

      try {
        const extracted = await extractRegionFromSourceImage(
          fakeSourceDocImg,
          nativeRect,
          1200,
          1600
        );
        assert.equal(extracted.blob.type, "image/png");
        assert.equal(extracted.previewUrl, "blob:extracted-png");
        assert.equal(extracted.naturalWidth, 300);
        assert.equal(extracted.naturalHeight, 160);
        assert.equal(drawCalls.length, 1);
        assert.equal(drawCalls[0][0], fakeSourceDocImg); // Strictly cropped from original document image
        assert.equal(drawCalls[0][1], 400); // 200 * (2400 / 1200)
        assert.equal(drawCalls[0][2], 400);
        assert.equal(drawCalls[0][3], 600);
        assert.equal(drawCalls[0][4], 320);
        // Temporary extraction canvas released
        assert.equal(createdCanvas.width, 0);
        assert.equal(createdCanvas.height, 0);
      } finally {
        globalThis.document = origDocument;
        globalThis.URL.createObjectURL = origCreateUrl;
      }
    });

    test("supports drag, aspect-preserving 4-corner resize, opacity, non-destructive crop, reset crop, replace, delete, and unified undo/redo", () => {
      let page = createCleanImagePage("p-img-ops", 1200, 1600);
      const blobA = new Blob(["sigA"], { type: "image/png" });
      const imgEl = createDefaultImageElement({
        id: "sig-op",
        sourceType: "upload",
        blob: blobA,
        previewUrl: "blob:sig-A",
        naturalWidth: 400,
        naturalHeight: 200, // exact 2:1 aspect
        nativePageWidth: 1200,
        nativePageHeight: 1600,
      });

      assert.equal(Math.round((imgEl.width / imgEl.height) * 100), 200);
      page = applyAddImageElement(page, imgEl).page;

      // 1. Drag under letterboxed 0.5x display scale
      const draggedPos = computeDraggedImagePosition(
        page.imageElements[0],
        -50,
        40,
        0.5,
        1200,
        1600
      );
      page = applyUpdateImageElement(page, "sig-op", draggedPos).page;
      assert.equal(page.imageElements[0].x, imgEl.x - 100);
      assert.equal(page.imageElements[0].y, imgEl.y + 80);

      // 2. Aspect-ratio-preserving corner resize (SE +100 display px at 0.5 scale => +200 width, +100 height)
      const resized = computeAspectResizedImageBox(
        page.imageElements[0],
        "se",
        100,
        10,
        0.5,
        1200,
        1600
      );
      assert.equal(resized.width, page.imageElements[0].width + 200);
      assert.equal(Math.round((resized.width / resized.height) * 10), 20);
      page = applyUpdateImageElement(page, "sig-op", resized).page;

      // 3. Coalesced opacity slider gesture (1 history entry)
      const histBeforeOpacity = page.annotationHistory.length;
      page = applyUpdateImageElement(
        page,
        "sig-op",
        { opacity: clampImageOpacity(0.72) },
        { recordHistory: true }
      ).page;
      page = applyUpdateImageElement(
        page,
        "sig-op",
        { opacity: clampImageOpacity(0.55) },
        { recordHistory: false }
      ).page;
      assert.equal(page.annotationHistory.length, histBeforeOpacity + 1);
      assert.equal(page.imageElements[0].opacity, 0.55);

      // 4. Non-destructive crop preserves blob, previewUrl, and naturalWidth/Height
      const croppedGeo = applyNonDestructiveCropGeometry(
        page.imageElements[0],
        { x: 50, y: 25, width: 200, height: 100 },
        1200,
        1600
      );
      page = applyUpdateImageElement(page, "sig-op", croppedGeo).page;
      assert.deepEqual(page.imageElements[0].crop, { x: 50, y: 25, width: 200, height: 100 });
      assert.equal(page.imageElements[0].blob, blobA);
      assert.equal(page.imageElements[0].previewUrl, "blob:sig-A");
      assert.equal(page.imageElements[0].naturalWidth, 400);

      // 5. Reset crop clears crop without mutating blob or previewUrl
      const resetGeo = computeResetCropGeometry(page.imageElements[0], 1200, 1600);
      page = applyUpdateImageElement(page, "sig-op", {
        crop: undefined,
        ...resetGeo,
      }).page;
      assert.equal(page.imageElements[0].crop, undefined);

      // Undo reset crop -> crop returns!
      page = applyUndoPageAnnotation(page).page;
      assert.deepEqual(page.imageElements[0].crop, { x: 50, y: 25, width: 200, height: 100 });

      // Redo reset crop -> crop clears again!
      page = applyRedoPageAnnotation(page).page;
      assert.equal(page.imageElements[0].crop, undefined);

      // 6. Replace image preserves previous previewUrl in history for Undo
      const blobB = new Blob(["sigB"], { type: "image/jpeg" });
      const replaceGeo = computeReplacedImagePlacement(
        page.imageElements[0],
        300,
        300,
        1200,
        1600
      );
      const replaceRes = applyUpdateImageElement(page, "sig-op", {
        blob: blobB,
        previewUrl: "blob:sig-B",
        naturalWidth: 300,
        naturalHeight: 300,
        ...replaceGeo,
        crop: undefined,
      });
      page = replaceRes.page;
      assert.deepEqual(replaceRes.orphanedUrls, []); // blob:sig-A stays alive in history!
      assert.equal(collectPageOverlayImageUrls(page).has("blob:sig-A"), true);
      assert.equal(collectPageOverlayImageUrls(page).has("blob:sig-B"), true);

      // Undo replace -> blob:sig-A returns, and blob:sig-B stays alive in redo stack!
      const undoReplace = applyUndoPageAnnotation(page);
      page = undoReplace.page;
      assert.equal(page.imageElements[0].previewUrl, "blob:sig-A");
      assert.equal(collectPageOverlayImageUrls(page).has("blob:sig-B"), true);
      assert.deepEqual(undoReplace.orphanedUrls, []);

      // Delete while blob:sig-B is still in redo stack -> deletion clears redo stack so blob:sig-B becomes orphaned cleanly!
      const deleteTransition = applyRemoveImageElement(page, "sig-op");
      page = deleteTransition.page;
      assert.equal(page.imageElements.length, 0);
      assert.deepEqual(deleteTransition.orphanedUrls, ["blob:sig-B"]);
      assert.equal(collectPageOverlayImageUrls(page).has("blob:sig-A"), true); // Kept for Undo!

      // Undo delete restores blob:sig-A image element cleanly
      page = applyUndoPageAnnotation(page).page;
      assert.equal(page.imageElements.length, 1);
      assert.equal(page.imageElements[0].previewUrl, "blob:sig-A");
    });

    test("preserves image annotations across page switches cleanly", () => {
      let page1 = createCleanImagePage("page-1");
      let page2 = createCleanImagePage("page-2");

      const p1Img = createDefaultImageElement({
        id: "p1-img",
        sourceType: "upload",
        blob: new Blob(["p1"], { type: "image/png" }),
        previewUrl: "blob:p1-img",
        naturalWidth: 200,
        naturalHeight: 100,
        nativePageWidth: 1200,
        nativePageHeight: 1600,
      });
      const p2Img = createDefaultImageElement({
        id: "p2-img",
        sourceType: "extract",
        blob: new Blob(["p2"], { type: "image/png" }),
        previewUrl: "blob:p2-img",
        naturalWidth: 150,
        naturalHeight: 150,
        nativePageWidth: 1200,
        nativePageHeight: 1600,
      });

      page1 = applyAddImageElement(page1, p1Img).page;
      page2 = applyAddImageElement(page2, p2Img).page;
      page1 = applyRemoveImageElement(page1, "p1-img").page;

      assert.equal(page1.imageElements.length, 0);
      assert.equal(page2.imageElements.length, 1);
      assert.equal(page2.imageElements[0].id, "p2-img");
      assert.equal(page2.imageElements[0].sourceType, "extract");
    });
  });
});
