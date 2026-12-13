"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  buildPaperFilename,
  calculatePaperMarks,
  cloneQuestionWithNewId,
  cloneSectionWithNewIds,
  composeAnswerKeyDocumentLayout,
  composeDocumentLayout,
  createAssameseSamplePaper,
  createBankItemFromQuestion,
  createBengaliSamplePaper,
  createBlankQuestionPaper,
  createCoachingTestSamplePaper,
  createEnglishSamplePaper,
  createGujaratiSamplePaper,
  createHindiSamplePaper,
  createImmutableExportSnapshot,
  createKannadaSamplePaper,
  createKidsWorksheetSamplePaper,
  createMalayalamSamplePaper,
  createMarathiSamplePaper,
  createMathematicsSamplePaper,
  createNepaliSamplePaper,
  createOdiaSamplePaper,
  createPunjabiSamplePaper,
  createQuestionRecord,
  createQuestionSection,
  createSamplePaperForTemplate,
  createSanskritSamplePaper,
  createTamilSamplePaper,
  createTeluguSamplePaper,
  createUniversitySamplePaper,
  createUrduSamplePaper,
  generateAnswerKeySummary,
  getLanguageDefinition,
  getTemplateDefinition,
  importProjectFromFile,
  isQuestionPopulated,
  mergeQuestionBankItems,
  PRINT_INSTRUCTION_TEXT,
  printFromSnapshot,
  serializeProjectToBlob,
  triggerBlobDownload,
  useQuestionPaperState,
  validateForExport,
  type AnswerKeyLayoutMode,
  type ExportFormat,
  type QuestionBankItemV1,
  type QuestionPaperDocument,
  type QuestionRecord,
  type QuestionSection,
  type QuestionType,
  type SessionAssetReference,
} from "@/lib/question-paper-maker";
import { WorkspaceHeader } from "./WorkspaceHeader";
import { PrivacyNotice } from "./PrivacyNotice";
import { QuestionEditorPanel } from "./QuestionEditorPanel";
import { PaperPreviewPanel } from "./PaperPreviewPanel";
import {
  ExamSettingsPanel,
  type SettingsTabId,
} from "./ExamSettingsPanel";
import {
  MobileWorkspaceTabs,
  type MobileWorkspaceTabId,
} from "./MobileWorkspaceTabs";
import { ConfirmDialog } from "./ConfirmDialog";
import { ExportDialog } from "./ExportDialog";
import { QuestionBankDialog } from "./QuestionBankDialog";
import { ExamSetsDialog } from "./ExamSetsDialog";
import type { SamplePaperChoice } from "./ExportToolbar";
import { TransliterationProvider } from "./transliteration/TransliterationProvider";
import { LanguageInputToolbar } from "./transliteration/LanguageInputToolbar";

type PendingConfirmAction =
  | { type: "new-paper" }
  | { type: "load-sample"; sample: SamplePaperChoice }
  | { type: "delete-section"; sectionId: string }
  | {
      type: "import-project";
      document: QuestionPaperDocument;
      restoredAssets: SessionAssetReference[];
      warnings: string[];
    }
  | null;

function isNativeTextEditingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tagName = target.tagName.toLowerCase();
  if (tagName === "input" || tagName === "textarea" || tagName === "select") {
    return true;
  }
  return target.isContentEditable;
}

export const QuestionPaperWorkspace: React.FC = () => {
  const {
    document: paperDoc,
    canUndo,
    canRedo,
    uiState,
    setUiState,
    setCurrentPageIndex,
    setInterfaceLanguage,
    setTypingLanguage,
    fontReadiness,
    paperMarks,
    documentLayout,
    dispatch,
    getSessionAsset,
    getSessionAssetsMap,
    uploadInstitutionLogo,
    removeInstitutionLogo,
    uploadQuestionAsset,
    markProjectSaved,
    replaceProjectDocument,
  } = useQuestionPaperState();

  const uiDir = getLanguageDefinition(uiState.interfaceLanguage).direction;

  const logoObjectUrl = paperDoc.institution.logoAssetId
    ? getSessionAsset(paperDoc.institution.logoAssetId)?.objectUrl
    : undefined;

  // UI-only states (never recorded in Undo/Redo history)
  const [mobileTab, setMobileTab] = useState<MobileWorkspaceTabId>("questions");
  const [settingsTab, setSettingsTab] = useState<SettingsTabId>("exam");
  const [expandedSectionIds, setExpandedSectionIds] = useState<Set<string>>(
    () => new Set(paperDoc.sections[0]?.id ? [paperDoc.sections[0].id] : [])
  );
  const [expandedQuestionIds, setExpandedQuestionIds] = useState<Set<string>>(
    () =>
      new Set(
        paperDoc.sections[0]?.questions[0]?.id
          ? [paperDoc.sections[0].questions[0].id]
          : []
      )
  );
  const [isFullscreenPreview, setIsFullscreenPreview] = useState(false);
  const [pendingConfirm, setPendingConfirm] =
    useState<PendingConfirmAction>(null);
  const [exportDialogFormat, setExportDialogFormat] =
    useState<ExportFormat | null>(null);
  const [isSavingProject, setIsSavingProject] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [workspaceNotice, setWorkspaceNotice] = useState<{
    kind: "info" | "error";
    message: string;
  } | null>(null);
  const [questionBankOpen, setQuestionBankOpen] = useState(false);
  const [examSetsOpen, setExamSetsOpen] = useState(false);
  const [bankItems, setBankItems] = useState<QuestionBankItemV1[]>([]);
  const [outputMode, setOutputMode] = useState<"paper" | "answer-key">("paper");
  const [answerKeyMode, setAnswerKeyMode] =
    useState<AnswerKeyLayoutMode>("compact");
  const [previewSetDoc, setPreviewSetDoc] =
    useState<QuestionPaperDocument | null>(null);
  const [isUntouchedSample, setIsUntouchedSample] = useState(false);
  const [userOverriddenLayoutKeys, setUserOverriddenLayoutKeys] = useState<
    Set<string>
  >(() => new Set());

  const activePreviewDoc = previewSetDoc ?? paperDoc;
  const activePreviewMarks = useMemo(
    () => (previewSetDoc ? calculatePaperMarks(previewSetDoc) : paperMarks),
    [previewSetDoc, paperMarks]
  );
  const activeAnswerKeySummary = useMemo(
    () => generateAnswerKeySummary(activePreviewDoc),
    [activePreviewDoc]
  );
  const activePreviewLayout = useMemo(() => {
    if (outputMode === "answer-key") {
      return composeAnswerKeyDocumentLayout(activePreviewDoc, {
        mode: answerKeyMode,
        setLabel: activePreviewDoc.template.setLabel,
      });
    }
    if (previewSetDoc) {
      return composeDocumentLayout(previewSetDoc, activePreviewMarks);
    }
    return documentLayout;
  }, [
    outputMode,
    answerKeyMode,
    activePreviewDoc,
    previewSetDoc,
    activePreviewMarks,
    documentLayout,
  ]);

  // Session protection: browser unload warning when unsaved in-memory edits exist
  useEffect(() => {
    if (!uiState.isDirtySinceLastExport) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [uiState.isDirtySinceLastExport]);

  // Global Undo/Redo keyboard shortcuts (respecting native inputs & IME composition)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Never intercept IME composition (important for Bengali/Hindi/Indic typing)
      if (e.isComposing || e.keyCode === 229) return;
      if (isNativeTextEditingTarget(e.target)) return;

      const isMod = e.ctrlKey || e.metaKey;
      if (!isMod || e.altKey) return;

      const key = e.key.toLowerCase();
      if (key === "z" && !e.shiftKey) {
        if (canUndo) {
          e.preventDefault();
          dispatch({ type: "UNDO" });
        }
      } else if ((key === "z" && e.shiftKey) || (key === "y" && e.ctrlKey && !e.metaKey)) {
        if (canRedo) {
          e.preventDefault();
          dispatch({ type: "REDO" });
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [canUndo, canRedo, dispatch]);

  const applyNewBlankPaper = useCallback(() => {
    const freshDoc = createBlankQuestionPaper();
    setIsUntouchedSample(false);
    setUserOverriddenLayoutKeys(new Set());
    dispatch({ type: "CREATE_NEW_PAPER", document: freshDoc });
    setExpandedSectionIds(
      new Set(freshDoc.sections[0]?.id ? [freshDoc.sections[0].id] : [])
    );
  }, [paperDoc.languageConfig.paperLanguage, dispatch]);

  const applyLoadSample = useCallback(
    (sampleChoice: SamplePaperChoice) => {
      const sample =
        sampleChoice === "bn"
          ? createBengaliSamplePaper()
          : sampleChoice === "hi"
          ? createHindiSamplePaper()
          : sampleChoice === "as"
          ? createAssameseSamplePaper()
          : sampleChoice === "or"
          ? createOdiaSamplePaper()
          : sampleChoice === "ur"
          ? createUrduSamplePaper()
          : sampleChoice === "ta"
          ? createTamilSamplePaper()
          : sampleChoice === "te"
          ? createTeluguSamplePaper()
          : sampleChoice === "mr"
          ? createMarathiSamplePaper()
          : sampleChoice === "gu"
          ? createGujaratiSamplePaper()
          : sampleChoice === "kn"
          ? createKannadaSamplePaper()
          : sampleChoice === "ml"
          ? createMalayalamSamplePaper()
          : sampleChoice === "pa"
          ? createPunjabiSamplePaper()
          : sampleChoice === "sa"
          ? createSanskritSamplePaper()
          : sampleChoice === "ne"
          ? createNepaliSamplePaper()
          : sampleChoice === "kids-worksheet"
          ? createKidsWorksheetSamplePaper()
          : sampleChoice === "math"
          ? createMathematicsSamplePaper()
          : sampleChoice === "university"
          ? createUniversitySamplePaper()
          : sampleChoice === "coaching"
          ? createCoachingTestSamplePaper()
          : createEnglishSamplePaper();
      setPreviewSetDoc(null);
      setOutputMode("paper");
      setIsUntouchedSample(true);
      setUserOverriddenLayoutKeys(new Set());
      dispatch({ type: "CREATE_NEW_PAPER", document: sample });
      setExpandedSectionIds(
        new Set(sample.sections[0]?.id ? [sample.sections[0].id] : [])
      );
    },
    [dispatch]
  );

  const handleSelectTemplate = useCallback(
    (patch: Partial<QuestionPaperDocument["template"]>) => {
      if (
        patch.templateId &&
        patch.templateId !== paperDoc.template.templateId
      ) {
        if (isUntouchedSample && !uiState.isDirtySinceLastExport) {
          const nextSample = createSamplePaperForTemplate(patch.templateId);
          setPreviewSetDoc(null);
          setOutputMode("paper");
          setUserOverriddenLayoutKeys(new Set());
          dispatch({ type: "REPLACE_DOCUMENT", document: nextSample });
          setUiState((prev) => ({
            ...prev,
            isDirtySinceLastExport: false,
            currentPageIndex: 0,
          }));
          setExpandedSectionIds(
            new Set(
              nextSample.sections[0]?.id ? [nextSample.sections[0].id] : []
            )
          );
          return;
        }

        const tplDef = getTemplateDefinition(patch.templateId);
        const nextTypography = { ...paperDoc.typography };
        if (
          tplDef.recommendedTypography.fontSizePt !== undefined &&
          !userOverriddenLayoutKeys.has("fontSizePt")
        ) {
          nextTypography.fontSizePt = tplDef.recommendedTypography.fontSizePt;
        }
        if (
          tplDef.recommendedTypography.lineSpacing !== undefined &&
          !userOverriddenLayoutKeys.has("lineSpacing")
        ) {
          nextTypography.lineSpacing = tplDef.recommendedTypography.lineSpacing;
        }
        if (
          tplDef.recommendedTypography.questionSpacingMm !== undefined &&
          !userOverriddenLayoutKeys.has("questionSpacingMm")
        ) {
          nextTypography.questionSpacingMm =
            tplDef.recommendedTypography.questionSpacingMm;
        }
        if (
          tplDef.recommendedTypography.sectionSpacingMm !== undefined &&
          !userOverriddenLayoutKeys.has("sectionSpacingMm")
        ) {
          nextTypography.sectionSpacingMm =
            tplDef.recommendedTypography.sectionSpacingMm;
        }

        const nextPageLayout = {
          ...paperDoc.pageLayout,
          ...(userOverriddenLayoutKeys.has("marginsMm")
            ? {}
            : { marginsMm: tplDef.recommendedMarginsMm }),
        };

        dispatch({
          type: "REPLACE_DOCUMENT",
          document: {
            ...paperDoc,
            template: { ...paperDoc.template, ...patch },
            typography: nextTypography,
            pageLayout: nextPageLayout,
          },
        });
        return;
      }

      dispatch({ type: "UPDATE_TEMPLATE_SETTINGS", patch });
    },
    [
      paperDoc,
      isUntouchedSample,
      uiState.isDirtySinceLastExport,
      userOverriddenLayoutKeys,
      dispatch,
      setUiState,
    ]
  );

  const handleRequestNewPaper = useCallback(() => {
    if (uiState.isDirtySinceLastExport) {
      setPendingConfirm({ type: "new-paper" });
      return;
    }
    applyNewBlankPaper();
  }, [uiState.isDirtySinceLastExport, applyNewBlankPaper]);

  const handleRequestLoadSample = useCallback(
    (sample: SamplePaperChoice) => {
      if (uiState.isDirtySinceLastExport) {
        setPendingConfirm({ type: "load-sample", sample });
        return;
      }
      applyLoadSample(sample);
    },
    [uiState.isDirtySinceLastExport, applyLoadSample]
  );

  const handleConfirmAction = useCallback(() => {
    if (!pendingConfirm) return;
    if (pendingConfirm.type === "new-paper") {
      applyNewBlankPaper();
    } else if (pendingConfirm.type === "load-sample") {
      applyLoadSample(pendingConfirm.sample);
    } else if (pendingConfirm.type === "delete-section") {
      dispatch({ type: "DELETE_SECTION", sectionId: pendingConfirm.sectionId });
      setExpandedSectionIds((prev) => {
        if (!prev.has(pendingConfirm.sectionId)) return prev;
        const next = new Set(prev);
        next.delete(pendingConfirm.sectionId);
        return next;
      });
    } else if (pendingConfirm.type === "import-project") {
      replaceProjectDocument(
        pendingConfirm.document,
        pendingConfirm.restoredAssets
      );
      setExpandedSectionIds(
        new Set(
          pendingConfirm.document.sections[0]?.id
            ? [pendingConfirm.document.sections[0].id]
            : []
        )
      );
      setWorkspaceNotice({
        kind: "info",
        message:
          pendingConfirm.warnings.length > 0
            ? `Project loaded with notices: ${pendingConfirm.warnings.join(" ")}`
            : "Project file loaded into temporary browser memory.",
      });
    }
    setPendingConfirm(null);
  }, [
    pendingConfirm,
    applyNewBlankPaper,
    applyLoadSample,
    dispatch,
    replaceProjectDocument,
  ]);

  const handleSaveProject = useCallback(async () => {
    setIsSavingProject(true);
    try {
      const blob = await serializeProjectToBlob(paperDoc, getSessionAssetsMap());
      const fileName = buildPaperFilename(paperDoc, "qpaper");
      triggerBlobDownload(blob, fileName);
      markProjectSaved();
      setWorkspaceNotice({
        kind: "info",
        message: `Saved ${fileName}. Save Project downloads an editable copy to your device — this website does not automatically save or upload your question paper.`,
      });
    } catch (err) {
      setWorkspaceNotice({
        kind: "error",
        message:
          err instanceof Error ? err.message : "Failed to save project file.",
      });
    } finally {
      setIsSavingProject(false);
    }
  }, [paperDoc, getSessionAssetsMap, markProjectSaved]);

  const handleOpenProjectFile = useCallback(
    async (file: File) => {
      const result = await importProjectFromFile(file);
      if (!result.isValid || !result.document) {
        setWorkspaceNotice({
          kind: "error",
          message: result.errors[0] || "Failed to open project file.",
        });
        return;
      }
      const restoredAssets = result.restoredAssets ?? [];
      if (uiState.isDirtySinceLastExport) {
        setPendingConfirm({
          type: "import-project",
          document: result.document,
          restoredAssets,
          warnings: result.warnings,
        });
        return;
      }
      replaceProjectDocument(result.document, restoredAssets);
      setExpandedSectionIds(
        new Set(
          result.document.sections[0]?.id ? [result.document.sections[0].id] : []
        )
      );
      setWorkspaceNotice({
        kind: "info",
        message:
          result.warnings.length > 0
            ? `Project loaded with notices: ${result.warnings.join(" ")}`
            : "Project file loaded into temporary browser memory.",
      });
    },
    [uiState.isDirtySinceLastExport, replaceProjectDocument]
  );

  const handleAddQuestionsToBank = useCallback(
    (questions: QuestionRecord[]) => {
      const incoming = questions.map((q) =>
        createBankItemFromQuestion(q, paperDoc)
      );
      setBankItems((prev) => mergeQuestionBankItems(prev, incoming));
      setWorkspaceNotice({
        kind: "info",
        message: `Added ${incoming.length} question(s) to temporary Question Bank.`,
      });
    },
    [paperDoc]
  );

  const handleInsertQuestionsFromBank = useCallback(
    (questions: QuestionRecord[]) => {
      if (questions.length === 0) return;
      const nextSections = [...paperDoc.sections];
      for (const q of questions) {
        const compatibleIdx = nextSections.findIndex(
          (s) => s.questionType === q.type
        );
        if (compatibleIdx >= 0) {
          nextSections[compatibleIdx] = {
            ...nextSections[compatibleIdx],
            questions: [...nextSections[compatibleIdx].questions, q],
          };
        } else {
          const newSec = createQuestionSection(
            q.type,
            { questions: [q] },
            paperDoc.languageConfig.paperLanguage
          );
          nextSections.push(newSec);
        }
      }
      dispatch({
        type: "REPLACE_DOCUMENT",
        document: { ...paperDoc, sections: nextSections },
      });
    },
    [paperDoc, dispatch]
  );

  const handleBulkReplaceSectionQuestions = useCallback(
    (sectionId: string, nextQuestions: QuestionRecord[]) => {
      dispatch({
        type: "REPLACE_DOCUMENT",
        document: {
          ...paperDoc,
          sections: paperDoc.sections.map((s) =>
            s.id === sectionId ? { ...s, questions: nextQuestions } : s
          ),
        },
      });
    },
    [paperDoc, dispatch]
  );

  const handlePrint = useCallback(async () => {
    const assetsMap = getSessionAssetsMap();
    const validation = validateForExport(
      activePreviewDoc,
      activePreviewMarks,
      activePreviewLayout,
      new Set(assetsMap.keys())
    );
    if (!validation.canExport) {
      setWorkspaceNotice({
        kind: "error",
        message:
          validation.blockingErrors[0]?.message ||
          "Cannot print: resolve document or layout errors first.",
      });
      return;
    }
    setIsPrinting(true);
    try {
      const snapshot = createImmutableExportSnapshot({
        document: activePreviewDoc,
        paperMarks: activePreviewMarks,
        documentLayout: activePreviewLayout,
        sessionAssets: assetsMap,
        options: {
          format: "pdf",
          dpi: 300,
          jpgQuality: 0.92,
          pageRangeMode: "all",
          customPageRange: "",
          currentPageIndex: uiState.currentPageIndex,
        },
      });
      const res = await printFromSnapshot(snapshot);
      if (!res.ok) {
        setWorkspaceNotice({
          kind: "error",
          message: res.error || "Print could not be started.",
        });
      } else {
        setWorkspaceNotice({
          kind: "info",
          message: PRINT_INSTRUCTION_TEXT,
        });
      }
    } finally {
      setIsPrinting(false);
    }
  }, [
    paperDoc,
    paperMarks,
    documentLayout,
    getSessionAssetsMap,
    uiState.currentPageIndex,
  ]);

  const handleAddSection = useCallback(
    (questionType: QuestionType) => {
      const section = createQuestionSection(
        questionType,
        undefined,
        paperDoc.languageConfig.paperLanguage
      );
      dispatch({ type: "ADD_SECTION", section });
      setExpandedSectionIds((prev) => {
        const next = new Set(prev);
        next.add(section.id);
        return next;
      });
      if (section.questions[0]) {
        setExpandedQuestionIds((prev) => {
          const next = new Set(prev);
          next.add(section.questions[0].id);
          return next;
        });
      }
      requestAnimationFrame(() => {
        document
          .getElementById(`qpm-section-card-${section.id}`)
          ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
    },
    [dispatch]
  );

  const handleToggleQuestionExpand = useCallback((questionId: string) => {
    setExpandedQuestionIds((prev) => {
      const next = new Set(prev);
      if (next.has(questionId)) {
        next.delete(questionId);
      } else {
        next.add(questionId);
      }
      return next;
    });
  }, []);

  const handleToggleSectionExpand = useCallback((sectionId: string) => {
    setExpandedSectionIds((prev) => {
      const next = new Set(prev);
      if (next.has(sectionId)) {
        next.delete(sectionId);
      } else {
        next.add(sectionId);
      }
      return next;
    });
  }, []);

  const handleMoveSection = useCallback(
    (fromIndex: number, toIndex: number) => {
      dispatch({ type: "REORDER_SECTIONS", fromIndex, toIndex });
    },
    [dispatch]
  );

  const handleDuplicateSection = useCallback(
    (sectionId: string) => {
      const original = paperDoc.sections.find((s) => s.id === sectionId);
      if (!original) return;
      const duplicatedSection = cloneSectionWithNewIds(original);
      dispatch({
        type: "DUPLICATE_SECTION",
        sectionId,
        duplicatedSection,
      });
      setExpandedSectionIds((prev) => {
        const next = new Set(prev);
        next.add(duplicatedSection.id);
        return next;
      });
    },
    [paperDoc.sections, dispatch]
  );

  const handleDeleteSection = useCallback(
    (sectionId: string) => {
      const target = paperDoc.sections.find((s) => s.id === sectionId);
      const hasPopulated = target?.questions.some(isQuestionPopulated) ?? false;
      if (hasPopulated) {
        setPendingConfirm({ type: "delete-section", sectionId });
        return;
      }
      dispatch({ type: "DELETE_SECTION", sectionId });
      setExpandedSectionIds((prev) => {
        if (!prev.has(sectionId)) return prev;
        const next = new Set(prev);
        next.delete(sectionId);
        return next;
      });
    },
    [paperDoc.sections, dispatch]
  );

  const handleUpdateSection = useCallback(
    (
      sectionId: string,
      patch: Partial<Omit<QuestionSection, "id" | "questions">>,
      transactionId?: string
    ) => {
      dispatch({
        type: "UPDATE_SECTION",
        sectionId,
        patch,
        history: transactionId ? { transactionId } : undefined,
      });
    },
    [dispatch]
  );

  const handleAddQuestion = useCallback(
    (sectionId: string) => {
      const section = paperDoc.sections.find((s) => s.id === sectionId);
      if (!section) return;
      const question = createQuestionRecord(section.questionType);
      dispatch({ type: "ADD_QUESTION", sectionId, question });
      setExpandedQuestionIds((prev) => {
        const next = new Set(prev);
        next.add(question.id);
        return next;
      });
    },
    [paperDoc.sections, dispatch]
  );

  const handleBulkAddQuestions = useCallback(
    (sectionId: string, lines: string[]) => {
      const section = paperDoc.sections.find((s) => s.id === sectionId);
      if (!section || lines.length === 0) return;
      const questions = lines.map((line) => {
        const q = createQuestionRecord(section.questionType);
        return { ...q, prompt: { ...q.prompt, text: line } };
      });
      dispatch({ type: "BULK_ADD_QUESTIONS", sectionId, questions });
    },
    [paperDoc.sections, dispatch]
  );

  const handleUpdateQuestion = useCallback(
    (
      sectionId: string,
      questionId: string,
      updater: (q: QuestionRecord) => QuestionRecord,
      transactionId?: string
    ) => {
      dispatch({
        type: "UPDATE_QUESTION",
        sectionId,
        questionId,
        updater,
        history: transactionId ? { transactionId } : undefined,
      });
    },
    [dispatch]
  );

  const handleMoveQuestion = useCallback(
    (sectionId: string, fromIndex: number, toIndex: number) => {
      dispatch({
        type: "REORDER_QUESTIONS",
        sectionId,
        fromIndex,
        toIndex,
      });
    },
    [dispatch]
  );

  const handleDuplicateQuestion = useCallback(
    (sectionId: string, questionId: string) => {
      const section = paperDoc.sections.find((s) => s.id === sectionId);
      const original = section?.questions.find((q) => q.id === questionId);
      if (!original) return;
      const duplicatedQuestion = cloneQuestionWithNewId(original);
      dispatch({
        type: "DUPLICATE_QUESTION",
        sectionId,
        questionId,
        duplicatedQuestion,
      });
      setExpandedQuestionIds((prev) => {
        const next = new Set(prev);
        next.add(duplicatedQuestion.id);
        return next;
      });
    },
    [paperDoc.sections, dispatch]
  );

  const handleDeleteQuestion = useCallback(
    (sectionId: string, questionId: string) => {
      dispatch({ type: "DELETE_QUESTION", sectionId, questionId });
      setExpandedQuestionIds((prev) => {
        if (!prev.has(questionId)) return prev;
        const next = new Set(prev);
        next.delete(questionId);
        return next;
      });
    },
    [dispatch]
  );

  return (
    <TransliterationProvider
      typingLanguage={uiState.typingLanguage}
      onChangeTypingLanguage={setTypingLanguage}
    >
      <div
        dir={uiDir}
        className="flex flex-col bg-slate-100/90 dark:bg-surface-950 overflow-x-clip"
      >
        <WorkspaceHeader
          interfaceLanguage={uiState.interfaceLanguage}
          canUndo={canUndo}
          canRedo={canRedo}
          isDirty={uiState.isDirtySinceLastExport}
          onNewPaper={handleRequestNewPaper}
          onSaveProject={handleSaveProject}
          onOpenProjectFile={handleOpenProjectFile}
          isSavingProject={isSavingProject}
          onOpenQuestionBank={() => setQuestionBankOpen(true)}
          onOpenExamSets={() => setExamSetsOpen(true)}
          bankCount={bankItems.length}
          onUndo={() => dispatch({ type: "UNDO" })}
          onRedo={() => dispatch({ type: "REDO" })}
        />

        <main className="flex-1 w-full max-w-[1920px] mx-auto px-2.5 sm:px-4 py-2.5 flex flex-col gap-2.5 min-h-0">
          <PrivacyNotice />
          {workspaceNotice && (
            <div
              role={workspaceNotice.kind === "error" ? "alert" : "status"}
              className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-xs ${
                workspaceNotice.kind === "error"
                  ? "border-red-200 bg-red-50 text-red-800"
                  : "border-indigo-200 bg-indigo-50 text-indigo-800"
              }`}
            >
              <span>{workspaceNotice.message}</span>
              <button
                type="button"
                onClick={() => setWorkspaceNotice(null)}
                className="font-semibold underline hover:no-underline"
              >
                Dismiss
              </button>
            </div>
          )}
          <LanguageInputToolbar />

        <MobileWorkspaceTabs
          activeTab={mobileTab}
          onTabChange={setMobileTab}
          sectionCount={paperDoc.sections.length}
        />

        {/* Desktop 3-panel grid (~29% / 44% / 27%) & Mobile/Tablet single active panel */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(280px,29%)_minmax(0,44%)_minmax(260px,27%)] gap-3 min-h-0 lg:flex-none lg:h-[clamp(520px,calc(100dvh-13.25rem),920px)] lg:max-h-[clamp(520px,calc(100dvh-13.25rem),920px)]">
          {/* Left Panel: Question Editor */}
          <div
            className={
              mobileTab === "questions"
                ? "block min-h-[540px] lg:min-h-0 lg:min-w-0 lg:h-full overflow-hidden"
                : "hidden lg:block lg:min-h-0 lg:min-w-0 lg:h-full overflow-hidden"
            }
          >
            <QuestionEditorPanel
              sections={paperDoc.sections}
              paperMarks={paperMarks}
              expandedSectionIds={expandedSectionIds}
              expandedQuestionIds={expandedQuestionIds}
              assets={paperDoc.assets}
              onUploadAsset={uploadQuestionAsset}
              getAssetObjectUrl={(id) => getSessionAsset(id)?.objectUrl}
              onAddSection={handleAddSection}
              onToggleSectionExpand={handleToggleSectionExpand}
              onToggleQuestionExpand={handleToggleQuestionExpand}
              onMoveSection={handleMoveSection}
              onDuplicateSection={handleDuplicateSection}
              onDeleteSection={handleDeleteSection}
              onUpdateSection={handleUpdateSection}
              onAddQuestion={handleAddQuestion}
              onBulkAddQuestions={handleBulkAddQuestions}
              onUpdateQuestion={handleUpdateQuestion}
              onMoveQuestion={handleMoveQuestion}
              onDuplicateQuestion={handleDuplicateQuestion}
              onDeleteQuestion={handleDeleteQuestion}
              onBulkReplaceSectionQuestions={handleBulkReplaceSectionQuestions}
              onAddQuestionsToBank={handleAddQuestionsToBank}
            />
          </div>

          {/* Centre Panel: Live Paper Preview */}
          <div
            className={
              mobileTab === "preview"
                ? "block min-h-[540px] lg:min-h-0 lg:min-w-0 lg:h-full overflow-hidden"
                : "hidden lg:block lg:min-h-0 lg:min-w-0 lg:h-full overflow-hidden"
            }
          >
            <PaperPreviewPanel
              document={activePreviewDoc}
              documentLayout={activePreviewLayout}
              currentPageIndex={uiState.currentPageIndex}
              interfaceLanguage={uiState.interfaceLanguage}
              zoom={uiState.previewZoom}
              logoObjectUrl={logoObjectUrl}
              getAssetObjectUrl={(id) => getSessionAsset(id)?.objectUrl}
              isFullscreen={isFullscreenPreview}
              outputMode={outputMode}
              answerKeyMode={answerKeyMode}
              answerKeySummary={activeAnswerKeySummary}
              activeSetLabel={previewSetDoc?.template.setLabel ?? null}
              onChangeOutputMode={setOutputMode}
              onChangeAnswerKeyMode={setAnswerKeyMode}
              onExitSetPreview={() => setPreviewSetDoc(null)}
              onPageChange={setCurrentPageIndex}
              onZoomChange={(previewZoom) =>
                setUiState((prev) => ({ ...prev, previewZoom }))
              }
              onToggleFullscreen={() =>
                setIsFullscreenPreview((prev) => !prev)
              }
              onLoadSample={handleRequestLoadSample}
              onOpenExport={(format) => setExportDialogFormat(format)}
              onPrint={handlePrint}
              isPrinting={isPrinting}
            />
          </div>

          {/* Right Panel: Exam Settings */}
          <div
            className={
              mobileTab === "settings"
                ? "block min-h-[540px] lg:min-h-0 lg:min-w-0 lg:h-full overflow-hidden"
                : "hidden lg:block lg:min-h-0 lg:min-w-0 lg:h-full overflow-hidden"
            }
          >
            <ExamSettingsPanel
              document={paperDoc}
              paperMarks={paperMarks}
              activeTab={settingsTab}
              interfaceLanguage={uiState.interfaceLanguage}
              typingLanguage={uiState.typingLanguage}
              fontReadiness={fontReadiness}
              logoObjectUrl={logoObjectUrl}
              onTabChange={setSettingsTab}
              onChangeInterfaceLanguage={setInterfaceLanguage}
              onChangeTypingLanguage={setTypingLanguage}
              onUpdateDocumentLanguage={(patch) =>
                dispatch({ type: "UPDATE_LANGUAGE_SETTINGS", patch })
              }
              onUpdateFontFamily={(fontFamily) =>
                dispatch({
                  type: "UPDATE_TYPOGRAPHY_SETTINGS",
                  patch: { fontFamily },
                })
              }
              onUpdatePageLayout={(patch) => {
                setUserOverriddenLayoutKeys((prev) => {
                  const next = new Set(prev);
                  Object.keys(patch).forEach((k) => next.add(k));
                  return next;
                });
                dispatch({ type: "UPDATE_PAGE_SETTINGS", patch });
              }}
              onUpdateTypography={(patch) => {
                setUserOverriddenLayoutKeys((prev) => {
                  const next = new Set(prev);
                  Object.keys(patch).forEach((k) => next.add(k));
                  return next;
                });
                dispatch({ type: "UPDATE_TYPOGRAPHY_SETTINGS", patch });
              }}
              onUpdateTemplate={handleSelectTemplate}
              onUpdateInstitution={(patch, transactionId) =>
                dispatch({
                  type: "UPDATE_INSTITUTION_INFO",
                  patch,
                  history: transactionId ? { transactionId } : undefined,
                })
              }
              onUpdateExam={(patch, transactionId) =>
                dispatch({
                  type: "UPDATE_EXAM_INFO",
                  patch,
                  history: transactionId ? { transactionId } : undefined,
                })
              }
              onUpdateStudentFields={(
                studentFields,
                studentFieldsLayout,
                transactionId
              ) =>
                dispatch({
                  type: "UPDATE_STUDENT_FIELDS",
                  studentFields,
                  studentFieldsLayout,
                  history: transactionId ? { transactionId } : undefined,
                })
              }
              onUploadLogo={uploadInstitutionLogo}
              onRemoveLogo={removeInstitutionLogo}
            />
          </div>
        </div>
      </main>

      <ConfirmDialog
        open={pendingConfirm !== null}
        title={
          pendingConfirm?.type === "new-paper"
            ? "Start a new blank paper?"
            : pendingConfirm?.type === "delete-section"
            ? "Delete this section?"
            : pendingConfirm?.type === "import-project"
            ? "Open project and replace current paper?"
            : "Replace current paper with sample?"
        }
        description={
          pendingConfirm?.type === "delete-section"
            ? "This section contains questions. You can still restore it using Undo."
            : "Your current examination content is only stored in temporary browser memory and will be discarded if you continue."
        }
        confirmLabel={
          pendingConfirm?.type === "delete-section"
            ? "Delete Section"
            : "Discard & Continue"
        }
        cancelLabel="Cancel"
        onConfirm={handleConfirmAction}
        onCancel={() => setPendingConfirm(null)}
      />

      <ExportDialog
        isOpen={exportDialogFormat !== null}
        initialFormat={exportDialogFormat ?? "pdf"}
        document={activePreviewDoc}
        paperMarks={activePreviewMarks}
        documentLayout={activePreviewLayout}
        currentPageIndex={uiState.currentPageIndex}
        getSessionAssetsMap={getSessionAssetsMap}
        onClose={() => setExportDialogFormat(null)}
        onExportComplete={(fileName) =>
          setWorkspaceNotice({
            kind: "info",
            message: `Exported ${fileName} directly in your browser.`,
          })
        }
      />

      <QuestionBankDialog
        isOpen={questionBankOpen}
        bankItems={bankItems}
        onChangeBankItems={setBankItems}
        activeDocument={paperDoc}
        onInsertQuestionsIntoPaper={handleInsertQuestionsFromBank}
        onClose={() => setQuestionBankOpen(false)}
      />

      <ExamSetsDialog
        isOpen={examSetsOpen}
        document={paperDoc}
        getSessionAssetsMap={getSessionAssetsMap}
        onSaveSetConfig={(config) =>
          dispatch({
            type: "REPLACE_DOCUMENT",
            document: { ...paperDoc, examSetConfig: config },
          })
        }
        onPreviewSet={(setDoc, isAk) => {
          setPreviewSetDoc(setDoc);
          setOutputMode(isAk ? "answer-key" : "paper");
          setCurrentPageIndex(0);
        }}
        onClose={() => setExamSetsOpen(false)}
      />
      </div>
    </TransliterationProvider>
  );
};
