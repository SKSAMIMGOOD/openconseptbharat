import test from "node:test";
import assert from "node:assert/strict";
import { getTemplateById, instantiateTemplate } from "../src/lib/design-studio/template-registry.ts";
import {
  calculateBulkPrintLayout,
  createDefaultBulkPrintConfig,
} from "../src/lib/bulk-id-card/bulk-print-layout.ts";
import {
  BulkExportNameAllocator,
  buildRecordBaseFilename,
  sanitizeBulkFilenameSegment,
  validateBulkExportRequest,
} from "../src/lib/bulk-id-card/bulk-export-manager.ts";

test("sanitizes filenames safely while preserving Unicode and avoiding collisions", () => {
  assert.equal(sanitizeBulkFilenameSegment("अनिता शर्मा"), "अनिता_शर्मा");
  assert.equal(sanitizeBulkFilenameSegment("সুমিত দাস"), "সুমিত_দাস");
  assert.equal(sanitizeBulkFilenameSegment("../../evil/path"), "evil_path");
  assert.equal(sanitizeBulkFilenameSegment("CON", "fallback"), "fallback");

  const alloc = new BulkExportNameAllocator();
  assert.equal(alloc.allocate("", "Aarav", "pdf"), "Aarav.pdf");
  assert.equal(alloc.allocate("", "Aarav", "pdf"), "Aarav_2.pdf");
  assert.equal(alloc.allocate("001_Aarav", "Front", "png"), "001_Aarav/Front.png");
});

test("buildRecordBaseFilename uses effective corrected values and preserves leading zeros", () => {
  const rec = {
    id: "r1",
    sourceRowIndex: 2,
    cells: { cId: "00241", cName: "Original" },
  };
  const override = {
    recordId: "r1",
    fieldOverrides: { cName: "अनिता शर्मा" },
    textOverrides: {},
  };

  const name = buildRecordBaseFilename(rec, override, 0, 10, {
    mode: "individual-pdf-zip",
    dpi: 300,
    sides: "both",
    recordIds: ["r1"],
    archiveBaseName: "out",
    filenamePattern: "id-and-name",
    primaryNameColumnId: "cId",
    secondaryNameColumnId: "cName",
    folderMode: "flat",
  });
  assert.equal(name, "00241_अनिता_शर्मा");
});

test("validateBulkExportRequest computes exact DPI pixels, expected file/page counts, and enforces limits", () => {
  const tpl = getTemplateById("id-corporate-badge"); // 85.6 x 53.98 mm, 2 pages
  const doc = instantiateTemplate(tpl);
  const printCfg = createDefaultBulkPrintConfig(doc);
  const layout = calculateBulkPrintLayout(doc, ["r1", "r2", "r3"], printCfg);

  // Mode B: individual-png-zip with both sides at 300 DPI -> 6 PNGs
  const pngVal = validateBulkExportRequest(doc, {
    mode: "individual-png-zip",
    dpi: 300,
    sides: "both",
    recordIds: ["r1", "r2", "r3"],
    archiveBaseName: "cards",
    filenamePattern: "sequential",
    folderMode: "flat",
  });
  assert.equal(pngVal.valid, true);
  assert.equal(pngVal.cardPixelWidth, Math.round((85.6 / 25.4) * 300));
  assert.equal(pngVal.cardPixelHeight, Math.round((53.98 / 25.4) * 300));
  assert.equal(pngVal.expectedFileCount, 6);
  assert.equal(pngVal.expectedPageCount, 6);

  // Mode C: individual-pdf-zip -> 3 PDFs, 6 pages
  const pdfZipVal = validateBulkExportRequest(doc, {
    mode: "individual-pdf-zip",
    dpi: 300,
    sides: "both",
    recordIds: ["r1", "r2", "r3"],
    archiveBaseName: "cards",
    filenamePattern: "sequential",
    folderMode: "flat",
  });
  assert.equal(pdfZipVal.expectedFileCount, 3);
  assert.equal(pdfZipVal.expectedPageCount, 6);

  // Mode A: print-ready-pdf -> 1 PDF, 2 pages (1 duplex sheet)
  const printVal = validateBulkExportRequest(
    doc,
    {
      mode: "print-ready-pdf",
      dpi: 300,
      sides: "both",
      recordIds: ["r1", "r2", "r3"],
      archiveBaseName: "cards",
      filenamePattern: "sequential",
      folderMode: "flat",
    },
    layout
  );
  assert.equal(printVal.valid, true);
  assert.equal(printVal.expectedFileCount, 1);
  assert.equal(printVal.expectedPageCount, 2);

  // Enforce record batch limit
  const tooMany = Array.from({ length: 1005 }, (_, i) => `r-${i}`);
  const limitVal = validateBulkExportRequest(doc, {
    mode: "combined-cards-pdf",
    dpi: 300,
    sides: "front-only",
    recordIds: tooMany,
    archiveBaseName: "cards",
    filenamePattern: "sequential",
    folderMode: "flat",
  });
  assert.equal(limitVal.valid, false);
  assert.match(limitVal.errors[0], /exceeds/i);
});
