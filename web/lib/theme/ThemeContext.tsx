"use client";

import React, { createContext, useContext, useEffect, useState, useMemo } from "react";

export type ThemeMode = "light" | "dark" | "system";

export interface ThemeColors {
  background: string;
  gradient: [string, string];
  surface: string;
  surfaceAlt: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  separator: string;
  icon: string;
  tabBar: string;
  tabInactive: string;
  overlay: string;
}

export const DARK_COLORS: ThemeColors = {
  background: "#14100E",
  gradient: ["#181310", "#14100E"],
  surface: "#211A16",
  surfaceAlt: "#2C231E",
  text: "#F5EFE6",
  textSecondary: "#C5B6A6",
  textMuted: "#8E7D70",
  border: "#3A2E27",
  separator: "#3A2E27",
  icon: "#F5EFE6",
  tabBar: "#1D1713",
  tabInactive: "#8E7D70",
  overlay: "rgba(12,9,7,0.76)",
};

export const LIGHT_COLORS: ThemeColors = {
  background: "#FBF8F3",
  gradient: ["#FBF8F3", "#EFE7DA"],
  surface: "#FFFDF9",
  surfaceAlt: "#EFE7DA",
  text: "#221814",
  textSecondary: "#6B5B51",
  textMuted: "#9A8A7E",
  border: "#E2D6C5",
  separator: "#E2D6C5",
  icon: "#221814",
  tabBar: "#FFFDF9",
  tabInactive: "#8E7D70",
  overlay: "rgba(24,17,13,0.56)",
};

interface ThemeContextType {
  theme: ThemeMode;
  resolvedTheme: "light" | "dark";
  isDark: boolean;
  colors: ThemeColors;
  setTheme: (mode: ThemeMode) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const THEME_STORAGE_KEY = "everbond-theme";

function getSystemTheme(): "light" | "dark" {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>("system");
  const [systemTheme, setSystemTheme] = useState<"light" | "dark">("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(THEME_STORAGE_KEY) as ThemeMode | null;
      if (stored === "light" || stored === "dark" || stored === "system") {
        setThemeState(stored);
      }
    } catch {}

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    setSystemTheme(mediaQuery.matches ? "dark" : "light");

    const handler = (e: MediaQueryListEvent) => {
      setSystemTheme(e.matches ? "dark" : "light");
    };

    mediaQuery.addEventListener("change", handler);
    setMounted(true);
    return () => mediaQuery.removeEventListener("change", handler);
  }, []);

  const resolvedTheme = useMemo(() => {
    if (!mounted) {
      if (typeof document !== "undefined" && document.documentElement.classList.contains("dark")) {
        return "dark";
      }
    }
    if (theme === "system") return systemTheme;
    return theme;
  }, [theme, systemTheme, mounted]);

  useEffect(() => {
    if (!mounted) return;
    const root = document.documentElement;
    if (resolvedTheme === "dark") {
      root.classList.add("dark");
      root.setAttribute("data-theme", "dark");
    } else {
      root.classList.remove("dark");
      root.setAttribute("data-theme", "light");
    }
  }, [resolvedTheme, mounted]);

  const setTheme = (mode: ThemeMode) => {
    setThemeState(mode);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, mode);
    } catch {}
  };

  const isDark = resolvedTheme === "dark";
  const colors = isDark ? DARK_COLORS : LIGHT_COLORS;

  const toggleTheme = () => {
    setTheme(isDark ? "light" : "dark");
  };

  const value = useMemo(
    () => ({
      theme,
      resolvedTheme,
      isDark,
      colors,
      setTheme,
      toggleTheme,
    }),
    [theme, resolvedTheme, isDark, colors],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextType {
  const context = useContext(ThemeContext);
  if (!context) {
    // Fallback for SSR or non-wrapped usages
    return {
      theme: "system",
      resolvedTheme: "light",
      isDark: false,
      colors: LIGHT_COLORS,
      setTheme: () => {},
      toggleTheme: () => {},
    };
  }
  return context;
}

/**
 * Inline script to run before React hydration to prevent flash of wrong theme (FOUC).
 */
export const antiFoucScript = `
(function() {
  try {
    var stored = localStorage.getItem("${THEME_STORAGE_KEY}");
    var prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    var isDark = stored === "dark" || (stored !== "light" && prefersDark);
    if (isDark) {
      document.documentElement.classList.add("dark");
      document.documentElement.setAttribute("data-theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      document.documentElement.setAttribute("data-theme", "light");
    }
  } catch (e) {}
})();
`;
