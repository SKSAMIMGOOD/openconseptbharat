/**
 * Design Studio — Letterhead Organization Details & Two-Way Sync Engine
 *
 * Pure, deterministic helpers that map organization fields, logo assets,
 * brand colors, and optional field visibility directly onto the DesignDocument
 * using stable `smartFieldKey` and `themeRole` identifiers.
 *
 * DesignDocument remains the 100% authoritative source of truth so Undo/Redo,
 * canvas editing, multi-format resizing, and template switching stay synchronized.
 */

import type {
  DesignAsset,
  DesignDocument,
  DesignElement,
  DesignTemplateDefinition,
  ImageDesignElement,
  TextDesignElement,
} from "../../types/design-studio.ts";
import { createImageElement } from "./template-foundation.ts";
import { adaptLetterheadTemplateDocument } from "./letterhead-layout-adapter.ts";
import { fitTextToElementBounds, resolveElementSemanticKey } from "./smart-fields.ts";
import { getTemplateById, instantiateTemplate } from "./template-registry.ts";

export interface LetterheadOrganizationState {
  organizationName: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  registrationNumber: string;
  gstin: string;
  additionalContact: string;
  referenceNumber: string;
  date: string;
}

export type LetterheadOptionalFieldKey =
  | "logo"
  | "tagline"
  | "address"
  | "phone"
  | "email"
  | "website"
  | "referenceNumber"
  | "date"
  | "registrationNumber"
  | "gstin";

const META_KEYS = {
  phone: "lh_phone",
  email: "lh_email",
  website: "lh_website",
  registrationNumber: "lh_regNo",
  gstin: "lh_gstin",
  additionalContact: "lh_additionalContact",
  footerSyncedFromCanvas: "lh_footerRaw",
  visPhone: "lh_vis_phone",
  visEmail: "lh_vis_email",
  visWebsite: "lh_vis_website",
  visRegNo: "lh_vis_registrationNumber",
  visGstin: "lh_vis_gstin",
} as const;

/**
 * Finds the first canvas element matching a semantic `smartFieldKey`.
 */
export function findElementBySmartKey(
  doc: DesignDocument,
  key: string
): DesignElement | undefined {
  for (const page of doc.pages) {
    const found = page.elements.find((el) => resolveElementSemanticKey(el) === key);
    if (found) return found;
  }
  return undefined;
}

/**
 * Checks whether a mapped semantic element currently exists on the canvas
 * (i.e. was not manually deleted by the user).
 */
export function hasMappedElement(doc: DesignDocument, key: string): boolean {
  return Boolean(findElementBySmartKey(doc, key));
}

/**
 * Reads structured LetterheadOrganizationState directly from the DesignDocument
 * (canvas elements + preserved metadata), ensuring Canvas -> Panel sync.
 */
export function readOrganizationState(doc: DesignDocument): LetterheadOrganizationState {
  const preserved = doc.metadata.preservedFieldValues || {};
  const getCanvasText = (key: string): string => {
    const el = findElementBySmartKey(doc, key);
    if (el && el.type === "text") return el.text;
    return "";
  };

  // Parse defaults from footerContact if structured metadata hasn't been set yet
  const footerText = getCanvasText("footerContact");
  let parsedPhone = preserved[META_KEYS.phone] ?? "";
  let parsedEmail = preserved[META_KEYS.email] ?? "";
  let parsedWebsite = preserved[META_KEYS.website] ?? "";
  const parsedReg = preserved[META_KEYS.registrationNumber] ?? "";
  const parsedGstin = preserved[META_KEYS.gstin] ?? "";
  const parsedAdditional = preserved[META_KEYS.additionalContact] ?? "";

  if (
    preserved[META_KEYS.phone] === undefined &&
    preserved[META_KEYS.email] === undefined &&
    footerText
  ) {
    const phoneMatch = footerText.match(/Phone:\s*([^|\n]+)/i);
    if (phoneMatch) parsedPhone = phoneMatch[1].trim();
    const emailMatch = footerText.match(/Email:\s*([^|\n]+)/i);
    if (emailMatch) parsedEmail = emailMatch[1].trim();
    const webMatch = footerText.match(/(?:Web(?:site)?:\s*)?(https?:\/\/[^\s|]+|www\.[^\s|]+)/i);
    if (webMatch) parsedWebsite = webMatch[1].trim();
  }

  return {
    organizationName: getCanvasText("organizationName"),
    tagline: getCanvasText("tagline"),
    address: getCanvasText("address"),
    phone: parsedPhone,
    email: parsedEmail,
    website: parsedWebsite,
    registrationNumber: parsedReg,
    gstin: parsedGstin,
    additionalContact: parsedAdditional,
    referenceNumber: getCanvasText("referenceNumber"),
    date: getCanvasText("date"),
  };
}

/**
 * Reads visibility state for an optional field.
 */
export function isOptionalFieldVisible(
  doc: DesignDocument,
  field: LetterheadOptionalFieldKey
): boolean {
  const preserved = doc.metadata.preservedFieldValues || {};
  switch (field) {
    case "logo": {
      const uploadedLogo = findElementBySmartKey(doc, "letterheadLogo");
      if (uploadedLogo) return uploadedLogo.visible;
      const box = findElementBySmartKey(doc, "logoPlaceholder");
      return box ? box.visible : false;
    }
    case "tagline":
    case "address":
    case "referenceNumber":
    case "date": {
      const el = findElementBySmartKey(doc, field);
      return el ? el.visible : false;
    }
    case "phone":
      return preserved[META_KEYS.visPhone] !== "false";
    case "email":
      return preserved[META_KEYS.visEmail] !== "false";
    case "website":
      return preserved[META_KEYS.visWebsite] !== "false";
    case "registrationNumber":
      return preserved[META_KEYS.visRegNo] !== "false";
    case "gstin":
      return preserved[META_KEYS.visGstin] !== "false";
  }
}

/**
 * Composes clean footer contact text without orphaned separators or empty labels.
 */
export function composeFooterContactText(
  state: LetterheadOrganizationState,
  doc: DesignDocument
): string {
  const line1Parts: string[] = [];
  if (isOptionalFieldVisible(doc, "phone") && state.phone.trim()) {
    line1Parts.push(`Phone: ${state.phone.trim()}`);
  }
  if (isOptionalFieldVisible(doc, "email") && state.email.trim()) {
    line1Parts.push(`Email: ${state.email.trim()}`);
  }
  if (isOptionalFieldVisible(doc, "website") && state.website.trim()) {
    line1Parts.push(state.website.trim());
  }

  const line2Parts: string[] = [];
  if (isOptionalFieldVisible(doc, "registrationNumber") && state.registrationNumber.trim()) {
    line2Parts.push(`Reg. No: ${state.registrationNumber.trim()}`);
  }
  if (isOptionalFieldVisible(doc, "gstin") && state.gstin.trim()) {
    line2Parts.push(`GSTIN: ${state.gstin.trim()}`);
  }
  if (state.additionalContact.trim()) {
    line2Parts.push(state.additionalContact.trim());
  }
  if (isOptionalFieldVisible(doc, "address") && state.address.trim() && line2Parts.length === 0) {
    line2Parts.push(state.address.trim().replace(/\n+/g, ", "));
  }

  const lines: string[] = [];
  if (line1Parts.length > 0) lines.push(line1Parts.join("  |  "));
  if (line2Parts.length > 0) lines.push(line2Parts.join("  |  "));
  return lines.join("\n");
}

function updateTextElementByKey(
  doc: DesignDocument,
  key: string,
  nextText: string,
  minFontSize: number
): DesignDocument {
  const updatedPages = doc.pages.map((page) => ({
    ...page,
    elements: page.elements.map((el) => {
      if (el.type !== "text" || resolveElementSemanticKey(el) !== key) {
        return el;
      }
      const fitted = fitTextToElementBounds(el, nextText, minFontSize);
      return {
        ...el,
        text: nextText,
        fontSize: fitted.fontSize,
        userModified: true,
      } as TextDesignElement;
    }),
  }));

  return {
    ...doc,
    pages: updatedPages,
    metadata: {
      ...doc.metadata,
      preservedFieldValues: {
        ...(doc.metadata.preservedFieldValues || {}),
        [key]: nextText,
      },
      updatedAt: new Date().toISOString(),
    },
  };
}

/**
 * Updates a direct text field (organizationName, tagline, address, referenceNumber, date)
 * and keeps footer contact synchronized if address is part of footer.
 */
export function updateDirectOrganizationField(
  doc: DesignDocument,
  key: "organizationName" | "tagline" | "address" | "referenceNumber" | "date",
  value: string
): DesignDocument {
  const minFs = key === "organizationName" ? 11 : 7.5;
  let nextDoc = updateTextElementByKey(doc, key, value, minFs);
  if (key === "address") {
    const state = readOrganizationState(nextDoc);
    const composedFooter = composeFooterContactText(state, nextDoc);
    nextDoc = updateTextElementByKey(nextDoc, "footerContact", composedFooter, 7);
  }
  return nextDoc;
}

/**
 * Updates a structured contact/optional field and recomposes the footerContact element
 * cleanly without orphaned separators.
 */
export function updateStructuredFooterField(
  doc: DesignDocument,
  field: "phone" | "email" | "website" | "registrationNumber" | "gstin" | "additionalContact",
  value: string
): DesignDocument {
  const metaKey = META_KEYS[field];
  const docWithMeta: DesignDocument = {
    ...doc,
    metadata: {
      ...doc.metadata,
      preservedFieldValues: {
        ...(doc.metadata.preservedFieldValues || {}),
        [metaKey]: value,
      },
      updatedAt: new Date().toISOString(),
    },
  };
  const state = readOrganizationState(docWithMeta);
  const composedFooter = composeFooterContactText(state, docWithMeta);
  return updateTextElementByKey(docWithMeta, "footerContact", composedFooter, 7);
}

/**
 * Toggles visibility of an optional field cleanly.
 * For footer subfields, recomposes the footer string without empty pipes.
 */
export function toggleOptionalFieldVisibility(
  doc: DesignDocument,
  field: LetterheadOptionalFieldKey
): DesignDocument {
  const currentlyVisible = isOptionalFieldVisible(doc, field);
  const nextVisible = !currentlyVisible;

  if (field === "logo") {
    const updatedPages = doc.pages.map((page) => {
      const hasUploadedLogo = page.elements.some(
        (el) => resolveElementSemanticKey(el) === "letterheadLogo"
      );
      return {
        ...page,
        elements: page.elements.map((el) => {
          const k = resolveElementSemanticKey(el);
          if (k === "letterheadLogo") {
            return { ...el, visible: nextVisible };
          }
          if (!hasUploadedLogo && (k === "logoPlaceholder" || k === "logoLabel")) {
            return { ...el, visible: nextVisible };
          }
          return el;
        }),
      };
    });
    return {
      ...doc,
      pages: updatedPages,
      metadata: { ...doc.metadata, updatedAt: new Date().toISOString() },
    };
  }

  if (
    field === "tagline" ||
    field === "address" ||
    field === "referenceNumber" ||
    field === "date"
  ) {
    const updatedPages = doc.pages.map((page) => ({
      ...page,
      elements: page.elements.map((el) =>
        resolveElementSemanticKey(el) === field ? { ...el, visible: nextVisible } : el
      ),
    }));
    let nextDoc: DesignDocument = {
      ...doc,
      pages: updatedPages,
      metadata: { ...doc.metadata, updatedAt: new Date().toISOString() },
    };
    if (field === "address") {
      const state = readOrganizationState(nextDoc);
      nextDoc = updateTextElementByKey(
        nextDoc,
        "footerContact",
        composeFooterContactText(state, nextDoc),
        7
      );
    }
    return nextDoc;
  }

  const visKeyMap: Record<
    "phone" | "email" | "website" | "registrationNumber" | "gstin",
    string
  > = {
    phone: META_KEYS.visPhone,
    email: META_KEYS.visEmail,
    website: META_KEYS.visWebsite,
    registrationNumber: META_KEYS.visRegNo,
    gstin: META_KEYS.visGstin,
  };
  const visKey = visKeyMap[field];
  const docWithVis: DesignDocument = {
    ...doc,
    metadata: {
      ...doc.metadata,
      preservedFieldValues: {
        ...(doc.metadata.preservedFieldValues || {}),
        [visKey]: nextVisible ? "true" : "false",
      },
      updatedAt: new Date().toISOString(),
    },
  };
  const state = readOrganizationState(docWithVis);
  return updateTextElementByKey(
    docWithVis,
    "footerContact",
    composeFooterContactText(state, docWithVis),
    7
  );
}

/**
 * Restores a mapped field that was manually deleted from the canvas
 * using the template's original definition adapted to the current dimensions.
 */
export function restoreDeletedMappedField(
  doc: DesignDocument,
  key: "organizationName" | "tagline" | "address" | "referenceNumber" | "date" | "footerContact" | "logo"
): DesignDocument {
  const tplId = doc.metadata.templateId || "lh-corporate-blue";
  const tpl = getTemplateById(tplId);
  if (!tpl) return doc;

  const baseDoc = adaptLetterheadTemplateDocument(tpl.createDocument(), {
    dimensions: doc.dimensions,
    orientation: doc.orientation,
  });
  const basePage = baseDoc.pages[0];
  if (!basePage) return doc;

  const keysToRestore = key === "logo" ? ["logoPlaceholder", "logoLabel"] : [key];
  const elementsToAdd = basePage.elements
    .filter((el) => {
      const k = resolveElementSemanticKey(el);
      return k ? keysToRestore.includes(k) : false;
    })
    .map((el) => ({
      ...JSON.parse(JSON.stringify(el)),
      id: `el-${el.type}-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    }));

  if (elementsToAdd.length === 0) return doc;

  const updatedPages = doc.pages.map((page, idx) =>
    idx === 0
      ? {
          ...page,
          elements: [...page.elements, ...elementsToAdd],
        }
      : page
  );

  return {
    ...doc,
    pages: updatedPages,
    metadata: { ...doc.metadata, updatedAt: new Date().toISOString() },
  };
}

/**
 * Uploads or replaces the organization logo on the letterhead canvas.
 * Hides placeholder shapes/labels so they never export, and preserves placement
 * and styling when replacing an existing uploaded logo.
 */
export function applyLetterheadLogoAsset(
  doc: DesignDocument,
  asset: DesignAsset
): DesignDocument {
  const page = doc.pages[0];
  if (!page) return doc;

  const existingLogo = page.elements.find(
    (el): el is ImageDesignElement =>
      el.type === "image" && resolveElementSemanticKey(el) === "letterheadLogo"
  );

  if (existingLogo) {
    return {
      ...doc,
      assets: { ...doc.assets, [asset.id]: asset },
      pages: doc.pages.map((p, idx) =>
        idx === 0
          ? {
              ...p,
              elements: p.elements.map((el) =>
                el.id === existingLogo.id
                  ? {
                      ...el,
                      assetId: asset.id,
                      visible: true,
                      isPlaceholder: false,
                      imageZoom: 100,
                      imageOffsetX: 0,
                      imageOffsetY: 0,
                    }
                  : el
              ),
            }
          : p
      ),
      metadata: {
        ...doc.metadata,
        preservedImageAssets: {
          ...(doc.metadata.preservedImageAssets || {}),
          letterheadLogo: { asset, fit: existingLogo.fit },
        },
        updatedAt: new Date().toISOString(),
      },
    };
  }

  const placeholderBox = findElementBySmartKey(doc, "logoPlaceholder");
  const maxZ = page.elements.reduce((m, e) => Math.max(m, e.zIndex), 0);

  const newLogoEl = createImageElement(asset.id, {
    name: "Organization Logo",
    fit: "contain",
    locked: false,
    visible: true,
    zIndex: maxZ + 1,
    transform: placeholderBox
      ? { ...placeholderBox.transform, rotation: 0, scaleX: 1, scaleY: 1 }
      : { x: 36, y: 34, width: 56, height: 56, rotation: 0, scaleX: 1, scaleY: 1 },
  });
  newLogoEl.smartFieldKey = "letterheadLogo";
  newLogoEl.elementSource = "template";

  return {
    ...doc,
    assets: { ...doc.assets, [asset.id]: asset },
    pages: doc.pages.map((p, idx) =>
      idx === 0
        ? {
            ...p,
            elements: [
              ...p.elements.map((el) => {
                const k = resolveElementSemanticKey(el);
                if (k === "logoPlaceholder" || k === "logoLabel") {
                  return { ...el, visible: false };
                }
                return el;
              }),
              newLogoEl,
            ],
          }
        : p
    ),
    metadata: {
      ...doc.metadata,
      preservedImageAssets: {
        ...(doc.metadata.preservedImageAssets || {}),
        letterheadLogo: { asset, fit: "contain" },
      },
      updatedAt: new Date().toISOString(),
    },
  };
}

/**
 * Removes the uploaded logo and restores the template's logo placeholder visibility.
 */
export function removeLetterheadLogo(doc: DesignDocument): DesignDocument {
  const nextPreservedImages = { ...(doc.metadata.preservedImageAssets || {}) };
  delete nextPreservedImages.letterheadLogo;

  return {
    ...doc,
    pages: doc.pages.map((p, idx) =>
      idx === 0
        ? {
            ...p,
            elements: p.elements
              .filter((el) => resolveElementSemanticKey(el) !== "letterheadLogo")
              .map((el) => {
                const k = resolveElementSemanticKey(el);
                if (k === "logoPlaceholder" || k === "logoLabel") {
                  return { ...el, visible: true };
                }
                return el;
              }),
          }
        : p
    ),
    metadata: {
      ...doc.metadata,
      preservedImageAssets: nextPreservedImages,
      updatedAt: new Date().toISOString(),
    },
  };
}

/**
 * Reads the current Primary and Secondary brand colors from semantically tagged elements.
 */
export function readLetterheadBrandColors(doc: DesignDocument): {
  primary: string;
  secondary: string;
} {
  let primary = "#1e3a8a";
  let secondary = "#2563eb";
  let foundPrimary = false;
  let foundSecondary = false;

  for (const page of doc.pages) {
    for (const el of page.elements) {
      if (!foundPrimary && el.themeRole === "primary" && el.type === "shape" && el.fill !== "transparent") {
        primary = el.fill;
        foundPrimary = true;
      } else if (!foundPrimary && el.themeStrokeRole === "primary" && el.type === "shape" && el.stroke !== "transparent") {
        primary = el.stroke;
        foundPrimary = true;
      }

      if (!foundSecondary && el.themeRole === "secondary" && el.type === "shape" && el.fill !== "transparent") {
        secondary = el.fill;
        foundSecondary = true;
      } else if (!foundSecondary && el.themeRole === "accent" && el.type === "shape" && el.fill !== "transparent") {
        secondary = el.fill;
        foundSecondary = true;
      }
    }
  }

  return { primary, secondary };
}

/**
 * Updates Primary or Secondary brand color on semantically designated elements only.
 * Never recolors uploaded logos, user-added objects, or unrelated elements.
 */
export function updateLetterheadBrandColor(
  doc: DesignDocument,
  role: "primary" | "secondary",
  hexColor: string
): DesignDocument {
  const updatedPages = doc.pages.map((page) => ({
    ...page,
    elements: page.elements.map((el) => {
      if (el.type === "image" || el.elementSource === "user" || el.themeLocked) {
        return el;
      }
      const matchesRole =
        el.themeRole === role ||
        (role === "secondary" && el.themeRole === "accent" && el.decorationRole === "corner-ornament");
      const matchesStroke = el.themeStrokeRole === role;

      if (!matchesRole && !matchesStroke) return el;

      if (el.type === "shape") {
        return {
          ...el,
          fill: matchesRole && el.fill !== "transparent" ? hexColor : el.fill,
          stroke: matchesStroke && el.stroke !== "transparent" ? hexColor : el.stroke,
        };
      }
      if (el.type === "text" && matchesRole) {
        return {
          ...el,
          fill: hexColor,
        };
      }
      return el;
    }),
  }));

  return {
    ...doc,
    pages: updatedPages,
    metadata: {
      ...doc.metadata,
      customThemeColors: {
        ...(doc.metadata.customThemeColors || {}),
        [role]: hexColor,
      },
      updatedAt: new Date().toISOString(),
    },
  };
}

/**
 * Switches between letterhead templates while preserving organization details,
 * uploaded logo, and the user's currently selected paper size & orientation.
 */
export function switchLetterheadTemplatePreservingData(
  currentDoc: DesignDocument,
  nextTemplate: DesignTemplateDefinition
): DesignDocument {
  const state = readOrganizationState(currentDoc);
  const preservedMeta = { ...(currentDoc.metadata.preservedFieldValues || {}) };
  const uploadedLogoEl = findElementBySmartKey(currentDoc, "letterheadLogo");
  const uploadedAsset =
    uploadedLogoEl && uploadedLogoEl.type === "image" && currentDoc.assets[uploadedLogoEl.assetId]
      ? currentDoc.assets[uploadedLogoEl.assetId]
      : currentDoc.metadata.preservedImageAssets?.letterheadLogo?.asset;

  let nextDoc = instantiateTemplate(nextTemplate, {
    dimensions: currentDoc.dimensions,
    orientation: currentDoc.orientation,
  });

  nextDoc = {
    ...nextDoc,
    metadata: {
      ...nextDoc.metadata,
      preservedFieldValues: preservedMeta,
    },
  };

  if (state.organizationName) {
    nextDoc = updateTextElementByKey(nextDoc, "organizationName", state.organizationName, 11);
  }
  if (state.tagline) {
    nextDoc = updateTextElementByKey(nextDoc, "tagline", state.tagline, 7.5);
  }
  if (state.address) {
    nextDoc = updateTextElementByKey(nextDoc, "address", state.address, 7.5);
  }
  if (state.referenceNumber) {
    nextDoc = updateTextElementByKey(nextDoc, "referenceNumber", state.referenceNumber, 7.5);
  }
  if (state.date) {
    nextDoc = updateTextElementByKey(nextDoc, "date", state.date, 7.5);
  }

  const composedFooter = composeFooterContactText(state, nextDoc);
  if (composedFooter) {
    nextDoc = updateTextElementByKey(nextDoc, "footerContact", composedFooter, 7);
  }

  if (uploadedAsset) {
    nextDoc = applyLetterheadLogoAsset(nextDoc, uploadedAsset);
  }

  return nextDoc;
}
