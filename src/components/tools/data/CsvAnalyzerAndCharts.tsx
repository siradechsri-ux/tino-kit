'use client';

import { useMemo, useState } from 'react';
import { BarChart3, Trash2 } from 'lucide-react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { useLanguage } from '@/hooks/useLanguage';
import { isCellMissing, parseCsvString } from '@/lib/csvUtils';

type ChartType = 'bar' | 'line' | 'pie' | 'scatter' | 'histogram';

const SAMPLE_CSV = `month,revenue,orders,visitors
Jan,124000,320,4100
Feb,142000,365,4600
Mar,138000,350,4450
Apr,168000,420,5200
May,195000,490,6100
Jun,212000,535,6800`;

const CHART_COLORS = [
  '#a9c27f',
  '#cfa074',
  '#8ea2ff',
  '#86bfa1',
  '#d08f86',
  '#d9c06a',
  '#c99ab0',
  '#83b9bf',
];

function buildSvgMarkup(
  chartType: ChartType,
  labels: string[],
  values: number[],
  xValues: number[],
  xLabel: string,
  yLabel: string
): string {
  const w = 640;
  const h = 380;
  const pad = { top: 30, right: 24, bottom: 52, left: 68 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  if (values.length === 0) return '';

  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  if (chartType === 'pie') {
    const total = values.reduce((a, b) => a + Math.max(0, b), 0) || 1;
    const cx = 220;
    const cy = 190;
    const r = 130;
    let angle = -Math.PI / 2;
    const slices: string[] = [];
    const legend: string[] = [];

    values.slice(0, 12).forEach((v, i) => {
      const frac = Math.max(0, v) / total;
      const nextAngle = angle + frac * Math.PI * 2;
      const x1 = cx + r * Math.cos(angle);
      const y1 = cy + r * Math.sin(angle);
      const x2 = cx + r * Math.cos(nextAngle);
      const y2 = cy + r * Math.sin(nextAngle);
      const large = frac > 0.5 ? 1 : 0;
      const color = CHART_COLORS[i % CHART_COLORS.length];
      slices.push(
        `<path d="M ${cx} ${cy} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 ${large} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z" fill="${color}" stroke="#161513" stroke-width="2" />`
      );
      legend.push(
        `<rect x="390" y="${48 + i * 24}" width="12" height="12" rx="3" fill="${color}" />` +
          `<text x="410" y="${58 + i * 24}" fill="#e6e2da" font-size="12" font-family="monospace">${esc(labels[i] ?? `#${i + 1}`)} (${(frac * 100).toFixed(1)}%)</text>`
      );
      angle = nextAngle;
    });

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" style="background:#161513;border-radius:12px">${slices.join('')}${legend.join('')}</svg>`;
  }

  if (chartType === 'histogram') {
    const min = Math.min(...values);
    const max = Math.max(...values);
    const binCount = Math.min(8, Math.max(3, Math.ceil(Math.sqrt(values.length))));
    const step = (max - min || 1) / binCount;
    const bins = Array.from({ length: binCount }, () => 0);
    values.forEach((v) => {
      const idx = Math.min(binCount - 1, Math.floor((v - min) / step));
      bins[idx] += 1;
    });
    const maxBin = Math.max(...bins, 1);
    const barW = plotW / binCount - 8;
    const bars = bins
      .map((count, i) => {
        const bh = (count / maxBin) * plotH;
        const x = pad.left + i * (plotW / binCount) + 4;
        const y = pad.top + plotH - bh;
        const lbl = `${(min + i * step).toFixed(0)}`;
        return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="4" fill="#a9c27f" />` +
          `<text x="${(x + barW / 2).toFixed(1)}" y="${(y - 6).toFixed(1)}" text-anchor="middle" fill="#e6e2da" font-size="11">${count}</text>` +
          `<text x="${(x + barW / 2).toFixed(1)}" y="${h - 20}" text-anchor="middle" fill="#9a958b" font-size="10">${lbl}</text>`;
      })
      .join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" style="background:#161513;border-radius:12px"><line x1="${pad.left}" y1="${pad.top + plotH}" x2="${w - pad.right}" y2="${pad.top + plotH}" stroke="#444" />${bars}</svg>`;
  }

  if (chartType === 'scatter') {
    const minX = Math.min(...xValues);
    const maxX = Math.max(...xValues);
    const minY = Math.min(...values);
    const maxY = Math.max(...values);
    const rangeX = maxX - minX || 1;
    const rangeY = maxY - minY || 1;
    const dots = values
      .map((y, i) => {
        const px = pad.left + ((xValues[i] - minX) / rangeX) * plotW;
        const py = pad.top + plotH - ((y - minY) / rangeY) * plotH;
        return `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="6" fill="#cfa074" opacity="0.9" />`;
      })
      .join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" style="background:#161513;border-radius:12px"><line x1="${pad.left}" y1="${pad.top}" x2="${pad.left}" y2="${pad.top + plotH}" stroke="#444" /><line x1="${pad.left}" y1="${pad.top + plotH}" x2="${w - pad.right}" y2="${pad.top + plotH}" stroke="#444" />${dots}<text x="${w / 2}" y="${h - 14}" text-anchor="middle" fill="#9a958b" font-size="11">${esc(xLabel)} vs ${esc(yLabel)}</text></svg>`;
  }

  const maxV = Math.max(...values, 1);
  const grid = [0, 0.25, 0.5, 0.75, 1]
    .map((frac) => {
      const y = pad.top + plotH * (1 - frac);
      const val = (maxV * frac).toLocaleString('en-US', { maximumFractionDigits: 1 });
      return `<line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${w - pad.right}" y2="${y.toFixed(1)}" stroke="rgba(255,255,255,0.08)" />` +
        `<text x="${pad.left - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="#9a958b" font-size="10" font-family="monospace">${val}</text>`;
    })
    .join('');

  if (chartType === 'line') {
    const stepX = values.length > 1 ? plotW / (values.length - 1) : 0;
    const pts = values.map((v, i) => ({
      x: pad.left + i * stepX,
      y: pad.top + plotH - (Math.max(0, v) / maxV) * plotH,
    }));
    const poly = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const circles = pts
      .map(
        (p, i) =>
          `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.5" fill="#a9c27f" />` +
          `<text x="${p.x.toFixed(1)}" y="${h - 20}" text-anchor="middle" fill="#9a958b" font-size="10">${esc((labels[i] ?? '').slice(0, 10))}</text>`
      )
      .join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" style="background:#161513;border-radius:12px">${grid}<polyline fill="none" stroke="#a9c27f" stroke-width="3" points="${poly}" />${circles}</svg>`;
  }

  // bar
  const slice = values.slice(0, 20);
  const barW = Math.max(10, plotW / slice.length - 10);
  const bars = slice
    .map((v, i) => {
      const bh = (Math.max(0, v) / maxV) * plotH;
      const x = pad.left + i * (plotW / slice.length) + 5;
      const y = pad.top + plotH - bh;
      const color = CHART_COLORS[i % CHART_COLORS.length];
      return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="5" fill="${color}" />` +
        `<text x="${(x + barW / 2).toFixed(1)}" y="${h - 20}" text-anchor="middle" fill="#9a958b" font-size="10">${esc((labels[i] ?? '').slice(0, 10))}</text>`;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" style="background:#161513;border-radius:12px">${grid}${bars}</svg>`;
}

export function CsvAnalyzerAndCharts({
  tool,
  mode,
}: {
  tool: ToolItem;
  mode: 'analyzer' | 'chart';
}) {
  const { t } = useLanguage();
  const [input, setInput] = useState(SAMPLE_CSV);
  const [chartType, setChartType] = useState<ChartType>('bar');
  const [xCol, setXCol] = useState('month');
  const [yCol, setYCol] = useState('revenue');

  const parsed = useMemo(() => parseCsvString(input, { trimHeaders: true }), [input]);

  const profiles = useMemo(() => {
    return parsed.headers.map((header) => {
      const vals = parsed.rows.map((r) => (r[header] ?? '').trim());
      const missing = vals.filter((v) => isCellMissing(v)).length;
      const nonEmpty = vals.filter((v) => !isCellMissing(v));
      const unique = new Set(nonEmpty).size;
      const nums = nonEmpty.map(Number).filter((n) => Number.isFinite(n));
      const isNumeric = nonEmpty.length > 0 && nums.length === nonEmpty.length;

      let min: number | null = null;
      let max: number | null = null;
      let mean: number | null = null;
      let stdDev: number | null = null;

      if (isNumeric && nums.length > 0) {
        min = Math.min(...nums);
        max = Math.max(...nums);
        mean = nums.reduce((a, b) => a + b, 0) / nums.length;
        const variance =
          nums.reduce((acc, v) => acc + (v - mean!) ** 2, 0) / nums.length;
        stdDev = Math.sqrt(variance);
      }

      return {
        column: header,
        type: isNumeric ? 'number' : 'string',
        count: vals.length,
        missing,
        unique,
        min,
        max,
        mean,
        stdDev,
      };
    });
  }, [parsed]);

  const effectiveX = parsed.headers.includes(xCol)
    ? xCol
    : parsed.headers[0] ?? '';
  const numericCols = profiles
    .filter((p) => p.type === 'number')
    .map((p) => p.column);
  const effectiveY = parsed.headers.includes(yCol)
    ? yCol
    : numericCols[0] ?? parsed.headers[1] ?? parsed.headers[0] ?? '';

  const svgMarkup = useMemo(() => {
    if (mode !== 'chart' || parsed.rows.length === 0) return '';
    const labels = parsed.rows.map((r) => (r[effectiveX] ?? '').trim());
    const yVals = parsed.rows.map((r) => Number(r[effectiveY]) || 0);
    const xVals = parsed.rows.map((r, i) => {
      const n = Number(r[effectiveX]);
      return Number.isFinite(n) ? n : i + 1;
    });
    return buildSvgMarkup(
      chartType,
      labels,
      yVals,
      xVals,
      effectiveX,
      effectiveY
    );
  }, [mode, parsed.rows, effectiveX, effectiveY, chartType]);

  const outputValue =
    mode === 'chart' ? svgMarkup : JSON.stringify(profiles, null, 2);

  return (
    <ToolWorkspace
      tool={tool}
      inputTitle={t('ข้อมูล CSV นำเข้า', 'CSV Dataset')}
      outputTitle={
        mode === 'chart'
          ? t('กราฟ SVG แบบโต้ตอบ', 'Interactive SVG Chart')
          : t('รายงานวิเคราะห์รายคอลัมน์', 'Column Profile Report')
      }
      outputValue={outputValue}
      downloadFilename={mode === 'chart' ? `chart-${chartType}.svg` : 'csv-profile.json'}
      downloadMimeType={
        mode === 'chart'
          ? 'image/svg+xml;charset=utf-8'
          : 'application/json;charset=utf-8'
      }
      toolbar={
        mode === 'chart' ? (
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'bar', th: 'แท่ง', en: 'Bar' },
                  { id: 'line', th: 'เส้น', en: 'Line' },
                  { id: 'pie', th: 'วงกลม', en: 'Pie' },
                  { id: 'histogram', th: 'ฮิสโทแกรม', en: 'Histogram' },
                  { id: 'scatter', th: 'กระจาย', en: 'Scatter' },
                ] as const
              ).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setChartType(c.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    chartType === c.id ? 'jk-btn-primary' : 'jk-btn-secondary'
                  }`}
                >
                  {t(c.th, c.en)}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-1.5 text-[var(--ink-2)]">
                <span>X:</span>
                <select
                  value={effectiveX}
                  onChange={(e) => setXCol(e.target.value)}
                  className="jk-input rounded-lg px-2 py-1 text-xs"
                >
                  {parsed.headers.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-1.5 text-[var(--ink-2)]">
                <span>Y:</span>
                <select
                  value={effectiveY}
                  onChange={(e) => setYCol(e.target.value)}
                  className="jk-input rounded-lg px-2 py-1 text-xs"
                >
                  {parsed.headers.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
        ) : undefined
      }
      inputActions={
        <>
          <button
            type="button"
            onClick={() => setInput(SAMPLE_CSV)}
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
          spellCheck={false}
          className="h-full min-h-[460px] w-full flex-1 resize-none bg-[var(--field)] p-4 font-mono text-xs leading-relaxed text-[var(--ink)] focus:outline-none"
        />
      }
      rightPane={
        mode === 'chart' ? (
          <div className="flex flex-1 flex-col items-center justify-center p-4">
            {svgMarkup ? (
              <div
                className="w-full overflow-x-auto"
                dangerouslySetInnerHTML={{ __html: svgMarkup }}
              />
            ) : (
              <div className="text-xs text-[var(--ink-4)]">
                {t('วางข้อมูล CSV ด้านซ้ายเพื่อสร้างกราฟ', 'Paste CSV on the left to plot a chart')}
              </div>
            )}
          </div>
        ) : (
          <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
            {profiles.map((p) => (
              <div
                key={p.column}
                className="rounded-xl border border-[var(--edge)] bg-[var(--field)] p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-sm font-bold text-[var(--ink)]">
                    {p.column}
                  </span>
                  <span className="rounded-md bg-[var(--cat)]/20 px-2 py-0.5 font-mono text-[10px] font-bold text-[var(--cat)]">
                    {p.type}
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-2 font-mono text-[11px] text-[var(--ink-3)] sm:grid-cols-6">
                  <div>
                    <span className="block text-[9px]">COUNT</span>
                    <strong className="text-[var(--ink)]">{p.count}</strong>
                  </div>
                  <div>
                    <span className="block text-[9px]">UNIQUE</span>
                    <strong className="text-[var(--ink)]">{p.unique}</strong>
                  </div>
                  <div>
                    <span className="block text-[9px]">MISSING</span>
                    <strong className={p.missing > 0 ? 'text-[var(--warning)]' : 'text-[var(--ink)]'}>
                      {p.missing}
                    </strong>
                  </div>
                  {p.type === 'number' && (
                    <>
                      <div>
                        <span className="block text-[9px]">MIN</span>
                        <strong className="text-[var(--ink)]">
                          {p.min?.toLocaleString()}
                        </strong>
                      </div>
                      <div>
                        <span className="block text-[9px]">MEAN</span>
                        <strong className="text-[var(--cat)]">
                          {p.mean?.toFixed(2)}
                        </strong>
                      </div>
                      <div>
                        <span className="block text-[9px]">MAX</span>
                        <strong className="text-[var(--ink)]">
                          {p.max?.toLocaleString()}
                        </strong>
                      </div>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      }
    />
  );
}
