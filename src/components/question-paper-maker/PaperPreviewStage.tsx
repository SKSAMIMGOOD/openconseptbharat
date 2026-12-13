"use client";

import React from "react";
import type { DocumentLayout, LayoutBlock } from "@/lib/question-paper-maker";

export interface PaperPreviewStageProps {
  documentLayout: DocumentLayout;
  currentPageIndex: number;
  zoom: number;
  logoObjectUrl?: string;
  getAssetObjectUrl?: (assetId: string) => string | undefined;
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
  logoObjectUrl,
  getAssetObjectUrl,
}) => {
  const page =
    documentLayout.pages[currentPageIndex] ?? documentLayout.pages[0];
  if (!page) return null;

  const { geometry } = page;
  const baseWidthPx = 620;
  const scaledWidthPx = Math.round(baseWidthPx * zoom);
  const pxPerMm = scaledWidthPx / geometry.widthMm;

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

      return (
        <div
          key={block.id}
          style={{
            position: "absolute",
            left: `${leftPx}px`,
            top: `${topPx}px`,
            width: `${widthPx}px`,
          }}
        >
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
            </div>
            <span className="font-semibold shrink-0">
              [{block.marksExpression}]
            </span>
          </div>
          {block.instructionLines.length > 0 && (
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
            </div>
          )}
        </div>
      );
    }

    if (block.kind === "question") {
      const fontPx = block.fontSizePt * (pxPerMm * 0.3527);
      const linePx = block.lineHeightMm * pxPerMm;
      const numColPx = block.numberColumnWidthMm * pxPerMm;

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
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start min-w-0 flex-1">
              <span
                style={{ width: `${numColPx}px` }}
                className="font-semibold shrink-0"
              >
                {block.numberLabel}
              </span>
              <div className="min-w-0 flex-1">
                {block.promptLines.map((line, idx) => (
                  <div key={idx} dir="auto" className="break-words">
                    {line || "\u00A0"}
                  </div>
                ))}
              </div>
            </div>
            {block.marksLabel && (
              <span className="font-semibold shrink-0">{block.marksLabel}</span>
            )}
          </div>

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
      const imgW = block.imageWidthMm * pxPerMm;
      const imgH = block.imageHeightMm * pxPerMm;
      return (
        <div
          key={block.id}
          style={{
            position: "absolute",
            left: `${leftPx}px`,
            top: `${topPx}px`,
            width: `${widthPx}px`,
          }}
          className={
            block.alignment === "left"
              ? "flex flex-col items-start"
              : block.alignment === "right"
              ? "flex flex-col items-end"
              : "flex flex-col items-center"
          }
        >
          {src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={src}
              alt={block.caption ?? "Question figure"}
              style={{
                width: `${imgW}px`,
                height: `${imgH}px`,
                filter: block.grayscale ? "grayscale(100%)" : undefined,
              }}
              className={`object-contain ${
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
          {!block.title && block.isContinuation && (
            <div className="italic text-neutral-600 text-[0.9em] mb-0.5">(Continued...)</div>
          )}
          {block.lines.map((line, idx) => (
            <div key={idx} dir="auto">{line || "\u00A0"}</div>
          ))}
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
                    {r.leftLabel} {r.leftLines.join(" ")}
                  </td>
                  <td dir="auto" className="ps-2 py-0.5">
                    {r.rightLabel} {r.rightLines.join(" ")}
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
      tabIndex={0}
      aria-label="Scrollable live question paper preview"
      className="flex-1 qpm-scroll-region-xy bg-slate-200/70 dark:bg-surface-950 p-4 sm:p-6 flex flex-col items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500"
    >
      <div
        lang={documentLayout.bcp47}
        dir={documentLayout.direction}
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
