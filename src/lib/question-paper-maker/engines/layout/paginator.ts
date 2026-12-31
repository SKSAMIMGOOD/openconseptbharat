/**
 * Question Paper Maker — Authoritative Shared Layout & Intelligent Pagination Engine
 *
 * Composes an immutable `DocumentLayout` from `QuestionPaperDocument` + `PaperMarksResult`.
 * Shared by Live Preview (Phase 08) and future PDF / PNG / JPG / Print adapters (Phase 09).
 */

import {
  getClassesOrCoursesForLevel,
  getEducationCategory,
  getLanguageDefinition,
  getSemesterOptions,
  getTemplateDefinition,
  getYearOptions,
  HIGHER_SECONDARY_STREAMS,
} from "../../constants/index.ts";
import type { PaperMarksResult } from "../marks/types.ts";
import {
  buildFontFallbackStack,
  detectDocumentScripts,
} from "../../languages/font-manager.ts";
import {
  formatLocalizedDigitsString,
  formatLocalizedDuration,
  formatLocalizedNumber,
} from "../../languages/numerals.ts";
import {
  formatMcqOptionLabel,
  formatQuestionNumber,
  formatSectionLabel,
} from "../../languages/numbering.ts";
import { getPaperLabels } from "../../languages/paper-labels.ts";
import type {
  McqQuestion,
  QuestionPaperDocument,
  QuestionRecord,
  QuestionSection,
} from "../../types/document.ts";
import {
  formatFillBlankPrompt,
  isQuestionPopulated,
  resolveMatchColumnItems,
} from "../../utils/validation.ts";
import { computePageGeometry, ptToMm } from "./geometry.ts";
import { renderMathToSvg } from "../math/math-engine.ts";
import { measureTextWidthMm, wrapUnicodeText } from "./text-measurer.ts";
import type {
  AnswerSpaceBlock,
  DocumentLayout,
  EndOfPaperBlock,
  ExamHeaderBlock,
  ExamMetadataRow,
  ExamMetadataRowItem,
  ImageLayoutBlock,
  InstructionsBlock,
  LayoutBlock,
  LayoutWarning,
  ManualAnswerLineLayoutBlock,
  ManualTextLayoutBlock,
  MatchTableBlock,
  MathLayoutItem,
  McqOptionLayoutItem,
  OrSeparatorBlock,
  PageGeometry,
  PageLayout,
  PassageLayoutBlock,
  QuestionBlock,
  SectionHeaderBlock,
  StudentFieldsBlock,
  SubQuestionLayoutItem,
  SupportingTableBlock,
} from "./types.ts";

export interface ComposeLayoutOptions {
  /** Optional font loading failures from Phase 06 font manager */
  failedFonts?: ReadonlySet<string>;
}

function resolveClassCourseDisplay(doc: QuestionPaperDocument): string {
  const options = getClassesOrCoursesForLevel(doc.exam.educationLevelId);
  const found = options.find((c) => c.id === doc.exam.classOrCourseId);
  if (doc.exam.educationLevelId === "custom" || found?.isCustom) {
    return doc.exam.customClassOrCourseLabel.trim();
  }
  return found?.label ?? doc.exam.classOrCourseId;
}

function layoutExamMetadataRows(
  metadataItems: Array<{ label: string; value: string }>,
  availableWidthMm: number,
  fontFamily: string,
  isRtl: boolean
): { rows: ExamMetadataRow[]; totalHeightMm: number } {
  if (metadataItems.length === 0) {
    return { rows: [], totalHeightMm: 0 };
  }

  const MIN_GAP_MM = 5;
  const ROW_LINE_HEIGHT_MM = 4.6;
  const ROW_VERTICAL_PAD_MM = 1.4;
  const spec = { fontFamily, fontSizePt: 9.5, fontWeight: "bold" as const };

  type MeasuredItem = {
    label: string;
    value: string;
    widthMm: number;
    wrappedLines?: string[];
  };

  const measured: MeasuredItem[] = metadataItems.map((item) => {
    const fullText = `${item.label}: ${item.value}`;
    const rawWidth = measureTextWidthMm(fullText, spec);
    if (rawWidth > availableWidthMm) {
      const wrappedLines = wrapUnicodeText(fullText, availableWidthMm, spec);
      return {
        label: item.label,
        value: item.value,
        widthMm: availableWidthMm,
        wrappedLines,
      };
    }
    return {
      label: item.label,
      value: item.value,
      widthMm: rawWidth,
    };
  });

  // Greedily pack items into rows while preserving >= MIN_GAP_MM between adjacent items
  const groupedRows: MeasuredItem[][] = [];
  let currentGroup: MeasuredItem[] = [];
  let currentWidthSum = 0;

  for (const item of measured) {
    if (item.wrappedLines) {
      if (currentGroup.length > 0) {
        groupedRows.push(currentGroup);
        currentGroup = [];
        currentWidthSum = 0;
      }
      groupedRows.push([item]);
      continue;
    }

    const neededWidth =
      currentGroup.length === 0
        ? item.widthMm
        : currentWidthSum + MIN_GAP_MM + item.widthMm;

    if (currentGroup.length > 0 && neededWidth > availableWidthMm) {
      groupedRows.push(currentGroup);
      currentGroup = [item];
      currentWidthSum = item.widthMm;
    } else {
      currentGroup.push(item);
      currentWidthSum += item.widthMm + (currentGroup.length > 1 ? MIN_GAP_MM : 0);
    }
  }
  if (currentGroup.length > 0) {
    groupedRows.push(currentGroup);
  }

  const rows: ExamMetadataRow[] = groupedRows.map((group) => {
    const n = group.length;
    if (n === 1) {
      const single = group[0];
      const lineCount = single.wrappedLines ? single.wrappedLines.length : 1;
      const heightMm = lineCount * ROW_LINE_HEIGHT_MM + ROW_VERTICAL_PAD_MM;
      const item: ExamMetadataRowItem = single.wrappedLines
        ? {
            ...single,
            xOffsetMm: isRtl ? availableWidthMm : 0,
            textAlign: isRtl ? "right" : "left",
          }
        : {
            ...single,
            xOffsetMm: availableWidthMm / 2,
            textAlign: "center",
          };
      return { items: [item], heightMm };
    }

    const totalItemsWidth = group.reduce((sum, it) => sum + it.widthMm, 0);
    const remainingSpace = Math.max(MIN_GAP_MM * (n - 1), availableWidthMm - totalItemsWidth);
    const gap = remainingSpace / (n - 1);

    let cursorMm = 0;
    const positionedItems: ExamMetadataRowItem[] = group.map((it, idx) => {
      if (idx === 0) {
        cursorMm += it.widthMm + gap;
        return {
          ...it,
          xOffsetMm: isRtl ? availableWidthMm : 0,
          textAlign: isRtl ? "right" : "left",
        };
      }
      if (idx === n - 1) {
        return {
          ...it,
          xOffsetMm: isRtl ? 0 : availableWidthMm,
          textAlign: isRtl ? "left" : "right",
        };
      }
      const xOffsetMm = isRtl ? availableWidthMm - cursorMm : cursorMm;
      cursorMm += it.widthMm + gap;
      return {
        ...it,
        xOffsetMm,
        textAlign: isRtl ? "right" : "left",
      };
    });

    return {
      items: positionedItems,
      heightMm: ROW_LINE_HEIGHT_MM + ROW_VERTICAL_PAD_MM,
    };
  });

  const totalHeightMm =
    rows.reduce((sum, r) => sum + r.heightMm, 0) + (rows.length > 0 ? 1 : 0);

  return { rows, totalHeightMm };
}

function resolveTermDisplay(doc: QuestionPaperDocument): string {
  const termType = doc.exam.termType ?? "none";
  if (termType === "none") return "";
  if (termType === "custom" || doc.exam.yearOrSemesterId === "custom") {
    return doc.exam.customYearOrSemesterLabel.trim();
  }
  if (termType === "year") {
    return (
      getYearOptions(6).find((y) => y.id === doc.exam.yearOrSemesterId)
        ?.label ?? ""
    );
  }
  if (termType === "semester") {
    return (
      getSemesterOptions(12).find((s) => s.id === doc.exam.yearOrSemesterId)
        ?.label ?? ""
    );
  }
  return "";
}

function resolveStreamDisplay(doc: QuestionPaperDocument): string {
  if (!doc.exam.streamId || doc.exam.streamId === "none") return "";
  if (doc.exam.streamId === "custom") {
    return doc.exam.customStreamLabel?.trim() ?? "";
  }
  return (
    HIGHER_SECONDARY_STREAMS.find((s) => s.id === doc.exam.streamId)?.label ??
    ""
  );
}

function formatBilingualOptionParts(
  label: string,
  primaryText: string,
  secondaryText: string | undefined,
  bilingualEnabled: boolean
): { inlineText: string; separateSecondary?: string } {
  const p = primaryText || "—";
  if (!bilingualEnabled) {
    return { inlineText: `${label} ${p}` };
  }
  const s = secondaryText?.trim();
  if (!s || s === p.trim()) {
    return { inlineText: `${label} ${p}` };
  }
  if (p.length <= 24 && s.length <= 24) {
    return { inlineText: `${label} ${p} / ${s}` };
  }
  return { inlineText: `${label} ${p}`, separateSecondary: s };
}

function layoutMcqOptions(params: {
  question: {
    options: Array<{ id: string; content: { text: string; secondaryText?: string } }>;
    optionLayout?: QuestionPaperDocument["sections"][number]["defaultMcqOptionLayout"];
  };
  section: QuestionSection;
  availableWidthMm: number;
  fontStack: string;
  fontSizePt: number;
  lineHeightMm: number;
  languageId: QuestionPaperDocument["languageConfig"]["paperLanguage"];
  numeralMode: NonNullable<QuestionPaperDocument["languageConfig"]["numeralMode"]>;
  bilingual?: {
    enabled: boolean;
    secondaryFontPt: number;
    secondaryLineHeightMm: number;
  };
}): { items: McqOptionLayoutItem[]; totalHeightMm: number } {
  const {
    question,
    section,
    availableWidthMm,
    fontStack,
    fontSizePt,
    lineHeightMm,
    languageId,
    numeralMode,
    bilingual,
  } = params;

  const opts = question.options;
  if (opts.length === 0) return { items: [], totalHeightMm: 0 };

  const spec = { fontFamily: fontStack, fontSizePt };
  const secSpec = {
    fontFamily: fontStack,
    fontSizePt: bilingual?.secondaryFontPt ?? fontSizePt,
  };
  const secLineH = bilingual?.secondaryLineHeightMm ?? lineHeightMm;
  const bilingualEnabled = Boolean(bilingual?.enabled);

  const optionLabels = opts.map((_, idx) =>
    `(${formatMcqOptionLabel({
      indexZeroBased: idx,
      style: undefined,
      languageId,
      numeralMode,
    })})`
  );

  const optionParts = opts.map((opt, idx) =>
    formatBilingualOptionParts(
      optionLabels[idx],
      opt.content.text,
      opt.content.secondaryText,
      bilingualEnabled
    )
  );

  // Measure single-line width of each option
  const singleLineWidths = optionParts.map((part) => {
    const primaryW = measureTextWidthMm(part.inlineText, spec) + 4;
    if (!part.separateSecondary) return primaryW;
    const secW = measureTextWidthMm(part.separateSecondary, secSpec) + 4;
    return Math.max(primaryW, secW);
  });
  const maxOptWidth = Math.max(...singleLineWidths);
  const requested =
    question.optionLayout ?? section.defaultMcqOptionLayout ?? "auto";

  let mode: "horizontal" | "two-column" | "vertical" = "vertical";
  if (requested === "horizontal") {
    const sumWidth = singleLineWidths.reduce((a, b) => a + b, 0);
    mode = sumWidth <= availableWidthMm ? "horizontal" : "two-column";
    if (mode === "two-column" && maxOptWidth > availableWidthMm * 0.48) {
      mode = "vertical";
    }
  } else if (requested === "two-column") {
    mode = maxOptWidth <= availableWidthMm * 0.52 ? "two-column" : "vertical";
  } else if (requested === "auto") {
    const sumWidth = singleLineWidths.reduce((a, b) => a + b, 0);
    if (opts.length <= 4 && sumWidth <= availableWidthMm * 0.95) {
      mode = "horizontal";
    } else if (maxOptWidth <= availableWidthMm * 0.47) {
      mode = "two-column";
    } else {
      mode = "vertical";
    }
  }

  const items: McqOptionLayoutItem[] = [];
  let yCursor = 0;

  if (mode === "horizontal") {
    const colWidth = availableWidthMm / opts.length;
    let maxH = lineHeightMm;
    optionParts.forEach((part, idx) => {
      const label = optionLabels[idx];
      const lines = wrapUnicodeText(part.inlineText, colWidth - 2, spec);
      const secondaryLines = part.separateSecondary
        ? wrapUnicodeText(part.separateSecondary, colWidth - 2, secSpec)
        : undefined;
      const h =
        lines.length * lineHeightMm +
        (secondaryLines ? secondaryLines.length * secLineH + 0.3 : 0);
      if (h > maxH) maxH = h;
      items.push({
        label,
        lines,
        secondaryLines,
        xOffsetMm: idx * colWidth,
        yOffsetMm: 0,
        widthMm: colWidth - 2,
        heightMm: h,
      });
    });
    return { items, totalHeightMm: maxH + 1 };
  }

  if (mode === "two-column") {
    const gap = 4;
    const colWidth = (availableWidthMm - gap) / 2;
    for (let i = 0; i < opts.length; i += 2) {
      const leftPart = optionParts[i];
      const rightPart = optionParts[i + 1];
      const leftLines = wrapUnicodeText(leftPart.inlineText, colWidth, spec);
      const leftSecLines = leftPart.separateSecondary
        ? wrapUnicodeText(leftPart.separateSecondary, colWidth, secSpec)
        : undefined;
      const leftH =
        leftLines.length * lineHeightMm +
        (leftSecLines ? leftSecLines.length * secLineH + 0.3 : 0);
      let rightH = 0;
      let rightLines: string[] = [];
      let rightSecLines: string[] | undefined;
      if (rightPart) {
        rightLines = wrapUnicodeText(rightPart.inlineText, colWidth, spec);
        rightSecLines = rightPart.separateSecondary
          ? wrapUnicodeText(rightPart.separateSecondary, colWidth, secSpec)
          : undefined;
        rightH =
          rightLines.length * lineHeightMm +
          (rightSecLines ? rightSecLines.length * secLineH + 0.3 : 0);
      }
      const rowH = Math.max(leftH, rightH);
      items.push({
        label: optionLabels[i],
        lines: leftLines,
        secondaryLines: leftSecLines,
        xOffsetMm: 0,
        yOffsetMm: yCursor,
        widthMm: colWidth,
        heightMm: leftH,
      });
      if (rightPart) {
        items.push({
          label: optionLabels[i + 1],
          lines: rightLines,
          secondaryLines: rightSecLines,
          xOffsetMm: colWidth + gap,
          yOffsetMm: yCursor,
          widthMm: colWidth,
          heightMm: rightH,
        });
      }
      yCursor += rowH + 0.8;
    }
    return { items, totalHeightMm: yCursor };
  }

  // Vertical layout
  optionParts.forEach((part, idx) => {
    const label = optionLabels[idx];
    const lines = wrapUnicodeText(part.inlineText, availableWidthMm, spec);
    const secondaryLines = part.separateSecondary
      ? wrapUnicodeText(part.separateSecondary, availableWidthMm, secSpec)
      : undefined;
    const h =
      lines.length * lineHeightMm +
      (secondaryLines ? secondaryLines.length * secLineH + 0.3 : 0);
    items.push({
      label,
      lines,
      secondaryLines,
      xOffsetMm: 0,
      yOffsetMm: yCursor,
      widthMm: availableWidthMm,
      heightMm: h,
    });
    yCursor += h + 0.6;
  });

  return { items, totalHeightMm: yCursor };
}

export function composeDocumentLayout(
  document: QuestionPaperDocument,
  paperMarks: PaperMarksResult,
  options?: ComposeLayoutOptions
): DocumentLayout {
  const warnings: LayoutWarning[] = [];
  const paperLangId = document.languageConfig.paperLanguage;
  const numeralMode = document.languageConfig.numeralMode ?? "auto";
  const paperLang = getLanguageDefinition(paperLangId);
  const paperLabels = getPaperLabels(paperLangId);

  const bilingualCfg = document.languageConfig.bilingual;
  const bilingualEnabled = Boolean(
    bilingualCfg?.enabled &&
      bilingualCfg.secondaryLanguage &&
      bilingualCfg.secondaryLanguage !== paperLangId
  );
  const secLangDef = bilingualEnabled
    ? getLanguageDefinition(bilingualCfg!.secondaryLanguage)
    : null;
  const bilingualDisplayOrder = bilingualCfg?.displayOrder ?? "primary-first";
  const secondaryFontScale = Math.max(
    0.8,
    Math.min(1.15, bilingualCfg?.secondaryFontScale ?? 0.95)
  );
  const secondarySpacingMm = Math.max(
    0,
    Math.min(6, bilingualCfg?.secondarySpacingMm ?? 1.0)
  );

  const detectedScripts = Array.from(detectDocumentScripts(document));
  const detectedSet = new Set(detectedScripts);
  if (secLangDef) {
    detectedSet.add(secLangDef.scriptId);
  }
  const fontFallbackStack = buildFontFallbackStack(
    document.typography.fontFamily,
    Array.from(detectedSet).reduce((s, item) => s.add(item), new Set<typeof detectedScripts[number]>())
  );
  const requiredFonts = [
    document.typography.fontFamily,
    paperLang.fontConfig.primaryFontFamily,
    ...(secLangDef ? [secLangDef.fontConfig.primaryFontFamily] : []),
  ];

  if (options?.failedFonts) {
    requiredFonts.forEach((f) => {
      if (options.failedFonts?.has(f)) {
        warnings.push({
          code: "FONT_LOAD_FAILED",
          severity: "warning",
          message: `Font "${f}" failed to load; using fallback font.`,
        });
      }
    });
  }

  const baseFontPt = Math.max(7, Math.min(20, document.typography.fontSizePt || 11));
  const instFontPt =
    document.typography.institutionFontSizePt ?? Math.round(baseFontPt * 1.45);
  const examFontPt =
    document.typography.examHeadingFontSizePt ?? Math.round(baseFontPt * 1.15);
  const secFontPt =
    document.typography.sectionHeadingFontSizePt ?? Math.round(baseFontPt * 1.05);
  const lineSpacing = Math.max(1.0, Math.min(2.4, document.typography.lineSpacing || 1.4));
  const lineHeightMm = ptToMm(baseFontPt) * lineSpacing;
  const secondaryFontPt = Math.max(7, baseFontPt * secondaryFontScale);
  const secondaryLineHeightMm = ptToMm(secondaryFontPt) * lineSpacing;
  const questionSpacingMm = Math.max(0, document.typography.questionSpacingMm ?? 4);
  const sectionSpacingMm = Math.max(0, document.typography.sectionSpacingMm ?? 7);

  const hasCompactHeader =
    document.pageLayout.headerFooter.showHeader &&
    Boolean(document.pageLayout.headerFooter.headerText.trim());
  const hasFooter =
    document.pageLayout.pageNumbering.enabled ||
    (document.pageLayout.headerFooter.showFooter &&
      Boolean(document.pageLayout.headerFooter.footerText.trim()));

  const { geometry: baseGeometry, warnings: geoWarnings } = computePageGeometry(
    document.pageLayout,
    { hasCompactHeader, hasFooter }
  );
  warnings.push(...geoWarnings);

  const pages: PageLayout[] = [];

  const createNewPage = (pageNum: number): PageLayout => ({
    pageNumber: pageNum,
    totalPages: 1,
    geometry: baseGeometry,
    header:
      pageNum > 1 && hasCompactHeader
        ? { compactHeaderText: document.pageLayout.headerFooter.headerText.trim() }
        : null,
    footer: null,
    blocks: [],
  });

  let currentPage = createNewPage(1);
  pages.push(currentPage);

  let colIdx = 0;
  let cursorY = baseGeometry.columns[0].yMm;

  const advanceToNextColumnOrPage = () => {
    if (
      baseGeometry.columnMode === "double" &&
      colIdx < baseGeometry.columns.length - 1
    ) {
      colIdx += 1;
      // On page 1, column 2 starts below any full-width header, student fields, or instructions
      const maxHeaderBottom = currentPage.blocks
        .filter(
          (b) =>
            b.kind === "exam-header" ||
            b.kind === "student-fields" ||
            b.kind === "instructions"
        )
        .reduce((m, b) => Math.max(m, b.yMm + b.heightMm + 3), baseGeometry.columns[colIdx].yMm);
      cursorY = currentPage.pageNumber === 1 ? maxHeaderBottom : baseGeometry.columns[colIdx].yMm;
    } else {
      currentPage = createNewPage(pages.length + 1);
      pages.push(currentPage);
      colIdx = 0;
      cursorY = baseGeometry.columns[0].yMm;
    }
  };

  const forceNewPageIfNotAtTop = () => {
    const isAtPageTop =
      colIdx === 0 &&
      Math.abs(cursorY - baseGeometry.columns[0].yMm) < 0.5 &&
      currentPage.blocks.length === 0;
    if (!isAtPageTop) {
      currentPage = createNewPage(pages.length + 1);
      pages.push(currentPage);
      colIdx = 0;
      cursorY = baseGeometry.columns[0].yMm;
    }
  };

  const remainingHeightInColumn = () => {
    const col = baseGeometry.columns[colIdx];
    return col.yMm + col.heightMm - cursorY;
  };

  // ── 1. Place Full-Width Page 1 Examination Header ──────────────────────────
  const fullW = baseGeometry.contentRectMm.widthMm;
  const fullX = baseGeometry.contentRectMm.xMm;

  const classCourseDisplay = resolveClassCourseDisplay(document);
  const streamDisplay = resolveStreamDisplay(document);
  const termDisplay = resolveTermDisplay(document);
  const category = getEducationCategory(document.exam.educationLevelId);

  const tplDef = getTemplateDefinition(document.template.templateId);
  const headerStyle = tplDef.headerStyle;
  const logoPlacement: "inline-left" | "top-center" =
    headerStyle === "university-formal" ? "top-center" : "inline-left";
  const departmentLine =
    headerStyle === "university-formal" && document.exam.department.trim()
      ? document.exam.department.trim()
      : "";

  const sublineParts: string[] = [];
  if (
    document.exam.educationLevelId === "custom" &&
    document.exam.customEducationLabel.trim()
  ) {
    sublineParts.push(document.exam.customEducationLabel.trim());
  }
  if (classCourseDisplay) sublineParts.push(classCourseDisplay);
  if (category.supportsSchoolSection && document.exam.schoolSection?.trim()) {
    sublineParts.push(document.exam.schoolSection.trim());
  }
  if (streamDisplay) sublineParts.push(streamDisplay);
  if (
    !departmentLine &&
    category.supportsDepartment &&
    document.exam.department.trim()
  ) {
    sublineParts.push(document.exam.department.trim());
  }
  if (termDisplay) sublineParts.push(termDisplay);

  const durationText =
    document.exam.customDurationLabel?.trim() ||
    formatLocalizedDuration(document.exam.durationMinutes, paperLangId, numeralMode) ||
    document.exam.durationDisplay;

  const fullMarksText =
    paperMarks.effectiveDisplayedFullMarks !== null
      ? formatLocalizedNumber(
          paperMarks.effectiveDisplayedFullMarks,
          paperLangId,
          numeralMode
        )
      : paperMarks.status === "ambiguous" &&
        paperMarks.minAchievableMarks !== null &&
        paperMarks.maxAchievableMarks !== null
      ? `${formatLocalizedNumber(
          paperMarks.minAchievableMarks,
          paperLangId,
          numeralMode
        )}–${formatLocalizedNumber(
          paperMarks.maxAchievableMarks,
          paperLangId,
          numeralMode
        )}`
      : "—";

  const metadataItems: Array<{ label: string; value: string }> = [];
  if (document.exam.subject.trim()) {
    metadataItems.push({
      label: paperLabels.subject,
      value: document.exam.subjectCode.trim()
        ? `${document.exam.subject.trim()} (${document.exam.subjectCode.trim()})`
        : document.exam.subject.trim(),
    });
  }
  if (document.exam.examinationDate.trim()) {
    metadataItems.push({
      label: paperLabels.date,
      value: document.exam.examinationDate.trim(),
    });
  }
  if (durationText) {
    metadataItems.push({ label: paperLabels.time, value: durationText });
  }
  metadataItems.push({
    label: paperLabels.fullMarks,
    value:
      document.exam.passingMarks !== null &&
      document.exam.passingMarks !== undefined
        ? `${fullMarksText} (${paperLabels.passingMarks}: ${formatLocalizedNumber(
            document.exam.passingMarks,
            paperLangId,
            numeralMode
          )})`
        : fullMarksText,
  });

  const effectiveInstFontPt =
    headerStyle === "compact-inline"
      ? Math.min(instFontPt, 13.5)
      : headerStyle === "worksheet-boxed"
      ? Math.max(instFontPt, 16)
      : instFontPt;
  const effectiveExamFontPt =
    headerStyle === "compact-inline"
      ? Math.min(examFontPt, 10.5)
      : examFontPt;

  const headerTextAvailW = Math.max(
    40,
    fullW -
      (logoPlacement === "inline-left" && document.institution.logoAssetId
        ? 20
        : 0) -
      (headerStyle === "modern-clean" ? 5 : 0) -
      (document.template.setLabel ? 22 : 0)
  );

  const instLines = wrapUnicodeText(
    document.institution.name || "Institution Name",
    headerTextAvailW,
    { fontFamily: fontFallbackStack, fontSizePt: effectiveInstFontPt, fontWeight: "bold" }
  );
  const examTitleText = document.exam.examinationName
    ? document.exam.academicSession
      ? `${document.exam.examinationName} (${document.exam.academicSession})`
      : document.exam.examinationName
    : "";
  const examTitleLines = examTitleText
    ? wrapUnicodeText(examTitleText, fullW - (headerStyle === "modern-clean" ? 5 : 0), {
        fontFamily: fontFallbackStack,
        fontSizePt: effectiveExamFontPt,
        fontWeight: "bold",
      })
    : [];
  const academicSublineText = sublineParts.join(" • ");
  const academicSublineLines = academicSublineText
    ? wrapUnicodeText(academicSublineText, fullW - (headerStyle === "modern-clean" ? 5 : 0), {
        fontFamily: fontFallbackStack,
        fontSizePt: 9.5,
      })
    : [];

  const isRtl = getLanguageDefinition(paperLangId).direction === "rtl";
  const { rows: metadataRows, totalHeightMm: metadataHeightMm } =
    layoutExamMetadataRows(metadataItems, fullW, fontFallbackStack, isRtl);

  const topCenterLogoH =
    logoPlacement === "top-center" && document.institution.logoAssetId ? 15.5 : 0;
  const topPadMm = headerStyle === "coaching-banner" ? 2 : 0;
  const instBlockH = instLines.length * (ptToMm(effectiveInstFontPt) * 1.25);
  const deptH = departmentLine ? ptToMm(10) * 1.3 + 1 : 0;
  const addrH = document.institution.address ? ptToMm(9.5) * 1.3 + 1 : 0;
  const topLogoAndInstH = Math.max(
    topCenterLogoH + instBlockH + deptH + addrH,
    logoPlacement === "inline-left" && document.institution.logoAssetId ? 12 : 0
  );
  const examH =
    examTitleLines.length > 0
      ? examTitleLines.length * (ptToMm(effectiveExamFontPt) * 1.25) + 1.5
      : 0;
  const subH =
    academicSublineLines.length > 0
      ? academicSublineLines.length * (ptToMm(9.5) * 1.3) + 1
      : 0;
  const metaH = metadataRows.length > 0 ? metadataHeightMm + 2 : 0;
  const borderPadMm = document.template.showHeaderBorder ? 3 : 1.5;

  const secExamTitleLines =
    bilingualEnabled && document.exam.secondaryExaminationName?.trim()
      ? wrapUnicodeText(document.exam.secondaryExaminationName.trim(), fullW - 10, {
          fontFamily: fontFallbackStack,
          fontSizePt: Math.max(8, effectiveExamFontPt * secondaryFontScale),
          fontWeight: "bold",
        })
      : undefined;
  const secInstH =
    bilingualEnabled && document.institution.secondaryName?.trim()
      ? ptToMm(Math.max(8, effectiveInstFontPt * secondaryFontScale)) * 1.2 + 1
      : 0;
  const secExamH =
    secExamTitleLines && secExamTitleLines.length > 0
      ? secExamTitleLines.length * (ptToMm(effectiveExamFontPt * secondaryFontScale) * 1.25) + 1
      : 0;
  const secSubjLine =
    bilingualEnabled && document.exam.secondarySubject?.trim()
      ? document.exam.secondarySubject.trim()
      : undefined;
  const secSubjH = secSubjLine ? ptToMm(9.5) * 1.3 + 0.8 : 0;

  const headerH =
    topPadMm +
    topLogoAndInstH +
    secInstH +
    examH +
    secExamH +
    subH +
    secSubjH +
    metaH +
    borderPadMm;

  const headerBlock: ExamHeaderBlock = {
    id: "exam-header-p1",
    kind: "exam-header",
    xMm: fullX,
    yMm: cursorY,
    widthMm: fullW,
    heightMm: headerH,
    columnIndex: 0,
    logoAssetId: document.institution.logoAssetId,
    institutionName: document.institution.name || "Institution Name",
    secondaryInstitutionName:
      bilingualEnabled && document.institution.secondaryName?.trim()
        ? document.institution.secondaryName.trim()
        : undefined,
    institutionAddress: document.institution.address,
    examTitle: examTitleText,
    examTitleLines,
    secondaryExamTitleLines: secExamTitleLines,
    academicSubline: academicSublineText,
    academicSublineLines,
    secondarySubjectLine: secSubjLine,
    metadataItems,
    metadataRows,
    institutionFontSizePt: effectiveInstFontPt,
    examFontSizePt: effectiveExamFontPt,
    showBorder: document.template.showHeaderBorder,
    setLabel: document.template.setLabel,
    headerStyle,
    logoPlacement,
    departmentLine: departmentLine || undefined,
  };
  currentPage.blocks.push(headerBlock);
  cursorY += headerH + 3;

  // ── 2. Optional Student Info Fields ────────────────────────────────────────
  const enabledStudentFields = document.studentFields.filter((f) => f.enabled);
  if (enabledStudentFields.length > 0) {
    const rows = Math.ceil(enabledStudentFields.length / 2);
    const sfHeight = rows * 6.5 + 3;
    const sfBlock: StudentFieldsBlock = {
      id: "student-fields-p1",
      kind: "student-fields",
      xMm: fullX,
      yMm: cursorY,
      widthMm: fullW,
      heightMm: sfHeight,
      columnIndex: 0,
      fields: enabledStudentFields.map((f) => ({
        id: f.id,
        label: f.label,
        widthRatio: f.widthRatio ?? "half",
      })),
      layoutMode: document.studentFieldsLayout ?? "multi-row",
    };
    currentPage.blocks.push(sfBlock);
    cursorY += sfHeight + 3;
  }

  // ── 3. General Instructions ────────────────────────────────────────────────
  const visibleInstructions =
    document.exam.showGeneralInstructions !== false
      ? document.exam.generalInstructions.filter((l) => l.trim().length > 0)
      : [];

  if (visibleInstructions.length > 0) {
    const instSpec = { fontFamily: fontFallbackStack, fontSizePt: baseFontPt };
    const wrappedInstLines: string[] = [];
    visibleInstructions.forEach((line) => {
      wrappedInstLines.push(
        ...wrapUnicodeText(`• ${line}`, fullW - 4, instSpec)
      );
    });
    const secInstSpec = {
      fontFamily: fontFallbackStack,
      fontSizePt: secondaryFontPt,
    };
    const secVisibleInst =
      bilingualEnabled && document.exam.secondaryGeneralInstructions
        ? document.exam.secondaryGeneralInstructions.filter(
            (l) => l.trim().length > 0
          )
        : [];
    const wrappedSecInstLines: string[] = [];
    secVisibleInst.forEach((line) => {
      wrappedSecInstLines.push(
        ...wrapUnicodeText(`• ${line}`, fullW - 4, secInstSpec)
      );
    });
    const secInstBlockH =
      wrappedSecInstLines.length > 0
        ? 5 + wrappedSecInstLines.length * secondaryLineHeightMm
        : 0;
    const instHeight =
      6 + wrappedInstLines.length * lineHeightMm + secInstBlockH + 2;
    if (remainingHeightInColumn() < instHeight && currentPage.blocks.length > 0) {
      advanceToNextColumnOrPage();
    }
    const instBlock: InstructionsBlock = {
      id: "general-instructions",
      kind: "instructions",
      xMm: fullX,
      yMm: cursorY,
      widthMm: fullW,
      heightMm: instHeight,
      columnIndex: 0,
      heading: paperLabels.generalInstructions,
      lines: wrappedInstLines,
      secondaryHeading:
        wrappedSecInstLines.length > 0 && bilingualCfg
          ? getPaperLabels(bilingualCfg.secondaryLanguage).generalInstructions
          : undefined,
      secondaryLines:
        wrappedSecInstLines.length > 0 ? wrappedSecInstLines : undefined,
      fontSizePt: baseFontPt,
      lineHeightMm,
    };
    currentPage.blocks.push(instBlock);
    cursorY += instHeight + 4;
  }

  // ── 4. Sections & Questions Pagination ─────────────────────────────────────
  let continuousQCounter = 0;

  document.sections.forEach((section, sIdx) => {
    const populatedQuestions = section.questions.filter(isQuestionPopulated);
    if (populatedQuestions.length === 0) return;

    if (section.pageBreakBefore) {
      forceNewPageIfNotAtTop();
    }

    const col = () => baseGeometry.columns[colIdx];
    const secHeading =
      section.customTitle.trim() ||
      formatSectionLabel({
        indexZeroBased: sIdx,
        style: document.languageConfig.sectionNumberingStyle,
        languageId: paperLangId,
        numeralMode,
      });

    const attemptLabel =
      section.questionsToAttempt !== null
        ? `(${paperLabels.attemptAny} ${formatLocalizedNumber(
            section.questionsToAttempt,
            paperLangId,
            numeralMode
          )})`
        : "";

    const secMarks = paperMarks.sectionResultsById[section.id];
    const marksExpr =
      secMarks && secMarks.status === "valid" && secMarks.expression
        ? formatLocalizedDigitsString(secMarks.expression, paperLangId, numeralMode)
        : `${paperLabels.eachMarks}: ${formatLocalizedNumber(
            section.defaultMarksPerQuestion,
            paperLangId,
            numeralMode
          )}`;

    const secSpec = {
      fontFamily: fontFallbackStack,
      fontSizePt: secFontPt,
      fontWeight: "bold" as const,
    };
    const fullHeadingText = `${secHeading} ${attemptLabel}`.trim();
    const marksBadgeW =
      measureTextWidthMm(`[${marksExpr}]`, secSpec) + 3;
    const headingAvailW = Math.max(20, col().widthMm - marksBadgeW);
    const headingLines = wrapUnicodeText(fullHeadingText, headingAvailW, secSpec);
    const headingLineHeightMm = ptToMm(secFontPt) * 1.25;
    const secondaryHeadingLines =
      bilingualEnabled && section.secondaryCustomTitle?.trim()
        ? wrapUnicodeText(
            section.secondaryCustomTitle.trim(),
            headingAvailW,
            secSpec
          )
        : undefined;

    const instLines = section.instructions.trim()
      ? wrapUnicodeText(section.instructions.trim(), col().widthMm, {
          fontFamily: fontFallbackStack,
          fontSizePt: baseFontPt,
          fontStyle: "italic",
        })
      : [];
    const secondaryInstructionLines =
      bilingualEnabled && section.secondaryInstructions?.trim()
        ? wrapUnicodeText(section.secondaryInstructions.trim(), col().widthMm, {
            fontFamily: fontFallbackStack,
            fontSizePt: secondaryFontPt,
            fontStyle: "italic",
          })
        : undefined;

    const headingTotalH =
      headingLines.length * headingLineHeightMm +
      (secondaryHeadingLines
        ? secondaryHeadingLines.length * headingLineHeightMm + 0.8
        : 0) +
      1.5;
    const instTotalH =
      (instLines.length > 0 ? 1.5 + instLines.length * lineHeightMm : 0) +
      (secondaryInstructionLines
        ? 1.0 + secondaryInstructionLines.length * secondaryLineHeightMm
        : 0);
    const secHeaderHeight = headingTotalH + instTotalH + 1.5;

    // Orphan prevention: ensure section header + at least ~14mm for first question fit
    if (
      remainingHeightInColumn() < secHeaderHeight + 14 &&
      cursorY > col().yMm + 1
    ) {
      advanceToNextColumnOrPage();
    }

    const secBlock: SectionHeaderBlock = {
      id: `sec-hdr-${section.id}`,
      kind: "section-header",
      xMm: col().xMm,
      yMm: cursorY,
      widthMm: col().widthMm,
      heightMm: secHeaderHeight,
      columnIndex: colIdx,
      sectionId: section.id,
      heading: secHeading,
      headingLines,
      secondaryHeadingLines,
      headingLineHeightMm,
      attemptLabel,
      marksExpression: marksExpr,
      instructionLines: instLines,
      secondaryInstructionLines,
      instructionFontSizePt: baseFontPt,
      fontSizePt: secFontPt,
      lineHeightMm,
    };
    currentPage.blocks.push(secBlock);
    cursorY += secHeaderHeight + 2;

    // Questions in section
    populatedQuestions.forEach((q: QuestionRecord, qIdx: number) => {
      if (q.pageBreakBefore) {
        forceNewPageIfNotAtTop();
      }

      const qNum =
        document.languageConfig.questionNumberingMode === "continuous"
          ? ++continuousQCounter
          : qIdx + 1;
      const qNumLabel = `${formatQuestionNumber({
        oneBasedNumber: qNum,
        style: document.languageConfig.questionNumberingStyle,
        languageId: paperLangId,
        numeralMode,
      })}.`;

      const numColW = Math.max(
        6.5,
        measureTextWidthMm(qNumLabel, {
          fontFamily: fontFallbackStack,
          fontSizePt: baseFontPt,
          fontWeight: "bold",
        }) + 2.5
      );

      const marksLabel =
        q.marksOverride !== null
          ? `[${formatLocalizedNumber(q.marksOverride, paperLangId, numeralMode)}]`
          : "";
      const marksReserveW = marksLabel
        ? measureTextWidthMm(marksLabel, {
            fontFamily: fontFallbackStack,
            fontSizePt: baseFontPt,
            fontWeight: "bold",
          }) + 3
        : 0;

      const textAvailW = Math.max(20, col().widthMm - numColW - marksReserveW);
      const spec = { fontFamily: fontFallbackStack, fontSizePt: baseFontPt };

      // Helper to emit an attachment ImageLayoutBlock
      const questionRegionOriginY = cursorY;
      const questionRegionOriginX = col().xMm + numColW;
      const questionAvailW = col().widthMm - numColW;
      let manualRegionMaxBottomY = cursorY;

      const emitAttachmentBlocks = (
        attachments: QuestionRecord["attachments"],
        placementFilter: "above" | "below"
      ) => {
        for (const att of attachments) {
          if (att.manualRegion) {
            if (placementFilter !== "below") continue;
            const mr = att.manualRegion;
            const clampedW = Math.max(10, Math.min(questionAvailW, mr.widthMm));
            const clampedX = Math.max(0, Math.min(questionAvailW - clampedW, mr.xMm));
            const clampedY = Math.max(0, mr.yMm);
            const meta = document.assets[att.assetId];
            const aspect =
              meta?.width && meta?.height && meta.width > 0
                ? meta.height / meta.width
                : 0.65;
            const clampedH = Math.max(
              10,
              Math.min(col().heightMm * 0.85, mr.heightMm || clampedW * aspect)
            );
            const captionH = att.caption?.trim() ? lineHeightMm + 1 : 0;
            const secCaptionH =
              bilingualEnabled && att.secondaryCaption?.trim()
                ? secondaryLineHeightMm + 0.8
                : 0;
            const totalH = clampedH + captionH + secCaptionH + 1;
            const absY = questionRegionOriginY + clampedY;

            if (mr.xMm < 0 || mr.xMm + mr.widthMm > questionAvailW + 0.5) {
              warnings.push({
                code: "OVERSIZED_BLOCK",
                severity: "warning",
                pageNumber: currentPage.pageNumber,
                sectionId: section.id,
                questionId: q.id,
                message: "A manually positioned image was clamped to the column boundary.",
              });
            }

            const imgBlock: ImageLayoutBlock = {
              id: `img-${q.id}-${att.id}`,
              kind: "image-block",
              xMm: questionRegionOriginX + clampedX,
              yMm: absY,
              widthMm: clampedW,
              heightMm: totalH,
              columnIndex: colIdx,
              sectionId: section.id,
              questionId: q.id,
              attachmentId: att.id,
              assetId: att.assetId,
              caption: att.caption?.trim() || undefined,
              secondaryCaption:
                bilingualEnabled && att.secondaryCaption?.trim()
                  ? att.secondaryCaption.trim()
                  : undefined,
              labels: att.labels?.length ? att.labels : undefined,
              secondaryLabels:
                bilingualEnabled && att.secondaryLabels?.length
                  ? att.secondaryLabels
                  : undefined,
              imageWidthMm: clampedW,
              imageHeightMm: clampedH,
              alignment: att.alignment ?? "left",
              showBorder: Boolean(att.showBorder),
              grayscale: Boolean(att.grayscale),
              isManualPosition: true,
              manualRelativeXMm: clampedX,
              manualRelativeYMm: clampedY,
              questionRegionOriginXMm: questionRegionOriginX,
              questionRegionOriginYMm: questionRegionOriginY,
              zIndex: att.zIndex ?? 1,
            };
            currentPage.blocks.push(imgBlock);
            manualRegionMaxBottomY = Math.max(manualRegionMaxBottomY, absY + totalH + 1);
            continue;
          }

          const isAbove = att.placement === "above";
          if ((placementFilter === "above" && !isAbove) || (placementFilter === "below" && isAbove)) {
            continue;
          }
          const availImgW = col().widthMm - numColW;
          const pct = att.widthPercent ?? 60;
          const maxW = att.maxWidthMm ?? availImgW;
          const imageWidthMm = Math.min(availImgW, maxW, Math.max(20, (availImgW * pct) / 100));
          const meta = document.assets[att.assetId];
          const aspect =
            meta?.width && meta?.height && meta.width > 0
              ? meta.height / meta.width
              : 0.65;
          const imageHeightMm = Math.min(col().heightMm * 0.75, Math.max(16, imageWidthMm * aspect));
          const captionH = att.caption?.trim() ? lineHeightMm + 1 : 0;
          const secCaptionH =
            bilingualEnabled && att.secondaryCaption?.trim()
              ? secondaryLineHeightMm + 0.8
              : 0;
          const labelsH = att.labels && att.labels.length > 0 ? lineHeightMm + 1 : 0;
          const secLabelsH =
            bilingualEnabled && att.secondaryLabels && att.secondaryLabels.length > 0
              ? secondaryLineHeightMm + 0.8
              : 0;
          const totalImgBlockH =
            imageHeightMm + captionH + secCaptionH + labelsH + secLabelsH + 2;

          if (
            totalImgBlockH <= col().heightMm &&
            remainingHeightInColumn() < totalImgBlockH &&
            cursorY > col().yMm + 1
          ) {
            advanceToNextColumnOrPage();
          }

          const imgBlock: ImageLayoutBlock = {
            id: `img-${q.id}-${att.id}`,
            kind: "image-block",
            xMm: col().xMm + numColW,
            yMm: cursorY,
            widthMm: col().widthMm - numColW,
            heightMm: totalImgBlockH,
            columnIndex: colIdx,
            sectionId: section.id,
            questionId: q.id,
            attachmentId: att.id,
            assetId: att.assetId,
            caption: att.caption?.trim() || undefined,
            secondaryCaption:
              bilingualEnabled && att.secondaryCaption?.trim()
                ? att.secondaryCaption.trim()
                : undefined,
            labels: att.labels?.length ? att.labels : undefined,
            secondaryLabels:
              bilingualEnabled && att.secondaryLabels?.length
                ? att.secondaryLabels
                : undefined,
            imageWidthMm,
            imageHeightMm,
            alignment: att.alignment ?? "center",
            showBorder: Boolean(att.showBorder),
            grayscale: Boolean(att.grayscale),
            questionRegionOriginXMm: questionRegionOriginX,
            questionRegionOriginYMm: questionRegionOriginY,
          };
          currentPage.blocks.push(imgBlock);
          cursorY += totalImgBlockH + 1;
        }
      };

      // Comprehension / Case Study Passage Pagination
      if (q.type === "comprehension" || q.type === "case-study") {
        const passageText =
          q.type === "comprehension" ? q.passage.text : q.caseText.text;
        const secPassageText = bilingualEnabled
          ? (q.type === "comprehension"
              ? q.passage.secondaryText
              : q.caseText.secondaryText
            )?.trim()
          : undefined;
        const passageTitle =
          q.type === "comprehension" ? q.passageTitle?.trim() : q.caseTitle?.trim();
        const secPassageTitle = bilingualEnabled
          ? (q.type === "comprehension"
              ? q.secondaryPassageTitle
              : q.secondaryCaseTitle
            )?.trim()
          : undefined;
        const sourceAttr =
          q.type === "comprehension" ? q.sourceAttribution?.trim() : undefined;

        if (passageText.trim() || passageTitle) {
          const passageLines = wrapUnicodeText(
            passageText || " ",
            col().widthMm - 6,
            spec
          );
          const secPassageLines = secPassageText
            ? wrapUnicodeText(secPassageText, col().widthMm - 6, {
                fontFamily: fontFallbackStack,
                fontSizePt: secondaryFontPt,
              })
            : undefined;
          let pCursor = 0;
          let pSafety = 0;
          while (pCursor < passageLines.length && pSafety < 100) {
            pSafety += 1;
            const isFirstChunk = pCursor === 0;
            const titleH =
              isFirstChunk && passageTitle
                ? lineHeightMm +
                  (secPassageTitle ? secondaryLineHeightMm + 0.5 : 0) +
                  1.5
                : 0;
            const contH = !isFirstChunk ? lineHeightMm + 1 : 0;
            const availH = remainingHeightInColumn() - titleH - contH - 5;
            if (availH < lineHeightMm * 2 && cursorY > col().yMm + 1) {
              advanceToNextColumnOrPage();
              continue;
            }
            const maxLines = Math.max(1, Math.floor(Math.max(lineHeightMm, availH) / lineHeightMm));
            const pEnd = Math.min(passageLines.length, pCursor + maxLines);
            const slice = passageLines.slice(pCursor, pEnd);
            const isLastChunk = pEnd === passageLines.length;
            const secPassageH =
              isLastChunk && secPassageLines
                ? secPassageLines.length * secondaryLineHeightMm + 1.5
                : 0;
            const attrH = isLastChunk && sourceAttr ? lineHeightMm : 0;
            const pBlockH =
              titleH + contH + slice.length * lineHeightMm + secPassageH + attrH + 4;

            const pBlock: PassageLayoutBlock = {
              id: `passage-${q.id}-${pCursor}`,
              kind: "passage-block",
              xMm: col().xMm,
              yMm: cursorY,
              widthMm: col().widthMm,
              heightMm: pBlockH,
              columnIndex: colIdx,
              sectionId: section.id,
              questionId: q.id,
              title: isFirstChunk ? passageTitle : undefined,
              secondaryTitle: isFirstChunk ? secPassageTitle : undefined,
              lines: slice,
              secondaryLines: isLastChunk ? secPassageLines : undefined,
              sourceAttribution: isLastChunk ? sourceAttr : undefined,
              isContinuation: !isFirstChunk,
              fontSizePt: baseFontPt,
              lineHeightMm,
            };
            currentPage.blocks.push(pBlock);
            cursorY += pBlockH + 1.5;
            pCursor = pEnd;
            if (!isLastChunk) {
              advanceToNextColumnOrPage();
            }
          }
        }

        if (
          q.type === "case-study" &&
          q.supportingTable &&
          q.supportingTable.headers.length > 0
        ) {
          const tblH =
            (q.supportingTable.rows.length + 1) * (lineHeightMm + 2) + 2;
          if (
            tblH <= col().heightMm &&
            remainingHeightInColumn() < tblH &&
            cursorY > col().yMm + 1
          ) {
            advanceToNextColumnOrPage();
          }
          const tBlock: SupportingTableBlock = {
            id: `tbl-${q.id}`,
            kind: "table-block",
            xMm: col().xMm,
            yMm: cursorY,
            widthMm: col().widthMm,
            heightMm: tblH,
            columnIndex: colIdx,
            sectionId: section.id,
            questionId: q.id,
            headers: q.supportingTable.headers,
            rows: q.supportingTable.rows,
            fontSizePt: baseFontPt,
            lineHeightMm,
          };
          currentPage.blocks.push(tBlock);
          cursorY += tblH + 1.5;
        }
      }

      // Attachments placed above prompt
      if (q.attachments && q.attachments.length > 0) {
        emitAttachmentBlocks(q.attachments, "above");
      }

      const rawPrompt =
        q.type === "fill-in-blanks"
          ? formatFillBlankPrompt(q.prompt.text, q.blankLength).replace(
              /_{4,}/g,
              (m) => m.replace(/_/g, "_\u2060")
            )
          : q.type === "custom" && q.customTypeLabel?.trim()
          ? `[${q.customTypeLabel.trim()}] ${q.prompt.text}`
          : q.prompt.text;

      const promptLines = wrapUnicodeText(rawPrompt, textAvailW, spec);
      const secSpec = { fontFamily: fontFallbackStack, fontSizePt: secondaryFontPt };
      const rawSecondaryPrompt =
        bilingualEnabled && q.prompt.secondaryText?.trim()
          ? q.type === "fill-in-blanks"
            ? formatFillBlankPrompt(q.prompt.secondaryText.trim(), q.blankLength).replace(
                /_{4,}/g,
                (m) => m.replace(/_/g, "_\u2060")
              )
            : q.type === "custom" && q.secondaryCustomTypeLabel?.trim()
            ? `[${q.secondaryCustomTypeLabel.trim()}] ${q.prompt.secondaryText.trim()}`
            : q.prompt.secondaryText.trim()
          : "";
      const secondaryPromptLines = rawSecondaryPrompt
        ? wrapUnicodeText(rawSecondaryPrompt, textAvailW, secSpec)
        : undefined;

      // Render math expressions attached to prompt
      const mathItems: MathLayoutItem[] = (q.prompt.mathExpressions ?? []).map(
        (m) => {
          const rendered = renderMathToSvg({
            latex: m.latex,
            fontSizePt: baseFontPt,
            fontFamily: fontFallbackStack,
            color: document.typography.textColor || "#000000",
          });
          const scale =
            rendered.widthMm > textAvailW ? textAvailW / rendered.widthMm : 1;
          return {
            id: m.id,
            latex: m.latex,
            displayMode: m.displayMode,
            svgDataUrl: rendered.svgDataUrl,
            widthMm: rendered.widthMm * scale,
            heightMm: rendered.heightMm * scale,
          };
        }
      );

      const mcqLayout =
        q.type === "mcq" ||
        q.type === "multiple-correct" ||
        q.type === "assertion-reason" ||
        ((q.type === "image-based" || q.type === "custom") &&
          q.options &&
          q.options.length > 0)
          ? layoutMcqOptions({
              question: {
                options: q.options ?? [],
                optionLayout:
                  q.type === "mcq" || q.type === "multiple-correct"
                    ? q.optionLayout
                    : undefined,
              },
              section,
              availableWidthMm: col().widthMm - numColW,
              fontStack: fontFallbackStack,
              fontSizePt: baseFontPt,
              lineHeightMm,
              languageId: paperLangId,
              numeralMode,
              bilingual: bilingualEnabled
                ? {
                    enabled: true,
                    secondaryFontPt,
                    secondaryLineHeightMm,
                  }
                : undefined,
            })
          : null;

      const assertionLines =
        q.type === "assertion-reason" && q.assertion.text.trim()
          ? wrapUnicodeText(`Assertion (A): ${q.assertion.text.trim()}`, textAvailW, spec)
          : undefined;
      const secondaryAssertionLines =
        bilingualEnabled &&
        q.type === "assertion-reason" &&
        q.assertion.secondaryText?.trim()
          ? wrapUnicodeText(q.assertion.secondaryText.trim(), textAvailW, secSpec)
          : undefined;
      const reasonLines =
        q.type === "assertion-reason" && q.reason.text.trim()
          ? wrapUnicodeText(`Reason (R): ${q.reason.text.trim()}`, textAvailW, spec)
          : undefined;
      const secondaryReasonLines =
        bilingualEnabled &&
        q.type === "assertion-reason" &&
        q.reason.secondaryText?.trim()
          ? wrapUnicodeText(q.reason.secondaryText.trim(), textAvailW, secSpec)
          : undefined;

      const givenValuesLines =
        q.type === "numerical" &&
        (q.givenValues?.trim() || q.unit?.trim())
          ? wrapUnicodeText(
              [
                q.givenValues?.trim() ? `Given: ${q.givenValues.trim()}` : "",
                q.unit?.trim() ? `Unit: ${q.unit.trim()}` : "",
              ]
                .filter(Boolean)
                .join("  |  "),
              textAvailW,
              spec
            )
          : undefined;
      const secondaryGivenValuesLines =
        bilingualEnabled &&
        q.type === "numerical" &&
        q.secondaryGivenValues?.trim()
          ? wrapUnicodeText(q.secondaryGivenValues.trim(), textAvailW, secSpec)
          : undefined;

      const arrangeItems =
        q.type === "arrange-order"
          ? q.items
              .filter((it) => it.content.text.trim().length > 0)
              .map((it, idx) => ({
                label: `(${formatLocalizedNumber(idx + 1, paperLangId, numeralMode)})`,
                lines: wrapUnicodeText(it.content.text, textAvailW - 10, spec),
                secondaryLines:
                  bilingualEnabled && it.content.secondaryText?.trim()
                    ? wrapUnicodeText(
                        it.content.secondaryText.trim(),
                        textAvailW - 10,
                        secSpec
                      )
                    : undefined,
              }))
          : undefined;

      const subQuestionItems: SubQuestionLayoutItem[] | undefined =
        q.subQuestions && q.subQuestions.length > 0
          ? q.subQuestions.map((sq, sIdx) => {
              const sqLabel =
                sq.label?.trim() ||
                `(${formatMcqOptionLabel({
                  indexZeroBased: sIdx,
                  style: "alpha-lower",
                  languageId: paperLangId,
                  numeralMode,
                })})`;
              const sqMarks = `[${formatLocalizedNumber(sq.marks, paperLangId, numeralMode)}]`;
              const sqPromptLines = wrapUnicodeText(
                sq.prompt.text || " ",
                Math.max(20, textAvailW - 14),
                spec
              );
              const sqSecPromptLines =
                bilingualEnabled && sq.prompt.secondaryText?.trim()
                  ? wrapUnicodeText(
                      sq.prompt.secondaryText.trim(),
                      Math.max(20, textAvailW - 14),
                      secSpec
                    )
                  : undefined;
              const sqMcq =
                sq.subType === "mcq" && sq.options && sq.options.length > 0
                  ? layoutMcqOptions({
                      question: { options: sq.options, optionLayout: "auto" },
                      section,
                      availableWidthMm: Math.max(20, textAvailW - 10),
                      fontStack: fontFallbackStack,
                      fontSizePt: baseFontPt,
                      lineHeightMm,
                      languageId: paperLangId,
                      numeralMode,
                      bilingual: bilingualEnabled
                        ? {
                            enabled: true,
                            secondaryFontPt,
                            secondaryLineHeightMm,
                          }
                        : undefined,
                    })
                  : undefined;
              const sqMath: MathLayoutItem[] = (
                sq.prompt.mathExpressions ?? []
              ).map((m) => {
                const r = renderMathToSvg({
                  latex: m.latex,
                  fontSizePt: baseFontPt,
                  fontFamily: fontFallbackStack,
                  color: document.typography.textColor || "#000000",
                });
                const sc = r.widthMm > textAvailW - 10 ? (textAvailW - 10) / r.widthMm : 1;
                return {
                  id: m.id,
                  latex: m.latex,
                  displayMode: m.displayMode,
                  svgDataUrl: r.svgDataUrl,
                  widthMm: r.widthMm * sc,
                  heightMm: r.heightMm * sc,
                };
              });
              const sqH =
                sqPromptLines.length * lineHeightMm +
                (sqSecPromptLines
                  ? sqSecPromptLines.length * secondaryLineHeightMm +
                    secondarySpacingMm * 0.6
                  : 0) +
                sqMath.reduce((s, m) => s + m.heightMm + 1, 0) +
                (sqMcq ? sqMcq.totalHeightMm + 1 : 0) +
                1.5;
              return {
                id: sq.id,
                label: sqLabel,
                promptLines: sqPromptLines,
                secondaryPromptLines: sqSecPromptLines,
                marksLabel: sqMarks,
                mcqOptions: sqMcq?.items,
                mathItems: sqMath.length > 0 ? sqMath : undefined,
                heightMm: sqH,
              };
            })
          : undefined;

      const tfLabel =
        q.type === "true-false"
          ? q.responseFormat === "answer-box"
            ? "[   ]"
            : q.responseFormat === "blank-space"
            ? "__________"
            : `[ ${paperLabels.trueLabel} / ${paperLabels.falseLabel} ]`
          : undefined;

      const secondaryTfLabel =
        bilingualEnabled &&
        q.type === "true-false" &&
        q.responseFormat === "true-false-labels" &&
        secLangDef
          ? `[ ${
              q.secondaryTrueLabel?.trim() ||
              getPaperLabels(bilingualCfg!.secondaryLanguage).trueLabel
            } / ${
              q.secondaryFalseLabel?.trim() ||
              getPaperLabels(bilingualCfg!.secondaryLanguage).falseLabel
            } ]`
          : undefined;

      const secPromptH = secondaryPromptLines
        ? secondaryPromptLines.length * secondaryLineHeightMm + secondarySpacingMm
        : 0;

      const extrasH =
        secPromptH +
        mathItems.reduce((s, m) => s + m.heightMm + 1.5, 0) +
        (assertionLines ? assertionLines.length * lineHeightMm + 1 : 0) +
        (secondaryAssertionLines
          ? secondaryAssertionLines.length * secondaryLineHeightMm + 0.8
          : 0) +
        (reasonLines ? reasonLines.length * lineHeightMm + 1 : 0) +
        (secondaryReasonLines
          ? secondaryReasonLines.length * secondaryLineHeightMm + 0.8
          : 0) +
        (givenValuesLines ? givenValuesLines.length * lineHeightMm + 1 : 0) +
        (secondaryGivenValuesLines
          ? secondaryGivenValuesLines.length * secondaryLineHeightMm + 0.8
          : 0) +
        (arrangeItems
          ? arrangeItems.reduce(
              (s, it) =>
                s +
                it.lines.length * lineHeightMm +
                (it.secondaryLines
                  ? it.secondaryLines.length * secondaryLineHeightMm + 0.4
                  : 0) +
                0.8,
              0
            )
          : 0) +
        (subQuestionItems
          ? subQuestionItems.reduce((s, sq) => s + sq.heightMm, 0)
          : 0);

      const totalPromptH =
        promptLines.length * lineHeightMm +
        extrasH +
        (mcqLayout ? mcqLayout.totalHeightMm + 1 : 0) +
        (tfLabel ? lineHeightMm + 0.5 : 0);

      // Keep MCQ / short blocks together if they fit in a fresh column
      if (
        totalPromptH <= col().heightMm &&
        remainingHeightInColumn() < totalPromptH &&
        cursorY > col().yMm + 1
      ) {
        advanceToNextColumnOrPage();
      }

      // Split long descriptive questions at line boundaries if larger than remaining space
      let lineCursor = 0;
      let isFirstChunk = true;
      let safetyCounter = 0;

      while (lineCursor < promptLines.length && safetyCounter < 200) {
        safetyCounter += 1;
        const availH = remainingHeightInColumn();
        const maxLinesHere = Math.max(1, Math.floor(availH / lineHeightMm));

        if (availH < lineHeightMm && cursorY > col().yMm + 1) {
          advanceToNextColumnOrPage();
          continue;
        }

        const sliceEnd = Math.min(promptLines.length, lineCursor + maxLinesHere);
        const chunkLines = promptLines.slice(lineCursor, sliceEnd);
        const isLastChunk = sliceEnd === promptLines.length;

        const chunkH =
          chunkLines.length * lineHeightMm +
          (isLastChunk ? extrasH : 0) +
          (isLastChunk && mcqLayout ? mcqLayout.totalHeightMm + 1 : 0) +
          (isLastChunk && tfLabel ? lineHeightMm + 0.5 : 0);

        if (chunkH > col().heightMm) {
          warnings.push({
            code: "OVERSIZED_BLOCK",
            severity: "warning",
            pageNumber: currentPage.pageNumber,
            sectionId: section.id,
            questionId: q.id,
            message: "A question block exceeds single-page height.",
          });
        }

        const qBlock: QuestionBlock = {
          id: `q-${q.id}-${lineCursor}`,
          kind: "question",
          xMm: col().xMm,
          yMm: cursorY,
          widthMm: col().widthMm,
          heightMm: chunkH,
          columnIndex: colIdx,
          sectionId: section.id,
          questionId: q.id,
          numberLabel: isFirstChunk ? qNumLabel : "",
          numberColumnWidthMm: numColW,
          promptLines: chunkLines,
          secondaryPromptLines: isFirstChunk ? secondaryPromptLines : undefined,
          marksLabel: isFirstChunk ? marksLabel : "",
          fontSizePt: baseFontPt,
          lineHeightMm,
          secondaryFontSizePt: bilingualEnabled ? secondaryFontPt : undefined,
          secondaryLineHeightMm: bilingualEnabled
            ? secondaryLineHeightMm
            : undefined,
          secondarySpacingMm: bilingualEnabled ? secondarySpacingMm : undefined,
          secondaryDirection: secLangDef?.direction,
          secondaryLangBcp47: secLangDef?.bcp47,
          bilingualDisplayOrder: bilingualEnabled
            ? bilingualDisplayOrder
            : undefined,
          mcqOptions: isLastChunk ? mcqLayout?.items : undefined,
          trueFalseLabel: isLastChunk ? tfLabel : undefined,
          secondaryTrueFalseLabel: isLastChunk ? secondaryTfLabel : undefined,
          assertionLines: isLastChunk ? assertionLines : undefined,
          secondaryAssertionLines: isLastChunk
            ? secondaryAssertionLines
            : undefined,
          reasonLines: isLastChunk ? reasonLines : undefined,
          secondaryReasonLines: isLastChunk ? secondaryReasonLines : undefined,
          givenValuesLines: isLastChunk ? givenValuesLines : undefined,
          secondaryGivenValuesLines: isLastChunk
            ? secondaryGivenValuesLines
            : undefined,
          arrangeItems: isLastChunk ? arrangeItems : undefined,
          mathItems: isLastChunk && mathItems.length > 0 ? mathItems : undefined,
          subQuestions: isLastChunk ? subQuestionItems : undefined,
        };

        currentPage.blocks.push(qBlock);
        cursorY += chunkH;
        lineCursor = sliceEnd;
        isFirstChunk = false;

        if (!isLastChunk) {
          advanceToNextColumnOrPage();
        }
      }

      // Match the Columns table (splits safely at row boundaries with repeated headers)
      if (q.type === "match-columns") {
        const { leftItems, rightItems } = resolveMatchColumnItems(q);
        const rowCount = Math.max(leftItems.length, rightItems.length);
        const tableColW = (col().widthMm - numColW - 4) / 2;
        const spec = { fontFamily: fontFallbackStack, fontSizePt: baseFontPt };

        const allRows = Array.from({ length: rowCount }).map((_, rIdx) => {
          const left = leftItems[rIdx];
          const right = rightItems[rIdx];
          const lLabel = left
            ? `${formatLocalizedNumber(rIdx + 1, paperLangId, numeralMode)}.`
            : "";
          const rLabel = right
            ? `(${formatMcqOptionLabel({
                indexZeroBased: rIdx,
                style: document.languageConfig.mcqOptionNumberingStyle,
                languageId: paperLangId,
                numeralMode,
              })})`
            : "";
          const leftLines = left
            ? wrapUnicodeText(left.content.text || "—", tableColW - 6, spec)
            : [""];
          const secondaryLeftLines =
            bilingualEnabled && left?.content.secondaryText?.trim()
              ? wrapUnicodeText(
                  left.content.secondaryText.trim(),
                  tableColW - 6,
                  secSpec
                )
              : undefined;
          const rightLines = right
            ? wrapUnicodeText(right.content.text || "—", tableColW - 6, spec)
            : [""];
          const secondaryRightLines =
            bilingualEnabled && right?.content.secondaryText?.trim()
              ? wrapUnicodeText(
                  right.content.secondaryText.trim(),
                  tableColW - 6,
                  secSpec
                )
              : undefined;
          const leftTotalH =
            leftLines.length * lineHeightMm +
            (secondaryLeftLines
              ? secondaryLeftLines.length * secondaryLineHeightMm + 0.4
              : 0);
          const rightTotalH =
            rightLines.length * lineHeightMm +
            (secondaryRightLines
              ? secondaryRightLines.length * secondaryLineHeightMm + 0.4
              : 0);
          const rowHeightMm = Math.max(leftTotalH, rightTotalH) + 1;
          return {
            leftLabel: lLabel,
            leftLines,
            secondaryLeftLines,
            rightLabel: rLabel,
            rightLines,
            secondaryRightLines,
            rowHeightMm,
          };
        });

        let rowCursor = 0;
        let tableSafety = 0;
        while (rowCursor < allRows.length && tableSafety < 100) {
          tableSafety += 1;
          const hdrH = lineHeightMm + 1.5;
          if (
            remainingHeightInColumn() < hdrH + allRows[rowCursor].rowHeightMm &&
            cursorY > col().yMm + 1
          ) {
            advanceToNextColumnOrPage();
          }

          let usedH = hdrH;
          const chunkRows: typeof allRows = [];
          while (rowCursor < allRows.length) {
            const r = allRows[rowCursor];
            if (
              chunkRows.length > 0 &&
              usedH + r.rowHeightMm > remainingHeightInColumn()
            ) {
              break;
            }
            chunkRows.push(r);
            usedH += r.rowHeightMm;
            rowCursor += 1;
          }

          const tblBlock: MatchTableBlock = {
            id: `match-${q.id}-${rowCursor}`,
            kind: "match-table",
            xMm: col().xMm + numColW,
            yMm: cursorY,
            widthMm: col().widthMm - numColW,
            heightMm: usedH,
            columnIndex: colIdx,
            sectionId: section.id,
            questionId: q.id,
            leftHeading: q.leftColumnTitle || paperLabels.columnA,
            rightHeading: q.rightColumnTitle || paperLabels.columnB,
            rows: chunkRows,
            fontSizePt: baseFontPt,
            lineHeightMm,
          };
          currentPage.blocks.push(tblBlock);
          cursorY += usedH;

          if (rowCursor < allRows.length) {
            advanceToNextColumnOrPage();
          }
        }
      }

      // Attachments placed below prompt
      if (q.attachments && q.attachments.length > 0) {
        emitAttachmentBlocks(q.attachments, "below");
      }

      // Optional Answer Writing Space
      if (
        (q.type === "short-answer" ||
          q.type === "long-answer" ||
          q.type === "numerical" ||
          q.type === "image-based" ||
          q.type === "diagram" ||
          q.type === "one-word" ||
          q.type === "custom") &&
        q.answerSpace.enabled
      ) {
        const requestedH =
          q.answerSpace.style === "blank"
            ? Math.max(4, q.answerSpace.heightMm)
            : Math.max(1, q.answerSpace.lineCount ?? 3) * 6.5;

        if (
          requestedH <= col().heightMm &&
          remainingHeightInColumn() < requestedH &&
          cursorY > col().yMm + 1
        ) {
          advanceToNextColumnOrPage();
        }

        const clampedH = Math.min(requestedH, remainingHeightInColumn());
        const ansBlock: AnswerSpaceBlock = {
          id: `ans-${q.id}`,
          kind: "answer-space",
          xMm: col().xMm + numColW,
          yMm: cursorY,
          widthMm: col().widthMm - numColW,
          heightMm: clampedH,
          columnIndex: colIdx,
          style: q.answerSpace.style,
          lineCount:
            q.answerSpace.style === "blank"
              ? 0
              : Math.max(1, Math.floor(clampedH / 6.5)),
          lineSpacingMm: 6.5,
        };
        currentPage.blocks.push(ansBlock);
        cursorY += clampedH;
      }

      // Internal OR Alternative
      if (q.orAlternative && q.orAlternative.prompt.text.trim().length > 0) {
        const alt = q.orAlternative;
        const altPromptLines = wrapUnicodeText(alt.prompt.text, textAvailW, spec);
        const orH = lineHeightMm + 2;
        const altH = altPromptLines.length * lineHeightMm + 1;
        if (
          orH + altH <= col().heightMm &&
          remainingHeightInColumn() < orH + altH &&
          cursorY > col().yMm + 1
        ) {
          advanceToNextColumnOrPage();
        }

        const orBlock: OrSeparatorBlock = {
          id: `or-${q.id}`,
          kind: "or-separator",
          xMm: col().xMm + numColW,
          yMm: cursorY,
          widthMm: col().widthMm - numColW,
          heightMm: orH,
          columnIndex: colIdx,
          label: paperLabels.orLabel || "OR",
          fontSizePt: baseFontPt,
        };
        currentPage.blocks.push(orBlock);
        cursorY += orH;

        const altMarksLabel =
          alt.marksOverride !== null && alt.marksOverride !== undefined
            ? `[${formatLocalizedNumber(alt.marksOverride, paperLangId, numeralMode)}]`
            : marksLabel;
        const altBlock: QuestionBlock = {
          id: `q-${q.id}-or`,
          kind: "question",
          xMm: col().xMm,
          yMm: cursorY,
          widthMm: col().widthMm,
          heightMm: altH,
          columnIndex: colIdx,
          sectionId: section.id,
          questionId: q.id,
          numberLabel: "",
          numberColumnWidthMm: numColW,
          promptLines: altPromptLines,
          marksLabel: altMarksLabel,
          fontSizePt: baseFontPt,
          lineHeightMm,
          isOrAlternative: true,
        };
        currentPage.blocks.push(altBlock);
        cursorY += altH;
      }

      // Question-linked manual objects (custom text boxes & answer lines)
      if (q.manualObjects && q.manualObjects.length > 0) {
        const sortedManual = [...q.manualObjects].sort(
          (a, b) => (a.zIndex ?? 2) - (b.zIndex ?? 2)
        );
        for (const mo of sortedManual) {
          const clampedW = Math.max(12, Math.min(questionAvailW, mo.widthMm));
          const clampedX = Math.max(0, Math.min(questionAvailW - clampedW, mo.xMm));
          const clampedY = Math.max(0, mo.yMm);
          const absY = questionRegionOriginY + clampedY;

          if (mo.kind === "text-box") {
            const moFontPt = mo.fontSizePt ?? baseFontPt;
            const moLineSp = mo.lineSpacing ?? lineSpacing;
            const moLineH = ptToMm(moFontPt) * moLineSp;
            const moFontFamily = mo.fontFamily || fontFallbackStack;
            const moLines = wrapUnicodeText(mo.text || " ", clampedW - 2, {
              fontFamily: moFontFamily,
              fontSizePt: moFontPt,
              fontWeight: mo.bold ? "bold" : "normal",
              fontStyle: mo.italic ? "italic" : "normal",
            });
            const moH = Math.max(mo.heightMm ?? 0, moLines.length * moLineH + 2);
            const tBlock: ManualTextLayoutBlock = {
              id: `mtxt-${q.id}-${mo.id}`,
              kind: "manual-text",
              objectId: mo.id,
              scope: "question",
              sectionId: section.id,
              questionId: q.id,
              xMm: questionRegionOriginX + clampedX,
              yMm: absY,
              widthMm: clampedW,
              heightMm: moH,
              columnIndex: colIdx,
              relativeXMm: clampedX,
              relativeYMm: clampedY,
              regionOriginXMm: questionRegionOriginX,
              regionOriginYMm: questionRegionOriginY,
              text: mo.text,
              lines: moLines,
              fontFamily: moFontFamily,
              fontSizePt: moFontPt,
              lineHeightMm: moLineH,
              bold: mo.bold,
              italic: mo.italic,
              underline: mo.underline,
              color: mo.color || document.typography.textColor || "#000000",
              align: mo.align ?? "left",
              zIndex: mo.zIndex ?? 2,
            };
            currentPage.blocks.push(tBlock);
            manualRegionMaxBottomY = Math.max(manualRegionMaxBottomY, absY + moH + 1);
          } else {
            const moH = Math.max(4, mo.heightMm);
            const aBlock: ManualAnswerLineLayoutBlock = {
              id: `mans-${q.id}-${mo.id}`,
              kind: "manual-answer-line",
              objectId: mo.id,
              scope: "question",
              sectionId: section.id,
              questionId: q.id,
              xMm: questionRegionOriginX + clampedX,
              yMm: absY,
              widthMm: clampedW,
              heightMm: moH,
              columnIndex: colIdx,
              relativeXMm: clampedX,
              relativeYMm: clampedY,
              regionOriginXMm: questionRegionOriginX,
              regionOriginYMm: questionRegionOriginY,
              lineStyle: mo.lineStyle,
              lineCount: Math.max(1, mo.lineCount),
              lineSpacingMm: Math.max(3, mo.lineSpacingMm),
              strokeWidthMm: Math.max(0.15, mo.strokeWidthMm),
              zIndex: mo.zIndex ?? 2,
            };
            currentPage.blocks.push(aBlock);
            manualRegionMaxBottomY = Math.max(manualRegionMaxBottomY, absY + moH + 1);
          }
        }
      }

      if (manualRegionMaxBottomY > cursorY) {
        cursorY = manualRegionMaxBottomY;
      }

      cursorY += questionSpacingMm;
    });

    cursorY += sectionSpacingMm;
  });

  // ── 5. Optional End of Paper Indicator on Final Page ───────────────────────
  if (document.pageLayout.headerFooter.showEndOfPaper) {
    const endH = 7;
    if (remainingHeightInColumn() < endH && cursorY > baseGeometry.columns[colIdx].yMm + 1) {
      advanceToNextColumnOrPage();
    }
    const endBlock: EndOfPaperBlock = {
      id: "end-of-paper",
      kind: "end-of-paper",
      xMm: baseGeometry.contentRectMm.xMm,
      yMm: cursorY,
      widthMm: baseGeometry.contentRectMm.widthMm,
      heightMm: endH,
      columnIndex: 0,
      text:
        document.pageLayout.headerFooter.endOfPaperText?.trim() ||
        `*** ${paperLabels.endOfPaper} ***`,
    };
    currentPage.blocks.push(endBlock);
  }

  // ── 5b. Page-Linked Manual Objects (Custom Text Boxes & Answer Lines) ─────
  if (document.manualPageObjects && document.manualPageObjects.length > 0) {
    const contentRect = baseGeometry.contentRectMm;
    const sortedPageObjs = [...document.manualPageObjects].sort(
      (a, b) => (a.zIndex ?? 5) - (b.zIndex ?? 5)
    );
    for (const po of sortedPageObjs) {
      const targetPageNum = po.pageNumber ?? 1;
      const targetPage = pages[targetPageNum - 1];
      if (!targetPage) {
        warnings.push({
          code: "UNBREAKABLE_CONTENT",
          severity: "warning",
          pageNumber: targetPageNum,
          message: `A page-linked object on Page ${targetPageNum} is outside the current ${pages.length}-page layout. Review or reposition it.`,
        });
        continue;
      }
      const clampedW = Math.max(12, Math.min(contentRect.widthMm, po.widthMm));
      const clampedX = Math.max(0, Math.min(contentRect.widthMm - clampedW, po.xMm));
      const clampedY = Math.max(0, Math.min(contentRect.heightMm - 6, po.yMm));

      if (po.kind === "text-box") {
        const poFontPt = po.fontSizePt ?? baseFontPt;
        const poLineSp = po.lineSpacing ?? lineSpacing;
        const poLineH = ptToMm(poFontPt) * poLineSp;
        const poFontFamily = po.fontFamily || fontFallbackStack;
        const poLines = wrapUnicodeText(po.text || " ", clampedW - 2, {
          fontFamily: poFontFamily,
          fontSizePt: poFontPt,
          fontWeight: po.bold ? "bold" : "normal",
          fontStyle: po.italic ? "italic" : "normal",
        });
        const poH = Math.max(po.heightMm ?? 0, poLines.length * poLineH + 2);
        const tBlock: ManualTextLayoutBlock = {
          id: `ptxt-${po.id}`,
          kind: "manual-text",
          objectId: po.id,
          scope: "page",
          pageNumber: targetPageNum,
          xMm: contentRect.xMm + clampedX,
          yMm: contentRect.yMm + clampedY,
          widthMm: clampedW,
          heightMm: poH,
          columnIndex: 0,
          relativeXMm: clampedX,
          relativeYMm: clampedY,
          regionOriginXMm: contentRect.xMm,
          regionOriginYMm: contentRect.yMm,
          text: po.text,
          lines: poLines,
          fontFamily: poFontFamily,
          fontSizePt: poFontPt,
          lineHeightMm: poLineH,
          bold: po.bold,
          italic: po.italic,
          underline: po.underline,
          color: po.color || document.typography.textColor || "#000000",
          align: po.align ?? "left",
          zIndex: po.zIndex ?? 5,
        };
        targetPage.blocks.push(tBlock);
      } else {
        const poH = Math.max(4, po.heightMm);
        const aBlock: ManualAnswerLineLayoutBlock = {
          id: `pans-${po.id}`,
          kind: "manual-answer-line",
          objectId: po.id,
          scope: "page",
          pageNumber: targetPageNum,
          xMm: contentRect.xMm + clampedX,
          yMm: contentRect.yMm + clampedY,
          widthMm: clampedW,
          heightMm: poH,
          columnIndex: 0,
          relativeXMm: clampedX,
          relativeYMm: clampedY,
          regionOriginXMm: contentRect.xMm,
          regionOriginYMm: contentRect.yMm,
          lineStyle: po.lineStyle,
          lineCount: Math.max(1, po.lineCount),
          lineSpacingMm: Math.max(3, po.lineSpacingMm),
          strokeWidthMm: Math.max(0.15, po.strokeWidthMm),
          zIndex: po.zIndex ?? 5,
        };
        targetPage.blocks.push(aBlock);
      }
    }
  }

  // ── 6. Stamp Total Page Count & Localized Footers ──────────────────────────
  const totalPages = pages.length;
  const totalStr = formatLocalizedNumber(totalPages, paperLangId, numeralMode);

  pages.forEach((p) => {
    p.totalPages = totalPages;
    if (hasFooter) {
      const pageNumStr = formatLocalizedNumber(
        p.pageNumber,
        paperLangId,
        numeralMode
      );
      const pageNumberText = document.pageLayout.pageNumbering.enabled
        ? document.pageLayout.pageNumbering.format === "page-x-of-y"
          ? `${paperLabels.page} ${pageNumStr} / ${totalStr}`
          : `${paperLabels.page} ${pageNumStr}`
        : "";

      p.footer = {
        pageNumberText,
        pageNumberPosition: document.pageLayout.pageNumbering.enabled
          ? document.pageLayout.pageNumbering.position
          : null,
        footerText: document.pageLayout.headerFooter.showFooter
          ? document.pageLayout.headerFooter.footerText.trim()
          : "",
      };
    }
  });

  return {
    documentId: document.id,
    direction: paperLang.direction,
    bcp47: paperLang.bcp47,
    fontFamily: document.typography.fontFamily,
    fontFallbackStack,
    requiredFonts,
    detectedScripts,
    backgroundColor: document.pageLayout.backgroundColor || "#FFFFFF",
    textColor: document.typography.textColor || "#000000",
    showWorksheetBorder: Boolean(document.template.showWorksheetBorder),
    headerStyle,
    bilingualEnabled,
    secondaryBcp47: secLangDef?.bcp47,
    secondaryDirection: secLangDef?.direction,
    bilingualDisplayOrder: bilingualEnabled ? bilingualDisplayOrder : undefined,
    secondaryFontSizePt: bilingualEnabled ? secondaryFontPt : undefined,
    secondaryLineHeightMm: bilingualEnabled ? secondaryLineHeightMm : undefined,
    secondarySpacingMm: bilingualEnabled ? secondarySpacingMm : undefined,
    pages,
    warnings,
  };
}
