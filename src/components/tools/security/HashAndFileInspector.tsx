'use client';

import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Upload, XCircle } from 'lucide-react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { useLanguage } from '@/hooks/useLanguage';

export type HashInspectMode = 'text-hash' | 'file-hash' | 'file-inspector' | 'hex-viewer';

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function detectMagicType(bytes: Uint8Array): string {
  const head = Array.from(bytes.slice(0, 8))
    .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
    .join(' ');
  if (head.startsWith('89 50 4E 47')) return 'PNG Image';
  if (head.startsWith('FF D8 FF')) return 'JPEG Image';
  if (head.startsWith('47 49 46 38')) return 'GIF Image';
  if (head.startsWith('25 50 44 46')) return 'PDF Document';
  if (head.startsWith('50 4B 03 04')) return 'ZIP / Office / JAR Archive';
  if (head.startsWith('52 49 46 46')) return 'RIFF (WebP / WAV / AVI)';
  if (head.startsWith('1F 8B')) return 'GZIP Compressed Archive';
  if (head.startsWith('00 61 73 6D')) return 'WebAssembly Binary (.wasm)';
  return 'Plain Text / Unknown Binary';
}

function buildHexDump(bytes: Uint8Array, limit = 1024): string {
  const slice = bytes.slice(0, limit);
  const lines: string[] = [];
  for (let offset = 0; offset < slice.length; offset += 16) {
    const chunk = slice.slice(offset, offset + 16);
    const hexPart = Array.from(chunk)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join(' ')
      .padEnd(47, ' ');
    const asciiPart = Array.from(chunk)
      .map((b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : '.'))
      .join('');
    lines.push(`${offset.toString(16).padStart(8, '0')}  ${hexPart}  |${asciiPart}|`);
  }
  return lines.join('\n');
}

export function HashAndFileInspector({
  tool,
  mode,
}: {
  tool: ToolItem;
  mode: HashInspectMode;
}) {
  const { t } = useLanguage();
  const [text, setText] = useState('Hello, Tino Kit 2026!');
  const [hmacKey, setHmacKey] = useState('');
  const [expectedHash, setExpectedHash] = useState('');
  const [hashes, setHashes] = useState<Record<string, string>>({});
  const [fileInfo, setFileInfo] = useState<{
    name: string;
    size: number;
    mime: string;
    magic: string;
    hexDump: string;
  } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const computeDigests = async (bytes: Uint8Array, secret: string) => {
    const algos = ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'] as const;
    const out: Record<string, string> = {};
    for (const algo of algos) {
      const digest = await window.crypto.subtle.digest(algo, bytes as BufferSource);
      out[algo] = toHex(digest);
    }
    if (secret) {
      const key = await window.crypto.subtle.importKey(
        'raw',
        new TextEncoder().encode(secret),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
      );
      const sig = await window.crypto.subtle.sign('HMAC', key, bytes as BufferSource);
      out['HMAC-SHA256'] = toHex(sig);
    }
    setHashes(out);
  };

  useEffect(() => {
    if (mode !== 'text-hash') return;
    let cancelled = false;
    const bytes = new TextEncoder().encode(text);
    const run = async () => {
      const algos = ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'] as const;
      const out: Record<string, string> = {};
      for (const algo of algos) {
        const digest = await window.crypto.subtle.digest(algo, bytes as BufferSource);
        out[algo] = toHex(digest);
      }
      if (hmacKey) {
        const key = await window.crypto.subtle.importKey(
          'raw',
          new TextEncoder().encode(hmacKey),
          { name: 'HMAC', hash: 'SHA-256' },
          false,
          ['sign']
        );
        const sig = await window.crypto.subtle.sign('HMAC', key, bytes as BufferSource);
        out['HMAC-SHA256'] = toHex(sig);
      }
      if (!cancelled) setHashes(out);
    };
    run().catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [mode, text, hmacKey]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (!(reader.result instanceof ArrayBuffer)) return;
      const bytes = new Uint8Array(reader.result);
      setFileInfo({
        name: file.name,
        size: file.size,
        mime: file.type || 'application/octet-stream',
        magic: detectMagicType(bytes),
        hexDump: buildHexDump(bytes, 1024),
      });
      await computeDigests(bytes, hmacKey);
    };
    reader.readAsArrayBuffer(file);
    e.target.value = '';
  };

  const hashMatch =
    expectedHash.trim() !== '' &&
    Object.values(hashes).some(
      (h) => h.toLowerCase() === expectedHash.trim().toLowerCase()
    );

  const exportText =
    mode === 'hex-viewer'
      ? fileInfo?.hexDump ?? ''
      : Object.entries(hashes)
          .map(([k, v]) => `${k}: ${v}`)
          .join('\n');

  return (
    <ToolWorkspace
      tool={tool}
      inputTitle={
        mode === 'text-hash'
          ? t('ข้อความที่ต้องการสร้าง Hash', 'Text to Hash')
          : t('อัปโหลดไฟล์เพื่อตรวจสอบในเครื่อง', 'Upload Local File')
      }
      outputTitle={
        mode === 'hex-viewer'
          ? t('ตารางไบต์ Hex & ASCII (1 KB แรก)', 'Hex & ASCII Dump (First 1 KB)')
          : t('ค่า Hash และข้อมูลไฟล์', 'Hashes & File Inspection')
      }
      outputValue={exportText}
      downloadFilename={`${tool.slug}.txt`}
      leftPane={
        <div className="flex flex-1 flex-col gap-4 p-5">
          {mode === 'text-hash' ? (
            <>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                className="jk-input min-h-[240px] flex-1 rounded-xl p-3 font-mono text-xs"
              />
              <label className="block space-y-1 text-xs">
                <span className="text-[var(--ink-2)]">{t('HMAC Secret Key (ไม่บังคับ)', 'Optional HMAC Secret Key')}</span>
                <input type="text" value={hmacKey} onChange={(e) => setHmacKey(e.target.value)} placeholder="my-secret" className="jk-input w-full rounded-xl px-3 py-2 font-mono text-xs" />
              </label>
            </>
          ) : (
            <>
              <input ref={fileRef} type="file" onChange={handleFileUpload} className="hidden" />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="jk-card flex w-full cursor-pointer flex-col items-center justify-center border-dashed p-10 text-center hover:border-[var(--cat)]"
              >
                <Upload className="mb-2 h-8 w-8 text-[var(--cat)]" />
                <span className="text-sm font-bold text-[var(--ink)]">
                  {fileInfo ? fileInfo.name : t('คลิกเพื่อเลือกไฟล์ใดก็ได้', 'Click to Inspect Any File')}
                </span>
                <span className="mt-1 text-xs text-[var(--ink-3)]">
                  {t('คำนวณบนเบราว์เซอร์ 100% ไม่อัปโหลดไฟล์', '100% local — file never leaves your device')}
                </span>
              </button>

              {mode === 'file-hash' && (
                <label className="block space-y-1 text-xs">
                  <span className="text-[var(--ink-2)]">{t('ตรวจสอบเทียบ Checksum (วางค่าที่คาดหวัง)', 'Verify Expected Checksum')}</span>
                  <input type="text" value={expectedHash} onChange={(e) => setExpectedHash(e.target.value)} placeholder="Paste expected SHA-256..." className="jk-input w-full rounded-xl px-3 py-2 font-mono text-xs" />
                  {expectedHash.trim() && Object.keys(hashes).length > 0 && (
                    <div className={`mt-1.5 flex items-center gap-1.5 font-semibold ${hashMatch ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`}>
                      {hashMatch ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                      {hashMatch ? t('Checksum ตรงกัน 100%!', 'Checksum Matches!') : t('Checksum ไม่ตรงกัน', 'Checksum Mismatch')}
                    </div>
                  )}
                </label>
              )}
            </>
          )}
        </div>
      }
      rightPane={
        mode === 'hex-viewer' ? (
          <pre className="h-full max-h-[540px] flex-1 overflow-auto bg-[var(--paper-2)]/60 p-4 font-mono text-[11px] leading-relaxed text-[var(--ink)]">
            <code>{fileInfo?.hexDump || t('อัปโหลดไฟล์ด้านซ้ายเพื่อดูไบต์ดิบแบบ Hex/ASCII', 'Upload a file on the left to inspect hex bytes')}</code>
          </pre>
        ) : (
          <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
            {fileInfo && (
              <div className="hub-hero rounded-xl p-3.5 text-xs">
                <div className="font-bold text-[var(--ink)]">{fileInfo.name}</div>
                <div className="mt-1 font-mono text-[11px] text-[var(--ink-2)]">
                  {fileInfo.size.toLocaleString()} bytes · {fileInfo.mime} · Magic: {fileInfo.magic}
                </div>
              </div>
            )}
            {Object.entries(hashes).map(([algo, digest]) => (
              <div key={algo} className="rounded-xl border border-[var(--edge)] bg-[var(--field)] p-3">
                <div className="font-mono text-[10px] font-bold text-[var(--cat)]">{algo}</div>
                <div className="mt-1 break-all font-mono text-xs text-[var(--ink)]">{digest}</div>
              </div>
            ))}
            {mode === 'file-inspector' && fileInfo && (
              <pre className="overflow-auto rounded-xl border border-[var(--edge)] bg-[var(--paper-2)] p-3 font-mono text-[10px] text-[var(--ink-2)]">
                <code>{fileInfo.hexDump.split('\n').slice(0, 12).join('\n')}</code>
              </pre>
            )}
          </div>
        )
      }
    />
  );
}
