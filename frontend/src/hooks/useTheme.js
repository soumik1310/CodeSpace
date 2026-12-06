import { useCallback, useSyncExternalStore } from 'react';

const KEY = 'codespace-theme';
const LIGHT = 'codespace';
const DARK = 'codespace-dark';

const read = () => document.documentElement.getAttribute('data-theme') || LIGHT;

// <html data-theme> is the single source of truth, so every component stays in sync
const subscribe = (cb) => {
  const observer = new MutationObserver(cb);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
};

export default function useTheme() {
  const theme = useSyncExternalStore(subscribe, read, () => LIGHT);

  const toggle = useCallback(() => {
    const next = read() === DARK ? LIGHT : DARK;
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem(KEY, next); } catch { /* storage unavailable */ }
  }, []);

  return { theme, isDark: theme === DARK, toggle };
}
