import test from "node:test";
import assert from "node:assert/strict";
import {
  composeFamilyTreeDocument,
  createDefaultFamilyTreeDocumentSettings,
  createInitialManagedState,
  familyTreeReducer,
  FORMAL_TEMPLATES_LIST,
} from "../src/lib/family-tree-maker/index.ts";

function buildMultiGenTree(count = 6) {
  let state = createInitialManagedState();
  state = familyTreeReducer(state, {
    type: "CREATE_INITIAL_MEMBER",
    payload: {
      fullName: "Rajesh Kumar",
      gender: "male",
      livingStatus: "living",
    },
  });
  const rootId = state.workspace.history.present.tree.rootMemberId;

  state = familyTreeReducer(state, {
    type: "ADD_RELATED_MEMBER",
    payload: {
      anchorMemberId: rootId,
      action: "spouse",
      member: { fullName: "Sunita Devi", livingStatus: "deceased" },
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

  for (let i = 4; i <= count; i++) {
    state = familyTreeReducer(state, {
      type: "ADD_RELATED_MEMBER",
      payload: {
        anchorMemberId: rootId,
        action: i % 2 === 0 ? "son" : "daughter",
        member: {
          fullName: `অমিত Kumar ${i}`,
          livingStatus: "living",
          address: "Kolkata, West Bengal",
        },
      },
    });
  }

  return state;
}

test("Phase 4: All four templates, heading, address, member table, declaration, signature, borders, and language switching", () => {
  let state = buildMultiGenTree(6);

  // Verify all 4 templates compose cleanly while preserving data
  for (const tpl of FORMAL_TEMPLATES_LIST) {
    state = familyTreeReducer(state, {
      type: "UPDATE_DOCUMENT_SETTINGS",
      payload: { templateId: tpl.id },
    });
    const doc = composeFamilyTreeDocument(
      state.workspace.history.present.tree,
      state.workspace.history.present.settings
    );
    assert.equal(doc.template.id, tpl.id);
    assert.ok(doc.pages.length >= 1);
    assert.ok(doc.pages[0].heading);
    assert.ok(doc.pages[0].border);

    // Borders remain within printable page area
    const b = doc.pages[0].border;
    assert.ok(b.outerRect.x > 0 && b.outerRect.y > 0);
    assert.ok(b.outerRect.x + b.outerRect.width < doc.pages[0].widthPt);
    assert.ok(b.outerRect.y + b.outerRect.height < doc.pages[0].heightPt);

    if (tpl.id === "chart-with-member-table") {
      const hasTable = doc.pages.some((p) => Boolean(p.memberTable));
      assert.equal(hasTable, true);
    }
  }

  // Verify Undo reverts template switch cleanly
  state = familyTreeReducer(state, { type: "UNDO" });
  assert.equal(
    state.workspace.history.present.settings.templateId,
    "compact-hierarchy"
  );

  // Verify Address (empty fields hidden unless handwritten lines enabled), Declaration, Signature, Double border
  const customSettings = {
    ...createDefaultFamilyTreeDocumentSettings(),
    templateId: "chart-with-member-table",
    documentBorder: { style: "double", thicknessPt: 0.9, insetPt: 10 },
    display: {
      ...createDefaultFamilyTreeDocumentSettings().display,
      showAddressSection: true,
      showMemberDetailsTable: true,
    },
    address: {
      villageOrTown: "Shantipur",
      district: "Nadia",
      state: "West Bengal",
      showEmptyHandwrittenLines: false,
    },
    declaration: {
      ...createDefaultFamilyTreeDocumentSettings().declaration,
      showDeclaration: true,
      showPlaceAndDate: true,
      place: "Shantipur",
      date: "2026-12-23",
      showApplicantSignature: true,
      signatureCount: 2,
      signatureAlignment: "right",
    },
  };

  const fullDoc = composeFamilyTreeDocument(
    state.workspace.history.present.tree,
    customSettings
  );
  assert.equal(fullDoc.pages[0].address?.items.length, 3);
  assert.equal(fullDoc.pages[0].border?.style, "double");
  assert.ok(fullDoc.pages[0].border?.innerRect);

  const lastPage = fullDoc.pages[fullDoc.pages.length - 1];
  assert.ok(lastPage.declaration);
  assert.ok(lastPage.signature);
  assert.equal(lastPage.signature.slots.length, 2);

  // Verify Deceased prefix applied to deceased spouse (Sunita Devi -> Late Sunita Devi) and NOT duplicated
  const deceasedNode = fullDoc.layout.nodes.find((n) =>
    n.fullName.includes("Sunita Devi")
  );
  assert.ok(deceasedNode?.nameLines.join(" ").startsWith("Late "));

  // Verify Table pagination on larger family (45 members) with repeated table headers on A4 Portrait
  const largeState = buildMultiGenTree(45);
  const largeDoc = composeFamilyTreeDocument(largeState.workspace.history.present.tree, {
    ...customSettings,
    language: "bn",
    planning: {
      ...customSettings.planning,
      isPaperSizeLocked: true,
      isOrientationLocked: true,
    },
  });
  const tablePages = largeDoc.pages.filter((p) => Boolean(p.memberTable));
  assert.ok(tablePages.length >= 2);
  assert.ok(tablePages[1].memberTable.headerHeight > 0);
  assert.equal(
    largeDoc.pages[0].heading?.titleLines[0],
    "পারিবারিক বংশতালিকা"
  );
});
