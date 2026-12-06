'use client';

import { useMemo, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { useLanguage } from '@/hooks/useLanguage';

export type BarcodeFormat = 'CODE128' | 'EAN13' | 'UPCA' | 'EAN8' | 'CODE39';

// EAN/UPC digit encoding tables (L, G, R parities)
const EAN_L = [
  '0001101', '0011001', '0010011', '0111101', '0100011',
  '0110001', '0101111', '0111011', '0110111', '0001011',
];
const EAN_G = [
  '0100111', '0110011', '0011011', '0100001', '0011101',
  '0111001', '0000101', '0010001', '0001001', '0010111',
];
const EAN_R = [
  '1110010', '1100110', '1101100', '1000010', '1011100',
  '1001110', '1010000', '1000100', '1001000', '1110100',
];
const EAN13_PARITY = [
  'LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG',
  'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL',
];

const CODE39_MAP: Record<string, string> = {
  '0': 'nnnwwnwnn', '1': 'wnnwnnnnw', '2': 'nnwwnnnnw', '3': 'wnwwnnnnn',
  '4': 'nnnwwnnnw', '5': 'wnnwwnnnn', '6': 'nnwwwnnnn', '7': 'nnnwnnwnw',
  '8': 'wnnwnnwnn', '9': 'nnwwnnwnn', A: 'wnnnnwnnw', B: 'nnwnnwnnw',
  C: 'wnwnnwnnn', D: 'nnnnwwnnw', E: 'wnnnwwnnn', F: 'nnwnwwnnn',
  G: 'nnnnnwwnw', H: 'wnnnnwwnn', I: 'nnwnnwwnn', J: 'nnnnwwwnn',
  K: 'wnnnnnnww', L: 'nnwnnnnww', M: 'wnwnnnnwn', N: 'nnnnwnnww',
  O: 'wnnnwnnwn', P: 'nnwnwnnwn', Q: 'nnnnnnwww', R: 'wnnnnnwwn',
  S: 'nnwnnnwwn', T: 'nnnnwnwwn', U: 'wwnnnnnnw', V: 'nwwnnnnnw',
  W: 'wwwnnnnnn', X: 'nwnnwnnnw', Y: 'wwnnwnnnn', Z: 'nwwnwnnnn',
  '-': 'nwnnnnwnw', '.': 'wwnnnnwnn', ' ': 'nwwnnnwnn', '*': 'nwnnwnwnn',
  '$': 'nwnwnwnnn', '/': 'nwnwnnnwn', '+': 'nwnnnwnwn', '%': 'nnnwnwnwn',
};

// Code 128B patterns (codes 0..106)
const CODE128_PATTERNS = [
  '212222','222122','222221','121223','121322','131222','122213','122312','132212','221213',
  '221312','231212','112232','122132','122231','113222','123122','123221','223211','221132',
  '221231','213212','223112','312131','311222','321122','321221','312212','322112','322211',
  '212123','212321','232121','111323','131123','131321','112313','132113','132311','211313',
  '231113','231311','112133','112331','132131','113123','113321','133121','313121','211331',
  '231131','213113','213311','213131','311123','311321','331121','312113','312311','332111',
  '314111','221411','431111','111224','111422','121124','121421','141122','141221','112214',
  '112412','122114','122411','142112','142211','241211','221114','413111','241112','134111',
  '111242','121142','121241','114212','124112','124211','411212','421112','421211','212141',
  '214121','412121','111143','111341','131141','114113','114311','411113','411311','113141',
  '114131','311141','411131','211412','211214','211232','2331112',
];

function computeEanCheckDigit(digits: string, isOddFirst: boolean): string {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    const d = Number(digits[i]);
    const weight = isOddFirst ? (i % 2 === 0 ? 3 : 1) : (i % 2 === 0 ? 1 : 3);
    sum += d * weight;
  }
  return String((10 - (sum % 10)) % 10);
}

function encodeBarcodeBits(
  format: BarcodeFormat,
  raw: string
): { bits: string; displayText: string; error?: string } {
  const value = raw.trim();
  if (!value) return { bits: '', displayText: '' };

  if (format === 'EAN13') {
    const digits = value.replace(/\D/g, '');
    if (digits.length !== 12 && digits.length !== 13) {
      return { bits: '', displayText: '', error: 'EAN-13 requires 12 digits (13th check digit auto-calculated) or 13 digits.' };
    }
    const base12 = digits.slice(0, 12);
    const full13 = base12 + computeEanCheckDigit(base12, false);
    const parity = EAN13_PARITY[Number(full13[0])];
    let bits = '101';
    for (let i = 1; i <= 6; i++) {
      const d = Number(full13[i]);
      bits += parity[i - 1] === 'L' ? EAN_L[d] : EAN_G[d];
    }
    bits += '01010';
    for (let i = 7; i <= 12; i++) bits += EAN_R[Number(full13[i])];
    bits += '101';
    return { bits, displayText: full13 };
  }

  if (format === 'UPCA') {
    const digits = value.replace(/\D/g, '');
    if (digits.length !== 11 && digits.length !== 12) {
      return { bits: '', displayText: '', error: 'UPC-A requires 11 digits (12th check digit auto-calculated) or 12 digits.' };
    }
    const base11 = digits.slice(0, 11);
    const full12 = base11 + computeEanCheckDigit(base11, true);
    let bits = '101';
    for (let i = 0; i < 6; i++) bits += EAN_L[Number(full12[i])];
    bits += '01010';
    for (let i = 6; i < 12; i++) bits += EAN_R[Number(full12[i])];
    bits += '101';
    return { bits, displayText: full12 };
  }

  if (format === 'EAN8') {
    const digits = value.replace(/\D/g, '');
    if (digits.length !== 7 && digits.length !== 8) {
      return { bits: '', displayText: '', error: 'EAN-8 requires 7 or 8 digits.' };
    }
    const base7 = digits.slice(0, 7);
    const full8 = base7 + computeEanCheckDigit(base7, true);
    let bits = '101';
    for (let i = 0; i < 4; i++) bits += EAN_L[Number(full8[i])];
    bits += '01010';
    for (let i = 4; i < 8; i++) bits += EAN_R[Number(full8[i])];
    bits += '101';
    return { bits, displayText: full8 };
  }

  if (format === 'CODE39') {
    const upper = value.toUpperCase();
    for (const ch of upper) {
      if (!CODE39_MAP[ch]) {
        return { bits: '', displayText: '', error: `Unsupported Code 39 character: "${ch}"` };
      }
    }
    const encoded = `*${upper}*`
      .split('')
      .map((ch) => {
        const pattern = CODE39_MAP[ch];
        let out = '';
        for (let i = 0; i < pattern.length; i++) {
          const isBar = i % 2 === 0;
          const width = pattern[i] === 'w' ? 3 : 1;
          out += (isBar ? '1' : '0').repeat(width);
        }
        return out;
      })
      .join('0');
    return { bits: encoded, displayText: upper };
  }

  // CODE128B
  const codes: number[] = [104]; // Start B
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i) - 32;
    if (code < 0 || code > 94) {
      return { bits: '', displayText: '', error: `Code 128B supports printable ASCII characters only.` };
    }
    codes.push(code);
  }
  let checksum = 104;
  for (let i = 1; i < codes.length; i++) checksum += codes[i] * i;
  codes.push(checksum % 103);
  codes.push(106); // Stop

  let bits = '';
  for (const c of codes) {
    const pat = CODE128_PATTERNS[c];
    for (let i = 0; i < pat.length; i++) {
      bits += (i % 2 === 0 ? '1' : '0').repeat(Number(pat[i]));
    }
  }
  return { bits, displayText: value };
}

function buildBarcodeSvg(bits: string, label: string, showText: boolean): string {
  if (!bits) return '';
  const quiet = 16;
  const barW = 2;
  const barH = 110;
  const width = bits.length * barW + quiet * 2;
  const height = barH + (showText ? 34 : 18);

  const rects: string[] = [];
  let i = 0;
  while (i < bits.length) {
    if (bits[i] === '1') {
      let run = 1;
      while (bits[i + run] === '1') run++;
      rects.push(
        `<rect x="${quiet + i * barW}" y="10" width="${run * barW}" height="${barH}" fill="#111111" />`
      );
      i += run;
    } else {
      i++;
    }
  }

  const esc = label.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const textEl = showText
    ? `<text x="${width / 2}" y="${barH + 28}" text-anchor="middle" fill="#111111" font-family="monospace" font-size="14" font-weight="700" letter-spacing="2">${esc}</text>`
    : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#ffffff" rx="8" />${rects.join('')}${textEl}</svg>`;
}

export function BarcodeTools({
  tool,
  initialFormat = 'CODE128',
}: {
  tool: ToolItem;
  initialFormat?: BarcodeFormat;
}) {
  const { t } = useLanguage();
  const [format, setFormat] = useState<BarcodeFormat>(initialFormat);
  const [input, setInput] = useState(() => {
    if (initialFormat === 'EAN13') return '885012345678';
    if (initialFormat === 'UPCA') return '03600029145';
    if (initialFormat === 'EAN8') return '9638507';
    return 'TINO-2026-001';
  });
  const [showText, setShowText] = useState(true);

  const encoded = useMemo(() => encodeBarcodeBits(format, input), [format, input]);
  const svg = useMemo(
    () => buildBarcodeSvg(encoded.bits, encoded.displayText, showText),
    [encoded, showText]
  );

  return (
    <ToolWorkspace
      tool={tool}
      inputTitle={t('ตั้งค่าบาร์โค้ด', 'Barcode Settings')}
      outputTitle={`${format} Barcode (SVG)`}
      outputValue={svg}
      downloadFilename={`barcode-${format.toLowerCase()}.svg`}
      downloadMimeType="image/svg+xml;charset=utf-8"
      toolbar={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(['CODE128', 'EAN13', 'UPCA', 'EAN8', 'CODE39'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => {
                  setFormat(f);
                  if (f === 'EAN13') setInput('885012345678');
                  else if (f === 'UPCA') setInput('03600029145');
                  else if (f === 'EAN8') setInput('9638507');
                  else if (f === 'CODE39') setInput('TINO-001');
                  else setInput('TINO-2026-001');
                }}
                className={`rounded-lg px-3 py-1.5 font-mono text-xs font-semibold ${
                  format === f ? 'jk-btn-primary' : 'jk-btn-secondary'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[var(--ink-2)]">
            <input
              type="checkbox"
              checked={showText}
              onChange={(e) => setShowText(e.target.checked)}
              className="accent-[var(--cat)]"
            />
            {t('แสดงตัวเลขใต้บาร์โค้ด', 'Show Text Label')}
          </label>
        </div>
      }
      banner={
        encoded.error ? (
          <div className="flex items-center gap-2 rounded-xl border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-4 py-2.5 text-xs text-[var(--danger)]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{encoded.error}</span>
          </div>
        ) : null
      }
      leftPane={
        <div className="flex-1 space-y-4 p-5">
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[var(--ink-2)]">
              {t(`รหัสสำหรับ ${format}`, `Barcode Value (${format})`)}
            </span>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="jk-input w-full rounded-xl px-4 py-3 font-mono text-lg font-bold"
            />
          </label>

          {encoded.displayText && !encoded.error && (
            <div className="rounded-xl border border-[var(--edge)] bg-[var(--surface-2)]/60 p-4 text-xs text-[var(--ink-2)]">
              <div className="text-[var(--ink-3)]">
                {t('รหัสสมบูรณ์ (รวม Check Digit แล้ว):', 'Final Encoded Code (with Check Digit):')}
              </div>
              <div className="mt-1 font-mono text-base font-bold text-[var(--cat)]">
                {encoded.displayText}
              </div>
            </div>
          )}
        </div>
      }
      rightPane={
        <div className="flex flex-1 flex-col items-center justify-center p-6">
          {svg ? (
            <div
              className="max-w-full overflow-x-auto rounded-2xl bg-white p-4 shadow-md"
              dangerouslySetInnerHTML={{ __html: svg }}
            />
          ) : (
            <div className="text-xs text-[var(--ink-4)]">
              {t('ป้อนรหัสที่ถูกต้องด้านซ้ายเพื่อสร้างบาร์โค้ด', 'Enter a valid code on the left')}
            </div>
          )}
        </div>
      }
    />
  );
}
