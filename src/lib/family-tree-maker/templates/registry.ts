/**
 * Free Family Tree Maker — Formal Administrative Template Registry
 *
 * Configuration-driven registry for the 4 formal monochrome templates.
 * Switching templates preserves all family data, relationships, and
 * user-selected page/document settings.
 */

import type { FamilyTreeTemplateId } from "../types/document.ts";
import type { FormalTemplateConfig } from "./types.ts";

export const FORMAL_TEMPLATE_REGISTRY: Record<
  FamilyTreeTemplateId,
  FormalTemplateConfig
> = {
  "standard-vertical": {
    id: "standard-vertical",
    displayName: "Standard Genealogy",
    description:
      "Traditional top-to-bottom formal family genealogy chart for administrative records.",
    defaultOrientationMode: "vertical",
    recommendedOrientation: "portrait",
    defaultTypography: {
      fontSizePt: 10,
      headingFontSizePt: 14,
      lineSpacing: 1.35,
    },
    defaultNodeAppearance: {
      borderStyle: "solid",
      cornerStyle: "rectangle",
      paddingPt: 8,
    },
    defaultBorderStyle: "single",
    isCompact: false,
    includesMemberTableByDefault: false,
    thumbnailLayout: "vertical",
  },
  "horizontal-hierarchy": {
    id: "horizontal-hierarchy",
    displayName: "Horizontal Genealogy",
    description:
      "Left-to-right generational layout suited for wide lineages and landscape printing.",
    defaultOrientationMode: "horizontal",
    recommendedOrientation: "landscape",
    defaultTypography: {
      fontSizePt: 10,
      headingFontSizePt: 14,
      lineSpacing: 1.35,
    },
    defaultNodeAppearance: {
      borderStyle: "solid",
      cornerStyle: "rectangle",
      paddingPt: 8,
    },
    defaultBorderStyle: "single",
    isCompact: false,
    includesMemberTableByDefault: false,
    thumbnailLayout: "horizontal",
  },
  "compact-hierarchy": {
    id: "compact-hierarchy",
    displayName: "Compact Genealogy",
    description:
      "Space-efficient hierarchy with tighter branch spacing for larger families.",
    defaultOrientationMode: "vertical",
    recommendedOrientation: "portrait",
    defaultTypography: {
      fontSizePt: 9.5,
      headingFontSizePt: 12.5,
      lineSpacing: 1.3,
    },
    defaultNodeAppearance: {
      borderStyle: "solid",
      cornerStyle: "rectangle",
      paddingPt: 6,
    },
    defaultBorderStyle: "single",
    isCompact: true,
    includesMemberTableByDefault: false,
    thumbnailLayout: "compact",
  },
  "chart-with-member-table": {
    id: "chart-with-member-table",
    displayName: "Genealogy with Member Details",
    description:
      "Formal genealogy chart paired with a structured tabular index of family member details.",
    defaultOrientationMode: "vertical",
    recommendedOrientation: "portrait",
    defaultTypography: {
      fontSizePt: 10,
      headingFontSizePt: 14,
      lineSpacing: 1.35,
    },
    defaultNodeAppearance: {
      borderStyle: "solid",
      cornerStyle: "rectangle",
      paddingPt: 8,
    },
    defaultBorderStyle: "single",
    isCompact: false,
    includesMemberTableByDefault: true,
    thumbnailLayout: "table",
  },
};

export const FORMAL_TEMPLATES_LIST: readonly FormalTemplateConfig[] = [
  FORMAL_TEMPLATE_REGISTRY["standard-vertical"],
  FORMAL_TEMPLATE_REGISTRY["horizontal-hierarchy"],
  FORMAL_TEMPLATE_REGISTRY["compact-hierarchy"],
  FORMAL_TEMPLATE_REGISTRY["chart-with-member-table"],
];

export function getFormalTemplateConfig(
  templateId: FamilyTreeTemplateId
): FormalTemplateConfig {
  return (
    FORMAL_TEMPLATE_REGISTRY[templateId] ??
    FORMAL_TEMPLATE_REGISTRY["standard-vertical"]
  );
}
