'use client';

import { useMemo, useState } from 'react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { useLanguage } from '@/hooks/useLanguage';

interface DiffLine {
  type: 'same' | 'add' | 'del';
  text: string;
}

function computeLineDiff(left: string, right: string): DiffLine[] {
  const a = left.split('\n');
  const b = right.split('\n');
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    Array(n + 1).fill(0)
  );
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i][j] =
        a[i] === b[j]
          ? dp[i + 1][j + 1] + 1
          : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const out: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      out.push({ type: 'same', text: a[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      out.push({ type: 'del', text: a[i] });
      i++;
    } else {
      out.push({ type: 'add', text: b[j] });
      j++;
    }
  }
  while (i < m) out.push({ type: 'del', text: a[i++] });
  while (j < n) out.push({ type: 'add', text: b[j++] });
  return out;
}

export function TextDiffTools({ tool }: { tool: ToolItem }) {
  const { t } = useLanguage();
  const [left, setLeft] = useState(
    '# Release Notes v1.0\n- JSON Formatter\n- CSV Cleaner\n- Light theme only'
  );
  const [right, setRight] = useState(
    '# Release Notes v2.0\n- JSON Formatter\n- CSV Cleaner\n- JellyKit Dark & Light themes\n- Bilingual TH / EN support'
  );

  const lines = useMemo(() => computeLineDiff(left, right), [left, right]);
  const added = lines.filter((l) => l.type === 'add').length;
  const removed = lines.filter((l) => l.type === 'del').length;

  const patchText = lines
    .map((l) => `${l.type === 'add' ? '+' : l.type === 'del' ? '-' : ' '} ${l.text}`)
    .join('\n');

  return (
    <ToolWorkspace
      tool={tool}
      inputTitle={t('ข้อความชุดเดิม (A) และชุดใหม่ (B)', 'Original (A) & Modified (B)')}
      outputTitle={`Diff (+${added} / -${removed})`}
      outputValue={patchText}
      downloadFilename="text-diff.patch"
      leftPane={
        <div className="grid flex-1 grid-rows-2 divide-y divide-[var(--edge)]">
          <div className="flex flex-col">
            <div className="bg-[var(--surface-2)]/50 px-3 py-1 font-mono text-[10px] font-bold text-[var(--ink-3)]">
              A ({t('ต้นฉบับ', 'Original')})
            </div>
            <textarea value={left} onChange={(e) => setLeft(e.target.value)} spellCheck={false} className="min-h-[210px] flex-1 resize-none bg-[var(--field)] p-3 font-mono text-xs text-[var(--ink)] focus:outline-none" />
          </div>
          <div className="flex flex-col">
            <div className="bg-[var(--surface-2)]/50 px-3 py-1 font-mono text-[10px] font-bold text-[var(--ink-3)]">
              B ({t('ฉบับแก้ไข', 'Modified')})
            </div>
            <textarea value={right} onChange={(e) => setRight(e.target.value)} spellCheck={false} className="min-h-[210px] flex-1 resize-none bg-[var(--field)] p-3 font-mono text-xs text-[var(--ink)] focus:outline-none" />
          </div>
        </div>
      }
      rightPane={
        <div className="h-full max-h-[540px] flex-1 overflow-auto bg-[var(--paper-2)]/60 p-3 font-mono text-xs">
          {lines.map((line, i) => (
            <div
              key={i}
              className={`rounded px-2 py-0.5 whitespace-pre-wrap ${
                line.type === 'add'
                  ? 'bg-[var(--success)]/15 text-[var(--success)]'
                  : line.type === 'del'
                    ? 'bg-[var(--danger)]/15 text-[var(--danger)]'
                    : 'text-[var(--ink-2)]'
              }`}
            >
              <span className="mr-2 inline-block w-3 opacity-70">
                {line.type === 'add' ? '+' : line.type === 'del' ? '-' : ' '}
              </span>
              {line.text || ' '}
            </div>
          ))}
        </div>
      }
    />
  );
}
