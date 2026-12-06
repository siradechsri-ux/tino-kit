'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Clock,
  CornerDownLeft,
  Home,
  LayoutGrid,
  Search,
  Settings,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react';
import {
  HUB_META,
  HUB_ORDER,
  getCategoryLabel,
  getToolDescription,
  getToolHref,
  getToolTitle,
  getToolsByHub,
  toolsRegistry,
} from '@/data/toolsRegistry';
import { useToolPreferences } from '@/hooks/useLocalStorage';
import { useLanguage } from '@/hooks/useLanguage';
import { OPEN_COMMAND_PALETTE_EVENT } from './Navbar';

interface CommandEntry {
  id: string;
  href: string;
  title: string;
  subtitle: string;
  badge: string;
  accentHex: string;
  kind: 'page' | 'hub' | 'tool';
  isFav?: boolean;
  isRecent?: boolean;
}

export function CommandModal() {
  const router = useRouter();
  const { lang, t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const { favorites, recentTools } = useToolPreferences();

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setIsOpen((prev) => {
          const next = !prev;
          if (next) {
            setQuery('');
            setSelectedIndex(0);
          }
          return next;
        });
      } else if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    const handleCustomOpen = () => {
      setQuery('');
      setSelectedIndex(0);
      setIsOpen(true);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener(OPEN_COMMAND_PALETTE_EVENT, handleCustomOpen);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener(OPEN_COMMAND_PALETTE_EVENT, handleCustomOpen);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => inputRef.current?.focus(), 20);
    return () => clearTimeout(timer);
  }, [isOpen]);

  const results = useMemo<CommandEntry[]>(() => {
    const q = query.trim().toLowerCase();

    const quickPages: Array<CommandEntry & { keywords: string }> = [
      {
        id: 'page:home',
        href: '/',
        title: t('หน้าหลัก (Home Dashboard & Universal Drop)', 'Home Dashboard & Universal Drop'),
        subtitle: t('ลากวางไฟล์หรือข้อความเพื่อแนะนำเครื่องมือทันที', 'Drop any file or paste text to auto-detect tools'),
        badge: t('หน้าหลัก', 'Page'),
        accentHex: '#d9c06a',
        kind: 'page',
        keywords: 'home dashboard universal drop หน้าหลัก ลากวาง',
      },
      {
        id: 'page:recent',
        href: '/recent',
        title: t('ใช้งานล่าสุด (Recent)', 'Recently Used'),
        subtitle: t('ดูประวัติเครื่องมือและไฟล์ล่าสุดในเครื่องนี้', 'View recently opened tools and files'),
        badge: t('คลังส่วนตัว', 'Library'),
        accentHex: '#8ea2ff',
        kind: 'page',
        keywords: 'recent history ล่าสุด ประวัติ',
      },
      {
        id: 'page:favorites',
        href: '/favorites',
        title: t('รายการโปรด (Favorites)', 'Favorite Tools'),
        subtitle: t('รวมเครื่องมือที่ติดดาวจากทุกหมวดหมู่', 'All starred tools across every hub'),
        badge: t('คลังส่วนตัว', 'Library'),
        accentHex: '#f2c14e',
        kind: 'page',
        keywords: 'favorites starred pinned รายการโปรด ดาว',
      },
      {
        id: 'page:settings',
        href: '/settings',
        title: t('ตั้งค่าระบบ (Settings)', 'Settings'),
        subtitle: t('ธีม มืด/สว่าง/ระบบ, ภาษา, แถบเมนู และข้อมูลในเครื่อง', 'Theme, language, sidebar, and local storage'),
        badge: t('ตั้งค่า', 'Settings'),
        accentHex: '#a99fcb',
        kind: 'page',
        keywords: 'settings preferences theme dark light system storage ตั้งค่า ธีม',
      },
      {
        id: 'page:privacy',
        href: '/privacy',
        title: t('ศูนย์ความเป็นส่วนตัว (Privacy Center)', 'Privacy Center'),
        subtitle: t('ตรวจความสามารถเบราว์เซอร์ โควต้าพื้นที่ และล้างข้อมูล', 'Browser capabilities, storage quota, and local privacy'),
        badge: t('ความปลอดภัย', 'Privacy'),
        accentHex: '#86bfa1',
        kind: 'page',
        keywords: 'privacy local security offline capabilities ความเป็นส่วนตัว ไม่อัปโหลด',
      },
    ];

    const hubEntries: Array<CommandEntry & { keywords: string }> = HUB_ORDER.map(
      (hubId) => {
        const meta = HUB_META[hubId];
        const count = meta.isImplemented
          ? getToolsByHub(hubId).length
          : meta.upstreamTotal;
        return {
          id: `hub:${hubId}`,
          href: meta.path,
          title: lang === 'th' ? meta.nameTh : meta.nameEn,
          subtitle: lang === 'th' ? meta.subtitleTh : meta.subtitleEn,
          badge: meta.isImplemented
            ? t(`หมวดหมู่ · ${count}`, `Hub · ${count}`)
            : t(`เฟสถัดไป · ${count}`, `Soon · ${count}`),
          accentHex: meta.accentHex,
          kind: 'hub',
          keywords: `${hubId} ${meta.nameTh} ${meta.nameEn} ${meta.shortTh} ${meta.shortEn} ${meta.subtitleTh} ${meta.subtitleEn}`.toLowerCase(),
        };
      }
    );

    if (!q) {
      // Empty query: show top recent/fav tools, then quick pages, then 5 active hubs + featured tools
      const topTools = [...toolsRegistry]
        .sort((a, b) => {
          const aRecent = recentTools.indexOf(a.slug);
          const bRecent = recentTools.indexOf(b.slug);
          if (aRecent !== -1 && bRecent !== -1) return aRecent - bRecent;
          if (aRecent !== -1) return -1;
          if (bRecent !== -1) return 1;
          const aFav = favorites.includes(a.slug) ? 1 : 0;
          const bFav = favorites.includes(b.slug) ? 1 : 0;
          if (aFav !== bFav) return bFav - aFav;
          return (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0);
        })
        .slice(0, 18)
        .map<CommandEntry>((tool) => ({
          id: tool.id,
          href: getToolHref(tool),
          title: getToolTitle(tool, lang),
          subtitle: getToolDescription(tool, lang),
          badge: `${lang === 'th' ? HUB_META[tool.hub].shortTh : HUB_META[tool.hub].shortEn} · ${getCategoryLabel(tool.category, lang)}`,
          accentHex: HUB_META[tool.hub].accentHex,
          kind: 'tool',
          isFav: favorites.includes(tool.slug),
          isRecent: recentTools.includes(tool.slug),
        }));

      return [...quickPages.slice(0, 4), ...topTools];
    }

    const matchedPages = quickPages.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.keywords.includes(q)
    );

    const matchedHubs = hubEntries.filter((h) => h.keywords.includes(q));

    const matchedTools = toolsRegistry
      .filter(
        (tool) =>
          tool.name.toLowerCase().includes(q) ||
          tool.englishName.toLowerCase().includes(q) ||
          tool.description.toLowerCase().includes(q) ||
          tool.englishDescription.toLowerCase().includes(q) ||
          tool.category.toLowerCase().includes(q) ||
          tool.hub.toLowerCase().includes(q) ||
          tool.slug.toLowerCase().includes(q) ||
          tool.tags.some((tag) => tag.toLowerCase().includes(q))
      )
      .slice(0, 36)
      .map<CommandEntry>((tool) => ({
        id: tool.id,
        href: getToolHref(tool),
        title: getToolTitle(tool, lang),
        subtitle: getToolDescription(tool, lang),
        badge: `${lang === 'th' ? HUB_META[tool.hub].shortTh : HUB_META[tool.hub].shortEn} · ${getCategoryLabel(tool.category, lang)}`,
        accentHex: HUB_META[tool.hub].accentHex,
        kind: 'tool',
        isFav: favorites.includes(tool.slug),
        isRecent: recentTools.includes(tool.slug),
      }));

    return [...matchedPages, ...matchedHubs, ...matchedTools].slice(0, 45);
  }, [favorites, lang, query, recentTools, t]);

  const activeIndex =
    results.length === 0 ? 0 : Math.min(selectedIndex, results.length - 1);

  const navigateTo = (href: string) => {
    setIsOpen(false);
    router.push(href);
  };

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setSelectedIndex((prev) =>
        results.length === 0 ? 0 : (prev + 1) % results.length
      );
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setSelectedIndex((prev) =>
        results.length === 0 ? 0 : (prev - 1 + results.length) % results.length
      );
    } else if (event.key === 'Enter' && results[activeIndex]) {
      event.preventDefault();
      navigateTo(results[activeIndex].href);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/65 px-4 pt-[11vh] backdrop-blur-[2px]"
      onClick={() => setIsOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label={t('ค้นหาเครื่องมือด่วน', 'Quick Tool Search')}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--edge-strong)] bg-[var(--surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-[var(--edge)] px-4 py-3.5">
          <Search className="h-4 w-4 shrink-0 text-[var(--ink-3)]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleInputKeyDown}
            placeholder={t(
              `ค้นหาทั้ง ${toolsRegistry.length} เครื่องมือ, 13 หมวด หรือหน้าตั้งค่า (เช่น JSON, Regex, QR, ตั้งค่า)...`,
              `Search all ${toolsRegistry.length} tools, 13 hubs, or Settings (e.g. JSON, Regex, QR, Settings)...`
            )}
            className="w-full bg-transparent text-sm text-[var(--ink)] placeholder:text-[var(--ink-4)] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSelectedIndex(0);
              }}
              className="rounded-md p-1 text-[var(--ink-3)] hover:bg-[var(--hover)] hover:text-[var(--ink)]"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <kbd className="rounded border border-[var(--edge)] bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--ink-3)]">
            ESC
          </kbd>
        </div>

        <div className="max-h-96 overflow-y-auto p-2">
          {results.length === 0 ? (
            <div className="py-10 text-center text-sm text-[var(--ink-3)]">
              {t(`ไม่พบรายการที่ตรงกับ "${query}"`, `No results match "${query}"`)}
            </div>
          ) : (
            <ul className="space-y-1">
              {results.map((entry, index) => {
                const isSelected = index === activeIndex;
                return (
                  <li key={entry.id}>
                    <button
                      type="button"
                      onClick={() => navigateTo(entry.href)}
                      onMouseEnter={() => setSelectedIndex(index)}
                      style={
                        isSelected
                          ? {
                              backgroundColor: entry.accentHex,
                              color: 'var(--on-cat)',
                            }
                          : undefined
                      }
                      className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                        isSelected
                          ? ''
                          : 'text-[var(--ink)] hover:bg-[var(--hover)]'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {entry.kind === 'page' && (
                            entry.href === '/' ? (
                              <Home className="h-3.5 w-3.5 shrink-0 opacity-80" />
                            ) : entry.href === '/settings' ? (
                              <Settings className="h-3.5 w-3.5 shrink-0 opacity-80" />
                            ) : entry.href === '/privacy' ? (
                              <ShieldCheck className="h-3.5 w-3.5 shrink-0 opacity-80" />
                            ) : entry.href === '/recent' ? (
                              <Clock className="h-3.5 w-3.5 shrink-0 opacity-80" />
                            ) : (
                              <Star className="h-3.5 w-3.5 shrink-0 opacity-80" />
                            )
                          )}
                          {entry.kind === 'hub' && (
                            <LayoutGrid className="h-3.5 w-3.5 shrink-0 opacity-80" />
                          )}
                          <span className="truncate text-sm font-semibold">
                            {entry.title}
                          </span>
                          <span
                            className={`inline-flex shrink-0 items-center rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                              isSelected
                                ? 'bg-black/15 text-[var(--on-cat)]'
                                : 'border border-[var(--edge)] bg-[var(--surface-2)] text-[var(--ink-2)]'
                            }`}
                          >
                            {entry.badge}
                          </span>
                          {entry.isFav && (
                            <Star
                              className={`h-3 w-3 shrink-0 ${
                                isSelected
                                  ? 'fill-[#111] text-[#111]'
                                  : 'fill-[#f2c14e] text-[#f2c14e]'
                              }`}
                            />
                          )}
                          {!entry.isFav && entry.isRecent && (
                            <Clock
                              className={`h-3 w-3 shrink-0 ${
                                isSelected
                                  ? 'text-[var(--on-cat)]/70'
                                  : 'text-[var(--ink-4)]'
                              }`}
                            />
                          )}
                        </div>
                        <p
                          className={`mt-0.5 truncate text-xs ${
                            isSelected
                              ? 'text-[var(--on-cat)]/80'
                              : 'text-[var(--ink-3)]'
                          }`}
                        >
                          {entry.subtitle}
                        </p>
                      </div>
                      <ArrowRight
                        className={`h-4 w-4 shrink-0 transition-transform ${
                          isSelected
                            ? 'translate-x-0.5 text-[var(--on-cat)]'
                            : 'text-[var(--ink-4)]'
                        }`}
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[var(--edge)] bg-[var(--paper-2)] px-4 py-2 text-[11px] text-[var(--ink-3)]">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-[var(--edge)] bg-[var(--surface)] px-1 py-0.5 font-mono text-[10px]">
                ↑↓
              </kbd>
              {t('เลื่อนเลือก', 'Navigate')}
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="inline-flex items-center rounded border border-[var(--edge)] bg-[var(--surface)] px-1 py-0.5 font-mono text-[10px]">
                <CornerDownLeft className="h-2.5 w-2.5" />
              </kbd>
              {t('เปิดใช้งาน', 'Open')}
            </span>
          </div>
          <span>
            {query
              ? `${results.length} ${t('ผลลัพธ์', 'results')}`
              : t(
                  `${toolsRegistry.length} เครื่องมือ · ทำงานในเครื่อง`,
                  `${toolsRegistry.length} tools · runs locally`
                )}
          </span>
        </div>
      </div>
    </div>
  );
}
