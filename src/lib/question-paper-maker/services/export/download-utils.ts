/**
 * Question Paper Maker — Unicode Filename Builder, Page Range Parser & Download Helpers
 */

import { getClassesOrCoursesForLevel } from "../../constants/education.ts";
import type { QuestionPaperDocument } from "../../types/document.ts";

/**
 * Sanitizes unsafe filesystem characters while preserving valid Unicode
 * (Bengali, Hindi, Assamese, Odia, Urdu, etc.).
 */
export function sanitizeUnicodeFilename(raw: string): string {
  const cleaned = raw
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, " ")
    .replace(/\s+/g, "_")
    .replace(/^_+|_+$/g, "");
  return cleaned.slice(0, 96);
}

export function buildPaperFilename(
  doc: QuestionPaperDocument,
  extension: string,
  suffix?: string
): string {
  const options = getClassesOrCoursesForLevel(doc.exam.educationLevelId);
  const courseOpt = options.find((c) => c.id === doc.exam.classOrCourseId);
  const classPart =
    doc.exam.educationLevelId === "custom" || courseOpt?.isCustom
      ? doc.exam.customClassOrCourseLabel
      : courseOpt?.label ?? "";

  const parts = [
    classPart,
    doc.exam.subject,
    doc.exam.examinationName,
    suffix ?? "",
  ]
    .map((p) => sanitizeUnicodeFilename(p))
    .filter((p) => p.length > 0);

  const baseName =
    parts.length > 0
      ? parts.join("_")
      : extension === "qbank"
      ? "Question_Bank"
      : "Question_Paper";

  const cleanExt = extension.replace(/^\.+/, "");
  return `${baseName}.${cleanExt}`;
}

export function parsePageRangeString(
  raw: string,
  totalPages: number
): { isValid: boolean; pageIndices: number[]; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      isValid: false,
      pageIndices: [],
      error: "Enter at least one page number or range (e.g. 1-3, 5).",
    };
  }

  const selected = new Set<number>();
  const segments = trimmed.split(",").map((s) => s.trim());

  for (const seg of segments) {
    if (!seg) {
      return {
        isValid: false,
        pageIndices: [],
        error: "Malformed page range (empty segment).",
      };
    }

    const singleMatch = /^\d+$/.test(seg);
    if (singleMatch) {
      const pageNum = Number(seg);
      if (pageNum < 1 || pageNum > totalPages) {
        return {
          isValid: false,
          pageIndices: [],
          error: `Page ${pageNum} is out of range (1–${totalPages}).`,
        };
      }
      selected.add(pageNum - 1);
      continue;
    }

    const rangeMatch = seg.match(/^(\d+)\s*-\s*(\d+)$/);
    if (!rangeMatch) {
      return {
        isValid: false,
        pageIndices: [],
        error: `Invalid page range "${seg}". Use format like 1-3, 5.`,
      };
    }

    const start = Number(rangeMatch[1]);
    const end = Number(rangeMatch[2]);
    if (start < 1 || end > totalPages || start > end) {
      return {
        isValid: false,
        pageIndices: [],
        error: `Range ${start}-${end} is invalid for ${totalPages} page(s).`,
      };
    }

    for (let p = start; p <= end; p++) {
      selected.add(p - 1);
    }
  }

  const sorted = Array.from(selected).sort((a, b) => a - b);
  return { isValid: true, pageIndices: sorted };
}

export function triggerBlobDownload(blob: Blob, fileName: string): void {
  if (typeof document === "undefined" || typeof URL === "undefined") {
    return;
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => {
    try {
      URL.revokeObjectURL(url);
    } catch {
      // Ignore cleanup error
    }
  }, 1500);
}
