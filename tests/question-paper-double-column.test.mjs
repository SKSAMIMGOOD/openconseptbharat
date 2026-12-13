import test from "node:test";
import assert from "node:assert/strict";

import {
  createEnglishSamplePaper,
  createBengaliSamplePaper,
} from "../src/lib/question-paper-maker/factories/sample-fixtures.ts";
import { calculatePaperMarks } from "../src/lib/question-paper-maker/engines/marks/calculator.ts";
import { composeDocumentLayout } from "../src/lib/question-paper-maker/engines/layout/paginator.ts";

function applyDoubleColumnSettings(doc) {
  return {
    ...doc,
    pageLayout: {
      ...doc.pageLayout,
      paperSize: "A4",
      orientation: "portrait",
      marginsMm: { topMm: 15, bottomMm: 15, leftMm: 15, rightMm: 15 },
      columns: "double",
      columnGapMm: 20,
    },
    typography: {
      ...doc.typography,
      fontSizePt: 11,
      lineSpacing: 1.4,
      questionSpacingMm: 4,
      sectionSpacingMm: 7,
    },
  };
}

function assertNoVerticalColumnOverlap(layout) {
  for (const page of layout.pages) {
    // Group blocks by columnIndex (skipping full-width page-1 header/instructions/end-of-paper)
    const byCol = new Map();
    for (const block of page.blocks) {
      if (
        block.kind === "exam-header" ||
        block.kind === "student-fields" ||
        block.kind === "instructions" ||
        block.kind === "end-of-paper"
      ) {
        continue;
      }
      const list = byCol.get(block.columnIndex) ?? [];
      list.push(block);
      byCol.set(block.columnIndex, list);
    }

    for (const [colIdx, blocks] of byCol.entries()) {
      blocks.sort((a, b) => a.yMm - b.yMm);
      for (let i = 1; i < blocks.length; i++) {
        const prev = blocks[i - 1];
        const curr = blocks[i];
        const prevBottom = prev.yMm + prev.heightMm;
        assert.ok(
          curr.yMm >= prevBottom - 0.01,
          `Page ${page.pageNumber} col ${colIdx}: ${curr.kind} (${curr.id}) at y=${curr.yMm.toFixed(
            2
          )} overlaps ${prev.kind} (${prev.id}) ending at y=${prevBottom.toFixed(2)}`
        );
      }
    }
  }
}

test("Double-column English sample paper has zero vertical overlap between section instructions and questions/tables", () => {
  const doc = applyDoubleColumnSettings(createEnglishSamplePaper());
  const marks = calculatePaperMarks(doc);
  const layout = composeDocumentLayout(doc, marks);

  assertNoVerticalColumnOverlap(layout);

  const secHeaders = layout.pages.flatMap((p) =>
    p.blocks.filter((b) => b.kind === "section-header")
  );
  assert.ok(secHeaders.length >= 4);
  for (const hdr of secHeaders) {
    if (hdr.kind === "section-header") {
      assert.equal(hdr.widthMm, 80);
      assert.equal(hdr.instructionFontSizePt, 11);
      assert.ok((hdr.headingLines?.length ?? 0) >= 1);
    }
  }
});

test("Double-column layout with long multiline section instructions allocates full height without overlapping", () => {
  const doc = applyDoubleColumnSettings(createEnglishSamplePaper());
  doc.sections = doc.sections.map((s) => ({
    ...s,
    instructions:
      "Read each item carefully in this double-column section and write clear, concise answers in the space provided without skipping mandatory parts.",
  }));
  const marks = calculatePaperMarks(doc);
  const layout = composeDocumentLayout(doc, marks);

  assertNoVerticalColumnOverlap(layout);
  const secHeaders = layout.pages.flatMap((p) =>
    p.blocks.filter((b) => b.kind === "section-header")
  );
  assert.ok(
    secHeaders.some(
      (h) => h.kind === "section-header" && h.instructionLines.length >= 3
    )
  );
});

test("Double-column Bengali sample paper and single-column English sample paper remain non-overlapping", () => {
  const bnDoc = applyDoubleColumnSettings(createBengaliSamplePaper());
  const bnMarks = calculatePaperMarks(bnDoc);
  const bnLayout = composeDocumentLayout(bnDoc, bnMarks);
  assertNoVerticalColumnOverlap(bnLayout);

  const singleDoc = createEnglishSamplePaper();
  const singleMarks = calculatePaperMarks(singleDoc);
  const singleLayout = composeDocumentLayout(singleDoc, singleMarks);
  assertNoVerticalColumnOverlap(singleLayout);
});
