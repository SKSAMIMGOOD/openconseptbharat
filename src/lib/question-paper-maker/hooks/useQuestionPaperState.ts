/**
 * Question Paper Maker — Centralized In-Memory Workspace Hook
 *
 * Strictly separates:
 * 1. Authoritative document state (managed via history reducer)
 * 2. Temporary workspace UI state (zoom, active selection — never in Undo/Redo)
 * 3. Derived paper metrics (computed on the fly outside authoritative state)
 * 4. History stack state (past -> present -> future)
 * 5. Session-only asset references (ObjectURLs tracked via shared memory utils)
 *
 * Zero persistent storage (no LocalStorage, SessionStorage, or IndexedDB).
 */

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { createTrackedObjectURL, revokeObjectUrlSafely } from "../../utils/memory.ts";
import { getImageDimensions, validateFile } from "../../validation/file-validator.ts";
import { getLanguageDefinition } from "../constants/languages.ts";
import { composeDocumentLayout } from "../engines/layout/paginator.ts";
import type { DocumentLayout } from "../engines/layout/types.ts";
import { calculatePaperMarks } from "../engines/marks/calculator.ts";
import type { PaperMarksResult } from "../engines/marks/types.ts";
import { createBlankQuestionPaper } from "../factories/document-factory.ts";
import {
  awaitFontsReady,
  detectDocumentScripts,
  getFontResourceByFamily,
  type FontReadinessStatus,
} from "../languages/font-manager.ts";
import {
  canRedoHistory,
  canUndoHistory,
  createInitialHistoryState,
  DEFAULT_MAX_HISTORY_LENGTH,
} from "../state/history.ts";
import { questionPaperHistoryReducer } from "../state/reducer.ts";
import type { EmbeddedAssetMetadata, QuestionPaperDocument } from "../types/document.ts";
import type { LanguageId, ScriptId } from "../types/language.ts";
import type {
  DerivedPaperMetrics,
  QuestionPaperAction,
  SessionAssetReference,
  WorkspaceUiState,
} from "../types/state.ts";
import { createStableId } from "../utils/id-generator.ts";

export interface UseQuestionPaperStateOptions {
  initialDocument?: QuestionPaperDocument;
  maxHistoryLength?: number;
}

export function useQuestionPaperState(options?: UseQuestionPaperStateOptions) {
  const [history, dispatch] = useReducer(
    questionPaperHistoryReducer,
    undefined,
    () =>
      createInitialHistoryState(
        options?.initialDocument ??
          createBlankQuestionPaper({ deterministicInitialIds: true }),
        options?.maxHistoryLength ?? DEFAULT_MAX_HISTORY_LENGTH
      )
  );

  const [uiState, setUiState] = useState<WorkspaceUiState>(() => ({
    activeSectionId: history.present.sections[0]?.id ?? null,
    activeQuestionId: history.present.sections[0]?.questions[0]?.id ?? null,
    previewZoom: 1,
    currentPageIndex: 0,
    showAnswerKeyPreview: false,
    isDirtySinceLastExport: false,
    interfaceLanguage: history.present.languageConfig.interfaceLanguage,
    typingLanguage: history.present.languageConfig.typingLanguage,
  }));

  const [fontReadiness, setFontReadiness] = useState<
    Record<string, FontReadinessStatus>
  >({});

  const setInterfaceLanguage = useCallback((interfaceLanguage: LanguageId) => {
    setUiState((prev) => ({ ...prev, interfaceLanguage }));
  }, []);

  const setTypingLanguage = useCallback((typingLanguage: LanguageId) => {
    setUiState((prev) => ({ ...prev, typingLanguage }));
  }, []);

  // On-demand font loading (only loads fonts needed for active languages/scripts)
  const detectedScripts = useMemo(
    () => detectDocumentScripts(history.present),
    [history.present]
  );

  useEffect(() => {
    let cancelled = false;
    const familiesToLoad = new Set<string>();

    familiesToLoad.add(history.present.typography.fontFamily);
    familiesToLoad.add(
      getLanguageDefinition(history.present.languageConfig.paperLanguage)
        .fontConfig.primaryFontFamily
    );
    if (
      history.present.languageConfig.bilingual?.enabled &&
      history.present.languageConfig.bilingual.secondaryLanguage
    ) {
      familiesToLoad.add(
        getLanguageDefinition(
          history.present.languageConfig.bilingual.secondaryLanguage
        ).fontConfig.primaryFontFamily
      );
    }
    familiesToLoad.add(
      getLanguageDefinition(uiState.interfaceLanguage).fontConfig
        .primaryFontFamily
    );

    const scriptToFont: Partial<Record<ScriptId, string>> = {
      Beng: "Noto Sans Bengali",
      Deva: "Noto Sans Devanagari",
      Orya: "Noto Sans Oriya",
      Arab: "Noto Nastaliq Urdu",
      Taml: "Noto Sans Tamil",
      Telu: "Noto Sans Telugu",
      Gujr: "Noto Sans Gujarati",
      Knda: "Noto Sans Kannada",
      Mlym: "Noto Sans Malayalam",
      Guru: "Noto Sans Gurmukhi",
    };
    detectedScripts.forEach((script) => {
      const f = scriptToFont[script];
      if (f && getFontResourceByFamily(f)) {
        familiesToLoad.add(f);
      }
    });

    awaitFontsReady(Array.from(familiesToLoad)).then((statuses) => {
      if (!cancelled) {
        setFontReadiness((prev) => ({ ...prev, ...statuses }));
      }
    });

    return () => {
      cancelled = true;
    };
  }, [
    history.present.typography.fontFamily,
    history.present.languageConfig.paperLanguage,
    history.present.languageConfig.bilingual?.enabled,
    history.present.languageConfig.bilingual?.secondaryLanguage,
    uiState.interfaceLanguage,
    detectedScripts,
  ]);

  // Session-only asset map kept in RAM (never stored in Undo/Redo snapshots)
  const sessionAssetsRef = useRef<Map<string, SessionAssetReference>>(new Map());

  const releaseAllSessionAssets = useCallback(() => {
    sessionAssetsRef.current.forEach((asset) => {
      revokeObjectUrlSafely(asset.objectUrl);
    });
    sessionAssetsRef.current.clear();
  }, []);

  useEffect(() => {
    return () => {
      releaseAllSessionAssets();
    };
  }, [releaseAllSessionAssets]);

  const registerSessionAsset = useCallback((asset: SessionAssetReference) => {
    sessionAssetsRef.current.set(asset.id, asset);
  }, []);

  const getSessionAsset = useCallback((assetId: string) => {
    return sessionAssetsRef.current.get(assetId);
  }, []);

  const releaseSessionAsset = useCallback((assetId: string) => {
    const existing = sessionAssetsRef.current.get(assetId);
    if (existing) {
      revokeObjectUrlSafely(existing.objectUrl);
      sessionAssetsRef.current.delete(assetId);
    }
  }, []);

  const uploadInstitutionLogo = useCallback(
    async (file: File): Promise<{ ok: boolean; error?: string }> => {
      const validation = validateFile(file, {
        maxSizeMB: 5,
        allowedMimeTypes: ["image/png", "image/jpeg", "image/webp", "image/svg+xml"],
      });
      if (!validation.isValid) {
        return { ok: false, error: validation.error || "Invalid logo file." };
      }

      let width: number | undefined;
      let height: number | undefined;
      try {
        const dims = await getImageDimensions(file);
        width = dims.width;
        height = dims.height;
      } catch {
        // Fallback if browser cannot inspect dimensions (e.g. certain SVGs)
      }

      const assetId = createStableId("logo");
      const objectUrl = createTrackedObjectURL(file);
      const sessionAsset: SessionAssetReference = {
        id: assetId,
        objectUrl,
        blob: file,
        mimeType: file.type || "image/png",
        sizeBytes: file.size,
      };
      registerSessionAsset(sessionAsset);

      const metadata: EmbeddedAssetMetadata = {
        id: assetId,
        fileName: file.name,
        mimeType: sessionAsset.mimeType,
        width,
        height,
        sizeBytes: file.size,
      };

      dispatch({ type: "SET_INSTITUTION_LOGO", asset: metadata });
      setUiState((prev) =>
        prev.isDirtySinceLastExport ? prev : { ...prev, isDirtySinceLastExport: true }
      );
      return { ok: true };
    },
    [registerSessionAsset]
  );

  const removeInstitutionLogo = useCallback(() => {
    dispatch({ type: "SET_INSTITUTION_LOGO", asset: null });
    setUiState((prev) =>
      prev.isDirtySinceLastExport ? prev : { ...prev, isDirtySinceLastExport: true }
    );
  }, []);

  const uploadQuestionAsset = useCallback(
    async (
      file: File
    ): Promise<{ ok: boolean; metadata?: EmbeddedAssetMetadata; error?: string }> => {
      const validation = validateFile(file, {
        maxSizeMB: 5,
        allowedMimeTypes: ["image/png", "image/jpeg", "image/webp", "image/svg+xml"],
      });
      if (!validation.isValid) {
        return { ok: false, error: validation.error || "Invalid image file." };
      }

      let width: number | undefined;
      let height: number | undefined;
      try {
        const dims = await getImageDimensions(file);
        width = dims.width;
        height = dims.height;
      } catch {
        // Fallback if dimensions cannot be inspected
      }

      const assetId = createStableId("qimg");
      const objectUrl = createTrackedObjectURL(file);
      const sessionAsset: SessionAssetReference = {
        id: assetId,
        objectUrl,
        blob: file,
        mimeType: file.type || "image/png",
        sizeBytes: file.size,
      };
      registerSessionAsset(sessionAsset);

      const metadata: EmbeddedAssetMetadata = {
        id: assetId,
        fileName: file.name,
        mimeType: sessionAsset.mimeType,
        width,
        height,
        sizeBytes: file.size,
      };
      dispatch({ type: "REGISTER_ASSET", asset: metadata });
      setUiState((prev) =>
        prev.isDirtySinceLastExport ? prev : { ...prev, isDirtySinceLastExport: true }
      );
      return { ok: true, metadata };
    },
    [registerSessionAsset]
  );

  const getSessionAssetsMap = useCallback(() => sessionAssetsRef.current, []);

  const markProjectSaved = useCallback(() => {
    setUiState((prev) =>
      prev.isDirtySinceLastExport ? { ...prev, isDirtySinceLastExport: false } : prev
    );
  }, []);

  const replaceProjectDocument = useCallback(
    (doc: QuestionPaperDocument, restoredAssets: SessionAssetReference[] = []) => {
      releaseAllSessionAssets();
      for (const asset of restoredAssets) {
        registerSessionAsset(asset);
      }
      dispatch({ type: "CREATE_NEW_PAPER", document: doc });
      setUiState((prev) => ({
        ...prev,
        activeSectionId: doc.sections[0]?.id ?? null,
        activeQuestionId: doc.sections[0]?.questions[0]?.id ?? null,
        currentPageIndex: 0,
        isDirtySinceLastExport: false,
      }));
    },
    [registerSessionAsset, releaseAllSessionAssets]
  );

  const dispatchDocumentAction = useCallback((action: QuestionPaperAction) => {
    dispatch(action);
    if (
      action.type === "CREATE_NEW_PAPER" ||
      action.type === "RESET_SESSION"
    ) {
      releaseAllSessionAssets();
      setUiState((prev) => ({
        ...prev,
        activeSectionId: action.document.sections[0]?.id ?? null,
        activeQuestionId: action.document.sections[0]?.questions[0]?.id ?? null,
        isDirtySinceLastExport: false,
      }));
    } else if (action.type !== "COMMIT_HISTORY_TRANSACTION") {
      setUiState((prev) =>
        prev.isDirtySinceLastExport ? prev : { ...prev, isDirtySinceLastExport: true }
      );
    }
  }, [releaseAllSessionAssets]);

  // Centralized, memoized marks calculation & validation (recalculates only when document changes)
  const paperMarks: PaperMarksResult = useMemo(
    () => calculatePaperMarks(history.present),
    [history.present]
  );

  // Authoritative shared DocumentLayout (recomputes when document, marks, or font readiness changes)
  const documentLayout: DocumentLayout = useMemo(() => {
    const failedFonts = new Set<string>();
    Object.entries(fontReadiness).forEach(([family, status]) => {
      if (status === "failed") failedFonts.add(family);
    });
    return composeDocumentLayout(history.present, paperMarks, { failedFonts });
  }, [history.present, paperMarks, fontReadiness]);

  // Clamp currentPageIndex when totalPages shrinks
  useEffect(() => {
    const maxIdx = Math.max(0, documentLayout.pages.length - 1);
    if (uiState.currentPageIndex > maxIdx) {
      setUiState((prev) => ({ ...prev, currentPageIndex: maxIdx }));
    }
  }, [documentLayout.pages.length, uiState.currentPageIndex]);

  const setCurrentPageIndex = useCallback(
    (nextIndex: number) => {
      const maxIdx = Math.max(0, documentLayout.pages.length - 1);
      const clamped = Math.max(0, Math.min(maxIdx, Math.floor(nextIndex)));
      setUiState((prev) =>
        prev.currentPageIndex === clamped
          ? prev
          : { ...prev, currentPageIndex: clamped }
      );
    },
    [documentLayout.pages.length]
  );

  const derivedMetrics: DerivedPaperMetrics = useMemo(() => {
    const sectionMarksById: Record<string, number> = {};
    for (const sr of paperMarks.sectionResults) {
      sectionMarksById[sr.sectionId] = sr.calculatedAttemptMarks ?? 0;
    }

    return {
      calculatedFullMarks: paperMarks.calculatedFullMarks ?? 0,
      effectiveFullMarks: paperMarks.effectiveDisplayedFullMarks ?? 0,
      totalQuestions: paperMarks.totalPopulatedQuestions,
      totalSections: paperMarks.totalSections,
      sectionMarksById,
    };
  }, [paperMarks]);

  return {
    document: history.present,
    history,
    canUndo: canUndoHistory(history),
    canRedo: canRedoHistory(history),
    uiState,
    setUiState,
    setCurrentPageIndex,
    setInterfaceLanguage,
    setTypingLanguage,
    fontReadiness,
    detectedScripts,
    paperMarks,
    documentLayout,
    derivedMetrics,
    dispatch: dispatchDocumentAction,
    registerSessionAsset,
    getSessionAsset,
    getSessionAssetsMap,
    releaseSessionAsset,
    releaseAllSessionAssets,
    uploadInstitutionLogo,
    removeInstitutionLogo,
    uploadQuestionAsset,
    markProjectSaved,
    replaceProjectDocument,
  };
}
