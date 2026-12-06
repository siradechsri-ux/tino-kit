'use client';

import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { useLanguage } from '@/hooks/useLanguage';

export type SecretGenMode =
  | 'password'
  | 'passphrase'
  | 'random-string'
  | 'secret'
  | 'hex'
  | 'base64'
  | 'pin'
  | 'uuid'
  | 'nanoid';

const WORDLIST = [
  'amber', 'anchor', 'apple', 'atlas', 'aurora', 'bamboo', 'beacon', 'breeze',
  'cactus', 'canyon', 'cedar', 'cipher', 'cloud', 'cobalt', 'comet', 'coral',
  'cosmos', 'crystal', 'delta', 'dolphin', 'ember', 'falcon', 'fjord', 'forest',
  'galaxy', 'glacier', 'granite', 'harbor', 'horizon', 'indigo', 'island', 'jasper',
  'jupiter', 'kayak', 'lantern', 'laurel', 'lotus', 'lunar', 'mango', 'marble',
  'meadow', 'meteor', 'mint', 'nebula', 'nectar', 'obsidian', 'ocean', 'olive',
  'onyx', 'orchid', 'osprey', 'papaya', 'pebble', 'phoenix', 'pine', 'planet',
  'quartz', 'raven', 'redwood', 'river', 'saffron', 'saturn', 'shadow', 'silver',
  'solstice', 'sparrow', 'spruce', 'summit', 'thunder', 'timber', 'topaz', 'tulip',
  'velvet', 'voyage', 'walnut', 'whisper', 'willow', 'zenith', 'zephyr', 'zircon',
];

function randBytes(length: number): Uint8Array {
  const bytes = new Uint8Array(length);
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return bytes;
}

function randIndex(max: number): number {
  const arr = new Uint32Array(1);
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(arr);
    return arr[0] % max;
  }
  return Math.floor(Math.random() * max);
}

function bytesToHex(b: Uint8Array): string {
  return Array.from(b)
    .map((x) => x.toString(16).padStart(2, '0'))
    .join('');
}

function bytesToBase64(b: Uint8Array): string {
  let bin = '';
  b.forEach((byte) => (bin += String.fromCharCode(byte)));
  return btoa(bin);
}

function makeUuidV4(): string {
  if (typeof window !== 'undefined' && window.crypto?.randomUUID) {
    return window.crypto.randomUUID();
  }
  const b = randBytes(16);
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = bytesToHex(b);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

function makeUuidV7(): string {
  const b = randBytes(16);
  const now = BigInt(Date.now());
  b[0] = Number((now >> BigInt(40)) & BigInt(0xff));
  b[1] = Number((now >> BigInt(32)) & BigInt(0xff));
  b[2] = Number((now >> BigInt(24)) & BigInt(0xff));
  b[3] = Number((now >> BigInt(16)) & BigInt(0xff));
  b[4] = Number((now >> BigInt(8)) & BigInt(0xff));
  b[5] = Number(now & BigInt(0xff));
  b[6] = (b[6] & 0x0f) | 0x70;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = bytesToHex(b);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export function PasswordSecretTools({
  tool,
  mode,
}: {
  tool: ToolItem;
  mode: SecretGenMode;
}) {
  const { t } = useLanguage();
  const [length, setLength] = useState(() => {
    if (mode === 'password') return 20;
    if (mode === 'passphrase') return 5;
    if (mode === 'pin') return 6;
    if (mode === 'secret' || mode === 'hex' || mode === 'base64') return 32;
    if (mode === 'nanoid') return 21;
    return 24;
  });
  const [count, setCount] = useState(mode === 'uuid' || mode === 'pin' ? 10 : 5);
  const [upper, setUpper] = useState(true);
  const [lower, setLower] = useState(true);
  const [digits, setDigits] = useState(true);
  const [symbols, setSymbols] = useState(mode === 'password');
  const [customAlphabet, setCustomAlphabet] = useState(
    mode === 'nanoid'
      ? '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_-'
      : 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'
  );
  const [separator, setSeparator] = useState('-');
  const [capitalizeWords, setCapitalizeWords] = useState(true);
  const [uuidVersion, setUuidVersion] = useState<'v4' | 'v7'>('v4');
  const [secretEncoding, setSecretEncoding] = useState<'hex' | 'base64' | 'base64url'>(
    mode === 'hex' ? 'hex' : mode === 'base64' ? 'base64' : 'base64url'
  );
  const [seed, setSeed] = useState(1);

  const charset =
    mode === 'random-string' || mode === 'nanoid'
      ? customAlphabet || 'abcdef0123456789'
      : (upper ? 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' : '') +
        (lower ? 'abcdefghijklmnopqrstuvwxyz' : '') +
        (digits ? '0123456789' : '') +
        (symbols ? '!@#$%^&*()-_=+[]{}|;:,.<>?' : '') || 'abcdefghijkmnopqrstuvwxyz23456789';

  const generateList = (): string[] => {
    void seed;
    const safeCount = Math.max(1, Math.min(100, count));
    const list: string[] = [];

    for (let i = 0; i < safeCount; i++) {
      if (mode === 'uuid') {
        list.push(uuidVersion === 'v7' ? makeUuidV7() : makeUuidV4());
      } else if (mode === 'pin') {
        const len = Math.max(3, Math.min(16, length));
        let pin = '';
        for (let k = 0; k < len; k++) pin += String(randIndex(10));
        list.push(pin);
      } else if (mode === 'passphrase') {
        const words = Math.max(3, Math.min(12, length));
        const picked = Array.from({ length: words }, () => {
          const w = WORDLIST[randIndex(WORDLIST.length)];
          return capitalizeWords ? w[0].toUpperCase() + w.slice(1) : w;
        });
        list.push(picked.join(separator));
      } else if (mode === 'secret' || mode === 'hex' || mode === 'base64') {
        const bytes = randBytes(Math.max(8, Math.min(128, length)));
        if (secretEncoding === 'hex') list.push(bytesToHex(bytes));
        else if (secretEncoding === 'base64') list.push(bytesToBase64(bytes));
        else
          list.push(
            bytesToBase64(bytes)
              .replace(/\+/g, '-')
              .replace(/\//g, '_')
              .replace(/=+$/, '')
          );
      } else {
        const len = Math.max(4, Math.min(128, length));
        let out = '';
        for (let k = 0; k < len; k++) out += charset[randIndex(charset.length)];
        list.push(out);
      }
    }
    return list;
  };

  const results = generateList();
  const entropyBits =
    mode === 'passphrase'
      ? Math.round(length * Math.log2(WORDLIST.length))
      : mode === 'secret' || mode === 'hex' || mode === 'base64'
        ? length * 8
        : mode === 'pin'
          ? Math.round(length * Math.log2(10))
          : mode === 'uuid'
            ? 122
            : Math.round(length * Math.log2(Math.max(2, new Set(charset).size)));

  const strengthLabel =
    entropyBits >= 96
      ? t('แข็งแกร่งมาก (Very Strong)', 'Very Strong')
      : entropyBits >= 64
        ? t('แข็งแกร่ง (Strong)', 'Strong')
        : entropyBits >= 40
          ? t('ปานกลาง (Fair)', 'Fair')
          : t('อ่อน (Weak)', 'Weak');

  return (
    <ToolWorkspace
      tool={tool}
      inputTitle={t('ตั้งค่าการสุ่มปลอดภัย (Web Crypto)', 'Secure Generator Options')}
      outputTitle={`${t('ผลลัพธ์', 'Generated Output')} (${results.length})`}
      outputValue={results.join('\n')}
      downloadFilename={`${tool.slug}.txt`}
      banner={
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--edge)] bg-[var(--surface)] px-4 py-2.5 text-xs">
          <span className="text-[var(--ink-2)]">
            {t('ค่าความซับซ้อน (Entropy):', 'Estimated Entropy:')}{' '}
            <strong className="font-mono text-[var(--cat)]">
              ~{entropyBits} bits
            </strong>
          </span>
          <span className="rounded-full bg-[var(--mint)]/15 px-2.5 py-0.5 font-semibold text-[var(--mint)]">
            {strengthLabel}
          </span>
        </div>
      }
      leftPane={
        <div className="flex-1 space-y-4 p-5">
          {mode !== 'uuid' && (
            <label className="block space-y-1.5 text-xs">
              <div className="flex justify-between text-[var(--ink-2)]">
                <span className="font-semibold">
                  {mode === 'passphrase'
                    ? t('จำนวนคำ', 'Word Count')
                    : mode === 'secret' || mode === 'hex' || mode === 'base64'
                      ? t('ขนาดไบต์ (32 bytes = 256-bit)', 'Byte Length (32 bytes = 256-bit)')
                      : t('ความยาว', 'Length')}
                </span>
                <span className="font-mono font-bold text-[var(--cat)]">{length}</span>
              </div>
              <input
                type="range"
                min={mode === 'passphrase' ? 3 : mode === 'pin' ? 4 : 8}
                max={mode === 'passphrase' ? 10 : mode === 'pin' ? 12 : 64}
                value={length}
                onChange={(e) => setLength(Number(e.target.value))}
                className="w-full accent-[var(--cat)]"
              />
            </label>
          )}

          {mode === 'uuid' && (
            <div className="inline-flex rounded-lg border border-[var(--edge)] bg-[var(--field)] p-0.5">
              {(['v4', 'v7'] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setUuidVersion(v)}
                  className={`rounded-md px-4 py-1.5 font-mono text-xs font-bold ${
                    uuidVersion === v ? 'jk-btn-primary' : 'text-[var(--ink-3)]'
                  }`}
                >
                  UUID {v.toUpperCase()} {v === 'v7' ? '(Time-ordered)' : '(Random)'}
                </button>
              ))}
            </div>
          )}

          {(mode === 'secret' || mode === 'hex' || mode === 'base64') && (
            <div className="flex flex-wrap gap-1.5">
              {(['hex', 'base64', 'base64url'] as const).map((enc) => (
                <button
                  key={enc}
                  type="button"
                  onClick={() => setSecretEncoding(enc)}
                  className={`rounded-lg px-3 py-1.5 font-mono text-xs font-semibold ${
                    secretEncoding === enc ? 'jk-btn-primary' : 'jk-btn-secondary'
                  }`}
                >
                  {enc}
                </button>
              ))}
            </div>
          )}

          {mode === 'password' && (
            <div className="grid grid-cols-2 gap-2.5 text-xs text-[var(--ink-2)]">
              <label className="inline-flex items-center gap-2"><input type="checkbox" checked={upper} onChange={(e) => setUpper(e.target.checked)} className="accent-[var(--cat)]" /> A–Z</label>
              <label className="inline-flex items-center gap-2"><input type="checkbox" checked={lower} onChange={(e) => setLower(e.target.checked)} className="accent-[var(--cat)]" /> a–z</label>
              <label className="inline-flex items-center gap-2"><input type="checkbox" checked={digits} onChange={(e) => setDigits(e.target.checked)} className="accent-[var(--cat)]" /> 0–9</label>
              <label className="inline-flex items-center gap-2"><input type="checkbox" checked={symbols} onChange={(e) => setSymbols(e.target.checked)} className="accent-[var(--cat)]" /> !@#$%^&*</label>
            </div>
          )}

          {mode === 'passphrase' && (
            <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--ink-2)]">
              <label className="flex items-center gap-2">
                <span>{t('ตัวคั่น:', 'Separator:')}</span>
                <input type="text" value={separator} onChange={(e) => setSeparator(e.target.value)} className="jk-input w-14 rounded-lg px-2 py-1 text-center font-mono" />
              </label>
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" checked={capitalizeWords} onChange={(e) => setCapitalizeWords(e.target.checked)} className="accent-[var(--cat)]" />
                {t('ขึ้นต้นตัวพิมพ์ใหญ่', 'Capitalize words')}
              </label>
            </div>
          )}

          {(mode === 'random-string' || mode === 'nanoid') && (
            <label className="block space-y-1 text-xs">
              <span className="text-[var(--ink-2)]">{t('ชุดอักขระ (Alphabet)', 'Character Alphabet')}</span>
              <input type="text" value={customAlphabet} onChange={(e) => setCustomAlphabet(e.target.value)} className="jk-input w-full rounded-xl px-3 py-2 font-mono text-xs" />
            </label>
          )}

          <label className="block space-y-1 text-xs">
            <span className="text-[var(--ink-2)]">{t('จำนวนที่ต้องการสร้าง', 'Quantity')}</span>
            <input type="number" min={1} max={100} value={count} onChange={(e) => setCount(Math.max(1, Math.min(100, Number(e.target.value) || 1)))} className="jk-input w-28 rounded-xl px-3 py-2 font-mono text-sm" />
          </label>

          <button
            type="button"
            onClick={() => setSeed((s) => s + 1)}
            className="jk-btn-primary inline-flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm"
          >
            <RefreshCw className="h-4 w-4" />
            {t('สุ่มสร้างใหม่', 'Regenerate')}
          </button>
        </div>
      }
      rightPane={
        <pre className="h-full max-h-[540px] flex-1 overflow-auto bg-[var(--paper-2)]/60 p-4 font-mono text-sm leading-loose text-[var(--ink)]">
          <code>{results.join('\n')}</code>
        </pre>
      }
    />
  );
}
