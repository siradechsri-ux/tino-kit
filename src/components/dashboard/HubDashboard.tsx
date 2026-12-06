'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Clock,
  Code2,
  Database,
  LayoutGrid,
  Search,
  Shield,
  Sparkles,
  Star,
  Trash2,
  Type,
  Wrench,
  X,
} from 'lucide-react';
import type { ToolHub } from '@/types/tool';
import {
  HUB_META,
  getCategoriesForHub,
  getToolDescription,
  getToolHref,
  getToolTitle,
  getToolsByHub,
} from '@/data/toolsRegistry';
import { UPCOMING_HUB_CATALOG } from '@/data/upcomingCatalog';
import { useToolPreferences } from '@/hooks/useLocalStorage';
import { useLanguage } from '@/hooks/useLanguage';
import {
  CategoryFilter,
  type CategoryFilterValue,
} from '@/components/dashboard/CategoryFilter';
import { ToolCard } from '@/components/dashboard/ToolCard';
import { openCommandPalette } from '@/components/layout/Navbar';

type ViewTab = 'all' | 'favorites' | 'recent';

export function HubDashboard({ hub }: { hub: ToolHub }) {
  const { lang, t } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] =
    useState<CategoryFilterValue>('All');
  const [activeTab, setActiveTab] = useState<ViewTab>('all');

  const meta = HUB_META[hub];
  const hubTools = useMemo(() => getToolsByHub(hub), [hub]);
  const categories = useMemo(() => getCategoriesForHub(hub), [hub]);
  const upcomingItems = useMemo(() => UPCOMING_HUB_CATALOG[hub] ?? [], [hub]);

  const {
    favorites,
    recentTools,
    isFavorite,
    toggleFavorite,
    clearRecent,
  } = useToolPreferences();

  const favoriteSet = useMemo(() => new Set(favorites), [favorites]);

  const baseListForTab = useMemo(() => {
    if (activeTab === 'favorites') {
      return hubTools.filter((tool) => favoriteSet.has(tool.slug));
    }
    if (activeTab === 'recent') {
      const toolMap = new Map(hubTools.map((tool) => [tool.slug, tool]));
      return recentTools
        .map((slug) => toolMap.get(slug))
        .filter((item): item is NonNullable<typeof item> => Boolean(item));
    }
    return hubTools;
  }, [activeTab, hubTools, favoriteSet, recentTools]);

  const categoryCounts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const searched = !q
      ? baseListForTab
      : baseListForTab.filter(
          (tool) =>
            tool.name.toLowerCase().includes(q) ||
            tool.englishName.toLowerCase().includes(q) ||
            tool.description.toLowerCase().includes(q) ||
            tool.englishDescription.toLowerCase().includes(q) ||
            tool.category.toLowerCase().includes(q) ||
            tool.tags.some((tag) => tag.toLowerCase().includes(q))
        );

    const counts: Record<string, number> = {
      All: searched.length,
    };

    for (const cat of categories) {
      counts[cat] = searched.filter((item) => item.category === cat).length;
    }

    return counts;
  }, [baseListForTab, searchQuery, categories]);

  const visibleTools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return baseListForTab.filter((tool) => {
      if (selectedCategory !== 'All' && tool.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        tool.name.toLowerCase().includes(q) ||
        tool.englishName.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        tool.englishDescription.toLowerCase().includes(q) ||
        tool.category.toLowerCase().includes(q) ||
        tool.slug.toLowerCase().includes(q) ||
        tool.tags.some((tag) => tag.toLowerCase().includes(q))
      );
    });
  }, [baseListForTab, selectedCategory, searchQuery]);

  const filteredUpcoming = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return upcomingItems;
    return upcomingItems.filter(
      (item) =>
        item.nameTh.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.descriptionTh.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.slug.toLowerCase().includes(q)
    );
  }, [upcomingItems, searchQuery]);

  const hubSlugs = useMemo(
    () => new Set(hubTools.map((item) => item.slug)),
    [hubTools]
  );

  const recentToolsCount = useMemo(
    () => recentTools.filter((s) => hubSlugs.has(s)).length,
    [recentTools, hubSlugs]
  );

  const favoritesCount = useMemo(
    () => favorites.filter((s) => hubSlugs.has(s)).length,
    [favorites, hubSlugs]
  );

  const featuredTools = useMemo(
    () => hubTools.filter((item) => item.isFeatured).slice(0, 3),
    [hubTools]
  );

  const HeroWatermarkIcon =
    hub === 'data'
      ? Database
      : hub === 'developer'
        ? Code2
        : hub === 'text'
          ? Type
          : hub === 'security'
            ? Shield
            : Wrench;

  // Upcoming Hub Roadmap Preview (Images, PDF, Design, Career, Files, Business, Social, Media)
  if (!meta.isImplemented) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6 lg:px-8">
        <section className="hub-hero relative mb-8 overflow-hidden rounded-2xl p-6 sm:p-8">
          <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl space-y-3">
              <div className="flex items-center gap-2 text-xs">
                <span className="rounded-md border border-[var(--edge-strong)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[11px] font-bold text-[var(--ink)]">
                  {meta.indexLabel.split('/')[0].trim()}
                </span>
                <span className="rounded-full bg-[var(--surface)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--cat)]">
                  {lang === 'th' ? meta.phaseLabelTh : meta.phaseLabelEn}
                </span>
              </div>
              <h1 className="text-3xl font-extrabold tracking-[-0.03em] text-[var(--ink)] sm:text-4xl">
                {lang === 'th' ? meta.nameTh : meta.nameEn}
              </h1>
              <p className="text-sm leading-relaxed text-[var(--ink-2)]">
                {lang === 'th' ? meta.subtitleTh : meta.subtitleEn}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <span className="inline-flex items-center rounded-lg bg-[var(--ink)] px-3 py-1 text-xs font-bold text-[var(--paper)]">
                  {t(
                    `รายการต้นทาง ${upcomingItems.length} เครื่องมือ (พร้อมสร้างในเฟสถัดไป)`,
                    `${upcomingItems.length} upstream tools queued for next phase`
                  )}
                </span>
              </div>
            </div>

            <div className="w-full lg:w-80">
              <div className="relative flex items-center">
                <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-[var(--ink-3)]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t(
                    `ค้นหารายการใน ${meta.shortTh}...`,
                    `Filter ${meta.nameEn} roadmap...`
                  )}
                  className="jk-input w-full rounded-xl py-2.5 pr-10 pl-10 text-sm"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Quick Jump to Live Hubs */}
        <section className="jk-card mb-6 flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="flex items-center gap-2 text-xs text-[var(--ink-2)]">
            <Sparkles className="h-4 w-4 text-[var(--cat)]" />
            <span>
              {t(
                'หมวดนี้ถูกดึงรายการไว้ครบแล้วและรอสร้างในเฟสถัดไป — ลองใช้งาน 5 หมวดที่เปิดครบ 368 เครื่องมือแล้วได้เลย:',
                'Catalog synced! Meanwhile explore the 5 live hubs (368 ready tools):'
              )}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(['data', 'developer', 'text', 'utilities', 'security'] as const).map(
              (h) => (
                <Link
                  key={h}
                  href={HUB_META[h].path}
                  className="jk-btn-secondary rounded-lg px-2.5 py-1 text-xs font-semibold hover:text-[var(--ink)]"
                >
                  {lang === 'th' ? HUB_META[h].shortTh : HUB_META[h].shortEn}
                </Link>
              )
            )}
          </div>
        </section>

        {/* Roadmap Catalog Grid */}
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filteredUpcoming.map((item) => (
            <div
              key={item.slug}
              className="jk-card flex flex-col justify-between p-4 opacity-90"
            >
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="rounded-md bg-[var(--surface-2)] px-2 py-0.5 font-mono text-[10px] text-[var(--ink-3)]">
                    {item.slug}
                  </span>
                  <span className="rounded-full border border-[var(--cat)]/35 bg-[var(--cat)]/12 px-2 py-0.5 text-[10px] font-semibold text-[var(--cat)]">
                    {t('เฟสถัดไป', 'Planned')}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-[var(--ink)]">
                  {lang === 'th' ? item.nameTh : item.name}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[var(--ink-3)]">
                  {lang === 'th' ? item.descriptionTh : item.description}
                </p>
              </div>
            </div>
          ))}
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6 lg:px-8">
      {/* JellyKit-Inspired Tinted Hero Banner */}
      <section className="hub-hero relative mb-8 overflow-hidden rounded-2xl p-6 sm:p-8">
        <HeroWatermarkIcon
          className="pointer-events-none absolute -right-4 -bottom-6 h-44 w-44 opacity-[0.08]"
          aria-hidden="true"
        />

        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl space-y-3">
            <div className="flex items-center gap-2 text-xs">
              <span className="rounded-md border border-[var(--edge-strong)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[11px] font-bold text-[var(--ink)]">
                {meta.indexLabel.split('/')[0].trim()}
              </span>
              <span className="font-medium text-[var(--ink-2)]">
                {t('หมวดหมู่', 'Category')}
              </span>
            </div>

            <h1 className="text-3xl font-extrabold tracking-[-0.03em] text-[var(--ink)] sm:text-4xl">
              {lang === 'th' ? meta.nameTh : meta.nameEn}
            </h1>

            <p className="text-sm leading-relaxed text-[var(--ink-2)]">
              {lang === 'th' ? meta.subtitleTh : meta.subtitleEn}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <span className="inline-flex items-center rounded-lg bg-[var(--ink)] px-3 py-1 text-xs font-bold text-[var(--paper)]">
                {t(
                  `ครบทั้ง ${hubTools.length} เครื่องมือ`,
                  `${hubTools.length} tools ready`
                )}
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-2)]">
                <span className="h-2 w-2 rounded-full bg-[var(--mint)]" />
                {t('ทุกอย่างประมวลผลในเครื่อง', 'Everything runs locally')}
              </span>
            </div>
          </div>

          {/* Search Input */}
          <div className="w-full lg:w-80">
            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-[var(--ink-3)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t(
                  `ค้นหาใน ${hubTools.length} เครื่องมือ...`,
                  `Filter ${hubTools.length} tools...`
                )}
                className="jk-input w-full rounded-xl py-2.5 pr-20 pl-10 text-sm"
                aria-label="Filter tools"
              />
              <div className="absolute right-2.5 flex items-center gap-1.5">
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="rounded-md p-1 text-[var(--ink-3)] hover:bg-[var(--hover)] hover:text-[var(--ink)]"
                    aria-label="Clear search"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={openCommandPalette}
                  className="rounded border border-[var(--edge)] bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--ink-3)] hover:border-[var(--edge-strong)] hover:text-[var(--ink)]"
                  title="Ctrl+K"
                >
                  Ctrl+K
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Highlight Strip */}
      {activeTab === 'all' &&
        !searchQuery &&
        selectedCategory === 'All' &&
        featuredTools.length > 0 && (
          <section className="mb-8">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-extrabold tracking-tight text-[var(--ink)]">
                {t('เครื่องมือแนะนำ (Featured)', 'Featured')}
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {featuredTools.map((tool) => (
                <Link
                  key={tool.id}
                  href={getToolHref(tool)}
                  className="jk-card jk-card-interactive group overflow-hidden"
                >
                  <div className="hub-featured-strip flex items-center justify-between px-4 py-2 text-[11px] font-semibold text-[var(--ink-2)]">
                    <span>{meta.nameEn}</span>
                    <span className="text-[var(--ink-3)]">
                      {t('แนะนำ', 'Featured')}
                    </span>
                  </div>
                  <div className="p-4">
                    <div className="text-sm font-bold text-[var(--ink)]">
                      {getToolTitle(tool, lang)}
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-[var(--ink-3)]">
                      {getToolDescription(tool, lang)}
                    </p>
                    <div className="mt-3 flex items-center justify-end text-xs font-semibold text-[var(--ink-2)] group-hover:text-[var(--cat)]">
                      <span>{t('เปิดใช้งาน', 'Open')}</span>
                      <ArrowRight className="ml-1 h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

      {/* Tabs + Category Filters Bar */}
      <section className="mb-5 flex flex-col gap-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--edge)] pb-3">
          <div className="inline-flex items-center rounded-xl border border-[var(--edge)] bg-[var(--surface)] p-1">
            <button
              type="button"
              onClick={() => setActiveTab('all')}
              style={
                activeTab === 'all'
                  ? { backgroundColor: 'var(--cat)', color: 'var(--on-cat)' }
                  : undefined
              }
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === 'all'
                  ? ''
                  : 'text-[var(--ink-2)] hover:text-[var(--ink)]'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              {t('ทั้งหมด', 'All')}
              <span
                className={`rounded-md px-1.5 font-mono text-[10px] ${
                  activeTab === 'all'
                    ? 'bg-black/15 text-[var(--on-cat)]'
                    : 'bg-[var(--surface-2)] text-[var(--ink-3)]'
                }`}
              >
                {hubTools.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('favorites')}
              style={
                activeTab === 'favorites'
                  ? { backgroundColor: 'var(--cat)', color: 'var(--on-cat)' }
                  : undefined
              }
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === 'favorites'
                  ? ''
                  : 'text-[var(--ink-2)] hover:text-[var(--ink)]'
              }`}
            >
              <Star
                className={`h-3.5 w-3.5 ${
                  activeTab === 'favorites' ? 'fill-current' : ''
                }`}
              />
              {t('รายการโปรด', 'Favorites')}
              <span
                className={`rounded-md px-1.5 font-mono text-[10px] ${
                  activeTab === 'favorites'
                    ? 'bg-black/15 text-[var(--on-cat)]'
                    : 'bg-[var(--surface-2)] text-[var(--ink-3)]'
                }`}
              >
                {favoritesCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('recent')}
              style={
                activeTab === 'recent'
                  ? { backgroundColor: 'var(--cat)', color: 'var(--on-cat)' }
                  : undefined
              }
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === 'recent'
                  ? ''
                  : 'text-[var(--ink-2)] hover:text-[var(--ink)]'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              {t('ใช้งานล่าสุด', 'Recent')}
              <span
                className={`rounded-md px-1.5 font-mono text-[10px] ${
                  activeTab === 'recent'
                    ? 'bg-black/15 text-[var(--on-cat)]'
                    : 'bg-[var(--surface-2)] text-[var(--ink-3)]'
                }`}
              >
                {recentToolsCount}
              </span>
            </button>
          </div>

          {activeTab === 'recent' && recentToolsCount > 0 && (
            <button
              type="button"
              onClick={clearRecent}
              className="jk-btn-secondary inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium hover:border-[var(--danger)]/50 hover:text-[var(--danger)]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {t('ล้างประวัติ', 'Clear Recent')}
            </button>
          )}
        </div>

        <CategoryFilter
          categories={categories}
          selected={selectedCategory}
          onSelect={setSelectedCategory}
          counts={categoryCounts}
        />
      </section>

      {/* Tool Grid */}
      {visibleTools.length > 0 ? (
        <section
          className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-3"
          aria-label="Tools grid"
        >
          {visibleTools.map((tool) => (
            <ToolCard
              key={tool.id}
              tool={tool}
              isFavorite={isFavorite(tool.slug)}
              onToggleFavorite={toggleFavorite}
            />
          ))}
        </section>
      ) : (
        <section className="jk-card flex flex-col items-center justify-center border-dashed px-6 py-16 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--surface-2)] text-[var(--ink-3)]">
            {activeTab === 'favorites' ? (
              <Star className="h-6 w-6" />
            ) : activeTab === 'recent' ? (
              <Clock className="h-6 w-6" />
            ) : (
              <Search className="h-6 w-6" />
            )}
          </div>
          <h3 className="text-base font-bold text-[var(--ink)]">
            {activeTab === 'favorites' && favoritesCount === 0
              ? t('ยังไม่มีรายการโปรดในหมวดนี้', 'No favorites yet')
              : activeTab === 'recent' && recentToolsCount === 0
                ? t('ยังไม่มีประวัติการใช้งานล่าสุด', 'No recent tools yet')
                : t('ไม่พบเครื่องมือที่ค้นหา', 'No matching tools')}
          </h3>
          {(searchQuery || selectedCategory !== 'All' || activeTab !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
                setActiveTab('all');
              }}
              className="jk-btn-primary mt-4 rounded-xl px-4 py-2 text-xs"
            >
              {t('แสดงเครื่องมือทั้งหมด', 'Show All Tools')}
            </button>
          )}
        </section>
      )}
    </div>
  );
}
