import test from "node:test";
import assert from "node:assert/strict";

import {
  composeFamilyTreeDocument,
  createInitialManagedState,
  familyTreeReducer,
  generateFamilyTreePdfBytes,
  resolveDirectBranchRelationshipLabel,
  resolveRelationshipToRoot,
} from "../src/lib/family-tree-maker/index.ts";

test("Direct Relationship Labels: Kaosar Ali -> Asanullah -> Mostakim/Ajmira show direct Son/Daughter in chart while preserving To Ancestor", async () => {
  let state = createInitialManagedState();
  state = familyTreeReducer(state, {
    type: "CREATE_INITIAL_MEMBER",
    payload: { fullName: "Kaosar Ali", gender: "male", livingStatus: "living" },
  });
  const kaosarId = state.workspace.history.present.tree.rootMemberId;

  // Asanullah = Son of Kaosar Ali
  state = familyTreeReducer(state, {
    type: "ADD_RELATED_MEMBER",
    payload: {
      anchorMemberId: kaosarId,
      action: "son",
      member: { fullName: "Asanullah", gender: "male", livingStatus: "living" },
    },
  });
  const asanullahId = state.workspace.history.present.tree.members[1].id;

  // Mostakim = Son of Asanullah
  state = familyTreeReducer(state, {
    type: "ADD_RELATED_MEMBER",
    payload: {
      anchorMemberId: asanullahId,
      action: "son",
      member: { fullName: "Mostakim", gender: "male", livingStatus: "unknown" },
    },
  });
  const mostakimId = state.workspace.history.present.tree.members[2].id;

  // Ajmira = Daughter of Asanullah
  state = familyTreeReducer(state, {
    type: "ADD_RELATED_MEMBER",
    payload: {
      anchorMemberId: asanullahId,
      action: "daughter",
      member: { fullName: "Ajmira", gender: "female", livingStatus: "unknown" },
    },
  });
  const ajmiraId = state.workspace.history.present.tree.members[3].id;

  const { tree, settings } = state.workspace.history.present;
  const doc = composeFamilyTreeDocument(tree, settings);

  const kaosarNode = doc.pages[0].chartNodes.find((n) => n.memberId === kaosarId);
  const asanullahNode = doc.pages[0].chartNodes.find((n) => n.memberId === asanullahId);
  const mostakimNode = doc.pages[0].chartNodes.find((n) => n.memberId === mostakimId);
  const ajmiraNode = doc.pages[0].chartNodes.find((n) => n.memberId === ajmiraId);

  assert.equal(kaosarNode?.relationshipLabel, "Self (Starting Ancestor)");
  assert.equal(asanullahNode?.relationshipLabel, "Son");
  assert.equal(mostakimNode?.relationshipLabel, "Son");
  assert.equal(ajmiraNode?.relationshipLabel, "Daughter");

  // Contextual To Ancestor remains Grandson / Granddaughter
  assert.equal(resolveRelationshipToRoot(tree, mostakimId, "en").label, "Grandson");
  assert.equal(resolveRelationshipToRoot(tree, ajmiraId, "en").label, "Granddaughter");

  // Bengali localization
  assert.equal(resolveDirectBranchRelationshipLabel(tree, mostakimId, "bn").label, "পুত্র");
  assert.equal(resolveDirectBranchRelationshipLabel(tree, ajmiraId, "bn").label, "কন্যা");

  // Custom override precedence & clear fallback
  state = familyTreeReducer(state, {
    type: "UPDATE_MEMBER_OVERRIDE",
    payload: { memberId: mostakimId, patch: { customDisplayLabel: "Younger Son" } },
  });
  let docCustom = composeFamilyTreeDocument(
    state.workspace.history.present.tree,
    state.workspace.history.present.settings
  );
  assert.equal(
    docCustom.pages[0].chartNodes.find((n) => n.memberId === mostakimId)?.relationshipLabel,
    "Younger Son"
  );

  state = familyTreeReducer(state, {
    type: "UPDATE_MEMBER_OVERRIDE",
    payload: { memberId: mostakimId, patch: { customDisplayLabel: "" } },
  });
  let docCleared = composeFamilyTreeDocument(
    state.workspace.history.present.tree,
    state.workspace.history.present.settings
  );
  assert.equal(
    docCleared.pages[0].chartNodes.find((n) => n.memberId === mostakimId)?.relationshipLabel,
    "Son"
  );

  // Vector PDF export succeeds
  const pdf = await generateFamilyTreePdfBytes({
    document: docCleared,
    settings: state.workspace.history.present.settings,
    pageIndices: [0],
  });
  assert.equal(pdf.mode, "vector");
  assert.ok(pdf.bytes && pdf.bytes.length > 500);
});
