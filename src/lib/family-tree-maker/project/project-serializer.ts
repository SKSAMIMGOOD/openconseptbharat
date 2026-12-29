/**
 * Free Family Tree Maker — Versioned Editable Project JSON Backup & Import
 *
 * - Exports ONLY authoritative genealogy data (`tree`) and `settings`.
 * - Excludes transient UI state, undo/redo snapshots, analytics, or logs.
 * - Unencrypted plain JSON (never falsely described as encrypted).
 * - Treats imported JSON as untrusted input with strict schema & graph validation.
 */

import { createDefaultFamilyTreeDocumentSettings } from "../constants/defaults.ts";
import type {
  FamilyTreeDocumentSettings,
  IndependentTextObject,
  MemberNodeOverride,
} from "../types/document.ts";
import type { FamilyTreeData } from "../types/family.ts";
import { validateFamilyTreeData } from "../validation/graph-validator.ts";

type FamilyTreeLayoutMode = NonNullable<FamilyTreeDocumentSettings["layoutMode"]>;

const VALID_LAYOUT_MODES = new Set<FamilyTreeLayoutMode>([
  "smart-auto",
  "traditional",
  "flexible-branches",
  "manual-positioning",
]);

function finiteOrUndefined(val: unknown): number | undefined {
  return typeof val === "number" && Number.isFinite(val) ? val : undefined;
}

function positiveFiniteOrUndefined(val: unknown): number | undefined {
  return typeof val === "number" && Number.isFinite(val) && val > 0
    ? val
    : undefined;
}

export const FAMILY_TREE_PROJECT_APP_ID =
  "printreadydesigns.family-tree-maker" as const;
export const FAMILY_TREE_PROJECT_SCHEMA_VERSION = 1 as const;
export const MAX_PROJECT_IMPORT_BYTES = 10 * 1024 * 1024; // 10 MB

export interface FamilyTreeProjectFileV1 {
  readonly appId: typeof FAMILY_TREE_PROJECT_APP_ID;
  readonly schemaVersion: typeof FAMILY_TREE_PROJECT_SCHEMA_VERSION;
  readonly exportedAt: string;
  readonly tree: FamilyTreeData;
  readonly settings: FamilyTreeDocumentSettings;
}

export interface ProjectImportResult {
  ok: boolean;
  tree?: FamilyTreeData;
  settings?: FamilyTreeDocumentSettings;
  error?: string;
}

export function serializeFamilyTreeProjectToJson(
  tree: FamilyTreeData,
  settings: FamilyTreeDocumentSettings
): string {
  const payload: FamilyTreeProjectFileV1 = {
    appId: FAMILY_TREE_PROJECT_APP_ID,
    schemaVersion: FAMILY_TREE_PROJECT_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    tree: {
      schemaVersion: 1,
      rootMemberId: tree.rootMemberId,
      members: tree.members.map((m) => ({ ...m })),
      relationships: tree.relationships.map((r) => ({ ...r })),
    },
    settings: JSON.parse(JSON.stringify(settings)) as FamilyTreeDocumentSettings,
  };
  return JSON.stringify(payload, null, 2);
}

export function serializeFamilyTreeProjectToBlob(
  tree: FamilyTreeData,
  settings: FamilyTreeDocumentSettings
): Blob {
  const json = serializeFamilyTreeProjectToJson(tree, settings);
  return new Blob([json], { type: "application/json" });
}

export function parseAndValidateProjectJson(rawText: string): ProjectImportResult {
  if (typeof rawText !== "string" || rawText.trim().length === 0) {
    return { ok: false, error: "Project file is empty." };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: "Invalid JSON syntax in project file." };
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { ok: false, error: "Malformed project file structure." };
  }

  const record = parsed as Record<string, unknown>;
  if (record.appId !== FAMILY_TREE_PROJECT_APP_ID) {
    return {
      ok: false,
      error: "This file is not a valid Free Family Tree Maker project.",
    };
  }

  if (record.schemaVersion !== FAMILY_TREE_PROJECT_SCHEMA_VERSION) {
    return {
      ok: false,
      error: `Unsupported project schema version (${String(record.schemaVersion)}).`,
    };
  }

  const rawTree = record.tree as Record<string, unknown> | undefined;
  if (
    !rawTree ||
    typeof rawTree !== "object" ||
    !Array.isArray(rawTree.members) ||
    !Array.isArray(rawTree.relationships)
  ) {
    return {
      ok: false,
      error: "Project file is missing valid family members or relationships.",
    };
  }

  // Validate member shapes strictly
  for (const m of rawTree.members) {
    if (
      !m ||
      typeof m !== "object" ||
      typeof (m as Record<string, unknown>).id !== "string" ||
      typeof (m as Record<string, unknown>).fullName !== "string"
    ) {
      return {
        ok: false,
        error: "Project file contains an invalid family member entry.",
      };
    }
  }

  for (const r of rawTree.relationships) {
    if (
      !r ||
      typeof r !== "object" ||
      typeof (r as Record<string, unknown>).id !== "string" ||
      typeof (r as Record<string, unknown>).kind !== "string"
    ) {
      return {
        ok: false,
        error: "Project file contains an invalid relationship entry.",
      };
    }
  }

  const candidateTree: FamilyTreeData = {
    schemaVersion: 1,
    rootMemberId:
      typeof rawTree.rootMemberId === "string" ? rawTree.rootMemberId : null,
    members: rawTree.members as FamilyTreeData["members"],
    relationships: rawTree.relationships as FamilyTreeData["relationships"],
  };

  const graphCheck = validateFamilyTreeData(candidateTree);
  if (!graphCheck.isValid) {
    return {
      ok: false,
      error: graphCheck.errors[0]?.message || "Project graph validation failed.",
    };
  }

  // Merge imported settings safely onto defaults so missing optional fields stay valid
  const defaults = createDefaultFamilyTreeDocumentSettings();
  const rawSettings =
    record.settings && typeof record.settings === "object"
      ? (record.settings as Partial<FamilyTreeDocumentSettings>)
      : {};

  // Sanitize layoutOverrides (drop orphaned overrides and non-finite/invalid numbers)
  const validMemberIds = new Set(candidateTree.members.map((m) => m.id));
  let sanitizedOverrides: FamilyTreeDocumentSettings["layoutOverrides"] =
    undefined;
  if (
    rawSettings.layoutOverrides &&
    typeof rawSettings.layoutOverrides === "object" &&
    !Array.isArray(rawSettings.layoutOverrides)
  ) {
    sanitizedOverrides = {};
    for (const [key, rawVal] of Object.entries(rawSettings.layoutOverrides)) {
      if (!validMemberIds.has(key) || !rawVal || typeof rawVal !== "object") {
        continue;
      }
      const val = rawVal as MemberNodeOverride;
      const pageNum = finiteOrUndefined(val.pageNumber);
      sanitizedOverrides[key] = {
        ...val,
        memberId: key,
        xPt: finiteOrUndefined(val.xPt),
        yPt: finiteOrUndefined(val.yPt),
        widthPt: positiveFiniteOrUndefined(val.widthPt),
        heightPt: positiveFiniteOrUndefined(val.heightPt),
        pageNumber:
          pageNum !== undefined && Number.isInteger(pageNum) && pageNum >= 1
            ? pageNum
            : undefined,
        fontSizePt: positiveFiniteOrUndefined(val.fontSizePt),
        borderWidthPt: positiveFiniteOrUndefined(val.borderWidthPt),
        lineSpacing: positiveFiniteOrUndefined(val.lineSpacing),
        locked: Boolean(val.locked),
        appearanceLocked: Boolean(val.appearanceLocked),
      };
    }
  }

  // Sanitize independentTextObjects (validate coords, dimensions, pageNumber, and unique IDs)
  let sanitizedTextObjects: IndependentTextObject[] | undefined = undefined;
  if (Array.isArray(rawSettings.independentTextObjects)) {
    const seenTextIds = new Set<string>();
    sanitizedTextObjects = [];
    for (const rawObj of rawSettings.independentTextObjects) {
      if (!rawObj || typeof rawObj !== "object") continue;
      const obj = rawObj as IndependentTextObject;
      if (
        typeof obj.id !== "string" ||
        obj.id.trim().length === 0 ||
        seenTextIds.has(obj.id) ||
        typeof obj.text !== "string" ||
        typeof obj.xPt !== "number" ||
        !Number.isFinite(obj.xPt) ||
        typeof obj.yPt !== "number" ||
        !Number.isFinite(obj.yPt) ||
        typeof obj.widthPt !== "number" ||
        !Number.isFinite(obj.widthPt) ||
        obj.widthPt <= 0 ||
        typeof obj.heightPt !== "number" ||
        !Number.isFinite(obj.heightPt) ||
        obj.heightPt <= 0
      ) {
        continue;
      }
      seenTextIds.add(obj.id);
      const pageNum =
        typeof obj.pageNumber === "number" &&
        Number.isInteger(obj.pageNumber) &&
        obj.pageNumber >= 1
          ? obj.pageNumber
          : 1;
      let sanitizedConnection = undefined;
      if (obj.connection && typeof obj.connection === "object") {
        const c = obj.connection;
        const validAnchors = new Set(["auto", "top", "bottom", "left", "right"]);
        const validStyles = new Set(["solid", "dashed", "dotted"]);
        if (
          typeof c.targetMemberId === "string" &&
          c.targetMemberId.trim().length > 0
        ) {
          sanitizedConnection = {
            targetMemberId: c.targetMemberId,
            sourceAnchor: validAnchors.has(c.sourceAnchor)
              ? c.sourceAnchor
              : "auto",
            targetAnchor: validAnchors.has(c.targetAnchor)
              ? c.targetAnchor
              : "auto",
            style: validStyles.has(c.style) ? c.style : "solid",
            color:
              typeof c.color === "string" && /^#[0-9a-fA-F]{6}$/.test(c.color)
                ? c.color
                : "#111827",
            strokeWidth:
              typeof c.strokeWidth === "number" &&
              Number.isFinite(c.strokeWidth) &&
              c.strokeWidth >= 0.4 &&
              c.strokeWidth <= 6
                ? c.strokeWidth
                : 1,
          };
        }
      }

      sanitizedTextObjects.push({
        ...obj,
        pageNumber: pageNum,
        fontSizePt: positiveFiniteOrUndefined(obj.fontSizePt),
        borderWidthPt: positiveFiniteOrUndefined(obj.borderWidthPt),
        lineSpacing: positiveFiniteOrUndefined(obj.lineSpacing),
        locked: Boolean(obj.locked),
        connection: sanitizedConnection,
      });
    }
  }

  const safeLayoutMode: FamilyTreeLayoutMode =
    typeof rawSettings.layoutMode === "string" &&
    VALID_LAYOUT_MODES.has(rawSettings.layoutMode as FamilyTreeLayoutMode)
      ? (rawSettings.layoutMode as FamilyTreeLayoutMode)
      : "traditional";

  const mergedSettings: FamilyTreeDocumentSettings = {
    ...defaults,
    ...rawSettings,
    layoutMode: safeLayoutMode,
    planning: { ...defaults.planning!, ...(rawSettings.planning ?? {}) },
    page: { ...defaults.page, ...(rawSettings.page ?? {}) },
    typography: { ...defaults.typography, ...(rawSettings.typography ?? {}) },
    heading: { ...defaults.heading, ...(rawSettings.heading ?? {}) },
    address: { ...defaults.address, ...(rawSettings.address ?? {}) },
    display: { ...defaults.display, ...(rawSettings.display ?? {}) },
    memberTable: { ...defaults.memberTable, ...(rawSettings.memberTable ?? {}) },
    documentBorder: {
      ...defaults.documentBorder!,
      ...(rawSettings.documentBorder ?? {}),
    },
    declaration: { ...defaults.declaration, ...(rawSettings.declaration ?? {}) },
    layoutOverrides: sanitizedOverrides,
    independentTextObjects: sanitizedTextObjects,
  };

  return {
    ok: true,
    tree: candidateTree,
    settings: mergedSettings,
  };
}

export async function importFamilyTreeProjectFile(
  file: File
): Promise<ProjectImportResult> {
  if (!file) {
    return { ok: false, error: "No file selected." };
  }
  if (
    !file.name.toLowerCase().endsWith(".json") &&
    file.type !== "application/json"
  ) {
    return {
      ok: false,
      error: "Please select a valid .json Family Tree Maker project file.",
    };
  }
  if (file.size > MAX_PROJECT_IMPORT_BYTES) {
    return {
      ok: false,
      error: "Project file exceeds the 10 MB safety limit.",
    };
  }

  const text = await file.text();
  return parseAndValidateProjectJson(text);
}
