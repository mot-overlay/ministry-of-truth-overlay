import { useState } from "react";
import type { WarDataState } from "../lib/api";
import type { Settings } from "../lib/settings";
import { overlay } from "../lib/overlay";
import { GalaxyTab } from "./GalaxyTab";
import { WarbondsTab } from "./WarbondsTab";
import { SettingsTab } from "./SettingsTab";
import { Button, StatusDot } from "./ui";
import { updateStore, useUpdates } from "../lib/updates";
import { startResize, type ResizeDirection } from "../lib/window";
import { SquadTab } from "./SquadTab";
import { TipsTab } from "./TipsTab";
import { ErrorBoundary } from "./ErrorBoundary";

/** Poignées de redimensionnement (fenêtre sans bordure). */
const GRIPS: { dir: ResizeDirection; className: string }[] = [
  { dir: "West", className: "top-10 bottom-4 left-0 w-1.5 cursor-ew-resize" },
  { dir: "East", className: "top-10 right-0 bottom-4 w-1.5 cursor-ew-resize" },
  { dir: "South", className: "right-4 bottom-0 left-4 h-1.5 cursor-ns-resize" },
  { dir: "SouthWest", className: "bottom-0 left-0 size-4 cursor-nesw-resize" },
  { dir: "SouthEast", className: "right-0 bottom-0 size-4 cursor-nwse-resize" },
];

type Tab = "galaxy" | "squad" | "tips" | "warbonds" | "settings";

const TABS: { id: Tab; label: string }[] = [
  { id: "galaxy", label: "Galaxie" },
  { id: "squad", label: "Escouade" },
  { id: "tips", label: "Conseils" },
  { id: "warbonds", label: "Warbonds" },
  { id: "settings", label: "Réglages" },
];

function timeAgo(ts: number | undefined): string {
  if (!ts) return "jamais";
  const s = Math.round((Date.now() - ts) / 1000);
  if (s < 60) return `il y a ${s}s`;
  return `il y a ${Math.round(s / 60)} min`;
}

/** Panneau complet du mode Interactif. */
export function Panel({ state, settings, update }: { state: WarDataState; settings: Settings; update: (p: Partial<Settings>) => void }) {
  const [tab, setTab] = useState<Tab>("galaxy");
  const updates = useUpdates();
  const status = state.error && !state.data ? "error" : state.stale ? "stale" : state.loading ? "loading" : "ok";

  return (
    <div
      className="bevel relative flex h-full flex-col border border-carbon-600 shadow-2xl"
      style={{ backgroundColor: `rgba(14, 14, 17, ${settings.panelOpacity})` }}
    >
      {/* En-tête déplaçable */}
      <header data-tauri-drag-region className="relative flex cursor-move items-center gap-3 px-4 pt-3 pb-2">
        <div data-tauri-drag-region className="bevel-sm flex size-8 items-center justify-center bg-mot-yellow text-carbon-950">
          <svg data-tauri-drag-region viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden>
            <path d="M12 3 22 20H2L12 3Zm0 7.5a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z" />
          </svg>
        </div>
        <div data-tauri-drag-region className="flex-1 leading-tight">
          <p data-tauri-drag-region className="text-[10px] tracking-[0.3em] text-carbon-400 uppercase">
            Ministère de la Vérité
          </p>
          <h1 data-tauri-drag-region className="text-[16px] font-bold tracking-wider text-white uppercase">
            Terminal de Liaison
          </h1>
        </div>
        <button
          type="button"
          onClick={() => void overlay.setMode(false)}
          title={`Retour au HUD (${settings.shortcut} / Échap)`}
          className="bevel-sm px-2 py-1 text-[10px] font-bold tracking-widest text-carbon-400 uppercase hover:bg-carbon-700 hover:text-mot-yellow"
        >
          ✕ {settings.shortcut}
        </button>
      </header>
      <div className="hazard h-1.5 opacity-80" />

      {updates.available && (
        <div className="mx-3 mt-2 flex items-center gap-2 border-l-2 border-super-earth bg-carbon-800 px-3 py-1.5 text-[11px]">
          <span className="flex-1 text-white">
            Nouvelle version <span className="font-mono font-bold text-mot-yellow">{updates.available.version}</span> disponible
          </span>
          <Button variant="primary" onClick={() => void updateStore.install()} disabled={updates.installing}>
            {updates.installing ? "Installation…" : "Installer"}
          </Button>
        </div>
      )}

      {/* Onglets */}
      <nav className="flex gap-1 px-3 pt-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`bevel-sm min-w-0 flex-1 truncate px-1 py-1.5 text-[10px] font-bold tracking-wide uppercase transition-colors ${
              tab === t.id ? "bg-mot-yellow text-carbon-950" : "bg-carbon-800 text-carbon-400 hover:bg-carbon-700 hover:text-white"
            }`}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {/* Contenu */}
      <main className="scroll-thin min-h-0 flex-1 overflow-y-auto px-4 py-3">
        <ErrorBoundary key={tab} compact>
        {tab === "galaxy" && <GalaxyTab state={state} />}
        {tab === "squad" && <SquadTab state={state} settings={settings} update={update} />}
        {tab === "tips" && <TipsTab state={state} settings={settings} />}
        {tab === "warbonds" && <WarbondsTab settings={settings} update={update} />}
        {tab === "settings" && <SettingsTab settings={settings} update={update} data={state} />}
        </ErrorBoundary>
      </main>

      {/* Pied : état de la liaison */}
      <footer className="flex items-center gap-2 border-t border-carbon-700 px-4 py-1.5 text-[10px] tracking-wider text-carbon-400 uppercase">
        <StatusDot state={status} />
        <span className="truncate">
          {state.error && !state.data
            ? state.error
            : state.stale
              ? `Cache — ${state.error ?? "liaison interrompue"}`
              : `Synchronisé ${timeAgo(state.data?.fetchedAt)}`}
        </span>
        <span className="flex-1" />
        <span>Pour la Super-Terre</span>
      </footer>
      {GRIPS.map((g) => (
        <div
          key={g.dir}
          aria-hidden
          onMouseDown={(e) => {
            if (e.button === 0) startResize(g.dir);
          }}
          className={`absolute z-10 ${g.className}`}
        />
      ))}
      {/* Repère visuel du coin redimensionnable */}
      <svg viewBox="0 0 10 10" className="pointer-events-none absolute right-2 bottom-2 size-2.5 text-carbon-400" aria-hidden>
        <path d="M9 1 1 9M9 5 5 9" stroke="currentColor" strokeWidth="1.2" />
      </svg>
    </div>
  );
}
