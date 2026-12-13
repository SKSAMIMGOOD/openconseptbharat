import test from "node:test";
import assert from "node:assert/strict";

import { PAPER_TEMPLATES } from "../src/lib/question-paper-maker/constants/templates.ts";
import {
  createEnglishSamplePaper,
  createSamplePaperForTemplate,
} from "../src/lib/question-paper-maker/factories/sample-fixtures.ts";
import { calculatePaperMarks } from "../src/lib/question-paper-maker/engines/marks/calculator.ts";
import { composeDocumentLayout } from "../src/lib/question-paper-maker/engines/layout/paginator.ts";

test("all 6 templates produce distinct ExamHeaderBlock presentation and University places logo top-center", () => {
  const base = createEnglishSamplePaper();
  base.institution.logoAssetId = "logo-test-1";
  base.exam.department = "Department of Computer Science";

  const headersByTemplate = new Map();
  for (const tpl of PAPER_TEMPLATES) {
    const doc = {
      ...base,
      template: { ...tpl.defaultConfig },
      typography: { ...base.typography, ...tpl.recommendedTypography },
      pageLayout: { ...base.pageLayout, marginsMm: tpl.recommendedMarginsMm },
    };
    const marks = calculatePaperMarks(doc);
    const layout = composeDocumentLayout(doc, marks);
    const hdr = layout.pages[0].blocks.find((b) => b.kind === "exam-header");
    assert.ok(hdr && hdr.kind === "exam-header");
    headersByTemplate.set(tpl.id, { hdr, layout });
  }

  const univ = headersByTemplate.get("university-exam");
  assert.equal(univ.hdr.headerStyle, "university-formal");
  assert.equal(univ.hdr.logoPlacement, "top-center");
  assert.equal(univ.hdr.departmentLine, "Department of Computer Science");

  const classic = headersByTemplate.get("classic-school");
  assert.equal(classic.hdr.headerStyle, "classic-centered");
  assert.equal(classic.hdr.logoPlacement, "inline-left");
  assert.ok(univ.hdr.heightMm > classic.hdr.heightMm);

  const compact = headersByTemplate.get("compact-exam");
  assert.equal(compact.hdr.headerStyle, "compact-inline");
  assert.ok(compact.hdr.heightMm < classic.hdr.heightMm);

  const kids = headersByTemplate.get("kids-worksheet");
  assert.equal(kids.hdr.headerStyle, "worksheet-boxed");
  assert.equal(kids.layout.showWorksheetBorder, true);

  const coaching = headersByTemplate.get("coaching-test");
  assert.equal(coaching.hdr.headerStyle, "coaching-banner");

  const modern = headersByTemplate.get("modern-exam");
  assert.equal(modern.hdr.headerStyle, "modern-clean");
});

test("all 6 template-specific sample papers have distinct content and valid marks", () => {
  const subjects = new Set();
  for (const tpl of PAPER_TEMPLATES) {
    const sample = createSamplePaperForTemplate(tpl.id);
    const marks = calculatePaperMarks(sample);
    assert.ok(marks.totalPopulatedQuestions >= 1, `${tpl.id} has no questions`);
    assert.ok((marks.effectiveDisplayedFullMarks ?? 0) > 0, `${tpl.id} has 0 marks`);
    subjects.add(`${sample.id}:${sample.exam.subject}`);
  }
  assert.equal(subjects.size, 6);
});
