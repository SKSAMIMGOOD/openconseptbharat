/**
 * Question Paper Maker — On-Demand Language Font Manager & Readiness Tracker
 *
 * Loads only fonts required by the active interface language, paper language,
 * selected document font, or scripts detected in mixed-language content.
 *
 * Privacy: Question paper text is NEVER included in font requests.
 * Licensing: All candidate Noto fonts are licensed under SIL Open Font License 1.1.
 */

import type { QuestionPaperDocument } from "../types/document.ts";
import type { LanguageId, ScriptId } from "../types/language.ts";
import { resolveMatchColumnItems } from "../utils/validation.ts";

export type FontReadinessStatus =
  | "not-requested"
  | "loading"
  | "ready"
  | "failed";

export interface FontResourceDefinition {
  readonly id: string;
  readonly family: string;
  readonly scriptIds: readonly ScriptId[];
  readonly license: string;
  readonly isPreloadedGlobally?: boolean;
  readonly stylesheetUrl?: string;
}

export const FONT_CATALOG: readonly FontResourceDefinition[] = [
  {
    id: "font-inter",
    family: "Inter",
    scriptIds: ["Latn"],
    license: "SIL Open Font License 1.1",
    isPreloadedGlobally: true,
  },
  {
    id: "font-noto-sans-bengali",
    family: "Noto Sans Bengali",
    scriptIds: ["Beng"],
    license: "SIL Open Font License 1.1",
    stylesheetUrl:
      "https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;600;700&display=swap",
  },
  {
    id: "font-noto-serif-bengali",
    family: "Noto Serif Bengali",
    scriptIds: ["Beng"],
    license: "SIL Open Font License 1.1",
    stylesheetUrl:
      "https://fonts.googleapis.com/css2?family=Noto+Serif+Bengali:wght@400;600;700&display=swap",
  },
  {
    id: "font-noto-sans-devanagari",
    family: "Noto Sans Devanagari",
    scriptIds: ["Deva"],
    license: "SIL Open Font License 1.1",
    stylesheetUrl:
      "https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;600;700&display=swap",
  },
  {
    id: "font-noto-serif-devanagari",
    family: "Noto Serif Devanagari",
    scriptIds: ["Deva"],
    license: "SIL Open Font License 1.1",
    stylesheetUrl:
      "https://fonts.googleapis.com/css2?family=Noto+Serif+Devanagari:wght@400;600;700&display=swap",
  },
  {
    id: "font-noto-sans-oriya",
    family: "Noto Sans Oriya",
    scriptIds: ["Orya"],
    license: "SIL Open Font License 1.1",
    stylesheetUrl:
      "https://fonts.googleapis.com/css2?family=Noto+Sans+Oriya:wght@400;600;700&display=swap",
  },
  {
    id: "font-noto-nastaliq-urdu",
    family: "Noto Nastaliq Urdu",
    scriptIds: ["Arab"],
    license: "SIL Open Font License 1.1",
    stylesheetUrl:
      "https://fonts.googleapis.com/css2?family=Noto+Nastaliq+Urdu:wght@400;600;700&display=swap",
  },
  {
    id: "font-noto-sans-tamil",
    family: "Noto Sans Tamil",
    scriptIds: ["Taml"],
    license: "SIL Open Font License 1.1",
    stylesheetUrl:
      "https://fonts.googleapis.com/css2?family=Noto+Sans+Tamil:wght@400;600;700&display=swap",
  },
  {
    id: "font-noto-sans-telugu",
    family: "Noto Sans Telugu",
    scriptIds: ["Telu"],
    license: "SIL Open Font License 1.1",
    stylesheetUrl:
      "https://fonts.googleapis.com/css2?family=Noto+Sans+Telugu:wght@400;600;700&display=swap",
  },
  {
    id: "font-noto-sans-gujarati",
    family: "Noto Sans Gujarati",
    scriptIds: ["Gujr"],
    license: "SIL Open Font License 1.1",
    stylesheetUrl:
      "https://fonts.googleapis.com/css2?family=Noto+Sans+Gujarati:wght@400;600;700&display=swap",
  },
  {
    id: "font-noto-sans-kannada",
    family: "Noto Sans Kannada",
    scriptIds: ["Knda"],
    license: "SIL Open Font License 1.1",
    stylesheetUrl:
      "https://fonts.googleapis.com/css2?family=Noto+Sans+Kannada:wght@400;600;700&display=swap",
  },
  {
    id: "font-noto-sans-malayalam",
    family: "Noto Sans Malayalam",
    scriptIds: ["Mlym"],
    license: "SIL Open Font License 1.1",
    stylesheetUrl:
      "https://fonts.googleapis.com/css2?family=Noto+Sans+Malayalam:wght@400;600;700&display=swap",
  },
  {
    id: "font-noto-sans-gurmukhi",
    family: "Noto Sans Gurmukhi",
    scriptIds: ["Guru"],
    license: "SIL Open Font License 1.1",
    stylesheetUrl:
      "https://fonts.googleapis.com/css2?family=Noto+Sans+Gurmukhi:wght@400;600;700&display=swap",
  },
];

const readinessMap = new Map<string, FontReadinessStatus>();
const inflightPromises = new Map<string, Promise<FontReadinessStatus>>();

export function getFontResourceByFamily(
  family: string
): FontResourceDefinition | undefined {
  return FONT_CATALOG.find((f) => f.family === family);
}

export function getFontReadiness(family: string): FontReadinessStatus {
  const resource = getFontResourceByFamily(family);
  if (resource?.isPreloadedGlobally) return "ready";
  return readinessMap.get(family) ?? "not-requested";
}

export function getRecommendedFontsForLanguage(
  languageId: LanguageId
): readonly FontResourceDefinition[] {
  const script: ScriptId =
    languageId === "bn" || languageId === "as"
      ? "Beng"
      : languageId === "hi" ||
        languageId === "mr" ||
        languageId === "sa" ||
        languageId === "ne"
      ? "Deva"
      : languageId === "or"
      ? "Orya"
      : languageId === "ur"
      ? "Arab"
      : languageId === "ta"
      ? "Taml"
      : languageId === "te"
      ? "Telu"
      : languageId === "gu"
      ? "Gujr"
      : languageId === "kn"
      ? "Knda"
      : languageId === "ml"
      ? "Mlym"
      : languageId === "pa"
      ? "Guru"
      : "Latn";

  return FONT_CATALOG.filter((f) => f.scriptIds.includes(script));
}

function injectStylesheet(id: string, href: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof document === "undefined") {
      resolve();
      return;
    }

    const existing = document.getElementById(`qpm-font-${id}`);
    if (existing) {
      resolve();
      return;
    }

    const link = document.createElement("link");
    link.id = `qpm-font-${id}`;
    link.rel = "stylesheet";
    link.href = href;
    link.onload = () => resolve();
    link.onerror = () => reject(new Error(`Failed to load font stylesheet: ${href}`));
    document.head.appendChild(link);
  });
}

/**
 * Requests a font family on-demand, deduplicating concurrent requests and
 * caching ready fonts for the active browser session.
 */
export async function requestFontFamily(
  family: string
): Promise<FontReadinessStatus> {
  const resource = getFontResourceByFamily(family);
  if (!resource) {
    return "ready"; // System / generic fallback font
  }
  if (resource.isPreloadedGlobally) {
    readinessMap.set(family, "ready");
    return "ready";
  }

  const current = readinessMap.get(family);
  if (current === "ready") return "ready";

  const existingPromise = inflightPromises.get(family);
  if (existingPromise) return existingPromise;

  readinessMap.set(family, "loading");

  const promise = (async (): Promise<FontReadinessStatus> => {
    try {
      if (typeof window === "undefined") {
        readinessMap.set(family, "ready");
        return "ready";
      }

      if (resource.stylesheetUrl) {
        await injectStylesheet(resource.id, resource.stylesheetUrl);
      }

      if (typeof document !== "undefined" && document.fonts?.load) {
        await Promise.all([
          document.fonts.load(`400 16px "${family}"`),
          document.fonts.load(`700 16px "${family}"`),
        ]);
      }

      readinessMap.set(family, "ready");
      return "ready";
    } catch {
      readinessMap.set(family, "failed");
      return "failed";
    } finally {
      inflightPromises.delete(family);
    }
  })();

  inflightPromises.set(family, promise);
  return promise;
}

/**
 * Awaits readiness for a set of font families. Intended for Phase 08 layout
 * measurement and Phase 09 export pipelines.
 */
export async function awaitFontsReady(
  families: readonly string[]
): Promise<Record<string, FontReadinessStatus>> {
  const unique = Array.from(new Set(families.filter(Boolean)));
  const statuses = await Promise.all(unique.map((f) => requestFontFamily(f)));
  const result: Record<string, FontReadinessStatus> = {};
  unique.forEach((f, idx) => {
    result[f] = statuses[idx];
  });
  return result;
}

/**
 * Detects Unicode scripts present in mixed-language document content so
 * additional script fonts are loaded only when genuinely needed.
 */
export function detectDocumentScripts(doc: QuestionPaperDocument): Set<ScriptId> {
  const scripts = new Set<ScriptId>(["Latn"]);
  const bilingualEnabled = Boolean(doc.languageConfig.bilingual?.enabled);
  const chunks: string[] = [
    doc.institution.name,
    doc.institution.address,
    doc.exam.examinationName,
    doc.exam.subject,
    ...doc.exam.generalInstructions,
  ];

  if (bilingualEnabled) {
    chunks.push(
      doc.institution.secondaryName ?? "",
      doc.institution.secondaryAddress ?? "",
      doc.exam.secondaryExaminationName ?? "",
      doc.exam.secondarySubject ?? "",
      ...(doc.exam.secondaryGeneralInstructions ?? [])
    );
  }

  for (const sec of doc.sections) {
    chunks.push(sec.customTitle, sec.instructions);
    if (bilingualEnabled) {
      chunks.push(sec.secondaryCustomTitle ?? "", sec.secondaryInstructions ?? "");
    }
    for (const q of sec.questions) {
      chunks.push(q.prompt.text);
      if (bilingualEnabled && q.prompt.secondaryText) {
        chunks.push(q.prompt.secondaryText);
      }
      if (q.type === "mcq" || q.type === "multiple-correct") {
        q.options.forEach((o) => {
          chunks.push(o.content.text);
          if (bilingualEnabled && o.content.secondaryText) {
            chunks.push(o.content.secondaryText);
          }
        });
      } else if (q.type === "assertion-reason") {
        chunks.push(q.assertion.text, q.reason.text);
        if (bilingualEnabled) {
          chunks.push(
            q.assertion.secondaryText ?? "",
            q.reason.secondaryText ?? ""
          );
        }
        q.options.forEach((o) => {
          chunks.push(o.content.text);
          if (bilingualEnabled && o.content.secondaryText) {
            chunks.push(o.content.secondaryText);
          }
        });
      } else if (q.type === "comprehension") {
        chunks.push(q.passageTitle ?? "", q.passage.text);
        if (bilingualEnabled) {
          chunks.push(
            q.secondaryPassageTitle ?? "",
            q.passage.secondaryText ?? ""
          );
        }
      } else if (q.type === "case-study") {
        chunks.push(q.caseTitle ?? "", q.caseText.text);
        if (bilingualEnabled) {
          chunks.push(
            q.secondaryCaseTitle ?? "",
            q.caseText.secondaryText ?? ""
          );
        }
      } else if (q.type === "arrange-order") {
        q.items.forEach((i) => {
          chunks.push(i.content.text);
          if (bilingualEnabled && i.content.secondaryText) {
            chunks.push(i.content.secondaryText);
          }
        });
      } else if (q.type === "match-columns") {
        const { leftItems, rightItems } = resolveMatchColumnItems(q);
        leftItems.forEach((i) => {
          chunks.push(i.content.text);
          if (bilingualEnabled && i.content.secondaryText) {
            chunks.push(i.content.secondaryText);
          }
        });
        rightItems.forEach((i) => {
          chunks.push(i.content.text);
          if (bilingualEnabled && i.content.secondaryText) {
            chunks.push(i.content.secondaryText);
          }
        });
      }
      q.subQuestions.forEach((sq) => {
        chunks.push(sq.prompt.text);
        if (bilingualEnabled && sq.prompt.secondaryText) {
          chunks.push(sq.prompt.secondaryText);
        }
      });
      if (q.orAlternative) {
        chunks.push(q.orAlternative.prompt.text);
        if (bilingualEnabled && q.orAlternative.prompt.secondaryText) {
          chunks.push(q.orAlternative.prompt.secondaryText);
        }
      }
    }
  }

  const combined = chunks.join(" ");
  if (/[\u0980-\u09FF]/.test(combined)) scripts.add("Beng");
  if (/[\u0900-\u097F]/.test(combined)) scripts.add("Deva");
  if (/[\u0B00-\u0B7F]/.test(combined)) scripts.add("Orya");
  if (/[\u0B80-\u0BFF]/.test(combined)) scripts.add("Taml");
  if (/[\u0C00-\u0C7F]/.test(combined)) scripts.add("Telu");
  if (/[\u0A80-\u0AFF]/.test(combined)) scripts.add("Gujr");
  if (/[\u0C80-\u0CFF]/.test(combined)) scripts.add("Knda");
  if (/[\u0D00-\u0D7F]/.test(combined)) scripts.add("Mlym");
  if (/[\u0A00-\u0A7F]/.test(combined)) scripts.add("Guru");
  if (/[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/.test(combined)) {
    scripts.add("Arab");
  }

  return scripts;
}

export function buildFontFallbackStack(
  primaryFont: string,
  detectedScripts: ReadonlySet<ScriptId>
): string {
  const stack: string[] = [`"${primaryFont}"`];
  if (detectedScripts.has("Beng") && !primaryFont.includes("Bengali")) {
    stack.push('"Noto Sans Bengali"');
  }
  if (detectedScripts.has("Deva") && !primaryFont.includes("Devanagari")) {
    stack.push('"Noto Sans Devanagari"');
  }
  if (detectedScripts.has("Orya") && !primaryFont.includes("Oriya")) {
    stack.push('"Noto Sans Oriya"');
  }
  if (detectedScripts.has("Taml") && !primaryFont.includes("Tamil")) {
    stack.push('"Noto Sans Tamil"');
  }
  if (detectedScripts.has("Telu") && !primaryFont.includes("Telugu")) {
    stack.push('"Noto Sans Telugu"');
  }
  if (detectedScripts.has("Gujr") && !primaryFont.includes("Gujarati")) {
    stack.push('"Noto Sans Gujarati"');
  }
  if (detectedScripts.has("Knda") && !primaryFont.includes("Kannada")) {
    stack.push('"Noto Sans Kannada"');
  }
  if (detectedScripts.has("Mlym") && !primaryFont.includes("Malayalam")) {
    stack.push('"Noto Sans Malayalam"');
  }
  if (detectedScripts.has("Guru") && !primaryFont.includes("Gurmukhi")) {
    stack.push('"Noto Sans Gurmukhi"');
  }
  if (detectedScripts.has("Arab") && !primaryFont.includes("Urdu")) {
    stack.push('"Noto Nastaliq Urdu"');
  }
  stack.push("system-ui", "sans-serif");
  return stack.join(", ");
}

export function resetFontManagerForTests(): void {
  readinessMap.clear();
  inflightPromises.clear();
}
