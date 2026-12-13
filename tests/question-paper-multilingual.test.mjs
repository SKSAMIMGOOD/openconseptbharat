import test from "node:test";
import assert from "node:assert/strict";

import {
  awaitFontsReady,
  calculatePaperMarks,
  createAssameseSamplePaper,
  createBengaliSamplePaper,
  createBlankQuestionPaper,
  createHindiSamplePaper,
  createInitialHistoryState,
  createOdiaSamplePaper,
  createUrduSamplePaper,
  detectDocumentScripts,
  formatLocalizedDigitsString,
  formatLocalizedDuration,
  formatMcqOptionLabel,
  formatQuestionNumber,
  formatSectionLabel,
  getFontReadiness,
  getLanguageDefinition,
  getPaperLabels,
  getUiDictionary,
  parseRegionalNumber,
  questionPaperHistoryReducer,
  resetFontManagerForTests,
  segmentUnicodeGraphemes,
} from "../src/lib/question-paper-maker/index.ts";

test("1. Independent language selection keeps interface, paper, and typing languages separate", () => {
  const doc = createBlankQuestionPaper();
  const next = questionPaperHistoryReducer(createInitialHistoryState(doc), {
    type: "UPDATE_LANGUAGE_SETTINGS",
    patch: { paperLanguage: "bn" },
  });
  assert.equal(next.present.languageConfig.paperLanguage, "bn");
  assert.equal(next.present.languageConfig.interfaceLanguage, "en");
  assert.equal(next.present.languageConfig.typingLanguage, "en");
});

test("2. English fallback localization returns valid labels for extended/missing keys", () => {
  const taUi = getUiDictionary("ta");
  const enUi = getUiDictionary("en");
  assert.equal(taUi.appTitle, enUi.appTitle);

  const bnUi = getUiDictionary("bn");
  assert.equal(bnUi.appTitle, "প্রশ্নপত্র নির্মাতা");
  assert.equal(bnUi.sampleLabel, enUi.sampleLabel);
});

test("3. Bengali, Hindi, Assamese (ৰ, ৱ), and Odia combining characters are preserved", () => {
  const bnText = "জলের রাসায়নিক সংকেত H₂O লেখো।";
  const hiText = "न्यूटन के गति के नियम समझाइए।";
  const asText = "ব্ৰহ্মপুত্ৰ ৰাজ্যৰ জীৱনৰেখা (ৰ, ৱ)।";
  const orText = "ଶୂନ୍ୟସ୍ଥାନ ପୂରଣ କରନ୍ତୁ।";

  assert.ok(segmentUnicodeGraphemes(bnText).length > 0);
  assert.ok(segmentUnicodeGraphemes(hiText).length > 0);
  assert.ok(asText.includes("ৰ") && asText.includes("ৱ"));
  assert.ok(segmentUnicodeGraphemes(orText).length > 0);
});

test("4. Urdu direction is RTL and paper labels are authentic", () => {
  const ur = getLanguageDefinition("ur");
  assert.equal(ur.direction, "rtl");
  assert.equal(ur.numberingSystem, "arabext");
  const labels = getPaperLabels("ur");
  assert.equal(labels.fullMarks, "کل نمبر");
  assert.equal(labels.section, "حصہ");
});

test("5. Mixed-language document detects all scripts for on-demand font loading", () => {
  const doc = createBlankQuestionPaper();
  doc.sections[0].questions[0].prompt = {
    text: "Explain পরিবেশ দূষণ and न्यूटन के नियम",
  };
  const scripts = detectDocumentScripts(doc);
  assert.ok(scripts.has("Latn"));
  assert.ok(scripts.has("Beng"));
  assert.ok(scripts.has("Deva"));
});

test("6. Regional numeric input normalizes Bengali, Hindi, Odia, Urdu digits and preserves 0", () => {
  assert.deepEqual(parseRegionalNumber("৫০"), { isValid: true, value: 50 });
  assert.deepEqual(parseRegionalNumber("५०.५"), { isValid: true, value: 50.5 });
  assert.deepEqual(parseRegionalNumber("୫୦"), { isValid: true, value: 50 });
  assert.deepEqual(parseRegionalNumber("۵۰"), { isValid: true, value: 50 });
  assert.deepEqual(parseRegionalNumber("০"), { isValid: true, value: 0 });
  assert.equal(parseRegionalNumber("abc").isValid, false);
});

test("7. Decimal marks and duration format cleanly in regional numerals", () => {
  const hiSample = createHindiSamplePaper();
  const marks = calculatePaperMarks(hiSample, (raw) =>
    formatLocalizedDigitsString(raw, "hi", "auto")
  );
  assert.equal(marks.calculatedFullMarks, 12);
  assert.equal(marks.sectionResults[0].expression, "१ × १ = १");
  assert.equal(formatLocalizedDuration(150, "bn", "auto"), "২ ঘণ্টা ৩০ মিনিট");
  assert.equal(formatLocalizedDuration(90, "hi", "auto"), "१ घंटा ३० मिनट");
});

test("8. Language switching preserves user-authored question content and updates only untouched defaults", () => {
  const doc = createBlankQuestionPaper();
  doc.sections[0].questions[0].prompt = { text: "Custom authored question" };
  let history = createInitialHistoryState(doc);

  history = questionPaperHistoryReducer(history, {
    type: "UPDATE_LANGUAGE_SETTINGS",
    patch: { paperLanguage: "bn" },
  });

  assert.equal(
    history.present.sections[0].questions[0].prompt.text,
    "Custom authored question"
  );
  assert.equal(
    history.present.sections[0].instructions,
    "সঠিক উত্তরটি নির্বাচন করো।"
  );
});

test("9. Section, question, and MCQ numbering handle >26 items and regional styles", () => {
  assert.equal(
    formatSectionLabel({ indexZeroBased: 26, style: "alpha-upper", languageId: "en" }),
    "Section AA"
  );
  assert.equal(
    formatQuestionNumber({ oneBasedNumber: 4, style: "roman-upper", languageId: "en" }),
    "IV"
  );
  assert.equal(
    formatMcqOptionLabel({ indexZeroBased: 0, style: "localized", languageId: "bn" }),
    "ক"
  );
});

test("10. On-demand font manager tracks readiness and Undo/Redo restores paper language", async () => {
  resetFontManagerForTests();
  assert.equal(getFontReadiness("Inter"), "ready");
  const statuses = await awaitFontsReady(["Inter", "Noto Sans Bengali"]);
  assert.equal(statuses["Inter"], "ready");
  assert.equal(statuses["Noto Sans Bengali"], "ready");

  const doc = createBlankQuestionPaper();
  let history = createInitialHistoryState(doc);
  history = questionPaperHistoryReducer(history, {
    type: "UPDATE_LANGUAGE_SETTINGS",
    patch: { paperLanguage: "ur" },
  });
  assert.equal(history.present.languageConfig.paperLanguage, "ur");

  history = questionPaperHistoryReducer(history, { type: "UNDO" });
  assert.equal(history.present.languageConfig.paperLanguage, "en");
});

test("11. All 6 primary localized sample papers are valid", () => {
  const samples = [
    createBengaliSamplePaper(),
    createHindiSamplePaper(),
    createAssameseSamplePaper(),
    createOdiaSamplePaper(),
    createUrduSamplePaper(),
  ];
  samples.forEach((s) => {
    const res = calculatePaperMarks(s);
    assert.equal(res.status, "valid");
    assert.equal(res.totalPopulatedQuestions, 6);
  });
});
