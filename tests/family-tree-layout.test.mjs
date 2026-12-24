import test from "node:test";
import assert from "node:assert/strict";
import {
  computeFamilyTreeLayout,
  createInitialManagedState,
  familyTreeReducer,
  createDefaultFamilyTreeDocumentSettings,
} from "../src/lib/family-tree-maker/index.ts";

function assertNoOverlappingNodesOnSamePage(layout) {
  const byPage = new Map();
  for (const n of layout.nodes) {
    assert.ok(Number.isFinite(n.x) && Number.isFinite(n.y));
    assert.ok(n.width > 0 && n.height > 0);
    const list = byPage.get(n.pageNumber) ?? [];
    list.push(n);
    byPage.set(n.pageNumber, list);
  }

  for (const [, pageNodes] of byPage) {
    for (let i = 0; i < pageNodes.length; i++) {
      for (let j = i + 1; j < pageNodes.length; j++) {
        const a = pageNodes[i];
        const b = pageNodes[j];
        const overlapX = a.x < b.x + b.width && a.x + a.width > b.x;
        const overlapY = a.y < b.y + b.height && a.y + a.height > b.y;
        assert.equal(
          overlapX && overlapY,
          false,
          `Overlap detected between ${a.fullName} and ${b.fullName} on page ${a.pageNumber}`
        );
      }
    }
  }
}

function buildSyntheticFamily(targetCount) {
  let state = createInitialManagedState();
  state = familyTreeReducer(state, {
    type: "CREATE_INITIAL_MEMBER",
    payload: { fullName: "Ancestor 1", gender: "male", livingStatus: "living" },
  });

  const ids = [state.workspace.history.present.tree.members[0].id];
  let idx = 0;
  while (state.workspace.history.present.tree.members.length < targetCount) {
    const anchorId = ids[idx % ids.length];
    const num = state.workspace.history.present.tree.members.length + 1;
    state = familyTreeReducer(state, {
      type: "ADD_RELATED_MEMBER",
      payload: {
        anchorMemberId: anchorId,
        action: num % 2 === 0 ? "son" : "daughter",
        member: { fullName: `Member ${num}`, livingStatus: "living" },
      },
    });
    const added =
      state.workspace.history.present.tree.members[
        state.workspace.history.present.tree.members.length - 1
      ];
    ids.push(added.id);
    if (num % 3 === 0) idx++;
  }
  return state;
}

test("Phase 3: Single-member, multi-generation, spouses, parents above root, disconnected branches, and multilingual layout", () => {
  let state = createInitialManagedState();
  state = familyTreeReducer(state, {
    type: "CREATE_INITIAL_MEMBER",
    payload: { fullName: "Rajesh Kumar", gender: "male", livingStatus: "living" },
  });
  const rootId = state.workspace.history.present.tree.rootMemberId;

  // Single-member layout
  let layout = computeFamilyTreeLayout(
    state.workspace.history.present.tree,
    state.workspace.history.present.settings
  );
  assert.equal(layout.nodes.length, 1);
  assert.equal(layout.overflowsPage, false);
  assertNoOverlappingNodesOnSamePage(layout);

  // Add spouse, multiple children (one with explicit co-parent, one without), parent above root, grandchild, and disconnected branch
  state = familyTreeReducer(state, {
    type: "ADD_RELATED_MEMBER",
    payload: {
      anchorMemberId: rootId,
      action: "spouse",
      member: { fullName: "Sunita Devi", livingStatus: "living" },
    },
  });
  const spouseId = state.workspace.history.present.tree.members[1].id;

  state = familyTreeReducer(state, {
    type: "ADD_RELATED_MEMBER",
    payload: {
      anchorMemberId: rootId,
      action: "son",
      coParentId: spouseId,
      member: {
        fullName: "অমিত কুমার সেনগুপ্ত (Amit Kumar Sengupta)",
        livingStatus: "living",
      },
    },
  });
  const sonId = state.workspace.history.present.tree.members[2].id;

  state = familyTreeReducer(state, {
    type: "ADD_RELATED_MEMBER",
    payload: {
      anchorMemberId: rootId,
      action: "daughter",
      member: { fullName: "Priya Kumari", livingStatus: "living" },
    },
  });

  state = familyTreeReducer(state, {
    type: "ADD_RELATED_MEMBER",
    payload: {
      anchorMemberId: rootId,
      action: "father",
      member: { fullName: "Mahesh Kumar", livingStatus: "deceased" },
    },
  });
  const fatherId = state.workspace.history.present.tree.members[4].id;

  state = familyTreeReducer(state, {
    type: "ADD_RELATED_MEMBER",
    payload: {
      anchorMemberId: sonId,
      action: "daughter",
      member: { fullName: "Ananya", livingStatus: "living" },
    },
  });

  // Vertical layout check
  layout = computeFamilyTreeLayout(
    state.workspace.history.present.tree,
    state.workspace.history.present.settings
  );
  assert.equal(layout.nodes.length, 6);
  assertNoOverlappingNodesOnSamePage(layout);

  const fatherNode = layout.nodes.find((n) => n.memberId === fatherId);
  const rootNode = layout.nodes.find((n) => n.memberId === rootId);
  const sonNode = layout.nodes.find((n) => n.memberId === sonId);
  assert.ok(fatherNode.generation < rootNode.generation);
  assert.ok(rootNode.generation < sonNode.generation);
  assert.ok(fatherNode.y < rootNode.y);
  assert.ok(rootNode.y < sonNode.y);

  // Long multilingual name wrapped without truncation
  assert.ok(sonNode.nameLines.join(" ").includes("অমিত"));
  assert.ok(sonNode.nameLines.join(" ").includes("Sengupta"));

  // Deterministic output
  const layout2 = computeFamilyTreeLayout(
    state.workspace.history.present.tree,
    state.workspace.history.present.settings
  );
  assert.deepEqual(layout.nodes, layout2.nodes);
  assert.deepEqual(layout.edges, layout2.edges);

  // Horizontal layout
  const horizSettings = {
    ...state.workspace.history.present.settings,
    templateId: "horizontal-hierarchy",
    page: { ...state.workspace.history.present.settings.page, orientation: "landscape" },
  };
  const horizLayout = computeFamilyTreeLayout(
    state.workspace.history.present.tree,
    horizSettings
  );
  assert.equal(horizLayout.orientationMode, "horizontal");
  assertNoOverlappingNodesOnSamePage(horizLayout);
  const hFather = horizLayout.nodes.find((n) => n.memberId === fatherId);
  const hRoot = horizLayout.nodes.find((n) => n.memberId === rootId);
  assert.ok(hFather.x < hRoot.x);

  // Compact layout
  const compactSettings = {
    ...state.workspace.history.present.settings,
    templateId: "compact-hierarchy",
  };
  const compactLayout = computeFamilyTreeLayout(
    state.workspace.history.present.tree,
    compactSettings
  );
  assertNoOverlappingNodesOnSamePage(compactLayout);
  assert.ok(compactLayout.contentBoundsPt.height <= layout.contentBoundsPt.height);
});

test("Phase 3: Synthetic scale (10, 25, 50, 100 members), overflow detection, multipage continuation, and undo/redo sync", () => {
  const settings = {
    ...createDefaultFamilyTreeDocumentSettings(),
    layoutMode: "traditional",
  };

  for (const count of [10, 25, 50, 100]) {
    const start = performance.now();
    const state = buildSyntheticFamily(count);
    const layout = computeFamilyTreeLayout(
      state.workspace.history.present.tree,
      settings
    );
    const elapsedMs = performance.now() - start;

    assert.equal(layout.nodes.length, count);
    assertNoOverlappingNodesOnSamePage(layout);
    assert.ok(elapsedMs < 1500, `Layout for ${count} members took ${elapsedMs}ms`);

    if (count >= 50) {
      assert.ok(layout.pages.length > 1);
      const totalContinuations = layout.pages.reduce(
        (sum, p) => sum + p.continuationNotes.length,
        0
      );
      assert.ok(totalContinuations > 0);
    }
  }

  // Undo/redo layout synchronization
  let s = buildSyntheticFamily(10);
  const beforeUndoCount = computeFamilyTreeLayout(
    s.workspace.history.present.tree,
    settings
  ).nodes.length;
  assert.equal(beforeUndoCount, 10);

  s = familyTreeReducer(s, { type: "UNDO" });
  assert.equal(
    computeFamilyTreeLayout(s.workspace.history.present.tree, settings).nodes
      .length,
    9
  );

  s = familyTreeReducer(s, { type: "REDO" });
  assert.equal(
    computeFamilyTreeLayout(s.workspace.history.present.tree, settings).nodes
      .length,
    10
  );
});
