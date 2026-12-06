'use client';

import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  HardDrive,
  Lock,
  ShieldCheck,
  Trash2,
  WifiOff,
  XCircle,
} from 'lucide-react';
import { useLanguage } from '@/hooks/useLanguage';
import { useToolPreferences } from '@/hooks/useLocalStorage';
import { formatBytes } from '@/lib/universalDrop';

const emptySubscribe = () => () => {};

function useIsClient(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

export function PrivacyPageClient() {
  const { t } = useLanguage();
  const { clearAllLocalData, favorites, recentTools, recentFiles } =
    useToolPreferences();
  const isClient = useIsClient();
  const [quota, setQuota] = useState<{ usage: number; quota: number } | null>(null);
  const [erased, setErased] = useState(false);

  useEffect(() => {
    let mounted = true;
    if (navigator.storage?.estimate) {
      navigator.storage
        .estimate()
        .then((est) => {
          if (mounted && est.quota) {
            setQuota({ usage: est.usage ?? 0, quota: est.quota });
          }
        })
        .catch(() => {});
    }
    return () => {
      mounted = false;
    };
  }, [erased]);

  const capabilities = useMemo(() => {
    if (!isClient) return [];
    const canvas = document.createElement('canvas');
    const webpOk = canvas.toDataURL('image/webp').startsWith('data:image/webp');
    return [
      {
        name: 'Web Crypto API (AES-256 / SHA / RSA)',
        supported: Boolean(window.crypto?.subtle),
      },
      {
        name: 'Web Workers',
        supported: typeof Worker !== 'undefined',
      },
      {
        name: 'OffscreenCanvas',
        supported: typeof OffscreenCanvas !== 'undefined',
      },
      {
        name: 'WebP Encoding (Canvas)',
        supported: webpOk,
      },
      {
        name: 'Web Audio API',
        supported:
          typeof AudioContext !== 'undefined' ||
          typeof (window as unknown as { webkitAudioContext?: unknown }).webkitAudioContext !== 'undefined',
      },
      {
        name: 'Clipboard API',
        supported: Boolean(navigator.clipboard),
      },
      {
        name: 'File System Access API',
        supported: 'showOpenFilePicker' in window,
      },
      {
        name: 'Local Storage & IndexedDB',
        supported: typeof window.localStorage !== 'undefined' && typeof indexedDB !== 'undefined',
      },
    ];
  }, [isClient]);

  return (
    <div className="mx-auto max-w-4xl space-y-7 px-4 py-7 sm:px-6 lg:px-8">
      <div className="space-y-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--mint)]/35 bg-[var(--mint)]/15 px-3 py-1 text-xs font-bold text-[var(--mint)]">
          <ShieldCheck className="h-3.5 w-3.5" />
          {t('ศูนย์ความเป็นส่วนตัว (Privacy Center)', 'Privacy Center')}
        </span>
        <h1 className="text-3xl font-extrabold tracking-tight text-[var(--ink)] sm:text-4xl">
          {t('ไฟล์และข้อมูลของคุณอยู่แค่ในเครื่องนี้', 'Your files stay here.')}
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-[var(--ink-2)]">
          {t(
            'Tino Kit ถูกออกแบบให้ประมวลผลทุกอย่างภายในเบราว์เซอร์ของคุณ 100% ด้วย JavaScript, Canvas, Web Audio และ Web Crypto API — ไม่มีการอัปโหลดไฟล์หรือข้อความส่วนตัวไปยังเซิร์ฟเวอร์ใดๆ',
            'Tino Kit processes every file and string 100% locally inside your browser using JavaScript, Canvas, Web Audio, and Web Crypto APIs — zero server uploads.'
          )}
        </p>
      </div>

      {/* 4 Architecture Pillars */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {[
          {
            icon: ShieldCheck,
            titleTh: 'ไม่อัปโหลดไฟล์แม้แต่ไบต์เดียว',
            titleEn: 'Zero file uploads',
            descTh: 'คุณสามารถเปิด DevTools → Network Tab เพื่อตรวจสอบได้ตลอดเวลาว่าไม่มีการส่งข้อมูลไฟล์ออกนอกเครื่อง',
            descEn: 'Open DevTools → Network tab anytime to verify zero file payloads leave your device.',
          },
          {
            icon: Lock,
            titleTh: 'เข้ารหัสจริงด้วย Web Crypto API',
            titleEn: 'Native Web Crypto encryption',
            descTh: 'การเข้ารหัส AES-256-GCM, PBKDF2, SHA-256/512, HMAC, TOTP และ RSA/ECDSA รันด้วยเอนจินความปลอดภัยของเบราว์เซอร์โดยตรง',
            descEn: 'AES-256-GCM, PBKDF2, SHA-256/512, HMAC, TOTP, and RSA/ECDSA run natively in browser crypto.',
          },
          {
            icon: HardDrive,
            titleTh: 'ไม่มีบัญชีผู้ใช้ ไม่มีคุกกี้ติดตาม',
            titleEn: 'No accounts, no tracking cookies',
            descTh: 'เก็บเฉพาะค่าธีม ภาษา รายการโปรด และประวัติใช้งานล่าสุดใน localStorage ของเครื่องคุณเอง ลบออกได้ทุกเมื่อ',
            descEn: 'Only theme, language, favorites, and recent items live in your local browser storage.',
          },
          {
            icon: WifiOff,
            titleTh: 'พร้อมติดตั้งเป็น PWA และใช้งานออฟไลน์',
            titleEn: 'PWA installable & offline-friendly',
            descTh: 'เมื่อโหลดหน้าเครื่องมือแล้ว คุณสามารถตัดอินเทอร์เน็ตและใช้งานประมวลผลข้อมูลต่อได้ตามปกติ',
            descEn: 'Once loaded, tools continue running directly in your browser even without an active connection.',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.titleEn} className="jk-card p-5">
              <Icon className="mb-2.5 h-5 w-5 text-[var(--mint)]" />
              <h2 className="text-sm font-bold text-[var(--ink)]">
                {t(card.titleTh, card.titleEn)}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ink-3)]">
                {t(card.descTh, card.descEn)}
              </p>
            </div>
          );
        })}
      </div>

      {/* Live Browser Capabilities */}
      <section className="jk-card space-y-4 p-5">
        <div className="flex items-center gap-2">
          <Cpu className="h-4 w-4 text-[var(--cat)]" />
          <h2 className="text-sm font-bold text-[var(--ink)]">
            {t('ตรวจสอบความสามารถเบราว์เซอร์ของคุณ (Live Capabilities)', 'Live Browser Capabilities')}
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {capabilities.map((cap) => (
            <div
              key={cap.name}
              className="flex items-center justify-between rounded-xl border border-[var(--edge)] bg-[var(--field)] px-3 py-2 text-xs"
            >
              <span className="font-medium text-[var(--ink)]">{cap.name}</span>
              {cap.supported ? (
                <span className="inline-flex items-center gap-1 rounded-md bg-[var(--mint)]/15 px-2 py-0.5 text-[11px] font-bold text-[var(--mint)]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {t('รองรับ', 'Supported')}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-md bg-rose-500/15 px-2 py-0.5 text-[11px] font-bold text-rose-400">
                  <XCircle className="h-3.5 w-3.5" />
                  {t('ไม่รองรับ', 'Not supported')}
                </span>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Storage Quota + Erase */}
      <section className="jk-card flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-sm font-bold text-[var(--ink)]">
            {t('ข้อมูลที่เก็บไว้ในเครื่องนี้', 'Local Storage on This Device')}
          </h2>
          <p className="mt-1 text-xs text-[var(--ink-3)]">
            {t(
              `รายการโปรด ${favorites.length} · ล่าสุด ${recentTools.length} · ไฟล์ล่าสุด ${recentFiles.length}`,
              `${favorites.length} favorites · ${recentTools.length} recent tools · ${recentFiles.length} recent files`
            )}
            {quota
              ? ` · ${formatBytes(quota.usage)} / ${formatBytes(quota.quota)}`
              : ''}
          </p>
          {erased && (
            <p className="mt-1 text-xs font-semibold text-[var(--mint)]">
              {t('ล้างข้อมูลในเครื่องเรียบร้อยแล้ว', 'All local browser data cleared.')}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/security"
            className="jk-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
          >
            {t('เครื่องมือความปลอดภัย (36)', 'Security Tools (36)')}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => {
              clearAllLocalData();
              setErased(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2 text-xs font-bold text-rose-400 hover:bg-rose-500/25"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {t('ล้างข้อมูลทั้งหมด', 'Erase local data')}
          </button>
        </div>
      </section>
    </div>
  );
}
