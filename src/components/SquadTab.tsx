import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ROLES } from "../data/builds";
import { CAPABILITIES, STRATAGEM_BY_NAME, type Capability } from "../data/stratagems";
import type { Faction } from "../data/warbonds";
import type { WarDataState } from "../lib/api";
import { purchaseAdvice, resolveBuild, type ResolvedSlot } from "../lib/loadout";
import type { Role, Settings, SquadMember } from "../lib/settings";
import { detectSteamSquad, isValidSteamId, type SteamDetection } from "../lib/steam";
import { analyzeTeam, capLabel, type Pick } from "../lib/synergy";
import { StratagemPicker } from "./StratagemPicker";
import { SectionTitle } from "./ui";

export const FACTIONS: { id: Faction; label: string; dot: string }[] = [
  { id: "terminids", label: "Terminides", dot: "bg-terminid" },
  { id: "automatons", label: "Automates", dot: "bg-automaton" },
  { id: "illuminate", label: "Illuminés", dot: "bg-illuminate" },
];

const roleInfo = (r: Role) => ROLES.find((x) => x.id === r)!;
const shortOf = (name: string) => STRATAGEM_BY_NAME.get(name)?.short ?? name;
const MAX_MATES = 3;
const STEAM_POLL_MS = 60_000;

/** Faction la plus jouée sur les fronts actifs (choix par défaut). */
export function dominantFaction(state: WarDataState): Faction | null {
  const counts: Record<Faction, number> = { terminids: 0, automatons: 0, illuminate: 0 };
  for (const c of state.data?.campaigns ?? []) {
    const f = (c.planet.event?.faction ?? c.faction ?? c.planet.currentOwner ?? "").toLowerCase();
    const players = c.planet.statistics?.playerCount ?? 1;
    if (f.includes("terminid")) counts.terminids += players;
    else if (f.includes("automaton")) counts.automatons += players;
    else if (f.includes("illuminate")) counts.illuminate += players;
  }
  const best = (Object.entries(counts) as [Faction, number][]).sort((a, b) => b[1] - a[1])[0];
  return best[1] > 0 ? best[0] : null;
}

export function Chip({ active, onClick, children, title }: { active: boolean; onClick: () => void; children: ReactNode; title?: string }) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={`bevel-sm px-2 py-1 text-[10px] font-bold tracking-wider uppercase transition-colors ${
        active ? "bg-mot-yellow text-carbon-950" : "bg-carbon-800 text-carbon-400 hover:bg-carbon-700 hover:text-white"
      }`}
    >
      {children}
    </button>
  );
}

/** Étiquettes « ce que ce joueur apporte » (façon Porofessor). */
function contributionTags(picks: string[]): Capability[] {
  const sum: Partial<Record<Capability, number>> = {};
  for (const n of picks) {
    const st = STRATAGEM_BY_NAME.get(n);
    for (const [c, v] of Object.entries(st?.caps ?? {})) sum[c as Capability] = (sum[c as Capability] ?? 0) + (v ?? 0);
  }
  return (Object.entries(sum) as [Capability, number][])
    .filter(([, v]) => v >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([c]) => c);
}

function Tag({ children, tone = "dim" }: { children: ReactNode; tone?: "dim" | "yellow" | "red" | "blue" }) {
  const cls = {
    dim: "bg-carbon-700 text-carbon-200",
    yellow: "bg-mot-yellow text-carbon-950",
    red: "bg-automaton/90 text-carbon-950",
    blue: "bg-super-earth text-carbon-950",
  }[tone];
  return <span className={`inline-block px-1.5 py-0.5 text-[9px] font-bold tracking-wider uppercase ${cls}`}>{children}</span>;
}

// --- Cartes joueur --------------------------------------------------------------------

function StratSlots({ names, onClick, placeholder }: { names: string[]; onClick?: () => void; placeholder?: string }) {
  if (!names.length && placeholder) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="mt-1.5 w-full border border-dashed border-carbon-600 py-2 text-[11px] font-bold tracking-wider text-carbon-400 uppercase hover:border-mot-yellow hover:text-mot-yellow"
      >
        {placeholder}
      </button>
    );
  }
  return (
    <button type="button" onClick={onClick} disabled={!onClick} className="mt-1.5 grid w-full grid-cols-4 gap-1 text-left disabled:cursor-default">
      {[0, 1, 2, 3].map((i) => (
        <span key={i} title={names[i]} className={`truncate px-1 py-1 text-center text-[10px] font-bold ${names[i] ? "bg-carbon-900 text-white" : "bg-carbon-900/50 text-carbon-600"}`}>
          {names[i] ? shortOf(names[i]) : "—"}
        </span>
      ))}
    </button>
  );
}

function MateCard({ m, onEdit, onLeave }: { m: SquadMember; onEdit: () => void; onLeave: () => void }) {
  const picks = m.stratagems ?? [];
  const tags = contributionTags(picks);
  return (
    <li className="bevel-sm bg-carbon-800/85 px-2.5 py-2">
      <div className="flex items-center gap-1.5">
        {m.steamId && <Tag tone="blue">Steam</Tag>}
        <span className="min-w-0 flex-1 truncate text-[13px] font-bold text-white">{m.name}</span>
        {tags.map((t) => (
          <Tag key={t}>{capLabel(t)}</Tag>
        ))}
        <button type="button" onClick={onLeave} title="Retirer de l'escouade" className="ml-1 text-[11px] text-carbon-400 hover:text-automaton">
          ✕
        </button>
      </div>
      <StratSlots names={picks} onClick={onEdit} placeholder="+ Ses stratagèmes" />
    </li>
  );
}

function MyCard({ picks, role }: { picks: Pick[]; role: Role }) {
  return (
    <li className="bevel-sm border-l-2 border-mot-yellow bg-carbon-700/90 px-2.5 py-2">
      <div className="flex items-center gap-1.5">
        <span className="flex-1 text-[13px] font-bold text-mot-yellow">Moi · conseillé</span>
        <Tag tone="yellow">{roleInfo(role).label}</Tag>
      </div>
      <ul className="mt-1.5 grid grid-cols-2 gap-1">
        {picks.map((p) => (
          <li key={p.stratagem.name} title={p.stratagem.name} className="bg-carbon-900 px-1.5 py-1">
            <span className={`block truncate text-[11px] font-bold ${p.owned ? "text-white" : "text-automaton"}`}>{p.stratagem.short}</span>
            <span className="block truncate text-[9px] text-carbon-400">
              {!p.owned && p.source.kind === "warbond"
                ? `À acheter · ${p.source.warbond.name}`
                : p.fills.length
                  ? `Comble : ${p.fills.map((f) => capLabel(f).toLowerCase()).join(", ")}`
                  : "Polyvalent"}
            </span>
          </li>
        ))}
      </ul>
    </li>
  );
}

// --- Couverture d'équipe ---------------------------------------------------------------

function CoverageBars({ total, team, target, scale }: { total: Record<Capability, number>; team: Record<Capability, number>; target: Record<Capability, number>; scale: number }) {
  return (
    <ul className="space-y-1">
      {CAPABILITIES.map(({ id, label }) => {
        const need = target[id] * scale;
        const max = Math.max(need * 1.5, total[id], 1);
        const ok = total[id] >= need * 0.95;
        const low = total[id] < need * 0.6;
        return (
          <li key={id} className="flex items-center gap-2 text-[10px]">
            <span className="w-24 shrink-0 tracking-wider text-carbon-400 uppercase">{label}</span>
            <div className="relative h-2 flex-1 bg-carbon-700">
              <div className="absolute inset-y-0 left-0 bg-carbon-400" style={{ width: `${(Math.min(team[id], max) / max) * 100}%` }} />
              <div
                className={`absolute inset-y-0 ${ok ? "bg-emerald-400" : low ? "bg-automaton" : "bg-mot-yellow"}`}
                style={{ left: `${(Math.min(team[id], max) / max) * 100}%`, width: `${(Math.max(0, Math.min(total[id], max) - Math.min(team[id], max)) / max) * 100}%` }}
              />
              <div className="absolute -inset-y-0.5 w-0.5 bg-white" style={{ left: `${(need / max) * 100}%` }} title="Besoin estimé" />
            </div>
            <span className={`w-6 text-right font-mono ${ok ? "text-emerald-400" : low ? "text-automaton" : "text-mot-yellow"}`}>{ok ? "OK" : low ? "!!" : "~"}</span>
          </li>
        );
      })}
    </ul>
  );
}

// --- Équipement ------------------------------------------------------------------------

function SlotRow({ label, slot }: { label: string; slot: ResolvedSlot }) {
  const s = slot.pickSource;
  return (
    <li className="flex gap-2 border-b border-carbon-700/70 py-1 last:border-0">
      <span className="w-16 shrink-0 pt-0.5 text-[9px] tracking-wider text-carbon-400 uppercase">{label}</span>
      <span className="min-w-0 flex-1">
        <span className={`block text-[12px] ${slot.pickOwned ? "text-white" : "text-automaton"}`}>{slot.pick}</span>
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

// --- Onglet ----------------------------------------------------------------------------

type SteamState = { status: "off" | "loading" | "ok" | "error"; message?: string; result?: SteamDetection; at?: number };

export function SquadTab({ state, settings, update }: { state: WarDataState; settings: Settings; update: (p: Partial<Settings>) => void }) {
  const auto = dominantFaction(state);
  const [faction, setFaction] = useState<Faction>(auto ?? "terminids");
  const [editing, setEditing] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [steam, setSteam] = useState<SteamState>({ status: "off" });

  const squad = settings.squad;
  const mates = squad.filter((m) => m.active).slice(0, MAX_MATES);
  const benched = squad.filter((m) => !m.active);

  const analysis = useMemo(
    () =>
      analyzeTeam({
        faction,
        teammates: mates.map((m) => m.stratagems ?? []),
        owned: settings.ownedWarbonds,
        preferredRole: settings.myRole,
      }),
    [faction, mates, settings.ownedWarbonds, settings.myRole],
  );
  const gear = useMemo(() => resolveBuild(faction, analysis.role, settings.ownedWarbonds), [faction, analysis.role, settings.ownedWarbonds]);
  const advice = useMemo(() => {
    const list = purchaseAdvice(gear, settings.ownedWarbonds);
    for (const p of analysis.picks) {
      if (p.owned || p.source.kind !== "warbond") continue;
      const w = p.source.warbond;
      const entry = list.find((a) => a.warbond.name === w.name);
      if (entry) entry.items.push(p.stratagem.name);
      else list.push({ warbond: w, items: [p.stratagem.name] });
    }
    return list.sort((a, b) => b.items.length - a.items.length);
  }, [gear, analysis.picks, settings.ownedWarbonds]);

  // --- Gestion de l'escouade ---
  const squadRef = useRef(squad);
  squadRef.current = squad;

  const setSquad = useCallback((next: SquadMember[]) => update({ squad: next }), [update]);

  const activate = (id: string) => {
    let next = squad.map((m) => (m.id === id ? { ...m, active: true } : m));
    const active = next.filter((m) => m.active);
    if (active.length > MAX_MATES) next = next.map((m) => (m.id === active[0].id && m.id !== id ? { ...m, active: false } : m));
    setSquad(next);
  };

  const addMate = () => {
    const name = newName.trim();
    if (!name) return;
    const existing = squad.find((m) => m.name.toLowerCase() === name.toLowerCase());
    if (existing) activate(existing.id);
    else setSquad([...squad.map((m) => m), { id: crypto.randomUUID(), name, role: null, active: mates.length < MAX_MATES, stratagems: [] }]);
    setNewName("");
  };

  const newGame = () => setSquad(squad.map((m) => ({ ...m, stratagems: [] })));

  // --- Steam ---
  const steamReady = settings.steamApiKey.trim().length > 0 && isValidSteamId(settings.steamId);

  const runSteam = useCallback(async () => {
    if (!steamReady) return;
    setSteam((s) => ({ ...s, status: "loading" }));
    try {
      const result = await detectSteamSquad(settings.steamApiKey, settings.steamId);
      // Fusion : les amis du groupe deviennent les coéquipiers actifs.
      if (result.me?.lobbysteamid) {
        const lobbyIds = new Set(result.lobby.map((p) => p.steamid));
        let next = squadRef.current.map((m) => (m.steamId ? { ...m, active: lobbyIds.has(m.steamId) } : m));
        for (const p of result.lobby) {
          const known = next.find((m) => m.steamId === p.steamid || (!m.steamId && m.name.toLowerCase() === p.personaname.toLowerCase()));
          if (known) next = next.map((m) => (m === known ? { ...m, steamId: p.steamid, name: p.personaname, active: true } : m));
          else next.push({ id: crypto.randomUUID(), name: p.personaname, role: null, active: true, steamId: p.steamid, stratagems: [] });
        }
        // Max 3 actifs : priorité aux amis Steam détectés.
        const active = next.filter((m) => m.active);
        if (active.length > MAX_MATES) {
          const keep = new Set([...active.filter((m) => m.steamId && lobbyIds.has(m.steamId)), ...active].slice(0, MAX_MATES).map((m) => m.id));
          next = next.map((m) => ({ ...m, active: keep.has(m.id) }));
        }
        update({ squad: next });
      }
      setSteam({ status: "ok", result, at: Date.now() });
    } catch (e) {
      setSteam({ status: "error", message: e instanceof Error ? e.message : String(e) });
    }
  }, [steamReady, settings.steamApiKey, settings.steamId, update]);

  useEffect(() => {
    if (!steamReady) return;
    void runSteam();
    const id = setInterval(() => void runSteam(), STEAM_POLL_MS);
    return () => clearInterval(id);
  }, [steamReady, runSteam]);

  const editingMember = squad.find((m) => m.id === editing);

  return (
    <div className="space-y-4">
      {editingMember && (
        <StratagemPicker
          title={`Stratagèmes de ${editingMember.name}`}
          initial={editingMember.stratagems ?? []}
          onClose={() => setEditing(null)}
          onSave={(picks) => {
            setSquad(squad.map((m) => (m.id === editingMember.id ? { ...m, stratagems: picks } : m)));
            setEditing(null);
          }}
        />
      )}

      {/* Ennemi */}
      <section>
        <SectionTitle right={auto && <span className="text-[10px] text-carbon-400">★ front le plus actif</span>}>Ennemi</SectionTitle>
        <div className="flex flex-wrap gap-1">
          {FACTIONS.map((f) => (
            <Chip key={f.id} active={faction === f.id} onClick={() => setFaction(f.id)}>
              <span className="flex items-center gap-1">
                <span className={`size-1.5 rounded-full ${f.dot}`} />
                {f.label}
                {auto === f.id && " ★"}
              </span>
            </Chip>
          ))}
        </div>
      </section>

      {/* Escouade */}
      <section>
        <SectionTitle
          right={
            <button type="button" onClick={newGame} className="text-[10px] tracking-wider text-carbon-400 uppercase hover:text-mot-yellow" title="Efface les stratagèmes saisis">
              ↺ Nouvelle partie
            </button>
          }
        >
          Escouade {analysis.players}/4
        </SectionTitle>

        {/* Steam */}
        <div className="mb-2 flex items-center gap-2 text-[10px]">
          <span
            className={`size-1.5 rounded-full ${
              !steamReady ? "bg-carbon-600" : steam.status === "error" ? "bg-automaton" : steam.status === "ok" ? "bg-emerald-400" : "bg-mot-yellow"
            }`}
          />
          <span className="min-w-0 flex-1 truncate text-carbon-400">
            {!steamReady
              ? "Steam non configuré (Réglages) : ajout manuel."
              : steam.status === "error"
                ? `Steam : ${steam.message}`
                : steam.status === "loading" && !steam.result
                  ? "Steam : recherche du groupe…"
                  : steam.result?.me?.lobbysteamid
                    ? `Steam : ${steam.result.lobby.length} ami(s) dans ton groupe`
                    : steam.result?.me?.gameid
                      ? `Steam : groupe privé ou solo${steam.result.playing.length ? ` · ${steam.result.playing.length} ami(s) en jeu` : ""}`
                      : "Steam : Helldivers 2 non détecté"}
          </span>
          {steamReady && (
            <button type="button" onClick={() => void runSteam()} disabled={steam.status === "loading"} className="tracking-wider text-carbon-400 uppercase hover:text-mot-yellow disabled:opacity-40">
              Actualiser
            </button>
          )}
        </div>

        <ul className="space-y-1.5">
          <MyCard picks={analysis.picks} role={analysis.role} />
          {mates.map((m) => (
            <MateCard
              key={m.id}
              m={m}
              onEdit={() => setEditing(m.id)}
              onLeave={() => setSquad(squad.map((x) => (x.id === m.id ? { ...x, active: false } : x)))}
            />
          ))}
        </ul>

        {mates.length < MAX_MATES && (
          <div className="mt-1.5">
            <form
              className="bevel-sm flex items-center gap-2 bg-carbon-800 px-2.5 py-1.5 focus-within:bg-carbon-700"
              onSubmit={(e) => {
                e.preventDefault();
                addMate();
              }}
            >
              <input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Ajouter un coéquipier (pseudo)…"
                spellCheck={false}
                maxLength={32}
                className="min-w-0 flex-1 bg-transparent text-[12px] text-white outline-none placeholder:text-carbon-400"
              />
              <button type="submit" disabled={!newName.trim()} className="text-[10px] font-bold tracking-wider text-mot-yellow uppercase disabled:opacity-40">
                + Ajouter
              </button>
            </form>
            {benched.length > 0 && (
              <div className="mt-1 flex flex-wrap items-center gap-1">
                <span className="text-[9px] tracking-wider text-carbon-400 uppercase">Récents :</span>
                {benched.slice(-8).map((m) => (
                  <span key={m.id} className="group inline-flex items-center bg-carbon-800 text-[10px]">
                    <button type="button" onClick={() => activate(m.id)} className="px-1.5 py-0.5 text-carbon-200 hover:text-mot-yellow" title="Ajouter à l'escouade">
                      + {m.name}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSquad(squad.filter((x) => x.id !== m.id))}
                      className="hidden px-1 text-carbon-400 group-hover:inline hover:text-automaton"
                      title="Oublier ce joueur"
                    >
                      ✕
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        <p className="mt-2 mb-1 text-[9px] tracking-[0.2em] text-carbon-400 uppercase">Je préfère jouer</p>
        <div className="flex flex-wrap gap-1">
          <Chip active={settings.myRole === null} onClick={() => update({ myRole: null })} title="L'overlay comble ce qui manque">
            Auto
          </Chip>
          {ROLES.map((r) => (
            <Chip key={r.id} active={settings.myRole === r.id} onClick={() => update({ myRole: r.id })} title={r.desc}>
              {r.label}
            </Chip>
          ))}
        </div>
      </section>

      {/* Analyse */}
      <section>
        <SectionTitle right={<span className="text-[9px] text-carbon-400">gris = équipe · couleur = toi · trait = besoin</span>}>Couverture</SectionTitle>
        <CoverageBars total={analysis.total} team={analysis.team} target={analysis.target} scale={analysis.players / 4} />
        {analysis.warnings.length > 0 && (
          <ul className="mt-2 space-y-0.5">
            {analysis.warnings.map((w) => (
              <li key={w} className="text-[10px] text-terminid">
                ▲ {w}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Équipement */}
      <section>
        <SectionTitle right={<Tag tone="yellow">{roleInfo(analysis.role).label}</Tag>}>Mes armes</SectionTitle>
        <p className="mb-1 text-[11px] leading-relaxed text-carbon-200">{gear.build.tip}</p>
        <ul>
          <SlotRow label="Principale" slot={gear.primary} />
          <SlotRow label="Secondaire" slot={gear.secondary} />
          <SlotRow label="Grenade" slot={gear.throwable} />
          <SlotRow label="Passif" slot={gear.passive} />
          <SlotRow label="Booster" slot={gear.booster} />
        </ul>
      </section>

      {/* Achats */}
      {advice.length > 0 && (
        <section>
          <SectionTitle>Achats conseillés</SectionTitle>
          <ul className="space-y-1.5">
            {advice.slice(0, 3).map((a, i) => (
              <li key={a.warbond.name} className="bevel-sm bg-carbon-800/80 px-2.5 py-2">
                <div className="flex items-center gap-2 text-[12px]">
                  <span className="font-mono text-[10px] text-mot-yellow">#{i + 1}</span>
                  <span className="flex-1 font-bold text-white">{a.warbond.name}</span>
                  <span className="text-[10px] text-carbon-400">{a.warbond.price.toLocaleString("fr-FR")} SC</span>
                </div>
                <p className="mt-0.5 text-[10px] text-carbon-200">
                  Débloque : <span className="text-mot-yellow">{a.items.map(shortOf).join(", ")}</span>
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="text-[10px] leading-relaxed text-carbon-400">
        Saisissez les stratagèmes visibles sur l'écran de largage : la recommandation se met à jour aussitôt. Stratagèmes de base à débloquer au vaisseau
        avec des réquisitions si besoin. Avis indicatifs.
      </p>
    </div>
  );
}
