import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

function readWorkspaceFile(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), "utf8");
}

describe("Photo Studio Shared Sticky & Independently Scrollable Workspace", () => {
  const splitSrc = readWorkspaceFile(
    "src/components/photo-studio/PhotoStudioSplitWorkspace.tsx"
  );
  const pageSrc = readWorkspaceFile("src/app/tools/photo-studio/page.tsx");
  const sheetWorkspaceSrc = readWorkspaceFile(
    "src/components/photo-studio/sheet/PhotoSheetWorkspace.tsx"
  );
  const globalsCss = readWorkspaceFile("src/app/globals.css");

  it("defines shared PhotoStudioSplitWorkspace used by both Step 1 and Step 2", () => {
    assert.match(splitSrc, /export const PhotoStudioSplitWorkspace/);
    assert.match(splitSrc, /settingsPosition:\s*"left"\s*\|\s*"right"/);
    assert.match(splitSrc, /data-studio-pane="settings"/);
    assert.match(splitSrc, /data-studio-pane="preview"/);
    assert.match(splitSrc, /studio-scroll-pane/);
  });

  it("calculates viewport-aware height from header and visualViewport rather than blindly 100vh", () => {
    assert.match(splitSrc, /document\.querySelector\(["']header["']\)/);
    assert.match(splitSrc, /window\.visualViewport\?\.height\s*\?\?\s*window\.innerHeight/);
    assert.match(splitSrc, /--studio-sticky-top/);
    assert.match(splitSrc, /--studio-pane-height/);
  });

  it("applies sticky, overflow-y auto, min-height 0, overscroll-behavior contain, and subtle scrollbars on desktop", () => {
    assert.match(globalsCss, /@media screen and \(min-width:\s*1024px\) and \(min-height:\s*620px\)/);
    assert.match(globalsCss, /\.studio-scroll-pane\s*\{[\s\S]*?position:\s*sticky;/);
    assert.match(globalsCss, /\.studio-scroll-pane\s*\{[\s\S]*?min-height:\s*0;/);
    assert.match(globalsCss, /\.studio-scroll-pane\s*\{[\s\S]*?overflow-y:\s*auto;/);
    assert.match(globalsCss, /\.studio-scroll-pane\s*\{[\s\S]*?overscroll-behavior:\s*contain;/);
    assert.match(globalsCss, /\.studio-scroll-pane::-webkit-scrollbar-track\s*\{[\s\S]*?background:\s*transparent;/);
  });

  it("adapts tablet column widths and preserves single-column mobile flow", () => {
    assert.match(splitSrc, /grid-cols-1\s+lg:grid-cols-12/);
    assert.match(splitSrc, /lg:col-span-6\s+xl:col-span-5/);
    assert.match(splitSrc, /lg:col-span-6\s+xl:col-span-7/);
  });

  it("wires Step 1 (Crop & Framing) with preview on left and settings on right", () => {
    assert.match(pageSrc, /<PhotoStudioSplitWorkspace[\s\S]*?workspaceId="step-1-crop"/);
    assert.match(pageSrc, /settingsPosition="right"/);
    assert.match(pageSrc, /<InteractiveCropEditor/);
    assert.match(pageSrc, /<CropPreviewCard/);
    assert.match(pageSrc, /<PhotoStudioInfoPanel/);
    assert.match(pageSrc, /<PhotoPresetSelector/);
    assert.match(pageSrc, /<PhotoDimensionsPanel/);
  });

  it("wires Step 2 (A4 / 4x6 Sheet Generator) with settings on left and preview on right", () => {
    assert.match(sheetWorkspaceSrc, /<PhotoStudioSplitWorkspace[\s\S]*?workspaceId="step-2-sheet"/);
    assert.match(sheetWorkspaceSrc, /settingsPosition="left"/);
    assert.match(sheetWorkspaceSrc, /<SheetControlsPanel/);
    assert.match(sheetWorkspaceSrc, /<SheetPreviewPanel/);
  });
});
