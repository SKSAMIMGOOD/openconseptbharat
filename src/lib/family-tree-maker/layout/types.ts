/**
 * Free Family Tree Maker — Layout Engine Types
 *
 * All coordinates and dimensions use PostScript points (pt, 72 pt = 1 inch)
 * converted from millimeters via `mmToPoints` in `@/constants/design-dimensions`.
 * Completely independent of React rendering.
 */

import type {
  AdaptiveLayoutMode,
  FamilyTreeTemplateId,
  HeadingAlignment,
  MemberBoxBorderStyle,
  MemberBoxCornerStyle,
} from "../types/document.ts";
import type {
  PageOrientation,
  PaperSizeId,
} from "../../question-paper-maker/types/page-layout.ts";
import type {
  FamilyRelationship,
  LivingStatus,
  MemberId,
  ParentChildNature,
  RelationshipId,
} from "../types/family.ts";

export interface Point2D {
  x: number;
  y: number;
}

export interface RectBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ReservedDocumentSpacePt {
  headerHeightPt: number;
  footerHeightPt: number;
}

export interface LayoutNodeStyleOverride {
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

export interface LayoutNode {
  memberId: MemberId;
  x: number;
  y: number;
  width: number;
  height: number;
  generation: number;
  branchIndex: number;
  fullName: string;
  nameLines: string[];
  relationshipLabel: string | null;
  statusLabel: string | null;
  additionalLines?: string[];
  isCustomRelationshipLabel?: boolean;
  isLocked?: boolean;
  isManuallyPositioned?: boolean;
  styleOverride?: LayoutNodeStyleOverride;
  livingStatus: LivingStatus;
  isRoot: boolean;
  fontSizePt: number;
  lineHeightPt: number;
  paddingPt: number;
  pageNumber: number;
}

export type ConnectorStyle =
  | "parent-child-biological"
  | "parent-child-nonbiological"
  | "spouse"
  | "unspecified";

export interface LayoutEdge {
  relationshipId: RelationshipId;
  kind: FamilyRelationship["kind"];
  nature?: ParentChildNature;
  fromMemberId: MemberId;
  toMemberId: MemberId;
  points: Point2D[];
  style: ConnectorStyle;
  label?: string;
  isCrossPage: boolean;
}

export interface CrossPageContinuation {
  memberId: MemberId;
  memberName: string;
  targetMemberId: MemberId;
  targetMemberName: string;
  targetPage: number;
  relationshipLabel: string;
}

export interface LayoutPage {
  pageNumber: number;
  widthPt: number;
  heightPt: number;
  availableAreaPt: RectBounds;
  nodeIds: MemberId[];
  continuationNotes: CrossPageContinuation[];
}

export interface LayoutWarning {
  code:
    | "CONTRADICTORY_GENERATIONS"
    | "DISCONNECTED_BRANCHES"
    | "PAGE_OVERFLOW"
    | "OVERSIZED_NODE"
    | "CONNECTOR_ROUTING_CONFLICT";
  severity: "info" | "warning";
  message: string;
}

export interface LayoutSuggestion {
  type: "landscape" | "larger-paper" | "compact-mode" | "enable-multipage";
  message: string;
}

export interface MemberTableRow {
  index: number;
  memberId: MemberId;
  fullName: string;
  relationshipToRoot: string;
  livingStatusLabel: string;
  generation: number;
}

export interface EffectiveLayoutMeta {
  effectivePaperSize: PaperSizeId;
  effectiveOrientation: PageOrientation;
  effectiveLayoutMode: Exclude<AdaptiveLayoutMode, "manual-positioning">;
  autoAdjustedOrientation: boolean;
  autoAdjustedPaper: boolean;
  statusSummary: string;
}

export interface FamilyTreeLayoutResult {
  templateId: FamilyTreeTemplateId;
  orientationMode: "vertical" | "horizontal";
  nodes: LayoutNode[];
  edges: LayoutEdge[];
  pages: LayoutPage[];
  paperDimensionsPt: { width: number; height: number };
  availableAreaPt: RectBounds;
  contentBoundsPt: { width: number; height: number };
  overflowsPage: boolean;
  warnings: LayoutWarning[];
  suggestions: LayoutSuggestion[];
  memberTableRows: MemberTableRow[];
  effectiveMeta?: EffectiveLayoutMeta;
}
