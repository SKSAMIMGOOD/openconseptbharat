"use client";

import React from "react";
import {
  DURATION_PRESETS,
  EXAMINATION_NAME_PRESETS,
  formatDurationMinutes,
  formatMarksNumber,
  type ExaminationInfo,
  type PaperMarksResult,
} from "@/lib/question-paper-maker";
import { LocalizedTextInput } from "../inputs/LocalizedTextInput";

export interface ExaminationDetailsGroupProps {
  exam: ExaminationInfo;
  paperMarks: PaperMarksResult;
  onUpdateExam: (patch: Partial<ExaminationInfo>, transactionId?: string) => void;
}

export const ExaminationDetailsGroup: React.FC<ExaminationDetailsGroupProps> = ({
  exam,
  paperMarks,
  onUpdateExam,
}) => {
  const totalMinutes = exam.durationMinutes ?? 0;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const isManualMarks = exam.manualFullMarks !== null;

  const passingMarksError =
    paperMarks.issues.find(
      (i) =>
        i.code === "PASSING_MARKS_EXCEED_TOTAL" ||
        i.code === "INVALID_PASSING_MARKS"
    )?.message ?? null;

  const manualMismatchIssue = paperMarks.issues.find(
    (i) => i.code === "MANUAL_MARKS_MISMATCH"
  );

  const handlePresetChange = (presetId: string) => {
    if (!presetId) {
      onUpdateExam({ examinationPresetId: "" });
      return;
    }
    const preset = EXAMINATION_NAME_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    if (preset.id === "custom") {
      onUpdateExam({ examinationPresetId: "custom" });
    } else {
      onUpdateExam({
        examinationPresetId: preset.id,
        examinationName: preset.label,
      });
    }
  };

  const handleDurationChange = (nextHours: number, nextMinutes: number) => {
    const safeH = Math.max(0, Math.floor(Number.isFinite(nextHours) ? nextHours : 0));
    const safeM = Math.max(0, Math.floor(Number.isFinite(nextMinutes) ? nextMinutes : 0));
    const normalizedTotal = safeH * 60 + safeM;
    onUpdateExam(
      {
        durationMinutes: normalizedTotal > 0 ? normalizedTotal : null,
        durationDisplay: formatDurationMinutes(normalizedTotal),
      },
      "exam-duration"
    );
  };

  return (
    <fieldset className="space-y-2.5">
      <legend className="text-xs font-semibold uppercase tracking-wider text-surface-500 dark:text-surface-400">
        Examination Details
      </legend>

      {/* Exam Name Preset + Custom Input */}
      <div className="space-y-1.5">
        <label
          htmlFor="qpm-exam-preset"
          className="block text-xs font-medium text-surface-700 dark:text-surface-300"
        >
          Examination Name
        </label>
        <select
          id="qpm-exam-preset"
          value={exam.examinationPresetId ?? ""}
          onChange={(e) => handlePresetChange(e.target.value)}
          aria-label="Examination name preset"
          className="w-full px-2.5 py-1.5 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
        >
          <option value="">Choose a preset (optional)...</option>
          {EXAMINATION_NAME_PRESETS.map((preset) => (
            <option key={preset.id} value={preset.id}>
              {preset.label}
            </option>
          ))}
        </select>

        <LocalizedTextInput
          id="qpm-exam-name"
          ariaLabel="Examination title"
          value={exam.examinationName}
          onChangeText={(examinationName) =>
            onUpdateExam({ examinationName }, "exam-name")
          }
          placeholder="Enter examination name..."
          className="w-full px-2.5 py-1.5 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
      </div>

      {/* Academic Session & Date */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div className="space-y-1">
          <label
            htmlFor="qpm-academic-session"
            className="block text-xs font-medium text-surface-700 dark:text-surface-300"
          >
            Academic Session
          </label>
          <input
            id="qpm-academic-session"
            type="text"
            value={exam.academicSession}
            onChange={(e) =>
              onUpdateExam(
                { academicSession: e.target.value },
                "academic-session"
              )
            }
            placeholder="e.g. 2026-27"
            className="w-full px-2.5 py-1.5 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>

        <div className="space-y-1">
          <label
            htmlFor="qpm-exam-date"
            className="block text-xs font-medium text-surface-700 dark:text-surface-300"
          >
            Examination Date
          </label>
          <input
            id="qpm-exam-date"
            type="date"
            value={exam.examinationDate}
            onChange={(e) => onUpdateExam({ examinationDate: e.target.value })}
            className="w-full px-2.5 py-1.5 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
      </div>

      {/* Duration Presets & Numeric Hours/Minutes */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-surface-700 dark:text-surface-300">
            Duration
          </span>
          <select
            aria-label="Duration presets"
            value={
              DURATION_PRESETS.find((p) => p.totalMinutes === totalMinutes)
                ?.id ?? "custom"
            }
            onChange={(e) => {
              const preset = DURATION_PRESETS.find(
                (p) => p.id === e.target.value
              );
              if (preset) {
                onUpdateExam({
                  durationMinutes: preset.totalMinutes,
                  durationDisplay: formatDurationMinutes(preset.totalMinutes),
                });
              }
            }}
            className="px-2 py-1 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-[11px] text-surface-700 dark:text-surface-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
          >
            {DURATION_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
            <option value="custom">Custom Duration</option>
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <label
              htmlFor="qpm-duration-hours"
              className="block text-[11px] text-surface-500 dark:text-surface-400"
            >
              Hours
            </label>
            <input
              id="qpm-duration-hours"
              type="number"
              min={0}
              max={24}
              value={hours}
              onChange={(e) =>
                handleDurationChange(Number(e.target.value), minutes)
              }
              className="w-full px-2.5 py-1.5 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>
          <div className="space-y-1">
            <label
              htmlFor="qpm-duration-minutes"
              className="block text-[11px] text-surface-500 dark:text-surface-400"
            >
              Minutes
            </label>
            <input
              id="qpm-duration-minutes"
              type="number"
              min={0}
              max={59}
              value={minutes}
              onChange={(e) =>
                handleDurationChange(hours, Number(e.target.value))
              }
              className="w-full px-2.5 py-1.5 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>
        </div>

        <input
          type="text"
          aria-label="Custom duration label (optional)"
          value={exam.customDurationLabel ?? ""}
          onChange={(e) =>
            onUpdateExam(
              { customDurationLabel: e.target.value },
              "custom-duration-label"
            )
          }
          placeholder="Optional custom duration label..."
          className="w-full px-2.5 py-1 rounded-lg border border-surface-200 dark:border-surface-800 bg-surface-50 dark:bg-surface-900/50 text-[11px] text-surface-700 dark:text-surface-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
      </div>

      {/* Full Marks (Auto vs Manual) & Passing Marks */}
      <div className="space-y-2 pt-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-surface-700 dark:text-surface-300">
            Full Marks Mode
          </span>
          <div className="inline-flex rounded-lg border border-surface-300 dark:border-surface-700 overflow-hidden text-[11px]">
            <button
              type="button"
              onClick={() => onUpdateExam({ manualFullMarks: null })}
              className={`px-2.5 py-1 font-medium transition-colors ${
                !isManualMarks
                  ? "bg-brand-600 text-white"
                  : "bg-white dark:bg-surface-900 text-surface-600 dark:text-surface-300"
              }`}
            >
              Automatic
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdateExam({
                  manualFullMarks: exam.manualFullMarks ?? 100,
                })
              }
              className={`px-2.5 py-1 font-medium transition-colors ${
                isManualMarks
                  ? "bg-brand-600 text-white"
                  : "bg-white dark:bg-surface-900 text-surface-600 dark:text-surface-300"
              }`}
            >
              Manual
            </button>
          </div>
        </div>

        {!isManualMarks && (
          <p className="text-[11px] text-surface-600 dark:text-surface-300">
            Calculated Full Marks:{" "}
            <strong className="font-semibold">
              {paperMarks.calculatedFullMarks !== null
                ? formatMarksNumber(paperMarks.calculatedFullMarks)
                : paperMarks.status === "ambiguous" &&
                  paperMarks.minAchievableMarks !== null &&
                  paperMarks.maxAchievableMarks !== null
                ? `${formatMarksNumber(
                    paperMarks.minAchievableMarks
                  )}–${formatMarksNumber(
                    paperMarks.maxAchievableMarks
                  )} (Ambiguous)`
                : "Indeterminate"}
            </strong>
          </p>
        )}

        {isManualMarks && manualMismatchIssue && (
          <div className="rounded-md bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 px-2.5 py-1.5 text-[11px] text-amber-800 dark:text-amber-300 space-y-1">
            <p>
              Calculated: {formatMarksNumber(paperMarks.calculatedFullMarks!)} |
              Entered: {formatMarksNumber(exam.manualFullMarks!)} | Difference:{" "}
              {formatMarksNumber(Math.abs(paperMarks.manualDifference ?? 0))}
            </p>
            <button
              type="button"
              onClick={() => onUpdateExam({ manualFullMarks: null })}
              className="font-semibold text-brand-700 dark:text-brand-400 hover:underline"
            >
              Use Calculated Marks
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {isManualMarks && (
            <div className="space-y-1">
              <label
                htmlFor="qpm-manual-full-marks"
                className="block text-xs font-medium text-surface-700 dark:text-surface-300"
              >
                Full Marks
              </label>
              <input
                id="qpm-manual-full-marks"
                type="number"
                min={0}
                step="any"
                value={exam.manualFullMarks ?? ""}
                onChange={(e) => {
                  const val = e.target.value;
                  const parsed = val === "" ? 0 : Math.max(0, Number(val));
                  onUpdateExam(
                    { manualFullMarks: Number.isFinite(parsed) ? parsed : 0 },
                    "manual-full-marks"
                  );
                }}
                className="w-full px-2.5 py-1.5 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
          )}

          <div className="space-y-1">
            <label
              htmlFor="qpm-passing-marks"
              className="block text-xs font-medium text-surface-700 dark:text-surface-300"
            >
              Passing Marks{" "}
              <span className="text-surface-400 font-normal">(Optional)</span>
            </label>
            <input
              id="qpm-passing-marks"
              type="number"
              min={0}
              step="any"
              value={exam.passingMarks ?? ""}
              onChange={(e) => {
                const val = e.target.value;
                if (val === "") {
                  onUpdateExam({ passingMarks: null }, "passing-marks");
                  return;
                }
                const parsed = Math.max(0, Number(val));
                onUpdateExam(
                  { passingMarks: Number.isFinite(parsed) ? parsed : null },
                  "passing-marks"
                );
              }}
              placeholder="Optional"
              className="w-full px-2.5 py-1.5 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>
        </div>

        {passingMarksError && (
          <p className="text-[11px] text-red-600 dark:text-red-400" role="alert">
            {passingMarksError}
          </p>
        )}
      </div>
    </fieldset>
  );
};
