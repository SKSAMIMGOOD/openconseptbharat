import test from "node:test";
import assert from "node:assert/strict";
import {
  composeFamilyTreeDocument,
  computeSnapPosition,
  createInitialManagedState,
  familyTreeReducer,
  parseAndValidateProjectJson,
  serializeFamilyTreeProjectToJson,
  validateManualNodePlacement,
} from "../src/lib/family-tree-maker/index.ts";

test("Corrective Phase C: Manual positioning, resize, snap, validation, overrides, text objects, undo/redo, and cleanup", () => {
  let state = createInitialManagedState();
  state = familyTreeReducer(state, {
    type: "CREATE_INITIAL_MEMBER",
    payload: { fullName: "Rajesh Kumar", gender: "male", livingStatus: "living" },
  });
  const rootId = state.workspace.history.present.tree.rootMemberId;

  state = familyTreeReducer(state, {
    type: "ADD_RELATED_MEMBER",
    payload: {
      anchorMemberId: rootId,
      action: "son",
      member: { fullName: "Amit Kumar", livingStatus: "living", age: "25" },
    },
  });
  const sonId = state.workspace.history.present.tree.members[1].id;

  // 1. Move member box & verify connector recalculates
  const beforeDoc = composeFamilyTreeDocument(
    state.workspace.history.present.tree,
    state.workspace.history.present.settings
  );
  const sonBefore = beforeDoc.layout.nodes.find((n) => n.memberId === sonId);

  state = familyTreeReducer(state, {
    type: "UPDATE_MEMBER_OVERRIDE",
    payload: {
      memberId: sonId,
      patch: { xPt: sonBefore.x + 40, yPt: sonBefore.y + 30, locked: true },
    },
  });
  const afterMoveDoc = composeFamilyTreeDocument(
    state.workspace.history.present.tree,
    state.workspace.history.present.settings
  );
  const sonAfter = afterMoveDoc.layout.nodes.find((n) => n.memberId === sonId);
  assert.equal(sonAfter.x, sonBefore.x + 40);
  assert.equal(sonAfter.y, sonBefore.y + 30);
  assert.equal(sonAfter.isLocked, true);

  const edge = afterMoveDoc.layout.edges[0];
  const lastPt = edge.points[edge.points.length - 1];
  assert.ok(Math.abs(lastPt.x - (sonAfter.x + sonAfter.width / 2)) < 0.5);
  assert.ok(Math.abs(lastPt.y - sonAfter.y) < 0.5);

  // 2. Resize, custom display label, additional text, and individual style (without mutating FamilyTreeData)
  state = familyTreeReducer(state, {
    type: "UPDATE_MEMBER_OVERRIDE",
    payload: {
      memberId: sonId,
      patch: {
        widthPt: 140,
        customDisplayLabel: "Eldest Son",
        additionalText: "Line 1\nLine 2",
        showAge: true,
        fontWeight: 700,
        fontStyle: "italic",
      },
    },
  });
  const styledDoc = composeFamilyTreeDocument(
    state.workspace.history.present.tree,
    state.workspace.history.present.settings
  );
  const styledSon = styledDoc.layout.nodes.find((n) => n.memberId === sonId);
  assert.equal(styledSon.width, 140);
  assert.equal(styledSon.relationshipLabel, "Eldest Son");
  assert.equal(styledSon.isCustomRelationshipLabel, true);
  assert.ok((styledSon.additionalLines?.length ?? 0) >= 3);
  assert.equal(
    state.workspace.history.present.tree.members[1].fullName,
    "Amit Kumar"
  );

  // 3. Reject overlapping & out-of-bounds manual placements
  const pageBounds = styledDoc.layout.availableAreaPt;
  const rootNode = styledDoc.layout.nodes.find((n) => n.memberId === rootId);
  assert.equal(
    validateManualNodePlacement(
      { x: rootNode.x, y: rootNode.y, width: 80, height: 40 },
      pageBounds,
      [rootNode]
    ).valid,
    false
  );
  assert.equal(
    validateManualNodePlacement(
      { x: -10, y: pageBounds.y, width: 80, height: 40 },
      pageBounds,
      []
    ).valid,
    false
  );

  // 4. Snap-to-grid & alignment guides
  const snapRes = computeSnapPosition(
    { x: rootNode.x + 2, y: rootNode.y + 100, width: rootNode.width, height: 40 },
    pageBounds,
    [rootNode],
    { enabled: true }
  );
  assert.equal(snapRes.x, rootNode.x);
  assert.ok(snapRes.guides.some((g) => g.axis === "x"));

  // 5. Independent Text Object (never counted as a family member)
  state = familyTreeReducer(state, {
    type: "ADD_TEXT_OBJECT",
    payload: {
      id: "txt_1",
      pageNumber: 1,
      xPt: pageBounds.x + 10,
      yPt: pageBounds.y + 10,
      widthPt: 150,
      heightPt: 36,
      text: "Office Note: অসমীয়া / বাংলা",
      showBorder: true,
    },
  });
  assert.equal(state.workspace.history.present.tree.members.length, 2);
  const withTextDoc = composeFamilyTreeDocument(
    state.workspace.history.present.tree,
    state.workspace.history.present.settings
  );
  assert.equal(withTextDoc.pages[0].textObjects?.length, 1);

  // 6. Undo & Redo for text object
  state = familyTreeReducer(state, { type: "UNDO" });
  assert.equal(
    state.workspace.history.present.settings.independentTextObjects?.length ?? 0,
    0
  );
  state = familyTreeReducer(state, { type: "REDO" });
  assert.equal(
    state.workspace.history.present.settings.independentTextObjects?.length,
    1
  );

  // 7. Project JSON backup & restore preserves overrides and text objects
  const json = serializeFamilyTreeProjectToJson(
    state.workspace.history.present.tree,
    state.workspace.history.present.settings
  );
  const restored = parseAndValidateProjectJson(json);
  assert.equal(restored.ok, true);
  assert.equal(
    restored.settings?.layoutOverrides?.[sonId]?.customDisplayLabel,
    "Eldest Son"
  );
  assert.equal(restored.settings?.independentTextObjects?.length, 1);

  // 8. Deleting member cleans up its override
  state = familyTreeReducer(state, {
    type: "REMOVE_MEMBER",
    payload: { memberId: sonId },
  });
  assert.equal(
    state.workspace.history.present.settings.layoutOverrides?.[sonId],
    undefined
  );
});
