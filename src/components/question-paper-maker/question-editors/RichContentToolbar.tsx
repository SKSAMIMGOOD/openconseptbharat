"use client";

import React, { useState } from "react";
import { Sigma, Sparkles, Trash2 } from "lucide-react";
import {
  createStableId,
  renderMathToSvg,
  type MathExpression,
  type RichContent,
} from "@/lib/question-paper-maker";
import { SpecialCharPicker } from "./SpecialCharPicker";
import { MathEquationModal } from "./MathEquationModal";

export interface RichContentToolbarProps {
  content: RichContent;
  onChangeContent: (next: RichContent) => void;
  onInsertText: (textToInsert: string) => void;
  allowMath?: boolean;
}

export const RichContentToolbar: React.FC<RichContentToolbarProps> = ({
  content,
  onChangeContent,
  onInsertText,
  allowMath = true,
}) => {
  const [symbolOpen, setSymbolOpen] = useState(false);
  const [mathOpen, setMathOpen] = useState(false);
  const [editingMath, setEditingMath] = useState<MathExpression | null>(null);

  const mathList = content.mathExpressions ?? [];

  const handleSaveMath = (saved: Omit<MathExpression, "id"> & { id?: string }) => {
    if (saved.id) {
      onChangeContent({
        ...content,
        mathExpressions: mathList.map((m) =>
          m.id === saved.id ? { ...m, latex: saved.latex, displayMode: saved.displayMode } : m
        ),
      });
    } else {
      const nextExpr: MathExpression = {
        id: createStableId("math"),
        latex: saved.latex,
        displayMode: saved.displayMode,
      };
      onChangeContent({
        ...content,
        mathExpressions: [...mathList, nextExpr],
      });
    }
    setEditingMath(null);
  };

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-1">
        <button
          type="button"
          onClick={() => onInsertText("**bold**")}
          title="Wrap or insert bold marker"
          className="px-1.5 py-0.5 rounded border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 text-[11px] font-bold text-surface-700 dark:text-surface-200 hover:bg-surface-50"
        >
          B
        </button>
        <button
          type="button"
          onClick={() => onInsertText("_italic_")}
          title="Insert italic marker"
          className="px-1.5 py-0.5 rounded border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 text-[11px] italic text-surface-700 dark:text-surface-200 hover:bg-surface-50"
        >
          I
        </button>
        <button
          type="button"
          onClick={() => onInsertText("²")}
          title="Insert superscript ²"
          className="px-1.5 py-0.5 rounded border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 text-[11px] text-surface-700 dark:text-surface-200 hover:bg-surface-50"
        >
          x²
        </button>
        <button
          type="button"
          onClick={() => onInsertText("₂")}
          title="Insert subscript ₂"
          className="px-1.5 py-0.5 rounded border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 text-[11px] text-surface-700 dark:text-surface-200 hover:bg-surface-50"
        >
          x₂
        </button>

        <button
          type="button"
          onClick={() => setSymbolOpen((prev) => !prev)}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 text-[11px] font-medium text-surface-700 dark:text-surface-200 hover:bg-surface-50"
        >
          <Sparkles className="w-3 h-3 text-brand-500" />
          <span>Symbols</span>
        </button>

        {allowMath && (
          <button
            type="button"
            onClick={() => {
              setEditingMath(null);
              setMathOpen(true);
            }}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 text-[11px] font-medium text-surface-700 dark:text-surface-200 hover:bg-surface-50"
          >
            <Sigma className="w-3 h-3 text-brand-500" />
            <span>Equation</span>
          </button>
        )}
      </div>

      {symbolOpen && (
        <SpecialCharPicker
          onSelectSymbol={(sym) => onInsertText(sym)}
          onClose={() => setSymbolOpen(false)}
        />
      )}

      {mathList.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-0.5">
          {mathList.map((expr) => {
            const svg = renderMathToSvg({ latex: expr.latex, fontSizePt: 10 });
            return (
              <div
                key={expr.id}
                className="inline-flex items-center gap-1.5 px-2 py-1 rounded border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900"
              >
                <button
                  type="button"
                  onClick={() => {
                    setEditingMath(expr);
                    setMathOpen(true);
                  }}
                  title="Edit equation"
                  className="flex items-center"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={svg.svgDataUrl} alt={expr.latex} className="h-5 w-auto" />
                </button>
                <button
                  type="button"
                  aria-label="Remove equation"
                  onClick={() =>
                    onChangeContent({
                      ...content,
                      mathExpressions: mathList.filter((m) => m.id !== expr.id),
                    })
                  }
                  className="text-surface-400 hover:text-red-600"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {mathOpen && (
        <MathEquationModal
          isOpen={mathOpen}
          initialExpression={editingMath}
          onSave={handleSaveMath}
          onClose={() => {
            setMathOpen(false);
            setEditingMath(null);
          }}
        />
      )}
    </div>
  );
};
