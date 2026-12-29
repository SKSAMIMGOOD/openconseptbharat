/**
 * Free Family Tree Maker — Formal Template & Document Composition Types
 *
 * All coordinates and dimensions are in PostScript points (pt).
 * Reusable by live preview, PDF export, PNG export, and direct printing.
 */

import type { PageOrientation } from "../../question-paper-maker/types/page-layout.ts";
import type {
  CrossPageContinuation,
  FamilyTreeLayoutResult,
  LayoutEdge,
  LayoutNode,
  LayoutSuggestion,
  LayoutWarning,
  Point2D,
  RectBounds,
} from "../layout/types.ts";
import type {
  DocumentBorderStyle,
  FamilyTreeTemplateId,
  HeadingAlignment,
  MemberBoxBorderStyle,
  MemberBoxCornerStyle,
  MemberTableColumnId,
  TextBoxConnection,
  TextBoxConnectorStyle,
} from "../types/document.ts";
import type { MemberId } from "../types/family.ts";

export interface ComposedTextBoxConnector {
  textObjectId: string;
  targetMemberId: MemberId;
  pageNumber: number;
  points: Point2D[];
  style: TextBoxConnectorStyle;
  color: string;
  strokeWidth: number;
  hasCollision?: boolean;
}

export interface FormalTemplateConfig {
  readonly id: FamilyTreeTemplateId;
  readonly displayName: string;
  readonly description: string;
  readonly defaultOrientationMode: "vertical" | "horizontal";
  readonly recommendedOrientation: PageOrientation;
  readonly defaultTypography: {
    fontSizePt: number;
    headingFontSizePt: number;
    lineSpacing: number;
  };
  readonly defaultNodeAppearance: {
    borderStyle: MemberBoxBorderStyle;
    cornerStyle: MemberBoxCornerStyle;
    paddingPt: number;
  };
  readonly defaultBorderStyle: DocumentBorderStyle;
  readonly isCompact: boolean;
  readonly includesMemberTableByDefault: boolean;
  readonly thumbnailLayout: "vertical" | "horizontal" | "compact" | "table";
}

export interface ComposedBorderBox {
  style: DocumentBorderStyle;
  thicknessPt: number;
  outerRect: RectBounds;
  innerRect?: RectBounds;
}

export interface ComposedHeadingBlock {
  x: number;
  y: number;
  width: number;
  height: number;
  titleLines: string[];
  subtitleLines: string[];
  alignment: HeadingAlignment;
  fontSizePt: number;
  fontWeight: 600 | 700;
  showUnderline: boolean;
}

export interface ComposedAddressItem {
  label: string;
  value: string;
  isBlankLine: boolean;
}

export interface ComposedAddressBlock {
  x: number;
  y: number;
  width: number;
  height: number;
  items: ComposedAddressItem[];
  fontSizePt: number;
  lineHeightPt: number;
}

export interface ComposedTableColumn {
  id: MemberTableColumnId;
  header: string;
  x: number;
  width: number;
}

export interface ComposedTableRow {
  rowIndex: number;
  cells: Record<MemberTableColumnId, string[]>;
  height: number;
}

export interface ComposedTableBlock {
  x: number;
  y: number;
  width: number;
  height: number;
  headerHeight: number;
  columns: ComposedTableColumn[];
  rows: ComposedTableRow[];
  fontSizePt: number;
  lineHeightPt: number;
}

export interface ComposedDeclarationBlock {
  x: number;
  y: number;
  width: number;
  height: number;
  heading: string;
  lines: string[];
  fontSizePt: number;
  lineHeightPt: number;
}

export interface ComposedSignatureSlot {
  x: number;
  y: number;
  width: number;
  label: string;
}

export interface ComposedSignatureBlock {
  x: number;
  y: number;
  width: number;
  height: number;
  placeText?: string;
  dateText?: string;
  slots: ComposedSignatureSlot[];
  fontSizePt: number;
}

export interface ComposedTextObject {
  id: string;
  pageNumber: number;
  x: number;
  y: number;
  width: number;
  height: number;
  lines: string[];
  fontFamily: string;
  fontSizePt: number;
  fontWeight: 400 | 600 | 700;
  fontStyle: "normal" | "italic";
  underline: boolean;
  lineHeightPt: number;
  textAlign: HeadingAlignment;
  showBorder: boolean;
  borderWidthPt: number;
  locked: boolean;
  connection?: TextBoxConnection;
}

export interface ComposedDocumentPage {
  pageNumber: number;
  widthPt: number;
  heightPt: number;
  border?: ComposedBorderBox;
  heading?: ComposedHeadingBlock;
  address?: ComposedAddressBlock;
  chartNodes: LayoutNode[];
  chartEdges: LayoutEdge[];
  continuationNotes: CrossPageContinuation[];
  textObjects?: ComposedTextObject[];
  textBoxConnectors?: ComposedTextBoxConnector[];
  memberTable?: ComposedTableBlock;
  declaration?: ComposedDeclarationBlock;
  signature?: ComposedSignatureBlock;
  footerText?: string;
}

export interface ComposedDocument {
  template: FormalTemplateConfig;
  layout: FamilyTreeLayoutResult;
  pages: ComposedDocumentPage[];
  warnings: LayoutWarning[];
  suggestions: LayoutSuggestion[];
}
