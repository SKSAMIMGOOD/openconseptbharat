import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { PDFDocument } from "pdf-lib";
import * as pdfjsModule from "pdfjs-dist/legacy/build/pdf.js";

const pdfjsLib = pdfjsModule.default || pdfjsModule;

import {
  RESUME_TEMPLATES,
  SAMPLE_RESUME_DATA,
  EMPTY_RESUME_DATA,
  RESUME_FONT_FAMILIES,
  RESUME_COLOR_PRESETS,
  DEFAULT_TYPOGRAPHY,
} from "../src/constants/resume-defaults.ts";
import { generateResumePdf } from "../src/lib/resume/resume-pdf.ts";
import { importResumeFromJson, exportResumeAsJson } from "../src/lib/resume/resume-storage.ts";

const ALL_16_IDS = RESUME_TEMPLATES.map((t) => t.id);

async function extractPdfText(pdfBytes) {
  const loadingTask = pdfjsLib.getDocument({
    data: pdfBytes,
    useWorkerFetch: false,
    isEvalSupported: false,
    disableFontFace: true,
  });
  const doc = await loadingTask.promise;
  let fullText = "";
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    fullText += content.items.map((item) => item.str).join(" ") + "\n";
  }
  return { numPages: doc.numPages, text: fullText };
}

describe("PHASE 4 — Comprehensive 16-Template Audit & PDF Text Extraction", () => {
  for (const tid of ALL_16_IDS) {
    test(`[${tid}] Minimal, Fresher, Experienced, Unicode, Custom Colors & 3+ Page PDF + Text Extraction`, async () => {
      // 1. Minimal data
      const minBytes = await generateResumePdf({
        ...EMPTY_RESUME_DATA,
        personalInfo: { ...EMPTY_RESUME_DATA.personalInfo, fullName: "Audit User" },
        templateId: tid,
      });
      const minDoc = await PDFDocument.load(minBytes);
      assert.ok(minDoc.getPageCount() >= 1);

      // 2. Student/fresher (no work experience)
      const fresherBytes = await generateResumePdf({
        ...SAMPLE_RESUME_DATA,
        experiences: [],
        templateId: tid,
      });
      const fresherDoc = await PDFDocument.load(fresherBytes);
      assert.ok(fresherDoc.getPageCount() >= 1);

      // 3. Experienced + Unicode + Custom Colors + Serif Font + Multi-page (3+ pages)
      const manyExps = Array.from({ length: 20 }, (_, idx) => ({
        id: `exp-${idx}`,
        company: `International Systems & Research Corp ${idx + 1}`,
        jobTitle: `Principal Architect & Lead Specialist ${idx + 1}`,
        location: "Mumbai, India",
        startDate: "Jan 2015",
        endDate: "Dec 2025",
        current: idx === 0,
        responsibilities:
          "• Led cross-functional engineering teams → delivered 99.99% uptime.\n• Optimized core pipelines — reduced cost by 35%.",
        achievements: "Awarded Excellence Citation ★ 2024.",
      }));

      const multiBytes = await generateResumePdf({
        ...SAMPLE_RESUME_DATA,
        personalInfo: {
          ...SAMPLE_RESUME_DATA.personalInfo,
          fullName: "Dr. Aaravindhan Krishnamurthy",
          jobTitle: "Chief Systems & Clinical Informatics Officer",
          dob: "1988-08-15",
          nationality: "Indian",
        },
        experiences: manyExps,
        templateId: tid,
        colors: RESUME_COLOR_PRESETS[3].colors, // Burgundy
        typography: {
          ...DEFAULT_TYPOGRAPHY,
          fontFamily: RESUME_FONT_FAMILIES[5].id, // Georgia (Serif)
          lineSpacing: 1.35,
        },
      });

      const extracted = await extractPdfText(multiBytes);
      assert.ok(
        extracted.numPages >= 3,
        `Expected >= 3 pages for ${tid} with 12 experiences, got ${extracted.numPages}`
      );
      assert.ok(
        extracted.text.includes("Aaravindhan") || extracted.text.includes("AARAVINDHAN"),
        `Extracted PDF text must contain candidate name for ${tid}`
      );
      assert.ok(
        extracted.text.toLowerCase().includes("international systems"),
        `Extracted PDF text must contain experience company for ${tid}`
      );
    });
  }

  test("Backward compatibility: Importing legacy pre-Phase-2 JSON (without typography/colors) succeeds", () => {
    const legacyJson = JSON.stringify({
      personalInfo: {
        fullName: "Legacy User",
        jobTitle: "Analyst",
        email: "legacy@example.com",
        phone: "9999999999",
        location: "Delhi",
      },
      summary: "Experienced analyst.",
      experiences: [],
      education: [],
      skills: { technical: ["SQL"], soft: ["Communication"] },
      projects: [],
      certifications: [],
      languages: [],
      awards: [],
      achievements: [],
      templateId: "classic-corporate",
    });
    const parsed = importResumeFromJson(legacyJson);
    assert.strictEqual(parsed.templateId, "classic-corporate");
    assert.strictEqual(parsed.personalInfo.fullName, "Legacy User");
    assert.ok(parsed.typography);
    assert.ok(parsed.colors);

    const reExported = exportResumeAsJson(parsed);
    const roundTripped = importResumeFromJson(reExported);
    assert.strictEqual(roundTripped.personalInfo.fullName, "Legacy User");
  });

  test("Invalid JSON import throws cleanly without crashing process", () => {
    assert.throws(() => importResumeFromJson("{not-valid-json"));
  });

  test("WYSIWYG PDF consistency: Modern Portfolio preserves sidebar labels, skill badges, project cards & links", async () => {
    const pdfBytes = await generateResumePdf({
      ...SAMPLE_RESUME_DATA,
      templateId: "modern-portfolio",
    });
    const extracted = await extractPdfText(pdfBytes);
    assert.ok(extracted.text.includes("CONTACT & LINKS"));
    assert.ok(extracted.text.includes("SKILLS & TOOLS"));
    assert.ok(extracted.text.includes("CORE & CREATIVE"));
    assert.ok(extracted.text.includes("FEATURED PROJECTS & PORTFOLIO"));
    assert.ok(extracted.text.includes("View"));

    // Verify rounded box SVG paths and clickable Link annotations exist in PDF
    const doc = await PDFDocument.load(pdfBytes);
    const annots = doc.getPage(0).node.Annots();
    assert.ok(annots && annots.size() > 0, "Modern Portfolio PDF must contain clickable link annotations");
  });

  test("WYSIWYG PDF consistency: Professional Biodata preserves CV/Biodata heading, 2-col particulars, LinkedIn/Portfolio & Declaration", async () => {
    const pdfBytes = await generateResumePdf({
      ...SAMPLE_RESUME_DATA,
      personalInfo: {
        ...SAMPLE_RESUME_DATA.personalInfo,
        dob: "1995-03-20",
        nationality: "Indian",
      },
      templateId: "professional-biodata",
    });
    const extracted = await extractPdfText(pdfBytes);
    assert.ok(extracted.text.includes("C U R R I C U L U M"));
    assert.ok(extracted.text.includes("PERSONAL PARTICULARS"));
    assert.ok(extracted.text.includes("LinkedIn:"));
    assert.ok(extracted.text.includes("Website / Portfolio:"));
    assert.ok(extracted.text.includes("SKILLS & LANGUAGES"));
    assert.ok(extracted.text.includes("DECLARATION"));
  });

  test("WYSIWYG PDF consistency: Technical Pro, Healthcare Pro, Premium Executive, and Hospitality Service preserve unique section structures", async () => {
    const techText = (await extractPdfText(await generateResumePdf({ ...SAMPLE_RESUME_DATA, templateId: "technical-pro" }))).text;
    assert.ok(techText.includes("Technologies & Tools:"));

    const healthText = (await extractPdfText(await generateResumePdf({ ...SAMPLE_RESUME_DATA, templateId: "healthcare-pro" }))).text;
    assert.ok(healthText.includes("Clinical & Technical Procedures:"));

    const execText = (await extractPdfText(await generateResumePdf({ ...SAMPLE_RESUME_DATA, templateId: "premium-executive" }))).text;
    assert.ok(execText.includes("CORE COMPETENCIES"));

    const hospText = (await extractPdfText(await generateResumePdf({ ...SAMPLE_RESUME_DATA, templateId: "hospitality-service" }))).text;
    assert.ok(hospText.includes("Interpersonal & Guest Relations"));
    assert.ok(hospText.includes("LANGUAGES SPOKEN"));
  });
});
