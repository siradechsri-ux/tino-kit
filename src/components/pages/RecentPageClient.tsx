'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { ArrowRight, Clock, FileText, Star, Trash2 } from 'lucide-react';
import {
  HUB_META,
  getCategoryLabel,
  getToolBySlug,
  getToolDescription,
  getToolHref,
  getToolTitle,
} from '@/data/toolsRegistry';
import type { ToolHub } from '@/types/tool';
import { useLanguage } from '@/hooks/useLanguage';
import { useToolPreferences } from '@/hooks/useLocalStorage';
import { formatBytes } from '@/lib/universalDrop';

function formatRelative(ts: number, lang: 'th' | 'en'): string {
  const sec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (sec < 60) return lang === 'th' ? 'เมื่อสักครู่' : 'just now';
  const min = Math.floor(sec / 60);
  if (min < 60) return lang === 'th' ? `${min} นาทีที่แล้ว` : `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return lang === 'th' ? `${hr} ชั่วโมงที่แล้ว` : `${hr}h ago`;
  const day = Math.floor(hr / 24);
  return lang === 'th' ? `${day} วันที่แล้ว` : `${day}d ago`;
}

export function RecentPageClient() {
  const { lang, t } = useLanguage();
  const {
    recentTools,
    recentMeta,
    recentFiles,
    isFavorite,
    toggleFavorite,
    clearRecent,
    clearRecentFiles,
    isHydrated,
  } = useToolPreferences();

  const recentItems = useMemo(() => {
    if (!isHydrated) return [];
    return recentTools
      .map((slug) => {
        const meta = recentMeta[slug];
        const tool =
          getToolBySlug(slug, meta?.hub as ToolHub | undefined) ??
          getToolBySlug(slug);
        if (!tool) return null;
        return { tool, meta };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [isHydrated, recentMeta, recentTools]);

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-7 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-3)]">
            {t('คลังส่วนตัว · ประวัติการใช้งาน', 'Library · Recent')}
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[var(--ink)]">
            {t('ใช้งานล่าสุด (Recent)', 'Recently Used')}
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-2)]">
            {t(
              'ประวัติทั้งหมดเก็บไว้เฉพาะในเบราว์เซอร์เครื่องนี้เท่านั้น',
              'All history is stored locally in this browser only.'
            )}
          </p>
        </div>

        {(recentItems.length > 0 || recentFiles.length > 0) && (
          <button
            type="button"
            onClick={() => {
              clearRecent();
              clearRecentFiles();
            }}
            className="jk-btn-secondary inline-flex items-center gap-1.5 self-start rounded-xl px-3.5 py-2 text-xs font-semibold text-rose-400 hover:border-rose-400/50 sm:self-auto"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {t('ล้างประวัติทั้งหมด', 'Clear history')}
          </button>
        )}
      </div>

      {/* Recent Files */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="inline-flex items-center gap-2 text-sm font-bold text-[var(--ink)]">
            <FileText className="h-4 w-4 text-[var(--cat)]" />
            {t(
              `ไฟล์ที่นำเข้าล่าสุด (${recentFiles.length})`,
              `Recent Files (${recentFiles.length})`
            )}
          </h2>
          {recentFiles.length > 0 && (
            <button
              type="button"
              onClick={clearRecentFiles}
              className="text-xs text-[var(--ink-3)] hover:text-rose-400"
            >
              {t('ล้างรายการไฟล์', 'Clear files')}
            </button>
          )}
        </div>

        {recentFiles.length === 0 ? (
          <div className="jk-card p-6 text-center text-xs text-[var(--ink-3)]">
            {t(
              'ยังไม่มีประวัติไฟล์ที่ลากวาง ลองลากไฟล์ลงในกล่อง Universal Drop ที่หน้าหลัก',
              'No recent files yet — drop a file into Universal Drop on the Home dashboard.'
            )}
            <div className="mt-3">
              <Link
                href="/"
                className="jk-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
              >
                {t('ไปที่หน้าหลัก (Universal Drop)', 'Go to Home Dashboard')}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {recentFiles.map((file) => (
              <div
                key={file.id}
                className="jk-card flex items-center justify-between gap-3 p-3.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[var(--ink)]">
                    {file.name}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--ink-3)]">
                    {lang === 'th' ? file.kindTh : file.kindEn} ·{' '}
                    {formatBytes(file.size)} · {formatRelative(file.openedAt, lang)}
                  </p>
                </div>
                {file.suggestedHref && (
                  <Link
                    href={file.suggestedHref}
                    className="jk-btn-secondary shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-semibold"
                  >
                    {t('เปิดเครื่องมือ', 'Open tool')}
                  </Link>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Recently Used Tools */}
      <section className="space-y-3">
        <h2 className="inline-flex items-center gap-2 text-sm font-bold text-[var(--ink)]">
          <Clock className="h-4 w-4 text-[var(--cat)]" />
          {t(
            `เครื่องมือที่คุณเปิดใช้งาน (${recentItems.length})`,
            `Tools You Used (${recentItems.length})`
          )}
        </h2>

        {recentItems.length === 0 ? (
          <div className="jk-card p-10 text-center">
            <Clock className="mx-auto mb-3 h-8 w-8 text-[var(--ink-4)]" />
            <p className="text-sm font-bold text-[var(--ink)]">
              {t('ยังไม่มีประวัติเครื่องมือล่าสุด', 'No recently used tools yet')}
            </p>
            <p className="mt-1 text-xs text-[var(--ink-3)]">
              {t(
                'เมื่อคุณเปิดใช้งานเครื่องมือใดก็ตาม ประวัติจะถูกบันทึกไว้อัตโนมัติที่นี่',
                'Any tool you open will automatically appear here for quick access.'
              )}
            </p>
            <Link
              href="/data"
              className="jk-btn-primary mt-4 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
            >
              {t('สำรวจเครื่องมือเลย', 'Explore Tools')}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : (
          <div className="space-y-2">
            {recentItems.map(({ tool, meta }) => {
              const hubMeta = HUB_META[tool.hub];
              const fav = isFavorite(tool.slug);
              return (
                <div
                  key={tool.id}
                  className="jk-card flex flex-wrap items-center justify-between gap-3 p-3.5 transition-colors hover:border-[var(--edge-strong)]"
                >
                  <Link
                    href={getToolHref(tool)}
                    className="min-w-0 flex-1"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: hubMeta.accentHex }}
                      />
                      <span className="truncate text-sm font-bold text-[var(--ink)]">
                        {getToolTitle(tool, lang)}
                      </span>
                      <span className="rounded-md bg-[var(--surface-2)] px-2 py-0.5 text-[10px] font-semibold text-[var(--ink-3)]">
                        {lang === 'th' ? hubMeta.shortTh : hubMeta.shortEn} ·{' '}
                        {getCategoryLabel(tool.category, lang)}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs text-[var(--ink-3)]">
                      {getToolDescription(tool, lang)}
                    </p>
                  </Link>

                  <div className="flex shrink-0 items-center gap-3">
                    {meta && (
                      <div className="text-right font-mono text-[11px] text-[var(--ink-4)]">
                        <div>{formatRelative(meta.lastOpened, lang)}</div>
                        <div>
                          {t(`เปิด ${meta.count} ครั้ง`, `opened ${meta.count}×`)}
                        </div>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => toggleFavorite(tool.slug)}
                      className="rounded-lg border border-[var(--edge)] bg-[var(--field)] p-2 text-[var(--ink-3)] hover:text-[#f2c14e]"
                      aria-label={t('สลับรายการโปรด', 'Toggle favorite')}
                    >
                      <Star
                        className={`h-3.5 w-3.5 ${
                          fav ? 'fill-[#f2c14e] text-[#f2c14e]' : ''
                        }`}
                      />
                    </button>
                    <Link
                      href={getToolHref(tool)}
                      className="jk-btn-secondary inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold"
                    >
                      {t('เปิด', 'Open')}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
