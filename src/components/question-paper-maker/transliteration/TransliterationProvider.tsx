"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  checkOnDeviceVoiceAvailability,
  createOnDeviceVoiceSession,
  extractActiveRomanToken,
  getLanguageDefinition,
  replaceTokenAtCaret,
  transliterationService,
  type LanguageId,
  type TransliterationCandidate,
  type TransliterationEngineStatus,
  type VoiceRecognitionState,
} from "@/lib/question-paper-maker";

export interface ActiveTextFieldHandle {
  fieldId: string;
  element: HTMLInputElement | HTMLTextAreaElement;
  getValue: () => string;
  setValue: (next: string) => void;
  languageOverride?: LanguageId;
}

export interface PendingSelectionPreview {
  originalText: string;
  convertedText: string;
  start: number;
  end: number;
}

export interface TransliterationContextValue {
  typingLanguage: LanguageId;
  onChangeTypingLanguage: (lang: LanguageId) => void;
  phoneticEnabled: boolean;
  setPhoneticEnabled: React.Dispatch<React.SetStateAction<boolean>>;
  englishBypass: boolean;
  setEnglishBypass: React.Dispatch<React.SetStateAction<boolean>>;
  engineStatus: TransliterationEngineStatus;
  engineError: string | null;
  activeFieldId: string | null;
  suggestions: TransliterationCandidate[];
  selectedIndex: number;
  setSelectedIndex: React.Dispatch<React.SetStateAction<number>>;
  hasSelection: boolean;
  pendingSelectionPreview: PendingSelectionPreview | null;
  voiceState: VoiceRecognitionState;
  voiceError: string | null;
  registerActiveField: (handle: ActiveTextFieldHandle) => void;
  unregisterField: (fieldId: string) => void;
  requestSuggestionsForCaret: (
    fieldId: string,
    text: string,
    caret: number,
    languageOverride?: LanguageId
  ) => void;
  commitCandidate: (
    candidate: TransliterationCandidate,
    appendSpace?: boolean
  ) => void;
  dismissSuggestions: () => void;
  requestSelectionTransliteration: () => Promise<void>;
  confirmSelectionTransliteration: () => void;
  cancelSelectionTransliteration: () => void;
  startVoiceInput: () => void;
  stopVoiceInput: () => void;
}

const TransliterationContext =
  createContext<TransliterationContextValue | null>(null);

export function useTransliteration(): TransliterationContextValue | null {
  return useContext(TransliterationContext);
}

export interface TransliterationProviderProps {
  typingLanguage: LanguageId;
  onChangeTypingLanguage: (lang: LanguageId) => void;
  children: React.ReactNode;
}

export const TransliterationProvider: React.FC<
  TransliterationProviderProps
> = ({ typingLanguage, onChangeTypingLanguage, children }) => {
  const [phoneticEnabled, setPhoneticEnabled] = useState(true);
  const [englishBypass, setEnglishBypass] = useState(false);
  const [engineStatus, setEngineStatus] =
    useState<TransliterationEngineStatus>("idle");
  const [engineError, setEngineError] = useState<string | null>(null);

  const [activeFieldId, setActiveFieldId] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<TransliterationCandidate[]>(
    []
  );
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [hasSelection, setHasSelection] = useState(false);
  const [pendingSelectionPreview, setPendingSelectionPreview] =
    useState<PendingSelectionPreview | null>(null);

  const [voiceState, setVoiceState] =
    useState<VoiceRecognitionState>("checking");
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const activeFieldRef = useRef<ActiveTextFieldHandle | null>(null);
  const activeTokenRangeRef = useRef<{ start: number; end: number } | null>(
    null
  );
  const requestSeqRef = useRef(0);
  const voiceSessionRef = useRef<{ start: () => void; stop: () => void } | null>(
    null
  );

  // Lazy-initialize transliteration adapter when typingLanguage changes
  useEffect(() => {
    setSuggestions([]);
    activeTokenRangeRef.current = null;
    setEngineError(null);

    if (!transliterationService.isLanguageSupported(typingLanguage)) {
      setEngineStatus(typingLanguage === "en" ? "idle" : "unsupported");
      return;
    }

    let cancelled = false;
    setEngineStatus("initializing");
    transliterationService
      .ensureInitialized(typingLanguage)
      .then(() => {
        if (!cancelled) {
          setEngineStatus("ready");
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setEngineStatus("error");
          setEngineError(
            err instanceof Error
              ? err.message
              : "Failed to initialize phonetic engine."
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [typingLanguage]);

  // Check on-device voice availability for current typingLanguage
  useEffect(() => {
    let cancelled = false;
    const bcp47 = getLanguageDefinition(typingLanguage).bcp47;
    setVoiceState("checking");
    checkOnDeviceVoiceAvailability(bcp47).then((state) => {
      if (!cancelled) {
        setVoiceState(state);
      }
    });
    return () => {
      cancelled = true;
      voiceSessionRef.current?.stop();
    };
  }, [typingLanguage]);

  const registerActiveField = useCallback((handle: ActiveTextFieldHandle) => {
    activeFieldRef.current = handle;
    setActiveFieldId(handle.fieldId);
    const el = handle.element;
    setHasSelection((el.selectionEnd ?? 0) > (el.selectionStart ?? 0));
  }, []);

  const unregisterField = useCallback((fieldId: string) => {
    if (activeFieldRef.current?.fieldId === fieldId) {
      voiceSessionRef.current?.stop();
      activeFieldRef.current = null;
      setActiveFieldId(null);
      setSuggestions([]);
      setHasSelection(false);
      activeTokenRangeRef.current = null;
    }
  }, []);

  const dismissSuggestions = useCallback(() => {
    requestSeqRef.current += 1;
    setSuggestions([]);
    setSelectedIndex(0);
    activeTokenRangeRef.current = null;
  }, []);

  const requestSuggestionsForCaret = useCallback(
    (
      fieldId: string,
      text: string,
      caret: number,
      languageOverride?: LanguageId
    ) => {
      const targetLang = languageOverride ?? typingLanguage;
      const el = activeFieldRef.current?.element;
      if (el) {
        setHasSelection((el.selectionEnd ?? 0) > (el.selectionStart ?? 0));
      }

      if (
        !phoneticEnabled ||
        englishBypass ||
        !transliterationService.isLanguageSupported(targetLang)
      ) {
        dismissSuggestions();
        return;
      }

      const tokenInfo = extractActiveRomanToken(text, caret);
      if (!tokenInfo) {
        dismissSuggestions();
        return;
      }

      activeTokenRangeRef.current = {
        start: tokenInfo.start,
        end: tokenInfo.end,
      };

      const seq = ++requestSeqRef.current;
      transliterationService
        .suggest(targetLang, tokenInfo.token)
        .then((candidates) => {
          if (seq !== requestSeqRef.current) return;
          if (activeFieldRef.current?.fieldId !== fieldId) return;
          setSuggestions(candidates);
          setSelectedIndex(0);
        })
        .catch(() => {
          if (seq !== requestSeqRef.current) return;
          setSuggestions([]);
        });
    },
    [typingLanguage, phoneticEnabled, englishBypass, dismissSuggestions]
  );

  const commitCandidate = useCallback(
    (candidate: TransliterationCandidate, appendSpace: boolean = false) => {
      const handle = activeFieldRef.current;
      const range = activeTokenRangeRef.current;
      if (!handle || !handle.element.isConnected || !range) {
        dismissSuggestions();
        return;
      }

      const currentText = handle.getValue();
      const { nextText, nextCaret } = replaceTokenAtCaret(
        currentText,
        range.start,
        range.end,
        candidate.text,
        appendSpace
      );

      handle.setValue(nextText);
      dismissSuggestions();

      requestAnimationFrame(() => {
        if (handle.element.isConnected) {
          handle.element.focus();
          handle.element.setSelectionRange(nextCaret, nextCaret);
        }
      });
    },
    [dismissSuggestions]
  );

  const requestSelectionTransliteration = useCallback(async () => {
    const handle = activeFieldRef.current;
    if (!handle || !handle.element.isConnected) return;
    const start = handle.element.selectionStart ?? 0;
    const end = handle.element.selectionEnd ?? 0;
    if (end <= start) return;

    const currentText = handle.getValue();
    const originalText = currentText.slice(start, end);
    const targetLang = handle.languageOverride ?? typingLanguage;
    if (!transliterationService.isLanguageSupported(targetLang)) return;

    const convertedText = await transliterationService.transliterateSelection(
      targetLang,
      originalText
    );
    setPendingSelectionPreview({
      originalText,
      convertedText,
      start,
      end,
    });
  }, [typingLanguage]);

  const confirmSelectionTransliteration = useCallback(() => {
    const handle = activeFieldRef.current;
    const preview = pendingSelectionPreview;
    if (!handle || !handle.element.isConnected || !preview) {
      setPendingSelectionPreview(null);
      return;
    }

    const currentText = handle.getValue();
    const { nextText, nextCaret } = replaceTokenAtCaret(
      currentText,
      preview.start,
      preview.end,
      preview.convertedText,
      false
    );
    handle.setValue(nextText);
    setPendingSelectionPreview(null);

    requestAnimationFrame(() => {
      if (handle.element.isConnected) {
        handle.element.focus();
        handle.element.setSelectionRange(nextCaret, nextCaret);
      }
    });
  }, [pendingSelectionPreview]);

  const cancelSelectionTransliteration = useCallback(() => {
    setPendingSelectionPreview(null);
  }, []);

  const startVoiceInput = useCallback(() => {
    const handle = activeFieldRef.current;
    if (!handle || !handle.element.isConnected) return;

    setVoiceError(null);
    const bcp47 = getLanguageDefinition(
      handle.languageOverride ?? typingLanguage
    ).bcp47;

    const session = createOnDeviceVoiceSession({
      bcp47,
      onFinalTranscript: (transcript) => {
        const target = activeFieldRef.current;
        if (!target || !target.element.isConnected) return;
        const current = target.getValue();
        const start = target.element.selectionStart ?? current.length;
        const end = target.element.selectionEnd ?? current.length;
        const prefix =
          start > 0 && !/\s/.test(current[start - 1]) ? " " : "";
        const { nextText, nextCaret } = replaceTokenAtCaret(
          current,
          start,
          end,
          `${prefix}${transcript}`,
          false
        );
        target.setValue(nextText);
        requestAnimationFrame(() => {
          if (target.element.isConnected) {
            target.element.focus();
            target.element.setSelectionRange(nextCaret, nextCaret);
          }
        });
      },
      onStateChange: (nextState, errMsg) => {
        setVoiceState(nextState);
        if (errMsg) setVoiceError(errMsg);
      },
    });

    if (session) {
      voiceSessionRef.current = session;
      session.start();
    }
  }, [typingLanguage]);

  const stopVoiceInput = useCallback(() => {
    voiceSessionRef.current?.stop();
    setVoiceState("ready");
  }, []);

  return (
    <TransliterationContext.Provider
      value={{
        typingLanguage,
        onChangeTypingLanguage,
        phoneticEnabled,
        setPhoneticEnabled,
        englishBypass,
        setEnglishBypass,
        engineStatus,
        engineError,
        activeFieldId,
        suggestions,
        selectedIndex,
        setSelectedIndex,
        hasSelection,
        pendingSelectionPreview,
        voiceState,
        voiceError,
        registerActiveField,
        unregisterField,
        requestSuggestionsForCaret,
        commitCandidate,
        dismissSuggestions,
        requestSelectionTransliteration,
        confirmSelectionTransliteration,
        cancelSelectionTransliteration,
        startVoiceInput,
        stopVoiceInput,
      }}
    >
      {children}
    </TransliterationContext.Provider>
  );
};
