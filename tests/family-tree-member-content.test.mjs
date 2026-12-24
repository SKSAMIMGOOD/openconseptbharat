import test from "node:test";
import assert from "node:assert/strict";

import {
  composeFamilyTreeDocument,
  createDefaultFamilyTreeDocumentSettings,
  createInitialManagedState,
  familyTreeReducer,
  generateFamilyTreePdfBytes,
  parseAndValidateProjectJson,
  serializeFamilyTreeProjectToJson,
} from "../src/lib/family-tree-maker/index.ts";

test("Member Box Content: Custom relationship precedence, global toggles, individual overrides, empty-field guard, and auto-sizing", async () => {
  let state = createInitialManagedState();
  state = familyTreeReducer(state, {
    type: "CREATE_INITIAL_MEMBER",
    payload: {
      fullName: "Ramesh Das",
      gender: "male",
      livingStatus: "living",
      age: "58",
      dateOfBirth: "1968-04-12",
      address: "12 Park Street",
      remarks: "Eldest member",
    },
  });
  const rootId = state.workspace.history.present.tree.rootMemberId;

  // Child 1 with full optional fields + relationship customLabel
  state = familyTreeReducer(state, {
    type: "ADD_RELATED_MEMBER",
    payload: {
      anchorMemberId: rootId,
      action: "son",
      customLabel: "Eldest Son",
      member: {
        fullName: "Suresh Das",
        gender: "male",
        livingStatus: "living",
        age: "30",
        dateOfBirth: "1996-05-01",
        address: "12 Park Street",
        remarks: "Engineer",
      },
    },
  });
  const child1Id = state.workspace.history.present.tree.members[1].id;

  // Child 2 with empty optional fields (must NOT render "Age:", "Address:", etc.)
  state = familyTreeReducer(state, {
    type: "ADD_RELATED_MEMBER",
    payload: {
      anchorMemberId: rootId,
      action: "daughter",
      member: {
        fullName: "অনীতা দাস",
        gender: "female",
        livingStatus: "living",
      },
    },
  });
  const child2Id = state.workspace.history.present.tree.members[2].id;

  // Add grandchildren to verify auto-expanded parent height does not overlap children
  state = familyTreeReducer(state, {
    type: "ADD_RELATED_MEMBER",
    payload: {
      anchorMemberId: child1Id,
      action: "son",
      member: { fullName: "Ayan Das", livingStatus: "living" },
    },
  });

  // 1. Default: relationship label uses FamilyRelationship.customLabel ("Eldest Son")
  let doc = composeFamilyTreeDocument(
    state.workspace.history.present.tree,
    state.workspace.history.present.settings
  );
  let node1 = doc.pages[0].chartNodes.find((n) => n.memberId === child1Id);
  assert.equal(node1?.relationshipLabel, "Eldest Son");
  assert.equal(node1?.additionalLines?.length ?? 0, 0);
  const baseHeight = node1.height;

  // 2. Per-member customDisplayLabel overrides FamilyRelationship.customLabel
  state = familyTreeReducer(state, {
    type: "UPDATE_MEMBER_OVERRIDE",
    payload: {
      memberId: child1Id,
      patch: {
        customDisplayLabel: "Primary Nominee",
        additionalText: "Line 1 note\nLine 2 note",
      },
    },
  });
  doc = composeFamilyTreeDocument(
    state.workspace.history.present.tree,
    state.workspace.history.present.settings
  );
  node1 = doc.pages[0].chartNodes.find((n) => n.memberId === child1Id);
  assert.equal(node1?.relationshipLabel, "Primary Nominee");
  assert.ok(node1?.additionalLines?.includes("Line 1 note"));
  assert.ok(node1?.additionalLines?.includes("Line 2 note"));
  assert.ok(node1.height > baseHeight, "Box height must expand automatically");

  // Grandchild below child1 must NOT overlap expanded child1
  const grandchildNode = doc.pages[0].chartNodes.find(
    (n) => n.fullName === "Ayan Das"
  );
  assert.ok(grandchildNode.y >= node1.y + node1.height - 0.5);

  // 3. Clearing customDisplayLabel restores FamilyRelationship.customLabel ("Eldest Son")
  state = familyTreeReducer(state, {
    type: "UPDATE_MEMBER_OVERRIDE",
    payload: {
      memberId: child1Id,
      patch: { customDisplayLabel: "" },
    },
  });
  doc = composeFamilyTreeDocument(
    state.workspace.history.present.tree,
    state.workspace.history.present.settings
  );
  node1 = doc.pages[0].chartNodes.find((n) => n.memberId === child1Id);
  assert.equal(node1?.relationshipLabel, "Eldest Son");

  // 4. Global visibility toggles show populated fields on child1, but NOT empty fields on child2
  state = familyTreeReducer(state, {
    type: "UPDATE_DOCUMENT_SETTINGS",
    payload: {
      display: {
        ...state.workspace.history.present.settings.display,
        showGender: true,
        showAge: true,
        showDateOfBirth: true,
        showAddress: true,
        showRemarks: true,
      },
    },
  });
  doc = composeFamilyTreeDocument(
    state.workspace.history.present.tree,
    state.workspace.history.present.settings
  );
  node1 = doc.pages[0].chartNodes.find((n) => n.memberId === child1Id);
  const node2 = doc.pages[0].chartNodes.find((n) => n.memberId === child2Id);

  const node1Extra = (node1?.additionalLines ?? []).join(" ");
  assert.ok(node1Extra.includes("Gender: Male"));
  assert.ok(node1Extra.includes("Age: 30"));
  assert.ok(node1Extra.includes("Date of Birth: 1996-05-01"));
  assert.ok(node1Extra.includes("Address: 12 Park Street"));
  assert.ok(node1Extra.includes("Remarks: Engineer"));

  const node2Extra = (node2?.additionalLines ?? []).join(" ");
  assert.ok(node2Extra.includes("Gender: Female"));
  assert.equal(node2Extra.includes("Age:"), false);
  assert.equal(node2Extra.includes("Date of Birth:"), false);
  assert.equal(node2Extra.includes("Address:"), false);
  assert.equal(node2Extra.includes("Remarks:"), false);

  // 5. Individual override can hide Age on child1 while leaving others untouched
  state = familyTreeReducer(state, {
    type: "UPDATE_MEMBER_OVERRIDE",
    payload: {
      memberId: child1Id,
      patch: { showAgeMode: "hide", showAge: false },
    },
  });
  doc = composeFamilyTreeDocument(
    state.workspace.history.present.tree,
    state.workspace.history.present.settings
  );
  node1 = doc.pages[0].chartNodes.find((n) => n.memberId === child1Id);
  assert.equal((node1?.additionalLines ?? []).join(" ").includes("Age: 30"), false);

  // 6. Project JSON round-trip preserves display settings and 3-state member overrides
  const json = serializeFamilyTreeProjectToJson(
    state.workspace.history.present.tree,
    state.workspace.history.present.settings
  );
  const restored = parseAndValidateProjectJson(json);
  assert.equal(restored.ok, true);
  assert.equal(restored.settings.display.showAge, true);
  assert.equal(restored.settings.layoutOverrides?.[child1Id]?.showAgeMode, "hide");

  // 7. Undo restores previous Age visibility
  const undone = familyTreeReducer(state, { type: "UNDO" });
  const docUndone = composeFamilyTreeDocument(
    undone.workspace.history.present.tree,
    undone.workspace.history.present.settings
  );
  const node1Undone = docUndone.pages[0].chartNodes.find(
    (n) => n.memberId === child1Id
  );
  assert.ok((node1Undone?.additionalLines ?? []).join(" ").includes("Age: 30"));

  // 8. PDF export works cleanly with English-only subset
  const enSettings = createDefaultFamilyTreeDocumentSettings();
  const enDoc = composeFamilyTreeDocument(
    {
      ...state.workspace.history.present.tree,
      members: state.workspace.history.present.tree.members.filter(
        (m) => m.id !== child2Id
      ),
      relationships: state.workspace.history.present.tree.relationships.filter(
        (r) => r.kind !== "parent-child" || r.childId !== child2Id
      ),
    },
    {
      ...enSettings,
      display: { ...enSettings.display, showAge: true, showRemarks: true },
    }
  );
  const pdf = await generateFamilyTreePdfBytes({
    document: enDoc,
    settings: enSettings,
    pageIndices: [0],
  });
  assert.equal(pdf.mode, "vector");
  assert.ok(pdf.bytes && pdf.bytes.length > 500);
});
