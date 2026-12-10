import { useEffect, useState, type ReactNode } from "react";
import { eventToAccelerator, overlay } from "../lib/overlay";
import { DEFAULT_SETTINGS, type Settings } from "../lib/settings";
import { warStore, type WarDataState } from "../lib/api";
import { Button, SectionTitle } from "./ui";
import { updateStore, useUpdates } from "../lib/updates";

function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3 border-b border-carbon-700 py-2.5">
      <div className="flex-1">
        <p className="text-[12px] font-semibold text-white">{label}</p>
        {hint && <p className="text-[10px] text-carbon-400">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

function Slider({ value, min, max, onChange }: { value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <div className="flex items-center gap-2">
      <input type="range" min={min * 100} max={max * 100} value={Math.round(value * 100)} onChange={(e) => onChange(Number(e.target.value) / 100)} className="w-28" />
      <span className="w-9 text-right font-mono text-[11px] text-mot-yellow">{Math.round(value * 100)}%</span>
    </div>
  );
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative h-5 w-10 transition-colors ${checked ? "bg-mot-yellow" : "bg-carbon-600"}`}
    >
      <span className={`absolute top-0.5 size-4 bg-carbon-950 transition-all ${checked ? "left-[22px]" : "left-0.5"}`} />
    </button>
  );
}

export function SettingsTab({ settings, update, data }: { settings: Settings; update: (p: Partial<Settings>) => void; data: WarDataState }) {
  const [capturing, setCapturing] = useState(false);
  const [shortcutError, setShortcutError] = useState<string | null>(null);
  const updates = useUpdates();

  // Capture du nouveau raccourci au clavier.
  useEffect(() => {
    if (!capturing) return;
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === "Escape") {
        setCapturing(false);
        return;
      }
      const accel = eventToAccelerator(e);
      if (!accel) return; // attend une combinaison valide
      setCapturing(false);
      overlay
        .setShortcut(accel)
        .then((applied) => {
          update({ shortcut: applied });
          setShortcutError(null);
        })
        .catch((err) => setShortcutError(String(err)));
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [capturing, update]);

  return (
    <div>
      <SectionTitle>Affichage</SectionTitle>
      <Row label="Opacité du HUD" hint="Widget compact en mode Passif">
        <Slider value={settings.hudOpacity} min={0.2} max={1} onChange={(v) => update({ hudOpacity: v })} />
      </Row>
      <Row label="Opacité du panneau" hint="Fond du menu interactif">
        <Slider value={settings.panelOpacity} min={0.5} max={1} onChange={(v) => update({ panelOpacity: v })} />
      </Row>
      <Row label="Masquer en mode Passif" hint="Le raccourci masque complètement l'overlay au lieu d'afficher le HUD">
        <Toggle
          checked={settings.hideOnPassive}
          onChange={(v) => {
            update({ hideOnPassive: v });
            void overlay.setHideOnPassive(v);
          }}
        />
      </Row>

      <div className="mt-4">
        <SectionTitle>Contrôles</SectionTitle>
      </div>
      <Row label="Raccourci de bascule" hint={capturing ? "Appuyez sur la combinaison… (Échap pour annuler)" : "Passif ⇄ Interactif"}>
        <button
          type="button"
          onClick={() => {
            setShortcutError(null);
            setCapturing((c) => !c);
          }}
          className={`bevel-sm min-w-24 px-3 py-1.5 font-mono text-[12px] font-bold ${
            capturing ? "animate-pulse bg-mot-yellow text-carbon-950" : "bg-carbon-700 text-mot-yellow hover:bg-carbon-600"
          }`}
        >
          {capturing ? "…" : settings.shortcut}
        </button>
      </Row>
      {shortcutError && <p className="mt-1 text-[11px] text-automaton">{shortcutError}</p>}

      <div className="mt-4 flex flex-wrap gap-2">
        <Button onClick={() => void overlay.resetPosition()}>Réinitialiser la position</Button>
        <Button onClick={() => void warStore.refresh()} disabled={data.loading}>
          Actualiser les données
        </Button>
        <Button
          onClick={() => {
            update(DEFAULT_SETTINGS);
            void overlay.setHideOnPassive(DEFAULT_SETTINGS.hideOnPassive);
            void overlay.setShortcut(DEFAULT_SETTINGS.shortcut).catch(() => undefined);
          }}
        >
          Réglages par défaut
        </Button>
        <Button variant="danger" onClick={() => void overlay.quit()}>
          Quitter
        </Button>
      </div>

      <div className="mt-4">
        <SectionTitle>Mises à jour</SectionTitle>
      </div>
      <Row
        label={`Version ${__APP_VERSION__}`}
        hint={
          updates.checking
            ? "Vérification…"
            : updates.available
              ? `Version ${updates.available.version} disponible`
              : updates.error
                ? "Serveur de mise à jour injoignable"
                : updates.lastCheck
                  ? "À jour"
                  : "Vérification automatique au démarrage"
        }
      >
        {updates.available ? (
          <Button variant="primary" onClick={() => void updateStore.install()} disabled={updates.installing}>
            {updates.installing ? "Installation…" : "Installer"}
          </Button>
        ) : (
          <Button onClick={() => void updateStore.check()} disabled={updates.checking}>
            Vérifier
          </Button>
        )}
      </Row>

      <div className="mt-5 border border-carbon-700 bg-carbon-900/70 p-2.5 text-[10px] leading-relaxed text-carbon-400">
        <p className="font-bold tracking-widest text-mot-yellow uppercase">Conformité</p>
        Fenêtre Windows externe : aucune injection, aucune lecture mémoire, aucun hook DirectX/Vulkan. Utilisez le jeu en mode
        « Fenêtré sans bordure ». Données : api.helldivers2.dev (communautaire, non officielle).
      </div>
    </div>
  );
}
