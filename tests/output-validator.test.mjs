import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { validateProcessedOutput } from "../src/lib/image/output-validator.ts";
import { BYTES_PER_KB } from "../src/lib/image/target-compression.ts";

function baseInput(overrides = {}) {
  return {
    isStale: false,
    hasError: false,
    expectedWidth: 300,
    expectedHeight: 100,
    actualWidth: 300,
    actualHeight: 100,
    requestedFormat: "image/jpeg",
    actualBlobMime: "image/jpeg",
    sizeMode: "max",
    maxSizeKB: 20,
    minRangeKB: 10,
    maxRangeKB: 20,
    actualSizeBytes: Math.round(18.6 * BYTES_PER_KB),
    compressionStatus: "success",
    qualityUsed: 0.82,
    qualityTier: "good",
    resizeEnabled: true,
    resizeWidth: 300,
    resizeHeight: 100,
    resizeUnit: "px",
    dpi: 300,
    ...overrides,
  };
}

describe("PHASE 6: Output Validation Engine", () => {
  it("reports success when dimensions, MIME, max KB, and quality pass", () => {
    const res = validateProcessedOutput(baseInput());
    assert.equal(res.overallSeverity, "success");
    assert.equal(res.checks.every((c) => c.severity === "success"), true);
  });

  it("flags dimension mismatch as warning", () => {
    const res = validateProcessedOutput(baseInput({ actualWidth: 299 }));
    assert.equal(res.overallSeverity, "warning");
    const dimCheck = res.checks.find((c) => c.id === "dimensions");
    assert.equal(dimCheck?.severity, "warning");
    assert.ok(dimCheck?.detail.includes("300 × 100 px"));
  });

  it("flags MIME/format fallback mismatch as warning", () => {
    const res = validateProcessedOutput(
      baseInput({ requestedFormat: "image/webp", actualBlobMime: "image/png" })
    );
    assert.equal(res.overallSeverity, "warning");
    const fmtCheck = res.checks.find((c) => c.id === "format");
    assert.equal(fmtCheck?.severity, "warning");
  });

  it("treats range below_min at highest quality as informational (not error)", () => {
    const res = validateProcessedOutput(
      baseInput({
        sizeMode: "range",
        minRangeKB: 20,
        maxRangeKB: 50,
        actualSizeBytes: 17 * BYTES_PER_KB,
        compressionStatus: "below_min",
        qualityUsed: 1.0,
        qualityTier: "excellent",
      })
    );
    assert.equal(res.overallSeverity, "info");
    const sizeCheck = res.checks.find((c) => c.id === "fileSize");
    assert.equal(sizeCheck?.severity, "info");
    assert.ok(sizeCheck?.detail.includes("highest-quality result"));
  });

  it("warns and provides suggestions on unreachable target", () => {
    const res = validateProcessedOutput(
      baseInput({
        actualSizeBytes: 27 * BYTES_PER_KB,
        compressionStatus: "target_unreachable",
        qualityUsed: 0.35,
        qualityTier: "warning",
      })
    );
    assert.equal(res.overallSeverity, "warning");
    assert.ok(res.suggestions.length > 0);
  });

  it("explains PNG lossless target limitation clearly", () => {
    const res = validateProcessedOutput(
      baseInput({
        requestedFormat: "image/png",
        actualBlobMime: "image/png",
        actualSizeBytes: 130 * BYTES_PER_KB,
        compressionStatus: "target_unreachable_for_lossless_format",
        qualityUsed: null,
        qualityTier: null,
      })
    );
    assert.equal(res.overallSeverity, "warning");
    const sizeCheck = res.checks.find((c) => c.id === "fileSize");
    assert.ok(sizeCheck?.detail.includes("PNG uses lossless encoding"));
  });

  it("warns on strong compression (< 50%)", () => {
    const res = validateProcessedOutput(
      baseInput({ qualityUsed: 0.42, qualityTier: "warning" })
    );
    assert.equal(res.overallSeverity, "warning");
    const qCheck = res.checks.find((c) => c.id === "quality");
    assert.ok(qCheck?.detail.includes("Zoom in and verify"));
  });

  it("marks output as stale when settings changed", () => {
    const res = validateProcessedOutput(baseInput({ isStale: true }));
    assert.equal(res.overallSeverity, "stale");
    assert.ok(res.headline.includes("Settings changed"));
  });

  it("formats physical dimensions summary when unit is cm/mm/inch", () => {
    const res = validateProcessedOutput(
      baseInput({
        resizeUnit: "cm",
        resizeWidth: 3.5,
        resizeHeight: 4.5,
        expectedWidth: 413,
        expectedHeight: 531,
        actualWidth: 413,
        actualHeight: 531,
      })
    );
    assert.ok(res.physicalDisplay?.includes("3.5 × 4.5 cm @ 300 DPI"));
  });
});
