'use client';

import { useMemo, useState } from 'react';
import Papa from 'papaparse';
import { AlertCircle, CheckCircle2, Table2, Trash2 } from 'lucide-react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { useLanguage } from '@/hooks/useLanguage';
import { parseCsvString, serializeCsv } from '@/lib/csvUtils';

export type CsvColumnOpMode = 'split' | 'merge' | 'sort-filter' | 'validate';

const SAMPLE_SPLIT = `id,full_name,email,city
1,Narin Chaiyawat,narin@example.com,Bangkok
2,Maya Lin,maya@example.com,Chiang Mai
3,Kenji Sato,kenji@example.com,Phuket`;

const SAMPLE_MERGE = `id,first_name,last_name,city,country
1,Narin,Chaiyawat,Bangkok,Thailand
2,Maya,Lin,Chiang Mai,Thailand
3,Kenji,Sato,Tokyo,Japan`;

const SAMPLE_SORT = `id,product,category,price,stock
1,Keyboard,Hardware,2490,15
2,Mouse,Hardware,1590,42
3,Monitor 27",Display,11900,8
4,USB-C Hub,Accessory,890,60
5,Desk Lamp,Accessory,1290,22`;

const SAMPLE_VALIDATE = `id,name,email,city
1,Narin,narin@example.com,Bangkok
2,Maya,maya@example.com
3,Kenji,kenji@example.com,Tokyo,EXTRA_CELL`;

export function CsvColumnOps({
  tool,
  mode,
}: {
  tool: ToolItem;
  mode: CsvColumnOpMode;
}) {
  const { t } = useLanguage();
  const defaultSample =
    mode === 'split'
      ? SAMPLE_SPLIT
      : mode === 'merge'
        ? SAMPLE_MERGE
        : mode === 'sort-filter'
          ? SAMPLE_SORT
          : SAMPLE_VALIDATE;

  const [input, setInput] = useState(defaultSample);

  // Split state
  const [splitCol, setSplitCol] = useState('full_name');
  const [splitDelim, setSplitDelim] = useState(' ');
  const [splitNames, setSplitNames] = useState('first_name, last_name');

  // Merge state
  const [mergeCols, setMergeCols] = useState<string[]>([
    'first_name',
    'last_name',
  ]);
  const [mergeSep, setMergeSep] = useState(' ');
  const [mergeTarget, setMergeTarget] = useState('full_name');
  const [dropOriginals, setDropOriginals] = useState(false);

  // Sort & Filter state
  const [sortCol, setSortCol] = useState('price');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [filterCol, setFilterCol] = useState('');
  const [filterOp, setFilterOp] = useState<
    'contains' | 'equals' | 'gt' | 'lt'
  >('contains');
  const [filterVal, setFilterVal] = useState('');

  const parsed = useMemo(() => parseCsvString(input, { trimHeaders: true }), [input]);

  const effectiveSplitCol = parsed.headers.includes(splitCol)
    ? splitCol
    : parsed.headers[0] ?? '';

  const effectiveSortCol = parsed.headers.includes(sortCol)
    ? sortCol
    : parsed.headers[0] ?? '';

  // Validation analysis
  const validation = useMemo(() => {
    if (mode !== 'validate') return null;
    if (!input.trim()) return { ok: true, issues: [] as string[], rows: 0, cols: 0 };
    const raw = Papa.parse<string[]>(input, { header: false, skipEmptyLines: true });
    const rows = raw.data;
    if (rows.length === 0) return { ok: true, issues: [], rows: 0, cols: 0 };
    const header = rows[0];
    const issues: string[] = [];

    const seenHeaders = new Set<string>();
    header.forEach((h, idx) => {
      const trimmed = h.trim();
      if (!trimmed) {
        issues.push(`${t('หัวคอลัมน์ว่างที่ตำแหน่ง', 'Empty header at column')} ${idx + 1}`);
      } else if (seenHeaders.has(trimmed)) {
        issues.push(`${t('หัวคอลัมน์ซ้ำ', 'Duplicate header')}: "${trimmed}"`);
      }
      seenHeaders.add(trimmed);
    });

    rows.slice(1).forEach((row, idx) => {
      if (row.length !== header.length) {
        issues.push(
          `${t('แถวที่', 'Row')} ${idx + 2}: ${t('พบ', 'found')} ${row.length} ${t('คอลัมน์ (ควรมี', 'columns (expected')} ${header.length})`
        );
      }
    });

    raw.errors.forEach((e) => {
      issues.push(
        `${t('แถวที่', 'Row')} ${(e.row ?? 0) + 1}: ${e.message}`
      );
    });

    return {
      ok: issues.length === 0,
      issues,
      rows: Math.max(0, rows.length - 1),
      cols: header.length,
    };
  }, [mode, input, t]);

  const transformed = useMemo(() => {
    if (mode === 'validate') {
      return {
        headers: parsed.headers,
        rows: parsed.rows,
        csv: JSON.stringify(validation, null, 2),
      };
    }

    if (parsed.headers.length === 0) {
      return { headers: [] as string[], rows: [] as Record<string, string>[], csv: '' };
    }

    if (mode === 'split') {
      const delim = splitDelim || ' ';
      const partsByRow = parsed.rows.map((row) =>
        (row[effectiveSplitCol] ?? '').split(delim)
      );
      const maxParts = Math.max(
        2,
        ...partsByRow.map((p) => p.length)
      );
      const customNames = splitNames
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const newCols = Array.from(
        { length: maxParts },
        (_, i) => customNames[i] || `${effectiveSplitCol}_${i + 1}`
      );
      const headers = [...parsed.headers, ...newCols];
      const rows = parsed.rows.map((row, rIdx) => {
        const next: Record<string, string> = { ...row };
        newCols.forEach((col, cIdx) => {
          next[col] = (partsByRow[rIdx][cIdx] ?? '').trim();
        });
        return next;
      });
      return { headers, rows, csv: serializeCsv(headers, rows, ',') };
    }

    if (mode === 'merge') {
      const selected = mergeCols.filter((c) => parsed.headers.includes(c));
      const colsToUse =
        selected.length > 0 ? selected : parsed.headers.slice(0, 2);
      const targetName = mergeTarget.trim() || 'merged';
      const baseHeaders = dropOriginals
        ? parsed.headers.filter((h) => !colsToUse.includes(h))
        : [...parsed.headers];
      const headers = baseHeaders.includes(targetName)
        ? baseHeaders
        : [...baseHeaders, targetName];

      const rows = parsed.rows.map((row) => {
        const next: Record<string, string> = {};
        for (const h of baseHeaders) next[h] = row[h] ?? '';
        next[targetName] = colsToUse
          .map((c) => (row[c] ?? '').trim())
          .filter(Boolean)
          .join(mergeSep);
        return next;
      });
      return { headers, rows, csv: serializeCsv(headers, rows, ',') };
    }

    // sort-filter
    let rows = [...parsed.rows];
    if (filterVal.trim()) {
      const col = filterCol || effectiveSortCol;
      const needle = filterVal.trim().toLowerCase();
      const needleNum = Number(filterVal);
      rows = rows.filter((row) => {
        const cell = (row[col] ?? '').trim();
        if (filterOp === 'contains') return cell.toLowerCase().includes(needle);
        if (filterOp === 'equals') return cell.toLowerCase() === needle;
        const cellNum = Number(cell);
        if (!Number.isFinite(cellNum) || !Number.isFinite(needleNum)) return false;
        return filterOp === 'gt' ? cellNum > needleNum : cellNum < needleNum;
      });
    }

    if (effectiveSortCol) {
      rows.sort((a, b) => {
        const va = (a[effectiveSortCol] ?? '').trim();
        const vb = (b[effectiveSortCol] ?? '').trim();
        const na = Number(va);
        const nb = Number(vb);
        const cmp =
          va !== '' && vb !== '' && Number.isFinite(na) && Number.isFinite(nb)
            ? na - nb
            : va.localeCompare(vb, undefined, { numeric: true });
        return sortDir === 'asc' ? cmp : -cmp;
      });
    }

    return {
      headers: parsed.headers,
      rows,
      csv: serializeCsv(parsed.headers, rows, ','),
    };
  }, [
    mode,
    parsed,
    validation,
    effectiveSplitCol,
    splitDelim,
    splitNames,
    mergeCols,
    mergeSep,
    mergeTarget,
    dropOriginals,
    effectiveSortCol,
    sortDir,
    filterCol,
    filterOp,
    filterVal,
  ]);

  const toggleMergeCol = (col: string) => {
    setMergeCols((prev) =>
      prev.includes(col) ? prev.filter((c) => c !== col) : [...prev, col]
    );
  };

  return (
    <ToolWorkspace
      tool={tool}
      inputTitle={t('ข้อมูล CSV นำเข้า', 'CSV Input')}
      outputTitle={
        mode === 'validate'
          ? t('รายงานการตรวจเช็ก CSV', 'CSV Validation Report')
          : `${t('ผลลัพธ์ตาราง', 'Output Table')} (${transformed.rows.length} ${t('แถว', 'rows')})`
      }
      outputValue={transformed.csv}
      downloadFilename={
        mode === 'validate' ? 'csv-validation.json' : `${tool.slug}.csv`
      }
      downloadMimeType={
        mode === 'validate'
          ? 'application/json;charset=utf-8'
          : 'text/csv;charset=utf-8'
      }
      toolbar={
        mode === 'split' ? (
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="flex items-center gap-1.5 text-[var(--ink-2)]">
              <span>{t('คอลัมน์ที่จะแยก:', 'Split Column:')}</span>
              <select
                value={effectiveSplitCol}
                onChange={(e) => setSplitCol(e.target.value)}
                className="jk-input rounded-lg px-2 py-1 text-xs"
              >
                {parsed.headers.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-1.5 text-[var(--ink-2)]">
              <span>{t('ตัวคั่น:', 'Delimiter:')}</span>
              <input
                type="text"
                value={splitDelim}
                onChange={(e) => setSplitDelim(e.target.value)}
                className="jk-input w-16 rounded-lg px-2 py-1 text-center font-mono text-xs"
              />
            </label>
            <label className="flex flex-1 items-center gap-1.5 text-[var(--ink-2)]">
              <span>{t('ชื่อคอลัมน์ใหม่:', 'New Columns:')}</span>
              <input
                type="text"
                value={splitNames}
                onChange={(e) => setSplitNames(e.target.value)}
                className="jk-input min-w-[160px] flex-1 rounded-lg px-2.5 py-1 font-mono text-xs"
              />
            </label>
          </div>
        ) : mode === 'merge' ? (
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[var(--ink-2)]">
                {t('เลือกคอลัมน์:', 'Columns:')}
              </span>
              {parsed.headers.map((h) => {
                const on = mergeCols.includes(h);
                return (
                  <button
                    key={h}
                    type="button"
                    onClick={() => toggleMergeCol(h)}
                    className={`rounded-md px-2 py-1 font-mono text-[11px] font-semibold ${
                      on ? 'jk-btn-primary' : 'jk-btn-secondary'
                    }`}
                  >
                    {h}
                  </button>
                );
              })}
            </div>
            <label className="flex items-center gap-1.5 text-[var(--ink-2)]">
              <span>{t('คั่นด้วย:', 'Sep:')}</span>
              <input
                type="text"
                value={mergeSep}
                onChange={(e) => setMergeSep(e.target.value)}
                className="jk-input w-14 rounded-lg px-2 py-1 text-center font-mono text-xs"
              />
            </label>
            <label className="flex items-center gap-1.5 text-[var(--ink-2)]">
              <span>{t('ชื่อคอลัมน์ใหม่:', 'New Name:')}</span>
              <input
                type="text"
                value={mergeTarget}
                onChange={(e) => setMergeTarget(e.target.value)}
                className="jk-input w-28 rounded-lg px-2 py-1 font-mono text-xs"
              />
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-[var(--ink-2)]">
              <input
                type="checkbox"
                checked={dropOriginals}
                onChange={(e) => setDropOriginals(e.target.checked)}
                className="accent-[var(--cat)]"
              />
              {t('ลบคอลัมน์เดิม', 'Drop Originals')}
            </label>
          </div>
        ) : mode === 'sort-filter' ? (
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="flex items-center gap-1.5 text-[var(--ink-2)]">
              <span>{t('เรียงตาม:', 'Sort by:')}</span>
              <select
                value={effectiveSortCol}
                onChange={(e) => setSortCol(e.target.value)}
                className="jk-input rounded-lg px-2 py-1 text-xs"
              >
                {parsed.headers.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
            </label>
            <div className="inline-flex rounded-lg border border-[var(--edge)] bg-[var(--field)] p-0.5">
              <button
                type="button"
                onClick={() => setSortDir('asc')}
                className={`rounded-md px-2 py-1 text-[11px] font-semibold ${
                  sortDir === 'asc' ? 'jk-btn-primary' : 'text-[var(--ink-3)]'
                }`}
              >
                ASC ↑
              </button>
              <button
                type="button"
                onClick={() => setSortDir('desc')}
                className={`rounded-md px-2 py-1 text-[11px] font-semibold ${
                  sortDir === 'desc' ? 'jk-btn-primary' : 'text-[var(--ink-3)]'
                }`}
              >
                DESC ↓
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[var(--ink-2)]">{t('กรอง:', 'Filter:')}</span>
              <select
                value={filterCol || effectiveSortCol}
                onChange={(e) => setFilterCol(e.target.value)}
                className="jk-input rounded-lg px-2 py-1 text-xs"
              >
                {parsed.headers.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
              <select
                value={filterOp}
                onChange={(e) =>
                  setFilterOp(e.target.value as 'contains' | 'equals' | 'gt' | 'lt')
                }
                className="jk-input rounded-lg px-2 py-1 text-xs"
              >
                <option value="contains">{t('มีคำว่า', 'contains')}</option>
                <option value="equals">{t('เท่ากับ', 'equals')}</option>
                <option value="gt">&gt;</option>
                <option value="lt">&lt;</option>
              </select>
              <input
                type="text"
                value={filterVal}
                onChange={(e) => setFilterVal(e.target.value)}
                placeholder={t('ค่าที่ต้องการกรอง...', 'Filter value...')}
                className="jk-input w-32 rounded-lg px-2.5 py-1 text-xs"
              />
            </div>
          </div>
        ) : undefined
      }
      banner={
        mode === 'validate' && validation ? (
          validation.ok ? (
            <div className="flex items-center gap-2 rounded-xl border border-[var(--success)]/35 bg-[var(--success)]/10 px-4 py-2.5 text-xs font-semibold text-[var(--success)]">
              <CheckCircle2 className="h-4 w-4" />
              <span>
                {t(
                  `CSV ถูกต้องสมบูรณ์ (${validation.rows} แถว, ${validation.cols} คอลัมน์)`,
                  `Valid CSV (${validation.rows} rows, ${validation.cols} columns)`
                )}
              </span>
            </div>
          ) : (
            <div className="rounded-xl border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-4 py-3 text-xs text-[var(--danger)]">
              <div className="flex items-center gap-2 font-bold">
                <AlertCircle className="h-4 w-4" />
                <span>
                  {t(
                    `พบข้อผิดพลาด ${validation.issues.length} รายการ`,
                    `Found ${validation.issues.length} validation issue(s)`
                  )}
                </span>
              </div>
            </div>
          )
        ) : null
      }
      inputActions={
        <>
          <button
            type="button"
            onClick={() => setInput(defaultSample)}
            className="jk-btn-secondary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs"
          >
            <Table2 className="h-3.5 w-3.5" />
            {t('ตัวอย่าง', 'Sample')}
          </button>
          <button
            type="button"
            onClick={() => setInput('')}
            disabled={!input}
            className="jk-btn-secondary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs hover:text-[var(--danger)] disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {t('ล้าง', 'Clear')}
          </button>
        </>
      }
      leftPane={
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          spellCheck={false}
          className="h-full min-h-[460px] w-full flex-1 resize-none bg-[var(--field)] p-4 font-mono text-xs leading-relaxed text-[var(--ink)] focus:outline-none"
        />
      }
      rightPane={
        mode === 'validate' && validation ? (
          <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
            {validation.issues.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-[var(--success)]">
                {t('ไม่พบข้อผิดพลาดของโครงสร้าง CSV', 'No structural CSV issues detected.')}
              </div>
            ) : (
              validation.issues.map((issue, i) => (
                <div
                  key={i}
                  className="flex items-start gap-2 rounded-xl border border-[var(--danger)]/35 bg-[var(--danger)]/10 p-3 font-mono text-xs text-[var(--danger)]"
                >
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{issue}</span>
                </div>
              ))
            )}
          </div>
        ) : transformed.headers.length === 0 ? (
          <div className="flex flex-1 items-center justify-center text-xs text-[var(--ink-4)]">
            {t('วางข้อมูล CSV ด้านซ้าย', 'Paste CSV data on the left')}
          </div>
        ) : (
          <div className="max-h-[540px] flex-1 overflow-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="sticky top-0 z-10 border-b border-[var(--edge)] bg-[var(--surface-2)]">
                <tr>
                  {transformed.headers.map((h) => (
                    <th
                      key={h}
                      className="whitespace-nowrap border-r border-[var(--edge)] px-3 py-2 font-semibold text-[var(--ink)] last:border-r-0"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line-soft)] font-mono text-[11px]">
                {transformed.rows.slice(0, 200).map((row, idx) => (
                  <tr key={idx} className="hover:bg-[var(--hover)]">
                    {transformed.headers.map((h) => (
                      <td
                        key={h}
                        className="max-w-[200px] truncate border-r border-[var(--line-soft)] px-3 py-2 text-[var(--ink)] last:border-r-0"
                      >
                        {row[h]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      }
    />
  );
}
