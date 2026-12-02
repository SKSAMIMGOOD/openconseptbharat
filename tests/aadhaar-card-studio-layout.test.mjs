import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

function readFile(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), "utf8");
}

describe("Aadhaar Card Studio — Replicated 3-Column UI Restructuring", () => {
  const pageSrc = readFile("src/app/tools/aadhaar-card-crop/page.tsx");
  const moduleLayoutSrc = readFile("src/components/layout/ModuleLayout.tsx");
  const workspaceSrc = readFile(
    "src/components/document-studio/DocumentStudioWorkspace.tsx"
  );
  const aadhaarWorkspaceSrc = readFile(
    "src/components/document-studio/AadhaarCardStudioWorkspace.tsx"
  );
  const rationWorkspaceSrc = readFile(
    "src/components/document-studio/RationCardStudioWorkspace.tsx"
  );

  it("wires /tools/aadhaar-card-crop with ModuleLayout fullWidth and locked aadhaar type", () => {
    assert.match(pageSrc, /<ModuleLayout\s+tool=\{tool\}\s+fullWidth/);
    assert.match(
      pageSrc,
      /<DocumentStudioWorkspace\s+initialDocType="aadhaar"\s+lockDocType=\{true\}/
    );
    assert.match(moduleLayoutSrc, /fullWidth\?:\s*boolean/);
  });

  it("routes active aadhaar workspace in DocumentStudioWorkspace to AadhaarCardStudioWorkspace while preserving Ration Card and other doc types", () => {
    assert.match(
      workspaceSrc,
      /hasAnyFile && state\.selectedDocType === "aadhaar"/
    );
    assert.match(workspaceSrc, /<AadhaarCardStudioWorkspace/);
    assert.match(
      workspaceSrc,
      /hasAnyFile && state\.selectedDocType === "ration-card"/
    );
    assert.match(workspaceSrc, /<RationCardStudioWorkspace/);
    assert.match(workspaceSrc, /supportsPasswordPdf && pdfPassword\.status !== "idle"/);
  });

  it("replicates the exact 3-column desktop proportions, sticky classes, and responsive breakpoints from Ration Card Studio", () => {
    assert.match(
      aadhaarWorkspaceSrc,
      /grid-cols-1 md:grid-cols-\[300px_minmax\(0,1fr\)\] lg:grid-cols-\[275px_minmax\(0,1fr\)_minmax\(0,1fr\)\] xl:grid-cols-\[clamp\(305px,24\.5%,380px\)_minmax\(0,1fr\)_minmax\(0,1fr\)\]/
    );
    assert.match(aadhaarWorkspaceSrc, /ration-sidebar-scroll/);
    assert.match(aadhaarWorkspaceSrc, /ration-preview-sticky/);
    assert.match(aadhaarWorkspaceSrc, /aria-label="Aadhaar Card Settings Sidebar"/);
    assert.match(aadhaarWorkspaceSrc, /side="front"[\s\S]*?expandedPreview=\{true\}/);
    assert.match(aadhaarWorkspaceSrc, /side="back"[\s\S]*?expandedPreview=\{true\}/);
    assert.doesNotMatch(aadhaarWorkspaceSrc, /Ration Card/);
  });

  it("organizes Groups A-F in the left sidebar and places full-width Layout Preview directly below the 3-column workspace", () => {
    assert.match(aadhaarWorkspaceSrc, /GROUP A: SOURCE & DOCUMENT CONTROLS/);
    assert.match(aadhaarWorkspaceSrc, /GROUP B: DOCUMENT ENHANCEMENT/);
    assert.match(aadhaarWorkspaceSrc, /GROUP C: PRINT QUALITY & DIMENSIONS/);
    assert.match(aadhaarWorkspaceSrc, /GROUP D: DOCUMENT PREVIEW ADJUSTMENTS/);
    assert.match(aadhaarWorkspaceSrc, /<DocumentPrintStudioSidebarControls/);
    assert.match(aadhaarWorkspaceSrc, /<DocumentPrintStudioLayoutPreview/);

    const sidebarIdx = aadhaarWorkspaceSrc.indexOf("<DocumentPrintStudioSidebarControls");
    const frontIdx = aadhaarWorkspaceSrc.indexOf('side="front"');
    const backIdx = aadhaarWorkspaceSrc.indexOf('side="back"');
    const layoutPreviewIdx = aadhaarWorkspaceSrc.indexOf("<DocumentPrintStudioLayoutPreview");

    assert.ok(sidebarIdx > 0 && frontIdx > sidebarIdx && backIdx > frontIdx);
    assert.ok(
      layoutPreviewIdx > backIdx,
      "Layout Preview must be positioned below the Front & Back preview workspace"
    );
  });

  it("matches RationCardStudioWorkspace structural classes and responsive order", () => {
    assert.ok(
      rationWorkspaceSrc.includes("ration-sidebar-scroll") &&
        aadhaarWorkspaceSrc.includes("ration-sidebar-scroll")
    );
    assert.ok(
      rationWorkspaceSrc.includes("ration-preview-sticky") &&
        aadhaarWorkspaceSrc.includes("ration-preview-sticky")
    );
    assert.ok(
      rationWorkspaceSrc.includes("useDocumentPrintStudioController") &&
        aadhaarWorkspaceSrc.includes("useDocumentPrintStudioController")
    );
  });
});
