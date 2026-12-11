/** Redimensionnement de la fenêtre overlay (sans bordure : poignées maison). */
import { getCurrentWindow, LogicalSize } from "@tauri-apps/api/window";

export type ResizeDirection = Parameters<ReturnType<typeof getCurrentWindow>["startResizeDragging"]>[0];
import { overlay } from "./overlay";

type Size = { width: number; height: number };

function win() {
  try {
    return getCurrentWindow();
  } catch {
    return null; // hors Tauri (prévisualisation navigateur)
  }
}

export function startResize(direction: ResizeDirection) {
  void win()?.startResizeDragging(direction).catch(() => undefined);
}

/** Applique une taille puis recolle la fenêtre en haut à droite de l'écran. */
export async function applySize(size: Size) {
  const w = win();
  if (!w) return;
  await w.setSize(new LogicalSize(size.width, size.height));
  await overlay.resetPosition().catch(() => undefined);
}

/** Notifie chaque fin de redimensionnement (taille logique), avec anti-rebond. */
export function onResized(cb: (size: Size) => void): () => void {
  const w = win();
  if (!w) return () => undefined;
  let timer: ReturnType<typeof setTimeout> | null = null;
  const unlisten = w.onResized(({ payload }) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      void w.scaleFactor().then((sf) => {
        const size = payload.toLogical(sf);
        cb({ width: Math.round(size.width), height: Math.round(size.height) });
      });
    }, 400);
  });
  return () => {
    if (timer) clearTimeout(timer);
    void unlisten.then((fn) => fn());
  };
}
