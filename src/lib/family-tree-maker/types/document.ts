/**
 * Free Family Tree Maker — Formal Document Settings Model
 *
 * Reuses established paper size, orientation, margin, and language types
 * from the existing PrintReadyDesigns.in infrastructure without duplicating
 * paper dimension or margin constants.
 *
 * Designed strictly for formal, monochrome, office-oriented genealogy charts.
 * Excludes decorative themes, photographs, illustrations, and unofficial seals.
 */

import type { LanguageId } from "../../question-paper-maker/types/language.ts";
import type { MemberId } from "./family.ts";
import type {
  PageMarginsMm,
  PageNumberingConfig,
  PageOrientation,
  PaperDimensionsMm,
  PaperSizeId,
} from "../../question-paper-maker/types/page-layout.ts";

export type FamilyTreeTemplateId =
  | "standard-vertical"
  | "horizontal-hierarchy"
  | "compact-hierarchy"
  | "chart-with-member-table";

export type MemberBoxBorderStyle = "solid" | "double" | "none";
export type MemberBoxCornerStyle = "rectangle" | "rounded";
export type DeceasedDisplayMode = "prefix" | "suffix" | "separate-line" | "hidden";
export type LayoutDensityMode = "automatic" | "compact";
export type DocumentBorderStyle = "none" | "single" | "double";
export type HeadingAlignment = "left" | "center" | "right";

export type AdaptiveLayoutMode =
  | "traditional"
  | "smart-auto"
  | "flexible-branches"
  | "manual-positioning";

export type MemberDetailVisibilityMode = "default" | "show" | "hide";

export type EstimatedMemberPreset =
  | 5
  | 10
  | 15
  | 20
  | 30
  | 50
  | 100
  | "custom"
  | "unsure";

export type ExpectedGenerationPreset = 2 | 3 | 4 | 5 | "unsure";

export interface PlanningSlotOverride {
  readonly xPt: number;
  readonly yPt: number;
  readonly pageNumber: number;
}

export interface FamilyPlanningSettings {
  estimatedMembers: EstimatedMemberPreset;
  customEstimatedMembers?: number;
  expectedGenerations: ExpectedGenerationPreset;
  preferredPaperSize: "auto" | PaperSizeId;
  preferredOrientation: "auto" | PageOrientation;
  autoOptimizeLayout: boolean;
  isPaperSizeLocked: boolean;
  isOrientationLocked: boolean;
  skipped: boolean;
  slotOverrides?: Record<string, PlanningSlotOverride>;
}

/**
 * Backward-compatible visual & text override for an individual member box
 * (Phase C foundation). Stored separately from `FamilyTreeData` so visual
 * customization never mutates family relationships.
 */
export interface MemberNodeOverride {
  readonly memberId: string;
  pageNumber?: number;
  xPt?: number;
  yPt?: number;
  widthPt?: number;
  heightPt?: number;
  autoHeight?: boolean;
  locked?: boolean;
  appearanceLocked?: boolean;
  customDisplayName?: string;
  showNameOverride?: boolean;
  customDisplayLabel?: string;
  hideGeneratedRelationshipLabel?: boolean;
  customStatusLabel?: string;
  hideStatusLabel?: boolean;
  additionalText?: string;
  showRelationship?: MemberDetailVisibilityMode;
  showStatus?: MemberDetailVisibilityMode;
  showGender?: MemberDetailVisibilityMode;
  showAgeMode?: MemberDetailVisibilityMode;
  showDobMode?: MemberDetailVisibilityMode;
  showDodMode?: MemberDetailVisibilityMode;
  showAddressMode?: MemberDetailVisibilityMode;
  showRemarksMode?: MemberDetailVisibilityMode;
  showAge?: boolean;
  showDates?: boolean;
  showRemarks?: boolean;
  fontFamily?: string;
  fontSizePt?: number;
  fontWeight?: 400 | 600 | 700;
  fontStyle?: "normal" | "italic";
  underline?: boolean;
  lineSpacing?: number;
  textAlign?: HeadingAlignment;
  paddingPt?: number;
  borderStyle?: MemberBoxBorderStyle;
  borderWidthPt?: number;
  boxCornerStyle?: MemberBoxCornerStyle;
}

export type TextBoxConnectorAnchor =
  | "auto"
  | "top"
  | "bottom"
  | "left"
  | "right";

export type TextBoxConnectorStyle = "solid" | "dashed" | "dotted";

export interface TextBoxConnection {
  targetMemberId: MemberId;
  sourceAnchor: TextBoxConnectorAnchor;
  targetAnchor: TextBoxConnectorAnchor;
  style: TextBoxConnectorStyle;
  color: string;
  strokeWidth: number;
}

/**
 * Backward-compatible standalone text object (Phase C foundation).
 * Kept strictly separate from `FamilyTreeData` and never counted as a member.
 */
export interface IndependentTextObject {
  readonly id: string;
  pageNumber: number;
  xPt: number;
  yPt: number;
  widthPt: number;
  heightPt: number;
  text: string;
  fontFamily?: string;
  fontSizePt?: number;
  fontWeight?: 400 | 600 | 700;
  fontStyle?: "normal" | "italic";
  underline?: boolean;
  lineSpacing?: number;
  textAlign?: HeadingAlignment;
  showBorder?: boolean;
  borderWidthPt?: number;
  locked?: boolean;
  connection?: TextBoxConnection;
}

export type AddressFieldKey =
  | "villageOrTown"
  | "wardNumber"
  | "panchayatOrMunicipality"
  | "postOffice"
  | "policeStation"
  | "block"
  | "subdivision"
  | "district"
  | "state"
  | "pinCode"
  | "customReference";

export type MemberTableColumnId =
  | "serial"
  | "fullName"
  | "relationship"
  | "parentOrSpouse"
  | "livingStatus"
  | "age"
  | "dateOfBirth"
  | "dateOfDeath"
  | "address"
  | "remarks";

export interface FormalDocumentPageSettings {
  paperSize: PaperSizeId;
  customDimensionsMm: PaperDimensionsMm;
  orientation: PageOrientation;
  marginsMm: PageMarginsMm;
  pageNumbering: PageNumberingConfig;
  multipageEnabled: boolean;
}

export interface FormalDocumentTypography {
  fontFamily: string;
  fontSizePt: number;
  lineSpacing: number;
}

export interface FormalDocumentHeadingSettings {
  isCustomTitle?: boolean;
  subtitle?: string;
  alignment?: HeadingAlignment;
  fontSizePt?: number;
  fontWeight?: 600 | 700;
  showUnderline?: boolean;
  spacingAfterPt?: number;
  repeatOnAllPages?: boolean;
}

export interface FormalDocumentAddressSettings {
  villageOrTown?: string;
  wardNumber?: string;
  panchayatOrMunicipality?: string;
  postOffice?: string;
  policeStation?: string;
  block?: string;
  subdivision?: string;
  district?: string;
  state?: string;
  pinCode?: string;
  customReferenceLabel?: string;
  customReferenceValue?: string;
  visibleFields?: Partial<Record<AddressFieldKey, boolean>>;
  showEmptyHandwrittenLines?: boolean;
}

export interface ChartDisplaySettings {
  boxBorderStyle: MemberBoxBorderStyle;
  boxCornerStyle?: MemberBoxCornerStyle;
  borderWidthPt?: number;
  nodePaddingPt?: number;
  nameFontWeight?: 600 | 700;
  relationshipLabelFontSizePt?: number;
  deceasedDisplayMode?: DeceasedDisplayMode;
  showRelationshipLabels: boolean;
  showDeceasedStatus: boolean;
  showGender?: boolean;
  showAge?: boolean;
  showDateOfBirth?: boolean;
  showDateOfDeath?: boolean;
  showAddress?: boolean;
  showRemarks?: boolean;
  showAddressSection: boolean;
  showMemberDetailsTable: boolean;
  layoutDensity: LayoutDensityMode;
}

export interface MemberTableSettings {
  visibleColumns?: MemberTableColumnId[];
  repeatHeaderOnPages?: boolean;
}

export interface DocumentBorderSettings {
  style: DocumentBorderStyle;
  thicknessPt: number;
  insetPt: number;
}

export interface FormalDeclarationSettings {
  showDeclaration: boolean;
  heading?: string;
  declarationText: string;
  fontSizePt?: number;
  showPlaceAndDate: boolean;
  place: string;
  date: string;
  showApplicantSignature: boolean;
  applicantName: string;
  signatureCount?: 1 | 2 | 3;
  signatureLabels?: string[];
  signatureAlignment?: HeadingAlignment;
  signatureLineWidthPt?: number;
  signatureSpacingPt?: number;
}

export interface FamilyTreeDocumentSettings {
  /** Localized or user-specified formal chart title (e.g., "Family Genealogy") */
  documentTitle: string;
  /** Document language ID from the shared 15-language registry (default: "en") */
  language: LanguageId;
  /** Formal monochrome chart template */
  templateId: FamilyTreeTemplateId;
  /** Layout strategy mode (Traditional active; Smart Auto / Flexible / Manual planned for Phase B/C) */
  layoutMode?: AdaptiveLayoutMode;
  /** Optional smart family planning preferences */
  planning?: FamilyPlanningSettings;
  page: FormalDocumentPageSettings;
  typography: FormalDocumentTypography;
  heading?: FormalDocumentHeadingSettings;
  address?: FormalDocumentAddressSettings;
  display: ChartDisplaySettings;
  memberTable?: MemberTableSettings;
  documentBorder?: DocumentBorderSettings;
  declaration: FormalDeclarationSettings;
  /** Future Phase C manual node position & formatting overrides keyed by MemberId */
  layoutOverrides?: Record<string, MemberNodeOverride>;
  /** Future Phase C standalone text objects (not counted as family members) */
  independentTextObjects?: IndependentTextObject[];
}
