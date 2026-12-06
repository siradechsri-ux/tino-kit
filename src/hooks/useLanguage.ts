'use client';

import { useCallback, useEffect, useSyncExternalStore } from 'react';

export type Language = 'th' | 'en';

const LANG_KEY = 'data-tools-hub:lang';
const LANG_EVENT = 'data-tools-hub:lang-change';

function subscribeLang(onChange: () => void) {
  const handleStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === LANG_KEY) onChange();
  };
  window.addEventListener('storage', handleStorage);
  window.addEventListener(LANG_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', handleStorage);
    window.removeEventListener(LANG_EVENT, onChange);
  };
}

function getLangSnapshot(): Language {
  try {
    const saved = window.localStorage.getItem(LANG_KEY);
    return saved === 'en' ? 'en' : 'th';
  } catch {
    return 'th';
  }
}

export function useLanguage() {
  const lang = useSyncExternalStore<Language>(
    subscribeLang,
    getLangSnapshot,
    () => 'th'
  );

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next: Language) => {
    try {
      window.localStorage.setItem(LANG_KEY, next);
      document.documentElement.lang = next;
      window.dispatchEvent(new CustomEvent(LANG_EVENT));
    } catch {
      document.documentElement.lang = next;
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === 'th' ? 'en' : 'th');
  }, [lang, setLang]);

  const t = useCallback(
    (th: string, en: string) => (lang === 'th' ? th : en),
    [lang]
  );

  return { lang, setLang, toggleLang, t };
}
