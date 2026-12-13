"use client";

import React, { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import type {
  StudentFieldsLayoutMode,
  StudentInfoField,
} from "@/lib/question-paper-maker";

export interface StudentInfoSettingsGroupProps {
  studentFields: StudentInfoField[];
  layoutMode: StudentFieldsLayoutMode;
  onUpdateStudentFields: (
    fields: StudentInfoField[],
    layoutMode?: StudentFieldsLayoutMode,
    transactionId?: string
  ) => void;
}

export const StudentInfoSettingsGroup: React.FC<StudentInfoSettingsGroupProps> = ({
  studentFields,
  layoutMode,
  onUpdateStudentFields,
}) => {
  const [expanded, setExpanded] = useState(false);
  const enabledCount = studentFields.filter((f) => f.enabled).length;

  const toggleField = (fieldId: string) => {
    const next = studentFields.map((f) =>
      f.id === fieldId ? { ...f, enabled: !f.enabled } : f
    );
    onUpdateStudentFields(next, layoutMode);
  };

  const updateFieldLabel = (fieldId: string, label: string) => {
    const next = studentFields.map((f) =>
      f.id === fieldId ? { ...f, label } : f
    );
    onUpdateStudentFields(next, layoutMode, `student-field-label-${fieldId}`);
  };

  return (
    <div className="rounded-lg border border-surface-200 dark:border-surface-800 bg-surface-50/60 dark:bg-surface-900/50">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        aria-controls="qpm-student-fields-group"
        className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-surface-800 dark:text-surface-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded-lg"
      >
        <span>
          Student Information Fields{" "}
          <span className="font-normal text-surface-500">
            ({enabledCount} active)
          </span>
        </span>
        {expanded ? (
          <ChevronDown className="w-4 h-4 text-surface-500" />
        ) : (
          <ChevronRight className="w-4 h-4 text-surface-500" />
        )}
      </button>

      {expanded && (
        <div
          id="qpm-student-fields-group"
          className="px-3 pb-3 pt-1.5 border-t border-surface-200 dark:border-surface-800 space-y-2.5"
        >
          <p className="text-[11px] text-surface-500 dark:text-surface-400">
            Prints blank candidate fill-in fields on the paper header.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {studentFields.map((field) => (
              <label
                key={field.id}
                className="flex items-center gap-2 text-xs text-surface-700 dark:text-surface-300 cursor-pointer select-none"
              >
                <input
                  type="checkbox"
                  checked={field.enabled}
                  onChange={() => toggleField(field.id)}
                  className="rounded border-surface-300 text-brand-600 focus:ring-brand-500"
                />
                <span className="truncate">{field.label}</span>
              </label>
            ))}
          </div>

          {studentFields.some((f) => f.isCustom && f.enabled) && (
            <div className="space-y-1">
              <label
                htmlFor="qpm-custom-student-field"
                className="block text-[11px] font-medium text-surface-600 dark:text-surface-400"
              >
                Custom Field Label
              </label>
              <input
                id="qpm-custom-student-field"
                type="text"
                value={
                  studentFields.find((f) => f.isCustom)?.label ?? "Custom Field"
                }
                onChange={(e) => {
                  const custom = studentFields.find((f) => f.isCustom);
                  if (custom) updateFieldLabel(custom.id, e.target.value);
                }}
                className="w-full px-2 py-1 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
          )}

          <div className="space-y-1">
            <label
              htmlFor="qpm-student-layout-mode"
              className="block text-[11px] font-medium text-surface-600 dark:text-surface-400"
            >
              Field Placement Style
            </label>
            <select
              id="qpm-student-layout-mode"
              value={layoutMode}
              onChange={(e) =>
                onUpdateStudentFields(
                  studentFields,
                  e.target.value as StudentFieldsLayoutMode
                )
              }
              className="w-full px-2 py-1 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="single-row">Single row</option>
              <option value="multi-row">Multiple rows</option>
              <option value="boxed">Boxed fields</option>
            </select>
          </div>
        </div>
      )}
    </div>
  );
};
