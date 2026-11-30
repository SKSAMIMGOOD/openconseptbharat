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

    // Target Blue Card Boundaries:
    // Front: (571, 5425, 2522, 6652) -> x=571, y=5425, w=1951, h=1227
    // Back:  (2571, 5425, 4522, 6652) -> x=2571, y=5425, w=1951, h=1227
    // Shared y0 and y1
    console.log("Detected Front Crop:", detection.frontCrop);
    console.log("Target Front Crop:  ", { x: 571, y: 5425, width: 1951, height: 1227 });
    console.log("Detected Back Crop: ", detection.backCrop);
    console.log("Target Back Crop:   ", { x: 2571, y: 5425, width: 1951, height: 1227 });

    const tolerance = 3;

    // Verify Front
    assert.ok(Math.abs(detection.frontCrop.x - 571) <= tolerance, `Front X ${detection.frontCrop.x} must be within ±${tolerance} of 571`);
    assert.ok(Math.abs(detection.frontCrop.y - 5425) <= tolerance, `Front Y ${detection.frontCrop.y} must be within ±${tolerance} of 5425`);
    assert.ok(Math.abs(detection.frontCrop.width - 1951) <= tolerance, `Front Width ${detection.frontCrop.width} must be within ±${tolerance} of 1951`);
    assert.ok(Math.abs(detection.frontCrop.height - 1227) <= tolerance, `Front Height ${detection.frontCrop.height} must be within ±${tolerance} of 1227`);

    // Verify Back
    assert.ok(Math.abs(detection.backCrop.x - 2571) <= tolerance, `Back X ${detection.backCrop.x} must be within ±${tolerance} of 2571`);
    assert.ok(Math.abs(detection.backCrop.y - 5425) <= tolerance, `Back Y ${detection.backCrop.y} must be within ±${tolerance} of 5425`);
    assert.ok(Math.abs(detection.backCrop.width - 1951) <= tolerance, `Back Width ${detection.backCrop.width} must be within ±${tolerance} of 1951`);
    assert.ok(Math.abs(detection.backCrop.height - 1227) <= tolerance, `Back Height ${detection.backCrop.height} must be within ±${tolerance} of 1227`);

    // Front and Back share identical y0 and y1
    assert.equal(detection.frontCrop.y, detection.backCrop.y, "Front and Back must share identical y0");
    assert.equal(detection.frontCrop.height, detection.backCrop.height, "Front and Back must share identical height");

    // Render exported CR80 PNG for both sides and verify margins
    const cr80W = 2022;
    const cr80H = 1275;

    for (const [side, crop] of [["front", detection.frontCrop], ["back", detection.backCrop]]) {
      const cr80Canvas = new SoftwareCanvas(cr80W, cr80H, true);
      const cr80Ctx = new SoftwareContext(cr80Canvas);

      const scale = Math.min(cr80W / crop.width, cr80H / crop.height);
      const drawW = Math.round(crop.width * scale);
      const drawH = Math.round(crop.height * scale);
      const padX = Math.round((cr80W - drawW) / 2);
      const padY = Math.round((cr80H - drawH) / 2);

      cr80Ctx.drawImage(pageCanvas, crop.x, crop.y, crop.width, crop.height, padX, padY, drawW, drawH);

      // Check first and last non-white column in middle rows
      const midYStart = Math.round(cr80H * 0.4);
      const midYEnd = Math.round(cr80H * 0.6);
      let firstNonWhiteX = -1, lastNonWhiteX = -1;
      for (let x = 0; x < cr80W; x++) {
        let nonWhite = 0;
        for (let y = midYStart; y <= midYEnd; y++) {
          const idx = (y * cr80W + x) * 4;
          if (Math.min(cr80Canvas.data[idx], cr80Canvas.data[idx+1], cr80Canvas.data[idx+2]) <= 240) nonWhite++;
        }
        if (nonWhite > 0) {
          if (firstNonWhiteX === -1) firstNonWhiteX = x;
          lastNonWhiteX = x;
        }
      }

      // Check first and last non-white row in middle cols
      const midXStart = Math.round(cr80W * 0.4);
      const midXEnd = Math.round(cr80W * 0.6);
      let firstNonWhiteY = -1, lastNonWhiteY = -1;
      for (let y = 0; y < cr80H; y++) {
        let nonWhite = 0;
        for (let x = midXStart; x <= midXEnd; x++) {
          const idx = (y * cr80W + x) * 4;
          if (Math.min(cr80Canvas.data[idx], cr80Canvas.data[idx+1], cr80Canvas.data[idx+2]) <= 240) nonWhite++;
        }
        if (nonWhite > 0) {
          if (firstNonWhiteY === -1) firstNonWhiteY = y;
          lastNonWhiteY = y;
        }
      }

      console.log(`CR80 ${side} margin check:`);
      console.log(`  X: [${firstNonWhiteX}, ${lastNonWhiteX}] (target: 0..2021)`);
      console.log(`  Y: [${firstNonWhiteY}, ${lastNonWhiteY}] (target: 0..1275)`);

      assert.ok(firstNonWhiteX <= 3, `${side} first non-white column (${firstNonWhiteX}) must be within 3 px of x=0`);
      assert.ok(lastNonWhiteX >= 2021 - 3, `${side} last non-white column (${lastNonWhiteX}) must be within 3 px of x=2021`);
      assert.ok(firstNonWhiteY <= 5, `${side} first non-white row (${firstNonWhiteY}) must be within 5 px of y=0`);
      assert.ok(lastNonWhiteY >= 1275 - 5, `${side} last non-white row (${lastNonWhiteY}) must be within 5 px of y=1275`);

      // Verify no dashed row appears in the first rows (top dashed cut line is dark transitions > 15)
      for (let y = 0; y < 5; y++) {
        let transitions = 0, isDark = false;
        for (let x = 0; x < cr80W; x++) {
          const idx = (y * cr80W + x) * 4;
          const dark = Math.min(cr80Canvas.data[idx], cr80Canvas.data[idx+1], cr80Canvas.data[idx+2]) < 140;
          if (dark !== isDark) { transitions++; isDark = dark; }
        }
        assert.ok(transitions < 15, `No dashed row in first 5 rows of ${side} (y=${y}, transitions=${transitions})`);
      }
    }
  });
});
