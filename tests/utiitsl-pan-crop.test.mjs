/**
 * Automated Test Suite: UTIITSL e-PAN Cropping Support & Format Separation
 *
 * Verifies:
 * 1. Independent UTIITSL configuration, normalized coordinates, and physical output dimensions
 * 2. Exact coordinate calculations across 300 DPI, 600 DPI, and arbitrary A4 portrait resolutions
 * 3. Safe handling of rotated PDFs (90/180/270 deg) and unsupported page layouts
 * 4. Strategy isolation between NSDL (default) and UTIITSL without modifying NSDL behavior
 * 5. useDocumentStudio("pan") format switching, stale-state cleanup, and rotated PDF safety
 * 6. UI dropdown & dynamic workspace description in DocumentStudioWorkspace
 */

import { test, describe, before, afterEach } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire, registerHooks } from "node:module";
import { pathToFileURL } from "node:url";
import { PDFDocument, degrees } from "pdf-lib";
import ts from "typescript";
import React from "react";

const require = createRequire(import.meta.url);
const ROOT_DIR = process.cwd();

const realPdfJs = require("pdfjs-dist/legacy/build/pdf.js");
realPdfJs.GlobalWorkerOptions.workerSrc = require.resolve(
  "pdfjs-dist/legacy/build/pdf.worker.js"
);

if (typeof globalThis.DOMMatrix === "undefined") {
  globalThis.DOMMatrix = class DOMMatrixMock {
    constructor(init) {
      if (Array.isArray(init) && init.length === 6) {
        [this.a, this.b, this.c, this.d, this.e, this.f] = init;
      } else {
        this.a = 1;
        this.b = 0;
        this.c = 0;
        this.d = 1;
        this.e = 0;
        this.f = 0;
      }
    }
    multiply() {
      return new DOMMatrixMock([this.a, this.b, this.c, this.d, this.e, this.f]);
    }
    translate(tx = 0, ty = 0) {
      return new DOMMatrixMock([this.a, this.b, this.c, this.d, this.e + tx, this.f + ty]);
    }
    scale(sx = 1, sy = sx) {
      return new DOMMatrixMock([this.a * sx, this.b, this.c, this.d * sy, this.e, this.f]);
    }
  };
}

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "pdfjs-dist/build/pdf.js") {
      return nextResolve("pdfjs-dist/legacy/build/pdf.js", context);
    }

    if (specifier.startsWith("@/")) {
      const rel = specifier.slice(2);
      const candidates = [
        rel + ".ts",
        rel + ".tsx",
        rel + ".js",
        path.join(rel, "index.ts"),
        path.join(rel, "index.tsx"),
        rel,
      ];
      for (const candidate of candidates) {
        const fullPath = path.join(ROOT_DIR, "src", candidate);
        if (fs.existsSync(fullPath) && fs.statSync(fullPath).isFile()) {
          return nextResolve(pathToFileURL(fullPath).href, context);
        }
      }
    }

    return nextResolve(specifier, context);
  },

  load(url, context, nextLoad) {
    if (url.endsWith(".tsx")) {
      const source = fs.readFileSync(new URL(url), "utf8");
      const transpiled = ts.transpileModule(source, {
        compilerOptions: {
          module: ts.ModuleKind.ESNext,
          jsx: ts.JsxEmit.ReactJSX,
          target: ts.ScriptTarget.ES2022,
        },
      });
      return {
        format: "module",
        source: transpiled.outputText,
        shortCircuit: true,
      };
    }
    return nextLoad(url, context);
  },
});

const {
  UTIITSL_PAGE_SPEC,
  UTIITSL_PAN_CAPTURE_COORDINATES,
  validateUtiitslPageLayout,
  calculateUtiitslCaptureCrop,
  detectUtiitslPanCard,
} = await import("@/lib/document/utiitsl-pan");

const {
  PAN_CARD_FORMATS,
  DEFAULT_PAN_FORMAT,
  PAN_CARD_MEASUREMENTS,
  getPanFormatDefinition,
} = await import("@/constants/document-studio");

const {
  detectDocumentByStrategy,
  detectDualDocumentInPixelBuffer,
  detectDualDocumentBoundaries,
  detectPanCardInPixelBuffer,
} = await import("@/lib/document/document-detector");

const { useDocumentStudio } = await import("@/hooks/useDocumentStudio");

// ---------------------------------------------------------------------------
// Browser & React Hook Test Harness
// ---------------------------------------------------------------------------

const urlRegistry = new Map();
const revokedUrls = new Set();
let objectUrlCounter = 0;
let mockImageSize = { width: 2479, height: 3508 };

function createBlankBuffer(width, height) {
  const data = new Uint8ClampedArray(width * height * 4);
  data.fill(255);
  return { data, width, height };
}

function installBrowserTestEnvironment() {
  globalThis.window = globalThis;
  globalThis.requestAnimationFrame = (cb) => setTimeout(() => cb(Date.now()), 0);
  globalThis.cancelAnimationFrame = (id) => clearTimeout(id);

  const make2dContext = (canvasEl) =>
    new Proxy(
      {
        canvas: canvasEl,
        fillStyle: "#ffffff",
        strokeStyle: "#000000",
        lineWidth: 1,
        globalAlpha: 1,
        filter: "none",
        imageSmoothingEnabled: true,
        imageSmoothingQuality: "high",
        getTransform() {
          return { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
        },
        createImageData(w, h) {
          return { data: new Uint8ClampedArray(w * h * 4), width: w, height: h };
        },
        getImageData(_x, _y, w, h) {
          return createBlankBuffer(w, h);
        },
        putImageData() {},
      },
      {
        get(target, prop) {
          if (prop in target) return target[prop];
          return () => {};
        },
      }
    );

  globalThis.OffscreenCanvas = class MockOffscreenCanvas {
    constructor(width = 595, height = 842) {
      this.width = width;
      this.height = height;
    }
    getContext() {
      return make2dContext(this);
    }
    async convertToBlob({ type = "image/png" } = {}) {
      return new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])], {
        type,
      });
    }
  };

  globalThis.URL.createObjectURL = (blob) => {
    const id = `blob:utiitsl-test-${++objectUrlCounter}`;
    urlRegistry.set(id, blob);
    return id;
  };

  globalThis.URL.revokeObjectURL = (url) => {
    revokedUrls.add(url);
    urlRegistry.delete(url);
  };

  globalThis.Image = class MockImage {
    constructor() {
      this.width = mockImageSize.width;
      this.height = mockImageSize.height;
      this.naturalWidth = mockImageSize.width;
      this.naturalHeight = mockImageSize.height;
      this.crossOrigin = "";
      this.onload = null;
      this.onerror = null;
      this._src = "";
    }
    set src(val) {
      this._src = val;
      queueMicrotask(() => {
        if (this.onload) this.onload();
      });
    }
    get src() {
      return this._src;
    }
  };

  globalThis.document = {
    createElement(tag) {
      if (tag === "canvas") {
        const canvasEl = {
          width: 595,
          height: 842,
          getContext() {
            return make2dContext(canvasEl);
          },
          toBlob(callback, type = "image/png") {
            const blob = new Blob(
              [new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])],
              { type }
            );
            queueMicrotask(() => callback(blob));
          },
          remove() {},
        };
        return canvasEl;
      }
      return {
        href: "",
        download: "",
        click() {},
        style: {},
        setAttribute() {},
      };
    },
    body: {
      appendChild() {},
      removeChild() {},
      contains() {
        return false;
      },
    },
    head: {
      appendChild() {},
    },
    getElementById() {
      return null;
    },
  };
}

function createMockFile(content, fileName, mimeType) {
  const buffer = Buffer.isBuffer(content) ? content : Buffer.from(content);
  return {
    name: fileName,
    type: mimeType,
    size: buffer.length,
    slice(start, end) {
      const sliced = buffer.subarray(start, end);
      return {
        async arrayBuffer() {
          return sliced.buffer.slice(sliced.byteOffset, sliced.byteOffset + sliced.byteLength);
        },
      };
    },
    async arrayBuffer() {
      return buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);
    },
  };
}

async function createPdfFile({ width = 595, height = 842, rotation = 0, fileName = "utiitsl.pdf" }) {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([width, height]);
  if (rotation !== 0) {
    page.setRotation(degrees(rotation));
  }
  const bytes = await pdfDoc.save();
  return createMockFile(Buffer.from(bytes), fileName, "application/pdf");
}

const ReactInternals = React.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED;

function depsChanged(prevDeps, nextDeps) {
  if (!prevDeps || !nextDeps) return true;
  if (prevDeps.length !== nextDeps.length) return true;
  for (let i = 0; i < prevDeps.length; i++) {
    if (!Object.is(prevDeps[i], nextDeps[i])) return true;
  }
  return false;
}

function mountReactFunction(renderFn) {
  const hookSlots = [];
  const effectSlots = [];
  let mounted = true;
  let rerenderQueued = false;
  let currentResult = undefined;

  const scheduleRerender = () => {
    if (!mounted || rerenderQueued) return;
    rerenderQueued = true;
    queueMicrotask(() => {
      rerenderQueued = false;
      if (mounted) renderPass();
    });
  };

  function runEffects(pending) {
    for (const item of pending) {
      if (typeof item.slot.cleanup === "function") {
        item.slot.cleanup();
        item.slot.cleanup = undefined;
      }
      const cleanup = item.create();
      item.slot.cleanup = typeof cleanup === "function" ? cleanup : undefined;
    }
  }

  function renderPass() {
    if (!mounted) return;
    let cursor = 0;
    const pendingEffects = [];

    const dispatcher = {
      useState(initialState) {
        const idx = cursor++;
        if (!(idx in hookSlots)) {
          const val = typeof initialState === "function" ? initialState() : initialState;
          const setState = (updater) => {
            if (!mounted) return;
            const slot = hookSlots[idx];
            const nextVal = typeof updater === "function" ? updater(slot.value) : updater;
            if (!Object.is(nextVal, slot.value)) {
              slot.value = nextVal;
              scheduleRerender();
            }
          };
          hookSlots[idx] = { value: val, setState };
        }
        return [hookSlots[idx].value, hookSlots[idx].setState];
      },
      useRef(initialValue) {
        const idx = cursor++;
        if (!(idx in hookSlots)) {
          hookSlots[idx] = { current: initialValue };
        }
        return hookSlots[idx];
      },
      useCallback(fn, deps) {
        const idx = cursor++;
        const prev = hookSlots[idx];
        if (!prev || depsChanged(prev.deps, deps)) {
          hookSlots[idx] = { fn, deps };
        }
        return hookSlots[idx].fn;
      },
      useMemo(factory, deps) {
        const idx = cursor++;
        const prev = hookSlots[idx];
        if (!prev || depsChanged(prev.deps, deps)) {
          hookSlots[idx] = { value: factory(), deps };
        }
        return hookSlots[idx].value;
      },
      useEffect(create, deps) {
        const idx = cursor++;
        const prev = effectSlots[idx];
        if (!prev || depsChanged(prev.deps, deps)) {
          const slot = prev || { cleanup: undefined, deps };
          slot.deps = deps;
          effectSlots[idx] = slot;
          pendingEffects.push({ create, slot });
        }
      },
      useLayoutEffect(create, deps) {
        this.useEffect(create, deps);
      },
      useContext(ctx) {
        return ctx._currentValue;
      },
      useReducer(reducer, initialArg, init) {
        const idx = cursor++;
        if (!(idx in hookSlots)) {
          const initial = init ? init(initialArg) : initialArg;
          const dispatch = (action) => {
            if (!mounted) return;
            const slot = hookSlots[idx];
            const nextVal = reducer(slot.value, action);
            if (!Object.is(nextVal, slot.value)) {
              slot.value = nextVal;
              scheduleRerender();
            }
          };
          hookSlots[idx] = { value: initial, dispatch };
        }
        return [hookSlots[idx].value, hookSlots[idx].dispatch];
      },
      useId() {
        const idx = cursor++;
        if (!(idx in hookSlots)) {
          hookSlots[idx] = `mock-id-${idx}`;
        }
        return hookSlots[idx];
      },
    };

    const prevDispatcher = ReactInternals.ReactCurrentDispatcher.current;
    ReactInternals.ReactCurrentDispatcher.current = dispatcher;
    try {
      currentResult = renderFn();
    } finally {
      ReactInternals.ReactCurrentDispatcher.current = prevDispatcher;
    }

    runEffects(pendingEffects);
  }

  renderPass();

  return {
    get current() {
      return currentResult;
    },
    async act(fn) {
      const out = await fn();
      await new Promise((r) => setTimeout(r, 0));
      renderPass();
      await new Promise((r) => setTimeout(r, 0));
      return out;
    },
    unmount() {
      mounted = false;
      for (const slot of effectSlots) {
        if (slot && typeof slot.cleanup === "function") {
          slot.cleanup();
        }
      }
    },
  };
}

const activeMounts = [];

function mountDocumentStudio(initialDocType = "pan") {
  const mounted = mountReactFunction(() => useDocumentStudio(initialDocType));
  activeMounts.push(mounted);
  return mounted;
}

before(() => {
  installBrowserTestEnvironment();
});

afterEach(() => {
  while (activeMounts.length > 0) {
    activeMounts.pop().unmount();
  }
  revokedUrls.clear();
  urlRegistry.clear();
  mockImageSize = { width: 2479, height: 3508 };
});

describe("UTIITSL e-PAN Configuration & Coordinate Calculations", () => {
  test("defines exact UTIITSL A4 page spec and normalized coordinates with no extra inset", () => {
    assert.equal(UTIITSL_PAGE_SPEC.widthPt, 595);
    assert.equal(UTIITSL_PAGE_SPEC.heightPt, 842);
    assert.equal(UTIITSL_PAGE_SPEC.orientation, "portrait");
    assert.equal(UTIITSL_PAGE_SPEC.origin, "top-left");
    assert.equal(UTIITSL_PAGE_SPEC.referenceDpi, 300);

    assert.deepEqual(UTIITSL_PAN_CAPTURE_COORDINATES.front, {
      xStart: 0.06230,
      xEnd: 0.47047,
      yStart: 0.78318,
      yEnd: 0.96355,
      expectedWidthMm: 85.67,
      expectedHeightMm: 53.57,
    });

    assert.deepEqual(UTIITSL_PAN_CAPTURE_COORDINATES.back, {
      xStart: 0.53071,
      xEnd: 0.93896,
      yStart: 0.78348,
      yEnd: 0.96385,
      expectedWidthMm: 85.69,
      expectedHeightMm: 53.57,
    });

    // Verify physical dimensions derived from 595 x 842 pt match expected mm closely
    const ptToMm = 25.4 / 72;
    const frontWmm =
      (UTIITSL_PAN_CAPTURE_COORDINATES.front.xEnd - UTIITSL_PAN_CAPTURE_COORDINATES.front.xStart) *
      595 *
      ptToMm;
    const frontHmm =
      (UTIITSL_PAN_CAPTURE_COORDINATES.front.yEnd - UTIITSL_PAN_CAPTURE_COORDINATES.front.yStart) *
      842 *
      ptToMm;
    const backWmm =
      (UTIITSL_PAN_CAPTURE_COORDINATES.back.xEnd - UTIITSL_PAN_CAPTURE_COORDINATES.back.xStart) *
      595 *
      ptToMm;
    const backHmm =
      (UTIITSL_PAN_CAPTURE_COORDINATES.back.yEnd - UTIITSL_PAN_CAPTURE_COORDINATES.back.yStart) *
      842 *
      ptToMm;

    assert.ok(Math.abs(frontWmm - 85.67) < 0.02);
    assert.ok(Math.abs(frontHmm - 53.57) < 0.02);
    assert.ok(Math.abs(backWmm - 85.69) < 0.02);
    assert.ok(Math.abs(backHmm - 53.57) < 0.02);
  });

  test("calculates exact pixel capture coordinates relative to rendered page dimensions (300 DPI & 600 DPI)", () => {
    // 300 DPI A4 (595*300/72 x 842*300/72 => 2479 x 3508)
    const result300 = detectUtiitslPanCard(2479, 3508);
    assert.equal(result300.detected, true);
    assert.equal(result300.strategyUsed, "utiitsl-fixed-a4-normalized-coords");
    assert.deepEqual(result300.frontCrop, {
      x: Math.round(0.06230 * 2479),
      y: Math.round(0.78318 * 3508),
      width: Math.round(0.47047 * 2479) - Math.round(0.06230 * 2479),
      height: Math.round(0.96355 * 3508) - Math.round(0.78318 * 3508),
    });
    assert.deepEqual(result300.backCrop, {
      x: Math.round(0.53071 * 2479),
      y: Math.round(0.78348 * 3508),
      width: Math.round(0.93896 * 2479) - Math.round(0.53071 * 2479),
      height: Math.round(0.96385 * 3508) - Math.round(0.78348 * 3508),
    });

    // 600 DPI A4 (4958 x 7017)
    const result600 = detectUtiitslPanCard(4958, 7017);
    assert.equal(result600.detected, true);
    assert.deepEqual(
      result600.frontCrop,
      calculateUtiitslCaptureCrop(UTIITSL_PAN_CAPTURE_COORDINATES.front, 4958, 7017)
    );
    assert.deepEqual(
      result600.backCrop,
      calculateUtiitslCaptureCrop(UTIITSL_PAN_CAPTURE_COORDINATES.back, 4958, 7017)
    );
  });

  test("safely rejects rotated PDFs and unsupported page layouts without returning invalid UTIITSL crops", () => {
    // 1. Landscape page
    const landscape = detectUtiitslPanCard(3508, 2479);
    assert.equal(landscape.detected, false);
    assert.equal(landscape.confidence, 0);
    assert.equal(landscape.strategyUsed, "utiitsl-fixed-a4-layout-rejected");
    assert.match(landscape.message, /landscape|portrait/i);

    // 2. Rotated PDF metadata (90°, 180°, 270°)
    for (const rot of [90, 180, 270]) {
      const rotated = detectUtiitslPanCard(2479, 3508, { pdfRotation: rot });
      assert.equal(rotated.detected, false, `Rotation ${rot}° must be rejected`);
      assert.equal(rotated.confidence, 0);
      assert.match(rotated.message, /rotated pdf/i);
    }

    // 3. US Letter portrait (612 x 792 pt -> 2550 x 3300 px, aspect ~0.773 > 0.75)
    const letter = detectUtiitslPanCard(2550, 3300, { pageWidthPt: 612, pageHeightPt: 792 });
    assert.equal(letter.detected, false);
    assert.match(letter.message, /unsupported page layout|a4 portrait/i);

    // 4. Too small resolution
    const tiny = detectUtiitslPanCard(50, 70);
    assert.equal(tiny.detected, false);
    assert.equal(validateUtiitslPageLayout(50, 70).reason, "resolution-too-small");
  });
});

describe("Independent Dispatch & NSDL Preservation", () => {
  test("PAN format registry defaults to NSDL (Protean) e-PAN and exposes both formats", () => {
    assert.equal(DEFAULT_PAN_FORMAT, "nsdl");
    assert.deepEqual(
      PAN_CARD_FORMATS.map((f) => ({ id: f.id, label: f.label })),
      [
        { id: "nsdl", label: "NSDL (Protean) e-PAN" },
        { id: "utiitsl", label: "UTIITSL e-PAN" },
      ]
    );
    assert.equal(getPanFormatDefinition().id, "nsdl");
    assert.equal(getPanFormatDefinition("utiitsl").label, "UTIITSL e-PAN");
  });

  test("NSDL measurements and default PAN detection remain completely unchanged", () => {
    assert.deepEqual(PAN_CARD_MEASUREMENTS.front, {
      xMin: 0.1151,
      xMax: 0.5086,
      yMin: 0.7731,
      yMax: 0.9480,
    });
    assert.deepEqual(PAN_CARD_MEASUREMENTS.back, {
      xMin: 0.5185,
      xMax: 0.9119,
      yMin: 0.7731,
      yMax: 0.9480,
    });

    const buffer = createBlankBuffer(4959, 7017);
    const nsdlDirect = detectPanCardInPixelBuffer(buffer);
    const nsdlDefaultDispatch = detectDocumentByStrategy(buffer, "pan");
    const nsdlExplicitDispatch = detectDocumentByStrategy(buffer, "pan", { panFormat: "nsdl" });

    assert.equal(nsdlDefaultDispatch.strategyUsed, "pan-dashed-cutbox-fold-colored-bbox");
    assert.deepEqual(nsdlDefaultDispatch.frontCrop, nsdlDirect.frontCrop);
    assert.deepEqual(nsdlExplicitDispatch.frontCrop, nsdlDirect.frontCrop);
    assert.deepEqual(nsdlExplicitDispatch.backCrop, nsdlDirect.backCrop);
  });

  test("UTIITSL strategy dispatches independently via detectDocumentByStrategy and detectDualDocumentBoundaries", async () => {
    const buffer = createBlankBuffer(2479, 3508);
    const utiResult = detectDualDocumentInPixelBuffer(buffer, {
      docTypeId: "pan",
      panFormat: "utiitsl",
    });

    assert.equal(utiResult.detected, true);
    assert.equal(utiResult.strategyUsed, "utiitsl-fixed-a4-normalized-coords");
    assert.deepEqual(
      utiResult.frontCrop,
      calculateUtiitslCaptureCrop(UTIITSL_PAN_CAPTURE_COORDINATES.front, 2479, 3508)
    );
    assert.deepEqual(
      utiResult.backCrop,
      calculateUtiitslCaptureCrop(UTIITSL_PAN_CAPTURE_COORDINATES.back, 2479, 3508)
    );

    // Also verify detectDualDocumentBoundaries bypasses thumbnail downsampling for UTIITSL
    const fakeCanvas = { width: 4958, height: 7017 };
    const boundaryResult = await detectDualDocumentBoundaries(fakeCanvas, 4958, 7017, {
      docTypeId: "pan",
      panFormat: "utiitsl",
    });
    assert.equal(boundaryResult.detected, true);
    assert.equal(boundaryResult.strategyUsed, "utiitsl-fixed-a4-normalized-coords");
    assert.deepEqual(
      boundaryResult.frontCrop,
      calculateUtiitslCaptureCrop(UTIITSL_PAN_CAPTURE_COORDINATES.front, 4958, 7017)
    );
  });
});

describe("useDocumentStudio PAN Format Switching & Safe Workflow Integration", () => {
  test("defaults to NSDL and switches cleanly between NSDL and UTIITSL on an A4 PDF without stale state", async () => {
    const hook = mountDocumentStudio("pan");
    assert.equal(hook.current.panFormat, "nsdl");
    assert.equal(hook.current.state.panFormat, "nsdl");

    const pdfFile = await createPdfFile({ width: 595, height: 842, fileName: "epan.pdf" });
    mockImageSize = { width: 4958, height: 7017 };

    await hook.act(async () => {
      await hook.current.uploadDocumentFile(pdfFile);
    });

    assert.equal(hook.current.hasAnyFile, true);
    assert.equal(hook.current.state.front.isCropped, true);
    assert.equal(hook.current.state.back.isCropped, true);
    const nsdlFrontCrop = hook.current.state.front.crop;
    const nsdlFrontUrl = hook.current.state.front.croppedPreviewUrl;

    // Simulate a manual crop override and rotation before switching formats
    await hook.act(async () => {
      await hook.current.applyCrop(
        "front",
        { x: 100, y: 100, width: 500, height: 315 },
        90
      );
    });
    assert.equal(hook.current.state.front.isManualCrop, true);
    assert.equal(hook.current.state.front.rotation, 90);

    // Switch to UTIITSL: stale manual crop, rotation, and URLs must be cleared and replaced
    await hook.act(async () => {
      await hook.current.setPanFormat("utiitsl");
    });

    assert.equal(hook.current.panFormat, "utiitsl");
    assert.equal(hook.current.state.panFormat, "utiitsl");
    assert.equal(hook.current.state.front.isManualCrop, false);
    assert.equal(hook.current.state.front.rotation, 0);
    assert.equal(hook.current.state.autoDetectStatus.status, "success");

    const expectedUtiFront = calculateUtiitslCaptureCrop(
      UTIITSL_PAN_CAPTURE_COORDINATES.front,
      4958,
      7017
    );
    const expectedUtiBack = calculateUtiitslCaptureCrop(
      UTIITSL_PAN_CAPTURE_COORDINATES.back,
      4958,
      7017
    );
    assert.deepEqual(hook.current.state.front.crop, expectedUtiFront);
    assert.deepEqual(hook.current.state.back.crop, expectedUtiBack);
    assert.ok(revokedUrls.has(nsdlFrontUrl), "Old NSDL preview URL must be revoked on switch");

    // Switch back to NSDL: UTIITSL crops must be cleared and NSDL restored
    await hook.act(async () => {
      await hook.current.setPanFormat("nsdl");
    });

    assert.equal(hook.current.panFormat, "nsdl");
    assert.deepEqual(hook.current.state.front.crop, nsdlFrontCrop);
  });

  test("safely rejects a rotated PDF in UTIITSL mode without silently producing cropped outputs", async () => {
    const hook = mountDocumentStudio("pan");

    await hook.act(async () => {
      await hook.current.setPanFormat("utiitsl");
    });

    const rotatedPdf = await createPdfFile({
      width: 595,
      height: 842,
      rotation: 180,
      fileName: "rotated-utiitsl.pdf",
    });
    mockImageSize = { width: 4958, height: 7017 };

    await hook.act(async () => {
      await hook.current.uploadDocumentFile(rotatedPdf);
    });

    assert.equal(hook.current.hasAnyFile, true);
    assert.equal(hook.current.state.autoDetectStatus.status, "failed");
    assert.match(hook.current.state.autoDetectStatus.message || "", /rotated pdf/i);
    assert.equal(hook.current.state.front.isCropped, false);
    assert.equal(hook.current.state.back.isCropped, false);
    assert.equal(hook.current.state.front.croppedPreviewUrl, null);
    assert.equal(hook.current.state.back.croppedPreviewUrl, null);
  });

  test("safely rejects a landscape / non-A4 PDF in UTIITSL mode", async () => {
    const hook = mountDocumentStudio("pan");

    await hook.act(async () => {
      await hook.current.setPanFormat("utiitsl");
    });

    const landscapePdf = await createPdfFile({
      width: 842,
      height: 595,
      fileName: "landscape.pdf",
    });
    mockImageSize = { width: 7017, height: 4958 };

    await hook.act(async () => {
      await hook.current.uploadDocumentFile(landscapePdf);
    });

    assert.equal(hook.current.state.autoDetectStatus.status, "failed");
    assert.match(
      hook.current.state.autoDetectStatus.message || "",
      /landscape|portrait|unsupported/i
    );
    assert.equal(hook.current.state.front.isCropped, false);
    assert.equal(hook.current.state.back.isCropped, false);
  });
});

describe("PAN Card Workspace UI Integration", () => {
  test("DocumentStudioWorkspace exposes PAN format dropdown near workspace heading with NSDL default and dynamic description", () => {
    const workspacePath = path.join(
      ROOT_DIR,
      "src/components/document-studio/DocumentStudioWorkspace.tsx"
    );
    const src = fs.readFileSync(workspacePath, "utf8");

    assert.ok(src.includes("pan-format-selector"), "Empty-state workspace must include PAN format dropdown");
    assert.ok(src.includes("pan-format-selector-active"), "Active workspace must include PAN format dropdown");
    assert.ok(src.includes("PAN_CARD_FORMATS"), "Workspace must render options from PAN_CARD_FORMATS");
    assert.ok(src.includes("isPanMode"), "Dropdown must be gated to PAN Card mode only");
    assert.ok(
      src.includes("currentPanFormatDef.workspaceDescription"),
      "Workspace description must update dynamically based on selected PAN format"
    );
  });
});
