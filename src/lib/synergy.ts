/**
 * Synergie d'escouade : à partir des stratagèmes choisis par les coéquipiers,
 * mesure ce qui manque à l'équipe contre une faction et recommande les
 * stratagèmes du joueur pour combler les manques.
 */
import { CAPABILITIES, STRATAGEMS, STRATAGEM_BY_NAME, type Capability, type Stratagem } from "../data/stratagems";
import type { Faction } from "../data/warbonds";
import { isOwned, sourceOf, type Source } from "./loadout";
import type { Role } from "./settings";

/** Besoins d'une escouade complète (4 joueurs) contre chaque faction. */
export const TARGETS: Record<Faction, Record<Capability, number>> = {
  terminids: { at: 5, medium: 2, horde: 7, defense: 2, supply: 2, protect: 1, mobility: 1 },
  automatons: { at: 5, medium: 6, horde: 3, defense: 2, supply: 2, protect: 2, mobility: 1 },
  illuminate: { at: 4, medium: 3, horde: 7, defense: 3, supply: 2, protect: 2, mobility: 1 },
};

const CAP_IDS = CAPABILITIES.map((c) => c.id);
const ROLE_CAPS: Record<Role, Capability[]> = {
  antitank: ["at", "medium"],
  horde: ["horde", "defense"],
  support: ["supply", "protect"],
  scout: ["mobility"],
};

export const capLabel = (c: Capability) => CAPABILITIES.find((x) => x.id === c)!.label;

function emptyCaps(): Record<Capability, number> {
  return { at: 0, medium: 0, horde: 0, defense: 0, supply: 0, protect: 0, mobility: 0 };
}

function addCaps(acc: Record<Capability, number>, st: Stratagem | undefined, factor = 1) {
  if (!st) return;
  for (const c of CAP_IDS) acc[c] += (st.caps[c] ?? 0) * factor;
}

export interface Pick {
  stratagem: Stratagem;
  owned: boolean;
  source: Source;
  /** Capacités que ce choix comble en priorité. */
  fills: Capability[];
}

export interface TeamAnalysis {
  players: number;
  target: Record<Capability, number>;
  /** Couverture apportée par les coéquipiers (inconnus = part moyenne). */
  team: Record<Capability, number>;
  /** Couverture totale après mes choix recommandés. */
  total: Record<Capability, number>;
  picks: Pick[];
  role: Role;
  warnings: string[];
}

function weaponUse(st: Stratagem) {
  return st.slot === "weapon" || st.slot === "weapon+backpack";
}
function backpackUse(st: Stratagem) {
  return st.slot === "backpack" || st.slot === "weapon+backpack";
}

export function analyzeTeam(opts: {
  faction: Faction;
  /** Stratagèmes de chaque coéquipier présent ([] = pas encore saisi). */
  teammates: string[][];
  owned: string[];
  preferredRole: Role | null;
}): TeamAnalysis {
  const { faction, teammates, owned, preferredRole } = opts;
  const players = 1 + teammates.length;
  const target = TARGETS[faction];
  const scale = players / 4;

  // Ce que l'équipe apporte déjà.
  const team = emptyCaps();
  const teamNames = new Set<string>();
  for (const picks of teammates) {
    if (picks.length === 0) {
      // Coéquipier pas encore saisi : on suppose une contribution moyenne.
      for (const c of CAP_IDS) team[c] += target[c] / 4;
      continue;
    }
    for (const n of picks) {
      teamNames.add(n);
      addCaps(team, STRATAGEM_BY_NAME.get(n));
    }
  }

  // Sélection gloutonne de mes 4 stratagèmes.
  const today = new Date().toISOString().slice(0, 10);
  const total = { ...team };
  const picks: Pick[] = [];
  let weapon = false;
  let backpack = false;
  const roleBias = preferredRole ? ROLE_CAPS[preferredRole] : [];

  for (let slot = 0; slot < 4; slot++) {
    let best: { st: Stratagem; score: number; owned: boolean; source: Source; fills: Capability[] } | null = null;
    for (const st of STRATAGEMS) {
      if (picks.some((p) => p.stratagem === st)) continue;
      if (weapon && weaponUse(st)) continue;
      if (backpack && backpackUse(st)) continue;
      const source = sourceOf(st.name, true);
      if (source.kind === "warbond" && source.warbond.released > today) continue;
      const has = source.kind !== "warbond" || isOwned(source.warbond, owned);

      let score = 0;
      const fills: { c: Capability; v: number }[] = [];
      for (const c of CAP_IDS) {
        const v = st.caps[c] ?? 0;
        if (!v) continue;
        const deficit = Math.max(0, target[c] * scale - total[c]);
        const filled = Math.min(v, deficit);
        score += filled + 0.15 * v * (target[c] / 5);
        if (filled > 0) fills.push({ c, v: filled });
        if (roleBias.includes(c)) score += 0.6 * v;
      }
      if (teamNames.has(st.name)) score -= st.category === "Sac à dos" || weaponUse(st) ? 2 : 0.5;
      if (!has) score *= 0.5;
      if (!best || score > best.score) {
        best = { st, score, owned: has, source, fills: fills.sort((a, b) => b.v - a.v).map((f) => f.c) };
      }
    }
    if (!best) break;
    picks.push({ stratagem: best.st, owned: best.owned, source: best.source, fills: best.fills.slice(0, 2) });
    addCaps(total, best.st);
    weapon ||= weaponUse(best.st);
    backpack ||= backpackUse(best.st);
  }

  // Rôle (pour les armes) : ce que mes choix apportent le plus.
  let role: Role = preferredRole ?? "antitank";
  if (!preferredRole) {
    const mine = emptyCaps();
    for (const p of picks) addCaps(mine, p.stratagem);
    const sums = (Object.keys(ROLE_CAPS) as Role[]).map((r) => [r, ROLE_CAPS[r].reduce((a, c) => a + mine[c], 0)] as const);
    role = [...sums].sort((a, b) => b[1] - a[1])[0][0];
  }

  // Alertes d'équipe.
  const warnings: string[] = [];
  for (const c of CAP_IDS) {
    const need = target[c] * scale;
    if (need >= 1 && total[c] < need * 0.6) warnings.push(`Encore faible en ${capLabel(c).toLowerCase()} : prévoyez-en dans les armes.`);
  }
  const allPicked = teammates.flat();
  const dupes = [...new Set(allPicked.filter((n, i) => allPicked.indexOf(n) !== i))].filter((n) => {
    const st = STRATAGEM_BY_NAME.get(n);
    return st && (st.category === "Sac à dos" || weaponUse(st));
  });
  for (const d of dupes) warnings.push(`${STRATAGEM_BY_NAME.get(d)!.short} pris en double dans l'équipe.`);

  return { players, target, team, total, picks, role, warnings };
}
