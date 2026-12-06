'use client';

import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  FileJson,
  Search,
  Trash2,
} from 'lucide-react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { useLanguage } from '@/hooks/useLanguage';
import { parseJsonWithDetails } from '@/lib/jsonUtils';
import { copyToClipboard } from '@/lib/downloadFile';

const SAMPLE_STORE = `{
  "store": {
    "name": "Tino Bookshop",
    "book": [
      { "category": "reference", "author": "Nigel Rees", "title": "Sayings of the Century", "price": 8.95 },
      { "category": "fiction", "author": "Evelyn Waugh", "title": "Sword of Honour", "price": 12.99 },
      { "category": "fiction", "author": "Herman Melville", "title": "Moby Dick", "price": 8.99 },
      { "category": "fiction", "author": "J. R. R. Tolkien", "title": "The Lord of the Rings", "price": 22.99 }
    ],
    "bicycle": {
      "color": "red",
      "price": 19.95
    }
  }
}`;

/**
 * Pure TypeScript JSONPath evaluator supporting:
 * $, .key, ['key'], [index], [*], ..key (recursive descent), and [?(@.field op value)] filters.
 */
function evaluateJsonPath(root: unknown, expr: string): unknown[] {
  const path = expr.trim();
  if (!path || path === '$') return [root];
  if (!path.startsWith('$')) {
    throw new Error('JSONPath expression must start with "$"');
  }

  let current: unknown[] = [root];
  let i = 1;

  const collectRecursive = (node: unknown, key: string, acc: unknown[]) => {
    if (Array.isArray(node)) {
      for (const item of node) collectRecursive(item, key, acc);
    } else if (node !== null && typeof node === 'object') {
      const rec = node as Record<string, unknown>;
      if (key === '*') {
        for (const v of Object.values(rec)) acc.push(v);
      } else if (key in rec) {
        acc.push(rec[key]);
      }
      for (const v of Object.values(rec)) collectRecursive(v, key, acc);
    }
  };

  while (i < path.length) {
    if (path.startsWith('..', i)) {
      i += 2;
      const match = path.slice(i).match(/^([a-zA-Z0-9_$-]+|\*)/);
      if (!match) throw new Error(`Invalid recursive descent at position ${i}`);
      const key = match[1];
      i += key.length;
      const next: unknown[] = [];
      for (const item of current) collectRecursive(item, key, next);
      current = next;
    } else if (path[i] === '.') {
      i += 1;
      const match = path.slice(i).match(/^([a-zA-Z0-9_$-]+|\*)/);
      if (!match) throw new Error(`Expected property name after '.' at ${i}`);
      const key = match[1];
      i += key.length;
      const next: unknown[] = [];
      for (const item of current) {
        if (item !== null && typeof item === 'object' && !Array.isArray(item)) {
          const rec = item as Record<string, unknown>;
          if (key === '*') next.push(...Object.values(rec));
          else if (key in rec) next.push(rec[key]);
        }
      }
      current = next;
    } else if (path[i] === '[') {
      const end = path.indexOf(']', i);
      if (end === -1) throw new Error('Unclosed "[" bracket');
      const token = path.slice(i + 1, end).trim();
      i = end + 1;

      const next: unknown[] = [];
      if (token === '*') {
        for (const item of current) {
          if (Array.isArray(item)) next.push(...item);
          else if (item !== null && typeof item === 'object')
            next.push(...Object.values(item as Record<string, unknown>));
        }
      } else if (/^-?\d+$/.test(token)) {
        const idx = Number(token);
        for (const item of current) {
          if (Array.isArray(item)) {
            const actual = idx < 0 ? item.length + idx : idx;
            if (actual >= 0 && actual < item.length) next.push(item[actual]);
          }
        }
      } else if (
        (token.startsWith("'") && token.endsWith("'")) ||
        (token.startsWith('"') && token.endsWith('"'))
      ) {
        const key = token.slice(1, -1);
        for (const item of current) {
          if (item !== null && typeof item === 'object' && !Array.isArray(item)) {
            const rec = item as Record<string, unknown>;
            if (key in rec) next.push(rec[key]);
          }
        }
      } else if (token.startsWith('?(') && token.endsWith(')')) {
        const cond = token.slice(2, -1).trim();
        const filterMatch = cond.match(
          /^@\.([a-zA-Z0-9_$-]+)\s*(==|!=|<=|>=|<|>)\s*(.+)$/
        );
        if (!filterMatch) {
          throw new Error(`Unsupported filter syntax: ${cond}`);
        }
        const [, field, op, rawVal] = filterMatch;
        const parsedVal: unknown = /^['"].*['"]$/.test(rawVal.trim())
          ? rawVal.trim().slice(1, -1)
          : rawVal.trim() === 'true'
            ? true
            : rawVal.trim() === 'false'
              ? false
              : Number(rawVal.trim());

        const test = (lhs: unknown) => {
          if (op === '==') return lhs == parsedVal;
          if (op === '!=') return lhs != parsedVal;
          if (typeof lhs === 'number' && typeof parsedVal === 'number') {
            if (op === '<') return lhs < parsedVal;
            if (op === '<=') return lhs <= parsedVal;
            if (op === '>') return lhs > parsedVal;
            if (op === '>=') return lhs >= parsedVal;
          }
          return false;
        };

        for (const item of current) {
          if (Array.isArray(item)) {
            for (const elem of item) {
              if (elem !== null && typeof elem === 'object') {
                if (test((elem as Record<string, unknown>)[field])) {
                  next.push(elem);
                }
              }
            }
          }
        }
      } else {
        throw new Error(`Unsupported bracket selector: [${token}]`);
      }
      current = next;
    } else {
      throw new Error(`Unexpected token "${path[i]}" at position ${i}`);
    }
  }

  return current;
}

function JsonTreeNode({
  name,
  value,
  path,
  depth,
  searchTerm,
  defaultExpanded,
  onCopyPath,
  copiedPath,
}: {
  name: string;
  value: unknown;
  path: string;
  depth: number;
  searchTerm: string;
  defaultExpanded: boolean;
  onCopyPath: (p: string) => void;
  copiedPath: string | null;
}) {
  const [open, setOpen] = useState(defaultExpanded || depth < 2);
  const isObject = value !== null && typeof value === 'object';
  const isArr = Array.isArray(value);
  const entries = isObject
    ? isArr
      ? (value as unknown[]).map((v, idx) => [String(idx), v] as const)
      : Object.entries(value as Record<string, unknown>)
    : [];

  const q = searchTerm.trim().toLowerCase();
  const isMatch =
    q &&
    (name.toLowerCase().includes(q) ||
      (!isObject && String(value).toLowerCase().includes(q)));

  return (
    <div className="font-mono text-xs leading-relaxed">
      <div
        className={`group flex items-center gap-1.5 rounded-md px-1.5 py-0.5 hover:bg-[var(--hover)] ${
          isMatch ? 'bg-[var(--cat)]/20' : ''
        }`}
      >
        {isObject ? (
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            className="text-[var(--ink-3)] hover:text-[var(--ink)]"
          >
            {open ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
          </button>
        ) : (
          <span className="inline-block w-3.5" />
        )}

        <span className="font-semibold text-[var(--cat)]">{name}</span>
        <span className="text-[var(--ink-4)]">:</span>

        {isObject ? (
          <span className="text-[var(--ink-3)]">
            {isArr ? `Array(${entries.length})` : `Object{${entries.length}}`}
          </span>
        ) : typeof value === 'string' ? (
          <span className="truncate text-[#86bfa1]">&quot;{value}&quot;</span>
        ) : typeof value === 'number' ? (
          <span className="text-[#8ea2ff]">{String(value)}</span>
        ) : typeof value === 'boolean' ? (
          <span className="text-[#d9c06a]">{String(value)}</span>
        ) : (
          <span className="italic text-[var(--ink-4)]">null</span>
        )}

        <button
          type="button"
          onClick={() => onCopyPath(path)}
          className="ml-auto opacity-0 transition-opacity group-hover:opacity-100 text-[var(--ink-4)] hover:text-[var(--ink)]"
          title={`Copy path: ${path}`}
        >
          {copiedPath === path ? (
            <Check className="h-3 w-3 text-[var(--success)]" />
          ) : (
            <Copy className="h-3 w-3" />
          )}
        </button>
      </div>

      {isObject && open && (
        <div className="ml-4 border-l border-[var(--edge)] pl-2">
          {entries.map(([k, v]) => {
            const childPath = isArr ? `${path}[${k}]` : `${path}.${k}`;
            return (
              <JsonTreeNode
                key={childPath}
                name={isArr ? `[${k}]` : k}
                value={v}
                path={childPath}
                depth={depth + 1}
                searchTerm={searchTerm}
                defaultExpanded={defaultExpanded}
                onCopyPath={onCopyPath}
                copiedPath={copiedPath}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

export function JsonViewerAndPath({
  tool,
  mode,
}: {
  tool: ToolItem;
  mode: 'viewer' | 'path';
}) {
  const { t } = useLanguage();
  const [input, setInput] = useState(SAMPLE_STORE);
  const [searchTerm, setSearchTerm] = useState('');
  const [expandAllKey, setExpandAllKey] = useState(0);
  const [expandAll, setExpandAll] = useState(true);
  const [jsonPath, setJsonPath] = useState('$.store.book[*].title');
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  const parsed = useMemo(() => parseJsonWithDetails(input), [input]);

  const pathResult = useMemo(() => {
    if (mode !== 'path' || !parsed.ok || parsed.data === undefined) {
      return { matches: [] as unknown[], output: '', error: '' };
    }
    try {
      const matches = evaluateJsonPath(parsed.data, jsonPath);
      return {
        matches,
        output: JSON.stringify(matches, null, 2),
        error: '',
      };
    } catch (err) {
      return {
        matches: [],
        output: '',
        error: err instanceof Error ? err.message : 'Invalid JSONPath',
      };
    }
  }, [mode, parsed, jsonPath]);

  const formattedJson = useMemo(() => {
    if (!parsed.ok || parsed.data === undefined) return '';
    return JSON.stringify(parsed.data, null, 2);
  }, [parsed]);

  const handleCopyPath = async (p: string) => {
    const ok = await copyToClipboard(p);
    if (ok) {
      setCopiedPath(p);
      setTimeout(() => setCopiedPath(null), 1400);
    }
  };

  return (
    <ToolWorkspace
      tool={tool}
      inputTitle={t('ข้อมูล JSON ต้นฉบับ', 'JSON Document')}
      outputTitle={
        mode === 'viewer'
          ? t('โครงสร้าง JSON Tree (คลิกไอคอนคัดลอก Path)', 'Collapsible JSON Tree')
          : `${t('ผลลัพธ์ JSONPath', 'JSONPath Matches')} (${pathResult.matches.length})`
      }
      outputValue={mode === 'viewer' ? formattedJson : pathResult.output}
      downloadFilename={mode === 'viewer' ? 'tree.json' : 'jsonpath-result.json'}
      downloadMimeType="application/json;charset=utf-8"
      toolbar={
        mode === 'path' ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-bold text-[var(--cat)]">
              JSONPath:
            </span>
            <input
              type="text"
              value={jsonPath}
              onChange={(e) => setJsonPath(e.target.value)}
              placeholder="$.store.book[*].title"
              className="jk-input min-w-[240px] flex-1 rounded-lg px-3 py-1.5 font-mono text-xs"
            />
            <div className="flex flex-wrap gap-1">
              {[
                '$.store.book[*].title',
                '$.store.book[?(@.price < 10)]',
                '$..price',
                '$.store.book[0]',
              ].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setJsonPath(preset)}
                  className="jk-btn-secondary rounded-md px-2 py-1 font-mono text-[10px]"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="relative flex flex-1 items-center max-w-sm">
              <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[var(--ink-4)]" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={t('ค้นหาคีย์หรือค่าใน Tree...', 'Highlight key or value...')}
                className="jk-input w-full rounded-lg py-1.5 pr-3 pl-8 text-xs"
              />
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setExpandAll(true);
                  setExpandAllKey((k) => k + 1);
                }}
                className="jk-btn-secondary rounded-lg px-2.5 py-1 text-xs"
              >
                {t('ขยายทั้งหมด', 'Expand All')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setExpandAll(false);
                  setExpandAllKey((k) => k + 1);
                }}
                className="jk-btn-secondary rounded-lg px-2.5 py-1 text-xs"
              >
                {t('ย่อทั้งหมด', 'Collapse')}
              </button>
            </div>
          </div>
        )
      }
      banner={
        !parsed.ok && parsed.error ? (
          <div className="flex items-center gap-2 rounded-xl border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-4 py-2.5 text-xs text-[var(--danger)]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span className="font-mono">
              {t('บรรทัด', 'Line')} {parsed.error.line}, {t('คอลัมน์', 'Col')}{' '}
              {parsed.error.column}: {parsed.error.message}
            </span>
          </div>
        ) : mode === 'path' && pathResult.error ? (
          <div className="flex items-center gap-2 rounded-xl border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-4 py-2.5 text-xs text-[var(--danger)]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span className="font-mono">{pathResult.error}</span>
          </div>
        ) : null
      }
      inputActions={
        <>
          <button
            type="button"
            onClick={() => setInput(SAMPLE_STORE)}
            className="jk-btn-secondary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs"
          >
            <FileJson className="h-3.5 w-3.5" />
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
        !parsed.ok || parsed.data === undefined ? (
          <div className="flex flex-1 items-center justify-center p-8 text-xs text-[var(--ink-4)]">
            {t('วาง JSON ที่ถูกต้องด้านซ้าย', 'Paste valid JSON on the left')}
          </div>
        ) : mode === 'viewer' ? (
          <div className="h-full max-h-[540px] flex-1 overflow-auto p-4">
            <JsonTreeNode
              key={expandAllKey}
              name="$"
              value={parsed.data}
              path="$"
              depth={0}
              searchTerm={searchTerm}
              defaultExpanded={expandAll}
              onCopyPath={handleCopyPath}
              copiedPath={copiedPath}
            />
          </div>
        ) : (
          <pre className="h-full max-h-[540px] flex-1 overflow-auto bg-[var(--paper-2)]/60 p-4 font-mono text-xs leading-relaxed text-[var(--ink)]">
            <code>{pathResult.output}</code>
          </pre>
        )
      }
    />
  );
}
