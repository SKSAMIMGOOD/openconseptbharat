"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Eye,
  EyeOff,
  Palette,
  Printer,
  Sparkles,
  Upload,
  AlertTriangle,
  Sliders,
} from "lucide-react";
import type {
  DesignDocument,
  DesignTemplateDefinition,
  DesignThemeColors,
  SmartFieldDefinition,
} from "@/types/design-studio";
import { LocalizedTextInput } from "@/components/question-paper-maker/inputs/LocalizedTextInput";
import {
  applyHideEmptyFields,
  detectCustomAddedElements,
  extractSmartFields,
  getSmartFieldValue,
  isSmartFieldVisible,
  switchTemplatePreservingData,
  toggleSmartFieldVisibility,
  updateSmartFieldValue,
} from "@/lib/design-studio/smart-fields";
import {
  DESIGN_THEME_PRESETS,
  applyThemeToDocument,
  getEffectiveThemeColors,
  toggleInkSaverMode,
} from "@/lib/design-studio/themes";
import { getTemplatesByCategory } from "@/lib/design-studio/template-registry";

export interface QuickCustomizePanelProps {
  document: DesignDocument;
  onLiveDocumentChange: (doc: DesignDocument) => void;
  onCommitDocumentChange: (doc: DesignDocument) => void;
  onReplaceImageElement: (elementId: string, file: File) => void;
  onSwitchToAdvanced: () => void;
}

const GROUP_LABELS: Record<SmartFieldDefinition["group"], string> = {
  institution: "Institution Details",
  project: "Project Details",
  student: "Student Details",
  submission: "Submission Details",
  general: "General Fields",
};

const GROUP_ORDER: SmartFieldDefinition["group"][] = [
  "institution",
  "project",
  "student",
  "submission",
  "general",
];

export const QuickCustomizePanel: React.FC<QuickCustomizePanelProps> = ({
  document: doc,
  onLiveDocumentChange,
  onCommitDocumentChange,
  onReplaceImageElement,
  onSwitchToAdvanced,
}) => {
  const fields = useMemo(() => extractSmartFields(doc), [doc]);
  const categoryTemplates = useMemo(
    () => getTemplatesByCategory(doc.category),
    [doc.category]
  );

  const [overflowWarning, setOverflowWarning] = useState<string | null>(null);
  const [pendingTemplateSwitch, setPendingTemplateSwitch] =
    useState<DesignTemplateDefinition | null>(null);
  const [showCustomColors, setShowCustomColors] = useState(false);

  const imageInputRef = useRef<HTMLInputElement>(null);
  const targetImageElementIdRef = useRef<string | null>(null);
  const debounceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        window.clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  const themeColors = useMemo(() => getEffectiveThemeColors(doc), [doc]);

  const handleTextFieldChange = (fieldKey: string, nextValue: string) => {
    const { document: updatedDoc, overflowWarning: warn } = updateSmartFieldValue(
      doc,
      fieldKey,
      nextValue
    );
    setOverflowWarning(warn);
    onLiveDocumentChange(updatedDoc);

    if (debounceTimerRef.current) {
      window.clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = window.setTimeout(() => {
      onCommitDocumentChange(updatedDoc);
    }, 350);
  };

  const handleTemplateSelect = (templateId: string) => {
    const tpl = categoryTemplates.find((t) => t.id === templateId);
    if (!tpl) return;
    const customCount = detectCustomAddedElements(doc);
    if (customCount > 0) {
      setPendingTemplateSwitch(tpl);
      return;
    }
    const nextDoc = switchTemplatePreservingData(doc, tpl);
    onCommitDocumentChange(nextDoc);
  };

  const handleConfirmTemplateSwitch = () => {
    if (!pendingTemplateSwitch) return;
    const nextDoc = switchTemplatePreservingData(doc, pendingTemplateSwitch);
    onCommitDocumentChange(nextDoc);
    setPendingTemplateSwitch(null);
  };

  const groupedFields = useMemo(() => {
    const map = new Map<SmartFieldDefinition["group"], SmartFieldDefinition[]>();
    for (const g of GROUP_ORDER) map.set(g, []);
    for (const f of fields) {
      const list = map.get(f.group) || [];
      list.push(f);
      map.set(f.group, list);
    }
    return map;
  }, [fields]);

  if (fields.length === 0) {
    return (
      <div
        className="flex flex-col gap-3 p-4 text-center items-center justify-center bg-surface-50 dark:bg-surface-900 rounded-xl border border-surface-200 dark:border-surface-800"
        data-testid="quick-edit-unavailable"
      >
        <Sliders className="w-7 h-7 text-surface-400" />
        <h3 className="text-xs font-bold text-surface-800 dark:text-surface-100">
          Quick Edit Unavailable for This Canvas
        </h3>
        <p className="text-[11px] text-surface-500 dark:text-surface-400">
          Blank canvases and custom layouts do not have pre-mapped smart template fields. Use Advanced Design to add and customize objects freely.
        </p>
        <button
          type="button"
          onClick={onSwitchToAdvanced}
          className="px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
        >
          Switch to Advanced Design
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 text-xs" data-testid="quick-customize-panel">
      <input
        ref={imageInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          const elId = targetImageElementIdRef.current;
          if (file && elId) {
            onReplaceImageElement(elId, file);
          }
          e.target.value = "";
        }}
      />

      {overflowWarning && (
        <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-[10px] text-amber-800 dark:text-amber-200 flex items-start gap-1.5">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{overflowWarning}</span>
        </div>
      )}

      {/* Template Switch Confirmation */}
      {pendingTemplateSwitch && (
        <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 space-y-2 text-[11px]">
          <p className="font-semibold text-amber-900 dark:text-amber-200">
            Switch to &ldquo;{pendingTemplateSwitch.title}&rdquo;?
          </p>
          <p className="text-amber-800 dark:text-amber-300 text-[10px]">
            All your entered template details, photos, and logos will be preserved, but custom extra objects added in Advanced Design will be replaced by the new template layout.
          </p>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={handleConfirmTemplateSwitch}
              className="flex-1 py-1 px-2 rounded bg-amber-600 text-white font-semibold"
            >
              Switch &amp; Preserve Data
            </button>
            <button
              type="button"
              onClick={() => setPendingTemplateSwitch(null)}
              className="py-1 px-2 rounded border border-amber-300 text-amber-800 dark:text-amber-200"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Grouped Smart Fields */}
      {GROUP_ORDER.map((groupKey) => {
        const groupFields = groupedFields.get(groupKey) || [];
        if (groupFields.length === 0) return null;

        return (
          <div
            key={groupKey}
            className="rounded-lg border border-surface-200 dark:border-surface-800 p-2.5 space-y-2 bg-white dark:bg-surface-900"
          >
            <div className="text-[11px] font-bold uppercase tracking-wider text-surface-500">
              {GROUP_LABELS[groupKey]}
            </div>

            {groupFields.map((field) => {
              const visible = isSmartFieldVisible(doc, field.key);

              if (field.type === "image") {
                const targetElId = field.elementIds[0];
                return (
                  <div key={field.key} className="flex items-center justify-between gap-2 pt-0.5">
                    <span className="text-[11px] font-medium text-surface-700 dark:text-surface-200">
                      {field.label}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          targetImageElementIdRef.current = targetElId;
                          imageInputRef.current?.click();
                        }}
                        className="flex items-center gap-1 px-2 py-1 rounded bg-brand-50 hover:bg-brand-100 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800 text-[10px] font-semibold"
                        data-testid={`quick-upload-${field.key}`}
                      >
                        <Upload className="w-3 h-3" />
                        <span>Upload</span>
                      </button>
                      {field.optional && (
                        <button
                          type="button"
                          onClick={() =>
                            onCommitDocumentChange(
                              toggleSmartFieldVisibility(doc, field.key, !visible)
                            )
                          }
                          className="p-1 rounded border border-surface-200 dark:border-surface-700 text-surface-500"
                          title={visible ? "Hide field" : "Show field"}
                        >
                          {visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                        </button>
                      )}
                    </div>
                  </div>
                );
              }

              const value = getSmartFieldValue(doc, field.key);
              return (
                <div key={field.key} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-medium text-surface-600 dark:text-surface-300">
                      {field.label}
                    </label>
                    {field.optional && (
                      <button
                        type="button"
                        onClick={() =>
                          onCommitDocumentChange(
                            toggleSmartFieldVisibility(doc, field.key, !visible)
                          )
                        }
                        className="text-surface-400 hover:text-surface-700"
                        title={visible ? "Hide field" : "Show field"}
                      >
                        {visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                      </button>
                    )}
                  </div>
                  <LocalizedTextInput
                    id={`quick-field-${field.key}`}
                    value={value}
                    multiline={field.type === "multiline"}
                    rows={field.type === "multiline" ? 2 : 1}
                    ariaLabel={field.label}
                    onChangeText={(next) => handleTextFieldChange(field.key, next)}
                    className="w-full px-2 py-1 border border-surface-200 dark:border-surface-700 rounded bg-surface-50 dark:bg-surface-800 text-xs"
                  />
                </div>
              );
            })}
          </div>
        );
      })}

      {/* Appearance: Template Switcher, Global Themes & Ink Saver */}
      <div className="rounded-lg border border-surface-200 dark:border-surface-800 p-2.5 space-y-2.5 bg-white dark:bg-surface-900">
        <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-surface-500">
          <Palette className="w-3.5 h-3.5 text-brand-500" />
          <span>Appearance &amp; Theme</span>
        </div>

        {/* Template Switcher */}
        <div className="space-y-1">
          <label className="text-[11px] font-medium text-surface-600 dark:text-surface-300">
            Switch Template (Preserves Data)
          </label>
          <select
            value={doc.metadata.templateId || ""}
            onChange={(e) => handleTemplateSelect(e.target.value)}
            className="w-full px-2 py-1.5 border border-surface-200 dark:border-surface-700 rounded bg-surface-50 dark:bg-surface-800 text-xs"
            data-testid="quick-template-select"
          >
            <option value="" disabled>
              Select a template...
            </option>
            {categoryTemplates.map((tpl) => (
              <option key={tpl.id} value={tpl.id}>
                {tpl.title}
              </option>
            ))}
          </select>
        </div>

        {/* 9 Theme Presets */}
        <div className="space-y-1">
          <span className="text-[11px] font-medium text-surface-600 dark:text-surface-300">
            Color Theme
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {DESIGN_THEME_PRESETS.map((preset) => {
              const isSelected = doc.metadata.themeId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() =>
                    onCommitDocumentChange(applyThemeToDocument(doc, preset.id, {}))
                  }
                  className={`flex items-center gap-1.5 p-1.5 rounded border text-[10px] font-medium text-left transition-colors ${
                    isSelected
                      ? "bg-brand-50 border-brand-500 text-brand-700 dark:bg-brand-950/40 dark:text-brand-300"
                      : "border-surface-200 dark:border-surface-700 hover:bg-surface-50 dark:hover:bg-surface-800"
                  }`}
                  data-testid={`theme-preset-${preset.id}`}
                >
                  <span
                    className="w-3 h-3 rounded-full shrink-0 border border-black/10"
                    style={{ backgroundColor: preset.colors.primary }}
                  />
                  <span className="truncate">{preset.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom Role Color Pickers */}
        <div>
          <button
            type="button"
            onClick={() => setShowCustomColors((v) => !v)}
            className="text-[11px] font-medium text-brand-600 dark:text-brand-400 hover:underline"
          >
            {showCustomColors ? "Hide Custom Role Colors" : "Customize Theme Colors"}
          </button>
          {showCustomColors && (
            <div className="grid grid-cols-2 gap-1.5 mt-1.5 pt-1.5 border-t border-surface-100 dark:border-surface-800">
              {(
                [
                  ["primary", "Primary"],
                  ["secondary", "Secondary"],
                  ["accent", "Accent"],
                  ["headingText", "Heading"],
                  ["bodyText", "Body"],
                  ["border", "Border"],
                  ["decoration", "Decor"],
                  ["background", "Background"],
                ] as Array<[keyof DesignThemeColors, string]>
              ).map(([roleKey, roleLabel]) => (
                <label
                  key={roleKey}
                  className="flex items-center justify-between gap-1 text-[10px] text-surface-600 dark:text-surface-300"
                >
                  <span>{roleLabel}</span>
                  <input
                    type="color"
                    value={themeColors[roleKey]}
                    onChange={(e) => {
                      const nextCustom = {
                        ...(doc.metadata.customThemeColors || {}),
                        [roleKey]: e.target.value,
                      };
                      onCommitDocumentChange(
                        applyThemeToDocument(
                          doc,
                          doc.metadata.themeId || "academic-blue",
                          nextCustom
                        )
                      );
                    }}
                    className="w-5 h-5 p-0 border border-surface-300 rounded cursor-pointer"
                  />
                </label>
              ))}
            </div>
          )}
        </div>

        {/* Hide Empty Fields & Ink Saver Mode */}
        <div className="pt-1.5 border-t border-surface-100 dark:border-surface-800 space-y-1.5">
          <label className="flex items-center justify-between text-[11px] cursor-pointer">
            <span className="text-surface-600 dark:text-surface-300">Hide Empty Optional Fields</span>
            <input
              type="checkbox"
              checked={Boolean(doc.metadata.hideEmptyFields)}
              onChange={(e) =>
                onCommitDocumentChange(applyHideEmptyFields(doc, e.target.checked))
              }
              data-testid="quick-hide-empty-toggle"
            />
          </label>
          <label className="flex items-center justify-between text-[11px] cursor-pointer">
            <span className="flex items-center gap-1 text-surface-600 dark:text-surface-300">
              <Printer className="w-3.5 h-3.5 text-surface-400" />
              Ink Saver Mode
            </span>
            <input
              type="checkbox"
              checked={Boolean(doc.metadata.inkSaverMode)}
              onChange={(e) =>
                onCommitDocumentChange(toggleInkSaverMode(doc, e.target.checked))
              }
              data-testid="quick-ink-saver-toggle"
            />
          </label>
        </div>
      </div>
    </div>
  );
};
