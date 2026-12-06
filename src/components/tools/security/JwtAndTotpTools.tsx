'use client';

import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { CheckCircle2, ShieldAlert } from 'lucide-react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { useLanguage } from '@/hooks/useLanguage';

export type JwtTotpMode = 'jwt-decode' | 'jwt-sign' | 'totp';

function b64UrlEncode(bytes: Uint8Array): string {
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64UrlDecodeToStr(str: string): string {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(str.length / 4) * 4, '=');
  return atob(padded);
}

function base32ToBytes(input: string): Uint8Array {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const clean = input.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = '';
  for (const ch of clean) {
    bits += alphabet.indexOf(ch).toString(2).padStart(5, '0');
  }
  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.slice(i, i + 8), 2));
  }
  return new Uint8Array(bytes);
}

async function generateTotpCode(secret: string, timestampSec: number): Promise<string> {
  const keyBytes = base32ToBytes(secret);
  if (keyBytes.length === 0) return '------';
  const counter = Math.floor(timestampSec / 30);
  const msg = new Uint8Array(8);
  let c = BigInt(counter);
  for (let i = 7; i >= 0; i--) {
    msg[i] = Number(c & BigInt(0xff));
    c >>= BigInt(8);
  }
  const key = await window.crypto.subtle.importKey(
    'raw',
    keyBytes as BufferSource,
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign']
  );
  const sig = new Uint8Array(await window.crypto.subtle.sign('HMAC', key, msg));
  const offset = sig[sig.length - 1] & 0x0f;
  const binary =
    ((sig[offset] & 0x7f) << 24) |
    ((sig[offset + 1] & 0xff) << 16) |
    ((sig[offset + 2] & 0xff) << 8) |
    (sig[offset + 3] & 0xff);
  return String(binary % 1_000_000).padStart(6, '0');
}

const SAMPLE_JWT =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c2VyXzEwMSIsIm5hbWUiOiJOYXJpbiBDaGFpeWF3YXQiLCJyb2xlIjoiYWRtaW4iLCJpYXQiOjE3MzU2ODk2MDAsImV4cCI6MTg5MzQ1NjAwMH0.8P6xN9dP-5L4r1J7x0lC6mK4E_iB3T1_rG9J_eY_7aQ';

export function JwtAndTotpTools({
  tool,
  mode,
}: {
  tool: ToolItem;
  mode: JwtTotpMode;
}) {
  const { t } = useLanguage();
  const [jwtToken, setJwtToken] = useState(SAMPLE_JWT);
  const [secret, setSecret] = useState('my-256-bit-secret');
  const [sigValid, setSigValid] = useState<boolean | null>(null);

  // Signer state
  const [alg, setAlg] = useState<'HS256' | 'HS384' | 'HS512'>('HS256');
  const [payloadText, setPayloadText] = useState(
    '{\n  "sub": "user_101",\n  "name": "Narin Chaiyawat",\n  "role": "admin",\n  "exp": 1893456000\n}'
  );
  const [signedJwt, setSignedJwt] = useState('');

  // TOTP state
  const [totpSecret, setTotpSecret] = useState('JBSWY3DPEHPK3PXP');
  const [totpAccount, setTotpAccount] = useState('user@tinokit.local');
  const [totpCode, setTotpCode] = useState('------');
  const [totpRemain, setTotpRemain] = useState(30);
  const [totpQr, setTotpQr] = useState('');

  const decodedJwt = useMemo(() => {
    if (mode !== 'jwt-decode') return null;
    const parts = jwtToken.trim().split('.');
    if (parts.length < 2) return { error: 'Invalid JWT format (expected header.payload.signature)' };
    try {
      const header = JSON.parse(b64UrlDecodeToStr(parts[0]));
      const payload = JSON.parse(b64UrlDecodeToStr(parts[1]));
      return { header, payload, signature: parts[2] ?? '', error: '' };
    } catch {
      return { error: 'Unable to decode Base64URL JSON segments' };
    }
  }, [mode, jwtToken]);

  useEffect(() => {
    if (mode !== 'jwt-decode') return;
    const parts = jwtToken.trim().split('.');
    if (parts.length !== 3 || !secret) {
      const timer = setTimeout(() => setSigValid(null), 0);
      return () => clearTimeout(timer);
    }
    let cancelled = false;
    const verify = async () => {
      const key = await window.crypto.subtle.importKey(
        'raw',
        new TextEncoder().encode(secret),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
      );
      const sig = await window.crypto.subtle.sign(
        'HMAC',
        key,
        new TextEncoder().encode(`${parts[0]}.${parts[1]}`)
      );
      const expected = b64UrlEncode(new Uint8Array(sig));
      if (!cancelled) setSigValid(expected === parts[2]);
    };
    verify().catch(() => {
      if (!cancelled) setSigValid(false);
    });
    return () => {
      cancelled = true;
    };
  }, [mode, jwtToken, secret]);

  useEffect(() => {
    if (mode !== 'jwt-sign') return;
    let cancelled = false;
    const sign = async () => {
      const parsed: unknown = JSON.parse(payloadText);
      const headerB64 = b64UrlEncode(
        new TextEncoder().encode(JSON.stringify({ alg, typ: 'JWT' }))
      );
      const payloadB64 = b64UrlEncode(
        new TextEncoder().encode(JSON.stringify(parsed))
      );
      const hashName = alg === 'HS512' ? 'SHA-512' : alg === 'HS384' ? 'SHA-384' : 'SHA-256';
      const key = await window.crypto.subtle.importKey(
        'raw',
        new TextEncoder().encode(secret || 'secret'),
        { name: 'HMAC', hash: hashName },
        false,
        ['sign']
      );
      const sig = await window.crypto.subtle.sign(
        'HMAC',
        key,
        new TextEncoder().encode(`${headerB64}.${payloadB64}`)
      );
      if (!cancelled) {
        setSignedJwt(`${headerB64}.${payloadB64}.${b64UrlEncode(new Uint8Array(sig))}`);
      }
    };
    sign().catch(() => {
      if (!cancelled) setSignedJwt('');
    });
    return () => {
      cancelled = true;
    };
  }, [mode, alg, payloadText, secret]);

  useEffect(() => {
    if (mode !== 'totp') return;
    let cancelled = false;
    const cleanSecret = totpSecret.includes('secret=')
      ? new URL(totpSecret).searchParams.get('secret') || ''
      : totpSecret;

    const update = async () => {
      const nowSec = Math.floor(Date.now() / 1000);
      const code = await generateTotpCode(cleanSecret, nowSec);
      if (!cancelled) {
        setTotpCode(code);
        setTotpRemain(30 - (nowSec % 30));
      }
    };
    update().catch(() => {});
    const id = setInterval(() => update().catch(() => {}), 1000);

    const uri = `otpauth://totp/TinoKit:${encodeURIComponent(totpAccount)}?secret=${cleanSecret.replace(/\s+/g, '')}&issuer=TinoKit`;
    QRCode.toDataURL(uri, { width: 180, margin: 1 })
      .then((url) => {
        if (!cancelled) setTotpQr(url);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [mode, totpSecret, totpAccount]);

  const exportValue =
    mode === 'jwt-sign'
      ? signedJwt
      : mode === 'totp'
        ? totpCode
        : decodedJwt && !decodedJwt.error
          ? JSON.stringify({ header: decodedJwt.header, payload: decodedJwt.payload }, null, 2)
          : '';

  return (
    <ToolWorkspace
      tool={tool}
      inputTitle={
        mode === 'totp'
          ? t('ตั้งค่า TOTP Secret (Base32)', 'TOTP Secret (Base32)')
          : mode === 'jwt-sign'
            ? t('กำหนด Payload และ Secret', 'JWT Claims & Secret')
            : t('วาง JWT Token ที่นี่', 'JWT Token Input')
      }
      outputTitle={
        mode === 'totp'
          ? t('รหัส 2FA แบบเรียลไทม์', 'Live 2FA Code')
          : mode === 'jwt-sign'
            ? t('JWT ที่ลงนามแล้ว', 'Signed JWT Token')
            : t('Header & Payload Claims', 'Decoded Header & Claims')
      }
      outputValue={exportValue}
      downloadFilename={`${tool.slug}.txt`}
      leftPane={
        <div className="flex flex-1 flex-col gap-4 p-5">
          {mode === 'jwt-decode' && (
            <>
              <textarea
                value={jwtToken}
                onChange={(e) => setJwtToken(e.target.value)}
                className="jk-input min-h-[200px] flex-1 rounded-xl p-3 font-mono text-xs"
              />
              <label className="block space-y-1 text-xs">
                <span className="text-[var(--ink-2)]">{t('HMAC Secret สำหรับตรวจลายเซ็น (HS256)', 'HMAC Secret (HS256 Verify)')}</span>
                <input type="text" value={secret} onChange={(e) => setSecret(e.target.value)} className="jk-input w-full rounded-xl px-3 py-2 font-mono text-xs" />
              </label>
            </>
          )}

          {mode === 'jwt-sign' && (
            <>
              <div className="flex gap-1.5">
                {(['HS256', 'HS384', 'HS512'] as const).map((a) => (
                  <button key={a} type="button" onClick={() => setAlg(a)} className={`rounded-lg px-3 py-1 font-mono text-xs font-bold ${alg === a ? 'jk-btn-primary' : 'jk-btn-secondary'}`}>
                    {a}
                  </button>
                ))}
              </div>
              <textarea value={payloadText} onChange={(e) => setPayloadText(e.target.value)} className="jk-input min-h-[200px] flex-1 rounded-xl p-3 font-mono text-xs" />
              <label className="block space-y-1 text-xs">
                <span className="text-[var(--ink-2)]">{t('คีย์ลับสำหรับเซ็น (Secret)', 'Signing Secret')}</span>
                <input type="text" value={secret} onChange={(e) => setSecret(e.target.value)} className="jk-input w-full rounded-xl px-3 py-2 font-mono text-xs" />
              </label>
            </>
          )}

          {mode === 'totp' && (
            <>
              <label className="block space-y-1 text-xs">
                <span className="text-[var(--ink-2)]">{t('รหัสลับ Base32 หรือ otpauth:// URI', 'Base32 Secret or otpauth:// URI')}</span>
                <input type="text" value={totpSecret} onChange={(e) => setTotpSecret(e.target.value)} className="jk-input w-full rounded-xl px-3 py-2.5 font-mono text-sm" />
              </label>
              <label className="block space-y-1 text-xs">
                <span className="text-[var(--ink-2)]">{t('ชื่อบัญชี (สำหรับ QR Setup)', 'Account Label (for QR Setup)')}</span>
                <input type="text" value={totpAccount} onChange={(e) => setTotpAccount(e.target.value)} className="jk-input w-full rounded-xl px-3 py-2.5 text-sm" />
              </label>
            </>
          )}
        </div>
      }
      rightPane={
        mode === 'totp' ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
            <div className="hub-hero w-full max-w-xs rounded-2xl p-6">
              <div className="font-mono text-4xl font-extrabold tracking-[0.2em] text-[var(--ink)]">
                {totpCode.slice(0, 3)} {totpCode.slice(3)}
              </div>
              <div className="mt-2 text-xs text-[var(--ink-2)]">
                {t(`รีเฟรชในอีก ${totpRemain} วินาที`, `Refreshes in ${totpRemain}s`)}
              </div>
            </div>
            {totpQr && (
              <div className="rounded-xl bg-white p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={totpQr} alt="TOTP Setup QR" className="h-40 w-40" />
              </div>
            )}
          </div>
        ) : mode === 'jwt-sign' ? (
          <pre className="h-full flex-1 overflow-auto break-all whitespace-pre-wrap bg-[var(--paper-2)]/60 p-4 font-mono text-xs text-[var(--cat)]">
            <code>{signedJwt || t('JSON Payload ไม่ถูกต้อง', 'Invalid JSON payload')}</code>
          </pre>
        ) : (
          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {sigValid !== null && (
              <div className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold ${sigValid ? 'border-[var(--success)]/40 bg-[var(--success)]/10 text-[var(--success)]' : 'border-[var(--warning)]/40 bg-[var(--warning)]/10 text-[var(--warning)]'}`}>
                {sigValid ? <CheckCircle2 className="h-4 w-4" /> : <ShieldAlert className="h-4 w-4" />}
                {sigValid ? t('ลายเซ็น HS256 ถูกต้อง!', 'HS256 Signature Verified!') : t('ลายเซ็นไม่ตรงกับ Secret นี้', 'Signature does not match this secret')}
              </div>
            )}
            {decodedJwt?.error ? (
              <div className="text-xs text-[var(--danger)]">{decodedJwt.error}</div>
            ) : decodedJwt ? (
              <>
                <div className="rounded-xl border border-[var(--edge)] bg-[var(--field)] p-3">
                  <div className="mb-1 font-mono text-[10px] font-bold text-[var(--cat)]">HEADER</div>
                  <pre className="font-mono text-xs text-[var(--ink)]">{JSON.stringify(decodedJwt.header, null, 2)}</pre>
                </div>
                <div className="rounded-xl border border-[var(--edge)] bg-[var(--field)] p-3">
                  <div className="mb-1 font-mono text-[10px] font-bold text-[var(--cat)]">PAYLOAD</div>
                  <pre className="font-mono text-xs text-[var(--ink)]">{JSON.stringify(decodedJwt.payload, null, 2)}</pre>
                </div>
              </>
            ) : null}
          </div>
        )
      }
    />
  );
}
