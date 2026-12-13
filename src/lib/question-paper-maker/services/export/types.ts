/**
 * Question Paper Maker — Unified Export Pipeline Types
 */

import type { DocumentLayout, LayoutWarning } from "../../engines/layout/types.ts";
import type { MarksValidationIssue, PaperMarksResult } from "../../engines/marks/types.ts";
import type { QuestionPaperDocument } from "../../types/document.ts";

export type ExportFormat = "pdf" | "png" | "jpg";

export type ExportDpiPreset = 150 | 300 | 600;

export type PageRangeMode = "all" | "current" | "custom";

export interface ExportOptions {
  format: ExportFormat;
  dpi: ExportDpiPreset;
  jpgQuality: number;
  pageRangeMode: PageRangeMode;
  customPageRange: string;
  currentPageIndex: number;
}

export type ExportPhase =
  | "idle"
  | "validating"
  | "preparing-fonts"
  | "rendering-page"
  | "encoding-page"
  | "assembling-pdf"
  | "creating-zip"
  | "preparing-download"
  | "completed"
  | "failed"
  | "cancelled";

export interface ExportProgressState {
  phase: ExportPhase;
  currentPage: number;
  totalPages: number;
  message: string;
}

export interface ExportValidationSummary {
  canExport: boolean;
  blockingErrors: Array<MarksValidationIssue | LayoutWarning>;
  nonBlockingWarnings: Array<MarksValidationIssue | LayoutWarning>;
}

export interface ImmutableExportSnapshot {
  capturedAtIso: string;
  document: QuestionPaperDocument;
  paperMarks: PaperMarksResult;
  documentLayout: DocumentLayout;
  assetBlobs: Map<string, Blob>;
  options: ExportOptions;
}

export interface ExportExecutionResult {
  status: "completed" | "cancelled" | "failed";
  fileName?: string;
  pageCount?: number;
  error?: string;
}
