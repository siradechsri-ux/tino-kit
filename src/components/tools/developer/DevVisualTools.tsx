'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeftRight, Download, Upload } from 'lucide-react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { useLanguage } from '@/hooks/useLanguage';

export type DevVisualMode =
  | 'color-picker'
  | 'contrast-checker'
  | 'clamp-generator'
  | 'code-to-image'
  | 'favicon'
  | 'sprite-sheet'
  | 'placeholder-image'
  | 'image-to-base64'
  | 'og-image';

/* ---------- Color math ---------- */
function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean.split('').map((c) => c + c).join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [182, 159, 230];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, Math.round(l * 100)];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return [Math.round(h * 60), Math.round(s * 100), Math.round(l * 100)];
}

function rgbToHsv(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h = Math.round(h * 60);
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : Math.round((d / max) * 100);
  const v = Math.round(max * 100);
  return [h, s, v];
}

function srgbToLinear(c: number): number {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

function rgbToOklch(r: number, g: number, b: number): string {
  const lr = srgbToLinear(r);
  const lg = srgbToLinear(g);
  const lb = srgbToLinear(b);
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bk = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const C = Math.sqrt(a * a + bk * bk);
  let H = (Math.atan2(bk, a) * 180) / Math.PI;
  if (H < 0) H += 360;
  return `oklch(${(L * 100).toFixed(1)}% ${C.toFixed(3)} ${H.toFixed(1)})`;
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
}

function contrastRatio(fg: string, bg: string): number {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

const GRADIENTS = [
  { name: 'Lavender Dusk', a: '#4f46e5', b: '#9333ea' },
  { name: 'Sage Meadow', a: '#4d7c0f', b: '#0d9488' },
  { name: 'Warm Terracotta', a: '#b45309', b: '#be123c' },
  { name: 'Midnight Slate', a: '#1e293b', b: '#0f172a' },
];

function downloadCanvas(canvas: HTMLCanvasElement | null, filename: string) {
  if (!canvas) return;
  const a = document.createElement('a');
  a.href = canvas.toDataURL('image/png');
  a.download = filename;
  a.click();
}

export function DevVisualTools({
  tool,
  mode,
}: {
  tool: ToolItem;
  mode: DevVisualMode;
}) {
  const { t } = useLanguage();

  // Color & Contrast
  const [colorHex, setColorHex] = useState('#b69fe6');
  const [fgHex, setFgHex] = useState('#f3efe6');
  const [bgHex, setBgHex] = useState('#161513');

  // CSS clamp()
  const [minFont, setMinFont] = useState(16);
  const [maxFont, setMaxFont] = useState(40);
  const [minVw, setMinVw] = useState(375);
  const [maxVw, setMaxVw] = useState(1440);
  const [rootPx, setRootPx] = useState(16);

  // Code to Image
  const [codeSnippet, setCodeSnippet] = useState(
    `export function greet(name: string) {\n  return \`Hello, \${name}! 100% Client-Side.\`;\n}\n\nconsole.log(greet('Tino Kit'));`
  );
  const [gradIdx, setGradIdx] = useState(0);
  const codeCanvasRef = useRef<HTMLCanvasElement>(null);

  // Favicon / App Icon
  const [iconChar, setIconChar] = useState('TK');
  const [iconBg, setIconBg] = useState('#b69fe6');
  const [iconFg, setIconFg] = useState('#161513');
  const [iconRadius, setIconRadius] = useState(24);
  const faviconCanvasRef = useRef<HTMLCanvasElement>(null);

  // Placeholder Image
  const [phWidth, setPhWidth] = useState(800);
  const [phHeight, setPhHeight] = useState(450);
  const [phBg, setPhBg] = useState('#272522');
  const [phFg, setPhFg] = useState('#e8e2d6');
  const [phLabel, setPhLabel] = useState('');
  const phCanvasRef = useRef<HTMLCanvasElement>(null);

  // OG Image
  const [ogTitle, setOgTitle] = useState('Tino Kit — 368+ Local Developer & Data Tools');
  const [ogSub, setOgSub] = useState('100% client-side in your browser. Zero uploads, bilingual TH/EN.');
  const [ogBadge, setOgBadge] = useState('OPEN TOOLKIT');
  const [ogDomain, setOgDomain] = useState('tinokit.dev');
  const ogCanvasRef = useRef<HTMLCanvasElement>(null);

  // Image to Base64
  const [b64Result, setB64Result] = useState<{
    dataUri: string;
    name: string;
    bytes: number;
    width: number;
    height: number;
  } | null>(null);

  // Sprite Sheet
  const [spriteCss, setSpriteCss] = useState('');
  const [spriteCount, setSpriteCount] = useState(0);
  const spriteCanvasRef = useRef<HTMLCanvasElement>(null);

  const colorMetrics = useMemo(() => {
    const [r, g, b] = hexToRgb(colorHex);
    const [h, s, l] = rgbToHsl(r, g, b);
    const [vh, vs, vv] = rgbToHsv(r, g, b);
    return {
      hex: colorHex.toUpperCase(),
      rgb: `rgb(${r}, ${g}, ${b})`,
      hsl: `hsl(${h}, ${s}%, ${l}%)`,
      hsv: `hsv(${vh}, ${vs}%, ${vv}%)`,
      oklch: rgbToOklch(r, g, b),
    };
  }, [colorHex]);

  const wcag = useMemo(() => {
    const ratio = contrastRatio(fgHex, bgHex);
    return {
      ratio: ratio.toFixed(2),
      aaNormal: ratio >= 4.5,
      aaaNormal: ratio >= 7,
      aaLarge: ratio >= 3,
      aaaLarge: ratio >= 4.5,
    };
  }, [bgHex, fgHex]);

  const clampCss = useMemo(() => {
    const minRem = minFont / rootPx;
    const maxRem = maxFont / rootPx;
    const slope = (maxFont - minFont) / Math.max(1, maxVw - minVw);
    const interceptRem = (minFont - slope * minVw) / rootPx;
    const vwPart = (slope * 100).toFixed(4);
    return `clamp(${minRem.toFixed(3)}rem, ${interceptRem.toFixed(3)}rem + ${vwPart}vw, ${maxRem.toFixed(3)}rem)`;
  }, [maxFont, maxVw, minFont, minVw, rootPx]);

  // Draw Code to Image Canvas
  useEffect(() => {
    if (mode !== 'code-to-image') return;
    const canvas = codeCanvasRef.current;
    if (!canvas) return;
    const lines = codeSnippet.split('\n');
    const pad = 44;
    const lineH = 24;
    const cardW = 680;
    const cardH = Math.max(180, 56 + lines.length * lineH + 24);
    canvas.width = cardW + pad * 2;
    canvas.height = cardH + pad * 2;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const g = GRADIENTS[gradIdx];
    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0, g.a);
    grad.addColorStop(1, g.b);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Window card
    ctx.fillStyle = '#181715';
    ctx.beginPath();
    ctx.roundRect(pad, pad, cardW, cardH, 16);
    ctx.fill();

    // Window dots
    ['#ff5f56', '#ffbd2e', '#27c93f'].forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(pad + 22 + i * 18, pad + 22, 5.5, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.font = '15px Consolas, monospace';
    lines.forEach((line, idx) => {
      ctx.fillStyle = '#6f6a61';
      ctx.fillText(String(idx + 1).padStart(2, ' '), pad + 18, pad + 60 + idx * lineH);
      ctx.fillStyle = '#f2ede4';
      ctx.fillText(line, pad + 52, pad + 60 + idx * lineH);
    });
  }, [codeSnippet, gradIdx, mode]);

  // Draw Favicon / App Icon Canvas
  useEffect(() => {
    if (mode !== 'favicon') return;
    const canvas = faviconCanvasRef.current;
    if (!canvas) return;
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, 512, 512);
    ctx.fillStyle = iconBg;
    ctx.beginPath();
    ctx.roundRect(0, 0, 512, 512, (iconRadius / 100) * 256);
    ctx.fill();
    ctx.fillStyle = iconFg;
    ctx.font = 'bold 240px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(iconChar.slice(0, 3) || 'T', 256, 272);
  }, [iconBg, iconChar, iconFg, iconRadius, mode]);

  // Draw Placeholder Canvas
  useEffect(() => {
    if (mode !== 'placeholder-image') return;
    const canvas = phCanvasRef.current;
    if (!canvas) return;
    const w = Math.max(16, Math.min(2400, phWidth));
    const h = Math.max(16, Math.min(2400, phHeight));
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = phBg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = phFg + '33';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, w - 2, h - 2);
    ctx.fillStyle = phFg;
    const fontSize = Math.max(14, Math.min(w / 10, h / 4, 64));
    ctx.font = `bold ${fontSize}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(phLabel.trim() || `${w} × ${h}`, w / 2, h / 2);
  }, [mode, phBg, phFg, phHeight, phLabel, phWidth]);

  // Draw OG Image Canvas (1200x630)
  useEffect(() => {
    if (mode !== 'og-image') return;
    const canvas = ogCanvasRef.current;
    if (!canvas) return;
    canvas.width = 1200;
    canvas.height = 630;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const g = GRADIENTS[gradIdx];
    const grad = ctx.createLinearGradient(0, 0, 1200, 630);
    grad.addColorStop(0, g.a);
    grad.addColorStop(1, g.b);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1200, 630);

    ctx.fillStyle = 'rgba(22, 21, 19, 0.86)';
    ctx.beginPath();
    ctx.roundRect(56, 56, 1088, 518, 28);
    ctx.fill();

    // Badge
    ctx.fillStyle = 'rgba(182, 159, 230, 0.2)';
    ctx.beginPath();
    ctx.roundRect(104, 108, 210, 42, 21);
    ctx.fill();
    ctx.fillStyle = '#d8c8ff';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(ogBadge.toUpperCase(), 128, 136);

    // Title
    ctx.fillStyle = '#f5f1e8';
    ctx.font = 'bold 54px system-ui, sans-serif';
    const words = ogTitle.split(' ');
    let line = '';
    let y = 240;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > 980) {
        ctx.fillText(line, 104, y);
        line = word;
        y += 68;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, 104, y);

    // Subtitle
    ctx.fillStyle = '#b9b2a6';
    ctx.font = '28px system-ui, sans-serif';
    ctx.fillText(ogSub.slice(0, 80), 104, y + 64);

    // Footer domain
    ctx.fillStyle = '#d8c8ff';
    ctx.font = 'bold 24px monospace';
    ctx.fillText(ogDomain, 104, 520);
  }, [gradIdx, mode, ogBadge, ogDomain, ogSub, ogTitle]);

  const handleImageToBase64 = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUri = String(reader.result ?? '');
      const img = new Image();
      img.onload = () => {
        setB64Result({
          dataUri,
          name: file.name,
          bytes: file.size,
          width: img.width,
          height: img.height,
        });
      };
      img.src = dataUri;
    };
    reader.readAsDataURL(file);
  };

  const handleSpriteUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const imgs = await Promise.all(
      Array.from(files).map(
        (file) =>
          new Promise<{ name: string; img: HTMLImageElement }>((resolve) => {
            const url = URL.createObjectURL(file);
            const img = new Image();
            img.onload = () => {
              URL.revokeObjectURL(url);
              resolve({ name: file.name.replace(/\.[^.]+$/, ''), img });
            };
            img.src = url;
          })
      )
    );
    const totalW = imgs.reduce((s, item) => s + item.img.width + 4, 0);
    const maxH = imgs.reduce((m, item) => Math.max(m, item.img.height), 0);
    const canvas = spriteCanvasRef.current;
    if (!canvas) return;
    canvas.width = Math.max(1, totalW);
    canvas.height = Math.max(1, maxH);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let x = 0;
    const cssRules: string[] = [
      `.sprite { background-image: url('sprite.png'); background-repeat: no-repeat; display: inline-block; }`,
    ];
    for (const item of imgs) {
      ctx.drawImage(item.img, x, 0);
      const cls = item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      cssRules.push(
        `.sprite-${cls} { width: ${item.img.width}px; height: ${item.img.height}px; background-position: -${x}px 0; }`
      );
      x += item.img.width + 4;
    }
    setSpriteCount(imgs.length);
    setSpriteCss(cssRules.join('\n'));
  };

  const downloadResizedIcon = (size: number) => {
    const src = faviconCanvasRef.current;
    if (!src) return;
    const tmp = document.createElement('canvas');
    tmp.width = size;
    tmp.height = size;
    const ctx = tmp.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(src, 0, 0, size, size);
    downloadCanvas(tmp, `icon-${size}x${size}.png`);
  };

  const faviconHtml = `<link rel="icon" type="image/png" sizes="32x32" href="/icon-32x32.png" />\n<link rel="apple-touch-icon" sizes="180x180" href="/icon-180x180.png" />`;

  const copyText = useMemo(() => {
    if (mode === 'color-picker') return Object.values(colorMetrics).join('\n');
    if (mode === 'contrast-checker') return `${wcag.ratio}:1 (${fgHex} on ${bgHex})`;
    if (mode === 'clamp-generator') return `font-size: ${clampCss};`;
    if (mode === 'favicon') return faviconHtml;
    if (mode === 'image-to-base64') return b64Result?.dataUri ?? '';
    if (mode === 'sprite-sheet') return spriteCss;
    return '';
  }, [b64Result?.dataUri, bgHex, clampCss, colorMetrics, faviconHtml, fgHex, mode, spriteCss, wcag.ratio]);

  return (
    <ToolWorkspace
      tool={tool}
      outputValue={copyText}
      inputTitle={t('ปรับแต่ง', 'Controls')}
      outputTitle={t('พรีวิว & ผลลัพธ์', 'Preview & Output')}
      leftPane={
        <div className="space-y-4">
          {mode === 'color-picker' && (
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={colorHex}
                  onChange={(e) => setColorHex(e.target.value)}
                  className="h-14 w-20 cursor-pointer rounded-xl border border-[var(--border)] bg-transparent"
                />
                <input
                  value={colorHex}
                  onChange={(e) => setColorHex(e.target.value)}
                  className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--field)] px-3 py-2 font-mono text-sm uppercase text-[var(--ink)]"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {['#a9c27f', '#b69fe6', '#e6c97a', '#cfa074', '#8cc2c2', '#df9689'].map((sw) => (
                  <button
                    key={sw}
                    type="button"
                    onClick={() => setColorHex(sw)}
                    className="h-8 w-8 rounded-lg border border-black/20"
                    style={{ backgroundColor: sw }}
                    title={sw}
                  />
                ))}
              </div>
            </div>
          )}

          {mode === 'contrast-checker' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                    {t('สีตัวอักษร (Foreground)', 'Text Color')}
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="color"
                      value={fgHex}
                      onChange={(e) => setFgHex(e.target.value)}
                      className="h-10 w-12 rounded-lg border border-[var(--border)]"
                    />
                    <input
                      value={fgHex}
                      onChange={(e) => setFgHex(e.target.value)}
                      className="w-full rounded-lg border border-[var(--border)] bg-[var(--field)] px-2 font-mono text-xs text-[var(--ink)]"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                    {t('สีพื้นหลัง (Background)', 'Background Color')}
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="color"
                      value={bgHex}
                      onChange={(e) => setBgHex(e.target.value)}
                      className="h-10 w-12 rounded-lg border border-[var(--border)]"
                    />
                    <input
                      value={bgHex}
                      onChange={(e) => setBgHex(e.target.value)}
                      className="w-full rounded-lg border border-[var(--border)] bg-[var(--field)] px-2 font-mono text-xs text-[var(--ink)]"
                    />
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const prevFg = fgHex;
                  setFgHex(bgHex);
                  setBgHex(prevFg);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--field)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)]"
              >
                <ArrowLeftRight className="h-3.5 w-3.5" /> {t('สลับสี', 'Swap Colors')}
              </button>
            </div>
          )}

          {mode === 'clamp-generator' && (
            <div className="grid grid-cols-2 gap-3">
              {[
                [t('ขนาดต่ำสุด (px)', 'Min Size (px)'), minFont, setMinFont],
                [t('ขนาดสูงสุด (px)', 'Max Size (px)'), maxFont, setMaxFont],
                [t('ความกว้างจอต่ำสุด (px)', 'Min Viewport (px)'), minVw, setMinVw],
                [t('ความกว้างจอสูงสุด (px)', 'Max Viewport (px)'), maxVw, setMaxVw],
                [t('ขนาดฟอนต์หลัก Root (px)', 'Root Font (px)'), rootPx, setRootPx],
              ].map(([lbl, val, setter]) => (
                <div key={String(lbl)}>
                  <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                    {String(lbl)}
                  </label>
                  <input
                    type="number"
                    value={Number(val)}
                    onChange={(e) => (setter as (n: number) => void)(Number(e.target.value))}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--field)] px-3 py-2 font-mono text-xs text-[var(--ink)]"
                  />
                </div>
              ))}
            </div>
          )}

          {mode === 'code-to-image' && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {GRADIENTS.map((g, i) => (
                  <button
                    key={g.name}
                    type="button"
                    onClick={() => setGradIdx(i)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                      gradIdx === i
                        ? 'bg-[var(--cat)] text-[var(--cat-ink)]'
                        : 'border border-[var(--border)] bg-[var(--field)] text-[var(--ink)]'
                    }`}
                  >
                    {g.name}
                  </button>
                ))}
              </div>
              <textarea
                value={codeSnippet}
                onChange={(e) => setCodeSnippet(e.target.value)}
                rows={8}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--field)] p-3 font-mono text-xs text-[var(--ink)]"
              />
              <button
                type="button"
                onClick={() => downloadCanvas(codeCanvasRef.current, 'code-snapshot.png')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--cat)] px-4 py-2 text-xs font-bold text-[var(--cat-ink)]"
              >
                <Download className="h-4 w-4" /> {t('ดาวน์โหลดภาพ PNG', 'Download PNG')}
              </button>
            </div>
          )}

          {mode === 'favicon' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                    {t('ตัวอักษร / อีโมจิ', 'Letter / Emoji')}
                  </label>
                  <input
                    value={iconChar}
                    onChange={(e) => setIconChar(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--field)] px-3 py-2 text-sm text-[var(--ink)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                    {t('ความโค้งมุม', 'Corner Radius')} ({iconRadius}%)
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={iconRadius}
                    onChange={(e) => setIconRadius(Number(e.target.value))}
                    className="mt-2 w-full accent-[var(--cat)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">{t('สีพื้นหลัง', 'Background')}</label>
                  <input
                    type="color"
                    value={iconBg}
                    onChange={(e) => setIconBg(e.target.value)}
                    className="h-10 w-full rounded-lg border border-[var(--border)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">{t('สีตัวอักษร', 'Text')}</label>
                  <input
                    type="color"
                    value={iconFg}
                    onChange={(e) => setIconFg(e.target.value)}
                    className="h-10 w-full rounded-lg border border-[var(--border)]"
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {[32, 180, 192, 512].map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => downloadResizedIcon(sz)}
                    className="inline-flex items-center gap-1 rounded-xl bg-[var(--cat)] px-3 py-1.5 text-xs font-bold text-[var(--cat-ink)]"
                  >
                    <Download className="h-3.5 w-3.5" /> {sz}×{sz} PNG
                  </button>
                ))}
              </div>
            </div>
          )}

          {mode === 'placeholder-image' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">{t('ความกว้าง (px)', 'Width (px)')}</label>
                  <input
                    type="number"
                    value={phWidth}
                    onChange={(e) => setPhWidth(Number(e.target.value))}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--field)] px-3 py-2 font-mono text-xs text-[var(--ink)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">{t('ความสูง (px)', 'Height (px)')}</label>
                  <input
                    type="number"
                    value={phHeight}
                    onChange={(e) => setPhHeight(Number(e.target.value))}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--field)] px-3 py-2 font-mono text-xs text-[var(--ink)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">{t('สีพื้นหลัง', 'Background')}</label>
                  <input
                    type="color"
                    value={phBg}
                    onChange={(e) => setPhBg(e.target.value)}
                    className="h-10 w-full rounded-lg border border-[var(--border)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">{t('สีตัวอักษร', 'Text Color')}</label>
                  <input
                    type="color"
                    value={phFg}
                    onChange={(e) => setPhFg(e.target.value)}
                    className="h-10 w-full rounded-lg border border-[var(--border)]"
                  />
                </div>
              </div>
              <input
                value={phLabel}
                placeholder={`${phWidth} × ${phHeight}`}
                onChange={(e) => setPhLabel(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--field)] px-3 py-2 text-xs text-[var(--ink)]"
              />
              <button
                type="button"
                onClick={() => downloadCanvas(phCanvasRef.current, `placeholder-${phWidth}x${phHeight}.png`)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--cat)] px-4 py-2 text-xs font-bold text-[var(--cat-ink)]"
              >
                <Download className="h-4 w-4" /> {t('ดาวน์โหลด PNG', 'Download PNG')}
              </button>
            </div>
          )}

          {mode === 'og-image' && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {GRADIENTS.map((g, i) => (
                  <button
                    key={g.name}
                    type="button"
                    onClick={() => setGradIdx(i)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                      gradIdx === i
                        ? 'bg-[var(--cat)] text-[var(--cat-ink)]'
                        : 'border border-[var(--border)] bg-[var(--field)] text-[var(--ink)]'
                    }`}
                  >
                    {g.name}
                  </button>
                ))}
              </div>
              <input
                value={ogBadge}
                onChange={(e) => setOgBadge(e.target.value)}
                placeholder="Badge"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--field)] px-3 py-2 text-xs text-[var(--ink)]"
              />
              <input
                value={ogTitle}
                onChange={(e) => setOgTitle(e.target.value)}
                placeholder="Title"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--field)] px-3 py-2 text-xs text-[var(--ink)]"
              />
              <input
                value={ogSub}
                onChange={(e) => setOgSub(e.target.value)}
                placeholder="Subtitle"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--field)] px-3 py-2 text-xs text-[var(--ink)]"
              />
              <input
                value={ogDomain}
                onChange={(e) => setOgDomain(e.target.value)}
                placeholder="Domain"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--field)] px-3 py-2 font-mono text-xs text-[var(--ink)]"
              />
              <button
                type="button"
                onClick={() => downloadCanvas(ogCanvasRef.current, 'og-image-1200x630.png')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--cat)] px-4 py-2 text-xs font-bold text-[var(--cat-ink)]"
              >
                <Download className="h-4 w-4" /> {t('ดาวน์โหลด OG PNG (1200×630)', 'Download 1200×630 PNG')}
              </button>
            </div>
          )}

          {mode === 'image-to-base64' && (
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[var(--border)] bg-[var(--field)] p-8 text-center hover:border-[var(--cat)]">
              <Upload className="mb-2 h-6 w-6 text-[var(--cat)]" />
              <span className="text-sm font-semibold text-[var(--ink)]">
                {t('คลิกเลือกไฟล์รูปภาพ (PNG, JPG, WebP, SVG)', 'Select an image (PNG, JPG, WebP, SVG)')}
              </span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleImageToBase64(e.target.files?.[0])}
              />
            </label>
          )}

          {mode === 'sprite-sheet' && (
            <div className="space-y-3">
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[var(--border)] bg-[var(--field)] p-8 text-center hover:border-[var(--cat)]">
                <Upload className="mb-2 h-6 w-6 text-[var(--cat)]" />
                <span className="text-sm font-semibold text-[var(--ink)]">
                  {t('เลือกไฟล์ไอคอนหลายรูปพร้อมกันเพื่อรวมเป็น Sprite Sheet', 'Select multiple images to pack into one Sprite Sheet')}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => handleSpriteUpload(e.target.files)}
                />
              </label>
              {spriteCount > 0 && (
                <button
                  type="button"
                  onClick={() => downloadCanvas(spriteCanvasRef.current, 'sprite-sheet.png')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--cat)] px-4 py-2 text-xs font-bold text-[var(--cat-ink)]"
                >
                  <Download className="h-4 w-4" /> Download Sprite PNG ({spriteCount} items)
                </button>
              )}
            </div>
          )}
        </div>
      }
      rightPane={
        <div className="space-y-3">
          {mode === 'color-picker' && (
            <>
              <div
                className="h-28 w-full rounded-2xl border border-[var(--border)]"
                style={{ backgroundColor: colorHex }}
              />
              <div className="space-y-2">
                {Object.entries(colorMetrics).map(([k, v]) => (
                  <div
                    key={k}
                    className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--field)] px-3 py-2"
                  >
                    <span className="text-xs font-bold uppercase text-[var(--muted)]">{k}</span>
                    <span className="font-mono text-xs text-[var(--ink)]">{v}</span>
                  </div>
                ))}
              </div>
            </>
          )}

          {mode === 'contrast-checker' && (
            <>
              <div
                className="rounded-2xl border border-[var(--border)] p-6"
                style={{ backgroundColor: bgHex, color: fgHex }}
              >
                <p className="text-2xl font-bold">{t('ตัวอย่างหัวข้อขนาดใหญ่', 'Large Heading Sample')}</p>
                <p className="mt-2 text-sm">
                  {t(
                    'ตัวอย่างข้อความเนื้อหาปกติสำหรับทดสอบความอ่านง่ายตามมาตรฐาน WCAG 2.1',
                    'Normal body text preview to check readability against WCAG 2.1 contrast thresholds.'
                  )}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--field)] p-4 text-center">
                <p className="text-xs text-[var(--muted)]">{t('อัตราส่วนความคมชัด (WCAG)', 'WCAG Contrast Ratio')}</p>
                <p className="font-mono text-3xl font-bold text-[var(--cat)]">{wcag.ratio} : 1</p>
                <div className="mt-3 flex flex-wrap justify-center gap-2 text-xs font-bold">
                  {[
                    [t('AA ปกติ (4.5)', 'AA Normal (4.5)'), wcag.aaNormal],
                    [t('AAA ปกติ (7.0)', 'AAA Normal (7.0)'), wcag.aaaNormal],
                    [t('AA ตัวใหญ่ (3.0)', 'AA Large (3.0)'), wcag.aaLarge],
                    [t('AAA ตัวใหญ่ (4.5)', 'AAA Large (4.5)'), wcag.aaaLarge],
                  ].map(([lbl, pass]) => (
                    <span
                      key={String(lbl)}
                      className={`rounded-lg px-2.5 py-1 ${
                        pass
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : 'bg-rose-500/20 text-rose-400'
                      }`}
                    >
                      {pass ? t('ผ่าน', 'PASS') : t('ไม่ผ่าน', 'FAIL')} · {String(lbl)}
                    </span>
                  ))}
                </div>
              </div>
            </>
          )}

          {mode === 'clamp-generator' && (
            <div className="space-y-3">
              <pre className="rounded-xl border border-[var(--border)] bg-[var(--field)] p-4 font-mono text-sm text-[var(--cat)]">
                font-size: {clampCss};
              </pre>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--field)] p-5">
                <p className="text-xs text-[var(--muted)]">{t('ตัวอย่างการแสดงผลจริง:', 'Live preview:')}</p>
                <p className="mt-2 font-bold text-[var(--ink)]" style={{ fontSize: clampCss }}>
                  Fluid Typography
                </p>
              </div>
            </div>
          )}

          {mode === 'code-to-image' && (
            <canvas
              ref={codeCanvasRef}
              className="w-full rounded-xl border border-[var(--border)]"
            />
          )}

          {mode === 'favicon' && (
            <div className="space-y-3">
              <div className="flex items-center gap-4">
                <canvas
                  ref={faviconCanvasRef}
                  className="h-28 w-28 rounded-2xl border border-[var(--border)]"
                />
                <div className="text-xs text-[var(--muted)]">
                  <p className="font-semibold text-[var(--ink)]">{t('ต้นแบบแคนวาส 512 × 512 พิกเซล', '512 × 512 Master Canvas')}</p>
                  <p className="mt-1">{t('ส่งออก Favicon PNG คมชัด, Apple Touch Icon และไอคอน PWA ได้ทุกขนาด', 'Export crisp PNG favicons, Apple Touch Icons, and PWA launcher icons.')}</p>
                </div>
              </div>
              <pre className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--field)] p-3 font-mono text-[11px] text-[var(--ink)]">
                {faviconHtml}
              </pre>
            </div>
          )}

          {mode === 'placeholder-image' && (
            <canvas
              ref={phCanvasRef}
              className="max-h-[340px] w-full rounded-xl border border-[var(--border)] object-contain"
            />
          )}

          {mode === 'og-image' && (
            <canvas
              ref={ogCanvasRef}
              className="w-full rounded-xl border border-[var(--border)]"
            />
          )}

          {mode === 'image-to-base64' &&
            (b64Result ? (
              <div className="space-y-2">
                <p className="text-xs text-[var(--muted)]">
                  {b64Result.name} · {b64Result.width}×{b64Result.height}px ·{' '}
                  {(b64Result.bytes / 1024).toFixed(1)} KB
                </p>
                <textarea
                  readOnly
                  value={b64Result.dataUri}
                  rows={8}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--field)] p-3 font-mono text-[11px] text-[var(--ink)]"
                />
              </div>
            ) : (
              <p className="text-xs text-[var(--muted)]">
                {t('อัปโหลดภาพด้านซ้ายเพื่อสร้าง Data URI Base64', 'Upload an image on the left to generate a Base64 Data URI.')}
              </p>
            ))}

          {mode === 'sprite-sheet' && (
            <div className="space-y-3">
              <canvas
                ref={spriteCanvasRef}
                className="max-h-[200px] max-w-full rounded-xl border border-[var(--border)] bg-[var(--field)]"
              />
              {spriteCss && (
                <pre className="max-h-[220px] overflow-auto rounded-xl border border-[var(--border)] bg-[var(--field)] p-3 font-mono text-[11px] text-[var(--ink)]">
                  {spriteCss}
                </pre>
              )}
            </div>
          )}
        </div>
      }
    />
  );
}
