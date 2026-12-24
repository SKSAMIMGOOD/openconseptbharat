import test from "node:test";
import assert from "node:assert/strict";

import {
  composeFamilyTreeDocument,
  computeOptionalPlanningSlots,
  computePlanningRecommendation,
  createDefaultFamilyTreeDocumentSettings,
  createInitialManagedState,
  estimateRasterMemory,
  familyTreeReducer,
  generateFamilyTreePdfBytes,
  parseAndValidateProjectJson,
  serializeFamilyTreeProjectToJson,
} from "../src/lib/family-tree-maker/index.ts";

function makePlannedTree(estimatedMembers, options = {}) {
  let state = createInitialManagedState();
  state = familyTreeReducer(state, {
    type: "CREATE_INITIAL_MEMBER",
    payload: { fullName: "Root Ancestor", livingStatus: "living" },
  });
  state = familyTreeReducer(state, {
    type: "UPDATE_DOCUMENT_SETTINGS",
    payload: {
      templateId: options.templateId ?? "standard-vertical",
      planning: {
        ...state.workspace.history.present.settings.planning,
        estimatedMembers,
        customEstimatedMembers: options.customEstimatedMembers,
        expectedGenerations: options.expectedGenerations ?? "unsure",
        preferredPaperSize: options.preferredPaperSize ?? "auto",
        preferredOrientation: options.preferredOrientation ?? "auto",
        autoOptimizeLayout: options.autoOptimizeLayout ?? true,
        isPaperSizeLocked: options.isPaperSizeLocked ?? false,
        isOrientationLocked: options.isOrientationLocked ?? false,
        skipped: false,
      },
    },
  });
  return state;
}

test("Bug 1: 10+ estimated or actual members automatically apply landscape orientation when unlocked", async () => {
  // < 10 -> portrait
  for (const est of [5, 9, "unsure"]) {
    const s = makePlannedTree(est);
    const { tree, settings } = s.workspace.history.present;
    const rec = computePlanningRecommendation(settings, tree.members.length);
    assert.equal(rec.recommendedOrientation, "portrait", `Expected portrait for ${est}`);
    const doc = composeFamilyTreeDocument(tree, settings);
    assert.equal(doc.layout.effectiveMeta?.effectiveOrientation, "portrait");
  }

  // >= 10 -> landscape (10, 15, 20, 30, custom: 12)
  for (const [est, customVal] of [
    [10, undefined],
    [15, undefined],
    [20, undefined],
    [30, undefined],
    ["custom", 12],
  ]) {
    const s = makePlannedTree(est, { customEstimatedMembers: customVal });
    const { tree, settings } = s.workspace.history.present;
    const rec = computePlanningRecommendation(settings, tree.members.length);
    assert.equal(rec.recommendedOrientation, "landscape", `Expected landscape for ${est}`);
    const doc = composeFamilyTreeDocument(tree, settings);
    assert.equal(doc.layout.effectiveMeta?.effectiveOrientation, "landscape");
    assert.ok(doc.pages[0].widthPt > doc.pages[0].heightPt);
  }

  // Verify 15 planned members produces A4 landscape PDF & 300 DPI PNG dimensions (3508 x 2480)
  const s15 = makePlannedTree(15);
  const doc15 = composeFamilyTreeDocument(
    s15.workspace.history.present.tree,
    s15.workspace.history.present.settings
  );
  const mem = estimateRasterMemory(doc15.pages[0].widthPt, doc15.pages[0].heightPt, 300);
  assert.equal(mem.widthPx, 3508);
  assert.equal(mem.heightPx, 2480);
  const pdf = await generateFamilyTreePdfBytes({
    document: doc15,
    settings: s15.workspace.history.present.settings,
    pageIndices: [0],
  });
  assert.ok(pdf.bytes && pdf.bytes.length > 500);

  // Actual member count exceeding initial estimate of 5 -> triggers landscape at 10
  let sActual = makePlannedTree(5);
  const rootId = sActual.workspace.history.present.tree.rootMemberId;
  for (let i = 2; i <= 10; i++) {
    sActual = familyTreeReducer(sActual, {
      type: "ADD_RELATED_MEMBER",
      payload: {
        anchorMemberId: rootId,
        action: "son",
        member: { fullName: `Child ${i}`, livingStatus: "living" },
      },
    });
  }
  const recActual = computePlanningRecommendation(
    sActual.workspace.history.present.settings,
    sActual.workspace.history.present.tree.members.length
  );
  assert.equal(recActual.recommendedOrientation, "landscape");

  // Manual protection: explicit portrait, locked portrait, autoOptimizeLayout=false
  for (const opts of [
    { preferredOrientation: "portrait" },
    { isOrientationLocked: true },
    { autoOptimizeLayout: false },
  ]) {
    const sLocked = makePlannedTree(15, opts);
    const recLocked = computePlanningRecommendation(
      sLocked.workspace.history.present.settings,
      1
    );
    assert.equal(recLocked.recommendedOrientation, "portrait");
    const docLocked = composeFamilyTreeDocument(
      sLocked.workspace.history.present.tree,
      sLocked.workspace.history.present.settings
    );
    assert.equal(docLocked.layout.effectiveMeta?.effectiveOrientation, "portrait");
  }
});

test("Bug 2: Section-aware planning slots never overlap memberTable and support slot overrides & conversion", () => {
  for (const est of [15, 25]) {
    let s = makePlannedTree(est, { templateId: "chart-with-member-table" });
    const { tree, settings } = s.workspace.history.present;

    // Planning preview reserves chart space before placing memberTable
    const planningDoc = composeFamilyTreeDocument(tree, settings, {
      includePlanningSpace: true,
    });
    const p1 = planningDoc.pages[0];
    const chartMaxY = p1.chartNodes.reduce(
      (m, n) => Math.max(m, n.y + n.height),
      planningDoc.layout.availableAreaPt.y
    );
    const maxBottomY = p1.memberTable
      ? p1.memberTable.y - 8
      : p1.heightPt - 30;

    const slots = computeOptionalPlanningSlots({
      settings,
      actualMemberCount: tree.members.length,
      startX: planningDoc.layout.availableAreaPt.x,
      startY: chartMaxY + 14,
      availableWidth: planningDoc.layout.availableAreaPt.width,
      maxBottomY,
      pageNumber: 1,
      blockedRects: p1.chartNodes.map((n) => ({
        x: n.x,
        y: n.y,
        width: n.width,
        height: n.height,
      })),
    });

    assert.ok(slots.length > 0);
    for (const slot of slots) {
      if (p1.memberTable) {
        assert.ok(
          slot.y + slot.height <= p1.memberTable.y,
          `Slot ${slot.slotId} overlapped memberTable`
        );
      }
      for (const n of p1.chartNodes) {
        const ox = slot.x < n.x + n.width && slot.x + slot.width > n.x;
        const oy = slot.y < n.y + n.height && slot.y + slot.height > n.y;
        assert.equal(ox && oy, false, `Slot ${slot.slotId} overlapped node`);
      }
    }

    // Printable document excludes planning slots and extra planning whitespace
    const printableDoc = composeFamilyTreeDocument(tree, settings, {
      includePlanningSpace: false,
    });
    assert.ok(printableDoc.pages.length >= 1);
  }

  // Slot override persistence + project JSON round-trip
  let sSlot = makePlannedTree(15, { templateId: "standard-vertical" });
  sSlot = familyTreeReducer(sSlot, {
    type: "UPDATE_DOCUMENT_SETTINGS",
    payload: {
      planning: {
        ...sSlot.workspace.history.present.settings.planning,
        slotOverrides: {
          "slot-2": { xPt: 220, yPt: 240, pageNumber: 1 },
        },
      },
    },
  });
  const json = serializeFamilyTreeProjectToJson(
    sSlot.workspace.history.present.tree,
    sSlot.workspace.history.present.settings
  );
  const restored = parseAndValidateProjectJson(json);
  assert.equal(restored.ok, true);
  assert.deepEqual(restored.settings.planning?.slotOverrides?.["slot-2"], {
    xPt: 220,
    yPt: 240,
    pageNumber: 1,
  });
});
