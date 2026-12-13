"use client";

import React, { useId, useRef } from "react";
import type { LanguageId } from "@/lib/question-paper-maker";
import { useTransliteration } from "../transliteration/TransliterationProvider";
import { SuggestionPopup } from "../transliteration/SuggestionPopup";

export interface LocalizedTextInputProps {
  id?: string;
  value: string;
  onChangeText: (next: string) => void;
  typingLanguage?: LanguageId;
  multiline?: boolean;
  rows?: number;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
  externalRef?: React.MutableRefObject<HTMLTextAreaElement | HTMLInputElement | null>;
}

/**
 * Reusable Unicode, IME-safe, and Phonetic-Transliteration-enabled text input.
 * Supports single-line <input> and multiline <textarea>, native IME composition,
 * caret preservation, and inline SuggestionPopup.
 */
export const LocalizedTextInput: React.FC<LocalizedTextInputProps> = ({
  id,
  value,
  onChangeText,
  typingLanguage,
  multiline = false,
  rows = 2,
  placeholder,
  ariaLabel,
  className = "",
  externalRef,
}) => {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const ctx = useTransliteration();
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const isComposingRef = useRef(false);
  const latestValueRef = useRef(value);
  latestValueRef.current = value;

  const isActiveField = ctx?.activeFieldId === fieldId;
  const activeSuggestions = isActiveField ? ctx?.suggestions ?? [] : [];

  const handleFocus = (
    el: HTMLInputElement | HTMLTextAreaElement
  ) => {
    inputRef.current = el;
    ctx?.registerActiveField({
      fieldId,
      element: el,
      getValue: () => latestValueRef.current,
      setValue: onChangeText,
      languageOverride: typingLanguage,
    });
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const nextVal = e.target.value;
    onChangeText(nextVal);
    if (isComposingRef.current) return;
    const caret = e.target.selectionStart ?? nextVal.length;
    ctx?.requestSuggestionsForCaret(fieldId, nextVal, caret, typingLanguage);
  };

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    if (
      isComposingRef.current ||
      e.nativeEvent.isComposing ||
      e.keyCode === 229
    ) {
      return;
    }

    if (!ctx || !isActiveField || activeSuggestions.length === 0) {
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      ctx.setSelectedIndex((idx) => (idx + 1) % activeSuggestions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      ctx.setSelectedIndex(
        (idx) => (idx - 1 + activeSuggestions.length) % activeSuggestions.length
      );
    } else if (e.key === " " || e.key === "Enter") {
      const chosen = activeSuggestions[ctx.selectedIndex];
      if (chosen) {
        e.preventDefault();
        ctx.commitCandidate(chosen, e.key === " ");
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      ctx.dismissSuggestions();
    }
  };

  const commonProps = {
    id: fieldId,
    dir: "auto" as const,
    "data-typing-language": typingLanguage ?? ctx?.typingLanguage ?? "en",
    "aria-label": ariaLabel,
    value,
    placeholder,
    className,
    onFocus: (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      handleFocus(e.currentTarget),
    onBlur: () => {
      // Delay slightly so SuggestionPopup onMouseDown can commit before clear
      setTimeout(() => {
        if (
          typeof document !== "undefined" &&
          document.activeElement !== inputRef.current
        ) {
          ctx?.dismissSuggestions();
        }
      }, 120);
    },
    onCompositionStart: () => {
      isComposingRef.current = true;
      ctx?.dismissSuggestions();
    },
    onCompositionEnd: () => {
      isComposingRef.current = false;
    },
    onChange: handleChange,
    onKeyDown: handleKeyDown,
  };

  return (
    <div className="w-full">
      {multiline ? (
        <textarea
          {...commonProps}
          ref={(el) => {
            inputRef.current = el;
            if (externalRef) externalRef.current = el;
          }}
          rows={rows}
        />
      ) : (
        <input
          {...commonProps}
          ref={(el) => {
            inputRef.current = el;
            if (externalRef) externalRef.current = el;
          }}
          type="text"
        />
      )}

      {isActiveField && activeSuggestions.length > 0 && ctx && (
        <SuggestionPopup
          suggestions={activeSuggestions}
          selectedIndex={ctx.selectedIndex}
          typingLanguage={typingLanguage ?? ctx.typingLanguage}
          onSelect={(candidate) => ctx.commitCandidate(candidate, false)}
        />
      )}
    </div>
  );
};
