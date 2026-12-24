import test from "node:test";
import assert from "node:assert/strict";
import {
  composeFamilyTreeDocument,
  createDefaultFamilyTreeDocumentSettings,
  createInitialManagedState,
  documentRequiresComplexScriptFallback,
  estimateRasterMemory,
  familyTreeReducer,
  generateFamilyTreePdfBytes,
  parseAndValidateProjectJson,
  serializeFamilyTreeProjectToJson,
  validateForFamilyTreeExport,
} from "../src/lib/family-tree-maker/index.ts";
import { createZipArchive } from "../src/lib/utils/zip.ts";

function buildEnglishFamily(count = 5) {
  let state = createInitialManagedState();
  state = familyTreeReducer(state, {
    type: "CREATE_INITIAL_MEMBER",
    payload: { fullName: "Rajesh Kumar", gender: "male", livingStatus: "living" },
  });
  const rootId = state.workspace.history.present.tree.rootMemberId;
  for (let i = 2; i <= count; i++) {
    state = familyTreeReducer(state, {
      type: "ADD_RELATED_MEMBER",
      payload: {
        anchorMemberId: rootId,
        action: i % 2 === 0 ? "son" : "daughter",
        member: { fullName: `Child ${i}`, livingStatus: "living" },
      },
    });
  }
  return state;
}

test("Phase 6: Vector PDF export, paper sizes, complex-script detection, DPI memory estimation, ZIP, and validation", async () => {
  const state = buildEnglishFamily(4);
  const { tree, settings } = state.workspace.history.present;

  // Single-page A4 Portrait Vector PDF
  const docA4 = composeFamilyTreeDocument(tree, settings);
  const val = validateForFamilyTreeExport(tree, settings, docA4);
  assert.equal(val.canExport, true);
  assert.equal(documentRequiresComplexScriptFallback(docA4), false);

  const pdfRes = await generateFamilyTreePdfBytes({
    document: docA4,
    settings,
    pageIndices: [0],
  });
  assert.equal(pdfRes.cancelled, false);
  assert.equal(pdfRes.mode, "vector");
  assert.ok(pdfRes.bytes && pdfRes.bytes.length > 500);
  // Check %PDF- header
  assert.equal(
    new TextDecoder().decode(pdfRes.bytes.slice(0, 5)),
    "%PDF-"
  );

  // A4 Landscape, A3, Legal, Custom paper dimensions
  for (const [paperSize, orientation] of [
    ["A4", "landscape"],
    ["A3", "portrait"],
    ["LEGAL", "portrait"],
    ["CUSTOM", "portrait"],
  ]) {
    const s = {
      ...settings,
      page: {
        ...settings.page,
        paperSize,
        orientation,
        customDimensionsMm: { widthMm: 250, heightMm: 350 },
      },
    };
    const d = composeFamilyTreeDocument(tree, s);
    const r = await generateFamilyTreePdfBytes({
      document: d,
      settings: s,
      pageIndices: [0],
    });
    assert.ok(r.bytes && r.bytes.length > 500);
  }

  // Complex script detection for Bengali / Hindi / mixed-language names
  const bnSettings = { ...settings, language: "bn" };
  const docBn = composeFamilyTreeDocument(tree, bnSettings);
  assert.equal(documentRequiresComplexScriptFallback(docBn), true);

  // Raster memory estimation at 150, 300, 600 DPI (A4 portrait at 300 DPI ~ 2480x3508)
  const est300 = estimateRasterMemory(
    docA4.pages[0].widthPt,
    docA4.pages[0].heightPt,
    300
  );
  assert.ok(Math.abs(est300.widthPx - 2480) <= 2);
  assert.ok(Math.abs(est300.heightPx - 3508) <= 2);
  assert.equal(est300.exceedsSafeLimit, false);

  const estHuge = estimateRasterMemory(2000, 2000, 600);
  assert.equal(estHuge.exceedsSafeLimit, true);

  // ZIP archive creation
  const zip = createZipArchive([
    { name: "Family-Genealogy-Page-01.png", data: new Uint8Array([1, 2, 3]) },
    { name: "Family-Genealogy-Page-02.png", data: new Uint8Array([4, 5, 6]) },
  ]);
  assert.ok(zip.size > 50);

  // Empty tree blocked by export validator
  const emptyState = createInitialManagedState();
  const emptyDoc = composeFamilyTreeDocument(
    emptyState.workspace.history.present.tree,
    createDefaultFamilyTreeDocumentSettings()
  );
  const emptyVal = validateForFamilyTreeExport(
    emptyState.workspace.history.present.tree,
    createDefaultFamilyTreeDocumentSettings(),
    emptyDoc
  );
  assert.equal(emptyVal.canExport, false);
});

test("Phase 6: Project JSON backup, re-import, invalid/unsupported rejection, and unsaved state tracking", () => {
  let state = buildEnglishFamily(3);
  assert.equal(state.workspace.ui.isDirty, true);

  const json = serializeFamilyTreeProjectToJson(
    state.workspace.history.present.tree,
    state.workspace.history.present.settings
  );

  // Verify no transient UI or undo/redo snapshots leaked into JSON
  const parsedRaw = JSON.parse(json);
  assert.equal("past" in parsedRaw, false);
  assert.equal("ui" in parsedRaw, false);

  // Mark saved resets dirty flag
  state = familyTreeReducer(state, { type: "MARK_PROJECT_SAVED" });
  assert.equal(state.workspace.ui.isDirty, false);

  // Valid re-import
  const imported = parseAndValidateProjectJson(json);
  assert.equal(imported.ok, true);
  assert.equal(imported.tree?.members.length, 3);

  // Load into fresh workspace
  const fresh = familyTreeReducer(createInitialManagedState(), {
    type: "LOAD_PROJECT",
    payload: { tree: imported.tree, settings: imported.settings },
  });
  assert.equal(fresh.workspace.history.present.tree.members.length, 3);
  assert.equal(fresh.workspace.ui.isDirty, false);

  // Reject malformed JSON, wrong appId, and unsupported version
  assert.equal(parseAndValidateProjectJson("{bad json").ok, false);
  assert.equal(
    parseAndValidateProjectJson(
      JSON.stringify({ appId: "wrong", schemaVersion: 1 })
    ).ok,
    false
  );
  assert.equal(
    parseAndValidateProjectJson(
      JSON.stringify({ ...parsedRaw, schemaVersion: 99 })
    ).ok,
    false
  );
});
