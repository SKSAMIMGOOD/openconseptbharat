import test from "node:test";
import assert from "node:assert/strict";
import { getTemplateById, instantiateTemplate } from "../src/lib/design-studio/template-registry.ts";
import { createEmptyDesignDocument } from "../src/lib/design-studio/template-foundation.ts";
import {
  calculateBulkPrintLayout,
  createDefaultBulkPrintConfig,
} from "../src/lib/bulk-id-card/bulk-print-layout.ts";
import { buildBulkRenderCacheKey } from "../src/lib/bulk-id-card/bulk-sheet-renderer.ts";

test("arranges unique records (1 copy default) and multiple copies across paginated sheets", () => {
  const tpl = getTemplateById("id-corporate-badge"); // 2 pages, CR80 landscape
  const doc = instantiateTemplate(tpl);
  const cfg = createDefaultBulkPrintConfig(doc);
  cfg.pageSelection = "front-only";

  const recordIds = Array.from({ length: 11 }, (_, i) => `rec-${i + 1}`);
  const layout = calculateBulkPrintLayout(doc, recordIds, cfg);

  assert.equal(layout.errors.length, 0);
  assert.equal(layout.capacityPerSheet, 8); // 2x4 on A4 portrait with 10mm margins & 3mm gap
  assert.equal(layout.totalPhysicalCards, 11);
  assert.equal(layout.totalPhysicalSheets, 2);
  assert.equal(layout.sheets.length, 2);
  assert.deepEqual(
    layout.sheets[0].placements.map((p) => p.recordId),
    recordIds.slice(0, 8)
  );
  assert.deepEqual(
    layout.sheets[1].placements.map((p) => p.recordId),
    recordIds.slice(8, 11)
  );
  assert.equal(layout.sheets[1].unusedSlotCount, 5);

  // 2 copies per person -> rec-1, rec-1, rec-2, rec-2
  const multiCfg = { ...cfg, copiesPerPerson: 2 };
  const multiLayout = calculateBulkPrintLayout(doc, ["rec-1", "rec-2"], multiCfg);
  assert.equal(multiLayout.totalPhysicalCards, 4);
  assert.deepEqual(
    multiLayout.sheets[0].placements.map((p) => `${p.recordId}#${p.copyIndex}`),
    ["rec-1#1", "rec-1#2", "rec-2#1", "rec-2#2"]
  );
});

test("supports A4/4x6, portrait/landscape, custom dimensions, and Optimize Fill", () => {
  const customDoc = createEmptyDesignDocument("id-card", "Custom", "landscape", {
    widthMm: 90,
    heightMm: 50,
    bleedMm: 2,
    safeMarginMm: 3,
    targetDpi: 300,
  });

  // 4x6 portrait (101.6 x 152.4 mm) with 10mm margins -> avail 81.6 x 132.4
  // Normal 90x50 doesn't fit (90 > 81.6); Rotated 50x90 fits 1!
  const cfg = createDefaultBulkPrintConfig(customDoc);
  cfg.paperSize = "4x6";
  cfg.orientation = "portrait";
  cfg.pageSelection = "front-only";
  cfg.optimizeFill = false;

  const noOpt = calculateBulkPrintLayout(customDoc, ["r1"], cfg);
  assert.equal(noOpt.capacityPerSheet, 0);
  assert.ok(noOpt.errors.length > 0);

  const withOpt = calculateBulkPrintLayout(customDoc, ["r1"], {
    ...cfg,
    optimizeFill: true,
  });
  assert.equal(withOpt.errors.length, 0);
  assert.equal(withOpt.isRotated, true);
  assert.equal(withOpt.capacityPerSheet, 1);
});

test("duplex reflection respects paper orientation (portrait vs landscape) and partial final sheets", () => {
  const tpl = getTemplateById("id-corporate-badge"); // 2 pages
  const doc = instantiateTemplate(tpl);
  const baseCfg = createDefaultBulkPrintConfig(doc);
  baseCfg.pageSelection = "both-duplex";

  // 3 records on partial sheet (capacity 10 on A4 portrait)
  const recordIds = ["r1", "r2", "r3"];

  // 1. Portrait + Long-Edge => horizontal reflection (backX = paperW - frontX - cardW)
  const pLong = calculateBulkPrintLayout(doc, recordIds, {
    ...baseCfg,
    orientation: "portrait",
    duplexFlipEdge: "long-edge",
  });
  assert.equal(pLong.totalPhysicalSheets, 1);
  assert.equal(pLong.totalPrintablePages, 2);
  const f0 = pLong.sheets[0].placements[0];
  const b0 = pLong.sheets[1].placements[0];
  assert.equal(f0.recordId, b0.recordId);
  assert.equal(f0.duplexPartnerPlacementId, b0.id);
  assert.ok(Math.abs(b0.xMm - (pLong.paperWidthMm - f0.xMm - f0.widthMm)) < 1e-3);
  assert.ok(Math.abs(b0.yMm - f0.yMm) < 1e-3);
  assert.equal(pLong.sheets[1].placements.length, 3); // Partial sheet NOT repacked

  // 2. Landscape + Long-Edge => vertical reflection (backY = paperH - frontY - cardH)
  const lLong = calculateBulkPrintLayout(doc, recordIds, {
    ...baseCfg,
    orientation: "landscape",
    duplexFlipEdge: "long-edge",
  });
  const lf0 = lLong.sheets[0].placements[0];
  const lb0 = lLong.sheets[1].placements[0];
  assert.ok(Math.abs(lb0.xMm - lf0.xMm) < 1e-3);
  assert.ok(Math.abs(lb0.yMm - (lLong.paperHeightMm - lf0.yMm - lf0.heightMm)) < 1e-3);

  // 3. Single-page template rejects back-only / duplex cleanly
  const singlePageTpl = getTemplateById("id-student-campus");
  const singleDoc = instantiateTemplate(singlePageTpl);
  const errLayout = calculateBulkPrintLayout(singleDoc, ["r1"], {
    ...baseCfg,
    pageSelection: "both-duplex",
  });
  assert.ok(errLayout.errors.length > 0);
});

test("record-specific render cache key isolates different records sharing the same DesignPage ID", () => {
  const keyA = buildBulkRenderCacheKey({
    recordId: "rec-1",
    designPageId: "page-front",
    masterUpdatedAt: "2026-01-01T00:00:00Z",
    bindingsSignature: "{}",
    dpi: 144,
  });
  const keyB = buildBulkRenderCacheKey({
    recordId: "rec-2",
    designPageId: "page-front",
    masterUpdatedAt: "2026-01-01T00:00:00Z",
    bindingsSignature: "{}",
    dpi: 144,
  });
  assert.notEqual(keyA, keyB);
});
