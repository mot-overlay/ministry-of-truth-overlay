/** Pont typé vers les commandes Rust de l'overlay. */
import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";

export interface OverlayState {
  interactive: boolean;
  hideOnPassive: boolean;
  shortcut: string;
  visible: boolean;
}

export const MODE_EVENT = "overlay://mode";

export const overlay = {
  getState: () => invoke<OverlayState>("get_overlay_state"),
  setMode: (interactive: boolean) => invoke<void>("set_mode", { interactive }),
  toggle: () => invoke<void>("toggle_mode"),
  setHideOnPassive: (value: boolean) => invoke<void>("set_hide_on_passive", { value }),
  setShortcut: (accelerator: string) => invoke<string>("set_toggle_shortcut", { accelerator }),
  resetPosition: () => invoke<void>("reset_position"),
  quit: () => invoke<void>("quit_app"),
  onChange: (cb: (s: OverlayState) => void): Promise<UnlistenFn> =>
    listen<OverlayState>(MODE_EVENT, (e) => cb(e.payload)),
};

/** Convertit un KeyboardEvent en accélérateur Tauri ("Ctrl+Shift+F5"). */
export function eventToAccelerator(e: KeyboardEvent): string | null {
  const key = codeToKey(e.code);
  if (!key) return null;
  const mods: string[] = [];
  if (e.ctrlKey) mods.push("Ctrl");
  if (e.altKey) mods.push("Alt");
  if (e.shiftKey) mods.push("Shift");
  if (e.metaKey) mods.push("Super");
  const isFn = /^F\d{1,2}$/.test(key);
  // Un raccourci global sans modificateur volerait une touche au jeu (sauf touches F).
  if (!mods.length && !isFn) return null;
  return [...mods, key].join("+");
}

function codeToKey(code: string): string | null {
  if (/^Key[A-Z]$/.test(code)) return code.slice(3);
  if (/^Digit\d$/.test(code)) return code.slice(5);
  if (/^F\d{1,2}$/.test(code)) return code;
  if (/^Numpad\d$/.test(code)) return code;
  const map: Record<string, string> = {
    Backquote: "Backquote",
    Minus: "Minus",
    Equal: "Equal",
    BracketLeft: "BracketLeft",
    BracketRight: "BracketRight",
    Semicolon: "Semicolon",
    Quote: "Quote",
    Comma: "Comma",
    Period: "Period",
    Slash: "Slash",
    Backslash: "Backslash",
    Insert: "Insert",
    Home: "Home",
    End: "End",
    PageUp: "PageUp",
    PageDown: "PageDown",
    Pause: "Pause",
  };
  return map[code] ?? null;
}
