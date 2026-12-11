import { useEffect, useState } from "react";
import { HudWidget } from "./components/HudWidget";
import { Panel } from "./components/Panel";
import { useWarData } from "./lib/hooks";
import { overlay } from "./lib/overlay";
import { useSettings } from "./lib/settings";
import { applySize, onResized } from "./lib/window";

export default function App() {
  const [settings, update] = useSettings();
  const data = useWarData();
  const [interactive, setInteractive] = useState(false);

  // Synchronisation avec l'état Rust + application des réglages persistés.
  useEffect(() => {
    let disposed = false;
    const unlisten = overlay.onChange((s) => setInteractive(s.interactive));

    overlay
      .getState()
      .then((s) => {
        if (disposed) return;
        setInteractive(s.interactive);
        if (s.hideOnPassive !== settings.hideOnPassive) void overlay.setHideOnPassive(settings.hideOnPassive);
        if (s.shortcut !== settings.shortcut) {
          overlay.setShortcut(settings.shortcut).catch((e) => {
            console.warn("Raccourci enregistré invalide, retour à", s.shortcut, e);
            update({ shortcut: s.shortcut });
          });
        }
      })
      .catch(() => {
        /* hors Tauri (prévisualisation navigateur) */
      });

    return () => {
      disposed = true;
      void unlisten.then((fn) => fn());
    };
    // Exécuté une seule fois au montage.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Taille du panneau : restaurée au démarrage, enregistrée à chaque redimensionnement.
  useEffect(() => {
    if (settings.windowSize) void applySize(settings.windowSize).catch(() => undefined);
    return onResized((windowSize) => update({ windowSize }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Échap ferme le menu.
  useEffect(() => {
    if (!interactive) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) void overlay.setMode(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [interactive]);

  return (
    <div className="h-full w-full p-2">
      {interactive ? (
        <Panel state={data} settings={settings} update={update} />
      ) : (
        <HudWidget state={data} opacity={settings.hudOpacity} shortcut={settings.shortcut} />
      )}
    </div>
  );
}
