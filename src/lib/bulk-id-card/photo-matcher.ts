/**
 * Bulk ID Card Maker — Deterministic Photograph Matching Engine
 *
 * Strictly deterministic filename/path/identifier/name matching with:
 * - Preserved leading zeros in identifiers ("00241" != "241")
 * - NFC Unicode support (Bengali, Hindi, etc.)
 * - Zero substring auto-matching ("Rahul Das" != "Rahul Kumar Das")
 * - Strict ambiguity & cross-record conflict detection
 * - Preservation of user-confirmed manual assignments
 */

import type {
  BulkDataset,
  FieldBindingMap,
  PhotoAssetEntry,
  PhotoMatchAssignment,
  PhotoMatchingConfig,
} from "../../types/bulk-id-card";

const IMAGE_EXT_REGEX = /\.(jpe?g|png|webp)$/i;

export function stripImageExtension(name: string): string {
  return (name || "").trim().replace(IMAGE_EXT_REGEX, "");
}

/**
 * Normalizes a person name for Method A (Name matching).
 * Collapses spaces, underscores, and hyphens; never removes name components.
 */
export function normalizePersonNameKey(
  raw: string,
  caseSensitive: boolean = false
): string {
  const withoutExt = stripImageExtension(raw).normalize("NFC");
  const collapsed = withoutExt
    .replace(/[_\-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return caseSensitive ? collapsed : collapsed.toLowerCase();
}

/**
 * Normalizes a unique identifier for Method B (ID / Roll No matching).
 * Preserves leading zeros and meaningful punctuation (e.g. "EMP-0042").
 */
export function normalizeIdentifierKey(
  raw: string,
  caseSensitive: boolean = false
): string {
  const trimmed = (raw || "").trim().normalize("NFC");
  return caseSensitive ? trimmed : trimmed.toLowerCase();
}

/**
 * Normalizes a filename or relative path for Method C (Explicit filename matching).
 */
export function normalizeFilenamePathKey(
  raw: string,
  caseSensitive: boolean = false
): string {
  const cleaned = (raw || "")
    .trim()
    .replace(/\\/g, "/")
    .replace(/^\.?\//, "")
    .normalize("NFC");
  return caseSensitive ? cleaned : cleaned.toLowerCase();
}

/**
 * Returns true if the master bindings include at least one dynamic photo target.
 */
export function hasDynamicPhotoTargets(bindings: FieldBindingMap): boolean {
  return Object.values(bindings).some(
    (rule) =>
      rule.bindingType === "dynamic-photo" ||
      rule.bindingType === "shape-photo-placeholder"
  );
}

interface PhotoLookupIndexes {
  byExactPath: Map<string, PhotoAssetEntry[]>;
  byExactFileName: Map<string, PhotoAssetEntry[]>;
  byIdentifierBase: Map<string, PhotoAssetEntry[]>;
  byPersonName: Map<string, PhotoAssetEntry[]>;
}

function buildPhotoLookupIndexes(
  photos: Record<string, PhotoAssetEntry>,
  caseSensitive: boolean
): PhotoLookupIndexes {
  const byExactPath = new Map<string, PhotoAssetEntry[]>();
  const byExactFileName = new Map<string, PhotoAssetEntry[]>();
  const byIdentifierBase = new Map<string, PhotoAssetEntry[]>();
  const byPersonName = new Map<string, PhotoAssetEntry[]>();

  const push = (map: Map<string, PhotoAssetEntry[]>, key: string, entry: PhotoAssetEntry) => {
    if (!key) return;
    const arr = map.get(key) || [];
    arr.push(entry);
    map.set(key, arr);
  };

  for (const entry of Object.values(photos)) {
    if (entry.validationStatus === "invalid") continue;

    if (entry.relativePath) {
      push(byExactPath, normalizeFilenamePathKey(entry.relativePath, caseSensitive), entry);
    }
    push(byExactFileName, normalizeFilenamePathKey(entry.fileName, caseSensitive), entry);

    const baseIdKey = normalizeIdentifierKey(
      stripImageExtension(entry.fileName),
      caseSensitive
    );
    push(byIdentifierBase, baseIdKey, entry);

    const nameKey = normalizePersonNameKey(entry.fileName, caseSensitive);
    push(byPersonName, nameKey, entry);
  }

  return { byExactPath, byExactFileName, byIdentifierBase, byPersonName };
}

function matchByExplicitFilename(
  rawValue: string,
  indexes: PhotoLookupIndexes,
  caseSensitive: boolean
): { candidates: PhotoAssetEntry[]; ambiguous: boolean } {
  const norm = normalizeFilenamePathKey(rawValue, caseSensitive);
  if (!norm) return { candidates: [], ambiguous: false };

  // 1. Relative path match if user value includes "/"
  if (norm.includes("/")) {
    const pathHits = indexes.byExactPath.get(norm) || [];
    return { candidates: pathHits, ambiguous: pathHits.length > 1 };
  }

  // 2. If spreadsheet value includes an explicit image extension, respect it strictly
  if (IMAGE_EXT_REGEX.test(norm)) {
    const exactHits = indexes.byExactFileName.get(norm) || [];
    return { candidates: exactHits, ambiguous: exactHits.length > 1 };
  }

  // 3. Controlled basename fallback only when spreadsheet value has no extension
  const baseKey = normalizeIdentifierKey(norm, caseSensitive);
  const baseHits = indexes.byIdentifierBase.get(baseKey) || [];
  return { candidates: baseHits, ambiguous: baseHits.length > 1 };
}

export interface PhotoMatchingResult {
  assignments: Record<string, PhotoMatchAssignment>;
  unusedPhotoIds: string[];
  summary: {
    matchedAuto: number;
    matchedManual: number;
    missing: number;
    ambiguous: number;
    conflicting: number;
    unusedPhotos: number;
  };
}

/**
 * Runs deterministic photograph matching across all dataset records.
 * Preserves existing manual assignments unless their photo was removed.
 */
export function runDeterministicPhotoMatching(
  dataset: BulkDataset,
  photos: Record<string, PhotoAssetEntry>,
  config: PhotoMatchingConfig,
  existingAssignments: Record<string, PhotoMatchAssignment> = {}
): PhotoMatchingResult {
  const indexes = buildPhotoLookupIndexes(photos, config.caseSensitive);
  const assignments: Record<string, PhotoMatchAssignment> = {};

  const mode = config.mode || "priority";
  const useFilename =
    (mode === "filename" || (mode === "priority" && config.enableFilename !== false)) &&
    Boolean(config.filenameColumnId);
  const useIdentifier =
    (mode === "identifier" || (mode === "priority" && config.enableIdentifier !== false)) &&
    Boolean(config.identifierColumnId);
  const useName =
    (mode === "name" || (mode === "priority" && config.enableName !== false)) &&
    Boolean(config.nameColumnId);

  // Track auto-assigned photoId -> recordIds to detect cross-record photo collisions
  const autoPhotoToRecords = new Map<string, string[]>();

  for (const record of dataset.records) {
    const prev = existingAssignments[record.id];

    // 1. Preserve user-confirmed manual assignment
    if (prev && prev.status === "manual" && prev.photoAssetId) {
      if (photos[prev.photoAssetId]) {
        assignments[record.id] = { ...prev };
        continue;
      }
      // Assigned photo was removed from collection -> mark missing
      assignments[record.id] = {
        recordId: record.id,
        status: "missing",
      };
      continue;
    }

    type MethodHit = {
      method: "filename" | "identifier" | "name";
      candidates: PhotoAssetEntry[];
    };
    const methodHits: MethodHit[] = [];

    if (useFilename && config.filenameColumnId) {
      const val = record.cells[config.filenameColumnId] || "";
      const res = matchByExplicitFilename(val, indexes, config.caseSensitive);
      if (res.candidates.length > 0) {
        methodHits.push({ method: "filename", candidates: res.candidates });
      }
    }

    if (useIdentifier && config.identifierColumnId) {
      const val = record.cells[config.identifierColumnId] || "";
      const idKey = normalizeIdentifierKey(val, config.caseSensitive);
      const hits = idKey ? indexes.byIdentifierBase.get(idKey) || [] : [];
      if (hits.length > 0) {
        methodHits.push({ method: "identifier", candidates: hits });
      }
    }

    if (useName && config.nameColumnId) {
      const val = record.cells[config.nameColumnId] || "";
      const nameKey = normalizePersonNameKey(val, config.caseSensitive);
      const hits = nameKey ? indexes.byPersonName.get(nameKey) || [] : [];
      if (hits.length > 0) {
        methodHits.push({ method: "name", candidates: hits });
      }
    }

    if (methodHits.length === 0) {
      assignments[record.id] = {
        recordId: record.id,
        status: "missing",
      };
      continue;
    }

    // Check highest-priority method first
    const primary = methodHits[0];
    if (primary.candidates.length > 1) {
      assignments[record.id] = {
        recordId: record.id,
        status: "ambiguous",
        candidateAssetIds: primary.candidates.map((c) => c.id),
      };
      continue;
    }

    // Check if another enabled method conflicts with a DIFFERENT photo
    const primaryPhoto = primary.candidates[0];
    const allDistinctIds = new Set<string>();
    for (const mh of methodHits) {
      for (const c of mh.candidates) {
        allDistinctIds.add(c.id);
      }
    }

    if (allDistinctIds.size > 1) {
      assignments[record.id] = {
        recordId: record.id,
        status: "conflicting",
        candidateAssetIds: Array.from(allDistinctIds),
      };
      continue;
    }

    const status =
      primary.method === "filename"
        ? "matched-filename"
        : primary.method === "identifier"
          ? "matched-id"
          : "matched-name";

    assignments[record.id] = {
      recordId: record.id,
      status,
      photoAssetId: primaryPhoto.id,
      matchedBy: primary.method,
    };

    const list = autoPhotoToRecords.get(primaryPhoto.id) || [];
    list.push(record.id);
    autoPhotoToRecords.set(primaryPhoto.id, list);
  }

  // Flag cross-record conflicts where multiple records auto-matched the same photo
  autoPhotoToRecords.forEach((recIds, photoId) => {
    if (recIds.length > 1) {
      for (const recId of recIds) {
        assignments[recId] = {
          recordId: recId,
          status: "conflicting",
          candidateAssetIds: [photoId],
          conflictingRecordIds: recIds.filter((id) => id !== recId),
        };
      }
    }
  });

  // Compute unused photos & summary
  const usedPhotoIds = new Set<string>();
  let matchedAuto = 0;
  let matchedManual = 0;
  let missing = 0;
  let ambiguous = 0;
  let conflicting = 0;

  for (const a of Object.values(assignments)) {
    if (a.photoAssetId) usedPhotoIds.add(a.photoAssetId);
    if (
      a.status === "matched-filename" ||
      a.status === "matched-id" ||
      a.status === "matched-name"
    ) {
      matchedAuto++;
    } else if (a.status === "manual") {
      matchedManual++;
    } else if (a.status === "missing" || a.status === "unmatched") {
      missing++;
    } else if (a.status === "ambiguous") {
      ambiguous++;
    } else if (a.status === "conflicting") {
      conflicting++;
    }
  }

  const unusedPhotoIds = Object.keys(photos).filter((id) => !usedPhotoIds.has(id));

  return {
    assignments,
    unusedPhotoIds,
    summary: {
      matchedAuto,
      matchedManual,
      missing,
      ambiguous,
      conflicting,
      unusedPhotos: unusedPhotoIds.length,
    },
  };
}
