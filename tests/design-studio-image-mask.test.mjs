/**
 * Targeted Verification Tests for Image Shape, Mask & Border Customization
 */

import test from "node:test";
import assert from "node:assert/strict";

import {
  IMAGE_SHAPE_OPTIONS,
  buildImageMaskPath2D,
  calculateMaskedImageDrawRect,
  getImageMaskPolygonVertices,
  hasCustomImageStyling,
  resolveClampedCornerRadius,
  resolveEffectiveImageShape,
} from "../src/lib/design-studio/image-mask.ts";
import { createImageElement, cloneDesignDocument } from "../src/lib/design-studio/template-foundation.ts";
import { getTemplatesByCategory, instantiateTemplate } from "../src/lib/design-studio/template-registry.ts";
import { materializeCardDocument } from "../src/lib/bulk-id-card/binding-engine.ts";
import { addDocumentToCollection, createEmptyManualPrintCollection } from "../src/lib/design-studio/print-sheet/manual-print-collection.ts";

function createMockPathCtx() {
  const calls = [];
  return {
    calls,
    beginPath: () => calls.push(["beginPath"]),
    moveTo: (x, y) => calls.push(["moveTo", x, y]),
    lineTo: (x, y) => calls.push(["lineTo", x, y]),
    rect: (x, y, w, h) => calls.push(["rect", x, y, w, h]),
    roundRect: (x, y, w, h, r) => calls.push(["roundRect", x, y, w, h, r]),
    arc: (x, y, r, s, e) => calls.push(["arc", x, y, r, s, e]),
    ellipse: (x, y, rx, ry) => calls.push(["ellipse", x, y, rx, ry]),
    closePath: () => calls.push(["closePath"]),
  };
}

test("All 13 image shapes trace valid paths and Circle uses smaller dimension on unequal boxes", () => {
  assert.equal(IMAGE_SHAPE_OPTIONS.length, 13);

  for (const opt of IMAGE_SHAPE_OPTIONS) {
    const ctx = createMockPathCtx();
    buildImageMaskPath2D(ctx, 120, 80, opt.id, 10, 0, 0);
    assert.equal(ctx.calls[0][0], "beginPath");
    assert.equal(ctx.calls[ctx.calls.length - 1][0], "closePath");
  }

  // Circle on 120x80 box: centered at (60, 40) with radius 40 (min(120,80)/2)
  const circleCtx = createMockPathCtx();
  buildImageMaskPath2D(circleCtx, 120, 80, "circle", 0, 0, 0);
  const arcCall = circleCtx.calls.find((c) => c[0] === "arc");
  assert.deepEqual(arcCall.slice(0, 4), ["arc", 60, 40, 40]);

  // Oval on 120x80 box: centered at (60, 40) with rx=60, ry=40
  const ovalCtx = createMockPathCtx();
  buildImageMaskPath2D(ovalCtx, 120, 80, "oval", 0, 0, 0);
  const ellipseCall = ovalCtx.calls.find((c) => c[0] === "ellipse");
  assert.deepEqual(ellipseCall, ["ellipse", 60, 40, 60, 40]);

  // Polygon vertex counts
  assert.equal(getImageMaskPolygonVertices(100, 100, "triangle").length, 3);
  assert.equal(getImageMaskPolygonVertices(100, 100, "diamond").length, 4);
  assert.equal(getImageMaskPolygonVertices(100, 100, "pentagon").length, 5);
  assert.equal(getImageMaskPolygonVertices(100, 100, "hexagon").length, 6);
  assert.equal(getImageMaskPolygonVertices(100, 100, "star").length, 10);
});

test("Backward compatibility and corner radius clamping", () => {
  assert.equal(resolveEffectiveImageShape({}), "rectangle");
  assert.equal(resolveEffectiveImageShape({ borderRadius: 8 }), "rounded-rectangle");
  assert.equal(resolveEffectiveImageShape({ imageShape: "circle", borderRadius: 8 }), "circle");
  assert.equal(resolveClampedCornerRadius(100, 60, 50), 30);
  assert.equal(resolveClampedCornerRadius(100, 60, -5), 0);
});

test("Cover mode internal zoom and offset never leave empty gaps inside mask", () => {
  const rect = calculateMaskedImageDrawRect(100, 100, 200, 100, "cover", 150, 100, 100);
  assert.ok(rect.width >= 100);
  assert.ok(rect.height >= 100);
  // Left edge <= 0 and right edge >= 100 (full coverage)
  assert.ok(rect.x <= 0.001);
  assert.ok(rect.x + rect.width >= 99.999);
  assert.ok(rect.y <= 0.001);
  assert.ok(rect.y + rect.height >= 99.999);
});

test("hasCustomImageStyling detects styling across all categories and preserves across cloning, Manual Collection, and Bulk materialization", () => {
  const imgEl = {
    ...createImageElement("asset-1", 10, 10, 80, 80, 5, { fit: "cover" }),
    imageShape: "circle",
    borderColor: "#EAB308",
    borderWidth: 2,
    imageZoom: 120,
    imageOffsetX: -15,
    imageOffsetY: 10,
  };
  assert.equal(hasCustomImageStyling(imgEl), true);

  const plainEl = createImageElement("asset-2", 10, 10, 80, 80, 6);
  assert.equal(hasCustomImageStyling(plainEl), false);

  // Test across visiting-card, wedding-card, project-cover, id-card
  for (const cat of ["visiting-card", "wedding-card", "project-cover", "id-card"]) {
    const tpl = getTemplatesByCategory(cat)[0];
    const doc = instantiateTemplate(tpl);
    doc.pages[0].elements.push(imgEl);
    const cloned = cloneDesignDocument(doc);
    const clonedImg = cloned.pages[0].elements.find((e) => e.id === imgEl.id);
    assert.equal(clonedImg.imageShape, "circle");
    assert.equal(clonedImg.borderColor, "#EAB308");
    assert.equal(clonedImg.borderWidth, 2);
    assert.equal(clonedImg.imageZoom, 120);
  }

  // Manual Print Collection snapshot isolation
  const idDoc = instantiateTemplate(getTemplatesByCategory("id-card")[0]);
  idDoc.pages[0].elements.push(imgEl);
  let colState = createEmptyManualPrintCollection();
  colState = addDocumentToCollection(colState, idDoc).nextState;
  const savedImg = colState.items[0].document.pages[0].elements.find((e) => e.id === imgEl.id);
  assert.equal(savedImg.imageShape, "circle");

  // Bulk ID Card Maker materialization preserves master image styling when binding photo
  const materialized = materializeCardDocument(
    idDoc,
    { id: "rec-1", rowNumber: 2, cells: {}, warnings: [] },
    {
      [imgEl.id]: {
        id: "rule-photo",
        pageId: idDoc.pages[0].id,
        elementId: imgEl.id,
        bindingType: "dynamic-photo",
        columnIds: [],
      },
    },
    undefined,
    {
      "photo-1": {
        id: "photo-1",
        name: "photo.jpg",
        type: "image",
        mimeType: "image/jpeg",
        url: "blob:http://localhost/photo-1",
        width: 400,
        height: 400,
        sizeBytes: 1000,
      },
    },
    "photo-1"
  );
  const matImg = materialized.pages[0].elements.find((e) => e.id === imgEl.id);
  assert.equal(matImg.assetId, "photo-1");
  assert.equal(matImg.imageShape, "circle");
  assert.equal(matImg.borderColor, "#EAB308");
  assert.equal(matImg.borderWidth, 2);
  assert.equal(matImg.imageZoom, 120);
});
