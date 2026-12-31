/**
 * Question Paper Maker — Default Document, Section & Question Factories
 *
 * Provides consistent, immutable initializers with stable IDs for all
 * 16 question types, sections, language settings, page layout, typography,
 * and template configurations.
 */

import {
  createDefaultLanguageConfiguration,
  DEFAULT_PAPER_LAYOUT_CONFIG,
  DEFAULT_TEMPLATE_CONFIG,
  DEFAULT_TYPOGRAPHY_CONFIG,
} from "../constants/index.ts";
import { getLocalizedDefaultSectionInstruction } from "../languages/paper-labels.ts";
import {
  QUESTION_PAPER_SCHEMA_VERSION,
  type QuestionPaperDocument,
  type QuestionRecord,
  type QuestionSection,
  type QuestionType,
  type RichContent,
  type StudentInfoField,
} from "../types/document.ts";
import type { LanguageConfiguration, LanguageId } from "../types/language.ts";
import type {
  PageLayoutConfig,
  TemplateConfig,
  TypographyConfig,
} from "../types/page-layout.ts";
import { createStableId } from "../utils/id-generator.ts";

export function createRichContent(text: string = ""): RichContent {
  return { text };
}

export function createDefaultLanguageConfig(
  overrides?: Partial<LanguageConfiguration>
): LanguageConfiguration {
  return {
    ...createDefaultLanguageConfiguration(),
    ...overrides,
  };
}

export function createDefaultPageLayoutConfig(
  overrides?: Partial<PageLayoutConfig>
): PageLayoutConfig {
  return {
    ...DEFAULT_PAPER_LAYOUT_CONFIG,
    customDimensionsMm: { ...DEFAULT_PAPER_LAYOUT_CONFIG.customDimensionsMm },
    marginsMm: { ...DEFAULT_PAPER_LAYOUT_CONFIG.marginsMm },
    pageNumbering: { ...DEFAULT_PAPER_LAYOUT_CONFIG.pageNumbering },
    headerFooter: { ...DEFAULT_PAPER_LAYOUT_CONFIG.headerFooter },
    ...overrides,
  };
}

export function createDefaultTypographyConfig(
  overrides?: Partial<TypographyConfig>
): TypographyConfig {
  return {
    ...DEFAULT_TYPOGRAPHY_CONFIG,
    ...overrides,
  };
}

export function createDefaultTemplateConfig(
  overrides?: Partial<TemplateConfig>
): TemplateConfig {
  return {
    ...DEFAULT_TEMPLATE_CONFIG,
    ...overrides,
  };
}

export function createDefaultStudentInfoFields(): StudentInfoField[] {
  return [
    { id: "student-name", label: "Student Name", enabled: false, widthRatio: "half" },
    { id: "roll-no", label: "Roll Number", enabled: false, widthRatio: "half" },
    { id: "registration-no", label: "Registration Number", enabled: false, widthRatio: "half" },
    { id: "class-name", label: "Class", enabled: false, widthRatio: "half" },
    { id: "section-name", label: "Section", enabled: false, widthRatio: "half" },
    { id: "exam-date", label: "Date", enabled: false, widthRatio: "half" },
    { id: "student-signature", label: "Student Signature", enabled: false, widthRatio: "half" },
    { id: "custom-field", label: "Custom Field", enabled: false, widthRatio: "full", isCustom: true },
  ];
}

export function createQuestionRecord(type: QuestionType): QuestionRecord {
  const id = createStableId("q");
  const base = {
    id,
    prompt: createRichContent(""),
    marksOverride: null,
    orAlternative: null,
    attachments: [],
    answerSpace: {
      enabled: false,
      style: "ruled" as const,
      heightMm: 20,
    },
    subQuestions: [],
    answerKey: null,
  };

  switch (type) {
    case "mcq":
      return {
        ...base,
        type: "mcq",
        optionColumns: 2,
        optionLayout: "auto",
        options: [
          { id: createStableId("opt"), content: createRichContent("") },
          { id: createStableId("opt"), content: createRichContent("") },
          { id: createStableId("opt"), content: createRichContent("") },
          { id: createStableId("opt"), content: createRichContent("") },
        ],
      };

    case "fill-in-blanks":
      return {
        ...base,
        type: "fill-in-blanks",
        blankLength: "medium",
        wordBank: [],
      };

    case "true-false":
      return {
        ...base,
        type: "true-false",
        trueLabel: "True",
        falseLabel: "False",
        responseFormat: "true-false-labels",
      };

    case "match-columns": {
      const l1 = createStableId("ml");
      const l2 = createStableId("ml");
      const r1 = createStableId("mr");
      const r2 = createStableId("mr");
      return {
        ...base,
        type: "match-columns",
        leftColumnTitle: "Column A",
        rightColumnTitle: "Column B",
        pairs: [],
        leftItems: [
          { id: l1, content: createRichContent("") },
          { id: l2, content: createRichContent("") },
        ],
        rightItems: [
          { id: r1, content: createRichContent("") },
          { id: r2, content: createRichContent("") },
        ],
        correctMatches: {},
      };
    }

    case "short-answer":
      return {
        ...base,
        type: "short-answer",
        answerSpace: { enabled: false, style: "ruled", heightMm: 24, lineCount: 3 },
      };

    case "long-answer":
      return {
        ...base,
        type: "long-answer",
        answerSpace: { enabled: false, style: "ruled", heightMm: 60, lineCount: 8 },
      };

    case "multiple-correct":
      return {
        ...base,
        type: "multiple-correct",
        optionColumns: 2,
        options: [
          { id: createStableId("opt"), content: createRichContent("") },
          { id: createStableId("opt"), content: createRichContent("") },
          { id: createStableId("opt"), content: createRichContent("") },
          { id: createStableId("opt"), content: createRichContent("") },
        ],
      };

    case "assertion-reason":
      return {
        ...base,
        type: "assertion-reason",
        assertion: createRichContent(""),
        reason: createRichContent(""),
        options: [
          {
            id: createStableId("opt"),
            content: createRichContent("Both Assertion (A) and Reason (R) are true and R is the correct explanation of A."),
          },
          {
            id: createStableId("opt"),
            content: createRichContent("Both Assertion (A) and Reason (R) are true but R is not the correct explanation of A."),
          },
          {
            id: createStableId("opt"),
            content: createRichContent("Assertion (A) is true but Reason (R) is false."),
          },
          {
            id: createStableId("opt"),
            content: createRichContent("Assertion (A) is false but Reason (R) is true."),
          },
        ],
      };

    case "comprehension":
      return {
        ...base,
        type: "comprehension",
        passage: createRichContent(""),
      };

    case "numerical":
      return {
        ...base,
        type: "numerical",
        showFormulaHint: false,
      };

    case "image-based":
      return {
        ...base,
        type: "image-based",
      };

    case "diagram":
      return {
        ...base,
        type: "diagram",
        includeDrawingBox: true,
        answerSpace: { enabled: true, style: "box", heightMm: 45 },
      };

    case "arrange-order":
      return {
        ...base,
        type: "arrange-order",
        items: [
          { id: createStableId("item"), content: createRichContent("") },
          { id: createStableId("item"), content: createRichContent("") },
          { id: createStableId("item"), content: createRichContent("") },
        ],
      };

    case "one-word":
      return {
        ...base,
        type: "one-word",
        caseSensitive: false,
      };

    case "case-study":
      return {
        ...base,
        type: "case-study",
        caseTitle: "",
        caseText: createRichContent(""),
      };

    case "custom":
      return {
        ...base,
        type: "custom",
        customTypeLabel: "Custom Question",
      };
  }
}

export function getSectionDefaultsForType(questionType: QuestionType): {
  instructions: string;
  defaultMarksPerQuestion: number;
} {
  switch (questionType) {
    case "mcq":
      return { instructions: "Choose the correct answer.", defaultMarksPerQuestion: 1 };
    case "fill-in-blanks":
      return { instructions: "Fill in the blanks.", defaultMarksPerQuestion: 1 };
    case "true-false":
      return { instructions: "Write True or False.", defaultMarksPerQuestion: 1 };
    case "match-columns":
      return { instructions: "Match the following.", defaultMarksPerQuestion: 1 };
    case "short-answer":
      return {
        instructions: "Answer the following questions briefly.",
        defaultMarksPerQuestion: 2,
      };
    case "long-answer":
      return {
        instructions: "Answer the following questions.",
        defaultMarksPerQuestion: 5,
      };
    case "multiple-correct":
      return {
        instructions: "Select all correct answers.",
        defaultMarksPerQuestion: 2,
      };
    case "assertion-reason":
      return {
        instructions: "Read the Assertion (A) and Reason (R) carefully and choose the correct option.",
        defaultMarksPerQuestion: 1,
      };
    case "comprehension":
      return {
        instructions: "Read the passage carefully and answer the questions that follow.",
        defaultMarksPerQuestion: 5,
      };
    case "numerical":
      return {
        instructions: "Solve the following numerical problems showing all necessary steps.",
        defaultMarksPerQuestion: 3,
      };
    case "image-based":
      return {
        instructions: "Observe the given image carefully and answer the questions.",
        defaultMarksPerQuestion: 2,
      };
    case "diagram":
      return {
        instructions: "Study / draw and label the diagram as instructed.",
        defaultMarksPerQuestion: 3,
      };
    case "arrange-order":
      return {
        instructions: "Arrange the following items in the correct order.",
        defaultMarksPerQuestion: 2,
      };
    case "one-word":
      return {
        instructions: "Answer each question in one word or a short phrase.",
        defaultMarksPerQuestion: 1,
      };
    case "case-study":
      return {
        instructions: "Read the case study carefully and answer the questions that follow.",
        defaultMarksPerQuestion: 4,
      };
    case "custom":
      return {
        instructions: "Answer the following questions.",
        defaultMarksPerQuestion: 2,
      };
    default:
      return { instructions: "", defaultMarksPerQuestion: 2 };
  }
}

export function createQuestionSection(
  questionType: QuestionType = "short-answer",
  overrides?: Partial<QuestionSection>,
  paperLanguage: LanguageId = "en"
): QuestionSection {
  const defaults = getSectionDefaultsForType(questionType);
  const localizedInstruction =
    getLocalizedDefaultSectionInstruction(paperLanguage, questionType) ||
    defaults.instructions;
  const hasCustomInstruction = overrides?.instructions !== undefined;

  return {
    id: createStableId("sec"),
    questionType,
    customTitle: "",
    instructions: localizedInstruction,
    defaultMarksPerQuestion: defaults.defaultMarksPerQuestion,
    questionsToAttempt: null,
    questions: [
      createQuestionRecord(questionType),
      createQuestionRecord(questionType),
    ],
    numbering: {
      style: "numeric",
      prefix: "",
      suffix: ".",
      startAt: 1,
    },
    pageBreakBefore: false,
    defaultMcqOptionLayout: "auto",
    usesDefaultInstruction: !hasCustomInstruction,
    ...overrides,
  };
}

export function createBlankQuestionPaper(options?: {
  paperLanguage?: LanguageId;
  interfaceLanguage?: LanguageId;
  deterministicInitialIds?: boolean;
}): QuestionPaperDocument {
  const paperLang = options?.paperLanguage ?? "en";
  const interfaceLang = options?.interfaceLanguage ?? "en";
  const det = Boolean(options?.deterministicInitialIds);

  const initialSection = createQuestionSection("mcq", {
    customTitle: "Section A — Multiple Choice Questions",
    defaultMarksPerQuestion: 1,
  });
  if (det) {
    initialSection.id = "sec-initial-1";
    if (initialSection.questions[0]) {
      initialSection.questions[0].id = "q-initial-1";
    }
  }

  return {
    id: det ? "qpaper-initial-1" : createStableId("qpaper"),
    schemaVersion: QUESTION_PAPER_SCHEMA_VERSION,
    institution: {
      name: "",
      address: "",
      logoAssetId: null,
    },
    exam: {
      examinationName: "",
      examinationPresetId: "",
      academicSession: "",
      educationLevelId: "secondary",
      classOrCourseId: "class-10",
      customEducationLabel: "",
      customClassOrCourseLabel: "",
      streamId: "none",
      customStreamLabel: "",
      schoolSection: "",
      termType: "none",
      yearOrSemesterId: "",
      customYearOrSemesterLabel: "",
      department: "",
      subject: "",
      subjectCode: "",
      examinationDate: "",
      durationMinutes: 180,
      durationDisplay: "3 Hours",
      customDurationLabel: "",
      generalInstructions: [
        "All questions are compulsory unless stated otherwise.",
        "Figures in the margin indicate full marks.",
      ],
      showGeneralInstructions: true,
      manualFullMarks: null,
      passingMarks: null,
    },
    sections: [initialSection],
    languageConfig: createDefaultLanguageConfig({
      interfaceLanguage: interfaceLang,
      paperLanguage: paperLang,
      typingLanguage: paperLang,
    }),
    pageLayout: createDefaultPageLayoutConfig(),
    typography: createDefaultTypographyConfig(),
    template: createDefaultTemplateConfig(),
    studentFields: createDefaultStudentInfoFields(),
    studentFieldsLayout: "multi-row",
    assets: {},
  };
}

export function cloneQuestionWithNewId(question: QuestionRecord): QuestionRecord {
  const cloned = JSON.parse(JSON.stringify(question)) as QuestionRecord;
  cloned.id = createStableId("q");

  if (cloned.subQuestions?.length) {
    cloned.subQuestions = cloned.subQuestions.map((sq) => ({
      ...sq,
      id: createStableId("sq"),
    }));
  }

  if (cloned.attachments?.length) {
    cloned.attachments = cloned.attachments.map((att) => ({
      ...att,
      id: createStableId("att"),
    }));
  }

  if (cloned.manualObjects?.length) {
    cloned.manualObjects = cloned.manualObjects.map((mo) => ({
      ...mo,
      id: createStableId("mo"),
      questionId: cloned.id,
    }));
  }

  if (
    cloned.type === "mcq" ||
    cloned.type === "multiple-correct" ||
    cloned.type === "assertion-reason"
  ) {
    const idMap = new Map<string, string>();
    cloned.options = cloned.options.map((opt) => {
      const nextId = createStableId("opt");
      idMap.set(opt.id, nextId);
      return { ...opt, id: nextId };
    });
    if (cloned.answerKey?.correctOptionIds?.length) {
      cloned.answerKey.correctOptionIds = cloned.answerKey.correctOptionIds.map(
        (oldId) => idMap.get(oldId) ?? oldId
      );
    }
  } else if (cloned.type === "match-columns") {
    const leftIdMap = new Map<string, string>();
    const rightIdMap = new Map<string, string>();
    if (cloned.leftItems) {
      cloned.leftItems = cloned.leftItems.map((item) => {
        const nextId = createStableId("ml");
        leftIdMap.set(item.id, nextId);
        return { ...item, id: nextId };
      });
    }
    if (cloned.rightItems) {
      cloned.rightItems = cloned.rightItems.map((item) => {
        const nextId = createStableId("mr");
        rightIdMap.set(item.id, nextId);
        return { ...item, id: nextId };
      });
    }
    if (cloned.correctMatches) {
      const nextMatches: Record<string, string> = {};
      Object.entries(cloned.correctMatches).forEach(([lId, rId]) => {
        nextMatches[leftIdMap.get(lId) ?? lId] = rightIdMap.get(rId) ?? rId;
      });
      cloned.correctMatches = nextMatches;
    }
    if (cloned.pairs?.length) {
      cloned.pairs = cloned.pairs.map((p) => ({
        ...p,
        id: createStableId("pair"),
      }));
    }
  } else if (cloned.type === "arrange-order") {
    const idMap = new Map<string, string>();
    cloned.items = cloned.items.map((item) => {
      const nextId = createStableId("item");
      idMap.set(item.id, nextId);
      return { ...item, id: nextId };
    });
    if (cloned.answerKey?.correctOrderIds?.length) {
      cloned.answerKey.correctOrderIds = cloned.answerKey.correctOrderIds.map(
        (oldId) => idMap.get(oldId) ?? oldId
      );
    }
  }

  return cloned;
}

export function cloneSectionWithNewIds(section: QuestionSection): QuestionSection {
  return {
    ...JSON.parse(JSON.stringify(section)),
    id: createStableId("sec"),
    questions: section.questions.map((q) => cloneQuestionWithNewId(q)),
  };
}
