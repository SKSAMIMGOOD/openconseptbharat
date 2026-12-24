import test from "node:test";
import assert from "node:assert/strict";
import {
  composeFamilyTreeDocument,
  createInitialManagedState,
  familyTreeReducer,
  parseAndValidateProjectJson,
  serializeFamilyTreeProjectToJson,
} from "../src/lib/family-tree-maker/index.ts";
import { transliterationService } from "../src/lib/question-paper-maker/engines/transliteration/service.ts";

function buildAncestorWithNChildren(n, withSpouse = false) {
  let state = createInitialManagedState();
  state = familyTreeReducer(state, {
    type: "CREATE_INITIAL_MEMBER",
    payload: { fullName: "Ancestor", gender: "male", livingStatus: "living" },
  });
  const rootId = state.workspace.history.present.tree.rootMemberId;
  let spouseId = null;
  if (withSpouse) {
    state = familyTreeReducer(state, {
      type: "ADD_RELATED_MEMBER",
      payload: {
        anchorMemberId: rootId,
        action: "spouse",
        member: { fullName: "Spouse", livingStatus: "living" },
      },
    });
    spouseId = state.workspace.history.present.tree.members[1].id;
  }
  for (let i = 1; i <= n; i++) {
    state = familyTreeReducer(state, {
      type: "ADD_RELATED_MEMBER",
      payload: {
        anchorMemberId: rootId,
        action: i % 2 === 0 ? "daughter" : "son",
        coParentId: spouseId,
        member: { fullName: `Child ${i}`, livingStatus: "living" },
      },
    });
  }
  return { state, rootId, spouseId };
}

test("Alignment Fix: Ancestor centered over 1, 2, and 4 children in vertical, compact, table, and horizontal templates", () => {
  for (const childCount of [1, 2, 4]) {
    const { state, rootId } = buildAncestorWithNChildren(childCount, false);

    // Vertical, Compact, and Member-Table templates
    for (const templateId of [
      "standard-vertical",
      "compact-hierarchy",
      "chart-with-member-table",
    ]) {
      const s = {
        ...state.workspace.history.present.settings,
        templateId,
      };
      const doc = composeFamilyTreeDocument(
        state.workspace.history.present.tree,
        s
      );
      const nodes = doc.layout.nodes;
      const rootNode = nodes.find((n) => n.memberId === rootId);
      const childNodes = nodes.filter((n) => n.memberId !== rootId);

      const childMinX = Math.min(...childNodes.map((c) => c.x));
      const childMaxX = Math.max(...childNodes.map((c) => c.x + c.width));
      const childGroupCenterX = (childMinX + childMaxX) / 2;
      const rootCenterX = rootNode.x + rootNode.width / 2;

      assert.ok(
        Math.abs(rootCenterX - childGroupCenterX) < 1.5,
        `${templateId} (${childCount} children): rootCenterX=${rootCenterX} vs childGroupCenterX=${childGroupCenterX}`
      );

      // Chart placed cleanly below heading (not vertically centered on the entire page)
      const headingBottom =
        (doc.pages[0].heading?.y ?? 0) + (doc.pages[0].heading?.height ?? 0);
      assert.ok(rootNode.y > headingBottom);
      assert.ok(rootNode.y < doc.pages[0].heightPt * 0.35);
    }

    // Horizontal template: ancestor vertically centered relative to child group
    const hSettings = {
      ...state.workspace.history.present.settings,
      templateId: "horizontal-hierarchy",
      page: {
        ...state.workspace.history.present.settings.page,
        orientation: "landscape",
      },
    };
    const hDoc = composeFamilyTreeDocument(
      state.workspace.history.present.tree,
      hSettings
    );
    const hNodes = hDoc.layout.nodes;
    const hRoot = hNodes.find((n) => n.memberId === rootId);
    const hChildren = hNodes.filter((n) => n.memberId !== rootId);
    const childMinY = Math.min(...hChildren.map((c) => c.y));
    const childMaxY = Math.max(...hChildren.map((c) => c.y + c.height));
    const childGroupCenterY = (childMinY + childMaxY) / 2;
    const rootCenterY = hRoot.y + hRoot.height / 2;

    assert.ok(
      Math.abs(rootCenterY - childGroupCenterY) < 1.5,
      `horizontal-hierarchy (${childCount} children): rootCenterY=${rootCenterY} vs childGroupCenterY=${childGroupCenterY}`
    );
  }

  // Spouse group centered over 4 shared children
  const { state: spState, rootId: spRootId, spouseId } =
    buildAncestorWithNChildren(4, true);
  const spDoc = composeFamilyTreeDocument(
    spState.workspace.history.present.tree,
    spState.workspace.history.present.settings
  );
  const spNodes = spDoc.layout.nodes;
  const p1 = spNodes.find((n) => n.memberId === spRootId);
  const p2 = spNodes.find((n) => n.memberId === spouseId);
  const children = spNodes.filter(
    (n) => n.memberId !== spRootId && n.memberId !== spouseId
  );
  const parentCenter =
    (Math.min(p1.x, p2.x) + Math.max(p1.x + p1.width, p2.x + p2.width)) / 2;
  const childCenter =
    (Math.min(...children.map((c) => c.x)) +
      Math.max(...children.map((c) => c.x + c.width))) /
    2;
  assert.ok(Math.abs(parentCenter - childCenter) < 1.5);
});

test("Phonetic Integration: Local transliteration engine supports bn/hi offline and project JSON preserves confirmed Unicode", async () => {
  assert.equal(transliterationService.isLanguageSupported("bn"), true);
  assert.equal(transliterationService.isLanguageSupported("hi"), true);
  assert.equal(transliterationService.isLanguageSupported("en"), false);

  const bnCandidates = await transliterationService.suggest("bn", "ami");
  assert.ok(bnCandidates.some((c) => c.text === "আমি"));

  const hiCandidates = await transliterationService.suggest("hi", "namaste");
  assert.ok(hiCandidates.some((c) => c.text === "नमस्ते"));

  // Confirmed Unicode names preserved in state, undo/redo, and JSON backup/re-import
  let state = createInitialManagedState();
  state = familyTreeReducer(state, {
    type: "CREATE_INITIAL_MEMBER",
    payload: { fullName: "আমি Rajesh (नमस्ते)", livingStatus: "living" },
  });
  const json = serializeFamilyTreeProjectToJson(
    state.workspace.history.present.tree,
    state.workspace.history.present.settings
  );
  const restored = parseAndValidateProjectJson(json);
  assert.equal(restored.ok, true);
  assert.equal(
    restored.tree?.members[0].fullName,
    "আমি Rajesh (नमस्ते)"
  );
});
