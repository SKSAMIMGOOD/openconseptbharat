"use client";

import React, { useEffect, useRef, useState } from "react";
import type {
  DocumentLayout,
  LayoutBlock,
  ManualCanvasObject,
  WorkspaceEditingMode,
} from "@/lib/question-paper-maker";
import type { PreviewSelectionTarget } from "./ManualEditingToolbar";

export interface PaperPreviewStageProps {
  documentLayout: DocumentLayout;
  currentPageIndex: number;
  zoom: number;
  containerRef?: React.RefObject<HTMLDivElement>;
  fitMode?: "fit-page" | "fit-width" | "manual";
  logoObjectUrl?: string;
  getAssetObjectUrl?: (assetId: string) => string | undefined;
  workspaceMode?: WorkspaceEditingMode;
  selectedTarget?: PreviewSelectionTarget | null;
  editingTarget?: PreviewSelectionTarget | null;
  manualObjectsById?: ReadonlyMap<string, ManualCanvasObject>;
  onSelectTarget?: (target: PreviewSelectionTarget | null) => void;
  onStartDirectTextEdit?: (target: PreviewSelectionTarget) => void;
  onCommitDirectTextEdit?: (
    target: PreviewSelectionTarget,
    newText: string
  ) => void;
  onCancelDirectTextEdit?: () => void;
  onCommitImageTransform?: (
    sectionId: string,
    questionId: string,
    attachmentId: string,
    region: { xMm: number; yMm: number; widthMm: number; heightMm: number }
  ) => void;
  onCommitManualObjectTransform?: (
    scope: "question" | "page",
    sectionId: string | undefined,
    questionId: string | undefined,
    objectId: string,
    patch: { xMm: number; yMm: number; widthMm?: number; heightMm?: number }
  ) => void;
}

interface ActiveDragState {
  targetType: "image" | "manual-object";
  mode: "move" | "resize-se";
  blockId: string;
  startClientX: number;
  startClientY: number;
  origRelXMm: number;
  origRelYMm: number;
  origWidthMm: number;
  origHeightMm: number;
  aspectRatio: number;
  originXMm: number;
  originYMm: number;
  maxWidthMm: number;
  sectionId?: string;
  questionId?: string;
  attachmentId?: string;
  objectId?: string;
  scope?: "question" | "page";
  deltaXMm: number;
  deltaYMm: number;
  deltaWMm: number;
  deltaHMm: number;
}

/**
 * Authoritative Shared Layout Preview Renderer.
 * Renders a single composed `PageLayout` at exact physical mm proportions,
 * scaled cleanly by `zoom` without altering underlying pagination or geometry.
 */
export const PaperPreviewStage: React.FC<PaperPreviewStageProps> = ({
  documentLayout,
  currentPageIndex,
  zoom,
  containerRef,
  fitMode = "manual",
  logoObjectUrl,
  getAssetObjectUrl,
  workspaceMode = "automatic",
  selectedTarget = null,
  editingTarget = null,
  manualObjectsById,
  onSelectTarget,
  onStartDirectTextEdit,
  onCommitDirectTextEdit,
  onCancelDirectTextEdit,
  onCommitImageTransform,
  onCommitManualObjectTransform,
}) => {
  const isManual = workspaceMode === "manual";
  const [dragState, setDragState] = useState<ActiveDragState | null>(null);
  const [inlineDraft, setInlineDraft] = useState<string>("");
  const isComposingRef = useRef(false);

  useEffect(() => {
    if (editingTarget?.kind === "editable-text") {
      setInlineDraft(editingTarget.text);
    } else if (editingTarget?.kind === "manual-text") {
      setInlineDraft(editingTarget.object.text);
    }
  }, [editingTarget]);

  const page =
    documentLayout.pages[currentPageIndex] ?? documentLayout.pages[0];
  if (!page) return null;

  const { geometry } = page;
  const baseWidthPx = 620;
  const scaledWidthPx = Math.round(baseWidthPx * zoom);
  const pxPerMm = scaledWidthPx / geometry.widthMm;

  const snapMm = (val: number, guides: number[]) => {
    for (const g of guides) {
      if (Math.abs(val - g) <= 1.5) return g;
    }
    return Math.round(val * 2) / 2;
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragState) return;
    const dxMm = (e.clientX - dragState.startClientX) / pxPerMm;
    const dyMm = (e.clientY - dragState.startClientY) / pxPerMm;
    if (dragState.mode === "move") {
      const rawX = dragState.origRelXMm + dxMm;
      const rawY = dragState.origRelYMm + dyMm;
      const snappedX = snapMm(
        Math.max(0, Math.min(dragState.maxWidthMm - dragState.origWidthMm, rawX)),
        [0, (dragState.maxWidthMm - dragState.origWidthMm) / 2, dragState.maxWidthMm - dragState.origWidthMm]
      );
      const snappedY = Math.max(0, Math.round(rawY * 2) / 2);
      setDragState({
        ...dragState,
        deltaXMm: snappedX - dragState.origRelXMm,
        deltaYMm: snappedY - dragState.origRelYMm,
      });
    } else {
      const nextW = Math.max(
        10,
        Math.min(
          dragState.maxWidthMm - dragState.origRelXMm,
          dragState.origWidthMm + dxMm
        )
      );
      const nextH =
        dragState.targetType === "image"
          ? Math.max(10, nextW * dragState.aspectRatio)
          : Math.max(6, dragState.origHeightMm + dyMm);
      setDragState({
        ...dragState,
        deltaWMm: nextW - dragState.origWidthMm,
        deltaHMm: nextH - dragState.origHeightMm,
      });
    }
  };

  const handlePointerUp = () => {
    if (!dragState) return;
    const finalX = Math.max(0, dragState.origRelXMm + dragState.deltaXMm);
    const finalY = Math.max(0, dragState.origRelYMm + dragState.deltaYMm);
    const finalW = Math.max(10, dragState.origWidthMm + dragState.deltaWMm);
    const finalH = Math.max(6, dragState.origHeightMm + dragState.deltaHMm);

    if (
      dragState.targetType === "image" &&
      dragState.sectionId &&
      dragState.questionId &&
      dragState.attachmentId
    ) {
      onCommitImageTransform?.(
        dragState.sectionId,
        dragState.questionId,
        dragState.attachmentId,
        {
          xMm: Math.round(finalX * 10) / 10,
          yMm: Math.round(finalY * 10) / 10,
          widthMm: Math.round(finalW * 10) / 10,
          heightMm: Math.round(finalH * 10) / 10,
        }
      );
    } else if (
      dragState.targetType === "manual-object" &&
      dragState.objectId &&
      dragState.scope
    ) {
      onCommitManualObjectTransform?.(
        dragState.scope,
        dragState.sectionId,
        dragState.questionId,
        dragState.objectId,
        {
          xMm: Math.round(finalX * 10) / 10,
          yMm: Math.round(finalY * 10) / 10,
          widthMm: Math.round(finalW * 10) / 10,
          heightMm: Math.round(finalH * 10) / 10,
        }
      );
    }
    setDragState(null);
  };

  const renderBlock = (block: LayoutBlock) => {
    const leftPx = block.xMm * pxPerMm;
    const topPx = block.yMm * pxPerMm;
    const widthPx = block.widthMm * pxPerMm;

    if (block.kind === "exam-header") {
      const style = block.headerStyle ?? "classic-centered";
      const isLeftAligned = style === "modern-clean" || style === "compact-inline";
      const isTopLogo = block.logoPlacement === "top-center";

      return (
        <div
          key={block.id}
          style={{
            position: "absolute",
            left: `${leftPx}px`,
            top: `${topPx}px`,
            width: `${widthPx}px`,
            minHeight: `${block.heightMm * pxPerMm}px`,
            paddingLeft: style === "modern-clean" ? `${3.5 * pxPerMm}px` : undefined,
            borderLeft:
              style === "modern-clean"
                ? `${Math.max(2, 1.2 * pxPerMm)}px solid #171717`
                : undefined,
            backgroundColor:
              style === "coaching-banner" ? "#F5F5F5" : undefined,
            paddingTop: style === "coaching-banner" ? `${1.5 * pxPerMm}px` : undefined,
          }}
          className={`${isLeftAligned ? "text-left" : "text-center"} pb-1.5 ${
            block.showBorder ? "border-b border-black/80" : ""
          }`}
        >
          {isTopLogo && block.logoAssetId && logoObjectUrl && (
            <div className="flex justify-center mb-1 relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={logoObjectUrl}
                alt="Institution logo"
                style={{
                  maxHeight: `${13.5 * pxPerMm}px`,
                  maxWidth: `${28 * pxPerMm}px`,
                }}
                className="object-contain"
              />
            </div>
          )}

          <div
            className={`flex items-center gap-3 relative ${
              isLeftAligned ? "justify-start" : "justify-center"
            }`}
          >
            {block.setLabel && (
              <span
                style={{ fontSize: `${8.5 * (pxPerMm * 0.3527)}px` }}
                className="absolute right-0 top-0 px-1.5 py-0.5 border border-neutral-800 bg-white font-bold uppercase tracking-wide"
              >
                {block.setLabel}
              </span>
            )}
            {!isTopLogo && block.logoAssetId && logoObjectUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoObjectUrl}
                alt="Institution logo"
                style={{ width: `${11 * pxPerMm}px`, height: `${11 * pxPerMm}px` }}
                className="object-contain shrink-0"
              />
            )}
            <div>
              <h3
                dir="auto"
                style={{ fontSize: `${block.institutionFontSizePt * (pxPerMm * 0.3527)}px` }}
                className={`font-bold leading-tight ${
                  style === "university-formal" ? "uppercase tracking-wide" : "tracking-tight"
                }`}
              >
                {block.institutionName}
              </h3>
              {block.secondaryInstitutionName && (
                <p
                  dir={documentLayout.secondaryDirection ?? "auto"}
                  lang={documentLayout.secondaryBcp47}
                  style={{
                    fontSize: `${
                      block.institutionFontSizePt * 0.85 * (pxPerMm * 0.3527)
                    }px`,
                  }}
                  className="font-semibold text-neutral-800 mt-0.5"
                >
                  {block.secondaryInstitutionName}
                </p>
              )}
              {block.departmentLine && (
                <p
                  dir="auto"
                  style={{ fontSize: `${10 * (pxPerMm * 0.3527)}px` }}
                  className="font-semibold text-neutral-800 mt-0.5"
                >
                  {block.departmentLine}
                </p>
              )}
              {block.institutionAddress && (
                <p
                  dir="auto"
                  style={{ fontSize: `${9.5 * (pxPerMm * 0.3527)}px` }}
                  className="text-neutral-700 mt-0.5"
                >
                  {block.institutionAddress}
                </p>
              )}
            </div>
          </div>

          {(block.examTitleLines && block.examTitleLines.length > 0
            ? block.examTitleLines
            : block.examTitle
            ? [block.examTitle]
            : []
          ).map((line, i) => (
            <p
              key={i}
              dir="auto"
              style={{
                fontSize: `${block.examFontSizePt * (pxPerMm * 0.3527)}px`,
                lineHeight: `${block.examFontSizePt * 0.3527 * 1.25 * pxPerMm}px`,
              }}
              className="font-semibold mt-0.5"
            >
              {line}
            </p>
          ))}

          {(block.secondaryExamTitleLines ?? []).map((line, i) => (
            <p
              key={`sec-title-${i}`}
              dir={documentLayout.secondaryDirection ?? "auto"}
              lang={documentLayout.secondaryBcp47}
              style={{
                fontSize: `${
                  block.examFontSizePt * 0.92 * (pxPerMm * 0.3527)
                }px`,
                lineHeight: `${
                  block.examFontSizePt * 0.92 * 0.3527 * 1.25 * pxPerMm
                }px`,
              }}
              className="font-medium text-neutral-800 mt-0.5"
            >
              {line}
            </p>
          ))}

          {(block.academicSublineLines && block.academicSublineLines.length > 0
            ? block.academicSublineLines
            : block.academicSubline
            ? [block.academicSubline]
            : []
          ).map((line, i) => (
            <p
              key={i}
              dir="auto"
              style={{
                fontSize: `${9.5 * (pxPerMm * 0.3527)}px`,
                lineHeight: `${9.5 * 0.3527 * 1.3 * pxPerMm}px`,
              }}
              className="font-medium text-neutral-800 mt-0.5"
            >
              {line}
            </p>
          ))}

          {block.secondarySubjectLine && (
            <p
              dir={documentLayout.secondaryDirection ?? "auto"}
              lang={documentLayout.secondaryBcp47}
              style={{
                fontSize: `${9.5 * (pxPerMm * 0.3527)}px`,
                lineHeight: `${9.5 * 0.3527 * 1.3 * pxPerMm}px`,
              }}
              className="font-medium text-neutral-700 mt-0.5"
            >
              {block.secondarySubjectLine}
            </p>
          )}

          {block.metadataRows && block.metadataRows.length > 0 ? (
            <div
              style={{ fontSize: `${9.5 * (pxPerMm * 0.3527)}px` }}
              className="mt-1.5 space-y-1 font-medium"
            >
              {block.metadataRows.map((row, rowIdx) => (
                <div
                  key={rowIdx}
                  className={
                    row.items.length === 1 && !row.items[0].wrappedLines
                      ? "flex items-center justify-center gap-2"
                      : "flex items-center justify-between gap-2"
                  }
                >
                  {row.items.map((item, idx) => (
                    <span
                      key={idx}
                      dir="auto"
                      className={item.wrappedLines ? "text-left" : "whitespace-nowrap"}
                    >
                      {item.wrappedLines
                        ? item.wrappedLines.join(" ")
                        : `${item.label}: ${item.value}`}
                    </span>
                  ))}
                </div>
              ))}
            </div>
          ) : block.metadataItems.length > 0 ? (
            <div
              style={{ fontSize: `${9.5 * (pxPerMm * 0.3527)}px` }}
              className="mt-1.5 flex flex-wrap items-center justify-between gap-2 font-medium"
            >
              {block.metadataItems.map((item, idx) => (
                <span key={idx} dir="auto">
                  {item.label}: {item.value}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      );
    }

    if (block.kind === "student-fields") {
      return (
        <div
          key={block.id}
          style={{
            position: "absolute",
            left: `${leftPx}px`,
            top: `${topPx}px`,
            width: `${widthPx}px`,
            fontSize: `${9.5 * (pxPerMm * 0.3527)}px`,
          }}
          className="pb-1.5 border-b border-neutral-300 grid grid-cols-2 gap-x-4 gap-y-1"
        >
          {block.fields.map((f) => (
            <div
              key={f.id}
              className={
                f.widthRatio === "full"
                  ? "col-span-2 flex gap-1.5"
                  : "flex gap-1.5"
              }
            >
              <span className="font-medium shrink-0">{f.label}:</span>
              <span className="flex-1 border-b border-dotted border-neutral-500" />
            </div>
          ))}
        </div>
      );
    }

    if (block.kind === "instructions") {
      return (
        <div
          key={block.id}
          style={{
            position: "absolute",
            left: `${leftPx}px`,
            top: `${topPx}px`,
            width: `${widthPx}px`,
            fontSize: `${block.fontSizePt * (pxPerMm * 0.3527)}px`,
            lineHeight: `${block.lineHeightMm * pxPerMm}px`,
          }}
        >
          <p className="font-semibold underline underline-offset-2 mb-0.5">
            {block.heading}:
          </p>
          {block.lines.map((line, idx) => (
            <div key={idx} dir="auto">
              {line}
            </div>
          ))}
          {block.secondaryLines && block.secondaryLines.length > 0 && (
            <div
              className="mt-1 text-neutral-800"
              dir={documentLayout.secondaryDirection ?? "auto"}
              lang={documentLayout.secondaryBcp47}
              style={{
                fontSize: `${
                  (documentLayout.secondaryFontSizePt ?? block.fontSizePt * 0.95) *
                  (pxPerMm * 0.3527)
                }px`,
                lineHeight: `${
                  (documentLayout.secondaryLineHeightMm ?? block.lineHeightMm) *
                  pxPerMm
                }px`,
              }}
            >
              {block.secondaryHeading && (
                <p className="font-semibold underline underline-offset-2 mb-0.5">
                  {block.secondaryHeading}:
                </p>
              )}
              {block.secondaryLines.map((line, idx) => (
                <div key={`sec-${idx}`}>{line}</div>
              ))}
            </div>
          )}
        </div>
      );
    }

    if (block.kind === "section-header") {
      const headingLines =
        block.headingLines && block.headingLines.length > 0
          ? block.headingLines
          : [`${block.heading} ${block.attemptLabel}`.trim()];
      const headingLinePx =
        (block.headingLineHeightMm ?? block.fontSizePt * 0.3527 * 1.25) * pxPerMm;
      const instFontPt = block.instructionFontSizePt ?? block.fontSizePt - 1;

      const isEditingSectionTitle =
        isManual &&
        editingTarget?.kind === "editable-text" &&
        editingTarget.fieldKind === "section-title" &&
        editingTarget.sectionId === block.sectionId;
      const isSelectedSectionTitle =
        isManual &&
        selectedTarget?.kind === "editable-text" &&
        selectedTarget.fieldKind === "section-title" &&
        selectedTarget.sectionId === block.sectionId;

      return (
        <div
          key={block.id}
          onClick={(e) => {
            if (!isManual) return;
            e.stopPropagation();
            const target: PreviewSelectionTarget = {
              kind: "editable-text",
              fieldKind: "section-title",
              sectionId: block.sectionId,
              label: "Section Heading",
              text: block.heading,
            };
            onSelectTarget?.(target);
          }}
          onDoubleClick={(e) => {
            if (!isManual) return;
            e.stopPropagation();
            onStartDirectTextEdit?.({
              kind: "editable-text",
              fieldKind: "section-title",
              sectionId: block.sectionId,
              label: "Section Heading",
              text: block.heading,
            });
          }}
          style={{
            position: "absolute",
            left: `${leftPx}px`,
            top: `${topPx}px`,
            width: `${widthPx}px`,
          }}
          className={
            isSelectedSectionTitle
              ? "ring-1 ring-indigo-500 rounded-sm cursor-pointer"
              : isManual
              ? "hover:ring-1 hover:ring-indigo-300 rounded-sm cursor-pointer"
              : undefined
          }
        >
          {isEditingSectionTitle && editingTarget ? (
            <textarea
              autoFocus
              rows={2}
              value={inlineDraft}
              onChange={(e) => setInlineDraft(e.target.value)}
              onCompositionStart={() => {
                isComposingRef.current = true;
              }}
              onCompositionEnd={() => {
                isComposingRef.current = false;
              }}
              onBlur={() => {
                onCommitDirectTextEdit?.(editingTarget, inlineDraft);
              }}
              onKeyDown={(e) => {
                if (isComposingRef.current) return;
                if (e.key === "Escape") {
                  e.preventDefault();
                  onCancelDirectTextEdit?.();
                } else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                  e.preventDefault();
                  onCommitDirectTextEdit?.(editingTarget, inlineDraft);
                }
              }}
              className="w-full p-1 text-xs font-bold border border-indigo-500 rounded bg-white text-black focus:outline-none"
            />
          ) : (
            <div
              style={{
                fontSize: `${block.fontSizePt * (pxPerMm * 0.3527)}px`,
                lineHeight: `${headingLinePx}px`,
              }}
              className="flex items-start justify-between gap-2 border-b border-neutral-400 pb-0.5"
            >
              <div className="font-bold min-w-0 flex-1" dir="auto">
                {headingLines.map((hLine, hIdx) => (
                  <div key={hIdx}>{hLine}</div>
                ))}
              {block.secondaryHeadingLines &&
                block.secondaryHeadingLines.length > 0 && (
                  <div
                    dir={documentLayout.secondaryDirection ?? "auto"}
                    lang={documentLayout.secondaryBcp47}
                    className="font-semibold text-neutral-800 mt-0.5"
                  >
                    {block.secondaryHeadingLines.map((sLine, sIdx) => (
                      <div key={`sh-${sIdx}`}>{sLine}</div>
                    ))}
                  </div>
                )}
              </div>
              <span className="font-semibold shrink-0">
                [{block.marksExpression}]
              </span>
            </div>
          )}
          {(block.instructionLines.length > 0 ||
            (block.secondaryInstructionLines &&
              block.secondaryInstructionLines.length > 0)) && (
            <div className="mt-1">
              {block.instructionLines.map((line, idx) => (
                <div
                  key={idx}
                  dir="auto"
                  style={{
                    fontSize: `${instFontPt * (pxPerMm * 0.3527)}px`,
                    lineHeight: `${block.lineHeightMm * pxPerMm}px`,
                  }}
                  className="italic text-neutral-700"
                >
                  {line}
                </div>
              ))}
              {block.secondaryInstructionLines?.map((line, idx) => (
                <div
                  key={`sec-inst-${idx}`}
                  dir={documentLayout.secondaryDirection ?? "auto"}
                  lang={documentLayout.secondaryBcp47}
                  style={{
                    fontSize: `${
                      (documentLayout.secondaryFontSizePt ?? instFontPt) *
                      (pxPerMm * 0.3527)
                    }px`,
                    lineHeight: `${
                      (documentLayout.secondaryLineHeightMm ??
                        block.lineHeightMm) * pxPerMm
                    }px`,
                  }}
                  className="italic text-neutral-600 mt-0.5"
                >
                  {line}
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    if (block.kind === "question") {
      const fontPx = block.fontSizePt * (pxPerMm * 0.3527);
      const linePx = block.lineHeightMm * pxPerMm;
      const numColPx = block.numberColumnWidthMm * pxPerMm;
      const isEditingQPrompt =
        isManual &&
        !block.isOrAlternative &&
        editingTarget?.kind === "editable-text" &&
        editingTarget.fieldKind === "question-prompt" &&
        editingTarget.questionId === block.questionId;
      const isSelectedQPrompt =
        isManual &&
        !block.isOrAlternative &&
        selectedTarget?.kind === "editable-text" &&
        selectedTarget.fieldKind === "question-prompt" &&
        selectedTarget.questionId === block.questionId;

      return (
        <div
          key={block.id}
          onClick={(e) => {
            if (!isManual || block.isOrAlternative) return;
            e.stopPropagation();
            onSelectTarget?.({
              kind: "editable-text",
              fieldKind: "question-prompt",
              sectionId: block.sectionId,
              questionId: block.questionId,
              label: `Question ${block.numberLabel || ""}`.trim(),
              text: block.promptLines.join(" "),
            });
          }}
          onDoubleClick={(e) => {
            if (!isManual || block.isOrAlternative) return;
            e.stopPropagation();
            onStartDirectTextEdit?.({
              kind: "editable-text",
              fieldKind: "question-prompt",
              sectionId: block.sectionId,
              questionId: block.questionId,
              label: `Question ${block.numberLabel || ""}`.trim(),
              text: block.promptLines.join(" "),
            });
          }}
          style={{
            position: "absolute",
            left: `${leftPx}px`,
            top: `${topPx}px`,
            width: `${widthPx}px`,
            fontSize: `${fontPx}px`,
            lineHeight: `${linePx}px`,
          }}
          className={
            isSelectedQPrompt
              ? "ring-1 ring-indigo-500 rounded-sm cursor-pointer"
              : isManual && !block.isOrAlternative
              ? "hover:ring-1 hover:ring-indigo-300 rounded-sm cursor-pointer"
              : undefined
          }
        >
          {isEditingQPrompt && editingTarget ? (
            <textarea
              autoFocus
              rows={3}
              value={inlineDraft}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => setInlineDraft(e.target.value)}
              onCompositionStart={() => {
                isComposingRef.current = true;
              }}
              onCompositionEnd={() => {
                isComposingRef.current = false;
              }}
              onBlur={() => {
                onCommitDirectTextEdit?.(editingTarget, inlineDraft);
              }}
              onKeyDown={(e) => {
                if (isComposingRef.current) return;
                if (e.key === "Escape") {
                  e.preventDefault();
                  onCancelDirectTextEdit?.();
                } else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                  e.preventDefault();
                  onCommitDirectTextEdit?.(editingTarget, inlineDraft);
                }
              }}
              style={{
                marginLeft:
                  documentLayout.direction === "ltr" ? `${numColPx}px` : 0,
                width: `calc(100% - ${numColPx}px)`,
                fontSize: `${fontPx}px`,
                lineHeight: `${linePx}px`,
              }}
              className="p-1 border border-indigo-500 rounded bg-white text-black focus:outline-none"
            />
          ) : (
            <div className="flex items-start justify-between gap-2">
            <div className="flex items-start min-w-0 flex-1">
              <span
                style={{ width: `${numColPx}px` }}
                className="font-semibold shrink-0"
              >
                {block.numberLabel}
              </span>
              <div className="min-w-0 flex-1">
                {block.bilingualDisplayOrder === "secondary-first" &&
                block.secondaryPromptLines &&
                block.secondaryPromptLines.length > 0 ? (
                  <>
                    <div
                      dir={block.secondaryDirection ?? "auto"}
                      lang={block.secondaryLangBcp47}
                      style={{
                        fontSize: `${
                          (block.secondaryFontSizePt ?? block.fontSizePt * 0.95) *
                          (pxPerMm * 0.3527)
                        }px`,
                        lineHeight: `${
                          (block.secondaryLineHeightMm ?? block.lineHeightMm) *
                          pxPerMm
                        }px`,
                        marginBottom: `${
                          (block.secondarySpacingMm ?? 1) * pxPerMm
                        }px`,
                      }}
                      className="text-neutral-800"
                    >
                      {block.secondaryPromptLines.map((line, idx) => (
                        <div key={`sp-${idx}`} className="break-words">
                          {line || "\u00A0"}
                        </div>
                      ))}
                    </div>
                    {block.promptLines.map((line, idx) => (
                      <div key={idx} dir="auto" className="break-words">
                        {line || "\u00A0"}
                      </div>
                    ))}
                  </>
                ) : (
                  <>
                    {block.promptLines.map((line, idx) => (
                      <div key={idx} dir="auto" className="break-words">
                        {line || "\u00A0"}
                      </div>
                    ))}
                    {block.secondaryPromptLines &&
                      block.secondaryPromptLines.length > 0 && (
                        <div
                          dir={block.secondaryDirection ?? "auto"}
                          lang={block.secondaryLangBcp47}
                          style={{
                            fontSize: `${
                              (block.secondaryFontSizePt ??
                                block.fontSizePt * 0.95) *
                              (pxPerMm * 0.3527)
                            }px`,
                            lineHeight: `${
                              (block.secondaryLineHeightMm ??
                                block.lineHeightMm) * pxPerMm
                            }px`,
                            marginTop: `${
                              (block.secondarySpacingMm ?? 1) * pxPerMm
                            }px`,
                          }}
                          className="text-neutral-800"
                        >
                          {block.secondaryPromptLines.map((line, idx) => (
                            <div key={`sp-${idx}`} className="break-words">
                              {line || "\u00A0"}
                            </div>
                          ))}
                        </div>
                      )}
                  </>
                )}
              </div>
            </div>
            {block.marksLabel && (
              <span className="font-semibold shrink-0">{block.marksLabel}</span>
            )}
          </div>
          )}

          {block.mathItems && block.mathItems.length > 0 && (
            <div
              style={{
                marginLeft:
                  documentLayout.direction === "ltr" ? `${numColPx}px` : 0,
                marginRight:
                  documentLayout.direction === "rtl" ? `${numColPx}px` : 0,
              }}
              className="my-1 space-y-1"
            >
              {block.mathItems.map((m) => (
                <div
                  key={m.id}
                  className={m.displayMode === "block" ? "flex justify-center" : ""}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={m.svgDataUrl}
                    alt={m.latex}
                    style={{
                      width: `${m.widthMm * pxPerMm}px`,
                      height: `${m.heightMm * pxPerMm}px`,
                    }}
                  />
                </div>
              ))}
            </div>
          )}

          {block.assertionLines && block.assertionLines.length > 0 && (
            <div
              style={{
                marginLeft:
                  documentLayout.direction === "ltr" ? `${numColPx}px` : 0,
                marginRight:
                  documentLayout.direction === "rtl" ? `${numColPx}px` : 0,
              }}
              className="mt-0.5"
            >
              {block.assertionLines.map((line, i) => (
                <div key={i} dir="auto">{line}</div>
              ))}
              {block.secondaryAssertionLines?.map((line, i) => (
                <div
                  key={`sa-${i}`}
                  dir={block.secondaryDirection ?? "auto"}
                  lang={block.secondaryLangBcp47}
                  className="text-neutral-700 text-[0.95em]"
                >
                  {line}
                </div>
              ))}
            </div>
          )}

          {block.reasonLines && block.reasonLines.length > 0 && (
            <div
              style={{
                marginLeft:
                  documentLayout.direction === "ltr" ? `${numColPx}px` : 0,
                marginRight:
                  documentLayout.direction === "rtl" ? `${numColPx}px` : 0,
              }}
              className="mt-0.5"
            >
              {block.reasonLines.map((line, i) => (
                <div key={i} dir="auto">{line}</div>
              ))}
              {block.secondaryReasonLines?.map((line, i) => (
                <div
                  key={`sr-${i}`}
                  dir={block.secondaryDirection ?? "auto"}
                  lang={block.secondaryLangBcp47}
                  className="text-neutral-700 text-[0.95em]"
                >
                  {line}
                </div>
              ))}
            </div>
          )}

          {block.givenValuesLines && block.givenValuesLines.length > 0 && (
            <div
              style={{
                marginLeft:
                  documentLayout.direction === "ltr" ? `${numColPx}px` : 0,
                marginRight:
                  documentLayout.direction === "rtl" ? `${numColPx}px` : 0,
              }}
              className="mt-0.5 italic text-neutral-700 text-[0.92em]"
            >
              {block.givenValuesLines.map((line, i) => (
                <div key={i} dir="auto">{line}</div>
              ))}
            </div>
          )}

          {block.arrangeItems && block.arrangeItems.length > 0 && (
            <div
              style={{
                marginLeft:
                  documentLayout.direction === "ltr" ? `${numColPx + 4 * pxPerMm}px` : 0,
                marginRight:
                  documentLayout.direction === "rtl" ? `${numColPx + 4 * pxPerMm}px` : 0,
              }}
              className="mt-0.5 space-y-0.5"
            >
              {block.arrangeItems.map((it, i) => (
                <div key={i} dir="auto">
                  {it.label} {it.lines.join(" ")}
                </div>
              ))}
            </div>
          )}

          {block.subQuestions && block.subQuestions.length > 0 && (
            <div
              style={{
                marginLeft:
                  documentLayout.direction === "ltr" ? `${numColPx + 3 * pxPerMm}px` : 0,
                marginRight:
                  documentLayout.direction === "rtl" ? `${numColPx + 3 * pxPerMm}px` : 0,
              }}
              className="mt-1 space-y-1"
            >
              {block.subQuestions.map((sq) => (
                <div key={sq.id}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-1.5 min-w-0 flex-1">
                      <span className="font-semibold shrink-0">{sq.label}</span>
                      <div className="min-w-0 flex-1">
                        {sq.promptLines.map((l, lIdx) => (
                          <div key={lIdx} dir="auto">{l || "\u00A0"}</div>
                        ))}
                        {sq.secondaryPromptLines?.map((l, lIdx) => (
                          <div
                            key={`sq-sec-${lIdx}`}
                            dir={block.secondaryDirection ?? "auto"}
                            lang={block.secondaryLangBcp47}
                            className="text-neutral-700 text-[0.95em]"
                          >
                            {l || "\u00A0"}
                          </div>
                        ))}
                      </div>
                    </div>
                    {sq.marksLabel && (
                      <span className="font-semibold shrink-0">{sq.marksLabel}</span>
                    )}
                  </div>
                  {sq.mathItems && sq.mathItems.length > 0 && (
                    <div className="ml-6 my-0.5 space-y-0.5">
                      {sq.mathItems.map((m) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          key={m.id}
                          src={m.svgDataUrl}
                          alt={m.latex}
                          style={{
                            width: `${m.widthMm * pxPerMm}px`,
                            height: `${m.heightMm * pxPerMm}px`,
                          }}
                        />
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {block.mcqOptions && block.mcqOptions.length > 0 && (
            <div
              style={{
                position: "relative",
                marginLeft:
                  documentLayout.direction === "ltr" ? `${numColPx}px` : 0,
                marginRight:
                  documentLayout.direction === "rtl" ? `${numColPx}px` : 0,
                height: `${
                  Math.max(
                    ...block.mcqOptions.map((o) => o.yOffsetMm + o.heightMm)
                  ) * pxPerMm
                }px`,
              }}
            >
              {block.mcqOptions.map((opt, idx) => (
                <div
                  key={idx}
                  dir="auto"
                  style={{
                    position: "absolute",
                    left:
                      documentLayout.direction === "ltr"
                        ? `${opt.xOffsetMm * pxPerMm}px`
                        : undefined,
                    right:
                      documentLayout.direction === "rtl"
                        ? `${opt.xOffsetMm * pxPerMm}px`
                        : undefined,
                    top: `${opt.yOffsetMm * pxPerMm}px`,
                    width: `${opt.widthMm * pxPerMm}px`,
                  }}
                >
                  {opt.lines.map((l, lIdx) => (
                    <div key={lIdx}>{l}</div>
                  ))}
                  {opt.secondaryLines && opt.secondaryLines.length > 0 && (
                    <div
                      dir={block.secondaryDirection ?? "auto"}
                      lang={block.secondaryLangBcp47}
                      style={{
                        fontSize: `${
                          (block.secondaryFontSizePt ??
                            block.fontSizePt * 0.95) *
                          (pxPerMm * 0.3527)
                        }px`,
                        lineHeight: `${
                          (block.secondaryLineHeightMm ?? block.lineHeightMm) *
                          pxPerMm
                        }px`,
                      }}
                      className="text-neutral-700"
                    >
                      {opt.secondaryLines.map((sl, sIdx) => (
                        <div key={`sl-${sIdx}`}>{sl}</div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {block.trueFalseLabel && (
            <div
              style={{
                marginLeft:
                  documentLayout.direction === "ltr" ? `${numColPx}px` : 0,
                marginRight:
                  documentLayout.direction === "rtl" ? `${numColPx}px` : 0,
              }}
              className="text-neutral-700"
            >
              {block.trueFalseLabel}
            </div>
          )}
        </div>
      );
    }

    if (block.kind === "image-block") {
      const src = getAssetObjectUrl?.(block.assetId);
      const isDraggingThis =
        dragState?.blockId === block.id && dragState.targetType === "image";
      const effLeftPx = isDraggingThis
        ? (block.xMm + dragState.deltaXMm) * pxPerMm
        : leftPx;
      const effTopPx = isDraggingThis
        ? (block.yMm + dragState.deltaYMm) * pxPerMm
        : topPx;
      const imgW =
        (isDraggingThis
          ? block.imageWidthMm + dragState.deltaWMm
          : block.imageWidthMm) * pxPerMm;
      const imgH =
        (isDraggingThis
          ? block.imageHeightMm + dragState.deltaHMm
          : block.imageHeightMm) * pxPerMm;
      const isSelectedImg =
        isManual &&
        selectedTarget?.kind === "image" &&
        selectedTarget.attachmentId === block.attachmentId &&
        selectedTarget.questionId === block.questionId;

      const handleImgPointerDown = (
        e: React.PointerEvent,
        mode: "move" | "resize-se"
      ) => {
        if (!isManual || !block.attachmentId) return;
        e.stopPropagation();
        e.preventDefault();
        (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
        const origRelX = block.manualRelativeXMm ?? 0;
        const origRelY =
          block.manualRelativeYMm ??
          Math.max(0, block.yMm - (block.questionRegionOriginYMm ?? block.yMm));
        const maxW = Math.max(
          40,
          geometry.contentRectMm.widthMm -
            ((block.questionRegionOriginXMm ?? geometry.contentRectMm.xMm) -
              geometry.contentRectMm.xMm)
        );
        onSelectTarget?.({
          kind: "image",
          sectionId: block.sectionId,
          questionId: block.questionId,
          attachmentId: block.attachmentId,
          xMm: origRelX,
          yMm: origRelY,
          widthMm: block.imageWidthMm,
          heightMm: block.imageHeightMm,
          zIndex: block.zIndex ?? 1,
        });
        setDragState({
          targetType: "image",
          mode,
          blockId: block.id,
          startClientX: e.clientX,
          startClientY: e.clientY,
          origRelXMm: origRelX,
          origRelYMm: origRelY,
          origWidthMm: block.imageWidthMm,
          origHeightMm: block.imageHeightMm,
          aspectRatio:
            block.imageWidthMm > 0
              ? block.imageHeightMm / block.imageWidthMm
              : 0.65,
          originXMm: block.questionRegionOriginXMm ?? block.xMm,
          originYMm: block.questionRegionOriginYMm ?? block.yMm,
          maxWidthMm: maxW,
          sectionId: block.sectionId,
          questionId: block.questionId,
          attachmentId: block.attachmentId,
          deltaXMm: 0,
          deltaYMm: 0,
          deltaWMm: 0,
          deltaHMm: 0,
        });
      };

      return (
        <div
          key={block.id}
          onPointerDown={(e) => handleImgPointerDown(e, "move")}
          style={{
            position: "absolute",
            left: `${effLeftPx}px`,
            top: `${effTopPx}px`,
            width: `${block.isManualPosition ? imgW : widthPx}px`,
            zIndex: block.zIndex ?? 1,
            touchAction: isManual ? "none" : undefined,
          }}
          className={`${
            block.isManualPosition || block.alignment === "left"
              ? "flex flex-col items-start"
              : block.alignment === "right"
              ? "flex flex-col items-end"
              : "flex flex-col items-center"
          } ${
            isSelectedImg
              ? "ring-2 ring-emerald-500 cursor-move"
              : isManual
              ? "hover:ring-1 hover:ring-emerald-400 cursor-move"
              : ""
          }`}
        >
          {src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={src}
              alt={block.caption ?? "Question figure"}
              draggable={false}
              style={{
                width: `${imgW}px`,
                height: `${imgH}px`,
                filter: block.grayscale ? "grayscale(100%)" : undefined,
              }}
              className={`object-contain select-none ${
                block.showBorder ? "border border-neutral-500" : ""
              }`}
            />
          ) : (
            <div
              style={{ width: `${imgW}px`, height: `${imgH}px` }}
              className="border border-dashed border-neutral-400 flex items-center justify-center text-[10px] text-neutral-500"
            >
              Image asset
            </div>
          )}
          {isSelectedImg && (
            <div
              role="slider"
              aria-label="Resize image"
              aria-valuenow={Math.round(block.imageWidthMm)}
              onPointerDown={(e) => handleImgPointerDown(e, "resize-se")}
              style={{ touchAction: "none" }}
              className="absolute -right-1.5 -bottom-1.5 w-3.5 h-3.5 rounded-sm bg-emerald-600 border-2 border-white shadow cursor-nwse-resize"
            />
          )}
          {block.labels && block.labels.length > 0 && (
            <div
              style={{ fontSize: `${8.5 * (pxPerMm * 0.3527)}px` }}
              className="mt-0.5 text-neutral-700"
            >
              {block.labels.join(" • ")}
            </div>
          )}
          {block.caption && (
            <div
              style={{ fontSize: `${8.5 * (pxPerMm * 0.3527)}px` }}
              className="mt-0.5 italic text-neutral-700"
            >
              {block.caption}
            </div>
          )}
          {block.secondaryCaption && (
            <div
              dir={documentLayout.secondaryDirection ?? "auto"}
              lang={documentLayout.secondaryBcp47}
              style={{ fontSize: `${8.2 * (pxPerMm * 0.3527)}px` }}
              className="mt-0.5 italic text-neutral-600"
            >
              {block.secondaryCaption}
            </div>
          )}
        </div>
      );
    }

    if (block.kind === "passage-block") {
      const fontPx = block.fontSizePt * (pxPerMm * 0.3527);
      const linePx = block.lineHeightMm * pxPerMm;
      return (
        <div
          key={block.id}
          style={{
            position: "absolute",
            left: `${leftPx}px`,
            top: `${topPx}px`,
            width: `${widthPx}px`,
            fontSize: `${fontPx}px`,
            lineHeight: `${linePx}px`,
            padding: `${2 * pxPerMm}px ${3 * pxPerMm}px`,
          }}
          className="border border-neutral-300 bg-neutral-50/70"
        >
          {block.title && (
            <div className="font-bold mb-0.5" dir="auto">{block.title}</div>
          )}
          {block.secondaryTitle && (
            <div
              className="font-semibold text-neutral-800 mb-0.5"
              dir={documentLayout.secondaryDirection ?? "auto"}
              lang={documentLayout.secondaryBcp47}
            >
              {block.secondaryTitle}
            </div>
          )}
          {!block.title && block.isContinuation && (
            <div className="italic text-neutral-600 text-[0.9em] mb-0.5">(Continued...)</div>
          )}
          {block.lines.map((line, idx) => (
            <div key={idx} dir="auto">{line || "\u00A0"}</div>
          ))}
          {block.secondaryLines && block.secondaryLines.length > 0 && (
            <div
              className="mt-1 pt-1 border-t border-neutral-200 text-neutral-800"
              dir={documentLayout.secondaryDirection ?? "auto"}
              lang={documentLayout.secondaryBcp47}
            >
              {block.secondaryLines.map((line, idx) => (
                <div key={`sec-p-${idx}`}>{line || "\u00A0"}</div>
              ))}
            </div>
          )}
          {block.sourceAttribution && (
            <div className="text-right italic text-neutral-600 text-[0.85em] mt-0.5" dir="auto">
              — {block.sourceAttribution}
            </div>
          )}
        </div>
      );
    }

    if (block.kind === "table-block") {
      const fontPx = block.fontSizePt * 0.92 * (pxPerMm * 0.3527);
      return (
        <div
          key={block.id}
          style={{
            position: "absolute",
            left: `${leftPx}px`,
            top: `${topPx}px`,
            width: `${widthPx}px`,
            fontSize: `${fontPx}px`,
          }}
        >
          <table className="w-full border-collapse border border-neutral-400">
            <thead>
              <tr className="bg-neutral-100">
                {block.headers.map((h, i) => (
                  <th key={i} className="border border-neutral-400 px-1.5 py-0.5 text-left font-bold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((r, rIdx) => (
                <tr key={rIdx}>
                  {block.headers.map((_, cIdx) => (
                    <td key={cIdx} className="border border-neutral-400 px-1.5 py-0.5">
                      {r[cIdx] ?? ""}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    if (block.kind === "or-separator") {
      const fontPx = block.fontSizePt * 0.9 * (pxPerMm * 0.3527);
      return (
        <div
          key={block.id}
          style={{
            position: "absolute",
            left: `${leftPx}px`,
            top: `${topPx}px`,
            width: `${widthPx}px`,
            fontSize: `${fontPx}px`,
          }}
          className="text-center font-bold text-neutral-700"
        >
          — {block.label} —
        </div>
      );
    }

    if (block.kind === "match-table") {
      const fontPx = block.fontSizePt * (pxPerMm * 0.3527);
      const linePx = block.lineHeightMm * pxPerMm;
      return (
        <div
          key={block.id}
          style={{
            position: "absolute",
            left: `${leftPx}px`,
            top: `${topPx}px`,
            width: `${widthPx}px`,
            fontSize: `${fontPx}px`,
            lineHeight: `${linePx}px`,
          }}
        >
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b border-neutral-400">
                <th className="text-start font-semibold w-1/2 pb-0.5 pe-2">
                  {block.leftHeading}
                </th>
                <th className="text-start font-semibold w-1/2 pb-0.5 ps-2">
                  {block.rightHeading}
                </th>
              </tr>
            </thead>
            <tbody>
              {block.rows.map((r, idx) => (
                <tr key={idx} className="align-top">
                  <td dir="auto" className="pe-2 py-0.5">
                    <div>{r.leftLabel} {r.leftLines.join(" ")}</div>
                    {r.secondaryLeftLines && r.secondaryLeftLines.length > 0 && (
                      <div
                        dir={documentLayout.secondaryDirection ?? "auto"}
                        lang={documentLayout.secondaryBcp47}
                        className="text-neutral-700 text-[0.92em]"
                      >
                        {r.secondaryLeftLines.join(" ")}
                      </div>
                    )}
                  </td>
                  <td dir="auto" className="ps-2 py-0.5">
                    <div>{r.rightLabel} {r.rightLines.join(" ")}</div>
                    {r.secondaryRightLines && r.secondaryRightLines.length > 0 && (
                      <div
                        dir={documentLayout.secondaryDirection ?? "auto"}
                        lang={documentLayout.secondaryBcp47}
                        className="text-neutral-700 text-[0.92em]"
                      >
                        {r.secondaryRightLines.join(" ")}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    if (block.kind === "answer-space") {
      return (
        <div
          key={block.id}
          style={{
            position: "absolute",
            left: `${leftPx}px`,
            top: `${topPx}px`,
            width: `${widthPx}px`,
            height: `${block.heightMm * pxPerMm}px`,
          }}
          className="flex flex-col justify-evenly"
        >
          {block.style !== "blank" &&
            Array.from({ length: block.lineCount }).map((_, idx) => (
              <div
                key={idx}
                className="w-full border-b border-dotted border-neutral-400"
              />
            ))}
        </div>
      );
    }

    if (block.kind === "manual-text") {
      const isDraggingThis =
        dragState?.blockId === block.id &&
        dragState.targetType === "manual-object";
      const effLeftPx = isDraggingThis
        ? (block.xMm + dragState.deltaXMm) * pxPerMm
        : leftPx;
      const effTopPx = isDraggingThis
        ? (block.yMm + dragState.deltaYMm) * pxPerMm
        : topPx;
      const effW = isDraggingThis
        ? (block.widthMm + dragState.deltaWMm) * pxPerMm
        : widthPx;
      const effH = isDraggingThis
        ? (block.heightMm + dragState.deltaHMm) * pxPerMm
        : block.heightMm * pxPerMm;
      const isSelectedObj =
        isManual &&
        selectedTarget?.kind === "manual-text" &&
        selectedTarget.object.id === block.objectId;
      const isEditingObj =
        isManual &&
        editingTarget?.kind === "manual-text" &&
        editingTarget.object.id === block.objectId;
      const fullObj = manualObjectsById?.get(block.objectId);

      const handleTextPointerDown = (
        e: React.PointerEvent,
        mode: "move" | "resize-se"
      ) => {
        if (!isManual || !fullObj || fullObj.kind !== "text-box") return;
        e.stopPropagation();
        if (mode === "resize-se") e.preventDefault();
        (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
        onSelectTarget?.({
          kind: "manual-text",
          scope: block.scope,
          sectionId: block.sectionId,
          questionId: block.questionId,
          object: fullObj,
        });
        setDragState({
          targetType: "manual-object",
          mode,
          blockId: block.id,
          startClientX: e.clientX,
          startClientY: e.clientY,
          origRelXMm: block.relativeXMm,
          origRelYMm: block.relativeYMm,
          origWidthMm: block.widthMm,
          origHeightMm: block.heightMm,
          aspectRatio: 1,
          originXMm: block.regionOriginXMm,
          originYMm: block.regionOriginYMm,
          maxWidthMm: geometry.contentRectMm.widthMm,
          sectionId: block.sectionId,
          questionId: block.questionId,
          objectId: block.objectId,
          scope: block.scope,
          deltaXMm: 0,
          deltaYMm: 0,
          deltaWMm: 0,
          deltaHMm: 0,
        });
      };

      return (
        <div
          key={block.id}
          onPointerDown={(e) => handleTextPointerDown(e, "move")}
          onDoubleClick={(e) => {
            if (!isManual || !fullObj || fullObj.kind !== "text-box") return;
            e.stopPropagation();
            onStartDirectTextEdit?.({
              kind: "manual-text",
              scope: block.scope,
              sectionId: block.sectionId,
              questionId: block.questionId,
              object: fullObj,
            });
          }}
          style={{
            position: "absolute",
            left: `${effLeftPx}px`,
            top: `${effTopPx}px`,
            width: `${effW}px`,
            minHeight: `${effH}px`,
            fontFamily: block.fontFamily,
            fontSize: `${block.fontSizePt * (pxPerMm * 0.3527)}px`,
            lineHeight: `${block.lineHeightMm * pxPerMm}px`,
            fontWeight: block.bold ? "bold" : "normal",
            fontStyle: block.italic ? "italic" : "normal",
            textDecoration: block.underline ? "underline" : "none",
            color: block.color,
            textAlign: block.align,
            zIndex: block.zIndex,
            touchAction: isManual ? "none" : undefined,
          }}
          className={`px-1 py-0.5 select-none ${
            isSelectedObj
              ? "ring-2 ring-indigo-500 bg-indigo-50/20 cursor-move"
              : isManual
              ? "ring-1 ring-dashed ring-indigo-300/80 hover:ring-indigo-400 cursor-move"
              : ""
          }`}
        >
          {isEditingObj && editingTarget ? (
            <textarea
              autoFocus
              rows={2}
              value={inlineDraft}
              onPointerDown={(e) => e.stopPropagation()}
              onChange={(e) => setInlineDraft(e.target.value)}
              onCompositionStart={() => {
                isComposingRef.current = true;
              }}
              onCompositionEnd={() => {
                isComposingRef.current = false;
              }}
              onBlur={() => {
                onCommitDirectTextEdit?.(editingTarget, inlineDraft);
              }}
              onKeyDown={(e) => {
                if (isComposingRef.current) return;
                if (e.key === "Escape") {
                  e.preventDefault();
                  onCancelDirectTextEdit?.();
                } else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                  e.preventDefault();
                  onCommitDirectTextEdit?.(editingTarget, inlineDraft);
                }
              }}
              className="w-full p-0.5 border border-indigo-500 rounded bg-white text-black focus:outline-none"
            />
          ) : (
            block.lines.map((l, idx) => (
              <div key={idx} dir="auto">
                {l || "\u00A0"}
              </div>
            ))
          )}
          {isSelectedObj && !isEditingObj && (
            <div
              onPointerDown={(e) => handleTextPointerDown(e, "resize-se")}
              style={{ touchAction: "none" }}
              className="absolute -right-1.5 -bottom-1.5 w-3 h-3 rounded-sm bg-indigo-600 border-2 border-white shadow cursor-nwse-resize"
            />
          )}
        </div>
      );
    }

    if (block.kind === "manual-answer-line") {
      const isDraggingThis =
        dragState?.blockId === block.id &&
        dragState.targetType === "manual-object";
      const effLeftPx = isDraggingThis
        ? (block.xMm + dragState.deltaXMm) * pxPerMm
        : leftPx;
      const effTopPx = isDraggingThis
        ? (block.yMm + dragState.deltaYMm) * pxPerMm
        : topPx;
      const effW = isDraggingThis
        ? (block.widthMm + dragState.deltaWMm) * pxPerMm
        : widthPx;
      const effH = isDraggingThis
        ? (block.heightMm + dragState.deltaHMm) * pxPerMm
        : block.heightMm * pxPerMm;
      const isSelectedObj =
        isManual &&
        selectedTarget?.kind === "manual-answer-line" &&
        selectedTarget.object.id === block.objectId;
      const fullObj = manualObjectsById?.get(block.objectId);

      const handleLinePointerDown = (
        e: React.PointerEvent,
        mode: "move" | "resize-se"
      ) => {
        if (!isManual || !fullObj || fullObj.kind !== "answer-line") return;
        e.stopPropagation();
        e.preventDefault();
        (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
        onSelectTarget?.({
          kind: "manual-answer-line",
          scope: block.scope,
          sectionId: block.sectionId,
          questionId: block.questionId,
          object: fullObj,
        });
        setDragState({
          targetType: "manual-object",
          mode,
          blockId: block.id,
          startClientX: e.clientX,
          startClientY: e.clientY,
          origRelXMm: block.relativeXMm,
          origRelYMm: block.relativeYMm,
          origWidthMm: block.widthMm,
          origHeightMm: block.heightMm,
          aspectRatio: 1,
          originXMm: block.regionOriginXMm,
          originYMm: block.regionOriginYMm,
          maxWidthMm: geometry.contentRectMm.widthMm,
          sectionId: block.sectionId,
          questionId: block.questionId,
          objectId: block.objectId,
          scope: block.scope,
          deltaXMm: 0,
          deltaYMm: 0,
          deltaWMm: 0,
          deltaHMm: 0,
        });
      };

      const borderStyle =
        block.lineStyle === "dotted"
          ? "dotted"
          : block.lineStyle === "dashed"
          ? "dashed"
          : "solid";

      return (
        <div
          key={block.id}
          onPointerDown={(e) => handleLinePointerDown(e, "move")}
          style={{
            position: "absolute",
            left: `${effLeftPx}px`,
            top: `${effTopPx}px`,
            width: `${effW}px`,
            height: `${effH}px`,
            zIndex: block.zIndex,
            touchAction: isManual ? "none" : undefined,
          }}
          className={`${
            block.lineStyle === "blank-box" ? "border border-neutral-500" : ""
          } ${
            isSelectedObj
              ? "ring-2 ring-amber-500 bg-amber-50/15 cursor-move"
              : isManual
              ? "hover:ring-1 hover:ring-amber-400 cursor-move"
              : ""
          }`}
        >
          {block.lineStyle !== "blank-box" &&
            Array.from({ length: block.lineCount }).map((_, idx) => {
              const ly = (idx + 1) * block.lineSpacingMm * pxPerMm;
              if (ly > effH + 1) return null;
              return (
                <div
                  key={idx}
                  style={{
                    position: "absolute",
                    left: 0,
                    right: 0,
                    top: `${ly}px`,
                    borderBottomWidth: `${Math.max(
                      1,
                      block.strokeWidthMm * pxPerMm
                    )}px`,
                    borderBottomStyle: borderStyle,
                    borderBottomColor: "#404040",
                  }}
                />
              );
            })}
          {isSelectedObj && (
            <div
              onPointerDown={(e) => handleLinePointerDown(e, "resize-se")}
              style={{ touchAction: "none" }}
              className="absolute -right-1.5 -bottom-1.5 w-3 h-3 rounded-sm bg-amber-600 border-2 border-white shadow cursor-nwse-resize"
            />
          )}
        </div>
      );
    }

    if (block.kind === "end-of-paper") {
      return (
        <div
          key={block.id}
          style={{
            position: "absolute",
            left: `${leftPx}px`,
            top: `${topPx}px`,
            width: `${widthPx}px`,
            fontSize: `${9.5 * (pxPerMm * 0.3527)}px`,
          }}
          className="text-center font-semibold tracking-wide text-neutral-700"
        >
          {block.text}
        </div>
      );
    }

    return null;
  };

  const borderInsetMm = Math.max(
    4,
    Math.min(
      geometry.marginsMm.leftMm,
      geometry.marginsMm.rightMm,
      geometry.marginsMm.topMm,
      geometry.marginsMm.bottomMm
    ) - 7
  );
  const footerBottomMm = documentLayout.showWorksheetBorder
    ? borderInsetMm + 2.5
    : Math.max(4, geometry.marginsMm.bottomMm - 6);
  const footerBottomPx = footerBottomMm * pxPerMm;

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      aria-label="Scrollable live question paper preview"
      className={`flex-1 qpm-scroll-region-xy bg-slate-200/70 dark:bg-surface-950 p-3 flex flex-col items-center ${
        fitMode === "fit-page" ? "justify-center" : ""
      } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500`}
    >
      <div
        lang={documentLayout.bcp47}
        dir={documentLayout.direction}
        onClick={() => {
          if (isManual) onSelectTarget?.(null);
        }}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{
          width: `${scaledWidthPx}px`,
          height: `${Math.round(geometry.heightMm * pxPerMm)}px`,
          backgroundColor: documentLayout.backgroundColor,
          color: documentLayout.textColor,
          fontFamily: documentLayout.fontFallbackStack,
          position: "relative",
        }}
        className="bg-white text-black rounded-sm border border-surface-300 shadow-float shrink-0 overflow-hidden"
      >
        {/* Alignment guides shown only while dragging in Manual Editing mode */}
        {isManual && dragState && (
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              left: `${geometry.contentRectMm.xMm * pxPerMm}px`,
              top: `${geometry.contentRectMm.yMm * pxPerMm}px`,
              width: `${geometry.contentRectMm.widthMm * pxPerMm}px`,
              height: `${geometry.contentRectMm.heightMm * pxPerMm}px`,
              border: "1px dashed rgba(99, 102, 241, 0.45)",
              pointerEvents: "none",
              zIndex: 50,
            }}
          />
        )}
        {documentLayout.showWorksheetBorder && (
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: `${borderInsetMm * pxPerMm}px`,
              border: `${Math.max(1, 0.45 * pxPerMm)}px solid #404040`,
              pointerEvents: "none",
            }}
          />
        )}
        {/* Compact Repeated Header on Pages 2+ */}
        {page.header && page.header.compactHeaderText && (
          <div
            style={{
              position: "absolute",
              left: `${geometry.marginsMm.leftMm * pxPerMm}px`,
              right: `${geometry.marginsMm.rightMm * pxPerMm}px`,
              top: `${Math.max(4, (geometry.marginsMm.topMm - 5) * pxPerMm)}px`,
              fontSize: `${8.5 * (pxPerMm * 0.3527)}px`,
            }}
            className="text-neutral-600 border-b border-neutral-200 pb-0.5 truncate"
          >
            {page.header.compactHeaderText}
          </div>
        )}

        {/* Positioned Layout Blocks */}
        {page.blocks.map(renderBlock)}

        {/* Page Footer & Page Numbering */}
        {page.footer && (
          <div
            style={{
              position: "absolute",
              left: `${geometry.marginsMm.leftMm * pxPerMm}px`,
              right: `${geometry.marginsMm.rightMm * pxPerMm}px`,
              bottom: `${footerBottomPx}px`,
              fontSize: `${8.5 * (pxPerMm * 0.3527)}px`,
            }}
            className="flex items-center justify-between text-neutral-600"
          >
            <span>
              {page.footer.pageNumberPosition === "bottom-left"
                ? page.footer.pageNumberText
                : page.footer.footerText}
            </span>
            <span>
              {page.footer.pageNumberPosition === "bottom-center"
                ? page.footer.pageNumberText
                : ""}
            </span>
            <span>
              {page.footer.pageNumberPosition === "bottom-right"
                ? page.footer.pageNumberText
                : ""}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
