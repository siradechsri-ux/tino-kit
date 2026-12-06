'use client';

import { useMemo, useState } from 'react';
import { Search, Star, Trash2 } from 'lucide-react';
import {
  getToolBySlug,
  toolsRegistry,
} from '@/data/toolsRegistry';
import type { ToolHub } from '@/types/tool';
import { useLanguage } from '@/hooks/useLanguage';
import { useToolPreferences } from '@/hooks/useLocalStorage';
import { ToolCard } from '@/components/dashboard/ToolCard';

const STARTER_PICKS: Array<[ToolHub, string]> = [
  ['data', 'json-formatter'],
  ['data', 'csv-studio'],
  ['developer', 'regex-tester'],
  ['text', 'markdown-editor'],
  ['utilities', 'qr-generator'],
  ['security', 'password-generator'],
];

export function FavoritesPageClient() {
  const { t } = useLanguage();
  const { favorites, toggleFavorite, clearFavorites, isHydrated } =
    useToolPreferences();
  const [query, setQuery] = useState('');

  const favoriteTools = useMemo(() => {
    if (!isHydrated) return [];
    const seen = new Set<string>();
    return favorites
      .map((slug) => toolsRegistry.find((item) => item.slug === slug))
      .filter((item): item is NonNullable<typeof item> => {
        if (!item || seen.has(item.slug)) return false;
        seen.add(item.slug);
        return true;
      });
  }, [favorites, isHydrated]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return favoriteTools;
    return favoriteTools.filter(
      (tool) =>
        tool.name.toLowerCase().includes(q) ||
        tool.englishName.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        tool.englishDescription.toLowerCase().includes(q) ||
        tool.slug.toLowerCase().includes(q)
    );
  }, [favoriteTools, query]);

  const starterTools = useMemo(
    () =>
      STARTER_PICKS.map(([hub, slug]) => getToolBySlug(slug, hub)).filter(
        (x): x is NonNullable<typeof x> => Boolean(x)
      ),
    []
  );

  return (
    <div className="mx-auto max-w-6xl space-y-7 px-4 py-7 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-3)]">
            {t('คลังส่วนตัว · รายการโปรด', 'Library · Favorites')}
          </p>
          <h1 className="mt-1 flex items-center gap-2.5 text-3xl font-extrabold tracking-tight text-[var(--ink)]">
            <Star className="h-7 w-7 fill-[#f2c14e] text-[#f2c14e]" />
            {t('รายการโปรดของคุณ (Favorites)', 'Your Favorite Tools')}
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-2)]">
            {t(
              'รวมเครื่องมือทั้งหมดที่คุณปักหมุดรูปดาว ★ จากทุกหมวดหมู่ไว้ในที่เดียว',
              'All tools you pinned with ★ across every hub in one place.'
            )}
          </p>
        </div>

        {favoriteTools.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-3)]" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('กรองรายการโปรด...', 'Filter favorites...')}
                className="jk-input rounded-xl py-2 pl-8 pr-3 text-xs"
              />
            </div>
            <button
              type="button"
              onClick={clearFavorites}
              className="jk-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {t('ล้างรายการโปรด', 'Clear favorites')}
            </button>
          </div>
        )}
      </div>

      {favoriteTools.length === 0 ? (
        <div className="space-y-6">
          <div className="jk-card p-8 text-center">
            <Star className="mx-auto mb-3 h-9 w-9 text-[#f2c14e]" />
            <h2 className="text-base font-bold text-[var(--ink)]">
              {t('ยังไม่มีเครื่องมือในรายการโปรด', 'No favorite tools pinned yet')}
            </h2>
            <p className="mx-auto mt-1 max-w-md text-xs text-[var(--ink-3)]">
              {t(
                'กดปุ่มรูปดาว ★ บนเครื่องมือที่คุณใช้งานบ่อยเพื่อเก็บไว้เข้าถึงเร็วขึ้น หรือลองปักหมุดจากเครื่องมือแนะนำด้านล่าง',
                'Tap the star ★ on any tool to keep it pinned here, or start with our recommended picks below.'
              )}
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-bold text-[var(--ink)]">
              {t('เครื่องมือแนะนำสำหรับเริ่มต้น', 'Recommended starter tools')}
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {starterTools.map((tool) => (
                <ToolCard
                  key={tool.id}
                  tool={tool}
                  isFavorite={favorites.includes(tool.slug)}
                  onToggleFavorite={toggleFavorite}
                />
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((tool) => (
            <ToolCard
              key={tool.id}
              tool={tool}
              isFavorite
              onToggleFavorite={toggleFavorite}
            />
          ))}
        </div>
      )}
    </div>
  );
}
