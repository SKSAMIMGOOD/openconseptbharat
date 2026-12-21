/**
 * Bulk ID Card Maker — Project State, Master Design & Sidecar Binding Helpers
 *
 * Pure, engine-independent state management helpers for the Bulk ID Card Maker.
 * Operates strictly on `BulkProjectState` and `DesignDocument` without mutating
 * master templates or Design Studio schemas.
 */

import type { DesignDocument } from "../../types/design-studio";
import type {
  BulkDataset,
  BulkPrintConfig,
  BulkProjectState,
  BulkRecordOverride,
  BulkStepDefinition,
  BulkValidationIssue,
  FieldBindingMap,
  MasterDesignState,
  MasterDesignTargetSummary,
  PhotoAssetEntry,
  PhotoMatchAssignment,
  PhotoMatchingConfig,
} from "../../types/bulk-id-card";
import { validateFieldBindings } from "./binding-engine";

export const BULK_WORKSPACE_STEPS: readonly BulkStepDefinition[] = [
  {
    id: "master-design",
    stepNumber: 1,
    title: "Choose Template & Master Design",
    shortTitle: "Master Design",
    description: "Select an ID card template or blank canvas and customize the shared layout.",
    implemented: true,
  },
  {
    id: "upload-data",
    stepNumber: 2,
    title: "Upload Excel or CSV",
    shortTitle: "Upload Data",
    description: "Import student, employee, or attendee records locally in your browser.",
    implemented: true,
  },
  {
    id: "map-fields",
    stepNumber: 3,
    title: "Map Dynamic Fields",
    shortTitle: "Map Fields",
    description: "Connect spreadsheet columns to text and photograph elements on Front/Back.",
    implemented: true,
  },
  {
    id: "upload-photos",
    stepNumber: 4,
    title: "Upload & Match Photographs",
    shortTitle: "Match Photos",
    description: "Import bulk photos or ZIP archives and match them deterministically.",
    implemented: true,
  },
  {
    id: "preview-cards",
    stepNumber: 5,
    title: "Review & Preview ID Cards",
    shortTitle: "Preview Cards",
    description: "Inspect generated cards and apply individual record overrides if needed.",
    implemented: true,
  },
  {
    id: "print-export",
    stepNumber: 6,
    title: "Print Layout & Download",
    shortTitle: "Print & Export",
    description: "Arrange personalized cards on A4/4×6 sheets or download individual files.",
    implemented: true,
  },
] as const;

/**
 * Creates a fresh, isolated BulkProjectState.
 */
export function createEmptyBulkProjectState(): BulkProjectState {
  return {
    id: `bulk-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
    masterDesign: null,
    dataset: null,
    selectedWorksheet: null,
    bindings: {},
    photos: {},
    photoMatchingConfig: {
      caseSensitive: false,
    },
    photoAssignments: {},
    recordOverrides: {},
    excludedRecordIds: [],
    validationIssues: [],
    currentStep: "master-design",
  };
}

/**
 * Returns true if replacing the master template could discard existing bulk work
 * (confirmed master edits, field bindings, imported records, photos, or overrides).
 */
export function hasDestructiveMasterChangeRisk(state: BulkProjectState): boolean {
  if (!state.masterDesign) return false;
  return Boolean(
    state.masterDesign.confirmed ||
      Object.keys(state.bindings).length > 0 ||
      (state.dataset && state.dataset.records.length > 0) ||
      Object.keys(state.photos).length > 0 ||
      Object.keys(state.recordOverrides).length > 0
  );
}

/**
 * Sets or replaces the master DesignDocument in project state.
 * Resets stale bindings if the document ID or page/element structure changed.
 */
export function setMasterDesignDocument(
  state: BulkProjectState,
  document: DesignDocument,
  options?: {
    sourceTemplateId?: string;
    confirmed?: boolean;
    resetBindings?: boolean;
  }
): BulkProjectState {
  const now = new Date().toISOString();
  const nextBindings = options?.resetBindings ? {} : state.bindings;

  const masterDesign: MasterDesignState = {
    document,
    sourceTemplateId:
      options?.sourceTemplateId ??
      state.masterDesign?.sourceTemplateId ??
      document.metadata.templateId,
    confirmed: options?.confirmed ?? false,
    confirmedAt: options?.confirmed ? now : undefined,
    lastModifiedAt: now,
  };

  const bindingIssues = options?.resetBindings
    ? []
    : validateFieldBindings(document, state.dataset, nextBindings);
  const nonBindingIssues = state.validationIssues.filter(
    (issue) =>
      issue.code !== "STALE_ELEMENT_BINDING" &&
      issue.code !== "STALE_PAGE_BINDING" &&
      issue.code !== "MISSING_COLUMN" &&
      issue.code !== "INCOMPATIBLE_BINDING" &&
      issue.code !== "INVALID_COMPOSITE_TOKEN" &&
      issue.code !== "INVALID_PHOTO_TARGET"
  );

  return {
    ...state,
    masterDesign,
    bindings: nextBindings,
    validationIssues: [...nonBindingIssues, ...bindingIssues],
  };
}

/**
 * Returns true if replacing the confirmed dataset would clear dependent
 * field bindings, photo assignments, or per-record overrides.
 */
export function hasDependentDatasetRisk(state: BulkProjectState): boolean {
  if (!state.dataset) return false;
  return Boolean(
    Object.keys(state.bindings).length > 0 ||
      Object.keys(state.photoAssignments).length > 0 ||
      Object.keys(state.recordOverrides).length > 0 ||
      state.excludedRecordIds.length > 0
  );
}

/**
 * Attaches or replaces the confirmed BulkDataset on BulkProjectState.
 * Preserves masterDesign untouched. Clears dependent bindings/matches/overrides
 * when replacing an existing dataset.
 */
export function setBulkDataset(
  state: BulkProjectState,
  dataset: BulkDataset | null
): BulkProjectState {
  const isReplacing = state.dataset !== null && dataset?.id !== state.dataset.id;

  return {
    ...state,
    dataset,
    selectedWorksheet: dataset?.selectedWorksheet ?? null,
    bindings: isReplacing ? {} : state.bindings,
    photoAssignments: isReplacing ? {} : state.photoAssignments,
    recordOverrides: isReplacing ? {} : state.recordOverrides,
    excludedRecordIds: isReplacing ? [] : state.excludedRecordIds,
  };
}

/**
 * Updates sidecar field bindings and recomputes binding validation issues.
 */
export function setFieldBindings(
  state: BulkProjectState,
  bindings: FieldBindingMap
): BulkProjectState {
  const bindingIssues = state.masterDesign
    ? validateFieldBindings(state.masterDesign.document, state.dataset, bindings)
    : [];

  const nonBindingIssues = state.validationIssues.filter(
    (issue) =>
      issue.code !== "STALE_ELEMENT_BINDING" &&
      issue.code !== "STALE_PAGE_BINDING" &&
      issue.code !== "MISSING_COLUMN" &&
      issue.code !== "INCOMPATIBLE_BINDING" &&
      issue.code !== "INVALID_COMPOSITE_TOKEN" &&
      issue.code !== "INVALID_PHOTO_TARGET"
  );

  return {
    ...state,
    bindings,
    validationIssues: [...nonBindingIssues, ...bindingIssues],
  };
}

/**
 * Assigns or clears a manual photograph match for a specific record.
 */
export function setManualPhotoAssignment(
  state: BulkProjectState,
  recordId: string,
  photoAssetId: string | null
): BulkProjectState {
  const nextAssignments = { ...state.photoAssignments };
  if (photoAssetId === null) {
    nextAssignments[recordId] = {
      recordId,
      status: "missing",
    };
  } else {
    nextAssignments[recordId] = {
      recordId,
      status: "manual",
      photoAssetId,
      matchedBy: "manual",
    };
  }

  return {
    ...state,
    photoAssignments: nextAssignments,
  };
}

/**
 * Updates photo collection, matching config, and assignments cleanly.
 */
export function updatePhotoCollectionState(
  state: BulkProjectState,
  updates: {
    photos?: Record<string, PhotoAssetEntry>;
    photoMatchingConfig?: PhotoMatchingConfig;
    photoAssignments?: Record<string, PhotoMatchAssignment>;
  }
): BulkProjectState {
  return {
    ...state,
    photos: updates.photos ?? state.photos,
    photoMatchingConfig: updates.photoMatchingConfig ?? state.photoMatchingConfig,
    photoAssignments: updates.photoAssignments ?? state.photoAssignments,
  };
}

/**
 * Updates or creates a BulkRecordOverride for a single record without mutating
 * the original dataset or master design.
 */
export function updateRecordOverride(
  state: BulkProjectState,
  recordId: string,
  updater: (prev: BulkRecordOverride) => BulkRecordOverride
): BulkProjectState {
  const existing: BulkRecordOverride = state.recordOverrides[recordId] || {
    recordId,
    fieldOverrides: {},
    textOverrides: {},
  };
  const nextOverride = updater(existing);

  const hasFields =
    nextOverride.fieldOverrides && Object.keys(nextOverride.fieldOverrides).length > 0;
  const hasTexts = Object.keys(nextOverride.textOverrides).length > 0;
  const hasPhoto = nextOverride.photoAssetIdOverride !== undefined;
  const hasPos = nextOverride.photoPositionOverride !== undefined;
  const hasReview = Boolean(nextOverride.reviewed);
  const hasAccepted =
    nextOverride.acceptedWarningCodes && nextOverride.acceptedWarningCodes.length > 0;

  const nextOverrides = { ...state.recordOverrides };
  if (!hasFields && !hasTexts && !hasPhoto && !hasPos && !hasReview && !hasAccepted) {
    delete nextOverrides[recordId];
  } else {
    nextOverrides[recordId] = nextOverride;
  }

  return {
    ...state,
    recordOverrides: nextOverrides,
  };
}

/**
 * Resets all individual corrections (field, text, photo, position) for a record.
 */
export function resetRecordOverride(
  state: BulkProjectState,
  recordId: string
): BulkProjectState {
  const nextOverrides = { ...state.recordOverrides };
  delete nextOverrides[recordId];
  return {
    ...state,
    recordOverrides: nextOverrides,
  };
}

/**
 * Excludes or restores one or more records by stable record ID.
 */
export function setRecordsExclusion(
  state: BulkProjectState,
  recordIds: string[],
  excluded: boolean
): BulkProjectState {
  const set = new Set(state.excludedRecordIds);
  for (const id of recordIds) {
    if (excluded) set.add(id);
    else set.delete(id);
  }
  return {
    ...state,
    excludedRecordIds: Array.from(set),
  };
}

/**
 * Updates bulk print layout configuration on BulkProjectState.
 */
export function updateBulkPrintConfig(
  state: BulkProjectState,
  printConfig: BulkPrintConfig
): BulkProjectState {
  return {
    ...state,
    printConfig,
  };
}

/**
 * Marks the current master design as confirmed without mutating the DesignDocument.
 */
export function confirmMasterDesign(state: BulkProjectState): BulkProjectState {
  if (!state.masterDesign) return state;
  const now = new Date().toISOString();
  return {
    ...state,
    masterDesign: {
      ...state.masterDesign,
      confirmed: true,
      confirmedAt: now,
      lastModifiedAt: now,
    },
  };
}

/**
 * Inspects a master DesignDocument to list potential binding targets per page.
 * Does NOT auto-classify rectangles as photo placeholders.
 */
export function inspectMasterDesignTargets(
  doc: DesignDocument
): MasterDesignTargetSummary[] {
  return doc.pages.map((page) => {
    const textElements: MasterDesignTargetSummary["textElements"] = [];
    const imageElements: MasterDesignTargetSummary["imageElements"] = [];
    const rectangularShapeElements: MasterDesignTargetSummary["rectangularShapeElements"] = [];

    for (const el of page.elements) {
      if (el.type === "text") {
        textElements.push({
          elementId: el.id,
          name: el.name,
          defaultText: el.text,
        });
      } else if (el.type === "image") {
        imageElements.push({
          elementId: el.id,
          name: el.name,
          placeholderRole: el.placeholderRole,
        });
      } else if (el.type === "shape" && el.shapeType === "rect") {
        rectangularShapeElements.push({
          elementId: el.id,
          name: el.name,
          width: el.transform.width,
          height: el.transform.height,
          cornerRadius: el.cornerRadius,
        });
      }
    }

    return {
      pageId: page.id,
      pageName: page.name,
      textElements,
      imageElements,
      rectangularShapeElements,
    };
  });
}

/**
 * Detects sidecar bindings whose target pageId or elementId no longer exists
 * in the master DesignDocument (e.g., after deleting an element or changing templates).
 */
export function detectStaleBindingIssues(
  doc: DesignDocument,
  bindings: FieldBindingMap
): BulkValidationIssue[] {
  const issues: BulkValidationIssue[] = [];
  const pageMap = new Map(doc.pages.map((p) => [p.id, p]));

  for (const rule of Object.values(bindings)) {
    const page = pageMap.get(rule.pageId);
    if (!page) {
      issues.push({
        id: `issue-stale-page-${rule.id}`,
        severity: "warning",
        code: "STALE_PAGE_BINDING",
        message: `Binding "${rule.id}" references missing page "${rule.pageId}".`,
        pageId: rule.pageId,
        elementId: rule.elementId,
      });
      continue;
    }

    const exists = page.elements.some((el) => el.id === rule.elementId);
    if (!exists) {
      issues.push({
        id: `issue-stale-el-${rule.id}`,
        severity: "warning",
        code: "STALE_ELEMENT_BINDING",
        message: `Binding "${rule.id}" references removed element "${rule.elementId}" on "${page.name}".`,
        pageId: rule.pageId,
        elementId: rule.elementId,
      });
    }
  }

  return issues;
}

/**
 * Separates valid bindings from stale bindings against the current DesignDocument.
 */
export function pruneStaleBindings(
  doc: DesignDocument,
  bindings: FieldBindingMap
): { validBindings: FieldBindingMap; removedElementIds: string[] } {
  const validBindings: FieldBindingMap = {};
  const removedElementIds: string[] = [];
  const pageMap = new Map(doc.pages.map((p) => [p.id, p]));

  for (const [key, rule] of Object.entries(bindings)) {
    const page = pageMap.get(rule.pageId);
    const exists = Boolean(page && page.elements.some((el) => el.id === rule.elementId));
    if (exists) {
      validBindings[key] = rule;
    } else {
      removedElementIds.push(rule.elementId);
    }
  }

  return { validBindings, removedElementIds };
}
