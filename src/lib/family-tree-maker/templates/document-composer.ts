/**
 * Free Family Tree Maker — Unified Formal Document Composition Engine
 *
 * Combines:
 * 1. Page geometry & document borders (none / single / double)
 * 2. Formal document heading (localized default or custom title + subtitle)
 * 3. Optional address / document information block
 * 4. Phase 3 genealogy chart layout (`computeFamilyTreeLayout`)
 * 5. Optional member information table (with repeated headers & row pagination)
 * 6. Optional declaration block
 * 7. Optional place, date, and blank signature spaces
 * 8. Page numbering
 *
 * Uses PostScript points (pt) consistently. Pure and reusable by live preview,
 * PDF export, PNG export, and direct printing.
 */

import { mmToPoints } from "../../../constants/design-dimensions.ts";
import { getFamilyTreeDictionary } from "../languages/dictionary.ts";
import {
  computeOptionalPlanningSlots,
  resolveEstimatedMemberCount,
} from "../planning/planner.ts";
import {
  computeFamilyTreeLayout,
  routeTextBoxConnectors,
  type ComputeLayoutOptions,
} from "../layout/index.ts";
import {
  defaultTextWidthMeasurer,
  formatMemberDisplayName,
  wrapTextToWidth,
  type TextWidthMeasurer,
} from "../layout/node-measurement.ts";
import { resolveRelationshipToRoot } from "../relations/relationship-resolver.ts";
import type {
  AddressFieldKey,
  FamilyTreeDocumentSettings,
  MemberTableColumnId,
} from "../types/document.ts";
import type {
  FamilyMember,
  FamilyTreeData,
  ParentChildRelationship,
  SpouseRelationship,
} from "../types/family.ts";
import { getFormalTemplateConfig } from "./registry.ts";
import type {
  ComposedAddressBlock,
  ComposedAddressItem,
  ComposedBorderBox,
  ComposedDeclarationBlock,
  ComposedDocument,
  ComposedDocumentPage,
  ComposedHeadingBlock,
  ComposedSignatureBlock,
  ComposedSignatureSlot,
  ComposedTableBlock,
  ComposedTableColumn,
  ComposedTableRow,
  ComposedTextObject,
} from "./types.ts";

const ADDRESS_FIELD_ORDER: readonly AddressFieldKey[] = [
  "villageOrTown",
  "wardNumber",
  "panchayatOrMunicipality",
  "postOffice",
  "policeStation",
  "block",
  "subdivision",
  "district",
  "state",
  "pinCode",
  "customReference",
];

const DEFAULT_TABLE_COLUMNS: readonly MemberTableColumnId[] = [
  "serial",
  "fullName",
  "relationship",
  "parentOrSpouse",
  "livingStatus",
];

const COLUMN_WEIGHTS: Record<MemberTableColumnId, number> = {
  serial: 0.7,
  fullName: 2.2,
  relationship: 1.5,
  parentOrSpouse: 2.1,
  livingStatus: 1.1,
  age: 0.7,
  dateOfBirth: 1.2,
  dateOfDeath: 1.2,
  address: 2.2,
  remarks: 1.8,
};

function buildDocumentBorder(
  widthPt: number,
  heightPt: number,
  settings: FamilyTreeDocumentSettings,
  defaultStyle: "none" | "single" | "double"
): ComposedBorderBox | undefined {
  const borderCfg = settings.documentBorder;
  const style = borderCfg?.style ?? defaultStyle;
  if (style === "none") return undefined;

  const inset = Math.max(4, borderCfg?.insetPt ?? 10);
  const thicknessPt = Math.max(0.4, borderCfg?.thicknessPt ?? 0.8);
  const outerRect = {
    x: inset,
    y: inset,
    width: Math.max(40, widthPt - inset * 2),
    height: Math.max(40, heightPt - inset * 2),
  };

  if (style === "double") {
    const gap = 3;
    return {
      style,
      thicknessPt,
      outerRect,
      innerRect: {
        x: outerRect.x + gap,
        y: outerRect.y + gap,
        width: Math.max(30, outerRect.width - gap * 2),
        height: Math.max(30, outerRect.height - gap * 2),
      },
    };
  }

  return { style, thicknessPt, outerRect };
}

function buildHeadingBlock(
  x: number,
  y: number,
  width: number,
  settings: FamilyTreeDocumentSettings,
  defaultHeadingPt: number,
  measureWidth: TextWidthMeasurer
): ComposedHeadingBlock {
  const dict = getFamilyTreeDictionary(settings.language);
  const fontFamily = settings.typography.fontFamily || "Inter";
  const fontSizePt = settings.heading?.fontSizePt ?? defaultHeadingPt;
  const fontWeight = settings.heading?.fontWeight ?? 700;
  const alignment = settings.heading?.alignment ?? "center";
  const showUnderline = settings.heading?.showUnderline ?? true;

  const rawTitle = settings.heading?.isCustomTitle
    ? settings.documentTitle
    : dict.document.defaultDocumentTitle;
  const titleLines = wrapTextToWidth(
    rawTitle || dict.document.defaultDocumentTitle,
    width,
    fontFamily,
    fontSizePt,
    fontWeight,
    measureWidth
  );

  const subtitle = settings.heading?.subtitle?.trim() || "";
  const subtitleLines = subtitle
    ? wrapTextToWidth(subtitle, width, fontFamily, 9.5, 400, measureWidth)
    : [];

  const titleHeight = titleLines.length * fontSizePt * 1.25;
  const subHeight =
    subtitleLines.length > 0 ? subtitleLines.length * 9.5 * 1.25 + 3 : 0;
  const underlineHeight = showUnderline ? 5 : 0;
  const spacingAfter = settings.heading?.spacingAfterPt ?? 8;

  return {
    x,
    y,
    width,
    height: Math.ceil(titleHeight + subHeight + underlineHeight + spacingAfter),
    titleLines,
    subtitleLines,
    alignment,
    fontSizePt,
    fontWeight,
    showUnderline,
  };
}

function buildAddressBlock(
  x: number,
  y: number,
  width: number,
  settings: FamilyTreeDocumentSettings
): ComposedAddressBlock | undefined {
  if (!settings.display.showAddressSection) return undefined;

  const dict = getFamilyTreeDictionary(settings.language);
  const addr = settings.address ?? {};
  const showBlank = Boolean(addr.showEmptyHandwrittenLines);
  const items: ComposedAddressItem[] = [];

  for (const key of ADDRESS_FIELD_ORDER) {
    if (addr.visibleFields && addr.visibleFields[key] === false) continue;

    if (key === "customReference") {
      const val = addr.customReferenceValue?.trim() ?? "";
      const label =
        addr.customReferenceLabel?.trim() || dict.addressFields.customReference;
      if (val) {
        items.push({ label, value: val, isBlankLine: false });
      } else if (showBlank && addr.visibleFields?.customReference) {
        items.push({ label, value: "____________________", isBlankLine: true });
      }
      continue;
    }

    const val = (addr[key] ?? "").trim();
    if (val) {
      items.push({
        label: dict.addressFields[key],
        value: val,
        isBlankLine: false,
      });
    } else if (showBlank) {
      items.push({
        label: dict.addressFields[key],
        value: "____________________",
        isBlankLine: true,
      });
    }
  }

  if (items.length === 0) return undefined;

  const fontSizePt = 8.5;
  const lineHeightPt = 12;
  const rows = Math.ceil(items.length / 2);
  const height = rows * lineHeightPt + 12;

  return {
    x,
    y,
    width,
    height,
    items,
    fontSizePt,
    lineHeightPt,
  };
}

function getExplicitParentOrSpouseSummary(
  member: FamilyMember,
  tree: FamilyTreeData,
  memberMap: Map<string, FamilyMember>
): string {
  const parts: string[] = [];
  const parents = tree.relationships
    .filter(
      (r): r is ParentChildRelationship =>
        r.kind === "parent-child" && r.childId === member.id
    )
    .map((r) => memberMap.get(r.parentId)?.fullName)
    .filter((n): n is string => Boolean(n));

  if (parents.length > 0) {
    parts.push(`Parent: ${parents.join(", ")}`);
  }

  const spouses = tree.relationships
    .filter(
      (r): r is SpouseRelationship =>
        r.kind === "spouse" &&
        (r.memberAId === member.id || r.memberBId === member.id)
    )
    .map((r) =>
      memberMap.get(r.memberAId === member.id ? r.memberBId : r.memberAId)
        ?.fullName
    )
    .filter((n): n is string => Boolean(n));

  if (spouses.length > 0) {
    parts.push(`Spouse: ${spouses.join(", ")}`);
  }

  return parts.join(" | ") || "—";
}

function buildTableColumns(
  x: number,
  totalWidth: number,
  visibleCols: readonly MemberTableColumnId[],
  settings: FamilyTreeDocumentSettings
): ComposedTableColumn[] {
  const dict = getFamilyTreeDictionary(settings.language);
  const totalWeight = visibleCols.reduce(
    (sum, col) => sum + (COLUMN_WEIGHTS[col] ?? 1),
    0
  );
  let cursorX = x;
  return visibleCols.map((colId) => {
    const colW = (totalWidth * (COLUMN_WEIGHTS[colId] ?? 1)) / totalWeight;
    const col: ComposedTableColumn = {
      id: colId,
      header: dict.tableColumns[colId],
      x: cursorX,
      width: colW,
    };
    cursorX += colW;
    return col;
  });
}

function buildAllTableRows(
  tree: FamilyTreeData,
  columns: readonly ComposedTableColumn[],
  settings: FamilyTreeDocumentSettings,
  measureWidth: TextWidthMeasurer
): ComposedTableRow[] {
  const dict = getFamilyTreeDictionary(settings.language);
  const memberMap = new Map(tree.members.map((m) => [m.id, m]));
  const fontFamily = settings.typography.fontFamily || "Inter";
  const fontSizePt = 8.5;
  const lineHeightPt = 11;

  return tree.members.map((member, index) => {
    const cells = {} as Record<MemberTableColumnId, string[]>;
    let maxLines = 1;

    for (const col of columns) {
      let raw = "—";
      switch (col.id) {
        case "serial":
          raw = String(index + 1);
          break;
        case "fullName":
          raw = formatMemberDisplayName(member, settings);
          break;
        case "relationship":
          raw = resolveRelationshipToRoot(
            tree,
            member.id,
            settings.language
          ).label;
          break;
        case "parentOrSpouse":
          raw = getExplicitParentOrSpouseSummary(member, tree, memberMap);
          break;
        case "livingStatus":
          raw = dict.livingStatus[member.livingStatus];
          break;
        case "age":
          raw = member.age || "—";
          break;
        case "dateOfBirth":
          raw = member.dateOfBirth || "—";
          break;
        case "dateOfDeath":
          raw = member.dateOfDeath || "—";
          break;
        case "address":
          raw = member.address || "—";
          break;
        case "remarks":
          raw = member.remarks || "—";
          break;
      }

      const wrapped = wrapTextToWidth(
        raw,
        Math.max(18, col.width - 8),
        fontFamily,
        fontSizePt,
        400,
        measureWidth
      );
      cells[col.id] = wrapped;
      maxLines = Math.max(maxLines, wrapped.length);
    }

    return {
      rowIndex: index + 1,
      cells,
      height: maxLines * lineHeightPt + 8,
    };
  });
}

function buildDeclarationBlock(
  x: number,
  y: number,
  width: number,
  settings: FamilyTreeDocumentSettings,
  measureWidth: TextWidthMeasurer
): ComposedDeclarationBlock | undefined {
  if (!settings.declaration.showDeclaration) return undefined;
  const text = settings.declaration.declarationText.trim();
  if (!text) return undefined;

  const dict = getFamilyTreeDictionary(settings.language);
  const heading =
    settings.declaration.heading?.trim() || dict.document.declarationHeading;
  const fontSizePt = settings.declaration.fontSizePt ?? 9;
  const lineHeightPt = fontSizePt * 1.35;
  const fontFamily = settings.typography.fontFamily || "Inter";

  const lines = wrapTextToWidth(
    text,
    width,
    fontFamily,
    fontSizePt,
    400,
    measureWidth
  );

  const height = 16 + lines.length * lineHeightPt + 8;

  return {
    x,
    y,
    width,
    height,
    heading,
    lines,
    fontSizePt,
    lineHeightPt,
  };
}

function buildSignatureBlock(
  x: number,
  y: number,
  width: number,
  settings: FamilyTreeDocumentSettings
): ComposedSignatureBlock | undefined {
  const decl = settings.declaration;
  if (!decl.showApplicantSignature && !decl.showPlaceAndDate) return undefined;

  const dict = getFamilyTreeDictionary(settings.language);
  const fontSizePt = 8.5;
  const slots: ComposedSignatureSlot[] = [];

  if (decl.showApplicantSignature) {
    const count = decl.signatureCount ?? 1;
    const slotW = decl.signatureLineWidthPt ?? 125;
    const gap = 20;
    const totalSlotsW = count * slotW + (count - 1) * gap;
    const align = decl.signatureAlignment ?? "right";

    let startX = x;
    if (align === "center") {
      startX = x + Math.max(0, (width - totalSlotsW) / 2);
    } else if (align === "right") {
      startX = x + Math.max(0, width - totalSlotsW);
    }

    const defaultLabels = [
      dict.document.applicantSignature,
      dict.document.witnessSignature1,
      dict.document.witnessSignature2,
    ];

    for (let i = 0; i < count; i++) {
      slots.push({
        x: startX + i * (slotW + gap),
        y: y + (decl.signatureSpacingPt ?? 22),
        width: Math.min(slotW, width),
        label: decl.signatureLabels?.[i]?.trim() || defaultLabels[i],
      });
    }
  }

  const placeText = decl.showPlaceAndDate
    ? `${dict.document.placeLabel}: ${decl.place?.trim() || "__________________"}`
    : undefined;
  const dateText = decl.showPlaceAndDate
    ? `${dict.document.dateLabel}: ${decl.date?.trim() || "______________"}`
    : undefined;

  const height =
    (decl.showApplicantSignature ? (decl.signatureSpacingPt ?? 22) + 24 : 0) +
    (decl.showPlaceAndDate ? 18 : 0);

  return {
    x,
    y,
    width,
    height,
    placeText,
    dateText,
    slots,
    fontSizePt,
  };
}

export interface ComposeDocumentOptions extends ComputeLayoutOptions {
  /**
   * When true (live Planning Preview only), reserves vertical chart space for
   * unassigned planning slots before placing the member table, declaration, or signature.
   * Never set for Printable Preview, PDF, PNG, or Print.
   */
  includePlanningSpace?: boolean;
}

export function composeFamilyTreeDocument(
  tree: FamilyTreeData,
  settings: FamilyTreeDocumentSettings,
  options?: ComposeDocumentOptions
): ComposedDocument {
  const measureWidth = options?.measureWidth ?? defaultTextWidthMeasurer;
  const template = getFormalTemplateConfig(settings.templateId);

  const marginLeft = mmToPoints(settings.page.marginsMm.leftMm);
  const marginRight = mmToPoints(settings.page.marginsMm.rightMm);
  const marginTop = mmToPoints(settings.page.marginsMm.topMm);
  const marginBottom = mmToPoints(settings.page.marginsMm.bottomMm);

  // Measure preliminary heading + address using A4-compatible width estimate, then refine after page dimensions
  const prelimLayout = computeFamilyTreeLayout(tree, settings, options);
  const paperW = prelimLayout.paperDimensionsPt.width;
  const paperH = prelimLayout.paperDimensionsPt.height;
  const contentW = Math.max(120, paperW - marginLeft - marginRight);

  const heading = buildHeadingBlock(
    marginLeft,
    marginTop,
    contentW,
    settings,
    template.defaultTypography.headingFontSizePt,
    measureWidth
  );
  const address = buildAddressBlock(
    marginLeft,
    marginTop + heading.height,
    contentW,
    settings
  );

  const topReserved = heading.height + (address?.height ?? 0) + 8;
  const layout = computeFamilyTreeLayout(tree, settings, {
    ...options,
    reservedSpacePt: {
      headerHeightPt: topReserved,
      footerHeightPt: 26,
    },
  });

  const buildPageTextObjects = (
    pageNumber: number,
    pageW: number,
    pageH: number
  ): ComposedTextObject[] =>
    (settings.independentTextObjects ?? [])
      .filter((obj) => obj.pageNumber === pageNumber)
      .map((obj) => {
        const fontFamily =
          obj.fontFamily || settings.typography.fontFamily || "Inter";
        const fontSizePt = Math.max(8, obj.fontSizePt ?? 10);
        const fontWeight = obj.fontWeight ?? 400;
        const lineHeightPt = fontSizePt * (obj.lineSpacing ?? 1.35);
        const pad = 6;
        const lines: string[] = [];
        for (const rawLine of obj.text.split(/\r?\n/)) {
          lines.push(
            ...wrapTextToWidth(
              rawLine,
              Math.max(24, obj.widthPt - pad * 2),
              fontFamily,
              fontSizePt,
              fontWeight,
              measureWidth
            )
          );
        }
        const minH = Math.max(22, lines.length * lineHeightPt + pad * 2);
        const effectiveW = Math.max(48, obj.widthPt);
        const effectiveH = Math.max(obj.heightPt, minH);
        return {
          id: obj.id,
          pageNumber: obj.pageNumber,
          x: Math.max(marginLeft, Math.min(obj.xPt, pageW - marginRight - effectiveW)),
          y: Math.max(marginTop, Math.min(obj.yPt, pageH - marginBottom - effectiveH)),
          width: effectiveW,
          height: effectiveH,
          lines,
          fontFamily,
          fontSizePt,
          fontWeight,
          fontStyle: obj.fontStyle ?? "normal",
          underline: Boolean(obj.underline),
          lineHeightPt,
          textAlign: obj.textAlign ?? "left",
          showBorder: Boolean(obj.showBorder),
          borderWidthPt: obj.borderWidthPt ?? 0.7,
          locked: Boolean(obj.locked),
          connection: obj.connection,
        };
      });

  const pages: ComposedDocumentPage[] = layout.pages.map((p) => {
    const pageNodes = layout.nodes.filter((n) => n.pageNumber === p.pageNumber);
    const pageNodeSet = new Set(pageNodes.map((n) => n.memberId));
    const pageEdges = layout.edges.filter(
      (e) =>
        !e.isCrossPage &&
        pageNodeSet.has(e.fromMemberId) &&
        pageNodeSet.has(e.toMemberId)
    );

    const includeHeader =
      p.pageNumber === 1 || Boolean(settings.heading?.repeatOnAllPages);

    return {
      pageNumber: p.pageNumber,
      widthPt: p.widthPt,
      heightPt: p.heightPt,
      border: buildDocumentBorder(
        p.widthPt,
        p.heightPt,
        settings,
        template.defaultBorderStyle
      ),
      heading: includeHeader ? heading : undefined,
      address: p.pageNumber === 1 ? address : undefined,
      chartNodes: pageNodes,
      chartEdges: pageEdges,
      continuationNotes: p.continuationNotes,
      textObjects: buildPageTextObjects(p.pageNumber, p.widthPt, p.heightPt),
    };
  });

  // Determine cursor Y at bottom of last chart page
  const lastChartPage = pages[pages.length - 1];
  let maxChartBottomY = marginTop + topReserved + 20;
  for (const n of lastChartPage.chartNodes) {
    maxChartBottomY = Math.max(maxChartBottomY, n.y + n.height + 14);
  }

  if (options?.includePlanningSpace) {
    const est = resolveEstimatedMemberCount(settings.planning);
    if (est && est > tree.members.length) {
      const previewSlots = computeOptionalPlanningSlots({
        settings,
        actualMemberCount: tree.members.length,
        startX: layout.availableAreaPt.x,
        startY: maxChartBottomY + 4,
        availableWidth: layout.availableAreaPt.width,
        maxBottomY: paperH - marginBottom - 26,
        pageNumber: lastChartPage.pageNumber,
        blockedRects: lastChartPage.chartNodes.map((n) => ({
          x: n.x,
          y: n.y,
          width: n.width,
          height: n.height,
        })),
      });
      for (const slot of previewSlots) {
        maxChartBottomY = Math.max(maxChartBottomY, slot.y + slot.height + 14);
      }
    }
  }

  let currentPageIndex = pages.length - 1;
  let cursorY = maxChartBottomY;
  const maxContentBottomY = paperH - marginBottom - 26;

  const appendNewPage = () => {
    const nextNum = pages.length + 1;
    const newPage: ComposedDocumentPage = {
      pageNumber: nextNum,
      widthPt: paperW,
      heightPt: paperH,
      border: buildDocumentBorder(
        paperW,
        paperH,
        settings,
        template.defaultBorderStyle
      ),
      heading: settings.heading?.repeatOnAllPages ? heading : undefined,
      chartNodes: [],
      chartEdges: [],
      continuationNotes: [],
      textObjects: buildPageTextObjects(nextNum, paperW, paperH),
    };
    pages.push(newPage);
    currentPageIndex = pages.length - 1;
    cursorY =
      marginTop +
      (settings.heading?.repeatOnAllPages ? heading.height + 6 : 4);
  };

  // Optional Member Details Table
  const includeTable =
    settings.display.showMemberDetailsTable ||
    settings.templateId === "chart-with-member-table";

  if (includeTable && tree.members.length > 0) {
    const visibleCols =
      settings.memberTable?.visibleColumns &&
      settings.memberTable.visibleColumns.length > 0
        ? settings.memberTable.visibleColumns
        : DEFAULT_TABLE_COLUMNS;
    const columns = buildTableColumns(
      marginLeft,
      contentW,
      visibleCols,
      settings
    );
    const allRows = buildAllTableRows(tree, columns, settings, measureWidth);
    const headerHeight = 18;
    const repeatHeader = settings.memberTable?.repeatHeaderOnPages ?? true;

    let rowIdx = 0;
    let isFirstTableChunk = true;

    while (rowIdx < allRows.length) {
      const needHeader = isFirstTableChunk || repeatHeader;
      const minNeeded = (needHeader ? headerHeight : 0) + allRows[rowIdx].height;

      if (cursorY + minNeeded > maxContentBottomY) {
        appendNewPage();
      }

      const chunkRows: ComposedTableRow[] = [];
      const tableStartY = cursorY;
      let usedH = needHeader ? headerHeight : 0;

      while (
        rowIdx < allRows.length &&
        cursorY + usedH + allRows[rowIdx].height <= maxContentBottomY
      ) {
        chunkRows.push(allRows[rowIdx]);
        usedH += allRows[rowIdx].height;
        rowIdx++;
      }

      // Safety guard if a single row exceeds full page height
      if (chunkRows.length === 0 && rowIdx < allRows.length) {
        chunkRows.push(allRows[rowIdx]);
        usedH += allRows[rowIdx].height;
        rowIdx++;
      }

      pages[currentPageIndex].memberTable = {
        x: marginLeft,
        y: tableStartY,
        width: contentW,
        height: usedH,
        headerHeight: needHeader ? headerHeight : 0,
        columns,
        rows: chunkRows,
        fontSizePt: 8.5,
        lineHeightPt: 11,
      };

      cursorY = tableStartY + usedH + 12;
      isFirstTableChunk = false;
    }
  }

  // Optional Declaration
  const declBlock = buildDeclarationBlock(
    marginLeft,
    cursorY,
    contentW,
    settings,
    measureWidth
  );
  if (declBlock) {
    if (cursorY + declBlock.height > maxContentBottomY) {
      appendNewPage();
    }
    pages[currentPageIndex].declaration = {
      ...declBlock,
      y: cursorY,
    };
    cursorY += declBlock.height + 10;
  }

  // Optional Place/Date & Blank Signature Section (never split across pages)
  const sigBlock = buildSignatureBlock(marginLeft, cursorY, contentW, settings);
  if (sigBlock) {
    if (cursorY + sigBlock.height > maxContentBottomY) {
      appendNewPage();
    }
    const offset = cursorY - sigBlock.y;
    pages[currentPageIndex].signature = {
      ...sigBlock,
      y: cursorY,
      slots: sigBlock.slots.map((s) => ({ ...s, y: s.y + offset })),
    };
  }

  // Assign stable page numbering
  const totalPages = pages.length;
  if (settings.page.pageNumbering.enabled) {
    pages.forEach((p) => {
      p.footerText = `Page ${p.pageNumber} of ${totalPages}`;
    });
  }

  // Route custom text box-to-member annotation connectors using Phase 1 engine
  const allTextBoxes = pages.flatMap((p) =>
    (p.textObjects ?? []).map((t) => ({
      id: t.id,
      pageNumber: t.pageNumber,
      x: t.x,
      y: t.y,
      width: t.width,
      height: t.height,
      label: t.lines[0],
      connection: t.connection,
    }))
  );
  const pageBoundsByPage = new Map(
    layout.pages.map((p) => [p.pageNumber, p.availableAreaPt])
  );
  const tbResult = routeTextBoxConnectors(
    allTextBoxes,
    layout.nodes,
    layout.edges,
    { pageBoundsByPage }
  );
  for (const p of pages) {
    p.textBoxConnectors = tbResult.connectors.filter(
      (c) => c.pageNumber === p.pageNumber
    );
  }
  const combinedWarnings = [...layout.warnings];
  const nodeById = new Map(layout.nodes.map((n) => [n.memberId, n]));
  for (const rawTb of settings.independentTextObjects ?? []) {
    if (!rawTb.connection) continue;
    const targetNode = nodeById.get(rawTb.connection.targetMemberId);
    if (targetNode && targetNode.pageNumber !== rawTb.pageNumber) {
      combinedWarnings.push({
        code: "CONNECTOR_ROUTING_CONFLICT",
        severity: "warning",
        message: `Text box "${rawTb.text.slice(0, 24) || rawTb.id}" is on page ${rawTb.pageNumber}, while "${targetNode.fullName}" is on page ${targetNode.pageNumber}. Move both to the same page to connect them.`,
      });
    }
  }
  for (const c of tbResult.conflicts) {
    if (c.reason === "cross-page") continue;
    combinedWarnings.push({
      code: "CONNECTOR_ROUTING_CONFLICT",
      severity: "warning",
      message: c.message,
    });
  }

  return {
    template,
    layout,
    pages,
    warnings: combinedWarnings,
    suggestions: layout.suggestions,
  };
}
