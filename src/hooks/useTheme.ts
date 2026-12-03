import { useCallback, useEffect, useState } from 'react';
import { ThemePreference } from '../utils/sanitizers';

const THEME_STORAGE_KEY = 'escrituraflow_theme_v1';

function getInitialThemePref(): ThemePreference {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore storage errors
  }
  return 'system';
}

function getSystemDark(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function useTheme(
  syncedThemePref?: ThemePreference,
  onPersistTheme?: (next: ThemePreference) => void
) {
  const [themePref, setThemePref] = useState<ThemePreference>(getInitialThemePref);
  const [systemDark, setSystemDark] = useState<boolean>(getSystemDark);

  useEffect(() => {
    if (syncedThemePref) {
      setThemePref(syncedThemePref);
      try {
        if (syncedThemePref === 'system') {
          localStorage.removeItem(THEME_STORAGE_KEY);
        } else {
          localStorage.setItem(THEME_STORAGE_KEY, syncedThemePref);
        }
      } catch {
        // ignore
      }
    }
  }, [syncedThemePref]);

  const isDark = themePref === 'system' ? systemDark : themePref === 'dark';

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const listener = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', listener);
    return () => mq.removeEventListener('change', listener);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  const toggleTheme = useCallback(() => {
    const nextTheme: ThemePreference = isDark ? 'light' : 'dark';
    setThemePref(nextTheme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {
      // ignore
    }
    onPersistTheme?.(nextTheme);
  }, [isDark, onPersistTheme]);

  return { themePref, isDark, toggleTheme };
}
