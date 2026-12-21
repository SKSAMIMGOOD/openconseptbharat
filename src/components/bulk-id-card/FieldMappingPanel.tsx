"use client";

import React, { useState, useMemo, useCallback } from "react";
import {
  Wand2,
  Type,
  Image as ImageIcon,
  Square,
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Edit3,
  CornerDownLeft,
  Search,
  Layers,
} from "lucide-react";
import type { DesignDocument, DesignElement } from "@/types/design-studio";
import type {
  BulkDataset,
  BulkValidationIssue,
  CompositeTextSegment,
  EmptyValuePolicy,
  FieldBindingMap,
  FieldBindingRule,
  FieldBindingType,
} from "@/types/bulk-id-card";
import { CanvasStage } from "@/components/design-studio/CanvasStage";
import {
  estimateTextOverflowWarning,
  materializeCardDocument,
  resolveCompositeText,
  resolveSingleColumnText,
  suggestFieldBindings,
} from "@/lib/bulk-id-card/binding-engine";

export interface FieldMappingPanelProps {
  masterDoc: DesignDocument;
  dataset: BulkDataset;
  bindings: FieldBindingMap;
  validationIssues: BulkValidationIssue[];
  onBindingsChange: (nextBindings: FieldBindingMap) => void;
  onBackToUpload: () => void;
  onEditMasterDesign: () => void;
  onConfirmMapping: () => void;
}

function isEligibleElement(el: DesignElement): boolean {
  if (el.type === "text" || el.type === "image") return true;
  if (el.type === "shape" && el.shapeType === "rect") return true;
  return false;
}

export const FieldMappingPanel: React.FC<FieldMappingPanelProps> = ({
  masterDoc,
  dataset,
  bindings,
  validationIssues,
  onBindingsChange,
  onBackToUpload,
  onEditMasterDesign,
  onConfirmMapping,
}) => {
  const [activePageId, setActivePageId] = useState<string>(
    masterDoc.pages[0]?.id || ""
  );
  const [selectedElementId, setSelectedElementId] = useState<string | null>(() => {
    const firstPage = masterDoc.pages[0];
    const firstText = firstPage?.elements.find((e) => e.type === "text");
    return firstText?.id || firstPage?.elements.find(isEligibleElement)?.id || null;
  });
  const [recordIndex, setRecordIndex] = useState<number>(0);
  const [columnSearch, setColumnSearch] = useState<string>("");
  const [autoMapMessage, setAutoMapMessage] = useState<string | null>(null);

  const safeRecordIndex = Math.min(
    Math.max(0, recordIndex),
    Math.max(0, dataset.records.length - 1)
  );
  const currentRecord = dataset.records[safeRecordIndex];

  const activePage = useMemo(
    () => masterDoc.pages.find((p) => p.id === activePageId) || masterDoc.pages[0],
    [masterDoc.pages, activePageId]
  );

  const eligibleElements = useMemo(() => {
    if (!activePage) return [];
    return activePage.elements.filter(isEligibleElement);
  }, [activePage]);

  const selectedElement = useMemo(() => {
    if (!selectedElementId || !activePage) return null;
    return activePage.elements.find((el) => el.id === selectedElementId) || null;
  }, [activePage, selectedElementId]);

  const filteredColumns = useMemo(() => {
    const q = columnSearch.trim().toLowerCase();
    if (!q) return dataset.columns;
    return dataset.columns.filter(
      (c) =>
        c.displayLabel.toLowerCase().includes(q) ||
        c.header.toLowerCase().includes(q)
    );
  }, [dataset.columns, columnSearch]);

  // Materialize ONLY the currently previewed record lazily
  const previewDoc = useMemo(() => {
    if (!currentRecord) return masterDoc;
    return materializeCardDocument(masterDoc, currentRecord, bindings);
  }, [masterDoc, currentRecord, bindings]);

  const previewPage = useMemo(
    () =>
      previewDoc.pages.find((p) => p.id === activePage?.id) || previewDoc.pages[0],
    [previewDoc.pages, activePage?.id]
  );

  // Overflow warnings for the active record
  const overflowWarnings = useMemo(() => {
    const warnings: string[] = [];
    for (const page of previewDoc.pages) {
      for (const el of page.elements) {
        if (el.type === "text" && bindings[el.id] && bindings[el.id].bindingType !== "static") {
          const warn = estimateTextOverflowWarning(el, el.text);
          if (warn) warnings.push(warn);
        }
      }
    }
    return warnings;
  }, [previewDoc, bindings]);

  // Mapping summary counts across all pages
  const summary = useMemo(() => {
    let totalEligible = 0;
    let dynamicText = 0;
    let photoTargets = 0;
    let staticCount = 0;

    for (const page of masterDoc.pages) {
      for (const el of page.elements) {
        if (!isEligibleElement(el)) continue;
        totalEligible++;
        const rule = bindings[el.id];
        if (!rule || rule.bindingType === "static") {
          staticCount++;
        } else if (
          rule.bindingType === "single-column" ||
          rule.bindingType === "multi-column-template"
        ) {
          dynamicText++;
        } else if (
          rule.bindingType === "dynamic-photo" ||
          rule.bindingType === "shape-photo-placeholder"
        ) {
          photoTargets++;
        }
      }
    }

    return {
      totalEligible,
      dynamicText,
      photoTargets,
      staticCount,
      invalidCount: validationIssues.filter((i) => i.severity === "error").length,
    };
  }, [masterDoc.pages, bindings, validationIssues]);

  const staleIssues = useMemo(
    () =>
      validationIssues.filter(
        (i) =>
          i.code === "STALE_ELEMENT_BINDING" || i.code === "STALE_PAGE_BINDING"
      ),
    [validationIssues]
  );

  const handleAutoMap = useCallback(() => {
    const result = suggestFieldBindings(masterDoc, dataset, bindings);
    onBindingsChange(result.bindings);
    setAutoMapMessage(
      result.suggestedCount > 0
        ? `Auto-mapped ${result.suggestedCount} text element(s) based on column names.`
        : "No additional unambiguous matches found. You can map fields manually."
    );
  }, [masterDoc, dataset, bindings, onBindingsChange]);

  const updateElementRule = useCallback(
    (elementId: string, updater: (prev?: FieldBindingRule) => FieldBindingRule | null) => {
      const next = { ...bindings };
      const updated = updater(next[elementId]);
      if (updated === null || updated.bindingType === "static") {
        delete next[elementId];
      } else {
        next[elementId] = updated;
      }
      onBindingsChange(next);
    },
    [bindings, onBindingsChange]
  );

  const handleRemoveStaleBinding = (elementId?: string) => {
    if (!elementId) return;
    const next = { ...bindings };
    delete next[elementId];
    onBindingsChange(next);
  };

  const selectedRule = selectedElement ? bindings[selectedElement.id] : undefined;
  const activeMode: FieldBindingType = selectedRule?.bindingType || "static";

  const getColumnLabel = (colId?: string) =>
    dataset.columns.find((c) => c.id === colId)?.displayLabel || "Missing Column";

  return (
    <main
      className="max-w-[1600px] mx-auto w-full p-4 sm:p-6 flex flex-col gap-4 flex-1"
      data-testid="field-mapping-panel"
    >
      {/* Top Action & Summary Bar */}
      <div className="bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl p-4 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-surface-900 dark:text-white">
            Step 3 — Map Dynamic Fields
          </h2>
          <p className="text-xs text-surface-500 dark:text-surface-400 mt-0.5">
            Connect columns from <span className="font-semibold">{dataset.fileName}</span> to
            elements on your master ID card. Unmapped elements stay static.
          </p>
        </div>

        {/* Mapping Summary Pills */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="px-2.5 py-1 rounded-lg bg-surface-100 dark:bg-surface-800 font-medium">
            {summary.totalEligible} Elements
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300 font-semibold">
            {summary.dynamicText} Dynamic Text
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-semibold">
            {summary.photoTargets} Photo Target
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-surface-100 dark:bg-surface-800 text-surface-600 dark:text-surface-300 font-medium">
            {summary.staticCount} Static
          </span>
          {summary.invalidCount > 0 && (
            <span className="px-2.5 py-1 rounded-lg bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300 font-semibold">
              {summary.invalidCount} Invalid
            </span>
          )}
          <button
            type="button"
            onClick={handleAutoMap}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white font-semibold shadow-xs transition-colors"
            data-testid="auto-map-btn"
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span>Auto Map</span>
          </button>
        </div>
      </div>

      {autoMapMessage && (
        <div className="bg-brand-50/70 dark:bg-brand-950/30 border border-brand-200 dark:border-brand-800 rounded-lg px-4 py-2.5 text-xs text-brand-800 dark:text-brand-200 flex items-center justify-between">
          <span>{autoMapMessage}</span>
          <button
            type="button"
            onClick={() => setAutoMapMessage(null)}
            className="text-brand-600 hover:underline font-semibold"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Stale / Validation Issues Banner */}
      {validationIssues.length > 0 && (
        <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-xl p-3.5 flex flex-col gap-2">
          <div className="text-xs font-bold text-red-800 dark:text-red-200 flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400" />
            <span>Binding Validation Issues ({validationIssues.length})</span>
          </div>
          <ul className="flex flex-col gap-1.5 text-xs text-red-700 dark:text-red-300">
            {validationIssues.map((issue) => (
              <li key={issue.id} className="flex items-center justify-between gap-2">
                <span>• {issue.message}</span>
                {staleIssues.some((s) => s.id === issue.id) && issue.elementId && (
                  <button
                    type="button"
                    onClick={() => handleRemoveStaleBinding(issue.elementId)}
                    className="px-2 py-0.5 rounded bg-red-100 dark:bg-red-900/60 hover:bg-red-200 text-red-800 dark:text-red-200 font-semibold shrink-0"
                  >
                    Remove Stale Binding
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* 3-Panel Mapping Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1 min-h-[540px]">
        {/* LEFT PANEL: Pages & Design Elements */}
        <section className="lg:col-span-3 bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl p-4 shadow-xs flex flex-col gap-3 max-h-[640px] overflow-y-auto">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-surface-500 dark:text-surface-400">
              Design Elements
            </h3>
            <button
              type="button"
              onClick={onEditMasterDesign}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-600 dark:text-brand-400 hover:underline"
            >
              <Edit3 className="w-3 h-3" />
              <span>Edit Master</span>
            </button>
          </div>

          {masterDoc.pages.length > 1 && (
            <div className="flex items-center gap-1.5">
              {masterDoc.pages.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setActivePageId(p.id);
                    const firstEl = p.elements.find(isEligibleElement);
                    setSelectedElementId(firstEl?.id || null);
                  }}
                  className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-semibold border transition-colors ${
                    p.id === activePage?.id
                      ? "bg-brand-600 border-brand-600 text-white"
                      : "bg-surface-50 dark:bg-surface-800 border-surface-200 dark:border-surface-700 text-surface-700 dark:text-surface-200"
                  }`}
                >
                  {p.name}
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-col gap-2">
            {eligibleElements.map((el) => {
              const rule = bindings[el.id];
              const isSelected = el.id === selectedElement?.id;
              const hasIssue = validationIssues.some((i) => i.elementId === el.id);
              const isDynamic = rule && rule.bindingType !== "static";

              return (
                <button
                  key={el.id}
                  type="button"
                  onClick={() => setSelectedElementId(el.id)}
                  className={`text-left p-2.5 rounded-lg border transition-all flex flex-col gap-1 ${
                    isSelected
                      ? "border-brand-500 bg-brand-50/70 dark:bg-brand-950/40 ring-1 ring-brand-500"
                      : hasIssue
                        ? "border-red-300 bg-red-50/50 dark:bg-red-950/20"
                        : "border-surface-200 dark:border-surface-800 hover:bg-surface-50 dark:hover:bg-surface-800/50"
                  }`}
                  data-testid={`mapping-element-${el.id}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-surface-900 dark:text-white flex items-center gap-1.5 truncate">
                      {el.type === "text" && <Type className="w-3.5 h-3.5 text-brand-500 shrink-0" />}
                      {el.type === "image" && (
                        <ImageIcon className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      )}
                      {el.type === "shape" && (
                        <Square className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      )}
                      <span className="truncate">{el.name}</span>
                    </span>

                    <span
                      className={`text-[10px] font-semibold px-1.5 py-0.5 rounded shrink-0 ${
                        hasIssue
                          ? "bg-red-100 text-red-700 dark:bg-red-900/60 dark:text-red-200"
                          : isDynamic
                            ? rule.bindingType === "dynamic-photo" ||
                              rule.bindingType === "shape-photo-placeholder"
                              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                              : "bg-brand-100 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300"
                            : "bg-surface-100 text-surface-500 dark:bg-surface-800 dark:text-surface-400"
                      }`}
                    >
                      {hasIssue
                        ? "Invalid"
                        : !isDynamic
                          ? "Static"
                          : rule.bindingType === "single-column"
                            ? "Column"
                            : rule.bindingType === "multi-column-template"
                              ? "Composite"
                              : "Photo Target"}
                    </span>
                  </div>

                  {el.type === "text" && (
                    <div className="text-[11px] text-surface-500 dark:text-surface-400 truncate">
                      {rule?.bindingType === "single-column"
                        ? `→ ${getColumnLabel(rule.columnId)}`
                        : rule?.bindingType === "multi-column-template"
                          ? `→ ${(rule.compositeSegments || []).filter((s) => s.kind === "column").length} fields combined`
                          : el.text.replace(/\n/g, " ")}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* CENTER PANEL: Live Personalized CanvasStage Preview */}
        <section className="lg:col-span-5 bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl p-4 shadow-xs flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-surface-200 dark:border-surface-800">
            <div className="flex items-center gap-2 text-xs font-bold text-surface-900 dark:text-white">
              <Layers className="w-4 h-4 text-brand-500" />
              <span>Live Record Preview</span>
            </div>

            {/* Record Navigation */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={safeRecordIndex === 0}
                onClick={() => setRecordIndex(0)}
                className="p-1 rounded border border-surface-200 dark:border-surface-700 disabled:opacity-40 hover:bg-surface-50 dark:hover:bg-surface-800"
                title="First record"
              >
                <ChevronsLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={safeRecordIndex === 0}
                onClick={() => setRecordIndex((i) => Math.max(0, i - 1))}
                className="p-1 rounded border border-surface-200 dark:border-surface-700 disabled:opacity-40 hover:bg-surface-50 dark:hover:bg-surface-800"
                title="Previous record"
                data-testid="prev-record-btn"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>

              <select
                value={safeRecordIndex}
                onChange={(e) => setRecordIndex(parseInt(e.target.value, 10) || 0)}
                className="px-2 py-1 rounded border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-800 text-xs font-semibold max-w-[140px]"
                aria-label="Select preview record"
              >
                {dataset.records.slice(0, 200).map((rec, idx) => {
                  const firstNonEmpty =
                    dataset.columns
                      .map((c) => rec.cells[c.id])
                      .find((v) => v && v.trim() !== "") || `Row ${rec.sourceRowIndex}`;
                  return (
                    <option key={rec.id} value={idx}>
                      #{idx + 1} — {firstNonEmpty.slice(0, 24)}
                    </option>
                  );
                })}
              </select>

              <button
                type="button"
                disabled={safeRecordIndex >= dataset.records.length - 1}
                onClick={() =>
                  setRecordIndex((i) => Math.min(dataset.records.length - 1, i + 1))
                }
                className="p-1 rounded border border-surface-200 dark:border-surface-700 disabled:opacity-40 hover:bg-surface-50 dark:hover:bg-surface-800"
                title="Next record"
                data-testid="next-record-btn"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={safeRecordIndex >= dataset.records.length - 1}
                onClick={() => setRecordIndex(Math.max(0, dataset.records.length - 1))}
                className="p-1 rounded border border-surface-200 dark:border-surface-700 disabled:opacity-40 hover:bg-surface-50 dark:hover:bg-surface-800"
                title="Last record"
              >
                <ChevronsRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="text-[11px] text-surface-500 dark:text-surface-400 flex items-center justify-between">
            <span>
              Record {safeRecordIndex + 1} of {dataset.records.length.toLocaleString()} (Row{" "}
              {currentRecord?.sourceRowIndex})
            </span>
            <span>{previewPage?.name}</span>
          </div>

          <div className="flex-1 bg-surface-100 dark:bg-surface-950 rounded-xl p-4 flex items-center justify-center border border-surface-200 dark:border-surface-800 overflow-auto">
            {previewPage && (
              <div className="pointer-events-none shadow-lg rounded overflow-hidden">
                <CanvasStage
                  page={previewPage}
                  dimensions={previewDoc.dimensions}
                  orientation={previewDoc.orientation}
                  assets={previewDoc.assets}
                  showBleedAndGuides={false}
                  zoom={1.0}
                />
              </div>
            )}
          </div>

          {overflowWarnings.length > 0 && (
            <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-[11px] text-amber-800 dark:text-amber-300 flex items-start gap-2">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600" />
              <div>
                <span className="font-semibold">Potential Text Overflow: </span>
                <span>{overflowWarnings[0]}</span>
              </div>
            </div>
          )}
        </section>

        {/* RIGHT PANEL: Binding Controls for Selected Element */}
        <section className="lg:col-span-4 bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl p-4 shadow-xs flex flex-col gap-4 max-h-[640px] overflow-y-auto">
          {!selectedElement ? (
            <div className="flex-1 flex items-center justify-center text-xs text-surface-500">
              Select a design element on the left to configure its data mapping.
            </div>
          ) : (
            <>
              <div className="pb-3 border-b border-surface-200 dark:border-surface-800">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-surface-400">
                  Selected {selectedElement.type} element
                </div>
                <div className="text-sm font-bold text-surface-900 dark:text-white mt-0.5">
                  {selectedElement.name}
                </div>
              </div>

              {/* TEXT ELEMENT MAPPING CONTROLS */}
              {selectedElement.type === "text" && activePage && (
                <div className="flex flex-col gap-4">
                  {/* Binding Mode Tabs */}
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-surface-500 dark:text-surface-400 mb-1.5">
                      Binding Mode
                    </label>
                    <div className="grid grid-cols-3 gap-1.5 text-xs">
                      {(
                        [
                          { id: "static", label: "Static" },
                          { id: "single-column", label: "Single Column" },
                          { id: "multi-column-template", label: "Composite" },
                        ] as const
                      ).map((mode) => (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => {
                            if (mode.id === "static") {
                              updateElementRule(selectedElement.id, () => null);
                            } else if (mode.id === "single-column") {
                              updateElementRule(selectedElement.id, (prev) => ({
                                id: prev?.id || `bind-${selectedElement.id}`,
                                pageId: activePage.id,
                                elementId: selectedElement.id,
                                bindingType: "single-column",
                                columnId: prev?.columnId || dataset.columns[0]?.id,
                                textFormatting: prev?.textFormatting || {
                                  emptyValuePolicy: "blank",
                                },
                                userConfirmed: true,
                              }));
                            } else {
                              updateElementRule(selectedElement.id, (prev) => ({
                                id: prev?.id || `bind-${selectedElement.id}`,
                                pageId: activePage.id,
                                elementId: selectedElement.id,
                                bindingType: "multi-column-template",
                                compositeSegments:
                                  prev?.compositeSegments && prev.compositeSegments.length > 0
                                    ? prev.compositeSegments
                                    : dataset.columns[0]
                                      ? [
                                          {
                                            id: `seg-${Date.now()}`,
                                            kind: "column",
                                            columnId: dataset.columns[0].id,
                                          },
                                        ]
                                      : [],
                                textFormatting: prev?.textFormatting || {
                                  emptyValuePolicy: "blank",
                                  omitEmptyLines: false,
                                },
                                userConfirmed: true,
                              }));
                            }
                          }}
                          className={`py-1.5 px-2 rounded-lg border font-semibold transition-colors ${
                            activeMode === mode.id
                              ? "bg-brand-600 border-brand-600 text-white"
                              : "border-surface-200 dark:border-surface-700 hover:bg-surface-50 dark:hover:bg-surface-800"
                          }`}
                        >
                          {mode.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Single-Column Controls */}
                  {activeMode === "single-column" && selectedRule && (
                    <div className="flex flex-col gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-surface-500 dark:text-surface-400 mb-1">
                          Spreadsheet Column
                        </label>
                        {dataset.columns.length > 8 && (
                          <div className="relative mb-1.5">
                            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-surface-400" />
                            <input
                              type="text"
                              value={columnSearch}
                              onChange={(e) => setColumnSearch(e.target.value)}
                              placeholder="Filter columns..."
                              className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800 text-xs"
                            />
                          </div>
                        )}
                        <select
                          value={selectedRule.columnId || ""}
                          onChange={(e) =>
                            updateElementRule(selectedElement.id, (prev) => ({
                              ...(prev || {
                                id: `bind-${selectedElement.id}`,
                                pageId: activePage.id,
                                elementId: selectedElement.id,
                                bindingType: "single-column",
                              }),
                              columnId: e.target.value,
                              userConfirmed: true,
                            }))
                          }
                          className="w-full px-3 py-2 rounded-lg border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-800 text-xs font-medium"
                          data-testid="single-column-select"
                        >
                          <option value="">— Select Column —</option>
                          {filteredColumns.map((col) => (
                            <option key={col.id} value={col.id}>
                              {col.displayLabel}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Empty Value Policy */}
                      <div>
                        <label className="block text-[11px] font-semibold text-surface-500 dark:text-surface-400 mb-1">
                          When Cell Is Empty
                        </label>
                        <select
                          value={selectedRule.textFormatting?.emptyValuePolicy || "blank"}
                          onChange={(e) =>
                            updateElementRule(selectedElement.id, (prev) => ({
                              ...prev!,
                              textFormatting: {
                                ...prev?.textFormatting,
                                emptyValuePolicy: e.target.value as EmptyValuePolicy,
                              },
                              userConfirmed: true,
                            }))
                          }
                          className="w-full px-3 py-2 rounded-lg border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-800 text-xs"
                        >
                          <option value="blank">Leave blank (default)</option>
                          <option value="keep-placeholder">Keep original master text</option>
                          <option value="fallback">Use custom fallback text</option>
                        </select>
                      </div>

                      {selectedRule.textFormatting?.emptyValuePolicy === "fallback" && (
                        <input
                          type="text"
                          value={selectedRule.textFormatting?.fallbackText || ""}
                          onChange={(e) =>
                            updateElementRule(selectedElement.id, (prev) => ({
                              ...prev!,
                              textFormatting: {
                                ...prev?.textFormatting,
                                fallbackText: e.target.value,
                              },
                              userConfirmed: true,
                            }))
                          }
                          placeholder="Fallback text..."
                          className="w-full px-3 py-1.5 rounded-lg border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-800 text-xs"
                        />
                      )}

                      {currentRecord && (
                        <div className="p-2.5 rounded-lg bg-surface-50 dark:bg-surface-800/60 border border-surface-200 dark:border-surface-700 text-xs">
                          <div className="text-[10px] font-semibold uppercase text-surface-400 mb-1">
                            Resolved Preview (Row {currentRecord.sourceRowIndex})
                          </div>
                          <div className="font-medium text-surface-900 dark:text-white whitespace-pre-wrap break-words">
                            {resolveSingleColumnText(
                              currentRecord,
                              selectedRule,
                              selectedElement.text
                            ) || <span className="italic text-surface-400">(blank)</span>}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Composite Multi-Column Controls */}
                  {activeMode === "multi-column-template" && selectedRule && (
                    <div className="flex flex-col gap-3">
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const nextSeg: CompositeTextSegment = {
                              id: `seg-txt-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                              kind: "text",
                              text: "Label: ",
                            };
                            updateElementRule(selectedElement.id, (prev) => ({
                              ...prev!,
                              compositeSegments: [...(prev?.compositeSegments || []), nextSeg],
                              userConfirmed: true,
                            }));
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-surface-200 dark:border-surface-700 text-[11px] font-semibold hover:bg-surface-50 dark:hover:bg-surface-800"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Fixed Text</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (!dataset.columns[0]) return;
                            const nextSeg: CompositeTextSegment = {
                              id: `seg-col-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                              kind: "column",
                              columnId: dataset.columns[0].id,
                            };
                            updateElementRule(selectedElement.id, (prev) => ({
                              ...prev!,
                              compositeSegments: [...(prev?.compositeSegments || []), nextSeg],
                              userConfirmed: true,
                            }));
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-brand-200 dark:border-brand-800 bg-brand-50/60 dark:bg-brand-950/30 text-brand-700 dark:text-brand-300 text-[11px] font-semibold"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Field Token</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const nextSeg: CompositeTextSegment = {
                              id: `seg-nl-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                              kind: "text",
                              text: "\n",
                            };
                            updateElementRule(selectedElement.id, (prev) => ({
                              ...prev!,
                              compositeSegments: [...(prev?.compositeSegments || []), nextSeg],
                              userConfirmed: true,
                            }));
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-surface-200 dark:border-surface-700 text-[11px] font-semibold hover:bg-surface-50 dark:hover:bg-surface-800"
                        >
                          <CornerDownLeft className="w-3 h-3" />
                          <span>Line Break</span>
                        </button>
                      </div>

                      <div className="flex flex-col gap-1.5 max-h-[220px] overflow-y-auto pr-1">
                        {(selectedRule.compositeSegments || []).map((seg, idx, arr) => (
                          <div
                            key={seg.id}
                            className="flex items-center gap-1.5 p-1.5 rounded-lg border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800/50"
                          >
                            {seg.kind === "text" ? (
                              seg.text === "\n" ? (
                                <span className="flex-1 text-[11px] font-mono text-surface-500 px-2">
                                  ↵ Line Break
                                </span>
                              ) : (
                                <input
                                  type="text"
                                  value={seg.text}
                                  onChange={(e) => {
                                    const nextSegs = arr.map((s) =>
                                      s.id === seg.id && s.kind === "text"
                                        ? { ...s, text: e.target.value }
                                        : s
                                    );
                                    updateElementRule(selectedElement.id, (prev) => ({
                                      ...prev!,
                                      compositeSegments: nextSegs,
                                      userConfirmed: true,
                                    }));
                                  }}
                                  className="flex-1 px-2 py-1 rounded border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs"
                                />
                              )
                            ) : (
                              <select
                                value={seg.columnId}
                                onChange={(e) => {
                                  const nextSegs = arr.map((s) =>
                                    s.id === seg.id && s.kind === "column"
                                      ? { ...s, columnId: e.target.value }
                                      : s
                                  );
                                  updateElementRule(selectedElement.id, (prev) => ({
                                    ...prev!,
                                    compositeSegments: nextSegs,
                                    userConfirmed: true,
                                  }));
                                }}
                                className="flex-1 px-2 py-1 rounded border border-brand-300 dark:border-brand-700 bg-white dark:bg-surface-900 text-xs font-semibold text-brand-700 dark:text-brand-300"
                              >
                                {dataset.columns.map((col) => (
                                  <option key={col.id} value={col.id}>
                                    {col.displayLabel}
                                  </option>
                                ))}
                              </select>
                            )}

                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => {
                                const copy = [...arr];
                                [copy[idx - 1], copy[idx]] = [copy[idx], copy[idx - 1]];
                                updateElementRule(selectedElement.id, (prev) => ({
                                  ...prev!,
                                  compositeSegments: copy,
                                  userConfirmed: true,
                                }));
                              }}
                              className="p-1 text-surface-500 disabled:opacity-30"
                              title="Move up"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === arr.length - 1}
                              onClick={() => {
                                const copy = [...arr];
                                [copy[idx], copy[idx + 1]] = [copy[idx + 1], copy[idx]];
                                updateElementRule(selectedElement.id, (prev) => ({
                                  ...prev!,
                                  compositeSegments: copy,
                                  userConfirmed: true,
                                }));
                              }}
                              className="p-1 text-surface-500 disabled:opacity-30"
                              title="Move down"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const copy = arr.filter((s) => s.id !== seg.id);
                                updateElementRule(selectedElement.id, (prev) => ({
                                  ...prev!,
                                  compositeSegments: copy,
                                  userConfirmed: true,
                                }));
                              }}
                              className="p-1 text-red-500 hover:text-red-700"
                              title="Remove segment"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>

                      <label className="flex items-center gap-2 text-xs text-surface-700 dark:text-surface-300">
                        <input
                          type="checkbox"
                          checked={Boolean(selectedRule.textFormatting?.omitEmptyLines)}
                          onChange={(e) =>
                            updateElementRule(selectedElement.id, (prev) => ({
                              ...prev!,
                              textFormatting: {
                                ...prev?.textFormatting,
                                omitEmptyLines: e.target.checked,
                              },
                              userConfirmed: true,
                            }))
                          }
                        />
                        <span>Omit lines when all fields on that line are empty</span>
                      </label>

                      {currentRecord && (
                        <div className="p-2.5 rounded-lg bg-surface-50 dark:bg-surface-800/60 border border-surface-200 dark:border-surface-700 text-xs">
                          <div className="text-[10px] font-semibold uppercase text-surface-400 mb-1">
                            Composite Preview (Row {currentRecord.sourceRowIndex})
                          </div>
                          <div className="font-medium text-surface-900 dark:text-white whitespace-pre-wrap break-words">
                            {resolveCompositeText(
                              currentRecord,
                              selectedRule,
                              selectedElement.text
                            ) || <span className="italic text-surface-400">(blank)</span>}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* IMAGE OR RECTANGULAR SHAPE PHOTO TARGET CONTROLS */}
              {(selectedElement.type === "image" ||
                (selectedElement.type === "shape" &&
                  selectedElement.shapeType === "rect")) &&
                activePage && (
                  <div className="flex flex-col gap-3">
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => updateElementRule(selectedElement.id, () => null)}
                        className={`py-2 px-3 rounded-lg border font-semibold ${
                          activeMode === "static"
                            ? "bg-brand-600 border-brand-600 text-white"
                            : "border-surface-200 dark:border-surface-700"
                        }`}
                      >
                        Static Element
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const targetType: FieldBindingType =
                            selectedElement.type === "image"
                              ? "dynamic-photo"
                              : "shape-photo-placeholder";
                          updateElementRule(selectedElement.id, (prev) => ({
                            id: prev?.id || `bind-${selectedElement.id}`,
                            pageId: activePage.id,
                            elementId: selectedElement.id,
                            bindingType: targetType,
                            photoConfig: prev?.photoConfig || {
                              fit: "cover",
                              borderRadius:
                                selectedElement.type === "shape"
                                  ? selectedElement.cornerRadius
                                  : selectedElement.borderRadius,
                            },
                            userConfirmed: true,
                          }));
                        }}
                        className={`py-2 px-3 rounded-lg border font-semibold ${
                          activeMode === "dynamic-photo" ||
                          activeMode === "shape-photo-placeholder"
                            ? "bg-emerald-600 border-emerald-600 text-white"
                            : "border-surface-200 dark:border-surface-700"
                        }`}
                        data-testid="mark-photo-target-btn"
                      >
                        Photograph Target
                      </button>
                    </div>

                    {(activeMode === "dynamic-photo" ||
                      activeMode === "shape-photo-placeholder") &&
                      selectedRule && (
                        <div className="flex flex-col gap-3 p-3 rounded-lg bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/60 text-xs">
                          <div>
                            <label className="block text-[11px] font-semibold text-surface-600 dark:text-surface-300 mb-1">
                              Image Fit Mode
                            </label>
                            <select
                              value={selectedRule.photoConfig?.fit || "cover"}
                              onChange={(e) =>
                                updateElementRule(selectedElement.id, (prev) => ({
                                  ...prev!,
                                  photoConfig: {
                                    ...prev?.photoConfig,
                                    fit: e.target.value as "cover" | "contain" | "fill",
                                  },
                                  userConfirmed: true,
                                }))
                              }
                              className="w-full px-2.5 py-1.5 rounded border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900"
                            >
                              <option value="cover">Cover (Fill frame & crop)</option>
                              <option value="contain">Contain (Fit inside frame)</option>
                              <option value="fill">Stretch to fill</option>
                            </select>
                          </div>

                          {selectedElement.type === "shape" && (
                            <div>
                              <label className="block text-[11px] font-semibold text-surface-600 dark:text-surface-300 mb-1">
                                Optional Placeholder Hint Label to Hide
                              </label>
                              <select
                                value={selectedRule.photoConfig?.hideHintElementId || ""}
                                onChange={(e) =>
                                  updateElementRule(selectedElement.id, (prev) => ({
                                    ...prev!,
                                    photoConfig: {
                                      fit: prev?.photoConfig?.fit || "cover",
                                      borderRadius: prev?.photoConfig?.borderRadius,
                                      hideHintElementId: e.target.value || undefined,
                                    },
                                    userConfirmed: true,
                                  }))
                                }
                                className="w-full px-2.5 py-1.5 rounded border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900"
                              >
                                <option value="">None</option>
                                {activePage.elements
                                  .filter((e) => e.type === "text" && e.id !== selectedElement.id)
                                  .map((t) => (
                                    <option key={t.id} value={t.id}>
                                      {t.name} ({t.type === "text" ? t.text : ""})
                                    </option>
                                  ))}
                              </select>
                            </div>
                          )}

                          <p className="text-[11px] text-emerald-800 dark:text-emerald-300">
                            Photographs will be uploaded and matched to this target in Step 4.
                          </p>
                        </div>
                      )}
                  </div>
                )}
            </>
          )}
        </section>
      </div>

      {/* Footer Navigation */}
      <div className="bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToUpload}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-surface-200 dark:border-surface-700 text-xs font-semibold text-surface-700 dark:text-surface-200 hover:bg-surface-50 dark:hover:bg-surface-800 self-start sm:self-auto"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Upload Data</span>
        </button>

        <button
          type="button"
          disabled={summary.invalidCount > 0}
          onClick={onConfirmMapping}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-xs font-semibold shadow-xs transition-colors"
          data-testid="confirm-mapping-btn"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>Confirm Mapping & Continue</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </main>
  );
};

export default FieldMappingPanel;
