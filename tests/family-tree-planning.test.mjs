import test from "node:test";
import assert from "node:assert/strict";
import {
  computePlanningRecommendation,
  createDefaultFamilyTreeDocumentSettings,
  createInitialManagedState,
  familyTreeReducer,
  parseAndValidateProjectJson,
  resolveEstimatedMemberCount,
} from "../src/lib/family-tree-maker/index.ts";

test("Corrective Phase A: Smart planning, member count adaptation, locks, and backward compatibility", () => {
  // 1. Default planning state creates zero fake members
  let state = createInitialManagedState();
  assert.equal(state.workspace.history.present.tree.members.length, 0);
  assert.equal(
    state.workspace.history.present.settings.layoutMode,
    "smart-auto"
  );

  // 2. Custom & unsure counts
  assert.equal(
    resolveEstimatedMemberCount({
      estimatedMembers: "unsure",
      expectedGenerations: "unsure",
      preferredPaperSize: "auto",
      preferredOrientation: "auto",
      autoOptimizeLayout: true,
      isPaperSizeLocked: false,
      isOrientationLocked: false,
      skipped: false,
    }),
    null
  );
  assert.equal(
    resolveEstimatedMemberCount({
      estimatedMembers: "custom",
      customEstimatedMembers: 24,
      expectedGenerations: 4,
      preferredPaperSize: "auto",
      preferredOrientation: "auto",
      autoOptimizeLayout: true,
      isPaperSizeLocked: false,
      isOrientationLocked: false,
      skipped: false,
    }),
    24
  );

  // 3. Skipping planning leaves tree ready for initial ancestor creation
  state = familyTreeReducer(state, {
    type: "UPDATE_DOCUMENT_SETTINGS",
    payload: {
      planning: {
        ...state.workspace.history.present.settings.planning,
        skipped: true,
      },
    },
  });
  state = familyTreeReducer(state, {
    type: "CREATE_INITIAL_MEMBER",
    payload: { fullName: "Primary Ancestor", livingStatus: "living" },
  });
  assert.equal(state.workspace.history.present.tree.members.length, 1);

  // 4. Actual member count exceeding estimate adapts recommendation cleanly
  const settingsEst10 = {
    ...createDefaultFamilyTreeDocumentSettings(),
    planning: {
      estimatedMembers: 10,
      expectedGenerations: 3,
      preferredPaperSize: "auto",
      preferredOrientation: "auto",
      autoOptimizeLayout: true,
      isPaperSizeLocked: false,
      isOrientationLocked: false,
      skipped: false,
    },
  };
  const rec15 = computePlanningRecommendation(settingsEst10, 15);
  assert.equal(rec15.estimatedCount, 10);
  assert.equal(rec15.effectiveReferenceCount, 15);
  assert.ok(rec15.note.includes("15"));

  // 5. Locked paper size & orientation are never overridden
  const lockedSettings = {
    ...settingsEst10,
    page: {
      ...settingsEst10.page,
      paperSize: "A4",
      orientation: "portrait",
    },
    planning: {
      ...settingsEst10.planning,
      estimatedMembers: 100,
      preferredPaperSize: "A3",
      preferredOrientation: "landscape",
      isPaperSizeLocked: true,
      isOrientationLocked: true,
    },
  };
  const recLocked = computePlanningRecommendation(lockedSettings, 50);
  assert.equal(recLocked.recommendedPaperSize, "A4");
  assert.equal(recLocked.recommendedOrientation, "portrait");
  assert.equal(recLocked.isPaperLocked, true);
  assert.equal(recLocked.isOrientationLocked, true);

  // 6. Legacy .project.json without Phase A fields opens cleanly
  const legacyJson = JSON.stringify({
    appId: "printreadydesigns.family-tree-maker",
    schemaVersion: 1,
    exportedAt: "2026-12-23T00:00:00.000Z",
    tree: {
      schemaVersion: 1,
      rootMemberId: "m1",
      members: [
        { id: "m1", fullName: "Legacy Ancestor", livingStatus: "living" },
      ],
      relationships: [],
    },
    settings: {
      documentTitle: "Family Genealogy",
      language: "en",
      templateId: "standard-vertical",
      page: createDefaultFamilyTreeDocumentSettings().page,
      typography: createDefaultFamilyTreeDocumentSettings().typography,
      display: createDefaultFamilyTreeDocumentSettings().display,
      declaration: createDefaultFamilyTreeDocumentSettings().declaration,
    },
  });
  const imported = parseAndValidateProjectJson(legacyJson);
  assert.equal(imported.ok, true);
  assert.equal(imported.settings?.layoutMode, "traditional");
  assert.equal(imported.settings?.planning?.autoOptimizeLayout, true);
});
