import test from "node:test";
import assert from "node:assert/strict";
import * as XLSX from "xlsx";
import { zipSync } from "fflate";
import {
  getTemplateById,
  getTemplatesByCategory,
  instantiateTemplate,
} from "../src/lib/design-studio/template-registry.ts";
import { createEmptyDesignDocument } from "../src/lib/design-studio/template-foundation.ts";
import {
  loadSpreadsheetBytes,
  parseLoadedWorksheet,
} from "../src/lib/bulk-id-card/spreadsheet-parser.ts";
import {
  materializeCardDocument,
  suggestFieldBindings,
} from "../src/lib/bulk-id-card/binding-engine.ts";
import {
  extractImagesFromZipBytes,
  ingestPhotoCandidates,
} from "../src/lib/bulk-id-card/photo-ingestor.ts";
import { runDeterministicPhotoMatching } from "../src/lib/bulk-id-card/photo-matcher.ts";
import { validateBulkProjectRecords } from "../src/lib/bulk-id-card/validation-engine.ts";
import {
  calculateBulkPrintLayout,
  createDefaultBulkPrintConfig,
} from "../src/lib/bulk-id-card/bulk-print-layout.ts";
import { validateBulkExportRequest } from "../src/lib/bulk-id-card/bulk-export-manager.ts";

const FAKE_JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);

function buildSyntheticDataset(count) {
  const wb = XLSX.utils.book_new();
  const rows = [
    ["Synthetic Organization Roster"],
    ["Employee Name", "ID No", "Dept", "Blood Group", "Photo File"],
  ];

  const sampleNames = [
    "Aarav Sharma",
    "अनिता शर्मा",
    "সুমিত দাস",
    "Priya Nair",
    "Rohan Das",
  ];

  for (let i = 0; i < count; i++) {
    const idStr = String(i + 1).padStart(4, "0");
    const name = `${sampleNames[i % sampleNames.length]} ${idStr}`;
    const dept = i % 7 === 0 ? "" : `Dept-${(i % 5) + 1}`;
    const blood = i % 4 === 0 ? "O+" : "B+";
    const photo = `${idStr}.jpg`;
    rows.push([name, idStr, dept, blood, photo]);
  }

  const ws = XLSX.utils.aoa_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, "Roster");
  const out = XLSX.write(wb, { type: "array", bookType: "xlsx" });
  return new Uint8Array(out);
}

test("all 8 ID card templates + custom blank canvas instantiate with preserved dimensions", () => {
  const idTemplates = getTemplatesByCategory("id-card");
  assert.equal(idTemplates.length, 8);

  for (const tpl of idTemplates) {
    const doc = instantiateTemplate(tpl);
    assert.equal(doc.category, "id-card");
    assert.equal(doc.dimensions.widthMm, 85.6);
    assert.equal(doc.dimensions.heightMm, 53.98);
    assert.ok(doc.pages.length >= 1);
  }

  const custom = createEmptyDesignDocument("id-card", "Custom", "landscape", {
    widthMm: 95,
    heightMm: 60,
    bleedMm: 2,
    safeMarginMm: 3,
    targetDpi: 300,
  });
  assert.equal(custom.dimensions.widthMm, 95);
  assert.equal(custom.dimensions.heightMm, 60);
});

test("30-record full E2E pipeline: import -> map -> ZIP photos -> overrides isolation -> validation -> print layout -> export counts & DPI", async () => {
  const tpl = getTemplateById("id-corporate-badge");
  const masterDoc = instantiateTemplate(tpl);
  const masterSnapshot = JSON.stringify(masterDoc);

  // 1. Spreadsheet import (30 records)
  const xlsxBytes = buildSyntheticDataset(30);
  const loaded = await loadSpreadsheetBytes(xlsxBytes, "roster_30.xlsx", xlsxBytes.length, "xlsx");
  const dataset = await parseLoadedWorksheet(loaded);
  assert.equal(dataset.records.length, 30);
  assert.equal(dataset.headerRowIndex, 2);

  // 2. Dynamic field mapping
  const { bindings } = suggestFieldBindings(masterDoc, dataset, {});
  const frontPage = masterDoc.pages[0];
  const photoFrame = frontPage.elements.find((e) => e.name === "Photo Placeholder");
  bindings[photoFrame.id] = {
    id: `b-${photoFrame.id}`,
    pageId: frontPage.id,
    elementId: photoFrame.id,
    bindingType: "shape-photo-placeholder",
    photoConfig: { fit: "cover", borderRadius: 4 },
  };

  // 3. DEFLATE ZIP photo ingestion & deterministic matching
  const zipFiles = {};
  for (let i = 1; i <= 30; i++) {
    zipFiles[`photos/${String(i).padStart(4, "0")}.jpg`] = FAKE_JPEG;
  }
  const zipBytes = zipSync(zipFiles, { level: 6 });
  const { candidates } = await extractImagesFromZipBytes(zipBytes);
  const { assets } = await ingestPhotoCandidates(candidates);
  const photos = Object.fromEntries(assets.map((a) => [a.id, a]));

  const colPhoto = dataset.columns.find((c) => c.displayLabel === "Photo File");
  const colId = dataset.columns.find((c) => c.displayLabel === "ID No");
  const colName = dataset.columns.find((c) => c.displayLabel === "Employee Name");

  const matchRes = runDeterministicPhotoMatching(dataset, photos, {
    mode: "priority",
    filenameColumnId: colPhoto.id,
    identifierColumnId: colId.id,
    nameColumnId: colName.id,
    caseSensitive: false,
  });
  assert.equal(matchRes.summary.matchedAuto, 30);

  // 4. Individual override isolation on Record 15 + 2 exclusions
  const rec14 = dataset.records[13];
  const rec15 = dataset.records[14];
  const rec16 = dataset.records[15];
  const overrides = {
    [rec15.id]: {
      recordId: rec15.id,
      fieldOverrides: { [colName.id]: "Corrected Record 15" },
      textOverrides: {},
    },
  };
  const excludedIds = [dataset.records[4].id, dataset.records[11].id];

  const card14 = materializeCardDocument(masterDoc, rec14, bindings, overrides[rec14.id]);
  const card15 = materializeCardDocument(masterDoc, rec15, bindings, overrides[rec15.id]);
  const card16 = materializeCardDocument(masterDoc, rec16, bindings, overrides[rec16.id]);

  const empNameEl = frontPage.elements.find((e) => e.name === "Employee Name");
  assert.notEqual(
    card14.pages[0].elements.find((e) => e.id === empNameEl.id).text,
    "Corrected Record 15"
  );
  assert.equal(
    card15.pages[0].elements.find((e) => e.id === empNameEl.id).text,
    "Corrected Record 15"
  );
  assert.notEqual(
    card16.pages[0].elements.find((e) => e.id === empNameEl.id).text,
    "Corrected Record 15"
  );

  // 5. Validation summary: 28 eligible, 2 excluded
  const { summary } = validateBulkProjectRecords(
    masterDoc,
    dataset,
    bindings,
    photos,
    matchRes.assignments,
    overrides,
    excludedIds
  );
  assert.equal(summary.includedRecords, 28);
  assert.equal(summary.excludedRecords, 2);
  assert.equal(summary.eligibleRecordIds.length, 28);
  assert.equal(summary.eligibleRecordIds.includes(rec15.id), true);
  assert.equal(summary.eligibleRecordIds.includes(excludedIds[0]), false);

  // 6. Print layout: 28 eligible x 2 copies = 56 cards, 8/sheet = 7 sheets, 14 duplex PDF pages
  const printCfg = {
    ...createDefaultBulkPrintConfig(masterDoc),
    copiesPerPerson: 2,
    pageSelection: "both-duplex",
  };
  const layout = calculateBulkPrintLayout(masterDoc, summary.eligibleRecordIds, printCfg);
  assert.equal(layout.totalPhysicalCards, 56);
  assert.equal(layout.capacityPerSheet, 8);
  assert.equal(layout.totalPhysicalSheets, 7);
  assert.equal(layout.totalPrintablePages, 14);

  // 7. Export validation across all 4 modes & DPIs
  const printVal = validateBulkExportRequest(
    masterDoc,
    {
      mode: "print-ready-pdf",
      dpi: 300,
      sides: "both",
      recordIds: summary.eligibleRecordIds,
      archiveBaseName: "test",
      filenamePattern: "sequential",
      folderMode: "flat",
    },
    layout
  );
  assert.equal(printVal.expectedPageCount, 14);

  const pngZipVal = validateBulkExportRequest(masterDoc, {
    mode: "individual-png-zip",
    dpi: 300,
    sides: "both",
    recordIds: summary.eligibleRecordIds,
    archiveBaseName: "test",
    filenamePattern: "sequential",
    folderMode: "flat",
  });
  assert.equal(pngZipVal.expectedFileCount, 56); // 28 x 2 (ignores copiesPerPerson=2!)
  assert.equal(pngZipVal.cardPixelWidth, 1011);
  assert.equal(pngZipVal.cardPixelHeight, 638);

  const png150 = validateBulkExportRequest(masterDoc, {
    mode: "individual-png-zip",
    dpi: 150,
    sides: "front-only",
    recordIds: summary.eligibleRecordIds,
    archiveBaseName: "test",
    filenamePattern: "sequential",
    folderMode: "flat",
  });
  assert.equal(png150.cardPixelWidth, 506);
  assert.equal(png150.cardPixelHeight, 319);

  const png600 = validateBulkExportRequest(masterDoc, {
    mode: "individual-png-zip",
    dpi: 600,
    sides: "front-only",
    recordIds: summary.eligibleRecordIds,
    archiveBaseName: "test",
    filenamePattern: "sequential",
    folderMode: "flat",
  });
  assert.equal(png600.cardPixelWidth, 2022);
  assert.equal(png600.cardPixelHeight, 1275);

  const pdfZipVal = validateBulkExportRequest(masterDoc, {
    mode: "individual-pdf-zip",
    dpi: 300,
    sides: "both",
    recordIds: summary.eligibleRecordIds,
    archiveBaseName: "test",
    filenamePattern: "sequential",
    folderMode: "flat",
  });
  assert.equal(pdfZipVal.expectedFileCount, 28);
  assert.equal(pdfZipVal.expectedPageCount, 56);

  // Master document untouched
  assert.equal(JSON.stringify(masterDoc), masterSnapshot);
});

test("performance benchmark across 30, 100, 500, and 1000 records", async () => {
  const tpl = getTemplateById("id-corporate-badge");
  const masterDoc = instantiateTemplate(tpl);
  const printCfg = createDefaultBulkPrintConfig(masterDoc);
  const metrics = [];

  for (const count of [30, 100, 500, 1000]) {
    const t0 = performance.now();
    const bytes = buildSyntheticDataset(count);
    const loaded = await loadSpreadsheetBytes(bytes, `bench_${count}.xlsx`, bytes.length, "xlsx");
    const dataset = await parseLoadedWorksheet(loaded);
    const tImport = performance.now() - t0;

    const { bindings } = suggestFieldBindings(masterDoc, dataset, {});
    const tValStart = performance.now();
    const { summary } = validateBulkProjectRecords(
      masterDoc,
      dataset,
      bindings,
      {},
      {},
      {},
      []
    );
    const tVal = performance.now() - tValStart;

    const tLayStart = performance.now();
    const layout = calculateBulkPrintLayout(masterDoc, summary.eligibleRecordIds, printCfg);
    const tLay = performance.now() - tLayStart;

    assert.equal(dataset.records.length, count);
    assert.equal(layout.totalPhysicalCards, count);
    metrics.push({
      count,
      importMs: Number(tImport.toFixed(1)),
      validateMs: Number(tVal.toFixed(1)),
      layoutMs: Number(tLay.toFixed(1)),
    });
  }

  console.log("PERF_METRICS:", JSON.stringify(metrics));
});
