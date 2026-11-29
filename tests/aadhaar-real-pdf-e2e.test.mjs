import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import pdfjs from "pdfjs-dist/legacy/build/pdf.js";

import {
  detectDualDocumentBoundaries,
} from "../src/lib/document/document-detector.ts";

const pdfPath = process.env.AADHAAR_PDF_PATH || "C:/Users/SK MD SAMIM/.gemini/antigravity/brain/2cda47ec-ec8d-44fb-9018-2e125005785d/.user_uploaded/media_1795922179553_a6aa78a6.pdf";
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
  constructor(w, h, fillWhite = false) {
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
    if (typeof a === 'object') this._m = new DOMMatrix2D([a.a, a.b, a.c, a.d, a.e, a.f]);
    else this._m = new DOMMatrix2D([a,b,c,d,e,f]);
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
      const srcY = Math.min(sh - 1, Math.floor(sy + y * scaleY));

      for (let x = 0; x < destW; x++) {
        const pageX = destOriginX + x;
        if (pageX < 0 || pageX >= cW) continue;
        const srcX = Math.min(sw - 1, Math.floor(sx + x * scaleX));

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
    return new SoftwareCanvas(w, h, false);
  }
  create(w, h) {
    const canvas = this._createCanvas(w, h);
    return { canvas, context: new SoftwareContext(canvas) };
  }
  reset(cc, w, h) {
    cc.canvas.width = Math.round(w);
    cc.canvas.height = Math.round(h);
    cc.canvas.data = new Uint8ClampedArray(cc.canvas.width * cc.canvas.height * 4);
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
        return { data: this.canvas.data, width: this.width, height: this.height };
      }
    };
  }
};

describe("Aadhaar Real PDF End-to-End Detection Test", () => {
  let doc;

  test("setup: load real PDF", async () => {
    const canvasFactory = new CustomCanvasFactory();
    doc = await pdfjs.getDocument({ data: new Uint8Array(pdfBuffer), canvasFactory }).promise;
    assert.ok(doc, "PDF document loaded successfully");
  });

  test("real PDF at 600 DPI: detects full CR80 Aadhaar capture (2076 x 1310 px) within ±4 px", async () => {
    const canvasFactory = new CustomCanvasFactory();
    const page = await doc.getPage(1);
    const viewport = page.getViewport({ scale: 600 / 72 });
    const sourceWidth = Math.round(viewport.width); // 4961
    const sourceHeight = Math.round(viewport.height); // 7016

    const pageCanvas = new SoftwareCanvas(sourceWidth, sourceHeight, true);
    const pageCtx = new SoftwareContext(pageCanvas);
    await page.render({ canvasContext: pageCtx, viewport, canvasFactory }).promise;

    const detection = await detectDualDocumentBoundaries(
      pageCanvas,
      sourceWidth,
      sourceHeight,
      {
        targetAspectRatio: 1011 / 638,
        isSingleSide: false,
        safetyMarginPercent: 1.5,
        docTypeId: "aadhaar"
      }
    );

    assert.ok(detection.detected, "Dual document detection succeeded");
    assert.ok(detection.frontCrop, "Front crop detected");
    assert.ok(detection.backCrop, "Back crop detected");

    // Expected ground truth at 600 DPI (US Letter 5100 x 6600 px):
    // Front: [420, 4786, 2076, 1310]
    // Back:  [2608, 4786, 2076, 1310]
    console.log("600 DPI Real PDF Detection Result:");
    console.log("  Front:", detection.frontCrop);
    console.log("  Back: ", detection.backCrop);

    assert.ok(Math.abs(detection.frontCrop.width - 2076) <= 4, `Front width ${detection.frontCrop.width} should be ≈ 2076`);
    assert.ok(Math.abs(detection.frontCrop.height - 1310) <= 4, `Front height ${detection.frontCrop.height} should be ≈ 1310`);
    assert.ok(Math.abs(detection.frontCrop.x - 420) <= 4, `Front x ${detection.frontCrop.x} should be ≈ 420`);
    assert.ok(Math.abs(detection.frontCrop.y - 4786) <= 4, `Front y ${detection.frontCrop.y} should be ≈ 4786`);

    assert.ok(Math.abs(detection.backCrop.width - 2076) <= 4, `Back width ${detection.backCrop.width} should be ≈ 2076`);
    assert.ok(Math.abs(detection.backCrop.height - 1310) <= 4, `Back height ${detection.backCrop.height} should be ≈ 1310`);
    assert.ok(Math.abs(detection.backCrop.x - 2608) <= 4, `Back x ${detection.backCrop.x} should be ≈ 2608`);
    assert.ok(Math.abs(detection.backCrop.y - 4786) <= 4, `Back y ${detection.backCrop.y} should be ≈ 4786`);
  });

  test("real PDF at 300 DPI: detects full CR80 Aadhaar capture proportionally", async () => {
    const canvasFactory = new CustomCanvasFactory();
    const page = await doc.getPage(1);
    const viewport = page.getViewport({ scale: 300 / 72 });
    const sourceWidth = Math.round(viewport.width); // 2550
    const sourceHeight = Math.round(viewport.height); // 3300

    const pageCanvas = new SoftwareCanvas(sourceWidth, sourceHeight, true);
    const pageCtx = new SoftwareContext(pageCanvas);
    await page.render({ canvasContext: pageCtx, viewport, canvasFactory }).promise;

    const detection = await detectDualDocumentBoundaries(
      pageCanvas,
      sourceWidth,
      sourceHeight,
      {
        targetAspectRatio: 1011 / 638,
        isSingleSide: false,
        safetyMarginPercent: 1.5,
        docTypeId: "aadhaar"
      }
    );

    assert.ok(detection.detected, "Dual document detection succeeded at 300 DPI");
    assert.ok(detection.frontCrop, "Front crop detected at 300 DPI");
    assert.ok(detection.backCrop, "Back crop detected at 300 DPI");

    console.log("300 DPI Real PDF Detection Result:");
    console.log("  Front:", detection.frontCrop);
    console.log("  Back: ", detection.backCrop);

    // Expected at 300 DPI: exactly half of 600 DPI within ±3 px
    // Front: [210, 2393, 1038, 655]
    // Back:  [1304, 2393, 1038, 655]
    assert.ok(Math.abs(detection.frontCrop.width - 1038) <= 4, `Front width ${detection.frontCrop.width} should be ≈ 1038`);
    assert.ok(Math.abs(detection.frontCrop.height - 655) <= 4, `Front height ${detection.frontCrop.height} should be ≈ 655`);
    assert.ok(Math.abs(detection.frontCrop.x - 210) <= 4, `Front x ${detection.frontCrop.x} should be ≈ 210`);
    assert.ok(Math.abs(detection.frontCrop.y - 2393) <= 4, `Front y ${detection.frontCrop.y} should be ≈ 2393`);

    const aspect = detection.frontCrop.width / detection.frontCrop.height;
    assert.ok(Math.abs(aspect - (1011 / 638)) <= 0.005, `Aspect ratio ${aspect} must match CR80 (1.5846)`);
  });

  test("A4 real PDF at 600 DPI: detects full CR80 Aadhaar capture (2076 x 1310 px) matching green box", async () => {
    const a4Path = "C:/Users/SK MD SAMIM/.gemini/antigravity/brain/2cda47ec-ec8d-44fb-9018-2e125005785d/.user_uploaded/media_1795881087954_3489979f.pdf";
    if (!fs.existsSync(a4Path)) return;

    const a4Buffer = fs.readFileSync(a4Path);
    const canvasFactory = new CustomCanvasFactory();
    const a4Doc = await pdfjs.getDocument({ data: new Uint8Array(a4Buffer), canvasFactory }).promise;
    const page = await a4Doc.getPage(1);
    const viewport = page.getViewport({ scale: 600 / 72 });
    const sourceWidth = Math.round(viewport.width); // 4961
    const sourceHeight = Math.round(viewport.height); // 7016

    const pageCanvas = new SoftwareCanvas(sourceWidth, sourceHeight, true);
    const pageCtx = new SoftwareContext(pageCanvas);
    await page.render({ canvasContext: pageCtx, viewport, canvasFactory }).promise;

    const detection = await detectDualDocumentBoundaries(
      pageCanvas,
      sourceWidth,
      sourceHeight,
      {
        targetAspectRatio: 1011 / 638,
        isSingleSide: false,
        safetyMarginPercent: 1.5,
        docTypeId: "aadhaar"
      }
    );

    assert.ok(detection.detected, "A4 dual document detection succeeded");
    assert.ok(detection.frontCrop, "A4 Front crop detected");
    assert.ok(detection.backCrop, "A4 Back crop detected");

    console.log("600 DPI A4 Real PDF Detection Result:");
    console.log("  Front:", detection.frontCrop);
    console.log("  Back: ", detection.backCrop);

    // Expected ground truth at 600 DPI for A4 (4961 x 7016 px):
    // Front: [351, 4994, 2076, 1310]
    // Back:  [2539, 4994, 2076, 1310]
    assert.ok(Math.abs(detection.frontCrop.width - 2076) <= 4, `A4 Front width ${detection.frontCrop.width} should be ≈ 2076`);
    assert.ok(Math.abs(detection.frontCrop.height - 1310) <= 4, `A4 Front height ${detection.frontCrop.height} should be ≈ 1310`);
    assert.ok(Math.abs(detection.frontCrop.x - 351) <= 4, `A4 Front x ${detection.frontCrop.x} should be ≈ 351`);
    assert.ok(Math.abs(detection.frontCrop.y - 4994) <= 4, `A4 Front y ${detection.frontCrop.y} should be ≈ 4994`);

    assert.ok(Math.abs(detection.backCrop.width - 2076) <= 4, `A4 Back width ${detection.backCrop.width} should be ≈ 2076`);
    assert.ok(Math.abs(detection.backCrop.height - 1310) <= 4, `A4 Back height ${detection.backCrop.height} should be ≈ 1310`);
    assert.ok(Math.abs(detection.backCrop.x - 2539) <= 4, `A4 Back x ${detection.backCrop.x} should be ≈ 2539`);
    assert.ok(Math.abs(detection.backCrop.y - 4994) <= 4, `A4 Back y ${detection.backCrop.y} should be ≈ 4994`);

    const aspect = detection.frontCrop.width / detection.frontCrop.height;
    assert.ok(Math.abs(aspect - (1011 / 638)) <= 0.005, `Aspect ratio ${aspect} must match CR80 (1.5846)`);
  });
});
