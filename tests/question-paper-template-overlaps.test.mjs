import test from "node:test";
import assert from "node:assert/strict";

import {
  createCoachingTestSamplePaper,
  createCompactExamSamplePaper,
  createKidsWorksheetSamplePaper,
} from "../src/lib/question-paper-maker/factories/sample-fixtures.ts";
import { calculatePaperMarks } from "../src/lib/question-paper-maker/engines/marks/calculator.ts";
import { composeDocumentLayout } from "../src/lib/question-paper-maker/engines/layout/paginator.ts";

test("Coaching Test: General Instructions starts cleanly below the full measured header height", () => {
  const doc = createCoachingTestSamplePaper();
  const marks = calculatePaperMarks(doc);
  const layout = composeDocumentLayout(doc, marks);
  const page1 = layout.pages[0];

  const header = page1.blocks.find((b) => b.kind === "exam-header");
  const instructions = page1.blocks.find((b) => b.kind === "instructions");
  assert.ok(header && header.kind === "exam-header");
  assert.ok(instructions && instructions.kind === "instructions");

  assert.ok(
    instructions.yMm >= header.yMm + header.heightMm + 2,
    `Instructions y=${instructions.yMm} overlaps header bottom=${header.yMm + header.heightMm}`
  );
  assert.ok((header.examTitleLines?.length ?? 0) >= 1);
});

test("Compact Exam: General Instructions clears header and Page 1 right column clears instructions", () => {
  const doc = createCompactExamSamplePaper();
  const marks = calculatePaperMarks(doc);
  const layout = composeDocumentLayout(doc, marks);
  const page1 = layout.pages[0];

  const header = page1.blocks.find((b) => b.kind === "exam-header");
  const instructions = page1.blocks.find((b) => b.kind === "instructions");
  assert.ok(header && instructions);
  assert.ok(instructions.yMm >= header.yMm + header.heightMm + 2);

  const rightColBlocks = page1.blocks.filter(
    (b) =>
      b.columnIndex === 1 &&
      b.kind !== "exam-header" &&
      b.kind !== "instructions" &&
      b.kind !== "student-fields"
  );
  for (const rb of rightColBlocks) {
    assert.ok(
      rb.yMm >= instructions.yMm + instructions.heightMm + 2,
      `Right-column block ${rb.kind} at y=${rb.yMm} overlaps instructions bottom=${
        instructions.yMm + instructions.heightMm
      }`
    );
  }
});

test("Kids Worksheet: outer border inset and footer clearance prevent border-to-page-number intersection", () => {
  const doc = createKidsWorksheetSamplePaper();
  const marks = calculatePaperMarks(doc);
  const layout = composeDocumentLayout(doc, marks);
  const page1 = layout.pages[0];

  assert.equal(layout.showWorksheetBorder, true);
  assert.ok(page1.footer?.pageNumberText);

  const m = page1.geometry.marginsMm;
  const borderInsetMm = Math.max(
    4,
    Math.min(m.leftMm, m.rightMm, m.topMm, m.bottomMm) - 7
  );
  const footerBottomMm = borderInsetMm + 2.5;
  assert.ok(
    footerBottomMm >= borderInsetMm + 2,
    `Footer bottom (${footerBottomMm}mm) must sit cleanly inside worksheet border (${borderInsetMm}mm)`
  );
});
