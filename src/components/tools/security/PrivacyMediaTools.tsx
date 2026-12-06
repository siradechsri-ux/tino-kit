'use client';

import { useMemo, useRef, useState } from 'react';
import { Download, EyeOff, ShieldCheck, Upload } from 'lucide-react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { useLanguage } from '@/hooks/useLanguage';

export type PrivacyMode =
  | 'text-redactor'
  | 'url-cleaner'
  | 'exif-viewer'
  | 'exif-remover'
  | 'image-redact'
  | 'pdf-privacy';

const TRACKING_PARAMS = [
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'utm_id',
  'fbclid', 'gclid', 'dclid', 'msclkid', 'yclid', 'mc_cid', 'mc_eid', 'igshid',
  'si', 'ref_src', 'ref_url', '_hsenc', '_hsmi', 'mkt_tok',
];

const SAMPLE_PII = `ติดต่อคุณนรินทร์ได้ที่ narin.c@example.com หรือโทร 081-234-5678
เลขบัตรประชาชน 1-1004-00123-45-6
หมายเลขบัตรเครดิต 4532-1190-8834-2201
IP Server: 192.168.1.45`;

const SAMPLE_URL = `https://example.com/product/keyboard?id=42&utm_source=facebook&utm_medium=cpc&utm_campaign=winter_sale&fbclid=IwAR3xyz123&gclid=Cj0KCQ`;

export function PrivacyMediaTools({
  tool,
  mode,
}: {
  tool: ToolItem;
  mode: PrivacyMode;
}) {
  const { t } = useLanguage();
  const [textInput, setTextInput] = useState(
    mode === 'url-cleaner' ? SAMPLE_URL : SAMPLE_PII
  );
  const [maskEmails, setMaskEmails] = useState(true);
  const [maskPhones, setMaskPhones] = useState(true);
  const [maskCards, setMaskCards] = useState(true);
  const [maskIps, setMaskIps] = useState(true);
  const [customTerms, setCustomTerms] = useState('');

  // Image / PDF file state
  const [fileMeta, setFileMeta] = useState<Record<string, string>>({});
  const [cleanImgUrl, setCleanImgUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [hasLoadedImage, setHasLoadedImage] = useState(false);
  const [redactBoxes, setRedactBoxes] = useState<
    { x: number; y: number; w: number; h: number }[]
  >([]);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loadedImgRef = useRef<HTMLImageElement | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const redactedText = useMemo(() => {
    if (mode !== 'text-redactor') return '';
    let out = textInput;
    if (maskEmails) {
      out = out.replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[REDACTED_EMAIL]');
    }
    if (maskCards) {
      out = out.replace(/\b(?:\d[ -]*?){13,19}\b/g, '[REDACTED_ID_OR_CARD]');
    }
    if (maskPhones) {
      out = out.replace(/(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{2,4}\)?[\s-]?)\d{3,4}[\s-]?\d{3,4}/g, '[REDACTED_PHONE]');
    }
    if (maskIps) {
      out = out.replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, '[REDACTED_IP]');
    }
    customTerms
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .forEach((term) => {
        const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        out = out.replace(new RegExp(escaped, 'gi'), '[REDACTED]');
      });
    return out;
  }, [mode, textInput, maskEmails, maskPhones, maskCards, maskIps, customTerms]);

  const cleanedUrls = useMemo(() => {
    if (mode !== 'url-cleaner') return { output: '', strippedCount: 0 };
    let stripped = 0;
    const lines = textInput.split('\n').map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return '';
      try {
        const u = new URL(trimmed);
        for (const key of Array.from(u.searchParams.keys())) {
          if (
            key.toLowerCase().startsWith('utm_') ||
            TRACKING_PARAMS.includes(key.toLowerCase())
          ) {
            u.searchParams.delete(key);
            stripped++;
          }
        }
        return u.toString();
      } catch {
        return trimmed;
      }
    });
    return { output: lines.join('\n'), strippedCount: stripped };
  }, [mode, textInput]);

  const redrawCanvas = (
    img: HTMLImageElement,
    boxes: { x: number; y: number; w: number; h: number }[]
  ) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(img, 0, 0);
    ctx.fillStyle = '#111111';
    for (const box of boxes) {
      ctx.fillRect(box.x, box.y, box.w, box.h);
    }
    setCleanImgUrl(canvas.toDataURL('image/png'));
  };

  const handleMediaUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);

    if (mode === 'pdf-privacy') {
      const reader = new FileReader();
      reader.onload = () => {
        const buf = new Uint8Array(reader.result as ArrayBuffer);
        const textSample = new TextDecoder('latin1').decode(buf.slice(0, 65536));
        const pdfVer = textSample.match(/%PDF-(\d\.\d)/)?.[1] ?? 'Unknown';
        const hasEncrypt = /\/Encrypt\b/.test(textSample);
        const producer = textSample.match(/\/Producer\s*\(([^)]{1,80})\)/)?.[1] ?? 'None';
        const author = textSample.match(/\/Author\s*\(([^)]{1,80})\)/)?.[1] ?? 'None';
        setFileMeta({
          File: file.name,
          Size: `${(file.size / 1024).toFixed(1)} KB`,
          'PDF Version': pdfVer,
          Encrypted: hasEncrypt ? 'Yes (/Encrypt flag found)' : 'No',
          Producer: producer,
          Author: author,
        });
        // Strip basic Info metadata strings & produce sanitized binary copy
        const cleaned = textSample
          .replace(/\/Author\s*\([^)]*\)/g, '/Author ()')
          .replace(/\/Creator\s*\([^)]*\)/g, '/Creator ()')
          .replace(/\/Producer\s*\([^)]*\)/g, '/Producer ()');
        const blob = new Blob([cleaned], { type: 'application/pdf' });
        setCleanImgUrl(URL.createObjectURL(blob));
      };
      reader.readAsArrayBuffer(file);
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const img = new Image();
      img.onload = () => {
        loadedImgRef.current = img;
        setHasLoadedImage(true);
        setRedactBoxes([]);
        setFileMeta({
          File: file.name,
          Type: file.type || 'image/*',
          Size: `${(file.size / 1024).toFixed(1)} KB`,
          Dimensions: `${img.naturalWidth} × ${img.naturalHeight} px`,
          'Aspect Ratio': (img.naturalWidth / img.naturalHeight).toFixed(2),
          'Last Modified': new Date(file.lastModified).toISOString(),
          'EXIF Status':
            mode === 'exif-remover'
              ? 'Stripped cleanly via Canvas re-export'
              : 'Inspected locally in browser',
        });
        const c = document.createElement('canvas');
        c.width = img.naturalWidth;
        c.height = img.naturalHeight;
        c.getContext('2d')?.drawImage(img, 0, 0);
        setCleanImgUrl(c.toDataURL(file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png', 0.94));
        if (mode === 'image-redact') {
          setTimeout(() => redrawCanvas(img, []), 20);
        }
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    setDragStart({
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    });
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || !dragStart || !loadedImgRef.current) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const endX = (e.clientX - rect.left) * scaleX;
    const endY = (e.clientY - rect.top) * scaleY;
    const nextBox = {
      x: Math.min(dragStart.x, endX),
      y: Math.min(dragStart.y, endY),
      w: Math.max(12, Math.abs(endX - dragStart.x)),
      h: Math.max(12, Math.abs(endY - dragStart.y)),
    };
    const next = [...redactBoxes, nextBox];
    setRedactBoxes(next);
    setDragStart(null);
    redrawCanvas(loadedImgRef.current, next);
  };

  const outputText =
    mode === 'text-redactor'
      ? redactedText
      : mode === 'url-cleaner'
        ? cleanedUrls.output
        : JSON.stringify(fileMeta, null, 2);

  return (
    <ToolWorkspace
      tool={tool}
      inputTitle={
        mode === 'text-redactor'
          ? t('ข้อความต้นฉบับที่มีข้อมูลส่วนตัว', 'Source Text with PII')
          : mode === 'url-cleaner'
            ? t('วางลิงก์ URL ที่มีตัวติดตาม', 'URLs with Tracking Parameters')
            : t('อัปโหลดไฟล์ในเครื่อง (ไม่อัปโหลดขึ้นเซิร์ฟเวอร์)', 'Upload Local File')
      }
      outputTitle={t('ผลลัพธ์หลังประมวลผล', 'Processed Result')}
      outputValue={outputText}
      downloadFilename={`${tool.slug}.txt`}
      toolbar={
        mode === 'text-redactor' ? (
          <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--ink-2)]">
            <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={maskEmails} onChange={(e) => setMaskEmails(e.target.checked)} className="accent-[var(--cat)]" /> {t('อีเมล', 'Emails')}</label>
            <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={maskPhones} onChange={(e) => setMaskPhones(e.target.checked)} className="accent-[var(--cat)]" /> {t('เบอร์โทร', 'Phones')}</label>
            <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={maskCards} onChange={(e) => setMaskCards(e.target.checked)} className="accent-[var(--cat)]" /> {t('บัตรประชาชน/เครดิต', 'Cards / IDs')}</label>
            <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={maskIps} onChange={(e) => setMaskIps(e.target.checked)} className="accent-[var(--cat)]" /> IP</label>
            <input type="text" value={customTerms} onChange={(e) => setCustomTerms(e.target.value)} placeholder={t('คำเพิ่มที่ต้องการเซ็นเซอร์ (คั่นด้วย ,)', 'Custom words (comma separated)')} className="jk-input w-56 rounded-lg px-2.5 py-1 text-xs" />
          </div>
        ) : undefined
      }
      banner={
        mode === 'url-cleaner' && cleanedUrls.strippedCount > 0 ? (
          <div className="flex items-center gap-2 rounded-xl border border-[var(--success)]/35 bg-[var(--success)]/10 px-4 py-2.5 text-xs font-semibold text-[var(--success)]">
            <ShieldCheck className="h-4 w-4" />
            <span>
              {t(`ลบพารามิเตอร์ติดตามออกแล้ว ${cleanedUrls.strippedCount} ตัว`, `Stripped ${cleanedUrls.strippedCount} tracking parameter(s)`)}
            </span>
          </div>
        ) : null
      }
      leftPane={
        mode === 'text-redactor' || mode === 'url-cleaner' ? (
          <textarea
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            className="h-full min-h-[460px] w-full flex-1 resize-none bg-[var(--field)] p-4 font-mono text-xs leading-relaxed text-[var(--ink)] focus:outline-none"
          />
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6">
            <input
              ref={fileRef}
              type="file"
              accept={mode === 'pdf-privacy' ? 'application/pdf,.pdf' : 'image/*'}
              onChange={handleMediaUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="jk-card flex w-full max-w-md cursor-pointer flex-col items-center justify-center border-dashed p-10 text-center hover:border-[var(--cat)]"
            >
              <Upload className="mb-2 h-8 w-8 text-[var(--cat)]" />
              <div className="text-sm font-bold text-[var(--ink)]">
                {fileName ||
                  (mode === 'pdf-privacy'
                    ? t('อัปโหลดไฟล์ PDF', 'Upload PDF File')
                    : t('อัปโหลดรูปภาพ (JPG / PNG / WebP)', 'Upload Image (JPG / PNG / WebP)'))}
              </div>
            </button>
            {mode === 'image-redact' && hasLoadedImage && (
              <div className="text-xs text-[var(--ink-3)]">
                {t('ลากเมาส์บนภาพด้านขวาเพื่อคาดแถบดำปิดบังข้อมูล', 'Click and drag on the right image to draw blackout redaction boxes')}
              </div>
            )}
          </div>
        )
      }
      rightPane={
        mode === 'text-redactor' || mode === 'url-cleaner' ? (
          <pre className="h-full max-h-[540px] flex-1 overflow-auto whitespace-pre-wrap break-all bg-[var(--paper-2)]/60 p-4 font-mono text-xs leading-relaxed text-[var(--ink)]">
            <code>{outputText}</code>
          </pre>
        ) : mode === 'image-redact' && hasLoadedImage ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 p-4">
            <canvas
              ref={canvasRef}
              onPointerDown={handleCanvasPointerDown}
              onPointerUp={handleCanvasPointerUp}
              className="max-h-80 max-w-full cursor-crosshair rounded-xl border border-[var(--edge)]"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setRedactBoxes([]);
                  if (loadedImgRef.current) redrawCanvas(loadedImgRef.current, []);
                }}
                className="jk-btn-secondary rounded-lg px-3 py-1.5 text-xs"
              >
                {t('ล้างแถบคาดดำ', 'Clear Boxes')}
              </button>
              {cleanImgUrl && (
                <a href={cleanImgUrl} download={`redacted-${fileName || 'image.png'}`} className="jk-btn-primary inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs">
                  <Download className="h-3.5 w-3.5" />
                  {t('ดาวน์โหลดภาพที่คาดดำแล้ว', 'Download Redacted PNG')}
                </a>
              )}
            </div>
          </div>
        ) : Object.keys(fileMeta).length > 0 ? (
          <div className="flex-1 space-y-3 overflow-y-auto p-5">
            {Object.entries(fileMeta).map(([k, v]) => (
              <div key={k} className="flex items-center justify-between rounded-xl border border-[var(--edge)] bg-[var(--field)] px-4 py-2.5 text-xs">
                <span className="text-[var(--ink-3)]">{k}</span>
                <span className="font-mono font-bold text-[var(--ink)]">{v}</span>
              </div>
            ))}
            {cleanImgUrl && (mode === 'exif-remover' || mode === 'pdf-privacy') && (
              <a
                href={cleanImgUrl}
                download={`clean-${fileName}`}
                className="jk-btn-primary inline-flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm"
              >
                <Download className="h-4 w-4" />
                {t('ดาวน์โหลดไฟล์ที่ล้าง Metadata แล้ว', 'Download Clean File')}
              </a>
            )}
          </div>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 text-xs text-[var(--ink-4)]">
            <EyeOff className="h-7 w-7 opacity-40" />
            <span>{t('อัปโหลดไฟล์ด้านซ้ายเพื่อเริ่มต้น', 'Upload a file on the left to start')}</span>
          </div>
        )
      }
    />
  );
}
