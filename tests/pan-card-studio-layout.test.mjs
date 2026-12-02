import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

function readFile(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), "utf8");
}

describe("PAN Card Studio — Replicated 3-Column UI Restructuring", () => {
  const pageSrc = readFile("src/app/tools/pan-card-crop/page.tsx");
  const moduleLayoutSrc = readFile("src/components/layout/ModuleLayout.tsx");
  const workspaceSrc = readFile(
    "src/components/document-studio/DocumentStudioWorkspace.tsx"
  );
  const panWorkspaceSrc = readFile(
    "src/components/document-studio/PanCardStudioWorkspace.tsx"
  );
  const rationWorkspaceSrc = readFile(
    "src/components/document-studio/RationCardStudioWorkspace.tsx"
  );
  const aadhaarWorkspaceSrc = readFile(
    "src/components/document-studio/AadhaarCardStudioWorkspace.tsx"
  );

  it("wires /tools/pan-card-crop with ModuleLayout fullWidth and locked pan type", () => {
    assert.match(pageSrc, /<ModuleLayout\s+tool=\{tool\}\s+fullWidth/);
    assert.match(
      pageSrc,
      /<DocumentStudioWorkspace\s+initialDocType="pan"\s+lockDocType=\{true\}/
    );
    assert.match(moduleLayoutSrc, /fullWidth\?:\s*boolean/);
  });

  it("routes active pan workspace in DocumentStudioWorkspace to PanCardStudioWorkspace while preserving Ration Card, Aadhaar, and other doc types", () => {
    assert.match(
      workspaceSrc,
      /hasAnyFile && state\.selectedDocType === "pan"/
    );
    assert.match(workspaceSrc, /<PanCardStudioWorkspace/);
    assert.match(
      workspaceSrc,
      /hasAnyFile && state\.selectedDocType === "aadhaar"/
    );
    assert.match(
      workspaceSrc,
      /hasAnyFile && state\.selectedDocType === "ration-card"/
    );
    assert.match(workspaceSrc, /supportsPasswordPdf && pdfPassword\.status !== "idle"/);
  });

  it("preserves PAN-specific format selector (NSDL / UTIITSL) and dynamic description inside Group A", () => {
    assert.match(panWorkspaceSrc, /id="pan-format-selector-active"/);
    assert.match(panWorkspaceSrc, /PAN_CARD_FORMATS/);
    assert.match(panWorkspaceSrc, /setPanFormat/);
    assert.match(panWorkspaceSrc, /currentPanFormatDef\.workspaceDescription/);
    assert.match(panWorkspaceSrc, /currentPanFormatDef\.badge/);
  });

  it("replicates the exact 3-column desktop proportions, sticky classes, and responsive breakpoints from Ration Card and Aadhaar Studios", () => {
    assert.match(
      panWorkspaceSrc,
      /grid-cols-1 md:grid-cols-\[300px_minmax\(0,1fr\)\] lg:grid-cols-\[275px_minmax\(0,1fr\)_minmax\(0,1fr\)\] xl:grid-cols-\[clamp\(305px,24\.5%,380px\)_minmax\(0,1fr\)_minmax\(0,1fr\)\]/
    );
    assert.match(panWorkspaceSrc, /ration-sidebar-scroll/);
    assert.match(panWorkspaceSrc, /ration-preview-sticky/);
    assert.match(panWorkspaceSrc, /aria-label="PAN Card Settings Sidebar"/);
    assert.match(panWorkspaceSrc, /side="front"[\s\S]*?expandedPreview=\{true\}/);
    assert.match(panWorkspaceSrc, /side="back"[\s\S]*?expandedPreview=\{true\}/);
    assert.doesNotMatch(panWorkspaceSrc, /Ration Card|Aadhaar/);
  });

  it("organizes Groups A-F in the left sidebar and places full-width Layout Preview directly below the 3-column workspace", () => {
    assert.match(panWorkspaceSrc, /GROUP A: SOURCE & DOCUMENT CONTROLS/);
    assert.match(panWorkspaceSrc, /GROUP B: DOCUMENT ENHANCEMENT/);
    assert.match(panWorkspaceSrc, /GROUP C: PRINT QUALITY & DIMENSIONS/);
    assert.match(panWorkspaceSrc, /GROUP D: DOCUMENT PREVIEW ADJUSTMENTS/);
    assert.match(panWorkspaceSrc, /<DocumentPrintStudioSidebarControls/);
    assert.match(panWorkspaceSrc, /<DocumentPrintStudioLayoutPreview/);

    const sidebarIdx = panWorkspaceSrc.indexOf("<DocumentPrintStudioSidebarControls");
    const frontIdx = panWorkspaceSrc.indexOf('side="front"');
    const backIdx = panWorkspaceSrc.indexOf('side="back"');
    const layoutPreviewIdx = panWorkspaceSrc.indexOf("<DocumentPrintStudioLayoutPreview");

    assert.ok(sidebarIdx > 0 && frontIdx > sidebarIdx && backIdx > frontIdx);
    assert.ok(
      layoutPreviewIdx > backIdx,
      "Layout Preview must be positioned below the Front & Back preview workspace"
    );
  });

  it("matches RationCardStudioWorkspace and AadhaarCardStudioWorkspace structural classes", () => {
    for (const cls of [
      "ration-sidebar-scroll",
      "ration-preview-sticky",
      "useDocumentPrintStudioController",
    ]) {
      assert.ok(rationWorkspaceSrc.includes(cls));
      assert.ok(aadhaarWorkspaceSrc.includes(cls));
      assert.ok(panWorkspaceSrc.includes(cls));
    }
  });
});
