'use client';

import { useMemo, useState } from 'react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { useLanguage } from '@/hooks/useLanguage';

export type MathToolMode =
  | 'percentage'
  | 'percentage-change'
  | 'ratio'
  | 'proportion'
  | 'average'
  | 'weighted-average'
  | 'prime'
  | 'gcd-lcm'
  | 'factorial'
  | 'exponent'
  | 'logarithm'
  | 'modulo'
  | 'quadratic'
  | 'fraction';

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x;
}

function lcm(a: number, b: number): number {
  const g = gcd(a, b);
  return g === 0 ? 0 : Math.abs(Math.trunc(a) * Math.trunc(b)) / g;
}

function isPrime(n: number): boolean {
  if (!Number.isInteger(n) || n < 2) return false;
  if (n % 2 === 0) return n === 2;
  for (let i = 3; i * i <= n; i += 2) {
    if (n % i === 0) return false;
  }
  return true;
}

function factorize(n: number): number[] {
  let num = Math.abs(Math.trunc(n));
  if (num < 2) return [];
  const factors: number[] = [];
  while (num % 2 === 0) {
    factors.push(2);
    num /= 2;
  }
  for (let i = 3; i * i <= num; i += 2) {
    while (num % i === 0) {
      factors.push(i);
      num /= i;
    }
  }
  if (num > 1) factors.push(num);
  return factors;
}

function fmt(n: number): string {
  if (!Number.isFinite(n)) return '—';
  return Number(n.toPrecision(10)).toLocaleString('en-US', {
    maximumFractionDigits: 8,
  });
}

export function MathCalculators({
  tool,
  mode,
}: {
  tool: ToolItem;
  mode: MathToolMode;
}) {
  const { t } = useLanguage();

  const [n1, setN1] = useState(() => {
    if (mode === 'percentage') return 25;
    if (mode === 'percentage-change') return 120;
    if (mode === 'ratio' || mode === 'proportion') return 16;
    if (mode === 'prime') return 97;
    if (mode === 'factorial') return 25;
    if (mode === 'exponent') return 2;
    if (mode === 'logarithm') return 1024;
    if (mode === 'modulo') return -17;
    if (mode === 'quadratic') return 1;
    if (mode === 'fraction') return 3;
    return 10;
  });
  const [n2, setN2] = useState(() => {
    if (mode === 'percentage') return 400;
    if (mode === 'percentage-change') return 156;
    if (mode === 'ratio' || mode === 'proportion') return 9;
    if (mode === 'exponent') return 10;
    if (mode === 'logarithm') return 2;
    if (mode === 'modulo') return 5;
    if (mode === 'quadratic') return -5;
    if (mode === 'fraction') return 4;
    return 5;
  });
  const [n3, setN3] = useState(() => {
    if (mode === 'ratio' || mode === 'proportion') return 1920;
    if (mode === 'quadratic') return 6;
    if (mode === 'fraction') return 5;
    return 2;
  });
  const [n4, setN4] = useState(() => (mode === 'fraction' ? 6 : 3));
  const [fracOp, setFracOp] = useState<'+' | '-' | '*' | '/'>('+');
  const [listText, setListText] = useState(
    mode === 'gcd-lcm'
      ? '24, 36, 60'
      : mode === 'weighted-average'
        ? '85:3\n92:4\n78:2\n95:3'
        : '12, 18, 25, 31, 44'
  );

  const computed = useMemo(() => {
    const cards: { label: string; value: string; accent?: boolean }[] = [];

    if (mode === 'percentage') {
      const pctOf = (n1 / 100) * n2;
      const whatPct = n2 !== 0 ? (n1 / n2) * 100 : 0;
      const diffPct =
        n1 + n2 !== 0 ? (Math.abs(n1 - n2) / ((Math.abs(n1) + Math.abs(n2)) / 2)) * 100 : 0;
      cards.push(
        { label: `${n1}% ${t('ของ', 'of')} ${n2}`, value: fmt(pctOf), accent: true },
        { label: `${n1} ${t('คิดเป็นกี่ % ของ', 'is what % of')} ${n2}`, value: `${fmt(whatPct)}%` },
        { label: t('เพิ่มขึ้น', 'Increase by %'), value: fmt(n2 + pctOf) },
        { label: t('ผลต่างเปอร์เซ็นต์', 'Percentage Difference'), value: `${fmt(diffPct)}%` }
      );
    } else if (mode === 'percentage-change') {
      const diff = n2 - n1;
      const pct = n1 !== 0 ? (diff / Math.abs(n1)) * 100 : 0;
      cards.push(
        {
          label: t('เปอร์เซ็นต์เปลี่ยนแปลง', 'Percentage Change'),
          value: `${pct >= 0 ? '+' : ''}${fmt(pct)}%`,
          accent: true,
        },
        { label: t('ผลต่างสุทธิ', 'Absolute Difference'), value: `${diff >= 0 ? '+' : ''}${fmt(diff)}` },
        { label: t('ตัวคูณ (Multiplier)', 'Multiplier'), value: n1 !== 0 ? `${fmt(n2 / n1)}×` : '—' }
      );
    } else if (mode === 'ratio' || mode === 'proportion') {
      const g = gcd(Math.round(n1), Math.round(n2)) || 1;
      const x = n1 !== 0 ? (n2 * n3) / n1 : 0;
      cards.push(
        { label: `${n1} : ${n2} = ${n3} : x → x`, value: fmt(x), accent: true },
        { label: t('อัตราส่วนอย่างต่ำ', 'Simplified Ratio'), value: `${Math.round(n1) / g} : ${Math.round(n2) / g}` },
        { label: t('ค่าอัตราส่วนทศนิยม', 'Decimal Ratio (a/b)'), value: n2 !== 0 ? fmt(n1 / n2) : '—' }
      );
    } else if (mode === 'average') {
      const nums = listText
        .split(/[\s,;\n]+/)
        .map(Number)
        .filter((v) => Number.isFinite(v));
      const sum = nums.reduce((a, b) => a + b, 0);
      const mean = nums.length ? sum / nums.length : 0;
      cards.push(
        { label: t('ค่าเฉลี่ย (Mean)', 'Average (Mean)'), value: fmt(mean), accent: true },
        { label: t('ผลรวม (Sum)', 'Sum'), value: fmt(sum) },
        { label: t('จำนวนข้อมูล', 'Count'), value: String(nums.length) },
        {
          label: t('ต่ำสุด / สูงสุด', 'Min / Max'),
          value: nums.length ? `${fmt(Math.min(...nums))} / ${fmt(Math.max(...nums))}` : '—',
        }
      );
    } else if (mode === 'weighted-average') {
      const pairs = listText
        .split('\n')
        .map((line) => line.split(/[:,\s]+/).map(Number))
        .filter((p) => p.length >= 2 && Number.isFinite(p[0]) && Number.isFinite(p[1]));
      const totalW = pairs.reduce((acc, [, w]) => acc + w, 0);
      const weightedSum = pairs.reduce((acc, [v, w]) => acc + v * w, 0);
      const avg = totalW !== 0 ? weightedSum / totalW : 0;
      cards.push(
        { label: t('ค่าเฉลี่ยถ่วงน้ำหนัก', 'Weighted Average'), value: fmt(avg), accent: true },
        { label: t('ผลรวมน้ำหนักทั้งหมด', 'Total Weight'), value: fmt(totalW) },
        { label: t('ผลรวม (ค่า × น้ำหนัก)', 'Weighted Sum'), value: fmt(weightedSum) },
        { label: t('จำนวนรายการ', 'Items'), value: String(pairs.length) }
      );
    } else if (mode === 'prime') {
      const val = Math.max(0, Math.trunc(n1));
      const prime = isPrime(val);
      const factors = factorize(val);
      let nextP = Math.max(2, val + 1);
      while (!isPrime(nextP) && nextP < val + 100000) nextP++;
      cards.push(
        {
          label: `${val}`,
          value: prime ? t('เป็นจำนวนเฉพาะ (Prime)', 'Prime Number ✓') : t('ไม่ใช่จำนวนเฉพาะ (Composite)', 'Not Prime'),
          accent: true,
        },
        { label: t('แยกตัวประกอบเฉพาะ', 'Prime Factorization'), value: factors.length ? factors.join(' × ') : String(val) },
        { label: t('จำนวนเฉพาะตัวถัดไป', 'Next Prime'), value: String(nextP) }
      );
    } else if (mode === 'gcd-lcm') {
      const nums = listText
        .split(/[\s,;\n]+/)
        .map((s) => Math.abs(Math.trunc(Number(s))))
        .filter((v) => Number.isFinite(v) && v > 0);
      const g = nums.length ? nums.reduce((acc, v) => gcd(acc, v)) : 0;
      const l = nums.length ? nums.reduce((acc, v) => lcm(acc, v)) : 0;
      cards.push(
        { label: t('ห.ร.ม. (GCD)', 'Greatest Common Divisor (GCD)'), value: String(g), accent: true },
        { label: t('ค.ร.น. (LCM)', 'Least Common Multiple (LCM)'), value: String(l), accent: true },
        { label: t('จำนวนที่นำมาคำนวณ', 'Numbers'), value: nums.join(', ') || '—' }
      );
    } else if (mode === 'factorial') {
      const k = Math.max(0, Math.min(2000, Math.trunc(n1)));
      let fact = BigInt(1);
      for (let i = BigInt(2); i <= BigInt(k); i++) fact *= i;
      const str = fact.toString();
      cards.push(
        { label: `${k}! (${str.length} ${t('หลัก', 'digits')})`, value: str.length > 160 ? `${str.slice(0, 160)}...` : str, accent: true },
        { label: t('จำนวนหลักทั้งหมด', 'Total Digits'), value: String(str.length) },
        { label: t('จำนวนเลข 0 ต่อท้าย', 'Trailing Zeros'), value: String(str.match(/0*$/)?.[0].length ?? 0) }
      );
    } else if (mode === 'exponent') {
      const pow = Math.pow(n1, n2);
      const nthRoot = n2 !== 0 ? Math.pow(Math.abs(n1), 1 / n2) * (n1 < 0 && Math.abs(n2) % 2 === 1 ? -1 : 1) : NaN;
      cards.push(
        { label: `${n1} ^ ${n2}`, value: fmt(pow), accent: true },
        { label: `${n2}√(${n1})`, value: fmt(nthRoot) },
        { label: `√(${n1})`, value: n1 >= 0 ? fmt(Math.sqrt(n1)) : 'NaN' },
        { label: `∛(${n1})`, value: fmt(Math.cbrt(n1)) }
      );
    } else if (mode === 'logarithm') {
      const valid = n1 > 0 && n2 > 0 && n2 !== 1;
      cards.push(
        { label: `log_${n2}(${n1})`, value: valid ? fmt(Math.log(n1) / Math.log(n2)) : '—', accent: true },
        { label: `ln(${n1})`, value: n1 > 0 ? fmt(Math.log(n1)) : '—' },
        { label: `log₁₀(${n1})`, value: n1 > 0 ? fmt(Math.log10(n1)) : '—' },
        { label: `log₂(${n1})`, value: n1 > 0 ? fmt(Math.log2(n1)) : '—' }
      );
    } else if (mode === 'modulo') {
      const b = n2 === 0 ? 1 : n2;
      const rem = n1 % b;
      const eucMod = ((n1 % b) + Math.abs(b)) % Math.abs(b);
      const quotient = Math.floor(n1 / b);
      cards.push(
        { label: `${n1} mod ${b} (Euclidean)`, value: fmt(eucMod), accent: true },
        { label: t('เศษเหลือ (JS Remainder %)', 'Remainder (JS %)'), value: fmt(rem) },
        { label: t('ผลหารจำนวนเต็ม (Quotient)', 'Integer Quotient'), value: String(quotient) }
      );
    } else if (mode === 'quadratic') {
      const disc = n2 * n2 - 4 * n1 * n3;
      const vx = n1 !== 0 ? -n2 / (2 * n1) : 0;
      const vy = n1 * vx * vx + n2 * vx + n3;
      let rootsStr = '—';
      if (n1 === 0) {
        rootsStr = n2 !== 0 ? `x = ${fmt(-n3 / n2)}` : 'No solution';
      } else if (disc >= 0) {
        const x1 = (-n2 + Math.sqrt(disc)) / (2 * n1);
        const x2 = (-n2 - Math.sqrt(disc)) / (2 * n1);
        rootsStr = `x₁ = ${fmt(x1)},  x₂ = ${fmt(x2)}`;
      } else {
        const real = -n2 / (2 * n1);
        const imag = Math.sqrt(-disc) / Math.abs(2 * n1);
        rootsStr = `x = ${fmt(real)} ± ${fmt(imag)}i`;
      }
      cards.push(
        { label: `${n1}x² + (${n2})x + (${n3}) = 0`, value: rootsStr, accent: true },
        { label: 'Discriminant (b² − 4ac)', value: fmt(disc) },
        { label: t('จุดยอดพาราโบลา (Vertex)', 'Vertex (h, k)'), value: `(${fmt(vx)}, ${fmt(vy)})` }
      );
    } else if (mode === 'fraction') {
      const d1 = n2 === 0 ? 1 : Math.trunc(n2);
      const d2 = n4 === 0 ? 1 : Math.trunc(n4);
      const a1 = Math.trunc(n1);
      const a2 = Math.trunc(n3);
      let num = 0;
      let den = 1;
      if (fracOp === '+') {
        num = a1 * d2 + a2 * d1;
        den = d1 * d2;
      } else if (fracOp === '-') {
        num = a1 * d2 - a2 * d1;
        den = d1 * d2;
      } else if (fracOp === '*') {
        num = a1 * a2;
        den = d1 * d2;
      } else {
        num = a1 * d2;
        den = d1 * (a2 === 0 ? 1 : a2);
      }
      if (den < 0) {
        num = -num;
        den = -den;
      }
      const g = gcd(num, den) || 1;
      const sn = num / g;
      const sd = den / g;
      const whole = Math.trunc(sn / sd);
      const rem = Math.abs(sn % sd);
      const mixed =
        whole !== 0 && rem !== 0 ? `${whole} ${rem}/${sd}` : `${sn}/${sd}`;
      cards.push(
        { label: t('เศษส่วนอย่างต่ำ', 'Simplified Fraction'), value: sd === 1 ? String(sn) : `${sn} / ${sd}`, accent: true },
        { label: t('จำนวนคละ', 'Mixed Number'), value: mixed },
        { label: t('ค่าทศนิยม', 'Decimal'), value: fmt(sn / sd) }
      );
    }

    return {
      cards,
      exportText: cards.map((c) => `${c.label}: ${c.value}`).join('\n'),
    };
  }, [mode, n1, n2, n3, n4, fracOp, listText, t]);

  return (
    <ToolWorkspace
      tool={tool}
      inputTitle={t('ป้อนตัวเลข / เงื่อนไข', 'Math Inputs')}
      outputTitle={t('ผลลัพธ์', 'Solution')}
      outputValue={computed.exportText}
      downloadFilename={`${tool.slug}.txt`}
      leftPane={
        <div className="flex-1 space-y-4 p-5">
          {(mode === 'average' || mode === 'weighted-average' || mode === 'gcd-lcm') ? (
            <label className="block space-y-2">
              <span className="text-xs font-semibold text-[var(--ink-2)]">
                {mode === 'weighted-average'
                  ? t('ป้อนแต่ละบรรทัดในรูป "คะแนน:น้ำหนัก" (เช่น 85:3)', 'Enter one "value:weight" pair per line')
                  : t('ป้อนชุดตัวเลขคั่นด้วยจุลภาคหรือช่องว่าง', 'Enter numbers separated by commas or spaces')}
              </span>
              <textarea
                value={listText}
                onChange={(e) => setListText(e.target.value)}
                className="jk-input min-h-[260px] w-full rounded-xl p-4 font-mono text-sm"
              />
            </label>
          ) : mode === 'fraction' ? (
            <div className="space-y-4">
              <div className="grid grid-cols-5 items-center gap-2">
                <div className="col-span-2 space-y-2">
                  <input type="number" value={n1} onChange={(e) => setN1(Number(e.target.value))} className="jk-input w-full rounded-lg px-3 py-2 text-center font-mono" />
                  <div className="h-0.5 bg-[var(--ink-3)]" />
                  <input type="number" value={n2} onChange={(e) => setN2(Number(e.target.value))} className="jk-input w-full rounded-lg px-3 py-2 text-center font-mono" />
                </div>
                <select
                  value={fracOp}
                  onChange={(e) => setFracOp(e.target.value as '+' | '-' | '*' | '/')}
                  className="jk-input rounded-lg py-2 text-center font-mono text-lg font-bold"
                >
                  <option value="+">+</option>
                  <option value="-">−</option>
                  <option value="*">×</option>
                  <option value="/">÷</option>
                </select>
                <div className="col-span-2 space-y-2">
                  <input type="number" value={n3} onChange={(e) => setN3(Number(e.target.value))} className="jk-input w-full rounded-lg px-3 py-2 text-center font-mono" />
                  <div className="h-0.5 bg-[var(--ink-3)]" />
                  <input type="number" value={n4} onChange={(e) => setN4(Number(e.target.value))} className="jk-input w-full rounded-lg px-3 py-2 text-center font-mono" />
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[var(--ink-2)]">
                  {mode === 'prime'
                    ? t('จำนวนเต็มที่ต้องการตรวจ', 'Integer to Check')
                    : mode === 'factorial'
                      ? t('ค่า n (0–2000)', 'Value n (0–2000)')
                      : mode === 'quadratic'
                        ? 'a (x²)'
                        : mode === 'percentage-change'
                          ? t('ค่าเริ่มต้น (เก่า)', 'Initial Value')
                          : mode === 'exponent'
                            ? t('ฐาน (x)', 'Base (x)')
                            : mode === 'logarithm'
                              ? t('ตัวเลข (x)', 'Number (x)')
                              : mode === 'modulo'
                                ? t('ตัวตั้ง (a)', 'Dividend (a)')
                                : t('ค่าที่ 1 (a)', 'Value 1 (a)')}
                </span>
                <input
                  type="number"
                  step="any"
                  value={n1}
                  onChange={(e) => setN1(Number(e.target.value))}
                  className="jk-input w-full rounded-xl px-3.5 py-2.5 font-mono text-sm"
                />
              </label>

              {mode !== 'prime' && mode !== 'factorial' && (
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[var(--ink-2)]">
                    {mode === 'quadratic'
                      ? 'b (x)'
                      : mode === 'percentage-change'
                        ? t('ค่าปลายทาง (ใหม่)', 'Final Value')
                        : mode === 'exponent'
                          ? t('เลขชี้กำลัง / อันดับราก (y)', 'Exponent / Root (y)')
                          : mode === 'logarithm'
                            ? t('ฐานลอการิทึม (Base)', 'Log Base (b)')
                            : mode === 'modulo'
                              ? t('ตัวหาร (b)', 'Divisor (b)')
                              : t('ค่าที่ 2 (b)', 'Value 2 (b)')}
                  </span>
                  <input
                    type="number"
                    step="any"
                    value={n2}
                    onChange={(e) => setN2(Number(e.target.value))}
                    className="jk-input w-full rounded-xl px-3.5 py-2.5 font-mono text-sm"
                  />
                </label>
              )}

              {(mode === 'ratio' || mode === 'proportion' || mode === 'quadratic') && (
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[var(--ink-2)]">
                    {mode === 'quadratic'
                      ? 'c (constant)'
                      : t('ค่าที่ 3 (c ใน a : b = c : x)', 'Value 3 (c in a : b = c : x)')}
                  </span>
                  <input
                    type="number"
                    step="any"
                    value={n3}
                    onChange={(e) => setN3(Number(e.target.value))}
                    className="jk-input w-full rounded-xl px-3.5 py-2.5 font-mono text-sm"
                  />
                </label>
              )}
            </div>
          )}
        </div>
      }
      rightPane={
        <div className="flex flex-1 flex-col justify-center gap-3 overflow-y-auto p-5">
          {computed.cards.map((card) => (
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
              <div className="mt-1 break-all font-mono text-lg font-extrabold text-[var(--ink)]">
                {card.value}
              </div>
            </div>
          ))}
        </div>
      }
    />
  );
}
