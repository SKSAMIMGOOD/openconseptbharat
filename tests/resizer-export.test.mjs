import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildResizerDownloadFilename,
  getExtensionForMime,
  sanitizeBaseFileName,
  validateBlobForDownload,
} from "../src/lib/image/resizer-export.ts";

describe("PHASE 7: Download & Export Helper", () => {
  describe("1. Filename Sanitization & Extension Mapping", () => {
    it("sanitizes weird filenames cleanly", () => {
      assert.equal(
        sanitizeBaseFileName("My Signature (Final)!!.JPG"),
        "my-signature-final"
      );
      assert.equal(sanitizeBaseFileName("   ...   "), "image");
    });

    it("maps MIME types to exact extensions", () => {
      assert.equal(getExtensionForMime("image/jpeg"), ".jpg");
      assert.equal(getExtensionForMime("image/png"), ".png");
      assert.equal(getExtensionForMime("image/webp"), ".webp");
    });

    it("generates resize filename with final MIME extension (e.g. PNG -> JPEG)", () => {
      const name = buildResizerDownloadFilename({
        originalName: "photo.png",
        finalMime: "image/jpeg",
        width: 300,
        height: 400,
        cropEnabled: false,
        resizeEnabled: true,
        compressEnabled: false,
      });
      assert.equal(name, "photo-300x400.jpg");
    });

    it("generates crop-only and compress-only filenames", () => {
      const cropName = buildResizerDownloadFilename({
        originalName: "signature.jpg",
        finalMime: "image/jpeg",
        width: 800,
        height: 300,
        cropEnabled: true,
        resizeEnabled: false,
        compressEnabled: false,
      });
      assert.equal(cropName, "signature-cropped.jpg");

      const compName = buildResizerDownloadFilename({
        originalName: "signature.jpg",
        finalMime: "image/webp",
        width: 800,
        height: 300,
        cropEnabled: false,
        resizeEnabled: false,
        compressEnabled: true,
      });
      assert.equal(compName, "signature-compressed.webp");
    });
  });

  describe("2. Pre-Download Sanity Checks", () => {
    it("blocks download when stale", () => {
      const res = validateBlobForDownload({
        blob: new Blob([new Uint8Array(100)], { type: "image/jpeg" }),
        requestedFormat: "image/jpeg",
        width: 300,
        height: 100,
        isStale: true,
        isProcessing: false,
      });
      assert.equal(res.canDownload, false);
      assert.ok(res.error?.includes("Settings changed"));
    });

    it("blocks download when Blob is missing or empty", () => {
      const missing = validateBlobForDownload({
        blob: null,
        requestedFormat: "image/jpeg",
        width: 300,
        height: 100,
        isStale: false,
        isProcessing: false,
      });
      assert.equal(missing.canDownload, false);

      const empty = validateBlobForDownload({
        blob: new Blob([], { type: "image/jpeg" }),
        requestedFormat: "image/jpeg",
        width: 300,
        height: 100,
        isStale: false,
        isProcessing: false,
      });
      assert.equal(empty.canDownload, false);
    });

    it("blocks download when Blob MIME mismatches requested format", () => {
      const res = validateBlobForDownload({
        blob: new Blob([new Uint8Array(100)], { type: "image/png" }),
        requestedFormat: "image/webp",
        width: 300,
        height: 100,
        isStale: false,
        isProcessing: false,
      });
      assert.equal(res.canDownload, false);
      assert.ok(res.error?.includes("could not create"));
    });

    it("allows download when Blob is valid and current", () => {
      const res = validateBlobForDownload({
        blob: new Blob([new Uint8Array(1024)], { type: "image/jpeg" }),
        requestedFormat: "image/jpeg",
        width: 300,
        height: 100,
        isStale: false,
        isProcessing: false,
      });
      assert.equal(res.canDownload, true);
    });
  });
});
