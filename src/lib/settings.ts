/** Réglages utilisateur persistés localement (localStorage de la WebView). */
import { useCallback, useState } from "react";

export interface Settings {
  /** Opacité du widget HUD en mode Passif (0.2 – 1). */
  hudOpacity: number;
  /** Opacité du fond du panneau en mode Interactif (0.5 – 1). */
  panelOpacity: number;
  /** Raccourci global de bascule. */
  shortcut: string;
  /** En mode Passif : masquer complètement l'overlay au lieu d'afficher le HUD. */
  hideOnPassive: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  hudOpacity: 0.85,
  panelOpacity: 0.92,
  shortcut: "Alt+H",
  hideOnPassive: false,
};

const KEY = "mot.settings.v1";

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<Settings>) } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function useSettings() {
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const update = useCallback((patch: Partial<Settings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);
  return [settings, update] as const;
}
