import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  BYTES_PER_KB,
  compressCanvasToTargetSize,
  kbToBytes,
  validateCompressionRange,
} from "../src/lib/image/target-compression.ts";
import { attachDpiMetadata } from "../src/lib/image/dpi-metadata.ts";

/** Helper creating a deterministic mock Blob of exact byte size */
function mockBlob(sizeBytes, type = "image/jpeg") {
  return new Blob([new Uint8Array(sizeBytes)], { type });
}

describe("PHASE 5: Target-KB Compression Engine", () => {
  describe("1. Maximum Size Mode (JPEG/WebP)", () => {
    it("keeps quality 1.0 when output is already under maxBytes", async () => {
      const result = await compressCanvasToTargetSize({
        canvas: null,
        format: "image/jpeg",
        sizeMode: "max",
        maxBytes: kbToBytes(50),
        qualityMode: "smart",
        encodeFn: async (q) => mockBlob(42 * BYTES_PER_KB + Math.round((q ?? 1) * 100)),
      });

      assert.equal(result.status, "success");
      assert.equal(result.qualityUsed, 1.0);
      assert.equal(result.iterations, 1);
      assert.ok(result.sizeBytes <= kbToBytes(50));
    });

    it("binary-searches and selects highest-quality valid observed candidate", async () => {
      // Simulate non-linear size curve: size = 20KB + 80KB * q^2
      const result = await compressCanvasToTargetSize({
        canvas: null,
        format: "image/jpeg",
        sizeMode: "max",
        maxBytes: kbToBytes(50),
        qualityMode: "smart",
        encodeFn: async (q) => {
          const val = q ?? 1;
          const bytes = Math.round((20 + 80 * val * val) * BYTES_PER_KB);
          return mockBlob(bytes);
        },
      });

      assert.equal(result.status, "success");
      assert.ok(result.sizeBytes <= kbToBytes(50));
      // sqrt((50-20)/80) = sqrt(0.375) ≈ 0.612
      assert.ok(result.qualityUsed !== null && result.qualityUsed >= 0.58 && result.qualityUsed <= 0.62);
      assert.ok(result.iterations <= 9);
    });

    it("stops at minSafeQuality and warns when target is unreachable", async () => {
      const result = await compressCanvasToTargetSize({
        canvas: null,
        format: "image/jpeg",
        sizeMode: "max",
        maxBytes: kbToBytes(10),
        qualityMode: "smart",
        minSafeQuality: 0.35,
        encodeFn: async (q) => mockBlob(Math.round((20 + 50 * (q ?? 1)) * BYTES_PER_KB)),
      });

      assert.equal(result.status, "target_unreachable");
      assert.equal(result.qualityUsed, 0.35);
      assert.equal(result.iterations, 2); // tested 1.0 and 0.35 only
      assert.ok(result.warning && result.warning.includes("minimum safe compression quality"));
    });
  });

  describe("2. Size Range Mode", () => {
    it("finds highest-quality candidate inside [minBytes, maxBytes]", async () => {
      const result = await compressCanvasToTargetSize({
        canvas: null,
        format: "image/webp",
        sizeMode: "range",
        minBytes: kbToBytes(25),
        maxBytes: kbToBytes(45),
        qualityMode: "smart",
        encodeFn: async (q) =>
          mockBlob(Math.round((15 + 60 * (q ?? 1)) * BYTES_PER_KB), "image/webp"),
      });

      assert.equal(result.status, "success");
      assert.ok(result.sizeBytes >= kbToBytes(25));
      assert.ok(result.sizeBytes <= kbToBytes(45));
      assert.ok(result.qualityUsed !== null && result.qualityUsed <= 0.51 && result.qualityUsed >= 0.45);
    });

    it("returns below_min at quality 1.0 without artificially inflating size", async () => {
      const result = await compressCanvasToTargetSize({
        canvas: null,
        format: "image/jpeg",
        sizeMode: "range",
        minBytes: kbToBytes(20),
        maxBytes: kbToBytes(50),
        qualityMode: "smart",
        encodeFn: async () => mockBlob(15 * BYTES_PER_KB),
      });

      assert.equal(result.status, "below_min");
      assert.equal(result.qualityUsed, 1.0);
      assert.equal(result.sizeBytes, 15 * BYTES_PER_KB);
      assert.ok(result.warning && result.warning.includes("below your requested minimum"));
    });
  });

  describe("3. Manual Quality Mode", () => {
    it("uses exact requested quality without silent override and flags above_max", async () => {
      let calledWith = null;
      const result = await compressCanvasToTargetSize({
        canvas: null,
        format: "image/jpeg",
        sizeMode: "max",
        maxBytes: kbToBytes(40),
        qualityMode: "manual",
        manualQuality: 85,
        encodeFn: async (q) => {
          calledWith = q;
          return mockBlob(55 * BYTES_PER_KB);
        },
      });

      assert.equal(calledWith, 0.85);
      assert.equal(result.qualityUsed, 0.85);
      assert.equal(result.iterations, 1);
      assert.equal(result.status, "above_max");
      assert.ok(result.warning && result.warning.includes("85%"));
    });
  });

  describe("4. PNG Lossless Behavior", () => {
    it("encodes once with undefined quality and reports target_unreachable_for_lossless_format", async () => {
      let calledQuality = "unset";
      const result = await compressCanvasToTargetSize({
        canvas: null,
        format: "image/png",
        sizeMode: "max",
        maxBytes: kbToBytes(50),
        qualityMode: "lossless",
        encodeFn: async (q) => {
          calledQuality = q;
          return mockBlob(130 * BYTES_PER_KB, "image/png");
        },
      });

      assert.equal(calledQuality, undefined);
      assert.equal(result.qualityUsed, null);
      assert.equal(result.iterations, 1);
      assert.equal(result.status, "target_unreachable_for_lossless_format");
      assert.ok(result.warning && result.warning.includes("PNG uses lossless encoding"));
    });
  });

  describe("5. DPI Metadata Overhead & Validation", () => {
    it("measures final Blob.size after DPI metadata attachment", async () => {
      // Minimal valid JPEG SOI + EOI bytes
      const rawJpeg = new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xd9])], {
        type: "image/jpeg",
      });
      const withDpi = await attachDpiMetadata(rawJpeg, "image/jpeg", 300);
      assert.equal(withDpi.size, rawJpeg.size + 18); // +18 byte JFIF APP0 header

      const result = await compressCanvasToTargetSize({
        canvas: null,
        format: "image/jpeg",
        sizeMode: "max",
        maxBytes: rawJpeg.size + 10, // raw fits, but post-DPI exceeds!
        qualityMode: "manual",
        manualQuality: 90,
        encodeFn: async () => withDpi,
      });

      assert.equal(result.status, "above_max");
      assert.equal(result.sizeBytes, withDpi.size);
    });

    it("validates min <= max range inputs", () => {
      assert.equal(validateCompressionRange("range", 50, 20, 50), null);
      assert.ok(validateCompressionRange("range", 50, 60, 50));
      assert.ok(validateCompressionRange("max", 0, 20, 50));
    });

    it("aborts cleanly when cancelled", async () => {
      await assert.rejects(
        () =>
          compressCanvasToTargetSize({
            canvas: null,
            format: "image/jpeg",
            sizeMode: "max",
            maxBytes: kbToBytes(50),
            qualityMode: "smart",
            isCancelled: () => true,
            encodeFn: async () => mockBlob(60 * BYTES_PER_KB),
          }),
        /COMPRESSION_CANCELLED/
      );
    });
  });
});
