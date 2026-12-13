"use client";

import React, { useMemo, useState } from "react";
import { X } from "lucide-react";
import {
  renderMathToSvg,
  type MathExpression,
} from "@/lib/question-paper-maker";
import { Button } from "@/components/common/Button";

const VISUAL_TEMPLATES: Array<{ label: string; snippet: string; title: string }> = [
  { label: "a/b", snippet: "\\frac{a}{b}", title: "Fraction" },
  { label: "x²", snippet: "x^{2}", title: "Power / Superscript" },
  { label: "xᵢ", snippet: "x_{i}", title: "Subscript" },
  { label: "√x", snippet: "\\sqrt{x}", title: "Square root" },
  { label: "ⁿ√x", snippet: "\\sqrt[n]{x}", title: "Nth root" },
  { label: "∑", snippet: "\\sum_{i=1}^{n} x_{i}", title: "Summation" },
  { label: "∫", snippet: "\\int_{a}^{b} f(x) dx", title: "Integral" },
  { label: "lim", snippet: "\\lim_{x \\to 0} \\frac{\\sin x}{x}", title: "Limit" },
  { label: "[2×2]", snippet: "\\begin{bmatrix} a & b \\\\ c & d \\end{bmatrix}", title: "2x2 Matrix" },
  { label: "v⃗", snippet: "\\vec{v}", title: "Vector" },
  { label: "⇌", snippet: "2H_{2} + O_{2} \\rightarrow 2H_{2}O", title: "Chemical reaction" },
  { label: "≤ / ≠", snippet: "a \\leq b \\neq c", title: "Inequalities" },
];

export interface MathEquationModalProps {
  isOpen: boolean;
  initialExpression?: MathExpression | null;
  onSave: (expr: Omit<MathExpression, "id"> & { id?: string }) => void;
  onClose: () => void;
}

export const MathEquationModal: React.FC<MathEquationModalProps> = ({
  isOpen,
  initialExpression,
  onSave,
  onClose,
}) => {
  const [latex, setLatex] = useState(initialExpression?.latex ?? "\\frac{a}{b}");
  const [displayMode, setDisplayMode] = useState<"inline" | "block">(
    initialExpression?.displayMode ?? "block"
  );

  const rendered = useMemo(
    () => renderMathToSvg({ latex, fontSizePt: 12 }),
    [latex]
  );

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-surface-950/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qpm-math-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-surface-200 dark:border-surface-800">
          <div>
            <h3 id="qpm-math-modal-title" className="text-sm font-semibold text-surface-900 dark:text-surface-100">
              Equation Builder
            </h3>
            <p className="text-[11px] text-surface-500 dark:text-surface-400">
              Click visual templates or edit LaTeX directly (phonetic typing disabled here).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close equation builder"
            className="p-1 rounded text-surface-500 hover:bg-surface-100 dark:hover:bg-surface-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3">
          {/* Visual Templates */}
          <div>
            <span className="block text-[11px] font-semibold uppercase tracking-wide text-surface-500 mb-1.5">
              Visual Templates
            </span>
            <div className="flex flex-wrap gap-1.5">
              {VISUAL_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.label}
                  type="button"
                  title={tpl.title}
                  onClick={() =>
                    setLatex((prev) =>
                      prev.trim() ? `${prev} ${tpl.snippet}` : tpl.snippet
                    )
                  }
                  className="px-2 py-1 rounded border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800 text-xs font-medium text-surface-800 dark:text-surface-200 hover:border-brand-400 hover:bg-brand-50"
                >
                  {tpl.label}
                </button>
              ))}
            </div>
          </div>

          {/* LaTeX source (no phonetic transliteration) */}
          <div>
            <label
              htmlFor="qpm-math-latex-input"
              className="block text-[11px] font-semibold uppercase tracking-wide text-surface-500 mb-1"
            >
              Expression Source (LaTeX)
            </label>
            <textarea
              id="qpm-math-latex-input"
              rows={2}
              dir="ltr"
              value={latex}
              onChange={(e) => setLatex(e.target.value)}
              placeholder="e.g. \frac{-b \pm \sqrt{b^{2} - 4ac}}{2a}"
              className="w-full rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-2.5 py-1.5 text-xs font-mono text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          {/* Display mode */}
          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-surface-700 dark:text-surface-300">
              Placement:
            </span>
            <label className="flex items-center gap-1.5 text-xs text-surface-700 dark:text-surface-300 cursor-pointer">
              <input
                type="radio"
                checked={displayMode === "block"}
                onChange={() => setDisplayMode("block")}
              />
              <span>Display (centered)</span>
            </label>
            <label className="flex items-center gap-1.5 text-xs text-surface-700 dark:text-surface-300 cursor-pointer">
              <input
                type="radio"
                checked={displayMode === "inline"}
                onChange={() => setDisplayMode("inline")}
              />
              <span>Inline</span>
            </label>
          </div>

          {/* Live SVG Preview */}
          <div className="rounded-lg border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-950 p-3 min-h-[60px] flex items-center justify-center">
            {rendered.isValid ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={rendered.svgDataUrl}
                alt={latex}
                className="max-w-full max-h-24"
              />
            ) : (
              <span className="text-xs text-red-600">{rendered.error}</span>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 px-4 py-2.5 border-t border-surface-200 dark:border-surface-800 bg-surface-50 dark:bg-surface-900">
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={!rendered.isValid}
            onClick={() => {
              onSave({
                id: initialExpression?.id,
                latex: latex.trim(),
                displayMode,
              });
              onClose();
            }}
          >
            Insert Equation
          </Button>
        </div>
      </div>
    </div>
  );
};
