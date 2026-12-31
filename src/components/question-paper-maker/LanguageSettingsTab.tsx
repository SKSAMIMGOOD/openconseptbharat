"use client";

import React, { useEffect, useState } from "react";
import { Languages, Loader2, Sparkles, Trash2, XCircle } from "lucide-react";
import {
  getExtendedLanguages,
  getLanguageDefinition,
  getPrimaryLanguages,
  getRecommendedFontsForLanguage,
  getUiDictionary,
  translationService,
  transliterationService,
  type BilingualConfig,
  type FontReadinessStatus,
  type LanguageConfiguration,
  type LanguageId,
  type McqOptionNumberingStyle,
  type NumeralMode,
  type QuestionNumberingMode,
  type QuestionNumberingStyle,
  type SectionNumberingStyle,
  type TranslationAvailabilityResult,
  type TranslationDisplayOrder,
  type TranslationProgressInfo,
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
  isTranslating?: boolean;
  translationProgress?: TranslationProgressInfo | null;
  onTranslateEntirePaper?: (mode: "all" | "missing-only") => void;
  onCancelTranslation?: () => void;
  onClearAllTranslations?: () => void;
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
  isTranslating = false,
  translationProgress = null,
  onTranslateEntirePaper,
  onCancelTranslation,
  onClearAllTranslations,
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

  const bilingual: BilingualConfig = languageConfig.bilingual ?? {
    enabled: false,
    secondaryLanguage: languageConfig.paperLanguage === "hi" ? "en" : "hi",
    displayOrder: "primary-first",
    secondaryFontScale: 0.95,
    secondarySpacingMm: 1.0,
  };

  const [pairAvailability, setPairAvailability] =
    useState<TranslationAvailabilityResult | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!bilingual.enabled) {
      setPairAvailability(null);
      return;
    }
    translationService
      .checkAvailability(
        languageConfig.paperLanguage,
        bilingual.secondaryLanguage
      )
      .then((res) => {
        if (!cancelled) setPairAvailability(res);
      });
    return () => {
      cancelled = true;
    };
  }, [
    bilingual.enabled,
    languageConfig.paperLanguage,
    bilingual.secondaryLanguage,
  ]);

  const updateBilingual = (patch: Partial<BilingualConfig>) => {
    onUpdateDocumentLanguage({
      bilingual: {
        ...bilingual,
        ...patch,
      },
    });
  };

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
            const nextBilingual =
              bilingual.secondaryLanguage === nextLang
                ? {
                    ...bilingual,
                    secondaryLanguage: (nextLang === "hi" ? "en" : "hi") as LanguageId,
                  }
                : undefined;
            onUpdateDocumentLanguage({
              paperLanguage: nextLang,
              ...(nextBilingual ? { bilingual: nextBilingual } : {}),
            });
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

      <hr className="border-surface-200 dark:border-surface-800" />

      {/* 6. Bilingual Question Paper & Automatic Translation */}
      <div className="rounded-lg border border-indigo-200/90 dark:border-indigo-900/60 bg-indigo-50/40 dark:bg-indigo-950/20 p-2.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Languages className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <span className="text-xs font-semibold text-surface-900 dark:text-surface-100">
              Bilingual Question Paper
            </span>
          </div>
          <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
            <input
              id="qpm-bilingual-toggle"
              type="checkbox"
              checked={bilingual.enabled}
              onChange={(e) => updateBilingual({ enabled: e.target.checked })}
              className="rounded border-surface-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span className="font-medium text-surface-700 dark:text-surface-300">
              Enable
            </span>
          </label>
        </div>

        {!bilingual.enabled ? (
          <p className="text-[11px] text-surface-500 dark:text-surface-400">
            Single-language mode is active. Enable bilingual mode to add a
            secondary language (disabling hides secondary text without deleting
            it).
          </p>
        ) : (
          <div className="space-y-2.5">
            {/* Secondary Language Selector */}
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="qpm-secondary-lang"
                  className="block text-[11px] font-medium text-surface-700 dark:text-surface-300"
                >
                  Secondary Language
                </label>
                {pairAvailability && (
                  <Badge
                    variant={
                      pairAvailability.availability === "available"
                        ? "success"
                        : pairAvailability.availability === "downloadable" ||
                          pairAvailability.availability === "downloading"
                        ? "warning"
                        : "neutral"
                    }
                    size="sm"
                  >
                    {pairAvailability.availability === "available"
                      ? "Auto-Translate Ready"
                      : pairAvailability.availability === "downloadable"
                      ? "Model Download Needed"
                      : pairAvailability.availability === "downloading"
                      ? "Downloading Model..."
                      : "Manual Entry Only"}
                  </Badge>
                )}
              </div>
              <select
                id="qpm-secondary-lang"
                value={bilingual.secondaryLanguage}
                onChange={(e) => {
                  const nextSec = e.target.value as LanguageId;
                  if (nextSec !== languageConfig.paperLanguage) {
                    updateBilingual({ secondaryLanguage: nextSec });
                  }
                }}
                className="w-full px-2.5 py-1.5 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {primaryLanguages.map((lang) => (
                  <option
                    key={lang.id}
                    value={lang.id}
                    disabled={lang.id === languageConfig.paperLanguage}
                  >
                    {lang.englishName} ({lang.nativeName})
                    {lang.id === languageConfig.paperLanguage ? " (Primary)" : ""}
                  </option>
                ))}
                <optgroup label="Extended Languages">
                  {extendedLanguages.map((lang) => (
                    <option
                      key={lang.id}
                      value={lang.id}
                      disabled={lang.id === languageConfig.paperLanguage}
                    >
                      {lang.englishName} ({lang.nativeName})
                      {lang.id === languageConfig.paperLanguage
                        ? " (Primary)"
                        : ""}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            {pairAvailability?.availability === "unsupported" &&
              pairAvailability.reason && (
                <div className="rounded border border-amber-200 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/30 px-2 py-1.5 text-[11px] text-amber-800 dark:text-amber-300">
                  {pairAvailability.reason}
                </div>
              )}

            {/* Batch Translation Controls */}
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                disabled={isTranslating || !onTranslateEntirePaper}
                onClick={() => onTranslateEntirePaper?.("all")}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-[11px] font-medium transition-colors"
              >
                {isTranslating ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>Translate Entire Paper</span>
              </button>

              <button
                type="button"
                disabled={isTranslating || !onTranslateEntirePaper}
                onClick={() => onTranslateEntirePaper?.("missing-only")}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-indigo-300 dark:border-indigo-700 bg-white dark:bg-surface-900 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 disabled:opacity-50 text-indigo-700 dark:text-indigo-300 text-[11px] font-medium transition-colors"
              >
                <span>Translate Missing</span>
              </button>

              {isTranslating && onCancelTranslation && (
                <button
                  type="button"
                  onClick={onCancelTranslation}
                  className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 text-[11px] font-medium hover:bg-red-50 dark:hover:bg-red-950/30"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Cancel</span>
                </button>
              )}
            </div>

            {/* Translation Progress Indicator */}
            {translationProgress &&
              translationProgress.stage !== "idle" && (
                <div className="rounded border border-indigo-200 dark:border-indigo-800 bg-white/80 dark:bg-surface-900/80 px-2 py-1.5 space-y-1 text-[11px]">
                  <div className="flex items-center justify-between gap-2 text-surface-700 dark:text-surface-200 font-medium">
                    <span className="truncate">{translationProgress.message}</span>
                    {translationProgress.totalItems > 0 && (
                      <span className="shrink-0 tabular-nums">
                        {translationProgress.completedItems}/
                        {translationProgress.totalItems}
                      </span>
                    )}
                  </div>
                  {translationProgress.totalItems > 0 && (
                    <div className="w-full h-1.5 rounded-full bg-surface-200 dark:bg-surface-800 overflow-hidden">
                      <div
                        className="h-full bg-indigo-600 transition-all"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round(
                              (translationProgress.completedItems /
                                translationProgress.totalItems) *
                                100
                            )
                          )}%`,
                        }}
                      />
                    </div>
                  )}
                </div>
              )}

            {/* Display Order, Font Scale & Spacing */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              <div className="space-y-1 sm:col-span-2">
                <label
                  htmlFor="qpm-bilingual-order"
                  className="block text-[11px] font-medium text-surface-600 dark:text-surface-400"
                >
                  Language Display Order
                </label>
                <select
                  id="qpm-bilingual-order"
                  value={bilingual.displayOrder ?? "primary-first"}
                  onChange={(e) =>
                    updateBilingual({
                      displayOrder: e.target.value as TranslationDisplayOrder,
                    })
                  }
                  className="w-full px-2 py-1 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100"
                >
                  <option value="primary-first">Primary First, Secondary Below</option>
                  <option value="secondary-first">Secondary First, Primary Below</option>
                </select>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="qpm-sec-font-scale"
                  className="block text-[11px] font-medium text-surface-600 dark:text-surface-400"
                >
                  Secondary Font Scale ({Math.round((bilingual.secondaryFontScale ?? 0.95) * 100)}%)
                </label>
                <input
                  id="qpm-sec-font-scale"
                  type="range"
                  min={0.8}
                  max={1.15}
                  step={0.05}
                  value={bilingual.secondaryFontScale ?? 0.95}
                  onChange={(e) =>
                    updateBilingual({
                      secondaryFontScale: Number(e.target.value),
                    })
                  }
                  className="w-full accent-indigo-600"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="qpm-sec-spacing"
                  className="block text-[11px] font-medium text-surface-600 dark:text-surface-400"
                >
                  Secondary Spacing ({(bilingual.secondarySpacingMm ?? 1.0).toFixed(1)} mm)
                </label>
                <input
                  id="qpm-sec-spacing"
                  type="range"
                  min={0}
                  max={4}
                  step={0.5}
                  value={bilingual.secondarySpacingMm ?? 1.0}
                  onChange={(e) =>
                    updateBilingual({
                      secondarySpacingMm: Number(e.target.value),
                    })
                  }
                  className="w-full accent-indigo-600"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1 border-t border-indigo-200/70 dark:border-indigo-900/50">
              <p className="text-[10px] text-surface-500 dark:text-surface-400 leading-snug">
                Automatically translated content may require review. Please verify
                before printing.
              </p>
              {onClearAllTranslations && (
                <button
                  type="button"
                  onClick={onClearAllTranslations}
                  title="Permanently delete all secondary-language translations"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded text-[10px] font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 shrink-0"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Delete All</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
