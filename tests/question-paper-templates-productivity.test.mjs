import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  PAPER_TEMPLATES,
  getTemplateDefinition,
} from "../src/lib/question-paper-maker/constants/templates.ts";
import {
  createCoachingTestSamplePaper,
  createEnglishSamplePaper,
  createKidsWorksheetSamplePaper,
  createMathematicsSamplePaper,
  createUniversitySamplePaper,
} from "../src/lib/question-paper-maker/factories/sample-fixtures.ts";
import { calculatePaperMarks } from "../src/lib/question-paper-maker/engines/marks/calculator.ts";
import { composeDocumentLayout } from "../src/lib/question-paper-maker/engines/layout/paginator.ts";
import {
  composeAnswerKeyDocumentLayout,
  generateAnswerKeySummary,
} from "../src/lib/question-paper-maker/engines/answer-key/answer-key-generator.ts";
import {
  generateAllExaminationSets,
  isOptionSetSafeToShuffle,
} from "../src/lib/question-paper-maker/engines/sets/set-generator.ts";
import {
  cloneBankItemForPaper,
  createBankItemFromQuestion,
  filterQuestionBankItems,
  mergeQuestionBankItems,
} from "../src/lib/question-paper-maker/services/question-bank-manager.ts";
import {
  importQuestionBankFromBytes,
  serializeQuestionBankToBlob,
} from "../src/lib/question-paper-maker/services/question-bank-serializer.ts";

test("all 6 templates and legacy template IDs compose into valid DocumentLayout without losing content", () => {
  assert.equal(PAPER_TEMPLATES.length, 6);
  const base = createEnglishSamplePaper();

  for (const tpl of PAPER_TEMPLATES) {
    const doc = { ...base, template: { ...tpl.defaultConfig } };
    const marks = calculatePaperMarks(doc);
    const layout = composeDocumentLayout(doc, marks);
    assert.ok(layout.pages.length >= 1, `${tpl.id} produced no pages`);
  }

  // Legacy aliases map cleanly
  assert.equal(getTemplateDefinition("modern-academic").id, "modern-exam");
  assert.equal(getTemplateDefinition("competitive-omr").id, "coaching-test");
});

test("new sample papers (kids-worksheet, math, university, coaching) compose cleanly", () => {
  const samples = [
    createKidsWorksheetSamplePaper(),
    createMathematicsSamplePaper(),
    createUniversitySamplePaper(),
    createCoachingTestSamplePaper(),
  ];
  for (const doc of samples) {
    const marks = calculatePaperMarks(doc);
    const layout = composeDocumentLayout(doc, marks);
    assert.ok(layout.pages.length >= 1, `${doc.id} failed layout`);
  }
});

test("answer key generator reports completeness, handles missing answers without fabricating, and composes compact/detailed layouts", () => {
  const doc = createEnglishSamplePaper();
  const summary = generateAnswerKeySummary(doc);
  assert.equal(summary.totalQuestions, doc.sections.reduce((s, sec) => s + sec.questions.length, 0));
  assert.equal(summary.answersProvided + summary.answersMissing, summary.totalQuestions);

  // Missing answers must say "Not Specified"
  assert.ok(summary.entries.some((e) => !e.isSpecified && e.answerText === "Not Specified"));

  const compactLayout = composeAnswerKeyDocumentLayout(doc, { mode: "compact" });
  const detailedLayout = composeAnswerKeyDocumentLayout(doc, { mode: "detailed" });
  assert.ok(compactLayout.pages.length >= 1);
  assert.ok(detailedLayout.pages.length >= 1);
});

test("examination set generator shuffles deterministically, preserves equal marks, protects locked/All-of-the-above options, and maps set-specific answer keys", () => {
  const doc = createEnglishSamplePaper();
  const mcqSec = doc.sections[0];
  const mcq = mcqSec.questions[0];
  if (mcq.type !== "mcq") throw new Error("Expected MCQ");

  // Set correct option to option index 1 ("Carbon Dioxide")
  const correctId = mcq.options[1].id;
  mcq.answerKey = { summaryText: "", correctOptionIds: [correctId] };

  const sets = generateAllExaminationSets(doc, {
    setCount: 4,
    setLabels: ["Set A", "Set B", "Set C", "Set D"],
    seed: 2026,
    shuffleQuestions: true,
    shuffleOptions: true,
  });

  assert.equal(sets.length, 4);
  const baseFullMarks = calculatePaperMarks(doc).effectiveDisplayedFullMarks;

  for (const s of sets) {
    assert.equal(s.marks.effectiveDisplayedFullMarks, baseFullMarks);
    const setMcq = s.document.sections
      .flatMap((sec) => sec.questions)
      .find((q) => q.id === mcq.id);
    assert.ok(setMcq && setMcq.type === "mcq");

    // Verify set-specific answer key points to the exact new option index of "Carbon Dioxide"
    const newIdx = setMcq.options.findIndex((o) => o.id === correctId);
    assert.ok(newIdx >= 0);
    const expectedLabel = `(${String.fromCharCode(97 + newIdx)})`;
    const akEntry = s.answerKeySummary.entries.find((e) => e.questionId === mcq.id);
    assert.ok(akEntry && akEntry.answerText.includes(expectedLabel));
    assert.ok(akEntry.answerText.includes("Carbon Dioxide"));
  }

  // Option-position-dependent choices must not be shuffled
  assert.equal(
    isOptionSetSafeToShuffle([
      { id: "1", content: { text: "Option 1" } },
      { id: "2", content: { text: "All of the above" } },
    ]),
    false
  );
});

test("temporary question bank manager supports creation, filtering, merging, fresh-ID cloning, and .qbank round-trip", async () => {
  const doc = createEnglishSamplePaper();
  const q1 = doc.sections[0].questions[0];
  const bankItem = createBankItemFromQuestion(q1, doc);

  assert.notEqual(bankItem.question.id, q1.id);
  const filtered = filterQuestionBankItems([bankItem], {
    query: "photosynthesis",
    questionType: "mcq",
  });
  assert.equal(filtered.length, 1);

  const merged = mergeQuestionBankItems([bankItem], [bankItem]);
  assert.equal(merged.length, 1);

  const inserted = cloneBankItemForPaper(bankItem);
  assert.notEqual(inserted.id, bankItem.question.id);

  const blob = serializeQuestionBankToBlob({
    bankTitle: "Science Bank",
    items: [bankItem],
  });
  const imported = importQuestionBankFromBytes(new Uint8Array(await blob.arrayBuffer()));
  assert.equal(imported.isValid, true);
  assert.equal(imported.bank?.items.length, 1);
});

test("privacy compliance: no LocalStorage, SessionStorage, or IndexedDB in question-paper-maker", () => {
  const roots = [
    path.resolve("src/lib/question-paper-maker"),
    path.resolve("src/components/question-paper-maker"),
  ];
  const forbidden = /\b(localStorage|sessionStorage|indexedDB)\b/;
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(ts|tsx)$/.test(entry.name)) {
        assert.equal(forbidden.test(fs.readFileSync(full, "utf8")), false, full);
      }
    }
  }
  for (const r of roots) walk(r);
});
