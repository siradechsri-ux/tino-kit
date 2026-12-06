'use client';

import { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, FileCode2, Trash2 } from 'lucide-react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { useLanguage } from '@/hooks/useLanguage';
import { parseJsonWithDetails } from '@/lib/jsonUtils';

export type JsonTransformMode =
  | 'sort-keys'
  | 'flatten'
  | 'unflatten'
  | 'escape'
  | 'unescape'
  | 'schema';

const SAMPLES: Record<JsonTransformMode, string> = {
  'sort-keys': `{\n  "zeta": 1,\n  "alpha": {\n    "d": 4,\n    "b": 2,\n    "a": 1\n  },\n  "middle": [\n    { "z": true, "a": false }\n  ]\n}`,
  flatten: `{\n  "user": {\n    "id": 101,\n    "profile": {\n      "name": "Narin",\n      "city": "Bangkok"\n    },\n    "roles": ["admin", "editor"]\n  }\n}`,
  unflatten: `{\n  "user.id": 101,\n  "user.profile.name": "Narin",\n  "user.profile.city": "Bangkok",\n  "user.roles.0": "admin",\n  "user.roles.1": "editor"\n}`,
  escape: `Hello "World"!\nLine 2 with\ttab and \\backslash\\`,
  unescape: `"Hello \\"World\\"!\\nLine 2 with\\ttab and \\\\backslash\\\\"`,
  schema: `{\n  "id": 101,\n  "name": "Narin",\n  "email": "narin@example.com",\n  "createdAt": "2026-12-06T10:30:00Z",\n  "active": true,\n  "tags": ["data", "json"],\n  "profile": {\n    "age": 28,\n    "website": "https://example.com"\n  }\n}`,
};

function sortKeysDeep(value: unknown, desc: boolean): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => sortKeysDeep(item, desc));
  }
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>).sort(
      ([a], [b]) => (desc ? b.localeCompare(a) : a.localeCompare(b))
    );
    const out: Record<string, unknown> = {};
    for (const [k, v] of entries) {
      out[k] = sortKeysDeep(v, desc);
    }
    return out;
  }
  return value;
}

function flattenDeep(
  value: unknown,
  delimiter: string,
  prefix = '',
  out: Record<string, unknown> = {}
): Record<string, unknown> {
  if (Array.isArray(value)) {
    if (value.length === 0 && prefix) {
      out[prefix] = [];
    } else {
      value.forEach((item, idx) => {
        const key = prefix ? `${prefix}${delimiter}${idx}` : String(idx);
        flattenDeep(item, delimiter, key, out);
      });
    }
  } else if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>);
    if (entries.length === 0 && prefix) {
      out[prefix] = {};
    } else {
      for (const [k, v] of entries) {
        const key = prefix ? `${prefix}${delimiter}${k}` : k;
        flattenDeep(v, delimiter, key, out);
      }
    }
  } else if (prefix) {
    out[prefix] = value;
  }
  return out;
}

function unflattenDeep(
  obj: Record<string, unknown>,
  delimiter: string
): unknown {
  const root: Record<string, unknown> = {};
  for (const [flatKey, val] of Object.entries(obj)) {
    const parts = flatKey.split(delimiter).filter(Boolean);
    let curr: Record<string, unknown> | unknown[] = root;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const nextPart = parts[i + 1];
      const isLast = i === parts.length - 1;
      const nextIsIndex = nextPart !== undefined && /^\d+$/.test(nextPart);

      if (isLast) {
        (curr as Record<string, unknown>)[part] = val;
      } else {
        const record = curr as Record<string, unknown>;
        if (record[part] === undefined || typeof record[part] !== 'object') {
          record[part] = nextIsIndex ? [] : {};
        }
        curr = record[part] as Record<string, unknown> | unknown[];
      }
    }
  }
  return root;
}

function inferJsonSchema(value: unknown): Record<string, unknown> {
  if (value === null) return { type: 'null' };
  if (Array.isArray(value)) {
    if (value.length === 0) return { type: 'array', items: {} };
    const first = inferJsonSchema(value[0]);
    return { type: 'array', items: first };
  }
  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>);
    const properties: Record<string, unknown> = {};
    const required: string[] = [];
    for (const [k, v] of entries) {
      properties[k] = inferJsonSchema(v);
      if (v !== null && v !== undefined) required.push(k);
    }
    return {
      type: 'object',
      properties,
      required,
      additionalProperties: false,
    };
  }
  if (typeof value === 'string') {
    const schema: Record<string, unknown> = { type: 'string' };
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) schema.format = 'email';
    else if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value))
      schema.format = 'date-time';
    else if (/^\d{4}-\d{2}-\d{2}$/.test(value)) schema.format = 'date';
    else if (/^https?:\/\//.test(value)) schema.format = 'uri';
    return schema;
  }
  if (typeof value === 'number') {
    return { type: Number.isInteger(value) ? 'integer' : 'number' };
  }
  if (typeof value === 'boolean') return { type: 'boolean' };
  return {};
}

export function JsonTransformTools({
  tool,
  mode,
}: {
  tool: ToolItem;
  mode: JsonTransformMode;
}) {
  const { t } = useLanguage();
  const [input, setInput] = useState(SAMPLES[mode]);
  const [sortDesc, setSortDesc] = useState(false);
  const [delimiter, setDelimiter] = useState('.');

  const result = useMemo(() => {
    if (!input.trim()) return { output: '', error: '' };

    if (mode === 'escape') {
      return { output: JSON.stringify(input), error: '' };
    }

    if (mode === 'unescape') {
      try {
        const trimmed = input.trim();
        const candidate = trimmed.startsWith('"')
          ? trimmed
          : `"${trimmed.replace(/"/g, '\\"')}"`;
        const parsed: unknown = JSON.parse(candidate);
        if (typeof parsed !== 'string') {
          return {
            output: JSON.stringify(parsed, null, 2),
            error: '',
          };
        }
        return { output: parsed, error: '' };
      } catch (err) {
        return {
          output: '',
          error: err instanceof Error ? err.message : 'Invalid JSON string',
        };
      }
    }

    const parsed = parseJsonWithDetails(input);
    if (!parsed.ok || parsed.data === undefined) {
      return {
        output: '',
        error: parsed.error
          ? `${t('บรรทัด', 'Line')} ${parsed.error.line}, ${t('คอลัมน์', 'Col')} ${parsed.error.column}: ${parsed.error.message}`
          : 'Invalid JSON',
      };
    }

    if (mode === 'sort-keys') {
      return {
        output: JSON.stringify(sortKeysDeep(parsed.data, sortDesc), null, 2),
        error: '',
      };
    }

    if (mode === 'flatten') {
      const flat = flattenDeep(parsed.data, delimiter || '.');
      return { output: JSON.stringify(flat, null, 2), error: '' };
    }

    if (mode === 'unflatten') {
      if (
        typeof parsed.data !== 'object' ||
        parsed.data === null ||
        Array.isArray(parsed.data)
      ) {
        return {
          output: '',
          error: t(
            'ข้อมูลต้องเป็น JSON Object แบบชั้นเดียว',
            'Input must be a flat JSON object.'
          ),
        };
      }
      const nested = unflattenDeep(
        parsed.data as Record<string, unknown>,
        delimiter || '.'
      );
      return { output: JSON.stringify(nested, null, 2), error: '' };
    }

    const schema = {
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      title: 'GeneratedSchema',
      ...inferJsonSchema(parsed.data),
    };
    return { output: JSON.stringify(schema, null, 2), error: '' };
  }, [input, mode, sortDesc, delimiter, t]);

  return (
    <ToolWorkspace
      tool={tool}
      inputTitle={
        mode === 'escape'
          ? t('ข้อความต้นทาง', 'Raw Text Input')
          : t('ข้อมูล JSON นำเข้า', 'JSON Input')
      }
      outputTitle={
        mode === 'schema'
          ? 'JSON Schema (Draft 2020-12)'
          : mode === 'unescape'
            ? t('ข้อความที่ถอดรหัสแล้ว', 'Unescaped Text')
            : t('ผลลัพธ์ JSON', 'Transformed Output')
      }
      outputValue={result.output}
      downloadFilename={
        mode === 'schema'
          ? 'schema.json'
          : mode === 'unescape'
            ? 'unescaped.txt'
            : `${mode}.json`
      }
      downloadMimeType={
        mode === 'unescape'
          ? 'text/plain;charset=utf-8'
          : 'application/json;charset=utf-8'
      }
      toolbar={
        mode === 'sort-keys' || mode === 'flatten' || mode === 'unflatten' ? (
          <div className="flex flex-wrap items-center gap-3">
            {mode === 'sort-keys' && (
              <div className="inline-flex rounded-lg border border-[var(--edge)] bg-[var(--field)] p-0.5">
                <button
                  type="button"
                  onClick={() => setSortDesc(false)}
                  className={`rounded-md px-3 py-1 text-xs font-semibold ${
                    !sortDesc ? 'jk-btn-primary' : 'text-[var(--ink-3)]'
                  }`}
                >
                  A → Z
                </button>
                <button
                  type="button"
                  onClick={() => setSortDesc(true)}
                  className={`rounded-md px-3 py-1 text-xs font-semibold ${
                    sortDesc ? 'jk-btn-primary' : 'text-[var(--ink-3)]'
                  }`}
                >
                  Z → A
                </button>
              </div>
            )}
            {(mode === 'flatten' || mode === 'unflatten') && (
              <label className="flex items-center gap-2 text-xs font-medium text-[var(--ink-2)]">
                <span>{t('ตัวคั่นเส้นทาง (Delimiter):', 'Path Delimiter:')}</span>
                <input
                  type="text"
                  value={delimiter}
                  onChange={(e) => setDelimiter(e.target.value)}
                  className="jk-input w-16 rounded-lg px-2 py-1 text-center font-mono text-xs"
                />
              </label>
            )}
          </div>
        ) : undefined
      }
      banner={
        !input.trim() ? null : result.error ? (
          <div className="flex items-center gap-2 rounded-xl border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-4 py-2.5 text-xs text-[var(--danger)]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span className="font-mono">{result.error}</span>
          </div>
        ) : (
          <div className="flex items-center gap-2 rounded-xl border border-[var(--success)]/35 bg-[var(--success)]/10 px-4 py-2.5 text-xs font-semibold text-[var(--success)]">
            <CheckCircle2 className="h-4 w-4" />
            <span>{t('ประมวลผลสำเร็จ', 'Transformed successfully')}</span>
          </div>
        )
      }
      inputActions={
        <>
          <button
            type="button"
            onClick={() => setInput(SAMPLES[mode])}
            className="jk-btn-secondary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs"
          >
            <FileCode2 className="h-3.5 w-3.5" />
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
        result.output ? (
          <pre className="h-full max-h-[540px] flex-1 overflow-auto bg-[var(--paper-2)]/60 p-4 font-mono text-xs leading-relaxed text-[var(--ink)]">
            <code>{result.output}</code>
          </pre>
        ) : (
          <div className="flex flex-1 items-center justify-center p-8 text-xs text-[var(--ink-4)]">
            {t('รอข้อมูลที่ถูกต้องด้านซ้าย', 'Waiting for valid input on the left')}
          </div>
        )
      }
    />
  );
}
