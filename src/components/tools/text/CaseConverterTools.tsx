'use client';

import { useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { useLanguage } from '@/hooks/useLanguage';
import { copyToClipboard } from '@/lib/downloadFile';

export type CaseMode =
  | 'all'
  | 'camel'
  | 'pascal'
  | 'snake'
  | 'kebab'
  | 'slug'
  | 'constant'
  | 'dot'
  | 'path'
  | 'lower'
  | 'upper'
  | 'title'
  | 'sentence';

function splitWords(str: string): string[] {
  return str
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/[_\-./\\]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function convertCase(input: string, mode: Exclude<CaseMode, 'all'>): string {
  return input
    .split('\n')
    .map((line) => {
      if (!line.trim()) return '';
      if (mode === 'lower') return line.toLowerCase();
      if (mode === 'upper') return line.toUpperCase();
      if (mode === 'sentence') {
        return line
          .toLowerCase()
          .replace(/(^\s*[a-z])|([.!?]\s+[a-z])/g, (m) => m.toUpperCase());
      }
      if (mode === 'title') {
        return line
          .toLowerCase()
          .replace(/\b[a-z]/g, (ch) => ch.toUpperCase());
      }
      if (mode === 'slug') {
        return line
          .normalize('NFKD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase()
          .replace(/[^a-z0-9ก-๙]+/g, '-')
          .replace(/^-+|-+$/g, '');
      }
      const words = splitWords(line).map((w) => w.toLowerCase());
      if (words.length === 0) return '';
      if (mode === 'camel') {
        return words
          .map((w, i) => (i === 0 ? w : w[0].toUpperCase() + w.slice(1)))
          .join('');
      }
      if (mode === 'pascal') {
        return words.map((w) => w[0].toUpperCase() + w.slice(1)).join('');
      }
      if (mode === 'snake') return words.join('_');
      if (mode === 'kebab') return words.join('-');
      if (mode === 'constant') return words.join('_').toUpperCase();
      if (mode === 'dot') return words.join('.');
      if (mode === 'path') return words.join('/');
      return line;
    })
    .join('\n');
}

const CASE_LIST: { id: Exclude<CaseMode, 'all'>; label: string }[] = [
  { id: 'camel', label: 'camelCase' },
  { id: 'pascal', label: 'PascalCase' },
  { id: 'snake', label: 'snake_case' },
  { id: 'kebab', label: 'kebab-case' },
  { id: 'constant', label: 'CONSTANT_CASE' },
  { id: 'dot', label: 'dot.case' },
  { id: 'path', label: 'path/case' },
  { id: 'slug', label: 'url-slug' },
  { id: 'upper', label: 'UPPERCASE' },
  { id: 'lower', label: 'lowercase' },
  { id: 'title', label: 'Title Case' },
  { id: 'sentence', label: 'Sentence case' },
];

export function CaseConverterTools({
  tool,
  initialMode = 'all',
}: {
  tool: ToolItem;
  initialMode?: CaseMode;
}) {
  const { t } = useLanguage();
  const [mode, setMode] = useState<CaseMode>(initialMode);
  const [input, setInput] = useState(
    'Hello World from Tino Kit\nuser_profile_settings\nBuild Fast Web Apps 2026!'
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const allOutputs = useMemo(
    () =>
      CASE_LIST.map((c) => ({
        ...c,
        value: convertCase(input, c.id),
      })),
    [input]
  );

  const primaryOutput =
    mode === 'all'
      ? allOutputs.map((o) => `${o.label}:\n${o.value}`).join('\n\n')
      : convertCase(input, mode);

  return (
    <ToolWorkspace
      tool={tool}
      inputTitle={t('ข้อความต้นทาง', 'Source Text')}
      outputTitle={
        mode === 'all'
          ? t('ผลลัพธ์ทุกสไตล์ตัวพิมพ์', 'All Case Styles')
          : CASE_LIST.find((c) => c.id === mode)?.label ?? 'Output'
      }
      outputValue={primaryOutput}
      downloadFilename={`${tool.slug}.txt`}
      toolbar={
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setMode('all')}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
              mode === 'all' ? 'jk-btn-primary' : 'jk-btn-secondary'
            }`}
          >
            {t('ดูทุกแบบ', 'All')}
          </button>
          {CASE_LIST.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setMode(c.id)}
              className={`rounded-lg px-2.5 py-1 font-mono text-xs font-semibold ${
                mode === c.id ? 'jk-btn-primary' : 'jk-btn-secondary'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      }
      leftPane={
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="h-full min-h-[460px] w-full flex-1 resize-none bg-[var(--field)] p-4 font-mono text-sm leading-relaxed text-[var(--ink)] focus:outline-none"
        />
      }
      rightPane={
        mode === 'all' ? (
          <div className="flex-1 space-y-2 overflow-y-auto p-4">
            {allOutputs.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-2 rounded-xl border border-[var(--edge)] bg-[var(--field)] p-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="font-mono text-[10px] font-bold text-[var(--cat)]">
                    {item.label}
                  </div>
                  <pre className="mt-1 whitespace-pre-wrap break-all font-mono text-xs text-[var(--ink)]">
                    {item.value}
                  </pre>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await copyToClipboard(item.value);
                    setCopiedId(item.id);
                    setTimeout(() => setCopiedId(null), 1200);
                  }}
                  className="rounded-lg p-1.5 text-[var(--ink-3)] hover:bg-[var(--surface-2)]"
                >
                  {copiedId === item.id ? (
                    <Check className="h-3.5 w-3.5 text-[var(--success)]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            ))}
          </div>
        ) : (
          <pre className="h-full max-h-[540px] flex-1 overflow-auto whitespace-pre-wrap bg-[var(--paper-2)]/60 p-4 font-mono text-sm leading-relaxed text-[var(--ink)]">
            <code>{primaryOutput}</code>
          </pre>
        )
      }
    />
  );
}
