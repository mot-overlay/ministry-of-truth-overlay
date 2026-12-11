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
  /** Taille du panneau choisie par l'utilisateur (pixels logiques), null = défaut. */
  windowSize: { width: number; height: number } | null;
  /** Position de la fenêtre (pixels physiques), null = coin haut droit. */
  windowPosition: { x: number; y: number } | null;
  /** Warbonds possédés (le Warbond gratuit est toujours considéré comme possédé). */
  ownedWarbonds: string[];
  /** Coéquipiers enregistrés. */
  squad: SquadMember[];
  /** Rôle que je veux jouer (null = attribué automatiquement). */
  myRole: Role | null;
  /** Clé Steam Web API (https://steamcommunity.com/dev/apikey), stockée localement. */
  steamApiKey: string;
  /** SteamID64 du joueur. */
  steamId: string;
}

export type Role = "antitank" | "horde" | "support" | "scout";

export interface SquadMember {
  id: string;
  name: string;
  /** Rôle préféré, ou null = flexible. */
  role: Role | null;
  /** Présent dans l'escouade actuelle. */
  active: boolean;
  /** Stratagèmes choisis pour la partie en cours. */
  stratagems?: string[];
  /** SteamID64 si le joueur a été détecté via Steam. */
  steamId?: string;
}

export const DEFAULT_SETTINGS: Settings = {
  hudOpacity: 0.85,
  panelOpacity: 0.92,
  shortcut: "Alt+H",
  hideOnPassive: false,
  windowSize: null,
  windowPosition: null,
  ownedWarbonds: [],
  squad: [],
  myRole: null,
  steamApiKey: "",
  steamId: "",
};

/** Taille par défaut du panneau (doit correspondre à tauri.conf.json). */
export const DEFAULT_WINDOW_SIZE = { width: 440, height: 640 };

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
