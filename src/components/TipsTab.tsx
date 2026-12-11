import { useMemo, useState } from "react";
import { BUILDS, ROLES } from "../data/builds";
import { STRATAGEM_BY_NAME } from "../data/stratagems";
import { FACTION_TIPS, HAZARD_TIPS, MISSIONS, matchHazards, type HazardTip, type MissionType } from "../data/tips";
import { PASSIVES, type Faction } from "../data/warbonds";
import type { Campaign, WarDataState } from "../lib/api";
import { resolve, resolvePassive, sourceOf, isOwned, type ResolvedSlot } from "../lib/loadout";
import type { Settings } from "../lib/settings";
import { Chip, FACTIONS, dominantFaction } from "./SquadTab";
import { SectionTitle } from "./ui";

function factionOf(c: Campaign): Faction | null {
  const f = (c.planet.event?.faction ?? c.faction ?? c.planet.currentOwner ?? "").toLowerCase();
  if (f.includes("terminid")) return "terminids";
  if (f.includes("automaton")) return "automatons";
  if (f.includes("illuminate")) return "illuminate";
  return null;
}

function Row({ label, slot, note }: { label: string; slot: ResolvedSlot; note?: string }) {
  const s = slot.pickSource;
  return (
    <li className="flex gap-2 border-b border-carbon-700/70 py-1 last:border-0">
      <span className="w-16 shrink-0 pt-0.5 text-[9px] tracking-wider text-carbon-400 uppercase">{label}</span>
      <span className="min-w-0 flex-1">
        <span className={`block text-[12px] ${slot.pickOwned ? "text-white" : "text-automaton"}`}>{slot.pick}</span>
        {note && <span className="block text-[9px] text-carbon-400">{note}</span>}
        {!slot.pickOwned && s.kind === "warbond" && <span className="block text-[9px] text-automaton uppercase">À acheter · {s.warbond.name}</span>}
        {slot.upgrade && (
          <span className="block text-[9px] text-mot-yellow">
            ↑ Mieux : {slot.upgrade.item}
            {slot.upgrade.source.kind === "warbond" && ` (${slot.upgrade.source.warbond.name})`}
          </span>
        )}
      </span>
    </li>
  );
}

function Bullets({ items, tone = "text-carbon-200" }: { items: string[]; tone?: string }) {
  return (
    <ul className="space-y-1">
      {items.map((t) => (
        <li key={t} className={`flex gap-1.5 text-[11px] leading-snug ${tone}`}>
          <span className="text-mot-yellow">▸</span>
          <span>{t}</span>
        </li>
      ))}
    </ul>
  );
}

const SELECT = "w-full bg-carbon-800 px-2 py-1.5 text-[12px] text-white outline-none focus:bg-carbon-700";

export function TipsTab({ state, settings }: { state: WarDataState; settings: Settings }) {
  const campaigns = useMemo(
    () => [...(state.data?.campaigns ?? [])].sort((a, b) => (b.planet.statistics?.playerCount ?? 0) - (a.planet.statistics?.playerCount ?? 0)),
    [state.data?.campaigns],
  );
  const [mission, setMission] = useState<MissionType>("eradication");
  const [planetIdx, setPlanetIdx] = useState<number | "">("");
  const [manualFaction, setManualFaction] = useState<Faction | null>(null);
  const [manualHazards, setManualHazards] = useState<string[]>([]);

  const planet = campaigns.find((c) => c.planet.index === planetIdx) ?? null;
  const faction: Faction = manualFaction ?? (planet && factionOf(planet)) ?? dominantFaction(state) ?? "terminids";
  const info = MISSIONS.find((m) => m.id === mission)!;
  const owned = settings.ownedWarbonds;

  // Dangers : ceux de la planète (API) + ceux cochés à la main.
  const planetHazards = matchHazards(planet?.planet.hazards ?? []);
  const hazardTips: HazardTip[] = [
    ...planetHazards.map((h) => h.tip).filter((t): t is HazardTip => !!t),
    ...HAZARD_TIPS.filter((t) => manualHazards.includes(t.label)),
  ].filter((t, i, arr) => arr.findIndex((x) => x.label === t.label) === i);

  const base = BUILDS[faction][info.role];
  const hazardPassive = hazardTips.find((t) => t.passive)?.passive;
  const gear = {
    primary: resolve(base.primary, owned),
    secondary: resolve(info.secondary ?? base.secondary, owned),
    throwable: resolve(info.throwable ?? base.throwable, owned),
    passive: resolvePassive([...(hazardPassive ? [hazardPassive] : []), ...(info.passive ?? base.passive)], owned),
    booster: resolve(info.booster ?? base.booster, owned),
  };

  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-4">
      <section>
        <SectionTitle>Ma mission</SectionTitle>
        <div className="grid grid-cols-1 gap-1.5">
          <label className="block">
            <span className="mb-0.5 block text-[9px] tracking-[0.2em] text-carbon-400 uppercase">Type de mission</span>
            <select value={mission} onChange={(e) => setMission(e.target.value as MissionType)} className={SELECT}>
              {MISSIONS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-0.5 block text-[9px] tracking-[0.2em] text-carbon-400 uppercase">Planète</span>
            <select
              value={planetIdx}
              onChange={(e) => {
                setPlanetIdx(e.target.value === "" ? "" : Number(e.target.value));
                setManualFaction(null);
              }}
              className={SELECT}
            >
              <option value="">{campaigns.length ? "— Choisir un front actif —" : "Fronts indisponibles (API)"}</option>
              {campaigns.map((c) => (
                <option key={c.id} value={c.planet.index}>
                  {c.planet.name}
                  {c.planet.statistics?.playerCount ? ` · ${c.planet.statistics.playerCount.toLocaleString("fr-FR")} joueurs` : ""}
                </option>
              ))}
            </select>
          </label>
        </div>

        <p className="mt-2 mb-1 text-[9px] tracking-[0.2em] text-carbon-400 uppercase">Ennemi</p>
        <div className="flex flex-wrap gap-1">
          {FACTIONS.map((f) => (
            <Chip key={f.id} active={faction === f.id} onClick={() => setManualFaction(f.id)}>
              <span className="flex items-center gap-1">
                <span className={`size-1.5 rounded-full ${f.dot}`} />
                {f.label}
              </span>
            </Chip>
          ))}
        </div>

        <p className="mt-2 mb-1 text-[9px] tracking-[0.2em] text-carbon-400 uppercase">
          Dangers {planet?.planet.hazards?.length ? "(planète + ajouts)" : "(à cocher)"}
        </p>
        <div className="flex flex-wrap gap-1">
          {HAZARD_TIPS.map((t) => {
            const fromPlanet = planetHazards.some((h) => h.tip?.label === t.label);
            const on = fromPlanet || manualHazards.includes(t.label);
            return (
              <Chip
                key={t.label}
                active={on}
                title={fromPlanet ? "Détecté sur la planète" : undefined}
                onClick={() => !fromPlanet && setManualHazards((h) => (h.includes(t.label) ? h.filter((x) => x !== t.label) : [...h, t.label]))}
              >
                {t.label}
                {fromPlanet && " ●"}
              </Chip>
            );
          })}
        </div>
        {planet?.planet.biome?.name && (
          <p className="mt-1 text-[10px] text-carbon-400">
            Biome : <span className="text-carbon-200">{planet.planet.biome.name}</span>
          </p>
        )}
      </section>

      <section>
        <SectionTitle right={<span className="text-[9px] font-bold tracking-wider text-mot-yellow uppercase">{ROLES.find((r) => r.id === info.role)!.label}</span>}>
          Équipement conseillé
        </SectionTitle>
        <ul>
          <Row label="Principale" slot={gear.primary} />
          <Row label="Secondaire" slot={gear.secondary} />
          <Row label="Grenade" slot={gear.throwable} />
          <Row
            label="Passif"
            slot={gear.passive}
            note={[PASSIVES[gear.passive.pick], hazardPassive === gear.passive.pick ? "choisi pour les dangers de la planète" : ""].filter(Boolean).join(" — ")}
          />
          <Row label="Booster" slot={gear.booster} />
        </ul>
      </section>

      <section>
        <SectionTitle>Stratagèmes utiles</SectionTitle>
        <div className="flex flex-wrap gap-1">
          {info.stratagems.map((n) => {
            const src = sourceOf(n, true);
            const missing = src.kind === "warbond" && (!isOwned(src.warbond, owned) || src.warbond.released > today);
            return (
              <span key={n} title={n} className={`bg-carbon-800 px-1.5 py-1 text-[11px] font-bold ${missing ? "text-automaton" : "text-white"}`}>
                {STRATAGEM_BY_NAME.get(n)?.short ?? n}
                {missing && src.kind === "warbond" && <span className="ml-1 text-[9px] font-normal">({src.warbond.name})</span>}
              </span>
            );
          })}
        </div>
      </section>

      <section>
        <SectionTitle>Astuces de mission</SectionTitle>
        <Bullets items={info.tips} />
      </section>

      <section>
        <SectionTitle>Contre les {FACTIONS.find((f) => f.id === faction)!.label}</SectionTitle>
        <Bullets items={FACTION_TIPS[faction]} />
      </section>

      {(hazardTips.length > 0 || planetHazards.some((h) => !h.tip)) && (
        <section>
          <SectionTitle>Dangers de la planète</SectionTitle>
          <Bullets
            items={[
              ...hazardTips.map((t) => `${t.label} : ${t.tip}`),
              ...planetHazards.filter((h) => !h.tip).map((h) => `${h.hazard.name ?? "Danger"} : ${h.hazard.description ?? ""}`),
            ]}
          />
        </section>
      )}

      <p className="text-[10px] text-carbon-400">Équipement limité à vos Warbonds cochés. Conseils indicatifs.</p>
    </div>
  );
}
