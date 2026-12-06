'use client';

import { useMemo, useState } from 'react';
import * as yaml from 'js-yaml';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { useLanguage } from '@/hooks/useLanguage';

export type FormatterMode =
  | 'sql-format'
  | 'sql-minify'
  | 'sql-in'
  | 'yaml-format'
  | 'xml-format'
  | 'xml-validate'
  | 'html-format'
  | 'html-minify'
  | 'css-format'
  | 'css-minify';

const SAMPLES: Record<FormatterMode, string> = {
  'sql-format': `select u.id, u.name, count(o.id) as total_orders from users u left join orders o on o.user_id = u.id where u.active = true group by u.id, u.name order by total_orders desc limit 20;`,
  'sql-minify': `SELECT\n  id,\n  name,\n  email -- user email\nFROM users\nWHERE active = TRUE\nORDER BY id DESC;`,
  'sql-in': `user_101\nuser_102\nuser_103\nuser_104`,
  'yaml-format': `name:   tino-kit\nversion: 2.0.0\nhubs:\n  - data\n  - developer\n  - text`,
  'xml-format': `<catalog><book id="1"><title>Clean Code</title><price>39.99</price></book><book id="2"><title>Refactoring</title><price>44.50</price></book></catalog>`,
  'xml-validate': `<catalog>\n  <book id="1">\n    <title>Clean Code</title>\n  </book>\n</catalog>`,
  'html-format': `<div class="card"><h2>Hello</h2><p>Welcome to <strong>Tino Kit</strong></p><ul><li>Fast</li><li>Local</li></ul></div>`,
  'html-minify': `<!-- Hero Section -->\n<div class="card">\n  <h2>Hello</h2>\n  <p>Welcome!</p>\n</div>`,
  'css-format': `.card{background:#1e1d1b;border:1px solid #333;border-radius:14px;padding:16px}.card:hover{transform:translateY(-2px)}`,
  'css-minify': `/* Card style */\n.card {\n  background: #1e1d1b;\n  border-radius: 14px;\n  padding: 16px;\n}`,
};

function formatSql(sql: string): string {
  const keywords = [
    'SELECT', 'FROM', 'LEFT JOIN', 'RIGHT JOIN', 'INNER JOIN', 'OUTER JOIN',
    'JOIN', 'ON', 'WHERE', 'AND', 'OR', 'GROUP BY', 'ORDER BY', 'HAVING',
    'LIMIT', 'OFFSET', 'INSERT INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE FROM',
  ];
  let out = sql.replace(/\s+/g, ' ').trim();
  for (const kw of keywords) {
    const re = new RegExp(`\\b${kw}\\b`, 'gi');
    out = out.replace(re, `\n${kw}`);
  }
  return out
    .replace(/,\s*/g, ',\n  ')
    .replace(/^\n+/, '')
    .trim();
}

function formatXmlOrHtml(markup: string): string {
  const tokens = markup.replace(/>\s*</g, '><').match(/(<[^>]+>|[^<]+)/g) ?? [];
  let indent = 0;
  const lines: string[] = [];
  for (const tok of tokens) {
    const trimmed = tok.trim();
    if (!trimmed) continue;
    if (/^<\/[^>]+>$/.test(trimmed)) {
      indent = Math.max(0, indent - 1);
      lines.push(`${'  '.repeat(indent)}${trimmed}`);
    } else if (/^<[^/!][^>]*\/>$/.test(trimmed) || /^<(?:br|hr|img|input|meta|link)\b/i.test(trimmed)) {
      lines.push(`${'  '.repeat(indent)}${trimmed}`);
    } else if (/^<[^!?][^>]*>$/.test(trimmed)) {
      lines.push(`${'  '.repeat(indent)}${trimmed}`);
      indent++;
    } else {
      lines.push(`${'  '.repeat(indent)}${trimmed}`);
    }
  }
  return lines.join('\n');
}

function formatCss(css: string): string {
  return css
    .replace(/\s*\{\s*/g, ' {\n  ')
    .replace(/;\s*/g, ';\n  ')
    .replace(/\s*\}\s*/g, '\n}\n\n')
    .replace(/  \n\}/g, '}')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function CodeFormatters({
  tool,
  mode,
}: {
  tool: ToolItem;
  mode: FormatterMode;
}) {
  const { t } = useLanguage();
  const [input, setInput] = useState(SAMPLES[mode]);
  const [quoteSqlIn, setQuoteSqlIn] = useState(true);

  const result = useMemo(() => {
    if (!input.trim()) return { output: '', error: '' };
    try {
      if (mode === 'sql-format') return { output: formatSql(input), error: '' };
      if (mode === 'sql-minify') {
        return {
          output: input
            .replace(/--[^\n]*/g, '')
            .replace(/\/\*[\s\S]*?\*\//g, '')
            .replace(/\s+/g, ' ')
            .trim(),
          error: '',
        };
      }
      if (mode === 'sql-in') {
        const items = input
          .split(/[\n,]+/)
          .map((s) => s.trim())
          .filter(Boolean);
        const vals = items.map((v) =>
          quoteSqlIn ? `'${v.replace(/'/g, "''")}'` : v
        );
        return { output: `IN (${vals.join(', ')})`, error: '' };
      }
      if (mode === 'yaml-format') {
        const parsed = yaml.load(input);
        return { output: yaml.dump(parsed, { indent: 2, lineWidth: 100 }), error: '' };
      }
      if (mode === 'xml-format' || mode === 'xml-validate') {
        if (typeof window !== 'undefined') {
          const doc = new DOMParser().parseFromString(input, 'application/xml');
          const parserErr = doc.querySelector('parsererror');
          if (parserErr) {
            return { output: '', error: parserErr.textContent?.trim() || 'Invalid XML' };
          }
        }
        return { output: formatXmlOrHtml(input), error: '' };
      }
      if (mode === 'html-format') return { output: formatXmlOrHtml(input), error: '' };
      if (mode === 'html-minify') {
        return {
          output: input
            .replace(/<!--[\s\S]*?-->/g, '')
            .replace(/\s+/g, ' ')
            .replace(/>\s+</g, '><')
            .trim(),
          error: '',
        };
      }
      if (mode === 'css-format') return { output: formatCss(input), error: '' };
      return {
        output: input
          .replace(/\/\*[\s\S]*?\*\//g, '')
          .replace(/\s+/g, ' ')
          .replace(/\s*([{}:;,])\s*/g, '$1')
          .replace(/;}/g, '}')
          .trim(),
        error: '',
      };
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Formatting failed',
      };
    }
  }, [mode, input, quoteSqlIn]);

  return (
    <ToolWorkspace
      tool={tool}
      inputTitle={t('โค้ดนำเข้า', 'Source Code')}
      outputTitle={t('ผลลัพธ์', 'Formatted Output')}
      outputValue={result.output}
      downloadFilename={`${tool.slug}.txt`}
      toolbar={
        mode === 'sql-in' ? (
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--ink-2)]">
            <input type="checkbox" checked={quoteSqlIn} onChange={(e) => setQuoteSqlIn(e.target.checked)} className="accent-[var(--cat)]" />
            {t("ใส่เครื่องหมาย ' ' ครอบค่าข้อความ", "Wrap values in single quotes ('...')")}
          </label>
        ) : undefined
      }
      banner={
        result.error ? (
          <div className="flex items-center gap-2 rounded-xl border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-4 py-2.5 text-xs text-[var(--danger)]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span className="font-mono">{result.error}</span>
          </div>
        ) : input.trim() ? (
          <div className="flex items-center gap-2 rounded-xl border border-[var(--success)]/35 bg-[var(--success)]/10 px-4 py-2.5 text-xs font-semibold text-[var(--success)]">
            <CheckCircle2 className="h-4 w-4" />
            <span>
              {t('ถูกต้องและจัดรูปแบบเรียบร้อย', 'Valid & formatted cleanly')} (
              {input.length} → {result.output.length} chars)
            </span>
          </div>
        ) : null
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
          <code>{result.output}</code>
        </pre>
      }
    />
  );
}
