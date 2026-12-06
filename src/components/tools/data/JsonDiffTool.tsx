'use client';

import { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, GitCompare } from 'lucide-react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { useLanguage } from '@/hooks/useLanguage';
import { parseJsonWithDetails } from '@/lib/jsonUtils';

interface DiffItem {
  path: string;
  kind: 'added' | 'removed' | 'changed';
  left?: unknown;
  right?: unknown;
}

const SAMPLE_LEFT = `{
  "service": "Tino Kit",
  "version": "1.0.0",
  "features": {
    "darkMode": true,
    "thaiUI": true,
    "legacyMode": true
  },
  "ports": [3000, 8080]
}`;

const SAMPLE_RIGHT = `{
  "version": "2.0.0",
  "service": "Tino Kit",
  "features": {
    "thaiUI": true,
    "darkMode": true,
    "bilingual": true
  },
  "ports": [3000, 3001]
}`;

function diffValues(
  left: unknown,
  right: unknown,
  path: string,
  out: DiffItem[]
) {
  if (Object.is(left, right)) return;

  const lArr = Array.isArray(left);
  const rArr = Array.isArray(right);
  if (lArr && rArr) {
    const maxLen = Math.max(left.length, right.length);
    for (let i = 0; i < maxLen; i++) {
      const nextPath = `${path}[${i}]`;
      if (i >= left.length) {
        out.push({ path: nextPath, kind: 'added', right: right[i] });
      } else if (i >= right.length) {
        out.push({ path: nextPath, kind: 'removed', left: left[i] });
      } else {
        diffValues(left[i], right[i], nextPath, out);
      }
    }
    return;
  }

  const lObj = left !== null && typeof left === 'object' && !lArr;
  const rObj = right !== null && typeof right === 'object' && !rArr;
  if (lObj && rObj) {
    const lRec = left as Record<string, unknown>;
    const rRec = right as Record<string, unknown>;
    const keys = Array.from(
      new Set([...Object.keys(lRec), ...Object.keys(rRec)])
    ).sort();
    for (const k of keys) {
      const nextPath = `${path}.${k}`;
      if (!(k in lRec)) {
        out.push({ path: nextPath, kind: 'added', right: rRec[k] });
      } else if (!(k in rRec)) {
        out.push({ path: nextPath, kind: 'removed', left: lRec[k] });
      } else {
        diffValues(lRec[k], rRec[k], nextPath, out);
      }
    }
    return;
  }

  out.push({ path, kind: 'changed', left, right });
}

export function JsonDiffTool({ tool }: { tool: ToolItem }) {
  const { t } = useLanguage();
  const [leftInput, setLeftInput] = useState(SAMPLE_LEFT);
  const [rightInput, setRightInput] = useState(SAMPLE_RIGHT);

  const parsedLeft = useMemo(() => parseJsonWithDetails(leftInput), [leftInput]);
  const parsedRight = useMemo(
    () => parseJsonWithDetails(rightInput),
    [rightInput]
  );

  const diffs = useMemo<DiffItem[]>(() => {
    if (
      !parsedLeft.ok ||
      !parsedRight.ok ||
      parsedLeft.data === undefined ||
      parsedRight.data === undefined
    ) {
      return [];
    }
    const items: DiffItem[] = [];
    diffValues(parsedLeft.data, parsedRight.data, '$', items);
    return items;
  }, [parsedLeft, parsedRight]);

  const diffReport = useMemo(() => {
    if (!parsedLeft.ok || !parsedRight.ok) return '';
    return JSON.stringify(
      {
        identical: diffs.length === 0,
        summary: {
          added: diffs.filter((d) => d.kind === 'added').length,
          removed: diffs.filter((d) => d.kind === 'removed').length,
          changed: diffs.filter((d) => d.kind === 'changed').length,
        },
        differences: diffs,
      },
      null,
      2
    );
  }, [parsedLeft.ok, parsedRight.ok, diffs]);

  return (
    <ToolWorkspace
      tool={tool}
      inputTitle={t('JSON ต้นฉบับ (A) และ JSON เทียบ (B)', 'JSON A (Left) & JSON B (Right)')}
      outputTitle={`${t('จุดที่แตกต่าง', 'Differences')} (${diffs.length})`}
      outputValue={diffReport}
      downloadFilename="json-diff-report.json"
      downloadMimeType="application/json;charset=utf-8"
      banner={
        !parsedLeft.ok || !parsedRight.ok ? (
          <div className="flex items-center gap-2 rounded-xl border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-4 py-2.5 text-xs text-[var(--danger)]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>
              {!parsedLeft.ok
                ? `JSON A (${t('บรรทัด', 'Line')} ${parsedLeft.error?.line}): ${parsedLeft.error?.message}`
                : `JSON B (${t('บรรทัด', 'Line')} ${parsedRight.error?.line}): ${parsedRight.error?.message}`}
            </span>
          </div>
        ) : diffs.length === 0 ? (
          <div className="flex items-center gap-2 rounded-xl border border-[var(--success)]/35 bg-[var(--success)]/10 px-4 py-2.5 text-xs font-semibold text-[var(--success)]">
            <CheckCircle2 className="h-4 w-4" />
            <span>
              {t(
                'JSON ทั้งสองชุดมีค่าตรงกันทุกประการ (ไม่สนลำดับคีย์)',
                'Both JSON documents are semantically identical (key order ignored).'
              )}
            </span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[var(--edge)] bg-[var(--surface)] px-4 py-2.5 text-xs">
            <GitCompare className="h-4 w-4 text-[var(--cat)]" />
            <span className="font-semibold text-[var(--success)]">
              +{diffs.filter((d) => d.kind === 'added').length}{' '}
              {t('เพิ่มใหม่', 'Added')}
            </span>
            <span className="font-semibold text-[var(--danger)]">
              -{diffs.filter((d) => d.kind === 'removed').length}{' '}
              {t('ถูกลบ', 'Removed')}
            </span>
            <span className="font-semibold text-[var(--warning)]">
              ~{diffs.filter((d) => d.kind === 'changed').length}{' '}
              {t('เปลี่ยนแปลง', 'Changed')}
            </span>
          </div>
        )
      }
      inputActions={
        <button
          type="button"
          onClick={() => {
            setLeftInput(SAMPLE_LEFT);
            setRightInput(SAMPLE_RIGHT);
          }}
          className="jk-btn-secondary rounded-lg px-2.5 py-1 text-xs"
        >
          {t('ตัวอย่าง', 'Sample')}
        </button>
      }
      leftPane={
        <div className="grid flex-1 grid-rows-2 divide-y divide-[var(--edge)]">
          <div className="flex flex-col">
            <div className="bg-[var(--surface-2)]/50 px-3 py-1 font-mono text-[10px] font-bold text-[var(--ink-3)]">
              JSON A ({t('เดิม', 'Original')})
            </div>
            <textarea
              value={leftInput}
              onChange={(e) => setLeftInput(e.target.value)}
              spellCheck={false}
              className="min-h-[210px] flex-1 resize-none bg-[var(--field)] p-3 font-mono text-xs text-[var(--ink)] focus:outline-none"
            />
          </div>
          <div className="flex flex-col">
            <div className="bg-[var(--surface-2)]/50 px-3 py-1 font-mono text-[10px] font-bold text-[var(--ink-3)]">
              JSON B ({t('ใหม่', 'Modified')})
            </div>
            <textarea
              value={rightInput}
              onChange={(e) => setRightInput(e.target.value)}
              spellCheck={false}
              className="min-h-[210px] flex-1 resize-none bg-[var(--field)] p-3 font-mono text-xs text-[var(--ink)] focus:outline-none"
            />
          </div>
        </div>
      }
      rightPane={
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {diffs.length === 0 ? (
            <div className="flex h-full items-center justify-center text-xs text-[var(--ink-4)]">
              {t('ไม่พบความแตกต่าง', 'No differences found')}
            </div>
          ) : (
            diffs.map((item, idx) => (
              <div
                key={`${item.path}-${idx}`}
                className={`rounded-xl border p-3 font-mono text-xs ${
                  item.kind === 'added'
                    ? 'border-[var(--success)]/35 bg-[var(--success)]/10'
                    : item.kind === 'removed'
                      ? 'border-[var(--danger)]/35 bg-[var(--danger)]/10'
                      : 'border-[var(--warning)]/35 bg-[var(--warning)]/10'
                }`}
              >
                <div className="flex items-center justify-between gap-2 font-bold">
                  <span className="text-[var(--ink)]">{item.path}</span>
                  <span
                    className={
                      item.kind === 'added'
                        ? 'text-[var(--success)]'
                        : item.kind === 'removed'
                          ? 'text-[var(--danger)]'
                          : 'text-[var(--warning)]'
                    }
                  >
                    {item.kind.toUpperCase()}
                  </span>
                </div>
                {item.kind !== 'added' && (
                  <div className="mt-1 text-[11px] text-[var(--danger)]">
                    - {JSON.stringify(item.left)}
                  </div>
                )}
                {item.kind !== 'removed' && (
                  <div className="mt-0.5 text-[11px] text-[var(--success)]">
                    + {JSON.stringify(item.right)}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      }
    />
  );
}
