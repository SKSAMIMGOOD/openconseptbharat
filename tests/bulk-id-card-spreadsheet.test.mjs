import test from "node:test";
import assert from "node:assert/strict";
import * as XLSX from "xlsx";
import {
  loadSpreadsheetBytes,
  parseLoadedWorksheet,
  validateSpreadsheetFileMeta,
} from "../src/lib/bulk-id-card/spreadsheet-parser.ts";

test("rejects macro-enabled and unsupported file extensions", () => {
  const xlsm = validateSpreadsheetFileMeta({ name: "roster.xlsm", size: 1024 });
  assert.equal(xlsm.valid, false);
  assert.match(xlsm.error || "", /Macro-enabled/i);

  const pdf = validateSpreadsheetFileMeta({ name: "cards.pdf", size: 1024 });
  assert.equal(pdf.valid, false);

  const empty = validateSpreadsheetFileMeta({ name: "empty.csv", size: 0 });
  assert.equal(empty.valid, false);
});

test("rejects invalid magic bytes for xlsx and binary bytes for csv", async () => {
  const fakeXlsx = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31]); // %PDF-1
  await assert.rejects(
    () => loadSpreadsheetBytes(fakeXlsx, "fake.xlsx", fakeXlsx.length, "xlsx"),
    /Invalid \.xlsx file signature/i
  );

  const zipBytes = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00]);
  await assert.rejects(
    () => loadSpreadsheetBytes(zipBytes, "fake.csv", zipBytes.length, "csv"),
    /Excel binary workbook/i
  );
});

test("parses CSV with UTF-8 BOM, leading zeros, quoted commas, multiline fields, duplicate/blank headers, and Unicode", async () => {
  const csvBody = [
    "Title Banner Row",
    "",
    "Roll No,Name,Name,,Notes",
    '0042,"Rohan ""Roy"", Jr.",Alpha,,"Line 1\nLine 2"',
    "0099,अनिता शर्मा,Beta,B+,Unicode Row",
    ",,,,",
    "0105,সুমিত দাস,,O-,Partial Empty",
  ].join("\r\n");

  const bom = new Uint8Array([0xef, 0xbb, 0xbf]);
  const encoded = new TextEncoder().encode(csvBody);
  const bytes = new Uint8Array(bom.length + encoded.length);
  bytes.set(bom, 0);
  bytes.set(encoded, bom.length);

  const loaded = await loadSpreadsheetBytes(bytes, "synthetic.csv", bytes.length, "csv");
  assert.equal(loaded.fileFormat, "csv");
  assert.equal(loaded.detectedDelimiter, ",");

  const dataset = await parseLoadedWorksheet(loaded);
  assert.equal(dataset.headerRowIndex, 3);
  assert.equal(dataset.columns.length, 5);
  assert.deepEqual(
    dataset.columns.map((c) => c.displayLabel),
    ["Roll No", "Name", "Name (2)", "Column D", "Notes"]
  );
  // Stable unique column IDs even with duplicate "Name"
  assert.equal(new Set(dataset.columns.map((c) => c.id)).size, 5);

  assert.equal(dataset.records.length, 3);
  assert.equal(dataset.skippedEmptyRows, 1);

  const [r1, r2, r3] = dataset.records;
  assert.equal(r1.sourceRowIndex, 4);
  assert.equal(r1.cells[dataset.columns[0].id], "0042");
  assert.equal(r1.cells[dataset.columns[1].id], 'Rohan "Roy", Jr.');
  assert.equal(r1.cells[dataset.columns[4].id], "Line 1\nLine 2");

  assert.equal(r2.cells[dataset.columns[0].id], "0099");
  assert.equal(r2.cells[dataset.columns[1].id], "अनिता शर्मा");

  assert.equal(r3.cells[dataset.columns[0].id], "0105");
  assert.equal(r3.cells[dataset.columns[1].id], "সুমিত দাস");
  assert.equal(r3.cells[dataset.columns[2].id], "");
});

test("parses multi-sheet XLSX, skips empty leading sheet, preserves leading zeros, and supports manual header row", async () => {
  const wb = XLSX.utils.book_new();
  const emptySheet = XLSX.utils.aoa_to_sheet([]);
  const dataSheet = XLSX.utils.aoa_to_sheet([
    ["Synthetic Org Directory"],
    ["Emp ID", "Full Name", "Dept", "Dept"],
    ["00101", "Avery Chen", "Design", "Floor 2"],
    ["00102", "Priya Nair", "Engineering", "Floor 4"],
  ]);

  XLSX.utils.book_append_sheet(wb, emptySheet, "Notes");
  XLSX.utils.book_append_sheet(wb, dataSheet, "Staff");

  const out = XLSX.write(wb, { type: "array", bookType: "xlsx" });
  const bytes = new Uint8Array(out);

  const loaded = await loadSpreadsheetBytes(bytes, "staff.xlsx", bytes.length, "xlsx");
  assert.deepEqual(loaded.worksheetNames, ["Notes", "Staff"]);
  assert.equal(loaded.defaultWorksheet, "Staff");

  const dataset = await parseLoadedWorksheet(loaded);
  assert.equal(dataset.selectedWorksheet, "Staff");
  assert.equal(dataset.headerRowIndex, 2);
  assert.deepEqual(
    dataset.columns.map((c) => c.displayLabel),
    ["Emp ID", "Full Name", "Dept", "Dept (2)"]
  );
  assert.equal(dataset.records.length, 2);
  assert.equal(dataset.records[0].cells[dataset.columns[0].id], "00101");

  // Manual header row override to row 1
  const manualDataset = await parseLoadedWorksheet(loaded, { headerRowIndex: 1 });
  assert.equal(manualDataset.headerRowIndex, 1);
  assert.equal(manualDataset.records.length, 3);
});
