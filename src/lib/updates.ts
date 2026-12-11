/** Vérification des mises à jour signées (commandes Rust check_update / install_update). */
import { useSyncExternalStore } from "react";
import { invoke } from "@tauri-apps/api/core";

export interface UpdateInfo {
  version: string;
  currentVersion: string;
  notes: string | null;
}

export interface UpdateState {
  available: UpdateInfo | null;
  checking: boolean;
  installing: boolean;
  error: string | null;
  lastCheck: number | null;
}

const FIRST_CHECK_MS = 10_000;
const CHECK_EVERY_MS = 6 * 60 * 60 * 1000;

class UpdateStore {
  private state: UpdateState = { available: null, checking: false, installing: false, error: null, lastCheck: null };
  private listeners = new Set<() => void>();
  private started = false;

  getState = () => this.state;

  /**
   * Lance les vérifications périodiques (appelé au démarrage de l'app, pas au
   * premier affichage du menu : l'utilisateur peut ne jamais ouvrir Alt+H).
   */
  start = () => {
    if (this.started) return;
    this.started = true;
    setTimeout(() => void this.check(), FIRST_CHECK_MS);
    setInterval(() => void this.check(), CHECK_EVERY_MS);
  };

  subscribe = (l: () => void) => {
    this.listeners.add(l);
    this.start();
    return () => this.listeners.delete(l);
  };

  private set(patch: Partial<UpdateState>) {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((l) => l());
  }

  check = async () => {
    if (this.state.checking || this.state.installing) return;
    this.set({ checking: true, error: null });
    try {
      const available = await invoke<UpdateInfo | null>("check_update");
      this.set({ available, checking: false, lastCheck: Date.now() });
    } catch (e) {
      // Silencieux pour l'utilisateur : visible seulement dans Paramètres.
      this.set({ checking: false, error: String(e), lastCheck: Date.now() });
    }
  };

  install = async () => {
    if (this.state.installing) return;
    this.set({ installing: true, error: null });
    try {
      await invoke("install_update"); // l'app se ferme et se relance
    } catch (e) {
      this.set({ installing: false, error: String(e) });
    }
  };
}

export const updateStore = new UpdateStore();

export function useUpdates() {
  return useSyncExternalStore(updateStore.subscribe, updateStore.getState);
}
