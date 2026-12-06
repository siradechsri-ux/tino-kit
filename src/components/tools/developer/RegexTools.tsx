'use client';

import { useMemo, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { useLanguage } from '@/hooks/useLanguage';

export type RegexMode = 'tester' | 'library' | 'escape' | 'split' | 'extract';

const REGEX_PATTERNS = [
  { name: 'Email Address', pattern: '[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}', flags: 'g', sample: 'Contact narin@example.com or support@tinokit.dev' },
  { name: 'URL (HTTP/HTTPS)', pattern: 'https?:\\/\\/[^\\s"\'<>]+', flags: 'gi', sample: 'Visit https://jellykit.site/developer/ and http://localhost:3000/data' },
  { name: 'IPv4 Address', pattern: '\\b(?:(?:25[0-5]|2[0-4]\\d|[01]?\\d\\d?)\\.){3}(?:25[0-5]|2[0-4]\\d|[01]?\\d\\d?)\\b', flags: 'g', sample: 'Servers: 192.168.1.1, 10.0.0.42, 999.0.0.1' },
  { name: 'ISO Date (YYYY-MM-DD)', pattern: '(\\d{4})-(\\d{2})-(\\d{2})', flags: 'g', sample: 'Released on 2026-12-06, updated 2027-01-15' },
  { name: 'Thai Mobile Phone', pattern: '(?:\\+66|0)[689]\\d[-\\s]?\\d{3}[-\\s]?\\d{4}', flags: 'g', sample: 'โทร 081-234-5678 หรือ +66925551234' },
  { name: 'HEX Color Code', pattern: '#(?:[0-9a-fA-F]{3}){1,2}\\b', flags: 'g', sample: 'Palette: #a9c27f, #cfa074, #161513, #fff' },
  { name: 'Semantic Version (SemVer)', pattern: 'v?(\\d+)\\.(\\d+)\\.(\\d+)(?:-([0-9A-Za-z.-]+))?', flags: 'g', sample: 'Upgraded v1.2.3 -> 2.0.0-beta.1' },
];

export function RegexTools({
  tool,
  mode,
}: {
  tool: ToolItem;
  mode: RegexMode;
}) {
  const { t } = useLanguage();
  const [pattern, setPattern] = useState(
    mode === 'split'
      ? '[,;\\s]+'
      : '(\\d{4})-(\\d{2})-(\\d{2})'
  );
  const [flags, setFlags] = useState('g');
  const [replaceWith, setReplaceWith] = useState('$3/$2/$1');
  const [text, setText] = useState(
    mode === 'escape'
      ? 'Price: $19.99 (USD) + [tax] * 1.07?'
      : mode === 'split'
        ? 'apple, banana; cherry   mango,durian'
        : 'Release dates:\n- v1.0: 2026-06-15\n- v2.0: 2026-12-06\n- v3.0: 2027-03-21'
  );

  const result = useMemo(() => {
    if (mode === 'escape') {
      return {
        output: text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
        matches: [] as { full: string; index: number; groups: string[] }[],
        replaced: '',
        error: '',
      };
    }

    try {
      const safeFlags = flags.includes('g') ? flags : `${flags}g`;
      const re = new RegExp(pattern, safeFlags);

      if (mode === 'split') {
        const parts = text.split(new RegExp(pattern, flags.replace('g', '')));
        return {
          output: parts.map((p, i) => `${i + 1}. ${p}`).join('\n'),
          matches: [],
          replaced: '',
          error: '',
        };
      }

      const matches: { full: string; index: number; groups: string[] }[] = [];
      let m: RegExpExecArray | null;
      let guard = 0;
      while ((m = re.exec(text)) !== null && guard++ < 500) {
        matches.push({
          full: m[0],
          index: m.index,
          groups: m.slice(1),
        });
        if (m[0].length === 0) re.lastIndex++;
      }

      const replaced = text.replace(new RegExp(pattern, flags), replaceWith);
      const output =
        mode === 'extract'
          ? matches.map((item) => item.full).join('\n')
          : JSON.stringify({ matchCount: matches.length, matches, replaced }, null, 2);

      return { output, matches, replaced, error: '' };
    } catch (err) {
      return {
        output: '',
        matches: [],
        replaced: '',
        error: err instanceof Error ? err.message : 'Invalid regular expression',
      };
    }
  }, [mode, pattern, flags, replaceWith, text]);

  return (
    <ToolWorkspace
      tool={tool}
      inputTitle={
        mode === 'escape'
          ? t('ข้อความที่ต้องการ Escape', 'Text to Escape')
          : t('ข้อความทดสอบ (Test String)', 'Test String')
      }
      outputTitle={
        mode === 'escape'
          ? t('สตริงที่ Escape สำหรับ Regex แล้ว', 'Escaped Regex Literal')
          : mode === 'split'
            ? t('รายการหลังแยกข้อความ', 'Split Parts')
            : `${t('ผลลัพธ์การจับคู่', 'Matches')} (${result.matches.length})`
      }
      outputValue={result.output}
      downloadFilename={`${tool.slug}.txt`}
      toolbar={
        mode !== 'escape' ? (
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-1 items-center gap-1 min-w-[220px]">
              <span className="font-mono text-sm font-bold text-[var(--cat)]">/</span>
              <input
                type="text"
                value={pattern}
                onChange={(e) => setPattern(e.target.value)}
                placeholder="pattern"
                className="jk-input flex-1 rounded-lg px-2.5 py-1.5 font-mono text-xs"
              />
              <span className="font-mono text-sm font-bold text-[var(--cat)]">/</span>
              <input
                type="text"
                value={flags}
                onChange={(e) => setFlags(e.target.value)}
                className="jk-input w-14 rounded-lg px-2 py-1.5 font-mono text-xs"
              />
            </div>
            {mode === 'tester' && (
              <input
                type="text"
                value={replaceWith}
                onChange={(e) => setReplaceWith(e.target.value)}
                placeholder={t('แทนที่ด้วย ($1, $2)...', 'Replace with...')}
                className="jk-input w-44 rounded-lg px-2.5 py-1.5 font-mono text-xs"
              />
            )}
          </div>
        ) : undefined
      }
      banner={
        result.error ? (
          <div className="flex items-center gap-2 rounded-xl border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-4 py-2.5 text-xs text-[var(--danger)]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span className="font-mono">{result.error}</span>
          </div>
        ) : null
      }
      leftPane={
        <div className="flex flex-1 flex-col">
          {mode === 'library' && (
            <div className="border-b border-[var(--edge)] bg-[var(--surface-2)]/40 p-3">
              <div className="mb-2 text-[11px] font-bold text-[var(--ink-3)]">
                {t('คลิกเลือกแพตเทิร์นสำเร็จรูปเพื่อทดสอบทันที:', 'Click any ready-made pattern to test:')}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {REGEX_PATTERNS.map((p) => (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() => {
                      setPattern(p.pattern);
                      setFlags(p.flags);
                      setText(p.sample);
                    }}
                    className="jk-btn-secondary rounded-lg px-2.5 py-1 text-xs font-semibold"
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </div>
          )}
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            spellCheck={false}
            className="h-full min-h-[380px] w-full flex-1 resize-none bg-[var(--field)] p-4 font-mono text-xs leading-relaxed text-[var(--ink)] focus:outline-none"
          />
        </div>
      }
      rightPane={
        mode === 'escape' || mode === 'split' || mode === 'extract' ? (
          <pre className="h-full max-h-[540px] flex-1 overflow-auto whitespace-pre-wrap bg-[var(--paper-2)]/60 p-4 font-mono text-xs leading-relaxed text-[var(--ink)]">
            <code>{result.output}</code>
          </pre>
        ) : (
          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {result.matches.length === 0 ? (
              <div className="text-xs text-[var(--ink-4)]">
                {t('ไม่พบข้อความที่ตรงกับแพตเทิร์น', 'No matches found')}
              </div>
            ) : (
              result.matches.map((m, idx) => (
                <div key={idx} className="rounded-xl border border-[var(--edge)] bg-[var(--field)] p-3 font-mono text-xs">
                  <div className="flex justify-between text-[10px] text-[var(--ink-4)]">
                    <span>Match #{idx + 1}</span>
                    <span>index {m.index}</span>
                  </div>
                  <div className="mt-1 font-bold text-[var(--cat)]">{m.full}</div>
                  {m.groups.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {m.groups.map((g, gi) => (
                        <span key={gi} className="rounded bg-[var(--surface-2)] px-2 py-0.5 text-[10px] text-[var(--ink-2)]">
                          ${gi + 1}: {g}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
            {mode === 'tester' && result.replaced && (
              <div className="rounded-xl border border-[var(--edge)] bg-[var(--surface-2)]/50 p-3">
                <div className="mb-1 text-[10px] font-bold text-[var(--ink-3)]">
                  {t('ผลลัพธ์หลัง Replace:', 'Replaced Preview:')}
                </div>
                <pre className="whitespace-pre-wrap font-mono text-xs text-[var(--ink)]">
                  {result.replaced}
                </pre>
              </div>
            )}
          </div>
        )
      }
    />
  );
}
