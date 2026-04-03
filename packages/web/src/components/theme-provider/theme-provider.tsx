"use client";

import { createContext, useContext, useEffect, useState, type PropsWithChildren } from "react";

import { resolveThemeById } from "../../lib/theme";

interface ThemeContextValue {
  themeId: string;
  setThemeId: (themeId: string) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function applyTheme(themeId: string): void {
  const theme = resolveThemeById(themeId);
  const root = document.documentElement;

  root.dataset.theme = theme.id;

  for (const [key, value] of Object.entries(theme.variables)) {
    root.style.setProperty(key, value);
  }
}

export function ThemeProvider({ children }: PropsWithChildren) {
  const [themeId, setThemeId] = useState("default");

  useEffect(() => {
    const storedTheme = window.localStorage.getItem("erp-theme");

    if (storedTheme) {
      setThemeId(resolveThemeById(storedTheme).id);
    }
  }, []);

  useEffect(() => {
    applyTheme(themeId);
    window.localStorage.setItem("erp-theme", themeId);
  }, [themeId]);

  return <ThemeContext.Provider value={{ themeId, setThemeId }}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error("useTheme must be used inside ThemeProvider");
  }

  return context;
}

