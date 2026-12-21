/**
 * Targeted Verification Tests for Phase 11:
 * Design Studio ID Card Printing Correction & Manual Multi-ID Print Collection
 */

import test from "node:test";
import assert from "node:assert/strict";

import {
  getTemplatesByCategory,
  instantiateTemplate,
} from "../src/lib/design-studio/template-registry.ts";
import { InMemoryAssetManager } from "../src/lib/design-studio/asset-manager.ts";
import {
  addDocumentToCollection,
  createEmptyManualPrintCollection,
  findDuplicateCollectionItem,
  pruneUnreferencedAssets,
  removeCollectionItem,
  setCollectionItemCopies,
  updateCollectionItem,
} from "../src/lib/design-studio/print-sheet/manual-print-collection.ts";
import {
  calculateManualCollectionLayout,
  createDefaultManualCollectionPrintConfig,
} from "../src/lib/design-studio/print-sheet/manual-collection-layout.ts";
import {
  buildManualRenderCacheKey,
  planManualCollectionPngZipEntries,
} from "../src/lib/design-studio/print-sheet/manual-collection-renderer.ts";
import { calculatePrintSheetLayout } from "../src/lib/design-studio/print-sheet/sheet-calculation.ts";

function newFromTemplate(category, index = 0) {
  const templates = getTemplatesByCategory(category);
  const tpl = templates[index] || templates[0];
  assert.ok(tpl, `Template for ${category} at index ${index} should exist`);
  return instantiateTemplate(tpl);
}

function setFirstTextValue(doc, newText) {
  const next = structuredClone(doc);
  const textEl = next.pages[0].elements.find((e) => e.type === "text");
  if (textEl) {
    textEl.text = newText;
  }
  return next;
}

test("Case A & B: Default single ID card (1 copy, double-sided = 1 physical card) and multiple copies", () => {
  const doc = newFromTemplate("id-card", 0);
  let state = createEmptyManualPrintCollection();
  const { nextState } = addDocumentToCollection(state, doc);
  state = nextState;

  assert.equal(state.items.length, 1);
  assert.equal(state.items[0].copies, 1);

  const config = createDefaultManualCollectionPrintConfig(state.items);
  const layoutA = calculateManualCollectionLayout(state.items, config);
  assert.equal(layoutA.errors.length, 0);
  assert.equal(layoutA.totalPhysicalCards, 1);
  assert.equal(layoutA.totalPhysicalSheets, 1);
  // Double-sided = 2 printable pages (front + back), 1 placement on each
  assert.equal(layoutA.sheets.length, 2);
  assert.equal(layoutA.sheets[0].placements.length, 1);
  assert.equal(layoutA.sheets[1].placements.length, 1);

  // Case B: Increase to 3 copies
  state = setCollectionItemCopies(state, state.items[0].id, 3);
  const layoutB = calculateManualCollectionLayout(state.items, config);
  assert.equal(layoutB.totalPhysicalCards, 3);
  assert.equal(layoutB.sheets[0].placements.length, 3);
  assert.equal(layoutB.sheets[1].placements.length, 3);
});

test("Case C, D, E, F: Multiple manually added cards, mixed quantities, snapshot isolation & different templates", () => {
  const docA = setFirstTextValue(newFromTemplate("id-card", 0), "Person A");
  let state = createEmptyManualPrintCollection();
  const addA = addDocumentToCollection(state, docA, { displayName: "Person A" });
  state = addA.nextState;

  // Case E: Mutate active editor to Person B
  const docB = setFirstTextValue(docA, "Person B");
  const addB = addDocumentToCollection(state, docB, { displayName: "Person B" });
  state = addB.nextState;

  // Case F: Different template (Student Campus ID)
  const docC = setFirstTextValue(newFromTemplate("id-card", 1), "Person C");
  const addC = addDocumentToCollection(state, docC, { displayName: "Person C" });
  state = addC.nextState;

  // Snapshot isolation check: Person A must remain "Person A"
  const textA = state.items[0].document.pages[0].elements.find((e) => e.type === "text")?.text;
  const textB = state.items[1].document.pages[0].elements.find((e) => e.type === "text")?.text;
  const textC = state.items[2].document.pages[0].elements.find((e) => e.type === "text")?.text;
  assert.equal(textA, "Person A");
  assert.equal(textB, "Person B");
  assert.equal(textC, "Person C");

  // Duplicate detection ignores volatile doc IDs
  const dup = findDuplicateCollectionItem(state, docA);
  assert.equal(dup?.id, addA.addedItem.id);

  // Case D: Mixed quantities: Person A=1, Person B=2, Person C=3 => 3 unique, 6 physical
  state = setCollectionItemCopies(state, addB.addedItem.id, 2);
  state = setCollectionItemCopies(state, addC.addedItem.id, 3);

  const config = createDefaultManualCollectionPrintConfig(state.items);
  const layout = calculateManualCollectionLayout(state.items, config);

  assert.equal(layout.errors.length, 0);
  assert.equal(layout.uniqueItemCount, 3);
  assert.equal(layout.totalPhysicalCards, 6);
  assert.deepEqual(layout.sheets[0].placements.map((p) => p.itemId), [
    addA.addedItem.id,
    addB.addedItem.id,
    addB.addedItem.id,
    addC.addedItem.id,
    addC.addedItem.id,
    addC.addedItem.id,
  ]);
});

test("Case G & H: Editing one saved card & removing one card preserves others", () => {
  const doc1 = setFirstTextValue(newFromTemplate("id-card", 0), "Alice");
  const doc2 = setFirstTextValue(newFromTemplate("id-card", 0), "Bob");

  let state = createEmptyManualPrintCollection();
  const a1 = addDocumentToCollection(state, doc1, { displayName: "Alice" });
  state = a1.nextState;
  const a2 = addDocumentToCollection(state, doc2, { displayName: "Bob" });
  state = a2.nextState;

  // Edit Alice -> Alice Updated
  const updatedDoc1 = setFirstTextValue(doc1, "Alice Updated");
  state = updateCollectionItem(state, a1.addedItem.id, updatedDoc1);

  assert.equal(state.items[0].revision, 2);
  assert.equal(
    state.items[0].document.pages[0].elements.find((e) => e.type === "text")?.text,
    "Alice Updated"
  );
  assert.equal(
    state.items[1].document.pages[0].elements.find((e) => e.type === "text")?.text,
    "Bob"
  );

  // Render cache key differs by revision & item ID
  const k1 = buildManualRenderCacheKey({
    itemId: state.items[0].id,
    designPageId: state.items[0].frontPageId,
    revision: state.items[0].revision,
    updatedAt: state.items[0].updatedAt,
    dpi: 300,
  });
  const k2 = buildManualRenderCacheKey({
    itemId: state.items[1].id,
    designPageId: state.items[1].frontPageId,
    revision: state.items[1].revision,
    updatedAt: state.items[1].updatedAt,
    dpi: 300,
  });
  assert.notEqual(k1, k2);

  // Remove Alice
  state = removeCollectionItem(state, a1.addedItem.id);
  assert.equal(state.items.length, 1);
  assert.equal(state.items[0].id, a2.addedItem.id);
  assert.equal(state.items[0].order, 0);
});

test("Case I & J: Automatic pagination without filling empty slots + Duplex reflection alignment", () => {
  let state = createEmptyManualPrintCollection();
  const ids = [];
  for (let i = 0; i < 12; i++) {
    const doc = setFirstTextValue(newFromTemplate("id-card", 0), `User ${i + 1}`);
    const added = addDocumentToCollection(state, doc, { displayName: `User ${i + 1}` });
    state = added.nextState;
    ids.push(added.addedItem.id);
  }

  const config = createDefaultManualCollectionPrintConfig(state.items);
  // A4 portrait with CR80 85.6x53.98mm, 10mm margins, 3mm gap => 2 cols x 4 rows = 8 per sheet
  const layout = calculateManualCollectionLayout(state.items, config);
  assert.equal(layout.capacityPerSheet, 8);
  assert.equal(layout.totalPhysicalCards, 12);
  assert.equal(layout.totalPhysicalSheets, 2);
  // Duplex => 4 printable pages (S1 Front, S1 Back, S2 Front, S2 Back)
  assert.equal(layout.sheets.length, 4);
  assert.equal(layout.sheets[0].placements.length, 8);
  assert.equal(layout.sheets[2].placements.length, 4);
  // Unused 4 slots on Sheet 2 are NOT filled with duplicate cards
  assert.equal(layout.sheets[2].emptySlots.length, 4);

  // Duplex correspondence check: every back placement matches front item & reflected X
  const s2Front = layout.sheets[2].placements;
  const s2Back = layout.sheets[3].placements;
  assert.equal(s2Back.length, s2Front.length);
  for (let i = 0; i < s2Front.length; i++) {
    assert.equal(s2Back[i].itemId, s2Front[i].itemId);
    assert.equal(
      Number((s2Front[i].xMm + s2Back[i].xMm + s2Front[i].widthMm).toFixed(3)),
      layout.paperWidthMm
    );
  }
});

test("Case K: Asset lifetime preservation across template switches and item removal", () => {
  const manager = new InMemoryAssetManager();
  manager.registerAsset({
    id: "asset-person-a",
    name: "a.png",
    type: "image",
    mimeType: "image/png",
    url: "blob:http://localhost/person-a",
    width: 300,
    height: 300,
    sizeBytes: 1024,
  });
  manager.registerAsset({
    id: "asset-person-b",
    name: "b.png",
    type: "image",
    mimeType: "image/png",
    url: "blob:http://localhost/person-b",
    width: 300,
    height: 300,
    sizeBytes: 1024,
  });

  const docA = newFromTemplate("id-card", 0);
  docA.assets["asset-person-a"] = manager.getAsset("asset-person-a");

  let state = createEmptyManualPrintCollection();
  state = addDocumentToCollection(state, docA, { assetManager: manager }).nextState;

  // Active editor switches to docB with asset-person-b
  const docB = newFromTemplate("id-card", 1);
  docB.assets["asset-person-b"] = manager.getAsset("asset-person-b");

  // Pruning must keep BOTH asset-person-a (in collection) and asset-person-b (activeDoc)
  const released1 = pruneUnreferencedAssets(manager, docB, state.items);
  assert.equal(released1.length, 0);
  assert.ok(manager.getAsset("asset-person-a"));
  assert.ok(manager.getAsset("asset-person-b"));

  // Remove docA from collection -> asset-person-a is now unreferenced and released
  state = removeCollectionItem(state, state.items[0].id);
  const released2 = pruneUnreferencedAssets(manager, docB, state.items);
  assert.deepEqual(released2, ["asset-person-a"]);
  assert.equal(manager.getAsset("asset-person-a"), undefined);
  assert.ok(manager.getAsset("asset-person-b"));
});

test("Legacy single-document calculatePrintSheetLayout remains backward compatible", () => {
  const doc = newFromTemplate("visiting-card", 0);
  const layout = calculatePrintSheetLayout(doc, {
    paperSize: "a4",
    orientation: "portrait",
    copies: 10,
    pageSelection: "both-duplex",
    duplexFlipEdge: "long-edge",
    marginsMm: { top: 10, bottom: 10, left: 10, right: 10 },
    spacingMm: { horizontal: 3, vertical: 3 },
    rotateCard: false,
    alignment: "center",
    cutGuides: {
      enabled: true,
      style: "corners",
      color: "#94a3b8",
      widthPt: 0.75,
      includeBorder: false,
      borderColor: "#cbd5e1",
    },
    dpi: 300,
  });
  assert.equal(layout.totalCopiesRequested, 10);
  assert.equal(layout.totalCopiesPlaced, 10);
  assert.ok(layout.sheets.length >= 2);
});

test("Manual Print Collection PNG ZIP planning ignores copy counts, handles mixed sides/names, and preserves original orientation", () => {
  const docDouble = newFromTemplate("id-card", 0); // double-sided
  const docSingle = structuredClone(newFromTemplate("id-card", 1));
  docSingle.pages = [docSingle.pages[0]]; // front-only
  docSingle.orientation = "portrait";

  let state = createEmptyManualPrintCollection();
  const a1 = addDocumentToCollection(state, docDouble, {
    displayName: "Person A",
    copies: 3,
  });
  state = a1.nextState;

  const a2 = addDocumentToCollection(state, docSingle, {
    displayName: "Person B",
    copies: 2,
  });
  state = a2.nextState;

  // Duplicate name + Unicode + invalid filename chars
  const a3 = addDocumentToCollection(state, docSingle, {
    displayName: "Person A / <test>",
    copies: 1,
  });
  state = a3.nextState;

  // Both sides: Person A (Front+Back = 2) + Person B (Front = 1) + Person A / <test> (Front = 1) => 4 files total
  const entriesBoth = planManualCollectionPngZipEntries(state.items, "both-duplex");
  assert.deepEqual(
    entriesBoth.map((e) => e.zipPath),
    [
      "001_Person_A/Front.png",
      "001_Person_A/Back.png",
      "002_Person_B/Front.png",
      "003_Person_A_test/Front.png",
    ]
  );

  // Original orientation preserved on each item
  assert.equal(entriesBoth[0].item.orientation, docDouble.orientation);
  assert.equal(entriesBoth[2].item.orientation, "portrait");

  // Front-only: 3 files
  const entriesFront = planManualCollectionPngZipEntries(state.items, "front-only");
  assert.equal(entriesFront.length, 3);

  // Back-only: only Person A has Back => 1 file (does not fabricate missing backs)
  const entriesBack = planManualCollectionPngZipEntries(state.items, "back-only");
  assert.deepEqual(entriesBack.map((e) => e.zipPath), ["001_Person_A/Back.png"]);
});
