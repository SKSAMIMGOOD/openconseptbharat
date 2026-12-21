/**
 * Bulk ID Card Maker — Browser-Side Spreadsheet Import Engine
 *
 * Supports `.xlsx`, `.xls`, and `.csv` locally in browser memory.
 * - Lazy-loads SheetJS CE (`xlsx`) only when parsing Excel workbooks.
 * - Uses an RFC-4180 state-machine parser for CSV so leading zeros and strings
 *   are preserved verbatim without numeric coercion.
 * - Never executes formulas, macros, or external workbook links.
 * - Never logs or transmits imported cell contents.
 */

import type { WorkBook, WorkSheet, CellObject } from "xlsx";
import type {
  BulkColumn,
  BulkDataset,
  BulkImportLimits,
  BulkImportWarning,
  BulkRecord,
  WorksheetSummary,
} from "../../types/bulk-id-card";

export const DEFAULT_BULK_IMPORT_LIMITS: BulkImportLimits = {
  maxFileSizeBytes: 20 * 1024 * 1024, // 20 MB
  maxWorksheetRows: 10000,
  maxRecords: 5000,
  maxColumns: 100,
  maxTotalCells: 200000,
  maxCellLength: 2000,
};

export type SupportedSpreadsheetFormat = "xlsx" | "xls" | "csv";
export type CsvDelimiterOption = "auto" | "," | ";" | "\t" | "|";

export interface LoadedSpreadsheetWorkbook {
  fileName: string;
  fileSizeBytes: number;
  fileFormat: SupportedSpreadsheetFormat;
  worksheetNames: string[];
  worksheetSummaries: WorksheetSummary[];
  defaultWorksheet: string;
  /** Raw workbook reference for Excel files (released when user replaces/removes file) */
  xlsxWorkbook?: WorkBook;
  /** Decoded UTF-8 text for CSV files */
  csvText?: string;
  detectedDelimiter?: string;
  encodingWarning?: string;
}

export interface ParseWorksheetOptions {
  worksheetName?: string;
  /** 1-based row number to treat as column headers; omit for auto-suggestion */
  headerRowIndex?: number;
  /** CSV delimiter override ("auto" | "," | ";" | "\t" | "|") */
  csvDelimiter?: CsvDelimiterOption;
  limits?: Partial<BulkImportLimits>;
}

/**
 * Lazy-loads SheetJS CE only when Excel parsing is needed.
 */
async function loadXlsxModule() {
  return await import("xlsx");
}

/**
 * Converts a 0-based column index to Excel column letters (0 -> A, 25 -> Z, 26 -> AA).
 */
export function columnIndexToLetter(index: number): string {
  let result = "";
  let n = index;
  while (n >= 0) {
    result = String.fromCharCode((n % 26) + 65) + result;
    n = Math.floor(n / 26) - 1;
  }
  return result;
}

/**
 * Validates file extension and size before reading bytes.
 */
export function validateSpreadsheetFileMeta(
  file: { name: string; size: number },
  limits: BulkImportLimits = DEFAULT_BULK_IMPORT_LIMITS
): { valid: boolean; format?: SupportedSpreadsheetFormat; error?: string } {
  const lower = (file.name || "").trim().toLowerCase();
  if (!lower) {
    return { valid: false, error: "File has an empty name." };
  }

  if (lower.endsWith(".xlsm") || lower.endsWith(".xlsb")) {
    return {
      valid: false,
      error: "Macro-enabled workbooks (.xlsm / .xlsb) are not supported for security reasons. Please save as .xlsx or .csv.",
    };
  }

  let format: SupportedSpreadsheetFormat | undefined;
  if (lower.endsWith(".xlsx")) format = "xlsx";
  else if (lower.endsWith(".xls")) format = "xls";
  else if (lower.endsWith(".csv")) format = "csv";

  if (!format) {
    return {
      valid: false,
      error: "Unsupported file format. Please upload a .xlsx, .xls, or .csv file.",
    };
  }

  if (file.size <= 0) {
    return { valid: false, error: "The selected file is empty (0 bytes)." };
  }

  if (file.size > limits.maxFileSizeBytes) {
    const maxMb = Math.round(limits.maxFileSizeBytes / (1024 * 1024));
    return {
      valid: false,
      error: `File exceeds the ${maxMb} MB browser processing limit.`,
    };
  }

  return { valid: true, format };
}

/**
 * Verifies magic bytes against expected spreadsheet format.
 */
export function verifySpreadsheetMagicBytes(
  bytes: Uint8Array,
  format: SupportedSpreadsheetFormat
): { valid: boolean; error?: string } {
  if (bytes.length < 2) {
    return { valid: false, error: "File is too small to be a valid spreadsheet." };
  }

  const isZip =
    bytes.length >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    (bytes[2] === 0x03 || bytes[2] === 0x05) &&
    (bytes[3] === 0x04 || bytes[3] === 0x06);

  const isCfb =
    bytes.length >= 8 &&
    bytes[0] === 0xd0 &&
    bytes[1] === 0xcf &&
    bytes[2] === 0x11 &&
    bytes[3] === 0xe0 &&
    bytes[4] === 0xa1 &&
    bytes[5] === 0xb1 &&
    bytes[6] === 0x1a &&
    bytes[7] === 0xe1;

  if (format === "xlsx" && !isZip) {
    return {
      valid: false,
      error: "Invalid .xlsx file signature. The file may be corrupted or renamed.",
    };
  }

  if (format === "xls" && !isCfb) {
    // Some legacy .xls files are actually HTML/XML/TSV, reject if clearly binary image/PDF
    const isPdf =
      bytes.length >= 4 &&
      bytes[0] === 0x25 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x44 &&
      bytes[3] === 0x46;
    if (isPdf || isZip) {
      return {
        valid: false,
        error: "File signature does not match a valid .xls workbook.",
      };
    }
  }

  if (format === "csv") {
    if (isZip || isCfb) {
      return {
        valid: false,
        error: "This file appears to be an Excel binary workbook, not a plain-text CSV.",
      };
    }
    // Check for null bytes indicating binary content
    const probeLen = Math.min(bytes.length, 2048);
    for (let i = 0; i < probeLen; i++) {
      if (bytes[i] === 0x00) {
        return {
          valid: false,
          error: "CSV file contains binary null bytes and cannot be decoded safely.",
        };
      }
    }
  }

  return { valid: true };
}

/**
 * Decodes CSV bytes as UTF-8, strips BOM, and detects replacement characters.
 */
export function decodeCsvBytes(bytes: Uint8Array): {
  text: string;
  encodingWarning?: string;
} {
  let slice = bytes;
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xef &&
    bytes[1] === 0xbb &&
    bytes[2] === 0xbf
  ) {
    slice = bytes.subarray(3);
  }

  const decoder = new TextDecoder("utf-8", { fatal: false });
  const text = decoder.decode(slice);
  const hasReplacement = text.includes("\uFFFD");

  return {
    text,
    encodingWarning: hasReplacement
      ? "Some characters could not be decoded as UTF-8. Re-saving the CSV as UTF-8 is recommended."
      : undefined,
  };
}

/**
 * Detects the most likely CSV delimiter across the first several non-empty lines.
 */
export function detectCsvDelimiter(text: string): "," | ";" | "\t" | "|" {
  const candidates: Array<"," | ";" | "\t" | "|"> = [",", ";", "\t", "|"];
  const lines = text
    .split(/\r\n|\n|\r/)
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 10);

  if (lines.length === 0) return ",";

  let bestDelimiter: "," | ";" | "\t" | "|" = ",";
  let bestScore = -1;

  for (const delim of candidates) {
    const counts = lines.map((line) => {
      let inQuotes = false;
      let count = 0;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
          if (inQuotes && line[i + 1] === '"') {
            i++;
          } else {
            inQuotes = !inQuotes;
          }
        } else if (!inQuotes && ch === delim) {
          count++;
        }
      }
      return count;
    });

    const nonZero = counts.filter((c) => c > 0);
    if (nonZero.length === 0) continue;

    const avg = nonZero.reduce((a, b) => a + b, 0) / lines.length;
    const minCount = Math.min(...counts);
    const maxCount = Math.max(...counts);
    const consistencyBonus = minCount === maxCount && minCount > 0 ? 5 : 0;
    const score = avg + consistencyBonus;

    if (score > bestScore) {
      bestScore = score;
      bestDelimiter = delim;
    }
  }

  return bestDelimiter;
}

/**
 * RFC-4180 compliant state-machine CSV parser.
 * Preserves all values as raw strings (including leading zeros) and supports
 * multiline quoted fields, escaped quotes (""), and CRLF/LF endings.
 */
export function parseCsvMatrix(text: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          currentCell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        currentCell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      currentRow.push(currentCell);
      currentCell = "";
    } else if (ch === "\r") {
      if (text[i + 1] === "\n") {
        i++;
      }
      currentRow.push(currentCell);
      rows.push(currentRow);
      currentRow = [];
      currentCell = "";
    } else if (ch === "\n") {
      currentRow.push(currentCell);
      rows.push(currentRow);
      currentRow = [];
      currentCell = "";
    } else {
      currentCell += ch;
    }
  }

  // Push final cell/row if non-empty or if row already has cells
  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell);
    rows.push(currentRow);
  }

  return rows;
}

/**
 * Loads an uploaded File or raw bytes into a LoadedSpreadsheetWorkbook.
 */
export async function loadSpreadsheetFile(
  file: File,
  limits: BulkImportLimits = DEFAULT_BULK_IMPORT_LIMITS
): Promise<LoadedSpreadsheetWorkbook> {
  const metaCheck = validateSpreadsheetFileMeta(file, limits);
  if (!metaCheck.valid || !metaCheck.format) {
    throw new Error(metaCheck.error || "Invalid spreadsheet file.");
  }

  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  return loadSpreadsheetBytes(bytes, file.name, file.size, metaCheck.format, limits);
}

/**
 * Loads spreadsheet bytes into a LoadedSpreadsheetWorkbook (testable without browser File).
 */
export async function loadSpreadsheetBytes(
  bytes: Uint8Array,
  fileName: string,
  fileSizeBytes: number,
  format: SupportedSpreadsheetFormat,
  limits: BulkImportLimits = DEFAULT_BULK_IMPORT_LIMITS
): Promise<LoadedSpreadsheetWorkbook> {
  const sigCheck = verifySpreadsheetMagicBytes(bytes, format);
  if (!sigCheck.valid) {
    throw new Error(sigCheck.error || "Invalid spreadsheet file signature.");
  }

  if (format === "csv") {
    const { text, encodingWarning } = decodeCsvBytes(bytes);
    const detectedDelimiter = detectCsvDelimiter(text);
    const matrix = parseCsvMatrix(text, detectedDelimiter);
    const maxCols = matrix.reduce((acc, r) => Math.max(acc, r.length), 0);
    const nonEmptyRows = matrix.filter((r) => r.some((c) => c.trim() !== "")).length;

    const summary: WorksheetSummary = {
      name: "CSV Data",
      rowCount: matrix.length,
      columnCount: maxCols,
      isEmpty: nonEmptyRows === 0,
    };

    return {
      fileName,
      fileSizeBytes,
      fileFormat: "csv",
      worksheetNames: ["CSV Data"],
      worksheetSummaries: [summary],
      defaultWorksheet: "CSV Data",
      csvText: text,
      detectedDelimiter,
      encodingWarning,
    };
  }

  const XLSX = await loadXlsxModule();
  const workbook = XLSX.read(bytes, {
    type: "array",
    cellFormula: true,
    cellNF: true,
    cellText: true,
    cellDates: false,
    WTF: false,
  });

  if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
    throw new Error("The workbook contains no worksheets.");
  }

  const worksheetSummaries: WorksheetSummary[] = workbook.SheetNames.map((name) => {
    const sheet = workbook.Sheets[name];
    if (!sheet || !sheet["!ref"]) {
      return { name, rowCount: 0, columnCount: 0, isEmpty: true };
    }
    const range = XLSX.utils.decode_range(sheet["!ref"]);
    const rowCount = Math.max(0, range.e.r - range.s.r + 1);
    const columnCount = Math.max(0, range.e.c - range.s.c + 1);
    return {
      name,
      rowCount,
      columnCount,
      isEmpty: rowCount === 0 || columnCount === 0,
    };
  });

  const firstNonEmpty =
    worksheetSummaries.find((s) => !s.isEmpty)?.name || workbook.SheetNames[0];

  return {
    fileName,
    fileSizeBytes,
    fileFormat: format,
    worksheetNames: [...workbook.SheetNames],
    worksheetSummaries,
    defaultWorksheet: firstNonEmpty,
    xlsxWorkbook: workbook,
  };
}

/**
 * Extracts a safe string value from a SheetJS cell without executing formulas
 * or losing formatted text (leading zeros, displayed dates).
 */
function extractExcelCellValue(
  cell: CellObject | undefined,
  rowNumber: number,
  maxCellLength: number
): {
  value: string;
  formulaMissingCache: boolean;
  precisionRisk: boolean;
  truncated: boolean;
} {
  if (!cell || cell.t === "z") {
    return { value: "", formulaMissingCache: false, precisionRisk: false, truncated: false };
  }

  let formulaMissingCache = false;
  let precisionRisk = false;
  let rawValue = "";

  if (cell.f && cell.v === undefined && cell.w === undefined) {
    formulaMissingCache = true;
    rawValue = "";
  } else if (typeof cell.w === "string") {
    // Prefer Excel's formatted display string (preserves leading zeros & date display)
    rawValue = cell.w;
  } else if (cell.v !== undefined && cell.v !== null) {
    if (cell.t === "n" && typeof cell.v === "number") {
      if (Math.abs(cell.v) >= 1e15) {
        precisionRisk = true;
      }
      rawValue = String(cell.v);
    } else if (cell.t === "b") {
      rawValue = cell.v ? "TRUE" : "FALSE";
    } else {
      rawValue = String(cell.v);
    }
  }

  let truncated = false;
  if (rawValue.length > maxCellLength) {
    rawValue = rawValue.slice(0, maxCellLength);
    truncated = true;
  }

  void rowNumber;
  return { value: rawValue, formulaMissingCache, precisionRisk, truncated };
}

/**
 * Conservatively suggests the 1-based header row index by scanning the first 15 rows.
 */
export function suggestHeaderRowIndex(rows: string[][]): number {
  const scanLimit = Math.min(rows.length, 15);
  let bestRow = 1;
  let bestScore = -Infinity;

  for (let r = 0; r < scanLimit; r++) {
    const row = rows[r] || [];
    const nonEmpty = row.map((c) => c.trim()).filter(Boolean);
    if (nonEmpty.length === 0) continue;

    const uniqueCount = new Set(nonEmpty.map((c) => c.toLowerCase())).size;
    const avgLen = nonEmpty.reduce((acc, c) => acc + c.length, 0) / nonEmpty.length;
    const hasLongTitle = nonEmpty.some((c) => c.length > 80);
    const hasMultiline = nonEmpty.some((c) => c.includes("\n"));
    const numericOrCodeCount = nonEmpty.filter((c) => /^\d+(\.\d+)?$/.test(c)).length;

    let score = nonEmpty.length * 3 + uniqueCount * 2 - numericOrCodeCount * 3 - r * 1.5;
    if (nonEmpty.length === 1) score -= 8; // Likely a report title banner
    if (hasLongTitle || avgLen > 45) score -= 4;
    if (hasMultiline) score -= 6;

    // Slight preference for rows that are followed by non-empty data
    const nextRowNonEmpty = (rows[r + 1] || []).some((c) => c.trim() !== "");
    if (nextRowNonEmpty) score += 2;

    if (score > bestScore) {
      bestScore = score;
      bestRow = r + 1;
    }
  }

  return bestRow;
}

/**
 * Normalizes header cells into BulkColumn[] with stable IDs and disambiguated labels.
 */
export function normalizeColumns(
  headerCells: string[],
  columnCount: number
): { columns: BulkColumn[]; warnings: BulkImportWarning[] } {
  const columns: BulkColumn[] = [];
  const warnings: BulkImportWarning[] = [];
  const seenCounts = new Map<string, number>();

  for (let c = 0; c < columnCount; c++) {
    const raw = (headerCells[c] ?? "").trim();
    const fallbackName = `Column ${columnIndexToLetter(c)}`;
    const baseHeader = raw || fallbackName;

    if (!raw) {
      warnings.push({
        id: `warn-blank-hdr-${c}`,
        code: "BLANK_HEADER",
        severity: "info",
        message: `Column ${columnIndexToLetter(c)} had an empty header and was labeled "${fallbackName}".`,
      });
    }

    const key = baseHeader.toLowerCase();
    const count = (seenCounts.get(key) || 0) + 1;
    seenCounts.set(key, count);

    const displayLabel = count === 1 ? baseHeader : `${baseHeader} (${count})`;
    if (count === 2) {
      warnings.push({
        id: `warn-dup-hdr-${c}`,
        code: "DUPLICATE_HEADER",
        severity: "warning",
        message: `Duplicate column header "${baseHeader}" detected. Both columns remain independently mappable.`,
      });
    }

    columns.push({
      id: `col-${c}-${Math.random().toString(36).substring(2, 7)}`,
      header: raw,
      displayLabel,
      index: c,
    });
  }

  return { columns, warnings };
}

/**
 * Parses a selected worksheet (or CSV) into a normalized BulkDataset.
 */
export async function parseLoadedWorksheet(
  loaded: LoadedSpreadsheetWorkbook,
  options: ParseWorksheetOptions = {}
): Promise<BulkDataset> {
  const limits: BulkImportLimits = {
    ...DEFAULT_BULK_IMPORT_LIMITS,
    ...options.limits,
  };

  const warnings: BulkImportWarning[] = [];
  if (loaded.encodingWarning) {
    warnings.push({
      id: "warn-encoding",
      code: "ENCODING_WARNING",
      severity: "warning",
      message: loaded.encodingWarning,
    });
  }

  const worksheetName = options.worksheetName || loaded.defaultWorksheet;
  let rawMatrix: string[][] = [];
  let activeDelimiter: string | undefined;
  let formulaMissingCacheCount = 0;
  let precisionRiskCount = 0;
  let truncatedCellCount = 0;

  if (loaded.fileFormat === "csv") {
    const csvText = loaded.csvText ?? "";
    activeDelimiter =
      options.csvDelimiter && options.csvDelimiter !== "auto"
        ? options.csvDelimiter
        : loaded.detectedDelimiter || ",";
    rawMatrix = parseCsvMatrix(csvText, activeDelimiter);
  } else {
    const XLSX = await loadXlsxModule();
    const sheet: WorkSheet | undefined = loaded.xlsxWorkbook?.Sheets[worksheetName];
    if (!sheet || !sheet["!ref"]) {
      return {
        id: `ds-${Date.now()}`,
        fileName: loaded.fileName,
        fileSizeBytes: loaded.fileSizeBytes,
        fileFormat: loaded.fileFormat,
        worksheetNames: loaded.worksheetNames,
        selectedWorksheet: worksheetName,
        worksheetSummaries: loaded.worksheetSummaries,
        headerRowIndex: 1,
        skippedEmptyRows: 0,
        columns: [],
        records: [],
        warnings: [
          {
            id: "warn-empty-ws",
            code: "EMPTY_WORKSHEET",
            severity: "warning",
            message: `Worksheet "${worksheetName}" is empty.`,
          },
        ],
        importedAt: new Date().toISOString(),
      };
    }

    const range = XLSX.utils.decode_range(sheet["!ref"]);
    const totalRows = range.e.r - range.s.r + 1;
    const totalCols = range.e.c - range.s.c + 1;

    if (totalRows > limits.maxWorksheetRows) {
      throw new Error(
        `Worksheet "${worksheetName}" has ${totalRows.toLocaleString()} rows, exceeding the ${limits.maxWorksheetRows.toLocaleString()} row limit.`
      );
    }
    if (totalCols > limits.maxColumns) {
      throw new Error(
        `Worksheet "${worksheetName}" has ${totalCols} columns, exceeding the ${limits.maxColumns} column limit.`
      );
    }
    if (totalRows * totalCols > limits.maxTotalCells) {
      throw new Error(
        `Worksheet "${worksheetName}" exceeds the ${limits.maxTotalCells.toLocaleString()} cell processing limit.`
      );
    }

    for (let r = range.s.r; r <= range.e.r; r++) {
      const rowValues: string[] = [];
      for (let c = range.s.c; c <= range.e.c; c++) {
        const addr = XLSX.utils.encode_cell({ r, c });
        const cell = sheet[addr] as CellObject | undefined;
        const extracted = extractExcelCellValue(cell, r + 1, limits.maxCellLength);
        if (extracted.formulaMissingCache) formulaMissingCacheCount++;
        if (extracted.precisionRisk) precisionRiskCount++;
        if (extracted.truncated) truncatedCellCount++;
        rowValues.push(extracted.value);
      }
      rawMatrix.push(rowValues);
    }
  }

  // Enforce limits for CSV as well
  if (rawMatrix.length > limits.maxWorksheetRows) {
    throw new Error(
      `Spreadsheet has ${rawMatrix.length.toLocaleString()} rows, exceeding the ${limits.maxWorksheetRows.toLocaleString()} row limit.`
    );
  }

  // Determine effective column count across all rows
  const maxColCount = rawMatrix.reduce((max, row) => Math.max(max, row.length), 0);
  if (maxColCount > limits.maxColumns) {
    throw new Error(
      `Spreadsheet has ${maxColCount} columns, exceeding the ${limits.maxColumns} column limit.`
    );
  }

  if (rawMatrix.length === 0 || maxColCount === 0) {
    warnings.push({
      id: "warn-empty-ws",
      code: "EMPTY_WORKSHEET",
      severity: "warning",
      message: `Worksheet "${worksheetName}" contains no data.`,
    });
    return {
      id: `ds-${Date.now()}`,
      fileName: loaded.fileName,
      fileSizeBytes: loaded.fileSizeBytes,
      fileFormat: loaded.fileFormat,
      worksheetNames: loaded.worksheetNames,
      selectedWorksheet: worksheetName,
      worksheetSummaries: loaded.worksheetSummaries,
      headerRowIndex: 1,
      delimiter: activeDelimiter,
      skippedEmptyRows: 0,
      columns: [],
      records: [],
      warnings,
      importedAt: new Date().toISOString(),
    };
  }

  const suggestedHeaderRow = suggestHeaderRowIndex(rawMatrix);
  const headerRowIndex = Math.max(
    1,
    Math.min(rawMatrix.length, options.headerRowIndex ?? suggestedHeaderRow)
  );
  const headerCells = rawMatrix[headerRowIndex - 1] || [];
  const { columns, warnings: colWarnings } = normalizeColumns(headerCells, maxColCount);
  warnings.push(...colWarnings);

  // Extract data rows after headerRowIndex
  const records: BulkRecord[] = [];
  let skippedEmptyRows = 0;
  let inconsistentCsvCount = 0;
  const seenRowSignatures = new Set<string>();
  let duplicateRowCount = 0;

  for (let r = headerRowIndex; r < rawMatrix.length; r++) {
    const row = rawMatrix[r] || [];
    const isCompletelyEmpty = row.every((cell) => cell.trim() === "");
    if (isCompletelyEmpty) {
      skippedEmptyRows++;
      continue;
    }

    if (records.length >= limits.maxRecords) {
      throw new Error(
        `Record count exceeds the ${limits.maxRecords.toLocaleString()} record limit per batch.`
      );
    }

    if (loaded.fileFormat === "csv" && row.length !== headerCells.length) {
      inconsistentCsvCount++;
    }

    const cells: Record<string, string> = {};
    for (let c = 0; c < columns.length; c++) {
      let val = row[c] ?? "";
      if (val.length > limits.maxCellLength) {
        val = val.slice(0, limits.maxCellLength);
        truncatedCellCount++;
      }
      cells[columns[c].id] = val;
    }

    const signature = columns.map((col) => cells[col.id]).join("\u0000");
    if (seenRowSignatures.has(signature)) {
      duplicateRowCount++;
    } else {
      seenRowSignatures.add(signature);
    }

    records.push({
      id: `rec-${r + 1}-${Math.random().toString(36).substring(2, 7)}`,
      sourceRowIndex: r + 1,
      cells,
    });
  }

  if (formulaMissingCacheCount > 0) {
    warnings.push({
      id: "warn-formula-cache",
      code: "FORMULA_NO_CACHED_VALUE",
      severity: "warning",
      message: `${formulaMissingCacheCount} formula cell(s) had no cached display value and were imported as empty.`,
    });
  }
  if (precisionRiskCount > 0) {
    warnings.push({
      id: "warn-precision",
      code: "PRECISION_LOSS_RISK",
      severity: "warning",
      message: `${precisionRiskCount} large numeric cell(s) may have lost precision in Excel; format IDs/phones as Text in Excel if needed.`,
    });
  }
  if (inconsistentCsvCount > 0) {
    warnings.push({
      id: "warn-csv-cols",
      code: "INCONSISTENT_CSV_COLUMNS",
      severity: "info",
      message: `${inconsistentCsvCount} CSV row(s) had a different column count than the header row.`,
    });
  }
  if (duplicateRowCount > 0) {
    warnings.push({
      id: "warn-dup-rows",
      code: "POTENTIAL_DUPLICATE_ROW",
      severity: "info",
      message: `${duplicateRowCount} potentially duplicate row(s) detected. All rows were kept so you can review or exclude them.`,
    });
  }
  if (truncatedCellCount > 0) {
    warnings.push({
      id: "warn-truncated",
      code: "CELL_TRUNCATED",
      severity: "warning",
      message: `${truncatedCellCount} cell(s) exceeded ${limits.maxCellLength} characters and were truncated.`,
    });
  }

  return {
    id: `ds-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    fileName: loaded.fileName,
    fileSizeBytes: loaded.fileSizeBytes,
    fileFormat: loaded.fileFormat,
    worksheetNames: loaded.worksheetNames,
    selectedWorksheet: worksheetName,
    worksheetSummaries: loaded.worksheetSummaries,
    headerRowIndex,
    delimiter: activeDelimiter,
    skippedEmptyRows,
    columns,
    records,
    warnings,
    importedAt: new Date().toISOString(),
  };
}
