/**
 * Free Family Tree Maker — Multilingual Node Measurement & Text Wrapping
 *
 * Measures text using Canvas 2D metrics when available in the browser, with a
 * script-aware Unicode width estimator fallback in non-DOM environments.
 * Never uses raw JS string length alone and never silently truncates names.
 */

import { getFamilyTreeDictionary } from "../languages/dictionary.ts";
import { resolveDirectBranchRelationshipLabel } from "../relations/relationship-resolver.ts";
import type {
  FamilyTreeDocumentSettings,
  HeadingAlignment,
  MemberBoxBorderStyle,
  MemberBoxCornerStyle,
  MemberDetailVisibilityMode,
  MemberNodeOverride,
} from "../types/document.ts";
import type { FamilyMember, FamilyTreeData } from "../types/family.ts";

export interface NodeStyleOverride {
  fontFamily?: string;
  fontSizePt?: number;
  fontWeight?: 400 | 600 | 700;
  fontStyle?: "normal" | "italic";
  underline?: boolean;
  textAlign?: HeadingAlignment;
  borderStyle?: MemberBoxBorderStyle;
  borderWidthPt?: number;
  boxCornerStyle?: MemberBoxCornerStyle;
}

export interface MeasuredNodeContent {
  width: number;
  height: number;
  nameLines: string[];
  relationshipLabel: string | null;
  statusLabel: string | null;
  additionalLines: string[];
  isCustomRelationshipLabel: boolean;
  styleOverride?: NodeStyleOverride;
  fontSizePt: number;
  lineHeightPt: number;
  paddingPt: number;
}

export type TextWidthMeasurer = (
  text: string,
  fontFamily: string,
  fontSizePt: number,
  fontWeight?: number
) => number;

let cachedCanvasCtx: CanvasRenderingContext2D | null = null;

function getCanvasContext(): CanvasRenderingContext2D | null {
  if (typeof document === "undefined") return null;
  if (cachedCanvasCtx) return cachedCanvasCtx;
  const canvas = document.createElement("canvas");
  cachedCanvasCtx = canvas.getContext("2d");
  return cachedCanvasCtx;
}

/**
 * Script-aware fallback width estimator (in points) for SSR / Node test runs.
 */
function estimateUnicodeTextWidthPt(text: string, fontSizePt: number): number {
  let units = 0;
  for (const ch of Array.from(text)) {
    const cp = ch.codePointAt(0) ?? 0;
    if (ch === " ") {
      units += 0.28;
    } else if (cp >= 0x0900 && cp <= 0x0d7f) {
      // Indic scripts (Bengali, Devanagari, Tamil, Telugu, etc.)
      // Combining vowel signs / virama add minimal horizontal advance
      const isCombining =
        (cp >= 0x0900 && cp <= 0x0903) ||
        (cp >= 0x093a && cp <= 0x094f) ||
        (cp >= 0x0981 && cp <= 0x0983) ||
        (cp >= 0x09be && cp <= 0x09cd);
      units += isCombining ? 0.18 : 0.68;
    } else if (cp >= 0x0600 && cp <= 0x06ff) {
      // Arabic / Urdu
      units += 0.56;
    } else if (cp >= 0x4e00 && cp <= 0x9fff) {
      units += 1.0;
    } else if (ch >= "A" && ch <= "Z") {
      units += 0.66;
    } else {
      units += 0.54;
    }
  }
  return units * fontSizePt;
}

export const defaultTextWidthMeasurer: TextWidthMeasurer = (
  text,
  fontFamily,
  fontSizePt,
  fontWeight = 400
) => {
  if (!text) return 0;
  const ctx = getCanvasContext();
  if (ctx) {
    // 1 pt = 1.3333 px at 96 DPI; convert back to pt for consistent internal units
    const fontSizePx = fontSizePt * (96 / 72);
    ctx.font = `${fontWeight} ${fontSizePx}px "${fontFamily}", sans-serif`;
    return ctx.measureText(text).width * (72 / 96);
  }
  return estimateUnicodeTextWidthPt(text, fontSizePt);
};

export function wrapTextToWidth(
  text: string,
  maxWidthPt: number,
  fontFamily: string,
  fontSizePt: number,
  fontWeight: number,
  measureWidth: TextWidthMeasurer
): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [""];

  const words = trimmed.split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (measureWidth(candidate, fontFamily, fontSizePt, fontWeight) <= maxWidthPt) {
      current = candidate;
      continue;
    }

    if (current) {
      lines.push(current);
      current = "";
    }

    // If a single token exceeds maxWidthPt, wrap by grapheme/codepoint
    if (measureWidth(word, fontFamily, fontSizePt, fontWeight) > maxWidthPt) {
      let chunk = "";
      for (const ch of Array.from(word)) {
        const nextChunk = chunk + ch;
        if (
          chunk &&
          measureWidth(nextChunk, fontFamily, fontSizePt, fontWeight) > maxWidthPt
        ) {
          lines.push(chunk);
          chunk = ch;
        } else {
          chunk = nextChunk;
        }
      }
      current = chunk;
    } else {
      current = word;
    }
  }

  if (current) {
    lines.push(current);
  }

  return lines.length > 0 ? lines : [trimmed];
}

export function formatMemberDisplayName(
  member: FamilyMember,
  settings: FamilyTreeDocumentSettings
): string {
  const dict = getFamilyTreeDictionary(settings.language);
  const mode = settings.display.deceasedDisplayMode ?? "prefix";
  const rawName = member.fullName.trim();

  if (
    !settings.display.showDeceasedStatus ||
    member.livingStatus !== "deceased" ||
    mode === "hidden" ||
    mode === "separate-line"
  ) {
    return rawName;
  }

  if (mode === "prefix") {
    const prefix = dict.document.deceasedPrefix;
    const lower = rawName.toLowerCase();
    if (
      lower.startsWith(`${prefix.toLowerCase()} `) ||
      lower.startsWith("late ")
    ) {
      return rawName;
    }
    return `${prefix} ${rawName}`;
  }

  // suffix
  const suffix = dict.document.deceasedSuffix;
  if (rawName.includes(`(${suffix})`)) {
    return rawName;
  }
  return `${rawName} (${suffix})`;
}

export interface AdaptiveNodeMeasurementOptions {
  minWidthPt?: number;
  maxWidthPt?: number;
  paddingPt?: number;
  fontSizePt?: number;
}

export const MIN_READABLE_FONT_SIZE_PT = 8;

function resolveDetailVisible(
  mode: MemberDetailVisibilityMode | undefined,
  legacyBool: boolean | undefined,
  globalDefault: boolean | undefined
): boolean {
  if (mode === "show") return true;
  if (mode === "hide") return false;
  if (legacyBool === true) return true;
  return Boolean(globalDefault);
}

export interface ResolvedMemberBoxContent {
  displayName: string;
  relationshipLabel: string | null;
  isCustomRelationshipLabel: boolean;
  statusLabel: string | null;
  extraParts: string[];
  fontFamily: string;
  fontSizePt: number;
  lineHeightPt: number;
  paddingPt: number;
  nameWeight: 400 | 600 | 700;
  styleOverride?: NodeStyleOverride;
}

/**
 * Single source of truth for resolving a member box's visible text & typography
 * across node measurement, adaptive layout, preview, PDF, PNG, and printing.
 */
export function resolveMemberBoxContent(
  member: FamilyMember,
  tree: FamilyTreeData,
  settings: FamilyTreeDocumentSettings,
  isCompact: boolean,
  adaptiveOptions?: AdaptiveNodeMeasurementOptions
): ResolvedMemberBoxContent {
  const ov: MemberNodeOverride | undefined =
    settings.layoutOverrides?.[member.id];
  const dict = getFamilyTreeDictionary(settings.language);

  const fontFamily =
    ov?.fontFamily ?? (settings.typography.fontFamily || "Inter");
  const fontSizePt = Math.max(
    MIN_READABLE_FONT_SIZE_PT,
    ov?.fontSizePt ??
      adaptiveOptions?.fontSizePt ??
      (settings.typography.fontSizePt || 10)
  );
  const lineSpacing =
    ov?.lineSpacing ?? settings.typography.lineSpacing ?? 1.35;
  const lineHeightPt = fontSizePt * lineSpacing;
  const paddingPt =
    ov?.paddingPt ??
    adaptiveOptions?.paddingPt ??
    settings.display.nodePaddingPt ??
    (isCompact ? 5.5 : 7.5);
  const nameWeight = ov?.fontWeight ?? settings.display.nameFontWeight ?? 600;

  // 1. Display name (explicit visual override or formatted member name)
  const displayName =
    ov?.showNameOverride !== false && ov?.customDisplayName?.trim()
      ? ov.customDisplayName.trim()
      : formatMemberDisplayName(member, settings);

  // 2. Relationship label precedence:
  //    a) Explicit per-member customDisplayLabel
  //    b) Explicit FamilyRelationship.customLabel (via resolveRelationshipToRoot)
  //    c) Automatically generated relationship label (via resolveRelationshipToRoot)
  //    d) Fallback label (via resolveRelationshipToRoot)
  const relVisibilityMode: MemberDetailVisibilityMode | undefined =
    ov?.showRelationship ??
    (ov?.hideGeneratedRelationshipLabel ? "hide" : undefined);
  const hasPerMemberCustomRel = Boolean(ov?.customDisplayLabel?.trim());
  const showRelationship =
    relVisibilityMode === "hide"
      ? false
      : relVisibilityMode === "show" ||
        hasPerMemberCustomRel ||
        settings.display.showRelationshipLabels;

  let relationshipLabel: string | null = null;
  let isCustomRelationshipLabel = false;
  if (showRelationship) {
    if (hasPerMemberCustomRel) {
      relationshipLabel = ov!.customDisplayLabel!.trim();
      isCustomRelationshipLabel = true;
    } else {
      const resolved = resolveDirectBranchRelationshipLabel(
        tree,
        member.id,
        settings.language
      );
      relationshipLabel = resolved.label;
      isCustomRelationshipLabel = Boolean(resolved.customLabel?.trim());
    }
  }

  // 3. Living / Deceased status label
  const statusVisibilityMode: MemberDetailVisibilityMode | undefined =
    ov?.showStatus ?? (ov?.hideStatusLabel ? "hide" : undefined);
  const deceasedMode = settings.display.deceasedDisplayMode ?? "prefix";
  const defaultShowStatus =
    settings.display.showDeceasedStatus &&
    member.livingStatus !== "unknown" &&
    !(member.livingStatus === "deceased" && deceasedMode !== "separate-line");
  const showStatusLine =
    statusVisibilityMode === "hide"
      ? false
      : statusVisibilityMode === "show"
        ? member.livingStatus !== "unknown" || Boolean(ov?.customStatusLabel?.trim())
        : defaultShowStatus;

  let statusLabel: string | null = null;
  if (showStatusLine) {
    if (ov?.customStatusLabel?.trim()) {
      statusLabel = ov.customStatusLabel.trim();
    } else if (member.livingStatus !== "unknown") {
      statusLabel = dict.livingStatus[member.livingStatus];
    }
  }

  // 4. Optional additional member information (only rendered when non-empty)
  const extraParts: string[] = [];

  if (
    resolveDetailVisible(ov?.showGender, undefined, settings.display.showGender) &&
    member.gender
  ) {
    const genderText =
      member.gender.charAt(0).toUpperCase() + member.gender.slice(1);
    extraParts.push(`${dict.fields.gender}: ${genderText}`);
  }

  if (
    resolveDetailVisible(ov?.showAgeMode, ov?.showAge, settings.display.showAge) &&
    member.age?.trim()
  ) {
    extraParts.push(`${dict.fields.age}: ${member.age.trim()}`);
  }

  const showDob = resolveDetailVisible(
    ov?.showDobMode,
    ov?.showDates,
    settings.display.showDateOfBirth
  );
  const showDod = resolveDetailVisible(
    ov?.showDodMode,
    ov?.showDates,
    settings.display.showDateOfDeath
  );
  if (showDob && member.dateOfBirth?.trim()) {
    extraParts.push(`${dict.fields.dateOfBirth}: ${member.dateOfBirth.trim()}`);
  }
  if (showDod && member.dateOfDeath?.trim()) {
    extraParts.push(`${dict.fields.dateOfDeath}: ${member.dateOfDeath.trim()}`);
  }

  if (
    resolveDetailVisible(
      ov?.showAddressMode,
      undefined,
      settings.display.showAddress
    ) &&
    member.address?.trim()
  ) {
    extraParts.push(`${dict.fields.address}: ${member.address.trim()}`);
  }

  if (
    resolveDetailVisible(
      ov?.showRemarksMode,
      ov?.showRemarks,
      settings.display.showRemarks
    ) &&
    member.remarks?.trim()
  ) {
    extraParts.push(`${dict.fields.remarks}: ${member.remarks.trim()}`);
  }

  if (ov?.additionalText?.trim()) {
    for (const rawLine of ov.additionalText.split(/\r?\n/)) {
      if (rawLine.trim()) extraParts.push(rawLine.trim());
    }
  }

  const styleOverride: NodeStyleOverride | undefined = ov
    ? {
        fontFamily,
        fontSizePt,
        fontWeight: nameWeight,
        fontStyle: ov.fontStyle,
        underline: ov.underline,
        textAlign: ov.textAlign,
        borderStyle: ov.borderStyle,
        borderWidthPt: ov.borderWidthPt,
        boxCornerStyle: ov.boxCornerStyle,
      }
    : undefined;

  return {
    displayName,
    relationshipLabel,
    isCustomRelationshipLabel,
    statusLabel,
    extraParts,
    fontFamily,
    fontSizePt,
    lineHeightPt,
    paddingPt,
    nameWeight,
    styleOverride,
  };
}

export function measureMemberNode(
  member: FamilyMember,
  tree: FamilyTreeData,
  settings: FamilyTreeDocumentSettings,
  isCompact: boolean,
  measureWidth: TextWidthMeasurer = defaultTextWidthMeasurer,
  adaptiveOptions?: AdaptiveNodeMeasurementOptions
): MeasuredNodeContent {
  const ov = settings.layoutOverrides?.[member.id];
  const resolved = resolveMemberBoxContent(
    member,
    tree,
    settings,
    isCompact,
    adaptiveOptions
  );

  const {
    displayName,
    relationshipLabel,
    isCustomRelationshipLabel,
    statusLabel,
    extraParts,
    fontFamily,
    fontSizePt,
    lineHeightPt,
    paddingPt,
    nameWeight,
    styleOverride,
  } = resolved;

  const minWidthPt =
    adaptiveOptions?.minWidthPt ?? (isCompact ? 72 : 76);
  const maxWidthPt =
    ov?.widthPt !== undefined
      ? Math.max(64, ov.widthPt)
      : adaptiveOptions?.maxWidthPt ?? (isCompact ? 132 : 156);
  const maxTextWidthPt = Math.max(36, maxWidthPt - paddingPt * 2);

  const nameLines = wrapTextToWidth(
    displayName,
    maxTextWidthPt,
    fontFamily,
    fontSizePt,
    nameWeight,
    measureWidth
  );

  const subFontSizePt = Math.max(
    7,
    settings.display.relationshipLabelFontSizePt ?? fontSizePt - 1.5
  );
  const subLineHeightPt = subFontSizePt * 1.25;

  const additionalLines: string[] = [];
  for (const part of extraParts) {
    additionalLines.push(
      ...wrapTextToWidth(
        part,
        maxTextWidthPt,
        fontFamily,
        subFontSizePt,
        400,
        measureWidth
      )
    );
  }

  let widestLinePt = 0;
  for (const line of nameLines) {
    widestLinePt = Math.max(
      widestLinePt,
      measureWidth(line, fontFamily, fontSizePt, nameWeight)
    );
  }
  if (relationshipLabel) {
    widestLinePt = Math.max(
      widestLinePt,
      measureWidth(relationshipLabel, fontFamily, subFontSizePt, 400)
    );
  }
  if (statusLabel) {
    widestLinePt = Math.max(
      widestLinePt,
      measureWidth(statusLabel, fontFamily, subFontSizePt, 400)
    );
  }
  for (const aline of additionalLines) {
    widestLinePt = Math.max(
      widestLinePt,
      measureWidth(aline, fontFamily, subFontSizePt, 400)
    );
  }

  const width =
    ov?.widthPt !== undefined
      ? Math.max(64, ov.widthPt)
      : Math.max(
          minWidthPt,
          Math.min(maxWidthPt, Math.ceil(widestLinePt + paddingPt * 2 + 4))
        );

  let requiredHeight = paddingPt * 2 + nameLines.length * lineHeightPt;
  if (relationshipLabel) {
    requiredHeight += 2 + subLineHeightPt;
  }
  if (statusLabel) {
    requiredHeight += 1.5 + subLineHeightPt;
  }
  if (additionalLines.length > 0) {
    requiredHeight += 2 + additionalLines.length * subLineHeightPt;
  }
  const minBaseH = isCompact ? 34 : 42;
  const height =
    ov?.heightPt !== undefined
      ? Math.max(Math.ceil(requiredHeight), ov.heightPt)
      : Math.max(minBaseH, Math.ceil(requiredHeight));

  return {
    width,
    height,
    nameLines,
    relationshipLabel,
    statusLabel,
    additionalLines,
    isCustomRelationshipLabel,
    styleOverride,
    fontSizePt,
    lineHeightPt,
    paddingPt,
  };
}
