'use client';

import { useMemo, useState } from 'react';
import {
  Database,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { serializeCsv } from '@/lib/csvUtils';
import { useLanguage } from '@/hooks/useLanguage';

type ExportFormat = 'json' | 'csv' | 'sql';

type FieldType =
  | 'id'
  | 'uuid'
  | 'name'
  | 'email'
  | 'date'
  | 'price'
  | 'phone'
  | 'company'
  | 'city'
  | 'status'
  | 'boolean'
  | 'integer';

interface SchemaField {
  key: string;
  name: string;
  type: FieldType;
}

const FIELD_TYPE_OPTIONS: { value: FieldType; label: string }[] = [
  { value: 'id', label: 'ID (เรียงลำดับอัตโนมัติ)' },
  { value: 'uuid', label: 'UUID v4' },
  { value: 'name', label: 'ชื่อ-นามสกุล' },
  { value: 'email', label: 'อีเมล' },
  { value: 'date', label: 'วันที่ (YYYY-MM-DD)' },
  { value: 'price', label: 'ราคา (ทศนิยม 2 ตำแหน่ง)' },
  { value: 'phone', label: 'เบอร์โทรศัพท์' },
  { value: 'company', label: 'ชื่อบริษัท' },
  { value: 'city', label: 'จังหวัด / เมือง' },
  { value: 'status', label: 'สถานะ' },
  { value: 'boolean', label: 'Boolean (true/false)' },
  { value: 'integer', label: 'ตัวเลขสุ่ม (1–1000)' },
];

const DEFAULT_FIELDS: SchemaField[] = [
  { key: 'f1', name: 'id', type: 'id' },
  { key: 'f2', name: 'name', type: 'name' },
  { key: 'f3', name: 'email', type: 'email' },
  { key: 'f4', name: 'date', type: 'date' },
  { key: 'f5', name: 'price', type: 'price' },
];

const FIRST_NAMES = [
  'Narin',
  'Maya',
  'Kenji',
  'Liam',
  'Sofia',
  'Ananya',
  'Daniel',
  'Chloe',
  'Pimchanok',
  'Lucas',
  'Hannah',
  'Arjun',
  'Elena',
  'Noah',
  'Yuki',
  'Olivia',
  'Kittipong',
  'Mateo',
  'Grace',
  'Ethan',
];

const LAST_NAMES = [
  'Chaiyawat',
  'Lin',
  'Sato',
  'Carter',
  'Moreno',
  'Patel',
  'Kim',
  'Nguyen',
  'Tanaka',
  'Brooks',
  'Srisai',
  'Silva',
  'Walker',
  'Rossi',
  'Park',
  'Jensen',
  'Wattanapong',
  'Bennett',
  'Yamamoto',
  'Foster',
];

const EMAIL_DOMAINS = [
  'example.com',
  'acme.io',
  'cloudmail.dev',
  'datahub.app',
  'workmail.org',
];

const COMPANIES = [
  'Northstar Labs',
  'Vertex Analytics',
  'Kiteworks Studio',
  'Bluefin Commerce',
  'Aether Cloud',
  'Solstice Digital',
  'Harbor Logistics',
  'Cobalt Systems',
  'Lumina Health',
  'Redwood FinTech',
];

const CITIES = [
  'Bangkok',
  'Chiang Mai',
  'Phuket',
  'Khon Kaen',
  'Singapore',
  'Tokyo',
  'Seoul',
  'London',
  'Berlin',
  'Sydney',
  'Chonburi',
  'Hat Yai',
];

const STATUSES = ['active', 'completed', 'pending', 'processing', 'archived'];

function createRng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rng: () => number, list: readonly T[]): T {
  return list[Math.floor(rng() * list.length)];
}

function generateUuid(rng: () => number): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.floor(rng() * 16);
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function generateMockRows(
  fields: SchemaField[],
  count: number,
  seed: number
): Record<string, unknown>[] {
  const safeCount = Math.max(1, Math.min(1000, Math.floor(count) || 1));
  const rng = createRng(seed);
  const rows: Record<string, unknown>[] = [];

  for (let i = 0; i < safeCount; i++) {
    const first = pick(rng, FIRST_NAMES);
    const last = pick(rng, LAST_NAMES);
    const fullName = `${first} ${last}`;
    const row: Record<string, unknown> = {};

    for (const field of fields) {
      const colName = field.name.trim() || `field_${field.key}`;
      switch (field.type) {
        case 'id':
          row[colName] = i + 1;
          break;
        case 'uuid':
          row[colName] = generateUuid(rng);
          break;
        case 'name':
          row[colName] = fullName;
          break;
        case 'email': {
          const domain = pick(rng, EMAIL_DOMAINS);
          const suffix = Math.floor(rng() * 90 + 10);
          row[colName] =
            `${first.toLowerCase()}.${last.toLowerCase()}${suffix}@${domain}`;
          break;
        }
        case 'date': {
          const start = Date.UTC(2024, 0, 1);
          const end = Date.UTC(2026, 11, 1);
          const ts = Math.floor(start + rng() * (end - start));
          row[colName] = new Date(ts).toISOString().slice(0, 10);
          break;
        }
        case 'price':
          row[colName] = Number((rng() * 2980 + 99).toFixed(2));
          break;
        case 'phone': {
          const p1 = Math.floor(rng() * 90 + 10);
          const p2 = Math.floor(rng() * 900 + 100);
          const p3 = Math.floor(rng() * 9000 + 1000);
          row[colName] = `0${p1}-${p2}-${p3}`;
          break;
        }
        case 'company':
          row[colName] = pick(rng, COMPANIES);
          break;
        case 'city':
          row[colName] = pick(rng, CITIES);
          break;
        case 'status':
          row[colName] = pick(rng, STATUSES);
          break;
        case 'boolean':
          row[colName] = rng() >= 0.4;
          break;
        case 'integer':
          row[colName] = Math.floor(rng() * 1000) + 1;
          break;
      }
    }

    rows.push(row);
  }

  return rows;
}

function escapeSqlIdentifier(ident: string): string {
  return ident.replace(/[^a-zA-Z0-9_]/g, '_') || 'mock_data';
}

function formatSqlValue(value: unknown): string {
  if (value === null || value === undefined) return 'NULL';
  if (typeof value === 'number') return String(value);
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
  const escaped = String(value).replace(/'/g, "''");
  return `'${escaped}'`;
}

function generateSqlInserts(
  tableName: string,
  headers: string[],
  rows: Record<string, unknown>[]
): string {
  if (headers.length === 0 || rows.length === 0) return '';
  const safeTable = escapeSqlIdentifier(tableName);
  const safeCols = headers.map(escapeSqlIdentifier).join(', ');

  return rows
    .map((row) => {
      const values = headers.map((h) => formatSqlValue(row[h])).join(', ');
      return `INSERT INTO ${safeTable} (${safeCols}) VALUES (${values});`;
    })
    .join('\n');
}

export function MockGenerator({
  tool,
  initialFormat = 'json',
}: {
  tool: ToolItem;
  initialFormat?: ExportFormat;
}) {
  const { t } = useLanguage();
  const [fields, setFields] = useState<SchemaField[]>(DEFAULT_FIELDS);
  const [rowCount, setRowCount] = useState<number>(15);
  const [format, setFormat] = useState<ExportFormat>(initialFormat);
  const [tableName, setTableName] = useState('mock_orders');
  const [seed, setSeed] = useState(20261206);

  const headers = useMemo(
    () => fields.map((f) => f.name.trim() || `field_${f.key}`),
    [fields]
  );

  const rows = useMemo(
    () => generateMockRows(fields, rowCount, seed),
    [fields, rowCount, seed]
  );

  const output = useMemo(() => {
    if (fields.length === 0) return '';
    if (format === 'json') {
      return JSON.stringify(rows, null, 2);
    }
    if (format === 'csv') {
      return serializeCsv(headers, rows, ',');
    }
    return generateSqlInserts(tableName, headers, rows);
  }, [fields.length, format, rows, headers, tableName]);

  const addField = () => {
    const nextIndex = fields.length + 1;
    setFields((prev) => [
      ...prev,
      {
        key: `f_${Date.now()}_${nextIndex}`,
        name: `column_${nextIndex}`,
        type: 'city',
      },
    ]);
  };

  const updateField = (
    key: string,
    patch: Partial<Pick<SchemaField, 'name' | 'type'>>
  ) => {
    setFields((prev) =>
      prev.map((f) => (f.key === key ? { ...f, ...patch } : f))
    );
  };

  const removeField = (key: string) => {
    setFields((prev) => prev.filter((f) => f.key !== key));
  };

  const handleReset = () => {
    setFields(DEFAULT_FIELDS);
    setRowCount(15);
    setTableName('mock_orders');
  };

  const downloadFilename =
    format === 'json'
      ? 'mock-data.json'
      : format === 'csv'
        ? 'mock-data.csv'
        : `${escapeSqlIdentifier(tableName)}.sql`;

  const downloadMimeType =
    format === 'json'
      ? 'application/json;charset=utf-8'
      : format === 'csv'
        ? 'text/csv;charset=utf-8'
        : 'application/sql;charset=utf-8';

  const outputTitle =
    format === 'json'
      ? t(`ผลลัพธ์ JSON (${rows.length} แถว)`, `JSON Output (${rows.length} rows)`)
      : format === 'csv'
        ? t(`ผลลัพธ์ CSV (${rows.length} แถว)`, `CSV Output (${rows.length} rows)`)
        : t(`ผลลัพธ์ SQL INSERT (${rows.length} แถว)`, `SQL INSERT Output (${rows.length} rows)`);

  return (
    <ToolWorkspace
      tool={tool}
      inputTitle={t('กำหนดโครงสร้างฟิลด์ (Schema)', 'Schema & Generator Settings')}
      outputTitle={outputTitle}
      outputValue={output}
      downloadFilename={downloadFilename}
      downloadMimeType={downloadMimeType}
      toolbar={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[var(--ink-2)]">
              รูปแบบส่งออก:
            </span>
            <div className="inline-flex rounded-lg border border-[var(--edge)] bg-[var(--field)] p-0.5">
              {(
                [
                  { id: 'json', label: 'JSON' },
                  { id: 'csv', label: 'CSV' },
                  { id: 'sql', label: 'SQL INSERT' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFormat(opt.id)}
                  className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                    format === opt.id
                      ? 'jk-btn-primary'
                      : 'text-[var(--ink-3)] hover:text-[var(--ink)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {format === 'sql' && (
              <label className="ml-1 flex items-center gap-1.5 text-xs font-medium text-[var(--ink-2)]">
                <Database className="h-3.5 w-3.5 text-[var(--ink-3)]" />
                <span>ชื่อตาราง:</span>
                <input
                  type="text"
                  value={tableName}
                  onChange={(e) => setTableName(e.target.value)}
                  className="jk-input w-36 rounded-lg px-2.5 py-1 font-mono text-xs"
                />
              </label>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-medium text-[var(--ink-2)]">
                จำนวนแถว:
              </span>
              <input
                type="number"
                min={1}
                max={1000}
                value={rowCount}
                onChange={(e) =>
                  setRowCount(
                    Math.max(1, Math.min(1000, Number(e.target.value) || 1))
                  )
                }
                className="jk-input w-20 rounded-lg px-2.5 py-1 font-mono text-xs"
              />
              <div className="hidden items-center gap-1 sm:inline-flex">
                {[10, 50, 100, 500].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setRowCount(preset)}
                    className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold transition-colors ${
                      rowCount === preset
                        ? 'jk-btn-primary border-transparent'
                        : 'border-[var(--edge)] bg-[var(--surface-2)] text-[var(--ink-3)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSeed((s) => s + 137)}
              className="jk-btn-primary inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              สุ่มใหม่
            </button>
          </div>
        </div>
      }
      inputActions={
        <>
          <button
            type="button"
            onClick={addField}
            className="jk-btn-primary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            เพิ่มฟิลด์
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="jk-btn-secondary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            รีเซ็ต
          </button>
        </>
      }
      leftPane={
        <div className="flex flex-1 flex-col justify-between overflow-y-auto p-4">
          <div className="space-y-2.5">
            <div className="grid grid-cols-12 gap-2 px-1 text-[11px] font-semibold text-[var(--ink-4)]">
              <div className="col-span-5">ชื่อคอลัมน์</div>
              <div className="col-span-6">ประเภทข้อมูล</div>
              <div className="col-span-1 text-right" />
            </div>

            {fields.map((field) => (
              <div
                key={field.key}
                className="grid grid-cols-12 items-center gap-2 rounded-xl border border-[var(--edge)] bg-[var(--surface-2)]/50 p-2 transition-colors hover:border-[var(--edge-strong)]"
              >
                <div className="col-span-5">
                  <input
                    type="text"
                    value={field.name}
                    onChange={(e) =>
                      updateField(field.key, { name: e.target.value })
                    }
                    placeholder="column_name"
                    className="jk-input w-full rounded-lg px-2.5 py-1.5 font-mono text-xs"
                  />
                </div>
                <div className="col-span-6">
                  <select
                    value={field.type}
                    onChange={(e) =>
                      updateField(field.key, {
                        type: e.target.value as FieldType,
                      })
                    }
                    className="jk-input w-full rounded-lg px-2.5 py-1.5 text-xs"
                  >
                    {FIELD_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-span-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => removeField(field.key)}
                    disabled={fields.length <= 1}
                    className="rounded-lg p-1.5 text-[var(--ink-4)] transition-colors hover:bg-[var(--danger)]/15 hover:text-[var(--danger)] disabled:opacity-30"
                    aria-label={`ลบฟิลด์ ${field.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 rounded-xl border border-[var(--edge)] bg-[var(--surface-2)]/50 px-3.5 py-3 text-xs text-[var(--ink-3)]">
            สร้างข้อมูลได้สูงสุด{' '}
            <strong className="text-[var(--ink)]">1,000 แถว</strong>{' '}
            ภายในเครื่องทันที สลับรูปแบบ JSON, CSV และ SQL INSERT ได้โดยไม่เสีย Schema
          </div>
        </div>
      }
      rightPane={
        output ? (
          <pre className="h-full max-h-[540px] flex-1 overflow-auto bg-[var(--paper-2)]/60 p-4 font-mono text-xs leading-relaxed text-[var(--ink)]">
            <code>{output}</code>
          </pre>
        ) : (
          <div className="flex flex-1 items-center justify-center p-8 text-center text-xs text-[var(--ink-4)]">
            เพิ่มอย่างน้อย 1 ฟิลด์ด้านซ้ายเพื่อสร้างข้อมูลจำลอง
          </div>
        )
      }
    />
  );
}
