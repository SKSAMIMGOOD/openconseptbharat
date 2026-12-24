"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Edit2,
  Info,
  Lock,
  Magnet,
  Maximize,
  Move,
  RotateCcw,
  Sparkles,
  Type,
  Unlock,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { Button } from "@/components/common/Button";
import {
  computeOptionalPlanningSlots,
  computeSnapPosition,
  getFamilyTreeDictionary,
  routeRelationshipEdges,
  validateManualNodePlacement,
  type ComposedDocument,
  type FamilyTreeData,
  type FamilyTreeDocumentSettings,
  type IndependentTextObject,
  type LayoutEdge,
  type LayoutNode,
  type MemberId,
  type MemberNodeOverride,
  type PlanningSlotOverride,
  type PlanningSlotPlaceholder,
  type RectBounds,
  type SnapGuide,
} from "@/lib/family-tree-maker";
import { getLanguageDefinition } from "@/lib/question-paper-maker/constants/languages";
import { cn } from "@/lib/utils/cn";

interface GenealogyPreviewPanelProps {
  tree: FamilyTreeData;
  document: ComposedDocument;
  settings: FamilyTreeDocumentSettings;
  selectedMemberId: MemberId | null;
  selectedTextObjectId: string | null;
  onSelectMember: (memberId: MemberId | null) => void;
  onSelectTextObject: (id: string | null) => void;
  onEditMemberDetails: (memberId: MemberId) => void;
  onUpdateMemberOverride: (
    memberId: MemberId,
    patch: Partial<MemberNodeOverride>,
    transactionId?: string
  ) => void;
  onResetMemberPosition: (memberId: MemberId) => void;
  onAddTextObject: (pageNumber: number) => void;
  onUpdateTextObject: (
    id: string,
    patch: Partial<IndependentTextObject>,
    transactionId?: string
  ) => void;
  onToggleManualMode: () => void;
  onOptimizeLayout: () => void;
  onInvalidPlacement: (reason: string) => void;
  onPageChange?: (pageNumber: number) => void;
  previewMode?: "planning" | "printable";
  onPreviewModeChange?: (mode: "planning" | "printable") => void;
  onUpdatePlanningSlotOverride?: (
    slotId: string,
    patch: PlanningSlotOverride
  ) => void;
  onSelectPlanningSlot?: (slot?: PlanningSlotPlaceholder) => void;
  onApplySuggestion?: (
    type: "landscape" | "larger-paper" | "compact-mode" | "enable-multipage"
  ) => void;
}

const DRAG_ACTIVATION_THRESHOLD_PX = 5;

type InteractionState =
  | {
      kind: "drag-member";
      id: MemberId;
      startClientX: number;
      startClientY: number;
      origX: number;
      origY: number;
      currX: number;
      currY: number;
      width: number;
      height: number;
      valid: boolean;
      hasMoved: boolean;
      reason?: string;
    }
  | {
      kind: "resize-member";
      id: MemberId;
      startClientX: number;
      startClientY: number;
      origW: number;
      origH: number;
      currW: number;
      currH: number;
      x: number;
      y: number;
      valid: boolean;
      reason?: string;
    }
  | {
      kind: "drag-text";
      id: string;
      startClientX: number;
      startClientY: number;
      origX: number;
      origY: number;
      currX: number;
      currY: number;
      width: number;
      height: number;
      valid: boolean;
      hasMoved: boolean;
    }
  | {
      kind: "resize-text";
      id: string;
      startClientX: number;
      startClientY: number;
      origW: number;
      origH: number;
      currW: number;
      currH: number;
      x: number;
      y: number;
    }
  | {
      kind: "drag-slot";
      id: string;
      startClientX: number;
      startClientY: number;
      origX: number;
      origY: number;
      currX: number;
      currY: number;
      width: number;
      height: number;
      valid: boolean;
      hasMoved: boolean;
      reason?: string;
    };

function buildPolylinePoints(edge: LayoutEdge): string {
  return edge.points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
}

function getStrokeDasharray(edge: LayoutEdge): string | undefined {
  if (edge.style === "parent-child-nonbiological") return "5 3";
  if (edge.style === "unspecified") return "2 3";
  return undefined;
}

export const GenealogyPreviewPanel: React.FC<GenealogyPreviewPanelProps> = ({
  tree,
  document: composedDoc,
  settings,
  selectedMemberId,
  selectedTextObjectId,
  onSelectMember,
  onSelectTextObject,
  onEditMemberDetails,
  onUpdateMemberOverride,
  onResetMemberPosition,
  onAddTextObject,
  onUpdateTextObject,
  onToggleManualMode,
  onOptimizeLayout,
  onInvalidPlacement,
  onPageChange,
  previewMode = "planning",
  onPreviewModeChange,
  onUpdatePlanningSlotOverride,
  onSelectPlanningSlot,
  onApplySuggestion,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const suppressNextSvgClickRef = useRef(false);
  const [zoomPercent, setZoomPercent] = useState<number>(100);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [snapEnabled, setSnapEnabled] = useState<boolean>(true);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [interaction, setInteraction] = useState<InteractionState | null>(null);
  const [snapGuides, setSnapGuides] = useState<SnapGuide[]>([]);

  const totalPages = Math.max(1, composedDoc.pages.length);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  useEffect(() => {
    onPageChange?.(currentPage);
  }, [currentPage, onPageChange]);

  const activePage = useMemo(
    () =>
      composedDoc.pages.find((p) => p.pageNumber === currentPage) ??
      composedDoc.pages[0],
    [composedDoc.pages, currentPage]
  );

  const langDef = getLanguageDefinition(settings.language);
  const dict = getFamilyTreeDictionary(settings.language);
  const paperW =
    activePage?.widthPt ?? composedDoc.layout.paperDimensionsPt.width;
  const paperH =
    activePage?.heightPt ?? composedDoc.layout.paperDimensionsPt.height;

  const handleFitToWidth = () => {
    const el = containerRef.current;
    if (!el) return;
    const availW = Math.max(240, el.clientWidth - 48);
    const pxAt100 = paperW * (96 / 72);
    const fitPct = Math.max(
      35,
      Math.min(160, Math.floor((availW / pxAt100) * 100))
    );
    setZoomPercent(fitPct);
  };

  const handleFitToPage = () => {
    const el = containerRef.current;
    if (!el) return;
    const availW = Math.max(240, el.clientWidth - 48);
    const availH = Math.max(240, el.clientHeight - 48);
    const pxW = paperW * (96 / 72);
    const pxH = paperH * (96 / 72);
    const fitPct = Math.max(
      25,
      Math.min(150, Math.floor(Math.min(availW / pxW, availH / pxH) * 100))
    );
    setZoomPercent(fitPct);
  };

  useEffect(() => {
    handleFitToWidth();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paperW, paperH]);

  const scale = (zoomPercent / 100) * (96 / 72);
  const isManualMode = settings.layoutMode === "manual-positioning";

  // Printable bounds on active page for boundary protection (respects header + reserved formal sections)
  const pagePrintableBounds: RectBounds = useMemo(() => {
    const base = composedDoc.layout.availableAreaPt;
    const topY = activePage?.address
      ? activePage.address.y + activePage.address.height + 4
      : activePage?.heading
        ? activePage.heading.y + activePage.heading.height + 4
        : base.y;
    let bottomLimit = paperH - 30;
    if (activePage?.memberTable) {
      bottomLimit = Math.min(bottomLimit, activePage.memberTable.y - 8);
    }
    if (activePage?.declaration) {
      bottomLimit = Math.min(bottomLimit, activePage.declaration.y - 8);
    }
    if (activePage?.signature) {
      bottomLimit = Math.min(bottomLimit, activePage.signature.y - 8);
    }
    return {
      x: base.x,
      y: topY,
      width: base.width,
      height: Math.max(80, bottomLimit - topY),
    };
  }, [composedDoc.layout.availableAreaPt, activePage, paperH]);

  // Apply live drag/resize preview to nodes & recalculate connectors smoothly
  const effectiveNodes: LayoutNode[] = useMemo(() => {
    const baseNodes = activePage?.chartNodes ?? [];
    if (
      !interaction ||
      (interaction.kind !== "drag-member" &&
        interaction.kind !== "resize-member") ||
      (interaction.kind === "drag-member" && !interaction.hasMoved)
    ) {
      return baseNodes;
    }
    return baseNodes.map((n) => {
      if (n.memberId !== interaction.id) return n;
      if (interaction.kind === "drag-member") {
        return { ...n, x: interaction.currX, y: interaction.currY };
      }
      return { ...n, width: interaction.currW, height: interaction.currH };
    });
  }, [activePage?.chartNodes, interaction]);

  const effectiveEdges: LayoutEdge[] = useMemo(() => {
    if (
      !interaction ||
      (interaction.kind !== "drag-member" &&
        interaction.kind !== "resize-member") ||
      (interaction.kind === "drag-member" && !interaction.hasMoved)
    ) {
      return activePage?.chartEdges ?? [];
    }
    return routeRelationshipEdges(
      tree,
      effectiveNodes,
      composedDoc.layout.orientationMode
    );
  }, [
    activePage?.chartEdges,
    interaction,
    tree,
    effectiveNodes,
    composedDoc.layout.orientationMode,
  ]);

  const selectedNode = effectiveNodes.find(
    (n) => n.memberId === selectedMemberId
  );
  const selectedTextObj = (activePage?.textObjects ?? []).find(
    (t) => t.id === selectedTextObjectId
  );
  const isSelectedLocked = Boolean(
    selectedNode?.isLocked || selectedTextObj?.locked
  );

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!interaction) return;

    if (
      (interaction.kind === "drag-member" ||
        interaction.kind === "drag-text" ||
        interaction.kind === "drag-slot") &&
      !interaction.hasMoved
    ) {
      const distPx = Math.hypot(
        e.clientX - interaction.startClientX,
        e.clientY - interaction.startClientY
      );
      if (distPx < DRAG_ACTIVATION_THRESHOLD_PX) {
        return;
      }
      try {
        svgRef.current?.setPointerCapture?.(e.pointerId);
      } catch {
        // Ignore if pointer capture is unavailable
      }
    }

    const dxPt = (e.clientX - interaction.startClientX) / scale;
    const dyPt = (e.clientY - interaction.startClientY) / scale;

    if (interaction.kind === "drag-member") {
      const otherRects = effectiveNodes
        .filter((n) => n.memberId !== interaction.id)
        .map((n) => ({ x: n.x, y: n.y, width: n.width, height: n.height }));

      const rawRect: RectBounds = {
        x: interaction.origX + dxPt,
        y: interaction.origY + dyPt,
        width: interaction.width,
        height: interaction.height,
      };
      const snapped = computeSnapPosition(
        rawRect,
        pagePrintableBounds,
        otherRects,
        { enabled: snapEnabled }
      );
      setSnapGuides(snapped.guides);

      const check = validateManualNodePlacement(
        {
          x: snapped.x,
          y: snapped.y,
          width: interaction.width,
          height: interaction.height,
        },
        pagePrintableBounds,
        otherRects
      );

      setInteraction({
        ...interaction,
        currX: snapped.x,
        currY: snapped.y,
        valid: check.valid,
        hasMoved: true,
        reason: check.reason,
      });
    } else if (interaction.kind === "resize-member") {
      const nextW = Math.max(68, Math.round(interaction.origW + dxPt));
      const nextH = Math.max(36, Math.round(interaction.origH + dyPt));
      const otherRects = effectiveNodes
        .filter((n) => n.memberId !== interaction.id)
        .map((n) => ({ x: n.x, y: n.y, width: n.width, height: n.height }));
      const check = validateManualNodePlacement(
        { x: interaction.x, y: interaction.y, width: nextW, height: nextH },
        pagePrintableBounds,
        otherRects
      );
      setInteraction({
        ...interaction,
        currW: nextW,
        currH: nextH,
        valid: check.valid,
        reason: check.reason,
      });
    } else if (interaction.kind === "drag-text") {
      const rawX = interaction.origX + dxPt;
      const rawY = interaction.origY + dyPt;
      const clampedX = Math.max(
        pagePrintableBounds.x,
        Math.min(
          rawX,
          pagePrintableBounds.x + pagePrintableBounds.width - interaction.width
        )
      );
      const clampedY = Math.max(
        pagePrintableBounds.y,
        Math.min(rawY, paperH - 30 - interaction.height)
      );
      setInteraction({
        ...interaction,
        currX: Math.round(clampedX),
        currY: Math.round(clampedY),
        hasMoved: true,
      });
    } else if (interaction.kind === "resize-text") {
      const nextW = Math.max(48, Math.round(interaction.origW + dxPt));
      const nextH = Math.max(24, Math.round(interaction.origH + dyPt));
      setInteraction({ ...interaction, currW: nextW, currH: nextH });
    } else if (interaction.kind === "drag-slot") {
      const otherRects: RectBounds[] = [
        ...effectiveNodes.map((n) => ({
          x: n.x,
          y: n.y,
          width: n.width,
          height: n.height,
        })),
      ];
      const rawRect: RectBounds = {
        x: interaction.origX + dxPt,
        y: interaction.origY + dyPt,
        width: interaction.width,
        height: interaction.height,
      };
      const snapped = computeSnapPosition(
        rawRect,
        pagePrintableBounds,
        otherRects,
        { enabled: snapEnabled }
      );
      setSnapGuides(snapped.guides);
      const check = validateManualNodePlacement(
        {
          x: snapped.x,
          y: snapped.y,
          width: interaction.width,
          height: interaction.height,
        },
        pagePrintableBounds,
        otherRects
      );
      setInteraction({
        ...interaction,
        currX: snapped.x,
        currY: snapped.y,
        valid: check.valid,
        hasMoved: true,
        reason: check.reason,
      });
    }
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!interaction) return;
    setSnapGuides([]);
    try {
      if (svgRef.current?.hasPointerCapture?.(e.pointerId)) {
        svgRef.current.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors
    }

    if (interaction.kind === "drag-member") {
      if (interaction.hasMoved) {
        suppressNextSvgClickRef.current = true;
        setTimeout(() => {
          suppressNextSvgClickRef.current = false;
        }, 0);
        if (interaction.valid) {
          if (
            Math.abs(interaction.currX - interaction.origX) > 0.5 ||
            Math.abs(interaction.currY - interaction.origY) > 0.5
          ) {
            onUpdateMemberOverride(interaction.id, {
              xPt: Math.round(interaction.currX),
              yPt: Math.round(interaction.currY),
              pageNumber: currentPage,
            });
          }
        } else {
          onInvalidPlacement(
            interaction.reason ||
              "Cannot place member outside printable bounds or overlapping another box."
          );
        }
      }
    } else if (interaction.kind === "resize-member") {
      suppressNextSvgClickRef.current = true;
      setTimeout(() => {
        suppressNextSvgClickRef.current = false;
      }, 0);
      if (interaction.valid) {
        onUpdateMemberOverride(interaction.id, {
          widthPt: interaction.currW,
          heightPt: interaction.currH,
          autoHeight: false,
        });
      } else {
        onInvalidPlacement(
          interaction.reason ||
            "Resized box extends outside printable bounds or overlaps another box."
        );
      }
    } else if (interaction.kind === "drag-text") {
      if (interaction.hasMoved) {
        suppressNextSvgClickRef.current = true;
        setTimeout(() => {
          suppressNextSvgClickRef.current = false;
        }, 0);
        onUpdateTextObject(interaction.id, {
          xPt: interaction.currX,
          yPt: interaction.currY,
        });
      }
    } else if (interaction.kind === "resize-text") {
      suppressNextSvgClickRef.current = true;
      setTimeout(() => {
        suppressNextSvgClickRef.current = false;
      }, 0);
      onUpdateTextObject(interaction.id, {
        widthPt: interaction.currW,
        heightPt: interaction.currH,
      });
    } else if (interaction.kind === "drag-slot") {
      if (interaction.hasMoved) {
        suppressNextSvgClickRef.current = true;
        setTimeout(() => {
          suppressNextSvgClickRef.current = false;
        }, 0);
        if (interaction.valid) {
          onUpdatePlanningSlotOverride?.(interaction.id, {
            xPt: Math.round(interaction.currX),
            yPt: Math.round(interaction.currY),
            pageNumber: currentPage,
          });
        } else {
          onInvalidPlacement(
            interaction.reason ||
              "Cannot place planning slot outside chart bounds or overlapping another box."
          );
        }
      }
    }

    setInteraction(null);
  };

  const handleStageKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

    if (e.key === "Escape") {
      if (interaction) {
        setInteraction(null);
        setSnapGuides([]);
      } else {
        onSelectMember(null);
        onSelectTextObject(null);
      }
      return;
    }

    if (
      !["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)
    ) {
      return;
    }

    const step = e.shiftKey ? 10 : 2;
    const dx =
      e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
    const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;

    if (selectedNode && !selectedNode.isLocked) {
      e.preventDefault();
      const nextX = selectedNode.x + dx;
      const nextY = selectedNode.y + dy;
      const others = effectiveNodes
        .filter((n) => n.memberId !== selectedNode.memberId)
        .map((n) => ({ x: n.x, y: n.y, width: n.width, height: n.height }));
      const check = validateManualNodePlacement(
        {
          x: nextX,
          y: nextY,
          width: selectedNode.width,
          height: selectedNode.height,
        },
        pagePrintableBounds,
        others
      );
      if (check.valid) {
        onUpdateMemberOverride(
          selectedNode.memberId,
          { xPt: Math.round(nextX), yPt: Math.round(nextY), pageNumber: currentPage },
          `nudge-${selectedNode.memberId}`
        );
      }
    } else if (selectedTextObj && !selectedTextObj.locked) {
      e.preventDefault();
      onUpdateTextObject(
        selectedTextObj.id,
        {
          xPt: Math.max(pagePrintableBounds.x, selectedTextObj.x + dx),
          yPt: Math.max(pagePrintableBounds.y, selectedTextObj.y + dy),
        },
        `tnudge-${selectedTextObj.id}`
      );
    }
  };

  return (
    <section
      aria-label="Live Formal Document Preview"
      className="rounded-2xl border border-surface-200 dark:border-surface-800 bg-white dark:bg-surface-900 flex flex-col min-h-0 h-full overflow-hidden"
    >
      {/* Top Preview Controls + Editing Toolbar */}
      <div className="px-3.5 py-2.5 border-b border-surface-200 dark:border-surface-800 flex flex-wrap items-center justify-between gap-2 bg-surface-50/70 dark:bg-surface-950/60 shrink-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            variant={isManualMode ? "primary" : "outline"}
            size="sm"
            onClick={onToggleManualMode}
            title="Toggle Manual Positioning / Customize Layout"
            className={
              isManualMode
                ? "bg-violet-600 hover:bg-violet-700 text-white"
                : ""
            }
          >
            <Move className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Customize Layout</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onAddTextObject(currentPage)}
            title="Add standalone text box"
          >
            <Type className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Add Text</span>
          </Button>

          <Button
            type="button"
            variant={snapEnabled ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setSnapEnabled((s) => !s)}
            aria-pressed={snapEnabled}
            title="Toggle Snap to Grid & Alignment Guides"
          >
            <Magnet className="w-3.5 h-3.5" />
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onOptimizeLayout}
            title="Optimize automatic layout around locked boxes"
          >
            <Sparkles className="w-3.5 h-3.5 text-violet-600" />
            <span className="hidden xl:inline">Optimize</span>
          </Button>

          {onPreviewModeChange && (
            <div
              role="group"
              aria-label="Preview Mode"
              className="inline-flex rounded-lg border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 p-0.5 text-[11px]"
            >
              <button
                type="button"
                onClick={() => onPreviewModeChange("planning")}
                className={cn(
                  "px-2 py-0.5 rounded-md font-medium transition-colors",
                  previewMode === "planning"
                    ? "bg-violet-600 text-white"
                    : "text-surface-600 dark:text-surface-300"
                )}
              >
                Planning
              </button>
              <button
                type="button"
                onClick={() => onPreviewModeChange("printable")}
                className={cn(
                  "px-2 py-0.5 rounded-md font-medium transition-colors",
                  previewMode === "printable"
                    ? "bg-blue-600 text-white"
                    : "text-surface-600 dark:text-surface-300"
                )}
              >
                Printable
              </button>
            </div>
          )}

          {selectedNode && (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onEditMemberDetails(selectedNode.memberId)}
                title="Edit Member Info"
                className="text-amber-700 border-amber-300"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  onUpdateMemberOverride(selectedNode.memberId, {
                    locked: !selectedNode.isLocked,
                  })
                }
                title={isSelectedLocked ? "Unlock Position" : "Lock Position"}
              >
                {isSelectedLocked ? (
                  <Lock className="w-3.5 h-3.5 text-amber-600" />
                ) : (
                  <Unlock className="w-3.5 h-3.5" />
                )}
              </Button>
              {selectedNode.isManuallyPositioned && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onResetMemberPosition(selectedNode.memberId)}
                  title="Reset selected member position"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </Button>
              )}
            </>
          )}
        </div>

        {/* Zoom & Page Navigation */}
        <div className="flex flex-wrap items-center gap-1">
          {totalPages > 1 && (
            <div className="inline-flex items-center gap-0.5 mr-1.5 border-r border-surface-200 dark:border-surface-700 pr-1.5">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                aria-label="Previous page"
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <span className="text-xs font-medium text-surface-700 dark:text-surface-300 px-1">
                {currentPage}/{totalPages}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={currentPage >= totalPages}
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                aria-label="Next page"
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          )}

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setZoomPercent((z) => Math.max(25, z - 15))}
            aria-label="Zoom out"
          >
            <ZoomOut className="w-4 h-4" />
          </Button>
          <span className="text-xs font-mono text-surface-700 dark:text-surface-300 w-10 text-center">
            {zoomPercent}%
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setZoomPercent((z) => Math.min(200, z + 15))}
            aria-label="Zoom in"
          >
            <ZoomIn className="w-4 h-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleFitToWidth}
            title="Fit to width"
            aria-label="Fit to width"
          >
            <span className="text-[11px] font-semibold">Width</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleFitToPage}
            title="Fit to page"
            aria-label="Fit to page"
          >
            <Maximize className="w-3.5 h-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setZoomPercent(100)}
            title="Reset zoom"
            aria-label="Reset zoom"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>

      {/* Warnings & Suggestions */}
      {(composedDoc.warnings.length > 0 ||
        composedDoc.suggestions.length > 0) && (
        <div className="px-4 py-2 bg-amber-50/80 dark:bg-amber-950/30 border-b border-amber-200 dark:border-amber-900/50 space-y-1 text-xs shrink-0">
          {composedDoc.warnings.map((w, idx) => (
            <div
              key={`${w.code}-${idx}`}
              className="flex items-start gap-2 text-amber-800 dark:text-amber-300"
            >
              <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              <span>{w.message}</span>
            </div>
          ))}
          {composedDoc.suggestions.length > 0 && onApplySuggestion && (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {composedDoc.suggestions.map((s) => (
                <button
                  key={s.type}
                  type="button"
                  onClick={() => onApplySuggestion(s.type)}
                  className="px-2 py-0.5 rounded-md bg-white dark:bg-surface-900 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 hover:bg-amber-100 font-medium"
                >
                  {s.message}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Scrollable Paper Stage */}
      <div
        ref={containerRef}
        tabIndex={0}
        onKeyDown={handleStageKeyDown}
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            onSelectMember(null);
            onSelectTextObject(null);
          }
        }}
        className="flex-1 min-h-0 overflow-auto bg-surface-100 dark:bg-surface-950 p-4 sm:p-6 focus:outline-none"
      >
        <div
          className="mx-auto bg-white shadow-md border border-surface-300 relative"
          dir={langDef.direction}
          style={{
            width: `${paperW * scale}px`,
            height: `${paperH * scale}px`,
          }}
        >
          <svg
            ref={svgRef}
            width={paperW * scale}
            height={paperH * scale}
            viewBox={`0 0 ${paperW} ${paperH}`}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onClick={(e) => {
              if (suppressNextSvgClickRef.current) {
                suppressNextSvgClickRef.current = false;
                return;
              }
              if (e.target === e.currentTarget) {
                onSelectMember(null);
                onSelectTextObject(null);
                setSelectedSlotId(null);
              }
            }}
            className="block select-none"
            style={{
              direction: langDef.direction,
              touchAction: interaction ? "none" : "auto",
              fontFamily: `"${settings.typography.fontFamily || langDef.fontConfig.primaryFontFamily}", sans-serif`,
            }}
          >
            {/* Always white paper background */}
            <rect
              x={0}
              y={0}
              width={paperW}
              height={paperH}
              fill="#FFFFFF"
              onClick={() => {
                onSelectMember(null);
                onSelectTextObject(null);
              }}
            />

            {/* Document Border */}
            {activePage?.border && (
              <g pointerEvents="none">
                <rect
                  x={activePage.border.outerRect.x}
                  y={activePage.border.outerRect.y}
                  width={activePage.border.outerRect.width}
                  height={activePage.border.outerRect.height}
                  fill="none"
                  stroke="#111827"
                  strokeWidth={activePage.border.thicknessPt}
                />
                {activePage.border.innerRect && (
                  <rect
                    x={activePage.border.innerRect.x}
                    y={activePage.border.innerRect.y}
                    width={activePage.border.innerRect.width}
                    height={activePage.border.innerRect.height}
                    fill="none"
                    stroke="#111827"
                    strokeWidth={activePage.border.thicknessPt * 0.75}
                  />
                )}
              </g>
            )}

            {/* Formal Heading Block */}
            {activePage?.heading && (
              <g pointerEvents="none">
                {activePage.heading.titleLines.map((line, i) => {
                  const align = activePage.heading!.alignment;
                  const anchor =
                    align === "left"
                      ? "start"
                      : align === "right"
                        ? "end"
                        : "middle";
                  const tx =
                    align === "left"
                      ? activePage.heading!.x
                      : align === "right"
                        ? activePage.heading!.x + activePage.heading!.width
                        : activePage.heading!.x + activePage.heading!.width / 2;
                  const ty =
                    activePage.heading!.y +
                    activePage.heading!.fontSizePt +
                    i * activePage.heading!.fontSizePt * 1.25;
                  return (
                    <text
                      key={i}
                      x={tx}
                      y={ty}
                      textAnchor={anchor}
                      fill="#111827"
                      fontSize={activePage.heading!.fontSizePt}
                      fontWeight={activePage.heading!.fontWeight}
                    >
                      {line}
                    </text>
                  );
                })}
                {activePage.heading.subtitleLines.map((line, i) => {
                  const align = activePage.heading!.alignment;
                  const anchor =
                    align === "left"
                      ? "start"
                      : align === "right"
                        ? "end"
                        : "middle";
                  const tx =
                    align === "left"
                      ? activePage.heading!.x
                      : align === "right"
                        ? activePage.heading!.x + activePage.heading!.width
                        : activePage.heading!.x + activePage.heading!.width / 2;
                  const titleOffset =
                    activePage.heading!.titleLines.length *
                    activePage.heading!.fontSizePt *
                    1.25;
                  const ty =
                    activePage.heading!.y + titleOffset + 10 + i * 11.5;
                  return (
                    <text
                      key={`sub-${i}`}
                      x={tx}
                      y={ty}
                      textAnchor={anchor}
                      fill="#374151"
                      fontSize={9.5}
                    >
                      {line}
                    </text>
                  );
                })}
                {activePage.heading.showUnderline && (
                  <line
                    x1={activePage.heading.x}
                    y1={activePage.heading.y + activePage.heading.height - 6}
                    x2={activePage.heading.x + activePage.heading.width}
                    y2={activePage.heading.y + activePage.heading.height - 6}
                    stroke="#111827"
                    strokeWidth={0.7}
                  />
                )}
              </g>
            )}

            {/* Optional Address Block */}
            {activePage?.address && (
              <g pointerEvents="none">
                <rect
                  x={activePage.address.x}
                  y={activePage.address.y}
                  width={activePage.address.width}
                  height={activePage.address.height}
                  fill="none"
                  stroke="#9CA3AF"
                  strokeWidth={0.6}
                />
                {activePage.address.items.map((item, idx) => {
                  const col = idx % 2;
                  const row = Math.floor(idx / 2);
                  const colW = activePage.address!.width / 2;
                  const ix = activePage.address!.x + col * colW + 8;
                  const iy =
                    activePage.address!.y +
                    13 +
                    row * activePage.address!.lineHeightPt;
                  return (
                    <text
                      key={idx}
                      x={ix}
                      y={iy}
                      fill="#111827"
                      fontSize={activePage.address!.fontSizePt}
                    >
                      <tspan fontWeight={600}>{item.label}: </tspan>
                      <tspan>{item.value}</tspan>
                    </text>
                  );
                })}
              </g>
            )}

            {/* Relationship Connectors (recalculated live during drag/resize) */}
            {effectiveEdges.map((edge) => {
              const dash = getStrokeDasharray(edge);
              const midIdx = Math.floor(edge.points.length / 2);
              const midPt = edge.points[midIdx] ?? edge.points[0];

              return (
                <g key={edge.relationshipId} pointerEvents="none">
                  <polyline
                    points={buildPolylinePoints(edge)}
                    fill="none"
                    stroke="#374151"
                    strokeWidth={edge.style === "spouse" ? 1.2 : 1}
                    strokeDasharray={dash}
                  />
                  {edge.style === "spouse" && edge.points.length === 2 && (
                    <line
                      x1={edge.points[0].x}
                      y1={edge.points[0].y + 2.5}
                      x2={edge.points[1].x}
                      y2={edge.points[1].y + 2.5}
                      stroke="#374151"
                      strokeWidth={0.8}
                    />
                  )}
                  {edge.label && midPt && (
                    <text
                      x={midPt.x}
                      y={midPt.y - 3}
                      textAnchor="middle"
                      fill="#4B5563"
                      fontSize={7}
                    >
                      {edge.label}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Member Boxes (Draggable, Resizable, Double-Click Editable) */}
            {effectiveNodes.map((node) => {
              const isSelected = node.memberId === selectedMemberId;
              const so = node.styleOverride;
              const boxBorderStyle =
                so?.borderStyle ?? settings.display.boxBorderStyle;
              const boxStrokeW =
                so?.borderWidthPt ?? settings.display.borderWidthPt ?? 0.9;
              const boxRadius =
                (so?.boxCornerStyle ?? settings.display.boxCornerStyle) ===
                "rounded"
                  ? 5
                  : 1.5;
              const nodeAlign = so?.textAlign ?? "center";
              const textAnchor =
                nodeAlign === "left"
                  ? "start"
                  : nodeAlign === "right"
                    ? "end"
                    : "middle";
              const textX =
                nodeAlign === "left"
                  ? node.x + node.paddingPt
                  : nodeAlign === "right"
                    ? node.x + node.width - node.paddingPt
                    : node.x + node.width / 2;

              const subFontSize = Math.max(
                7,
                settings.display.relationshipLabelFontSizePt ??
                  node.fontSizePt - 1.5
              );
              let cursorY = node.y + node.paddingPt + node.fontSizePt * 0.85;

              const isDraggingThis =
                interaction?.kind === "drag-member" &&
                interaction.id === node.memberId;
              const isInvalidDrag =
                isDraggingThis && !interaction.valid;

              return (
                <g
                  key={node.memberId}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onSelectMember(node.memberId);
                    setSelectedSlotId(null);
                    if (node.isLocked) return;
                    setInteraction({
                      kind: "drag-member",
                      id: node.memberId,
                      startClientX: e.clientX,
                      startClientY: e.clientY,
                      origX: node.x,
                      origY: node.y,
                      currX: node.x,
                      currY: node.y,
                      width: node.width,
                      height: node.height,
                      valid: true,
                      hasMoved: false,
                    });
                  }}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    onEditMemberDetails(node.memberId);
                  }}
                  style={{
                    cursor: node.isLocked ? "pointer" : "grab",
                    touchAction: "none",
                    fontFamily: so?.fontFamily
                      ? `"${so.fontFamily}", sans-serif`
                      : undefined,
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label={`Select ${node.fullName}`}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelectMember(node.memberId);
                    }
                  }}
                >
                  {boxBorderStyle !== "none" && (
                    <rect
                      x={node.x}
                      y={node.y}
                      width={node.width}
                      height={node.height}
                      rx={boxRadius}
                      fill="#FFFFFF"
                      stroke="#111827"
                      strokeWidth={node.isRoot ? boxStrokeW + 0.5 : boxStrokeW}
                    />
                  )}
                  {boxBorderStyle === "double" && (
                    <rect
                      x={node.x + 2}
                      y={node.y + 2}
                      width={Math.max(4, node.width - 4)}
                      height={Math.max(4, node.height - 4)}
                      rx={Math.max(0, boxRadius - 1)}
                      fill="none"
                      stroke="#111827"
                      strokeWidth={0.5}
                    />
                  )}

                  {/* Editor-only Selection & Collision Outline */}
                  {isSelected && (
                    <rect
                      x={node.x - 3}
                      y={node.y - 3}
                      width={node.width + 6}
                      height={node.height + 6}
                      rx={4}
                      fill="none"
                      stroke={isInvalidDrag ? "#DC2626" : "#7C3AED"}
                      strokeWidth={1.6}
                      strokeDasharray="3 2"
                    />
                  )}

                  {node.nameLines.map((line, i) => {
                    const y = cursorY + i * node.lineHeightPt;
                    return (
                      <text
                        key={i}
                        x={textX}
                        y={y}
                        textAnchor={textAnchor}
                        fill="#111827"
                        fontSize={node.fontSizePt}
                        fontWeight={
                          so?.fontWeight ??
                          settings.display.nameFontWeight ??
                          600
                        }
                        fontStyle={so?.fontStyle ?? "normal"}
                        textDecoration={so?.underline ? "underline" : undefined}
                      >
                        {line}
                      </text>
                    );
                  })}

                  {(() => {
                    cursorY += node.nameLines.length * node.lineHeightPt;
                    return null;
                  })()}

                  {node.relationshipLabel && (
                    <text
                      x={textX}
                      y={cursorY + 1}
                      textAnchor={textAnchor}
                      fill="#374151"
                      fontSize={subFontSize}
                    >
                      {node.relationshipLabel}
                      {node.isCustomRelationshipLabel ? " *" : ""}
                    </text>
                  )}

                  {node.statusLabel && (
                    <text
                      x={textX}
                      y={
                        cursorY +
                        (node.relationshipLabel ? subFontSize * 1.25 + 2 : 1)
                      }
                      textAnchor={textAnchor}
                      fill="#4B5563"
                      fontSize={subFontSize}
                    >
                      ({node.statusLabel})
                    </text>
                  )}

                  {node.additionalLines &&
                    node.additionalLines.map((aline, ai) => (
                      <text
                        key={`add-${ai}`}
                        x={textX}
                        y={
                          cursorY +
                          (node.relationshipLabel ? subFontSize * 1.25 + 2 : 1) +
                          (node.statusLabel ? subFontSize * 1.25 + 2 : 0) +
                          ai * subFontSize * 1.25
                        }
                        textAnchor={textAnchor}
                        fill="#374151"
                        fontSize={subFontSize}
                      >
                        {aline}
                      </text>
                    ))}

                  {/* Editor-only Bottom-Right Resize Handle */}
                  {isSelected && !node.isLocked && (
                    <rect
                      x={node.x + node.width - 4}
                      y={node.y + node.height - 4}
                      width={8}
                      height={8}
                      rx={1.5}
                      fill="#7C3AED"
                      stroke="#FFFFFF"
                      strokeWidth={1}
                      style={{ cursor: "nwse-resize", touchAction: "none" }}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        svgRef.current?.setPointerCapture?.(e.pointerId);
                        setInteraction({
                          kind: "resize-member",
                          id: node.memberId,
                          startClientX: e.clientX,
                          startClientY: e.clientY,
                          origW: node.width,
                          origH: node.height,
                          currW: node.width,
                          currH: node.height,
                          x: node.x,
                          y: node.y,
                          valid: true,
                        });
                      }}
                    />
                  )}
                </g>
              );
            })}

            {/* Independent Text Objects */}
            {(activePage?.textObjects ?? []).map((tObj) => {
              const isSelected = tObj.id === selectedTextObjectId;
              const liveX =
                interaction?.kind === "drag-text" && interaction.id === tObj.id
                  ? interaction.currX
                  : tObj.x;
              const liveY =
                interaction?.kind === "drag-text" && interaction.id === tObj.id
                  ? interaction.currY
                  : tObj.y;
              const liveW =
                interaction?.kind === "resize-text" &&
                interaction.id === tObj.id
                  ? interaction.currW
                  : tObj.width;
              const liveH =
                interaction?.kind === "resize-text" &&
                interaction.id === tObj.id
                  ? interaction.currH
                  : tObj.height;
              const anchor =
                tObj.textAlign === "left"
                  ? "start"
                  : tObj.textAlign === "right"
                    ? "end"
                    : "middle";
              const tx =
                tObj.textAlign === "left"
                  ? liveX + 6
                  : tObj.textAlign === "right"
                    ? liveX + liveW - 6
                    : liveX + liveW / 2;

              return (
                <g
                  key={tObj.id}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onSelectTextObject(tObj.id);
                    setSelectedSlotId(null);
                    if (tObj.locked) return;
                    setInteraction({
                      kind: "drag-text",
                      id: tObj.id,
                      startClientX: e.clientX,
                      startClientY: e.clientY,
                      origX: liveX,
                      origY: liveY,
                      currX: liveX,
                      currY: liveY,
                      width: liveW,
                      height: liveH,
                      valid: true,
                      hasMoved: false,
                    });
                  }}
                  style={{
                    cursor: tObj.locked ? "pointer" : "grab",
                    touchAction: "none",
                    fontFamily: `"${tObj.fontFamily}", sans-serif`,
                  }}
                >
                  <rect
                    x={liveX}
                    y={liveY}
                    width={liveW}
                    height={liveH}
                    fill="transparent"
                    stroke={tObj.showBorder ? "#111827" : "none"}
                    strokeWidth={tObj.borderWidthPt}
                  />
                  {isSelected && (
                    <rect
                      x={liveX - 2}
                      y={liveY - 2}
                      width={liveW + 4}
                      height={liveH + 4}
                      fill="none"
                      stroke="#7C3AED"
                      strokeWidth={1.4}
                      strokeDasharray="3 2"
                    />
                  )}
                  {tObj.lines.map((line, li) => (
                    <text
                      key={li}
                      x={tx}
                      y={
                        liveY +
                        6 +
                        tObj.fontSizePt * 0.85 +
                        li * tObj.lineHeightPt
                      }
                      textAnchor={anchor}
                      fill="#111827"
                      fontSize={tObj.fontSizePt}
                      fontWeight={tObj.fontWeight}
                      fontStyle={tObj.fontStyle}
                    >
                      {line}
                    </text>
                  ))}
                  {isSelected && !tObj.locked && (
                    <rect
                      x={liveX + liveW - 4}
                      y={liveY + liveH - 4}
                      width={8}
                      height={8}
                      rx={1.5}
                      fill="#7C3AED"
                      stroke="#FFFFFF"
                      strokeWidth={1}
                      style={{ cursor: "nwse-resize", touchAction: "none" }}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        svgRef.current?.setPointerCapture?.(e.pointerId);
                        setInteraction({
                          kind: "resize-text",
                          id: tObj.id,
                          startClientX: e.clientX,
                          startClientY: e.clientY,
                          origW: liveW,
                          origH: liveH,
                          currW: liveW,
                          currH: liveH,
                          x: liveX,
                          y: liveY,
                        });
                      }}
                    />
                  )}
                </g>
              );
            })}

            {/* Editor-only Snap Alignment Guides */}
            {snapGuides.map((g, gi) =>
              g.axis === "x" ? (
                <line
                  key={`gx-${gi}`}
                  x1={g.positionPt}
                  y1={0}
                  x2={g.positionPt}
                  y2={paperH}
                  stroke="#7C3AED"
                  strokeWidth={0.7}
                  strokeDasharray="3 3"
                  pointerEvents="none"
                />
              ) : (
                <line
                  key={`gy-${gi}`}
                  x1={0}
                  y1={g.positionPt}
                  x2={paperW}
                  y2={g.positionPt}
                  stroke="#7C3AED"
                  strokeWidth={0.7}
                  strokeDasharray="3 3"
                  pointerEvents="none"
                />
              )
            )}

            {/* Optional Member Information Table */}
            {activePage?.memberTable && (
              <g pointerEvents="none">
                {activePage.memberTable.headerHeight > 0 && (
                  <g>
                    <rect
                      x={activePage.memberTable.x}
                      y={activePage.memberTable.y}
                      width={activePage.memberTable.width}
                      height={activePage.memberTable.headerHeight}
                      fill="#F3F4F6"
                      stroke="#111827"
                      strokeWidth={0.7}
                    />
                    {activePage.memberTable.columns.map((col) => (
                      <g key={col.id}>
                        <line
                          x1={col.x}
                          y1={activePage.memberTable!.y}
                          x2={col.x}
                          y2={
                            activePage.memberTable!.y +
                            activePage.memberTable!.height
                          }
                          stroke="#111827"
                          strokeWidth={0.5}
                        />
                        <text
                          x={col.x + 4}
                          y={activePage.memberTable!.y + 12}
                          fill="#111827"
                          fontSize={8}
                          fontWeight={700}
                        >
                          {col.header}
                        </text>
                      </g>
                    ))}
                  </g>
                )}
                <rect
                  x={activePage.memberTable.x}
                  y={activePage.memberTable.y}
                  width={activePage.memberTable.width}
                  height={activePage.memberTable.height}
                  fill="none"
                  stroke="#111827"
                  strokeWidth={0.7}
                />
                {(() => {
                  let rowY =
                    activePage.memberTable!.y +
                    activePage.memberTable!.headerHeight;
                  return activePage.memberTable!.rows.map((row) => {
                    const currentY = rowY;
                    rowY += row.height;
                    return (
                      <g key={row.rowIndex}>
                        <line
                          x1={activePage.memberTable!.x}
                          y1={currentY}
                          x2={
                            activePage.memberTable!.x +
                            activePage.memberTable!.width
                          }
                          y2={currentY}
                          stroke="#9CA3AF"
                          strokeWidth={0.5}
                        />
                        {activePage.memberTable!.columns.map((col) =>
                          (row.cells[col.id] ?? []).map((line, li) => (
                            <text
                              key={`${col.id}-${li}`}
                              x={col.x + 4}
                              y={
                                currentY +
                                11 +
                                li * activePage.memberTable!.lineHeightPt
                              }
                              fill="#111827"
                              fontSize={activePage.memberTable!.fontSizePt}
                            >
                              {line}
                            </text>
                          ))
                        )}
                      </g>
                    );
                  });
                })()}
              </g>
            )}

            {/* Declaration & Signatures */}
            {activePage?.declaration && (
              <g pointerEvents="none">
                <text
                  x={activePage.declaration.x}
                  y={activePage.declaration.y + 10}
                  fill="#111827"
                  fontSize={activePage.declaration.fontSizePt + 0.5}
                  fontWeight={700}
                >
                  {activePage.declaration.heading}
                </text>
                {activePage.declaration.lines.map((line, idx) => (
                  <text
                    key={idx}
                    x={activePage.declaration!.x}
                    y={
                      activePage.declaration!.y +
                      22 +
                      idx * activePage.declaration!.lineHeightPt
                    }
                    fill="#111827"
                    fontSize={activePage.declaration!.fontSizePt}
                  >
                    {line}
                  </text>
                ))}
              </g>
            )}

            {activePage?.signature && (
              <g pointerEvents="none">
                {activePage.signature.placeText && (
                  <text
                    x={activePage.signature.x}
                    y={activePage.signature.y + 12}
                    fill="#111827"
                    fontSize={activePage.signature.fontSizePt}
                  >
                    {activePage.signature.placeText}
                  </text>
                )}
                {activePage.signature.dateText && (
                  <text
                    x={activePage.signature.x}
                    y={activePage.signature.y + 24}
                    fill="#111827"
                    fontSize={activePage.signature.fontSizePt}
                  >
                    {activePage.signature.dateText}
                  </text>
                )}
                {activePage.signature.slots.map((slot, idx) => (
                  <g key={idx}>
                    <line
                      x1={slot.x}
                      y1={slot.y + 10}
                      x2={slot.x + slot.width}
                      y2={slot.y + 10}
                      stroke="#111827"
                      strokeWidth={0.7}
                    />
                    <text
                      x={slot.x + slot.width / 2}
                      y={slot.y + 20}
                      textAnchor="middle"
                      fill="#111827"
                      fontSize={8}
                    >
                      {slot.label}
                    </text>
                  </g>
                ))}
              </g>
            )}

            {activePage?.footerText && (
              <text
                x={paperW / 2}
                y={paperH - 12}
                textAnchor="middle"
                fill="#4B5563"
                fontSize={8}
                pointerEvents="none"
              >
                {activePage.footerText}
              </text>
            )}

            {/* Non-printable Section-Aware Optional Planning Slot Placeholders */}
            {previewMode === "planning" &&
              currentPage === 1 &&
              onSelectPlanningSlot &&
              (() => {
                const chartMaxY =
                  effectiveNodes.reduce(
                    (m, n) => Math.max(m, n.y + n.height),
                    pagePrintableBounds.y
                  ) ?? pagePrintableBounds.y;
                const blockedRects: RectBounds[] = [
                  ...effectiveNodes.map((n) => ({
                    x: n.x,
                    y: n.y,
                    width: n.width,
                    height: n.height,
                  })),
                  ...(activePage?.textObjects ?? []).map((t) => ({
                    x: t.x,
                    y: t.y,
                    width: t.width,
                    height: t.height,
                  })),
                  ...(activePage?.memberTable
                    ? [
                        {
                          x: activePage.memberTable.x,
                          y: activePage.memberTable.y,
                          width: activePage.memberTable.width,
                          height: activePage.memberTable.height,
                        },
                      ]
                    : []),
                  ...(activePage?.declaration
                    ? [
                        {
                          x: activePage.declaration.x,
                          y: activePage.declaration.y,
                          width: activePage.declaration.width,
                          height: activePage.declaration.height,
                        },
                      ]
                    : []),
                  ...(activePage?.signature
                    ? [
                        {
                          x: activePage.signature.x,
                          y: activePage.signature.y,
                          width: activePage.signature.width,
                          height: activePage.signature.height,
                        },
                      ]
                    : []),
                ];
                const slots = computeOptionalPlanningSlots({
                  settings,
                  actualMemberCount: composedDoc.layout.nodes.length,
                  startX: pagePrintableBounds.x,
                  startY: chartMaxY + 14,
                  availableWidth: pagePrintableBounds.width,
                  maxBottomY: pagePrintableBounds.y + pagePrintableBounds.height,
                  pageNumber: currentPage,
                  blockedRects,
                });
                return slots.map((slot) => {
                  const isDraggingThis =
                    interaction?.kind === "drag-slot" &&
                    interaction.id === slot.slotId;
                  const sx = isDraggingThis ? interaction.currX : slot.x;
                  const sy = isDraggingThis ? interaction.currY : slot.y;
                  const isSelected = selectedSlotId === slot.slotId;
                  const invalidDrag = isDraggingThis && !interaction.valid;

                  return (
                    <g
                      key={slot.slotId}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        setSelectedSlotId(slot.slotId);
                        onSelectMember(null);
                        onSelectTextObject(null);
                        setInteraction({
                          kind: "drag-slot",
                          id: slot.slotId,
                          startClientX: e.clientX,
                          startClientY: e.clientY,
                          origX: slot.x,
                          origY: slot.y,
                          currX: slot.x,
                          currY: slot.y,
                          width: slot.width,
                          height: slot.height,
                          valid: true,
                          hasMoved: false,
                        });
                      }}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        onSelectPlanningSlot({ ...slot, x: sx, y: sy });
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!isManualMode) {
                          onSelectPlanningSlot({ ...slot, x: sx, y: sy });
                        }
                      }}
                      style={{
                        cursor: isManualMode ? "grab" : "pointer",
                        touchAction: "none",
                      }}
                      className="opacity-75 hover:opacity-100"
                      role="button"
                      tabIndex={0}
                      aria-label={`Fill ${slot.label}`}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          onSelectPlanningSlot({ ...slot, x: sx, y: sy });
                        }
                      }}
                    >
                      <rect
                        x={sx}
                        y={sy}
                        width={slot.width}
                        height={slot.height}
                        rx={2}
                        fill={invalidDrag ? "#FEE2E2" : "#F9FAFB"}
                        stroke={
                          invalidDrag
                            ? "#DC2626"
                            : isSelected
                              ? "#7C3AED"
                              : "#9CA3AF"
                        }
                        strokeWidth={isSelected ? 1.2 : 0.7}
                        strokeDasharray="3 2"
                      />
                      <text
                        x={sx + slot.width / 2}
                        y={sy + slot.height / 2 + 2.5}
                        textAnchor="middle"
                        fill="#6B7280"
                        fontSize={6.5}
                        pointerEvents="none"
                      >
                        + {slot.label}
                      </text>
                    </g>
                  );
                });
              })()}
          </svg>
        </div>

        {/* Cross-page Continuation References */}
        {activePage && activePage.continuationNotes.length > 0 && (
          <div className="max-w-3xl mx-auto mt-3 rounded-xl border border-surface-200 dark:border-surface-800 bg-white dark:bg-surface-900 p-3 text-xs text-surface-600 dark:text-surface-300 space-y-1">
            <p className="font-semibold text-surface-800 dark:text-surface-200">
              Cross-Page Continuation References:
            </p>
            {activePage.continuationNotes.map((note, idx) => (
              <p key={idx}>
                • <strong>{note.memberName}</strong> → {note.relationshipLabel}:{" "}
                <strong>{note.targetMemberName}</strong> (Page {note.targetPage})
              </p>
            ))}
          </div>
        )}
      </div>

      {/* Document Integrity Notice */}
      <div className="px-4 py-2 border-t border-surface-200 dark:border-surface-800 bg-surface-50/70 dark:bg-surface-950/60 flex items-center justify-between gap-2 text-[11px] text-surface-600 dark:text-surface-400 shrink-0">
        <span className="inline-flex items-center gap-1.5">
          <Info className="w-3.5 h-3.5 shrink-0 text-surface-500" />
          <span>{dict.document.preparedNotice}</span>
        </span>
        <span className="hidden md:inline text-[10px] text-surface-400">
          {composedDoc.layout.effectiveMeta?.statusSummary}
        </span>
      </div>
    </section>
  );
};
