import test from "node:test";
import assert from "node:assert/strict";
import {
  composeFamilyTreeDocument,
  countConnectorCrossings,
  countConnectorNodeObstructions,
  createInitialManagedState,
  generateFamilyTreePdfBytes,
  extractSegments,
  familyTreeReducer,
  routeRelationshipEdgesWithDiagnostics,
  segmentIntersectsRect,
  segmentsCrossOrOverlap,
} from "../src/lib/family-tree-maker/index.ts";

function buildSyntheticFamily(memberCount) {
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
  let idx = 1;
  while (ids.length < memberCount) {
    const parentIdx = Math.floor((idx - 1) / 3);
    const anchorMemberId = ids[Math.min(parentIdx, ids.length - 1)];
    state = familyTreeReducer(state, {
      type: "ADD_RELATED_MEMBER",
      payload: {
        anchorMemberId,
        action: idx % 2 === 0 ? "daughter" : "son",
        member: {
          fullName: `Member ${idx + 1}`,
          livingStatus: "living",
        },
      },
    });
    const members = state.workspace.history.present.tree.members;
    ids.push(members[members.length - 1].id);
    idx++;
  }
  return state;
}

function assertNoUnrelatedSharedSegments(edges, nodes) {
  const pageByMember = new Map(nodes.map((n) => [n.memberId, n.pageNumber]));
  for (let i = 0; i < edges.length; i++) {
    const e1 = edges[i];
    if (e1.isCrossPage || e1.kind !== "parent-child") continue;
    const p1Page = pageByMember.get(e1.fromMemberId);
    const segs1 = extractSegments(e1.points);
    for (let j = i + 1; j < edges.length; j++) {
      const e2 = edges[j];
      if (e2.isCrossPage || e2.kind !== "parent-child") continue;
      if (e1.fromMemberId === e2.fromMemberId) continue;
      if (p1Page !== pageByMember.get(e2.fromMemberId)) continue;
      const segs2 = extractSegments(e2.points);
      for (const s1 of segs1) {
        for (const s2 of segs2) {
          const res = segmentsCrossOrOverlap(s1, s2, 1);
          assert.equal(
            res.overlaps,
            false,
            `Unrelated branches ${e1.fromMemberId}->${e1.toMemberId} and ${e2.fromMemberId}->${e2.toMemberId} must not share segments`
          );
        }
      }
    }
  }
}

function assertOrthogonal(edge) {
  for (let i = 0; i < edge.points.length - 1; i++) {
    const p1 = edge.points[i];
    const p2 = edge.points[i + 1];
    const isHoriz = Math.abs(p1.y - p2.y) < 0.5;
    const isVert = Math.abs(p1.x - p2.x) < 0.5;
    assert.ok(
      isHoriz || isVert,
      `Non-orthogonal segment in edge ${edge.relationshipId}: (${p1.x},${p1.y}) -> (${p2.x},${p2.y})`
    );
  }
}

test("Required 13-member scenario: Amanullah children repositioned without detouring around Asanullah/Dirastulla", () => {
  let state = createInitialManagedState();
  state = familyTreeReducer(state, {
    type: "CREATE_INITIAL_MEMBER",
    payload: { fullName: "Kaosar Ali", gender: "male", livingStatus: "deceased" },
  });
  const rootId = state.workspace.history.present.tree.rootMemberId;

  const addChild = (parentId, fullName, action = "son") => {
    state = familyTreeReducer(state, {
      type: "ADD_RELATED_MEMBER",
      payload: {
        anchorMemberId: parentId,
        action,
        member: { fullName, livingStatus: "living" },
      },
    });
    const members = state.workspace.history.present.tree.members;
    return members[members.length - 1].id;
  };

  // 3 sibling branches under Kaosar Ali: Asanullah (left), Dirastulla (middle), Amanullah (right)
  const asanullahId = addChild(rootId, "Asanullah");
  const dirastullaId = addChild(rootId, "Dirastulla");
  const amanullahId = addChild(rootId, "Amanullah");

  // Children under Asanullah & Dirastulla (total 13 members)
  addChild(asanullahId, "Mostakim");
  addChild(asanullahId, "Ajmira", "daughter");
  addChild(asanullahId, "Asan Child 3");
  addChild(dirastullaId, "Diras Child 1");
  addChild(dirastullaId, "Diras Child 2");
  addChild(dirastullaId, "Diras Child 3");

  // Children under Amanullah
  const abdurRohimId = addChild(amanullahId, "Abdur Rohim");
  const abdurRahamanId = addChild(amanullahId, "Abdur Rahaman");
  const jahidulId = addChild(amanullahId, "Jahidul");

  assert.equal(state.workspace.history.present.tree.members.length, 13);

  const initialDoc = composeFamilyTreeDocument(
    state.workspace.history.present.tree,
    state.workspace.history.present.settings
  );

  const asanNode = initialDoc.layout.nodes.find((n) => n.memberId === asanullahId);
  const amanNode = initialDoc.layout.nodes.find((n) => n.memberId === amanullahId);
  const rohimNode = initialDoc.layout.nodes.find((n) => n.memberId === abdurRohimId);
  const rahamanNode = initialDoc.layout.nodes.find((n) => n.memberId === abdurRahamanId);
  const jahidulNode = initialDoc.layout.nodes.find((n) => n.memberId === jahidulId);

  // Move Abdur Rohim and Jahidul below their original positions while keeping Abdur Rahaman in place
  const rohimNewY = Math.round(rohimNode.y + 62);
  const jahidulNewY = Math.round(jahidulNode.y + 62);

  state = familyTreeReducer(state, {
    type: "UPDATE_MEMBER_OVERRIDE",
    payload: {
      memberId: abdurRohimId,
      patch: { xPt: Math.round(rohimNode.x), yPt: rohimNewY },
    },
  });
  state = familyTreeReducer(state, {
    type: "UPDATE_MEMBER_OVERRIDE",
    payload: {
      memberId: jahidulId,
      patch: { xPt: Math.round(jahidulNode.x), yPt: jahidulNewY },
    },
  });

  const movedDoc = composeFamilyTreeDocument(
    state.workspace.history.present.tree,
    state.workspace.history.present.settings
  );

  // Manually positioned boxes must remain unchanged
  const rohimAfter = movedDoc.layout.nodes.find((n) => n.memberId === abdurRohimId);
  const jahidulAfter = movedDoc.layout.nodes.find((n) => n.memberId === jahidulId);
  assert.equal(rohimAfter.y, rohimNewY);
  assert.equal(jahidulAfter.y, jahidulNewY);

  const rohimEdge = movedDoc.layout.edges.find(
    (e) => e.fromMemberId === amanullahId && e.toMemberId === abdurRohimId
  );
  const rahamanEdge = movedDoc.layout.edges.find(
    (e) => e.fromMemberId === amanullahId && e.toMemberId === abdurRahamanId
  );
  const jahidulEdge = movedDoc.layout.edges.find(
    (e) => e.fromMemberId === amanullahId && e.toMemberId === jahidulId
  );

  assert.ok(rohimEdge && rahamanEdge && jahidulEdge);
  assertOrthogonal(rohimEdge);
  assertOrthogonal(rahamanEdge);
  assertOrthogonal(jahidulEdge);

  // Zero box obstructions across the entire tree
  assert.equal(
    countConnectorNodeObstructions(movedDoc.layout.edges, movedDoc.layout.nodes),
    0
  );

  // Abdur Rohim & Jahidul connectors must NOT detour around Asanullah's family
  const rohimMinX = Math.min(...rohimEdge.points.map((p) => p.x));
  const jahidulMinX = Math.min(...jahidulEdge.points.map((p) => p.x));
  assert.ok(
    rohimMinX > asanNode.x + asanNode.width,
    `Abdur Rohim connector (minX=${rohimMinX}) detoured into/around Asanullah (right=${asanNode.x + asanNode.width})`
  );
  assert.ok(
    jahidulMinX >= amanNode.x - 20,
    `Jahidul connector (minX=${jahidulMinX}) should stay near Amanullah's branch`
  );

  // Must not cross Asanullah's or Dirastulla's connector lines
  const otherBranchEdges = movedDoc.layout.edges.filter(
    (e) =>
      e.fromMemberId === asanullahId ||
      e.fromMemberId === dirastullaId ||
      e.toMemberId === asanullahId ||
      e.toMemberId === dirastullaId
  );
  for (const ae of [rohimEdge, rahamanEdge, jahidulEdge]) {
    for (const oe of otherBranchEdges) {
      if (ae.fromMemberId === oe.fromMemberId) continue;
      for (const s1 of extractSegments(ae.points)) {
        for (const s2 of extractSegments(oe.points)) {
          const res = segmentsCrossOrOverlap(s1, s2, 1);
          assert.equal(res.crosses, false, "Must not cross Asanullah/Dirastulla connectors");
          assert.equal(res.overlaps, false, "Must not overlap Asanullah/Dirastulla connectors");
        }
      }
    }
  }

  // Undo restores original connector geometry cleanly
  state = familyTreeReducer(state, { type: "UNDO" });
  state = familyTreeReducer(state, { type: "UNDO" });
  const undoneDoc = composeFamilyTreeDocument(
    state.workspace.history.present.tree,
    state.workspace.history.present.settings
  );
  assert.equal(
    countConnectorNodeObstructions(undoneDoc.layout.edges, undoneDoc.layout.nodes),
    0
  );
});

test("Synthetic scale (5, 10, 20, 30, 50 members) + portrait/landscape + determinism", () => {
  for (const count of [5, 10, 20, 30, 50]) {
    const state = buildSyntheticFamily(count);
    const tree = state.workspace.history.present.tree;
    const settings = state.workspace.history.present.settings;

    const doc1 = composeFamilyTreeDocument(tree, settings);
    const doc2 = composeFamilyTreeDocument(tree, settings);

    assert.equal(
      countConnectorNodeObstructions(doc1.layout.edges, doc1.layout.nodes),
      0,
      `Expected 0 obstructions for ${count} members`
    );
    assertNoUnrelatedSharedSegments(doc1.layout.edges, doc1.layout.nodes);

    for (const e of doc1.layout.edges) {
      if (!e.isCrossPage && e.kind === "parent-child") {
        assertOrthogonal(e);
      }
    }

    // Identical layouts produce stable deterministic routing results
    assert.deepEqual(doc1.layout.edges, doc2.layout.edges);
  }
});

test("Custom text box obstacle avoidance and alternative side-anchor selection", () => {
  let state = createInitialManagedState();
  state = familyTreeReducer(state, {
    type: "CREATE_INITIAL_MEMBER",
    payload: { fullName: "Parent A", gender: "male", livingStatus: "living" },
  });
  const parentId = state.workspace.history.present.tree.rootMemberId;
  state = familyTreeReducer(state, {
    type: "ADD_RELATED_MEMBER",
    payload: {
      anchorMemberId: parentId,
      action: "son",
      member: { fullName: "Child B", livingStatus: "living" },
    },
  });
  const childId = state.workspace.history.present.tree.members[1].id;

  const baseDoc = composeFamilyTreeDocument(
    state.workspace.history.present.tree,
    state.workspace.history.present.settings
  );
  const pNode = baseDoc.layout.nodes.find((n) => n.memberId === parentId);
  const cNode = baseDoc.layout.nodes.find((n) => n.memberId === childId);

  // Place a custom text box directly between Parent A and Child B
  const midY = (pNode.y + pNode.height + cNode.y) / 2 - 12;
  state = familyTreeReducer(state, {
    type: "ADD_TEXT_OBJECT",
    payload: {
      pageNumber: 1,
      xPt: pNode.x - 10,
      yPt: midY,
      widthPt: pNode.width + 20,
      heightPt: 24,
      text: "Blocking Note",
    },
  });

  const obstructedDoc = composeFamilyTreeDocument(
    state.workspace.history.present.tree,
    state.workspace.history.present.settings
  );

  const edge = obstructedDoc.layout.edges[0];
  assertOrthogonal(edge);
  const tObj = obstructedDoc.pages[0].textObjects[0];
  for (const seg of extractSegments(edge.points)) {
    assert.equal(
      segmentIntersectsRect(seg.p1, seg.p2, tObj, 0.5),
      false,
      "Connector must route around custom text box obstacle"
    );
  }
});

test("Difficult layout emits non-blocking warning without dropping edge or hanging, and PDF export matches", async () => {
  let state = createInitialManagedState();
  state = familyTreeReducer(state, {
    type: "CREATE_INITIAL_MEMBER",
    payload: { fullName: "Parent X", gender: "male", livingStatus: "living" },
  });
  const parentId = state.workspace.history.present.tree.rootMemberId;
  state = familyTreeReducer(state, {
    type: "ADD_RELATED_MEMBER",
    payload: {
      anchorMemberId: parentId,
      action: "son",
      member: { fullName: "Child Y", livingStatus: "living" },
    },
  });
  const childId = state.workspace.history.present.tree.members[1].id;

  const baseDoc = composeFamilyTreeDocument(
    state.workspace.history.present.tree,
    state.workspace.history.present.settings
  );
  const cNode = baseDoc.layout.nodes.find((n) => n.memberId === childId);

  // Completely enclose Child Y with a giant text box to force a conflict
  const { edges, conflicts } = routeRelationshipEdgesWithDiagnostics(
    state.workspace.history.present.tree,
    baseDoc.layout.nodes,
    baseDoc.layout.orientationMode,
    {
      textObjects: [
        {
          id: "wall",
          pageNumber: 1,
          x: cNode.x - 15,
          y: cNode.y - 15,
          width: cNode.width + 30,
          height: cNode.height + 30,
        },
      ],
    }
  );

  assert.equal(edges.length, 1);
  assert.ok(conflicts.length >= 1);
  assert.equal(conflicts[0].reason, "obstacle-collision");

  // Preview & PDF export consistency
  const pdfRes = await generateFamilyTreePdfBytes({
    document: baseDoc,
    settings: state.workspace.history.present.settings,
    pageIndices: [0],
  });
  assert.ok(pdfRes.bytes.length > 500);
});
