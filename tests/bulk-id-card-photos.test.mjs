import test from "node:test";
import assert from "node:assert/strict";
import { zipSync } from "fflate";
import {
  detectImageMimeFromBytes,
  extractImagesFromZipBytes,
  ingestPhotoCandidates,
} from "../src/lib/bulk-id-card/photo-ingestor.ts";
import {
  runDeterministicPhotoMatching,
  normalizePersonNameKey,
  normalizeIdentifierKey,
} from "../src/lib/bulk-id-card/photo-matcher.ts";

// Minimal valid magic-byte headers for synthetic JPEG, PNG, WebP
const FAKE_JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
const FAKE_PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0, 0, 0, 0, 0]);
const FAKE_WEBP = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 0, 0, 0, 0]);
const FAKE_SVG = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"></svg>');

test("validates image magic bytes and rejects SVG/script payloads", async () => {
  assert.equal(await detectImageMimeFromBytes(new Blob([FAKE_JPEG])), "image/jpeg");
  assert.equal(await detectImageMimeFromBytes(new Blob([FAKE_PNG])), "image/png");
  assert.equal(await detectImageMimeFromBytes(new Blob([FAKE_WEBP])), "image/webp");
  assert.equal(await detectImageMimeFromBytes(new Blob([FAKE_SVG])), null);
});

test("extracts DEFLATE and STORE ZIP entries securely while skipping artifacts and traversal paths", async () => {
  const archive = zipSync(
    {
      "photos/00241.jpg": FAKE_JPEG,
      "photos/aarav_sharma.png": FAKE_PNG,
      "__MACOSX/._00241.jpg": FAKE_JPEG,
      "photos/.DS_Store": new Uint8Array([1, 2, 3, 4]),
      "photos/nested.zip": new Uint8Array([0x50, 0x4b, 0x03, 0x04]),
      "../evil.jpg": FAKE_JPEG,
      "photos/script.svg": FAKE_SVG,
    },
    { level: 6 } // DEFLATE compression
  );

  const { candidates, skipped } = await extractImagesFromZipBytes(archive);
  assert.equal(candidates.length, 2);
  assert.deepEqual(
    candidates.map((c) => c.fileName).sort(),
    ["00241.jpg", "aarav_sharma.png"]
  );
  // nested.zip, ../evil.jpg, script.svg skipped; __MACOSX & .DS_Store silently ignored
  assert.equal(skipped.length, 3);

  const { assets, report } = await ingestPhotoCandidates(candidates);
  assert.equal(assets.length, 2);
  assert.equal(report.validCount, 2);
});

test("deterministic matching: leading zeros, Unicode, no substring match, ambiguity, conflicts, and manual preservation", () => {
  const photos = {
    p1: {
      id: "p1",
      fileName: "00241.jpg",
      normalizedBaseName: "00241",
      mimeType: "image/jpeg",
      sizeBytes: 100,
      width: 200,
      height: 250,
      objectUrl: "blob:p1",
      sourceKind: "folder",
      relativePath: "batch1/00241.jpg",
      validationStatus: "valid",
    },
    p2: {
      id: "p2",
      fileName: "241.jpg",
      normalizedBaseName: "241",
      mimeType: "image/jpeg",
      sizeBytes: 100,
      width: 200,
      height: 250,
      objectUrl: "blob:p2",
      sourceKind: "folder",
      relativePath: "batch1/241.jpg",
      validationStatus: "valid",
    },
    p3: {
      id: "p3",
      fileName: "अनिता_शर्मा.png",
      normalizedBaseName: "अनिता_शर्मा",
      mimeType: "image/png",
      sizeBytes: 100,
      width: 200,
      height: 250,
      objectUrl: "blob:p3",
      sourceKind: "file",
      validationStatus: "valid",
    },
    p4: {
      id: "p4",
      fileName: "Rahul Kumar Das.jpg",
      normalizedBaseName: "rahul kumar das",
      mimeType: "image/jpeg",
      sizeBytes: 100,
      width: 200,
      height: 250,
      objectUrl: "blob:p4",
      sourceKind: "file",
      validationStatus: "valid",
    },
    p5a: {
      id: "p5a",
      fileName: "dup_person.jpg",
      normalizedBaseName: "dup_person",
      mimeType: "image/jpeg",
      sizeBytes: 100,
      width: 200,
      height: 250,
      objectUrl: "blob:p5a",
      sourceKind: "folder",
      relativePath: "a/dup_person.jpg",
      validationStatus: "valid",
    },
    p5b: {
      id: "p5b",
      fileName: "dup_person.png",
      normalizedBaseName: "dup_person",
      mimeType: "image/png",
      sizeBytes: 100,
      width: 200,
      height: 250,
      objectUrl: "blob:p5b",
      sourceKind: "folder",
      relativePath: "b/dup_person.png",
      validationStatus: "valid",
    },
  };

  const dataset = {
    id: "ds-1",
    fileName: "test.csv",
    fileSizeBytes: 100,
    fileFormat: "csv",
    worksheetNames: ["CSV Data"],
    selectedWorksheet: "CSV Data",
    headerRowIndex: 1,
    skippedEmptyRows: 0,
    warnings: [],
    importedAt: new Date().toISOString(),
    columns: [
      { id: "c-file", header: "Photo", displayLabel: "Photo", index: 0 },
      { id: "c-id", header: "Roll", displayLabel: "Roll", index: 1 },
      { id: "c-name", header: "Name", displayLabel: "Name", index: 2 },
    ],
    records: [
      { id: "r1", sourceRowIndex: 2, cells: { "c-file": "", "c-id": "00241", "c-name": "Student A" } },
      { id: "r2", sourceRowIndex: 3, cells: { "c-file": "", "c-id": "", "c-name": "अनिता शर्मा" } },
      { id: "r3", sourceRowIndex: 4, cells: { "c-file": "", "c-id": "", "c-name": "Rahul Das" } },
      { id: "r4", sourceRowIndex: 5, cells: { "c-file": "", "c-id": "", "c-name": "Dup Person" } },
      { id: "r5", sourceRowIndex: 6, cells: { "c-file": "batch1/241.jpg", "c-id": "", "c-name": "Manual Override" } },
    ],
  };

  const existingAssignments = {
    r5: { recordId: "r5", status: "manual", photoAssetId: "p2", matchedBy: "manual" },
  };

  const result = runDeterministicPhotoMatching(
    dataset,
    photos,
    {
      mode: "priority",
      filenameColumnId: "c-file",
      identifierColumnId: "c-id",
      nameColumnId: "c-name",
      caseSensitive: false,
    },
    existingAssignments
  );

  // Leading zero 00241 matches p1 (not p2)
  assert.equal(result.assignments.r1.status, "matched-id");
  assert.equal(result.assignments.r1.photoAssetId, "p1");

  // Unicode name अनिता शर्मा matches अनिता_शर्मा.png
  assert.equal(result.assignments.r2.status, "matched-name");
  assert.equal(result.assignments.r2.photoAssetId, "p3");

  // Substring "Rahul Das" must NOT match "Rahul Kumar Das"
  assert.equal(result.assignments.r3.status, "missing");

  // Duplicate photos for "Dup Person" -> ambiguous, never auto-assigned
  assert.equal(result.assignments.r4.status, "ambiguous");
  assert.equal(result.assignments.r4.photoAssetId, undefined);
  assert.equal(result.assignments.r4.candidateAssetIds?.length, 2);

  // Manual assignment preserved
  assert.equal(result.assignments.r5.status, "manual");
  assert.equal(result.assignments.r5.photoAssetId, "p2");

  // Normalization helpers
  assert.equal(normalizeIdentifierKey("00241"), "00241");
  assert.equal(normalizePersonNameKey("aarav_sharma.jpg"), "aarav sharma");
});
