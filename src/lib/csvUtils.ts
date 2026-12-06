import Papa from 'papaparse';

export type CsvDelimiter = ',' | ';' | '\t';

export interface ParsedCsv {
  headers: string[];
  rows: Record<string, string>[];
  errors: string[];
  delimiter: string;
}

export interface CsvAnalysis {
  totalRows: number;
  totalColumns: number;
  totalCells: number;
  totalMissing: number;
  missingByColumn: Record<string, number>;
  duplicateRowCount: number;
  duplicateRowIndices: number[];
  emptyRowCount: number;
}

export interface CsvCleanOptions {
  deduplicate: boolean;
  trimWhitespace: boolean;
  removeEmptyRows: boolean;
  fillMissingValue: string;
}

export interface CsvCleanResult {
  rows: Record<string, string>[];
  removedDuplicates: number;
  removedEmptyRows: number;
  filledCells: number;
  trimmedCells: number;
}

export function isCellMissing(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  return String(value).trim() === '';
}

export function parseCsvString(
  input: string,
  options?: {
    delimiter?: CsvDelimiter | '';
    dynamicTyping?: boolean;
    trimHeaders?: boolean;
  }
): ParsedCsv {
  if (!input.trim()) {
    return { headers: [], rows: [], errors: [], delimiter: ',' };
  }

  const parsed = Papa.parse<Record<string, unknown>>(input, {
    header: true,
    skipEmptyLines: false,
    delimiter: options?.delimiter ?? '',
    dynamicTyping: options?.dynamicTyping ?? false,
    transformHeader: options?.trimHeaders
      ? (header: string) => header.trim()
      : undefined,
  });

  const headers = (parsed.meta.fields ?? []).filter((h) => h !== '');
  const rawRows = parsed.data ?? [];

  // Remove single trailing empty row caused by trailing newline at EOF
  const cleanedRawRows = [...rawRows];
  if (cleanedRawRows.length > 0) {
    const last = cleanedRawRows[cleanedRawRows.length - 1];
    const allEmpty =
      headers.length === 0 ||
      headers.every((h) => isCellMissing(last?.[h]));
    if (allEmpty && input.endsWith('\n')) {
      cleanedRawRows.pop();
    }
  }

  const rows: Record<string, string>[] = cleanedRawRows.map((row) => {
    const normalized: Record<string, string> = {};
    for (const h of headers) {
      const val = row?.[h];
      normalized[h] = val === null || val === undefined ? '' : String(val);
    }
    return normalized;
  });

  const errors = parsed.errors.map(
    (e) =>
      `Row ${typeof e.row === 'number' ? e.row + 2 : '?'}: ${e.message}`
  );

  return {
    headers,
    rows,
    errors,
    delimiter: parsed.meta.delimiter || ',',
  };
}

export function analyzeCsvData(
  headers: string[],
  rows: Record<string, string>[]
): CsvAnalysis {
  const missingByColumn: Record<string, number> = {};
  for (const h of headers) {
    missingByColumn[h] = 0;
  }

  let totalMissing = 0;
  let emptyRowCount = 0;
  const seenSignatures = new Set<string>();
  const duplicateRowIndices: number[] = [];

  rows.forEach((row, index) => {
    let missingInRow = 0;
    const signatureParts: string[] = [];

    for (const h of headers) {
      const val = row[h] ?? '';
      if (isCellMissing(val)) {
        missingByColumn[h] = (missingByColumn[h] ?? 0) + 1;
        totalMissing += 1;
        missingInRow += 1;
      }
      signatureParts.push(val.trim());
    }

    if (headers.length > 0 && missingInRow === headers.length) {
      emptyRowCount += 1;
    }

    const signature = JSON.stringify(signatureParts);
    if (seenSignatures.has(signature)) {
      duplicateRowIndices.push(index);
    } else {
      seenSignatures.add(signature);
    }
  });

  return {
    totalRows: rows.length,
    totalColumns: headers.length,
    totalCells: rows.length * headers.length,
    totalMissing,
    missingByColumn,
    duplicateRowCount: duplicateRowIndices.length,
    duplicateRowIndices,
    emptyRowCount,
  };
}

export function cleanCsvRows(
  headers: string[],
  rows: Record<string, string>[],
  options: CsvCleanOptions
): CsvCleanResult {
  let removedDuplicates = 0;
  let removedEmptyRows = 0;
  let filledCells = 0;
  let trimmedCells = 0;

  const seen = new Set<string>();
  const output: Record<string, string>[] = [];

  for (const row of rows) {
    const nextRow: Record<string, string> = {};
    let isCompletelyEmpty = true;

    for (const h of headers) {
      const original = row[h] ?? '';
      let val = original;

      if (options.trimWhitespace) {
        const trimmed = val.trim();
        if (trimmed !== val) trimmedCells += 1;
        val = trimmed;
      }

      if (!isCellMissing(val)) {
        isCompletelyEmpty = false;
      }

      nextRow[h] = val;
    }

    if (options.removeEmptyRows && isCompletelyEmpty) {
      removedEmptyRows += 1;
      continue;
    }

    if (options.fillMissingValue !== '') {
      for (const h of headers) {
        if (isCellMissing(nextRow[h])) {
          nextRow[h] = options.fillMissingValue;
          filledCells += 1;
        }
      }
    }

    if (options.deduplicate) {
      const signature = JSON.stringify(
        headers.map((h) => (nextRow[h] ?? '').trim())
      );
      if (seen.has(signature)) {
        removedDuplicates += 1;
        continue;
      }
      seen.add(signature);
    }

    output.push(nextRow);
  }

  return {
    rows: output,
    removedDuplicates,
    removedEmptyRows,
    filledCells,
    trimmedCells,
  };
}

export function serializeCsv(
  headers: string[],
  rows: Record<string, unknown>[],
  delimiter: CsvDelimiter = ','
): string {
  if (headers.length === 0) return '';
  return Papa.unparse(
    {
      fields: headers,
      data: rows.map((r) => headers.map((h) => r[h] ?? '')),
    },
    {
      delimiter,
      newline: '\n',
    }
  );
}

export function convertCsvToJson(
  csvInput: string,
  delimiter: CsvDelimiter,
  options?: { dynamicTyping?: boolean; trimHeaders?: boolean; pretty?: boolean }
): { output: string; count: number; error?: string } {
  if (!csvInput.trim()) {
    return { output: '', count: 0 };
  }

  const parsed = Papa.parse<Record<string, unknown>>(csvInput, {
    header: true,
    skipEmptyLines: true,
    delimiter,
    dynamicTyping: options?.dynamicTyping ?? true,
    transformHeader: options?.trimHeaders
      ? (header: string) => header.trim()
      : undefined,
  });

  if (parsed.errors.length > 0 && parsed.data.length === 0) {
    return {
      output: '',
      count: 0,
      error: parsed.errors[0].message,
    };
  }

  const indent = options?.pretty === false ? undefined : 2;
  return {
    output: JSON.stringify(parsed.data, null, indent),
    count: parsed.data.length,
  };
}

function flattenObject(
  obj: Record<string, unknown>,
  prefix = ''
): Record<string, unknown> {
  const result: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(obj)) {
    const nextKey = prefix ? `${prefix}.${key}` : key;
    if (
      value !== null &&
      typeof value === 'object' &&
      !Array.isArray(value)
    ) {
      Object.assign(
        result,
        flattenObject(value as Record<string, unknown>, nextKey)
      );
    } else if (Array.isArray(value)) {
      result[nextKey] = JSON.stringify(value);
    } else {
      result[nextKey] = value ?? '';
    }
  }

  return result;
}

export function convertJsonToCsv(
  jsonInput: string,
  delimiter: CsvDelimiter
): { output: string; count: number; error?: string } {
  if (!jsonInput.trim()) {
    return { output: '', count: 0 };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonInput);
  } catch (err) {
    return {
      output: '',
      count: 0,
      error: err instanceof Error ? err.message : 'Invalid JSON syntax',
    };
  }

  let records: Record<string, unknown>[];

  if (Array.isArray(parsed)) {
    if (parsed.length === 0) {
      return { output: '', count: 0 };
    }
    records = parsed.map((item) => {
      if (item !== null && typeof item === 'object' && !Array.isArray(item)) {
        return flattenObject(item as Record<string, unknown>);
      }
      return { value: item };
    });
  } else if (parsed !== null && typeof parsed === 'object') {
    records = [flattenObject(parsed as Record<string, unknown>)];
  } else {
    return {
      output: '',
      count: 0,
      error: 'JSON input must be an object or an array of objects.',
    };
  }

  const headerSet = new Set<string>();
  for (const row of records) {
    for (const key of Object.keys(row)) {
      headerSet.add(key);
    }
  }

  const headers = Array.from(headerSet);
  const output = serializeCsv(headers, records, delimiter);
  return {
    output,
    count: records.length,
  };
}
