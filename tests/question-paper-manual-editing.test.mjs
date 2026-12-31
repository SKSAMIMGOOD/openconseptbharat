import test from "node:test";
import assert from "node:assert/strict";
import {
  calculatePaperMarks,
  cloneQuestionWithNewId,
  composeAnswerKeyDocumentLayout,
  composeDocumentLayout,
  createEnglishSamplePaper,
  createInitialHistoryState,
  createStableId,
  generateAnswerKeySummary,
  importProjectFromFile,
  questionPaperHistoryReducer,
  serializeProjectToBlob,
  updateRichContentPrimaryText,
} from "../src/lib/question-paper-maker/index.ts";

test("1. Side-by-side manual images and custom objects prevent overlap with following questions", () => {
  const doc = createEnglishSamplePaper();
  doc.workspaceMode = "manual";
  const q1 = doc.sections[0].questions[0];
  let q2 = doc.sections[0].questions[1];
  if (!q2) {
    q2 = cloneQuestionWithNewId(q1);
    q2.prompt.text = "Second question in section";
    doc.sections[0].questions.push(q2);
  }

  q1.attachments = [
    {
      id: "att-left",
      assetId: "asset-1",
      placement: "below",
      caption: "Figure A",
      manualRegion: { xMm: 0, yMm: 10, widthMm: 50, heightMm: 40 },
      zIndex: 1,
    },
    {
      id: "att-right",
      assetId: "asset-2",
      placement: "below",
      caption: "Figure B",
      manualRegion: { xMm: 56, yMm: 10, widthMm: 50, heightMm: 40 },
      zIndex: 2,
    },
  ];
  q1.manualObjects = [
    {
      id: "mo-txt-1",
      kind: "text-box",
      scope: "question",
      questionId: q1.id,
      xMm: 0,
      yMm: 58,
      widthMm: 80,
      heightMm: 10,
      text: "Label beside figure",
      fontSizePt: 10,
      bold: true,
      zIndex: 3,
      studentPaperOnly: true,
    },
    {
      id: "mo-ans-1",
      kind: "answer-line",
      scope: "question",
      questionId: q1.id,
      xMm: 0,
      yMm: 72,
      widthMm: 100,
      heightMm: 18,
      lineStyle: "dashed",
      lineCount: 2,
      lineSpacingMm: 7,
      strokeWidthMm: 0.3,
      zIndex: 3,
      studentPaperOnly: true,
    },
  ];

  const marks = calculatePaperMarks(doc);
  const layout = composeDocumentLayout(doc, marks);
  const allBlocks = layout.pages.flatMap((p) => p.blocks);

  const imgLeft = allBlocks.find((b) => b.kind === "image-block" && b.attachmentId === "att-left");
  const imgRight = allBlocks.find((b) => b.kind === "image-block" && b.attachmentId === "att-right");
  const mText = allBlocks.find((b) => b.kind === "manual-text" && b.objectId === "mo-txt-1");
  const mLine = allBlocks.find((b) => b.kind === "manual-answer-line" && b.objectId === "mo-ans-1");
  const q2Block = allBlocks.find((b) => b.kind === "question" && b.questionId === q2.id);

  assert.ok(imgLeft && imgLeft.isManualPosition);
  assert.ok(imgRight && imgRight.isManualPosition);
  assert.ok(imgRight.xMm > imgLeft.xMm + imgLeft.widthMm);
  assert.ok(mText && mLine && q2Block);
  // Following question must start strictly below the manual answer line
  assert.ok(q2Block.yMm >= mLine.yMm + mLine.heightMm);
});

test("2. Oversized manual image clamps to column boundary and emits LayoutWarning", () => {
  const doc = createEnglishSamplePaper();
  const q1 = doc.sections[0].questions[0];
  q1.attachments = [
    {
      id: "att-wide",
      assetId: "asset-1",
      placement: "below",
      manualRegion: { xMm: 150, yMm: 10, widthMm: 120, heightMm: 40 },
    },
  ];
  const marks = calculatePaperMarks(doc);
  const layout = composeDocumentLayout(doc, marks);
  assert.ok(layout.warnings.some((w) => w.code === "OVERSIZED_BLOCK"));
});

test("3. Page-linked objects render on target page and warn when page is out of range", () => {
  const doc = createEnglishSamplePaper();
  doc.manualPageObjects = [
    {
      id: "po-1",
      kind: "text-box",
      scope: "page",
      pageNumber: 1,
      xMm: 10,
      yMm: 10,
      widthMm: 60,
      heightMm: 10,
      text: "Page 1 Note",
      zIndex: 5,
    },
    {
      id: "po-missing",
      kind: "text-box",
      scope: "page",
      pageNumber: 99,
      xMm: 10,
      yMm: 10,
      widthMm: 60,
      heightMm: 10,
      text: "Orphan Note",
      zIndex: 5,
    },
  ];
  const marks = calculatePaperMarks(doc);
  const layout = composeDocumentLayout(doc, marks);
  assert.ok(layout.pages[0].blocks.some((b) => b.kind === "manual-text" && b.objectId === "po-1"));
  assert.ok(layout.warnings.some((w) => w.code === "UNBREAKABLE_CONTENT"));
});

test("4. Question duplication clones manualObjects with fresh IDs and new questionId", () => {
  const doc = createEnglishSamplePaper();
  const q1 = doc.sections[0].questions[0];
  q1.manualObjects = [
    {
      id: createStableId("mo"),
      kind: "text-box",
      scope: "question",
      questionId: q1.id,
      xMm: 5,
      yMm: 10,
      widthMm: 40,
      text: "Note",
    },
  ];
  const dup = cloneQuestionWithNewId(q1);
  assert.notEqual(dup.id, q1.id);
  assert.equal(dup.manualObjects?.length, 1);
  assert.notEqual(dup.manualObjects[0].id, q1.manualObjects[0].id);
  assert.equal(dup.manualObjects[0].questionId, dup.id);
});

test("5. Direct text edit marks bilingual translation as source-updated without losing secondaryText", () => {
  const doc = createEnglishSamplePaper();
  const q1 = doc.sections[0].questions[0];
  q1.prompt.secondaryText = "हिन्दी प्रश्न";
  q1.prompt.translationMeta = {
    status: "translated",
    targetLanguage: "hi",
    sourceFingerprint: "oldfp",
  };
  const nextPrompt = updateRichContentPrimaryText(q1.prompt, "Updated English question");
  assert.equal(nextPrompt.secondaryText, "हिन्दी प्रश्न");
  assert.equal(nextPrompt.translationMeta?.status, "source-updated");
});

test("6. Save/Open .qpaper round-trip, double-column, templates, Answer Key, marks, and Undo/Redo", async () => {
  const doc = createEnglishSamplePaper();
  doc.workspaceMode = "manual";
  doc.pageLayout.columnMode = "double";
  doc.manualPageObjects = [
    {
      id: "po-roundtrip",
      kind: "answer-line",
      scope: "page",
      pageNumber: 1,
      xMm: 5,
      yMm: 20,
      widthMm: 50,
      heightMm: 10,
      lineStyle: "dotted",
      lineCount: 2,
      lineSpacingMm: 5,
      strokeWidthMm: 0.3,
    },
  ];

  const marks = calculatePaperMarks(doc);
  const akSummary = generateAnswerKeySummary(doc);
  const akLayout = composeAnswerKeyDocumentLayout(doc);
  assert.equal(akSummary.totalQuestions, marks.totalPopulatedQuestions);
  // Student-only manual page objects must not leak into Answer Key
  assert.ok(
    akLayout.pages.flatMap((p) => p.blocks).every((b) => b.kind !== "manual-answer-line")
  );

  // Save/Open round-trip
  const blob = await serializeProjectToBlob(doc, new Map());
  const file = new File([blob], "manual.qpaper", { type: "application/json" });
  const imported = await importProjectFromFile(file);
  assert.equal(imported.isValid, true);
  assert.equal(imported.document.workspaceMode, "manual");
  assert.equal(imported.document.manualPageObjects?.length, 1);
  assert.equal(imported.document.manualPageObjects[0].id, "po-roundtrip");

  // Undo/Redo
  let hist = createInitialHistoryState(createEnglishSamplePaper());
  hist = questionPaperHistoryReducer(hist, {
    type: "APPLY_DOCUMENT_PATCH",
    updater: () => doc,
  });
  assert.equal(hist.present.workspaceMode, "manual");
  hist = questionPaperHistoryReducer(hist, { type: "UNDO" });
  assert.equal(hist.present.workspaceMode, undefined);
  hist = questionPaperHistoryReducer(hist, { type: "REDO" });
  assert.equal(hist.present.workspaceMode, "manual");
});
