/**
 * Bulk ID Card Maker — Sidecar Binding, Auto-Mapping & Materialization Engine
 *
 * Pure, deterministic functions for:
 * 1. Safe single-column and composite multi-column text resolution (zero eval/HTML).
 * 2. Conservative automatic mapping suggestions using normalized aliases.
 * 3. Binding validation against the current master DesignDocument & BulkDataset.
 * 4. Lazy, immutable personalized DesignDocument materialization via cloneDesignDocument.
 */

import type {
  DesignAsset,
  DesignDocument,
  DesignElement,
  ImageCropRect,
  ImageDesignElement,
  TextDesignElement,
} from "../../types/design-studio";
import type {
  BulkColumn,
  BulkDataset,
  BulkRecord,
  BulkRecordOverride,
  BulkValidationIssue,
  CompositeTextSegment,
  FieldBindingMap,
  FieldBindingRule,
  PhotoPositionOverride,
} from "../../types/bulk-id-card";
import { cloneDesignDocument } from "../design-studio/template-foundation.ts";

/**
 * Normalizes a label or header for conservative semantic comparison.
 */
export function normalizeMatchToken(input: string): string {
  return (input || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function applyTextTransform(
  value: string,
  transform?: "none" | "uppercase" | "lowercase" | "capitalize"
): string {
  if (!value || !transform || transform === "none") return value;
  if (transform === "uppercase") return value.toUpperCase();
  if (transform === "lowercase") return value.toLowerCase();
  if (transform === "capitalize") {
    return value.replace(/\b\w/g, (ch) => ch.toUpperCase());
  }
  return value;
}

function sanitizeCellString(raw: unknown): string {
  if (raw === undefined || raw === null) return "";
  if (typeof raw === "number" && Number.isNaN(raw)) return "";
  return String(raw);
}

/**
 * Resolves a single-column text binding for a record.
 * Never returns "undefined", "null", or "NaN".
 */
export function resolveSingleColumnText(
  record: BulkRecord,
  rule: FieldBindingRule,
  originalText: string
): string {
  const fmt = rule.textFormatting;
  const raw = rule.columnId ? sanitizeCellString(record.cells[rule.columnId]) : "";
  const cleaned = fmt?.trimWhitespace ? raw.trim() : raw;

  if (cleaned === "") {
    const policy = fmt?.emptyValuePolicy ?? "blank";
    if (policy === "keep-placeholder") return originalText;
    if (policy === "fallback") return fmt?.fallbackText ?? "";
    return "";
  }

  return applyTextTransform(cleaned, fmt?.textTransform);
}

/**
 * Resolves a composite multi-column text binding using structured segments.
 * Treats all spreadsheet values as literal plain text (no eval, no HTML).
 */
export function resolveCompositeText(
  record: BulkRecord,
  rule: FieldBindingRule,
  originalText: string = ""
): string {
  const segments: CompositeTextSegment[] = rule.compositeSegments || [];
  if (segments.length === 0) {
    return originalText;
  }

  const fmt = rule.textFormatting;
  let combined = "";
  const lineHasColumn: boolean[] = [false];
  const lineHasNonEmptyColumn: boolean[] = [false];

  for (const seg of segments) {
    if (seg.kind === "text") {
      const parts = seg.text.split("\n");
      for (let i = 0; i < parts.length; i++) {
        if (i > 0) {
          combined += "\n";
          lineHasColumn.push(false);
          lineHasNonEmptyColumn.push(false);
        }
        combined += parts[i];
      }
    } else if (seg.kind === "column") {
      const raw = sanitizeCellString(record.cells[seg.columnId]);
      const val = fmt?.trimWhitespace ? raw.trim() : raw;
      const lineIdx = lineHasColumn.length - 1;
      lineHasColumn[lineIdx] = true;
      if (val !== "") {
        lineHasNonEmptyColumn[lineIdx] = true;
      }
      const transformed = applyTextTransform(val, fmt?.textTransform);
      const parts = transformed.split("\n");
      for (let i = 0; i < parts.length; i++) {
        if (i > 0) {
          combined += "\n";
          lineHasColumn.push(true);
          lineHasNonEmptyColumn.push(val !== "");
        }
        combined += parts[i];
      }
    }
  }

  if (fmt?.omitEmptyLines) {
    const lines = combined.split("\n");
    const filtered = lines.filter((_, idx) => {
      if (!lineHasColumn[idx]) return true; // Keep purely static lines
      return lineHasNonEmptyColumn[idx];
    });
    return filtered.join("\n");
  }

  return combined;
}

/**
 * Alias groups used strictly as conservative hints for automatic mapping suggestions.
 * Never mandatory; uncertain or ambiguous matches are left unmapped.
 */
const ALIAS_GROUPS: readonly string[][] = [
  ["name", "full name", "student name", "employee name", "attendee name", "doctor name", "staff name", "member name"],
  ["id", "id no", "id number", "roll no", "roll number", "employee id", "emp id", "reg no", "registration number", "badge id"],
  ["institute", "institution", "school", "school name", "college", "college name", "university", "company", "company name", "organization", "org", "hospital", "hospital name"],
  ["department", "dept", "division", "wing"],
  ["course", "degree", "program", "branch", "stream", "class"],
  ["section", "sec", "batch", "semester"],
  ["designation", "job title", "role", "title", "position"],
  ["blood group", "blood", "blood grp"],
  ["valid", "validity", "valid thru", "valid until", "expiry", "expires"],
  ["phone", "mobile", "contact", "emergency contact", "tel"],
  ["email", "e mail", "mail"],
  ["address", "location", "city"],
];

function findAliasGroupIndex(normalizedText: string): number {
  for (let i = 0; i < ALIAS_GROUPS.length; i++) {
    if (ALIAS_GROUPS[i].some((alias) => normalizedText === alias || normalizedText.includes(alias))) {
      return i;
    }
  }
  return -1;
}

/**
 * Conservatively suggests dynamic text bindings for unmapped TextDesignElements.
 * Never overwrites user-confirmed or existing non-static bindings.
 * Never auto-selects when multiple columns tie (ambiguous).
 */
export function suggestFieldBindings(
  doc: DesignDocument,
  dataset: BulkDataset,
  existingBindings: FieldBindingMap
): {
  bindings: FieldBindingMap;
  suggestedCount: number;
} {
  const nextBindings: FieldBindingMap = { ...existingBindings };
  let suggestedCount = 0;

  if (!dataset.columns.length) {
    return { bindings: nextBindings, suggestedCount: 0 };
  }

  for (const page of doc.pages) {
    for (const el of page.elements) {
      if (el.type !== "text") continue;

      const existing = nextBindings[el.id];
      if (existing && (existing.userConfirmed || existing.bindingType !== "static")) {
        continue;
      }

      const normElName = normalizeMatchToken(el.name);
      if (!normElName || normElName === "photo label" || normElName === "text box") {
        continue;
      }

      let bestCol: BulkColumn | null = null;
      let bestScore = 0;
      let tieCount = 0;

      const elGroup = findAliasGroupIndex(normElName);

      for (const col of dataset.columns) {
        const normCol = normalizeMatchToken(col.header || col.displayLabel);
        if (!normCol) continue;

        let score = 0;
        if (normElName === normCol) {
          score = 100;
        } else if (
          normElName.length >= 3 &&
          normCol.length >= 3 &&
          (normElName.includes(normCol) || normCol.includes(normElName))
        ) {
          score = 70;
        } else if (elGroup !== -1 && findAliasGroupIndex(normCol) === elGroup) {
          score = 60;
        }

        if (score > bestScore) {
          bestScore = score;
          bestCol = col;
          tieCount = 1;
        } else if (score > 0 && score === bestScore) {
          tieCount += 1;
        }
      }

      // Only accept strong, unambiguous matches
      if (bestCol && bestScore >= 60 && tieCount === 1) {
        nextBindings[el.id] = {
          id: `bind-${el.id}`,
          pageId: page.id,
          elementId: el.id,
          bindingType: "single-column",
          columnId: bestCol.id,
          textFormatting: {
            emptyValuePolicy: "blank",
          },
          userConfirmed: false,
        };
        suggestedCount += 1;
      }
    }
  }

  return { bindings: nextBindings, suggestedCount };
}

/**
 * Validates all sidecar bindings against the current master DesignDocument and BulkDataset.
 */
export function validateFieldBindings(
  doc: DesignDocument,
  dataset: BulkDataset | null,
  bindings: FieldBindingMap
): BulkValidationIssue[] {
  const issues: BulkValidationIssue[] = [];
  const pageMap = new Map(doc.pages.map((p) => [p.id, p]));
  const colIds = new Set((dataset?.columns || []).map((c) => c.id));

  for (const rule of Object.values(bindings)) {
    const page = pageMap.get(rule.pageId);
    if (!page) {
      issues.push({
        id: `val-page-${rule.id}`,
        severity: "error",
        code: "STALE_PAGE_BINDING",
        message: `Binding references a page that no longer exists in the master design.`,
        pageId: rule.pageId,
        elementId: rule.elementId,
      });
      continue;
    }

    const element = page.elements.find((e) => e.id === rule.elementId);
    if (!element) {
      issues.push({
        id: `val-el-${rule.id}`,
        severity: "error",
        code: "STALE_ELEMENT_BINDING",
        message: `Binding references a deleted element on "${page.name}".`,
        pageId: rule.pageId,
        elementId: rule.elementId,
      });
      continue;
    }

    if (rule.bindingType === "static") continue;

    if (rule.bindingType === "single-column") {
      if (element.type !== "text") {
        issues.push({
          id: `val-incompat-${rule.id}`,
          severity: "error",
          code: "INCOMPATIBLE_BINDING",
          message: `Element "${element.name}" is not a text element.`,
          pageId: rule.pageId,
          elementId: rule.elementId,
        });
      } else if (!rule.columnId || (dataset && !colIds.has(rule.columnId))) {
        issues.push({
          id: `val-col-${rule.id}`,
          severity: "error",
          code: "MISSING_COLUMN",
          message: `Text element "${element.name}" is bound to a missing spreadsheet column.`,
          pageId: rule.pageId,
          elementId: rule.elementId,
          columnId: rule.columnId,
        });
      }
    } else if (rule.bindingType === "multi-column-template") {
      if (element.type !== "text") {
        issues.push({
          id: `val-incompat-${rule.id}`,
          severity: "error",
          code: "INCOMPATIBLE_BINDING",
          message: `Element "${element.name}" is not a text element.`,
          pageId: rule.pageId,
          elementId: rule.elementId,
        });
      } else {
        const segs = rule.compositeSegments || [];
        const colSegs = segs.filter(
          (s): s is Extract<CompositeTextSegment, { kind: "column" }> => s.kind === "column"
        );
        if (segs.length === 0) {
          issues.push({
            id: `val-comp-empty-${rule.id}`,
            severity: "error",
            code: "INVALID_COMPOSITE_TOKEN",
            message: `Composite text element "${element.name}" has no content segments.`,
            pageId: rule.pageId,
            elementId: rule.elementId,
          });
        } else if (dataset) {
          for (const seg of colSegs) {
            if (!colIds.has(seg.columnId)) {
              issues.push({
                id: `val-comp-col-${rule.id}-${seg.id}`,
                severity: "error",
                code: "MISSING_COLUMN",
                message: `Composite element "${element.name}" references a missing spreadsheet column.`,
                pageId: rule.pageId,
                elementId: rule.elementId,
                columnId: seg.columnId,
              });
            }
          }
        }
      }
    } else if (rule.bindingType === "dynamic-photo") {
      if (element.type !== "image") {
        issues.push({
          id: `val-photo-img-${rule.id}`,
          severity: "error",
          code: "INVALID_PHOTO_TARGET",
          message: `Element "${element.name}" is not an image element.`,
          pageId: rule.pageId,
          elementId: rule.elementId,
        });
      }
    } else if (rule.bindingType === "shape-photo-placeholder") {
      if (element.type !== "shape" || element.shapeType !== "rect") {
        issues.push({
          id: `val-photo-shape-${rule.id}`,
          severity: "error",
          code: "INVALID_PHOTO_TARGET",
          message: `Element "${element.name}" is not a rectangular shape placeholder.`,
          pageId: rule.pageId,
          elementId: rule.elementId,
        });
      }
    }
  }

  return issues;
}

/**
 * Non-destructive heuristic check for whether dynamic text may overflow its bounding box.
 */
export function estimateTextOverflowWarning(
  el: TextDesignElement,
  resolvedText: string
): string | null {
  if (!resolvedText) return null;
  const boxWidth = el.transform.width * (el.transform.scaleX || 1);
  const boxHeight = el.transform.height * (el.transform.scaleY || 1);
  const fontSize = Math.max(4, el.fontSize);
  const lineHeightPt = fontSize * (el.lineHeight || 1.25);

  const avgCharWidth = fontSize * 0.56 + (el.letterSpacing || 0);
  const charsPerLine = Math.max(1, Math.floor(boxWidth / avgCharWidth));

  const explicitLines = resolvedText.split("\n");
  let estimatedVisualLines = 0;
  for (const line of explicitLines) {
    estimatedVisualLines += Math.max(1, Math.ceil(line.length / charsPerLine));
  }

  const neededHeight = estimatedVisualLines * lineHeightPt;
  if (neededHeight > boxHeight * 1.15) {
    return `Text may overflow "${el.name}" (${estimatedVisualLines} lines vs ${Math.round(boxHeight)}pt height).`;
  }
  return null;
}

/**
 * Returns an effective BulkRecord with individual fieldOverrides applied,
 * without mutating the original dataset record.
 */
export function getEffectiveRecord(
  record: BulkRecord,
  override?: BulkRecordOverride
): BulkRecord {
  if (!override?.fieldOverrides || Object.keys(override.fieldOverrides).length === 0) {
    return record;
  }
  return {
    ...record,
    cells: {
      ...record.cells,
      ...override.fieldOverrides,
    },
  };
}

/**
 * Computes a source-image ImageCropRect from normalized zoom (1..3) and pan (-1..1).
 * Returns undefined when default (zoom <= 1 and offsetX === 0 and offsetY === 0).
 */
export function computePhotoCropRect(
  imgWidth: number,
  imgHeight: number,
  boxWidth: number,
  boxHeight: number,
  pos?: PhotoPositionOverride
): ImageCropRect | undefined {
  if (!pos || imgWidth <= 0 || imgHeight <= 0 || boxWidth <= 0 || boxHeight <= 0) {
    return undefined;
  }
  const zoom = Math.max(1, Math.min(3, pos.zoom || 1));
  const offsetX = Math.max(-1, Math.min(1, pos.offsetX || 0));
  const offsetY = Math.max(-1, Math.min(1, pos.offsetY || 0));

  if (zoom <= 1 && offsetX === 0 && offsetY === 0) {
    return undefined;
  }

  // Base crop matching box aspect ratio if "cover", else full image
  const imgAspect = imgWidth / imgHeight;
  const boxAspect = boxWidth / boxHeight;

  let baseW = imgWidth;
  let baseH = imgHeight;
  if (pos.fit === "cover") {
    if (imgAspect > boxAspect) {
      baseW = imgHeight * boxAspect;
      baseH = imgHeight;
    } else {
      baseW = imgWidth;
      baseH = imgWidth / boxAspect;
    }
  }

  const cropW = Math.max(1, Math.round(baseW / zoom));
  const cropH = Math.max(1, Math.round(baseH / zoom));
  const maxShiftX = Math.max(0, (imgWidth - cropW) / 2);
  const maxShiftY = Math.max(0, (imgHeight - cropH) / 2);

  const centerX = imgWidth / 2 + offsetX * maxShiftX;
  const centerY = imgHeight / 2 + offsetY * maxShiftY;

  const x = Math.max(0, Math.min(imgWidth - cropW, Math.round(centerX - cropW / 2)));
  const y = Math.max(0, Math.min(imgHeight - cropH, Math.round(centerY - cropH / 2)));

  return { x, y, width: cropW, height: cropH };
}

/**
 * Lazily materializes a personalized DesignDocument for a single BulkRecord
 * without mutating the master DesignDocument or original spreadsheet record.
 */
export function materializeCardDocument(
  masterDoc: DesignDocument,
  record: BulkRecord,
  bindings: FieldBindingMap,
  override?: BulkRecordOverride,
  resolvedAssets?: Record<string, DesignAsset>,
  resolvedPhotoAssetId?: string | null
): DesignDocument {
  const cloned = cloneDesignDocument(masterDoc);
  const effectiveRecord = getEffectiveRecord(record, override);

  if (resolvedAssets) {
    cloned.assets = {
      ...cloned.assets,
      ...resolvedAssets,
    };
  }

  const effectivePhotoAssetId =
    override?.photoAssetIdOverride !== undefined
      ? override.photoAssetIdOverride
      : resolvedPhotoAssetId;

  const resolvedPhotoAsset = effectivePhotoAssetId
    ? cloned.assets[effectivePhotoAssetId]
    : undefined;

  // Collect hint element IDs to hide when a photo is resolved
  const hiddenHintIds = new Set<string>();
  if (effectivePhotoAssetId) {
    for (const rule of Object.values(bindings)) {
      if (
        (rule.bindingType === "dynamic-photo" ||
          rule.bindingType === "shape-photo-placeholder") &&
        rule.photoConfig?.hideHintElementId
      ) {
        hiddenHintIds.add(rule.photoConfig.hideHintElementId);
      }
    }
  }

  cloned.pages = cloned.pages.map((page) => {
    const nextElements: DesignElement[] = page.elements.map((el) => {
      if (hiddenHintIds.has(el.id)) {
        return { ...el, visible: false };
      }

      const rule = bindings[el.id];

      // 1. Text overrides & text bindings
      if (el.type === "text") {
        if (override && override.textOverrides[el.id] !== undefined) {
          return {
            ...el,
            text: sanitizeCellString(override.textOverrides[el.id]),
          };
        }

        if (!rule || rule.bindingType === "static") {
          return el;
        }

        if (rule.bindingType === "single-column") {
          return {
            ...el,
            text: resolveSingleColumnText(effectiveRecord, rule, el.text),
          };
        }

        if (rule.bindingType === "multi-column-template") {
          return {
            ...el,
            text: resolveCompositeText(effectiveRecord, rule, el.text),
          };
        }

        return el;
      }

      // 2. Image element photo target
      if (
        el.type === "image" &&
        rule?.bindingType === "dynamic-photo" &&
        effectivePhotoAssetId
      ) {
        const fit = override?.photoPositionOverride?.fit || rule.photoConfig?.fit || el.fit;
        const cropRect = resolvedPhotoAsset
          ? computePhotoCropRect(
              resolvedPhotoAsset.width,
              resolvedPhotoAsset.height,
              el.transform.width,
              el.transform.height,
              override?.photoPositionOverride
            )
          : el.cropRect;

        return {
          ...el,
          assetId: effectivePhotoAssetId,
          fit,
          cropRect,
          borderRadius: rule.photoConfig?.borderRadius ?? el.borderRadius,
        };
      }

      // 3. Shape-based photo placeholder target (converts to ImageDesignElement only when photo is resolved)
      if (
        el.type === "shape" &&
        rule?.bindingType === "shape-photo-placeholder" &&
        effectivePhotoAssetId
      ) {
        const fit = override?.photoPositionOverride?.fit || rule.photoConfig?.fit || "cover";
        const cropRect = resolvedPhotoAsset
          ? computePhotoCropRect(
              resolvedPhotoAsset.width,
              resolvedPhotoAsset.height,
              el.transform.width,
              el.transform.height,
              override?.photoPositionOverride
            )
          : undefined;

        const imgEl: ImageDesignElement = {
          id: el.id,
          name: el.name,
          type: "image",
          assetId: effectivePhotoAssetId,
          fit,
          cropRect,
          borderRadius: rule.photoConfig?.borderRadius ?? el.cornerRadius,
          placeholderRole: "avatar",
          opacity: el.opacity,
          locked: el.locked,
          visible: el.visible,
          zIndex: el.zIndex,
          transform: { ...el.transform },
        };
        return imgEl;
      }

      return el;
    });

    return {
      ...page,
      elements: nextElements,
    };
  });

  return cloned;
}
