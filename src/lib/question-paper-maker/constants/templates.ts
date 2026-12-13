/**
 * Question Paper Maker — Centralized Professional Template Registry
 *
 * Defines all 6 supported paper templates with stable IDs, presentation policies,
 * and optional recommended typography/spacing defaults.
 */

import type {
  PageMarginsMm,
  PaperTemplateId,
  TemplateConfig,
  TypographyConfig,
} from "../types/page-layout.ts";

export type TemplateHeaderStyle =
  | "classic-centered"
  | "compact-inline"
  | "university-formal"
  | "worksheet-boxed"
  | "coaching-banner"
  | "modern-clean";

export interface PaperTemplateDefinition {
  readonly id: PaperTemplateId;
  readonly name: string;
  readonly description: string;
  readonly headerStyle: TemplateHeaderStyle;
  readonly defaultConfig: TemplateConfig;
  readonly recommendedTypography: Partial<TypographyConfig>;
  readonly recommendedMarginsMm: PageMarginsMm;
  readonly supportsDoubleColumn: boolean;
}

export const PAPER_TEMPLATES: readonly PaperTemplateDefinition[] = [
  {
    id: "classic-school",
    name: "Classic School",
    description:
      "Traditional Indian school examination layout with centered header, border rule, and balanced spacing.",
    headerStyle: "classic-centered",
    defaultConfig: {
      templateId: "classic-school",
      showHeaderBorder: true,
      showMarksBadge: true,
      compactMode: false,
      showWorksheetBorder: false,
    },
    recommendedTypography: {
      fontSizePt: 11,
      lineSpacing: 1.4,
      questionSpacingMm: 4,
      sectionSpacingMm: 7,
    },
    recommendedMarginsMm: { topMm: 15, rightMm: 15, bottomMm: 15, leftMm: 15 },
    supportsDoubleColumn: true,
  },
  {
    id: "compact-exam",
    name: "Compact Exam",
    description:
      "Paper-efficient layout with tighter header and section spacing, ideal for printing fewer pages.",
    headerStyle: "compact-inline",
    defaultConfig: {
      templateId: "compact-exam",
      showHeaderBorder: true,
      showMarksBadge: true,
      compactMode: true,
      showWorksheetBorder: false,
    },
    recommendedTypography: {
      fontSizePt: 10,
      lineSpacing: 1.25,
      questionSpacingMm: 2.5,
      sectionSpacingMm: 4.5,
    },
    recommendedMarginsMm: { topMm: 12, rightMm: 12, bottomMm: 12, leftMm: 12 },
    supportsDoubleColumn: true,
  },
  {
    id: "university-exam",
    name: "University",
    description:
      "Formal semester examination paper highlighting department, degree, semester, session, and paper code.",
    headerStyle: "university-formal",
    defaultConfig: {
      templateId: "university-exam",
      showHeaderBorder: true,
      showMarksBadge: false,
      compactMode: false,
      showWorksheetBorder: false,
    },
    recommendedTypography: {
      fontSizePt: 11,
      lineSpacing: 1.4,
      questionSpacingMm: 4.5,
      sectionSpacingMm: 7,
    },
    recommendedMarginsMm: { topMm: 16, rightMm: 16, bottomMm: 16, leftMm: 16 },
    supportsDoubleColumn: true,
  },
  {
    id: "kids-worksheet",
    name: "Kids Worksheet",
    description:
      "Large readable typography, optional page border, and comfortable spacing for pre-primary & primary classes.",
    headerStyle: "worksheet-boxed",
    defaultConfig: {
      templateId: "kids-worksheet",
      showHeaderBorder: true,
      showMarksBadge: true,
      compactMode: false,
      showWorksheetBorder: true,
    },
    recommendedTypography: {
      fontSizePt: 13,
      lineSpacing: 1.55,
      questionSpacingMm: 6,
      sectionSpacingMm: 8,
    },
    recommendedMarginsMm: { topMm: 15, rightMm: 15, bottomMm: 15, leftMm: 15 },
    supportsDoubleColumn: false,
  },
  {
    id: "coaching-test",
    name: "Coaching Test",
    description:
      "Structured mock & entrance test layout with optional set identifier and double-column MCQ efficiency.",
    headerStyle: "coaching-banner",
    defaultConfig: {
      templateId: "coaching-test",
      showHeaderBorder: true,
      showMarksBadge: false,
      compactMode: true,
      showWorksheetBorder: false,
    },
    recommendedTypography: {
      fontSizePt: 10.5,
      lineSpacing: 1.3,
      questionSpacingMm: 3,
      sectionSpacingMm: 5,
    },
    recommendedMarginsMm: { topMm: 12, rightMm: 12, bottomMm: 12, leftMm: 12 },
    supportsDoubleColumn: true,
  },
  {
    id: "modern-exam",
    name: "Modern Exam",
    description:
      "Clean contemporary typography-led layout with crisp hierarchy and high-contrast monochrome styling.",
    headerStyle: "modern-clean",
    defaultConfig: {
      templateId: "modern-exam",
      showHeaderBorder: false,
      showMarksBadge: true,
      compactMode: false,
      showWorksheetBorder: false,
    },
    recommendedTypography: {
      fontSizePt: 11,
      lineSpacing: 1.45,
      questionSpacingMm: 4.5,
      sectionSpacingMm: 7.5,
    },
    recommendedMarginsMm: { topMm: 15, rightMm: 15, bottomMm: 15, leftMm: 15 },
    supportsDoubleColumn: true,
  },
];

export function getTemplateDefinition(
  id: PaperTemplateId
): PaperTemplateDefinition {
  if (id === "modern-academic") {
    return PAPER_TEMPLATES.find((t) => t.id === "modern-exam") ?? PAPER_TEMPLATES[0];
  }
  if (id === "competitive-omr") {
    return PAPER_TEMPLATES.find((t) => t.id === "coaching-test") ?? PAPER_TEMPLATES[0];
  }
  return PAPER_TEMPLATES.find((t) => t.id === id) ?? PAPER_TEMPLATES[0];
}

export const DEFAULT_TEMPLATE_CONFIG: TemplateConfig =
  PAPER_TEMPLATES[0].defaultConfig;
