'use client';

import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  CheckCircle2,
  FileSpreadsheet,
  Repeat,
  Trash2,
  Upload,
} from 'lucide-react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { useLanguage } from '@/hooks/useLanguage';
import {
  convertCsvToJson,
  convertJsonToCsv,
  type CsvDelimiter,
} from '@/lib/csvUtils';

type Direction = 'csv-to-json' | 'json-to-csv';

const SAMPLE_CSV = `id,product,category,price,in_stock
1,คีย์บอร์ด Mechanical,อุปกรณ์คอม,2490.00,true
2,USB-C Hub 8-in-1,อุปกรณ์เสริม,890.50,true
3,จอภาพ 27 นิ้ว 4K,หน้าจอ,11900.00,false
4,เมาส์ไร้สาย Ergonomic,อุปกรณ์คอม,1590.00,true`;

const SAMPLE_JSON = `[
  {
    "id": 1,
    "product": "คีย์บอร์ด Mechanical",
    "category": "อุปกรณ์คอม",
    "price": 2490,
    "in_stock": true
  },
  {
    "id": 2,
    "product": "USB-C Hub 8-in-1",
    "category": "อุปกรณ์เสริม",
    "price": 890.5,
    "in_stock": true
  },
  {
    "id": 3,
    "product": "จอภาพ 27 นิ้ว 4K",
    "category": "หน้าจอ",
    "price": 11900,
    "in_stock": false
  }
]`;

export function CsvJsonConverter({
  tool,
  initialDirection = 'csv-to-json',
}: {
  tool: ToolItem;
  initialDirection?: Direction;
}) {
  const { t } = useLanguage();
  const [direction, setDirection] = useState<Direction>(initialDirection);
  const [input, setInput] = useState(
    initialDirection === 'csv-to-json' ? SAMPLE_CSV : SAMPLE_JSON
  );
  const [delimiter, setDelimiter] = useState<CsvDelimiter>(',');
  const [dynamicTyping, setDynamicTyping] = useState(true);
  const [prettyJson, setPrettyJson] = useState(true);
  const [trimHeaders, setTrimHeaders] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const result = useMemo(() => {
    if (direction === 'csv-to-json') {
      return convertCsvToJson(input, delimiter, {
        dynamicTyping,
        trimHeaders,
        pretty: prettyJson,
      });
    }
    return convertJsonToCsv(input, delimiter);
  }, [direction, input, delimiter, dynamicTyping, trimHeaders, prettyJson]);

  const handleDirectionChange = (next: Direction) => {
    if (next === direction) return;
    setDirection(next);
    if (!input.trim()) {
      setInput(next === 'csv-to-json' ? SAMPLE_CSV : SAMPLE_JSON);
    } else if (result.output && !result.error) {
      setInput(result.output);
    }
  };

  const handleSwapOutputToInput = () => {
    if (!result.output || result.error) return;
    const nextDirection: Direction =
      direction === 'csv-to-json' ? 'json-to-csv' : 'csv-to-json';
    setDirection(nextDirection);
    setInput(result.output);
  };

  const handleLoadSample = () => {
    setInput(direction === 'csv-to-json' ? SAMPLE_CSV : SAMPLE_JSON);
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setInput(reader.result);
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const isCsvToJson = direction === 'csv-to-json';
  const downloadFilename = isCsvToJson
    ? 'converted.json'
    : delimiter === '\t'
      ? 'converted.tsv'
      : 'converted.csv';
  const downloadMimeType = isCsvToJson
    ? 'application/json;charset=utf-8'
    : 'text/csv;charset=utf-8';

  return (
    <ToolWorkspace
      tool={tool}
      inputTitle={
        isCsvToJson
          ? t('ข้อมูล CSV ต้นทาง', 'CSV Input')
          : t('ข้อมูล JSON ต้นทาง', 'JSON Input')
      }
      outputTitle={
        isCsvToJson
          ? t('ผลลัพธ์ JSON', 'JSON Output')
          : t('ผลลัพธ์ CSV', 'CSV Output')
      }
      outputValue={result.output}
      downloadFilename={downloadFilename}
      downloadMimeType={downloadMimeType}
      toolbar={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-[var(--edge)] bg-[var(--field)] p-0.5">
              <button
                type="button"
                onClick={() => handleDirectionChange('csv-to-json')}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                  isCsvToJson
                    ? 'jk-btn-primary'
                    : 'text-[var(--ink-3)] hover:text-[var(--ink)]'
                }`}
              >
                CSV → JSON
              </button>
              <button
                type="button"
                onClick={() => handleDirectionChange('json-to-csv')}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                  !isCsvToJson
                    ? 'jk-btn-primary'
                    : 'text-[var(--ink-3)] hover:text-[var(--ink)]'
                }`}
              >
                JSON → CSV
              </button>
            </div>

            <button
              type="button"
              onClick={handleSwapOutputToInput}
              disabled={!result.output || Boolean(result.error)}
              className="jk-btn-secondary inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium disabled:opacity-40"
              title="สลับผลลัพธ์มาเป็นข้อมูลนำเข้าและเปลี่ยนทิศทางการแปลง"
            >
              <Repeat className="h-3.5 w-3.5" />
              สลับฝั่ง
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-medium text-[var(--ink-2)]">
                ตัวคั่นคอลัมน์:
              </span>
              <div className="inline-flex rounded-lg border border-[var(--edge)] bg-[var(--field)] p-0.5">
                {(
                  [
                    { value: ',', label: 'จุลภาค (,)' },
                    { value: ';', label: 'อัฒภาค (;)' },
                    { value: '\t', label: 'แท็บ (\\t)' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => setDelimiter(opt.value)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      delimiter === opt.value
                        ? 'bg-[var(--surface-2)] text-[var(--ink)]'
                        : 'text-[var(--ink-3)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {isCsvToJson && (
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[var(--ink-2)]">
                  <input
                    type="checkbox"
                    checked={dynamicTyping}
                    onChange={(e) => setDynamicTyping(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[var(--cat)]"
                  />
                  แยกชนิดตัวเลข/บูลีน
                </label>
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[var(--ink-2)]">
                  <input
                    type="checkbox"
                    checked={prettyJson}
                    onChange={(e) => setPrettyJson(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[var(--cat)]"
                  />
                  จัดหน้าสวย
                </label>
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[var(--ink-2)]">
                  <input
                    type="checkbox"
                    checked={trimHeaders}
                    onChange={(e) => setTrimHeaders(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[var(--cat)]"
                  />
                  ตัดช่องว่างหัวตาราง
                </label>
              </div>
            )}
          </div>
        </div>
      }
      banner={
        !input.trim() ? null : result.error ? (
          <div className="flex items-center gap-2 rounded-xl border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-4 py-2.5 text-xs text-[var(--danger)]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{result.error}</span>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--success)]/35 bg-[var(--success)]/10 px-4 py-2.5 text-xs text-[var(--success)]">
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="h-4 w-4" />
              <span>แปลงข้อมูลสำเร็จ {result.count} รายการ</span>
            </div>
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--ink-2)]">
              <ArrowLeftRight className="h-3 w-3" />
              {isCsvToJson ? 'CSV → JSON' : 'JSON → CSV'}
            </span>
          </div>
        )
      }
      inputActions={
        <>
          <input
            ref={fileInputRef}
            type="file"
            accept={
              isCsvToJson
                ? '.csv,.tsv,text/csv,text/plain'
                : '.json,application/json,text/plain'
            }
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="jk-btn-secondary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium"
          >
            <Upload className="h-3.5 w-3.5" />
            อัปโหลด
          </button>
          <button
            type="button"
            onClick={handleLoadSample}
            className="jk-btn-secondary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            ตัวอย่าง
          </button>
          <button
            type="button"
            onClick={() => setInput('')}
            disabled={!input}
            className="jk-btn-secondary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium hover:border-[var(--danger)]/50 hover:text-[var(--danger)] disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            ล้าง
          </button>
        </>
      }
      leftPane={
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          spellCheck={false}
          placeholder={
            isCsvToJson
              ? 'วางข้อมูล CSV พร้อมหัวคอลัมน์ที่นี่...'
              : 'วาง JSON Array ของออบเจกต์ที่นี่...'
          }
          className="h-full min-h-[460px] w-full flex-1 resize-none bg-[var(--field)] p-4 font-mono text-xs leading-relaxed text-[var(--ink)] placeholder:text-[var(--ink-4)] focus:outline-none"
        />
      }
      rightPane={
        result.output ? (
          <pre className="h-full max-h-[540px] flex-1 overflow-auto bg-[var(--paper-2)]/60 p-4 font-mono text-xs leading-relaxed text-[var(--ink)]">
            <code>{result.output}</code>
          </pre>
        ) : (
          <div className="flex flex-1 items-center justify-center p-8 text-center text-xs text-[var(--ink-4)]">
            {input.trim()
              ? 'ไม่สามารถแปลงข้อมูลนี้ได้ โปรดตรวจสอบข้อความแจ้งเตือนด้านบน'
              : 'วางหรืออัปโหลดข้อมูลด้านซ้ายเพื่อแปลงทันที'}
          </div>
        )
      }
    />
  );
}
