'use client';

import { useCallback, useMemo, useSyncExternalStore } from 'react';

const SYNC_EVENT = 'data-tools-hub:local-storage';

const noopSubscribe = () => () => {};

function useIsHydrated(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );
}

export function useLocalStorage<T>(
  key: string,
  initialValue: T
): [T, (value: T | ((prev: T) => T)) => void, boolean] {
  const isHydrated = useIsHydrated();

  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      const handleStorage = (event: StorageEvent) => {
        if (event.key === null || event.key === key) {
          onStoreChange();
        }
      };

      const handleCustomSync = (event: Event) => {
        const customEvent = event as CustomEvent<{ key: string }>;
        if (!customEvent.detail?.key || customEvent.detail.key === key) {
          onStoreChange();
        }
      };

      window.addEventListener('storage', handleStorage);
      window.addEventListener(SYNC_EVENT, handleCustomSync);
      return () => {
        window.removeEventListener('storage', handleStorage);
        window.removeEventListener(SYNC_EVENT, handleCustomSync);
      };
    },
    [key]
  );

  const getSnapshot = useCallback((): string | null => {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }, [key]);

  const rawValue = useSyncExternalStore(
    subscribe,
    getSnapshot,
    () => null
  );

  const storedValue = useMemo<T>(() => {
    if (rawValue === null) return initialValue;
    try {
      return JSON.parse(rawValue) as T;
    } catch {
      return initialValue;
    }
  }, [rawValue, initialValue]);

  const setValue = useCallback(
    (value: T | ((prev: T) => T)) => {
      if (typeof window === 'undefined') return;
      try {
        const currentRaw = window.localStorage.getItem(key);
        const currentValue =
          currentRaw !== null ? (JSON.parse(currentRaw) as T) : initialValue;
        const nextValue =
          value instanceof Function ? value(currentValue) : value;

        window.localStorage.setItem(key, JSON.stringify(nextValue));
        window.dispatchEvent(
          new CustomEvent(SYNC_EVENT, { detail: { key } })
        );
      } catch {
        // Ignore quota or private-mode errors gracefully
      }
    },
    [key, initialValue]
  );

  return [storedValue, setValue, isHydrated];
}

export interface RecentToolMeta {
  lastOpened: number;
  count: number;
  hub?: string;
}

export interface RecentFileEntry {
  id: string;
  name: string;
  size: number;
  mime: string;
  kindTh: string;
  kindEn: string;
  openedAt: number;
  suggestedHref?: string;
}

const EMPTY_STRING_ARRAY: string[] = [];
const EMPTY_RECENT_META: Record<string, RecentToolMeta> = {};
const EMPTY_RECENT_FILES: RecentFileEntry[] = [];

const FAVORITES_KEY = 'data-tools-hub:favorites';
const RECENT_KEY = 'data-tools-hub:recent';
const RECENT_META_KEY = 'data-tools-hub:recent-meta';
const RECENT_FILES_KEY = 'data-tools-hub:recent-files';
const TRACK_RECENT_FILES_KEY = 'data-tools-hub:track-recent-files';
const SIDEBAR_COLLAPSED_KEY = 'data-tools-hub:sidebar-collapsed';

const MAX_RECENT_ITEMS = 30;
const MAX_RECENT_FILES = 16;

export function useToolPreferences() {
  const [favorites, setFavorites, favoritesHydrated] = useLocalStorage<
    string[]
  >(FAVORITES_KEY, EMPTY_STRING_ARRAY);

  const [recentTools, setRecentTools, recentHydrated] = useLocalStorage<
    string[]
  >(RECENT_KEY, EMPTY_STRING_ARRAY);

  const [recentMeta, setRecentMeta] = useLocalStorage<
    Record<string, RecentToolMeta>
  >(RECENT_META_KEY, EMPTY_RECENT_META);

  const [recentFiles, setRecentFiles] = useLocalStorage<RecentFileEntry[]>(
    RECENT_FILES_KEY,
    EMPTY_RECENT_FILES
  );

  const [trackRecentFiles, setTrackRecentFiles] = useLocalStorage<boolean>(
    TRACK_RECENT_FILES_KEY,
    true
  );

  const [sidebarCollapsed, setSidebarCollapsed] = useLocalStorage<boolean>(
    SIDEBAR_COLLAPSED_KEY,
    false
  );

  const toggleFavorite = useCallback(
    (slug: string) => {
      setFavorites((prev) =>
        prev.includes(slug)
          ? prev.filter((item) => item !== slug)
          : [slug, ...prev]
      );
    },
    [setFavorites]
  );

  const isFavorite = useCallback(
    (slug: string) => favorites.includes(slug),
    [favorites]
  );

  const recordRecent = useCallback(
    (slug: string, hub?: string) => {
      setRecentTools((prev) => {
        const filtered = prev.filter((item) => item !== slug);
        return [slug, ...filtered].slice(0, MAX_RECENT_ITEMS);
      });
      setRecentMeta((prev) => {
        const existing = prev[slug];
        const now = Date.now();
        // Avoid double-increment within 2 seconds (e.g. StrictMode double mount)
        if (existing && now - existing.lastOpened < 2000) {
          return prev;
        }
        return {
          ...prev,
          [slug]: {
            lastOpened: now,
            count: (existing?.count ?? 0) + 1,
            hub: hub ?? existing?.hub,
          },
        };
      });
    },
    [setRecentTools, setRecentMeta]
  );

  const recordRecentFile = useCallback(
    (entry: Omit<RecentFileEntry, 'id' | 'openedAt'>) => {
      if (!trackRecentFiles) return;
      const now = Date.now();
      setRecentFiles((prev) => {
        const deduped = prev.filter(
          (item) => !(item.name === entry.name && item.size === entry.size)
        );
        return [
          {
            ...entry,
            id: `${now}-${Math.random().toString(36).slice(2, 7)}`,
            openedAt: now,
          },
          ...deduped,
        ].slice(0, MAX_RECENT_FILES);
      });
    },
    [setRecentFiles, trackRecentFiles]
  );

  const clearRecent = useCallback(() => {
    setRecentTools([]);
    setRecentMeta({});
  }, [setRecentTools, setRecentMeta]);

  const clearFavorites = useCallback(() => {
    setFavorites([]);
  }, [setFavorites]);

  const clearRecentFiles = useCallback(() => {
    setRecentFiles([]);
  }, [setRecentFiles]);

  const clearAllLocalData = useCallback(() => {
    if (typeof window === 'undefined') return;
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < window.localStorage.length; i++) {
        const k = window.localStorage.key(i);
        if (k && (k.startsWith('data-tools-hub:') || k.startsWith('tino-kit:'))) {
          keysToRemove.push(k);
        }
      }
      keysToRemove.forEach((k) => window.localStorage.removeItem(k));
      window.dispatchEvent(new CustomEvent(SYNC_EVENT, { detail: { key: '' } }));
    } catch {
      // ignore
    }
  }, []);

  return {
    favorites,
    recentTools,
    recentMeta,
    recentFiles,
    trackRecentFiles,
    setTrackRecentFiles,
    sidebarCollapsed,
    setSidebarCollapsed,
    toggleFavorite,
    isFavorite,
    recordRecent,
    recordRecentFile,
    clearRecent,
    clearFavorites,
    clearRecentFiles,
    clearAllLocalData,
    isHydrated: favoritesHydrated && recentHydrated,
  };
}
