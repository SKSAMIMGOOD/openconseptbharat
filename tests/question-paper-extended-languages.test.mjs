import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  LANGUAGE_REGISTRY,
  getExtendedLanguages,
  getLanguageDefinition,
} from "../src/lib/question-paper-maker/constants/languages.ts";
import { getUiDictionary } from "../src/lib/question-paper-maker/languages/ui-dictionary.ts";
import {
  getLocalizedDefaultSectionInstruction,
  getPaperLabels,
} from "../src/lib/question-paper-maker/languages/paper-labels.ts";
import {
  formatLocalizedNumber,
  parseRegionalNumber,
} from "../src/lib/question-paper-maker/languages/numerals.ts";
import { formatMcqOptionLabel } from "../src/lib/question-paper-maker/languages/numbering.ts";
import {
  detectDocumentScripts,
  getRecommendedFontsForLanguage,
} from "../src/lib/question-paper-maker/languages/font-manager.ts";
import { transliterationService } from "../src/lib/question-paper-maker/engines/transliteration/service.ts";
import {
  createGujaratiSamplePaper,
  createKannadaSamplePaper,
  createMalayalamSamplePaper,
  createMarathiSamplePaper,
  createNepaliSamplePaper,
  createPunjabiSamplePaper,
  createSanskritSamplePaper,
  createTamilSamplePaper,
  createTeluguSamplePaper,
} from "../src/lib/question-paper-maker/factories/sample-fixtures.ts";
import { calculatePaperMarks } from "../src/lib/question-paper-maker/engines/marks/calculator.ts";
import { composeDocumentLayout } from "../src/lib/question-paper-maker/engines/layout/paginator.ts";
import { generateAnswerKeySummary } from "../src/lib/question-paper-maker/engines/answer-key/answer-key-generator.ts";
import { serializeProjectToBlob } from "../src/lib/question-paper-maker/services/project-serializer.ts";
import { importProjectFromBytes } from "../src/lib/question-paper-maker/services/project-importer.ts";

test("all 15 languages are active in registry and Devanagari languages reuse shared font resources", () => {
  assert.equal(LANGUAGE_REGISTRY.length, 15);
  const extended = getExtendedLanguages();
  assert.equal(extended.length, 9);

  for (const lang of LANGUAGE_REGISTRY) {
    assert.equal(lang.capabilities.interfaceTranslation, true, `${lang.id} UI`);
    assert.equal(lang.capabilities.paperRendering, true, `${lang.id} paper`);
    assert.ok(lang.fontConfig.fontResourceIds.length > 0, `${lang.id} font`);
    if (lang.id !== "en") {
      assert.equal(lang.capabilities.transliteration, "available", `${lang.id} translit`);
    }
  }

  // Shared Devanagari font reuse
  assert.equal(
    getLanguageDefinition("mr").fontConfig.primaryFontFamily,
    "Noto Sans Devanagari"
  );
  assert.equal(
    getLanguageDefinition("sa").fontConfig.primaryFontFamily,
    "Noto Sans Devanagari"
  );
  assert.equal(
    getLanguageDefinition("ne").fontConfig.primaryFontFamily,
    "Noto Sans Devanagari"
  );
  assert.ok(getRecommendedFontsForLanguage("ta").some((f) => f.family === "Noto Sans Tamil"));
});

test("interface and paper localization dictionaries cover all 9 extended languages", () => {
  const extendedIds = ["ta", "te", "mr", "gu", "kn", "ml", "pa", "sa", "ne"];
  for (const id of extendedIds) {
    const ui = getUiDictionary(id);
    assert.ok(ui.appTitle.length > 0);
    assert.notEqual(ui.appTitle, "Question Paper Maker", `${id} should have localized appTitle`);

    const paper = getPaperLabels(id);
    assert.ok(paper.subject.length > 0);
    assert.ok(paper.fullMarks.length > 0);

    const mcqInstr = getLocalizedDefaultSectionInstruction(id, "mcq");
    assert.ok(mcqInstr.length > 0);
  }
});

test("regional numeral formatting and input normalization work for all extended scripts", () => {
  assert.equal(formatLocalizedNumber(25, "ta", "native"), "௨௫");
  assert.equal(formatLocalizedNumber(25, "te", "native"), "౨౫");
  assert.equal(formatLocalizedNumber(25, "gu", "native"), "૨૫");
  assert.equal(formatLocalizedNumber(25, "kn", "native"), "೨೫");
  assert.equal(formatLocalizedNumber(25, "ml", "native"), "൨൫");
  assert.equal(formatLocalizedNumber(25, "pa", "native"), "੨੫");
  assert.equal(formatLocalizedNumber(25, "mr", "native"), "२५");

  assert.equal(parseRegionalNumber("௨௫").value, 25);
  assert.equal(parseRegionalNumber("౨౫").value, 25);
  assert.equal(parseRegionalNumber("૨૫").value, 25);
  assert.equal(parseRegionalNumber("೨೫").value, 25);
  assert.equal(parseRegionalNumber("൨൫").value, 25);
  assert.equal(parseRegionalNumber("੨੫").value, 25);

  assert.equal(
    formatMcqOptionLabel({ indexZeroBased: 0, style: "localized", languageId: "ta" }),
    "அ"
  );
});

test("offline phonetic transliteration adapters produce expected outputs for all 9 extended languages", async () => {
  const cases = [
    ["ta", "vanakkam", "வணக்கம்"],
    ["te", "namaskaram", "నమస్కారం"],
    ["mr", "namaskar", "नमस्कार"],
    ["gu", "namaste", "નમસ્તે"],
    ["kn", "namaskara", "ನಮಸ್ಕಾರ"],
    ["ml", "namaskaram", "നമസ്കാരം"],
    ["pa", "sat", "ਸਤਿ"],
    ["pa", "sri", "ਸ੍ਰੀ"],
    ["pa", "akal", "ਅਕਾਲ"],
    ["sa", "vidya", "विद्या"],
    ["ne", "namaste", "नमस्ते"],
  ];

  for (const [lang, input, expected] of cases) {
    const candidates = await transliterationService.suggest(lang, input);
    assert.ok(
      candidates.some((c) => c.text === expected),
      `${lang} "${input}" expected "${expected}", got ${JSON.stringify(candidates)}`
    );
  }
});

test("all 9 extended-language sample papers compose cleanly, detect scripts, generate answer keys, and round-trip via .qpaper", async () => {
  const samples = [
    createTamilSamplePaper(),
    createTeluguSamplePaper(),
    createMarathiSamplePaper(),
    createGujaratiSamplePaper(),
    createKannadaSamplePaper(),
    createMalayalamSamplePaper(),
    createPunjabiSamplePaper(),
    createSanskritSamplePaper(),
    createNepaliSamplePaper(),
  ];

  for (const doc of samples) {
    const marks = calculatePaperMarks(doc);
    const layout = composeDocumentLayout(doc, marks);
    assert.ok(layout.pages.length >= 1, `${doc.id} failed layout`);

    const scripts = detectDocumentScripts(doc);
    assert.ok(scripts.size >= 2, `${doc.id} should detect Latn + regional script`);

    const ak = generateAnswerKeySummary(doc);
    assert.equal(ak.totalQuestions, 6);

    const blob = await serializeProjectToBlob(doc, new Map());
    const imported = await importProjectFromBytes(new Uint8Array(await blob.arrayBuffer()));
    assert.equal(imported.isValid, true);
    assert.equal(imported.document?.languageConfig.paperLanguage, doc.languageConfig.paperLanguage);
  }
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
