/** Redimensionnement de la fenêtre overlay (sans bordure : poignées maison). */
import { availableMonitors, getCurrentWindow, LogicalSize, PhysicalPosition } from "@tauri-apps/api/window";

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

/**
 * Applique une taille. Par défaut, recolle ensuite la fenêtre en haut à droite
 * de l'écran ; `reposition: false` laisse la position telle quelle.
 */
export async function applySize(size: Size, { reposition = true } = {}) {
  const w = win();
  if (!w) return;
  await w.setSize(new LogicalSize(size.width, size.height));
  if (reposition) await overlay.resetPosition().catch(() => undefined);
}

type Point = { x: number; y: number };

/**
 * Replace la fenêtre à une position mémorisée si elle est encore sur un écran
 * branché (sinon coin haut droit). Renvoie true si la position a été restaurée.
 */
export async function restorePosition(pos: Point | null): Promise<boolean> {
  const w = win();
  if (!w) return false;
  if (pos) {
    const monitors = await availableMonitors().catch(() => []);
    const visible = monitors.some(
      (m) =>
        pos.x + 60 >= m.position.x &&
        pos.x + 60 <= m.position.x + m.size.width &&
        pos.y + 20 >= m.position.y &&
        pos.y + 20 <= m.position.y + m.size.height,
    );
    if (visible) {
      await w.setPosition(new PhysicalPosition(pos.x, pos.y));
      return true;
    }
  }
  await overlay.resetPosition().catch(() => undefined);
  return false;
}

/** Notifie chaque fin de déplacement (pixels physiques), avec anti-rebond. */
export function onMoved(cb: (pos: Point) => void): () => void {
  const w = win();
  if (!w) return () => undefined;
  let timer: ReturnType<typeof setTimeout> | null = null;
  const unlisten = w.onMoved(({ payload }) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => cb({ x: payload.x, y: payload.y }), 400);
  });
  return () => {
    if (timer) clearTimeout(timer);
    void unlisten.then((fn) => fn());
  };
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
