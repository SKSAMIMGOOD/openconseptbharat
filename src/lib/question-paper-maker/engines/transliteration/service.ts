/**
 * Question Paper Maker — Unified Lazy-Loading Transliteration Service
 *
 * - Lazy-loads language adapters on demand via dynamic import().
 * - Deduplicates concurrent initialization requests.
 * - Maintains a bounded in-memory suggestion cache (zero persistent storage).
 * - Zero remote API calls.
 */

import type { LanguageId } from "../../types/language.ts";
import type {
  TransliterationAdapter,
  TransliterationCandidate,
  TransliterationEngineStatus,
} from "./types.ts";

const SUPPORTED_TRANSLITERATION_LANGUAGES = new Set<LanguageId>([
  "bn",
  "hi",
  "as",
  "or",
  "ur",
  "ta",
  "te",
  "mr",
  "gu",
  "kn",
  "ml",
  "pa",
  "sa",
  "ne",
]);

const MAX_CACHE_ENTRIES = 100;

class TransliterationService {
  private adapters = new Map<LanguageId, TransliterationAdapter>();
  private initPromises = new Map<LanguageId, Promise<TransliterationAdapter>>();
  private statuses = new Map<LanguageId, TransliterationEngineStatus>();
  private suggestionCache = new Map<string, TransliterationCandidate[]>();

  public isLanguageSupported(languageId: LanguageId): boolean {
    return SUPPORTED_TRANSLITERATION_LANGUAGES.has(languageId);
  }

  public getStatus(languageId: LanguageId): TransliterationEngineStatus {
    if (!this.isLanguageSupported(languageId)) {
      return languageId === "en" ? "idle" : "unsupported";
    }
    return this.statuses.get(languageId) ?? "idle";
  }

  private async loadAdapterModule(
    languageId: LanguageId
  ): Promise<TransliterationAdapter> {
    switch (languageId) {
      case "bn": {
        const mod = await import("./adapters/bengali.ts");
        return mod.bengaliTransliterationAdapter;
      }
      case "hi": {
        const mod = await import("./adapters/hindi.ts");
        return mod.hindiTransliterationAdapter;
      }
      case "as": {
        const mod = await import("./adapters/assamese.ts");
        return mod.assameseTransliterationAdapter;
      }
      case "or": {
        const mod = await import("./adapters/odia.ts");
        return mod.odiaTransliterationAdapter;
      }
      case "ur": {
        const mod = await import("./adapters/urdu.ts");
        return mod.urduTransliterationAdapter;
      }
      case "ta": {
        const mod = await import("./adapters/extended.ts");
        return mod.tamilTransliterationAdapter;
      }
      case "te": {
        const mod = await import("./adapters/extended.ts");
        return mod.teluguTransliterationAdapter;
      }
      case "mr": {
        const mod = await import("./adapters/extended.ts");
        return mod.marathiTransliterationAdapter;
      }
      case "gu": {
        const mod = await import("./adapters/extended.ts");
        return mod.gujaratiTransliterationAdapter;
      }
      case "kn": {
        const mod = await import("./adapters/extended.ts");
        return mod.kannadaTransliterationAdapter;
      }
      case "ml": {
        const mod = await import("./adapters/extended.ts");
        return mod.malayalamTransliterationAdapter;
      }
      case "pa": {
        const mod = await import("./adapters/extended.ts");
        return mod.punjabiTransliterationAdapter;
      }
      case "sa": {
        const mod = await import("./adapters/extended.ts");
        return mod.sanskritTransliterationAdapter;
      }
      case "ne": {
        const mod = await import("./adapters/extended.ts");
        return mod.nepaliTransliterationAdapter;
      }
      default:
        throw new Error(`Transliteration is not supported for "${languageId}".`);
    }
  }

  public async ensureInitialized(
    languageId: LanguageId
  ): Promise<TransliterationAdapter> {
    if (!this.isLanguageSupported(languageId)) {
      throw new Error(`Transliteration is not supported for "${languageId}".`);
    }

    const cached = this.adapters.get(languageId);
    if (cached) {
      this.statuses.set(languageId, "ready");
      return cached;
    }

    const inflight = this.initPromises.get(languageId);
    if (inflight) return inflight;

    this.statuses.set(languageId, "initializing");

    const promise = (async () => {
      try {
        const adapter = await this.loadAdapterModule(languageId);
        await adapter.initialize();
        this.adapters.set(languageId, adapter);
        this.statuses.set(languageId, "ready");
        return adapter;
      } catch (err) {
        this.statuses.set(languageId, "error");
        throw err;
      } finally {
        this.initPromises.delete(languageId);
      }
    })();

    this.initPromises.set(languageId, promise);
    return promise;
  }

  public async suggest(
    languageId: LanguageId,
    token: string
  ): Promise<TransliterationCandidate[]> {
    if (!this.isLanguageSupported(languageId) || !token.trim()) {
      return [];
    }

    const cacheKey = `${languageId}:${token}`;
    const cached = this.suggestionCache.get(cacheKey);
    if (cached) return cached;

    const adapter = await this.ensureInitialized(languageId);
    const candidates = await adapter.suggest(token);

    if (this.suggestionCache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = this.suggestionCache.keys().next().value;
      if (oldestKey !== undefined) {
        this.suggestionCache.delete(oldestKey);
      }
    }
    this.suggestionCache.set(cacheKey, candidates);
    return candidates;
  }

  /**
   * Explicitly converts Roman word tokens within a selected text range while
   * preserving spaces, line breaks, punctuation, numbers, and existing regional text.
   */
  public async transliterateSelection(
    languageId: LanguageId,
    selectedText: string
  ): Promise<string> {
    if (!this.isLanguageSupported(languageId) || !selectedText) {
      return selectedText;
    }
    const adapter = await this.ensureInitialized(languageId);
    const parts = selectedText.split(/([A-Za-z]+)/);
    const converted = await Promise.all(
      parts.map(async (part) => {
        if (!/^[A-Za-z]+$/.test(part)) return part;
        const candidates = await adapter.suggest(part);
        const best = candidates.find((c) => c.source !== "original");
        return best ? best.text : part;
      })
    );
    return converted.join("");
  }

  public resetForTests(): void {
    this.adapters.clear();
    this.initPromises.clear();
    this.statuses.clear();
    this.suggestionCache.clear();
  }
}

export const transliterationService = new TransliterationService();
