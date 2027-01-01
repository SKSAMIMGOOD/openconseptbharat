import { describe, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { PDFDocument } from "pdf-lib";

import {
  RESUME_TEMPLATES,
  SAMPLE_RESUME_DATA,
  EMPTY_RESUME_DATA,
  TEMPLATE_DEFAULT_COLORS,
  RESUME_COLOR_PRESETS,
  DEFAULT_TYPOGRAPHY,
} from "../src/constants/resume-defaults.ts";
import { generateResumePdf } from "../src/lib/resume/resume-pdf.ts";
import {
  sanitizeResumeData,
  exportResumeAsJson,
  importResumeFromJson,
} from "../src/lib/resume/resume-storage.ts";

const NEW_TEMPLATE_IDS = [
  "academic-cv",
  "technical-pro",
  "healthcare-pro",
  "graduate-starter",
  "premium-executive",
  "professional-biodata",
  "hospitality-service",
  "modern-portfolio",
];

const ALL_16_TEMPLATE_IDS = RESUME_TEMPLATES.map((t) => t.id);

describe("PHASE 2 — 16-Template Collection Validation", () => {
  test("All 8 new templates are registered with unique IDs, names, badges, and default colors", () => {
    assert.strictEqual(RESUME_TEMPLATES.length, 16);
    const uniqueIds = new Set(ALL_16_TEMPLATE_IDS);
    assert.strictEqual(uniqueIds.size, 16);

    for (const id of NEW_TEMPLATE_IDS) {
      assert.ok(uniqueIds.has(id), `Missing template id: ${id}`);
      assert.ok(TEMPLATE_DEFAULT_COLORS[id], `Missing default colors for: ${id}`);
    }
  });

  test("All 8 new React template components exist and are wired in ResumePreview and ResumeEditor", () => {
    const templatesDir = path.resolve(process.cwd(), "src", "components", "resume", "templates");
    const expectedFiles = [
      "AcademicCvTemplate.tsx",
      "TechnicalProTemplate.tsx",
      "HealthcareProTemplate.tsx",
      "GraduateStarterTemplate.tsx",
      "PremiumExecutiveTemplate.tsx",
      "ProfessionalBiodataTemplate.tsx",
      "HospitalityServiceTemplate.tsx",
      "ModernPortfolioTemplate.tsx",
    ];
    for (const f of expectedFiles) {
      assert.ok(fs.existsSync(path.join(templatesDir, f)), `Missing component ${f}`);
    }

    const previewSrc = fs.readFileSync(
      path.resolve(process.cwd(), "src", "components", "resume", "ResumePreview.tsx"),
      "utf-8"
    );
    const editorSrc = fs.readFileSync(
      path.resolve(process.cwd(), "src", "components", "resume", "ResumeEditor.tsx"),
      "utf-8"
    );

    for (const id of NEW_TEMPLATE_IDS) {
      assert.ok(previewSrc.includes(id), `ResumePreview missing case for ${id}`);
      assert.ok(editorSrc.includes(id), `ResumeEditor missing wireframe thumbnail for ${id}`);
    }
  });

  for (const tid of NEW_TEMPLATE_IDS) {
    test(`[${tid}] Generates valid A4 PDF with empty/minimal data`, async () => {
      const pdfBytes = await generateResumePdf({
        ...EMPTY_RESUME_DATA,
        personalInfo: { ...EMPTY_RESUME_DATA.personalInfo, fullName: "Minimal User" },
        templateId: tid,
      });
      const pdfDoc = await PDFDocument.load(pdfBytes);
      assert.ok(pdfDoc.getPageCount() >= 1);
      const { width, height } = pdfDoc.getPage(0).getSize();
      assert.ok(Math.abs(width - 595.28) < 2, `A4 width expected, got ${width}`);
      assert.ok(Math.abs(height - 841.89) < 2, `A4 height expected, got ${height}`);
    });

    test(`[${tid}] Generates valid A4 PDF for student/fresher (zero work experience)`, async () => {
      const pdfBytes = await generateResumePdf({
        ...SAMPLE_RESUME_DATA,
        experiences: [],
        templateId: tid,
      });
      const pdfDoc = await PDFDocument.load(pdfBytes);
      assert.ok(pdfDoc.getPageCount() >= 1);
    });

    test(`[${tid}] Handles long names, multi-page content, custom colors, and custom typography`, async () => {
      const longExperiences = Array.from({ length: 6 }, (_, i) => ({
        id: `long-exp-${i}`,
        company: `Global Enterprise Solutions & Research Institute Division ${i + 1}`,
        jobTitle: `Principal Senior Lead Specialist Engineer & Architect ${i + 1}`,
        location: "Bengaluru, India",
        startDate: "Jan 2018",
        endDate: "Dec 2025",
        current: i === 0,
        responsibilities:
          "Architected scalable distributed systems serving millions of users across multiple regions.\nMentored cross-functional engineering teams and standardized automated quality pipelines.",
        achievements: "Reduced latency by 45% and improved system reliability to 99.99%.",
      }));

      const customColors = RESUME_COLOR_PRESETS[2].colors; // Emerald
      const pdfBytes = await generateResumePdf({
        ...SAMPLE_RESUME_DATA,
        personalInfo: {
          ...SAMPLE_RESUME_DATA.personalInfo,
          fullName: "Dr. Subramanian Venkataramanan Krishnamurthy",
          jobTitle: "Senior Principal Clinical & Technical Systems Director",
          dob: "1990-05-14",
          nationality: "Indian",
        },
        experiences: longExperiences,
        templateId: tid,
        colors: customColors,
        typography: {
          ...DEFAULT_TYPOGRAPHY,
          fontFamily: "Georgia",
          nameSize: 26,
          bodySize: 12,
          lineSpacing: 1.35,
        },
      });
      const pdfDoc = await PDFDocument.load(pdfBytes);
      assert.ok(
        pdfDoc.getPageCount() >= 2,
        `Expected multi-page PDF for ${tid}, got ${pdfDoc.getPageCount()} page(s)`
      );
    });
  }

  test("Switching across all 16 templates and JSON import/export preserves user data", () => {
    let state = sanitizeResumeData(SAMPLE_RESUME_DATA);
    for (const tid of ALL_16_TEMPLATE_IDS) {
      state = sanitizeResumeData({ ...state, templateId: tid });
      assert.strictEqual(state.templateId, tid);
      assert.strictEqual(state.personalInfo.fullName, SAMPLE_RESUME_DATA.personalInfo.fullName);
      assert.strictEqual(state.experiences.length, SAMPLE_RESUME_DATA.experiences.length);
      assert.strictEqual(state.education.length, SAMPLE_RESUME_DATA.education.length);
    }

    const json = exportResumeAsJson(state);
    const reimported = importResumeFromJson(json);
    assert.strictEqual(reimported.templateId, state.templateId);
    assert.strictEqual(reimported.personalInfo.fullName, state.personalInfo.fullName);
  });
});
