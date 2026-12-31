/**
 * Question Paper Maker — Authoritative Answer Key Generator
 *
 * Extracts teacher-entered expected answers for all 16 question types
 * without fabricating answers. Composes a `DocumentLayout` compatible with
 * the shared Live Preview, PDF, PNG, JPG, ZIP, and Print pipeline.
 */

import { getLanguageDefinition } from "../../constants/languages.ts";
import {
  buildFontFallbackStack,
  detectDocumentScripts,
} from "../../languages/font-manager.ts";
import {
  formatMcqOptionLabel,
  formatQuestionNumber,
  formatSectionLabel,
} from "../../languages/numbering.ts";
import { formatLocalizedNumber } from "../../languages/numerals.ts";
import { getPaperLabels } from "../../languages/paper-labels.ts";
import type {
  QuestionPaperDocument,
  QuestionRecord,
} from "../../types/document.ts";
import type { LanguageId, NumeralMode } from "../../types/language.ts";
import { isQuestionPopulated, resolveMatchColumnItems } from "../../utils/validation.ts";
import { computePageGeometry, ptToMm } from "../layout/geometry.ts";
import { wrapUnicodeText } from "../layout/text-measurer.ts";
import type {
  DocumentLayout,
  EndOfPaperBlock,
  ExamHeaderBlock,
  LayoutBlock,
  PageLayout,
  QuestionBlock,
  SectionHeaderBlock,
} from "../layout/types.ts";

export type AnswerKeyLayoutMode = "compact" | "detailed";

export interface AnswerKeyEntry {
  sectionId: string;
  sectionLabel: string;
  questionId: string;
  questionNumber: string;
  questionType: QuestionRecord["type"];
  promptPreview: string;
  answerText: string;
  explanationText?: string;
  orAlternativeAnswerText?: string;
  marksLabel: string;
  isSpecified: boolean;
}

export interface AnswerKeySummary {
  totalQuestions: number;
  answersProvided: number;
  answersMissing: number;
  entries: AnswerKeyEntry[];
}

function getNotSpecifiedLabel(langId: LanguageId): string {
  switch (langId) {
    case "bn":
      return "উল্লেখ নেই";
    case "hi":
      return "निर्दिष्ट नहीं";
    case "as":
      return "উল্লেখ নাই";
    case "or":
      return "ଉଲ୍ଲେଖ ନାହିଁ";
    case "ur":
      return "غیر متعین";
    case "ta":
      return "குறிப்பிடப்படவில்லை";
    case "te":
      return "పేర్కొనబడలేదు";
    case "mr":
      return "नमूद नाही";
    case "gu":
      return "નિર્દિષ્ટ નથી";
    case "kn":
      return "ನಿರ್ದಿಷ್ಟಪಡಿಸಿಲ್ಲ";
    case "ml":
      return "വ്യക്തമാക്കിയിട്ടില്ല";
    case "pa":
      return "ਨਿਰਧਾਰਤ ਨਹੀਂ";
    case "sa":
      return "अनिर्दिष्टम्";
    case "ne":
      return "उल्लेख छैन";
    default:
      return "Not Specified";
  }
}

export function extractQuestionAnswerText(params: {
  question: QuestionRecord;
  paperLangId: LanguageId;
  numeralMode: NumeralMode;
  mcqStyle?: QuestionPaperDocument["languageConfig"]["mcqOptionNumberingStyle"];
  bilingualEnabled?: boolean;
}): {
  answerText: string;
  explanationText?: string;
  orAlternativeAnswerText?: string;
  isSpecified: boolean;
} {
  const { question, paperLangId, numeralMode, mcqStyle } = params;
  const labels = getPaperLabels(paperLangId);
  const notSpecified = getNotSpecifiedLabel(paperLangId);

  let answerText = "";
  let isSpecified = false;

  if (
    question.type === "mcq" ||
    question.type === "multiple-correct" ||
    question.type === "assertion-reason"
  ) {
    const ids = question.answerKey?.correctOptionIds ?? [];
    if (ids.length > 0) {
      const matched = question.options
        .map((opt, idx) => ({ opt, idx }))
        .filter(({ opt }) => ids.includes(opt.id))
        .map(({ opt, idx }) => {
          const lbl = formatMcqOptionLabel({
            indexZeroBased: idx,
            style: mcqStyle,
            languageId: paperLangId,
            numeralMode,
          });
          const txt = opt.content.text.trim();
          return txt ? `(${lbl}) ${txt}` : `(${lbl})`;
        });
      if (matched.length > 0) {
        answerText = matched.join(", ");
        isSpecified = true;
      }
    }
  } else if (question.type === "true-false") {
    if (question.answerKey?.correctBoolean !== undefined) {
      answerText = question.answerKey.correctBoolean
        ? question.trueLabel || labels.trueLabel
        : question.falseLabel || labels.falseLabel;
      isSpecified = true;
    } else if (question.answerKey?.summaryText?.trim()) {
      answerText = question.answerKey.summaryText.trim();
      isSpecified = true;
    }
  } else if (question.type === "match-columns") {
    const { leftItems, rightItems, correctMatches } = resolveMatchColumnItems(question);
    const pairs: string[] = [];
    leftItems.forEach((lItem, lIdx) => {
      const targetId = correctMatches[lItem.id];
      if (!targetId) return;
      const rIdx = rightItems.findIndex((r) => r.id === targetId);
      if (rIdx >= 0) {
        const lNum = formatLocalizedNumber(lIdx + 1, paperLangId, numeralMode);
        const rLbl = formatMcqOptionLabel({
          indexZeroBased: rIdx,
          style: mcqStyle,
          languageId: paperLangId,
          numeralMode,
        });
        pairs.push(`${lNum} → (${rLbl})`);
      }
    });
    if (pairs.length > 0) {
      answerText = pairs.join(", ");
      isSpecified = true;
    }
  } else if (question.type === "arrange-order") {
    const orderIds = question.answerKey?.correctOrderIds ?? [];
    if (orderIds.length > 0) {
      const ordered = orderIds
        .map((id) => question.items.find((it) => it.id === id)?.content.text.trim())
        .filter(Boolean);
      if (ordered.length > 0) {
        answerText = ordered.join(" → ");
        isSpecified = true;
      }
    } else if (question.answerKey?.summaryText?.trim()) {
      answerText = question.answerKey.summaryText.trim();
      isSpecified = true;
    }
  } else if (question.type === "numerical") {
    if (question.answerKey?.correctNumericValue !== undefined) {
      const unit = question.unit?.trim() ? ` ${question.unit.trim()}` : "";
      answerText = `${question.answerKey.correctNumericValue}${unit}`;
      isSpecified = true;
    } else if (question.answerKey?.summaryText?.trim()) {
      const unit = question.unit?.trim() ? ` ${question.unit.trim()}` : "";
      answerText = `${question.answerKey.summaryText.trim()}${unit}`;
      isSpecified = true;
    }
  } else if (
    question.subQuestions.length > 0 &&
    (question.type === "comprehension" ||
      question.type === "case-study" ||
      question.type === "image-based" ||
      question.type === "diagram" ||
      question.type === "custom")
  ) {
    const subAnswers = question.subQuestions.map((sq, idx) => {
      const sqAns = sq.answerKey?.summaryText?.trim() || notSpecified;
      if (sq.answerKey?.summaryText?.trim()) isSpecified = true;
      const lbl = sq.label?.trim() || `(${String.fromCharCode(97 + idx)})`;
      return `${lbl} ${sqAns}`;
    });
    if (subAnswers.length > 0) {
      answerText = subAnswers.join("  |  ");
    }
  } else if (question.answerKey?.summaryText?.trim()) {
    answerText = question.answerKey.summaryText.trim();
    isSpecified = true;
  }

  const primaryExpl = question.answerKey?.explanation?.text?.trim() || "";
  const secExpl = params.bilingualEnabled
    ? question.answerKey?.explanation?.secondaryText?.trim() || ""
    : "";
  const explanationText =
    primaryExpl && secExpl && secExpl !== primaryExpl
      ? `${primaryExpl} / ${secExpl}`
      : primaryExpl || secExpl || undefined;
  const orAlternativeAnswerText =
    question.orAlternative?.answerKey?.summaryText?.trim() || undefined;

  return {
    answerText: isSpecified ? answerText : notSpecified,
    explanationText,
    orAlternativeAnswerText,
    isSpecified,
  };
}

export function generateAnswerKeySummary(
  document: QuestionPaperDocument
): AnswerKeySummary {
  const paperLangId = document.languageConfig.paperLanguage;
  const numeralMode = document.languageConfig.numeralMode ?? "auto";
  const entries: AnswerKeyEntry[] = [];
  let continuousCounter = 0;

  document.sections.forEach((sec, sIdx) => {
    const populated = sec.questions.filter(isQuestionPopulated);
    if (populated.length === 0) return;

    const sectionLabel =
      sec.customTitle.trim() ||
      formatSectionLabel({
        indexZeroBased: sIdx,
        style: document.languageConfig.sectionNumberingStyle,
        languageId: paperLangId,
        numeralMode,
      });

    populated.forEach((q, qIdx) => {
      const qNum =
        document.languageConfig.questionNumberingMode === "continuous"
          ? ++continuousCounter
          : qIdx + 1;
      const qNumLabel = formatQuestionNumber({
        oneBasedNumber: qNum,
        style: document.languageConfig.questionNumberingStyle,
        languageId: paperLangId,
        numeralMode,
      });

      const extracted = extractQuestionAnswerText({
        question: q,
        paperLangId,
        numeralMode,
        mcqStyle: document.languageConfig.mcqOptionNumberingStyle,
        bilingualEnabled: Boolean(document.languageConfig.bilingual?.enabled),
      });

      const effectiveMarks =
        q.marksOverride !== null ? q.marksOverride : sec.defaultMarksPerQuestion;
      const marksLabel = `[${formatLocalizedNumber(
        effectiveMarks,
        paperLangId,
        numeralMode
      )}]`;

      entries.push({
        sectionId: sec.id,
        sectionLabel,
        questionId: q.id,
        questionNumber: qNumLabel,
        questionType: q.type,
        promptPreview: q.prompt.text.trim(),
        answerText: extracted.answerText,
        explanationText: extracted.explanationText,
        orAlternativeAnswerText: extracted.orAlternativeAnswerText,
        marksLabel,
        isSpecified: extracted.isSpecified,
      });
    });
  });

  const answersProvided = entries.filter((e) => e.isSpecified).length;
  return {
    totalQuestions: entries.length,
    answersProvided,
    answersMissing: entries.length - answersProvided,
    entries,
  };
}

export function composeAnswerKeyDocumentLayout(
  document: QuestionPaperDocument,
  options: { mode?: AnswerKeyLayoutMode; setLabel?: string } = {}
): DocumentLayout {
  const mode = options.mode ?? "compact";
  const paperLangId = document.languageConfig.paperLanguage;
  const paperLang = getLanguageDefinition(paperLangId);
  const numeralMode = document.languageConfig.numeralMode ?? "auto";
  const paperLabels = getPaperLabels(paperLangId);
  const detectedScripts = detectDocumentScripts(document);
  const fontFallbackStack = buildFontFallbackStack(
    document.typography.fontFamily,
    detectedScripts
  );

  const baseFontPt = Math.max(8, document.typography.fontSizePt || 11);
  const lineHeightMm = Math.max(
    4,
    ptToMm(baseFontPt) * (document.typography.lineSpacing || 1.4)
  );
  const { geometry: baseGeometry } = computePageGeometry(document.pageLayout, {
    hasCompactHeader: false,
    hasFooter: true,
  });
  const pages: PageLayout[] = [];
  const createPage = (pageNumber: number): PageLayout => ({
    pageNumber,
    totalPages: 1,
    geometry: baseGeometry,
    header:
      pageNumber > 1
        ? {
            compactHeaderText: `${document.exam.subject || "Answer Key"} — Answer Key`,
          }
        : null,
    footer: null,
    blocks: [],
  });

  let currentPage = createPage(1);
  pages.push(currentPage);
  let cursorY = baseGeometry.contentRectMm.yMm;
  const fullW = baseGeometry.contentRectMm.widthMm;
  const fullX = baseGeometry.contentRectMm.xMm;

  const setBadge = options.setLabel ?? document.template.setLabel;
  const titleText = `${document.exam.examinationName || "Examination"} — ANSWER KEY`;
  const headerH = 24;
  const headerBlock: ExamHeaderBlock = {
    id: "ak-header-p1",
    kind: "exam-header",
    xMm: fullX,
    yMm: cursorY,
    widthMm: fullW,
    heightMm: headerH,
    columnIndex: 0,
    logoAssetId: null,
    institutionName: document.institution.name || "Institution Name",
    institutionAddress: document.institution.address,
    examTitle: titleText,
    academicSubline: document.exam.subject
      ? `${paperLabels.subject}: ${document.exam.subject}`
      : "",
    metadataItems: [],
    metadataRows: [],
    institutionFontSizePt: 14,
    examFontSizePt: 11.5,
    showBorder: true,
    setLabel: setBadge,
  };
  currentPage.blocks.push(headerBlock);
  cursorY += headerH + 4;

  const summary = generateAnswerKeySummary(document);
  const spec = { fontFamily: fontFallbackStack, fontSizePt: baseFontPt };

  // Group entries by section
  const grouped = new Map<string, AnswerKeyEntry[]>();
  for (const entry of summary.entries) {
    const list = grouped.get(entry.sectionId) ?? [];
    list.push(entry);
    grouped.set(entry.sectionId, list);
  }

  for (const [sectionId, entries] of Array.from(grouped.entries())) {
    const secH = 8;
    if (
      cursorY + secH + lineHeightMm >
      baseGeometry.contentRectMm.yMm + baseGeometry.contentRectMm.heightMm
    ) {
      currentPage = createPage(pages.length + 1);
      pages.push(currentPage);
      cursorY = baseGeometry.contentRectMm.yMm;
    }

    const secBlock: SectionHeaderBlock = {
      id: `ak-sec-${sectionId}`,
      kind: "section-header",
      xMm: fullX,
      yMm: cursorY,
      widthMm: fullW,
      heightMm: secH,
      columnIndex: 0,
      sectionId,
      heading: entries[0].sectionLabel,
      headingLines: [entries[0].sectionLabel],
      headingLineHeightMm: ptToMm(11.5) * 1.25,
      attemptLabel: "",
      marksExpression: `${entries.length} ${entries.length === 1 ? "item" : "items"}`,
      instructionLines: [],
      instructionFontSizePt: baseFontPt,
      fontSizePt: 11.5,
      lineHeightMm,
    };
    currentPage.blocks.push(secBlock);
    cursorY += secH + 2;

    for (const entry of entries) {
      const bodyParts: string[] = [];
      if (mode === "detailed" && entry.promptPreview) {
        bodyParts.push(`Q: ${entry.promptPreview}`);
      }
      bodyParts.push(`Ans: ${entry.answerText}`);
      if (entry.orAlternativeAnswerText) {
        bodyParts.push(`${paperLabels.orLabel} Ans: ${entry.orAlternativeAnswerText}`);
      }
      if (mode === "detailed" && entry.explanationText) {
        bodyParts.push(`Note: ${entry.explanationText}`);
      }

      const lines = wrapUnicodeText(bodyParts.join("\n"), fullW - 22, spec);
      const qH = lines.length * lineHeightMm + 1.5;

      if (
        cursorY + qH >
        baseGeometry.contentRectMm.yMm + baseGeometry.contentRectMm.heightMm
      ) {
        currentPage = createPage(pages.length + 1);
        pages.push(currentPage);
        cursorY = baseGeometry.contentRectMm.yMm;
      }

      const qBlock: QuestionBlock = {
        id: `ak-q-${entry.questionId}`,
        kind: "question",
        xMm: fullX,
        yMm: cursorY,
        widthMm: fullW,
        heightMm: qH,
        columnIndex: 0,
        sectionId: entry.sectionId,
        questionId: entry.questionId,
        numberLabel: entry.questionNumber,
        numberColumnWidthMm: 9,
        promptLines: lines,
        marksLabel: entry.marksLabel,
        fontSizePt: baseFontPt,
        lineHeightMm,
      };
      currentPage.blocks.push(qBlock);
      cursorY += qH + 2;
    }

    cursorY += 3;
  }

  const endBlock: EndOfPaperBlock = {
    id: "ak-end",
    kind: "end-of-paper",
    xMm: fullX,
    yMm: cursorY + 2,
    widthMm: fullW,
    heightMm: 6,
    columnIndex: 0,
    text: "*** End of Answer Key ***",
  };
  currentPage.blocks.push(endBlock);

  const totalPages = pages.length;
  pages.forEach((p) => {
    p.totalPages = totalPages;
    p.footer = {
      pageNumberText: `${paperLabels.page} ${p.pageNumber} / ${totalPages}`,
      pageNumberPosition: "bottom-center",
      footerText: "Teacher Answer Key (Confidential)",
    };
  });

  return {
    documentId: `${document.id}-ak`,
    direction: paperLang.direction,
    bcp47: paperLang.bcp47,
    fontFamily: document.typography.fontFamily,
    fontFallbackStack,
    requiredFonts: [],
    detectedScripts: Array.from(detectedScripts),
    backgroundColor: "#FFFFFF",
    textColor: "#000000",
    pages,
    warnings: [],
  };
}
