/**
 * Question Paper Maker — Client-Side Translation Service
 *
 * Coordinates provider selection (Native Browser Translator API or custom/test
 * provider), protected-token preservation, and graceful unsupported degradation.
 */

import type { LanguageId } from "../../types/language.ts";
import { NativeBrowserTranslatorProvider } from "./browser-translator-provider.ts";
import {
  isNonTranslatableSymbolicText,
  protectTranslatableText,
  restoreAndValidateProtectedText,
} from "./protected-tokens.ts";
import type {
  TranslateTextOptions,
  TranslationAvailabilityResult,
  TranslationProvider,
} from "./types.ts";

export interface ProtectedTranslationResult {
  ok: boolean;
  translatedText?: string;
  skippedSymbolic?: boolean;
  errorMessage?: string;
}

class TranslationService {
  private nativeProvider = new NativeBrowserTranslatorProvider();
  private customProvider: TranslationProvider | null = null;

  /**
   * Registers an optional local/test translation provider (takes priority if available).
   * Pass null to clear and restore default provider order.
   */
  setCustomProvider(provider: TranslationProvider | null): void {
    this.customProvider = provider;
  }

  async checkAvailability(
    sourceLanguage: LanguageId,
    targetLanguage: LanguageId
  ): Promise<TranslationAvailabilityResult> {
    if (sourceLanguage === targetLanguage) {
      return {
        availability: "unsupported",
        providerId: "none",
        reason: "Primary and secondary languages must be different.",
      };
    }

    if (this.customProvider) {
      const customResult = await this.customProvider.checkAvailability(
        sourceLanguage,
        targetLanguage
      );
      if (customResult.availability !== "unsupported") {
        return customResult;
      }
    }

    return this.nativeProvider.checkAvailability(
      sourceLanguage,
      targetLanguage
    );
  }

  async translateProtectedText(
    sourceText: string,
    sourceLanguage: LanguageId,
    targetLanguage: LanguageId,
    options?: TranslateTextOptions
  ): Promise<ProtectedTranslationResult> {
    const trimmed = sourceText.trim();
    if (!trimmed) {
      return { ok: true, translatedText: "", skippedSymbolic: true };
    }

    if (isNonTranslatableSymbolicText(trimmed)) {
      return {
        ok: true,
        translatedText: sourceText,
        skippedSymbolic: true,
      };
    }

    if (options?.signal?.aborted) {
      return { ok: false, errorMessage: "Translation cancelled." };
    }

    const activeProvider = await this.resolveActiveProvider(
      sourceLanguage,
      targetLanguage
    );
    if (!activeProvider) {
      return {
        ok: false,
        errorMessage:
          "Automatic translation is not supported for this language pair or browser.",
      };
    }

    const { maskedText, tokens } = protectTranslatableText(sourceText);

    try {
      const rawTranslated = await activeProvider.translateText(
        maskedText,
        sourceLanguage,
        targetLanguage,
        options
      );

      const restored = restoreAndValidateProtectedText(rawTranslated, tokens);
      if (!restored.ok) {
        return {
          ok: false,
          errorMessage:
            restored.reason ??
            "Protected expression was altered during translation.",
        };
      }

      return {
        ok: true,
        translatedText: restored.text,
      };
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return { ok: false, errorMessage: "Translation cancelled." };
      }
      const message =
        err instanceof Error ? err.message : "Translation request failed.";
      return { ok: false, errorMessage: message };
    }
  }

  private async resolveActiveProvider(
    sourceLanguage: LanguageId,
    targetLanguage: LanguageId
  ): Promise<TranslationProvider | null> {
    if (this.customProvider) {
      const res = await this.customProvider.checkAvailability(
        sourceLanguage,
        targetLanguage
      );
      if (res.availability !== "unsupported") {
        return this.customProvider;
      }
    }

    const nativeRes = await this.nativeProvider.checkAvailability(
      sourceLanguage,
      targetLanguage
    );
    if (nativeRes.availability !== "unsupported") {
      return this.nativeProvider;
    }

    return null;
  }

  dispose(): void {
    this.customProvider?.dispose?.();
    this.nativeProvider.dispose();
  }
}

export const translationService = new TranslationService();
