'use client';

import { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Database, Trash2 } from 'lucide-react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { useLanguage } from '@/hooks/useLanguage';
import { parseCsvString } from '@/lib/csvUtils';

const SAMPLE_CSV = `id,name,email,price,active
1,Narin Chaiyawat,narin@example.com,490.50,true
2,Maya Lin,maya@example.com,1290.00,true
3,Kenji Sato,kenji@example.com,890.00,false`;

const SAMPLE_JSON = `[
  { "id": 1, "name": "Narin Chaiyawat", "email": "narin@example.com", "price": 490.5, "active": true },
  { "id": 2, "name": "Maya Lin", "email": "maya@example.com", "price": 1290, "active": true },
  { "id": 3, "name": "Kenji Sato", "email": "kenji@example.com", "price": 890, "active": false }
]`;

function safeIdent(name: string): string {
  return name.replace(/[^a-zA-Z0-9_]/g, '_') || 'col';
}

function inferSqlType(values: unknown[]): string {
  const nonEmpty = values.filter(
    (v) => v !== null && v !== undefined && String(v).trim() !== ''
  );
  if (nonEmpty.length === 0) return 'TEXT';
  if (
    nonEmpty.every(
      (v) =>
        typeof v === 'boolean' ||
        /^(true|false)$/i.test(String(v).trim())
    )
  ) {
    return 'BOOLEAN';
  }
  if (nonEmpty.every((v) => /^-?\d+$/.test(String(v).trim()))) {
    return 'INTEGER';
  }
  if (nonEmpty.every((v) => /^-?\d+(\.\d+)?$/.test(String(v).trim()))) {
    return 'DECIMAL(12, 2)';
  }
  return 'VARCHAR(255)';
}

function toSqlLiteral(val: unknown): string {
  if (val === null || val === undefined || String(val).trim() === '') return 'NULL';
  if (typeof val === 'number') return String(val);
  if (typeof val === 'boolean') return val ? 'TRUE' : 'FALSE';
  const s = String(val).trim();
  if (/^(true|false)$/i.test(s)) return s.toUpperCase();
  if (/^-?\d+(\.\d+)?$/.test(s)) return s;
  return `'${s.replace(/'/g, "''")}'`;
}

export function SqlInsertTool({
  tool,
  sourceType,
}: {
  tool: ToolItem;
  sourceType: 'csv' | 'json';
}) {
  const { t } = useLanguage();
  const [input, setInput] = useState(
    sourceType === 'csv' ? SAMPLE_CSV : SAMPLE_JSON
  );
  const [tableName, setTableName] = useState('records');
  const [includeCreate, setIncludeCreate] = useState(true);
  const [batchInsert, setBatchInsert] = useState(false);

  const result = useMemo(() => {
    if (!input.trim()) return { sql: '', count: 0, error: '' };
    let headers: string[] = [];
    let rows: Record<string, unknown>[] = [];

    if (sourceType === 'csv') {
      const parsed = parseCsvString(input, { trimHeaders: true });
      if (parsed.headers.length === 0) {
        return { sql: '', count: 0, error: t('ไม่พบหัวคอลัมน์ CSV', 'No CSV headers found') };
      }
      headers = parsed.headers;
      rows = parsed.rows;
    } else {
      try {
        const parsed: unknown = JSON.parse(input);
        const arr = Array.isArray(parsed)
          ? parsed
          : parsed && typeof parsed === 'object'
            ? [parsed]
            : null;
        if (!arr || arr.length === 0) {
          return {
            sql: '',
            count: 0,
            error: t('ต้องเป็น JSON Array ของออบเจกต์', 'Input must be a JSON array of objects'),
          };
        }
        rows = arr.map((item) =>
          item && typeof item === 'object' && !Array.isArray(item)
            ? (item as Record<string, unknown>)
            : { value: item }
        );
        const hSet = new Set<string>();
        rows.forEach((r) => Object.keys(r).forEach((k) => hSet.add(k)));
        headers = Array.from(hSet);
      } catch (err) {
        return {
          sql: '',
          count: 0,
          error: err instanceof Error ? err.message : 'Invalid JSON',
        };
      }
    }

    const safeTable = safeIdent(tableName);
    const cols = headers.map(safeIdent);
    const parts: string[] = [];

    if (includeCreate) {
      const colDefs = headers.map((h, i) => {
        const sqlType = inferSqlType(rows.map((r) => r[h]));
        return `  ${cols[i]} ${sqlType}`;
      });
      parts.push(
        `CREATE TABLE ${safeTable} (\n${colDefs.join(',\n')}\n);\n`
      );
    }

    if (batchInsert && rows.length > 0) {
      const tuples = rows.map(
        (r) => `  (${headers.map((h) => toSqlLiteral(r[h])).join(', ')})`
      );
      parts.push(
        `INSERT INTO ${safeTable} (${cols.join(', ')}) VALUES\n${tuples.join(',\n')};`
      );
    } else {
      rows.forEach((r) => {
        const vals = headers.map((h) => toSqlLiteral(r[h])).join(', ');
        parts.push(`INSERT INTO ${safeTable} (${cols.join(', ')}) VALUES (${vals});`);
      });
    }

    return { sql: parts.join('\n'), count: rows.length, error: '' };
  }, [input, sourceType, tableName, includeCreate, batchInsert, t]);

  return (
    <ToolWorkspace
      tool={tool}
      inputTitle={sourceType === 'csv' ? 'CSV Input' : 'JSON Input'}
      outputTitle={`SQL Output (${result.count} ${t('แถว', 'rows')})`}
      outputValue={result.sql}
      downloadFilename={`${safeIdent(tableName)}.sql`}
      downloadMimeType="application/sql;charset=utf-8"
      toolbar={
        <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--ink-2)]">
          <label className="flex items-center gap-2">
            <Database className="h-3.5 w-3.5 text-[var(--cat)]" />
            <span>{t('ชื่อตาราง:', 'Table Name:')}</span>
            <input
              type="text"
              value={tableName}
              onChange={(e) => setTableName(e.target.value)}
              className="jk-input w-36 rounded-lg px-2.5 py-1 font-mono text-xs"
            />
          </label>
          <label className="inline-flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={includeCreate}
              onChange={(e) => setIncludeCreate(e.target.checked)}
              className="accent-[var(--cat)]"
            />
            {t('รวม CREATE TABLE', 'Include CREATE TABLE')}
          </label>
          <label className="inline-flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={batchInsert}
              onChange={(e) => setBatchInsert(e.target.checked)}
              className="accent-[var(--cat)]"
            />
            {t('รวมเป็น Multi-Row INSERT', 'Batch Multi-Row INSERT')}
          </label>
        </div>
      }
      banner={
        !input.trim() ? null : result.error ? (
          <div className="flex items-center gap-2 rounded-xl border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-4 py-2.5 text-xs text-[var(--danger)]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{result.error}</span>
          </div>
        ) : (
          <div className="flex items-center gap-2 rounded-xl border border-[var(--success)]/35 bg-[var(--success)]/10 px-4 py-2.5 text-xs font-semibold text-[var(--success)]">
            <CheckCircle2 className="h-4 w-4" />
            <span>
              {t(`สร้างคำสั่ง SQL สำเร็จ ${result.count} แถว`, `Generated SQL for ${result.count} rows`)}
            </span>
          </div>
        )
      }
      inputActions={
        <>
          <button
            type="button"
            onClick={() =>
              setInput(sourceType === 'csv' ? SAMPLE_CSV : SAMPLE_JSON)
            }
            className="jk-btn-secondary rounded-lg px-2.5 py-1 text-xs"
          >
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
        <pre className="h-full max-h-[540px] flex-1 overflow-auto bg-[var(--paper-2)]/60 p-4 font-mono text-xs leading-relaxed text-[var(--ink)]">
          <code>{result.sql}</code>
        </pre>
      }
    />
  );
}
