'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowRight,
  Briefcase,
  ChevronRight,
  Clock,
  Code2,
  Database,
  FileText,
  Film,
  FolderOpen,
  Globe,
  GraduationCap,
  Home,
  Image as ImageIcon,
  Keyboard,
  LayoutGrid,
  Megaphone,
  Menu,
  Moon,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  Star,
  Sun,
  Type,
  Wrench,
  X,
  type LucideIcon,
} from 'lucide-react';
import {
  HUB_META,
  HUB_ORDER,
  getToolHref,
  getToolTitle,
  getToolsByHub,
  isValidHub,
  toolsRegistry,
} from '@/data/toolsRegistry';
import type { ToolHub } from '@/types/tool';
import { useTheme } from '@/hooks/useTheme';
import { useLanguage } from '@/hooks/useLanguage';
import { useToolPreferences } from '@/hooks/useLocalStorage';
import { openShortcutsModal } from './ShortcutsModal';

export const OPEN_COMMAND_PALETTE_EVENT = 'data-tools-hub:open-command';

export function openCommandPalette() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(OPEN_COMMAND_PALETTE_EVENT));
  }
}

const HUB_ICONS: Record<ToolHub, LucideIcon> = {
  images: ImageIcon,
  pdf: FileText,
  data: Database,
  developer: Code2,
  text: Type,
  design: Palette,
  career: GraduationCap,
  files: FolderOpen,
  utilities: Wrench,
  business: Briefcase,
  social: Megaphone,
  security: Shield,
  media: Film,
};

function BrandMark() {
  return (
    <span className="grid h-7 w-7 shrink-0 grid-cols-2 gap-0.5 rounded-lg border border-[var(--edge)] bg-[var(--surface-2)] p-1">
      <span className="rounded-[2px] bg-[#a9c27f]" />
      <span className="rounded-[2px] bg-[#cfa074]" />
      <span className="rounded-[2px] bg-[#8ea2ff]" />
      <span className="rounded-[2px] bg-[#d08f86]" />
    </span>
  );
}

export function Navbar({ children }: { children?: ReactNode }) {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const { lang, setLang, t } = useLanguage();
  const {
    favorites,
    recentTools,
    sidebarCollapsed: collapsed,
    setSidebarCollapsed: setCollapsed,
  } = useToolPreferences();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [localPopoverOpen, setLocalPopoverOpen] = useState(false);
  const localPopoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!localPopoverOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (
        localPopoverRef.current &&
        !localPopoverRef.current.contains(e.target as Node)
      ) {
        setLocalPopoverOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLocalPopoverOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [localPopoverOpen]);

  const firstSeg = pathname.split('/').filter(Boolean)[0] ?? '';
  const isHubRoute = isValidHub(firstSeg);
  const activeHub: ToolHub = isHubRoute ? firstSeg : 'data';
  const currentHubMeta = HUB_META[activeHub];

  const headerContext =
    pathname === '/'
      ? { code: 'HOME', th: 'หน้าหลัก (Dashboard)', en: 'Dashboard' }
      : pathname === '/recent'
        ? { code: 'LIB', th: 'ใช้งานล่าสุด (Recent)', en: 'Recent' }
        : pathname === '/favorites'
          ? { code: 'LIB', th: 'รายการโปรด (Favorites)', en: 'Favorites' }
          : pathname === '/settings'
            ? { code: 'CFG', th: 'ตั้งค่าระบบ (Settings)', en: 'Settings' }
            : pathname === '/privacy'
              ? { code: 'PRIV', th: 'ศูนย์ความเป็นส่วนตัว (Privacy)', en: 'Privacy Center' }
              : {
                  code: currentHubMeta.indexLabel,
                  th: currentHubMeta.nameTh,
                  en: currentHubMeta.nameEn,
                };

  const globalLinks = [
    {
      href: '/',
      icon: Home,
      th: 'หน้าหลัก',
      en: 'Home',
      badge: undefined as number | undefined,
    },
    {
      href: '/recent',
      icon: Clock,
      th: 'ใช้งานล่าสุด',
      en: 'Recent',
      badge: recentTools.length > 0 ? recentTools.length : undefined,
    },
    {
      href: '/favorites',
      icon: Star,
      th: 'รายการโปรด',
      en: 'Favorites',
      badge: favorites.length > 0 ? favorites.length : undefined,
    },
  ];

  const sidebarContent = (
    <div className="flex h-full flex-col">
      {/* Brand Row */}
      <div className="flex h-14 items-center justify-between border-b border-[var(--line-soft)] px-3.5">
        <Link
          href="/"
          onClick={() => setMobileMenuOpen(false)}
          className="flex items-center gap-2.5 overflow-hidden focus:outline-none"
        >
          <BrandMark />
          {!collapsed && (
            <div className="min-w-0">
              <div className="truncate text-sm font-extrabold tracking-tight text-[var(--ink)]">
                TINO KIT
              </div>
              <div className="truncate text-[10px] font-medium text-[var(--ink-3)]">
                {t(
                  `${toolsRegistry.length} เครื่องมือพร้อมใช้ · 13 หมวด`,
                  `${toolsRegistry.length} Live Tools · 13 Hubs`
                )}
              </div>
            </div>
          )}
        </Link>

        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="hidden rounded-lg p-1.5 text-[var(--ink-3)] transition-colors hover:bg-[var(--hover)] hover:text-[var(--ink)] lg:inline-flex"
          title={
            collapsed
              ? t('ขยายแถบด้านข้าง', 'Expand sidebar')
              : t('ย่อแถบด้านข้าง', 'Collapse sidebar')
          }
          aria-label="Toggle sidebar"
        >
          {collapsed ? (
            <PanelLeftOpen className="h-4 w-4" />
          ) : (
            <PanelLeftClose className="h-4 w-4" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="rounded-lg p-1.5 text-[var(--ink-3)] hover:bg-[var(--hover)] hover:text-[var(--ink)] lg:hidden"
          aria-label="Close menu"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Quick Search Trigger */}
      <div className="p-3 pb-2">
        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false);
            openCommandPalette();
          }}
          className={`flex w-full items-center gap-2 rounded-xl border border-[var(--edge)] bg-[var(--field)] px-2.5 py-2 text-xs text-[var(--ink-3)] transition-colors hover:border-[var(--edge-strong)] hover:text-[var(--ink)] ${
            collapsed ? 'justify-center px-0' : ''
          }`}
          title={t('ค้นหาทุกเครื่องมือ (Ctrl+K)', 'Search everything (Ctrl+K)')}
        >
          <Search className="h-3.5 w-3.5 shrink-0" />
          {!collapsed && (
            <>
              <span className="flex-1 truncate text-left">
                {t(
                  `ค้นหา ${toolsRegistry.length} เครื่องมือ...`,
                  `Search ${toolsRegistry.length} tools...`
                )}
              </span>
              <kbd className="rounded border border-[var(--edge)] bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--ink-3)]">
                Ctrl K
              </kbd>
            </>
          )}
        </button>
      </div>

      {/* Global Navigation (Home, Recent, Favorites) */}
      <div className="px-3 pb-2">
        <nav className="space-y-0.5" aria-label="Library navigation">
          {globalLinks.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-[var(--ink)] text-[var(--paper)]'
                    : 'text-[var(--ink-2)] hover:bg-[var(--hover)] hover:text-[var(--ink)]'
                } ${collapsed ? 'justify-center px-0' : ''}`}
                title={t(item.th, item.en)}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && (
                  <>
                    <span className="flex-1 truncate">{t(item.th, item.en)}</span>
                    {item.badge !== undefined && (
                      <span
                        className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] ${
                          active
                            ? 'bg-black/20 text-[var(--paper)]'
                            : 'bg-[var(--surface-2)] text-[var(--ink-3)]'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* All 13 JellyKit Hubs Navigation */}
      <div className="flex-1 overflow-y-auto border-t border-[var(--line-soft)] px-3 pt-2 pb-4">
        {!collapsed && (
          <div className="mb-1.5 px-2 pt-1 text-[11px] font-semibold tracking-wider text-[var(--ink-4)] uppercase">
            {t('หมวดหมู่ทั้งหมด (13)', 'Tools (13 Hubs)')}
          </div>
        )}

        <nav className="space-y-0.5" aria-label="Main navigation">
          {HUB_ORDER.map((hubId) => {
            const meta = HUB_META[hubId];
            const isHubActive = isHubRoute && activeHub === hubId;
            const Icon = HUB_ICONS[hubId];
            const liveTools = getToolsByHub(hubId);
            const count = meta.isImplemented
              ? liveTools.length
              : meta.upstreamTotal;

            return (
              <div key={hubId} className="space-y-0.5">
                <Link
                  href={meta.path}
                  onClick={() => setMobileMenuOpen(false)}
                  style={
                    isHubActive
                      ? { backgroundColor: meta.cssVar, color: 'var(--on-cat)' }
                      : undefined
                  }
                  className={`group flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-xs font-semibold transition-all ${
                    isHubActive
                      ? 'shadow-xs'
                      : meta.isImplemented
                        ? 'text-[var(--ink)] hover:bg-[var(--hover)]'
                        : 'text-[var(--ink-3)] hover:bg-[var(--hover)] hover:text-[var(--ink-2)]'
                  } ${collapsed ? 'justify-center px-0' : ''}`}
                  title={lang === 'th' ? meta.nameTh : meta.nameEn}
                >
                  <span
                    style={
                      !isHubActive
                        ? {
                            backgroundColor: meta.cssVar,
                            color: '#111111',
                            opacity: meta.isImplemented ? 1 : 0.72,
                          }
                        : {
                            backgroundColor: 'rgba(0,0,0,0.16)',
                            color: 'var(--on-cat)',
                          }
                    }
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg"
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </span>

                  {!collapsed && (
                    <>
                      <span className="flex-1 truncate">
                        {lang === 'th' ? meta.shortTh : meta.shortEn}
                      </span>
                      {!meta.isImplemented && (
                        <span className="rounded bg-[var(--surface-2)] px-1 py-0.5 text-[9px] font-medium text-[var(--ink-4)]">
                          {t('เร็วๆ นี้', 'Soon')}
                        </span>
                      )}
                      <span
                        className={`font-mono text-[11px] ${
                          isHubActive
                            ? 'text-[var(--on-cat)]/80'
                            : 'text-[var(--ink-4)]'
                        }`}
                      >
                        {count}
                      </span>
                      <ChevronRight
                        className={`h-3 w-3 transition-transform ${
                          isHubActive
                            ? 'rotate-90 text-[var(--on-cat)]/75'
                            : 'text-[var(--ink-4)]'
                        }`}
                      />
                    </>
                  )}
                </Link>

                {/* Featured quick links under the currently active live hub */}
                {!collapsed && isHubActive && meta.isImplemented && (
                  <ul className="ml-4 space-y-0.5 border-l border-[var(--edge)] py-1 pl-2.5">
                    {liveTools.slice(0, 3).map((tool) => {
                      const href = getToolHref(tool);
                      const isCurrent = pathname === href;
                      return (
                        <li key={tool.id}>
                          <Link
                            href={href}
                            onClick={() => setMobileMenuOpen(false)}
                            className={`block truncate rounded-lg px-2 py-1 text-[11px] transition-colors ${
                              isCurrent
                                ? 'bg-[var(--surface-2)] font-semibold text-[var(--ink)]'
                                : 'text-[var(--ink-3)] hover:bg-[var(--hover)] hover:text-[var(--ink)]'
                            }`}
                          >
                            {getToolTitle(tool, lang)}
                          </Link>
                        </li>
                      );
                    })}
                    <li>
                      <Link
                        href={meta.path}
                        onClick={() => setMobileMenuOpen(false)}
                        className="block rounded-lg px-2 py-1 text-[11px] font-semibold text-[var(--cat)] hover:bg-[var(--hover)]"
                      >
                        {t(`ดูทั้งหมด ${count} →`, `All ${count} →`)}
                      </Link>
                    </li>
                  </ul>
                )}
              </div>
            );
          })}
        </nav>
      </div>

      {/* Bottom Controls: Privacy, Settings, Language, Theme */}
      <div className="space-y-2 border-t border-[var(--line-soft)] p-3">
        {!collapsed ? (
          <>
            <div className="flex items-center justify-between rounded-xl border border-[var(--edge)] bg-[var(--surface)] p-1">
              <span className="inline-flex items-center gap-1.5 pl-2 text-[11px] font-medium text-[var(--ink-3)]">
                <Globe className="h-3.5 w-3.5" />
                {t('ภาษา', 'Language')}
              </span>
              <div className="inline-flex rounded-lg bg-[var(--field)] p-0.5">
                <button
                  type="button"
                  onClick={() => setLang('th')}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors ${
                    lang === 'th'
                      ? 'jk-btn-primary'
                      : 'text-[var(--ink-3)] hover:text-[var(--ink)]'
                  }`}
                >
                  ไทย
                </button>
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors ${
                    lang === 'en'
                      ? 'jk-btn-primary'
                      : 'text-[var(--ink-3)] hover:text-[var(--ink)]'
                  }`}
                >
                  EN
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              className="flex w-full items-center gap-2.5 rounded-xl border border-[var(--edge)] bg-[var(--surface)] px-3 py-2 text-xs font-medium text-[var(--ink-2)] transition-colors hover:border-[var(--edge-strong)] hover:text-[var(--ink)]"
            >
              {theme === 'dark' ? (
                <Sun className="h-3.5 w-3.5 shrink-0 text-[#f2c14e]" />
              ) : (
                <Moon className="h-3.5 w-3.5 shrink-0 text-[#8ea2ff]" />
              )}
              <span className="flex-1 text-left">
                {theme === 'dark'
                  ? t('โหมดสีมืด (JellyKit)', 'Dark Mode (JellyKit)')
                  : t('โหมดสีสว่าง (Paper)', 'Light Mode (Paper)')}
              </span>
            </button>

            <div className="flex items-center justify-around pt-1 text-[11px] font-medium text-[var(--ink-3)]">
              <Link
                href="/privacy"
                onClick={() => setMobileMenuOpen(false)}
                className={`hover:text-[var(--ink)] ${pathname === '/privacy' ? 'font-bold text-[var(--ink)]' : ''}`}
              >
                {t('ความเป็นส่วนตัว', 'Privacy')}
              </Link>
              <Link
                href="/settings"
                onClick={() => setMobileMenuOpen(false)}
                className={`hover:text-[var(--ink)] ${pathname === '/settings' ? 'font-bold text-[var(--ink)]' : ''}`}
              >
                {t('ตั้งค่า', 'Settings')}
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openShortcutsModal();
                }}
                className="hover:text-[var(--ink)]"
              >
                {t('คีย์ลัด', 'Keys')}
              </button>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center gap-1.5">
            <Link
              href="/privacy"
              title={t('ศูนย์ความเป็นส่วนตัว', 'Privacy Center')}
              className={`flex h-8 w-8 items-center justify-center rounded-xl transition-colors ${
                pathname === '/privacy'
                  ? 'bg-[var(--mint)] text-[#111111]'
                  : 'text-[var(--ink-3)] hover:bg-[var(--hover)] hover:text-[var(--ink)]'
              }`}
            >
              <ShieldCheck className="h-4 w-4" />
            </Link>
            <Link
              href="/settings"
              title={t('ตั้งค่าระบบ', 'Settings')}
              className={`flex h-8 w-8 items-center justify-center rounded-xl transition-colors ${
                pathname === '/settings'
                  ? 'bg-[var(--ink)] text-[var(--paper)]'
                  : 'text-[var(--ink-3)] hover:bg-[var(--hover)] hover:text-[var(--ink)]'
              }`}
            >
              <Settings className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--edge)] bg-[var(--surface)] text-[var(--ink-2)] hover:border-[var(--edge-strong)] hover:text-[var(--ink)]"
              title={
                theme === 'dark'
                  ? t('เปลี่ยนเป็นธีมสว่าง', 'Switch to light mode')
                  : t('เปลี่ยนเป็นธีมมืด', 'Switch to dark mode')
              }
            >
              {theme === 'dark' ? (
                <Sun className="h-3.5 w-3.5 text-[#f2c14e]" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-[#8ea2ff]" />
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div data-hub={activeHub} className="flex min-h-screen bg-[var(--paper)]">
      {/* Desktop Left Sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-[var(--edge)] bg-[var(--paper-2)] transition-[width] duration-200 lg:block ${
          collapsed ? 'w-[70px]' : 'w-[258px]'
        }`}
      >
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className="h-full w-72 border-r border-[var(--edge)] bg-[var(--paper-2)] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col pb-16 lg:pb-0">
        <header className="sticky top-0 z-30 border-b border-[var(--edge)] bg-[var(--paper)]/90 backdrop-blur-md">
          <div className="flex h-14 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="inline-flex rounded-lg border border-[var(--edge)] bg-[var(--surface)] p-1.5 text-[var(--ink-2)] hover:text-[var(--ink)] lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="h-4 w-4" />
              </button>

              <div className="flex min-w-0 items-center gap-2 text-xs text-[var(--ink-3)]">
                <span className="font-mono text-[11px] text-[var(--ink-4)]">
                  {headerContext.code}
                </span>
                <span>·</span>
                <span className="truncate font-semibold text-[var(--ink)]">
                  {t(headerContext.th, headerContext.en)}
                </span>
              </div>

              <button
                type="button"
                onClick={openCommandPalette}
                className="hidden items-center gap-1.5 rounded-lg border border-[var(--edge)] bg-[var(--surface)] px-2.5 py-1 text-[11px] text-[var(--ink-3)] transition-colors hover:border-[var(--edge-strong)] hover:text-[var(--ink)] md:inline-flex"
              >
                <kbd className="font-mono text-[10px]">Ctrl K</kbd>
                <span>{t('ค้นหา', 'search')}</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <div
                className="inline-flex items-center rounded-lg border border-[var(--edge)] bg-[var(--surface)] p-0.5"
                role="group"
                aria-label="Language switcher"
              >
                <button
                  type="button"
                  onClick={() => setLang('th')}
                  className={`rounded-md px-2 py-1 text-[11px] font-bold transition-colors ${
                    lang === 'th'
                      ? 'jk-btn-primary'
                      : 'text-[var(--ink-3)] hover:text-[var(--ink)]'
                  }`}
                >
                  TH
                </button>
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`rounded-md px-2 py-1 text-[11px] font-bold transition-colors ${
                    lang === 'en'
                      ? 'jk-btn-primary'
                      : 'text-[var(--ink-3)] hover:text-[var(--ink)]'
                  }`}
                >
                  EN
                </button>
              </div>

              {/* Clickable Local Privacy Pill + Popover */}
              <div ref={localPopoverRef} className="relative">
                <button
                  type="button"
                  onClick={() => setLocalPopoverOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--mint)] px-2.5 py-1.5 text-xs font-bold text-[#111111] shadow-2xs transition-opacity hover:opacity-90"
                  aria-expanded={localPopoverOpen}
                >
                  <span className="h-2 w-2 rounded-full bg-[#111111]" />
                  <span>Local</span>
                  <span className="hidden sm:inline">
                    {t('• ไม่อัปโหลด', '• No Upload')}
                  </span>
                </button>

                {localPopoverOpen && (
                  <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-[var(--edge-strong)] bg-[var(--surface)] p-4 shadow-2xl">
                    <div className="flex items-center gap-2 text-xs font-bold text-[var(--mint)]">
                      <ShieldCheck className="h-4 w-4" />
                      {t('ประมวลผลในเครื่องของคุณ 100%', 'Processing locally')}
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[var(--ink-2)]">
                      {t(
                        'การทำงานทุกอย่างรันอยู่ในเบราว์เซอร์เครื่องนี้เท่านั้น ไฟล์และข้อความไม่ถูกอัปโหลดขึ้นเซิร์ฟเวอร์ ไม่ต้องสร้างบัญชี ประวัติการใช้งานเก็บไว้ในเบราว์เซอร์นี้จนกว่าคุณจะลบออก',
                        'This operation runs inside your browser. Your file is never uploaded. No account. Recent items stay in this browser until you clear them.'
                      )}
                    </p>
                    <div className="mt-3 flex items-center justify-between border-t border-[var(--line-soft)] pt-2.5 text-xs">
                      <Link
                        href="/privacy"
                        onClick={() => setLocalPopoverOpen(false)}
                        className="inline-flex items-center gap-1 font-bold text-[var(--mint)] hover:underline"
                      >
                        {t('ทำงานอย่างไร', 'How it works')}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                      <Link
                        href="/settings"
                        onClick={() => setLocalPopoverOpen(false)}
                        className="text-[var(--ink-3)] hover:text-[var(--ink)]"
                      >
                        {t('ตั้งค่าข้อมูล', 'Manage data')}
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={toggleTheme}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--edge)] bg-[var(--surface)] text-[var(--ink-2)] transition-colors hover:border-[var(--edge-strong)] hover:text-[var(--ink)]"
                aria-label="Toggle theme"
                title={t('สลับธีมมืด / สว่าง', 'Toggle theme')}
              >
                {theme === 'dark' ? (
                  <Sun className="h-3.5 w-3.5 text-[#f2c14e]" />
                ) : (
                  <Moon className="h-3.5 w-3.5 text-[#8ea2ff]" />
                )}
              </button>

              <button
                type="button"
                onClick={openShortcutsModal}
                className="hidden h-8 w-8 items-center justify-center rounded-lg border border-[var(--edge)] bg-[var(--surface)] text-[var(--ink-2)] transition-colors hover:border-[var(--edge-strong)] hover:text-[var(--ink)] sm:inline-flex"
                aria-label={t('คีย์ลัดแป้นพิมพ์', 'Keyboard shortcuts')}
                title={t('คีย์ลัดแป้นพิมพ์ (Shift+?)', 'Keyboard shortcuts (Shift+?)')}
              >
                <Keyboard className="h-3.5 w-3.5" />
              </button>

              <Link
                href="/settings"
                className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
                  pathname === '/settings'
                    ? 'border-[var(--cat)] bg-[var(--cat)] text-[var(--on-cat)]'
                    : 'border-[var(--edge)] bg-[var(--surface)] text-[var(--ink-2)] hover:border-[var(--edge-strong)] hover:text-[var(--ink)]'
                }`}
                aria-label={t('ตั้งค่าระบบ', 'Settings')}
                title={t('ตั้งค่าระบบ (Settings)', 'Settings')}
              >
                <Settings className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="border-t border-[var(--edge)] bg-[var(--paper-2)]/60">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-4 text-xs text-[var(--ink-3)] sm:flex-row sm:px-6 lg:px-8">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[var(--mint)]" />
              <span>
                <strong className="font-semibold text-[var(--ink-2)]">
                  {t('ทำงานในเครื่อง 100%', '100% Client-Side')}
                </strong>{' '}
                —{' '}
                {t(
                  `พร้อมใช้ ${toolsRegistry.length} เครื่องมือใน 5 หมวดหลัก · 13 หมวดทั้งหมด`,
                  `${toolsRegistry.length} live client-side tools across 5 hubs · 13 hubs total.`
                )}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--ink-4)]">
              <Link href="/" className="hover:text-[var(--ink)]">
                {t('หน้าหลัก', 'Home')}
              </Link>
              <Link href="/recent" className="hover:text-[var(--ink)]">
                {t('ล่าสุด', 'Recent')}
              </Link>
              <Link href="/favorites" className="hover:text-[var(--ink)]">
                {t('รายการโปรด', 'Favorites')}
              </Link>
              <Link href="/privacy" className="hover:text-[var(--ink)]">
                {t('ความเป็นส่วนตัว', 'Privacy')}
              </Link>
              <Link href="/settings" className="hover:text-[var(--ink)]">
                {t('ตั้งค่า', 'Settings')}
              </Link>
            </div>
          </div>
        </footer>
      </div>

      {/* Mobile Fixed 5-Tab Bottom Navigation Bar (JellyKit Style) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed inset-x-0 bottom-0 z-40 grid h-16 grid-cols-5 items-center border-t border-[var(--edge)] bg-[var(--paper-2)]/95 px-2 backdrop-blur-md lg:hidden"
      >
        <Link
          href="/"
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold ${
            pathname === '/' ? 'text-[var(--ink)]' : 'text-[var(--ink-3)]'
          }`}
        >
          <Home className="h-4 w-4" />
          <span>{t('หน้าหลัก', 'Home')}</span>
        </Link>

        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-[var(--ink-3)]"
        >
          <LayoutGrid className="h-4 w-4" />
          <span>{t('หมวดหมู่', 'Browse')}</span>
        </button>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={openCommandPalette}
            className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#d9c06a] text-[#111111] shadow-md"
            aria-label={t('ค้นหาเครื่องมือ', 'Search tools')}
          >
            <Search className="h-4 w-4" />
          </button>
        </div>

        <Link
          href="/recent"
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold ${
            pathname === '/recent' ? 'text-[var(--ink)]' : 'text-[var(--ink-3)]'
          }`}
        >
          <Clock className="h-4 w-4" />
          <span>{t('ล่าสุด', 'Recent')}</span>
        </Link>

        <Link
          href="/settings"
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold ${
            pathname === '/settings' ? 'text-[var(--ink)]' : 'text-[var(--ink-3)]'
          }`}
        >
          <Settings className="h-4 w-4" />
          <span>{t('ตั้งค่า', 'Settings')}</span>
        </Link>
      </nav>
    </div>
  );
}
