'use client';

import { useMemo, useState } from 'react';
import { BarChart3, Trash2 } from 'lucide-react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { useLanguage } from '@/hooks/useLanguage';

export type StatsMode = 'full' | 'stddev' | 'percentile';

const SAMPLE_NUMBERS = `12, 15, 18, 18, 21, 24, 25, 29, 31, 35, 38, 42, 44, 48, 95`;

function quantile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  if (sorted.length === 1) return sorted[0];
  const idx = (sorted.length - 1) * (p / 100);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

function fmt(n: number): string {
  return Number.isFinite(n)
    ? Number(n.toFixed(6)).toLocaleString('en-US', { maximumFractionDigits: 6 })
    : '—';
}

export function StatisticsTool({
  tool,
  mode = 'full',
}: {
  tool: ToolItem;
  mode?: StatsMode;
}) {
  const { t } = useLanguage();
  const [input, setInput] = useState(SAMPLE_NUMBERS);
  const [customP, setCustomP] = useState(90);

  const numbers = useMemo(() => {
    return input
      .split(/[\s,;\n\t]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map(Number)
      .filter((n) => Number.isFinite(n));
  }, [input]);

  const stats = useMemo(() => {
    const n = numbers.length;
    if (n === 0) return null;
    const sorted = [...numbers].sort((a, b) => a - b);
    const sum = sorted.reduce((acc, v) => acc + v, 0);
    const mean = sum / n;
    const median = quantile(sorted, 50);

    const freq = new Map<number, number>();
    let maxFreq = 0;
    for (const v of sorted) {
      const c = (freq.get(v) ?? 0) + 1;
      freq.set(v, c);
      if (c > maxFreq) maxFreq = c;
    }
    const modes =
      maxFreq > 1
        ? Array.from(freq.entries())
            .filter(([, c]) => c === maxFreq)
            .map(([v]) => v)
        : [];

    const sqDiffSum = sorted.reduce((acc, v) => acc + (v - mean) ** 2, 0);
    const popVariance = sqDiffSum / n;
    const popStdDev = Math.sqrt(popVariance);
    const sampleVariance = n > 1 ? sqDiffSum / (n - 1) : 0;
    const sampleStdDev = Math.sqrt(sampleVariance);

    const q1 = quantile(sorted, 25);
    const q3 = quantile(sorted, 75);
    const iqr = q3 - q1;
    const lowerFence = q1 - 1.5 * iqr;
    const upperFence = q3 + 1.5 * iqr;
    const outliers = sorted.filter((v) => v < lowerFence || v > upperFence);

    const percentiles = [10, 25, 50, 75, 90, 95, 99].map((p) => ({
      p,
      value: quantile(sorted, p),
    }));

    return {
      n,
      sum,
      min: sorted[0],
      max: sorted[n - 1],
      range: sorted[n - 1] - sorted[0],
      mean,
      median,
      modes,
      popVariance,
      popStdDev,
      sampleVariance,
      sampleStdDev,
      q1,
      q3,
      iqr,
      outliers,
      percentiles,
      customValue: quantile(sorted, Math.max(0, Math.min(100, customP))),
    };
  }, [numbers, customP]);

  const jsonExport = useMemo(() => {
    if (!stats) return '';
    return JSON.stringify(stats, null, 2);
  }, [stats]);

  return (
    <ToolWorkspace
      tool={tool}
      inputTitle={t(
        `ชุดตัวเลข (${numbers.length} ค่า — คั่นด้วย , ช่องว่าง หรือขึ้นบรรทัด)`,
        `Numbers (${numbers.length} values — comma, space, or newline separated)`
      )}
      outputTitle={t('ผลลัพธ์ทางสถิติ', 'Statistical Summary')}
      outputValue={jsonExport}
      downloadFilename="statistics-summary.json"
      downloadMimeType="application/json;charset=utf-8"
      toolbar={
        mode === 'percentile' || mode === 'full' ? (
          <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--ink-2)]">
            <label className="flex items-center gap-2">
              <span>{t('เปอร์เซ็นไทล์กำหนดเอง (P1–P99):', 'Custom Percentile (P1–P99):')}</span>
              <input
                type="number"
                min={0}
                max={100}
                value={customP}
                onChange={(e) => setCustomP(Number(e.target.value))}
                className="jk-input w-20 rounded-lg px-2 py-1 font-mono text-xs"
              />
            </label>
            {stats && (
              <span className="rounded-lg bg-[var(--cat)]/20 px-2.5 py-1 font-mono font-bold text-[var(--cat)]">
                P{customP} = {fmt(stats.customValue)}
              </span>
            )}
          </div>
        ) : undefined
      }
      inputActions={
        <>
          <button
            type="button"
            onClick={() => setInput(SAMPLE_NUMBERS)}
            className="jk-btn-secondary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs"
          >
            <BarChart3 className="h-3.5 w-3.5" />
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
          placeholder={t('ป้อนชุดตัวเลข เช่น 10, 20, 35, 42...', 'Enter numbers like 10, 20, 35, 42...')}
          className="h-full min-h-[460px] w-full flex-1 resize-none bg-[var(--field)] p-4 font-mono text-sm leading-relaxed text-[var(--ink)] focus:outline-none"
        />
      }
      rightPane={
        !stats ? (
          <div className="flex flex-1 items-center justify-center p-8 text-xs text-[var(--ink-4)]">
            {t('ป้อนตัวเลขอย่างน้อย 1 ค่าด้านซ้าย', 'Enter at least one number on the left')}
          </div>
        ) : (
          <div className="flex-1 space-y-4 overflow-y-auto p-4">
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {(mode === 'stddev'
                ? [
                    { label: t('ส่วนเบี่ยงเบนกลุ่มตัวอย่าง (s)', 'Sample Std Dev (s)'), value: fmt(stats.sampleStdDev) },
                    { label: t('ความแปรปรวนกลุ่มตัวอย่าง (s²)', 'Sample Variance (s²)'), value: fmt(stats.sampleVariance) },
                    { label: t('ส่วนเบี่ยงเบนประชากร (σ)', 'Population Std Dev (σ)'), value: fmt(stats.popStdDev) },
                    { label: t('ความแปรปรวนประชากร (σ²)', 'Population Variance (σ²)'), value: fmt(stats.popVariance) },
                    { label: t('ค่าเฉลี่ย (Mean)', 'Mean'), value: fmt(stats.mean) },
                    { label: t('จำนวนข้อมูล (n)', 'Count (n)'), value: String(stats.n) },
                  ]
                : [
                    { label: t('จำนวนข้อมูล (n)', 'Count (n)'), value: String(stats.n) },
                    { label: t('ผลรวม (Sum)', 'Sum'), value: fmt(stats.sum) },
                    { label: t('ค่าเฉลี่ย (Mean)', 'Mean'), value: fmt(stats.mean) },
                    { label: t('มัธยฐาน (Median)', 'Median'), value: fmt(stats.median) },
                    { label: t('ฐานนิยม (Mode)', 'Mode'), value: stats.modes.length ? stats.modes.join(', ') : t('ไม่มี', 'None') },
                    { label: t('SD กลุ่มตัวอย่าง (s)', 'Sample SD (s)'), value: fmt(stats.sampleStdDev) },
                    { label: t('SD ประชากร (σ)', 'Population SD (σ)'), value: fmt(stats.popStdDev) },
                    { label: t('ต่ำสุด / สูงสุด', 'Min / Max'), value: `${fmt(stats.min)} / ${fmt(stats.max)}` },
                    { label: t('พิสัย (Range)', 'Range'), value: fmt(stats.range) },
                  ]
              ).map((card) => (
                <div
                  key={card.label}
                  className="rounded-xl border border-[var(--edge)] bg-[var(--field)] p-3"
                >
                  <div className="text-[10px] font-medium text-[var(--ink-3)]">
                    {card.label}
                  </div>
                  <div className="mt-1 font-mono text-sm font-bold text-[var(--ink)]">
                    {card.value}
                  </div>
                </div>
              ))}
            </div>

            {/* Quartiles & Outliers */}
            <div className="rounded-xl border border-[var(--edge)] bg-[var(--field)] p-3.5">
              <div className="mb-2 text-xs font-bold text-[var(--ink)]">
                {t('ควอร์ไทล์ (Quartiles) และค่าผิดปกติ (Outliers)', 'Quartiles, IQR & Outliers')}
              </div>
              <div className="grid grid-cols-4 gap-2 font-mono text-xs">
                <div>
                  <span className="text-[var(--ink-4)]">Q1: </span>
                  <span className="font-bold">{fmt(stats.q1)}</span>
                </div>
                <div>
                  <span className="text-[var(--ink-4)]">Q2: </span>
                  <span className="font-bold">{fmt(stats.median)}</span>
                </div>
                <div>
                  <span className="text-[var(--ink-4)]">Q3: </span>
                  <span className="font-bold">{fmt(stats.q3)}</span>
                </div>
                <div>
                  <span className="text-[var(--ink-4)]">IQR: </span>
                  <span className="font-bold text-[var(--cat)]">
                    {fmt(stats.iqr)}
                  </span>
                </div>
              </div>
              <div className="mt-2 text-xs text-[var(--ink-3)]">
                {t('ค่าผิดปกติ (Tukey 1.5×IQR):', 'Outliers (1.5×IQR):')}{' '}
                <span className="font-mono font-bold text-[var(--warning)]">
                  {stats.outliers.length > 0
                    ? stats.outliers.join(', ')
                    : t('ไม่พบค่าผิดปกติ', 'None detected')}
                </span>
              </div>
            </div>

            {/* Percentile Table */}
            <div className="rounded-xl border border-[var(--edge)] bg-[var(--field)] p-3.5">
              <div className="mb-2 text-xs font-bold text-[var(--ink)]">
                {t('ตารางเปอร์เซ็นไทล์ (P10–P99)', 'Percentiles (P10–P99)')}
              </div>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                {stats.percentiles.map((item) => (
                  <div
                    key={item.p}
                    className="rounded-lg bg-[var(--surface-2)] p-2 text-center font-mono"
                  >
                    <div className="text-[10px] text-[var(--ink-4)]">
                      P{item.p}
                    </div>
                    <div className="text-xs font-bold text-[var(--ink)]">
                      {fmt(item.value)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )
      }
    />
  );
}
