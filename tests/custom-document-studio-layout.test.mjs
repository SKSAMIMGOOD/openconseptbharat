import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

function readFile(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), "utf8");
}

describe("Custom Document Studio — Replicated 3-Column UI Restructuring", () => {
  const docStudioPageSrc = readFile("src/app/tools/document-studio/page.tsx");
  const workspaceSrc = readFile(
    "src/components/document-studio/DocumentStudioWorkspace.tsx"
  );
  const customWorkspaceSrc = readFile(
    "src/components/document-studio/CustomDocumentStudioWorkspace.tsx"
  );
  const rationWorkspaceSrc = readFile(
    "src/components/document-studio/RationCardStudioWorkspace.tsx"
  );
  const aadhaarWorkspaceSrc = readFile(
    "src/components/document-studio/AadhaarCardStudioWorkspace.tsx"
  );
  const panWorkspaceSrc = readFile(
    "src/components/document-studio/PanCardStudioWorkspace.tsx"
  );
  const voterWorkspaceSrc = readFile(
    "src/components/document-studio/VoterCardStudioWorkspace.tsx"
  );

  it("supports fullWidth ModuleLayout and ?type=custom mapping in /tools/document-studio", () => {
    assert.match(docStudioPageSrc, /<ModuleLayout\s+tool=\{tool\}\s+fullWidth/);
    assert.match(docStudioPageSrc, /initialDocType\s*=\s*["']custom["']/);
  });

  it("routes active custom workspace in DocumentStudioWorkspace to CustomDocumentStudioWorkspace while preserving all other doc types", () => {
    assert.match(
      workspaceSrc,
      /hasAnyFile && state\.selectedDocType === "custom"/
    );
    assert.match(workspaceSrc, /<CustomDocumentStudioWorkspace/);
    assert.match(workspaceSrc, /hasAnyFile && state\.selectedDocType === "voter-id"/);
    assert.match(workspaceSrc, /hasAnyFile && state\.selectedDocType === "pan"/);
    assert.match(workspaceSrc, /hasAnyFile && state\.selectedDocType === "aadhaar"/);
    assert.match(workspaceSrc, /hasAnyFile && state\.selectedDocType === "ration-card"/);
  });

  it("preserves Custom Document side selection (both, front-only, back-only) and interactive custom dimensions info without copying other doc-specific controls", () => {
    assert.match(customWorkspaceSrc, /Custom Document Sides/);
    assert.match(customWorkspaceSrc, /setCustomSidesMode\("both"\)/);
    assert.match(customWorkspaceSrc, /setCustomSidesMode\("front-only"\)/);
    assert.match(customWorkspaceSrc, /setCustomSidesMode\("back-only"\)/);
    assert.match(customWorkspaceSrc, /Custom Dimensions/);
    assert.doesNotMatch(
      customWorkspaceSrc,
      /Ration Card|Aadhaar|PAN_CARD_FORMATS|pan-format-selector|Voter/
    );
  });

  it("replicates the exact 3-column desktop proportions, sticky classes, and responsive breakpoints", () => {
    assert.match(
      customWorkspaceSrc,
      /grid-cols-1 md:grid-cols-\[300px_minmax\(0,1fr\)\] lg:grid-cols-\[275px_minmax\(0,1fr\)_minmax\(0,1fr\)\] xl:grid-cols-\[clamp\(305px,24\.5%,380px\)_minmax\(0,1fr\)_minmax\(0,1fr\)\]/
    );
    assert.match(customWorkspaceSrc, /ration-sidebar-scroll/);
    assert.match(customWorkspaceSrc, /ration-preview-sticky/);
    assert.match(customWorkspaceSrc, /aria-label="Custom Document Settings Sidebar"/);
    assert.match(customWorkspaceSrc, /side="front"[\s\S]*?expandedPreview=\{true\}/);
    assert.match(customWorkspaceSrc, /side="back"[\s\S]*?expandedPreview=\{true\}/);
  });

  it("organizes Groups A-F in the left sidebar and places full-width Layout Preview directly below the 3-column workspace", () => {
    assert.match(customWorkspaceSrc, /GROUP A: SOURCE & DOCUMENT CONTROLS/);
    assert.match(customWorkspaceSrc, /GROUP B: DOCUMENT ENHANCEMENT/);
    assert.match(customWorkspaceSrc, /GROUP C: PRINT QUALITY & DIMENSIONS/);
    assert.match(customWorkspaceSrc, /GROUP D: DOCUMENT PREVIEW ADJUSTMENTS/);
    assert.match(customWorkspaceSrc, /<DocumentPrintStudioSidebarControls/);
    assert.match(customWorkspaceSrc, /<DocumentPrintStudioLayoutPreview/);

    const sidebarIdx = customWorkspaceSrc.indexOf("<DocumentPrintStudioSidebarControls");
    const frontIdx = customWorkspaceSrc.indexOf('side="front"');
    const backIdx = customWorkspaceSrc.indexOf('side="back"');
    const layoutPreviewIdx = customWorkspaceSrc.indexOf("<DocumentPrintStudioLayoutPreview");

    assert.ok(sidebarIdx > 0 && frontIdx > sidebarIdx && backIdx > frontIdx);
    assert.ok(
      layoutPreviewIdx > backIdx,
      "Layout Preview must be positioned below the Front & Back preview workspace"
    );
  });

  it("matches Ration, Aadhaar, PAN, and Voter Studio structural classes", () => {
    for (const cls of [
      "ration-sidebar-scroll",
      "ration-preview-sticky",
      "useDocumentPrintStudioController",
    ]) {
      assert.ok(rationWorkspaceSrc.includes(cls));
      assert.ok(aadhaarWorkspaceSrc.includes(cls));
      assert.ok(panWorkspaceSrc.includes(cls));
      assert.ok(voterWorkspaceSrc.includes(cls));
      assert.ok(customWorkspaceSrc.includes(cls));
    }
  });
});
