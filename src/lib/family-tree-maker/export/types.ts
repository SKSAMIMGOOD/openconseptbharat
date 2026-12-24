/**
 * Free Family Tree Maker — Export & Backup Types
 */

import type { ComposedDocument } from "../templates/types.ts";
import type { FamilyTreeDocumentSettings } from "../types/document.ts";
import type { FamilyTreeData } from "../types/family.ts";

export type ExportDpi = 150 | 300 | 600;

export type ExportPageScope = "all" | "current" | "range";

export type ExportProgressPhase =
  | "preparing"
  | "loading-fonts"
  | "rendering-page"
  | "preparing-zip"
  | "finalizing"
  | "done"
  | "error"
  | "cancelled";

export interface ExportProgressState {
  phase: ExportProgressPhase;
  currentPage: number;
  totalPages: number;
  message: string;
}

export interface FamilyTreeExportSnapshot {
  readonly tree: FamilyTreeData;
  readonly settings: FamilyTreeDocumentSettings;
  readonly document: ComposedDocument;
}

export interface ExportValidationResult {
  canExport: boolean;
  errors: string[];
  warnings: string[];
}

export interface RasterMemoryEstimate {
  widthPx: number;
  heightPx: number;
  estimatedBytes: number;
  exceedsSafeLimit: boolean;
  warningMessage?: string;
}
