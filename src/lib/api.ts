/**
 * Service d'accès à l'API communautaire Helldivers 2 (https://api.helldivers2.dev).
 *
 * - Les requêtes passent par le plugin HTTP de Tauri (côté Rust) : pas de souci
 *   de CORS et le domaine est restreint par les capabilities.
 * - Cache mémoire + localStorage : au démarrage on affiche les dernières données
 *   connues, et une panne de l'API ne vide jamais l'affichage.
 * - Rafraîchissement toutes les 60 s, avec repli progressif en cas d'erreur.
 */
import { fetch as tauriFetch } from "@tauri-apps/plugin-http";

export const API_BASE = "https://api.helldivers2.dev/api/v1";
export const REFRESH_MS = 60_000;
const REQUEST_TIMEOUT_MS = 12_000;
const CACHE_KEY = "mot.cache.v1";

/**
 * En-têtes exigés par les mainteneurs de l'API : sans X-Super-Client ET
 * X-Super-Contact, l'API répond HTTP 400.
 */
const HEADERS: Record<string, string> = {
  Accept: "application/json",
  "Accept-Language": "fr-FR",
  "X-Super-Client": "ministry-of-truth-overlay",
  "X-Super-Contact": "ministry-of-truth-overlay",
};

// --- Types (schéma v1, champs volontairement optionnels : on reste défensif) ---

export interface AssignmentTask {
  type: number;
  values: number[];
  valueTypes: number[];
}

export interface Assignment {
  id: number;
  progress: number[];
  title?: string | null;
  briefing?: string | null;
  description?: string | null;
  tasks: AssignmentTask[];
  reward?: { type: number; amount: number } | null;
  expiration: string;
  /** Drapeaux bruts de l'ordre (voir isOptionOrder). */
  flags?: number;
}

export interface WarStatistics {
  missionsWon?: number;
  missionsLost?: number;
  missionSuccessRate?: number;
  playerCount?: number;
  terminidKills?: number;
  automatonKills?: number;
  illuminateKills?: number;
  deaths?: number;
}

export interface War {
  started?: string;
  ended?: string;
  now?: string;
  factions?: string[];
  impactMultiplier?: number;
  statistics?: WarStatistics;
}

export interface Campaign {
  id: number;
  type?: number;
  faction?: string;
  planet: {
    index: number;
    name: string;
    sector?: string;
    health: number;
    maxHealth: number;
    currentOwner?: string;
    event?: {
      faction?: string;
      health: number;
      maxHealth: number;
      endTime?: string;
    } | null;
    statistics?: { playerCount?: number };
    biome?: { name?: string; description?: string } | null;
    hazards?: { name?: string; description?: string }[];
  };
}

export interface WarSnapshot {
  war: War | null;
  assignments: Assignment[];
  campaigns: Campaign[];
  fetchedAt: number;
}

export interface WarDataState {
  data: WarSnapshot | null;
  loading: boolean;
  error: string | null;
  /** true si les données affichées proviennent du cache (dernière requête en échec). */
  stale: boolean;
  lastAttempt: number | null;
}

// --- Requêtes ----------------------------------------------------------------

class ApiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
  }
}

async function getJson<T>(path: string, base = API_BASE, headers = HEADERS): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await tauriFetch(`${base}${path}`, {
      method: "GET",
      headers,
      signal: controller.signal,
      connectTimeout: REQUEST_TIMEOUT_MS,
    });
    if (!res.ok) {
      const reason =
        res.status === 429
          ? "limite de requêtes atteinte"
          : res.status >= 500
            ? "API indisponible"
            : "requête refusée";
      throw new ApiError(`${path} : ${reason} (HTTP ${res.status})`, res.status);
    }
    return (await res.json()) as T;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    if (controller.signal.aborted) throw new ApiError(`${path} : délai dépassé`);
    throw new ApiError(`${path} : ${e instanceof Error ? e.message : String(e)}`);
  } finally {
    clearTimeout(timer);
  }
}

// --- Repli : API officielle du jeu (celle que l'API communautaire relaie) ------

const OFFICIAL_BASE = "https://api.live.prod.thehelldiversgame.com/api";
const WAR_ID = 801;
const OFFICIAL_HEADERS: Record<string, string> = { Accept: "application/json", "Accept-Language": "fr-FR" };

interface RawAssignment {
  id32: number;
  progress: number[];
  expiresIn: number;
  setting: {
    overrideTitle?: string;
    overrideBrief?: string;
    taskDescription?: string;
    tasks: AssignmentTask[];
    reward?: { type: number; amount: number } | null;
    flags?: number;
  };
}

/** Ordres Majeurs depuis l'API officielle, convertis au schéma v1. */
async function fetchOfficialAssignments(): Promise<Assignment[]> {
  const raw = await getJson<RawAssignment[]>(`/v2/Assignment/War/${WAR_ID}`, OFFICIAL_BASE, OFFICIAL_HEADERS);
  if (!Array.isArray(raw)) throw new ApiError("API officielle : réponse inattendue");
  const now = Date.now();
  return raw.map((r) => ({
    id: r.id32,
    progress: r.progress ?? [],
    title: r.setting?.overrideTitle || null,
    briefing: r.setting?.overrideBrief || null,
    description: r.setting?.taskDescription || null,
    tasks: r.setting?.tasks ?? [],
    reward: r.setting?.reward ?? null,
    expiration: new Date(now + (r.expiresIn ?? 0) * 1000).toISOString(),
    flags: r.setting?.flags,
  }));
}

/** /assignments communautaire, puis API officielle en cas d'échec. */
async function fetchAssignments(): Promise<Assignment[]> {
  try {
    const list = await getJson<Assignment[]>("/assignments");
    if (Array.isArray(list)) return sanitizeAssignments(list);
    throw new ApiError("/assignments : réponse inattendue");
  } catch (e) {
    try {
      return sanitizeAssignments(await fetchOfficialAssignments());
    } catch {
      throw e;
    }
  }
}

/**
 * Récupère les 3 ressources. Les Ordres Majeurs sont prioritaires : si seuls
 * /war ou /campaigns échouent, on garde la valeur précédente pour ceux-ci.
 */
async function fetchSnapshot(prev: WarSnapshot | null): Promise<{ snap: WarSnapshot; partialError: string | null }> {
  const [war, assignments, campaigns] = await Promise.allSettled([
    getJson<War>("/war"),
    fetchAssignments(),
    getJson<Campaign[]>("/campaigns"),
  ]);

  if (assignments.status === "rejected" && war.status === "rejected") {
    throw assignments.reason;
  }

  const errors = [war, assignments, campaigns]
    .filter((r): r is PromiseRejectedResult => r.status === "rejected")
    .map((r) => (r.reason instanceof Error ? r.reason.message : String(r.reason)));

  return {
    snap: {
      war: war.status === "fulfilled" ? war.value : (prev?.war ?? null),
      assignments:
        assignments.status === "fulfilled" && Array.isArray(assignments.value)
          ? assignments.value
          : (prev?.assignments ?? []),
      campaigns:
        campaigns.status === "fulfilled" && Array.isArray(campaigns.value)
          ? sanitizeCampaigns(campaigns.value)
          : (prev?.campaigns ?? []),
      fetchedAt: Date.now(),
    },
    partialError: errors.length ? errors.join(" · ") : null,
  };
}

// --- Validation -----------------------------------------------------------------
// Une entrée mal formée (API qui change de schéma, cache ancien) est écartée
// plutôt que de faire planter tout l'affichage.

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;
const nums = (v: unknown): number[] => (Array.isArray(v) ? v.filter((x): x is number => typeof x === "number") : []);

export function sanitizeAssignments(list: unknown): Assignment[] {
  if (!Array.isArray(list)) return [];
  return list
    .filter((a): a is Assignment => isObj(a) && typeof a.id === "number" && Array.isArray(a.tasks))
    .map((a) => ({
      ...a,
      progress: nums(a.progress),
      tasks: a.tasks.filter(isObj).map((t) => ({ type: Number(t.type) || 0, values: nums(t.values), valueTypes: nums(t.valueTypes) })),
      expiration: typeof a.expiration === "string" ? a.expiration : "",
    }));
}

export function sanitizeCampaigns(list: unknown): Campaign[] {
  if (!Array.isArray(list)) return [];
  return list.filter(
    (c): c is Campaign =>
      isObj(c) &&
      typeof c.id === "number" &&
      isObj(c.planet) &&
      typeof c.planet.name === "string" &&
      typeof c.planet.health === "number" &&
      typeof c.planet.maxHealth === "number",
  );
}

// --- Cache -------------------------------------------------------------------

function readCache(): WarSnapshot | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const snap = JSON.parse(raw) as WarSnapshot;
    return {
      war: snap.war ?? null,
      assignments: sanitizeAssignments(snap.assignments),
      campaigns: sanitizeCampaigns(snap.campaigns),
      fetchedAt: typeof snap.fetchedAt === "number" ? snap.fetchedAt : 0,
    };
  } catch {
    return null;
  }
}

function writeCache(snap: WarSnapshot) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(snap));
  } catch {
    /* stockage indisponible : on ignore */
  }
}

// --- Store observable (utilisé via useSyncExternalStore) ----------------------

type Listener = () => void;

class WarDataStore {
  private state: WarDataState;
  private listeners = new Set<Listener>();
  private timer: ReturnType<typeof setTimeout> | null = null;
  private failures = 0;
  private inFlight = false;

  constructor() {
    const cached = readCache();
    this.state = { data: cached, loading: true, error: null, stale: !!cached, lastAttempt: null };
  }

  getState = () => this.state;

  subscribe = (l: Listener) => {
    this.listeners.add(l);
    if (this.listeners.size === 1) this.start();
    return () => {
      this.listeners.delete(l);
      if (this.listeners.size === 0) this.stop();
    };
  };

  private set(patch: Partial<WarDataState>) {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((l) => l());
  }

  private start() {
    void this.refresh();
  }

  private stop() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }

  private schedule(ms: number) {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.refresh(), ms);
  }

  /** Force un rafraîchissement immédiat (bouton « Actualiser »). */
  refresh = async () => {
    if (this.inFlight) return;
    this.inFlight = true;
    this.set({ loading: true, lastAttempt: Date.now() });
    try {
      const { snap, partialError } = await fetchSnapshot(this.state.data);
      writeCache(snap);
      this.failures = 0;
      this.set({ data: snap, loading: false, error: partialError, stale: false });
      this.schedule(REFRESH_MS);
    } catch (e) {
      this.failures += 1;
      this.set({
        loading: false,
        error: e instanceof Error ? e.message : String(e),
        stale: !!this.state.data,
      });
      // Repli : 15 s, 30 s, puis 60 s maximum.
      this.schedule(Math.min(REFRESH_MS, 15_000 * 2 ** (this.failures - 1)));
    } finally {
      this.inFlight = false;
    }
  };
}

export const warStore = new WarDataStore();

// --- Helpers métier -------------------------------------------------------------

/** valueType 3 = objectif chiffré (quantité à atteindre) dans le schéma v1. */
const VALUE_TYPE_GOAL = 3;

export interface TaskProgress {
  current: number;
  goal: number;
  ratio: number;
}

export function taskProgress(a: Assignment, i: number): TaskProgress {
  const task = a.tasks[i];
  const current = a.progress?.[i] ?? 0;
  const goalIdx = task?.valueTypes?.indexOf(VALUE_TYPE_GOAL) ?? -1;
  const goal = goalIdx >= 0 ? (task.values[goalIdx] ?? 1) : 1;
  const ratio = goal > 0 ? Math.max(0, Math.min(1, current / goal)) : 0;
  return { current, goal, ratio };
}

/**
 * Ordre « à options » : remplir UN des objectifs suffit (le jeu affiche
 * « Option 1 / Option 2 … »). Heuristique : bit 2 des drapeaux, relevé sur
 * l'ordre 1718331013 (flags = 3, briefing « … ou … », options dans le jeu).
 */
export function isOptionOrder(a: Assignment): boolean {
  return a.tasks.length > 1 && ((a.flags ?? 0) & 2) !== 0;
}

/**
 * Progression globale (%) d'un Ordre Majeur : moyenne des objectifs, ou
 * meilleur objectif pour un ordre à options.
 */
export function assignmentProgress(a: Assignment): number {
  if (!a.tasks?.length) return 0;
  const ratios = a.tasks.map((_t, i) => taskProgress(a, i).ratio);
  if (isOptionOrder(a)) return Math.max(...ratios) * 100;
  return (ratios.reduce((x, y) => x + y, 0) / ratios.length) * 100;
}

/** Ordres encore en cours (un ordre expiré resté en cache est écarté). */
export function activeAssignments(list: Assignment[] | undefined, now = Date.now()): Assignment[] {
  return (list ?? []).filter((a) => {
    const end = Date.parse(a.expiration);
    return Number.isNaN(end) || end > now;
  });
}

export function campaignLiberation(c: Campaign): { pct: number; defense: boolean } {
  const ev = c.planet.event;
  if (ev && ev.maxHealth > 0) {
    return { pct: (1 - ev.health / ev.maxHealth) * 100, defense: true };
  }
  const max = c.planet.maxHealth || 1;
  return { pct: (1 - c.planet.health / max) * 100, defense: false };
}

export function formatRemaining(iso: string, now = Date.now()): string {
  const end = Date.parse(iso);
  if (Number.isNaN(end)) return "—";
  let s = Math.floor((end - now) / 1000);
  if (s <= 0) return "Expiré";
  const d = Math.floor(s / 86_400);
  s -= d * 86_400;
  const h = Math.floor(s / 3600);
  s -= h * 3600;
  const m = Math.floor(s / 60);
  if (d > 0) return `${d}j ${h}h ${String(m).padStart(2, "0")}m`;
  if (h > 0) return `${h}h ${String(m).padStart(2, "0")}m`;
  return `${m}m`;
}

export function formatNumber(n: number | undefined): string {
  if (n === undefined || n === null || Number.isNaN(n)) return "—";
  return new Intl.NumberFormat("fr-FR", { notation: n >= 1e6 ? "compact" : "standard", maximumFractionDigits: 1 }).format(n);
}
