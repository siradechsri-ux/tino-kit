'use client';

import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileJson,
  Trash2,
  Upload,
} from 'lucide-react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { useLanguage } from '@/hooks/useLanguage';
import {
  formatJson,
  getJsonStats,
  jsonToTypeScript,
  minifyJson,
  parseJsonWithDetails,
} from '@/lib/jsonUtils';

type JsonMode = 'beautify2' | 'beautify4' | 'minify' | 'typescript';

const SAMPLE_JSON = `{
  "service": "Data Tools Hub",
  "version": "1.0.0",
  "clientOnly": true,
  "users": [
    {
      "id": 101,
      "name": "นรินทร์ ชัยวัฒน์",
      "email": "narin@example.com",
      "role": "analyst",
      "active": true,
      "tags": ["csv", "json"]
    },
    {
      "id": 102,
      "name": "มายา ลิน",
      "email": "maya@example.com",
      "role": "engineer",
      "active": false,
      "nickname": "เมย์",
      "tags": ["sql", "typescript"]
    }
  ],
  "meta": {
    "generatedAt": "2026-12-06T10:30:00Z",
    "maxRows": 1000
  }
}`;

export function JsonFormatter({
  tool,
  initialMode = 'beautify2',
}: {
  tool: ToolItem;
  initialMode?: JsonMode;
}) {
  const { t } = useLanguage();
  const [input, setInput] = useState(SAMPLE_JSON);
  const [mode, setMode] = useState<JsonMode>(initialMode);
  const [rootTypeName, setRootTypeName] = useState('RootObject');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const parsed = useMemo(() => parseJsonWithDetails(input), [input]);

  const stats = useMemo(() => {
    if (!parsed.ok || parsed.data === undefined) return null;
    return getJsonStats(input, parsed.data);
  }, [input, parsed]);

  const output = useMemo(() => {
    if (!input.trim() || !parsed.ok || parsed.data === undefined) return '';
    if (mode === 'beautify2') return formatJson(parsed.data, 2);
    if (mode === 'beautify4') return formatJson(parsed.data, 4);
    if (mode === 'minify') return minifyJson(parsed.data);
    return jsonToTypeScript(parsed.data, rootTypeName);
  }, [input, parsed, mode, rootTypeName]);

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

  const downloadFilename =
    mode === 'typescript'
      ? `${(rootTypeName || 'types').replace(/[^a-zA-Z0-9_-]/g, '') || 'types'}.ts`
      : mode === 'minify'
        ? 'minified.json'
        : 'formatted.json';

  const downloadMimeType =
    mode === 'typescript'
      ? 'text/typescript;charset=utf-8'
      : 'application/json;charset=utf-8';

  const outputTitle =
    mode === 'typescript'
      ? t('ผลลัพธ์ TypeScript Interfaces', 'TypeScript Interfaces')
      : mode === 'minify'
        ? t('ผลลัพธ์ JSON แบบบีบอัด (Minify)', 'Minified JSON')
        : mode === 'beautify4'
          ? t('ผลลัพธ์ JSON (4 ช่องว่าง)', 'Formatted JSON (4 Spaces)')
          : t('ผลลัพธ์ JSON (2 ช่องว่าง)', 'Formatted JSON (2 Spaces)');

  const lineCount = input ? input.split('\n').length : 0;

  return (
    <ToolWorkspace
      tool={tool}
      inputTitle={t(`ข้อมูล JSON (${lineCount} บรรทัด)`, `JSON Input (${lineCount} lines)`)}
      outputTitle={outputTitle}
      outputValue={output}
      downloadFilename={downloadFilename}
      downloadMimeType={downloadMimeType}
      toolbar={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'beautify2', label: t('จัดหน้า (2 ช่องว่าง)', 'Beautify (2 spaces)') },
                { id: 'beautify4', label: t('จัดหน้า (4 ช่องว่าง)', 'Beautify (4 spaces)') },
                { id: 'minify', label: t('บีบอัด (Minify)', 'Minify') },
                { id: 'typescript', label: t('แปลงเป็น TypeScript', 'To TypeScript') },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setMode(item.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  mode === item.id
                    ? 'jk-btn-primary shadow-2xs'
                    : 'bg-[var(--surface-2)] text-[var(--ink-2)] hover:text-[var(--ink)]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {mode === 'typescript' && (
            <label className="flex items-center gap-2 text-xs font-medium text-[var(--ink-2)]">
              <span>{t('ชื่อ Interface หลัก:', 'Root Interface:')}</span>
              <input
                type="text"
                value={rootTypeName}
                onChange={(e) => setRootTypeName(e.target.value)}
                placeholder="RootObject"
                className="jk-input w-36 rounded-lg px-2.5 py-1 font-mono text-xs"
              />
            </label>
          )}
        </div>
      }
      banner={
        !input.trim() ? null : parsed.ok && stats ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--success)]/35 bg-[var(--success)]/10 px-4 py-2.5 text-xs text-[var(--success)]">
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="h-4 w-4" />
              <span>{t('รูปแบบ JSON ถูกต้อง', 'Valid JSON')}</span>
            </div>
            <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-[var(--ink-2)]">
              <span>{t('ชนิดหลัก', 'Root')}: {stats.rootType}</span>
              <span>•</span>
              <span>{t('จำนวนคีย์', 'Keys')}: {stats.totalKeys}</span>
              <span>•</span>
              <span>{t('ความลึก', 'Depth')}: {stats.maxDepth}</span>
              <span>•</span>
              <span>{t('ขนาด', 'Size')}: {stats.byteSize.toLocaleString()} B</span>
            </div>
          </div>
        ) : parsed.error ? (
          <div className="rounded-xl border border-[var(--danger)]/40 bg-[var(--danger)]/10 p-4 text-xs text-[var(--danger)]">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 font-bold">
                  <span>{t('พบข้อผิดพลาด JSON Syntax Error', 'JSON Syntax Error')}</span>
                  <span className="rounded-md bg-[var(--danger)]/20 px-2 py-0.5 font-mono text-[11px]">
                    {t('บรรทัด', 'Line')} {parsed.error.line}, {t('คอลัมน์', 'Column')} {parsed.error.column}
                  </span>
                </div>
                <p className="font-mono text-[11px] text-[var(--ink-2)]">
                  {parsed.error.message}
                </p>
                {parsed.error.lineText !== undefined && (
                  <pre className="mt-2 overflow-x-auto rounded-lg border border-[var(--danger)]/30 bg-[var(--field)] p-2.5 font-mono text-[11px] text-[var(--ink)]">
                    <code>
                      {`${String(parsed.error.line).padStart(3, ' ')} | ${parsed.error.lineText}\n`}
                      {`    | ${' '.repeat(Math.max(0, parsed.error.column - 1))}^`}
                    </code>
                  </pre>
                )}
              </div>
            </div>
          </div>
        ) : null
      }
      inputActions={
        <>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json,text/plain"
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
            onClick={() => setInput(SAMPLE_JSON)}
            className="jk-btn-secondary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium"
          >
            <FileJson className="h-3.5 w-3.5" />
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
          placeholder="วางข้อความ JSON ที่นี่ หรือกดปุ่มอัปโหลดเพื่อเปิดไฟล์ .json..."
          className="h-full min-h-[460px] w-full flex-1 resize-none bg-[var(--field)] p-4 font-mono text-xs leading-relaxed text-[var(--ink)] placeholder:text-[var(--ink-4)] focus:outline-none"
        />
      }
      rightPane={
        output ? (
          <pre className="h-full max-h-[540px] flex-1 overflow-auto bg-[var(--paper-2)]/60 p-4 font-mono text-xs leading-relaxed text-[var(--ink)]">
            <code>{output}</code>
          </pre>
        ) : (
          <div className="flex flex-1 items-center justify-center p-8 text-center text-xs text-[var(--ink-4)]">
            {input.trim()
              ? 'กรุณาแก้ไขจุดที่ Syntax Error ด้านซ้ายเพื่อดูผลลัพธ์'
              : 'วางหรืออัปโหลดข้อมูล JSON ด้านซ้ายเพื่อดูผลลัพธ์ทันที'}
          </div>
        )
      }
    />
  );
}
