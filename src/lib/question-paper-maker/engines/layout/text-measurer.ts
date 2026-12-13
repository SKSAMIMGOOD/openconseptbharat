/**
 * Question Paper Maker — Unicode-Aware Text Measurement & Wrapping
 *
 * Uses browser Canvas 2D `measureText` (at 96 CSS DPI -> mm) when available
 * and a deterministic grapheme-aware fallback in Node/SSR environments.
 * Never splits Bengali, Hindi, Assamese, Odia, or Urdu conjuncts/combining marks.
 */

import { segmentUnicodeGraphemes } from "../../languages/numerals.ts";
import { pointsToMm } from "./geometry.ts";

export interface TextMeasureSpec {
  fontFamily: string;
  fontSizePt: number;
  fontWeight?: "normal" | "bold";
  fontStyle?: "normal" | "italic";
}

const CSS_PX_PER_INCH = 96;
const MM_PER_INCH = 25.4;

let cachedCtx: CanvasRenderingContext2D | null = null;

function getMeasureContext(): CanvasRenderingContext2D | null {
  if (typeof document === "undefined") return null;
  if (!cachedCtx) {
    const canvas = document.createElement("canvas");
    cachedCtx = canvas.getContext("2d");
  }
  return cachedCtx;
}

export function measureTextWidthMm(text: string, spec: TextMeasureSpec): number {
  if (!text) return 0;

  const ctx = getMeasureContext();
  if (ctx) {
    const weight = spec.fontWeight ?? "normal";
    const style = spec.fontStyle ?? "normal";
    ctx.font = `${style} ${weight} ${spec.fontSizePt}pt ${spec.fontFamily}`;
    const widthPx = ctx.measureText(text).width;
    return (widthPx / CSS_PX_PER_INCH) * MM_PER_INCH;
  }

  // Deterministic grapheme-aware fallback for Node / SSR test environments
  const graphemes = segmentUnicodeGraphemes(text);
  const avgGlyphWidthMm = pointsToMm(spec.fontSizePt) * 0.52;
  const weightFactor = spec.fontWeight === "bold" ? 1.06 : 1;
  return graphemes.length * avgGlyphWidthMm * weightFactor;
}

/**
 * Wraps `text` into lines fitting within `maxWidthMm`, preserving explicit
 * line breaks and never splitting Indic conjuncts or combining marks.
 */
export function wrapUnicodeText(
  text: string,
  maxWidthMm: number,
  spec: TextMeasureSpec
): string[] {
  const safeMaxWidth = Math.max(10, maxWidthMm);
  const paragraphs = text.split(/\r?\n/);
  const allLines: string[] = [];

  for (const para of paragraphs) {
    if (para.length === 0) {
      allLines.push("");
      continue;
    }

    // Split on regular spaces/tabs while preserving non-breaking spaces (\u00A0)
    const words = para.split(/[ \t]+/).filter((w) => w.length > 0);
    if (words.length === 0) {
      allLines.push("");
      continue;
    }

    let currentLine = "";

    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      if (measureTextWidthMm(candidate, spec) <= safeMaxWidth) {
        currentLine = candidate;
        continue;
      }

      if (currentLine) {
        allLines.push(currentLine);
        currentLine = "";
      }

      // If single word fits on its own line, start new line with it
      if (measureTextWidthMm(word, spec) <= safeMaxWidth) {
        currentLine = word;
        continue;
      }

      // Safe fallback breaking for oversized unbreakable tokens at grapheme boundaries
      const graphemes = segmentUnicodeGraphemes(word);
      let chunk = "";
      for (const g of graphemes) {
        const nextChunk = chunk + g;
        if (chunk && measureTextWidthMm(nextChunk, spec) > safeMaxWidth) {
          allLines.push(chunk);
          chunk = g;
        } else {
          chunk = nextChunk;
        }
      }
      currentLine = chunk;
    }

    if (currentLine) {
      allLines.push(currentLine);
    }
  }

  return allLines.length > 0 ? allLines : [""];
}
