"use client";

import React, { useState } from "react";
import {
  HelpCircle,
  Keyboard,
  Mic,
  MicOff,
  Sparkles,
} from "lucide-react";
import {
  LANGUAGE_REGISTRY,
  VOICE_PRIVACY_DISCLOSURE,
  type LanguageId,
} from "@/lib/question-paper-maker";
import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { useTransliteration } from "./TransliterationProvider";

export const LanguageInputToolbar: React.FC = () => {
  const ctx = useTransliteration();
  const [showHelp, setShowHelp] = useState(false);

  if (!ctx) return null;

  const allLanguages = LANGUAGE_REGISTRY;
  const isRegional = ctx.typingLanguage !== "en";
  const voiceSupported =
    ctx.voiceState === "ready" ||
    ctx.voiceState === "listening" ||
    ctx.voiceState === "processing" ||
    ctx.voiceState === "completed";

  return (
    <div className="w-full rounded-xl bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 px-3 py-1.5 shadow-subtle space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        {/* Typing Language & Phonetic Toggle */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-surface-600 dark:text-surface-300">
            <Keyboard className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
            Typing:
          </span>

          <select
            aria-label="Active typing language"
            value={ctx.typingLanguage}
            onChange={(e) =>
              ctx.onChangeTypingLanguage(e.target.value as LanguageId)
            }
            className="px-2 py-1 rounded-md border border-surface-300 dark:border-surface-700 bg-surface-50 dark:bg-surface-800 text-xs font-medium text-surface-800 dark:text-surface-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
          >
            {allLanguages.map((lang) => (
              <option key={lang.id} value={lang.id}>
                {lang.englishName} ({lang.nativeName})
              </option>
            ))}
          </select>

          {isRegional && (
            <>
              <button
                type="button"
                onClick={() => ctx.setPhoneticEnabled((p) => !p)}
                aria-pressed={ctx.phoneticEnabled}
                className={`px-2 py-1 rounded-md text-[11px] font-medium border transition-colors ${
                  ctx.phoneticEnabled
                    ? "bg-brand-600 text-white border-brand-600"
                    : "bg-surface-100 dark:bg-surface-800 text-surface-600 dark:text-surface-300 border-surface-300 dark:border-surface-700"
                }`}
              >
                Phonetic: {ctx.phoneticEnabled ? "ON" : "OFF"}
              </button>

              <button
                type="button"
                onClick={() => ctx.setEnglishBypass((p) => !p)}
                aria-pressed={ctx.englishBypass}
                title="Temporarily type English/scientific terms without conversion"
                className={`px-2 py-1 rounded-md text-[11px] font-medium border transition-colors ${
                  ctx.englishBypass
                    ? "bg-amber-500 text-white border-amber-500"
                    : "bg-white dark:bg-surface-900 text-surface-700 dark:text-surface-300 border-surface-300 dark:border-surface-700 hover:bg-surface-50"
                }`}
              >
                English Bypass {ctx.englishBypass ? "Active" : ""}
              </button>

              <Badge
                variant={
                  ctx.engineStatus === "ready"
                    ? "success"
                    : ctx.engineStatus === "error"
                    ? "error"
                    : "neutral"
                }
                size="sm"
              >
                {ctx.engineStatus === "initializing"
                  ? "Loading..."
                  : ctx.engineStatus === "ready"
                  ? "Ready"
                  : ctx.engineStatus === "error"
                  ? "Fallback"
                  : "Idle"}
              </Badge>
            </>
          )}
        </div>

        {/* Selection Transliterate, On-Device Voice & Help */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {isRegional && ctx.hasSelection && (
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                ctx.requestSelectionTransliteration();
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-brand-50 dark:bg-brand-950/50 text-[11px] font-medium text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800"
            >
              <Sparkles className="w-3 h-3" />
              Convert Selection
            </button>
          )}

          {voiceSupported && (
            <button
              type="button"
              disabled={!ctx.activeFieldId}
              onMouseDown={(e) => {
                e.preventDefault();
                if (ctx.voiceState === "listening") {
                  ctx.stopVoiceInput();
                } else {
                  ctx.startVoiceInput();
                }
              }}
              title={VOICE_PRIVACY_DISCLOSURE}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-surface-300 dark:border-surface-700 text-[11px] font-medium text-surface-700 dark:text-surface-300 disabled:opacity-45 disabled:cursor-not-allowed hover:bg-surface-50 dark:hover:bg-surface-800"
            >
              {ctx.voiceState === "listening" ? (
                <>
                  <MicOff className="w-3.5 h-3.5 text-red-600" />
                  <span>Stop Voice</span>
                </>
              ) : (
                <>
                  <Mic className="w-3.5 h-3.5" />
                  <span>Voice Input</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowHelp((p) => !p)}
            aria-expanded={showHelp}
            aria-label="Phonetic typing help"
            className="p-1 rounded-md text-surface-500 hover:text-surface-800 dark:hover:text-surface-200"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Confirmation Preview for Selected-Text Transliteration */}
      {ctx.pendingSelectionPreview && (
        <div className="rounded-lg bg-brand-50/70 dark:bg-brand-950/40 border border-brand-200 dark:border-brand-800 p-2 text-xs space-y-1.5">
          <div className="text-[11px] font-medium text-brand-900 dark:text-brand-200">
            Preview Conversion:
          </div>
          <p className="text-xs text-surface-800 dark:text-surface-100">
            {ctx.pendingSelectionPreview.convertedText}
          </p>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="primary"
              onClick={ctx.confirmSelectionTransliteration}
            >
              Apply
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={ctx.cancelSelectionTransliteration}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}

      {ctx.engineError && (
        <p className="text-[11px] text-amber-700 dark:text-amber-300">
          {ctx.engineError} — Ordinary keyboard input remains active.
        </p>
      )}

      {showHelp && (
        <div className="rounded-lg bg-surface-50 dark:bg-surface-800/60 border border-surface-200 dark:border-surface-700 p-2 text-[11px] text-surface-600 dark:text-surface-300 space-y-1">
          <p>
            <strong>Phonetic Typing:</strong> Type naturally in English (e.g.,
            Bengali: <code>ami → আমি</code>, <code>porikkha → পরীক্ষা</code>;
            Hindi: <code>namaste → नमस्ते</code>). Press <strong>Space</strong>{" "}
            or <strong>Enter</strong> to accept, <strong>Up/Down</strong> to
            pick alternatives, or <strong>Esc</strong> to keep English.
          </p>
          <p>{VOICE_PRIVACY_DISCLOSURE}</p>
        </div>
      )}
    </div>
  );
};
