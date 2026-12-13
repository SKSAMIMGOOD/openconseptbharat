/**
 * Question Paper Maker — English & Bengali Sample Document Fixtures
 *
 * Covers the six basic question types:
 * 1. Multiple Choice (mcq)
 * 2. Fill in the Blanks (fill-in-blanks)
 * 3. True/False (true-false)
 * 4. Match the Columns (match-columns)
 * 5. Short Answer (short-answer)
 * 6. Long Answer (long-answer)
 *
 * Intended for future editor, layout, and rendering development.
 */

import type { PaperTemplateId } from "../types/page-layout.ts";
import type { LanguageId } from "../types/language.ts";
import type { QuestionPaperDocument } from "../types/document.ts";
import { QUESTION_PAPER_SCHEMA_VERSION } from "../types/document.ts";
import {
  createBlankQuestionPaper,
  createDefaultLanguageConfig,
  createDefaultPageLayoutConfig,
  createDefaultStudentInfoFields,
  createDefaultTemplateConfig,
  createDefaultTypographyConfig,
  createQuestionSection,
  createRichContent,
} from "./document-factory.ts";

export function createEnglishSamplePaper(): QuestionPaperDocument {
  return {
    id: "sample-en-science-10",
    schemaVersion: QUESTION_PAPER_SCHEMA_VERSION,
    institution: {
      name: "National Model High School",
      address: "14 Academic Avenue, New Delhi - 110001",
      logoAssetId: null,
    },
    exam: {
      examinationName: "Annual Examination 2026",
      academicSession: "2025-26",
      educationLevelId: "secondary",
      classOrCourseId: "class-10",
      customEducationLabel: "",
      customClassOrCourseLabel: "",
      yearOrSemesterId: "",
      customYearOrSemesterLabel: "",
      department: "Science",
      subject: "General Science",
      subjectCode: "SCI-101",
      examinationDate: "2026-03-15",
      durationMinutes: 180,
      durationDisplay: "3 Hours",
      generalInstructions: [
        "All sections are compulsory.",
        "Read each question carefully before answering.",
        "Marks are indicated against each section.",
      ],
      manualFullMarks: null,
    },
    sections: [
      {
        id: "sample-en-sec-mcq",
        questionType: "mcq",
        customTitle: "Section A — Multiple Choice Questions",
        instructions: "Choose the correct option for each question.",
        defaultMarksPerQuestion: 1,
        questionsToAttempt: null,
        numbering: { style: "numeric", prefix: "", suffix: ".", startAt: 1 },
        pageBreakBefore: false,
        questions: [
          {
            id: "sample-en-q1",
            type: "mcq",
            prompt: createRichContent("Which gas is primarily responsible for photosynthesis in green plants?"),
            marksOverride: null,
            orAlternative: null,
            attachments: [],
            answerSpace: { enabled: false, style: "blank", heightMm: 0 },
            subQuestions: [],
            optionColumns: 2,
            options: [
              { id: "opt-1", content: createRichContent("Oxygen") },
              { id: "opt-2", content: createRichContent("Carbon Dioxide") },
              { id: "opt-3", content: createRichContent("Nitrogen") },
              { id: "opt-4", content: createRichContent("Hydrogen") },
            ],
            answerKey: {
              summaryText: "Carbon Dioxide",
              correctOptionIds: ["opt-2"],
            },
          },
        ],
      },
      {
        id: "sample-en-sec-fill",
        questionType: "fill-in-blanks",
        customTitle: "Section B — Fill in the Blanks",
        instructions: "Fill in the blanks with appropriate scientific terms.",
        defaultMarksPerQuestion: 1,
        questionsToAttempt: null,
        numbering: { style: "numeric", prefix: "", suffix: ".", startAt: 1 },
        pageBreakBefore: false,
        questions: [
          {
            id: "sample-en-q2",
            type: "fill-in-blanks",
            prompt: createRichContent("The SI unit of electric current is ________."),
            marksOverride: null,
            orAlternative: null,
            attachments: [],
            answerSpace: { enabled: false, style: "blank", heightMm: 0 },
            subQuestions: [],
            wordBank: ["Ampere", "Volt", "Ohm"],
            answerKey: { summaryText: "Ampere" },
          },
        ],
      },
      {
        id: "sample-en-sec-tf",
        questionType: "true-false",
        customTitle: "Section C — True or False",
        instructions: "State whether the following statement is True or False.",
        defaultMarksPerQuestion: 1,
        questionsToAttempt: null,
        numbering: { style: "numeric", prefix: "", suffix: ".", startAt: 1 },
        pageBreakBefore: false,
        questions: [
          {
            id: "sample-en-q3",
            type: "true-false",
            prompt: createRichContent("Sound waves can travel through a vacuum."),
            marksOverride: null,
            orAlternative: null,
            attachments: [],
            answerSpace: { enabled: false, style: "blank", heightMm: 0 },
            subQuestions: [],
            trueLabel: "True",
            falseLabel: "False",
            answerKey: { summaryText: "False", correctBoolean: false },
          },
        ],
      },
      {
        id: "sample-en-sec-match",
        questionType: "match-columns",
        customTitle: "Section D — Match the Columns",
        instructions: "Match the physical quantities in Column A with their units in Column B.",
        defaultMarksPerQuestion: 2,
        questionsToAttempt: null,
        numbering: { style: "numeric", prefix: "", suffix: ".", startAt: 1 },
        pageBreakBefore: false,
        questions: [
          {
            id: "sample-en-q4",
            type: "match-columns",
            prompt: createRichContent("Match the following:"),
            marksOverride: null,
            orAlternative: null,
            attachments: [],
            answerSpace: { enabled: false, style: "blank", heightMm: 0 },
            subQuestions: [],
            leftColumnTitle: "Column A",
            rightColumnTitle: "Column B",
            pairs: [
              {
                id: "pair-1",
                left: createRichContent("Force"),
                right: createRichContent("Newton"),
              },
              {
                id: "pair-2",
                left: createRichContent("Work"),
                right: createRichContent("Joule"),
              },
            ],
            answerKey: { summaryText: "Force -> Newton, Work -> Joule" },
          },
        ],
      },
      {
        id: "sample-en-sec-short",
        questionType: "short-answer",
        customTitle: "Section E — Short Answer Questions",
        instructions: "Answer in 30–40 words.",
        defaultMarksPerQuestion: 3,
        questionsToAttempt: null,
        numbering: { style: "numeric", prefix: "", suffix: ".", startAt: 1 },
        pageBreakBefore: false,
        questions: [
          {
            id: "sample-en-q5",
            type: "short-answer",
            prompt: createRichContent("Define Ohm's Law and write its mathematical expression."),
            marksOverride: null,
            orAlternative: null,
            attachments: [],
            answerSpace: { enabled: true, style: "ruled", heightMm: 24, lineCount: 3 },
            subQuestions: [],
            expectedWordLimit: 40,
            answerKey: { summaryText: "V = I × R at constant temperature." },
          },
        ],
      },
      {
        id: "sample-en-sec-long",
        questionType: "long-answer",
        customTitle: "Section F — Long Answer Questions",
        instructions: "Answer in detail.",
        defaultMarksPerQuestion: 5,
        questionsToAttempt: null,
        numbering: { style: "numeric", prefix: "", suffix: ".", startAt: 1 },
        pageBreakBefore: false,
        questions: [
          {
            id: "sample-en-q6",
            type: "long-answer",
            prompt: createRichContent("Explain the structure and working of the human heart with neat labeled points."),
            marksOverride: null,
            orAlternative: {
              prompt: createRichContent("Describe the process of nutrition in human beings."),
              attachments: [],
              answerKey: null,
            },
            attachments: [],
            answerSpace: { enabled: true, style: "ruled", heightMm: 60, lineCount: 8 },
            subQuestions: [],
            expectedWordLimit: 150,
            answerKey: null,
          },
        ],
      },
    ],
    languageConfig: createDefaultLanguageConfig({
      interfaceLanguage: "en",
      paperLanguage: "en",
      typingLanguage: "en",
    }),
    pageLayout: createDefaultPageLayoutConfig(),
    typography: createDefaultTypographyConfig(),
    template: createDefaultTemplateConfig(),
    studentFields: createDefaultStudentInfoFields(),
    assets: {},
  };
}

export function createBengaliSamplePaper(): QuestionPaperDocument {
  return {
    id: "sample-bn-sahitya-10",
    schemaVersion: QUESTION_PAPER_SCHEMA_VERSION,
    institution: {
      name: "আদর্শ বাংলা উচ্চ বিদ্যালয়",
      address: "কলকাতা - ৭০০০০১",
      logoAssetId: null,
    },
    exam: {
      examinationName: "বার্ষিক পরীক্ষা ২০২৬",
      academicSession: "২০২৫-২৬",
      educationLevelId: "secondary",
      classOrCourseId: "class-10",
      customEducationLabel: "",
      customClassOrCourseLabel: "",
      yearOrSemesterId: "",
      customYearOrSemesterLabel: "",
      department: "মানবিক",
      subject: "বাংলা সাহিত্য",
      subjectCode: "BEN-101",
      examinationDate: "2026-03-20",
      durationMinutes: 180,
      durationDisplay: "৩ ঘণ্টা",
      generalInstructions: [
        "সকল প্রশ্নের উত্তর দেওয়া আবশ্যক।",
        "প্রশ্নের ডানদিকে পূর্ণমান নির্দেশিত আছে।",
      ],
      manualFullMarks: null,
    },
    sections: [
      {
        id: "sample-bn-sec-mcq",
        questionType: "mcq",
        customTitle: "বিভাগ ক — বহুনির্বাচনী প্রশ্ন",
        instructions: "সঠিক উত্তরটি নির্বাচন করো।",
        defaultMarksPerQuestion: 1,
        questionsToAttempt: null,
        numbering: { style: "localized", prefix: "", suffix: ".", startAt: 1 },
        pageBreakBefore: false,
        questions: [
          {
            id: "sample-bn-q1",
            type: "mcq",
            prompt: createRichContent("‘গীতাঞ্জলি’ কাব্যগ্রন্থের রচয়িতা কে?"),
            marksOverride: null,
            orAlternative: null,
            attachments: [],
            answerSpace: { enabled: false, style: "blank", heightMm: 0 },
            subQuestions: [],
            optionColumns: 2,
            options: [
              { id: "bn-opt-1", content: createRichContent("রবীন্দ্রনাথ ঠাকুর") },
              { id: "bn-opt-2", content: createRichContent("কাজী নজরুল ইসলাম") },
              { id: "bn-opt-3", content: createRichContent("শরৎচন্দ্র চট্টোপাধ্যায়") },
              { id: "bn-opt-4", content: createRichContent("বঙ্কিমচন্দ্র চট্টোপাধ্যায়") },
            ],
            answerKey: {
              summaryText: "রবীন্দ্রনাথ ঠাকুর",
              correctOptionIds: ["bn-opt-1"],
            },
          },
        ],
      },
      {
        id: "sample-bn-sec-fill",
        questionType: "fill-in-blanks",
        customTitle: "বিভাগ খ — শূন্যস্থান পূরণ করো",
        instructions: "উপযুক্ত শব্দ বসিয়ে শূন্যস্থান পূরণ করো।",
        defaultMarksPerQuestion: 1,
        questionsToAttempt: null,
        numbering: { style: "localized", prefix: "", suffix: ".", startAt: 1 },
        pageBreakBefore: false,
        questions: [
          {
            id: "sample-bn-q2",
            type: "fill-in-blanks",
            prompt: createRichContent("বাংলা ভাষায় স্বরবর্ণের সংখ্যা ________ টি।"),
            marksOverride: null,
            orAlternative: null,
            attachments: [],
            answerSpace: { enabled: false, style: "blank", heightMm: 0 },
            subQuestions: [],
            answerKey: { summaryText: "১১" },
          },
        ],
      },
      {
        id: "sample-bn-sec-tf",
        questionType: "true-false",
        customTitle: "বিভাগ গ — সত্য বা মিথ্যা লেখো",
        instructions: "বাক্যটি সত্য না মিথ্যা তা লেখো।",
        defaultMarksPerQuestion: 1,
        questionsToAttempt: null,
        numbering: { style: "localized", prefix: "", suffix: ".", startAt: 1 },
        pageBreakBefore: false,
        questions: [
          {
            id: "sample-bn-q3",
            type: "true-false",
            prompt: createRichContent("‘চর্যাপদ’ বাংলা সাহিত্যের প্রাচীনতম নিদর্শন।"),
            marksOverride: null,
            orAlternative: null,
            attachments: [],
            answerSpace: { enabled: false, style: "blank", heightMm: 0 },
            subQuestions: [],
            trueLabel: "সত্য",
            falseLabel: "মিথ্যা",
            answerKey: { summaryText: "সত্য", correctBoolean: true },
          },
        ],
      },
      {
        id: "sample-bn-sec-match",
        questionType: "match-columns",
        customTitle: "বিভাগ ঘ — স্তম্ভ মেলাও",
        instructions: "‘ক’ স্তম্ভের সঙ্গে ‘খ’ স্তম্ভ মেলাও।",
        defaultMarksPerQuestion: 2,
        questionsToAttempt: null,
        numbering: { style: "localized", prefix: "", suffix: ".", startAt: 1 },
        pageBreakBefore: false,
        questions: [
          {
            id: "sample-bn-q4",
            type: "match-columns",
            prompt: createRichContent("নিচের লেখক ও তাঁদের রচনার মিল দেখাও:"),
            marksOverride: null,
            orAlternative: null,
            attachments: [],
            answerSpace: { enabled: false, style: "blank", heightMm: 0 },
            subQuestions: [],
            leftColumnTitle: "ক স্তম্ভ",
            rightColumnTitle: "খ স্তম্ভ",
            pairs: [
              {
                id: "bn-pair-1",
                left: createRichContent("বিভূতিভূষণ বন্দ্যোপাধ্যায়"),
                right: createRichContent("পথের পাঁচালী"),
              },
              {
                id: "bn-pair-2",
                left: createRichContent("মানিক বন্দ্যোপাধ্যায়"),
                right: createRichContent("পদ্মা নদীর মাঝি"),
              },
            ],
            answerKey: null,
          },
        ],
      },
      {
        id: "sample-bn-sec-short",
        questionType: "short-answer",
        customTitle: "বিভাগ ঙ — সংক্ষিপ্ত উত্তরধর্মী প্রশ্ন",
        instructions: "দুটি বা তিনটি বাক্যে উত্তর দাও।",
        defaultMarksPerQuestion: 3,
        questionsToAttempt: null,
        numbering: { style: "localized", prefix: "", suffix: ".", startAt: 1 },
        pageBreakBefore: false,
        questions: [
          {
            id: "sample-bn-q5",
            type: "short-answer",
            prompt: createRichContent("সন্ধি কাকে বলে? একটি উদাহরণ দাও।"),
            marksOverride: null,
            orAlternative: null,
            attachments: [],
            answerSpace: { enabled: true, style: "ruled", heightMm: 24, lineCount: 3 },
            subQuestions: [],
            answerKey: null,
          },
        ],
      },
      {
        id: "sample-bn-sec-long",
        questionType: "long-answer",
        customTitle: "বিভাগ চ — রচনাধর্মী প্রশ্ন",
        instructions: "বিস্তারিতভাবে উত্তর দাও।",
        defaultMarksPerQuestion: 5,
        questionsToAttempt: null,
        numbering: { style: "localized", prefix: "", suffix: ".", startAt: 1 },
        pageBreakBefore: false,
        questions: [
          {
            id: "sample-bn-q6",
            type: "long-answer",
            prompt: createRichContent("তোমার প্রিয় ঋতু সম্পর্কে একটি প্রবন্ধ রচনা করো।"),
            marksOverride: null,
            orAlternative: {
              prompt: createRichContent("বিজ্ঞান ও আধুনিক জীবন বিষয়ে তোমার মতামত লেখো।"),
              attachments: [],
              answerKey: null,
            },
            attachments: [],
            answerSpace: { enabled: true, style: "ruled", heightMm: 60, lineCount: 8 },
            subQuestions: [],
            answerKey: null,
          },
        ],
      },
    ],
    languageConfig: createDefaultLanguageConfig({
      interfaceLanguage: "en",
      paperLanguage: "bn",
      typingLanguage: "bn",
    }),
    pageLayout: createDefaultPageLayoutConfig(),
    typography: createDefaultTypographyConfig({ fontFamily: "Noto Sans Bengali" }),
    template: createDefaultTemplateConfig(),
    studentFields: createDefaultStudentInfoFields(),
    assets: {},
  };
}

function buildLocalizedSamplePaper(params: {
  id: string;
  lang: LanguageId;
  fontFamily: string;
  institutionName: string;
  institutionAddress: string;
  examName: string;
  session: string;
  subject: string;
  code: string;
  durationDisplay: string;
  instructions: string[];
  mcqPrompt: string;
  mcqOptions: [string, string, string, string];
  fillPrompt: string;
  tfPrompt: string;
  matchPrompt: string;
  matchPairs: Array<[string, string]>;
  shortPrompt: string;
  longPrompt: string;
}): QuestionPaperDocument {
  return {
    id: params.id,
    schemaVersion: QUESTION_PAPER_SCHEMA_VERSION,
    institution: {
      name: params.institutionName,
      address: params.institutionAddress,
      logoAssetId: null,
    },
    exam: {
      examinationName: params.examName,
      academicSession: params.session,
      educationLevelId: "secondary",
      classOrCourseId: "class-10",
      customEducationLabel: "",
      customClassOrCourseLabel: "",
      yearOrSemesterId: "",
      customYearOrSemesterLabel: "",
      department: "",
      subject: params.subject,
      subjectCode: params.code,
      examinationDate: "2026-03-22",
      durationMinutes: 180,
      durationDisplay: params.durationDisplay,
      generalInstructions: params.instructions,
      manualFullMarks: null,
    },
    sections: [
      {
        id: `${params.id}-sec-mcq`,
        questionType: "mcq",
        customTitle: "",
        instructions: "",
        usesDefaultInstruction: true,
        defaultMarksPerQuestion: 1,
        questionsToAttempt: null,
        numbering: { style: "localized", prefix: "", suffix: ".", startAt: 1 },
        pageBreakBefore: false,
        questions: [
          {
            id: `${params.id}-q1`,
            type: "mcq",
            prompt: createRichContent(params.mcqPrompt),
            marksOverride: null,
            orAlternative: null,
            attachments: [],
            answerSpace: { enabled: false, style: "blank", heightMm: 0 },
            subQuestions: [],
            optionColumns: 2,
            options: params.mcqOptions.map((text, idx) => ({
              id: `${params.id}-opt-${idx + 1}`,
              content: createRichContent(text),
            })),
            answerKey: null,
          },
        ],
      },
      {
        id: `${params.id}-sec-fill`,
        questionType: "fill-in-blanks",
        customTitle: "",
        instructions: "",
        usesDefaultInstruction: true,
        defaultMarksPerQuestion: 1,
        questionsToAttempt: null,
        numbering: { style: "localized", prefix: "", suffix: ".", startAt: 1 },
        pageBreakBefore: false,
        questions: [
          {
            id: `${params.id}-q2`,
            type: "fill-in-blanks",
            prompt: createRichContent(params.fillPrompt),
            marksOverride: null,
            orAlternative: null,
            attachments: [],
            answerSpace: { enabled: false, style: "blank", heightMm: 0 },
            subQuestions: [],
            answerKey: null,
          },
        ],
      },
      {
        id: `${params.id}-sec-tf`,
        questionType: "true-false",
        customTitle: "",
        instructions: "",
        usesDefaultInstruction: true,
        defaultMarksPerQuestion: 1,
        questionsToAttempt: null,
        numbering: { style: "localized", prefix: "", suffix: ".", startAt: 1 },
        pageBreakBefore: false,
        questions: [
          {
            id: `${params.id}-q3`,
            type: "true-false",
            prompt: createRichContent(params.tfPrompt),
            marksOverride: null,
            orAlternative: null,
            attachments: [],
            answerSpace: { enabled: false, style: "blank", heightMm: 0 },
            subQuestions: [],
            answerKey: null,
          },
        ],
      },
      {
        id: `${params.id}-sec-match`,
        questionType: "match-columns",
        customTitle: "",
        instructions: "",
        usesDefaultInstruction: true,
        defaultMarksPerQuestion: 1,
        questionsToAttempt: null,
        numbering: { style: "localized", prefix: "", suffix: ".", startAt: 1 },
        pageBreakBefore: false,
        questions: [
          {
            id: `${params.id}-q4`,
            type: "match-columns",
            prompt: createRichContent(params.matchPrompt),
            marksOverride: null,
            orAlternative: null,
            attachments: [],
            answerSpace: { enabled: false, style: "blank", heightMm: 0 },
            subQuestions: [],
            leftColumnTitle: "",
            rightColumnTitle: "",
            pairs: [],
            leftItems: params.matchPairs.map(([l], idx) => ({
              id: `${params.id}-ml-${idx}`,
              content: createRichContent(l),
            })),
            rightItems: params.matchPairs.map(([, r], idx) => ({
              id: `${params.id}-mr-${idx}`,
              content: createRichContent(r),
            })),
            correctMatches: {},
            answerKey: null,
          },
        ],
      },
      {
        id: `${params.id}-sec-short`,
        questionType: "short-answer",
        customTitle: "",
        instructions: "",
        usesDefaultInstruction: true,
        defaultMarksPerQuestion: 2,
        questionsToAttempt: null,
        numbering: { style: "localized", prefix: "", suffix: ".", startAt: 1 },
        pageBreakBefore: false,
        questions: [
          {
            id: `${params.id}-q5`,
            type: "short-answer",
            prompt: createRichContent(params.shortPrompt),
            marksOverride: null,
            orAlternative: null,
            attachments: [],
            answerSpace: { enabled: false, style: "ruled", heightMm: 24, lineCount: 3 },
            subQuestions: [],
            answerKey: null,
          },
        ],
      },
      {
        id: `${params.id}-sec-long`,
        questionType: "long-answer",
        customTitle: "",
        instructions: "",
        usesDefaultInstruction: true,
        defaultMarksPerQuestion: 5,
        questionsToAttempt: null,
        numbering: { style: "localized", prefix: "", suffix: ".", startAt: 1 },
        pageBreakBefore: false,
        questions: [
          {
            id: `${params.id}-q6`,
            type: "long-answer",
            prompt: createRichContent(params.longPrompt),
            marksOverride: null,
            orAlternative: null,
            attachments: [],
            answerSpace: { enabled: false, style: "ruled", heightMm: 60, lineCount: 8 },
            subQuestions: [],
            answerKey: null,
          },
        ],
      },
    ],
    languageConfig: createDefaultLanguageConfig({
      interfaceLanguage: "en",
      paperLanguage: params.lang,
      typingLanguage: params.lang,
      numeralMode: "auto",
    }),
    pageLayout: createDefaultPageLayoutConfig(),
    typography: createDefaultTypographyConfig({ fontFamily: params.fontFamily }),
    template: createDefaultTemplateConfig(),
    studentFields: createDefaultStudentInfoFields(),
    assets: {},
  };
}

export function createHindiSamplePaper(): QuestionPaperDocument {
  return buildLocalizedSamplePaper({
    id: "sample-hi-science-10",
    lang: "hi",
    fontFamily: "Noto Sans Devanagari",
    institutionName: "आदर्श उच्चतर माध्यमिक विद्यालय",
    institutionAddress: "नई दिल्ली - ११०००१",
    examName: "वार्षिक परीक्षा २०२६",
    session: "२०२५-२६",
    subject: "विज्ञान (Science)",
    code: "HIN-SCI-10",
    durationDisplay: "3 Hours",
    instructions: ["सभी प्रश्न अनिवार्य हैं।", "प्रश्नों के अंक दाहिनी ओर दिए गए हैं।"],
    mcqPrompt: "जल (H₂O) का रासायनिक सूत्र क्या है?",
    mcqOptions: ["CO₂", "H₂O", "NaCl", "O₂"],
    fillPrompt: "बल का SI मात्रक [[blank]] है।",
    tfPrompt: "प्रकाश संश्लेषण के लिए सूर्य का प्रकाश आवश्यक है।",
    matchPrompt: "निम्नलिखित का मिलान कीजिए:",
    matchPairs: [["द्रव्यमान", "किलोग्राम"], ["विद्युत धारा", "एम्पियर"]],
    shortPrompt: "न्यूटन के गति के नियम समझाइए।",
    longPrompt: "मानव पाचन तंत्र का स्वच्छ वर्णन कीजिए।",
  });
}

export function createAssameseSamplePaper(): QuestionPaperDocument {
  return buildLocalizedSamplePaper({
    id: "sample-as-science-10",
    lang: "as",
    fontFamily: "Noto Sans Bengali",
    institutionName: "আদৰ্শ অসমীয়া উচ্চ মাধ্যমিক বিদ্যালয়",
    institutionAddress: "গুৱাহাটী - ৭৮১০০১",
    examName: "বাৰ্ষিক পৰীক্ষা ২০২৬",
    session: "২০২৫-২৬",
    subject: "সাধাৰণ বিজ্ঞান",
    code: "ASM-101",
    durationDisplay: "3 Hours",
    instructions: ["সকলো প্ৰশ্নৰ উত্তৰ দিয়া বাধ্যতামূলক।"],
    mcqPrompt: "অসমৰ প্ৰধান নদী কোনখন?",
    mcqOptions: ["গংগা", "ব্ৰহ্মপুত্ৰ", "যমুনা", "গোদাৱৰী"],
    fillPrompt: "পানীৰ ৰাসায়নিক সংকেত [[blank]]।",
    tfPrompt: "উদ্ভিদে সালোকসংশ্লেষণ প্ৰক্ৰিয়াৰে খাদ্য প্ৰস্তুত কৰে।",
    matchPrompt: "তলত দিয়াবোৰ মিলোৱা:",
    matchPairs: [["বল", "নিউটন"], ["কাৰ্য", "জুল"]],
    shortPrompt: "পৰিৱেশ প্ৰদূষণ কাক বোলে? চমুকৈ লিখা।",
    longPrompt: "জল সংৰক্ষণৰ গুৰুত্ব সম্পৰ্কে এটি ৰচনা লিখা।",
  });
}

export function createOdiaSamplePaper(): QuestionPaperDocument {
  return buildLocalizedSamplePaper({
    id: "sample-or-science-10",
    lang: "or",
    fontFamily: "Noto Sans Oriya",
    institutionName: "ଆଦର୍ଶ ଉଚ୍ଚ ବିଦ୍ୟାଳୟ",
    institutionAddress: "ଭୁବନେଶ୍ୱର - ୭୫୧୦୦୧",
    examName: "ବାର୍ଷିକ ପରୀକ୍ଷା ୨୦୨୬",
    session: "୨୦୨୫-୨୬",
    subject: "ସାଧାରଣ ବିଜ୍ଞାନ",
    code: "ODI-101",
    durationDisplay: "3 Hours",
    instructions: ["ସମସ୍ତ ପ୍ରଶ୍ନର ଉତ୍ତର ଦେବା ବାଧ୍ୟତାମୂଳକ।"],
    mcqPrompt: "ଜଳର ରାସାୟନିକ ସଙ୍କେତ କ’ଣ?",
    mcqOptions: ["CO₂", "H₂O", "O₂", "N₂"],
    fillPrompt: "ବଳର SI ଏକକ [[blank]] ଅଟେ।",
    tfPrompt: "ଶବ୍ଦ ଶୂନ୍ୟସ୍ଥାନ ଦେଇ ଗତି କରିପାରେ।",
    matchPrompt: "ନିମ୍ନଲିଖିତଗୁଡ଼ିକୁ ମିଳାନ୍ତୁ:",
    matchPairs: [["ବଳ", "ନିଉଟନ୍"], ["କାର୍ଯ୍ୟ", "ଜୁଲ୍"]],
    shortPrompt: "ଆଲୋକ ସଂଶ୍ଳେଷଣ କାହାକୁ କୁହାଯାଏ?",
    longPrompt: "ପରିବେଶ ସୁରକ୍ଷାର ଗୁରୁତ୍ୱ ବିଷୟରେ ବିସ୍ତୃତ ଭାବେ ଲେଖନ୍ତୁ।",
  });
}

export function createUrduSamplePaper(): QuestionPaperDocument {
  return buildLocalizedSamplePaper({
    id: "sample-ur-science-10",
    lang: "ur",
    fontFamily: "Noto Nastaliq Urdu",
    institutionName: "ماڈل ہائی اسکول",
    institutionAddress: "حیدرآباد - ۵۰۰۰۰۱",
    examName: "سالانہ امتحان ۲۰۲۶",
    session: "۲۰۲۵-۲۶",
    subject: "سائنس (Science)",
    code: "URD-101",
    durationDisplay: "3 Hours",
    instructions: ["تمام سوالات کے جوابات دینا لازمی ہے۔"],
    mcqPrompt: "پانی (H₂O) کا کیمیائی فارمولا کیا ہے؟",
    mcqOptions: ["CO₂", "H₂O", "O₂", "NaCl"],
    fillPrompt: "قوت (Force) کی SI اکائی [[blank]] ہے۔",
    tfPrompt: "روشنی خلا میں سفر کر سکتی ہے۔",
    matchPrompt: "درج ذیل کالم ملائیں:",
    matchPairs: [["قوت", "نیوٹن"], ["کام", "جول"]],
    shortPrompt: "نیوٹن کے حرکت کے قوانین مختصراً بیان کریں۔",
    longPrompt: "ماحولیاتی آلودگی کے اسباب اور تدارک پر تفصیلی نوٹ لکھیں۔",
  });
}

export function createCompactExamSamplePaper(): QuestionPaperDocument {
  const doc = createEnglishSamplePaper();
  doc.id = "sample-compact-exam";
  doc.exam.examinationName = "Unit Assessment (Compact Format)";
  doc.template = {
    templateId: "compact-exam",
    showHeaderBorder: true,
    showMarksBadge: true,
    compactMode: true,
    showWorksheetBorder: false,
  };
  doc.pageLayout = {
    ...doc.pageLayout,
    marginsMm: { topMm: 12, rightMm: 12, bottomMm: 12, leftMm: 12 },
    columns: "double",
    columnGapMm: 12,
  };
  doc.typography = {
    ...doc.typography,
    fontSizePt: 10,
    lineSpacing: 1.25,
    questionSpacingMm: 2.5,
    sectionSpacingMm: 4.5,
  };
  return doc;
}

export function createModernExamSamplePaper(): QuestionPaperDocument {
  const doc = createBlankQuestionPaper({ paperLanguage: "en", interfaceLanguage: "en" });
  doc.id = "sample-modern-exam";
  doc.institution.name = "Horizon Senior Secondary Academy";
  doc.institution.address = "Sector 14, Chandigarh - 160014";
  doc.exam.examinationName = "Half-Yearly Examination 2026";
  doc.exam.educationLevelId = "higher-secondary";
  doc.exam.classOrCourseId = "class-12";
  doc.exam.streamId = "science";
  doc.exam.subject = "Physics";
  doc.exam.subjectCode = "PHY-12";
  doc.exam.examinationDate = "2026-09-18";
  doc.exam.durationMinutes = 180;
  doc.exam.durationDisplay = "3 Hours";
  doc.template = {
    templateId: "modern-exam",
    showHeaderBorder: false,
    showMarksBadge: true,
    compactMode: false,
    showWorksheetBorder: false,
  };
  doc.typography = {
    ...doc.typography,
    fontSizePt: 11,
    lineSpacing: 1.45,
    questionSpacingMm: 4.5,
    sectionSpacingMm: 7.5,
  };
  const s1 = createQuestionSection("assertion-reason", {
    customTitle: "Section A — Assertion & Reason",
    defaultMarksPerQuestion: 1,
  });
  if (s1.questions[0].type === "assertion-reason") {
    s1.questions[0].assertion = createRichContent("Electric field inside a hollow charged conductor is always zero.");
    s1.questions[0].reason = createRichContent("Charges reside only on the outer surface of a conductor in electrostatic equilibrium.");
    s1.questions[0].answerKey = {
      summaryText: s1.questions[0].options[0].content.text,
      correctOptionIds: [s1.questions[0].options[0].id],
    };
  }
  const s2 = createQuestionSection("numerical", {
    customTitle: "Section B — Numerical Problems",
    defaultMarksPerQuestion: 3,
  });
  s2.questions = [
    {
      ...s2.questions[0],
      type: "numerical",
      prompt: {
        text: "Calculate the equivalent resistance of two resistors connected in parallel:",
        mathExpressions: [
          {
            id: "math-mod-1",
            latex: "\\frac{1}{R_{eq}} = \\frac{1}{R_{1}} + \\frac{1}{R_{2}}",
            displayMode: "block",
          },
        ],
      },
      givenValues: "R₁ = 6 Ω, R₂ = 3 Ω",
      unit: "Ω",
      answerKey: { summaryText: "2 Ω" },
    },
  ];
  doc.sections = [s1, s2];
  return doc;
}

export function createKidsWorksheetSamplePaper(): QuestionPaperDocument {
  const doc = createBlankQuestionPaper({ paperLanguage: "en", interfaceLanguage: "en" });
  doc.id = "sample-kids-worksheet";
  doc.institution.name = "Little Stars Primary School";
  doc.institution.address = "Bengaluru - 560001";
  doc.exam.examinationName = "Fun Learning Practice Worksheet";
  doc.exam.educationLevelId = "primary";
  doc.exam.classOrCourseId = "class-1";
  doc.exam.subject = "Mathematics & General Awareness";
  doc.exam.subjectCode = "WS-01";
  doc.exam.durationMinutes = 45;
  doc.exam.durationDisplay = "45 Minutes";
  doc.template = {
    templateId: "kids-worksheet",
    showHeaderBorder: true,
    showMarksBadge: true,
    compactMode: false,
    showWorksheetBorder: true,
  };
  doc.typography = {
    ...doc.typography,
    fontSizePt: 13,
    lineSpacing: 1.55,
    questionSpacingMm: 6,
    sectionSpacingMm: 8,
  };
  doc.studentFields = doc.studentFields.map((f) =>
    f.id === "student-name" || f.id === "roll-no" ? { ...f, enabled: true } : f
  );
  const s1 = createQuestionSection("fill-in-blanks", {
    customTitle: "Section A — Count Shapes & Add",
    defaultMarksPerQuestion: 2,
  });
  s1.questions = [
    {
      ...s1.questions[0],
      prompt: createRichContent("Count the stars and write the total:  ★ ★ ★  +  ★ ★  =  [[blank]]"),
      answerKey: { summaryText: "5" },
    },
    {
      ...s1.questions[1],
      prompt: createRichContent("Count the circles and subtract:  ● ● ● ● ●  −  ● ●  =  [[blank]]"),
      answerKey: { summaryText: "3" },
    },
  ];
  const s2 = createQuestionSection("one-word", {
    customTitle: "Section B — Identify & Write",
    defaultMarksPerQuestion: 2,
  });
  s2.questions = [
    {
      ...s2.questions[0],
      prompt: createRichContent("How many sides does a triangle (△) have?"),
      answerKey: { summaryText: "3" },
      answerSpace: { enabled: true, style: "box", heightMm: 10, lineCount: 1 },
    },
  ];
  doc.sections = [s1, s2];
  return doc;
}

export function createMathematicsSamplePaper(): QuestionPaperDocument {
  const doc = createBlankQuestionPaper({ paperLanguage: "en", interfaceLanguage: "en" });
  doc.id = "sample-math-10";
  doc.institution.name = "National Model High School";
  doc.exam.examinationName = "Midterm Examination 2026";
  doc.exam.subject = "Mathematics";
  doc.exam.subjectCode = "MATH-101";
  doc.exam.durationMinutes = 180;
  doc.exam.durationDisplay = "3 Hours";
  const s1 = createQuestionSection("numerical", {
    customTitle: "Section A — Algebra & Quadratic Equations",
    defaultMarksPerQuestion: 3,
  });
  s1.questions = [
    {
      ...s1.questions[0],
      type: "numerical",
      prompt: {
        text: "Find the roots of the quadratic equation using the formula:",
        mathExpressions: [
          {
            id: "math-quad-1",
            latex: "x = \\frac{-b \\pm \\sqrt{b^{2} - 4ac}}{2a}",
            displayMode: "block",
          },
        ],
      },
      givenValues: "2x² - 5x + 3 = 0",
      unit: "",
      answerKey: { summaryText: "x = 1, 3/2" },
    },
  ];
  doc.sections = [s1];
  return doc;
}

export function createUniversitySamplePaper(): QuestionPaperDocument {
  const doc = createBlankQuestionPaper({ paperLanguage: "en", interfaceLanguage: "en" });
  doc.id = "sample-univ-btech";
  doc.institution.name = "Central University of Technology";
  doc.institution.address = "University Campus, Kolkata - 700091";
  doc.exam.examinationName = "End Semester Examination 2026";
  doc.exam.academicSession = "2025-26";
  doc.exam.educationLevelId = "undergraduate";
  doc.exam.classOrCourseId = "btech";
  doc.exam.department = "Department of Computer Science & Engineering";
  doc.exam.termType = "semester";
  doc.exam.yearOrSemesterId = "sem-4";
  doc.exam.subject = "Data Structures & Algorithms";
  doc.exam.subjectCode = "CS-401";
  doc.exam.examinationDate = "2026-05-20";
  doc.exam.durationMinutes = 180;
  doc.exam.durationDisplay = "3 Hours";
  doc.template = {
    templateId: "university-exam",
    showHeaderBorder: true,
    showMarksBadge: false,
    compactMode: false,
    showWorksheetBorder: false,
  };
  doc.pageLayout = {
    ...doc.pageLayout,
    marginsMm: { topMm: 16, rightMm: 16, bottomMm: 16, leftMm: 16 },
  };
  const s1 = createQuestionSection("long-answer", {
    customTitle: "Section A — Algorithms & Complexity Analysis",
    instructions: "Answer all questions. Figures in the right margin indicate marks.",
    defaultMarksPerQuestion: 10,
  });
  s1.questions = [
    {
      ...s1.questions[0],
      type: "long-answer",
      prompt: {
        text: "Solve the following recurrence relation for Merge Sort and analyze its asymptotic time complexity:",
        mathExpressions: [
          {
            id: "math-univ-1",
            latex: "T(n) = 2T\\left(\\frac{n}{2}\\right) + n",
            displayMode: "block",
          },
        ],
      },
      subQuestions: [
        {
          id: "univ-sq-1",
          label: "(a)",
          subType: "short-answer",
          prompt: createRichContent("Expand the recurrence tree up to depth k."),
          marks: 4,
          answerKey: { summaryText: "Each level sums to cn; depth k = log₂(n)." },
        },
        {
          id: "univ-sq-2",
          label: "(b)",
          subType: "short-answer",
          prompt: createRichContent("Prove that worst-case complexity is O(n log n) and compare with Quick Sort."),
          marks: 6,
          answerKey: { summaryText: "Merge Sort is O(n log n) worst-case; Quick Sort is O(n²) worst-case." },
        },
      ],
      orAlternative: {
        prompt: createRichContent("Explain Dijkstra's shortest path algorithm using a min-priority queue and derive its time complexity O((V + E) log V)."),
        marksOverride: 10,
        attachments: [],
        answerKey: { summaryText: "Greedy relaxation using min-heap." },
      },
      answerKey: null,
    },
  ];
  doc.sections = [s1];
  return doc;
}

export function createCoachingTestSamplePaper(): QuestionPaperDocument {
  const doc = createBlankQuestionPaper({ paperLanguage: "en", interfaceLanguage: "en" });
  doc.id = "sample-coaching-mock";
  doc.institution.name = "Apex Competitive Academy";
  doc.exam.examinationName = "All-India Mock Test — Quantitative Aptitude & Reasoning";
  doc.exam.educationLevelId = "competitive-exam";
  doc.exam.classOrCourseId = "mock-test";
  doc.exam.subject = "Quantitative Aptitude & Reasoning";
  doc.exam.subjectCode = "MOCK-04";
  doc.exam.durationMinutes = 60;
  doc.exam.durationDisplay = "1 Hour";
  doc.template = {
    templateId: "coaching-test",
    showHeaderBorder: true,
    showMarksBadge: false,
    compactMode: true,
    showWorksheetBorder: false,
    setLabel: "Set A",
  };
  doc.pageLayout = {
    ...doc.pageLayout,
    marginsMm: { topMm: 12, rightMm: 12, bottomMm: 12, leftMm: 12 },
    columns: "double",
    columnGapMm: 12,
  };
  doc.typography = {
    ...doc.typography,
    fontSizePt: 10.5,
    lineSpacing: 1.3,
    questionSpacingMm: 3,
    sectionSpacingMm: 5,
  };
  const s1 = createQuestionSection("mcq", {
    customTitle: "Section A — Quantitative Aptitude",
    defaultMarksPerQuestion: 2,
  });
  if (s1.questions[0].type === "mcq" && s1.questions[1].type === "mcq") {
    s1.questions[0].prompt = createRichContent("If a train travels 180 km in 3 hours, what is its average speed in m/s?");
    s1.questions[0].options[0].content.text = "15 m/s";
    s1.questions[0].options[1].content.text = "16.67 m/s";
    s1.questions[0].options[2].content.text = "20 m/s";
    s1.questions[0].options[3].content.text = "60 m/s";
    s1.questions[0].answerKey = { summaryText: "", correctOptionIds: [s1.questions[0].options[1].id] };

    s1.questions[1].prompt = createRichContent("Find the next number in the series: 2, 6, 12, 20, 30, ?");
    s1.questions[1].options[0].content.text = "40";
    s1.questions[1].options[1].content.text = "42";
    s1.questions[1].options[2].content.text = "44";
    s1.questions[1].options[3].content.text = "48";
    s1.questions[1].answerKey = { summaryText: "", correctOptionIds: [s1.questions[1].options[1].id] };
  }
  doc.sections = [s1];
  return doc;
}

export function createTamilSamplePaper(): QuestionPaperDocument {
  return buildLocalizedSamplePaper({
    id: "sample-ta-science-10",
    lang: "ta",
    fontFamily: "Noto Sans Tamil",
    institutionName: "அரசு மேல்நிலைப் பள்ளி",
    institutionAddress: "சென்னை - 600001",
    examName: "ஆண்டுத் தேர்வு 2026",
    session: "2025-26",
    subject: "அறிவியல்",
    code: "TAM-101",
    durationDisplay: "3 மணி",
    instructions: ["அனைத்து வினாக்களுக்கும் விடையளிக்கவும்."],
    mcqPrompt: "தாவரங்களில் ஒளிச்சேர்க்கைக்கு அவசியமான வாயு எது?",
    mcqOptions: ["ஆக்ஸிஜன்", "கார்பன் டை ஆக்சைடு", "நைட்ரஜன்", "ஹைட்ரஜன்"],
    fillPrompt: "மின்னோட்டத்தின் SI அலகு [[blank]] ஆகும்.",
    tfPrompt: "ஒலி அலைகள் வெற்றிடத்தில் பயணிக்கும்.",
    matchPrompt: "பொருத்துக:",
    matchPairs: [["விசை", "நியூட்டன்"], ["வேலை", "ஜூல்"]],
    shortPrompt: "நியூட்டனின் இயக்க விதிகளைச் சுருக்கமாக எழுதுக.",
    longPrompt: "சுற்றுச்சூழல் பாதுகாப்பின் முக்கியத்துவத்தை விளக்குக.",
  });
}

export function createTeluguSamplePaper(): QuestionPaperDocument {
  return buildLocalizedSamplePaper({
    id: "sample-te-science-10",
    lang: "te",
    fontFamily: "Noto Sans Telugu",
    institutionName: "ప్రభుత్వ ఉన్నత పాఠశాల",
    institutionAddress: "హైదరాబాద్ - 500001",
    examName: "వార్షిక పరీక్ష 2026",
    session: "2025-26",
    subject: "విజ్ఞాన శాస్త్రం",
    code: "TEL-101",
    durationDisplay: "3 గంటలు",
    instructions: ["అన్ని ప్రశ్నలకు సమాధానాలు రాయండి."],
    mcqPrompt: "మొక్కలలో కిరణజన్య సంయోగక్రియకు అవసరమైన వాయువు ఏది?",
    mcqOptions: ["ఆక్సిజన్", "కార్బన్ డై ఆక్సైడ్", "నైట్రోజన్", "హైడ్రోజన్"],
    fillPrompt: "విద్యుత్ ప్రవాహం యొక్క SI ప్రమాణం [[blank]].",
    tfPrompt: "ధ్వని తరంగాలు శూన్యంలో ప్రయాణించగలవు.",
    matchPrompt: "జతపరచండి:",
    matchPairs: [["బలం", "న్యూటన్"], ["పని", "జౌల్"]],
    shortPrompt: "న్యూటన్ గమన నియమాలను సంక్షిప్తంగా వివరించండి.",
    longPrompt: "పర్యావరణ పరిరక్షణ ప్రాముఖ్యతను వివరించండి.",
  });
}

export function createMarathiSamplePaper(): QuestionPaperDocument {
  return buildLocalizedSamplePaper({
    id: "sample-mr-science-10",
    lang: "mr",
    fontFamily: "Noto Sans Devanagari",
    institutionName: "आदर्श माध्यमिक विद्यालय",
    institutionAddress: "पुणे - 411001",
    examName: "वार्षिक परीक्षा २०२६",
    session: "२०२५-२६",
    subject: "विज्ञान",
    code: "MAR-101",
    durationDisplay: "३ तास",
    instructions: ["सर्व प्रश्न सोडवणे आवश्यक आहे."],
    mcqPrompt: "वनस्पतींच्या प्रकाशसंश्लेषणासाठी कोणता वायू आवश्यक असतो?",
    mcqOptions: ["ऑक्सिजन", "कार्बन डायऑक्साइड", "नायट्रोजन", "हायड्रोजन"],
    fillPrompt: "विद्युत प्रवाहाचे SI एकक [[blank]] आहे.",
    tfPrompt: "ध्वनी लहरी निर्वात पोकळीतून प्रवास करू शकतात.",
    matchPrompt: "योग्य जोड्या जुळवा:",
    matchPairs: [["बल", "न्यूटन"], ["कार्य", "ज्युल"]],
    shortPrompt: "न्यूटनचे गतीविषयक नियम थोडक्यात लिहा.",
    longPrompt: "पर्यावरण संरक्षणाचे महत्त्व सविस्तर स्पष्ट करा.",
  });
}

export function createGujaratiSamplePaper(): QuestionPaperDocument {
  return buildLocalizedSamplePaper({
    id: "sample-gu-science-10",
    lang: "gu",
    fontFamily: "Noto Sans Gujarati",
    institutionName: "આદર્શ માધ્યમિક શાળા",
    institutionAddress: "અમદાવાદ - ૩૮૦૦૦૧",
    examName: "વાર્ષિક પરીક્ષા ૨૦૨૬",
    session: "૨૦૨૫-૨૬",
    subject: "વિજ્ઞાન",
    code: "GUJ-101",
    durationDisplay: "૩ કલાક",
    instructions: ["બધા પ્રશ્નોના જવાબ આપવા ફરજિયાત છે."],
    mcqPrompt: "વનસ્પતિમાં પ્રકાશસંશ્લેષણ માટે કયો વાયુ જરૂરી છે?",
    mcqOptions: ["ઓક્સિજન", "કાર્બન ડાયોક્સાઇડ", "નાઇટ્રોજન", "હાઇડ્રોજન"],
    fillPrompt: "વિદ્યુત પ્રવાહનો SI એકમ [[blank]] છે.",
    tfPrompt: "ધ્વનિ તરંગો શૂન્યાવકાશમાં પ્રસરી શકે છે.",
    matchPrompt: "જોડકાં જોડો:",
    matchPairs: [["બળ", "ન્યુટન"], ["કાર્ય", "જૂલ"]],
    shortPrompt: "ન્યુટનના ગતિના નિયમો ટૂંકમાં લખો.",
    longPrompt: "પર્યાવરણ સંરક્ષણનું મહત્ત્વ સમજાવો.",
  });
}

export function createKannadaSamplePaper(): QuestionPaperDocument {
  return buildLocalizedSamplePaper({
    id: "sample-kn-science-10",
    lang: "kn",
    fontFamily: "Noto Sans Kannada",
    institutionName: "ಸರ್ಕಾರಿ ಪ್ರೌಢಶಾಲೆ",
    institutionAddress: "ಬೆಂಗಳೂರು - ೫೬೦೦೦೧",
    examName: "ವಾರ್ಷಿಕ ಪರೀಕ್ಷೆ ೨೦೨೬",
    session: "೨೦೨೫-೨೬",
    subject: "ವಿಜ್ಞಾನ",
    code: "KAN-101",
    durationDisplay: "೩ ಗಂಟೆ",
    instructions: ["ಎಲ್ಲಾ ಪ್ರಶ್ನೆಗಳಿಗೆ ಉತ್ತರಿಸಿ."],
    mcqPrompt: "ಸಸ್ಯಗಳಲ್ಲಿ ದ್ಯುತಿಸಂಶ್ಲೇಷಣೆಗೆ ಅಗತ್ಯವಾದ ಅನಿಲ ಯಾವುದು?",
    mcqOptions: ["ಆಮ್ಲಜನಕ", "ಕಾರ್ಬನ್ ಡೈಆಕ್ಸೈಡ್", "ಸಾರಜನಕ", "ಜಲಜನಕ"],
    fillPrompt: "ವಿದ್ಯುತ್ ಪ್ರವಾಹದ SI ಏಕಮಾನ [[blank]] ಆಗಿದೆ.",
    tfPrompt: "ಶಬ್ದ ತರಂಗಗಳು ನಿರ್ವಾತದಲ್ಲಿ ಚಲಿಸಬಲ್ಲವು.",
    matchPrompt: "ಹೊಂದಿಸಿ ಬರೆಯಿರಿ:",
    matchPairs: [["ಬಲ", "ನ್ಯೂಟನ್"], ["ಕೆಲಸ", "ಜೌಲ್"]],
    shortPrompt: "ನ್ಯೂಟನ್‌ನ ಚಲನೆಯ ನಿಯಮಗಳನ್ನು ಸಂಕ್ಷಿಪ್ತವಾಗಿ ವಿವರಿಸಿ.",
    longPrompt: "ಪರಿಸರ ಸಂರಕ್ಷಣೆಯ ಮಹತ್ವವನ್ನು ವಿವರಿಸಿ.",
  });
}

export function createMalayalamSamplePaper(): QuestionPaperDocument {
  return buildLocalizedSamplePaper({
    id: "sample-ml-science-10",
    lang: "ml",
    fontFamily: "Noto Sans Malayalam",
    institutionName: "ഗവൺമെന്റ് ഹൈസ്കൂൾ",
    institutionAddress: "തിരുവനന്തപുരം - 695001",
    examName: "വാർഷിക പരീക്ഷ 2026",
    session: "2025-26",
    subject: "ശാസ്ത്രം",
    code: "MAL-101",
    durationDisplay: "3 മണിക്കൂർ",
    instructions: ["എല്ലാ ചോദ്യങ്ങൾക്കും ഉത്തരം എഴുതുക."],
    mcqPrompt: "സസ്യങ്ങളിൽ പ്രകാശസംശ്ലേഷണത്തിന് ആവശ്യമായ വാതകം ഏത്?",
    mcqOptions: ["ഓക്സിജൻ", "കാർബൺ ഡൈ ഓക്സൈഡ്", "നൈട്രജൻ", "ഹൈഡ്രജൻ"],
    fillPrompt: "വൈദ്യുത പ്രവാഹത്തിന്റെ SI യൂണിറ്റ് [[blank]] ആണ്.",
    tfPrompt: "ശബ്ദതരംഗങ്ങൾക്ക് ശൂന്യതയിലൂടെ സഞ്ചരിക്കാൻ കഴിയും.",
    matchPrompt: "യോജിപ്പിക്കുക:",
    matchPairs: [["ബലം", "ന്യൂട്ടൺ"], ["പ്രവൃത്തി", "ജൂൾ"]],
    shortPrompt: "ന്യൂട്ടന്റെ ചലന നിയമങ്ങൾ ചുരുക്കി വിവരിക്കുക.",
    longPrompt: "പരിസ്ഥിതി സംരക്ഷണത്തിന്റെ പ്രാധാന്യം വിശദീകരിക്കുക.",
  });
}

export function createPunjabiSamplePaper(): QuestionPaperDocument {
  return buildLocalizedSamplePaper({
    id: "sample-pa-science-10",
    lang: "pa",
    fontFamily: "Noto Sans Gurmukhi",
    institutionName: "ਸਰਕਾਰੀ ਸੀਨੀਅਰ ਸੈਕੰਡਰੀ ਸਕੂਲ",
    institutionAddress: "ਚੰਡੀਗੜ੍ਹ - ੧੬੦੦੦੧",
    examName: "ਸਾਲਾਨਾ ਪ੍ਰੀਖਿਆ ੨੦੨੬",
    session: "੨੦੨੫-੨੬",
    subject: "ਵਿਗਿਆਨ",
    code: "PUN-101",
    durationDisplay: "੩ ਘੰਟੇ",
    instructions: ["ਸਾਰੇ ਪ੍ਰਸ਼ਨਾਂ ਦੇ ਉੱਤਰ ਦੇਣੇ ਲਾਜ਼ਮੀ ਹਨ।"],
    mcqPrompt: "ਪੌਦਿਆਂ ਵਿੱਚ ਪ੍ਰਕਾਸ਼ ਸੰਸ਼ਲੇਸ਼ਣ ਲਈ ਕਿਹੜੀ ਗੈਸ ਜ਼ਰੂਰੀ ਹੈ?",
    mcqOptions: ["ਆਕਸੀਜਨ", "ਕਾਰਬਨ ਡਾਈਆਕਸਾਈਡ", "ਨਾਈਟ੍ਰੋਜਨ", "ਹਾਈਡ੍ਰੋਜਨ"],
    fillPrompt: "ਬਿਜਲੀ ਕਰੰਟ ਦੀ SI ਇਕਾਈ [[blank]] ਹੈ।",
    tfPrompt: "ਧੁਨੀ ਤਰੰਗਾਂ ਖਲਾਅ ਵਿੱਚ ਸਫ਼ਰ ਕਰ ਸਕਦੀਆਂ ਹਨ।",
    matchPrompt: "ਕਾਲਮ ਮਿਲਾਓ:",
    matchPairs: [["ਬਲ", "ਨਿਊਟਨ"], ["ਕਾਰਜ", "ਜੂਲ"]],
    shortPrompt: "ਨਿਊਟਨ ਦੇ ਗਤੀ ਦੇ ਨਿਯਮ ਸੰਖੇਪ ਵਿੱਚ ਲਿਖੋ।",
    longPrompt: "ਵਾਤਾਵਰਣ ਦੀ ਸੰਭਾਲ ਦੀ ਮਹੱਤਤਾ ਬਾਰੇ ਵਿਸਥਾਰ ਨਾਲ ਲਿਖੋ।",
  });
}

export function createSanskritSamplePaper(): QuestionPaperDocument {
  return buildLocalizedSamplePaper({
    id: "sample-sa-general-10",
    lang: "sa",
    fontFamily: "Noto Sans Devanagari",
    institutionName: "आदर्शसंस्कृतविद्यालयः",
    institutionAddress: "वाराणसी - २२१००१",
    examName: "वार्षिकपरीक्षा २०२६",
    session: "२०२५-२६",
    subject: "संस्कृतम्",
    code: "SAN-101",
    durationDisplay: "३ होराः",
    instructions: ["सर्वे प्रश्नाः अनिवार्याः सन्ति।"],
    mcqPrompt: "“विद्या ददाति [[blank]]” इति सुभाषितं पूरयत।",
    mcqOptions: ["विनयम्", "धनम्", "बलम्", "सुखम्"],
    fillPrompt: "सत्यमेव [[blank]] नानृतम्।",
    tfPrompt: "सूर्यः पूर्वस्यां दिशि उदेति।",
    matchPrompt: "स्तम्भमेलनं कुरुत:",
    matchPairs: [["जलं", "वारि"], ["अग्निः", "पावकः"]],
    shortPrompt: "सत्सङ्गतेः महत्त्वं संक्षेपेण लिखत।",
    longPrompt: "पर्यावरणसंरक्षणम् इति विषये निबन्धं लिखत।",
  });
}

export function createNepaliSamplePaper(): QuestionPaperDocument {
  return buildLocalizedSamplePaper({
    id: "sample-ne-science-10",
    lang: "ne",
    fontFamily: "Noto Sans Devanagari",
    institutionName: "आदर्श माध्यमिक विद्यालय",
    institutionAddress: "काठमाडौँ",
    examName: "वार्षिक परीक्षा २०२६",
    session: "२०२५-२६",
    subject: "विज्ञान",
    code: "NEP-101",
    durationDisplay: "३ घण्टा",
    instructions: ["सबै प्रश्नहरूको उत्तर दिनुहोस्।"],
    mcqPrompt: "बिरुवामा प्रकाश संश्लेषणका लागि कुन ग्यास आवश्यक पर्छ?",
    mcqOptions: ["अक्सिजन", "कार्बन डाइअक्साइड", "नाइट्रोजन", "हाइड्रोजन"],
    fillPrompt: "विद्युत धाराको SI एकाइ [[blank]] हो।",
    tfPrompt: "ध्वनि तरङ्ग शून्य स्थानमा यात्रा गर्न सक्छ।",
    matchPrompt: "जोडा मिलाउनुहोस्:",
    matchPairs: [["बल", "न्युटन"], ["कार्य", "जुल"]],
    shortPrompt: "न्युटनका गतिको नियमहरू छोटकरीमा लेख्नुहोस्।",
    longPrompt: "वातावरण संरक्षणको महत्त्वबारे विस्तृत व्याख्या गर्नुहोस्।",
  });
}

export function createSamplePaperForTemplate(
  templateId: PaperTemplateId
): QuestionPaperDocument {
  switch (templateId) {
    case "compact-exam":
      return createCompactExamSamplePaper();
    case "university-exam":
      return createUniversitySamplePaper();
    case "kids-worksheet":
      return createKidsWorksheetSamplePaper();
    case "coaching-test":
    case "competitive-omr":
      return createCoachingTestSamplePaper();
    case "modern-exam":
    case "modern-academic":
      return createModernExamSamplePaper();
    case "classic-school":
    default:
      return createEnglishSamplePaper();
  }
}
