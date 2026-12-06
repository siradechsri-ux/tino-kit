'use client';

import { useState } from 'react';
import { Check, Coins, Copy, Dices, RefreshCw } from 'lucide-react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { useLanguage } from '@/hooks/useLanguage';
import { copyToClipboard } from '@/lib/downloadFile';

export type RandomMode = 'number' | 'color' | 'name' | 'picker' | 'dice';

function secureRandInt(min: number, max: number): number {
  const lo = Math.min(min, max);
  const hi = Math.max(min, max);
  const span = hi - lo + 1;
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const arr = new Uint32Array(1);
    window.crypto.getRandomValues(arr);
    return lo + (arr[0] % span);
  }
  return lo + Math.floor(Math.random() * span);
}

function hexToRgbHsl(hex: string) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
    else if (max === gn) h = ((bn - rn) / d + 2) * 60;
    else h = ((rn - gn) / d + 4) * 60;
  }
  return {
    rgb: `rgb(${r}, ${g}, ${b})`,
    hsl: `hsl(${Math.round(h)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`,
  };
}

const NAMES_FIRST = [
  'Narin', 'Maya', 'Kenji', 'Pimchanok', 'Liam', 'Sofia', 'Kittipong',
  'Elena', 'Arjun', 'Yuki', 'Chai', 'Grace', 'Mateo', 'Ananya', 'Noah',
];
const NAMES_LAST = [
  'Chaiyawat', 'Lin', 'Sato', 'Srisai', 'Carter', 'Moreno', 'Wattanapong',
  'Rossi', 'Patel', 'Tanaka', 'Brooks', 'Park', 'Jensen', 'Silva', 'Foster',
];

export function RandomTools({
  tool,
  mode,
}: {
  tool: ToolItem;
  mode: RandomMode;
}) {
  const { t } = useLanguage();
  const [minVal, setMinVal] = useState(1);
  const [maxVal, setMaxVal] = useState(100);
  const [count, setCount] = useState(mode === 'color' ? 6 : 10);
  const [uniqueOnly, setUniqueOnly] = useState(true);
  const [sorted, setSorted] = useState(false);

  const [numbers, setNumbers] = useState<number[]>([7, 19, 24, 38, 52, 66, 73, 81, 90, 98]);
  const [colors, setColors] = useState<string[]>([
    '#a9c27f', '#cfa074', '#8ea2ff', '#86bfa1', '#d08f86', '#c99ab0',
  ]);
  const [copiedColor, setCopiedColor] = useState<string | null>(null);
  const [names, setNames] = useState<{ full: string; username: string }[]>([
    { full: 'Narin Chaiyawat', username: 'narin.c82' },
    { full: 'Maya Lin', username: 'maya.l41' },
    { full: 'Kenji Sato', username: 'kenji.s19' },
    { full: 'Pimchanok Srisai', username: 'pimchanok.s77' },
  ]);

  const [pickerInput, setPickerInput] = useState(
    'Narin\nMaya\nKenji\nPimchanok\nKittipong\nSofia'
  );
  const [pickedWinner, setPickedWinner] = useState('Narin');
  const [shuffledList, setShuffledList] = useState<string[]>([]);

  const [diceSides, setDiceSides] = useState(20);
  const [diceCount, setDiceCount] = useState(2);
  const [diceRolls, setDiceRolls] = useState<number[]>([14, 18]);
  const [coinResult, setCoinResult] = useState<'Heads' | 'Tails' | null>(null);

  const generateNumbers = () => {
    const lo = Math.min(minVal, maxVal);
    const hi = Math.max(minVal, maxVal);
    const safeCount = Math.max(1, Math.min(200, count));
    const maxUnique = hi - lo + 1;
    const out: number[] = [];
    if (uniqueOnly && safeCount <= maxUnique) {
      const used = new Set<number>();
      while (out.length < safeCount) {
        const n = secureRandInt(lo, hi);
        if (!used.has(n)) {
          used.add(n);
          out.push(n);
        }
      }
    } else {
      for (let i = 0; i < safeCount; i++) out.push(secureRandInt(lo, hi));
    }
    if (sorted) out.sort((a, b) => a - b);
    setNumbers(out);
  };

  const generateColors = () => {
    const safeCount = Math.max(1, Math.min(24, count));
    const list: string[] = [];
    for (let i = 0; i < safeCount; i++) {
      const hex = `#${secureRandInt(0, 0xffffff).toString(16).padStart(6, '0')}`;
      list.push(hex);
    }
    setColors(list);
  };

  const generateNames = () => {
    const safeCount = Math.max(1, Math.min(50, count));
    const list = Array.from({ length: safeCount }, () => {
      const f = NAMES_FIRST[secureRandInt(0, NAMES_FIRST.length - 1)];
      const l = NAMES_LAST[secureRandInt(0, NAMES_LAST.length - 1)];
      return {
        full: `${f} ${l}`,
        username: `${f.toLowerCase()}.${l[0].toLowerCase()}${secureRandInt(10, 99)}`,
      };
    });
    setNames(list);
  };

  const handlePick = () => {
    const items = pickerInput
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    if (items.length === 0) return;
    setPickedWinner(items[secureRandInt(0, items.length - 1)]);
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = secureRandInt(0, i);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    setShuffledList(copy);
  };

  const handleRollDice = () => {
    const n = Math.max(1, Math.min(20, diceCount));
    setDiceRolls(Array.from({ length: n }, () => secureRandInt(1, diceSides)));
    setCoinResult(null);
  };

  const handleFlipCoin = () => {
    setCoinResult(secureRandInt(0, 1) === 0 ? 'Heads' : 'Tails');
  };

  const exportText =
    mode === 'number'
      ? numbers.join(', ')
      : mode === 'color'
        ? colors
            .map((hex) => {
              const c = hexToRgbHsl(hex);
              return `${hex} | ${c.rgb} | ${c.hsl}`;
            })
            .join('\n')
        : mode === 'name'
          ? names.map((n) => `${n.full} (@${n.username})`).join('\n')
          : mode === 'picker'
            ? `Winner: ${pickedWinner}\n\nShuffled:\n${shuffledList.join('\n')}`
            : coinResult
              ? `Coin Flip: ${coinResult}`
              : `${diceCount}d${diceSides}: [${diceRolls.join(', ')}] (Total: ${diceRolls.reduce((a, b) => a + b, 0)})`;

  return (
    <ToolWorkspace
      tool={tool}
      inputTitle={t('ตั้งค่าการสุ่ม', 'Randomizer Controls')}
      outputTitle={t('ผลลัพธ์การสุ่ม', 'Generated Result')}
      outputValue={exportText}
      downloadFilename={`${tool.slug}.txt`}
      leftPane={
        <div className="flex-1 space-y-4 p-5">
          {mode === 'number' && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1 text-xs">
                  <span className="text-[var(--ink-2)]">{t('ค่าต่ำสุด', 'Min')}</span>
                  <input type="number" value={minVal} onChange={(e) => setMinVal(Number(e.target.value))} className="jk-input w-full rounded-xl px-3 py-2 font-mono text-sm" />
                </label>
                <label className="block space-y-1 text-xs">
                  <span className="text-[var(--ink-2)]">{t('ค่าสูงสุด', 'Max')}</span>
                  <input type="number" value={maxVal} onChange={(e) => setMaxVal(Number(e.target.value))} className="jk-input w-full rounded-xl px-3 py-2 font-mono text-sm" />
                </label>
              </div>
              <label className="block space-y-1 text-xs">
                <span className="text-[var(--ink-2)]">{t('จำนวนที่ต้องการสุ่ม', 'Count')}</span>
                <input type="number" min={1} max={200} value={count} onChange={(e) => setCount(Number(e.target.value))} className="jk-input w-full rounded-xl px-3 py-2 font-mono text-sm" />
              </label>
              <div className="flex flex-wrap gap-4 text-xs text-[var(--ink-2)]">
                <label className="inline-flex items-center gap-1.5">
                  <input type="checkbox" checked={uniqueOnly} onChange={(e) => setUniqueOnly(e.target.checked)} className="accent-[var(--cat)]" />
                  {t('ไม่ซ้ำกัน', 'Unique only')}
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input type="checkbox" checked={sorted} onChange={(e) => setSorted(e.target.checked)} className="accent-[var(--cat)]" />
                  {t('เรียงลำดับจากน้อยไปมาก', 'Sort ascending')}
                </label>
              </div>
              <button type="button" onClick={generateNumbers} className="jk-btn-primary inline-flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm">
                <RefreshCw className="h-4 w-4" />
                {t('สุ่มตัวเลขใหม่', 'Generate Numbers')}
              </button>
            </>
          )}

          {(mode === 'color' || mode === 'name') && (
            <>
              <label className="block space-y-1 text-xs">
                <span className="text-[var(--ink-2)]">{t('จำนวนที่ต้องการสุ่ม', 'Count')}</span>
                <input type="number" min={1} max={24} value={count} onChange={(e) => setCount(Number(e.target.value))} className="jk-input w-full rounded-xl px-3 py-2 font-mono text-sm" />
              </label>
              <button
                type="button"
                onClick={mode === 'color' ? generateColors : generateNames}
                className="jk-btn-primary inline-flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm"
              >
                <RefreshCw className="h-4 w-4" />
                {mode === 'color' ? t('สุ่มพาเลตต์สีใหม่', 'Generate Colors') : t('สุ่มรายชื่อใหม่', 'Generate Names')}
              </button>
            </>
          )}

          {mode === 'picker' && (
            <>
              <label className="block space-y-1.5 text-xs">
                <span className="text-[var(--ink-2)]">{t('รายชื่อตัวเลือก (1 รายการต่อบรรทัด)', 'Items (one per line)')}</span>
                <textarea value={pickerInput} onChange={(e) => setPickerInput(e.target.value)} className="jk-input h-52 w-full rounded-xl p-3 font-mono text-sm" />
              </label>
              <button type="button" onClick={handlePick} className="jk-btn-primary inline-flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm">
                <Dices className="h-4 w-4" />
                {t('สุ่มผู้โชคดีและสลับลำดับ', 'Pick Winner & Shuffle')}
              </button>
            </>
          )}

          {mode === 'dice' && (
            <>
              <div className="space-y-2">
                <span className="text-xs font-semibold text-[var(--ink-2)]">
                  {t('ชนิดลูกเต๋า', 'Dice Type')}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {[4, 6, 8, 10, 12, 20, 100].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setDiceSides(s)}
                      className={`rounded-lg px-3 py-1.5 font-mono text-xs font-bold ${
                        diceSides === s ? 'jk-btn-primary' : 'jk-btn-secondary'
                      }`}
                    >
                      d{s}
                    </button>
                  ))}
                </div>
              </div>
              <label className="block space-y-1 text-xs">
                <span className="text-[var(--ink-2)]">{t('จำนวนลูกเต๋า', 'Number of Dice')}</span>
                <input type="number" min={1} max={20} value={diceCount} onChange={(e) => setDiceCount(Number(e.target.value))} className="jk-input w-full rounded-xl px-3 py-2 font-mono text-sm" />
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <button type="button" onClick={handleRollDice} className="jk-btn-primary inline-flex items-center justify-center gap-2 rounded-xl py-3 text-sm">
                  <Dices className="h-4 w-4" />
                  {t(`ทอย ${diceCount}d${diceSides}`, `Roll ${diceCount}d${diceSides}`)}
                </button>
                <button type="button" onClick={handleFlipCoin} className="jk-btn-secondary inline-flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold">
                  <Coins className="h-4 w-4" />
                  {t('โยนเหรียญ', 'Flip Coin')}
                </button>
              </div>
            </>
          )}
        </div>
      }
      rightPane={
        <div className="flex-1 overflow-y-auto p-5">
          {mode === 'number' && (
            <div className="flex flex-wrap gap-2">
              {numbers.map((n, i) => (
                <span
                  key={`${n}-${i}`}
                  className="rounded-xl border border-[var(--edge)] bg-[var(--field)] px-4 py-2.5 font-mono text-lg font-extrabold text-[var(--cat)]"
                >
                  {n}
                </span>
              ))}
            </div>
          )}

          {mode === 'color' && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {colors.map((hex) => {
                const { rgb, hsl } = hexToRgbHsl(hex);
                return (
                  <button
                    key={hex}
                    type="button"
                    onClick={async () => {
                      await copyToClipboard(hex);
                      setCopiedColor(hex);
                      setTimeout(() => setCopiedColor(null), 1200);
                    }}
                    className="flex items-center gap-3 rounded-xl border border-[var(--edge)] bg-[var(--field)] p-3 text-left hover:border-[var(--edge-strong)]"
                  >
                    <span
                      style={{ backgroundColor: hex }}
                      className="h-11 w-11 shrink-0 rounded-lg border border-black/15"
                    />
                    <div className="min-w-0 flex-1 font-mono">
                      <div className="flex items-center gap-1.5 text-sm font-bold text-[var(--ink)]">
                        <span>{hex.toUpperCase()}</span>
                        {copiedColor === hex ? (
                          <Check className="h-3.5 w-3.5 text-[var(--success)]" />
                        ) : (
                          <Copy className="h-3 w-3 text-[var(--ink-4)]" />
                        )}
                      </div>
                      <div className="truncate text-[10px] text-[var(--ink-3)]">
                        {rgb}
                      </div>
                      <div className="truncate text-[10px] text-[var(--ink-4)]">
                        {hsl}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {mode === 'name' && (
            <ul className="space-y-2">
              {names.map((item, idx) => (
                <li key={idx} className="flex items-center justify-between rounded-xl border border-[var(--edge)] bg-[var(--field)] px-4 py-2.5">
                  <span className="text-sm font-semibold text-[var(--ink)]">{item.full}</span>
                  <span className="font-mono text-xs text-[var(--cat)]">@{item.username}</span>
                </li>
              ))}
            </ul>
          )}

          {mode === 'picker' && (
            <div className="space-y-4">
              <div className="hub-hero rounded-2xl p-6 text-center">
                <div className="text-xs text-[var(--ink-2)]">{t('ผู้โชคดีที่ถูกเลือก', 'Selected Winner')}</div>
                <div className="mt-2 text-3xl font-extrabold text-[var(--ink)]">{pickedWinner}</div>
              </div>
              {shuffledList.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-[var(--ink-3)]">{t('ลำดับหลังสลับทั้งหมด:', 'Shuffled Order:')}</div>
                  {shuffledList.map((item, idx) => (
                    <div key={`${item}-${idx}`} className="flex items-center gap-2 rounded-lg border border-[var(--edge)] bg-[var(--field)] px-3 py-1.5 text-xs">
                      <span className="font-mono text-[var(--ink-4)]">{idx + 1}.</span>
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {mode === 'dice' && (
            <div className="flex h-full flex-col items-center justify-center gap-4">
              {coinResult ? (
                <div className="hub-hero rounded-2xl px-12 py-8 text-center">
                  <div className="text-xs text-[var(--ink-2)]">{t('ผลโยนเหรียญ', 'Coin Flip Result')}</div>
                  <div className="mt-2 text-4xl font-extrabold text-[var(--ink)]">
                    {coinResult === 'Heads' ? t('หัว (Heads)', 'Heads') : t('ก้อย (Tails)', 'Tails')}
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap justify-center gap-3">
                    {diceRolls.map((r, i) => (
                      <div key={i} className="hub-hero flex h-16 w-16 items-center justify-center rounded-2xl font-mono text-2xl font-extrabold text-[var(--ink)]">
                        {r}
                      </div>
                    ))}
                  </div>
                  <div className="font-mono text-sm text-[var(--ink-2)]">
                    {t('ผลรวมทั้งหมด:', 'Total:')}{' '}
                    <strong className="text-[var(--cat)]">
                      {diceRolls.reduce((a, b) => a + b, 0)}
                    </strong>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      }
    />
  );
}
