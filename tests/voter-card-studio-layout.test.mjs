import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

function readFile(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), "utf8");
}

describe("Voter Card Studio — Replicated 3-Column UI Restructuring", () => {
  const docStudioPageSrc = readFile("src/app/tools/document-studio/page.tsx");
  const moduleLayoutSrc = readFile("src/components/layout/ModuleLayout.tsx");
  const workspaceSrc = readFile(
    "src/components/document-studio/DocumentStudioWorkspace.tsx"
  );
  const voterWorkspaceSrc = readFile(
    "src/components/document-studio/VoterCardStudioWorkspace.tsx"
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

  it("enables fullWidth ModuleLayout on /tools/document-studio while preserving ?type=voter-id mapping", () => {
    assert.match(docStudioPageSrc, /<ModuleLayout\s+tool=\{tool\}\s+fullWidth/);
    assert.match(docStudioPageSrc, /initialDocType\s*=\s*["']voter-id["']/);
    assert.match(moduleLayoutSrc, /fullWidth\?:\s*boolean/);
  });

  it("routes active voter-id workspace in DocumentStudioWorkspace to VoterCardStudioWorkspace while preserving Ration, Aadhaar, PAN, and Custom", () => {
    assert.match(
      workspaceSrc,
      /hasAnyFile && state\.selectedDocType === "voter-id"/
    );
    assert.match(workspaceSrc, /<VoterCardStudioWorkspace/);
    assert.match(
      workspaceSrc,
      /hasAnyFile && state\.selectedDocType === "pan"/
    );
    assert.match(
      workspaceSrc,
      /hasAnyFile && state\.selectedDocType === "aadhaar"/
    );
    assert.match(
      workspaceSrc,
      /hasAnyFile && state\.selectedDocType === "ration-card"/
    );
    assert.match(workspaceSrc, /state\.selectedDocType !== "voter-id"/);
  });

  it("replicates the exact 3-column desktop proportions, sticky classes, and responsive breakpoints without Ration/Aadhaar/PAN specifics", () => {
    assert.match(
      voterWorkspaceSrc,
      /grid-cols-1 md:grid-cols-\[300px_minmax\(0,1fr\)\] lg:grid-cols-\[275px_minmax\(0,1fr\)_minmax\(0,1fr\)\] xl:grid-cols-\[clamp\(305px,24\.5%,380px\)_minmax\(0,1fr\)_minmax\(0,1fr\)\]/
    );
    assert.match(voterWorkspaceSrc, /ration-sidebar-scroll/);
    assert.match(voterWorkspaceSrc, /ration-preview-sticky/);
    assert.match(voterWorkspaceSrc, /aria-label="Voter Card Settings Sidebar"/);
    assert.match(voterWorkspaceSrc, /side="front"[\s\S]*?expandedPreview=\{true\}/);
    assert.match(voterWorkspaceSrc, /side="back"[\s\S]*?expandedPreview=\{true\}/);
    assert.doesNotMatch(
      voterWorkspaceSrc,
      /Ration Card|Aadhaar|PAN_CARD_FORMATS|pan-format-selector/
    );
  });

  it("organizes Groups A-F in the left sidebar and places full-width Layout Preview directly below the 3-column workspace", () => {
    assert.match(voterWorkspaceSrc, /GROUP A: SOURCE & DOCUMENT CONTROLS/);
    assert.match(voterWorkspaceSrc, /GROUP B: DOCUMENT ENHANCEMENT/);
    assert.match(voterWorkspaceSrc, /GROUP C: PRINT QUALITY & DIMENSIONS/);
    assert.match(voterWorkspaceSrc, /GROUP D: DOCUMENT PREVIEW ADJUSTMENTS/);
    assert.match(voterWorkspaceSrc, /<DocumentPrintStudioSidebarControls/);
    assert.match(voterWorkspaceSrc, /<DocumentPrintStudioLayoutPreview/);

    const sidebarIdx = voterWorkspaceSrc.indexOf("<DocumentPrintStudioSidebarControls");
    const frontIdx = voterWorkspaceSrc.indexOf('side="front"');
    const backIdx = voterWorkspaceSrc.indexOf('side="back"');
    const layoutPreviewIdx = voterWorkspaceSrc.indexOf("<DocumentPrintStudioLayoutPreview");

    assert.ok(sidebarIdx > 0 && frontIdx > sidebarIdx && backIdx > frontIdx);
    assert.ok(
      layoutPreviewIdx > backIdx,
      "Layout Preview must be positioned below the Front & Back preview workspace"
    );
  });

  it("matches Ration, Aadhaar, and PAN Studio structural classes", () => {
    for (const cls of [
      "ration-sidebar-scroll",
      "ration-preview-sticky",
      "useDocumentPrintStudioController",
    ]) {
      assert.ok(rationWorkspaceSrc.includes(cls));
      assert.ok(aadhaarWorkspaceSrc.includes(cls));
      assert.ok(panWorkspaceSrc.includes(cls));
      assert.ok(voterWorkspaceSrc.includes(cls));
    }
  });
});
