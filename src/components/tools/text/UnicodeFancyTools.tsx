'use client';

import { useMemo, useRef, useState } from 'react';
import { Check, Copy, Upload } from 'lucide-react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { useLanguage } from '@/hooks/useLanguage';
import { copyToClipboard } from '@/lib/downloadFile';

export type UnicodeFancyMode =
  | 'fancy'
  | 'bold'
  | 'italic'
  | 'cursive'
  | 'strike'
  | 'upside-down'
  | 'small-caps'
  | 'bubble'
  | 'plain'
  | 'inspector'
  | 'ascii-art';

function mapAlpha(
  str: string,
  upperStart: number,
  lowerStart: number,
  digitStart?: number
): string {
  return Array.from(str)
    .map((ch) => {
      const code = ch.charCodeAt(0);
      if (code >= 65 && code <= 90) return String.fromCodePoint(upperStart + (code - 65));
      if (code >= 97 && code <= 122) return String.fromCodePoint(lowerStart + (code - 97));
      if (digitStart !== undefined && code >= 48 && code <= 57) {
        return String.fromCodePoint(digitStart + (code - 48));
      }
      return ch;
    })
    .join('');
}

const SMALL_CAPS_MAP: Record<string, string> = {
  a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ',
  j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ',
  s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ',
};

const UPSIDE_MAP: Record<string, string> = {
  a: 'ɐ', b: 'q', c: 'ɔ', d: 'p', e: 'ǝ', f: 'ɟ', g: 'ƃ', h: 'ɥ', i: 'ı',
  j: 'ɾ', k: 'ʞ', l: 'l', m: 'ɯ', n: 'u', o: 'o', p: 'd', q: 'b', r: 'ɹ',
  s: 's', t: 'ʇ', u: 'n', v: 'ʌ', w: 'ʍ', x: 'x', y: 'ʎ', z: 'z',
  A: '∀', B: '𐐒', C: 'Ɔ', D: 'ᗡ', E: 'Ǝ', F: 'Ⅎ', G: '⅁', H: 'H', I: 'I',
  J: 'ſ', K: '⋊', L: '˥', M: 'W', N: 'N', O: 'O', P: 'Ԁ', Q: 'Ό', R: 'ᴚ',
  S: 'S', T: '⊥', U: '∩', V: 'Λ', W: 'M', X: 'X', Y: '⅄', Z: 'Z',
  '!': '¡', '?': '¿', '.': '˙', ',': "'",
};

function buildFancyStyles(text: string): { id: string; label: string; value: string }[] {
  const bold = mapAlpha(text, 0x1d400, 0x1d41a, 0x1d7ce);
  const italic = mapAlpha(text, 0x1d608, 0x1d622);
  const boldItalic = mapAlpha(text, 0x1d468, 0x1d482);
  const cursive = mapAlpha(text, 0x1d4d0, 0x1d4ea);
  const monospace = mapAlpha(text, 0x1d670, 0x1d68a, 0x1d7f6);
  const doubleStruck = mapAlpha(text, 0x1d538, 0x1d552, 0x1d7d8);
  const bubble = mapAlpha(text, 0x24b6, 0x24d0);
  const fullwidth = Array.from(text)
    .map((c) => {
      const code = c.charCodeAt(0);
      return code >= 33 && code <= 126 ? String.fromCodePoint(code + 0xfee0) : c;
    })
    .join('');
  const strike = Array.from(text)
    .map((c) => (c === ' ' ? ' ' : `${c}\u0336`))
    .join('');
  const smallCaps = Array.from(text)
    .map((c) => SMALL_CAPS_MAP[c.toLowerCase()] ?? c)
    .join('');
  const upsideDown = Array.from(text)
    .reverse()
    .map((c) => UPSIDE_MAP[c] ?? c)
    .join('');

  return [
    { id: 'bold', label: 'Bold Serif', value: bold },
    { id: 'italic', label: 'Italic Sans', value: italic },
    { id: 'bold-italic', label: 'Bold Italic', value: boldItalic },
    { id: 'cursive', label: 'Script / Cursive', value: cursive },
    { id: 'monospace', label: 'Monospace', value: monospace },
    { id: 'double', label: 'Double-Struck', value: doubleStruck },
    { id: 'bubble', label: 'Circled / Bubble', value: bubble },
    { id: 'small-caps', label: 'Small Caps', value: smallCaps },
    { id: 'strike', label: 'Strikethrough', value: strike },
    { id: 'upside-down', label: 'Upside Down', value: upsideDown },
    { id: 'fullwidth', label: 'Fullwidth Vaporwave', value: fullwidth },
  ];
}

export function UnicodeFancyTools({
  tool,
  mode,
}: {
  tool: ToolItem;
  mode: UnicodeFancyMode;
}) {
  const { t } = useLanguage();
  const [input, setInput] = useState(
    mode === 'plain' ? '𝐓𝐢𝐧𝐨 𝐊𝐢𝐭 — 𝒮𝓉𝓎𝓁𝑒𝒹 𝐓𝐞𝐱𝐭' : 'Tino Kit 2026!'
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [asciiArt, setAsciiArt] = useState('');
  const [asciiCols, setAsciiCols] = useState(72);
  const fileRef = useRef<HTMLInputElement>(null);

  const styles = useMemo(() => buildFancyStyles(input), [input]);

  const plainOutput = useMemo(() => {
    if (mode !== 'plain') return '';
    return input
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[\u0336]/g, '');
  }, [mode, input]);

  const inspectedChars = useMemo(() => {
    if (mode !== 'inspector') return [];
    const enc = new TextEncoder();
    return Array.from(input)
      .slice(0, 120)
      .map((ch) => {
        const cp = ch.codePointAt(0) ?? 0;
        const utf8 = Array.from(enc.encode(ch))
          .map((b) => b.toString(16).toUpperCase().padStart(2, '0'))
          .join(' ');
        return {
          char: ch === ' ' ? '␣' : ch === '\n' ? '↵' : ch,
          codePoint: `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`,
          decimal: cp,
          utf8,
        };
      });
  }, [mode, input]);

  const handleImageToAscii = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const cols = Math.max(20, Math.min(120, asciiCols));
        const rows = Math.max(10, Math.round((img.height / img.width) * cols * 0.5));
        const canvas = document.createElement('canvas');
        canvas.width = cols;
        canvas.height = rows;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, cols, rows);
        const data = ctx.getImageData(0, 0, cols, rows).data;
        const ramp = '@%#*+=-:. ';
        const lines: string[] = [];
        for (let y = 0; y < rows; y++) {
          let line = '';
          for (let x = 0; x < cols; x++) {
            const idx = (y * cols + x) * 4;
            const lum = (0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2]) / 255;
            line += ramp[Math.min(ramp.length - 1, Math.floor(lum * ramp.length))];
          }
          lines.push(line);
        }
        setAsciiArt(lines.join('\n'));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const singleStyle = styles.find((s) => s.id === mode);
  const exportText =
    mode === 'ascii-art'
      ? asciiArt
      : mode === 'plain'
        ? plainOutput
        : mode === 'inspector'
          ? JSON.stringify(inspectedChars, null, 2)
          : singleStyle
            ? singleStyle.value
            : styles.map((s) => `${s.label}: ${s.value}`).join('\n');

  return (
    <ToolWorkspace
      tool={tool}
      inputTitle={
        mode === 'ascii-art'
          ? t('อัปโหลดรูปภาพเพื่อแปลงเป็น ASCII Art', 'Upload Image for ASCII Art')
          : t('ข้อความต้นทาง', 'Input Text')
      }
      outputTitle={t('ผลลัพธ์', 'Output')}
      outputValue={exportText}
      downloadFilename={`${tool.slug}.txt`}
      leftPane={
        mode === 'ascii-art' ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6">
            <label className="flex items-center gap-2 text-xs text-[var(--ink-2)]">
              <span>{t('ความกว้าง (ตัวอักษร):', 'Width (chars):')}</span>
              <input type="number" min={20} max={120} value={asciiCols} onChange={(e) => setAsciiCols(Number(e.target.value) || 72)} className="jk-input w-20 rounded-lg px-2 py-1 font-mono" />
            </label>
            <input ref={fileRef} type="file" accept="image/*" onChange={handleImageToAscii} className="hidden" />
            <button type="button" onClick={() => fileRef.current?.click()} className="jk-card flex w-full max-w-md cursor-pointer flex-col items-center justify-center border-dashed p-10 text-center hover:border-[var(--cat)]">
              <Upload className="mb-2 h-8 w-8 text-[var(--cat)]" />
              <span className="text-sm font-bold text-[var(--ink)]">{t('เลือกรูปภาพ', 'Select Image')}</span>
            </button>
          </div>
        ) : (
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="h-full min-h-[460px] w-full flex-1 resize-none bg-[var(--field)] p-4 text-sm text-[var(--ink)] focus:outline-none"
          />
        )
      }
      rightPane={
        mode === 'inspector' ? (
          <div className="max-h-[540px] flex-1 overflow-auto">
            <table className="w-full text-left font-mono text-xs">
              <thead className="sticky top-0 border-b border-[var(--edge)] bg-[var(--surface-2)]">
                <tr>
                  <th className="px-3 py-2">Char</th>
                  <th className="px-3 py-2">Code Point</th>
                  <th className="px-3 py-2">Dec</th>
                  <th className="px-3 py-2">UTF-8 Hex</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line-soft)]">
                {inspectedChars.map((c, idx) => (
                  <tr key={idx}>
                    <td className="px-3 py-1.5 text-base font-bold text-[var(--cat)]">{c.char}</td>
                    <td className="px-3 py-1.5">{c.codePoint}</td>
                    <td className="px-3 py-1.5 text-[var(--ink-3)]">{c.decimal}</td>
                    <td className="px-3 py-1.5 text-[var(--ink-2)]">{c.utf8}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : mode === 'ascii-art' || mode === 'plain' || singleStyle ? (
          <pre className="h-full max-h-[540px] flex-1 overflow-auto bg-[var(--paper-2)]/60 p-4 font-mono text-xs leading-tight text-[var(--ink)]">
            <code>{exportText || t('อัปโหลดภาพหรือพิมพ์ข้อความด้านซ้าย', 'Enter text or upload image on the left')}</code>
          </pre>
        ) : (
          <div className="flex-1 space-y-2 overflow-y-auto p-4">
            {styles.map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-2 rounded-xl border border-[var(--edge)] bg-[var(--field)] p-3">
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] font-bold text-[var(--cat)]">{s.label}</div>
                  <div className="mt-1 truncate text-base text-[var(--ink)]">{s.value}</div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await copyToClipboard(s.value);
                    setCopiedId(s.id);
                    setTimeout(() => setCopiedId(null), 1200);
                  }}
                  className="rounded-lg p-1.5 text-[var(--ink-3)] hover:bg-[var(--surface-2)]"
                >
                  {copiedId === s.id ? <Check className="h-3.5 w-3.5 text-[var(--success)]" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
              </div>
            ))}
          </div>
        )
      }
    />
  );
}
