'use client';

import { useMemo, useState } from 'react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { useLanguage } from '@/hooks/useLanguage';

export type NumberFormatMode = 'base' | 'roman' | 'words' | 'amount';

const ROMAN_PAIRS: [number, string][] = [
  [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'],
  [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'],
  [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
];

function toRoman(num: number): string {
  let n = Math.trunc(num);
  if (n < 1 || n > 3999) return '';
  let out = '';
  for (const [val, sym] of ROMAN_PAIRS) {
    while (n >= val) {
      out += sym;
      n -= val;
    }
  }
  return out;
}

function fromRoman(raw: string): number | null {
  const s = raw.trim().toUpperCase();
  if (!/^[IVXLCDM]+$/.test(s)) return null;
  const map: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
  let total = 0;
  for (let i = 0; i < s.length; i++) {
    const curr = map[s[i]];
    const next = map[s[i + 1]] ?? 0;
    total += curr < next ? -curr : curr;
  }
  return toRoman(total) === s ? total : null;
}

const EN_ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const EN_TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const EN_SCALES = ['', 'thousand', 'million', 'billion', 'trillion'];

function intToEnglish(num: number): string {
  const n = Math.floor(Math.abs(num));
  if (n === 0) return 'zero';
  const chunkToWords = (c: number) => {
    const parts: string[] = [];
    const hundreds = Math.floor(c / 100);
    const rem = c % 100;
    if (hundreds > 0) parts.push(`${EN_ONES[hundreds]} hundred`);
    if (rem >= 20) {
      const t = Math.floor(rem / 10);
      const o = rem % 10;
      parts.push(o ? `${EN_TENS[t]}-${EN_ONES[o]}` : EN_TENS[t]);
    } else if (rem > 0) {
      parts.push(EN_ONES[rem]);
    }
    return parts.join(' ');
  };
  let temp = n;
  let scaleIdx = 0;
  const segments: string[] = [];
  while (temp > 0 && scaleIdx < EN_SCALES.length) {
    const chunk = temp % 1000;
    if (chunk > 0) {
      const w = chunkToWords(chunk);
      segments.unshift(EN_SCALES[scaleIdx] ? `${w} ${EN_SCALES[scaleIdx]}` : w);
    }
    temp = Math.floor(temp / 1000);
    scaleIdx++;
  }
  return (num < 0 ? 'minus ' : '') + segments.join(' ');
}

const TH_DIGITS = ['ศูนย์', 'หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า'];
const TH_POS = ['', 'สิบ', 'ร้อย', 'พัน', 'หมื่น', 'แสน', 'ล้าน'];

function intToThai(num: number): string {
  const abs = Math.floor(Math.abs(num));
  if (abs === 0) return 'ศูนย์';
  const readGroup = (str: string): string => {
    let out = '';
    const len = str.length;
    for (let i = 0; i < len; i++) {
      const d = Number(str[i]);
      const pos = len - i - 1;
      if (d === 0) continue;
      if (pos === 0 && d === 1 && len > 1) out += 'เอ็ด';
      else if (pos === 1 && d === 2) out += 'ยี่สิบ';
      else if (pos === 1 && d === 1) out += 'สิบ';
      else out += TH_DIGITS[d] + TH_POS[pos];
    }
    return out;
  };
  const s = String(abs);
  const groups: string[] = [];
  for (let i = s.length; i > 0; i -= 6) {
    groups.unshift(s.slice(Math.max(0, i - 6), i));
  }
  const text = groups
    .map((g, idx) => {
      const spoken = readGroup(g);
      return spoken + (idx < groups.length - 1 ? 'ล้าน' : '');
    })
    .join('');
  return (num < 0 ? 'ลบ' : '') + text;
}

function toThaiBahtText(amount: number): string {
  if (!Number.isFinite(amount)) return '—';
  const neg = amount < 0 ? 'ลบ' : '';
  const fixed = Math.abs(amount).toFixed(2);
  const [bahtStr, satangStr] = fixed.split('.');
  const baht = Number(bahtStr);
  const satang = Number(satangStr);
  if (baht === 0 && satang === 0) return 'ศูนย์บาทถ้วน';
  const bText = baht > 0 ? `${intToThai(baht)}บาท` : '';
  const sText = satang === 0 ? 'ถ้วน' : `${intToThai(satang)}สตางค์`;
  return `${neg}${bText}${sText}`;
}

function parseBigIntBase(str: string, base: number): bigint | null {
  const clean = str.trim().toLowerCase().replace(/^0[xb]/, '');
  if (!clean) return null;
  const neg = clean.startsWith('-');
  const digits = neg ? clean.slice(1) : clean;
  const alphabet = '0123456789abcdefghijklmnopqrstuvwxyz';
  let result = BigInt(0);
  const b = BigInt(base);
  for (const ch of digits) {
    const val = alphabet.indexOf(ch);
    if (val === -1 || val >= base) return null;
    result = result * b + BigInt(val);
  }
  return neg ? -result : result;
}

export function NumberFormatTools({
  tool,
  mode,
}: {
  tool: ToolItem;
  mode: NumberFormatMode;
}) {
  const { t } = useLanguage();
  const [baseInput, setBaseInput] = useState('255');
  const [fromBase, setFromBase] = useState(10);
  const [customBase, setCustomBase] = useState(36);
  const [romanInput, setRomanInput] = useState('2026');
  const [amountInput, setAmountInput] = useState(
    mode === 'amount' ? '12450.75' : '123456'
  );

  const output = useMemo(() => {
    const rows: { label: string; value: string; accent?: boolean }[] = [];

    if (mode === 'base') {
      const val = parseBigIntBase(baseInput, fromBase);
      if (val !== null) {
        rows.push(
          { label: t('ฐาน 2 (Binary)', 'Binary (Base 2)'), value: val.toString(2), accent: true },
          { label: t('ฐาน 8 (Octal)', 'Octal (Base 8)'), value: val.toString(8) },
          { label: t('ฐาน 10 (Decimal)', 'Decimal (Base 10)'), value: val.toString(10) },
          { label: t('ฐาน 16 (Hex)', 'Hexadecimal (Base 16)'), value: val.toString(16).toUpperCase() },
          {
            label: `${t('ฐานกำหนดเอง', 'Custom Base')} (${customBase})`,
            value: val.toString(Math.max(2, Math.min(36, customBase))).toUpperCase(),
          }
        );
      }
    } else if (mode === 'roman') {
      const trimmed = romanInput.trim();
      if (/^\d+$/.test(trimmed)) {
        const n = Number(trimmed);
        const r = toRoman(n);
        rows.push({
          label: `${n} → ${t('เลขโรมัน', 'Roman Numeral')}`,
          value: r || t('รองรับเฉพาะ 1 ถึง 3999', 'Only supports 1 to 3999'),
          accent: true,
        });
      } else {
        const dec = fromRoman(trimmed);
        rows.push({
          label: `${trimmed.toUpperCase()} → ${t('เลขอารบิก', 'Arabic Number')}`,
          value: dec !== null ? String(dec) : t('รูปแบบเลขโรมันไม่ถูกต้อง', 'Invalid Roman numeral'),
          accent: true,
        });
      }
    } else if (mode === 'words' || mode === 'amount') {
      const n = Number(amountInput);
      if (Number.isFinite(n)) {
        const fixed = Math.abs(n).toFixed(2);
        const [wholeStr, centsStr] = fixed.split('.');
        const whole = Number(wholeStr);
        const cents = Number(centsStr);
        const enCheque =
          `${intToEnglish(n < 0 ? -whole : whole)} dollars` +
          (cents > 0 ? ` and ${intToEnglish(cents)} cents` : ' only');
        const capitalizedEn =
          enCheque.charAt(0).toUpperCase() + enCheque.slice(1);

        if (mode === 'amount') {
          rows.push(
            { label: t('คำอ่านเงินบาทไทย (BAHTTEXT)', 'Thai Baht Text'), value: toThaiBahtText(n), accent: true },
            { label: t('คำอ่านเช็คภาษาอังกฤษ (USD)', 'English Cheque Text'), value: capitalizedEn, accent: true },
            { label: t('ตัวเลขจัดรูปแบบ', 'Formatted Amount'), value: n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }
          );
        } else {
          rows.push(
            { label: t('คำอ่านภาษาไทย', 'Thai Words'), value: intToThai(Math.trunc(n)), accent: true },
            { label: t('คำอ่านภาษาอังกฤษ', 'English Words'), value: intToEnglish(Math.trunc(n)), accent: true }
          );
        }
      }
    }

    return {
      rows,
      exportText: rows.map((r) => `${r.label}: ${r.value}`).join('\n'),
    };
  }, [mode, baseInput, fromBase, customBase, romanInput, amountInput, t]);

  return (
    <ToolWorkspace
      tool={tool}
      inputTitle={t('ป้อนข้อมูล', 'Input')}
      outputTitle={t('ผลลัพธ์การแปลง', 'Converted Result')}
      outputValue={output.exportText}
      downloadFilename={`${tool.slug}.txt`}
      leftPane={
        <div className="flex-1 space-y-4 p-5">
          {mode === 'base' && (
            <>
              <label className="block space-y-1.5 text-xs">
                <span className="font-semibold text-[var(--ink-2)]">
                  {t('ตัวเลขต้นทาง (รองรับ BigInt ไม่จำกัดหลัก)', 'Input Number (arbitrary-size BigInt)')}
                </span>
                <input
                  type="text"
                  value={baseInput}
                  onChange={(e) => setBaseInput(e.target.value)}
                  className="jk-input w-full rounded-xl px-4 py-3 font-mono text-lg font-bold"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1 text-xs">
                  <span className="text-[var(--ink-2)]">{t('จากฐาน (2–36)', 'From Base (2–36)')}</span>
                  <input type="number" min={2} max={36} value={fromBase} onChange={(e) => setFromBase(Math.max(2, Math.min(36, Number(e.target.value) || 10)))} className="jk-input w-full rounded-xl px-3 py-2 font-mono text-sm" />
                </label>
                <label className="block space-y-1 text-xs">
                  <span className="text-[var(--ink-2)]">{t('ฐานปลายทางกำหนดเอง', 'Custom Target Base')}</span>
                  <input type="number" min={2} max={36} value={customBase} onChange={(e) => setCustomBase(Math.max(2, Math.min(36, Number(e.target.value) || 36)))} className="jk-input w-full rounded-xl px-3 py-2 font-mono text-sm" />
                </label>
              </div>
            </>
          )}

          {mode === 'roman' && (
            <label className="block space-y-1.5 text-xs">
              <span className="font-semibold text-[var(--ink-2)]">
                {t('ป้อนตัวเลข (1–3999) หรือเลขโรมัน (เช่น MMXXVI)', 'Enter a number (1–3999) or Roman numeral (e.g. MMXXVI)')}
              </span>
              <input
                type="text"
                value={romanInput}
                onChange={(e) => setRomanInput(e.target.value)}
                className="jk-input w-full rounded-xl px-4 py-3 font-mono text-2xl font-bold uppercase"
              />
            </label>
          )}

          {(mode === 'words' || mode === 'amount') && (
            <label className="block space-y-1.5 text-xs">
              <span className="font-semibold text-[var(--ink-2)]">
                {mode === 'amount'
                  ? t('จำนวนเงิน (รองรับทศนิยม 2 ตำแหน่ง)', 'Monetary Amount (up to 2 decimals)')
                  : t('ป้อนตัวเลขจำนวนเต็ม', 'Enter Integer Number')}
              </span>
              <input
                type="number"
                step="any"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                className="jk-input w-full rounded-xl px-4 py-3 font-mono text-2xl font-bold"
              />
            </label>
          )}
        </div>
      }
      rightPane={
        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          {output.rows.length === 0 ? (
            <div className="flex h-full items-center justify-center text-xs text-[var(--danger)]">
              {t('รูปแบบข้อมูลไม่ถูกต้อง', 'Invalid input format')}
            </div>
          ) : (
            output.rows.map((row) => (
              <div
                key={row.label}
                className={
                  row.accent
                    ? 'hub-hero rounded-2xl p-4'
                    : 'rounded-xl border border-[var(--edge)] bg-[var(--field)] p-4'
                }
              >
                <div className="text-xs font-medium text-[var(--ink-3)]">
                  {row.label}
                </div>
                <div className="mt-1 break-all font-mono text-base font-bold text-[var(--ink)]">
                  {row.value}
                </div>
              </div>
            ))
          )}
        </div>
      }
    />
  );
}
