import {
  activeAssignments,
  assignmentProgress,
  isOptionOrder,
  campaignLiberation,
  formatNumber,
  formatRemaining,
  taskProgress,
  type Assignment,
  type WarDataState,
} from "../lib/api";
import { useNow } from "../lib/hooks";
import { ProgressBar, SectionTitle, factionColor, factionLabel } from "./ui";

function MajorOrderCard({ mo, now }: { mo: Assignment; now: number }) {
  const pct = assignmentProgress(mo);
  return (
    <article className="bevel border border-carbon-600 bg-carbon-800/80 p-3">
      <div className="flex items-start gap-2">
        <div className="flex-1">
          <p className="text-[10px] tracking-[0.2em] text-carbon-400 uppercase">{mo.title || "Ordre Majeur"}</p>
          <h3 className="text-[15px] leading-snug font-bold text-white">{mo.briefing || "Directive de la Super-Terre"}</h3>
        </div>
        <div className="text-right">
          <p className="font-mono text-xl leading-none font-bold text-mot-yellow">{pct.toFixed(1)}%</p>
          <p className="mt-1 text-[10px] tracking-wider text-carbon-400 uppercase">{formatRemaining(mo.expiration, now)}</p>
        </div>
      </div>

      {mo.description && <p className="mt-2 text-[12px] leading-relaxed text-carbon-200">{mo.description}</p>}

      <div className="mt-3">
        <ProgressBar value={pct} height={7} />
      </div>

      {mo.tasks.length > 1 && (
        <ul className="mt-3 space-y-1.5">
          {isOptionOrder(mo) && (
            <li className="text-[10px] tracking-wider text-carbon-400 uppercase">Une seule option suffit</li>
          )}
          {mo.tasks.map((_, i) => {
            const t = taskProgress(mo, i);
            const done = t.ratio >= 1;
            return (
              <li key={i} className="flex items-center gap-2 text-[11px]">
                <span className={`w-5 text-center font-bold ${done ? "text-mot-yellow" : "text-carbon-400"}`}>{done ? "✓" : isOptionOrder(mo) ? `O${i + 1}` : i + 1}</span>
                <div className="flex-1">
                  <ProgressBar value={t.ratio * 100} height={3} />
                </div>
                <span className="w-24 text-right font-mono text-carbon-400">
                  {t.goal > 1 ? `${formatNumber(t.current)} / ${formatNumber(t.goal)}` : done ? "Accompli" : "En cours"}
                </span>
              </li>
            );
          })}
        </ul>
      )}

      {mo.reward && mo.reward.amount > 0 && (
        <p className="mt-3 text-[10px] tracking-widest text-carbon-400 uppercase">
          Récompense : <span className="text-mot-yellow">{mo.reward.amount.toLocaleString("fr-FR")} médailles</span>
        </p>
      )}
    </article>
  );
}

export function GalaxyTab({ state }: { state: WarDataState }) {
  const now = useNow();
  const assignments = activeAssignments(state.data?.assignments, now);
  const campaigns = [...(state.data?.campaigns ?? [])].sort(
    (a, b) => (b.planet.statistics?.playerCount ?? 0) - (a.planet.statistics?.playerCount ?? 0),
  );
  const stats = state.data?.war?.statistics;

  return (
    <div className="space-y-4">
      <section>
        <SectionTitle>Ordres Majeurs</SectionTitle>
        {assignments.length ? (
          <div className="space-y-2">
            {assignments.map((mo) => (
              <MajorOrderCard key={mo.id} mo={mo} now={now} />
            ))}
          </div>
        ) : (
          <p className="text-[12px] text-carbon-400">
            {state.loading
              ? "Réception des directives…"
              : state.error
                ? "Liaison avec la Super-Terre interrompue — nouvelle tentative automatique."
                : "Aucun Ordre Majeur actif pour le moment."}
          </p>
        )}
      </section>

      {stats && (
        <section className="grid grid-cols-3 gap-2">
          {[
            ["Helldivers", formatNumber(stats.playerCount)],
            ["Succès", stats.missionSuccessRate !== undefined ? `${stats.missionSuccessRate}%` : "—"],
            ["Missions", formatNumber(stats.missionsWon)],
          ].map(([label, value]) => (
            <div key={label} className="bevel-sm bg-carbon-800/80 px-2 py-1.5">
              <p className="text-[9px] tracking-[0.2em] text-carbon-400 uppercase">{label}</p>
              <p className="font-mono text-[14px] font-bold text-white">{value}</p>
            </div>
          ))}
        </section>
      )}

      <section>
        <SectionTitle right={<span className="text-[10px] text-carbon-400">{campaigns.length} actifs</span>}>Fronts actifs</SectionTitle>
        {campaigns.length ? (
          <ul className="space-y-1.5">
            {campaigns.map((c) => {
              const lib = campaignLiberation(c);
              const faction = c.planet.event?.faction ?? c.faction ?? c.planet.currentOwner;
              return (
                <li key={c.id} className="bevel-sm bg-carbon-800/70 px-2.5 py-2">
                  <div className="flex items-center gap-2 text-[12px]">
                    <span className="font-bold text-white">{c.planet.name}</span>
                    {lib.defense && (
                      <span className="bg-automaton px-1 text-[9px] font-bold tracking-wider text-carbon-950 uppercase">Défense</span>
                    )}
                    <span className={`text-[10px] tracking-wider uppercase ${factionColor(faction)}`}>{factionLabel(faction)}</span>
                    <span className="flex-1" />
                    <span className="text-[10px] text-carbon-400">{formatNumber(c.planet.statistics?.playerCount)} ⛨</span>
                    <span className="w-12 text-right font-mono font-bold text-mot-yellow">{lib.pct.toFixed(1)}%</span>
                  </div>
                  <div className="mt-1.5">
                    <ProgressBar value={lib.pct} height={3} tone={lib.defense ? "red" : "blue"} />
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-[12px] text-carbon-400">
            {state.loading
              ? "Réception des fronts…"
              : state.error
                ? "Fronts indisponibles : l'API communautaire ne répond pas pour le moment."
                : "Aucune donnée de front disponible."}
          </p>
        )}
      </section>
    </div>
  );
}
