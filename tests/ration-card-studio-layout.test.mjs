import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

function readFile(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), "utf8");
}

describe("Ration Card Studio — 3-Column UI Restructuring", () => {
  const pageSrc = readFile("src/app/tools/ration-card-crop/page.tsx");
  const moduleLayoutSrc = readFile("src/components/layout/ModuleLayout.tsx");
  const workspaceSrc = readFile(
    "src/components/document-studio/DocumentStudioWorkspace.tsx"
  );
  const rationWorkspaceSrc = readFile(
    "src/components/document-studio/RationCardStudioWorkspace.tsx"
  );
  const sideWorkspaceSrc = readFile(
    "src/components/document-studio/DocumentSideWorkspace.tsx"
  );
  const printStudioSrc = readFile(
    "src/components/document-studio/DocumentPrintStudio.tsx"
  );
  const globalsCss = readFile("src/app/globals.css");

  it("wires /tools/ration-card-crop with ModuleLayout fullWidth and locked ration-card type", () => {
    assert.match(pageSrc, /<ModuleLayout\s+tool=\{tool\}\s+fullWidth/);
    assert.match(
      pageSrc,
      /<DocumentStudioWorkspace\s+initialDocType="ration-card"\s+lockDocType=\{true\}/
    );
    assert.match(moduleLayoutSrc, /fullWidth\?:\s*boolean/);
    assert.match(moduleLayoutSrc, /max-w-\[1920px\]/);
  });

  it("routes active ration-card workspace in DocumentStudioWorkspace to RationCardStudioWorkspace while preserving other doc types", () => {
    assert.match(
      workspaceSrc,
      /hasAnyFile && state\.selectedDocType === "ration-card"/
    );
    assert.match(workspaceSrc, /<RationCardStudioWorkspace/);
    assert.match(
      workspaceSrc,
      /hasAnyFile &&[\s\S]*?state\.selectedDocType !== "ration-card"/
    );
  });

  it("renders three-column desktop layout with sticky independently scrollable left sidebar and side-by-side Front/Back previews", () => {
    assert.match(
      rationWorkspaceSrc,
      /lg:grid-cols-\[275px_minmax\(0,1fr\)_minmax\(0,1fr\)\]/
    );
    assert.match(
      rationWorkspaceSrc,
      /xl:grid-cols-\[clamp\(305px,24\.5%,380px\)_minmax\(0,1fr\)_minmax\(0,1fr\)\]/
    );
    assert.match(rationWorkspaceSrc, /ration-sidebar-scroll/);
    assert.match(rationWorkspaceSrc, /ration-preview-sticky/);
    assert.match(rationWorkspaceSrc, /side="front"[\s\S]*?expandedPreview=\{true\}/);
    assert.match(rationWorkspaceSrc, /side="back"[\s\S]*?expandedPreview=\{true\}/);
  });

  it("defines desktop-only sticky + overflow-y: auto + min-height: 0 rules in globals.css without mobile scroll traps", () => {
    assert.match(
      globalsCss,
      /@media screen and \(min-width:\s*1024px\) and \(min-height:\s*520px\)/
    );
    assert.match(globalsCss, /\.ration-sidebar-scroll\s*\{[\s\S]*?position:\s*sticky;/);
    assert.match(globalsCss, /\.ration-sidebar-scroll\s*\{[\s\S]*?min-height:\s*0;/);
    assert.match(globalsCss, /\.ration-sidebar-scroll\s*\{[\s\S]*?overflow-y:\s*auto;/);
    assert.match(globalsCss, /\.ration-preview-sticky\s*\{[\s\S]*?position:\s*sticky;/);
  });

  it("computes viewport-aware sticky offset and pane height dynamically from header height", () => {
    assert.match(rationWorkspaceSrc, /document\.querySelector\(["']header["']\)/);
    assert.match(
      rationWorkspaceSrc,
      /window\.visualViewport\?\.height\s*\?\?\s*window\.innerHeight/
    );
    assert.match(rationWorkspaceSrc, /--studio-sticky-top/);
    assert.match(rationWorkspaceSrc, /--studio-pane-height/);
  });

  it("organizes Groups A-F in the left sidebar and places full-width Layout Preview directly below the 3-column workspace", () => {
    assert.match(rationWorkspaceSrc, /GROUP A: SOURCE & DOCUMENT CONTROLS/);
    assert.match(rationWorkspaceSrc, /GROUP B: DOCUMENT ENHANCEMENT/);
    assert.match(rationWorkspaceSrc, /GROUP C: PRINT QUALITY & DIMENSIONS/);
    assert.match(rationWorkspaceSrc, /GROUP D: DOCUMENT PREVIEW ADJUSTMENTS/);
    assert.match(rationWorkspaceSrc, /<DocumentPrintStudioSidebarControls/);
    assert.match(rationWorkspaceSrc, /<DocumentPrintStudioLayoutPreview/);

    const sidebarIdx = rationWorkspaceSrc.indexOf("<DocumentPrintStudioSidebarControls");
    const frontIdx = rationWorkspaceSrc.indexOf('side="front"');
    const backIdx = rationWorkspaceSrc.indexOf('side="back"');
    const layoutPreviewIdx = rationWorkspaceSrc.indexOf("<DocumentPrintStudioLayoutPreview");

    assert.ok(sidebarIdx > 0 && frontIdx > sidebarIdx && backIdx > frontIdx);
    assert.ok(
      layoutPreviewIdx > backIdx,
      "Layout Preview must be positioned below the Front & Back preview workspace"
    );
  });

  it("shares a single Print Studio controller between sidebar settings/exports and the full-width Layout Preview", () => {
    assert.match(printStudioSrc, /export function useDocumentPrintStudioController/);
    assert.match(printStudioSrc, /export const DocumentPrintStudioLayoutPreview/);
    assert.match(printStudioSrc, /export const DocumentPrintStudioSidebarControls/);
    assert.match(sideWorkspaceSrc, /expandedPreview\s*=\s*false/);
  });
});
