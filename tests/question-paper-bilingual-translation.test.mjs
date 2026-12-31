import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  calculatePaperMarks,
  clearDocumentTranslations,
  composeAnswerKeyDocumentLayout,
  composeDocumentLayout,
  createBlankQuestionPaper,
  createEnglishSamplePaper,
  createQuestionRecord,
  createQuestionSection,
  generateAnswerKeySummary,
  generateExaminationSetDocument,
  importProjectFromFile,
  isNonTranslatableSymbolicText,
  protectTranslatableText,
  questionPaperHistoryReducer,
  restoreAndValidateProtectedText,
  serializeProjectToBlob,
  translateEntirePaper,
  translateQuestionInDocument,
  translateSectionInDocument,
  translationService,
  updateRichContentPrimaryText,
  updateRichContentSecondaryText,
  createInitialHistoryState,
} from "../src/lib/question-paper-maker/index.ts";

function installMockTranslatorProvider(options = {}) {
  const { corruptToken = false, delayMs = 0 } = options;
  translationService.setCustomProvider({
    id: "custom-provider",
    label: "Mock Local Translator",
    async checkAvailability(src, tgt) {
      if (src === tgt) {
        return { availability: "unsupported", providerId: "none", reason: "Same language" };
      }
      if (tgt === "sa") {
        return {
          availability: "unsupported",
          providerId: "none",
          reason: "Sanskrit pair unsupported in mock",
        };
      }
      return { availability: "available", providerId: "custom-provider" };
    },
    async translateText(text, _src, tgt, opts) {
      if (delayMs > 0) {
        await new Promise((r) => setTimeout(r, delayMs));
      }
      if (opts?.signal?.aborted) {
        throw new DOMException("Aborted", "AbortError");
      }
      if (corruptToken) {
        return text.replace(/\[\[QPM0\]\]/g, "CORRUPTED");
      }
      const prefix = tgt === "hi" ? "[HI]" : tgt === "bn" ? "[BN]" : `[${tgt.toUpperCase()}]`;
      return `${prefix} ${text}`;
    },
  });
}

test("1. Protected tokens preserve math, HCF/LCM, LaTeX, formulas, and reject corrupted output", () => {
  const input = "If HCF(306, 657) = 9, find $x^2 + 1$ and H2O at https://example.com ___";
  const { maskedText, tokens } = protectTranslatableText(input);
  assert.ok(tokens.length >= 4);
  assert.ok(!maskedText.includes("HCF(306, 657)"));
  assert.ok(!maskedText.includes("$x^2 + 1$"));
  assert.ok(!maskedText.includes("https://example.com"));

  const restored = restoreAndValidateProtectedText(`[HI] ${maskedText}`, tokens);
  assert.equal(restored.ok, true);
  assert.ok(restored.text.includes("HCF(306, 657)"));
  assert.ok(restored.text.includes("$x^2 + 1$"));
  assert.ok(restored.text.includes("H2O"));
  assert.ok(restored.text.includes("https://example.com"));

  const corrupted = restoreAndValidateProtectedText(
    maskedText.replace("[[QPM0]]", "BROKEN"),
    tokens
  );
  assert.equal(corrupted.ok, false);
  assert.ok(corrupted.reason);
});

test("2. Pure numerical and symbolic MCQ options are skipped from translation", () => {
  assert.equal(isNonTranslatableSymbolicText("42"), true);
  assert.equal(isNonTranslatableSymbolicText("9.8 m/s²"), true);
  assert.equal(isNonTranslatableSymbolicText("$x^2 + y^2$"), true);
  assert.equal(isNonTranslatableSymbolicText("New Delhi"), false);
});

test("3. Native Browser Translator API degrades gracefully when unavailable in Node/unsupported browsers", async () => {
  translationService.setCustomProvider(null);
  const avail = await translationService.checkAvailability("en", "hi");
  assert.equal(avail.availability, "unsupported");
  assert.ok(avail.reason);
});

test("4. Individual question, section, and entire-paper translation cover all 16 question types and preserve institution name", async () => {
  installMockTranslatorProvider();
  try {
    const doc = createBlankQuestionPaper();
    doc.institution.name = "St. Xavier's High School";
    doc.exam.examinationName = "Annual Examination";
    doc.exam.subject = "Science & Math";
    doc.exam.generalInstructions = ["All questions are compulsory."];

    const allTypes = [
      "mcq",
      "fill-in-blanks",
      "true-false",
      "match-columns",
      "short-answer",
      "long-answer",
      "multiple-correct",
      "assertion-reason",
      "comprehension",
      "numerical",
      "image-based",
      "diagram",
      "arrange-order",
      "one-word",
      "case-study",
      "custom",
    ];

    const sec = createQuestionSection("mcq", { customTitle: "Part A" });
    sec.questions = allTypes.map((t, idx) => {
      const q = createQuestionRecord(t);
      q.prompt.text = `Sample ${t} question ${idx + 1}`;
      if ("options" in q && q.options) {
        q.options[0].content.text = "New Delhi";
        if (q.options[1]) q.options[1].content.text = "42"; // numerical option
      }
      if (q.type === "assertion-reason") {
        q.assertion.text = "Earth revolves around the Sun.";
        q.reason.text = "Gravitational force provides centripetal force.";
      } else if (q.type === "comprehension") {
        q.passageTitle = "Solar System";
        q.passage.text = "The Sun is at the center.";
      } else if (q.type === "case-study") {
        q.caseTitle = "Water Conservation";
        q.caseText.text = "Rainwater harvesting saves water.";
      }
      return q;
    });
    doc.sections = [sec];

    // Single question translation
    const singleRes = await translateQuestionInDocument({
      document: doc,
      sectionId: sec.id,
      questionId: sec.questions[0].id,
      sourceLanguage: "en",
      targetLanguage: "hi",
    });
    assert.equal(singleRes.summary.status, "completed");
    assert.ok(singleRes.updatedDocument.sections[0].questions[0].prompt.secondaryText?.startsWith("[HI]"));
    // Numerical option "42" should not be duplicated
    assert.equal(singleRes.updatedDocument.sections[0].questions[0].options[1].content.secondaryText, "");

    // Section translation
    const secRes = await translateSectionInDocument({
      document: doc,
      sectionId: sec.id,
      sourceLanguage: "en",
      targetLanguage: "bn",
    });
    assert.equal(secRes.summary.status, "completed");
    assert.ok(secRes.updatedDocument.sections[0].secondaryCustomTitle?.startsWith("[BN]"));

    // Entire paper translation
    const fullRes = await translateEntirePaper({
      document: doc,
      sourceLanguage: "en",
      targetLanguage: "hi",
    });
    assert.equal(fullRes.summary.status, "completed");
    assert.equal(fullRes.updatedDocument.institution.secondaryName, undefined);
    assert.ok(fullRes.updatedDocument.exam.secondaryExaminationName?.startsWith("[HI]"));
    assert.ok(fullRes.updatedDocument.exam.secondarySubject?.startsWith("[HI]"));
    for (const q of fullRes.updatedDocument.sections[0].questions) {
      assert.ok(q.prompt.secondaryText?.startsWith("[HI]"), `Missing translation for ${q.type}`);
    }
  } finally {
    translationService.setCustomProvider(null);
  }
});

test("5. Translate Missing Content skips manually-edited fields and source-update marks outdated without overwriting", async () => {
  installMockTranslatorProvider();
  try {
    const doc = createEnglishSamplePaper();
    const q0 = doc.sections[0].questions[0];
    // Manually edit Q1 secondary text
    q0.prompt = updateRichContentSecondaryText(q0.prompt, "Manual Hindi Edit", "hi");

    const missingRes = await translateEntirePaper({
      document: doc,
      sourceLanguage: "en",
      targetLanguage: "hi",
      mode: "missing-only",
    });
    assert.equal(
      missingRes.updatedDocument.sections[0].questions[0].prompt.secondaryText,
      "Manual Hindi Edit"
    );
    assert.equal(
      missingRes.updatedDocument.sections[0].questions[0].prompt.translationMeta?.status,
      "manually-edited"
    );

    // Edit primary text -> marks source-updated while preserving secondaryText
    const updatedPrompt = updateRichContentPrimaryText(
      missingRes.updatedDocument.sections[0].questions[0].prompt,
      "Modified primary question text"
    );
    assert.equal(updatedPrompt.secondaryText, "Manual Hindi Edit");
    assert.equal(updatedPrompt.translationMeta?.status, "source-updated");
  } finally {
    translationService.setCustomProvider(null);
  }
});

test("6. Cancellation mid-batch preserves completed translations", async () => {
  installMockTranslatorProvider({ delayMs: 15 });
  try {
    const doc = createEnglishSamplePaper();
    const controller = new AbortController();
    let count = 0;
    const res = await translateEntirePaper({
      document: doc,
      sourceLanguage: "en",
      targetLanguage: "hi",
      signal: controller.signal,
      onProgress: (info) => {
        if (info.stage === "translating") {
          count += 1;
          if (count >= 2) controller.abort();
        }
      },
    });
    assert.equal(res.summary.status, "cancelled");
    assert.ok(res.summary.translatedCount >= 1);
  } finally {
    translationService.setCustomProvider(null);
  }
});

test("7. Bilingual layout, double-column pagination, display toggle, Answer Key, Exam Sets, .qpaper round-trip, and Undo/Redo", async () => {
  installMockTranslatorProvider();
  try {
    const doc = createEnglishSamplePaper();
    doc.pageLayout.columnMode = "double";
    const translated = (
      await translateEntirePaper({
        document: doc,
        sourceLanguage: "en",
        targetLanguage: "hi",
      })
    ).updatedDocument;

    translated.languageConfig.bilingual = {
      enabled: true,
      secondaryLanguage: "hi",
      displayOrder: "primary-first",
      secondaryFontScale: 0.95,
      secondarySpacingMm: 1.0,
    };

    const marks = calculatePaperMarks(translated);
    const layout = composeDocumentLayout(translated, marks);
    assert.equal(layout.bilingualEnabled, true);
    assert.ok(layout.pages.length >= 1);
    const qBlocks = layout.pages.flatMap((p) =>
      p.blocks.filter((b) => b.kind === "question")
    );
    assert.ok(qBlocks.some((qb) => qb.secondaryPromptLines && qb.secondaryPromptLines.length > 0));

    // Disabling bilingual hides secondary blocks without deleting data
    const disabledDoc = {
      ...translated,
      languageConfig: {
        ...translated.languageConfig,
        bilingual: { ...translated.languageConfig.bilingual, enabled: false },
      },
    };
    const disabledLayout = composeDocumentLayout(disabledDoc, marks);
    assert.equal(disabledLayout.bilingualEnabled, false);
    const disabledQBlocks = disabledLayout.pages.flatMap((p) =>
      p.blocks.filter((b) => b.kind === "question")
    );
    assert.ok(disabledQBlocks.every((qb) => !qb.secondaryPromptLines));
    assert.ok(disabledDoc.sections[0].questions[0].prompt.secondaryText);

    // Answer key & marks remain unchanged
    const akSummary = generateAnswerKeySummary(translated);
    const akLayout = composeAnswerKeyDocumentLayout(translated);
    assert.equal(akSummary.totalQuestions, marks.totalPopulatedQuestions);
    assert.ok(akLayout.pages.length >= 1);

    // Exam set shuffling preserves bilingual content
    const setB = generateExaminationSetDocument(translated, {
      setLabel: "Set B",
      setIndex: 1,
      seed: 12345,
      shuffleQuestions: true,
      shuffleOptions: true,
    });
    assert.ok(setB.sections[0].questions[0].prompt.secondaryText);

    // .qpaper serialization & import round-trip
    const blob = await serializeProjectToBlob(translated, new Map());
    const file = new File([blob], "bilingual.qpaper", { type: "application/json" });
    const imported = await importProjectFromFile(file);
    assert.equal(imported.isValid, true);
    assert.equal(imported.document.languageConfig.bilingual?.enabled, true);
    assert.equal(
      imported.document.sections[0].questions[0].prompt.secondaryText,
      translated.sections[0].questions[0].prompt.secondaryText
    );

    // Undo / Redo single transaction for batch translation
    let hist = createInitialHistoryState(doc);
    hist = questionPaperHistoryReducer(hist, {
      type: "APPLY_DOCUMENT_PATCH",
      updater: () => translated,
    });
    assert.ok(hist.present.sections[0].questions[0].prompt.secondaryText);
    hist = questionPaperHistoryReducer(hist, { type: "UNDO" });
    assert.equal(hist.present.sections[0].questions[0].prompt.secondaryText, undefined);
    hist = questionPaperHistoryReducer(hist, { type: "REDO" });
    assert.ok(hist.present.sections[0].questions[0].prompt.secondaryText);

    // Clear translations
    const cleared = clearDocumentTranslations(translated);
    assert.equal(cleared.sections[0].questions[0].prompt.secondaryText, undefined);
  } finally {
    translationService.setCustomProvider(null);
  }
});

test("8. Privacy compliance: no remote uploads or persistent storage in translation engine", () => {
  const translationDir = path.resolve(
    "src/lib/question-paper-maker/engines/translation"
  );
  const files = fs.readdirSync(translationDir);
  for (const file of files) {
    const content = fs.readFileSync(path.join(translationDir, file), "utf8");
    assert.ok(!/localStorage|sessionStorage|indexedDB|fetch\(/i.test(content), `Forbidden API in ${file}`);
  }
});
