import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import pdfjs from "pdfjs-dist/legacy/build/pdf.js";

import {
  detectDualDocumentBoundaries,
} from "../src/lib/document/document-detector.ts";

const pdfPath = path.resolve(process.cwd(), "test-assets/881133260233122_signed__1__unlocked.pdf");
const pdfBuffer = fs.readFileSync(pdfPath);

class DOMMatrix2D {
  constructor(m = [1,0,0,1,0,0]) {
    this.a = m[0]; this.b = m[1]; this.c = m[2]; this.d = m[3]; this.e = m[4]; this.f = m[5];
  }
  multiply(o) {
    return new DOMMatrix2D([
      this.a * o.a + this.c * o.b,
      this.b * o.a + this.d * o.b,
      this.a * o.c + this.c * o.d,
      this.b * o.c + this.d * o.d,
      this.a * o.e + this.c * o.f + this.e,
      this.b * o.e + this.d * o.f + this.f
    ]);
  }
  invertSelf() {
    const det = this.a * this.d - this.b * this.c;
    if (Math.abs(det) < 1e-12) return this;
    const invA = this.d / det;
    const invB = -this.b / det;
    const invC = -this.c / det;
    const invD = this.a / det;
    const invE = (this.c * this.f - this.d * this.e) / det;
    const invF = (this.b * this.e - this.a * this.f) / det;
    this.a = invA; this.b = invB; this.c = invC; this.d = invD; this.e = invE; this.f = invF;
    return this;
  }
  translate(x, y) { return this.multiply(new DOMMatrix2D([1,0,0,1,x,y])); }
  scale(x, y) { return this.multiply(new DOMMatrix2D([x,0,0,y,0,0])); }
}
globalThis.DOMMatrix = DOMMatrix2D;

class SoftwareCanvas {
  constructor(w, h, fillWhite = true) {
    this.width = Math.round(w);
    this.height = Math.round(h);
    this.data = new Uint8ClampedArray(this.width * this.height * 4);
    if (fillWhite) {
      this.data.fill(255);
    }
  }
}

class SoftwareContext {
  constructor(canvas) {
    this.canvas = canvas;
    this._stack = [];
    this._m = new DOMMatrix2D();
  }
  save() { this._stack.push(new DOMMatrix2D([this._m.a, this._m.b, this._m.c, this._m.d, this._m.e, this._m.f])); }
  restore() { if (this._stack.length) this._m = this._stack.pop(); }
  getTransform() { return new DOMMatrix2D([this._m.a, this._m.b, this._m.c, this._m.d, this._m.e, this._m.f]); }
  setTransform(a,b,c,d,e,f) {
    if (typeof a === 'object' && a !== null) {
      if (Array.isArray(a)) {
        this._m = new DOMMatrix2D(a);
      } else {
        this._m = new DOMMatrix2D([a.a, a.b, a.c, a.d, a.e, a.f]);
      }
    } else {
      this._m = new DOMMatrix2D([a,b,c,d,e,f]);
    }
  }
  transform(a,b,c,d,e,f) { this._m = this._m.multiply(new DOMMatrix2D([a,b,c,d,e,f])); }
  resetTransform() { this._m = new DOMMatrix2D(); }
  scale(x,y) { this._m = this._m.scale(x,y); }
  translate(x,y) { this._m = this._m.translate(x,y); }
  rotate(a) {}
  beginPath() {}
  closePath() {}
  moveTo(x,y) {}
  lineTo(x,y) {}
  bezierCurveTo() {}
  quadraticCurveTo() {}
  arc() {}
  rect() {}
  clip() {}
  fill() {}
  stroke() {}
  fillRect() {}
  strokeRect() {}
  clearRect() {}
  createImageData(w, h) {
    return { data: new Uint8ClampedArray(w * h * 4), width: w, height: h };
  }
  putImageData(imgData, dx, dy) {
    const sw = imgData.width;
    const sh = imgData.height;
    const dw = this.canvas.width;
    const dh = this.canvas.height;
    const src = imgData.data;
    const dst = this.canvas.data;

    for (let sy = 0; sy < sh; sy++) {
      const targetY = dy + sy;
      if (targetY < 0 || targetY >= dh) continue;
      for (let sx = 0; sx < sw; sx++) {
        const targetX = dx + sx;
        if (targetX < 0 || targetX >= dw) continue;
        const srcIdx = (sy * sw + sx) * 4;
        const dstIdx = (targetY * dw + targetX) * 4;
        dst[dstIdx] = src[srcIdx];
        dst[dstIdx + 1] = src[srcIdx + 1];
        dst[dstIdx + 2] = src[srcIdx + 2];
        dst[dstIdx + 3] = src[srcIdx + 3];
      }
    }
  }
  drawImage(img, ...args) {
    let sx = 0, sy = 0, sw = img.width, sh = img.height;
    let dx = 0, dy = 0, dw = img.width, dh = img.height;

    if (args.length === 2) {
      dx = args[0]; dy = args[1];
    } else if (args.length === 4) {
      dx = args[0]; dy = args[1]; dw = args[2]; dh = args[3];
    } else if (args.length === 8) {
      sx = args[0]; sy = args[1]; sw = args[2]; sh = args[3];
      dx = args[4]; dy = args[5]; dw = args[6]; dh = args[7];
    }

    const destOriginX = Math.round(this._m.e + dx);
    const destOriginY = Math.round(this._m.f + dy);
    const destW = Math.round(dw);
    const destH = Math.round(dh);

    const src = img.data;
    const dst = this.canvas.data;
    const cW = this.canvas.width;
    const cH = this.canvas.height;
    const sW = img.width;

    const scaleX = sw / destW;
    const scaleY = sh / destH;

    for (let y = 0; y < destH; y++) {
      const pageY = destOriginY + y;
      if (pageY < 0 || pageY >= cH) continue;
      const srcY = Math.min(sy + sh - 1, Math.floor(sy + y * scaleY));

      for (let x = 0; x < destW; x++) {
        const pageX = destOriginX + x;
        if (pageX < 0 || pageX >= cW) continue;
        const srcX = Math.min(sx + sw - 1, Math.floor(sx + x * scaleX));

        const srcIdx = (srcY * sW + srcX) * 4;
        const dstIdx = (pageY * cW + pageX) * 4;

        const alpha = src[srcIdx + 3] / 255;
        if (alpha > 0) {
          if (alpha === 1) {
            dst[dstIdx] = src[srcIdx];
            dst[dstIdx + 1] = src[srcIdx + 1];
            dst[dstIdx + 2] = src[srcIdx + 2];
            dst[dstIdx + 3] = 255;
          } else {
            dst[dstIdx] = Math.round(src[srcIdx] * alpha + dst[dstIdx] * (1 - alpha));
            dst[dstIdx + 1] = Math.round(src[srcIdx + 1] * alpha + dst[dstIdx + 1] * (1 - alpha));
            dst[dstIdx + 2] = Math.round(src[srcIdx + 2] * alpha + dst[dstIdx + 2] * (1 - alpha));
            dst[dstIdx + 3] = 255;
          }
        }
      }
    }
  }
}

class CustomCanvasFactory {
  _createCanvas(w, h) {
    return new SoftwareCanvas(w, h, true);
  }
  create(w, h) {
    const canvas = this._createCanvas(w, h);
    return { canvas, context: new SoftwareContext(canvas) };
  }
  reset(cc, w, h) {
    cc.canvas.width = Math.round(w);
    cc.canvas.height = Math.round(h);
    cc.canvas.data = new Uint8ClampedArray(cc.canvas.width * cc.canvas.height * 4);
    cc.canvas.data.fill(255);
    cc.context.canvas = cc.canvas;
  }
  destroy(cc) {}
}

globalThis.OffscreenCanvas = class {
  constructor(w, h) {
    this.width = w;
    this.height = h;
    this.canvas = new SoftwareCanvas(w, h, true);
    this.ctx = new SoftwareContext(this.canvas);
  }
  getContext(type) {
    return {
      drawImage: (img, ...args) => this.ctx.drawImage(img, ...args),
      getImageData: (x, y, w, h) => {
        const out = new Uint8ClampedArray(w * h * 4);
        for (let row = 0; row < h; row++) {
          const sy = y + row;
          if (sy < 0 || sy >= this.canvas.height) continue;
          const srcStart = (sy * this.canvas.width + x) * 4;
          const srcEnd = srcStart + w * 4;
          const destStart = row * w * 4;
          out.set(this.canvas.data.subarray(srcStart, srcEnd), destStart);
        }
        return { data: out, width: w, height: h };
      }
    };
  }
};

describe("PAN Card Real PDF End-to-End Test (A4 Reference Calibration)", () => {
  let doc;

  test("setup: load real PDF", async () => {
    const canvasFactory = new CustomCanvasFactory();
    doc = await pdfjs.getDocument({ data: new Uint8Array(pdfBuffer), canvasFactory }).promise;
    assert.ok(doc, "PDF document loaded successfully");
  });

  test("real PDF at 600 DPI: detects exact blue card bounds within ±3 px", async () => {
    const canvasFactory = new CustomCanvasFactory();
    const page = await doc.getPage(1);
    const viewport = page.getViewport({ scale: 600 / 72 });
    const sourceWidth = Math.round(viewport.width); // 4958
    const sourceHeight = Math.round(viewport.height); // 7017

    const pageCanvas = new SoftwareCanvas(sourceWidth, sourceHeight, true);
    const pageCtx = new SoftwareContext(pageCanvas);
    await page.render({ canvasContext: pageCtx, viewport, canvasFactory }).promise;

    const detection = await detectDualDocumentBoundaries(
      pageCanvas,
      sourceWidth,
      sourceHeight,
      { docTypeId: "pan", safetyMarginPercent: 1.5 }
    );

    assert.ok(detection.detected, "PAN card should be detected");
    assert.ok(detection.frontCrop, "Front crop must exist");
    assert.ok(detection.backCrop, "Back crop must exist");

    // Target Blue Card Boundaries (shrunk by 5 px on each side):
    // Front: (576, 5430, 2517, 6647) -> x=576, y=5430, w=1941, h=1217
    // Back:  (2576, 5430, 4517, 6647) -> x=2576, y=5430, w=1941, h=1217
    // Shared y0 and y1
    console.log("Detected Front Crop:", detection.frontCrop);
    console.log("Target Front Crop:  ", { x: 576, y: 5430, width: 1941, height: 1217 });
    console.log("Detected Back Crop: ", detection.backCrop);
    console.log("Target Back Crop:   ", { x: 2576, y: 5430, width: 1941, height: 1217 });

    const tolerance = 3;

    // Verify Front (target: x=576, y=5430, w=1941, h=1217)
    assert.ok(Math.abs(detection.frontCrop.x - 576) <= tolerance, `Front X ${detection.frontCrop.x} must be within ±${tolerance} of 576`);
    assert.ok(Math.abs(detection.frontCrop.y - 5430) <= tolerance, `Front Y ${detection.frontCrop.y} must be within ±${tolerance} of 5430`);
    assert.ok(Math.abs(detection.frontCrop.width - 1941) <= tolerance, `Front Width ${detection.frontCrop.width} must be within ±${tolerance} of 1941`);
    assert.ok(Math.abs(detection.frontCrop.height - 1217) <= tolerance, `Front Height ${detection.frontCrop.height} must be within ±${tolerance} of 1217`);

    // Verify Back (target: x=2576, y=5430, w=1941, h=1217)
    assert.ok(Math.abs(detection.backCrop.x - 2576) <= tolerance, `Back X ${detection.backCrop.x} must be within ±${tolerance} of 2576`);
    assert.ok(Math.abs(detection.backCrop.y - 5430) <= tolerance, `Back Y ${detection.backCrop.y} must be within ±${tolerance} of 5430`);
    assert.ok(Math.abs(detection.backCrop.width - 1941) <= tolerance, `Back Width ${detection.backCrop.width} must be within ±${tolerance} of 1941`);
    assert.ok(Math.abs(detection.backCrop.height - 1217) <= tolerance, `Back Height ${detection.backCrop.height} must be within ±${tolerance} of 1217`);

    // Front and Back share identical y0 and y1
    assert.equal(detection.frontCrop.y, detection.backCrop.y, "Front and Back must share identical y0");
    assert.equal(detection.frontCrop.height, detection.backCrop.height, "Front and Back must share identical height");

    // Render exported CR80 PNG for both sides and verify margins
    const cr80W = 2022;
    const cr80H = 1276;

    for (const [side, crop] of [["front", detection.frontCrop], ["back", detection.backCrop]]) {
      const cr80Canvas = new SoftwareCanvas(cr80W, cr80H, true);
      const cr80Ctx = new SoftwareContext(cr80Canvas);

      const scale = Math.min(cr80W / crop.width, cr80H / crop.height);
      const drawW = Math.round(crop.width * scale);
      const drawH = Math.round(crop.height * scale);
      const padX = Math.round((cr80W - drawW) / 2);
      const padY = Math.round((cr80H - drawH) / 2);

      cr80Ctx.drawImage(pageCanvas, crop.x, crop.y, crop.width, crop.height, padX, padY, drawW, drawH);

      // (b) Verification requirements:
      // 1. In the first 10 columns and last 10 columns, over rows 150 to 1120:
      //    no dashed or dark line pixels and at least 95% non-white pixels in the first and last column
      for (const col of [0, cr80W - 1]) {
        let nonWhiteCount = 0;
        const totalRows = 1120 - 150 + 1;
        for (let y = 150; y <= 1120; y++) {
          const idx = (y * cr80W + col) * 4;
          if (Math.min(cr80Canvas.data[idx], cr80Canvas.data[idx + 1], cr80Canvas.data[idx + 2]) <= 240) {
            nonWhiteCount++;
          }
        }
        const colDensity = nonWhiteCount / totalRows;
        console.log(`CR80 ${side} column ${col} non-white density over rows 150-1120: ${(colDensity * 100).toFixed(1)}%`);
        assert.ok(colDensity >= 0.95, `${side} column ${col} must have >= 95% non-white pixels (got ${(colDensity * 100).toFixed(1)}%)`);
      }

      // Check first 10 columns and last 10 columns for dashed/dark lines (transitions)
      for (const colRange of [{ start: 0, end: 9 }, { start: cr80W - 10, end: cr80W - 1 }]) {
        for (let x = colRange.start; x <= colRange.end; x++) {
          let transitions = 0, isWhite = false;
          for (let y = 150; y <= 1120; y++) {
            const idx = (y * cr80W + x) * 4;
            const white = Math.min(cr80Canvas.data[idx], cr80Canvas.data[idx + 1], cr80Canvas.data[idx + 2]) > 240;
            if (white !== isWhite) { transitions++; isWhite = white; }
          }
          assert.ok(transitions < 10, `No dashed line in column ${x} of ${side} (transitions=${transitions})`);
        }
      }

      // 2. In the first 10 and last 10 rows: no dashed line pixels
      // (the card is slightly wider than CR80, so about 4 px of white padding at the top and bottom is expected)
      // Check that the outer padding rows (y in [0, 3] and [cr80H - 4, cr80H - 1]) have no dark dashed line pixels
      for (const y of [0, 1, 2, 3, cr80H - 4, cr80H - 3, cr80H - 2, cr80H - 1]) {
        let darkPixelCount = 0;
        for (let x = 0; x < cr80W; x++) {
          const idx = (y * cr80W + x) * 4;
          if (Math.min(cr80Canvas.data[idx], cr80Canvas.data[idx + 1], cr80Canvas.data[idx + 2]) < 140) {
            darkPixelCount++;
          }
        }
        assert.equal(darkPixelCount, 0, `Row ${y} of ${side} in white padding must contain 0 dark/dashed pixels (got ${darkPixelCount})`);
      }

      // Check first 10 rows and last 10 rows for dashed cut line pattern (alternating dark/light segments)
      for (let y = 0; y < 10; y++) {
        let transitions = 0, isDark = false;
        for (let x = 0; x < cr80W; x++) {
          const idx = (y * cr80W + x) * 4;
          const dark = Math.min(cr80Canvas.data[idx], cr80Canvas.data[idx + 1], cr80Canvas.data[idx + 2]) < 140;
          if (dark !== isDark) { transitions++; isDark = dark; }
        }
        assert.ok(transitions < 15, `No dashed cut line in first 10 rows (y=${y}) of ${side} (transitions=${transitions})`);
      }
    }
  });
});
