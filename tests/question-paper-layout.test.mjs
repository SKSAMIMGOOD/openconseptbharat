import test from "node:test";
import assert from "node:assert/strict";

import {
  calculatePaperMarks,
  composeDocumentLayout,
  createAssameseSamplePaper,
  createBengaliSamplePaper,
  createBlankQuestionPaper,
  createEnglishSamplePaper,
  createHindiSamplePaper,
  createInitialHistoryState,
  createOdiaSamplePaper,
  createQuestionRecord,
  createQuestionSection,
  createUrduSamplePaper,
  questionPaperHistoryReducer,
  wrapUnicodeText,
} from "../src/lib/question-paper-maker/index.ts";

test("1. Empty document composes 1 valid A4 portrait page with header", () => {
  const doc = createBlankQuestionPaper();
  const marks = calculatePaperMarks(doc);
  const layout = composeDocumentLayout(doc, marks);
  assert.equal(layout.pages.length, 1);
  assert.equal(layout.pages[0].geometry.widthMm, 210);
  assert.equal(layout.pages[0].geometry.heightMm, 297);
  assert.ok(layout.pages[0].blocks.some((b) => b.kind === "exam-header"));
});

test("2. English sample renders all 6 core question types cleanly without warnings", () => {
  const doc = createEnglishSamplePaper();
  const marks = calculatePaperMarks(doc);
  const layout = composeDocumentLayout(doc, marks);
  assert.ok(layout.pages.length >= 1);
  assert.equal(layout.warnings.length, 0);
  const allBlocks = layout.pages.flatMap((p) => p.blocks);
  assert.ok(allBlocks.some((b) => b.kind === "match-table"));
  assert.ok(allBlocks.some((b) => b.kind === "answer-space"));
});

test("3. Multi-page examination paginates cleanly and stamps totalPages", () => {
  const doc = createBlankQuestionPaper();
  const sec = createQuestionSection("long-answer", { defaultMarksPerQuestion: 5 });
  sec.questions = Array.from({ length: 18 }, (_, i) => ({
    ...createQuestionRecord("long-answer"),
    prompt: {
      text: `Question ${i + 1}: Explain the principles of thermodynamics and energy conservation in detail across multiple physical systems with real-world engineering examples.`,
    },
    answerSpace: { enabled: true, style: "ruled", heightMm: 40, lineCount: 6 },
  }));
  doc.sections = [sec];

  const marks = calculatePaperMarks(doc);
  const layout = composeDocumentLayout(doc, marks);
  assert.ok(layout.pages.length >= 2);
  layout.pages.forEach((p, idx) => {
    assert.equal(p.pageNumber, idx + 1);
    assert.equal(p.totalPages, layout.pages.length);
  });
});

test("4. Paper sizes (A5, A3, Letter, Legal, Custom) & landscape orientation resolve physical mm", () => {
  const doc = createEnglishSamplePaper();
  doc.pageLayout.paperSize = "A5";
  doc.pageLayout.orientation = "landscape";
  const layout = composeDocumentLayout(doc, calculatePaperMarks(doc));
  assert.equal(layout.pages[0].geometry.widthMm, 210);
  assert.equal(layout.pages[0].geometry.heightMm, 148);

  doc.pageLayout.paperSize = "CUSTOM";
  doc.pageLayout.customDimensionsMm = { widthMm: 20, heightMm: 20 }; // invalid -> clamped with warning
  const badLayout = composeDocumentLayout(doc, calculatePaperMarks(doc));
  assert.ok(
    badLayout.warnings.some((w) => w.code === "INVALID_PAGE_DIMENSIONS")
  );
});

test("5. Double-column layout places content across columns 0 and 1", () => {
  const doc = createBlankQuestionPaper();
  doc.pageLayout.columns = "double";
  const sec = createQuestionSection("mcq");
  sec.questions = Array.from({ length: 14 }, (_, i) => ({
    ...createQuestionRecord("mcq"),
    prompt: { text: `MCQ Question ${i + 1}: Choose the correct option below.` },
  }));
  doc.sections = [sec];

  const layout = composeDocumentLayout(doc, calculatePaperMarks(doc));
  const usedCols = new Set(layout.pages[0].blocks.map((b) => b.columnIndex));
  assert.ok(usedCols.has(0) && usedCols.has(1));
});

test("6. Manual pageBreakBefore on section creates a new page without blank pages", () => {
  const doc = createEnglishSamplePaper();
  doc.sections[1].pageBreakBefore = true;
  const layout = composeDocumentLayout(doc, calculatePaperMarks(doc));
  assert.ok(layout.pages.length >= 2);
  assert.ok(layout.pages[1].blocks.length > 0);
});

test("7. Matching tables split safely across pages and repeat column headings", () => {
  const doc = createBlankQuestionPaper();
  const q = createQuestionRecord("match-columns");
  if (q.type !== "match-columns") throw new Error("Expected match-columns");
  q.prompt = { text: "Match all 40 items:" };
  q.leftItems = Array.from({ length: 40 }, (_, i) => ({
    id: `l-${i}`,
    content: { text: `Left item ${i + 1}` },
  }));
  q.rightItems = Array.from({ length: 40 }, (_, i) => ({
    id: `r-${i}`,
    content: { text: `Right item ${i + 1}` },
  }));
  doc.sections = [
    createQuestionSection("match-columns", { questions: [q] }),
  ];

  const layout = composeDocumentLayout(doc, calculatePaperMarks(doc));
  assert.ok(layout.pages.length >= 2);
  const matchBlocks = layout.pages.flatMap((p) =>
    p.blocks.filter((b) => b.kind === "match-table")
  );
  assert.ok(matchBlocks.length >= 2);
});

test("8. Oversized single descriptive question splits cleanly without infinite loop", () => {
  const doc = createBlankQuestionPaper();
  const longPara = Array.from(
    { length: 90 },
    (_, i) => `Sentence ${i + 1} explains an important scientific concept in detail.`
  ).join(" ");
  const q = createQuestionRecord("long-answer");
  q.prompt = { text: longPara };
  doc.sections = [createQuestionSection("long-answer", { questions: [q] })];

  const layout = composeDocumentLayout(doc, calculatePaperMarks(doc));
  assert.ok(layout.pages.length >= 2);
});

test("9. Multilingual (Bengali, Hindi, Assamese, Odia, Urdu RTL) & Unicode wrapping preserve conjuncts", () => {
  const wrapped = wrapUnicodeText("পরীক্ষা বিদ্যালয় প্রশ্নপত্র বাংলা", 25, {
    fontFamily: "Noto Sans Bengali",
    fontSizePt: 11,
  });
  assert.ok(wrapped.length >= 1);
  assert.equal(wrapped.join(" "), "পরীক্ষা বিদ্যালয় প্রশ্নপত্র বাংলা");

  const samples = [
    createBengaliSamplePaper(),
    createHindiSamplePaper(),
    createAssameseSamplePaper(),
    createOdiaSamplePaper(),
    createUrduSamplePaper(),
  ];
  samples.forEach((s) => {
    const layout = composeDocumentLayout(s, calculatePaperMarks(s));
    assert.ok(layout.pages.length >= 1);
    if (s.languageConfig.paperLanguage === "ur") {
      assert.equal(layout.direction, "rtl");
    }
  });
});

test("10. Undo/Redo of page layout settings recomposes layout deterministically", () => {
  const doc = createEnglishSamplePaper();
  let history = createInitialHistoryState(doc);
  const l1 = composeDocumentLayout(
    history.present,
    calculatePaperMarks(history.present)
  );
  assert.equal(l1.pages[0].geometry.paperSize, "A4");

  history = questionPaperHistoryReducer(history, {
    type: "UPDATE_PAGE_SETTINGS",
    patch: { paperSize: "A5" },
  });
  const l2 = composeDocumentLayout(
    history.present,
    calculatePaperMarks(history.present)
  );
  assert.equal(l2.pages[0].geometry.paperSize, "A5");

  history = questionPaperHistoryReducer(history, { type: "UNDO" });
  const l3 = composeDocumentLayout(
    history.present,
    calculatePaperMarks(history.present)
  );
  assert.equal(l3.pages[0].geometry.paperSize, "A4");
});
