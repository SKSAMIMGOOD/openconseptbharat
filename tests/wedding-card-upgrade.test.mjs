import test from "node:test";
import assert from "node:assert/strict";
import { PDFDocument } from "pdf-lib";

import {
  VECTOR_ELEMENTS_LIBRARY,
  renderVectorSvg,
  sanitizeSvgMarkup,
} from "../src/lib/design-studio/vector-library.ts";
import {
  ALL_WEDDING_DECORATIVE_ENTRIES,
  WEDDING_DECORATIVE_CATEGORIES,
  getWeddingDecorativeEntriesByCategory,
} from "../src/lib/design-studio/decorative-assets/index.ts";
import { CUSTOM_WEDDING_VECTORS } from "../src/lib/design-studio/decorative-assets/legacy-wedding-vectors.ts";
import { WEDDING_CARD_TEMPLATES } from "../src/lib/design-studio/template-registry.ts";
import { WEDDING_CARD_PRESETS } from "../src/constants/design-dimensions.ts";
import { getPageDimensionsPt } from "../src/lib/design-studio/coordinate-converter.ts";
import {
  WEDDING_DECORATIVE_THEMES,
  getWeddingThemeById,
} from "../src/lib/design-studio/wedding-templates/decorative-themes.ts";
import {
  applyDecorativeThemeToDocument,
  inspectWeddingThemeSafety,
} from "../src/lib/design-studio/wedding-templates/apply-decorative-theme.ts";
import { resizeWeddingDocument } from "../src/lib/design-studio/wedding-layout-adapter.ts";
import { HistoryManager } from "../src/lib/design-studio/history-manager.ts";
import {
  WEDDING_THUMBNAIL_REVISION,
  buildWeddingThumbnailCacheKey,
  computeWeddingCategoryCounts,
  matchesWeddingTemplateSearch,
} from "../src/lib/design-studio/wedding-gallery-helpers.ts";
import { renderDocumentToPdf } from "../src/lib/design-studio/export/pdf-adapter.ts";
import { calculatePrintSheetLayout } from "../src/lib/design-studio/print-sheet/sheet-calculation.ts";

test("Decorative Asset Catalog — unique IDs, valid counts, and safe SVG markup", () => {
  const uniqueLibIds = new Set(VECTOR_ELEMENTS_LIBRARY.map((v) => v.id));
  assert.equal(uniqueLibIds.size, VECTOR_ELEMENTS_LIBRARY.length, "VECTOR_ELEMENTS_LIBRARY IDs must be unique");
  assert.ok(VECTOR_ELEMENTS_LIBRARY.length >= 187, `Expected >= 187 total vectors, got ${VECTOR_ELEMENTS_LIBRARY.length}`);

  const uniqueWeddingIds = new Set(ALL_WEDDING_DECORATIVE_ENTRIES.map((e) => e.definition.id));
  assert.equal(uniqueWeddingIds.size, ALL_WEDDING_DECORATIVE_ENTRIES.length, "Wedding decorative entries must be unique");

  // All 17 legacy wedding vectors must be present
  const legacyKeys = Object.keys(CUSTOM_WEDDING_VECTORS);
  assert.equal(legacyKeys.length, 17);
  for (const key of legacyKeys) {
    assert.ok(uniqueLibIds.has(key), `Missing legacy vector in VECTOR_ELEMENTS_LIBRARY: ${key}`);
  }

  // Category counts sum check
  for (const cat of WEDDING_DECORATIVE_CATEGORIES) {
    const entries = getWeddingDecorativeEntriesByCategory(cat.id);
    assert.ok(entries.length > 0, `Subcategory ${cat.id} should not be empty`);
  }

  // SVG safety & token substitution check across all wedding decorative assets
  for (const entry of ALL_WEDDING_DECORATIVE_ENTRIES) {
    const def = entry.definition;
    assert.ok(def.name.trim().length > 0);
    assert.ok(def.tags.length > 0);
    assert.ok(def.width > 0 && def.height > 0);

    const rendered = sanitizeSvgMarkup(renderVectorSvg(def, "#8B1728", "#D4AF37"));
    assert.ok(rendered.includes("<svg"), `Missing <svg tag for ${def.id}`);
    assert.ok(!rendered.includes("{{primary}}"), `Unresolved {{primary}} token in ${def.id}`);
    assert.ok(!rendered.includes("{{secondary}}"), `Unresolved {{secondary}} token in ${def.id}`);
    assert.ok(!/<script/i.test(rendered), `Forbidden <script in ${def.id}`);
    assert.ok(!/<foreignObject/i.test(rendered), `Forbidden <foreignObject in ${def.id}`);
    assert.ok(!/\son[a-z]+\s*=/i.test(rendered), `Forbidden event handler in ${def.id}`);
    assert.ok(!/https?:\/\/(?!www\.w3\.org\/2000\/svg)/i.test(rendered), `External URL found in ${def.id}`);
  }
});

test("Wedding Templates — 30 registered templates & 390 adaptive size/orientation combinations", () => {
  assert.equal(WEDDING_CARD_TEMPLATES.length, 30);
  const ids = new Set(WEDDING_CARD_TEMPLATES.map((t) => t.id));
  assert.equal(ids.size, 30);

  const counts = computeWeddingCategoryCounts(WEDDING_CARD_TEMPLATES);
  assert.equal(counts.all, 30);
  assert.equal(counts["hindu-traditional"], 7);
  assert.equal(counts["muslim-nikah"], 6);
  assert.equal(counts["bengali-traditional"], 4);
  assert.equal(counts["floral-botanical"], 5);
  assert.equal(counts["royal-luxury"], 4);
  assert.equal(counts["modern-minimalist"], 4);

  // Multilingual & motif search
  assert.ok(WEDDING_CARD_TEMPLATES.some((t) => matchesWeddingTemplateSearch(t, "শুভ বিবাহ")));
  assert.ok(WEDDING_CARD_TEMPLATES.some((t) => matchesWeddingTemplateSearch(t, "Nikah")));
  assert.ok(WEDDING_CARD_TEMPLATES.some((t) => matchesWeddingTemplateSearch(t, "Marigold")));

  // 390 standard combinations: 30 templates × (6 non-square × 2 orientations + 1 square × 1) = 390
  let combinations = 0;
  for (const tpl of WEDDING_CARD_TEMPLATES) {
    for (const preset of WEDDING_CARD_PRESETS) {
      const dims = {
        widthMm: preset.widthMm,
        heightMm: preset.heightMm,
        bleedMm: 3,
        safeMarginMm: 5,
        targetDpi: 300,
      };
      const isSquare = Math.abs(dims.widthMm - dims.heightMm) < 0.1;
      const orientations = isSquare ? ["portrait"] : ["portrait", "landscape"];
      for (const orientation of orientations) {
        combinations += 1;
        const doc = tpl.createAdaptiveDocument
          ? tpl.createAdaptiveDocument({
              dimensions: dims,
              orientation,
              pageCount: 1,
            })
          : tpl.createDocument();
        assert.equal(doc.pages.length, 1);
        for (const el of doc.pages[0].elements) {
          assert.ok(Number.isFinite(el.transform.x) && Number.isFinite(el.transform.y));
          assert.ok(el.transform.width > 0 && el.transform.height > 0);
          if (el.type === "image") {
            assert.ok(doc.assets[el.assetId]?.url, `Missing asset ${el.assetId} in ${tpl.id}`);
          }
          if (el.type === "text") {
            assert.ok(el.fontSize >= 6, `Font too small (${el.fontSize}) in ${tpl.id}`);
          }
        }
      }
    }
  }
  assert.equal(combinations, 390);
});

test("Non-Destructive Decorative Theme Switching — ownership, resize, 2-page, & HistoryManager", () => {
  assert.equal(WEDDING_DECORATIVE_THEMES.length, 23);
  const themeIds = new Set(WEDDING_DECORATIVE_THEMES.map((t) => t.id));
  assert.equal(themeIds.size, 23);

  const tpl = WEDDING_CARD_TEMPLATES.find((t) => t.id === "wed-bengali-shubho-bibaho");
  assert.ok(tpl);
  const preset6x8 = WEDDING_CARD_PRESETS.find((p) => p.id === "wedding-card-6x8");
  assert.ok(preset6x8);
  const doc = tpl.createAdaptiveDocument({
    dimensions: { widthMm: preset6x8.widthMm, heightMm: preset6x8.heightMm, bleedMm: 3, safeMarginMm: 5, targetDpi: 300 },
    orientation: "portrait",
    pageCount: 2,
  });
  assert.equal(doc.pages.length, 2);

  // Add protected user elements + modified template element + unknown legacy element
  doc.assets["user-photo"] = {
    id: "user-photo",
    name: "photo.png",
    type: "image",
    mimeType: "image/png",
    url: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    width: 100,
    height: 100,
  };
  const firstTemplateImg = doc.pages[0].elements.find((e) => e.type === "image");
  assert.ok(firstTemplateImg);
  firstTemplateImg.userModified = true;

  doc.pages[0].elements.push(
    {
      id: "usr-img-1",
      name: "Uploaded Photo",
      type: "image",
      assetId: "user-photo",
      fit: "cover",
      imageShape: "circle",
      opacity: 1,
      locked: false,
      visible: true,
      zIndex: 40,
      elementSource: "user",
      transform: { x: 40, y: 120, width: 50, height: 50, rotation: 0, scaleX: 1, scaleY: 1 },
    },
    {
      id: "legacy-unknown-1",
      name: "Legacy Element",
      type: "shape",
      shapeType: "rect",
      fill: "#123456",
      stroke: "#000000",
      strokeWidth: 1,
      opacity: 1,
      locked: false,
      visible: true,
      zIndex: 41,
      transform: { x: 40, y: 400, width: 20, height: 20, rotation: 0, scaleX: 1, scaleY: 1 },
    }
  );

  const safety = inspectWeddingThemeSafety(doc, doc.pages[0].id);
  assert.equal(safety.modifiedTemplateDecorationCount, 1);

  const themeA = getWeddingThemeById("theme-muslim-emerald-mehrab");
  const themeB = getWeddingThemeById("theme-royal-imperial-gold");
  assert.ok(themeA && themeB);

  const history = new HistoryManager(doc, 20);
  const resA = applyDecorativeThemeToDocument(doc, themeA, {
    activePageId: doc.pages[0].id,
    applyToAllPages: false,
  });
  history.pushState(resA.document);

  // Page 2 should be untouched when applyToAllPages is false
  assert.deepEqual(
    JSON.parse(JSON.stringify(resA.document.pages[1])),
    JSON.parse(JSON.stringify(doc.pages[1]))
  );
  // Protected & modified elements preserved
  assert.ok(resA.document.pages[0].elements.some((e) => e.id === firstTemplateImg.id));
  assert.ok(resA.document.pages[0].elements.some((e) => e.id === "usr-img-1"));
  assert.ok(resA.document.pages[0].elements.some((e) => e.id === "legacy-unknown-1"));
  // Bengali text preserved
  assert.ok(resA.document.pages[0].elements.some((e) => e.type === "text" && e.text.includes("শুভ বিবাহ")));

  const resB = applyDecorativeThemeToDocument(resA.document, themeB, {
    activePageId: doc.pages[0].id,
    applyToAllPages: true,
  });
  history.pushState(resB.document);

  assert.equal(history.undo()?.metadata.weddingThemeId, themeA.id);
  assert.equal(history.redo()?.metadata.weddingThemeId, themeB.id);

  // Resize preserves user elements
  const presetA4 = WEDDING_CARD_PRESETS.find((p) => p.id === "wedding-card-a4");
  assert.ok(presetA4);
  const { document: resized } = resizeWeddingDocument(
    resB.document,
    { widthMm: presetA4.widthMm, heightMm: presetA4.heightMm, bleedMm: 3, safeMarginMm: 5, targetDpi: 300 },
    "landscape"
  );
  assert.equal(resized.orientation, "landscape");
  assert.ok(resized.pages[0].elements.some((e) => e.id === "usr-img-1"));
});

test("Thumbnail Cache Key & Original-Size PDF / Print Sheet Dimensions", async () => {
  const k1 = buildWeddingThumbnailCacheKey({
    templateId: "wed-royal-gold",
    dimensions: { widthMm: 127, heightMm: 177.8, bleedMm: 3, safeMarginMm: 5, targetDpi: 300 },
    orientation: "portrait",
    pageCount: 1,
  });
  const k2 = buildWeddingThumbnailCacheKey({
    templateId: "wed-royal-gold",
    dimensions: { widthMm: 127, heightMm: 177.8, bleedMm: 3, safeMarginMm: 5, targetDpi: 300 },
    orientation: "landscape",
    pageCount: 1,
  });
  assert.ok(k1.includes(WEDDING_THUMBNAIL_REVISION));
  assert.notEqual(k1, k2);

  // Export 5x7 portrait PDF and inspect actual PDF page box
  const tpl = WEDDING_CARD_TEMPLATES.find((t) => t.id === "wed-royal-gold");
  const doc = tpl.createDocument();
  const pdfBytes = await renderDocumentToPdf(doc, { pageScope: "all", includeBleed: false });
  const loaded = await PDFDocument.load(pdfBytes);
  const pageSize = loaded.getPage(0).getSize();
  const expected = getPageDimensionsPt(doc.dimensions, doc.orientation);
  assert.ok(Math.abs(pageSize.width - expected.widthPt) < 0.5);
  assert.ok(Math.abs(pageSize.height - expected.heightPt) < 0.5);

  // Multi-copy print sheet layout for 5x7 on A4 (fit 2 landscape or 1 portrait)
  const sheetLayout = calculatePrintSheetLayout(doc, {
    paperSize: "a4",
    orientation: "portrait",
    copies: 2,
    pageSelection: "front-only",
    duplexFlipEdge: "long-edge",
    marginsMm: { top: 5, right: 5, bottom: 5, left: 5 },
    spacingMm: { horizontal: 4, vertical: 4 },
    rotateCard: true,
    alignment: "center",
    cutGuides: {
      enabled: true,
      style: "corners",
      color: "#94a3b8",
      widthPt: 0.75,
      includeBorder: false,
      borderColor: "#cbd5e1",
    },
  });
  assert.ok(sheetLayout.sheets.length >= 1);
  assert.ok(sheetLayout.sheets[0].cards.length >= 1);
});
