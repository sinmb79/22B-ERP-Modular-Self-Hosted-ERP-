export interface ThemeDefinition {
  id: string;
  label: string;
  description: string;
  variables: Record<string, string>;
}

export const themeCatalog: ThemeDefinition[] = [
  {
    id: "default",
    label: "Default",
    description: "Balanced teal shell for everyday ERP work.",
    variables: {
      "--background": "#f8fafc",
      "--surface": "#ffffff",
      "--surface-elevated": "#f1f5f9",
      "--foreground": "#0f172a",
      "--muted": "#64748b",
      "--primary": "#0f766e",
      "--primary-foreground": "#f8fafc",
      "--border": "#cbd5e1"
    }
  },
  {
    id: "warm",
    label: "Warm",
    description: "Amber-toned workspace for softer back-office workflows.",
    variables: {
      "--background": "#fffbeb",
      "--surface": "#fff7ed",
      "--surface-elevated": "#fde68a",
      "--foreground": "#7c2d12",
      "--muted": "#9a3412",
      "--primary": "#ea580c",
      "--primary-foreground": "#fff7ed",
      "--border": "#fdba74"
    }
  },
  {
    id: "modern",
    label: "Modern",
    description: "Cool violet surfaces with sharper contrast.",
    variables: {
      "--background": "#f5f3ff",
      "--surface": "#ffffff",
      "--surface-elevated": "#ede9fe",
      "--foreground": "#2e1065",
      "--muted": "#6d28d9",
      "--primary": "#4f46e5",
      "--primary-foreground": "#eef2ff",
      "--border": "#c4b5fd"
    }
  },
  {
    id: "classic",
    label: "Classic",
    description: "Golden paper-like palette inspired by ledgers.",
    variables: {
      "--background": "#fefce8",
      "--surface": "#fffbeb",
      "--surface-elevated": "#fef3c7",
      "--foreground": "#422006",
      "--muted": "#854d0e",
      "--primary": "#a16207",
      "--primary-foreground": "#fefce8",
      "--border": "#facc15"
    }
  },
  {
    id: "dark",
    label: "Dark",
    description: "Low-light cockpit for longer operating sessions.",
    variables: {
      "--background": "#020617",
      "--surface": "#0f172a",
      "--surface-elevated": "#1e293b",
      "--foreground": "#e2e8f0",
      "--muted": "#94a3b8",
      "--primary": "#38bdf8",
      "--primary-foreground": "#082f49",
      "--border": "#334155"
    }
  }
];

export function resolveThemeById(themeId: string): ThemeDefinition {
  const fallbackTheme = themeCatalog[0];

  if (!fallbackTheme) {
    throw new Error("Theme catalog is empty.");
  }

  return themeCatalog.find((theme) => theme.id === themeId) ?? fallbackTheme;
}
