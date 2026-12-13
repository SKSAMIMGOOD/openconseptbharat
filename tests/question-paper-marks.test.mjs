import test from "node:test";
import assert from "node:assert/strict";

import {
  calculatePaperMarks,
  calculateSectionMarks,
  createBlankQuestionPaper,
  createEnglishSamplePaper,
  createInitialHistoryState,
  createQuestionRecord,
  createQuestionSection,
  formatMarksNumber,
  questionPaperHistoryReducer,
} from "../src/lib/question-paper-maker/index.ts";

test("1. Empty paper returns status 'empty' and 0 populated questions", () => {
  const doc = createBlankQuestionPaper();
  doc.sections = [];
  const res = calculatePaperMarks(doc);
  assert.equal(res.status, "empty");
  assert.equal(res.totalPopulatedQuestions, 0);
  assert.equal(res.calculatedFullMarks, 0);
});

test("2. Empty draft questions do not contribute to marks", () => {
  const doc = createBlankQuestionPaper();
  // Blank paper has 1 section with 2 empty draft MCQ questions
  const res = calculatePaperMarks(doc);
  assert.equal(res.totalPopulatedQuestions, 0);
  assert.equal(res.calculatedFullMarks, 0);
  assert.equal(res.sectionResults[0].totalDraftCount, 2);
  assert.equal(res.sectionResults[0].populatedCount, 0);
});

test("3. Six basic question types calculate accurately (English sample)", () => {
  const doc = createEnglishSamplePaper();
  const res = calculatePaperMarks(doc);
  // Sample: MCQ(1) + Fill(1) + TF(1) + Match(2 items * 2 = 4) + Short(3) + Long(5) = 15
  assert.equal(res.status, "valid");
  assert.equal(res.totalPopulatedQuestions, 6);
  assert.equal(res.calculatedFullMarks, 15);
});

test("4. Compulsory questions sum all eligible populated items", () => {
  const sec = createQuestionSection("mcq", { defaultMarksPerQuestion: 1 });
  sec.questions = Array.from({ length: 10 }, (_, i) => ({
    ...createQuestionRecord("mcq"),
    prompt: { text: `Question ${i + 1}` },
  }));
  const res = calculateSectionMarks(sec);
  assert.equal(res.status, "valid");
  assert.equal(res.availableMarks, 10);
  assert.equal(res.calculatedAttemptMarks, 10);
  assert.equal(res.expression, "1 × 10 = 10");
});

test("5. Equal-mark optional questions compute available and required marks separately", () => {
  const sec = createQuestionSection("short-answer", {
    defaultMarksPerQuestion: 2,
    questionsToAttempt: 8,
  });
  sec.questions = Array.from({ length: 10 }, (_, i) => ({
    ...createQuestionRecord("short-answer"),
    prompt: { text: `Short Q${i + 1}` },
  }));
  const res = calculateSectionMarks(sec);
  assert.equal(res.status, "valid");
  assert.equal(res.isUniquelyDetermined, true);
  assert.equal(res.availableMarks, 20);
  assert.equal(res.calculatedAttemptMarks, 16);
  assert.equal(res.expression, "2 × 8 = 16");
});

test("6. Unequal-mark optional questions return ambiguous range without fabricating total", () => {
  const doc = createBlankQuestionPaper();
  const sec = createQuestionSection("long-answer", {
    defaultMarksPerQuestion: 5,
    questionsToAttempt: 3,
  });
  const marksList = [2, 3, 5, 5, 10];
  sec.questions = marksList.map((m, i) => ({
    ...createQuestionRecord("long-answer"),
    prompt: { text: `Long Q${i + 1}` },
    marksOverride: m,
  }));
  doc.sections = [sec];

  const paperRes = calculatePaperMarks(doc);
  const secRes = paperRes.sectionResults[0];
  assert.equal(secRes.status, "ambiguous");
  assert.equal(secRes.isUniquelyDetermined, false);
  assert.equal(secRes.calculatedAttemptMarks, null);
  assert.equal(secRes.minAchievableMarks, 10);
  assert.equal(secRes.maxAchievableMarks, 20);
  assert.equal(paperRes.status, "ambiguous");
  assert.equal(paperRes.calculatedFullMarks, null);
  assert.equal(paperRes.minAchievableMarks, 10);
  assert.equal(paperRes.maxAchievableMarks, 20);
  assert.ok(
    secRes.issues.some((i) => i.code === "AMBIGUOUS_OPTIONAL_MARKS")
  );
});

test("7. Decimal marks avoid floating-point drift (0.1 + 0.2 = 0.3)", () => {
  const sec = createQuestionSection("mcq", { defaultMarksPerQuestion: 1 });
  sec.questions = [
    { ...createQuestionRecord("mcq"), prompt: { text: "Q1" }, marksOverride: 0.1 },
    { ...createQuestionRecord("mcq"), prompt: { text: "Q2" }, marksOverride: 0.2 },
    { ...createQuestionRecord("mcq"), prompt: { text: "Q3" }, marksOverride: 0.25 },
  ];
  const res = calculateSectionMarks(sec);
  assert.equal(res.calculatedAttemptMarks, 0.55);
  assert.equal(formatMarksNumber(0.3), "0.3");
});

test("8. Explicit zero marks override is preserved (not treated as missing)", () => {
  const sec = createQuestionSection("short-answer", { defaultMarksPerQuestion: 2 });
  sec.questions = [
    { ...createQuestionRecord("short-answer"), prompt: { text: "Bonus Q" }, marksOverride: 0 },
  ];
  const res = calculateSectionMarks(sec);
  assert.equal(res.questionResults[0].marksSource, "override");
  assert.equal(res.questionResults[0].unitMarks, 0);
  assert.equal(res.calculatedAttemptMarks, 0);
});

test("9. Individual marks overrides combine cleanly with section defaults", () => {
  const sec = createQuestionSection("short-answer", { defaultMarksPerQuestion: 2 });
  sec.questions = [
    { ...createQuestionRecord("short-answer"), prompt: { text: "Q1" }, marksOverride: null },
    { ...createQuestionRecord("short-answer"), prompt: { text: "Q2" }, marksOverride: 5 },
  ];
  const res = calculateSectionMarks(sec);
  assert.equal(res.calculatedAttemptMarks, 7);
  assert.equal(res.expression, "2 + 5 = 7");
});

test("10. Matching-column scoring counts left-column items without double counting", () => {
  const sec = createQuestionSection("match-columns", { defaultMarksPerQuestion: 1 });
  const q = createQuestionRecord("match-columns");
  if (q.type !== "match-columns") throw new Error("Expected match-columns");
  q.prompt = { text: "Match the following" };
  q.leftItems = Array.from({ length: 5 }, (_, i) => ({
    id: `l-${i}`,
    content: { text: `Left ${i + 1}` },
  }));
  q.rightItems = Array.from({ length: 5 }, (_, i) => ({
    id: `r-${i}`,
    content: { text: `Right ${i + 1}` },
  }));
  sec.questions = [q];

  const res = calculateSectionMarks(sec);
  assert.equal(res.scoringItemCount, 5);
  assert.equal(res.calculatedAttemptMarks, 5);
  assert.equal(res.expression, "1 × 5 = 5");
});

test("11. Invalid attempt counts produce ATTEMPT_EXCEEDS_AVAILABLE without mutating section", () => {
  const sec = createQuestionSection("short-answer", {
    defaultMarksPerQuestion: 2,
    questionsToAttempt: 5,
  });
  sec.questions = [
    { ...createQuestionRecord("short-answer"), prompt: { text: "Only Q1" } },
  ];
  const res = calculateSectionMarks(sec);
  assert.equal(res.status, "invalid");
  assert.equal(res.calculatedAttemptMarks, null);
  assert.equal(sec.questionsToAttempt, 5);
  assert.ok(
    res.issues.some((i) => i.code === "ATTEMPT_EXCEEDS_AVAILABLE")
  );
});

test("12. Manual full-marks mismatch reports difference without overwriting manual marks", () => {
  const doc = createEnglishSamplePaper(); // calculated = 15
  doc.exam.manualFullMarks = 20;
  const res = calculatePaperMarks(doc);
  assert.equal(res.fullMarksMode, "manual");
  assert.equal(res.calculatedFullMarks, 15);
  assert.equal(res.effectiveDisplayedFullMarks, 20);
  assert.equal(res.manualDifference, 5);
  assert.ok(res.issues.some((i) => i.code === "MANUAL_MARKS_MISMATCH"));
});

test("13. Passing marks validation checks against known effective full marks", () => {
  const doc = createEnglishSamplePaper(); // calculated = 15
  doc.exam.passingMarks = 20;
  const invalidRes = calculatePaperMarks(doc);
  assert.equal(invalidRes.passingMarksValid, false);
  assert.ok(
    invalidRes.issues.some((i) => i.code === "PASSING_MARKS_EXCEED_TOTAL")
  );

  doc.exam.passingMarks = 6;
  const validRes = calculatePaperMarks(doc);
  assert.equal(validRes.passingMarksValid, true);
});

test("14. Undo/Redo recalculates marks deterministically", () => {
  const doc = createEnglishSamplePaper(); // 15 marks
  let history = createInitialHistoryState(doc);
  assert.equal(calculatePaperMarks(history.present).calculatedFullMarks, 15);

  const extraQ = {
    ...createQuestionRecord("long-answer"),
    prompt: { text: "Extra 5-mark question" },
    marksOverride: 5,
  };
  history = questionPaperHistoryReducer(history, {
    type: "ADD_QUESTION",
    sectionId: doc.sections[5].id,
    question: extraQ,
  });
  assert.equal(calculatePaperMarks(history.present).calculatedFullMarks, 20);

  history = questionPaperHistoryReducer(history, { type: "UNDO" });
  assert.equal(calculatePaperMarks(history.present).calculatedFullMarks, 15);

  history = questionPaperHistoryReducer(history, { type: "REDO" });
  assert.equal(calculatePaperMarks(history.present).calculatedFullMarks, 20);
});

test("15. Invalid numeric input produces structured validation errors", () => {
  const doc = createBlankQuestionPaper();
  doc.sections[0].defaultMarksPerQuestion = -5;
  doc.sections[0].questions[0].prompt = { text: "Q1" };
  doc.exam.manualFullMarks = -10;
  doc.exam.passingMarks = -1;

  const res = calculatePaperMarks(doc);
  assert.equal(res.status, "invalid");
  assert.ok(res.issues.some((i) => i.code === "INVALID_SECTION_MARKS"));
  assert.ok(res.issues.some((i) => i.code === "INVALID_MANUAL_MARKS"));
  assert.ok(res.issues.some((i) => i.code === "INVALID_PASSING_MARKS"));
});
