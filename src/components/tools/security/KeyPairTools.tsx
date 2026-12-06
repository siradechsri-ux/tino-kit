'use client';

import { useState } from 'react';
import { KeyRound } from 'lucide-react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { useLanguage } from '@/hooks/useLanguage';

function bufferToPem(buf: ArrayBuffer, label: string): string {
  const bytes = new Uint8Array(buf);
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  const b64 = btoa(bin).match(/.{1,64}/g)?.join('\n') ?? '';
  return `-----BEGIN ${label}-----\n${b64}\n-----END ${label}-----`;
}

export function KeyPairTools({
  tool,
  defaultAlgo = 'RSA-2048',
}: {
  tool: ToolItem;
  defaultAlgo?: 'RSA-2048' | 'RSA-4096' | 'ECDSA-P256';
}) {
  const { t } = useLanguage();
  const [algo, setAlgo] = useState<'RSA-2048' | 'RSA-4096' | 'ECDSA-P256'>(defaultAlgo);
  const [publicPem, setPublicPem] = useState('');
  const [privatePem, setPrivatePem] = useState('');
  const [jwkOut, setJwkOut] = useState('');
  const [busy, setBusy] = useState(false);

  const handleGenerate = async () => {
    setBusy(true);
    try {
      const keyParams: RsaHashedKeyGenParams | EcKeyGenParams =
        algo === 'ECDSA-P256'
          ? { name: 'ECDSA', namedCurve: 'P-256' }
          : {
              name: 'RSASSA-PKCS1-v1_5',
              modulusLength: algo === 'RSA-4096' ? 4096 : 2048,
              publicExponent: new Uint8Array([1, 0, 1]),
              hash: 'SHA-256',
            };
      const pair = await window.crypto.subtle.generateKey(keyParams, true, [
        'sign',
        'verify',
      ]);
      const spki = await window.crypto.subtle.exportKey('spki', pair.publicKey);
      const pkcs8 = await window.crypto.subtle.exportKey('pkcs8', pair.privateKey);
      const pubJwk = await window.crypto.subtle.exportKey('jwk', pair.publicKey);
      setPublicPem(bufferToPem(spki, 'PUBLIC KEY'));
      setPrivatePem(bufferToPem(pkcs8, 'PRIVATE KEY'));
      setJwkOut(JSON.stringify(pubJwk, null, 2));
    } finally {
      setBusy(false);
    }
  };

  const fullExport = publicPem
    ? `${publicPem}\n\n${privatePem}\n\n# Public JWK\n${jwkOut}`
    : '';

  return (
    <ToolWorkspace
      tool={tool}
      inputTitle={t('ตั้งค่าการสร้างคู่คีย์ (Web Crypto API)', 'Key Pair Generation')}
      outputTitle={t('Public Key & Private Key (PEM / JWK)', 'Generated Key Pair (PEM / JWK)')}
      outputValue={fullExport}
      downloadFilename={`${tool.slug}-${algo.toLowerCase()}.pem`}
      leftPane={
        <div className="flex-1 space-y-5 p-5">
          <div className="space-y-2">
            <span className="text-xs font-semibold text-[var(--ink-2)]">
              {t('เลือกอัลกอริทึม', 'Algorithm')}
            </span>
            <div className="flex flex-wrap gap-2">
              {(['RSA-2048', 'RSA-4096', 'ECDSA-P256'] as const).map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => setAlgo(a)}
                  className={`rounded-lg px-3.5 py-2 font-mono text-xs font-bold ${
                    algo === a ? 'jk-btn-primary' : 'jk-btn-secondary'
                  }`}
                >
                  {a}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={handleGenerate}
            className="jk-btn-primary inline-flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm disabled:opacity-50"
          >
            <KeyRound className="h-4 w-4" />
            {busy
              ? t('กำลังสร้างคู่คีย์ในเบราว์เซอร์...', 'Generating key pair locally...')
              : t(`สร้างคู่คีย์ ${algo} ทันที`, `Generate ${algo} Key Pair`)}
          </button>

          <p className="rounded-xl border border-[var(--edge)] bg-[var(--surface-2)]/60 p-3.5 text-xs text-[var(--ink-3)]">
            {t(
              'Private Key ถูกสร้างด้วย Web Crypto API บนเครื่องของคุณโดยตรง ไม่มีการส่งผ่านเครือข่าย',
              'Keys are generated entirely inside your browser via Web Crypto API and never leave your machine.'
            )}
          </p>
        </div>
      }
      rightPane={
        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {!publicPem ? (
            <div className="flex h-full items-center justify-center text-xs text-[var(--ink-4)]">
              {t('กดปุ่มสร้างคู่คีย์ด้านซ้ายเพื่อสร้าง PEM และ JWK', 'Click Generate on the left to create PEM & JWK keys')}
            </div>
          ) : (
            <>
              <div className="rounded-xl border border-[var(--edge)] bg-[var(--field)] p-3">
                <div className="mb-1 font-mono text-[10px] font-bold text-[var(--cat)]">PUBLIC KEY (SPKI PEM)</div>
                <pre className="max-h-36 overflow-auto font-mono text-[11px] text-[var(--ink)]">{publicPem}</pre>
              </div>
              <div className="rounded-xl border border-[var(--edge)] bg-[var(--field)] p-3">
                <div className="mb-1 font-mono text-[10px] font-bold text-[var(--warning)]">PRIVATE KEY (PKCS#8 PEM)</div>
                <pre className="max-h-36 overflow-auto font-mono text-[11px] text-[var(--ink)]">{privatePem}</pre>
              </div>
              <div className="rounded-xl border border-[var(--edge)] bg-[var(--field)] p-3">
                <div className="mb-1 font-mono text-[10px] font-bold text-[var(--ink-3)]">PUBLIC JWK</div>
                <pre className="max-h-36 overflow-auto font-mono text-[11px] text-[var(--ink-2)]">{jwkOut}</pre>
              </div>
            </>
          )}
        </div>
      }
    />
  );
}
