import test from "node:test";
import assert from "node:assert/strict";
import { getTemplateById, instantiateTemplate } from "../src/lib/design-studio/template-registry.ts";
import {
  materializeCardDocument,
  suggestFieldBindings,
  validateFieldBindings,
} from "../src/lib/bulk-id-card/binding-engine.ts";
import { deleteElementFromDocument } from "../src/lib/design-studio/template-foundation.ts";

function createSyntheticDataset() {
  return {
    id: "ds-test",
    fileName: "synthetic.csv",
    fileSizeBytes: 512,
    fileFormat: "csv",
    worksheetNames: ["CSV Data"],
    selectedWorksheet: "CSV Data",
    headerRowIndex: 1,
    skippedEmptyRows: 0,
    warnings: [],
    importedAt: new Date().toISOString(),
    columns: [
      { id: "col-name", header: "Employee Name", displayLabel: "Employee Name", index: 0 },
      { id: "col-id", header: "ID No", displayLabel: "ID No", index: 1 },
      { id: "col-dept-1", header: "Dept", displayLabel: "Dept", index: 2 },
      { id: "col-dept-2", header: "Dept", displayLabel: "Dept (2)", index: 3 },
      { id: "col-serial", header: "Serial", displayLabel: "Serial", index: 4 },
    ],
    records: [
      {
        id: "rec-1",
        sourceRowIndex: 2,
        cells: {
          "col-name": "अनिता शर्मा",
          "col-id": "0042",
          "col-dept-1": "Engineering",
          "col-dept-2": "Block B",
          "col-serial": "SN-001",
        },
      },
      {
        id: "rec-2",
        sourceRowIndex: 3,
        cells: {
          "col-name": "Rohan <script>alert(1)</script>",
          "col-id": "",
          "col-dept-1": "",
          "col-dept-2": "Block C",
          "col-serial": "SN-002",
        },
      },
    ],
  };
}

test("materializes single-column, composite multiline, duplicate headers, front/back, empty policies without mutating master", () => {
  const tpl = getTemplateById("id-corporate-badge");
  assert.ok(tpl);
  const masterDoc = instantiateTemplate(tpl);
  const masterSnapshot = JSON.stringify(masterDoc);

  const frontPage = masterDoc.pages[0];
  const backPage = masterDoc.pages[1];

  const empNameEl = frontPage.elements.find((e) => e.name === "Employee Name");
  const detailsEl = frontPage.elements.find((e) => e.name === "Employee Credentials");
  const companyEl = frontPage.elements.find((e) => e.name === "Company Name");
  const serialEl = backPage.elements.find((e) => e.name === "Card Serial Number");
  const photoFrameEl = frontPage.elements.find((e) => e.name === "Photo Placeholder");
  const photoHintEl = frontPage.elements.find((e) => e.name === "Photo Label");

  assert.ok(empNameEl && detailsEl && companyEl && serialEl && photoFrameEl && photoHintEl);

  const dataset = createSyntheticDataset();
  const bindings = {
    [empNameEl.id]: {
      id: "b-name",
      pageId: frontPage.id,
      elementId: empNameEl.id,
      bindingType: "single-column",
      columnId: "col-name",
      textFormatting: { emptyValuePolicy: "fallback", fallbackText: "UNNAMED" },
    },
    [detailsEl.id]: {
      id: "b-details",
      pageId: frontPage.id,
      elementId: detailsEl.id,
      bindingType: "multi-column-template",
      compositeSegments: [
        { id: "s1", kind: "text", text: "ID: " },
        { id: "s2", kind: "column", columnId: "col-id" },
        { id: "s3", kind: "text", text: "\nDept: " },
        { id: "s4", kind: "column", columnId: "col-dept-1" },
        { id: "s5", kind: "text", text: "\nWing: " },
        { id: "s6", kind: "column", columnId: "col-dept-2" },
      ],
      textFormatting: { omitEmptyLines: true },
    },
    [serialEl.id]: {
      id: "b-serial",
      pageId: backPage.id,
      elementId: serialEl.id,
      bindingType: "single-column",
      columnId: "col-serial",
    },
    [photoFrameEl.id]: {
      id: "b-photo",
      pageId: frontPage.id,
      elementId: photoFrameEl.id,
      bindingType: "shape-photo-placeholder",
      photoConfig: { fit: "cover", borderRadius: 4, hideHintElementId: photoHintEl.id },
    },
  };

  // Record 1
  const card1 = materializeCardDocument(masterDoc, dataset.records[0], bindings);
  assert.equal(card1.pages[0].elements.find((e) => e.id === empNameEl.id).text, "अनिता शर्मा");
  assert.equal(
    card1.pages[0].elements.find((e) => e.id === detailsEl.id).text,
    "ID: 0042\nDept: Engineering\nWing: Block B"
  );
  // Static element preserved
  assert.equal(card1.pages[0].elements.find((e) => e.id === companyEl.id).text, "GLOBAL TECH SYSTEMS");
  // Back page bound
  assert.equal(card1.pages[1].elements.find((e) => e.id === serialEl.id).text, "SN-001");
  // Shape photo remains shape when no photo asset resolved
  assert.equal(card1.pages[0].elements.find((e) => e.id === photoFrameEl.id).type, "shape");

  // Record 2: empty ID & Dept omitted; literal <script> preserved as plain text
  const card2 = materializeCardDocument(masterDoc, dataset.records[1], bindings);
  assert.equal(
    card2.pages[0].elements.find((e) => e.id === empNameEl.id).text,
    "Rohan <script>alert(1)</script>"
  );
  assert.equal(
    card2.pages[0].elements.find((e) => e.id === detailsEl.id).text,
    "Wing: Block C"
  );
  assert.equal(card2.pages[1].elements.find((e) => e.id === serialEl.id).text, "SN-002");

  // Shape photo converts cleanly when resolved photo asset is provided
  const card1WithPhoto = materializeCardDocument(
    masterDoc,
    dataset.records[0],
    bindings,
    undefined,
    {
      "asset-p1": {
        id: "asset-p1",
        name: "p1.jpg",
        type: "image",
        mimeType: "image/jpeg",
        url: "blob:mock-1",
        width: 300,
        height: 400,
      },
    },
    "asset-p1"
  );
  const resolvedPhotoEl = card1WithPhoto.pages[0].elements.find((e) => e.id === photoFrameEl.id);
  assert.equal(resolvedPhotoEl.type, "image");
  assert.equal(resolvedPhotoEl.assetId, "asset-p1");
  assert.equal(card1WithPhoto.pages[0].elements.find((e) => e.id === photoHintEl.id).visible, false);

  // Master document completely unmutated
  assert.equal(JSON.stringify(masterDoc), masterSnapshot);
});

test("auto-mapping suggests unambiguous matches and preserves userConfirmed mappings", () => {
  const tpl = getTemplateById("id-corporate-badge");
  const masterDoc = instantiateTemplate(tpl);
  const dataset = createSyntheticDataset();
  const frontPage = masterDoc.pages[0];
  const empNameEl = frontPage.elements.find((e) => e.name === "Employee Name");

  const existing = {
    [empNameEl.id]: {
      id: "user-lock",
      pageId: frontPage.id,
      elementId: empNameEl.id,
      bindingType: "single-column",
      columnId: "col-id",
      userConfirmed: true,
    },
  };

  const { bindings } = suggestFieldBindings(masterDoc, dataset, existing);
  // User-confirmed mapping must not be overwritten
  assert.equal(bindings[empNameEl.id].columnId, "col-id");
});

test("validation detects deleted design elements and removed spreadsheet columns", () => {
  const tpl = getTemplateById("id-corporate-badge");
  const masterDoc = instantiateTemplate(tpl);
  const dataset = createSyntheticDataset();
  const frontPage = masterDoc.pages[0];
  const empNameEl = frontPage.elements.find((e) => e.name === "Employee Name");

  const bindings = {
    [empNameEl.id]: {
      id: "b-name",
      pageId: frontPage.id,
      elementId: empNameEl.id,
      bindingType: "single-column",
      columnId: "col-name",
    },
  };

  // Delete element from masterDoc
  const updatedDoc = deleteElementFromDocument(masterDoc, frontPage.id, empNameEl.id);
  const staleIssues = validateFieldBindings(updatedDoc, dataset, bindings);
  assert.equal(staleIssues.some((i) => i.code === "STALE_ELEMENT_BINDING"), true);

  // Remove column from dataset
  const trimmedDataset = {
    ...dataset,
    columns: dataset.columns.filter((c) => c.id !== "col-name"),
  };
  const missingColIssues = validateFieldBindings(masterDoc, trimmedDataset, bindings);
  assert.equal(missingColIssues.some((i) => i.code === "MISSING_COLUMN"), true);
});
