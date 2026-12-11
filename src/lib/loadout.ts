/**
 * Résolution des builds : choisit, pour chaque emplacement, le meilleur objet
 * possédé et calcule les achats conseillés (Warbonds et stratagèmes).
 */
import { BASE_ITEMS, BUILDS, ROLE_PRIORITY, type Build } from "../data/builds";
import { WARBONDS, type Faction, type Warbond } from "../data/warbonds";
import { STRATAGEM_BY_NAME } from "../data/stratagems";
import type { Role, SquadMember } from "./settings";

export function isOwned(w: Warbond, owned: string[]): boolean {
  return w.price === 0 || owned.includes(w.name);
}

// Index objet → Warbond (calculé une fois).
const ITEM_SOURCE = new Map<string, Warbond>();
const PASSIVE_SOURCES = new Map<string, Warbond[]>();
for (const w of WARBONDS) {
  for (const item of [...w.primaries, ...w.secondaries, ...w.throwables, ...w.stratagems, ...w.boosters]) {
    if (!ITEM_SOURCE.has(item)) ITEM_SOURCE.set(item, w);
  }
  for (const a of w.armors) {
    if (!a.passive) continue;
    const list = PASSIVE_SOURCES.get(a.passive) ?? [];
    if (!list.includes(w)) list.push(w);
    PASSIVE_SOURCES.set(a.passive, list);
  }
}

export type Source =
  | { kind: "warbond"; warbond: Warbond }
  | { kind: "base" }
  /** Stratagème de base : déblocage au vaisseau avec des réquisitions. */
  | { kind: "requisition" };

export function sourceOf(item: string, isStratagem: boolean): Source {
  const w = ITEM_SOURCE.get(item);
  if (w) return { kind: "warbond", warbond: w };
  if (isStratagem && (BASE_ITEMS.has(item) || STRATAGEM_BY_NAME.has(item))) return { kind: "requisition" };
  return { kind: "base" };
}

function ownsItem(item: string, owned: string[], isStratagem: boolean): boolean {
  const s = sourceOf(item, isStratagem);
  return s.kind !== "warbond" || isOwned(s.warbond, owned);
}

function ownsPassive(passive: string, owned: string[]): boolean {
  return (PASSIVE_SOURCES.get(passive) ?? []).some((w) => isOwned(w, owned));
}

export interface ResolvedSlot {
  /** Objet retenu (le meilleur possédé, sinon le meilleur tout court). */
  pick: string;
  pickOwned: boolean;
  pickSource: Source;
  /** Meilleur choix, s'il n'est pas possédé (conseil d'achat). */
  upgrade: { item: string; source: Source } | null;
}

export function resolve(options: string[], owned: string[], isStratagem = false): ResolvedSlot {
  const best = options[0];
  const ownedPick = options.find((o) => ownsItem(o, owned, isStratagem));
  const pick = ownedPick ?? best;
  return {
    pick,
    pickOwned: !!ownedPick,
    pickSource: sourceOf(pick, isStratagem),
    upgrade: pick !== best ? { item: best, source: sourceOf(best, isStratagem) } : null,
  };
}

export function resolvePassive(options: string[], owned: string[]): ResolvedSlot & { warbonds: Warbond[] } {
  const best = options[0];
  const ownedPick = options.find((p) => ownsPassive(p, owned));
  const pick = ownedPick ?? best;
  const sources = PASSIVE_SOURCES.get(pick) ?? [];
  const bestSources = PASSIVE_SOURCES.get(best) ?? [];
  return {
    pick,
    pickOwned: !!ownedPick,
    pickSource: sources[0] ? { kind: "warbond", warbond: sources[0] } : { kind: "base" },
    upgrade: pick !== best && bestSources[0] ? { item: best, source: { kind: "warbond", warbond: bestSources[0] } } : null,
    warbonds: ownedPick ? sources.filter((w) => isOwned(w, owned)) : sources,
  };
}

export interface ResolvedBuild {
  build: Build;
  primary: ResolvedSlot;
  secondary: ResolvedSlot;
  throwable: ResolvedSlot;
  passive: ReturnType<typeof resolvePassive>;
  stratagems: ResolvedSlot[];
  booster: ResolvedSlot;
}

export function resolveBuild(faction: Faction, role: Role, owned: string[]): ResolvedBuild {
  const build = BUILDS[faction][role];
  return {
    build,
    primary: resolve(build.primary, owned),
    secondary: resolve(build.secondary, owned),
    throwable: resolve(build.throwable, owned),
    passive: resolvePassive(build.passive, owned),
    stratagems: build.stratagems.map((s) => resolve(s, owned, true)),
    booster: resolve(build.booster, owned),
  };
}

export interface PurchaseAdvice {
  warbond: Warbond;
  items: string[];
}

/** Warbonds à acheter en priorité pour améliorer un build (le plus utile d'abord). */
export function purchaseAdvice(r: ResolvedBuild, owned: string[]): PurchaseAdvice[] {
  const byWarbond = new Map<string, PurchaseAdvice>();
  const slots = [r.primary, r.secondary, r.throwable, r.passive, ...r.stratagems, r.booster];
  for (const s of slots) {
    const target = s.upgrade ?? (!s.pickOwned ? { item: s.pick, source: s.pickSource } : null);
    if (!target || target.source.kind !== "warbond") continue;
    const w = target.source.warbond;
    if (isOwned(w, owned) || w.released > new Date().toISOString().slice(0, 10)) continue;
    const entry = byWarbond.get(w.name) ?? { warbond: w, items: [] };
    if (!entry.items.includes(target.item)) entry.items.push(target.item);
    byWarbond.set(w.name, entry);
  }
  return [...byWarbond.values()].sort((a, b) => b.items.length - a.items.length || b.warbond.priority - a.warbond.priority);
}

/** Stratagèmes de base (réquisitions) du build, à débloquer au vaisseau si besoin. */
export function requisitionStratagems(r: ResolvedBuild): string[] {
  return r.stratagems.filter((s) => s.pickSource.kind === "requisition").map((s) => s.pick);
}

// --- Escouade ---------------------------------------------------------------------

export interface Assignment {
  /** "me" ou l'id du coéquipier. */
  id: string;
  name: string;
  role: Role;
  /** true si le rôle vient de la préférence du joueur. */
  chosen: boolean;
}

/**
 * Répartit les rôles : d'abord les préférences fixes (coéquipiers puis moi),
 * ensuite les joueurs flexibles prennent les rôles manquants par priorité.
 */
export function assignRoles(myRole: Role | null, members: SquadMember[]): { assignments: Assignment[]; missing: Role[]; doubled: Role[] } {
  const active = members.filter((m) => m.active).slice(0, 3);
  const taken: Role[] = [];
  const result: Assignment[] = [];

  const me: Assignment | null = myRole ? { id: "me", name: "Moi", role: myRole, chosen: true } : null;
  for (const m of active) {
    if (m.role) {
      result.push({ id: m.id, name: m.name, role: m.role, chosen: true });
      taken.push(m.role);
    }
  }
  if (me) taken.push(me.role);

  const nextFree = () => ROLE_PRIORITY.find((r) => !taken.includes(r)) ?? ROLE_PRIORITY[taken.length % ROLE_PRIORITY.length];
  const finalMe = me ?? { id: "me", name: "Moi", role: nextFree(), chosen: false };
  if (!me) taken.push(finalMe.role);
  for (const m of active) {
    if (!m.role) {
      const role = nextFree();
      taken.push(role);
      result.push({ id: m.id, name: m.name, role, chosen: false });
    }
  }

  const assignments = [finalMe, ...result];
  const roles = assignments.map((a) => a.role);
  return {
    assignments,
    missing: ROLE_PRIORITY.filter((r) => !roles.includes(r)),
    doubled: ROLE_PRIORITY.filter((r) => roles.filter((x) => x === r).length > 1),
  };
}
