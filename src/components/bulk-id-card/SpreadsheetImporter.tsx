"use client";

import React, { useState, useRef, useCallback, useEffect } from "react";
import {
  Upload,
  FileSpreadsheet,
  AlertTriangle,
  Info,
  CheckCircle2,
  RefreshCw,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  ArrowRight,
  ArrowLeft,
  Table as TableIcon,
} from "lucide-react";
import type { BulkDataset } from "@/types/bulk-id-card";
import {
  loadSpreadsheetFile,
  parseLoadedWorksheet,
  type CsvDelimiterOption,
  type LoadedSpreadsheetWorkbook,
} from "@/lib/bulk-id-card/spreadsheet-parser";

const PREVIEW_PAGE_SIZE = 25;

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export interface SpreadsheetImporterProps {
  /** Previously confirmed dataset (if user returns to Step 2) */
  confirmedDataset: BulkDataset | null;
  /** Whether replacing/removing the confirmed dataset would discard dependent bindings/overrides */
  hasDependentDataRisk: boolean;
  /** Called when user confirms the parsed dataset */
  onConfirmDataset: (dataset: BulkDataset) => void;
  /** Called when user removes the dataset */
  onClearDataset: () => void;
  /** Navigate back to Step 1 */
  onBackToMaster: () => void;
}

export const SpreadsheetImporter: React.FC<SpreadsheetImporterProps> = ({
  confirmedDataset,
  hasDependentDataRisk,
  onConfirmDataset,
  onClearDataset,
  onBackToMaster,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const requestSeqRef = useRef<number>(0);

  const [loadedWorkbook, setLoadedWorkbook] =
    useState<LoadedSpreadsheetWorkbook | null>(null);
  const [previewDataset, setPreviewDataset] = useState<BulkDataset | null>(
    confirmedDataset
  );
  const [selectedWorksheet, setSelectedWorksheet] = useState<string>(
    confirmedDataset?.selectedWorksheet || ""
  );
  const [headerRowInput, setHeaderRowInput] = useState<number>(
    confirmedDataset?.headerRowIndex || 1
  );
  const [csvDelimiter, setCsvDelimiter] = useState<CsvDelimiterOption>("auto");

  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [previewPage, setPreviewPage] = useState<number>(0);
  const [pendingAction, setPendingAction] = useState<"replace" | "remove" | null>(
    null
  );

  // Clean up workbook references on unmount
  useEffect(() => {
    return () => {
      requestSeqRef.current += 1;
      setLoadedWorkbook(null);
    };
  }, []);

  const processFile = useCallback(async (file: File) => {
    const reqId = ++requestSeqRef.current;
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const loaded = await loadSpreadsheetFile(file);
      if (reqId !== requestSeqRef.current) return;

      const parsed = await parseLoadedWorksheet(loaded, {
        worksheetName: loaded.defaultWorksheet,
        csvDelimiter: "auto",
      });
      if (reqId !== requestSeqRef.current) return;

      setLoadedWorkbook(loaded);
      setSelectedWorksheet(parsed.selectedWorksheet);
      setHeaderRowInput(parsed.headerRowIndex);
      setCsvDelimiter("auto");
      setPreviewDataset(parsed);
      setPreviewPage(0);
    } catch (err) {
      if (reqId !== requestSeqRef.current) return;
      const msg =
        err instanceof Error ? err.message : "Failed to parse spreadsheet file.";
      setErrorMessage(msg);
    } finally {
      if (reqId === requestSeqRef.current) {
        setIsLoading(false);
      }
    }
  }, []);

  const reparseCurrentWorkbook = useCallback(
    async (
      nextWorksheet: string,
      nextHeaderRow: number | undefined,
      nextDelimiter: CsvDelimiterOption
    ) => {
      if (!loadedWorkbook) return;
      const reqId = ++requestSeqRef.current;
      setIsLoading(true);
      setErrorMessage(null);

      try {
        const parsed = await parseLoadedWorksheet(loadedWorkbook, {
          worksheetName: nextWorksheet,
          headerRowIndex: nextHeaderRow,
          csvDelimiter: nextDelimiter,
        });
        if (reqId !== requestSeqRef.current) return;

        setPreviewDataset(parsed);
        setSelectedWorksheet(parsed.selectedWorksheet);
        setHeaderRowInput(parsed.headerRowIndex);
        setPreviewPage(0);
      } catch (err) {
        if (reqId !== requestSeqRef.current) return;
        const msg =
          err instanceof Error ? err.message : "Failed to re-parse worksheet.";
        setErrorMessage(msg);
      } finally {
        if (reqId === requestSeqRef.current) {
          setIsLoading(false);
        }
      }
    },
    [loadedWorkbook]
  );

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || isLoading) return;
    void processFile(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (isLoading) return;
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processFile(file);
    }
  };

  const handleRequestReplace = () => {
    if (confirmedDataset && hasDependentDataRisk) {
      setPendingAction("replace");
      return;
    }
    fileInputRef.current?.click();
  };

  const handleRequestRemove = () => {
    if (confirmedDataset && hasDependentDataRisk) {
      setPendingAction("remove");
      return;
    }
    setLoadedWorkbook(null);
    setPreviewDataset(null);
    setErrorMessage(null);
    onClearDataset();
  };

  const handleConfirmPendingAction = () => {
    const action = pendingAction;
    setPendingAction(null);
    if (action === "remove") {
      setLoadedWorkbook(null);
      setPreviewDataset(null);
      setErrorMessage(null);
      onClearDataset();
    } else if (action === "replace") {
      fileInputRef.current?.click();
    }
  };

  const activeDataset = previewDataset;
  const totalRecords = activeDataset?.records.length ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalRecords / PREVIEW_PAGE_SIZE));
  const safePage = Math.min(previewPage, totalPages - 1);
  const pageRecords = activeDataset
    ? activeDataset.records.slice(
        safePage * PREVIEW_PAGE_SIZE,
        (safePage + 1) * PREVIEW_PAGE_SIZE
      )
    : [];

  const isConfirmedMatch = Boolean(
    confirmedDataset && activeDataset && confirmedDataset.id === activeDataset.id
  );

  return (
    <main className="max-w-7xl mx-auto w-full p-4 sm:p-6 lg:p-8 flex flex-col gap-6">
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        onChange={handleFileInputChange}
        className="hidden"
        data-testid="spreadsheet-file-input"
      />

      {/* Top Navigation & Instructions */}
      <div className="bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl p-5 shadow-xs flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-surface-900 dark:text-white flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-brand-600 dark:text-brand-400" />
              <span>Step 2 — Upload Excel or CSV Records</span>
            </h2>
            <p className="text-xs text-surface-500 dark:text-surface-400 mt-1">
              Import your spreadsheet locally in browser memory. Zero data is uploaded to any server.
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToMaster}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-800 hover:bg-surface-50 dark:hover:bg-surface-700 text-xs font-semibold text-surface-700 dark:text-surface-200 self-start sm:self-auto"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Master Design</span>
          </button>
        </div>

        {/* Short User Instructions */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs text-surface-600 dark:text-surface-300 bg-surface-50 dark:bg-surface-800/50 border border-surface-200 dark:border-surface-800 rounded-lg p-3.5">
          <div>• Upload an Excel (.xlsx, .xls) or CSV file with one person per row.</div>
          <div>• Column names and order can be completely custom — no fixed template required.</div>
          <div>• Select the right worksheet and confirm the header row if there are title rows above.</div>
          <div>• A photograph filename column is optional; photos are uploaded separately later.</div>
          <div>• Leading zeros, Unicode names, and multiline values are preserved.</div>
          <div>• Review the imported records below before confirming.</div>
        </div>
      </div>

      {/* Upload Dropzone (when no dataset is loaded) */}
      {!activeDataset && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-xl p-8 sm:p-12 text-center transition-all flex flex-col items-center justify-center gap-4 bg-white dark:bg-surface-900 ${
            isDragging
              ? "border-brand-500 bg-brand-50/40 dark:bg-brand-950/20"
              : "border-surface-300 dark:border-surface-700 hover:border-brand-400"
          }`}
          data-testid="spreadsheet-dropzone"
        >
          <div className="w-12 h-12 rounded-full bg-brand-50 dark:bg-brand-950/50 text-brand-600 dark:text-brand-400 flex items-center justify-center">
            {isLoading ? (
              <Loader2 className="w-6 h-6 animate-spin" />
            ) : (
              <Upload className="w-6 h-6" />
            )}
          </div>
          <div>
            <p className="text-sm font-bold text-surface-900 dark:text-white">
              {isLoading
                ? "Reading spreadsheet in browser..."
                : "Drag and drop your Excel or CSV file here"}
            </p>
            <p className="text-xs text-surface-500 dark:text-surface-400 mt-1">
              Supports .xlsx, .xls, and .csv up to 20 MB (max 5,000 records per batch)
            </p>
          </div>
          <button
            type="button"
            disabled={isLoading}
            onClick={() => fileInputRef.current?.click()}
            className="px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-xs font-semibold shadow-xs transition-colors"
            data-testid="browse-spreadsheet-btn"
          >
            Browse Spreadsheet File
          </button>
        </div>
      )}

      {/* Error Alert */}
      {errorMessage && (
        <div
          className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl p-4 flex items-start gap-3 text-xs text-red-800 dark:text-red-200"
          role="alert"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
          <div>
            <p className="font-bold">Spreadsheet Import Error</p>
            <p className="mt-0.5">{errorMessage}</p>
          </div>
        </div>
      )}

      {/* Loaded File Controls, Summary & Preview */}
      {activeDataset && (
        <>
          {/* File Bar & Import Configuration */}
          <div className="bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl p-5 shadow-xs flex flex-col gap-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-surface-200 dark:border-surface-800">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-brand-50 dark:bg-brand-950/50 text-brand-600 dark:text-brand-400 flex items-center justify-center shrink-0">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-bold text-surface-900 dark:text-white truncate">
                      {activeDataset.fileName}
                    </span>
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-surface-100 dark:bg-surface-800 text-surface-600 dark:text-surface-300 uppercase">
                      {activeDataset.fileFormat}
                    </span>
                    {isConfirmedMatch && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="w-3 h-3" />
                        Confirmed
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-surface-500 dark:text-surface-400 mt-0.5">
                    {formatFileSize(activeDataset.fileSizeBytes)} • Worksheet:{" "}
                    {activeDataset.selectedWorksheet}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={handleRequestReplace}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-800 hover:bg-surface-50 dark:hover:bg-surface-700 text-xs font-semibold text-surface-700 dark:text-surface-200"
                  data-testid="replace-spreadsheet-btn"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Replace File</span>
                </button>
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={handleRequestRemove}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50/50 dark:bg-red-950/30 hover:bg-red-100 dark:hover:bg-red-950/50 text-xs font-semibold text-red-700 dark:text-red-300"
                  data-testid="remove-spreadsheet-btn"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              </div>
            </div>

            {/* Worksheet, Header Row & CSV Delimiter Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
              {/* Worksheet Selector */}
              <div>
                <label
                  htmlFor="worksheet-select"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-surface-500 dark:text-surface-400 mb-1"
                >
                  Worksheet
                </label>
                <select
                  id="worksheet-select"
                  disabled={!loadedWorkbook || loadedWorkbook.worksheetNames.length <= 1 || isLoading}
                  value={selectedWorksheet}
                  onChange={(e) => {
                    const nextWs = e.target.value;
                    void reparseCurrentWorkbook(nextWs, undefined, csvDelimiter);
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-800 text-xs font-medium text-surface-900 dark:text-white disabled:opacity-60"
                >
                  {(loadedWorkbook?.worksheetSummaries ||
                    activeDataset.worksheetSummaries ||
                    activeDataset.worksheetNames.map((n) => ({
                      name: n,
                      rowCount: activeDataset.records.length,
                      columnCount: activeDataset.columns.length,
                      isEmpty: false,
                    }))).map((ws) => (
                    <option key={ws.name} value={ws.name}>
                      {ws.name} ({ws.rowCount} rows, {ws.columnCount} cols)
                    </option>
                  ))}
                </select>
              </div>

              {/* Header Row Selector */}
              <div>
                <label
                  htmlFor="header-row-input"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-surface-500 dark:text-surface-400 mb-1"
                >
                  Header Row Number
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="header-row-input"
                    type="number"
                    min={1}
                    max={50}
                    disabled={!loadedWorkbook || isLoading}
                    value={headerRowInput}
                    onChange={(e) =>
                      setHeaderRowInput(Math.max(1, parseInt(e.target.value, 10) || 1))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-800 text-xs font-medium text-surface-900 dark:text-white disabled:opacity-60"
                  />
                  <button
                    type="button"
                    disabled={!loadedWorkbook || isLoading}
                    onClick={() =>
                      void reparseCurrentWorkbook(
                        selectedWorksheet,
                        headerRowInput,
                        csvDelimiter
                      )
                    }
                    className="px-3 py-2 rounded-lg bg-surface-100 dark:bg-surface-800 hover:bg-surface-200 dark:hover:bg-surface-700 border border-surface-200 dark:border-surface-700 text-xs font-semibold text-surface-700 dark:text-surface-200 disabled:opacity-50 shrink-0"
                  >
                    Apply
                  </button>
                </div>
              </div>

              {/* CSV Delimiter Selector */}
              {activeDataset.fileFormat === "csv" && (
                <div>
                  <label
                    htmlFor="csv-delimiter-select"
                    className="block text-[11px] font-semibold uppercase tracking-wider text-surface-500 dark:text-surface-400 mb-1"
                  >
                    CSV Delimiter
                  </label>
                  <select
                    id="csv-delimiter-select"
                    disabled={!loadedWorkbook || isLoading}
                    value={csvDelimiter}
                    onChange={(e) => {
                      const nextDelim = e.target.value as CsvDelimiterOption;
                      setCsvDelimiter(nextDelim);
                      void reparseCurrentWorkbook(
                        selectedWorksheet,
                        headerRowInput,
                        nextDelim
                      );
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-800 text-xs font-medium text-surface-900 dark:text-white disabled:opacity-60"
                  >
                    <option value="auto">
                      Auto-detected ({activeDataset.delimiter === "\t" ? "Tab" : activeDataset.delimiter || ","})
                    </option>
                    <option value=",">Comma (,)</option>
                    <option value=";">Semicolon (;)</option>
                    <option value="\t">Tab (\t)</option>
                    <option value="|">Pipe (|)</option>
                  </select>
                </div>
              )}
            </div>

            {!loadedWorkbook && confirmedDataset && (
              <p className="text-[11px] text-surface-500 dark:text-surface-400">
                Showing previously confirmed dataset. Click &ldquo;Replace File&rdquo; to re-import or switch worksheets.
              </p>
            )}

            {/* Import Summary Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2">
              <div className="p-3 rounded-lg bg-surface-50 dark:bg-surface-800/50 border border-surface-200 dark:border-surface-800">
                <div className="text-[11px] text-surface-500 dark:text-surface-400">Records</div>
                <div className="text-base font-bold text-surface-900 dark:text-white">
                  {activeDataset.records.length.toLocaleString()}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-surface-50 dark:bg-surface-800/50 border border-surface-200 dark:border-surface-800">
                <div className="text-[11px] text-surface-500 dark:text-surface-400">Columns</div>
                <div className="text-base font-bold text-surface-900 dark:text-white">
                  {activeDataset.columns.length}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-surface-50 dark:bg-surface-800/50 border border-surface-200 dark:border-surface-800">
                <div className="text-[11px] text-surface-500 dark:text-surface-400">Empty Rows Skipped</div>
                <div className="text-base font-bold text-surface-900 dark:text-white">
                  {activeDataset.skippedEmptyRows}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-surface-50 dark:bg-surface-800/50 border border-surface-200 dark:border-surface-800">
                <div className="text-[11px] text-surface-500 dark:text-surface-400">Warnings</div>
                <div className="text-base font-bold text-amber-600 dark:text-amber-400">
                  {activeDataset.warnings.length}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-surface-50 dark:bg-surface-800/50 border border-surface-200 dark:border-surface-800">
                <div className="text-[11px] text-surface-500 dark:text-surface-400">Worksheet</div>
                <div className="text-xs font-bold text-surface-900 dark:text-white truncate mt-1">
                  {activeDataset.selectedWorksheet}
                </div>
              </div>
            </div>
          </div>

          {/* Import Warnings */}
          {activeDataset.warnings.length > 0 && (
            <div className="bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 rounded-xl p-4 flex flex-col gap-2">
              <div className="text-xs font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>Import Notices ({activeDataset.warnings.length})</span>
              </div>
              <ul className="flex flex-col gap-1 text-xs text-amber-800 dark:text-amber-300">
                {activeDataset.warnings.map((w) => (
                  <li key={w.id} className="flex items-start gap-1.5">
                    {w.severity === "info" ? (
                      <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    )}
                    <span>{w.message}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Paginated Data Preview Table */}
          <div className="bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl shadow-xs overflow-hidden flex flex-col">
            <div className="px-5 py-3.5 border-b border-surface-200 dark:border-surface-800 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-surface-900 dark:text-white">
                <TableIcon className="w-4 h-4 text-brand-500" />
                <span>Data Preview</span>
              </div>
              {totalRecords > 0 && (
                <div className="flex items-center gap-2 text-xs text-surface-600 dark:text-surface-300">
                  <span>
                    Showing {safePage * PREVIEW_PAGE_SIZE + 1}–
                    {Math.min((safePage + 1) * PREVIEW_PAGE_SIZE, totalRecords)} of{" "}
                    {totalRecords.toLocaleString()}
                  </span>
                  <button
                    type="button"
                    disabled={safePage === 0}
                    onClick={() => setPreviewPage((p) => Math.max(0, p - 1))}
                    className="p-1 rounded border border-surface-200 dark:border-surface-700 disabled:opacity-40 hover:bg-surface-50 dark:hover:bg-surface-800"
                    aria-label="Previous preview page"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={safePage >= totalPages - 1}
                    onClick={() => setPreviewPage((p) => Math.min(totalPages - 1, p + 1))}
                    className="p-1 rounded border border-surface-200 dark:border-surface-700 disabled:opacity-40 hover:bg-surface-50 dark:hover:bg-surface-800"
                    aria-label="Next preview page"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            {totalRecords === 0 ? (
              <div className="p-8 text-center text-xs text-surface-500 dark:text-surface-400">
                No data rows found below header row {activeDataset.headerRowIndex}. Try adjusting the header row number or selecting another worksheet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-surface-50 dark:bg-surface-800/70 border-b border-surface-200 dark:border-surface-800">
                      <th className="px-3 py-2.5 font-semibold text-surface-500 dark:text-surface-400 whitespace-nowrap w-14">
                        Row
                      </th>
                      {activeDataset.columns.map((col) => (
                        <th
                          key={col.id}
                          className="px-3 py-2.5 font-bold text-surface-800 dark:text-surface-100 whitespace-nowrap"
                        >
                          {col.displayLabel}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-100 dark:divide-surface-800">
                    {pageRecords.map((rec) => (
                      <tr
                        key={rec.id}
                        className="hover:bg-surface-50/80 dark:hover:bg-surface-800/40"
                      >
                        <td className="px-3 py-2 font-mono text-[11px] text-surface-400">
                          {rec.sourceRowIndex}
                        </td>
                        {activeDataset.columns.map((col) => {
                          const val = rec.cells[col.id] ?? "";
                          return (
                            <td
                              key={col.id}
                              className="px-3 py-2 text-surface-800 dark:text-surface-200 whitespace-pre-wrap max-w-[260px] break-words"
                            >
                              {val !== "" ? (
                                val
                              ) : (
                                <span className="text-surface-400 italic">—</span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Confirm Dataset Footer */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl p-4 shadow-xs">
            <p className="text-xs text-surface-600 dark:text-surface-300">
              {totalRecords > 0
                ? `Ready to confirm ${totalRecords.toLocaleString()} record(s) across ${activeDataset.columns.length} column(s).`
                : "Import at least 1 valid record to continue."}
            </p>
            <button
              type="button"
              disabled={totalRecords === 0 || isLoading}
              onClick={() => onConfirmDataset(activeDataset)}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-xs font-semibold shadow-xs transition-colors"
              data-testid="confirm-dataset-btn"
            >
              <span>{isConfirmedMatch ? "Dataset Confirmed" : "Confirm Dataset"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </>
      )}

      {/* Dependent Data Warning Modal */}
      {pendingAction && (
        <div
          className="fixed inset-0 z-50 bg-surface-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl max-w-md w-full p-5 shadow-xl flex flex-col gap-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-bold text-surface-900 dark:text-white">
                  {pendingAction === "replace" ? "Replace Confirmed Dataset?" : "Remove Dataset?"}
                </h3>
                <p className="text-xs text-surface-600 dark:text-surface-300 mt-1 leading-relaxed">
                  Your master design will be preserved, but any dependent field mappings, photo
                  assignments, and record overrides will be cleared.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className="px-3.5 py-1.5 rounded-lg border border-surface-200 dark:border-surface-700 text-xs font-semibold text-surface-700 dark:text-surface-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmPendingAction}
                className="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold"
              >
                {pendingAction === "replace" ? "Replace File" : "Remove Dataset"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};

export default SpreadsheetImporter;
