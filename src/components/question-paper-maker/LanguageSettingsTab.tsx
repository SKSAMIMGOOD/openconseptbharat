"use client";

import React from "react";
import {
  getExtendedLanguages,
  getLanguageDefinition,
  getPrimaryLanguages,
  getRecommendedFontsForLanguage,
  getUiDictionary,
  transliterationService,
  type FontReadinessStatus,
  type LanguageConfiguration,
  type LanguageId,
  type McqOptionNumberingStyle,
  type NumeralMode,
  type QuestionNumberingMode,
  type QuestionNumberingStyle,
  type SectionNumberingStyle,
} from "@/lib/question-paper-maker";
import { Badge } from "@/components/common/Badge";
import { useTransliteration } from "./transliteration/TransliterationProvider";

const PHONETIC_EXAMPLES: Partial<Record<LanguageId, string>> = {
  bn: "bangla → বাংলা",
  hi: "namaste → नमस्ते",
  as: "axom → অসম",
  or: "odia → ଓଡ଼ିଆ",
  ur: "urdu → اردو",
  ta: "tamil → தமிழ்",
  te: "telugu → తెలుగు",
  mr: "marathi → मराठी",
  gu: "gujarat → ગુજરાત",
  kn: "kannada → ಕನ್ನಡ",
  ml: "kerala → കേരള",
  pa: "punjab → ਪੰਜਾਬ",
  sa: "vidya → विद्या",
  ne: "nepal → नेपाल",
};

export interface LanguageSettingsTabProps {
  interfaceLanguage: LanguageId;
  typingLanguage: LanguageId;
  languageConfig: LanguageConfiguration;
  fontFamily: string;
  fontReadiness: Record<string, FontReadinessStatus>;
  onChangeInterfaceLanguage: (lang: LanguageId) => void;
  onChangeTypingLanguage: (lang: LanguageId) => void;
  onUpdateDocumentLanguage: (patch: Partial<LanguageConfiguration>) => void;
  onUpdateFontFamily: (fontFamily: string) => void;
}

export const LanguageSettingsTab: React.FC<LanguageSettingsTabProps> = ({
  interfaceLanguage,
  typingLanguage,
  languageConfig,
  fontFamily,
  fontReadiness,
  onChangeInterfaceLanguage,
  onChangeTypingLanguage,
  onUpdateDocumentLanguage,
  onUpdateFontFamily,
}) => {
  const ui = getUiDictionary(interfaceLanguage);
  const primaryLanguages = getPrimaryLanguages();
  const extendedLanguages = getExtendedLanguages();
  const paperLangDef = getLanguageDefinition(languageConfig.paperLanguage);
  const recommendedFonts = getRecommendedFontsForLanguage(
    languageConfig.paperLanguage
  );
  const activeFontStatus = fontReadiness[fontFamily] ?? "not-requested";
  const typingLangDef = getLanguageDefinition(typingLanguage);
  const isEnglishTyping = typingLanguage === "en";
  const isPhoneticSupported =
    !isEnglishTyping &&
    typingLangDef.capabilities.transliteration === "available" &&
    transliterationService.isLanguageSupported(typingLanguage);
  const phoneticExample = PHONETIC_EXAMPLES[typingLanguage];
  const translitCtx = useTransliteration();
  const isOnDeviceVoiceSupported =
    translitCtx?.voiceState === "ready" ||
    translitCtx?.voiceState === "listening" ||
    translitCtx?.voiceState === "processing" ||
    translitCtx?.voiceState === "completed";

  return (
    <div className="space-y-3">
      <div className="rounded-lg bg-surface-100 dark:bg-surface-800/60 border border-surface-200 dark:border-surface-700 px-2.5 py-2 text-[11px] text-surface-600 dark:text-surface-300">
        Interface, Paper, and Typing languages are independent. Changing any
        language never overwrites or translates your questions.
      </div>

      {/* 1. Interface Language (Workspace UI preference — no Undo/Redo entry) */}
      <div className="space-y-1">
        <label
          htmlFor="qpm-interface-lang"
          className="block text-xs font-medium text-surface-700 dark:text-surface-300"
        >
          {ui.interfaceLanguageLabel}
        </label>
        <select
          id="qpm-interface-lang"
          value={interfaceLanguage}
          onChange={(e) =>
            onChangeInterfaceLanguage(e.target.value as LanguageId)
          }
          className="w-full px-2.5 py-1.5 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
        >
          {primaryLanguages.map((lang) => (
            <option key={lang.id} value={lang.id}>
              {lang.englishName} ({lang.nativeName})
            </option>
          ))}
          <optgroup label="Extended Languages">
            {extendedLanguages.map((lang) => (
              <option key={lang.id} value={lang.id}>
                {lang.englishName} ({lang.nativeName})
              </option>
            ))}
          </optgroup>
        </select>
      </div>

      {/* 2. Question Paper Language (Document-level — Undo/Redo tracked) */}
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="qpm-paper-lang"
            className="block text-xs font-medium text-surface-700 dark:text-surface-300"
          >
            {ui.paperLanguageLabel}
          </label>
          <Badge variant="neutral" size="sm">
            {paperLangDef.direction.toUpperCase()}
          </Badge>
        </div>
        <select
          id="qpm-paper-lang"
          value={languageConfig.paperLanguage}
          onChange={(e) => {
            const nextLang = e.target.value as LanguageId;
            const nextDef = getLanguageDefinition(nextLang);
            onUpdateDocumentLanguage({ paperLanguage: nextLang });
            onUpdateFontFamily(nextDef.fontConfig.primaryFontFamily);
          }}
          className="w-full px-2.5 py-1.5 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
        >
          {primaryLanguages.map((lang) => (
            <option key={lang.id} value={lang.id}>
              {lang.englishName} ({lang.nativeName})
            </option>
          ))}
          <optgroup label="Extended Languages">
            {extendedLanguages.map((lang) => (
              <option key={lang.id} value={lang.id}>
                {lang.englishName} ({lang.nativeName})
              </option>
            ))}
          </optgroup>
        </select>
      </div>

      {/* 3. Typing Language (Input preference — no Undo/Redo entry) */}
      <div className="space-y-1">
        <label
          htmlFor="qpm-typing-lang"
          className="block text-xs font-medium text-surface-700 dark:text-surface-300"
        >
          {ui.typingLanguageLabel}
        </label>
        <select
          id="qpm-typing-lang"
          value={typingLanguage}
          onChange={(e) => onChangeTypingLanguage(e.target.value as LanguageId)}
          className="w-full px-2.5 py-1.5 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
        >
          {primaryLanguages.map((lang) => (
            <option key={lang.id} value={lang.id}>
              {lang.englishName} ({lang.nativeName})
            </option>
          ))}
          <optgroup label="Extended Languages">
            {extendedLanguages.map((lang) => (
              <option key={lang.id} value={lang.id}>
                {lang.englishName} ({lang.nativeName})
              </option>
            ))}
          </optgroup>
        </select>
      </div>

      <hr className="border-surface-200 dark:border-surface-800" />

      {/* 4. Numbering & Font Settings */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div className="space-y-1">
          <label
            htmlFor="qpm-numeral-mode"
            className="block text-[11px] font-medium text-surface-600 dark:text-surface-400"
          >
            {ui.numeralModeLabel}
          </label>
          <select
            id="qpm-numeral-mode"
            value={languageConfig.numeralMode ?? "auto"}
            onChange={(e) =>
              onUpdateDocumentLanguage({
                numeralMode: e.target.value as NumeralMode,
              })
            }
            className="w-full px-2 py-1 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100"
          >
            <option value="auto">Automatic (Paper Language)</option>
            <option value="english">English (0–9)</option>
            <option value="native">Native Script Numerals</option>
          </select>
        </div>

        <div className="space-y-1">
          <label
            htmlFor="qpm-sec-num-style"
            className="block text-[11px] font-medium text-surface-600 dark:text-surface-400"
          >
            {ui.sectionNumberingLabel}
          </label>
          <select
            id="qpm-sec-num-style"
            value={languageConfig.sectionNumberingStyle ?? "alpha-upper"}
            onChange={(e) =>
              onUpdateDocumentLanguage({
                sectionNumberingStyle: e.target.value as SectionNumberingStyle,
              })
            }
            className="w-full px-2 py-1 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100"
          >
            <option value="alpha-upper">A, B, C...</option>
            <option value="numeric">1, 2, 3...</option>
            <option value="roman-upper">I, II, III...</option>
            <option value="localized">Regional Alphabet</option>
          </select>
        </div>

        <div className="space-y-1">
          <label
            htmlFor="qpm-q-num-mode"
            className="block text-[11px] font-medium text-surface-600 dark:text-surface-400"
          >
            {ui.questionNumberingModeLabel}
          </label>
          <select
            id="qpm-q-num-mode"
            value={languageConfig.questionNumberingMode ?? "per-section"}
            onChange={(e) =>
              onUpdateDocumentLanguage({
                questionNumberingMode: e.target.value as QuestionNumberingMode,
              })
            }
            className="w-full px-2 py-1 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100"
          >
            <option value="per-section">Restart per Section</option>
            <option value="continuous">Continuous Across Paper</option>
          </select>
        </div>

        <div className="space-y-1">
          <label
            htmlFor="qpm-q-num-style"
            className="block text-[11px] font-medium text-surface-600 dark:text-surface-400"
          >
            {ui.questionNumberingStyleLabel}
          </label>
          <select
            id="qpm-q-num-style"
            value={languageConfig.questionNumberingStyle ?? "auto"}
            onChange={(e) =>
              onUpdateDocumentLanguage({
                questionNumberingStyle: e.target
                  .value as QuestionNumberingStyle,
              })
            }
            className="w-full px-2 py-1 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100"
          >
            <option value="auto">Automatic</option>
            <option value="english">English (1, 2, 3)</option>
            <option value="native">Regional Numerals</option>
            <option value="roman-upper">Roman (I, II, III)</option>
          </select>
        </div>

        <div className="space-y-1 sm:col-span-2">
          <label
            htmlFor="qpm-mcq-num-style"
            className="block text-[11px] font-medium text-surface-600 dark:text-surface-400"
          >
            {ui.mcqOptionNumberingLabel}
          </label>
          <select
            id="qpm-mcq-num-style"
            value={languageConfig.mcqOptionNumberingStyle ?? "alpha-lower"}
            onChange={(e) =>
              onUpdateDocumentLanguage({
                mcqOptionNumberingStyle: e.target
                  .value as McqOptionNumberingStyle,
              })
            }
            className="w-full px-2 py-1 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100"
          >
            <option value="alpha-lower">a, b, c, d</option>
            <option value="alpha-upper">A, B, C, D</option>
            <option value="numeric">1, 2, 3, 4</option>
            <option value="localized">Regional Alphabet</option>
          </select>
        </div>
      </div>

      {/* Document Font + On-Demand Readiness */}
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="qpm-font-family"
            className="block text-xs font-medium text-surface-700 dark:text-surface-300"
          >
            {ui.fontFamilyLabel}
          </label>
          <Badge
            variant={
              activeFontStatus === "ready"
                ? "success"
                : activeFontStatus === "failed"
                ? "error"
                : "neutral"
            }
            size="sm"
          >
            {activeFontStatus === "ready"
              ? "Font Ready"
              : activeFontStatus === "loading"
              ? "Loading Font..."
              : activeFontStatus === "failed"
              ? "Fallback Active"
              : "Not Requested"}
          </Badge>
        </div>
        <select
          id="qpm-font-family"
          value={fontFamily}
          onChange={(e) => onUpdateFontFamily(e.target.value)}
          className="w-full px-2.5 py-1.5 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100"
        >
          {recommendedFonts.map((f) => (
            <option key={f.id} value={f.family}>
              {f.family} ({f.license})
            </option>
          ))}
        </select>
      </div>

      {/* Typing & Input Capabilities */}
      <div className="rounded-lg border border-surface-200 dark:border-surface-800 bg-surface-50/70 dark:bg-surface-900/60 p-2.5 space-y-2 text-xs">
        <div className="flex items-center justify-between gap-2">
          <span className="font-medium text-surface-700 dark:text-surface-300">
            {ui.phoneticTypingLabel}
          </span>
          {isEnglishTyping ? (
            <Badge variant="neutral" size="sm">
              Standard Keyboard
            </Badge>
          ) : isPhoneticSupported ? (
            <Badge variant="success" size="sm">
              Available (Offline)
            </Badge>
          ) : (
            <Badge variant="neutral" size="sm">
              Native Unicode Keyboard
            </Badge>
          )}
        </div>

        {isPhoneticSupported && phoneticExample && (
          <p className="text-[11px] text-surface-500 dark:text-surface-400">
            Example: <span className="font-medium text-surface-700 dark:text-surface-200">{phoneticExample}</span>
          </p>
        )}

        {isOnDeviceVoiceSupported && (
          <div className="flex items-center justify-between gap-2 pt-1 border-t border-surface-200/70 dark:border-surface-800">
            <span className="font-medium text-surface-700 dark:text-surface-300">
              {ui.voiceTypingLabel}
            </span>
            <Badge variant="success" size="sm">
              On-Device Available
            </Badge>
          </div>
        )}
      </div>
    </div>
  );
};
