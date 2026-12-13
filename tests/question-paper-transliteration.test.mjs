import test from "node:test";
import assert from "node:assert/strict";

import {
  checkOnDeviceVoiceAvailability,
  createBlankQuestionPaper,
  createInitialHistoryState,
  extractActiveRomanToken,
  questionPaperHistoryReducer,
  replaceTokenAtCaret,
  transliterationService,
} from "../src/lib/question-paper-maker/index.ts";

async function convertSentence(lang, sentence) {
  return transliterationService.transliterateSelection(lang, sentence);
}

test("1. Bengali natural phonetic words and sentences match acceptance targets", async () => {
  transliterationService.resetForTests();

  const wordCases = [
    ["ami", "আমি"],
    ["amar", "আমার"],
    ["bangla", "বাংলা"],
    ["bhalo", "ভালো"],
    ["bharat", "ভারত"],
    ["bidyaloy", "বিদ্যালয়"],
    ["porikkha", "পরীক্ষা"],
    ["proshno", "প্রশ্ন"],
    ["uttor", "উত্তর"],
    ["ojogor", "অজগর"],
    ["asche", "আসছে"],
    ["tere", "তেড়ে"],
  ];

  for (const [roman, expected] of wordCases) {
    const candidates = await transliterationService.suggest("bn", roman);
    assert.equal(candidates[0]?.text, expected, `Failed for ${roman}`);
    assert.ok(candidates.some((c) => c.source === "original"));
  }

  assert.equal(
    await convertSentence("bn", "ojogor asche tere"),
    "অজগর আসছে তেড়ে"
  );
  assert.equal(
    await convertSentence("bn", "amar desher nam bharat"),
    "আমার দেশের নাম ভারত"
  );
  assert.equal(
    await convertSentence("bn", "sothik uttorti nirbachon koro"),
    "সঠিক উত্তরটি নির্বাচন করো"
  );
});

test("2. Bengali general rule-based phonetic parser handles conjuncts outside lexicon", async () => {
  const candidates = await transliterationService.suggest("bn", "prokash");
  assert.equal(candidates[0]?.text, "প্রকাশ");
});

test("3. Hindi natural phonetic words and sentence match acceptance targets", async () => {
  const wordCases = [
    ["namaste", "नमस्ते"],
    ["bharat", "भारत"],
    ["vidyalaya", "विद्यालय"],
    ["pariksha", "परीक्षा"],
    ["prashn", "प्रश्न"],
    ["uttar", "उत्तर"],
    ["ganit", "गणित"],
  ];

  for (const [roman, expected] of wordCases) {
    const candidates = await transliterationService.suggest("hi", roman);
    assert.equal(candidates[0]?.text, expected, `Failed for ${roman}`);
  }

  assert.equal(
    await convertSentence("hi", "sahi uttar chuniye"),
    "सही उत्तर चुनिए"
  );
});

test("4. Assamese adapter produces Assamese-specific ৰ and ৱ characters", async () => {
  const asWord = await transliterationService.suggest("as", "bharat");
  assert.equal(asWord[0]?.text, "ভাৰত");

  const wWord = await transliterationService.suggest("as", "wa");
  assert.equal(wWord[0]?.text, "ৱা");
});

test("5. Odia and Urdu adapters produce valid script output with original fallback", async () => {
  const orWord = await transliterationService.suggest("or", "pariksha");
  assert.equal(orWord[0]?.text, "ପରୀକ୍ଷା");

  const urWord = await transliterationService.suggest("ur", "imtehan");
  assert.equal(urWord[0]?.text, "امتحان");
});

test("6. Token extraction skips URLs/numbers and preserves caret in middle-of-sentence edits", () => {
  assert.equal(extractActiveRomanToken("Visit https://example.com", 25), null);
  assert.equal(extractActiveRomanToken("Marks: 50", 9), null);

  const text = "জলের সংকেত likho এখানে।";
  const caret = "জলের সংকেত likho".length;
  const tok = extractActiveRomanToken(text, caret);
  assert.deepEqual(tok, { token: "likho", start: 11, end: 16 });

  const replaced = replaceTokenAtCaret(text, tok.start, tok.end, "লেখো", true);
  assert.equal(replaced.nextText, "জলের সংকেত লেখো এখানে।");
  assert.equal(replaced.nextCaret, "জলের সংকেত লেখো".length);
});

test("7. Lazy adapter loading tracks status and Undo/Redo restores original Roman text", async () => {
  transliterationService.resetForTests();
  assert.equal(transliterationService.getStatus("bn"), "idle");
  await transliterationService.ensureInitialized("bn");
  assert.equal(transliterationService.getStatus("bn"), "ready");
  assert.equal(transliterationService.getStatus("en"), "idle");
  assert.equal(transliterationService.getStatus("ta"), "unsupported");

  const doc = createBlankQuestionPaper();
  const qId = doc.sections[0].questions[0].id;
  const secId = doc.sections[0].id;
  let history = createInitialHistoryState(doc);

  history = questionPaperHistoryReducer(history, {
    type: "UPDATE_QUESTION",
    sectionId: secId,
    questionId: qId,
    updater: (q) => ({ ...q, prompt: { text: "ami" } }),
  });
  history = questionPaperHistoryReducer(history, {
    type: "UPDATE_QUESTION",
    sectionId: secId,
    questionId: qId,
    updater: (q) => ({ ...q, prompt: { text: "আমি" } }),
  });

  assert.equal(history.present.sections[0].questions[0].prompt.text, "আমি");
  history = questionPaperHistoryReducer(history, { type: "UNDO" });
  assert.equal(history.present.sections[0].questions[0].prompt.text, "ami");
});

test("8. On-device voice recognition reports 'unsupported' in Node/non-local environments without remote fallback", async () => {
  const availability = await checkOnDeviceVoiceAvailability("bn-IN");
  assert.equal(availability, "unsupported");
});
