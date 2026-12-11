import { activeAssignments, assignmentProgress, formatRemaining, type WarDataState } from "../lib/api";
import { useNow } from "../lib/hooks";
import { ProgressBar, StatusDot } from "./ui";

/**
 * Widget compact du mode Passif. Toute la fenêtre est click-through :
 * ce composant est purement informatif.
 */
export function HudWidget({ state, opacity, shortcut }: { state: WarDataState; opacity: number; shortcut: string }) {
  const now = useNow();
  const mo = activeAssignments(state.data?.assignments, now)[0];
  const players = state.data?.war?.statistics?.playerCount;
  const status = state.error && !state.data ? "error" : state.stale ? "stale" : state.data ? "ok" : "loading";

  return (
    <div className="ml-auto w-[300px]" style={{ opacity }}>
      <div className="bevel scanlines border-l-2 border-mot-yellow bg-carbon-950/85 px-3 py-2.5 shadow-lg">
        <div className="flex items-center gap-2 text-[10px] tracking-[0.18em] uppercase">
          <span className="font-bold text-mot-yellow">Ordre Majeur</span>
          <span className="flex-1" />
          <StatusDot state={status} />
          {players !== undefined && <span className="text-carbon-400">{players.toLocaleString("fr-FR")} Helldivers</span>}
        </div>

        {mo ? (
          <>
            <p className="mt-1 line-clamp-2 text-[13px] leading-tight font-semibold text-white">
              {mo.briefing || mo.title || "Directive de la Super-Terre"}
            </p>
            <div className="mt-2 flex items-center gap-2">
              <div className="flex-1">
                <ProgressBar value={assignmentProgress(mo)} height={5} />
              </div>
              <span className="w-11 text-right font-mono text-[12px] font-bold text-mot-yellow">
                {assignmentProgress(mo).toFixed(0)}%
              </span>
            </div>
            <div className="mt-1 flex justify-between text-[10px] tracking-wider text-carbon-400 uppercase">
              <span>Reste {formatRemaining(mo.expiration, now)}</span>
              <span>{shortcut} · menu</span>
            </div>
          </>
        ) : (
          <p className="mt-1 text-[12px] text-carbon-400">
            {state.loading && !state.data
              ? "Liaison avec le Ministère…"
              : state.error && !state.data
                ? "API indisponible — nouvelle tentative automatique."
                : "Aucun Ordre Majeur actif. Restez vigilant."}
          </p>
        )}
      </div>
    </div>
  );
}
