import test from "node:test";
import assert from "node:assert/strict";
import {
  createInitialManagedState,
  familyTreeReducer,
  resolveRelationshipToMember,
  resolveRelationshipToRoot,
  addRelatedMemberOperation,
  removeMemberOperation,
  getFamilyTreeDictionary,
  getDictionaryCoverage,
} from "../src/lib/family-tree-maker/index.ts";

function dispatchAll(state, actions) {
  return actions.reduce((acc, action) => familyTreeReducer(acc, action), state);
}

test("Phase 2: Sequential member management, relationship resolution, validation, safe deletion, undo/redo, and multilingual preservation", () => {
  let state = createInitialManagedState();

  // 1. Create initial ancestor (default livingStatus = unknown, never assumed deceased)
  state = familyTreeReducer(state, {
    type: "CREATE_INITIAL_MEMBER",
    payload: { fullName: "Rajesh Kumar", gender: "male" },
  });
  assert.equal(state.lastError, null);
  const rootId = state.workspace.history.present.tree.rootMemberId;
  assert.ok(rootId);
  assert.equal(state.workspace.ui.selectedMemberId, rootId);
  assert.equal(
    state.workspace.history.present.tree.members[0].livingStatus,
    "unknown"
  );

  // 2. Add a spouse
  state = familyTreeReducer(state, {
    type: "ADD_RELATED_MEMBER",
    payload: {
      anchorMemberId: rootId,
      action: "spouse",
      member: { fullName: "Sunita Devi", livingStatus: "living" },
    },
  });
  assert.equal(state.workspace.history.present.tree.members.length, 2);
  const spouseId = state.workspace.history.present.tree.members[1].id;

  // 3. Add multiple children (with explicit coParentId)
  state = dispatchAll(state, [
    {
      type: "ADD_RELATED_MEMBER",
      payload: {
        anchorMemberId: rootId,
        action: "son",
        member: { fullName: "Amit Kumar", livingStatus: "living" },
        coParentId: spouseId,
      },
    },
    {
      type: "ADD_RELATED_MEMBER",
      payload: {
        anchorMemberId: rootId,
        action: "daughter",
        member: { fullName: "Priya Kumari", livingStatus: "living" },
      },
    },
  ]);
  assert.equal(state.workspace.history.present.tree.members.length, 4);
  const sonId = state.workspace.history.present.tree.members[2].id;
  const daughterId = state.workspace.history.present.tree.members[3].id;

  // 4. Add grandchildren under son
  state = familyTreeReducer(state, {
    type: "ADD_RELATED_MEMBER",
    payload: {
      anchorMemberId: sonId,
      action: "daughter",
      member: { fullName: "Ananya Kumar", livingStatus: "living" },
    },
  });
  const grandchildId = state.workspace.history.present.tree.members[4].id;
  assert.equal(
    resolveRelationshipToRoot(
      state.workspace.history.present.tree,
      grandchildId,
      "en"
    ).key,
    "granddaughter"
  );
  assert.equal(
    resolveRelationshipToMember(
      state.workspace.history.present.tree,
      sonId,
      grandchildId,
      "en"
    ).key,
    "daughter"
  );
  // Sibling resolution via shared parent
  assert.equal(
    resolveRelationshipToMember(
      state.workspace.history.present.tree,
      sonId,
      daughterId,
      "en"
    ).key,
    "sister"
  );

  // 5. Add a parent above root
  state = familyTreeReducer(state, {
    type: "ADD_RELATED_MEMBER",
    payload: {
      anchorMemberId: rootId,
      action: "father",
      member: { fullName: "Mahesh Kumar", livingStatus: "deceased" },
    },
  });
  const fatherId = state.workspace.history.present.tree.members[5].id;
  assert.equal(
    resolveRelationshipToRoot(
      state.workspace.history.present.tree,
      fatherId,
      "en"
    ).key,
    "father"
  );

  // 6. Connect an existing member (connect spouseId as mother of daughterId)
  state = familyTreeReducer(state, {
    type: "CONNECT_EXISTING_MEMBERS",
    payload: {
      anchorMemberId: spouseId,
      targetMemberId: daughterId,
      action: "daughter",
    },
  });
  assert.equal(state.lastError, null);

  // 7. Edit a name without losing relationships (including mixed-language Unicode)
  const mixedName = "অমিত Kumar (अमित)";
  state = familyTreeReducer(state, {
    type: "UPDATE_MEMBER",
    payload: {
      memberId: sonId,
      updates: { fullName: mixedName, livingStatus: "living" },
    },
  });
  assert.equal(state.lastError, null);
  assert.equal(
    state.workspace.history.present.tree.members.find((m) => m.id === sonId)
      ?.fullName,
    mixedName
  );
  assert.equal(
    resolveRelationshipToRoot(
      state.workspace.history.present.tree,
      grandchildId,
      "en"
    ).key,
    "granddaughter"
  );

  // 8. Reject circular ancestry (making grandchildId parent of fatherId)
  const circularCheck = addRelatedMemberOperation(
    state.workspace.history.present,
    {
      anchorMemberId: grandchildId,
      action: "son",
      member: { fullName: "Temp" },
    }
  );
  assert.equal(circularCheck.ok, true);
  const badConnect = familyTreeReducer(state, {
    type: "CONNECT_EXISTING_MEMBERS",
    payload: {
      anchorMemberId: grandchildId,
      targetMemberId: fatherId,
      action: "child",
    },
  });
  assert.ok(badConnect.lastError);
  assert.equal(
    badConnect.workspace.history.present.tree.relationships.length,
    state.workspace.history.present.tree.relationships.length
  );

  // 9. Delete a member without deleting descendants (delete sonId; grandchildId must remain)
  state = familyTreeReducer(state, {
    type: "REMOVE_MEMBER",
    payload: { memberId: sonId },
  });
  assert.equal(state.lastError, null);
  assert.ok(
    state.workspace.history.present.tree.members.some(
      (m) => m.id === grandchildId
    )
  );
  assert.equal(
    resolveRelationshipToRoot(
      state.workspace.history.present.tree,
      grandchildId,
      "en"
    ).key,
    "unrelated"
  );

  // 10. Undo and Redo
  state = familyTreeReducer(state, { type: "UNDO" });
  assert.ok(
    state.workspace.history.present.tree.members.some((m) => m.id === sonId)
  );
  state = familyTreeReducer(state, { type: "REDO" });
  assert.ok(
    !state.workspace.history.present.tree.members.some((m) => m.id === sonId)
  );

  // 11. Handle root deletion (requires explicit replacementRootId when members remain)
  const rootDeleteWithoutReplacement = removeMemberOperation(
    state.workspace.history.present,
    rootId
  );
  assert.equal(rootDeleteWithoutReplacement.ok, false);
  state = familyTreeReducer(state, {
    type: "REMOVE_MEMBER",
    payload: { memberId: rootId, replacementRootId: fatherId },
  });
  assert.equal(state.lastError, null);
  assert.equal(state.workspace.history.present.tree.rootMemberId, fatherId);

  // 12. Switch language without losing data
  state = familyTreeReducer(state, {
    type: "UPDATE_DOCUMENT_SETTINGS",
    payload: { language: "bn" },
  });
  assert.equal(state.workspace.history.present.settings.language, "bn");
  assert.equal(
    getFamilyTreeDictionary("bn").relationships.father,
    "পিতা"
  );
  assert.equal(getDictionaryCoverage("bn"), "complete");
  assert.equal(getDictionaryCoverage("ta"), "english-fallback");
  assert.equal(
    state.workspace.history.present.tree.members.find((m) => m.id === spouseId)
      ?.fullName,
    "Sunita Devi"
  );
});
