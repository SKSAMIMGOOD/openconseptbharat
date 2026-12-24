import test from "node:test";
import assert from "node:assert/strict";
import {
  composeFamilyTreeDocument,
  createDefaultFamilyTreeDocumentSettings,
  createInitialManagedState,
  familyTreeReducer,
  parseAndValidateProjectJson,
  countConnectorNodeObstructions,
  computeOptionalPlanningSlots,
} from "../src/lib/family-tree-maker/index.ts";

function assertValidNodes(layout) {
  const byPage = new Map();
  for (const n of layout.nodes) {
    assert.ok(Number.isFinite(n.x) && Number.isFinite(n.y));
    assert.ok(n.width > 0 && n.height > 0);
    assert.ok(n.fontSizePt >= 8);
    const list = byPage.get(n.pageNumber) ?? [];
    list.push(n);
    byPage.set(n.pageNumber, list);
  }
  for (const list of Array.from(byPage.values())) {
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i];
        const b = list[j];
        const ox = a.x < b.x + b.width - 0.5 && a.x + a.width > b.x + 0.5;
        const oy = a.y < b.y + b.height - 0.5 && a.y + a.height > b.y + 0.5;
        assert.equal(ox && oy, false, `Overlap: ${a.fullName} & ${b.fullName}`);
      }
    }
  }
}

function makeWideFamily(childrenCount, namePrefix = "Child") {
  let state = createInitialManagedState();
  state = familyTreeReducer(state, {
    type: "CREATE_INITIAL_MEMBER",
    payload: { fullName: "Root Ancestor", gender: "male", livingStatus: "living" },
  });
  const rootId = state.workspace.history.present.tree.rootMemberId;
  for (let i = 1; i <= childrenCount; i++) {
    state = familyTreeReducer(state, {
      type: "ADD_RELATED_MEMBER",
      payload: {
        anchorMemberId: rootId,
        action: i % 2 === 0 ? "daughter" : "son",
        member: { fullName: `${namePrefix} ${i}`, livingStatus: "living" },
      },
    });
  }
  return state;
}

function makeDeepFamily(depth) {
  let state = createInitialManagedState();
  state = familyTreeReducer(state, {
    type: "CREATE_INITIAL_MEMBER",
    payload: { fullName: "Gen 1", livingStatus: "living" },
  });
  let currentId = state.workspace.history.present.tree.rootMemberId;
  for (let i = 2; i <= depth; i++) {
    state = familyTreeReducer(state, {
      type: "ADD_RELATED_MEMBER",
      payload: {
        anchorMemberId: currentId,
        action: "son",
        member: { fullName: `Gen ${i}`, livingStatus: "living" },
      },
    });
    currentId =
      state.workspace.history.present.tree.members[
        state.workspace.history.present.tree.members.length - 1
      ].id;
  }
  return state;
}

test("Phase B (A–C): Original 5-child A4 portrait fixture, uneven grandchildren, and 10-member 3-gen family", () => {
  // Scenario A: 1 ancestor + 5 children on A4 Portrait
  const s5 = makeWideFamily(5, "Child");
  const doc5 = composeFamilyTreeDocument(
    s5.workspace.history.present.tree,
    s5.workspace.history.present.settings
  );
  assert.equal(doc5.layout.nodes.length, 6);
  assert.equal(doc5.layout.overflowsPage, false);
  assert.equal(doc5.pages.length, 1);
  assert.equal(doc5.layout.effectiveMeta?.effectivePaperSize, "A4");
  assert.equal(doc5.layout.effectiveMeta?.effectiveOrientation, "portrait");
  assert.ok(doc5.layout.contentBoundsPt.width <= 510.24);
  assertValidNodes(doc5.layout);
  assert.equal(countConnectorNodeObstructions(doc5.layout.edges, doc5.layout.nodes), 0);

  // Scenario A2: 1 ancestor + 5 long-named children -> Flexible Branches folds cleanly within A4 Portrait
  const s5Long = makeWideFamily(5, "Long Name Member");
  const doc5Long = composeFamilyTreeDocument(
    s5Long.workspace.history.present.tree,
    s5Long.workspace.history.present.settings
  );
  assert.equal(doc5Long.layout.nodes.length, 6);
  assert.equal(doc5Long.layout.overflowsPage, false);
  assert.equal(doc5Long.pages.length, 1);
  assertValidNodes(doc5Long.layout);

  // Scenario B & C: 1 ancestor + 5 children + 5+ grandchildren (11+ members across 3 generations)
  let sBC = s5;
  const children = sBC.workspace.history.present.tree.members.slice(1);
  for (let i = 0; i < 6; i++) {
    const parent = children[i % children.length];
    sBC = familyTreeReducer(sBC, {
      type: "ADD_RELATED_MEMBER",
      payload: {
        anchorMemberId: parent.id,
        action: "son",
        member: { fullName: `Grandchild ${i + 1}`, livingStatus: "living" },
      },
    });
  }
  const docBC = composeFamilyTreeDocument(
    sBC.workspace.history.present.tree,
    sBC.workspace.history.present.settings
  );
  assert.equal(docBC.layout.nodes.length, 12);
  assertValidNodes(docBC.layout);
  assert.equal(docBC.layout.overflowsPage, false);
});

test("Phase B (D–G, K–P): Wide vs Deep orientation, 30-100 scale, locks, multipage, legacy compatibility, and planning slots", () => {
  // Scenario D: 20-member wide family
  const sWide20 = makeWideFamily(19, "Sibling");
  const docWide20 = composeFamilyTreeDocument(
    sWide20.workspace.history.present.tree,
    sWide20.workspace.history.present.settings
  );
  assert.equal(docWide20.layout.nodes.length, 20);
  assertValidNodes(docWide20.layout);

  // Scenario E: 20-member deep family (narrow -> stays A4 Portrait!)
  const sDeep20 = makeDeepFamily(20);
  const docDeep20 = composeFamilyTreeDocument(
    sDeep20.workspace.history.present.tree,
    sDeep20.workspace.history.present.settings
  );
  assert.equal(docDeep20.layout.nodes.length, 20);
  assert.equal(docDeep20.layout.effectiveMeta?.effectiveOrientation, "portrait");
  assertValidNodes(docDeep20.layout);

  // Scenario F & G: 50 and 100 members performance & valid nodes
  for (const count of [40, 100]) {
    const start = performance.now();
    const sLarge = makeWideFamily(count - 1, "Member");
    const docLarge = composeFamilyTreeDocument(
      sLarge.workspace.history.present.tree,
      sLarge.workspace.history.present.settings
    );
    const ms = performance.now() - start;
    assert.equal(docLarge.layout.nodes.length, count);
    assertValidNodes(docLarge.layout);
    assert.ok(ms < 1500, `Scale ${count} took ${ms}ms`);
  }

  // Scenario K: Locked A4 portrait is never overridden to landscape or A3
  const lockedSettings = {
    ...sWide20.workspace.history.present.settings,
    planning: {
      ...sWide20.workspace.history.present.settings.planning,
      isPaperSizeLocked: true,
      isOrientationLocked: true,
    },
  };
  const docLocked = composeFamilyTreeDocument(
    sWide20.workspace.history.present.tree,
    lockedSettings
  );
  assert.equal(docLocked.layout.effectiveMeta?.effectivePaperSize, "A4");
  assert.equal(docLocked.layout.effectiveMeta?.effectiveOrientation, "portrait");

  // Scenario O: Legacy saved project preserves "traditional"
  const legacyJson = JSON.stringify({
    appId: "printreadydesigns.family-tree-maker",
    schemaVersion: 1,
    exportedAt: "2026-12-23T00:00:00.000Z",
    tree: {
      schemaVersion: 1,
      rootMemberId: "m1",
      members: [{ id: "m1", fullName: "Legacy", livingStatus: "living" }],
      relationships: [],
    },
    settings: {
      documentTitle: "Family Genealogy",
      language: "en",
      templateId: "standard-vertical",
      page: createDefaultFamilyTreeDocumentSettings().page,
      typography: createDefaultFamilyTreeDocumentSettings().typography,
      display: createDefaultFamilyTreeDocumentSettings().display,
      declaration: createDefaultFamilyTreeDocumentSettings().declaration,
    },
  });
  const parsed = parseAndValidateProjectJson(legacyJson);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.settings?.layoutMode, "traditional");

  // Scenario P & Planning slots: Non-data placeholders do not enter FamilyTreeData
  const slots = computeOptionalPlanningSlots({
    settings: {
      ...createDefaultFamilyTreeDocumentSettings(),
      planning: {
        estimatedMembers: 10,
        expectedGenerations: 3,
        preferredPaperSize: "auto",
        preferredOrientation: "auto",
        autoOptimizeLayout: true,
        isPaperSizeLocked: false,
        isOrientationLocked: false,
        skipped: false,
      },
    },
    actualMemberCount: 6,
    startX: 40,
    startY: 200,
    availableWidth: 500,
  });
  assert.equal(slots.length, 4);
});
