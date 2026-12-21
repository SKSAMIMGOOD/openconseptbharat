/**
 * Design Studio — Smart Template Fields, Text Fitting & Lossless Template Switching
 *
 * Identifies template fields strictly by stable semantic identifiers
 * (`smartFieldKey`, `templateRole`, `placeholderRole`), never by comparing sample text.
 */

import type {
  DesignAsset,
  DesignDocument,
  DesignElement,
  DesignTemplateDefinition,
  ImageDesignElement,
  SmartFieldDefinition,
  TextDesignElement,
} from "../../types/design-studio.ts";
import { buildFontFallbackStack, detectScriptsInText } from "./multilingual.ts";
import { instantiateTemplate } from "./template-registry.ts";

const FIELD_META_MAP: Record<
  string,
  {
    label: string;
    type: "text" | "multiline" | "image";
    group: SmartFieldDefinition["group"];
    optional?: boolean;
    minFontSize?: number;
  }
> = {
  institutionName: { label: "School / Institution Name", type: "text", group: "institution", minFontSize: 11 },
  academicSession: { label: "Academic Session", type: "text", group: "institution", optional: true, minFontSize: 9 },
  schoolLogo: { label: "Institution Logo", type: "image", group: "institution", optional: true },
  projectHeading: { label: "Project Heading", type: "text", group: "project", minFontSize: 12 },
  practicalHeading: { label: "Practical Heading", type: "text", group: "project", minFontSize: 12 },
  subjectLine: { label: "Subject", type: "text", group: "project", minFontSize: 10 },
  topicLine: { label: "Project Topic", type: "multiline", group: "project", minFontSize: 10 },
  submissionDate: { label: "Submission Date", type: "text", group: "project", optional: true, minFontSize: 9 },
  studentName: { label: "Student Name", type: "text", group: "student", minFontSize: 9 },
  classLine: { label: "Class", type: "text", group: "student", minFontSize: 9 },
  sectionLine: { label: "Section", type: "text", group: "student", optional: true, minFontSize: 9 },
  rollNumber: { label: "Roll Number", type: "text", group: "student", minFontSize: 9 },
  registrationNumber: { label: "Registration Number", type: "text", group: "student", optional: true, minFontSize: 9 },
  studentPhoto: { label: "Student Photo", type: "image", group: "student", optional: true },
  submittedTo: { label: "Submitted To", type: "text", group: "submission", optional: true, minFontSize: 9 },
  teacherSignature: { label: "Teacher's Signature", type: "text", group: "submission", optional: true, minFontSize: 9 },
};

export function resolveElementSemanticKey(el: DesignElement): string | undefined {
  if (el.smartFieldKey) return el.smartFieldKey;
  if (el.type === "text" && el.templateRole) return el.templateRole;
  if (el.type === "image") {
    if (el.placeholderRole === "avatar") return "studentPhoto";
    if (el.placeholderRole === "logo") return "schoolLogo";
  }
  return undefined;
}

/**
 * Extracts grouped semantic smart fields from `doc.metadata.smartFields` or
 * directly from semantic element keys on the document's pages.
 */
export function extractSmartFields(doc: DesignDocument): SmartFieldDefinition[] {
  if (doc.metadata.smartFields && doc.metadata.smartFields.length > 0) {
    return doc.metadata.smartFields;
  }

  const byKey = new Map<string, SmartFieldDefinition>();

  for (const page of doc.pages) {
    for (const el of page.elements) {
      const key = resolveElementSemanticKey(el);
      if (!key) continue;

      const existing = byKey.get(key);
      if (existing) {
        if (!existing.elementIds.includes(el.id)) {
          existing.elementIds.push(el.id);
        }
        continue;
      }

      const meta = FIELD_META_MAP[key];
      if (!meta) {
        byKey.set(key, {
          key,
          label: el.name || key,
          type: el.type === "image" ? "image" : "text",
          group: "general",
          optional: true,
          elementIds: [el.id],
          minFontSize: 9,
        });
      } else {
        byKey.set(key, {
          key,
          label: meta.label,
          type: meta.type,
          group: meta.group,
          optional: meta.optional,
          required: !meta.optional,
          elementIds: [el.id],
          minFontSize: meta.minFontSize ?? 9,
        });
      }
    }
  }

  return Array.from(byKey.values());
}

export function getSmartFieldValue(doc: DesignDocument, fieldKey: string): string {
  for (const page of doc.pages) {
    for (const el of page.elements) {
      if (el.type === "text" && resolveElementSemanticKey(el) === fieldKey) {
        return el.text;
      }
    }
  }
  return doc.metadata.preservedFieldValues?.[fieldKey] || "";
}

export function isSmartFieldVisible(doc: DesignDocument, fieldKey: string): boolean {
  let found = false;
  for (const page of doc.pages) {
    for (const el of page.elements) {
      if (resolveElementSemanticKey(el) === fieldKey) {
        found = true;
        if (el.visible) return true;
      }
    }
  }
  return found ? false : true;
}

let cachedMeasureCtx: CanvasRenderingContext2D | null = null;

function getMeasurementContext(): CanvasRenderingContext2D | null {
  if (typeof document === "undefined") return null;
  if (!cachedMeasureCtx) {
    const canvas = document.createElement("canvas");
    cachedMeasureCtx = canvas.getContext("2d");
  }
  return cachedMeasureCtx;
}

/**
 * Measures text against an element's box and applies controlled font-size
 * reduction down to `minFontSize` (default 9 pt) without truncating text.
 */
export function fitTextToElementBounds(
  el: TextDesignElement,
  nextText: string,
  minFontSize: number = 9
): { fontSize: number; overflowWarning: string | null } {
  const baseFontSize = el.fontSize || 14;
  const maxWidth = Math.max(24, el.transform.width * (el.transform.scaleX ?? 1));
  const maxHeight = Math.max(14, el.transform.height * (el.transform.scaleY ?? 1));
  const lineHeightMult = el.lineHeight || 1.3;

  if (!nextText.trim()) {
    return { fontSize: baseFontSize, overflowWarning: null };
  }

  const measureFits = (fs: number): boolean => {
    const lineH = fs * lineHeightMult;
    const maxLines = Math.max(1, Math.floor(maxHeight / lineH));

    const ctx = getMeasurementContext();
    if (ctx) {
        const fontStack = buildFontFallbackStack(
          el.fontFamily || "Inter",
          detectScriptsInText(nextText)
        );
        ctx.font = `${el.fontStyle || "normal"} ${el.fontWeight || "normal"} ${fs}px ${fontStack}`;

        const paragraphs = nextText.split("\n");
        let totalLines = 0;
        for (const para of paragraphs) {
          if (!para.trim()) {
            totalLines += 1;
            continue;
          }
          const words = para.split(/\s+/);
          let currentLine = "";
          for (const word of words) {
            const candidate = currentLine ? `${currentLine} ${word}` : word;
            if (ctx.measureText(candidate).width <= maxWidth) {
              currentLine = candidate;
            } else {
              if (!currentLine && ctx.measureText(word).width > maxWidth) {
                return false;
              }
              totalLines += 1;
              currentLine = word;
            }
          }
          if (currentLine) totalLines += 1;
        }
        return totalLines <= maxLines;
    }

    // Pure Node fallback estimation
    const avgCharWidth = fs * 0.56;
    const charsPerLine = Math.max(4, Math.floor(maxWidth / avgCharWidth));
    const paragraphs = nextText.split("\n");
    let lines = 0;
    for (const p of paragraphs) {
      lines += Math.max(1, Math.ceil(p.length / charsPerLine));
    }
    return lines <= maxLines;
  };

  if (measureFits(baseFontSize)) {
    return { fontSize: baseFontSize, overflowWarning: null };
  }

  const floor = Math.max(8, Math.min(baseFontSize, minFontSize));
  for (let fs = baseFontSize - 0.5; fs >= floor; fs -= 0.5) {
    if (measureFits(fs)) {
      return { fontSize: Number(fs.toFixed(1)), overflowWarning: null };
    }
  }

  return {
    fontSize: floor,
    overflowWarning: `"${el.name}" text is long for its box at minimum ${floor} pt; consider shortening or resizing in Advanced Design.`,
  };
}

/**
 * Updates all canvas text elements linked to `fieldKey` with smart text fitting.
 */
export function updateSmartFieldValue(
  doc: DesignDocument,
  fieldKey: string,
  nextValue: string
): { document: DesignDocument; overflowWarning: string | null } {
  const fields = extractSmartFields(doc);
  const fieldDef = fields.find((f) => f.key === fieldKey);
  const minFs = fieldDef?.minFontSize ?? 9;
  let overflowWarning: string | null = null;

  const nextPages = doc.pages.map((page) => ({
    ...page,
    elements: page.elements.map((el) => {
      if (el.type !== "text" || resolveElementSemanticKey(el) !== fieldKey) {
        return el;
      }
      const textEl = el as TextDesignElement;
      const fitted = fitTextToElementBounds(textEl, nextValue, minFs);
      if (fitted.overflowWarning) {
        overflowWarning = fitted.overflowWarning;
      }
      return {
        ...textEl,
        text: nextValue,
        fontSize: fitted.fontSize,
        visible: doc.metadata.hideEmptyFields ? nextValue.trim().length > 0 : textEl.visible,
      };
    }),
  }));

  return {
    document: {
      ...doc,
      metadata: {
        ...doc.metadata,
        preservedFieldValues: {
          ...(doc.metadata.preservedFieldValues || {}),
          [fieldKey]: nextValue,
        },
        updatedAt: new Date().toISOString(),
      },
      pages: nextPages,
    },
    overflowWarning,
  };
}

/**
 * Shows or hides all elements linked to `fieldKey` without deleting them.
 */
export function toggleSmartFieldVisibility(
  doc: DesignDocument,
  fieldKey: string,
  visible: boolean
): DesignDocument {
  const nextPages = doc.pages.map((page) => ({
    ...page,
    elements: page.elements.map((el) => {
      if (resolveElementSemanticKey(el) === fieldKey) {
        return { ...el, visible };
      }
      // Also hide/show companion photo label when toggling studentPhoto
      if (
        fieldKey === "studentPhoto" &&
        el.type === "text" &&
        el.templateRole === "studentPhotoLabel"
      ) {
        return { ...el, visible };
      }
      return el;
    }),
  }));

  return {
    ...doc,
    pages: nextPages,
    metadata: { ...doc.metadata, updatedAt: new Date().toISOString() },
  };
}

/**
 * Applies or clears Hide Empty Fields across all optional smart fields.
 */
export function applyHideEmptyFields(
  doc: DesignDocument,
  hideEmpty: boolean
): DesignDocument {
  const fields = extractSmartFields(doc);
  const optionalKeys = new Set(fields.filter((f) => f.optional).map((f) => f.key));

  const nextPages = doc.pages.map((page) => ({
    ...page,
    elements: page.elements.map((el) => {
      const key = resolveElementSemanticKey(el);
      if (!key || !optionalKeys.has(key)) return el;
      if (!hideEmpty) {
        return { ...el, visible: true };
      }
      if (el.type === "text") {
        return { ...el, visible: el.text.trim().length > 0 };
      }
      if (el.type === "image") {
        return { ...el, visible: !el.isPlaceholder };
      }
      return el;
    }),
  }));

  return {
    ...doc,
    pages: nextPages,
    metadata: {
      ...doc.metadata,
      hideEmptyFields: hideEmpty,
      updatedAt: new Date().toISOString(),
    },
  };
}

/**
 * Unlinks a single element from Quick Edit smart-field synchronization.
 */
export function unlinkElementFromSmartField(
  doc: DesignDocument,
  pageId: string,
  elementId: string
): DesignDocument {
  return {
    ...doc,
    pages: doc.pages.map((p) =>
      p.id === pageId
        ? {
            ...p,
            elements: p.elements.map((el) =>
              el.id === elementId
                ? {
                    ...el,
                    smartFieldKey: undefined,
                    ...(el.type === "text" ? { templateRole: undefined } : {}),
                  }
                : el
            ),
          }
        : p
    ),
    metadata: { ...doc.metadata, updatedAt: new Date().toISOString() },
  };
}

/**
 * Checks whether the current document has user-added extra elements outside
 * the template's smart fields and managed borders.
 */
export function detectCustomAddedElements(doc: DesignDocument): number {
  let count = 0;
  for (const page of doc.pages) {
    for (const el of page.elements) {
      if (
        !resolveElementSemanticKey(el) &&
        el.decorationRole !== "page-border" &&
        el.decorationRole !== "corner-ornament" &&
        el.type !== "shape"
      ) {
        count += 1;
      }
    }
  }
  return count;
}

/**
 * Switches to `nextTemplate` while preserving all semantic field values and
 * uploaded photos/logos without copying old object coordinates.
 */
export function switchTemplatePreservingData(
  currentDoc: DesignDocument,
  nextTemplate: DesignTemplateDefinition
): DesignDocument {
  const newDoc = instantiateTemplate(nextTemplate);

  // 1. Collect all semantic text values (current + preserved)
  const textValues: Record<string, string> = {
    ...(currentDoc.metadata.preservedFieldValues || {}),
  };
  const uploadedAssets: Record<string, { asset: DesignAsset; fit: "contain" | "cover" | "fill" }> = {
    ...(currentDoc.metadata.preservedImageAssets || {}),
  };

  for (const page of currentDoc.pages) {
    for (const el of page.elements) {
      const key = resolveElementSemanticKey(el);
      if (!key) continue;
      if (el.type === "text") {
        textValues[key] = el.text;
      } else if (el.type === "image" && !el.isPlaceholder && currentDoc.assets[el.assetId]) {
        uploadedAssets[key] = {
          asset: currentDoc.assets[el.assetId],
          fit: el.fit,
        };
      }
    }
  }

  // 2. Apply collected values & uploaded images onto the new template's layout
  const nextAssets: Record<string, DesignAsset> = { ...newDoc.assets };
  const mappedPages = newDoc.pages.map((page) => ({
    ...page,
    elements: page.elements.map((el) => {
      const key = resolveElementSemanticKey(el);
      if (!key) return el;

      if (el.type === "text" && textValues[key] !== undefined) {
        const fitted = fitTextToElementBounds(el, textValues[key], 9);
        return {
          ...el,
          text: textValues[key],
          fontSize: fitted.fontSize,
        };
      }

      if (el.type === "image" && uploadedAssets[key]) {
        const { asset, fit } = uploadedAssets[key];
        nextAssets[asset.id] = asset;
        return {
          ...el,
          assetId: asset.id,
          isPlaceholder: false,
          fit,
        } as ImageDesignElement;
      }

      return el;
    }),
  }));

  return {
    ...newDoc,
    assets: nextAssets,
    pages: mappedPages,
    metadata: {
      ...newDoc.metadata,
      designLanguage: currentDoc.metadata.designLanguage,
      typingLanguage: currentDoc.metadata.typingLanguage,
      hideEmptyFields: currentDoc.metadata.hideEmptyFields,
      preservedFieldValues: textValues,
      preservedImageAssets: uploadedAssets,
      updatedAt: new Date().toISOString(),
    },
  };
}
