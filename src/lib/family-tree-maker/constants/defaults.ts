/**
 * Free Family Tree Maker — Initial State & Formal Document Defaults
 *
 * Reuses paper size, margin, and typography defaults from
 * `src/lib/question-paper-maker/constants/page-layout.ts` to avoid
 * duplicating established physical page constants.
 */

import {
  DEFAULT_PAPER_LAYOUT_CONFIG,
  DEFAULT_TYPOGRAPHY_CONFIG,
} from "../../question-paper-maker/constants/page-layout.ts";
import type {
  FamilyTreeAuthoritativeState,
  FamilyTreeData,
  FamilyTreeDocumentSettings,
  FamilyTreeTemplateId,
  FamilyTreeUiState,
  FamilyTreeWorkspaceState,
} from "../types/index.ts";
import { createInitialFamilyTreeHistory } from "../state/history.ts";

export interface FormalTemplateDescriptor {
  readonly id: FamilyTreeTemplateId;
  readonly name: string;
  readonly description: string;
  readonly includesMemberTable: boolean;
}

export const FORMAL_FAMILY_TREE_TEMPLATES: readonly FormalTemplateDescriptor[] = [
  {
    id: "standard-vertical",
    name: "Standard Vertical Hierarchy",
    description:
      "Top-down formal monochrome genealogy chart suitable for administrative records.",
    includesMemberTable: false,
  },
  {
    id: "horizontal-hierarchy",
    name: "Horizontal Hierarchy",
    description:
      "Left-to-right generational layout suited for wide lineages and landscape printing.",
    includesMemberTable: false,
  },
  {
    id: "compact-hierarchy",
    name: "Compact Hierarchy",
    description:
      "High-density monochrome tree layout optimized for multi-generation families on fewer pages.",
    includesMemberTable: false,
  },
  {
    id: "chart-with-member-table",
    name: "Genealogy Chart with Member Information Table",
    description:
      "Formal genealogy chart paired with a structured tabular index of member details.",
    includesMemberTable: true,
  },
];

export function createInitialFamilyTreeData(): FamilyTreeData {
  return {
    schemaVersion: 1,
    rootMemberId: null,
    members: [],
    relationships: [],
  };
}

export function createDefaultFamilyTreeDocumentSettings(): FamilyTreeDocumentSettings {
  return {
    documentTitle: "Family Genealogy",
    language: "en",
    templateId: "standard-vertical",
    layoutMode: "smart-auto",
    planning: {
      estimatedMembers: "unsure",
      expectedGenerations: "unsure",
      preferredPaperSize: "auto",
      preferredOrientation: "auto",
      autoOptimizeLayout: true,
      isPaperSizeLocked: false,
      isOrientationLocked: false,
      skipped: false,
    },
    page: {
      paperSize: DEFAULT_PAPER_LAYOUT_CONFIG.paperSize,
      customDimensionsMm: { ...DEFAULT_PAPER_LAYOUT_CONFIG.customDimensionsMm },
      orientation: DEFAULT_PAPER_LAYOUT_CONFIG.orientation,
      marginsMm: { ...DEFAULT_PAPER_LAYOUT_CONFIG.marginsMm },
      pageNumbering: { ...DEFAULT_PAPER_LAYOUT_CONFIG.pageNumbering },
      multipageEnabled: true,
    },
    typography: {
      fontFamily: DEFAULT_TYPOGRAPHY_CONFIG.fontFamily,
      fontSizePt: 10,
      lineSpacing: 1.35,
    },
    heading: {
      isCustomTitle: false,
      subtitle: "",
      alignment: "center",
      fontSizePt: 14,
      fontWeight: 700,
      showUnderline: true,
      spacingAfterPt: 10,
      repeatOnAllPages: false,
    },
    address: {
      showEmptyHandwrittenLines: false,
    },
    display: {
      boxBorderStyle: "solid",
      boxCornerStyle: "rectangle",
      borderWidthPt: 0.9,
      nodePaddingPt: 8,
      nameFontWeight: 600,
      relationshipLabelFontSizePt: 8,
      deceasedDisplayMode: "prefix",
      showRelationshipLabels: true,
      showDeceasedStatus: true,
      showAddressSection: false,
      showMemberDetailsTable: false,
      layoutDensity: "automatic",
    },
    memberTable: {
      visibleColumns: [
        "serial",
        "fullName",
        "relationship",
        "parentOrSpouse",
        "livingStatus",
      ],
      repeatHeaderOnPages: true,
    },
    documentBorder: {
      style: "single",
      thicknessPt: 0.8,
      insetPt: 10,
    },
    declaration: {
      showDeclaration: false,
      heading: "Declaration",
      declarationText:
        "I hereby declare that the family relationship details presented above are true and accurate to the best of my knowledge.",
      fontSizePt: 9,
      showPlaceAndDate: false,
      place: "",
      date: "",
      showApplicantSignature: false,
      applicantName: "",
      signatureCount: 1,
      signatureLabels: [
        "Applicant's Signature",
        "Witness 1 Signature",
        "Witness 2 Signature",
      ],
      signatureAlignment: "right",
      signatureLineWidthPt: 130,
      signatureSpacingPt: 22,
    },
  };
}

export function createInitialAuthoritativeState(): FamilyTreeAuthoritativeState {
  return {
    tree: createInitialFamilyTreeData(),
    settings: createDefaultFamilyTreeDocumentSettings(),
  };
}

export function createInitialUiState(): FamilyTreeUiState {
  return {
    selectedMemberId: null,
    selectedRelationshipId: null,
    selectedTextObjectId: null,
    zoomPercent: 100,
    isDirty: false,
  };
}

export function createInitialWorkspaceState(): FamilyTreeWorkspaceState {
  return {
    history: createInitialFamilyTreeHistory(createInitialAuthoritativeState()),
    ui: createInitialUiState(),
  };
}
