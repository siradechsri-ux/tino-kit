'use client';

import { useMemo, useState } from 'react';
import { Repeat } from 'lucide-react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { useLanguage } from '@/hooks/useLanguage';

export type EncodingKind =
  | 'base64'
  | 'url'
  | 'html'
  | 'hex'
  | 'binary'
  | 'ascii'
  | 'octal'
  | 'unicode-escape'
  | 'codepoint'
  | 'base32'
  | 'rot13'
  | 'morse';

const MORSE_MAP: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.',
  H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.',
  O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-',
  V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
  '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-',
  '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
  ' ': '/',
};
const MORSE_REV = Object.fromEntries(
  Object.entries(MORSE_MAP).map(([k, v]) => [v, k])
);

const B32_ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function encodeBase32(bytes: Uint8Array): string {
  let bits = '';
  bytes.forEach((b) => (bits += b.toString(2).padStart(8, '0')));
  let out = '';
  for (let i = 0; i < bits.length; i += 5) {
    out += B32_ALPHA[parseInt(bits.slice(i, i + 5).padEnd(5, '0'), 2)];
  }
  while (out.length % 8 !== 0) out += '=';
  return out;
}

function decodeBase32(str: string): Uint8Array {
  const clean = str.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = '';
  for (const ch of clean) bits += B32_ALPHA.indexOf(ch).toString(2).padStart(5, '0');
  const out: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) out.push(parseInt(bits.slice(i, i + 8), 2));
  return new Uint8Array(out);
}

function utf8ToBase64(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin);
}

function base64ToUtf8(b64: string): string {
  const clean = b64.trim().replace(/^data:[^;]+;base64,/, '');
  const bin = atob(clean);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function EncodingTools({
  tool,
  kind,
  initialDecode = false,
}: {
  tool: ToolItem;
  kind: EncodingKind;
  initialDecode?: boolean;
}) {
  const { t } = useLanguage();
  const [decodeMode, setDecodeMode] = useState(initialDecode);
  const [input, setInput] = useState(() => {
    if (initialDecode) {
      if (kind === 'base64') return 'SGVsbG8sIFRpbm8gS2l0IDIwMjYh';
      if (kind === 'url') return 'Hello%20World%20%E0%B8%AA%E0%B8%A7%E0%B8%B1%E0%B8%AA%E0%B8%94%E0%B8%B5';
      if (kind === 'html') return '&lt;div class=&quot;hero&quot;&gt;Hello &amp; Welcome!&lt;/div&gt;';
      if (kind === 'hex') return '48 65 6c 6c 6f 20 54 69 6e 6f';
    }
    return kind === 'html'
      ? '<div class="hero">Hello & Welcome!</div>'
      : 'Hello, Tino Kit 2026!';
  });

  const result = useMemo(() => {
    if (!input) return { output: '', error: '' };
    const enc = new TextEncoder();
    const dec = new TextDecoder();

    try {
      if (kind === 'base64') {
        return { output: decodeMode ? base64ToUtf8(input) : utf8ToBase64(input), error: '' };
      }
      if (kind === 'url') {
        return { output: decodeMode ? decodeURIComponent(input) : encodeURIComponent(input), error: '' };
      }
      if (kind === 'html') {
        if (!decodeMode) {
          return {
            output: input
              .replace(/&/g, '&amp;')
              .replace(/</g, '&lt;')
              .replace(/>/g, '&gt;')
              .replace(/"/g, '&quot;')
              .replace(/'/g, '&#39;'),
            error: '',
          };
        }
        return {
          output: input
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .replace(/&quot;/g, '"')
            .replace(/&#x27;|&#39;/g, "'")
            .replace(/&amp;/g, '&'),
          error: '',
        };
      }
      if (kind === 'hex') {
        if (!decodeMode) {
          return {
            output: Array.from(enc.encode(input))
              .map((b) => b.toString(16).padStart(2, '0'))
              .join(' '),
            error: '',
          };
        }
        const clean = input.replace(/[^0-9a-fA-F]/g, '');
        const bytes = new Uint8Array(
          (clean.match(/.{1,2}/g) ?? []).map((h) => parseInt(h, 16))
        );
        return { output: dec.decode(bytes), error: '' };
      }
      if (kind === 'binary') {
        if (!decodeMode) {
          return {
            output: Array.from(enc.encode(input))
              .map((b) => b.toString(2).padStart(8, '0'))
              .join(' '),
            error: '',
          };
        }
        const parts = input.trim().split(/\s+/).filter(Boolean);
        return {
          output: dec.decode(new Uint8Array(parts.map((p) => parseInt(p, 2)))),
          error: '',
        };
      }
      if (kind === 'ascii') {
        if (!decodeMode) {
          return {
            output: Array.from(enc.encode(input)).join(' '),
            error: '',
          };
        }
        const parts = input.trim().split(/[\s,]+/).filter(Boolean);
        return {
          output: dec.decode(new Uint8Array(parts.map(Number))),
          error: '',
        };
      }
      if (kind === 'octal') {
        if (!decodeMode) {
          return {
            output: Array.from(enc.encode(input))
              .map((b) => b.toString(8).padStart(3, '0'))
              .join(' '),
            error: '',
          };
        }
        const parts = input.trim().split(/\s+/).filter(Boolean);
        return {
          output: dec.decode(new Uint8Array(parts.map((p) => parseInt(p, 8)))),
          error: '',
        };
      }
      if (kind === 'unicode-escape') {
        if (!decodeMode) {
          return {
            output: Array.from(input)
              .map((ch) => {
                const cp = ch.codePointAt(0) ?? 0;
                return cp > 0xffff
                  ? `\\u{${cp.toString(16)}}`
                  : `\\u${cp.toString(16).padStart(4, '0')}`;
              })
              .join(''),
            error: '',
          };
        }
        return {
          output: input
            .replace(/\\u\{([0-9a-fA-F]+)\}/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
            .replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16))),
          error: '',
        };
      }
      if (kind === 'codepoint') {
        if (!decodeMode) {
          return {
            output: Array.from(input)
              .map((ch) => `U+${(ch.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, '0')}`)
              .join(' '),
            error: '',
          };
        }
        const pts = input.match(/U\+([0-9a-fA-F]+)/gi) ?? [];
        return {
          output: pts.map((p) => String.fromCodePoint(parseInt(p.slice(2), 16))).join(''),
          error: '',
        };
      }
      if (kind === 'base32') {
        return {
          output: decodeMode ? dec.decode(decodeBase32(input)) : encodeBase32(enc.encode(input)),
          error: '',
        };
      }
      if (kind === 'rot13') {
        return {
          output: input.replace(/[a-zA-Z]/g, (c) => {
            const base = c <= 'Z' ? 65 : 97;
            return String.fromCharCode(((c.charCodeAt(0) - base + 13) % 26) + base);
          }),
          error: '',
        };
      }
      // morse
      if (!decodeMode) {
        return {
          output: input
            .toUpperCase()
            .split('')
            .map((ch) => MORSE_MAP[ch] ?? '')
            .filter(Boolean)
            .join(' '),
          error: '',
        };
      }
      return {
        output: input
          .trim()
          .split(/\s+/)
          .map((code) => MORSE_REV[code] ?? '')
          .join(''),
        error: '',
      };
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Conversion error',
      };
    }
  }, [kind, decodeMode, input]);

  return (
    <ToolWorkspace
      tool={tool}
      inputTitle={decodeMode ? t('ข้อมูลที่เข้ารหัสแล้ว', 'Encoded Input') : t('ข้อความต้นทาง', 'Plain Input')}
      outputTitle={decodeMode ? t('ข้อความที่ถอดรหัสแล้ว', 'Decoded Output') : t('ผลลัพธ์ที่เข้ารหัสแล้ว', 'Encoded Output')}
      outputValue={result.output}
      downloadFilename={`${tool.slug}.txt`}
      toolbar={
        kind !== 'rot13' ? (
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-[var(--edge)] bg-[var(--field)] p-0.5">
              <button type="button" onClick={() => setDecodeMode(false)} className={`rounded-md px-3 py-1 text-xs font-semibold ${!decodeMode ? 'jk-btn-primary' : 'text-[var(--ink-3)]'}`}>
                {t('เข้ารหัส (Encode)', 'Encode')}
              </button>
              <button type="button" onClick={() => setDecodeMode(true)} className={`rounded-md px-3 py-1 text-xs font-semibold ${decodeMode ? 'jk-btn-primary' : 'text-[var(--ink-3)]'}`}>
                {t('ถอดรหัส (Decode)', 'Decode')}
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                if (!result.output) return;
                setInput(result.output);
                setDecodeMode((d) => !d);
              }}
              className="jk-btn-secondary inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs"
            >
              <Repeat className="h-3.5 w-3.5" />
              {t('สลับฝั่ง', 'Swap')}
            </button>
          </div>
        ) : undefined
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
        result.error ? (
          <div className="p-5 font-mono text-xs text-[var(--danger)]">{result.error}</div>
        ) : (
          <pre className="h-full max-h-[540px] flex-1 overflow-auto break-all whitespace-pre-wrap bg-[var(--paper-2)]/60 p-4 font-mono text-xs leading-relaxed text-[var(--ink)]">
            <code>{result.output}</code>
          </pre>
        )
      }
    />
  );
}
