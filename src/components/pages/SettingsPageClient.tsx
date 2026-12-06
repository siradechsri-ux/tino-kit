'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Check,
  Globe,
  HardDrive,
  Laptop,
  Moon,
  PanelLeft,
  ShieldCheck,
  Sun,
  Trash2,
} from 'lucide-react';
import { useTheme, type ThemePreference } from '@/hooks/useTheme';
import { useLanguage } from '@/hooks/useLanguage';
import { useToolPreferences } from '@/hooks/useLocalStorage';
import { formatBytes } from '@/lib/universalDrop';

function measureLocalStorageBytes(): number {
  if (typeof window === 'undefined') return 0;
  try {
    let total = 0;
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i) ?? '';
      const v = window.localStorage.getItem(k) ?? '';
      total += (k.length + v.length) * 2;
    }
    return total;
  } catch {
    return 0;
  }
}

export function SettingsPageClient() {
  const { preference, setTheme } = useTheme();
  const { lang, setLang, t } = useLanguage();
  const {
    favorites,
    recentTools,
    recentFiles,
    trackRecentFiles,
    setTrackRecentFiles,
    sidebarCollapsed,
    setSidebarCollapsed,
    clearRecent,
    clearRecentFiles,
    clearAllLocalData,
  } = useToolPreferences();

  const [quotaInfo, setQuotaInfo] = useState<{ usage: number; quota: number } | null>(null);
  const [storageBytes, setStorageBytes] = useState(0);
  const [clearedMsg, setClearedMsg] = useState('');

  useEffect(() => {
    let active = true;
    const updateStorage = async () => {
      const lsBytes = measureLocalStorageBytes();
      if (active) setStorageBytes(lsBytes);
      if (navigator.storage?.estimate) {
        try {
          const est = await navigator.storage.estimate();
          if (active && est.quota) {
            setQuotaInfo({ usage: est.usage ?? lsBytes, quota: est.quota });
          }
        } catch {
          // ignore
        }
      }
    };
    void updateStorage();
    return () => {
      active = false;
    };
  }, [favorites.length, recentTools.length, recentFiles.length, preference, lang]);

  const showToast = (msg: string) => {
    setClearedMsg(msg);
    setTimeout(() => setClearedMsg(''), 2500);
  };

  const themeOptions: Array<{
    id: ThemePreference;
    labelTh: string;
    labelEn: string;
    icon: typeof Moon;
  }> = [
    { id: 'dark', labelTh: 'โหมดมืด (Dark)', labelEn: 'Dark', icon: Moon },
    { id: 'light', labelTh: 'โหมดสว่าง (Light)', labelEn: 'Light', icon: Sun },
    { id: 'system', labelTh: 'ตามระบบ (System)', labelEn: 'System', icon: Laptop },
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-7 sm:px-6 lg:px-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-3)]">
          {t('การตั้งค่า', 'Preferences')}
        </p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[var(--ink)]">
          {t('ตั้งค่าระบบ (Settings)', 'Settings')}
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-2)]">
          {t(
            'การตั้งค่าทั้งหมดถูกบันทึกไว้เฉพาะในเบราว์เซอร์เครื่องนี้เท่านั้น ไม่มีบัญชีผู้ใช้และไม่ส่งออกเซิร์ฟเวอร์',
            'Everything here is stored in this browser only — no account, no cloud sync.'
          )}
        </p>
      </div>

      {clearedMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-[var(--mint)]/40 bg-[var(--mint)]/15 px-4 py-2.5 text-xs font-semibold text-[var(--mint)]">
          <Check className="h-4 w-4" />
          <span>{clearedMsg}</span>
        </div>
      )}

      {/* Theme Selector (Dark / Light / System) */}
      <section className="jk-card space-y-3 p-5">
        <div>
          <h2 className="text-sm font-bold text-[var(--ink)]">
            {t('ธีมการแสดงผล (Theme)', 'Theme')}
          </h2>
          <p className="text-xs text-[var(--ink-3)]">
            {t(
              'เลือกโหมดมืด โหมดสว่าง หรือปรับตามธีมระบบปฏิบัติการอัตโนมัติ',
              'Choose Dark, Light, or automatically follow your OS preference.'
            )}
          </p>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {themeOptions.map((opt) => {
            const Icon = opt.icon;
            const active = preference === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTheme(opt.id)}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition-all ${
                  active
                    ? 'border-[var(--cat)] bg-[var(--cat)] text-[var(--on-cat)]'
                    : 'border-[var(--edge)] bg-[var(--field)] text-[var(--ink-2)] hover:border-[var(--edge-strong)] hover:text-[var(--ink)]'
                }`}
              >
                <Icon className="h-4 w-4" />
                {t(opt.labelTh, opt.labelEn)}
              </button>
            );
          })}
        </div>
      </section>

      {/* Language Selector */}
      <section className="jk-card flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <Globe className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cat)]" />
          <div>
            <h2 className="text-sm font-bold text-[var(--ink)]">
              {t('ภาษาอินเทอร์เฟซ (Language)', 'Interface Language')}
            </h2>
            <p className="text-xs text-[var(--ink-3)]">
              {t(
                'สลับภาษาไทยและภาษาอังกฤษได้ทันทีทุกหน้าและทุกเครื่องมือ',
                'Switch seamlessly between Thai and English across every hub and tool.'
              )}
            </p>
          </div>
        </div>
        <div className="inline-flex shrink-0 rounded-xl border border-[var(--edge)] bg-[var(--field)] p-1">
          <button
            type="button"
            onClick={() => setLang('th')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-bold ${
              lang === 'th' ? 'jk-btn-primary' : 'text-[var(--ink-3)] hover:text-[var(--ink)]'
            }`}
          >
            ภาษาไทย (TH)
          </button>
          <button
            type="button"
            onClick={() => setLang('en')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-bold ${
              lang === 'en' ? 'jk-btn-primary' : 'text-[var(--ink-3)] hover:text-[var(--ink)]'
            }`}
          >
            English (EN)
          </button>
        </div>
      </section>

      {/* Workspace & Sidebar Toggles */}
      <section className="jk-card divide-y divide-[var(--line-soft)]">
        <div className="flex items-center justify-between gap-4 p-5">
          <div className="flex items-start gap-3">
            <PanelLeft className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ink-3)]" />
            <div>
              <h2 className="text-sm font-bold text-[var(--ink)]">
                {t('แถบเมนูด้านข้าง (Sidebar)', 'Sidebar layout')}
              </h2>
              <p className="text-xs text-[var(--ink-3)]">
                {sidebarCollapsed
                  ? t('โหมดย่อเฉพาะไอคอน (Compact)', 'Compact icon rail mode')
                  : t('โหมดขยายเต็มพร้อมชื่อหมวดและจำนวน', 'Expanded full navigation')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="jk-btn-secondary rounded-xl px-3.5 py-1.5 text-xs font-semibold"
          >
            {sidebarCollapsed ? t('ขยายเต็ม', 'Expand') : t('ย่อเหลือไอคอน', 'Collapse')}
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 p-5">
          <div>
            <h2 className="text-sm font-bold text-[var(--ink)]">
              {t('บันทึกชื่อไฟล์ล่าสุดจาก Universal Drop', 'Track recent files')}
            </h2>
            <p className="text-xs text-[var(--ink-3)]">
              {t(
                `บันทึกเฉพาะชื่อและขนาดไฟล์ในเครื่อง (ปัจจุบัน ${recentFiles.length} รายการ)`,
                `Saves local file names and sizes only (currently ${recentFiles.length} item(s))`
              )}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTrackRecentFiles((v) => !v)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                trackRecentFiles
                  ? 'bg-[var(--mint)] text-[#111111]'
                  : 'border border-[var(--edge)] bg-[var(--field)] text-[var(--ink-3)]'
              }`}
            >
              {trackRecentFiles ? t('เปิดอยู่', 'On') : t('ปิดอยู่', 'Off')}
            </button>
            {recentFiles.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  clearRecentFiles();
                  showToast(t('ล้างรายการไฟล์ล่าสุดแล้ว', 'Cleared recent files'));
                }}
                className="jk-btn-secondary rounded-xl px-2.5 py-1.5 text-xs"
              >
                {t('ล้าง', 'Clear')}
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 p-5">
          <div>
            <h2 className="text-sm font-bold text-[var(--ink)]">
              {t('ประวัติเครื่องมือที่ใช้งานล่าสุด', 'Recently used tools')}
            </h2>
            <p className="text-xs text-[var(--ink-3)]">
              {t(
                `บันทึกไว้ ${recentTools.length} เครื่องมือ · รายการโปรด ${favorites.length} เครื่องมือ`,
                `${recentTools.length} recent tool(s) · ${favorites.length} pinned favorite(s)`
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              clearRecent();
              showToast(t('ล้างประวัติเครื่องมือเรียบร้อยแล้ว', 'Cleared tool history'));
            }}
            disabled={recentTools.length === 0}
            className="jk-btn-secondary rounded-xl px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
          >
            {t('ล้างประวัติเครื่องมือ', 'Clear tool history')}
          </button>
        </div>
      </section>

      {/* Local Data & Erase */}
      <section className="jk-card space-y-4 p-5">
        <div className="flex items-start gap-3">
          <HardDrive className="mt-0.5 h-4 w-4 shrink-0 text-[var(--mint)]" />
          <div className="flex-1">
            <h2 className="text-sm font-bold text-[var(--ink)]">
              {t('พื้นที่เก็บข้อมูลในเบราว์เซอร์ (Local Data)', 'Local Browser Data')}
            </h2>
            <p className="mt-1 font-mono text-xs text-[var(--ink-2)]">
              {quotaInfo
                ? t(
                    `ใช้งานไป ${formatBytes(Math.max(storageBytes, quotaInfo.usage))} จากพื้นที่ว่างราว ${formatBytes(quotaInfo.quota)}`,
                    `${formatBytes(Math.max(storageBytes, quotaInfo.usage))} used of ~${formatBytes(quotaInfo.quota)} available`
                  )
                : t(
                    `ข้อมูล localStorage ประมาณ ${formatBytes(storageBytes)}`,
                    `Approx. ${formatBytes(storageBytes)} stored in localStorage`
                  )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line-soft)] pt-3">
          <Link
            href="/privacy"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--mint)] hover:underline"
          >
            <ShieldCheck className="h-4 w-4" />
            {t('เปิดดูศูนย์ความเป็นส่วนตัว (Privacy Center)', 'Open Privacy Center')}
          </Link>

          <button
            type="button"
            onClick={() => {
              clearAllLocalData();
              showToast(
                t(
                  'ลบข้อมูลการตั้งค่า ประวัติ และรายการโปรดทั้งหมดในเครื่องนี้แล้ว',
                  'Erased all local preferences, history, and favorites.'
                )
              );
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2 text-xs font-bold text-rose-400 hover:bg-rose-500/25"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {t('ลบข้อมูลในเครื่องทั้งหมด', 'Erase all local data')}
          </button>
        </div>
      </section>
    </div>
  );
}
