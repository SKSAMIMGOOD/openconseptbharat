import test from "node:test";
import assert from "node:assert/strict";

import {
  createEnglishSamplePaper,
  createBengaliSamplePaper,
} from "../src/lib/question-paper-maker/factories/sample-fixtures.ts";
import { calculatePaperMarks } from "../src/lib/question-paper-maker/engines/marks/calculator.ts";
import { composeDocumentLayout } from "../src/lib/question-paper-maker/engines/layout/paginator.ts";

function assertNoRowOverlap(headerBlock) {
  assert.ok(headerBlock.metadataRows && headerBlock.metadataRows.length > 0);
  const w = headerBlock.widthMm;

  for (const row of headerBlock.metadataRows) {
    if (row.items.length <= 1) {
      const only = row.items[0];
      assert.ok(only.xOffsetMm >= 0 && only.xOffsetMm <= w);
      continue;
    }

    // Compute horizontal intervals [startMm, endMm] for each item on the row
    const intervals = row.items.map((item) => {
      if (item.textAlign === "left") {
        return { start: item.xOffsetMm, end: item.xOffsetMm + item.widthMm };
      }
      if (item.textAlign === "right") {
        return { start: item.xOffsetMm - item.widthMm, end: item.xOffsetMm };
      }
      return {
        start: item.xOffsetMm - item.widthMm / 2,
        end: item.xOffsetMm + item.widthMm / 2,
      };
    });

    intervals.sort((a, b) => a.start - b.start);

    for (let i = 0; i < intervals.length; i++) {
      assert.ok(
        intervals[i].start >= -0.01 && intervals[i].end <= w + 0.01,
        `Item ${i} exceeds printable width [0, ${w}]: [${intervals[i].start}, ${intervals[i].end}]`
      );
      if (i > 0) {
        const gap = intervals[i].start - intervals[i - 1].end;
        assert.ok(
          gap >= 4.9,
          `Adjacent metadata items overlap or are too close (gap=${gap.toFixed(2)}mm)`
        );
      }
    }
  }
}

test("English sample paper header metadata has zero overlap between Subject, Date, Time, and Full Marks", () => {
  const sample = createEnglishSamplePaper();
  const marks = calculatePaperMarks(sample);
  const layout = composeDocumentLayout(sample, marks);
  const header = layout.pages[0].blocks.find((b) => b.kind === "exam-header");
  assert.ok(header && header.kind === "exam-header");
  assertNoRowOverlap(header);
});

test("Long subject name wraps cleanly onto additional metadata row without colliding with Date", () => {
  const sample = createEnglishSamplePaper();
  const longDoc = {
    ...sample,
    exam: {
      ...sample.exam,
      subject: "Advanced Environmental Science, Ecology & Sustainable Development Studies",
      subjectCode: "ENVS-402-HON",
    },
  };
  const marks = calculatePaperMarks(longDoc);
  const layout = composeDocumentLayout(longDoc, marks);
  const header = layout.pages[0].blocks.find((b) => b.kind === "exam-header");
  assert.ok(header && header.kind === "exam-header");
  assert.ok((header.metadataRows?.length ?? 0) >= 2);
  assertNoRowOverlap(header);
});

test("Bengali sample paper and A5 narrow page layout keep metadata rows non-overlapping", () => {
  const bn = createBengaliSamplePaper();
  const bnNarrow = {
    ...bn,
    pageLayout: {
      ...bn.pageLayout,
      paperSize: "A5",
    },
  };
  const marks = calculatePaperMarks(bnNarrow);
  const layout = composeDocumentLayout(bnNarrow, marks);
  const header = layout.pages[0].blocks.find((b) => b.kind === "exam-header");
  assert.ok(header && header.kind === "exam-header");
  assertNoRowOverlap(header);
});
