"use client";

import React, { useEffect, useState } from "react";
import { parseRegionalNumber } from "@/lib/question-paper-maker";

export interface RegionalNumericInputProps {
  id?: string;
  value: number | null;
  onChangeValue: (next: number | null) => void;
  allowDecimal?: boolean;
  min?: number;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
}

/**
 * Text-based numeric input that accepts English (0-9) and regional digits
 * (Bengali, Devanagari, Assamese, Odia, Urdu/Arabic), normalizing them to
 * canonical numbers before passing to the Phase 05 marks engine.
 */
export const RegionalNumericInput: React.FC<RegionalNumericInputProps> = ({
  id,
  value,
  onChangeValue,
  allowDecimal = true,
  min = 0,
  placeholder,
  ariaLabel,
  className = "",
}) => {
  const [draft, setDraft] = useState<string>(
    value !== null && value !== undefined ? String(value) : ""
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const parsedDraft = parseRegionalNumber(draft, { allowDecimal, min });
    if (value === null) {
      if (draft.trim() !== "" && parsedDraft.isValid) {
        setDraft("");
      }
    } else if (!parsedDraft.isValid || parsedDraft.value !== value) {
      setDraft(String(value));
      setError(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const handleChange = (raw: string) => {
    setDraft(raw);
    const parsed = parseRegionalNumber(raw, { allowDecimal, min });
    if (!parsed.isValid) {
      setError(parsed.error ?? "Invalid number");
      return;
    }
    setError(null);
    onChangeValue(parsed.value);
  };

  return (
    <div className="space-y-0.5">
      <input
        id={id}
        type="text"
        inputMode={allowDecimal ? "decimal" : "numeric"}
        aria-label={ariaLabel}
        aria-invalid={error !== null}
        value={draft}
        onChange={(e) => handleChange(e.target.value)}
        placeholder={placeholder}
        className={className}
      />
      {error && (
        <p className="text-[10px] text-red-600 dark:text-red-400" role="alert">
          {error}
        </p>
      )}
    </div>
  );
};
