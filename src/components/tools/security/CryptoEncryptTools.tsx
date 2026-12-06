'use client';

import { useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Download, Lock, Unlock, Upload } from 'lucide-react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { useLanguage } from '@/hooks/useLanguage';

export type CryptoMode =
  | 'encrypt-text'
  | 'decrypt-text'
  | 'encrypt-file'
  | 'decrypt-file';

async function deriveAesKey(password: string, salt: Uint8Array) {
  const enc = new TextEncoder();
  const baseKey = await window.crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations: 150000,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

async function encryptBytes(plain: Uint8Array, password: string): Promise<Uint8Array> {
  const salt = window.crypto.getRandomValues(new Uint8Array(16));
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveAesKey(password, salt);
  const cipher = await window.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    plain as BufferSource
  );
  const cipherBytes = new Uint8Array(cipher);
  const combined = new Uint8Array(salt.length + iv.length + cipherBytes.length);
  combined.set(salt, 0);
  combined.set(iv, 16);
  combined.set(cipherBytes, 28);
  return combined;
}

async function decryptBytes(payload: Uint8Array, password: string): Promise<Uint8Array> {
  if (payload.length < 29) throw new Error('Invalid encrypted payload');
  const salt = payload.slice(0, 16);
  const iv = payload.slice(16, 28);
  const cipher = payload.slice(28);
  const key = await deriveAesKey(password, salt);
  const plain = await window.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    key,
    cipher as BufferSource
  );
  return new Uint8Array(plain);
}

function toBase64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function fromBase64(b64: string): Uint8Array {
  const bin = atob(b64.trim());
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function CryptoEncryptTools({
  tool,
  mode,
}: {
  tool: ToolItem;
  mode: CryptoMode;
}) {
  const { t } = useLanguage();
  const isFile = mode === 'encrypt-file' || mode === 'decrypt-file';
  const isEncrypt = mode === 'encrypt-text' || mode === 'encrypt-file';

  const [password, setPassword] = useState('my-secret-passphrase');
  const [textInput, setTextInput] = useState(
    isEncrypt ? 'ข้อความลับที่เข้ารหัสด้วย AES-256-GCM บนเบราว์เซอร์ 100%' : ''
  );
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [fileName, setFileName] = useState('');
  const [resultBlobUrl, setResultBlobUrl] = useState('');
  const [resultFileName, setResultFileName] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const uploadedBytesRef = useRef<Uint8Array | null>(null);

  const handleRunText = async () => {
    setError('');
    setStatus('');
    if (!password) {
      setError(t('กรุณาป้อนรหัสผ่าน', 'Please enter a password'));
      return;
    }
    try {
      if (isEncrypt) {
        const bytes = await encryptBytes(new TextEncoder().encode(textInput), password);
        setOutput(toBase64(bytes));
        setStatus(t('เข้ารหัส AES-256-GCM สำเร็จ', 'Encrypted with AES-256-GCM'));
      } else {
        const plain = await decryptBytes(fromBase64(textInput), password);
        setOutput(new TextDecoder().decode(plain));
        setStatus(t('ถอดรหัสสำเร็จ', 'Decrypted successfully'));
      }
    } catch {
      setOutput('');
      setError(
        t(
          'ถอดรหัสไม่สำเร็จ — ตรวจสอบรหัสผ่านหรือข้อความ Base64 อีกครั้ง',
          'Decryption failed — check your password or encrypted Base64 payload.'
        )
      );
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(`${file.name} (${(file.size / 1024).toFixed(1)} KB)`);
    setError('');
    setStatus('');
    const reader = new FileReader();
    reader.onload = () => {
      if (reader.result instanceof ArrayBuffer) {
        uploadedBytesRef.current = new Uint8Array(reader.result);
      }
    };
    reader.readAsArrayBuffer(file);
    e.target.value = '';
  };

  const handleRunFile = async () => {
    setError('');
    setStatus('');
    if (!uploadedBytesRef.current) {
      setError(t('กรุณาเลือกไฟล์ก่อน', 'Please select a file first'));
      return;
    }
    if (!password) {
      setError(t('กรุณาป้อนรหัสผ่าน', 'Please enter a password'));
      return;
    }
    try {
      const processed = isEncrypt
        ? await encryptBytes(uploadedBytesRef.current, password)
        : await decryptBytes(uploadedBytesRef.current, password);
      const blob = new Blob([processed.buffer as ArrayBuffer], {
        type: 'application/octet-stream',
      });
      if (resultBlobUrl) URL.revokeObjectURL(resultBlobUrl);
      const url = URL.createObjectURL(blob);
      const base = fileName.split(' (')[0] || 'file';
      const outName = isEncrypt
        ? `${base}.enc`
        : base.endsWith('.enc')
          ? base.slice(0, -4)
          : `decrypted-${base}`;
      setResultBlobUrl(url);
      setResultFileName(outName);
      setOutput(`${outName} (${processed.length.toLocaleString()} bytes)`);
      setStatus(
        isEncrypt
          ? t('เข้ารหัสไฟล์ AES-256-GCM พร้อมดาวน์โหลดแล้ว', 'File encrypted with AES-256-GCM')
          : t('ถอดรหัสไฟล์พร้อมดาวน์โหลดแล้ว', 'File decrypted successfully')
      );
    } catch {
      setError(
        t(
          'ไม่สามารถถอดรหัสไฟล์ได้ — รหัสผ่านไม่ถูกต้องหรือไฟล์ไม่ใช่ .enc ที่เข้ารหัสจากระบบนี้',
          'Failed to decrypt file — wrong password or invalid .enc file.'
        )
      );
    }
  };

  return (
    <ToolWorkspace
      tool={tool}
      inputTitle={
        isFile
          ? t('อัปโหลดไฟล์และตั้งรหัสผ่าน (AES-256-GCM)', 'File & Password (AES-256-GCM)')
          : t('ข้อความและรหัสผ่าน (AES-256-GCM)', 'Message & Password (AES-256-GCM)')
      }
      outputTitle={t('ผลลัพธ์', 'Result')}
      outputValue={isFile ? '' : output}
      downloadFilename={isEncrypt ? 'encrypted.txt' : 'decrypted.txt'}
      banner={
        error ? (
          <div className="flex items-center gap-2 rounded-xl border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-4 py-2.5 text-xs text-[var(--danger)]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : status ? (
          <div className="flex items-center gap-2 rounded-xl border border-[var(--success)]/35 bg-[var(--success)]/10 px-4 py-2.5 text-xs font-semibold text-[var(--success)]">
            <CheckCircle2 className="h-4 w-4" />
            <span>{status}</span>
          </div>
        ) : null
      }
      leftPane={
        <div className="flex flex-1 flex-col gap-4 p-5">
          <label className="block space-y-1.5 text-xs">
            <span className="font-semibold text-[var(--ink-2)]">
              {t('รหัสผ่าน (PBKDF2 150,000 รอบ + AES-256-GCM)', 'Password (PBKDF2 + AES-256-GCM)')}
            </span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="jk-input w-full rounded-xl px-3.5 py-2.5 font-mono text-sm"
            />
          </label>

          {isFile ? (
            <div className="space-y-3">
              <input ref={fileRef} type="file" onChange={handleFileSelect} className="hidden" />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="jk-card flex w-full cursor-pointer flex-col items-center justify-center border-dashed p-8 text-center hover:border-[var(--cat)]"
              >
                <Upload className="mb-2 h-7 w-7 text-[var(--cat)]" />
                <span className="text-sm font-bold text-[var(--ink)]">
                  {fileName || t('เลือกไฟล์ที่ต้องการ', 'Choose a file')}
                </span>
              </button>
              <button
                type="button"
                onClick={handleRunFile}
                className="jk-btn-primary inline-flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm"
              >
                {isEncrypt ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
                {isEncrypt ? t('เข้ารหัสไฟล์ (.enc)', 'Encrypt File (.enc)') : t('ถอดรหัสไฟล์', 'Decrypt File')}
              </button>
            </div>
          ) : (
            <>
              <textarea
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder={
                  isEncrypt
                    ? t('พิมพ์ข้อความลับที่ต้องการเข้ารหัส...', 'Enter secret message to encrypt...')
                    : t('วางข้อความ Base64 ที่เข้ารหัสแล้ว...', 'Paste encrypted Base64 payload...')
                }
                className="jk-input min-h-[240px] flex-1 rounded-xl p-3 font-mono text-xs"
              />
              <button
                type="button"
                onClick={handleRunText}
                className="jk-btn-primary inline-flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm"
              >
                {isEncrypt ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
                {isEncrypt ? t('เข้ารหัสข้อความ', 'Encrypt Message') : t('ถอดรหัสข้อความ', 'Decrypt Message')}
              </button>
            </>
          )}
        </div>
      }
      rightPane={
        isFile ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
            {resultBlobUrl ? (
              <a
                href={resultBlobUrl}
                download={resultFileName}
                className="jk-btn-primary inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm"
              >
                <Download className="h-4 w-4" />
                {t(`ดาวน์โหลด ${resultFileName}`, `Download ${resultFileName}`)}
              </a>
            ) : (
              <div className="text-xs text-[var(--ink-4)]">
                {t('เลือกไฟล์และป้อนรหัสผ่านด้านซ้ายเพื่อประมวลผล', 'Select a file and password on the left')}
              </div>
            )}
          </div>
        ) : (
          <pre className="h-full max-h-[540px] flex-1 overflow-auto break-all whitespace-pre-wrap bg-[var(--paper-2)]/60 p-4 font-mono text-xs leading-relaxed text-[var(--ink)]">
            <code>{output || t('กดปุ่มด้านซ้ายเพื่อประมวลผล', 'Click the button on the left to run')}</code>
          </pre>
        )
      }
    />
  );
}
