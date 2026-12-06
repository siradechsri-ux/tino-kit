'use client';

import { useMemo, useState } from 'react';
import { RefreshCw, Trash2 } from 'lucide-react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { useLanguage } from '@/hooks/useLanguage';

export type TextLineMode =
  | 'cleaner'
  | 'dedupe'
  | 'sort'
  | 'reverse'
  | 'remove-empty'
  | 'shuffle'
  | 'trim'
  | 'extra-spaces'
  | 'strip-html'
  | 'smart-quotes'
  | 'line-numbers'
  | 'whitespace'
  | 'find-replace'
  | 'lorem'
  | 'extract-urls'
  | 'extract-emails'
  | 'extract-hashtags'
  | 'extract-mentions'
  | 'extract-numbers'
  | 'extract-phones';

const LOREM_SENTENCES = [
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
  'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.',
  'Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.',
  'Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.',
  'Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque laudantium.',
  'Nemo enim ipsam voluptatem quia voluptas sit aspernatur aut odit aut fugit, sed quia consequuntur magni dolores.',
];

const DEFAULT_SAMPLE = `  Apple  
Banana
  Apple  

Cherry   with    extra   spaces
Contact @narin at narin@example.com or https://jellykit.site/text/ #devtools #thai
Call 081-234-5678 or +66 92-555-1234 — Price: 1,290.50 THB
“Smart quotes” and ‘apostrophes’ inside <p>HTML <strong>tags</strong></p>`;

export function TextLineAndCleanTools({
  tool,
  mode,
}: {
  tool: ToolItem;
  mode: TextLineMode;
}) {
  const { t } = useLanguage();
  const [input, setInput] = useState(DEFAULT_SAMPLE);
  const [sortBy, setSortBy] = useState<'alpha' | 'desc' | 'length' | 'natural'>('alpha');
  const [findStr, setFindStr] = useState('Apple');
  const [replaceStr, setReplaceStr] = useState('Mango');
  const [useRegex, setUseRegex] = useState(false);
  const [lineNumAction, setLineNumAction] = useState<'add' | 'remove'>('add');
  const [loremCount, setLoremCount] = useState(4);
  const [loremUnit, setLoremUnit] = useState<'paragraphs' | 'sentences' | 'words'>('paragraphs');
  const [shuffleSeed, setShuffleSeed] = useState(1);

  const output = useMemo(() => {
    void shuffleSeed;
    if (mode === 'lorem') {
      const n = Math.max(1, Math.min(50, loremCount));
      if (loremUnit === 'sentences') {
        return Array.from({ length: n }, (_, i) => LOREM_SENTENCES[i % LOREM_SENTENCES.length]).join(' ');
      }
      if (loremUnit === 'words') {
        const pool = LOREM_SENTENCES.join(' ').split(/\s+/);
        return Array.from({ length: n }, (_, i) => pool[i % pool.length]).join(' ');
      }
      return Array.from({ length: n }, (_, p) =>
        Array.from({ length: 3 }, (__, s) => LOREM_SENTENCES[(p * 2 + s) % LOREM_SENTENCES.length]).join(' ')
      ).join('\n\n');
    }

    const lines = input.split('\n');

    if (mode === 'cleaner') {
      const seen = new Set<string>();
      return lines
        .map((l) => l.trim().replace(/[ \t]{2,}/g, ' '))
        .filter((l) => l.length > 0)
        .filter((l) => {
          if (seen.has(l)) return false;
          seen.add(l);
          return true;
        })
        .join('\n');
    }
    if (mode === 'dedupe') {
      return Array.from(new Set(lines)).join('\n');
    }
    if (mode === 'sort') {
      const copy = [...lines];
      if (sortBy === 'alpha') copy.sort((a, b) => a.localeCompare(b));
      else if (sortBy === 'desc') copy.sort((a, b) => b.localeCompare(a));
      else if (sortBy === 'length') copy.sort((a, b) => a.length - b.length);
      else copy.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
      return copy.join('\n');
    }
    if (mode === 'reverse') return [...lines].reverse().join('\n');
    if (mode === 'remove-empty') return lines.filter((l) => l.trim() !== '').join('\n');
    if (mode === 'shuffle') {
      const copy = [...lines];
      let s = shuffleSeed * 9301 + 49297;
      for (let i = copy.length - 1; i > 0; i--) {
        s = (s * 9301 + 49297) % 233280;
        const j = s % (i + 1);
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy.join('\n');
    }
    if (mode === 'trim') return lines.map((l) => l.trim()).join('\n');
    if (mode === 'extra-spaces') return lines.map((l) => l.replace(/[ \t]{2,}/g, ' ')).join('\n');
    if (mode === 'strip-html') {
      return input
        .replace(/<script[\s\S]*?<\/script>/gi, '')
        .replace(/<style[\s\S]*?<\/style>/gi, '')
        .replace(/<[^>]+>/g, '')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'");
    }
    if (mode === 'smart-quotes') {
      return input
        .replace(/[“”„‟]/g, '"')
        .replace(/[‘’‚‛]/g, "'")
        .replace(/[–—]/g, '-');
    }
    if (mode === 'line-numbers') {
      if (lineNumAction === 'remove') {
        return lines.map((l) => l.replace(/^\s*\d+[.):\-\s]+/, '')).join('\n');
      }
      return lines.map((l, i) => `${i + 1}. ${l}`).join('\n');
    }
    if (mode === 'whitespace') {
      return input
        .replace(/\t/g, '→TAB→')
        .replace(/\u00A0/g, '⍽NBSP')
        .replace(/\u200B/g, '⊘ZWSP')
        .replace(/ /g, '·')
        .replace(/\r/g, '␍')
        .replace(/\n/g, '↵\n');
    }
    if (mode === 'find-replace') {
      if (!findStr) return input;
      try {
        if (useRegex) {
          return input.replace(new RegExp(findStr, 'g'), replaceStr);
        }
        return input.split(findStr).join(replaceStr);
      } catch {
        return input;
      }
    }

    // Extractors
    const extract = (re: RegExp) =>
      Array.from(new Set(input.match(re) ?? [])).join('\n');
    if (mode === 'extract-urls') return extract(/https?:\/\/[^\s"'<>]+/gi);
    if (mode === 'extract-emails') return extract(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g);
    if (mode === 'extract-hashtags') return extract(/#[a-zA-Z0-9ก-๙_]+/g);
    if (mode === 'extract-mentions') return extract(/@[a-zA-Z0-9_.-]+/g);
    if (mode === 'extract-numbers') return extract(/-?\d[\d,]*(?:\.\d+)?/g);
    if (mode === 'extract-phones') return extract(/(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{2,4}\)?[\s-]?)\d{3,4}[\s-]?\d{3,4}/g);
    return input;
  }, [
    mode,
    input,
    sortBy,
    findStr,
    replaceStr,
    useRegex,
    lineNumAction,
    loremCount,
    loremUnit,
    shuffleSeed,
  ]);

  return (
    <ToolWorkspace
      tool={tool}
      inputTitle={mode === 'lorem' ? t('ตั้งค่า Lorem Ipsum', 'Lorem Ipsum Settings') : t('ข้อความนำเข้า', 'Input Text')}
      outputTitle={t('ผลลัพธ์', 'Output')}
      outputValue={output}
      downloadFilename={`${tool.slug}.txt`}
      toolbar={
        mode === 'sort' ? (
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'alpha', label: 'A → Z' },
                { id: 'desc', label: 'Z → A' },
                { id: 'natural', label: t('เรียงธรรมชาติ (1, 2, 10)', 'Natural (1, 2, 10)') },
                { id: 'length', label: t('ตามความยาว', 'By Length') },
              ] as const
            ).map((opt) => (
              <button key={opt.id} type="button" onClick={() => setSortBy(opt.id)} className={`rounded-lg px-3 py-1 text-xs font-semibold ${sortBy === opt.id ? 'jk-btn-primary' : 'jk-btn-secondary'}`}>
                {opt.label}
              </button>
            ))}
          </div>
        ) : mode === 'find-replace' ? (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <input type="text" value={findStr} onChange={(e) => setFindStr(e.target.value)} placeholder={t('ค้นหา...', 'Find...')} className="jk-input w-44 rounded-lg px-2.5 py-1.5 font-mono text-xs" />
            <input type="text" value={replaceStr} onChange={(e) => setReplaceStr(e.target.value)} placeholder={t('แทนที่ด้วย...', 'Replace with...')} className="jk-input w-44 rounded-lg px-2.5 py-1.5 font-mono text-xs" />
            <label className="inline-flex items-center gap-1.5 text-[var(--ink-2)]">
              <input type="checkbox" checked={useRegex} onChange={(e) => setUseRegex(e.target.checked)} className="accent-[var(--cat)]" />
              Regex
            </label>
          </div>
        ) : mode === 'line-numbers' ? (
          <div className="inline-flex rounded-lg border border-[var(--edge)] bg-[var(--field)] p-0.5">
            <button type="button" onClick={() => setLineNumAction('add')} className={`rounded-md px-3 py-1 text-xs font-semibold ${lineNumAction === 'add' ? 'jk-btn-primary' : 'text-[var(--ink-3)]'}`}>
              {t('เพิ่มเลขบรรทัด', 'Add Line Numbers')}
            </button>
            <button type="button" onClick={() => setLineNumAction('remove')} className={`rounded-md px-3 py-1 text-xs font-semibold ${lineNumAction === 'remove' ? 'jk-btn-primary' : 'text-[var(--ink-3)]'}`}>
              {t('ลบเลขบรรทัด', 'Remove Line Numbers')}
            </button>
          </div>
        ) : mode === 'shuffle' ? (
          <button type="button" onClick={() => setShuffleSeed((s) => s + 1)} className="jk-btn-primary inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs">
            <RefreshCw className="h-3.5 w-3.5" />
            {t('สลับบรรทัดใหม่', 'Reshuffle')}
          </button>
        ) : undefined
      }
      inputActions={
        mode !== 'lorem' ? (
          <>
            <button type="button" onClick={() => setInput(DEFAULT_SAMPLE)} className="jk-btn-secondary rounded-lg px-2.5 py-1 text-xs">
              {t('ตัวอย่าง', 'Sample')}
            </button>
            <button type="button" onClick={() => setInput('')} disabled={!input} className="jk-btn-secondary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs hover:text-[var(--danger)] disabled:opacity-40">
              <Trash2 className="h-3.5 w-3.5" />
              {t('ล้าง', 'Clear')}
            </button>
          </>
        ) : undefined
      }
      leftPane={
        mode === 'lorem' ? (
          <div className="flex-1 space-y-4 p-5">
            <div className="flex flex-wrap gap-2">
              {(['paragraphs', 'sentences', 'words'] as const).map((u) => (
                <button key={u} type="button" onClick={() => setLoremUnit(u)} className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ${loremUnit === u ? 'jk-btn-primary' : 'jk-btn-secondary'}`}>
                  {u}
                </button>
              ))}
            </div>
            <label className="block space-y-1 text-xs">
              <span className="text-[var(--ink-2)]">{t('จำนวน', 'Count')}</span>
              <input type="number" min={1} max={50} value={loremCount} onChange={(e) => setLoremCount(Number(e.target.value) || 3)} className="jk-input w-28 rounded-xl px-3 py-2 font-mono text-sm" />
            </label>
          </div>
        ) : (
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="h-full min-h-[460px] w-full flex-1 resize-none bg-[var(--field)] p-4 font-mono text-xs leading-relaxed text-[var(--ink)] focus:outline-none"
          />
        )
      }
      rightPane={
        <pre className="h-full max-h-[540px] flex-1 overflow-auto whitespace-pre-wrap bg-[var(--paper-2)]/60 p-4 font-mono text-xs leading-relaxed text-[var(--ink)]">
          <code>{output || t('(ไม่พบผลลัพธ์)', '(No matches)')}</code>
        </pre>
      }
    />
  );
}
