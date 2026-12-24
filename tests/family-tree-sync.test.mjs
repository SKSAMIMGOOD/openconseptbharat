import test from "node:test";
import assert from "node:assert/strict";

import {
  composeFamilyTreeDocument,
  createDefaultFamilyTreeDocumentSettings,
  createInitialManagedState,
  documentRequiresComplexScriptFallback,
  estimateRasterMemory,
  familyTreeReducer,
  generateFamilyTreePdfBytes,
  parseAndValidateProjectJson,
  serializeFamilyTreeProjectToJson,
  validateForFamilyTreeExport,
} from "../src/lib/family-tree-maker/index.ts";

function buildCustomizedSyntheticTree() {
  const settings = createDefaultFamilyTreeDocumentSettings();
  const baseState = createInitialManagedState();
  let state = {
    ...baseState,
    workspace: {
      ...baseState.workspace,
      history: {
        ...baseState.workspace.history,
        present: {
          ...baseState.workspace.history.present,
          settings: {
            ...settings,
            language: "en",
            templateId: "horizontal-hierarchy",
            layoutMode: "smart-auto",
            planning: {
              estimatedMemberCount: 10,
              expectedGenerations: 3,
              preferredPaperSize: "A4",
              preferredOrientation: "landscape",
              autoOptimizeLayout: true,
              paperSizeLocked: false,
              orientationLocked: false,
            },
            page: {
              ...settings.page,
              paperSize: "A4",
              orientation: "landscape",
            },
            display: {
              ...settings.display,
              showMemberDetailsTable: true,
            },
          },
        },
      },
    },
  };

  state = familyTreeReducer(state, {
    type: "CREATE_INITIAL_MEMBER",
    payload: { fullName: "Arjun Sharma", livingStatus: "deceased" },
  });
  const rootId = state.workspace.history.present.tree.rootMemberId;

  state = familyTreeReducer(state, {
    type: "ADD_RELATED_MEMBER",
    payload: {
      anchorMemberId: rootId,
      action: "spouse",
      member: { fullName: "Meera Sharma", livingStatus: "living" },
    },
  });

  for (const childName of [
    "Rohan Sharma",
    "Priya Sharma",
    "Vikram Sharma",
    "Ananya Sharma",
  ]) {
    state = familyTreeReducer(state, {
      type: "ADD_RELATED_MEMBER",
      payload: {
        anchorMemberId: rootId,
        action: "son",
        member: { fullName: childName, livingStatus: "living" },
      },
    });
  }

  // Extend first child branch to 7 generations so horizontal-hierarchy fits on A4 landscape (not portrait)
  let chainAnchor = state.workspace.history.present.tree.members[2].id;
  for (let gen = 3; gen <= 7; gen++) {
    state = familyTreeReducer(state, {
      type: "ADD_RELATED_MEMBER",
      payload: {
        anchorMemberId: chainAnchor,
        action: "son",
        member: { fullName: `Descendant Gen ${gen}`, livingStatus: "living" },
      },
    });
    chainAnchor =
      state.workspace.history.present.tree.members[
        state.workspace.history.present.tree.members.length - 1
      ].id;
  }

  const members = state.workspace.history.present.tree.members;
  const firstChildId = members[2].id;

  // Manually move & resize root, apply custom typography & additional text, lock it
  state = familyTreeReducer(state, {
    type: "UPDATE_MEMBER_OVERRIDE",
    payload: {
      memberId: rootId,
      patch: {
        xPt: 250,
        yPt: 110,
        widthPt: 140,
        heightPt: 64,
        customDisplayName: "Sri Arjun Sharma",
        showNameOverride: true,
        additionalText: "Head of Family",
        fontWeight: 700,
        fontStyle: "italic",
        underline: true,
        textAlign: "left",
        borderStyle: "double",
        boxCornerStyle: "rounded",
        borderWidthPt: 1.4,
        locked: true,
      },
    },
  });

  // Resize a child box
  state = familyTreeReducer(state, {
    type: "UPDATE_MEMBER_OVERRIDE",
    payload: {
      memberId: firstChildId,
      patch: {
        widthPt: 120,
        heightPt: 52,
      },
    },
  });

  // Add an independent text object
  state = familyTreeReducer(state, {
    type: "ADD_TEXT_OBJECT",
    payload: {
      id: "txt-note-1",
      pageNumber: 1,
      xPt: 60,
      yPt: 460,
      widthPt: 180,
      heightPt: 42,
      text: "Certified Office Copy",
      fontSizePt: 10,
      fontWeight: 700,
      fontStyle: "italic",
      underline: true,
      textAlign: "center",
      showBorder: true,
      locked: true,
    },
  });

  return { state, rootId, firstChildId };
}

test("Phase D: ComposedDocument unifies auto landscape, manual positions, typography, text objects, and vector PDF", async () => {
  const { state, rootId, firstChildId } = buildCustomizedSyntheticTree();
  const { tree, settings } = state.workspace.history.present;

  const doc = composeFamilyTreeDocument(tree, settings);
  assert.ok(doc.pages.length >= 1);

  // Smart Auto switches wide 6-child family on A4 to landscape
  assert.equal(doc.layout.effectiveMeta?.effectiveOrientation, "landscape");
  assert.ok(doc.pages[0].widthPt > doc.pages[0].heightPt);

  // Moved + resized + styled root node
  const rootNode = doc.pages[0].chartNodes.find((n) => n.memberId === rootId);
  assert.ok(rootNode);
  assert.equal(rootNode.x, 250);
  assert.equal(rootNode.y, 110);
  assert.equal(rootNode.width, 140);
  assert.ok(rootNode.height >= 64);
  assert.ok(rootNode.nameLines.join(" ").includes("Sri Arjun Sharma"));
  assert.deepEqual(rootNode.additionalLines, ["Head of Family"]);
  assert.equal(rootNode.styleOverride?.fontStyle, "italic");
  assert.equal(rootNode.styleOverride?.underline, true);
  assert.equal(rootNode.styleOverride?.textAlign, "left");
  assert.equal(rootNode.styleOverride?.borderStyle, "double");
  assert.equal(rootNode.styleOverride?.boxCornerStyle, "rounded");

  // Resized child node preserves manual width
  const childNode = doc.pages[0].chartNodes.find(
    (n) => n.memberId === firstChildId
  );
  assert.ok(childNode);
  assert.equal(childNode.width, 120);

  // Independent text object preserved on page 1
  const textObj = doc.pages[0].textObjects?.find((t) => t.id === "txt-note-1");
  assert.ok(textObj);
  assert.equal(textObj.fontStyle, "italic");
  assert.equal(textObj.underline, true);
  assert.equal(textObj.locked, true);

  // Export validation passes
  const validation = validateForFamilyTreeExport(tree, settings, doc);
  assert.equal(validation.canExport, true);

  // Vector PDF generates successfully with landscape page dimensions
  assert.equal(documentRequiresComplexScriptFallback(doc), false);
  const pdfRes = await generateFamilyTreePdfBytes({
    document: doc,
    settings,
    pageIndices: doc.pages.map((_, idx) => idx),
  });
  assert.equal(pdfRes.cancelled, false);
  assert.equal(pdfRes.mode, "vector");
  assert.ok(pdfRes.bytes && pdfRes.bytes.length > 500);
});

test("Phase D: Multilingual text objects trigger complex-script fallback and PNG 300 DPI matches A4 landscape pixels", () => {
  const { state } = buildCustomizedSyntheticTree();
  const sWithBengali = familyTreeReducer(state, {
    type: "ADD_TEXT_OBJECT",
    payload: {
      id: "txt-bn-1",
      pageNumber: 1,
      xPt: 70,
      yPt: 400,
      widthPt: 160,
      heightPt: 36,
      text: "বংশতালিকা সনদ",
      fontSizePt: 10,
      showBorder: false,
    },
  });

  const { tree, settings } = sWithBengali.workspace.history.present;
  const doc = composeFamilyTreeDocument(tree, settings);
  assert.equal(documentRequiresComplexScriptFallback(doc), true);

  // A4 landscape at 300 DPI = ~3508 x 2480 px
  const mem = estimateRasterMemory(doc.pages[0].widthPt, doc.pages[0].heightPt, 300);
  assert.equal(mem.widthPx, 3508);
  assert.equal(mem.heightPx, 2480);
  assert.equal(mem.exceedsSafeLimit, false);
});

test("Phase D: Project JSON round-trip, legacy compatibility, untrusted import rejection, and undo/redo sync", () => {
  const { state, rootId } = buildCustomizedSyntheticTree();
  const { tree, settings } = state.workspace.history.present;

  const json = serializeFamilyTreeProjectToJson(tree, settings);
  const restored = parseAndValidateProjectJson(json);
  assert.equal(restored.ok, true);
  assert.equal(restored.tree.members.length, tree.members.length);
  assert.equal(restored.settings.layoutOverrides?.[rootId]?.xPt, 250);
  assert.equal(restored.settings.layoutOverrides?.[rootId]?.locked, true);
  assert.equal(restored.settings.independentTextObjects?.length, 1);

  // Legacy pre-Phase-A project (no planning, no layoutOverrides, no independentTextObjects)
  const legacyPayload = {
    appId: "printreadydesigns.family-tree-maker",
    schemaVersion: 1,
    exportedAt: "2026-01-01T00:00:00.000Z",
    tree: {
      schemaVersion: 1,
      rootMemberId: "m1",
      members: [{ id: "m1", fullName: "Legacy Root", livingStatus: "unknown" }],
      relationships: [],
    },
    settings: {
      language: "en",
      templateId: "standard-vertical",
      page: { paperSize: "A4", orientation: "portrait" },
    },
  };
  const legacyRes = parseAndValidateProjectJson(JSON.stringify(legacyPayload));
  assert.equal(legacyRes.ok, true);
  assert.equal(legacyRes.settings.layoutMode, "traditional");

  // Untrusted corrupt import: non-finite override & invalid text object stripped safely, wrong appId rejected
  const badApp = parseAndValidateProjectJson(JSON.stringify({ ...legacyPayload, appId: "evil.app" }));
  assert.equal(badApp.ok, false);

  const corruptOverridesPayload = {
    ...legacyPayload,
    settings: {
      ...legacyPayload.settings,
      layoutOverrides: {
        m1: { memberId: "m1", xPt: null, widthPt: -50, pageNumber: 0 },
        ghost: { memberId: "ghost", xPt: 10 },
      },
      independentTextObjects: [
        { id: "t1", pageNumber: 1, xPt: 10, yPt: 10, widthPt: -20, heightPt: 20, text: "bad" },
        { id: "t2", pageNumber: 1, xPt: 20, yPt: 20, widthPt: 100, heightPt: 30, text: "good" },
        { id: "t2", pageNumber: 1, xPt: 30, yPt: 30, widthPt: 100, heightPt: 30, text: "dup" },
      ],
    },
  };
  const sanitizedRes = parseAndValidateProjectJson(JSON.stringify(corruptOverridesPayload));
  assert.equal(sanitizedRes.ok, true);
  assert.equal(sanitizedRes.settings.layoutOverrides?.ghost, undefined);
  assert.equal(sanitizedRes.settings.layoutOverrides?.m1?.widthPt, undefined);
  assert.equal(sanitizedRes.settings.independentTextObjects?.length, 1);
  assert.equal(sanitizedRes.settings.independentTextObjects?.[0]?.id, "t2");

  // Undo restores previous state before export
  const undone = familyTreeReducer(state, { type: "UNDO" });
  const docAfterUndo = composeFamilyTreeDocument(
    undone.workspace.history.present.tree,
    undone.workspace.history.present.settings
  );
  assert.equal(docAfterUndo.pages[0].textObjects?.length ?? 0, 0);

  const redone = familyTreeReducer(undone, { type: "REDO" });
  const docAfterRedo = composeFamilyTreeDocument(
    redone.workspace.history.present.tree,
    redone.workspace.history.present.settings
  );
  assert.equal(docAfterRedo.pages[0].textObjects?.length ?? 0, 1);
});

test("Phase D: Export validation flags overlapping member boxes and invalid page text objects", () => {
  const { state } = buildCustomizedSyntheticTree();
  const members = state.workspace.history.present.tree.members;
  // Move second member directly on top of root (250, 110)
  const overlapped = familyTreeReducer(state, {
    type: "UPDATE_MEMBER_OVERRIDE",
    payload: {
      memberId: members[1].id,
      patch: { xPt: 250, yPt: 110 },
    },
  });
  const withBadPageText = familyTreeReducer(overlapped, {
    type: "ADD_TEXT_OBJECT",
    payload: {
      id: "txt-bad-page",
      pageNumber: 99,
      xPt: 50,
      yPt: 50,
      widthPt: 120,
      heightPt: 30,
      text: "Missing page text",
    },
  });

  const { tree, settings } = withBadPageText.workspace.history.present;
  const doc = composeFamilyTreeDocument(tree, settings);
  const validation = validateForFamilyTreeExport(tree, settings, doc);
  assert.ok(validation.warnings.some((w) => w.includes("overlap")));
  assert.ok(validation.warnings.some((w) => w.includes("page 99")));
});
