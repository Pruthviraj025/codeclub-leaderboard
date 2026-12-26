import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { flushSync } from 'react-dom';

const ThemeContext = createContext({
  theme: 'light',
  isDark: false,
  toggleTheme: () => {},
  setTheme: () => {},
  snowSpeed: 1,
  setSnowSpeed: () => {}
});

const THEME_STORAGE_KEY = 'cc_theme';
const SNOW_SPEED_STORAGE_KEY = 'cc_snow_speed';

function applyThemeToDOM(nextTheme) {
  const root = document.documentElement;
  root.setAttribute('data-theme', nextTheme);
  if (nextTheme === 'light') {
    root.classList.add('theme-light');
    root.classList.remove('theme-dark');
    document.body.classList.add('theme-light');
    document.body.classList.remove('theme-dark');
  } else {
    root.classList.add('theme-dark');
    root.classList.remove('theme-light');
    document.body.classList.add('theme-dark');
    document.body.classList.remove('theme-light');
  }
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => {
    try {
      localStorage.removeItem(THEME_STORAGE_KEY);
      const saved = sessionStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') {
        return saved;
      }
    } catch {
      // Ignore storage read errors
    }
    return 'light';
  });

  useEffect(() => {
    try {
      sessionStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore
    }

    applyThemeToDOM(theme);
  }, [theme]);

  const setTheme = useCallback((newTheme) => {
    if (newTheme === 'light' || newTheme === 'dark') {
      setThemeState(newTheme);
    }
  }, []);

  const toggleTheme = useCallback((event) => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (
      typeof document === 'undefined' ||
      typeof document.startViewTransition !== 'function' ||
      prefersReducedMotion
    ) {
      setThemeState(nextTheme);
      return;
    }

    let x = window.innerWidth / 2;
    let y = window.innerHeight / 2;
    if (event?.currentTarget && typeof event.currentTarget.getBoundingClientRect === 'function') {
      const rect = event.currentTarget.getBoundingClientRect();
      x = rect.left + rect.width / 2;
      y = rect.top + rect.height / 2;
    } else if (typeof event?.clientX === 'number' && typeof event?.clientY === 'number' && (event.clientX !== 0 || event.clientY !== 0)) {
      x = event.clientX;
      y = event.clientY;
    }

    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const root = document.documentElement;
    const isToLight = nextTheme === 'light';
    const iconEl = event?.currentTarget?.querySelector?.('.theme-icon-morph') || null;
    if (iconEl) {
      iconEl.style.viewTransitionName = 'theme-toggle-icon';
    }

    root.style.setProperty('--theme-x', `${x}px`);
    root.style.setProperty('--theme-y', `${y}px`);
    root.style.setProperty('--theme-r', `${endRadius}px`);
    root.classList.add('theme-transitioning');
    root.classList.add(isToLight ? 'theme-transition-to-light' : 'theme-transition-to-dark');

    const transition = document.startViewTransition(() => {
      flushSync(() => {
        setThemeState(nextTheme);
      });
      applyThemeToDOM(nextTheme);
    });

    transition.finished.finally(() => {
      root.classList.remove(
        'theme-transitioning',
        'theme-transition-to-light',
        'theme-transition-to-dark'
      );
      if (iconEl) {
        iconEl.style.viewTransitionName = '';
      }
    });
  }, [theme]);

  const [snowSpeed, setSnowSpeedState] = useState(() => {
    try {
      const saved = parseFloat(localStorage.getItem(SNOW_SPEED_STORAGE_KEY));
      if (Number.isFinite(saved) && saved >= 0 && saved <= 3) {
        return saved;
      }
    } catch {
      // Ignore storage read errors
    }
    return 1;
  });

  const setSnowSpeed = useCallback((nextSpeed) => {
    const val = Math.max(0, Math.min(3, Number(nextSpeed)));
    if (!Number.isFinite(val)) return;
    setSnowSpeedState(val);
    try {
      localStorage.setItem(SNOW_SPEED_STORAGE_KEY, String(val));
    } catch {
      // Ignore
    }
  }, []);

  const value = useMemo(() => ({
    theme,
    isDark: theme === 'dark',
    toggleTheme,
    setTheme,
    snowSpeed,
    setSnowSpeed
  }), [theme, toggleTheme, setTheme, snowSpeed, setSnowSpeed]);

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}

