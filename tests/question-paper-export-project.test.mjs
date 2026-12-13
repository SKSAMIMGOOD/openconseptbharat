import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  createBlankQuestionPaper,
} from "../src/lib/question-paper-maker/factories/document-factory.ts";
import {
  createEnglishSamplePaper,
  createBengaliSamplePaper,
} from "../src/lib/question-paper-maker/factories/sample-fixtures.ts";
import { calculatePaperMarks } from "../src/lib/question-paper-maker/engines/marks/calculator.ts";
import { composeDocumentLayout } from "../src/lib/question-paper-maker/engines/layout/paginator.ts";
import {
  buildPaperFilename,
  parsePageRangeString,
  sanitizeUnicodeFilename,
} from "../src/lib/question-paper-maker/services/export/download-utils.ts";
import { validateForExport } from "../src/lib/question-paper-maker/services/export/export-validator.ts";
import { createImmutableExportSnapshot } from "../src/lib/question-paper-maker/services/export/export-snapshot.ts";
import { resolveExportPageIndices } from "../src/lib/question-paper-maker/services/export/export-controller.ts";
import {
  calculateRasterDimensions,
  validateRasterMemoryBudget,
} from "../src/lib/question-paper-maker/services/export/page-renderer.ts";
import {
  buildProjectPayloadV1,
  serializeProjectToBlob,
} from "../src/lib/question-paper-maker/services/project-serializer.ts";
import { importProjectFromBytes } from "../src/lib/question-paper-maker/services/project-importer.ts";
import {
  buildQuestionBankPayloadV1,
  importQuestionBankFromBytes,
  serializeQuestionBankToBlob,
} from "../src/lib/question-paper-maker/services/question-bank-serializer.ts";

// Minimal 1x1 valid PNG bytes
const VALID_PNG_BYTES = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
  0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4,
  0x89, 0x00, 0x00, 0x00, 0x0a, 0x49, 0x44, 0x41,
  0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00,
  0x05, 0x00, 0x01, 0x0d, 0x0a, 0x2d, 0xb4, 0x00,
  0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae,
  0x42, 0x60, 0x82,
]);

test("validateForExport blocks empty paper and allows valid sample with optional mismatch warning", () => {
  const blank = createBlankQuestionPaper();
  const blankMarks = calculatePaperMarks(blank);
  const blankLayout = composeDocumentLayout(blank, blankMarks);
  const blankValidation = validateForExport(blank, blankMarks, blankLayout);

  assert.equal(blankValidation.canExport, false);
  assert.ok(blankValidation.blockingErrors.length > 0);

  const sample = createEnglishSamplePaper();
  const sampleMarks = calculatePaperMarks(sample);
  const sampleLayout = composeDocumentLayout(sample, sampleMarks);
  const sampleValidation = validateForExport(sample, sampleMarks, sampleLayout);

  assert.equal(sampleValidation.canExport, true);

  // Manual full marks mismatch should be a non-blocking warning
  const mismatchDoc = {
    ...sample,
    exam: { ...sample.exam, manualFullMarks: 999 },
  };
  const mismatchMarks = calculatePaperMarks(mismatchDoc);
  const mismatchLayout = composeDocumentLayout(mismatchDoc, mismatchMarks);
  const mismatchValidation = validateForExport(
    mismatchDoc,
    mismatchMarks,
    mismatchLayout
  );

  assert.equal(mismatchValidation.canExport, true);
  assert.ok(mismatchValidation.nonBlockingWarnings.length > 0);
});

test("validateForExport warns when institution logo session asset is missing", () => {
  const sample = createEnglishSamplePaper();
  const docWithLogo = {
    ...sample,
    institution: {
      ...sample.institution,
      logoAssetId: "logo-missing-1",
    },
  };
  const marks = calculatePaperMarks(docWithLogo);
  const layout = composeDocumentLayout(docWithLogo, marks);
  const validation = validateForExport(docWithLogo, marks, layout, new Set());

  assert.equal(validation.canExport, true);
  assert.ok(validation.nonBlockingWarnings.length > 0);
});

test("parsePageRangeString and resolveExportPageIndices handle all, current, custom, and invalid ranges", () => {
  const valid = parsePageRangeString("1-2, 4, 2", 5);
  assert.equal(valid.isValid, true);
  assert.deepEqual(valid.pageIndices, [0, 1, 3]);

  const outOfRange = parsePageRangeString("1-10", 5);
  assert.equal(outOfRange.isValid, false);

  const inverted = parsePageRangeString("4-2", 5);
  assert.equal(inverted.isValid, false);

  const sample = createEnglishSamplePaper();
  const marks = calculatePaperMarks(sample);
  const layout = composeDocumentLayout(sample, marks);
  const allSnap = createImmutableExportSnapshot({
    document: sample,
    paperMarks: marks,
    documentLayout: layout,
    sessionAssets: new Map(),
    options: {
      format: "pdf",
      dpi: 300,
      jpgQuality: 0.92,
      pageRangeMode: "all",
      customPageRange: "",
      currentPageIndex: 0,
    },
  });
  const allIdx = resolveExportPageIndices(allSnap);
  assert.equal(allIdx.isValid, true);
  assert.equal(allIdx.pageIndices.length, layout.pages.length);

  const currentSnap = createImmutableExportSnapshot({
    document: sample,
    paperMarks: marks,
    documentLayout: layout,
    sessionAssets: new Map(),
    options: {
      format: "png",
      dpi: 150,
      jpgQuality: 0.92,
      pageRangeMode: "current",
      customPageRange: "",
      currentPageIndex: 0,
    },
  });
  const currentIdx = resolveExportPageIndices(currentSnap);
  assert.deepEqual(currentIdx.pageIndices, [0]);
});

test("buildPaperFilename preserves Unicode scripts and sanitizes illegal filename characters", () => {
  const bn = createBengaliSamplePaper();
  const fileName = buildPaperFilename(bn, "pdf");
  assert.ok(fileName.endsWith(".pdf"));
  assert.ok(!/[\\/:*?"<>|]/.test(fileName));

  assert.equal(sanitizeUnicodeFilename('Test:/Paper*?"<>|1'), "Test_Paper_1");
});

test("calculateRasterDimensions and validateRasterMemoryBudget enforce exact DPI scaling and safe memory limits", () => {
  const sample = createEnglishSamplePaper();
  const marks = calculatePaperMarks(sample);
  const layout = composeDocumentLayout(sample, marks);
  const page = layout.pages[0];

  const dims300 = calculateRasterDimensions(page.geometry.widthMm, page.geometry.heightMm, 300);
  // A4: 210mm x 297mm -> at 300 DPI: ~2480 x 3508 px
  assert.ok(dims300.widthPx >= 2479 && dims300.widthPx <= 2481);
  assert.ok(dims300.heightPx >= 3507 && dims300.heightPx <= 3509);
  assert.equal(validateRasterMemoryBudget(dims300.widthPx, dims300.heightPx).ok, true);

  const huge = validateRasterMemoryBudget(20000, 20000);
  assert.equal(huge.ok, false);
});

test("createImmutableExportSnapshot captures isolated document revision and layout", () => {
  const sample = createEnglishSamplePaper();
  const marks = calculatePaperMarks(sample);
  const layout = composeDocumentLayout(sample, marks);
  const snapshot = createImmutableExportSnapshot({
    document: sample,
    paperMarks: marks,
    documentLayout: layout,
    sessionAssets: new Map(),
    options: {
      format: "pdf",
      dpi: 300,
      jpgQuality: 0.92,
      pageRangeMode: "all",
      customPageRange: "",
      currentPageIndex: 0,
    },
  });

  assert.equal(snapshot.document.id, sample.id);
  assert.equal(snapshot.documentLayout.pages.length, layout.pages.length);
  assert.equal(snapshot.options.dpi, 300);
});

test("JSON .qpaper project serialization and import round-trip preserves Bengali & English content", async () => {
  const bn = createBengaliSamplePaper();
  const blob = await serializeProjectToBlob(bn, new Map());
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const imported = await importProjectFromBytes(bytes);

  assert.equal(imported.isValid, true);
  assert.ok(imported.document);
  assert.equal(imported.document.id, bn.id);
  assert.equal(imported.document.languageConfig.paperLanguage, "bn");
  assert.equal(imported.document.sections.length, bn.sections.length);
  assert.equal(imported.restoredAssets?.length ?? 0, 0);
});

test("ZIP .qpaper project serialization and import restores embedded PNG logo asset", async () => {
  const sample = createEnglishSamplePaper();
  const logoId = "logo-asset-1";
  const docWithLogo = {
    ...sample,
    institution: {
      ...sample.institution,
      logoAssetId: logoId,
      logo: {
        id: logoId,
        fileName: "school-logo.png",
        mimeType: "image/png",
        sizeBytes: VALID_PNG_BYTES.byteLength,
      },
    },
    assets: {
      ...sample.assets,
      [logoId]: {
        id: logoId,
        fileName: "school-logo.png",
        mimeType: "image/png",
        sizeBytes: VALID_PNG_BYTES.byteLength,
      },
    },
  };
  const assets = new Map([
    [
      logoId,
      {
        id: logoId,
        objectUrl: "blob:mock-1",
        blob: new Blob([VALID_PNG_BYTES], { type: "image/png" }),
        mimeType: "image/png",
        sizeBytes: VALID_PNG_BYTES.byteLength,
      },
    ],
  ]);

  const blob = await serializeProjectToBlob(docWithLogo, assets);
  const bytes = new Uint8Array(await blob.arrayBuffer());
  // ZIP magic bytes PK\x03\x04
  assert.equal(bytes[0], 0x50);
  assert.equal(bytes[1], 0x4b);

  const imported = await importProjectFromBytes(bytes);
  assert.equal(imported.isValid, true);
  assert.ok(imported.document);
  assert.equal(imported.document.institution.logoAssetId, logoId);
  assert.equal(imported.restoredAssets?.length, 1);
  assert.equal(imported.restoredAssets[0].id, logoId);
  assert.equal(imported.restoredAssets[0].mimeType, "image/png");
});

test("project importer rejects malformed JSON, prototype pollution keys, and unsupported future schemaVersion", async () => {
  const enc = new TextEncoder();

  const malformed = await importProjectFromBytes(enc.encode("{bad json"));
  assert.equal(malformed.isValid, false);

  const polluted = await importProjectFromBytes(
    enc.encode('{"format":"printreadydesigns.qpaper","schemaVersion":1,"__proto__":{"polluted":true}}')
  );
  assert.equal(polluted.isValid, false);

  const sample = createEnglishSamplePaper();
  const payload = buildProjectPayloadV1(sample);
  const futurePayload = { ...payload, schemaVersion: 99 };
  const futureRes = await importProjectFromBytes(
    enc.encode(JSON.stringify(futurePayload))
  );
  assert.equal(futureRes.isValid, false);
  assert.ok(futureRes.errors.some((e) => e.includes("newer than supported")));
});

test("question bank (.qbank) serialization and import round-trip preserves items", async () => {
  const sample = createEnglishSamplePaper();
  const allQuestions = sample.sections.flatMap((s) => s.questions);
  const items = allQuestions.map((question) => ({
    id: question.id,
    subject: "Science",
    tags: ["class-10"],
    question,
  }));
  const blob = serializeQuestionBankToBlob({
    bankTitle: "Class 10 Science Bank",
    items,
  });
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const imported = importQuestionBankFromBytes(bytes);

  assert.equal(imported.isValid, true);
  assert.ok(imported.bank);
  assert.equal(imported.bank.items.length, items.length);

  const direct = buildQuestionBankPayloadV1({ bankTitle: "Quick Bank", items });
  assert.equal(direct.format, "printreadydesigns.question-bank");
});

test("privacy compliance: no LocalStorage, SessionStorage, or IndexedDB usage in question-paper-maker", () => {
  const roots = [
    path.resolve("src/lib/question-paper-maker"),
    path.resolve("src/components/question-paper-maker"),
  ];
  const forbidden = /\b(localStorage|sessionStorage|indexedDB)\b/;

  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (/\.(ts|tsx)$/.test(entry.name)) {
        const content = fs.readFileSync(full, "utf8");
        assert.equal(
          forbidden.test(content),
          false,
          `Forbidden storage API found in ${full}`
        );
      }
    }
  }

  for (const root of roots) {
    walk(root);
  }
});
