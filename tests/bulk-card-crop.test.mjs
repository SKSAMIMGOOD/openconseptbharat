/**
 * Automated Test Suite: Bulk Card Crop (Phases 1–5)
 *
 * Verifies:
 * 1. Deterministic filename matching & manual selection override preservation
 * 2. Duplicate file detection without silent discard
 * 3. Global vs per-file settings inheritance, isolation & stale invalidation
 * 4. Batch validation & error-isolated controlled queue execution
 * 5. Preview-to-export consistency (latest enhancement, neutral fallback, DPI check)
 * 6. Individual side & combined PDF generation
 * 7. Browser-side ZIP packaging (`Images/`, `PDFs/`, collision safety, missing Back)
 * 8. Multi-page Combined A4 PDF layout, page breaks, ordering & aspect preservation
 */

import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { PDFDocument } from "pdf-lib";

import { matchFilenameToCardType } from "../src/lib/bulk-card-crop/filename-matcher.ts";
import {
  applyFileSettingsOverride,
  applyFilenameSuggestionIfAllowed,
  applyGlobalSettingsChangeToItem,
  applyManualCardTypeSelection,
  computeBulkUploadSummary,
  createInitialBulkFileItem,
  markBulkItemReviewed,
  recomputeDuplicateFlags,
  resetFileSettingsToGlobal,
  runControlledBulkQueue,
  validateBatchForBulkCrop,
  validateBulkExportSelection,
} from "../src/lib/bulk-card-crop/batch-state.ts";
import {
  UniqueExportNameAllocator,
  assertFreshProcessedItem,
  buildIndividualCombinedPdfBlob,
  buildIndividualSidePdfBlob,
  generateBulkExportZip,
  prepareSideResultForLatestExport,
  resolveLatestSideImageAsset,
  sanitizeExportSegment,
} from "../src/lib/bulk-card-crop/export-manager.ts";
import {
  calculateBulkA4Layout,
  generateBulkCombinedA4Pdf,
} from "../src/lib/bulk-card-crop/a4-batch-pdf.ts";
import {
  createDefaultBulkA4PdfSettings,
  createDefaultBulkProcessingSettings,
} from "../src/constants/bulk-card-crop.ts";
import {
  createDefaultEnhancementSettings,
  createDefaultPrintSettings,
} from "../src/types/document-studio.ts";

// Valid 1x1 lossless PNG bytes (so pdf-lib embedPng succeeds in Node tests)
const PNG_1X1_CLEAN = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
  0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
  0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53, 0xde, 0x00, 0x00, 0x00,
  0x0c, 0x49, 0x44, 0x41, 0x54, 0x08, 0xd7, 0x63, 0xf8, 0xcf, 0xc0, 0x00,
  0x00, 0x03, 0x01, 0x01, 0x00, 0x18, 0xdd, 0x8d, 0xb0, 0x00, 0x00, 0x00,
  0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
]);

// Distinct PNG payload (with explicit tEXt chunk) to distinguish enhanced vs clean bytes
const PNG_1X1_ENHANCED = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
  0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
  0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53, 0xde, 0x00, 0x00, 0x00,
  0x0c, 0x49, 0x44, 0x41, 0x54, 0x08, 0xd7, 0x63, 0xa8, 0xcf, 0xc0, 0x00,
  0x00, 0x02, 0x81, 0x00, 0xc0, 0x64, 0x79, 0xcf, 0x87, 0x00, 0x00, 0x00,
  0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
]);

function makeMockFile(name, bytes = new Uint8Array([1, 2, 3, 4]), type = "image/png") {
  return new File([bytes], name, { type });
}

function makeSideResult(overrides = {}) {
  const defaultEnh = createDefaultEnhancementSettings();
  const activeEnh = { ...defaultEnh, contrast: 18, sharpness: 12 };
  return {
    crop: { x: 0, y: 0, width: 1011, height: 638 },
    rotation: 0,
    zoom: 1,
    aspectRatioLocked: true,
    targetAspectRatio: 85.6 / 53.98,
    croppedPreviewUrl: "blob:mock/clean",
    croppedBlob: new Blob([PNG_1X1_CLEAN], { type: "image/png" }),
    croppedDimensions: { width: 1011, height: 638, aspectRatio: 1011 / 638 },
    isCropped: true,
    isManualCrop: false,
    isCropEditorOpen: false,
    activeView: "cropped",
    enhancements: activeEnh,
    enhancedPreviewUrl: "blob:mock/enhanced",
    enhancedBlob: new Blob([PNG_1X1_ENHANCED], { type: "image/png" }),
    enhancedSettingsSnapshot: { ...activeEnh },
    showBefore: false,
    printSettings: createDefaultPrintSettings("aadhaar"),
    ...overrides,
  };
}

function makeCompletedItem({
  id,
  fileName,
  cardType = "aadhaar",
  dpi = 300,
  includeBack = true,
  overrideSettings = null,
  enhancements = null,
  enhancementEnabled = true,
  widthMm = 85.6,
  heightMm = 53.98,
  pageCount = 1,
}) {
  const defaults = createDefaultBulkProcessingSettings();
  const baseEnh = enhancements ?? defaults.enhancements;
  const effectiveSettings = overrideSettings ?? {
    ...defaults,
    dpi,
    enhancementEnabled,
    enhancements: { ...baseEnh },
  };

  const baseItem = createInitialBulkFileItem(makeMockFile(fileName), id);
  const typedItem = applyManualCardTypeSelection(baseItem, cardType);

  const pages = Array.from({ length: pageCount }, (_, i) => {
    const printFront = {
      ...createDefaultPrintSettings(cardType === "custom" ? "custom" : "aadhaar"),
      dpi,
      widthMm,
      heightMm,
    };
    const printBack = {
      ...createDefaultPrintSettings(cardType === "custom" ? "custom" : "aadhaar"),
      dpi,
      widthMm,
      heightMm,
    };

    const front = makeSideResult({
      enhancements: { ...effectiveSettings.enhancements },
      enhancedSettingsSnapshot: effectiveSettings.enhancementEnabled
        ? { ...effectiveSettings.enhancements }
        : null,
      enhancedBlob: effectiveSettings.enhancementEnabled
        ? new Blob([PNG_1X1_ENHANCED], { type: "image/png" })
        : null,
      enhancedPreviewUrl: effectiveSettings.enhancementEnabled
        ? `blob:mock/${id}/p${i + 1}/front-enh`
        : null,
      croppedPreviewUrl: `blob:mock/${id}/p${i + 1}/front-clean`,
      printSettings: printFront,
    });

    const back = includeBack
      ? makeSideResult({
          enhancements: { ...effectiveSettings.enhancements },
          enhancedSettingsSnapshot: effectiveSettings.enhancementEnabled
            ? { ...effectiveSettings.enhancements }
            : null,
          enhancedBlob: effectiveSettings.enhancementEnabled
            ? new Blob([PNG_1X1_ENHANCED], { type: "image/png" })
            : null,
          enhancedPreviewUrl: effectiveSettings.enhancementEnabled
            ? `blob:mock/${id}/p${i + 1}/back-enh`
            : null,
          croppedPreviewUrl: `blob:mock/${id}/p${i + 1}/back-clean`,
          printSettings: printBack,
        })
      : makeSideResult({
          isCropped: false,
          croppedBlob: null,
          croppedPreviewUrl: null,
          enhancedBlob: null,
          enhancedPreviewUrl: null,
          enhancedSettingsSnapshot: null,
        });

    return {
      pageNumber: i + 1,
      sourcePreviewUrl: `blob:mock/${id}/p${i + 1}/source`,
      sourceDimensions: { width: 2000, height: 2800, aspectRatio: 2000 / 2800 },
      pdfPageInfo: null,
      front,
      back,
      frontResolution: null,
      backResolution: null,
      initialFrontCrop: front.crop,
      initialBackCrop: includeBack ? back.crop : null,
      autoDetectStatus: {
        status: includeBack ? "success" : "partial",
        confidence: 0.95,
      },
      needsReview: false,
      error: null,
    };
  });

  return {
    ...typedItem,
    status: "ready",
    fileType: "image",
    pageCount,
    processingStatus: "completed",
    overrideSettings,
    appliedSettingsSnapshot: effectiveSettings,
    needsReprocess: false,
    selectedForExport: true,
    pages,
  };
}

function listZipFilenames(zipBytes) {
  const names = [];
  let offset = 0;
  const view = new DataView(zipBytes.buffer, zipBytes.byteOffset, zipBytes.byteLength);
  const decoder = new TextDecoder();

  while (offset + 30 <= zipBytes.length) {
    const sig = view.getUint32(offset, true);
    if (sig !== 0x04034b50) break;
    const compSize = view.getUint32(offset + 18, true);
    const nameLen = view.getUint16(offset + 26, true);
    const extraLen = view.getUint16(offset + 28, true);
    const nameStart = offset + 30;
    const name = decoder.decode(zipBytes.slice(nameStart, nameStart + nameLen));
    names.push(name);
    offset = nameStart + nameLen + extraLen + compSize;
  }
  return names;
}

describe("Bulk Card Crop — Comprehensive Phase 1–5 Suite", () => {
  describe("1. Filename Matching & Manual Override Isolation", () => {
    test("matches supported card keywords deterministically and leaves ambiguous files unselected", () => {
      assert.equal(matchFilenameToCardType("eAadhaar_2025.pdf").suggestedType, "aadhaar");
      assert.equal(matchFilenameToCardType("pan_utiitsl_front.jpg").suggestedType, "pan-utiitsl");
      assert.equal(matchFilenameToCardType("protean_pan_card.pdf").suggestedType, "pan-nsdl");
      assert.equal(matchFilenameToCardType("voter_epic_123.png").suggestedType, "voter-id");
      assert.equal(matchFilenameToCardType("family_ration_card.pdf").suggestedType, "ration-card");

      // Ambiguous bare PAN or conflicting tokens -> null ("Select Card Type")
      assert.equal(matchFilenameToCardType("pan_card_scan.pdf").suggestedType, null);
      assert.equal(matchFilenameToCardType("uti_nsdl_pan.pdf").suggestedType, null);
      assert.equal(matchFilenameToCardType("company_document.pdf").suggestedType, null);
    });

    test("manual document type selection is never overwritten by filename matching", () => {
      const initial = createInitialBulkFileItem(makeMockFile("aadhaar_sample.pdf"), "f1");
      assert.equal(initial.selectedCardType, "aadhaar");
      assert.equal(initial.selectionSource, "filename-suggestion");

      const manual = applyManualCardTypeSelection(initial, "voter-id");
      assert.equal(manual.selectedCardType, "voter-id");
      assert.equal(manual.selectionSource, "manual");
      assert.equal(manual.isManuallySelected, true);

      const afterResuggest = applyFilenameSuggestionIfAllowed(manual, "ration_card_new.pdf");
      assert.equal(afterResuggest.selectedCardType, "voter-id");
      assert.equal(afterResuggest.selectionSource, "manual");
    });

    test("preserves duplicate files with independent IDs and non-destructive duplicate metadata", () => {
      const a = createInitialBulkFileItem(makeMockFile("aadhaar.pdf"), "id-a");
      const b = createInitialBulkFileItem(makeMockFile("aadhaar.pdf"), "id-b");
      const tagged = recomputeDuplicateFlags([a, b]);

      assert.equal(tagged.length, 2);
      assert.equal(tagged[0].isDuplicate, false);
      assert.equal(tagged[1].isDuplicate, true);
      assert.notEqual(tagged[0].id, tagged[1].id);
    });
  });

  describe("2. Global vs Per-File Settings & Stale Invalidation", () => {
    test("global changes invalidate inheriting files without touching per-file overrides", () => {
      const globalDefaults = createDefaultBulkProcessingSettings();
      const inheriting = makeCompletedItem({ id: "inh", fileName: "inh_aadhaar.png", dpi: 300 });
      const customOverrideSettings = {
        ...createDefaultBulkProcessingSettings(),
        dpi: 600,
        enhancementEnabled: false,
      };
      const overridden = makeCompletedItem({
        id: "ovr",
        fileName: "ovr_voter.png",
        cardType: "voter-id",
        overrideSettings: customOverrideSettings,
      });

      const updatedGlobal = { ...globalDefaults, dpi: 600 };
      const nextInh = applyGlobalSettingsChangeToItem(inheriting, updatedGlobal);
      const nextOvr = applyGlobalSettingsChangeToItem(overridden, updatedGlobal);

      // Inheriting item was invalidated cleanly
      assert.equal(nextInh.needsReprocess, true);
      assert.equal(nextInh.appliedSettingsSnapshot, null);
      assert.equal(nextInh.pages[0].front.isCropped, false);
      assert.equal(nextInh.pages[0].front.croppedPreviewUrl, null);
      assert.equal(nextInh.processingStatus, "ready-to-process");

      // Overridden item remained completely untouched
      assert.equal(nextOvr.needsReprocess, false);
      assert.equal(nextOvr.overrideSettings?.dpi, 600);
      assert.equal(nextOvr.overrideSettings?.enhancementEnabled, false);
      assert.equal(nextOvr.pages[0].front.isCropped, true);
      assert.equal(nextOvr.processingStatus, "completed");
    });

    test("per-file override and reset-to-global track invalidation accurately", () => {
      const globalSettings = createDefaultBulkProcessingSettings();
      const item = makeCompletedItem({ id: "f1", fileName: "aadhaar.png", dpi: 300 });

      const overridden = applyFileSettingsOverride(item, globalSettings, { dpi: 600 });
      assert.equal(overridden.overrideSettings?.dpi, 600);
      assert.equal(overridden.needsReprocess, true);
      assert.equal(overridden.pages[0].front.isCropped, false);

      // Simulate completion at 600 DPI
      const recompleted = {
        ...overridden,
        needsReprocess: false,
        processingStatus: "completed",
        appliedSettingsSnapshot: overridden.overrideSettings,
        pages: item.pages,
      };

      // Reset to global (300 != 600 applied) -> clears override and invalidates
      const resetItem = resetFileSettingsToGlobal(recompleted, globalSettings);
      assert.equal(resetItem.overrideSettings, null);
      assert.equal(resetItem.needsReprocess, true);
      assert.equal(resetItem.processingStatus, "ready-to-process");
    });
  });

  describe("3. Batch Reliability & Controlled Queue Isolation", () => {
    test("one failing item never aborts remaining queued items", async () => {
      const processedOrder = [];
      await runControlledBulkQueue(
        ["ok-1", "boom-2", "ok-3"],
        async (val) => {
          processedOrder.push(val);
          if (val === "boom-2") {
            throw new Error("Simulated corrupt page");
          }
        },
        { concurrency: 1 }
      );
      assert.deepEqual(processedOrder, ["ok-1", "boom-2", "ok-3"]);
    });

    test("validateBatchForBulkCrop & markBulkItemReviewed classify items accurately", () => {
      const ready = applyManualCardTypeSelection(
        {
          ...createInitialBulkFileItem(makeMockFile("a.png"), "ready-id"),
          status: "ready",
        },
        "aadhaar"
      );
      const waiting = {
        ...createInitialBulkFileItem(makeMockFile("unknown.png"), "wait-id"),
        status: "ready",
      };
      const locked = {
        ...createInitialBulkFileItem(makeMockFile("locked.pdf"), "lock-id"),
        status: "password-required",
      };
      const failed = {
        ...createInitialBulkFileItem(makeMockFile("bad.exe"), "fail-id"),
        status: "error",
        processingStatus: "failed",
      };

      const validation = validateBatchForBulkCrop([ready, waiting, locked, failed]);
      assert.equal(validation.readyItems.length, 1);
      assert.equal(validation.waitingForTypeItems.length, 1);
      assert.equal(validation.passwordRequiredItems.length, 1);
      assert.equal(validation.failedItems.length, 1);

      const summary = computeBulkUploadSummary([ready, waiting, locked, failed]);
      assert.equal(summary.totalFiles, 4);
      assert.equal(summary.readyToProcessCount, 1);

      // Approving a review-required item with valid crops enables export eligibility
      const reviewItem = {
        ...makeCompletedItem({ id: "rev", fileName: "uti_pan.pdf", cardType: "pan-utiitsl" }),
        processingStatus: "review-required",
      };
      const reviewed = markBulkItemReviewed(reviewItem);
      assert.equal(reviewed.processingStatus, "completed");
    });
  });

  describe("4. Preview-to-Export Consistency & Individual Downloads", () => {
    test("rejects stale or unapplied-settings exports and always selects latest enhanced vs clean bytes", async () => {
      const globalSettings = createDefaultBulkProcessingSettings();
      const item = makeCompletedItem({ id: "exp-1", fileName: "aadhaar.png", dpi: 300 });
      const side = item.pages[0].front;

      // Even if user toggled "Before" preview on UI, export follows selected settings (enhanced)
      const beforePreviewSide = { ...side, showBefore: true };
      const enhancedAsset = await resolveLatestSideImageAsset(
        beforePreviewSide,
        item.appliedSettingsSnapshot
      );
      assert.deepEqual(enhancedAsset.bytes, PNG_1X1_ENHANCED);

      // When enhancement is disabled in settings, export returns clean cropped bytes & neutralizes state
      const unenhancedSettings = {
        ...globalSettings,
        enhancementEnabled: false,
      };
      const unenhancedAsset = await resolveLatestSideImageAsset(side, unenhancedSettings);
      assert.deepEqual(unenhancedAsset.bytes, PNG_1X1_CLEAN);

      const preparedNeutral = prepareSideResultForLatestExport(side, unenhancedSettings);
      assert.equal(preparedNeutral.enhancedBlob, null);
      assert.equal(preparedNeutral.enhancements.contrast, 0);

      // Stale item check
      const staleItem = { ...item, needsReprocess: true };
      assert.throws(
        () => assertFreshProcessedItem(staleItem, item.appliedSettingsSnapshot),
        /not ready for export/i
      );
    });

    test("builds valid individual side PDFs and combined Front+Back PDFs", async () => {
      const item = makeCompletedItem({ id: "pdf-1", fileName: "voter.png", cardType: "voter-id" });
      const frontPdf = await buildIndividualSidePdfBlob({
        item,
        pageResult: item.pages[0],
        side: "front",
        effectiveSettings: item.appliedSettingsSnapshot,
      });
      const backPdf = await buildIndividualSidePdfBlob({
        item,
        pageResult: item.pages[0],
        side: "back",
        effectiveSettings: item.appliedSettingsSnapshot,
      });
      const combinedPdf = await buildIndividualCombinedPdfBlob({
        item,
        pageResult: item.pages[0],
        effectiveSettings: item.appliedSettingsSnapshot,
      });

      assert.match(frontPdf.fileName, /voter-voter-id-front-300dpi\.pdf$/);
      assert.match(backPdf.fileName, /voter-voter-id-back-300dpi\.pdf$/);
      assert.match(combinedPdf.fileName, /voter-voter-id-combined-300dpi\.pdf$/);

      const loadedFront = await PDFDocument.load(await frontPdf.blob.arrayBuffer());
      const loadedCombined = await PDFDocument.load(await combinedPdf.blob.arrayBuffer());
      assert.equal(loadedFront.getPageCount(), 1);
      assert.equal(loadedCombined.getPageCount(), 1);
    });
  });

  describe("5. ZIP Packaging & Combined Multi-Page A4 PDF Audit", () => {
    test("UniqueExportNameAllocator prevents duplicate filename collisions across folders", () => {
      const allocator = new UniqueExportNameAllocator();
      assert.equal(
        allocator.allocate("Images", sanitizeExportSegment("aadhaar card (1).pdf"), "png"),
        "Images/aadhaar-card-1.png"
      );
      assert.equal(
        allocator.allocate("Images", sanitizeExportSegment("aadhaar card (1).pdf"), "png"),
        "Images/aadhaar-card-1-2.png"
      );
      assert.equal(
        allocator.allocate("PDFs", sanitizeExportSegment("aadhaar card (1).pdf"), "pdf"),
        "PDFs/aadhaar-card-1.pdf"
      );
    });

    test("ZIP archive organizes Images/ and PDFs/, deduplicates names, and handles missing Back cleanly", async () => {
      const globalSettings = createDefaultBulkProcessingSettings();
      const item1 = makeCompletedItem({
        id: "z1",
        fileName: "card.pdf",
        cardType: "aadhaar",
        includeBack: true,
      });
      const item2 = makeCompletedItem({
        id: "z2",
        fileName: "card.pdf", // duplicate filename!
        cardType: "pan-nsdl",
        includeBack: false, // single-sided missing back
      });
      const skippedStale = {
        ...makeCompletedItem({ id: "z3", fileName: "stale.png" }),
        needsReprocess: true,
        processingStatus: "ready-to-process",
      };

      const zipResult = await generateBulkExportZip({
        items: [item1, item2, skippedStale],
        globalSettings,
        sideMode: "front-and-back",
      });

      const zipBytes = new Uint8Array(await zipResult.blob.arrayBuffer());
      const entryNames = listZipFilenames(zipBytes);

      // Item 1: Front img, Front pdf, Back img, Back pdf, Combined pdf (5)
      // Item 2: Front img, Front pdf (2)
      assert.equal(zipResult.entryCount, 7);
      assert.equal(zipResult.exportedFilesCount, 2);
      assert.ok(entryNames.includes("Images/card-aadhaar-front-300dpi.png"));
      assert.ok(entryNames.includes("Images/card-aadhaar-back-300dpi.png"));
      assert.ok(entryNames.includes("PDFs/card-aadhaar-combined-300dpi.pdf"));
      assert.ok(entryNames.includes("Images/card-pan-nsdl-front-300dpi.png"));
      // Ensure stale item was explicitly reported as skipped
      assert.ok(
        zipResult.skippedEntries.some((s) => s.itemId === "z3"),
        "Expected stale item to be listed in skippedEntries"
      );
    });

    test("A4 layout preserves aspect ratio, orders Front->Back, handles page breaks and oversized cards", async () => {
      const globalSettings = createDefaultBulkProcessingSettings();
      const items = [
        makeCompletedItem({ id: "c1", fileName: "doc1.png", pageCount: 1 }),
        makeCompletedItem({ id: "c2", fileName: "doc2.png", pageCount: 1 }),
        makeCompletedItem({ id: "c3", fileName: "doc3.png", pageCount: 1 }),
        makeCompletedItem({ id: "c4", fileName: "doc4.png", pageCount: 1 }),
        makeCompletedItem({ id: "c5", fileName: "doc5.png", pageCount: 1 }),
        makeCompletedItem({ id: "c6", fileName: "doc6.png", pageCount: 1 }),
        // Oversized custom document larger than A4 width/height
        makeCompletedItem({
          id: "c7",
          fileName: "oversized_custom.png",
          cardType: "custom",
          includeBack: false,
          widthMm: 300,
          heightMm: 450,
        }),
      ];

      const portraitA4 = createDefaultBulkA4PdfSettings();
      portraitA4.orientation = "portrait";
      portraitA4.sideMode = "front-and-back";
      portraitA4.spacingMm = 6;
      portraitA4.border.enabled = true;

      const layout = calculateBulkA4Layout(items, globalSettings, portraitA4);

      // 6 * 2 + 1 = 13 cards placed
      assert.equal(layout.placements.length, 13);
      assert.ok(layout.pageCount >= 2, "Expected automatic multi-page A4 break");

      // Check Front -> Back sequential order on first item
      assert.equal(layout.placements[0].itemId, "c1");
      assert.equal(layout.placements[0].side, "front");
      assert.equal(layout.placements[1].itemId, "c1");
      assert.equal(layout.placements[1].side, "back");

      // Oversized card was safely scaled down while preserving aspect ratio (300/450 = 0.6667)
      const oversizedPlacement = layout.placements[12];
      assert.equal(oversizedPlacement.wasScaledToFit, true);
      assert.ok(oversizedPlacement.widthMm <= layout.usableWidthMm + 0.05);
      assert.ok(oversizedPlacement.heightMm <= layout.usableHeightMm + 0.05);
      const origRatio = 300 / 450;
      const placedRatio = oversizedPlacement.widthMm / oversizedPlacement.heightMm;
      assert.ok(Math.abs(origRatio - placedRatio) < 0.01);

      // Actual PDF generation succeeds cleanly with expected page count & landscape switch
      const generated = await generateBulkCombinedA4Pdf({
        items,
        globalSettings,
        a4Settings: portraitA4,
      });
      const pdfDoc = await PDFDocument.load(await generated.blob.arrayBuffer());
      assert.equal(pdfDoc.getPageCount(), layout.pageCount);
      const firstPageSize = pdfDoc.getPage(0).getSize();
      assert.ok(firstPageSize.height > firstPageSize.width, "Portrait height > width");

      // Front-only + Landscape test + unselected item filtering
      const landscapeSettings = {
        ...portraitA4,
        orientation: "landscape",
        sideMode: "front-only",
      };
      const filteredItems = items.map((it, i) =>
        i === 0 ? { ...it, selectedForExport: false } : it
      );
      const landscapeValidation = validateBulkExportSelection(filteredItems, "front-only");
      assert.equal(landscapeValidation.selectedFilesCount, 6);
      assert.equal(landscapeValidation.backCardCount, 0);

      const landscapePdfRes = await generateBulkCombinedA4Pdf({
        items: filteredItems,
        globalSettings,
        a4Settings: landscapeSettings,
      });
      const landscapeDoc = await PDFDocument.load(await landscapePdfRes.blob.arrayBuffer());
      const lSize = landscapeDoc.getPage(0).getSize();
      assert.ok(lSize.width > lSize.height, "Landscape width > height");
    });
  });
});
