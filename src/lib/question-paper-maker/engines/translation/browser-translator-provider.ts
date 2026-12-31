/**
 * Question Paper Maker — Native Browser Translator API Provider
 *
 * Uses the on-device Browser Translator API (`Translator.availability` / `Translator.create`)
 * where supported (e.g. Chrome 138+ desktop) without transmitting any examination text
 * to external servers. Degrades gracefully on unsupported browsers/contexts.
 */

import type { LanguageId } from "../../types/language.ts";
import type {
  TranslateTextOptions,
  TranslationAvailability,
  TranslationAvailabilityResult,
  TranslationProvider,
} from "./types.ts";

interface BrowserTranslatorInstance {
  translate(input: string, options?: { signal?: AbortSignal }): Promise<string>;
  destroy?: () => void;
}

interface BrowserTranslatorDownloadEvent {
  loaded?: number;
  total?: number;
}

interface BrowserTranslatorMonitor {
  addEventListener(
    type: "downloadprogress",
    listener: (event: BrowserTranslatorDownloadEvent) => void
  ): void;
}

interface GlobalTranslatorApi {
  availability(options: {
    sourceLanguage: string;
    targetLanguage: string;
  }): Promise<"available" | "downloadable" | "downloading" | "unavailable">;
  create(options: {
    sourceLanguage: string;
    targetLanguage: string;
    signal?: AbortSignal;
    monitor?: (monitor: BrowserTranslatorMonitor) => void;
  }): Promise<BrowserTranslatorInstance>;
}

interface LegacyAiTranslatorApi {
  canTranslate?(options: {
    sourceLanguage: string;
    targetLanguage: string;
  }): Promise<"readily" | "after-download" | "no">;
  create(options: {
    sourceLanguage: string;
    targetLanguage: string;
  }): Promise<BrowserTranslatorInstance>;
}

export function mapLanguageIdToTranslatorCode(langId: LanguageId): string {
  // Translator API uses standard ISO 639-1 / BCP-47 primary subtags
  return langId;
}

function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(fallback), ms);
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch(() => {
        clearTimeout(timer);
        resolve(fallback);
      });
  });
}

function getModernTranslatorApi(): GlobalTranslatorApi | null {
  const g = globalThis as unknown as { Translator?: GlobalTranslatorApi };
  if (
    g.Translator &&
    typeof g.Translator.availability === "function" &&
    typeof g.Translator.create === "function"
  ) {
    return g.Translator;
  }
  return null;
}

function getLegacyAiTranslatorApi(): LegacyAiTranslatorApi | null {
  const g = globalThis as unknown as {
    ai?: { translator?: LegacyAiTranslatorApi };
  };
  if (
    g.ai?.translator &&
    typeof g.ai.translator.create === "function"
  ) {
    return g.ai.translator;
  }
  return null;
}

function isSecureBrowserContext(): boolean {
  if (typeof window === "undefined") return false;
  return window.isSecureContext !== false;
}

export class NativeBrowserTranslatorProvider implements TranslationProvider {
  readonly id = "browser-translator-api" as const;
  readonly label = "Browser On-Device Translator API";

  private sessionCache = new Map<string, BrowserTranslatorInstance>();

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

    if (typeof window === "undefined") {
      return {
        availability: "unsupported",
        providerId: "none",
        reason: "Browser Translator API is only available in a browser environment.",
      };
    }

    if (!isSecureBrowserContext()) {
      return {
        availability: "unsupported",
        providerId: "none",
        reason: "Automatic translation requires a secure context (HTTPS or localhost).",
      };
    }

    const src = mapLanguageIdToTranslatorCode(sourceLanguage);
    const tgt = mapLanguageIdToTranslatorCode(targetLanguage);

    const modern = getModernTranslatorApi();
    if (modern) {
      try {
        const status = await withTimeout(
          modern.availability({
            sourceLanguage: src,
            targetLanguage: tgt,
          }),
          2500,
          "timeout" as const
        );
        if (status === "timeout") {
          return {
            availability: "unsupported",
            providerId: "none",
            reason:
              "On-device Translator API is unavailable in this browser environment. You can enter secondary-language content manually.",
          };
        }
        const mapped: TranslationAvailability =
          status === "available"
            ? "available"
            : status === "downloadable"
            ? "downloadable"
            : status === "downloading"
            ? "downloading"
            : "unsupported";
        return {
          availability: mapped,
          providerId: mapped === "unsupported" ? "none" : this.id,
          reason:
            mapped === "unsupported"
              ? `This browser does not support automatic ${sourceLanguage.toUpperCase()} → ${targetLanguage.toUpperCase()} translation. You can enter secondary-language text manually.`
              : undefined,
        };
      } catch {
        return {
          availability: "unsupported",
          providerId: "none",
          reason:
            "Browser Translator API failed to check language pair availability.",
        };
      }
    }

    const legacy = getLegacyAiTranslatorApi();
    if (legacy && typeof legacy.canTranslate === "function") {
      try {
        const status = await withTimeout(
          legacy.canTranslate({
            sourceLanguage: src,
            targetLanguage: tgt,
          }),
          2500,
          "no" as const
        );
        const mapped: TranslationAvailability =
          status === "readily"
            ? "available"
            : status === "after-download"
            ? "downloadable"
            : "unsupported";
        return {
          availability: mapped,
          providerId: mapped === "unsupported" ? "none" : this.id,
          reason:
            mapped === "unsupported"
              ? `This browser does not support ${sourceLanguage.toUpperCase()} → ${targetLanguage.toUpperCase()} translation.`
              : undefined,
        };
      } catch {
        // Fall through to unsupported
      }
    }

    return {
      availability: "unsupported",
      providerId: "none",
      reason:
        "Automatic on-device translation is not supported in this browser. Use Chrome 138+ desktop or enter secondary-language content manually.",
    };
  }

  private async getOrCreateSession(
    sourceLanguage: LanguageId,
    targetLanguage: LanguageId,
    options?: TranslateTextOptions
  ): Promise<BrowserTranslatorInstance> {
    const key = `${sourceLanguage}->${targetLanguage}`;
    const cached = this.sessionCache.get(key);
    if (cached) return cached;

    const src = mapLanguageIdToTranslatorCode(sourceLanguage);
    const tgt = mapLanguageIdToTranslatorCode(targetLanguage);

    const modern = getModernTranslatorApi();
    if (modern) {
      const instance = await modern.create({
        sourceLanguage: src,
        targetLanguage: tgt,
        signal: options?.signal,
        monitor: options?.onDownloadProgress
          ? (monitor) => {
              monitor.addEventListener("downloadprogress", (ev) => {
                const loaded = ev.loaded ?? 0;
                const total = ev.total ?? 1;
                const ratio =
                  total > 0 ? Math.max(0, Math.min(1, loaded / total)) : 0;
                options.onDownloadProgress?.(ratio);
              });
            }
          : undefined,
      });
      this.sessionCache.set(key, instance);
      return instance;
    }

    const legacy = getLegacyAiTranslatorApi();
    if (legacy) {
      const instance = await legacy.create({
        sourceLanguage: src,
        targetLanguage: tgt,
      });
      this.sessionCache.set(key, instance);
      return instance;
    }

    throw new Error(
      "Browser Translator API is unavailable in this environment."
    );
  }

  async translateText(
    text: string,
    sourceLanguage: LanguageId,
    targetLanguage: LanguageId,
    options?: TranslateTextOptions
  ): Promise<string> {
    if (options?.signal?.aborted) {
      throw new DOMException("Translation cancelled", "AbortError");
    }

    const session = await this.getOrCreateSession(
      sourceLanguage,
      targetLanguage,
      options
    );
    return session.translate(text, { signal: options?.signal });
  }

  dispose(): void {
    this.sessionCache.forEach((instance) => {
      try {
        instance.destroy?.();
      } catch {
        // Ignore cleanup errors
      }
    });
    this.sessionCache.clear();
  }
}
