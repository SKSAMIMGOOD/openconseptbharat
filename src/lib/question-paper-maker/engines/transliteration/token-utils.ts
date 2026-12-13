/**
 * Question Paper Maker — Word Token Detection & Caret-Preserving Replacement
 *
 * Extracts only the active Roman composition token around the caret without
 * reprocessing the entire field, and skips URLs, emails, numbers, and symbols.
 */

import type { ActiveRomanToken } from "./types.ts";

const ROMAN_WORD_CHAR = /^[A-Za-z0-9']$/;
const HAS_ASCII_LETTER = /[A-Za-z]/;
const PURE_NUMBER = /^\d+$/;
const URL_OR_EMAIL = /^(https?:\/\/|www\.|[^\s@]+@[^\s@]+\.[^\s@]+)/i;

/**
 * Finds the active Roman word token ending at or surrounding `caretIndex`.
 * Returns null if the token is empty, pure digits, URL/email, or non-Roman script.
 */
export function extractActiveRomanToken(
  text: string,
  caretIndex: number
): ActiveRomanToken | null {
  if (!text || caretIndex <= 0 || caretIndex > text.length) {
    return null;
  }

  // Only trigger if the character immediately before caret is a Roman letter/apostrophe
  const prevChar = text[caretIndex - 1];
  if (!ROMAN_WORD_CHAR.test(prevChar)) {
    return null;
  }

  let start = caretIndex;
  while (start > 0 && ROMAN_WORD_CHAR.test(text[start - 1])) {
    start -= 1;
  }

  let end = caretIndex;
  while (end < text.length && ROMAN_WORD_CHAR.test(text[end])) {
    end += 1;
  }

  // If editing inside a URL or email, skip transliteration
  let spanStart = start;
  while (spanStart > 0 && !/\s/.test(text[spanStart - 1])) {
    spanStart -= 1;
  }
  let spanEnd = end;
  while (spanEnd < text.length && !/\s/.test(text[spanEnd])) {
    spanEnd += 1;
  }
  const surroundingWord = text.slice(spanStart, spanEnd);
  if (URL_OR_EMAIL.test(surroundingWord)) {
    return null;
  }

  const token = text.slice(start, end);
  if (!token || !HAS_ASCII_LETTER.test(token) || PURE_NUMBER.test(token)) {
    return null;
  }

  return { token, start, end };
}

/**
 * Replaces ONLY `[start, end)` with `replacement` (plus optional trailing space)
 * and returns the updated text and exact restored caret offset.
 */
export function replaceTokenAtCaret(
  text: string,
  start: number,
  end: number,
  replacement: string,
  appendSpace: boolean = false
): { nextText: string; nextCaret: number } {
  const before = text.slice(0, start);
  const after = text.slice(end);
  const suffix = appendSpace && !after.startsWith(" ") ? " " : "";
  const nextText = `${before}${replacement}${suffix}${after}`;
  const nextCaret = before.length + replacement.length + suffix.length;
  return { nextText, nextCaret };
}
