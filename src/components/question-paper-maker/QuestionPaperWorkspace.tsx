"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  buildPaperFilename,
  calculatePaperMarks,
  clearDocumentTranslations,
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
  createStableId,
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
  translateEntirePaper,
  translateQuestionInDocument,
  translateSectionInDocument,
  triggerBlobDownload,
  updateRichContentPrimaryText,
  useQuestionPaperState,
  validateForExport,
  type AnswerKeyLayoutMode,
  type ExportFormat,
  type LanguageId,
  type ManualAnswerLineObject,
  type ManualCanvasObject,
  type ManualTextBoxObject,
  type QuestionBankItemV1,
  type QuestionPaperDocument,
  type QuestionRecord,
  type QuestionSection,
  type QuestionType,
  type SessionAssetReference,
  type TranslationProgressInfo,
  type WorkspaceEditingMode,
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
import type { PreviewSelectionTarget } from "./ManualEditingToolbar";
import { TransliterationProvider } from "./transliteration/TransliterationProvider";
import { LanguageInputToolbar } from "./transliteration/LanguageInputToolbar";

type PendingConfirmAction =
  | { type: "new-paper" }
  | { type: "load-sample"; sample: SamplePaperChoice }
  | { type: "delete-section"; sectionId: string }
  | { type: "retranslate-all" }
  | { type: "clear-translations" }
  | { type: "reset-all-manual" }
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
  const [leftWidthPct, setLeftWidthPct] = useState<number>(22);
  const [rightWidthPct, setRightWidthPct] = useState<number>(22);
  const [leftCollapsed, setLeftCollapsed] = useState<boolean>(false);
  const [rightCollapsed, setRightCollapsed] = useState<boolean>(false);
  const [isResizingPanels, setIsResizingPanels] = useState<boolean>(false);
  const workspaceContainerRef = useRef<HTMLDivElement | null>(null);
  const [pendingConfirm, setPendingConfirm] =
    useState<PendingConfirmAction>(null);
  const [exportDialogFormat, setExportDialogFormat] =
    useState<ExportFormat | null>(null);
  const [isSavingProject, setIsSavingProject] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);
  const [translatingQuestionId, setTranslatingQuestionId] = useState<string | null>(null);
  const [translatingSectionId, setTranslatingSectionId] = useState<string | null>(null);
  const [translationProgress, setTranslationProgress] =
    useState<TranslationProgressInfo | null>(null);
  const translationAbortRef = useRef<AbortController | null>(null);
  const [manualInsertScope, setManualInsertScope] = useState<"question" | "page">("question");
  const [selectedPreviewTarget, setSelectedPreviewTarget] =
    useState<PreviewSelectionTarget | null>(null);
  const [editingPreviewTarget, setEditingPreviewTarget] =
    useState<PreviewSelectionTarget | null>(null);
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
  }, [dispatch]);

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
    [dispatch, paperDoc.languageConfig.paperLanguage]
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
    } else if (pendingConfirm.type === "retranslate-all") {
      void executeTranslateEntirePaper("all");
    } else if (pendingConfirm.type === "clear-translations") {
      dispatch({
        type: "APPLY_DOCUMENT_PATCH",
        updater: (doc) => clearDocumentTranslations(doc),
      });
      setWorkspaceNotice({
        kind: "info",
        message: "All secondary-language translations removed.",
      });
    } else if (pendingConfirm.type === "reset-all-manual") {
      dispatch({
        type: "APPLY_DOCUMENT_PATCH",
        updater: (doc) => ({
          ...doc,
          manualPageObjects: [],
          sections: doc.sections.map((sec) => ({
            ...sec,
            questions: sec.questions.map((q) => ({
              ...q,
              manualObjects: [],
              attachments: q.attachments.map((att) => {
                const { manualRegion: _mr, zIndex: _z, ...rest } = att;
                return rest;
              }),
            })),
          })),
        }),
      });
      setSelectedPreviewTarget(null);
      setEditingPreviewTarget(null);
      setWorkspaceNotice({
        kind: "info",
        message: "All manual layout overrides and custom objects cleared.",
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

  const resolveSecondaryLanguage = useCallback((): LanguageId => {
    const primary = paperDoc.languageConfig.paperLanguage;
    const configured = paperDoc.languageConfig.bilingual?.secondaryLanguage;
    if (configured && configured !== primary) return configured;
    return primary === "hi" ? "en" : "hi";
  }, [paperDoc.languageConfig]);

  const handleChangeSecondaryLanguage = useCallback(
    (lang: LanguageId) => {
      if (lang === paperDoc.languageConfig.paperLanguage) return;
      const prev = paperDoc.languageConfig.bilingual;
      dispatch({
        type: "UPDATE_LANGUAGE_SETTINGS",
        patch: {
          bilingual: {
            enabled: prev?.enabled ?? true,
            secondaryLanguage: lang,
            displayOrder: prev?.displayOrder ?? "primary-first",
            secondaryFontScale: prev?.secondaryFontScale ?? 0.95,
            secondarySpacingMm: prev?.secondarySpacingMm ?? 1.0,
          },
        },
      });
    },
    [dispatch, paperDoc.languageConfig]
  );

  const executeTranslateEntirePaper = useCallback(
    async (mode: "all" | "missing-only") => {
      const sourceLanguage = paperDoc.languageConfig.paperLanguage;
      const targetLanguage = resolveSecondaryLanguage();
      translationAbortRef.current?.abort();
      const controller = new AbortController();
      translationAbortRef.current = controller;
      setIsTranslating(true);
      try {
        const { updatedDocument, summary } = await translateEntirePaper({
          document: paperDoc,
          sourceLanguage,
          targetLanguage,
          mode,
          signal: controller.signal,
          onProgress: (info) => setTranslationProgress(info),
        });
        if (summary.translatedCount > 0) {
          dispatch({
            type: "APPLY_DOCUMENT_PATCH",
            updater: () => ({
              ...updatedDocument,
              languageConfig: {
                ...updatedDocument.languageConfig,
                bilingual: {
                  ...updatedDocument.languageConfig.bilingual,
                  enabled: true,
                  secondaryLanguage: targetLanguage,
                },
              },
            }),
          });
        }
        if (summary.status === "unsupported") {
          setWorkspaceNotice({
            kind: "error",
            message:
              summary.unsupportedReason ??
              "Automatic translation is not supported for this browser or language pair. You can still enter secondary-language text manually.",
          });
        } else if (summary.status === "cancelled") {
          setWorkspaceNotice({
            kind: "info",
            message: `Translation cancelled. ${summary.translatedCount} completed fields were preserved.`,
          });
        } else {
          setWorkspaceNotice({
            kind: "info",
            message: `Translated ${summary.translatedCount} field(s)${
              summary.failedCount > 0 ? ` (${summary.failedCount} failed)` : ""
            }. Please review before printing.`,
          });
        }
      } finally {
        setIsTranslating(false);
        translationAbortRef.current = null;
      }
    },
    [dispatch, paperDoc, resolveSecondaryLanguage]
  );

  const handleRequestTranslateEntirePaper = useCallback(
    (mode: "all" | "missing-only") => {
      if (mode === "all") {
        const hasExisting = paperDoc.sections.some((sec) =>
          sec.questions.some(
            (q) =>
              Boolean(q.prompt.secondaryText?.trim()) ||
              q.prompt.translationMeta?.status === "manually-edited"
          )
        );
        if (hasExisting) {
          setPendingConfirm({ type: "retranslate-all" });
          return;
        }
      }
      void executeTranslateEntirePaper(mode);
    },
    [executeTranslateEntirePaper, paperDoc.sections]
  );

  const handleTranslateQuestion = useCallback(
    async (sectionId: string, questionId: string) => {
      const sourceLanguage = paperDoc.languageConfig.paperLanguage;
      const targetLanguage = resolveSecondaryLanguage();
      setTranslatingQuestionId(questionId);
      try {
        const { updatedDocument, summary } = await translateQuestionInDocument({
          document: paperDoc,
          sectionId,
          questionId,
          sourceLanguage,
          targetLanguage,
          mode: "all",
        });
        dispatch({
          type: "APPLY_DOCUMENT_PATCH",
          updater: () => ({
            ...updatedDocument,
            languageConfig: {
              ...updatedDocument.languageConfig,
              bilingual: {
                ...updatedDocument.languageConfig.bilingual,
                enabled: true,
                secondaryLanguage: targetLanguage,
              },
            },
          }),
        });
        if (summary.status === "unsupported") {
          setWorkspaceNotice({
            kind: "error",
            message:
              summary.unsupportedReason ??
              "Automatic translation is not supported in this browser. Expand the Bilingual panel to enter secondary text manually.",
          });
        }
      } finally {
        setTranslatingQuestionId(null);
      }
    },
    [dispatch, paperDoc, resolveSecondaryLanguage]
  );

  const workspaceMode: WorkspaceEditingMode =
    paperDoc.workspaceMode ?? "automatic";

  const manualObjectsById = useMemo(() => {
    const map = new Map<string, ManualCanvasObject>();
    (paperDoc.manualPageObjects ?? []).forEach((mo) => map.set(mo.id, mo));
    paperDoc.sections.forEach((sec) => {
      sec.questions.forEach((q) => {
        (q.manualObjects ?? []).forEach((mo) => map.set(mo.id, mo));
      });
    });
    return map;
  }, [paperDoc.manualPageObjects, paperDoc.sections]);

  const activeQuestionLocation = useMemo(() => {
    if (
      selectedPreviewTarget &&
      "sectionId" in selectedPreviewTarget &&
      selectedPreviewTarget.sectionId &&
      "questionId" in selectedPreviewTarget &&
      selectedPreviewTarget.questionId
    ) {
      return {
        sectionId: selectedPreviewTarget.sectionId,
        questionId: selectedPreviewTarget.questionId,
      };
    }
    for (const sec of paperDoc.sections) {
      for (const q of sec.questions) {
        if (expandedQuestionIds.has(q.id)) {
          return { sectionId: sec.id, questionId: q.id };
        }
      }
    }
    const firstSec = paperDoc.sections[0];
    const firstQ = firstSec?.questions[0];
    if (firstSec && firstQ) {
      return { sectionId: firstSec.id, questionId: firstQ.id };
    }
    return null;
  }, [expandedQuestionIds, paperDoc.sections, selectedPreviewTarget]);

  const handleChangeWorkspaceMode = useCallback(
    (mode: WorkspaceEditingMode) => {
      dispatch({
        type: "APPLY_DOCUMENT_PATCH",
        updater: (doc) => ({ ...doc, workspaceMode: mode }),
      });
      if (mode === "automatic") {
        setSelectedPreviewTarget(null);
        setEditingPreviewTarget(null);
      }
    },
    [dispatch, paperDoc.languageConfig.paperLanguage]
  );

  const handleAddManualObject = useCallback(
    (kind: "text-box" | "answer-line") => {
      const targetQ =
        manualInsertScope === "question" ? activeQuestionLocation : null;
      const scope: "question" | "page" = targetQ ? "question" : "page";
      const pageNum = uiState.currentPageIndex + 1;
      const id = createStableId("mo");

      const newObj: ManualCanvasObject =
        kind === "text-box"
          ? ({
              id,
              kind: "text-box",
              scope,
              questionId: targetQ?.questionId,
              pageNumber: scope === "page" ? pageNum : undefined,
              xMm: 10,
              yMm: 12,
              widthMm: 60,
              heightMm: 10,
              text: "Custom note",
              fontSizePt: paperDoc.typography.fontSizePt || 11,
              align: "left",
              color: paperDoc.typography.textColor || "#000000",
              zIndex: 4,
              studentPaperOnly: true,
            } satisfies ManualTextBoxObject)
          : ({
              id,
              kind: "answer-line",
              scope,
              questionId: targetQ?.questionId,
              pageNumber: scope === "page" ? pageNum : undefined,
              xMm: 10,
              yMm: 14,
              widthMm: 80,
              heightMm: 16,
              lineStyle: "solid",
              lineCount: 2,
              lineSpacingMm: 7,
              strokeWidthMm: 0.3,
              zIndex: 3,
              studentPaperOnly: true,
            } satisfies ManualAnswerLineObject);

      dispatch({
        type: "APPLY_DOCUMENT_PATCH",
        updater: (doc) => {
          if (scope === "question" && targetQ) {
            return {
              ...doc,
              sections: doc.sections.map((sec) =>
                sec.id !== targetQ.sectionId
                  ? sec
                  : {
                      ...sec,
                      questions: sec.questions.map((q) =>
                        q.id !== targetQ.questionId
                          ? q
                          : {
                              ...q,
                              manualObjects: [...(q.manualObjects ?? []), newObj],
                            }
                      ),
                    }
              ),
            };
          }
          return {
            ...doc,
            manualPageObjects: [...(doc.manualPageObjects ?? []), newObj],
          };
        },
      });

      setSelectedPreviewTarget(
        newObj.kind === "text-box"
          ? {
              kind: "manual-text",
              scope,
              sectionId: targetQ?.sectionId,
              questionId: targetQ?.questionId,
              object: newObj,
            }
          : {
              kind: "manual-answer-line",
              scope,
              sectionId: targetQ?.sectionId,
              questionId: targetQ?.questionId,
              object: newObj,
            }
      );
    },
    [
      activeQuestionLocation,
      dispatch,
      manualInsertScope,
      paperDoc.typography.fontSizePt,
      paperDoc.typography.textColor,
      uiState.currentPageIndex,
    ]
  );

  const handleCommitImageTransform = useCallback(
    (
      sectionId: string,
      questionId: string,
      attachmentId: string,
      region: { xMm: number; yMm: number; widthMm: number; heightMm: number },
      zIndex?: number
    ) => {
      dispatch({
        type: "UPDATE_QUESTION",
        sectionId,
        questionId,
        updater: (q) => ({
          ...q,
          attachments: q.attachments.map((att) =>
            att.id === attachmentId
              ? {
                  ...att,
                  manualRegion: region,
                  ...(zIndex !== undefined ? { zIndex } : {}),
                }
              : att
          ),
        }),
      });
      setSelectedPreviewTarget((prev) =>
        prev?.kind === "image" && prev.attachmentId === attachmentId
          ? {
              ...prev,
              ...region,
              ...(zIndex !== undefined ? { zIndex } : {}),
            }
          : prev
      );
    },
    [dispatch, paperDoc.languageConfig.paperLanguage]
  );

  const handleCommitManualObjectTransform = useCallback(
    (
      scope: "question" | "page",
      sectionId: string | undefined,
      questionId: string | undefined,
      objectId: string,
      patch: Partial<ManualTextBoxObject> | Partial<ManualAnswerLineObject>
    ) => {
      dispatch({
        type: "APPLY_DOCUMENT_PATCH",
        updater: (doc) => {
          if (scope === "question" && sectionId && questionId) {
            return {
              ...doc,
              sections: doc.sections.map((sec) =>
                sec.id !== sectionId
                  ? sec
                  : {
                      ...sec,
                      questions: sec.questions.map((q) =>
                        q.id !== questionId
                          ? q
                          : {
                              ...q,
                              manualObjects: (q.manualObjects ?? []).map((mo) =>
                                mo.id === objectId
                                  ? ({ ...mo, ...patch } as ManualCanvasObject)
                                  : mo
                              ),
                            }
                      ),
                    }
              ),
            };
          }
          return {
            ...doc,
            manualPageObjects: (doc.manualPageObjects ?? []).map((mo) =>
              mo.id === objectId
                ? ({ ...mo, ...patch } as ManualCanvasObject)
                : mo
            ),
          };
        },
      });
      setSelectedPreviewTarget((prev) => {
        if (
          prev &&
          (prev.kind === "manual-text" || prev.kind === "manual-answer-line") &&
          prev.object.id === objectId
        ) {
          return {
            ...prev,
            object: { ...prev.object, ...patch } as typeof prev.object,
          } as PreviewSelectionTarget;
        }
        return prev;
      });
    },
    [dispatch, paperDoc.languageConfig.paperLanguage]
  );

  const handleCommitDirectTextEdit = useCallback(
    (target: PreviewSelectionTarget, newText: string) => {
      setEditingPreviewTarget(null);
      if (target.kind === "manual-text") {
        handleCommitManualObjectTransform(
          target.scope,
          target.sectionId,
          target.questionId,
          target.object.id,
          { text: newText }
        );
        return;
      }
      if (target.kind !== "editable-text") return;
      if (target.fieldKind === "section-title") {
        dispatch({
          type: "UPDATE_SECTION",
          sectionId: target.sectionId,
          patch: { customTitle: newText },
        });
      } else if (
        target.fieldKind === "question-prompt" &&
        target.questionId
      ) {
        dispatch({
          type: "UPDATE_QUESTION",
          sectionId: target.sectionId,
          questionId: target.questionId,
          updater: (q) => ({
            ...q,
            prompt: updateRichContentPrimaryText(q.prompt, newText),
          }),
        });
      }
    },
    [dispatch, handleCommitManualObjectTransform]
  );

  const handleDuplicateSelectedManualObject = useCallback(() => {
    if (
      !selectedPreviewTarget ||
      (selectedPreviewTarget.kind !== "manual-text" &&
        selectedPreviewTarget.kind !== "manual-answer-line")
    ) {
      return;
    }
    const clone: ManualCanvasObject = {
      ...selectedPreviewTarget.object,
      id: createStableId("mo"),
      xMm: selectedPreviewTarget.object.xMm + 4,
      yMm: selectedPreviewTarget.object.yMm + 4,
    };
    const { scope, sectionId, questionId } = selectedPreviewTarget;
    dispatch({
      type: "APPLY_DOCUMENT_PATCH",
      updater: (doc) => {
        if (scope === "question" && sectionId && questionId) {
          return {
            ...doc,
            sections: doc.sections.map((sec) =>
              sec.id !== sectionId
                ? sec
                : {
                    ...sec,
                    questions: sec.questions.map((q) =>
                      q.id !== questionId
                        ? q
                        : { ...q, manualObjects: [...(q.manualObjects ?? []), clone] }
                    ),
                  }
            ),
          };
        }
        return {
          ...doc,
          manualPageObjects: [...(doc.manualPageObjects ?? []), clone],
        };
      },
    });
  }, [dispatch, selectedPreviewTarget]);

  const handleDeleteSelectedManualObject = useCallback(() => {
    if (
      !selectedPreviewTarget ||
      (selectedPreviewTarget.kind !== "manual-text" &&
        selectedPreviewTarget.kind !== "manual-answer-line")
    ) {
      return;
    }
    const { scope, sectionId, questionId, object } = selectedPreviewTarget;
    dispatch({
      type: "APPLY_DOCUMENT_PATCH",
      updater: (doc) => {
        if (scope === "question" && sectionId && questionId) {
          return {
            ...doc,
            sections: doc.sections.map((sec) =>
              sec.id !== sectionId
                ? sec
                : {
                    ...sec,
                    questions: sec.questions.map((q) =>
                      q.id !== questionId
                        ? q
                        : {
                            ...q,
                            manualObjects: (q.manualObjects ?? []).filter(
                              (mo) => mo.id !== object.id
                            ),
                          }
                    ),
                  }
            ),
          };
        }
        return {
          ...doc,
          manualPageObjects: (doc.manualPageObjects ?? []).filter(
            (mo) => mo.id !== object.id
          ),
        };
      },
    });
    setSelectedPreviewTarget(null);
    setEditingPreviewTarget(null);
  }, [dispatch, selectedPreviewTarget]);

  useEffect(() => {
    if (workspaceMode !== "manual" || !selectedPreviewTarget || editingPreviewTarget) {
      return;
    }
    const handleManualKey = (e: KeyboardEvent) => {
      if (e.isComposing || e.keyCode === 229) return;
      if (isNativeTextEditingTarget(e.target)) return;

      if (e.key === "Escape") {
        e.preventDefault();
        setSelectedPreviewTarget(null);
        return;
      }

      if (
        (e.key === "Delete" || e.key === "Backspace") &&
        (selectedPreviewTarget.kind === "manual-text" ||
          selectedPreviewTarget.kind === "manual-answer-line")
      ) {
        e.preventDefault();
        handleDeleteSelectedManualObject();
        return;
      }

      const step = e.shiftKey ? 0.5 : 2;
      let dx = 0;
      let dy = 0;
      if (e.key === "ArrowLeft") dx = -step;
      else if (e.key === "ArrowRight") dx = step;
      else if (e.key === "ArrowUp") dy = -step;
      else if (e.key === "ArrowDown") dy = step;
      else return;

      e.preventDefault();
      if (selectedPreviewTarget.kind === "image") {
        handleCommitImageTransform(
          selectedPreviewTarget.sectionId,
          selectedPreviewTarget.questionId,
          selectedPreviewTarget.attachmentId,
          {
            xMm: Math.max(0, selectedPreviewTarget.xMm + dx),
            yMm: Math.max(0, selectedPreviewTarget.yMm + dy),
            widthMm: selectedPreviewTarget.widthMm,
            heightMm: selectedPreviewTarget.heightMm,
          }
        );
      } else if (
        selectedPreviewTarget.kind === "manual-text" ||
        selectedPreviewTarget.kind === "manual-answer-line"
      ) {
        handleCommitManualObjectTransform(
          selectedPreviewTarget.scope,
          selectedPreviewTarget.sectionId,
          selectedPreviewTarget.questionId,
          selectedPreviewTarget.object.id,
          {
            xMm: Math.max(0, selectedPreviewTarget.object.xMm + dx),
            yMm: Math.max(0, selectedPreviewTarget.object.yMm + dy),
          }
        );
      }
    };
    window.addEventListener("keydown", handleManualKey);
    return () => window.removeEventListener("keydown", handleManualKey);
  }, [
    workspaceMode,
    selectedPreviewTarget,
    editingPreviewTarget,
    handleDeleteSelectedManualObject,
    handleCommitImageTransform,
    handleCommitManualObjectTransform,
  ]);

  const handleTranslateSection = useCallback(
    async (sectionId: string) => {
      const sourceLanguage = paperDoc.languageConfig.paperLanguage;
      const targetLanguage = resolveSecondaryLanguage();
      setTranslatingSectionId(sectionId);
      try {
        const { updatedDocument, summary } = await translateSectionInDocument({
          document: paperDoc,
          sectionId,
          sourceLanguage,
          targetLanguage,
          mode: "all",
          onProgress: (info) => setTranslationProgress(info),
        });
        if (summary.translatedCount > 0) {
          dispatch({
            type: "APPLY_DOCUMENT_PATCH",
            updater: () => ({
              ...updatedDocument,
              languageConfig: {
                ...updatedDocument.languageConfig,
                bilingual: {
                  ...updatedDocument.languageConfig.bilingual,
                  enabled: true,
                  secondaryLanguage: targetLanguage,
                },
              },
            }),
          });
        }
        if (summary.status === "unsupported") {
          setWorkspaceNotice({
            kind: "error",
            message:
              summary.unsupportedReason ??
              "Automatic translation is not supported in this browser.",
          });
        } else {
          setWorkspaceNotice({
            kind: "info",
            message: `Section translated (${summary.translatedCount} fields). Please review before printing.`,
          });
        }
      } finally {
        setTranslatingSectionId(null);
      }
    },
    [dispatch, paperDoc, resolveSecondaryLanguage]
  );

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
    activePreviewDoc,
    activePreviewMarks,
    activePreviewLayout,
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
    [dispatch, paperDoc.languageConfig.paperLanguage]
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
    [dispatch, paperDoc.languageConfig.paperLanguage]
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
    [dispatch, paperDoc.languageConfig.paperLanguage]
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
    [dispatch, paperDoc.languageConfig.paperLanguage]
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
    [dispatch, paperDoc.languageConfig.paperLanguage]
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
    [dispatch, paperDoc.languageConfig.paperLanguage]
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

        <main className="flex-1 w-full max-w-[1920px] mx-auto px-2 sm:px-3 py-1.5 flex flex-col gap-1.5 min-h-0">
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

        {/* Desktop 3-panel resizable workspace (~22% / 56% / 22%) & Mobile/Tablet single active panel */}
        <div
          ref={workspaceContainerRef}
          className={`flex flex-col lg:flex-row items-stretch gap-1.5 min-h-0 lg:flex-none lg:h-[calc(100dvh-5.5rem)] lg:min-h-[680px] ${
            isResizingPanels ? "select-none" : ""
          }`}
        >
          {/* Left Panel: Question Editor */}
          {leftCollapsed ? (
            <div className="hidden lg:flex flex-col items-center py-2 px-1 bg-white dark:bg-surface-900 rounded-xl border border-slate-200/90 dark:border-surface-800 shadow-subtle shrink-0">
              <button
                type="button"
                onClick={() => setLeftCollapsed(false)}
                aria-label="Expand Question Editor panel"
                title="Expand Question Editor"
                className="p-1.5 rounded-lg text-surface-600 dark:text-surface-300 hover:bg-surface-100 dark:hover:bg-surface-800 text-xs font-medium"
              >
                ›
              </button>
              <span className="[writing-mode:vertical-rl] rotate-180 text-[10px] font-semibold uppercase tracking-wider text-surface-400 mt-2">
                Questions
              </span>
            </div>
          ) : (
            <div
              style={{ "--qpm-left-w": `${leftWidthPct}%` } as React.CSSProperties}
              className={
                mobileTab === "questions"
                  ? "block min-h-[540px] lg:min-h-0 lg:h-full lg:w-[var(--qpm-left-w)] lg:min-w-[230px] lg:max-w-[38%] lg:shrink-0 overflow-hidden"
                  : "hidden lg:block lg:min-h-0 lg:h-full lg:w-[var(--qpm-left-w)] lg:min-w-[230px] lg:max-w-[38%] lg:shrink-0 overflow-hidden"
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
              primaryLanguage={paperDoc.languageConfig.paperLanguage}
              bilingualConfig={paperDoc.languageConfig.bilingual}
              translatingQuestionId={translatingQuestionId}
              translatingSectionId={translatingSectionId}
              onChangeSecondaryLanguage={handleChangeSecondaryLanguage}
              onTranslateQuestion={handleTranslateQuestion}
              onTranslateSection={handleTranslateSection}
            />
            </div>
          )}

          {/* Left-Centre Resizable Divider */}
          {!leftCollapsed && (
            <div
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize Question Editor panel"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "ArrowLeft") {
                  e.preventDefault();
                  setLeftWidthPct((p) => Math.max(16, p - 1.5));
                } else if (e.key === "ArrowRight") {
                  e.preventDefault();
                  setLeftWidthPct((p) => Math.min(36, p + 1.5));
                }
              }}
              onPointerDown={(e) => {
                e.preventDefault();
                const container = workspaceContainerRef.current;
                if (!container) return;
                const totalW = container.getBoundingClientRect().width;
                if (totalW <= 0) return;
                const startX = e.clientX;
                const startPct = leftWidthPct;
                setIsResizingPanels(true);
                const onMove = (ev: PointerEvent) => {
                  const dx = ev.clientX - startX;
                  const next = Math.max(
                    16,
                    Math.min(36, startPct + (dx / totalW) * 100)
                  );
                  setLeftWidthPct(Math.round(next * 10) / 10);
                };
                const onUp = () => {
                  setIsResizingPanels(false);
                  window.removeEventListener("pointermove", onMove);
                  window.removeEventListener("pointerup", onUp);
                };
                window.addEventListener("pointermove", onMove);
                window.addEventListener("pointerup", onUp);
              }}
              className="hidden lg:flex w-1.5 cursor-col-resize items-center justify-center group shrink-0 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded"
              title="Drag to resize Question Editor"
            >
              <div className="w-0.5 h-10 rounded-full bg-slate-300 dark:bg-surface-700 group-hover:bg-indigo-500 transition-colors" />
            </div>
          )}

          {/* Centre Panel: Live Paper Preview */}
          <div
            className={
              mobileTab === "preview"
                ? "block min-h-[540px] lg:flex-1 lg:min-w-0 lg:min-h-0 lg:h-full overflow-hidden"
                : "hidden lg:block lg:flex-1 lg:min-w-0 lg:min-h-0 lg:h-full overflow-hidden"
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
              workspaceMode={workspaceMode}
              onChangeWorkspaceMode={handleChangeWorkspaceMode}
              insertScope={manualInsertScope}
              hasActiveQuestion={activeQuestionLocation !== null}
              selectedTarget={selectedPreviewTarget}
              editingTarget={editingPreviewTarget}
              manualObjectsById={manualObjectsById}
              onChangeInsertScope={setManualInsertScope}
              onAddTextBox={() => handleAddManualObject("text-box")}
              onAddAnswerLine={() => handleAddManualObject("answer-line")}
              onRequestResetAllManual={() =>
                setPendingConfirm({ type: "reset-all-manual" })
              }
              onSelectTarget={setSelectedPreviewTarget}
              onStartDirectTextEdit={setEditingPreviewTarget}
              onCommitDirectTextEdit={handleCommitDirectTextEdit}
              onCancelDirectTextEdit={() => setEditingPreviewTarget(null)}
              onCommitImageTransform={handleCommitImageTransform}
              onCommitManualObjectTransform={handleCommitManualObjectTransform}
              onUpdateSelectedImage={(patch) => {
                if (selectedPreviewTarget?.kind !== "image") return;
                handleCommitImageTransform(
                  selectedPreviewTarget.sectionId,
                  selectedPreviewTarget.questionId,
                  selectedPreviewTarget.attachmentId,
                  {
                    xMm: patch.xMm ?? selectedPreviewTarget.xMm,
                    yMm: patch.yMm ?? selectedPreviewTarget.yMm,
                    widthMm: patch.widthMm ?? selectedPreviewTarget.widthMm,
                    heightMm: patch.heightMm ?? selectedPreviewTarget.heightMm,
                  },
                  patch.zIndex
                );
              }}
              onResetSelectedImage={() => {
                if (selectedPreviewTarget?.kind !== "image") return;
                dispatch({
                  type: "UPDATE_QUESTION",
                  sectionId: selectedPreviewTarget.sectionId,
                  questionId: selectedPreviewTarget.questionId,
                  updater: (q) => ({
                    ...q,
                    attachments: q.attachments.map((att) => {
                      if (att.id !== selectedPreviewTarget.attachmentId) return att;
                      const { manualRegion: _mr, zIndex: _z, ...rest } = att;
                      return rest;
                    }),
                  }),
                });
                setSelectedPreviewTarget(null);
              }}
              onUpdateSelectedManualObject={(patch) => {
                if (
                  !selectedPreviewTarget ||
                  (selectedPreviewTarget.kind !== "manual-text" &&
                    selectedPreviewTarget.kind !== "manual-answer-line")
                ) {
                  return;
                }
                handleCommitManualObjectTransform(
                  selectedPreviewTarget.scope,
                  selectedPreviewTarget.sectionId,
                  selectedPreviewTarget.questionId,
                  selectedPreviewTarget.object.id,
                  patch
                );
              }}
              onDuplicateSelectedManualObject={handleDuplicateSelectedManualObject}
              onDeleteSelectedManualObject={handleDeleteSelectedManualObject}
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
              leftCollapsed={leftCollapsed}
              rightCollapsed={rightCollapsed}
              onToggleLeftCollapse={() => setLeftCollapsed((v) => !v)}
              onToggleRightCollapse={() => setRightCollapsed((v) => !v)}
              isLayoutCustomized={
                leftCollapsed ||
                rightCollapsed ||
                leftWidthPct !== 22 ||
                rightWidthPct !== 22
              }
              onResetWorkspaceLayout={() => {
                setLeftCollapsed(false);
                setRightCollapsed(false);
                setLeftWidthPct(22);
                setRightWidthPct(22);
              }}
            />
          </div>

          {/* Centre-Right Resizable Divider */}
          {!rightCollapsed && (
            <div
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize Exam Settings panel"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "ArrowLeft") {
                  e.preventDefault();
                  setRightWidthPct((p) => Math.min(36, p + 1.5));
                } else if (e.key === "ArrowRight") {
                  e.preventDefault();
                  setRightWidthPct((p) => Math.max(16, p - 1.5));
                }
              }}
              onPointerDown={(e) => {
                e.preventDefault();
                const container = workspaceContainerRef.current;
                if (!container) return;
                const totalW = container.getBoundingClientRect().width;
                if (totalW <= 0) return;
                const startX = e.clientX;
                const startPct = rightWidthPct;
                setIsResizingPanels(true);
                const onMove = (ev: PointerEvent) => {
                  const dx = ev.clientX - startX;
                  const next = Math.max(
                    16,
                    Math.min(36, startPct - (dx / totalW) * 100)
                  );
                  setRightWidthPct(Math.round(next * 10) / 10);
                };
                const onUp = () => {
                  setIsResizingPanels(false);
                  window.removeEventListener("pointermove", onMove);
                  window.removeEventListener("pointerup", onUp);
                };
                window.addEventListener("pointermove", onMove);
                window.addEventListener("pointerup", onUp);
              }}
              className="hidden lg:flex w-1.5 cursor-col-resize items-center justify-center group shrink-0 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded"
              title="Drag to resize Exam Settings"
            >
              <div className="w-0.5 h-10 rounded-full bg-slate-300 dark:bg-surface-700 group-hover:bg-indigo-500 transition-colors" />
            </div>
          )}

          {/* Right Panel: Exam Settings */}
          {rightCollapsed ? (
            <div className="hidden lg:flex flex-col items-center py-2 px-1 bg-white dark:bg-surface-900 rounded-xl border border-slate-200/90 dark:border-surface-800 shadow-subtle shrink-0">
              <button
                type="button"
                onClick={() => setRightCollapsed(false)}
                aria-label="Expand Exam Settings panel"
                title="Expand Exam Settings"
                className="p-1.5 rounded-lg text-surface-600 dark:text-surface-300 hover:bg-surface-100 dark:hover:bg-surface-800 text-xs font-medium"
              >
                ‹
              </button>
              <span className="[writing-mode:vertical-rl] text-[10px] font-semibold uppercase tracking-wider text-surface-400 mt-2">
                Settings
              </span>
            </div>
          ) : (
            <div
              style={{ "--qpm-right-w": `${rightWidthPct}%` } as React.CSSProperties}
              className={
                mobileTab === "settings"
                  ? "block min-h-[540px] lg:min-h-0 lg:h-full lg:w-[var(--qpm-right-w)] lg:min-w-[230px] lg:max-w-[38%] lg:shrink-0 overflow-hidden"
                  : "hidden lg:block lg:min-h-0 lg:h-full lg:w-[var(--qpm-right-w)] lg:min-w-[230px] lg:max-w-[38%] lg:shrink-0 overflow-hidden"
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
              isTranslating={isTranslating}
              translationProgress={translationProgress}
              onTranslateEntirePaper={handleRequestTranslateEntirePaper}
              onCancelTranslation={() => translationAbortRef.current?.abort()}
              onClearAllTranslations={() =>
                setPendingConfirm({ type: "clear-translations" })
              }
            />
            </div>
          )}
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
            : pendingConfirm?.type === "retranslate-all"
            ? "Retranslate entire paper?"
            : pendingConfirm?.type === "clear-translations"
            ? "Delete all secondary-language translations?"
            : pendingConfirm?.type === "reset-all-manual"
            ? "Reset all manual layout overrides?"
            : "Replace current paper with sample?"
        }
        description={
          pendingConfirm?.type === "delete-section"
            ? "This section contains questions. You can still restore it using Undo."
            : pendingConfirm?.type === "retranslate-all"
            ? "Existing translations and manual edits will be overwritten. Use 'Translate Missing' if you want to keep manual edits."
            : pendingConfirm?.type === "clear-translations"
            ? "This will permanently remove all secondary-language text from the paper. You can restore it with Undo."
            : pendingConfirm?.type === "reset-all-manual"
            ? "This will reset all manually positioned images and remove custom text boxes and answer lines. You can restore them with Undo."
            : "Your current examination content is only stored in temporary browser memory and will be discarded if you continue."
        }
        confirmLabel={
          pendingConfirm?.type === "delete-section"
            ? "Delete Section"
            : pendingConfirm?.type === "retranslate-all"
            ? "Retranslate All"
            : pendingConfirm?.type === "clear-translations"
            ? "Delete All"
            : pendingConfirm?.type === "reset-all-manual"
            ? "Reset All"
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
