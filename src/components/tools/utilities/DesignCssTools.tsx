'use client';

import { useMemo, useState } from 'react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { useLanguage } from '@/hooks/useLanguage';

export type DesignCssMode =
  | 'aspect-ratio'
  | 'dpi'
  | 'resolution'
  | 'px-rem'
  | 'viewport'
  | 'grid'
  | 'golden';

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const tmp = y;
    y = x % y;
    x = tmp;
  }
  return x || 1;
}

export function DesignCssTools({
  tool,
  mode,
}: {
  tool: ToolItem;
  mode: DesignCssMode;
}) {
  const { t } = useLanguage();
  const [w, setW] = useState(1920);
  const [h, setH] = useState(1080);
  const [targetW, setTargetW] = useState(1280);
  const [dpi, setDpi] = useState(300);
  const [diagInch, setDiagInch] = useState(27);
  const [px, setPx] = useState(24);
  const [rootPx, setRootPx] = useState(16);
  const [vpW, setVpW] = useState(1440);
  const [vpH, setVpH] = useState(900);
  const [gridBase, setGridBase] = useState(8);
  const [goldenBase, setGoldenBase] = useState(16);

  const output = useMemo(() => {
    const cards: { label: string; value: string; accent?: boolean }[] = [];

    if (mode === 'aspect-ratio') {
      const g = gcd(w, h);
      const rw = Math.round(w) / g;
      const rh = Math.round(h) / g;
      const scaledH = w > 0 ? Math.round((targetW * h) / w) : 0;
      cards.push(
        { label: t('สัดส่วนอย่างต่ำ', 'Aspect Ratio'), value: `${rw} : ${rh}`, accent: true },
        { label: `${t('ขนาดเมื่อกว้าง', 'Scaled at width')} ${targetW}px`, value: `${targetW} × ${scaledH} px` },
        { label: t('อัตราส่วนทศนิยม', 'Decimal Ratio'), value: h > 0 ? (w / h).toFixed(4) : '—' }
      );
    } else if (mode === 'dpi') {
      const safeDpi = Math.max(1, dpi);
      const inchW = w / safeDpi;
      const inchH = h / safeDpi;
      cards.push(
        { label: t('ขนาดพิมพ์ (นิ้ว)', 'Print Size (Inches)'), value: `${inchW.toFixed(2)}" × ${inchH.toFixed(2)}"`, accent: true },
        { label: t('ขนาดพิมพ์ (เซนติเมตร)', 'Print Size (cm)'), value: `${(inchW * 2.54).toFixed(2)} × ${(inchH * 2.54).toFixed(2)} cm` },
        { label: t('ความละเอียดที่ใช้', 'Resolution'), value: `${w} × ${h} px @ ${dpi} DPI` }
      );
    } else if (mode === 'resolution') {
      const mp = (w * h) / 1_000_000;
      const g = gcd(w, h);
      const ppi = diagInch > 0 ? Math.hypot(w, h) / diagInch : 0;
      cards.push(
        { label: t('ความละเอียดรวม', 'Megapixels'), value: `${mp.toFixed(2)} MP (${(w * h).toLocaleString()} px)`, accent: true },
        { label: t('สัดส่วนหน้าจอ', 'Aspect Ratio'), value: `${Math.round(w) / g} : ${Math.round(h) / g}` },
        { label: t(`ความหนาแน่นพิกเซล (${diagInch}")`, `Pixel Density (${diagInch}")`), value: `${ppi.toFixed(1)} PPI` }
      );
    } else if (mode === 'px-rem') {
      const r = Math.max(1, rootPx);
      const rem = px / r;
      cards.push(
        { label: `${px}px → rem / em`, value: `${Number(rem.toFixed(4))}rem  |  ${Number(rem.toFixed(4))}em`, accent: true },
        { label: `${px}rem → px`, value: `${px * r}px` },
        { label: t('สเกลอ้างอิง', 'Quick Scale'), value: [12, 14, 16, 20, 24, 32].map((v) => `${v}px=${Number((v / r).toFixed(3))}rem`).join(' · ') }
      );
    } else if (mode === 'viewport') {
      const vw = vpW > 0 ? (px / vpW) * 100 : 0;
      const vh = vpH > 0 ? (px / vpH) * 100 : 0;
      const vmin = Math.min(vpW, vpH) > 0 ? (px / Math.min(vpW, vpH)) * 100 : 0;
      const vmax = Math.max(vpW, vpH) > 0 ? (px / Math.max(vpW, vpH)) * 100 : 0;
      cards.push(
        { label: `${px}px → vw / vh`, value: `${vw.toFixed(3)}vw  |  ${vh.toFixed(3)}vh`, accent: true },
        { label: 'vmin / vmax', value: `${vmin.toFixed(3)}vmin  |  ${vmax.toFixed(3)}vmax` },
        { label: '1vw / 1vh in px', value: `${(vpW / 100).toFixed(2)}px  |  ${(vpH / 100).toFixed(2)}px` }
      );
    } else if (mode === 'grid') {
      const base = Math.max(1, gridBase);
      const nearest = Math.round(px / base) * base;
      const floorVal = Math.floor(px / base) * base;
      const ceilVal = Math.ceil(px / base) * base;
      cards.push(
        { label: `${t('ปัดลงกริดใกล้สุด', 'Nearest Grid Snap')} (${base}px)`, value: `${nearest}px (${nearest / base}×)`, accent: true },
        { label: t('ปัดลง / ปัดขึ้น', 'Snap Down / Up'), value: `${floorVal}px  /  ${ceilVal}px` },
        { label: t(`สเกลกริด ${base}px`, `${base}px Spacing Scale`), value: [1, 2, 3, 4, 6, 8, 10, 12].map((m) => `${m * base}px`).join(', ') }
      );
    } else if (mode === 'golden') {
      const phi = 1.61803398875;
      const larger = goldenBase * phi;
      const smaller = goldenBase / phi;
      const scale = [-1, 0, 1, 2, 3, 4].map((step) => ({
        step,
        val: Number((goldenBase * Math.pow(phi, step)).toFixed(2)),
      }));
      cards.push(
        { label: `${goldenBase} × φ (1.618)`, value: `${larger.toFixed(2)}px`, accent: true },
        { label: `${goldenBase} ÷ φ`, value: `${smaller.toFixed(2)}px` },
        { label: t('สเกลขนาดตัวอักษร Golden Ratio', 'Golden Type Scale'), value: scale.map((s) => `${s.val}px`).join(' → ') }
      );
    }

    return {
      cards,
      exportText: cards.map((c) => `${c.label}: ${c.value}`).join('\n'),
    };
  }, [mode, w, h, targetW, dpi, diagInch, px, rootPx, vpW, vpH, gridBase, goldenBase, t]);

  return (
    <ToolWorkspace
      tool={tool}
      inputTitle={t('ค่าขนาดและหน่วย', 'Design & CSS Inputs')}
      outputTitle={t('ผลลัพธ์', 'Computed Values')}
      outputValue={output.exportText}
      downloadFilename={`${tool.slug}.txt`}
      leftPane={
        <div className="flex-1 space-y-4 p-5">
          {(mode === 'aspect-ratio' || mode === 'dpi' || mode === 'resolution') && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1 text-xs">
                  <span className="text-[var(--ink-2)]">{t('ความกว้าง (px)', 'Width (px)')}</span>
                  <input type="number" value={w} onChange={(e) => setW(Number(e.target.value))} className="jk-input w-full rounded-xl px-3 py-2 font-mono text-sm" />
                </label>
                <label className="block space-y-1 text-xs">
                  <span className="text-[var(--ink-2)]">{t('ความสูง (px)', 'Height (px)')}</span>
                  <input type="number" value={h} onChange={(e) => setH(Number(e.target.value))} className="jk-input w-full rounded-xl px-3 py-2 font-mono text-sm" />
                </label>
              </div>
              {mode === 'aspect-ratio' && (
                <label className="block space-y-1 text-xs">
                  <span className="text-[var(--ink-2)]">{t('ความกว้างใหม่ที่ต้องการปรับสเกล (px)', 'Scale to New Width (px)')}</span>
                  <input type="number" value={targetW} onChange={(e) => setTargetW(Number(e.target.value))} className="jk-input w-full rounded-xl px-3 py-2 font-mono text-sm" />
                </label>
              )}
              {mode === 'dpi' && (
                <label className="block space-y-1 text-xs">
                  <span className="text-[var(--ink-2)]">DPI (72 / 150 / 300)</span>
                  <input type="number" value={dpi} onChange={(e) => setDpi(Number(e.target.value))} className="jk-input w-full rounded-xl px-3 py-2 font-mono text-sm" />
                </label>
              )}
              {mode === 'resolution' && (
                <label className="block space-y-1 text-xs">
                  <span className="text-[var(--ink-2)]">{t('ขนาดหน้าจอแนวทแยง (นิ้ว)', 'Diagonal Screen Size (inches)')}</span>
                  <input type="number" step="0.1" value={diagInch} onChange={(e) => setDiagInch(Number(e.target.value))} className="jk-input w-full rounded-xl px-3 py-2 font-mono text-sm" />
                </label>
              )}
            </>
          )}

          {mode === 'px-rem' && (
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1 text-xs">
                <span className="text-[var(--ink-2)]">{t('ค่าขนาด (px หรือ rem)', 'Size Value')}</span>
                <input type="number" step="any" value={px} onChange={(e) => setPx(Number(e.target.value))} className="jk-input w-full rounded-xl px-3 py-2 font-mono text-sm" />
              </label>
              <label className="block space-y-1 text-xs">
                <span className="text-[var(--ink-2)]">{t('Root Font Size (px)', 'Root Font Size (px)')}</span>
                <input type="number" value={rootPx} onChange={(e) => setRootPx(Number(e.target.value))} className="jk-input w-full rounded-xl px-3 py-2 font-mono text-sm" />
              </label>
            </div>
          )}

          {mode === 'viewport' && (
            <>
              <label className="block space-y-1 text-xs">
                <span className="text-[var(--ink-2)]">{t('ขนาดองค์ประกอบ (px)', 'Element Size (px)')}</span>
                <input type="number" value={px} onChange={(e) => setPx(Number(e.target.value))} className="jk-input w-full rounded-xl px-3 py-2 font-mono text-sm" />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1 text-xs">
                  <span className="text-[var(--ink-2)]">Viewport Width (px)</span>
                  <input type="number" value={vpW} onChange={(e) => setVpW(Number(e.target.value))} className="jk-input w-full rounded-xl px-3 py-2 font-mono text-sm" />
                </label>
                <label className="block space-y-1 text-xs">
                  <span className="text-[var(--ink-2)]">Viewport Height (px)</span>
                  <input type="number" value={vpH} onChange={(e) => setVpH(Number(e.target.value))} className="jk-input w-full rounded-xl px-3 py-2 font-mono text-sm" />
                </label>
              </div>
            </>
          )}

          {mode === 'grid' && (
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1 text-xs">
                <span className="text-[var(--ink-2)]">{t('ค่าขนาดที่ต้องการปัด (px)', 'Target Size (px)')}</span>
                <input type="number" value={px} onChange={(e) => setPx(Number(e.target.value))} className="jk-input w-full rounded-xl px-3 py-2 font-mono text-sm" />
              </label>
              <label className="block space-y-1 text-xs">
                <span className="text-[var(--ink-2)]">{t('ขนาดกริดฐาน (px)', 'Grid Base (px)')}</span>
                <input type="number" value={gridBase} onChange={(e) => setGridBase(Number(e.target.value))} className="jk-input w-full rounded-xl px-3 py-2 font-mono text-sm" />
              </label>
            </div>
          )}

          {mode === 'golden' && (
            <label className="block space-y-1 text-xs">
              <span className="text-[var(--ink-2)]">{t('ขนาดฐาน (Base Size px)', 'Base Size (px)')}</span>
              <input type="number" step="any" value={goldenBase} onChange={(e) => setGoldenBase(Number(e.target.value))} className="jk-input w-full rounded-xl px-3 py-2 font-mono text-sm" />
            </label>
          )}
        </div>
      }
      rightPane={
        <div className="flex flex-1 flex-col justify-center gap-3 p-5">
          {output.cards.map((card) => (
            <div
              key={card.label}
              className={
                card.accent
                  ? 'hub-hero rounded-2xl p-4'
                  : 'rounded-xl border border-[var(--edge)] bg-[var(--field)] p-4'
              }
            >
              <div className="text-xs font-medium text-[var(--ink-3)]">
                {card.label}
              </div>
              <div className="mt-1 font-mono text-base font-extrabold text-[var(--ink)]">
                {card.value}
              </div>
            </div>
          ))}
        </div>
      }
    />
  );
}
