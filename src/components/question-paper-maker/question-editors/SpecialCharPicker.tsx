"use client";

import React, { useState } from "react";

const SYMBOL_CATEGORIES: Record<string, readonly string[]> = {
  Math: ["±", "×", "÷", "≠", "≈", "≤", "≥", "√", "∞", "∑", "∫", "∴", "∵", "∠", "△", "⊥", "∥"],
  Greek: ["α", "β", "γ", "δ", "Δ", "θ", "λ", "μ", "π", "ρ", "σ", "Σ", "φ", "ψ", "ω", "Ω"],
  Science: ["°", "°C", "²", "³", "→", "←", "↔", "⇌", "↑", "↓", "Å", "µ"],
  Exam: ["☐", "☑", "✓", "✗", "—", "•", "₹", "%", "‰"],
};

export interface SpecialCharPickerProps {
  onSelectSymbol: (symbol: string) => void;
  onClose?: () => void;
}

export const SpecialCharPicker: React.FC<SpecialCharPickerProps> = ({
  onSelectSymbol,
  onClose,
}) => {
  const categories = Object.keys(SYMBOL_CATEGORIES);
  const [activeTab, setActiveTab] = useState<string>(categories[0]);

  return (
    <div className="rounded-lg border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 p-2 shadow-md space-y-1.5">
      <div className="flex items-center justify-between gap-1 border-b border-surface-200 dark:border-surface-800 pb-1">
        <div className="flex flex-wrap gap-1">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveTab(cat)}
              className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                activeTab === cat
                  ? "bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300"
                  : "text-surface-600 dark:text-surface-400 hover:bg-surface-100 dark:hover:bg-surface-800"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="text-[11px] text-surface-500 hover:text-surface-800 px-1"
          >
            Close
          </button>
        )}
      </div>
      <div className="flex flex-wrap gap-1">
        {SYMBOL_CATEGORIES[activeTab].map((sym) => (
          <button
            key={sym}
            type="button"
            onClick={() => onSelectSymbol(sym)}
            className="min-w-[28px] h-7 px-1.5 rounded border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800 text-xs font-medium text-surface-800 dark:text-surface-100 hover:border-brand-400 hover:bg-brand-50 dark:hover:bg-brand-950/40"
            title={`Insert ${sym}`}
          >
            {sym}
          </button>
        ))}
      </div>
    </div>
  );
};
