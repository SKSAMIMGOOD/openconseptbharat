import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  createBlankQuestionPaper,
  createQuestionRecord,
  createQuestionSection,
} from "../src/lib/question-paper-maker/factories/document-factory.ts";
import { createEnglishSamplePaper } from "../src/lib/question-paper-maker/factories/sample-fixtures.ts";
import { calculatePaperMarks } from "../src/lib/question-paper-maker/engines/marks/calculator.ts";
import { composeDocumentLayout } from "../src/lib/question-paper-maker/engines/layout/paginator.ts";
import {
  renderMathToSvg,
  validateMathLatex,
} from "../src/lib/question-paper-maker/engines/math/math-engine.ts";
import { serializeProjectToBlob } from "../src/lib/question-paper-maker/services/project-serializer.ts";
import { importProjectFromBytes } from "../src/lib/question-paper-maker/services/project-importer.ts";

test("all 10 advanced question types initialize, populate, score, and compose into DocumentLayout", () => {
  const advancedTypes = [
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

  const doc = createBlankQuestionPaper();
  doc.institution.name = "Advanced Test Academy";
  doc.exam.subject = "Physics & General Science";
  doc.sections = advancedTypes.map((type) => {
    const sec = createQuestionSection(type);
    const q = sec.questions[0];
    q.prompt = { text: `Sample ${type} question` };
    if (q.type === "multiple-correct") {
      q.options[0].content.text = "Option A";
      q.options[1].content.text = "Option B";
      q.answerKey = { summaryText: "", correctOptionIds: [q.options[0].id, q.options[1].id] };
    } else if (q.type === "assertion-reason") {
      q.assertion.text = "Light travels faster than sound.";
      q.reason.text = "Electromagnetic waves do not require a medium.";
    } else if (q.type === "comprehension") {
      q.passageTitle = "Solar Energy";
      q.passage.text = "The sun is the primary source of energy on Earth.";
    } else if (q.type === "numerical") {
      q.givenValues = "m = 4 kg, a = 3 m/s²";
      q.unit = "N";
      q.prompt.mathExpressions = [
        { id: "m1", latex: "F = m \\cdot a", displayMode: "block" },
      ];
    } else if (q.type === "arrange-order") {
      q.items[0].content.text = "Evaporation";
      q.items[1].content.text = "Condensation";
      q.items[2].content.text = "Precipitation";
    } else if (q.type === "case-study") {
      q.caseTitle = "Water Conservation";
      q.caseText.text = "A village installed rainwater harvesting tanks.";
      q.supportingTable = { headers: ["Year", "Storage (L)"], rows: [["2025", "50000"]] };
    }
    sec.questions = [q];
    return sec;
  });

  const marks = calculatePaperMarks(doc);
  assert.equal(marks.totalSections, 10);
  assert.equal(marks.totalPopulatedQuestions, 10);

  const layout = composeDocumentLayout(doc, marks);
  assert.ok(layout.pages.length >= 1);
});

test("sub-question marks use child sum without double-counting parent marks, and parent-override works", () => {
  const doc = createBlankQuestionPaper();
  const sec = createQuestionSection("comprehension");
  const q = sec.questions[0];
  if (q.type !== "comprehension") throw new Error("Expected comprehension");
  q.passage.text = "Short reading passage.";
  q.marksOverride = 10;
  q.subQuestions = [
    { id: "sq1", label: "(a)", prompt: { text: "Sub 1" }, marks: 2 },
    { id: "sq2", label: "(b)", prompt: { text: "Sub 2" }, marks: 3 },
  ];
  sec.questions = [q];
  doc.sections = [sec];

  const childSumMarks = calculatePaperMarks(doc);
  assert.equal(childSumMarks.calculatedFullMarks, 5);

  q.subQuestionScoringMode = "parent-override";
  const parentOverrideMarks = calculatePaperMarks(doc);
  assert.equal(parentOverrideMarks.calculatedFullMarks, 10);
});

test("internal OR alternative counts once and warns on unequal alternative marks", () => {
  const doc = createBlankQuestionPaper();
  const sec = createQuestionSection("short-answer");
  const q = sec.questions[0];
  q.prompt.text = "Explain photosynthesis.";
  q.marksOverride = 5;
  q.orAlternative = {
    prompt: { text: "Describe cellular respiration." },
    marksOverride: 3,
    attachments: [],
  };
  sec.questions = [q];
  doc.sections = [sec];

  const marks = calculatePaperMarks(doc);
  assert.equal(marks.calculatedFullMarks, 5);
  assert.ok(
    marks.issues.some((i) => i.code === "UNEQUAL_OR_ALTERNATIVE_MARKS")
  );
});

test("math engine renders fractions, roots, matrices, and chemical reactions to safe SVG and blocks unsafe input", () => {
  const frac = renderMathToSvg({ latex: "\\frac{-b \\pm \\sqrt{b^{2} - 4ac}}{2a}" });
  assert.equal(frac.isValid, true);
  assert.ok(frac.svgMarkup.includes("<svg"));
  assert.ok(frac.svgDataUrl.startsWith("data:image/svg+xml"));
  assert.ok(frac.widthMm > 0 && frac.heightMm > 0);

  const matrix = renderMathToSvg({
    latex: "\\begin{bmatrix} 1 & 2 \\\\ 3 & 4 \\end{bmatrix}",
  });
  assert.equal(matrix.isValid, true);

  const chem = renderMathToSvg({ latex: "2H_{2} + O_{2} \\rightarrow 2H_{2}O" });
  assert.equal(chem.isValid, true);

  const unsafe = validateMathLatex("<script>alert(1)</script>");
  assert.equal(unsafe.isValid, false);
});

test("long comprehension passage paginates across pages with continuation marker", () => {
  const doc = createBlankQuestionPaper();
  const sec = createQuestionSection("comprehension");
  const q = sec.questions[0];
  if (q.type !== "comprehension") throw new Error("Expected comprehension");
  q.passageTitle = "Long History Passage";
  q.passage.text = Array.from({ length: 90 }, (_, i) =>
    `Paragraph ${i + 1}: Scientific observation and careful experimentation form the backbone of modern inquiry.`
  ).join("\n");
  sec.questions = [q];
  doc.sections = [sec];

  const marks = calculatePaperMarks(doc);
  const layout = composeDocumentLayout(doc, marks);
  assert.ok(layout.pages.length >= 2);
  const contBlock = layout.pages[1].blocks.find(
    (b) => b.kind === "passage-block" && b.isContinuation
  );
  assert.ok(contBlock);
});

test(".qpaper save and restore preserves advanced questions, math expressions, sub-questions, and OR alternatives", async () => {
  const doc = createEnglishSamplePaper();
  const numSec = createQuestionSection("numerical");
  const numQ = numSec.questions[0];
  if (numQ.type === "numerical") {
    numQ.prompt = {
      text: "Calculate kinetic energy.",
      mathExpressions: [{ id: "m-ke", latex: "E = \\frac{1}{2}mv^{2}", displayMode: "block" }],
    };
    numQ.orAlternative = {
      prompt: { text: "Calculate potential energy." },
      marksOverride: null,
      attachments: [],
    };
  }
  numSec.questions = [numQ];
  doc.sections.push(numSec);

  const blob = await serializeProjectToBlob(doc, new Map());
  const imported = await importProjectFromBytes(new Uint8Array(await blob.arrayBuffer()));
  assert.equal(imported.isValid, true);
  assert.ok(imported.document);
  const restoredNum = imported.document.sections.at(-1)?.questions[0];
  assert.equal(restoredNum?.type, "numerical");
  assert.equal(restoredNum?.prompt.mathExpressions?.[0]?.latex, "E = \\frac{1}{2}mv^{2}");
  assert.equal(restoredNum?.orAlternative?.prompt.text, "Calculate potential energy.");
});

test("privacy compliance: no persistent web storage APIs in question-paper-maker", () => {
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
