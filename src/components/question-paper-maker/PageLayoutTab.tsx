"use client";

import React, { useState } from "react";
import { RotateCcw } from "lucide-react";
import {
  DEFAULT_PAPER_LAYOUT_CONFIG,
  STANDARD_PAPER_SIZES,
  type ColumnLayoutMode,
  type PageLayoutConfig,
  type PageNumberFormat,
  type PageNumberPosition,
  type PageOrientation,
  type PaperSizeId,
  type TypographyConfig,
} from "@/lib/question-paper-maker";

export interface PageLayoutTabProps {
  pageLayout: PageLayoutConfig;
  typography: TypographyConfig;
  onUpdatePageLayout: (patch: Partial<PageLayoutConfig>) => void;
  onUpdateTypography: (patch: Partial<TypographyConfig>) => void;
}

export const PageLayoutTab: React.FC<PageLayoutTabProps> = ({
  pageLayout,
  typography,
  onUpdatePageLayout,
  onUpdateTypography,
}) => {
  const [linkedMargins, setLinkedMargins] = useState(true);

  const handleMarginChange = (
    side: "topMm" | "rightMm" | "bottomMm" | "leftMm",
    raw: number
  ) => {
    const val = Math.max(0, Math.min(60, Number.isFinite(raw) ? raw : 0));
    if (linkedMargins) {
      onUpdatePageLayout({
        marginsMm: {
          topMm: val,
          rightMm: val,
          bottomMm: val,
          leftMm: val,
        },
      });
    } else {
      onUpdatePageLayout({
        marginsMm: {
          ...pageLayout.marginsMm,
          [side]: val,
        },
      });
    }
  };

  return (
    <div className="space-y-4 text-xs">
      {/* 1. Paper Size & Orientation */}
      <fieldset className="space-y-2">
        <legend className="text-[11px] font-semibold uppercase tracking-wider text-surface-500 dark:text-surface-400">
          Paper
        </legend>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div className="space-y-1">
            <label
              htmlFor="qpm-paper-size"
              className="block text-[11px] font-medium text-surface-700 dark:text-surface-300"
            >
              Paper Size
            </label>
            <select
              id="qpm-paper-size"
              value={pageLayout.paperSize}
              onChange={(e) =>
                onUpdatePageLayout({
                  paperSize: e.target.value as PaperSizeId,
                })
              }
              className="w-full px-2 py-1.5 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100"
            >
              {Object.values(STANDARD_PAPER_SIZES).map((sz) => (
                <option key={sz.id} value={sz.id}>
                  {sz.label}
                </option>
              ))}
              <option value="CUSTOM">Custom (mm)</option>
            </select>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="qpm-orientation"
              className="block text-[11px] font-medium text-surface-700 dark:text-surface-300"
            >
              Orientation
            </label>
            <select
              id="qpm-orientation"
              value={pageLayout.orientation}
              onChange={(e) =>
                onUpdatePageLayout({
                  orientation: e.target.value as PageOrientation,
                })
              }
              className="w-full px-2 py-1.5 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100"
            >
              <option value="portrait">Portrait</option>
              <option value="landscape">Landscape</option>
            </select>
          </div>
        </div>

        {pageLayout.paperSize === "CUSTOM" && (
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <label
                htmlFor="qpm-custom-w"
                className="block text-[11px] text-surface-500"
              >
                Width (mm)
              </label>
              <input
                id="qpm-custom-w"
                type="number"
                min={50}
                max={600}
                value={pageLayout.customDimensionsMm.widthMm}
                onChange={(e) =>
                  onUpdatePageLayout({
                    customDimensionsMm: {
                      ...pageLayout.customDimensionsMm,
                      widthMm: Number(e.target.value) || 210,
                    },
                  })
                }
                className="w-full px-2 py-1 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label
                htmlFor="qpm-custom-h"
                className="block text-[11px] text-surface-500"
              >
                Height (mm)
              </label>
              <input
                id="qpm-custom-h"
                type="number"
                min={50}
                max={600}
                value={pageLayout.customDimensionsMm.heightMm}
                onChange={(e) =>
                  onUpdatePageLayout({
                    customDimensionsMm: {
                      ...pageLayout.customDimensionsMm,
                      heightMm: Number(e.target.value) || 297,
                    },
                  })
                }
                className="w-full px-2 py-1 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs"
              />
            </div>
          </div>
        )}
      </fieldset>

      <hr className="border-surface-200 dark:border-surface-800" />

      {/* 2. Margins */}
      <fieldset className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <legend className="text-[11px] font-semibold uppercase tracking-wider text-surface-500 dark:text-surface-400">
            Margins (mm)
          </legend>
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-1 text-[11px] text-surface-600 dark:text-surface-300 cursor-pointer">
              <input
                type="checkbox"
                checked={linkedMargins}
                onChange={(e) => setLinkedMargins(e.target.checked)}
                className="rounded border-surface-300 text-brand-600"
              />
              <span>Link</span>
            </label>
            <button
              type="button"
              onClick={() =>
                onUpdatePageLayout({
                  marginsMm: { ...DEFAULT_PAPER_LAYOUT_CONFIG.marginsMm },
                })
              }
              title="Reset margins to 15 mm"
              className="inline-flex items-center gap-1 text-[11px] text-brand-600 dark:text-brand-400 hover:underline"
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {(
            [
              ["topMm", "Top"],
              ["rightMm", "Right"],
              ["bottomMm", "Bottom"],
              ["leftMm", "Left"],
            ] as const
          ).map(([key, label]) => (
            <div key={key} className="space-y-0.5">
              <label
                htmlFor={`qpm-margin-${key}`}
                className="block text-[10px] text-surface-500"
              >
                {label}
              </label>
              <input
                id={`qpm-margin-${key}`}
                type="number"
                min={0}
                max={60}
                value={pageLayout.marginsMm[key]}
                onChange={(e) =>
                  handleMarginChange(key, Number(e.target.value))
                }
                className="w-full px-2 py-1 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs"
              />
            </div>
          ))}
        </div>
      </fieldset>

      <hr className="border-surface-200 dark:border-surface-800" />

      {/* 3. Typography & Content Spacing */}
      <fieldset className="space-y-2">
        <legend className="text-[11px] font-semibold uppercase tracking-wider text-surface-500 dark:text-surface-400">
          Typography &amp; Spacing
        </legend>

        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <label
              htmlFor="qpm-font-size"
              className="block text-[11px] text-surface-600 dark:text-surface-400"
            >
              Font Size (pt)
            </label>
            <input
              id="qpm-font-size"
              type="number"
              min={7}
              max={20}
              step={0.5}
              value={typography.fontSizePt}
              onChange={(e) =>
                onUpdateTypography({
                  fontSizePt: Math.max(7, Math.min(20, Number(e.target.value) || 11)),
                })
              }
              className="w-full px-2 py-1 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="qpm-line-spacing"
              className="block text-[11px] text-surface-600 dark:text-surface-400"
            >
              Line Spacing
            </label>
            <input
              id="qpm-line-spacing"
              type="number"
              min={1}
              max={2.4}
              step={0.1}
              value={typography.lineSpacing}
              onChange={(e) =>
                onUpdateTypography({
                  lineSpacing: Math.max(
                    1,
                    Math.min(2.4, Number(e.target.value) || 1.4)
                  ),
                })
              }
              className="w-full px-2 py-1 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="qpm-q-spacing"
              className="block text-[11px] text-surface-600 dark:text-surface-400"
            >
              Question Gap (mm)
            </label>
            <input
              id="qpm-q-spacing"
              type="number"
              min={0}
              max={25}
              step={0.5}
              value={typography.questionSpacingMm}
              onChange={(e) =>
                onUpdateTypography({
                  questionSpacingMm: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-full px-2 py-1 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="qpm-sec-spacing"
              className="block text-[11px] text-surface-600 dark:text-surface-400"
            >
              Section Gap (mm)
            </label>
            <input
              id="qpm-sec-spacing"
              type="number"
              min={0}
              max={30}
              step={0.5}
              value={typography.sectionSpacingMm}
              onChange={(e) =>
                onUpdateTypography({
                  sectionSpacingMm: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-full px-2 py-1 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs"
            />
          </div>
        </div>
      </fieldset>

      <hr className="border-surface-200 dark:border-surface-800" />

      {/* 4. Columns */}
      <fieldset className="space-y-2">
        <legend className="text-[11px] font-semibold uppercase tracking-wider text-surface-500 dark:text-surface-400">
          Column Layout
        </legend>
        <div className="grid grid-cols-2 gap-2">
          <select
            aria-label="Column layout mode"
            value={pageLayout.columns}
            onChange={(e) =>
              onUpdatePageLayout({
                columns: e.target.value as ColumnLayoutMode,
              })
            }
            className="w-full px-2 py-1.5 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs"
          >
            <option value="single">Single Column</option>
            <option value="double">Double Column</option>
          </select>

          {pageLayout.columns === "double" && (
            <input
              type="number"
              min={4}
              max={20}
              aria-label="Column gap in mm"
              value={pageLayout.columnGapMm}
              onChange={(e) =>
                onUpdatePageLayout({
                  columnGapMm: Math.max(4, Math.min(20, Number(e.target.value) || 8)),
                })
              }
              placeholder="Gap (mm)"
              className="w-full px-2 py-1.5 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs"
            />
          )}
        </div>
      </fieldset>

      <hr className="border-surface-200 dark:border-surface-800" />

      {/* 5. Header, Footer & Page Numbering */}
      <fieldset className="space-y-2">
        <legend className="text-[11px] font-semibold uppercase tracking-wider text-surface-500 dark:text-surface-400">
          Header &amp; Footer
        </legend>

        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={pageLayout.pageNumbering.enabled}
            onChange={(e) =>
              onUpdatePageLayout({
                pageNumbering: {
                  ...pageLayout.pageNumbering,
                  enabled: e.target.checked,
                },
              })
            }
            className="rounded border-surface-300 text-brand-600"
          />
          <span>Show Page Numbers</span>
        </label>

        {pageLayout.pageNumbering.enabled && (
          <div className="grid grid-cols-2 gap-2">
            <select
              aria-label="Page number position"
              value={pageLayout.pageNumbering.position}
              onChange={(e) =>
                onUpdatePageLayout({
                  pageNumbering: {
                    ...pageLayout.pageNumbering,
                    position: e.target.value as PageNumberPosition,
                  },
                })
              }
              className="px-2 py-1 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-[11px]"
            >
              <option value="bottom-left">Bottom Left</option>
              <option value="bottom-center">Bottom Center</option>
              <option value="bottom-right">Bottom Right</option>
            </select>

            <select
              aria-label="Page number format"
              value={pageLayout.pageNumbering.format}
              onChange={(e) =>
                onUpdatePageLayout({
                  pageNumbering: {
                    ...pageLayout.pageNumbering,
                    format: e.target.value as PageNumberFormat,
                  },
                })
              }
              className="px-2 py-1 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-[11px]"
            >
              <option value="page-x-of-y">Page X / Y</option>
              <option value="numeric">Page X</option>
            </select>
          </div>
        )}

        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(pageLayout.headerFooter.showEndOfPaper)}
            onChange={(e) =>
              onUpdatePageLayout({
                headerFooter: {
                  ...pageLayout.headerFooter,
                  showEndOfPaper: e.target.checked,
                },
              })
            }
            className="rounded border-surface-300 text-brand-600"
          />
          <span>Show End-of-Paper Marker</span>
        </label>

        <input
          type="text"
          aria-label="Custom footer text"
          value={pageLayout.headerFooter.footerText}
          onChange={(e) =>
            onUpdatePageLayout({
              headerFooter: {
                ...pageLayout.headerFooter,
                showFooter: e.target.value.trim().length > 0,
                footerText: e.target.value,
              },
            })
          }
          placeholder="Optional footer text..."
          className="w-full px-2 py-1 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs"
        />
      </fieldset>
    </div>
  );
};
