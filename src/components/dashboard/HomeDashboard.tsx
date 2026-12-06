'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Clock,
  FileText,
  HardDrive,
  Keyboard,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  WifiOff,
  Zap,
} from 'lucide-react';
import {
  HUB_META,
  HUB_ORDER,
  getCategoryLabel,
  getToolBySlug,
  getToolDescription,
  getToolHref,
  getToolTitle,
  getToolsByHub,
  toolsRegistry,
} from '@/data/toolsRegistry';
import type { ToolHub } from '@/types/tool';
import { useLanguage } from '@/hooks/useLanguage';
import { useToolPreferences } from '@/hooks/useLocalStorage';
import { formatBytes } from '@/lib/universalDrop';
import { openCommandPalette } from '@/components/layout/Navbar';
import { UniversalDropZone } from './UniversalDropZone';

const QUICK_ACTION_SLUGS: Array<[ToolHub, string]> = [
  ['data', 'json-formatter'],
  ['data', 'csv-studio'],
  ['data', 'csv-to-json'],
  ['developer', 'regex-tester'],
  ['developer', 'jwt-decoder'],
  ['developer', 'subnet-calculator'],
  ['text', 'markdown-editor'],
  ['text', 'case-converter'],
  ['utilities', 'unit-converter'],
  ['utilities', 'qr-generator'],
  ['security', 'password-generator'],
  ['security', 'encrypt-text'],
];

const CURATED_POPULAR: Array<[ToolHub, string]> = [
  ['data', 'json-formatter'],
  ['data', 'csv-cleaner'],
  ['developer', 'regex-tester'],
  ['developer', 'base64'],
  ['developer', 'sql-formatter'],
  ['developer', 'chmod-calculator'],
  ['text', 'markdown-editor'],
  ['text', 'text-diff'],
  ['utilities', 'scientific-calculator-pro'],
  ['utilities', 'amount-in-words'],
  ['security', 'password-generator'],
  ['security', 'totp-generator'],
];

function formatRelativeTime(ts: number, lang: 'th' | 'en'): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return lang === 'th' ? 'เมื่อสักครู่' : 'just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return lang === 'th' ? `${mins} นาทีที่แล้ว` : `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return lang === 'th' ? `${hrs} ชม. ที่แล้ว` : `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return lang === 'th' ? `${days} วันที่แล้ว` : `${days}d ago`;
}

export function HomeDashboard() {
  const { lang, t } = useLanguage();
  const { favorites, recentTools, recentMeta, recentFiles, isHydrated } =
    useToolPreferences();

  const quickActions = useMemo(
    () =>
      QUICK_ACTION_SLUGS.map(([hub, slug]) => getToolBySlug(slug, hub)).filter(
        (x): x is NonNullable<typeof x> => Boolean(x)
      ),
    []
  );

  const curatedTools = useMemo(
    () =>
      CURATED_POPULAR.map(([hub, slug]) => getToolBySlug(slug, hub)).filter(
        (x): x is NonNullable<typeof x> => Boolean(x)
      ),
    []
  );

  const recentToolObjects = useMemo(() => {
    if (!isHydrated) return [];
    return recentTools
      .slice(0, 5)
      .map((slug) => {
        const preferredHub = recentMeta[slug]?.hub as ToolHub | undefined;
        return getToolBySlug(slug, preferredHub) ?? getToolBySlug(slug);
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [isHydrated, recentMeta, recentTools]);

  const favoriteToolObjects = useMemo(() => {
    if (!isHydrated) return [];
    return favorites
      .slice(0, 5)
      .map((slug) => getToolBySlug(slug))
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [favorites, isHydrated]);

  const totalCatalogCount = useMemo(
    () =>
      HUB_ORDER.reduce((sum, hubId) => {
        const meta = HUB_META[hubId];
        return sum + (meta.isImplemented ? getToolsByHub(hubId).length : meta.upstreamTotal);
      }, 0),
    []
  );

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-7 sm:px-6 lg:px-8">
      {/* Hero + Universal Drop (2-Column JellyKit Layout) */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
        <div className="flex flex-col justify-between space-y-5 lg:col-span-6 lg:py-2">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--mint)]/35 bg-[var(--mint)]/12 px-3 py-1 font-semibold text-[var(--mint)]">
                <span className="h-2 w-2 rounded-full bg-[var(--mint)]" />
                {t('Tino Kit · ประมวลผลในเบราว์เซอร์ 100%', 'Tino Kit · Runs in your browser')}
              </span>
              <span className="rounded-full border border-[var(--edge)] bg-[var(--surface)] px-2.5 py-1 font-mono text-[11px] font-semibold text-[var(--ink-2)]">
                {t(
                  `${toolsRegistry.length} พร้อมใช้ · ${totalCatalogCount} ทั้งหมด`,
                  `${toolsRegistry.length} Live · ${totalCatalogCount} Catalog`
                )}
              </span>
            </div>

            <h1 className="text-4xl leading-[1.12] font-extrabold tracking-[-0.03em] text-[var(--ink)] sm:text-5xl">
              {t('ทุกเครื่องมือที่ต้องใช้', 'Everything you need.')}
              <br />
              <span className="mt-1 inline-block">
                {t('จบใน ', 'Right in your ')}
                <span className="rounded-xl bg-[#d9c06a] px-2.5 py-0.5 text-[#111111]">
                  {t('เบราว์เซอร์', 'browser.')}
                </span>
              </span>
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-[var(--ink-2)] sm:text-base">
              {t(
                `จัดการข้อมูล JSON/CSV, โค้ดโปรแกรมเมอร์, ข้อความ, ยูทิลิตี้ และเข้ารหัสความปลอดภัยครบ ${toolsRegistry.length} เครื่องมือ ทำงานในเครื่องคุณ 100% ไม่ต้องสมัครสมาชิก ไม่อัปโหลดไฟล์ พร้อมภาษาไทยและอังกฤษเต็มรูปแบบ`,
                `Data, Developer, Text, Utilities, and Security — ${toolsRegistry.length} free tools processed directly inside your browser. Zero sign-up, zero uploads, full TH / EN support.`
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={openCommandPalette}
              className="jk-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm"
            >
              <Search className="h-4 w-4" />
              {t('ค้นหาเครื่องมือด่วน', 'Search all tools')}
              <kbd className="rounded bg-black/15 px-1.5 py-0.5 font-mono text-[10px]">
                Ctrl K
              </kbd>
            </button>
            <Link
              href="/privacy"
              className="jk-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold sm:text-sm"
            >
              <ShieldCheck className="h-4 w-4 text-[var(--mint)]" />
              {t('ความเป็นส่วนตัว', 'Privacy')}
            </Link>
            <Link
              href="/settings"
              className="jk-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold sm:text-sm"
            >
              <Settings className="h-4 w-4" />
              {t('ตั้งค่า', 'Settings')}
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6">
          <UniversalDropZone />
        </div>
      </section>

      {/* Quick Actions Strip */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-[#f2c14e]" />
            <h2 className="text-sm font-bold text-[var(--ink)]">
              {t('ทางลัดยอดนิยม (Quick Actions)', 'Quick actions')}
            </h2>
          </div>
          <span className="text-xs text-[var(--ink-3)]">
            {t('คลิกเปิดใช้งานได้ทันที', 'One-click launch')}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {quickActions.map((tool) => {
            const meta = HUB_META[tool.hub];
            return (
              <Link
                key={tool.id}
                href={getToolHref(tool)}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--edge)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] transition-all hover:-translate-y-0.5 hover:border-[var(--edge-strong)]"
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: meta.accentHex }}
                />
                <span>{getToolTitle(tool, lang)}</span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Your Workspace: Recent Files, Recently Used Tools, Pinned Favorites */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold text-[var(--ink)]">
          {t('พื้นที่ทำงานของคุณ (Your Workspace)', 'Your workspace')}
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {/* Recent Files */}
          <div className="jk-card flex flex-col justify-between p-4">
            <div>
              <div className="mb-3 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--ink)]">
                  <FileText className="h-3.5 w-3.5 text-[var(--ink-3)]" />
                  {t('ไฟล์ล่าสุด', 'Recent files')}
                </span>
                <Link
                  href="/recent"
                  className="text-[11px] font-semibold text-[var(--ink-3)] hover:text-[var(--ink)]"
                >
                  {t('ทั้งหมด →', 'All →')}
                </Link>
              </div>
              {recentFiles.length === 0 ? (
                <p className="py-5 text-center text-xs text-[var(--ink-3)]">
                  {t(
                    'ยังไม่มีไฟล์ — ลองลากไฟล์ลงกล่อง Universal Drop ด้านบน',
                    'Nothing here yet — drop a file into Universal Drop above.'
                  )}
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {recentFiles.slice(0, 4).map((file) => (
                    <li
                      key={file.id}
                      className="flex items-center justify-between gap-2 rounded-lg bg-[var(--field)] px-2.5 py-1.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[var(--ink)]">
                          {file.name}
                        </p>
                        <p className="text-[10px] text-[var(--ink-3)]">
                          {lang === 'th' ? file.kindTh : file.kindEn} ·{' '}
                          {formatBytes(file.size)}
                        </p>
                      </div>
                      {file.suggestedHref && (
                        <Link
                          href={file.suggestedHref}
                          className="shrink-0 text-[10px] font-bold text-[var(--cat)] hover:underline"
                        >
                          {t('เปิด', 'Open')}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Recently Used Tools */}
          <div className="jk-card flex flex-col justify-between p-4">
            <div>
              <div className="mb-3 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--ink)]">
                  <Clock className="h-3.5 w-3.5 text-[var(--ink-3)]" />
                  {t('ใช้งานล่าสุด', 'Recently used')}
                </span>
                <Link
                  href="/recent"
                  className="text-[11px] font-semibold text-[var(--ink-3)] hover:text-[var(--ink)]"
                >
                  {t('ทั้งหมด →', 'All →')}
                </Link>
              </div>
              {recentToolObjects.length === 0 ? (
                <p className="py-5 text-center text-xs text-[var(--ink-3)]">
                  {t(
                    'ยังไม่มีประวัติการใช้งาน เปิดเครื่องมือใดก็ได้เพื่อเริ่มต้น',
                    'No recent history yet — open any tool to start.'
                  )}
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {recentToolObjects.map((tool) => {
                    const meta = recentMeta[tool.slug];
                    return (
                      <li key={tool.id}>
                        <Link
                          href={getToolHref(tool)}
                          className="flex items-center justify-between gap-2 rounded-lg bg-[var(--field)] px-2.5 py-1.5 text-xs transition-colors hover:bg-[var(--surface-2)]"
                        >
                          <span className="truncate font-medium text-[var(--ink)]">
                            {getToolTitle(tool, lang)}
                          </span>
                          <span className="shrink-0 font-mono text-[10px] text-[var(--ink-4)]">
                            {meta?.lastOpened
                              ? formatRelativeTime(meta.lastOpened, lang)
                              : HUB_META[tool.hub].shortEn}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>

          {/* Pinned Favorites */}
          <div className="jk-card flex flex-col justify-between p-4">
            <div>
              <div className="mb-3 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--ink)]">
                  <Star className="h-3.5 w-3.5 fill-[#f2c14e] text-[#f2c14e]" />
                  {t('รายการโปรดของคุณ', 'Your favorites')}
                </span>
                <Link
                  href="/favorites"
                  className="text-[11px] font-semibold text-[var(--ink-3)] hover:text-[var(--ink)]"
                >
                  {t('ทั้งหมด →', 'All →')}
                </Link>
              </div>
              {favoriteToolObjects.length === 0 ? (
                <p className="py-5 text-center text-xs text-[var(--ink-3)]">
                  {t(
                    'กดรูปดาว ★ บนการ์ดเครื่องมือที่ชอบเพื่อปักหมุดไว้ที่นี่',
                    'Tap the star ★ on any tool to pin it here.'
                  )}
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {favoriteToolObjects.map((tool) => (
                    <li key={tool.id}>
                      <Link
                        href={getToolHref(tool)}
                        className="flex items-center justify-between gap-2 rounded-lg bg-[var(--field)] px-2.5 py-1.5 text-xs transition-colors hover:bg-[var(--surface-2)]"
                      >
                        <span className="truncate font-medium text-[var(--ink)]">
                          {getToolTitle(tool, lang)}
                        </span>
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: HUB_META[tool.hub].accentHex }}
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Browse All 13 Hubs Grid */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[var(--ink)]">
            {t(
              `สำรวจครบทั้ง 13 หมวดหมู่ (${toolsRegistry.length} เครื่องมือพร้อมใช้ + 8 หมวด Roadmap)`,
              `Browse all 13 hubs (${toolsRegistry.length} live tools + 8 roadmap hubs)`
            )}
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {HUB_ORDER.map((hubId) => {
            const meta = HUB_META[hubId];
            const count = meta.isImplemented
              ? getToolsByHub(hubId).length
              : meta.upstreamTotal;
            return (
              <Link
                key={hubId}
                href={meta.path}
                className="jk-card group flex flex-col justify-between p-4 transition-all hover:-translate-y-0.5 hover:border-[var(--edge-strong)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="font-mono text-2xl font-extrabold tracking-tight"
                    style={{ color: meta.accentHex }}
                  >
                    {count}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      meta.isImplemented
                        ? 'bg-[var(--mint)]/15 text-[var(--mint)]'
                        : 'bg-[var(--surface-2)] text-[var(--ink-4)]'
                    }`}
                  >
                    {meta.isImplemented
                      ? t('พร้อมใช้', 'Live')
                      : t('เร็วๆ นี้', 'Soon')}
                  </span>
                </div>
                <div className="mt-3">
                  <p className="text-sm font-bold text-[var(--ink)] group-hover:underline">
                    {lang === 'th' ? meta.shortTh : meta.shortEn}
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-[var(--ink-3)]">
                    {lang === 'th' ? meta.subtitleTh : meta.subtitleEn}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Curated Most Used (12 Numbered Cards) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[var(--cat)]" />
            <h2 className="text-sm font-bold text-[var(--ink)]">
              {t('คัดสรรยอดนิยม (Curated · Most Used)', 'Curated · Most used')}
            </h2>
          </div>
          <span className="text-xs text-[var(--ink-3)]">
            {t('คัดด้วยมือ ไม่มีการเก็บสถิติผู้ใช้', 'Hand-picked · zero tracking')}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {curatedTools.map((tool, index) => {
            const meta = HUB_META[tool.hub];
            return (
              <Link
                key={tool.id}
                href={getToolHref(tool)}
                className="jk-card group flex flex-col justify-between p-4 transition-all hover:-translate-y-0.5 hover:border-[var(--edge-strong)]"
              >
                <div>
                  <div className="mb-2 flex items-center justify-between text-[11px]">
                    <span className="font-mono font-bold text-[var(--ink-4)]">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span
                      className="rounded-md px-2 py-0.5 text-[10px] font-bold text-[#111111]"
                      style={{ backgroundColor: meta.accentHex }}
                    >
                      {getCategoryLabel(tool.category, lang)}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-[var(--ink)]">
                    {getToolTitle(tool, lang)}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs text-[var(--ink-3)]">
                    {getToolDescription(tool, lang)}
                  </p>
                </div>
                <div className="mt-3 flex items-center justify-end text-xs font-semibold text-[var(--ink-2)] group-hover:text-[var(--ink)]">
                  {t('เปิดใช้งาน', 'Open')}
                  <ArrowRight className="ml-1 h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Privacy Guarantee Section (JellyKit Section 12 Style) */}
      <section className="jk-card overflow-hidden p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-xl space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--mint)]/15 px-3 py-1 text-xs font-bold text-[var(--mint)]">
              <ShieldCheck className="h-3.5 w-3.5" />
              {t('ความเป็นส่วนตัว 100%', '100% Local Privacy')}
            </span>
            <h2 className="text-2xl font-extrabold tracking-tight text-[var(--ink)]">
              {t(
                'ไฟล์และข้อมูลของคุณประมวลผลในเครื่องเท่านั้น',
                'Your files are processed locally.'
              )}
            </h2>
            <p className="text-sm text-[var(--ink-2)]">
              {t(
                'ทุกเครื่องมือรันด้วย Web Crypto, Canvas และ JavaScript บนเบราว์เซอร์ของคุณโดยตรง ไม่มีเซิร์ฟเวอร์เก็บข้อมูล ไม่มีบัญชีผู้ใช้',
                'Every utility executes via local browser APIs (Web Crypto, Canvas, JS) with zero uploads and zero accounts.'
              )}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { icon: ShieldCheck, th: 'ไม่อัปโหลดไฟล์', en: 'No uploads' },
              { icon: HardDrive, th: 'เก็บในเครื่องเท่านั้น', en: 'Local storage only' },
              { icon: WifiOff, th: 'รองรับออฟไลน์ / PWA', en: 'PWA ready' },
              { icon: Keyboard, th: 'คีย์ลัดครบ (Shift+?)', en: 'Shortcuts (Shift+?)' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.en}
                  className="rounded-xl border border-[var(--edge)] bg-[var(--field)] p-3 text-center"
                >
                  <Icon className="mx-auto mb-1.5 h-4 w-4 text-[var(--mint)]" />
                  <p className="text-xs font-semibold text-[var(--ink)]">
                    {t(item.th, item.en)}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
        <div className="mt-5 flex flex-wrap gap-3 border-t border-[var(--line-soft)] pt-4 text-xs">
          <Link
            href="/privacy"
            className="jk-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-semibold"
          >
            {t('เปิดศูนย์ความเป็นส่วนตัว (Privacy Center)', 'Open Privacy Center')}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/security"
            className="jk-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-semibold"
          >
            {t('เครื่องมือความปลอดภัย (36 ตัว)', 'Security & Privacy Tools (36)')}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>
    </div>
  );
}
