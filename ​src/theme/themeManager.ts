import type { AccentColorId, ThemeModeId } from "../types/player";

export interface AccentPalette {
  id: AccentColorId;
  label: string;
  hex: string;
}

export const ACCENT_PALETTES: AccentPalette[] = [
  { id: "pure-white", label: "Pure White", hex: "#ffffff" },
  { id: "cobalt", label: "Cobalt", hex: "#60a5fa" },
  { id: "emerald", label: "Emerald", hex: "#34d399" },
  { id: "amber", label: "Amber", hex: "#fbbf24" },
  { id: "rose", label: "Rose", hex: "#fb7185" }
];

export function applyThemeToDocument(
  themeMode: ThemeModeId,
  accentColor: AccentColorId,
  compactMode: boolean,
  highContrast: boolean
): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const palette =
    ACCENT_PALETTES.find((p) => p.id === accentColor) ?? ACCENT_PALETTES[0];

  root.dataset.themeMode = themeMode;
  root.dataset.accentColor = accentColor;
  root.dataset.compactMode = compactMode ? "true" : "false";
  root.dataset.highContrast = highContrast ? "true" : "false";

  root.style.setProperty("--accent-primary", palette.hex);

  if (themeMode === "light") {
    root.style.setProperty("--bg-primary", "#f5f6f8");
    root.style.setProperty("--bg-surface", "#ffffff");
    root.style.setProperty("--bg-elevated", "#eceef2");
    root.style.setProperty("--text-primary", "#111318");
    root.style.setProperty("--text-secondary", "#4b5563");
    root.style.setProperty("--text-muted", "#6b7280");
    root.style.setProperty(
      "--border-subtle",
      highContrast ? "rgba(17, 19, 24, 0.35)" : "rgba(17, 19, 24, 0.12)"
    );
  } else if (themeMode === "amoled") {
    root.style.setProperty("--bg-primary", "#000000");
    root.style.setProperty("--bg-surface", "#09090b");
    root.style.setProperty("--bg-elevated", "#141418");
    root.style.setProperty("--text-primary", "#ffffff");
    root.style.setProperty("--text-secondary", "#a1a1aa");
    root.style.setProperty("--text-muted", "#71717a");
    root.style.setProperty(
      "--border-subtle",
      highContrast ? "rgba(255, 255, 255, 0.42)" : "rgba(255, 255, 255, 0.14)"
    );
  } else {
    // dark
    root.style.setProperty("--bg-primary", "#0d0f14");
    root.style.setProperty("--bg-surface", "#151821");
    root.style.setProperty("--bg-elevated", "#1e2330");
    root.style.setProperty("--text-primary", "#f8fafc");
    root.style.setProperty("--text-secondary", "#94a3b8");
    root.style.setProperty("--text-muted", "#64748b");
    root.style.setProperty(
      "--border-subtle",
      highContrast ? "rgba(248, 250, 252, 0.38)" : "rgba(255, 255, 255, 0.12)"
    );
  }

  root.style.setProperty("--space-xs", compactMode ? "4px" : "6px");
  root.style.setProperty("--space-sm", compactMode ? "8px" : "10px");
  root.style.setProperty("--space-md", compactMode ? "12px" : "16px");
}
