import test from "node:test";
import assert from "node:assert/strict";
import { getTemplateById, instantiateTemplate } from "../src/lib/design-studio/template-registry.ts";
import {
  computePhotoCropRect,
  materializeCardDocument,
} from "../src/lib/bulk-id-card/binding-engine.ts";
import {
  computeRecordReviewSignature,
  validateBulkProjectRecords,
} from "../src/lib/bulk-id-card/validation-engine.ts";

test("override resolution priority: fieldOverrides -> bindings -> textOverrides -> photo cropRect without mutating master or dataset", () => {
  const tpl = getTemplateById("id-corporate-badge");
  const masterDoc = instantiateTemplate(tpl);
  const frontPage = masterDoc.pages[0];
  const empNameEl = frontPage.elements.find((e) => e.name === "Employee Name");
  const photoFrameEl = frontPage.elements.find((e) => e.name === "Photo Placeholder");

  const record = {
    id: "rec-1",
    sourceRowIndex: 2,
    cells: { "col-name": "Original Name", "col-id": "0042" },
  };
  const datasetSnap = JSON.stringify(record);

  const bindings = {
    [empNameEl.id]: {
      id: "b-name",
      pageId: frontPage.id,
      elementId: empNameEl.id,
      bindingType: "single-column",
      columnId: "col-name",
    },
    [photoFrameEl.id]: {
      id: "b-photo",
      pageId: frontPage.id,
      elementId: photoFrameEl.id,
      bindingType: "shape-photo-placeholder",
      photoConfig: { fit: "cover" },
    },
  };

  // 1. fieldOverrides updates bound text
  const cardWithFieldOverride = materializeCardDocument(
    masterDoc,
    record,
    bindings,
    {
      recordId: "rec-1",
      fieldOverrides: { "col-name": "Corrected Name" },
      textOverrides: {},
    }
  );
  assert.equal(
    cardWithFieldOverride.pages[0].elements.find((e) => e.id === empNameEl.id).text,
    "Corrected Name"
  );

  // 2. textOverrides takes precedence over fieldOverrides + bindings
  const cardWithTextOverride = materializeCardDocument(
    masterDoc,
    record,
    bindings,
    {
      recordId: "rec-1",
      fieldOverrides: { "col-name": "Corrected Name" },
      textOverrides: { [empNameEl.id]: "Final Override Name" },
      photoPositionOverride: { fit: "cover", zoom: 2.0, offsetX: 0.5, offsetY: -0.5 },
    },
    {
      "p-1": {
        id: "p-1",
        name: "p1.jpg",
        type: "image",
        mimeType: "image/jpeg",
        url: "blob:p1",
        width: 800,
        height: 1000,
      },
    },
    "p-1"
  );
  assert.equal(
    cardWithTextOverride.pages[0].elements.find((e) => e.id === empNameEl.id).text,
    "Final Override Name"
  );
  const photoEl = cardWithTextOverride.pages[0].elements.find((e) => e.id === photoFrameEl.id);
  assert.equal(photoEl.type, "image");
  assert.ok(photoEl.cropRect);
  assert.ok(photoEl.cropRect.width < 800);

  // Original record untouched
  assert.equal(JSON.stringify(record), datasetSnap);

  // Crop helper returns undefined at default zoom/offset
  assert.equal(
    computePhotoCropRect(800, 1000, 64, 80, { fit: "cover", zoom: 1, offsetX: 0, offsetY: 0 }),
    undefined
  );
});

test("validation engine detects errors, warnings, low-res DPI, duplicates, stale reviews, and preserves spreadsheet print order", () => {
  const tpl = getTemplateById("id-corporate-badge");
  const masterDoc = instantiateTemplate(tpl);
  const frontPage = masterDoc.pages[0];
  const empNameEl = frontPage.elements.find((e) => e.name === "Employee Name");
  const photoFrameEl = frontPage.elements.find((e) => e.name === "Photo Placeholder");

  const dataset = {
    id: "ds-val",
    fileName: "val.csv",
    fileSizeBytes: 200,
    fileFormat: "csv",
    worksheetNames: ["CSV Data"],
    selectedWorksheet: "CSV Data",
    headerRowIndex: 1,
    skippedEmptyRows: 0,
    warnings: [],
    importedAt: new Date().toISOString(),
    columns: [
      { id: "col-name", header: "Name", displayLabel: "Name", index: 0 },
      { id: "col-id", header: "ID", displayLabel: "ID", index: 1 },
    ],
    records: [
      { id: "r1", sourceRowIndex: 2, cells: { "col-name": "Aarav", "col-id": "001" } },
      { id: "r2", sourceRowIndex: 3, cells: { "col-name": "", "col-id": "001" } },
      { id: "r3", sourceRowIndex: 4, cells: { "col-name": "Very Long Name That Could Potentially Overflow A Narrow Card Box Twice Over", "col-id": "003" } },
    ],
  };

  const bindings = {
    [empNameEl.id]: {
      id: "b-name",
      pageId: frontPage.id,
      elementId: empNameEl.id,
      bindingType: "single-column",
      columnId: "col-name",
    },
    [photoFrameEl.id]: {
      id: "b-photo",
      pageId: frontPage.id,
      elementId: photoFrameEl.id,
      bindingType: "shape-photo-placeholder",
      photoConfig: { fit: "cover" },
    },
  };

  const photos = {
    "p-low": {
      id: "p-low",
      fileName: "low.jpg",
      normalizedBaseName: "low",
      mimeType: "image/jpeg",
      sizeBytes: 50,
      width: 60, // ~67 DPI on 64pt frame -> LOW_RES_PHOTO
      height: 80,
      objectUrl: "blob:low",
      sourceKind: "file",
      validationStatus: "valid",
    },
    "p-hi": {
      id: "p-hi",
      fileName: "hi.jpg",
      normalizedBaseName: "hi",
      mimeType: "image/jpeg",
      sizeBytes: 500,
      width: 600,
      height: 800,
      objectUrl: "blob:hi",
      sourceKind: "file",
      validationStatus: "valid",
    },
  };

  const assignments = {
    r1: { recordId: "r1", status: "matched-id", photoAssetId: "p-hi" },
    r2: { recordId: "r2", status: "ambiguous", candidateAssetIds: ["p-hi", "p-low"] },
    r3: { recordId: "r3", status: "matched-id", photoAssetId: "p-low" },
  };

  const config = {
    requiredColumnIds: ["col-name"],
    requirePhoto: false,
    duplicateIdentifierColumnId: "col-id",
    minRecommendedDpi: 200,
  };

  // Mark r1 as reviewed with an outdated signature to test stale detection
  const overrides = {
    r1: {
      recordId: "r1",
      textOverrides: {},
      reviewed: true,
      reviewSignature: "outdated-sig",
    },
  };

  const { resultsByRecordId, summary } = validateBulkProjectRecords(
    masterDoc,
    dataset,
    bindings,
    photos,
    assignments,
    overrides,
    [],
    config
  );

  // r1 has duplicate ID warning + stale review
  assert.equal(resultsByRecordId.r1.isReviewStale, true);
  assert.equal(resultsByRecordId.r1.issues.some((i) => i.code === "DUPLICATE_IDENTIFIER"), true);

  // r2 has blocking errors (missing required name + ambiguous photo)
  assert.equal(resultsByRecordId.r2.status, "blocking-error");
  assert.equal(resultsByRecordId.r2.hasBlockingError, true);

  // r3 has low-res photo & text overflow warnings
  assert.equal(resultsByRecordId.r3.hasLowResPhoto, true);
  assert.equal(resultsByRecordId.r3.hasTextOverflow, true);
  assert.equal(resultsByRecordId.r3.status, "needs-review");

  // Eligible records preserve spreadsheet order (r1, r3; r2 blocked)
  assert.deepEqual(summary.eligibleRecordIds, ["r1", "r3"]);

  // Current signature matches when freshly computed
  const freshSig = computeRecordReviewSignature(masterDoc, dataset.records[0], bindings, overrides.r1, "p-hi", config);
  assert.notEqual(freshSig, "outdated-sig");
});
