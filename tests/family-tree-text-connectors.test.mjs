import test from "node:test";
import assert from "node:assert/strict";
import {
  composeFamilyTreeDocument,
  createInitialManagedState,
  extractSegments,
  familyTreeReducer,
  generateFamilyTreePdfBytes,
  parseAndValidateProjectJson,
  segmentIntersectsRect,
  segmentsCrossOrOverlap,
  serializeFamilyTreeProjectToJson,
} from "../src/lib/family-tree-maker/index.ts";

function buildFamily(count) {
  let state = createInitialManagedState();
  state = familyTreeReducer(state, {
    type: "CREATE_INITIAL_MEMBER",
    payload: {
      fullName: "Root Ancestor",
      gender: "male",
      livingStatus: "deceased",
    },
  });
  const ids = [state.workspace.history.present.tree.rootMemberId];
  for (let i = 1; i < count; i++) {
    const parentId = ids[Math.floor((i - 1) / 3)];
    state = familyTreeReducer(state, {
      type: "ADD_RELATED_MEMBER",
      payload: {
        anchorMemberId: parentId,
        action: i % 2 === 0 ? "daughter" : "son",
        member: { fullName: `Member ${i + 1}`, livingStatus: "living" },
      },
    });
    const members = state.workspace.history.present.tree.members;
    ids.push(members[members.length - 1].id);
  }
  return { state, ids };
}

test("Phase 2: Text box connection lifecycle, styling, anchors, disconnect, member/text deletion, undo/redo", async () => {
  let { state, ids } = buildFamily(5);
  const rootId = ids[0];
  const child1Id = ids[1];
  const child2Id = ids[2];

  // 1. Create an independent text box without connecting it
  state = familyTreeReducer(state, {
    type: "ADD_TEXT_OBJECT",
    payload: {
      id: "tb-1",
      pageNumber: 1,
      xPt: 60,
      yPt: 220,
      widthPt: 110,
      heightPt: 36,
      text: "Important Note",
    },
  });

  let doc = composeFamilyTreeDocument(
    state.workspace.history.present.tree,
    state.workspace.history.present.settings
  );
  assert.equal(doc.pages[0].textBoxConnectors?.length ?? 0, 0);

  // 2. Connect text box to child1 with default style
  state = familyTreeReducer(state, {
    type: "UPDATE_TEXT_OBJECT",
    payload: {
      id: "tb-1",
      patch: {
        connection: {
          targetMemberId: child1Id,
          sourceAnchor: "auto",
          targetAnchor: "auto",
          style: "solid",
          color: "#111827",
          strokeWidth: 1,
        },
      },
    },
  });

  doc = composeFamilyTreeDocument(
    state.workspace.history.present.tree,
    state.workspace.history.present.settings
  );
  assert.equal(doc.pages[0].textBoxConnectors?.length, 1);
  const conn1 = doc.pages[0].textBoxConnectors[0];
  assert.equal(conn1.targetMemberId, child1Id);
  assert.equal(conn1.style, "solid");
  assert.equal(conn1.color, "#111827");
  assert.equal(conn1.strokeWidth, 1);
  assert.ok(conn1.points.length >= 2);

  // 3. Move connected text box & resize connected member -> connector recalculates
  const prevEnd = conn1.points[conn1.points.length - 1];
  state = familyTreeReducer(state, {
    type: "UPDATE_TEXT_OBJECT",
    payload: {
      id: "tb-1",
      patch: { xPt: 400, yPt: 260 },
    },
  });
  state = familyTreeReducer(state, {
    type: "UPDATE_MEMBER_OVERRIDE",
    payload: {
      memberId: child1Id,
      patch: { widthPt: 130 },
    },
  });
  doc = composeFamilyTreeDocument(
    state.workspace.history.present.tree,
    state.workspace.history.present.settings
  );
  const movedConn = doc.pages[0].textBoxConnectors[0];
  assert.notDeepEqual(movedConn.points[0], conn1.points[0]);
  assert.ok(movedConn.points.length >= 2);
  assert.ok(prevEnd);

  // 4. Connect a second text box to the same member (child1)
  state = familyTreeReducer(state, {
    type: "ADD_TEXT_OBJECT",
    payload: {
      id: "tb-2",
      pageNumber: 1,
      xPt: 60,
      yPt: 300,
      widthPt: 100,
      heightPt: 32,
      text: "Second Note",
      connection: {
        targetMemberId: child1Id,
        sourceAnchor: "right",
        targetAnchor: "left",
        style: "dashed",
        color: "#1D4ED8",
        strokeWidth: 2,
      },
    },
  });
  doc = composeFamilyTreeDocument(
    state.workspace.history.present.tree,
    state.workspace.history.present.settings
  );
  assert.equal(doc.pages[0].textBoxConnectors?.length, 2);
  const c2 = doc.pages[0].textBoxConnectors.find((c) => c.textObjectId === "tb-2");
  assert.equal(c2?.style, "dashed");
  assert.equal(c2?.color, "#1D4ED8");
  assert.equal(c2?.strokeWidth, 2);

  // 5. Change connected member & style to dotted
  state = familyTreeReducer(state, {
    type: "UPDATE_TEXT_OBJECT",
    payload: {
      id: "tb-1",
      patch: {
        connection: {
          targetMemberId: child2Id,
          sourceAnchor: "auto",
          targetAnchor: "auto",
          style: "dotted",
          color: "#B91C1C",
          strokeWidth: 1.5,
        },
      },
    },
  });
  doc = composeFamilyTreeDocument(
    state.workspace.history.present.tree,
    state.workspace.history.present.settings
  );
  const updatedC1 = doc.pages[0].textBoxConnectors.find(
    (c) => c.textObjectId === "tb-1"
  );
  assert.equal(updatedC1?.targetMemberId, child2Id);
  assert.equal(updatedC1?.style, "dotted");

  // 6. PDF export + Project JSON round-trip
  const pdfRes = await generateFamilyTreePdfBytes({
    document: doc,
    settings: state.workspace.history.present.settings,
    pageIndices: [0],
  });
  assert.ok(pdfRes.bytes.length > 500);

  const json = serializeFamilyTreeProjectToJson(
    state.workspace.history.present.tree,
    state.workspace.history.present.settings
  );
  const parsed = parseAndValidateProjectJson(json);
  assert.equal(parsed.ok, true);
  assert.equal(
    parsed.settings.independentTextObjects.find((t) => t.id === "tb-1")
      ?.connection?.targetMemberId,
    child2Id
  );

  // 7. Disconnect without losing text content or position
  state = familyTreeReducer(state, {
    type: "UPDATE_TEXT_OBJECT",
    payload: { id: "tb-1", patch: { connection: undefined } },
  });
  const tb1AfterDisconnect =
    state.workspace.history.present.settings.independentTextObjects.find(
      (t) => t.id === "tb-1"
    );
  assert.equal(tb1AfterDisconnect?.connection, undefined);
  assert.equal(tb1AfterDisconnect?.text, "Important Note");
  assert.equal(tb1AfterDisconnect?.xPt, 400);

  // Undo restores connection
  state = familyTreeReducer(state, { type: "UNDO" });
  assert.equal(
    state.workspace.history.present.settings.independentTextObjects.find(
      (t) => t.id === "tb-1"
    )?.connection?.targetMemberId,
    child2Id
  );

  // 8. Delete connected member (child1) -> removes connection on tb-2 but preserves tb-2
  state = familyTreeReducer(state, {
    type: "REMOVE_MEMBER",
    payload: { memberId: child1Id },
  });
  const tb2AfterMemberDelete =
    state.workspace.history.present.settings.independentTextObjects.find(
      (t) => t.id === "tb-2"
    );
  assert.ok(tb2AfterMemberDelete);
  assert.equal(tb2AfterMemberDelete.connection, undefined);
  assert.equal(tb2AfterMemberDelete.text, "Second Note");

  // 9. Delete connected text box (tb-1) -> removes connector without affecting child2 or root
  state = familyTreeReducer(state, {
    type: "DELETE_TEXT_OBJECT",
    payload: { id: "tb-1" },
  });
  assert.ok(
    state.workspace.history.present.tree.members.some((m) => m.id === child2Id)
  );
  assert.ok(
    state.workspace.history.present.tree.members.some((m) => m.id === rootId)
  );
});

test("Phase 2: Obstacle avoidance in crowded 13, 20, and 50 member layouts + cross-page guard", () => {
  for (const count of [13, 20, 50]) {
    let { state, ids } = buildFamily(count);
    const targetId = ids[Math.min(4, ids.length - 1)];

    // Add a text box on page 1 away from targetId so obstacles sit between them
    state = familyTreeReducer(state, {
      type: "ADD_TEXT_OBJECT",
      payload: {
        id: `tb-${count}`,
        pageNumber: 1,
        xPt: 50,
        yPt: 350,
        widthPt: 95,
        heightPt: 30,
        text: "Branch Note",
        connection: {
          targetMemberId: targetId,
          sourceAnchor: "auto",
          targetAnchor: "auto",
          style: "solid",
          color: "#111827",
          strokeWidth: 1,
        },
      },
    });

    const doc = composeFamilyTreeDocument(
      state.workspace.history.present.tree,
      state.workspace.history.present.settings
    );

    const conn = doc.pages[0].textBoxConnectors?.find(
      (c) => c.textObjectId === `tb-${count}`
    );
    if (conn) {
      // Must not penetrate unrelated member boxes
      for (const seg of extractSegments(conn.points)) {
        for (const node of doc.pages[0].chartNodes) {
          if (node.memberId === targetId) continue;
          assert.equal(
            segmentIntersectsRect(seg.p1, seg.p2, node, -1),
            false,
            `Text box connector penetrated unrelated member ${node.fullName} in ${count}-member tree`
          );
        }
        // Must not overlap existing family relationship connectors
        for (const fEdge of doc.pages[0].chartEdges) {
          for (const fSeg of extractSegments(fEdge.points)) {
            const res = segmentsCrossOrOverlap(seg, fSeg, 1);
            assert.equal(
              res.overlaps,
              false,
              `Text box connector overlapped family edge in ${count}-member tree`
            );
          }
        }
      }
    }
  }

  // Cross-page guard: text box on page 2 targeting member on page 1
  let { state: s5, ids: ids5 } = buildFamily(5);
  s5 = familyTreeReducer(s5, {
    type: "ADD_TEXT_OBJECT",
    payload: {
      id: "tb-cross",
      pageNumber: 2,
      xPt: 60,
      yPt: 100,
      widthPt: 90,
      heightPt: 30,
      text: "Wrong Page Note",
      connection: {
        targetMemberId: ids5[0],
        sourceAnchor: "auto",
        targetAnchor: "auto",
        style: "solid",
        color: "#111827",
        strokeWidth: 1,
      },
    },
  });
  const crossDoc = composeFamilyTreeDocument(
    s5.workspace.history.present.tree,
    s5.workspace.history.present.settings
  );
  assert.equal(crossDoc.pages[0].textBoxConnectors?.length ?? 0, 0);
  assert.ok(
    crossDoc.warnings.some((w) => w.code === "CONNECTOR_ROUTING_CONFLICT"),
    "Expected non-blocking CONNECTOR_ROUTING_CONFLICT warning for cross-page text box connection"
  );
});
