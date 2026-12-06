'use client';

import { useCallback, useEffect, useSyncExternalStore } from 'react';

export type ThemePreference = 'dark' | 'light' | 'system';
export type ResolvedTheme = 'dark' | 'light';

const THEME_KEY = 'data-tools-hub:theme';
const THEME_EVENT = 'data-tools-hub:theme-change';

function subscribeTheme(onChange: () => void) {
  const handleStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === THEME_KEY) onChange();
  };
  const mql = window.matchMedia('(prefers-color-scheme: dark)');
  window.addEventListener('storage', handleStorage);
  window.addEventListener(THEME_EVENT, onChange);
  mql.addEventListener('change', onChange);
  return () => {
    window.removeEventListener('storage', handleStorage);
    window.removeEventListener(THEME_EVENT, onChange);
    mql.removeEventListener('change', onChange);
  };
}

function getPreferenceSnapshot(): ThemePreference {
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark' || saved === 'system') {
      return saved;
    }
    return 'dark';
  } catch {
    return 'dark';
  }
}

function getResolvedSnapshot(): ResolvedTheme {
  const pref = getPreferenceSnapshot();
  if (pref === 'light' || pref === 'dark') return pref;
  try {
    return window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  } catch {
    return 'dark';
  }
}

export function useTheme() {
  const preference = useSyncExternalStore<ThemePreference>(
    subscribeTheme,
    getPreferenceSnapshot,
    () => 'dark'
  );

  const theme = useSyncExternalStore<ResolvedTheme>(
    subscribeTheme,
    getResolvedSnapshot,
    () => 'dark'
  );

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const setTheme = useCallback((next: ThemePreference) => {
    try {
      window.localStorage.setItem(THEME_KEY, next);
      const resolved: ResolvedTheme =
        next === 'system'
          ? window.matchMedia('(prefers-color-scheme: dark)').matches
            ? 'dark'
            : 'light'
          : next;
      document.documentElement.setAttribute('data-theme', resolved);
      window.dispatchEvent(new CustomEvent(THEME_EVENT));
    } catch {
      document.documentElement.setAttribute(
        'data-theme',
        next === 'light' ? 'light' : 'dark'
      );
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  }, [theme, setTheme]);

  return { theme, preference, setTheme, toggleTheme };
}
