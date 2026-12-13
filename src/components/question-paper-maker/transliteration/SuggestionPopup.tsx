"use client";

import React from "react";
import {
  getLanguageDefinition,
  type LanguageId,
  type TransliterationCandidate,
} from "@/lib/question-paper-maker";

export interface SuggestionPopupProps {
  suggestions: readonly TransliterationCandidate[];
  selectedIndex: number;
  typingLanguage: LanguageId;
  onSelect: (candidate: TransliterationCandidate) => void;
}

export const SuggestionPopup: React.FC<SuggestionPopupProps> = ({
  suggestions,
  selectedIndex,
  typingLanguage,
  onSelect,
}) => {
  if (suggestions.length === 0) return null;

  const langDef = getLanguageDefinition(typingLanguage);

  return (
    <div
      role="listbox"
      aria-label="Phonetic transliteration suggestions"
      style={{ fontFamily: `"${langDef.fontConfig.primaryFontFamily}", system-ui, sans-serif` }}
      className="mt-1 rounded-lg border border-brand-200 dark:border-brand-800 bg-white dark:bg-surface-900 shadow-card p-1 flex flex-wrap items-center gap-1 z-30"
    >
      {suggestions.map((candidate, idx) => {
        const isSelected = idx === selectedIndex;
        const isOriginal = candidate.source === "original";
        return (
          <button
            key={`${candidate.source}-${candidate.text}`}
            type="button"
            role="option"
            aria-selected={isSelected}
            onMouseDown={(e) => {
              // Prevent blurring the active input or losing caret position
              e.preventDefault();
              onSelect(candidate);
            }}
            className={`px-2 py-1 rounded-md text-xs transition-colors flex items-center gap-1 ${
              isSelected
                ? "bg-brand-600 text-white font-medium"
                : "bg-surface-50 dark:bg-surface-800 text-surface-800 dark:text-surface-200 hover:bg-surface-100 dark:hover:bg-surface-700"
            }`}
          >
            <span className="text-[10px] opacity-70">{idx + 1}.</span>
            <span>{candidate.text}</span>
            {isOriginal && (
              <span className="text-[10px] opacity-75">(Keep English)</span>
            )}
          </button>
        );
      })}
      <span className="ml-auto text-[10px] text-surface-400 px-1 hidden sm:inline">
        Space/Enter: insert • Esc: keep
      </span>
    </div>
  );
};
