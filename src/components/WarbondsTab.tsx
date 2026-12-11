import { useMemo, useState, type ReactNode } from "react";
import { PASSIVES, WARBONDS, type Faction, type Tier, type Warbond } from "../data/warbonds";
import type { Settings } from "../lib/settings";
import { isOwned } from "../lib/loadout";
import { SectionTitle } from "./ui";

// --- Libellés --------------------------------------------------------------------

const TIER_LABEL: Record<Tier, string> = {
  standard: "Gratuit",
  essential: "Essentiel",
  premium: "Premium",
  legendary: "Légendaire",
};

const TIER_BAR: Record<Tier, string> = {
  standard: "bg-super-earth",
  essential: "bg-emerald-400",
  premium: "bg-mot-yellow",
  legendary: "bg-illuminate",
};

const FACTIONS: { id: Faction; label: string; dot: string; text: string }[] = [
  { id: "terminids", label: "Terminides", dot: "bg-terminid", text: "text-terminid" },
  { id: "automatons", label: "Automates", dot: "bg-automaton", text: "text-automaton" },
  { id: "illuminate", label: "Illuminés", dot: "bg-illuminate", text: "text-illuminate" },
];

const PRIORITY_LABEL = { 3: "Prioritaire", 2: "Recommandé", 1: "Optionnel" } as const;

type TierFilter = "all" | "owned" | "cheap" | "premium" | "legendary";
const TIER_FILTERS: { id: TierFilter; label: string }[] = [
  { id: "all", label: "Tous" },
  { id: "owned", label: "Possédés" },
  { id: "cheap", label: "Gratuit / 700" },
  { id: "premium", label: "Premium" },
  { id: "legendary", label: "Légendaire" },
];

type Sort = "priority" | "recent";

const CATEGORIES = [
  { key: "primaries", label: "Armes principales" },
  { key: "secondaries", label: "Armes secondaires" },
  { key: "throwables", label: "Grenades" },
  { key: "stratagems", label: "Stratagèmes" },
  { key: "boosters", label: "Boosters" },
] as const;

// --- Utilitaires -------------------------------------------------------------------

const MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

function formatMonth(iso: string): string {
  const [y, m] = iso.split("-");
  return `${MONTHS[Number(m) - 1] ?? m} ${y}`;
}

function normalize(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

function allItems(w: Warbond): string[] {
  return [
    ...w.primaries,
    ...w.secondaries,
    ...w.throwables,
    ...w.stratagems,
    ...w.boosters,
    ...w.armors.flatMap((a) => [a.name, a.passive ?? ""]),
  ].filter(Boolean);
}

function status(w: Warbond, today: string): "upcoming" | "new" | null {
  if (w.released > today) return "upcoming";
  const days = (Date.parse(today) - Date.parse(w.released)) / 86_400_000;
  return days <= 45 ? "new" : null;
}

// --- Composants --------------------------------------------------------------------

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`bevel-sm px-2 py-1 text-[10px] font-bold tracking-wider uppercase transition-colors ${
        active ? "bg-mot-yellow text-carbon-950" : "bg-carbon-800 text-carbon-400 hover:bg-carbon-700 hover:text-white"
      }`}
    >
      {children}
    </button>
  );
}

function PriorityPips({ value }: { value: 1 | 2 | 3 }) {
  return (
    <span className="flex gap-0.5" title={`Priorité d'achat : ${PRIORITY_LABEL[value]}`}>
      {[1, 2, 3].map((i) => (
        <span key={i} className={`h-2.5 w-1.5 -skew-x-12 ${i <= value ? "bg-mot-yellow" : "bg-carbon-600"}`} />
      ))}
    </span>
  );
}

function Highlight({ text, query }: { text: string; query: string }) {
  if (!query) return <>{text}</>;
  const idx = normalize(text).indexOf(query);
  if (idx < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="bg-mot-yellow px-0.5 text-carbon-950">{text.slice(idx, idx + query.length)}</mark>
      {text.slice(idx + query.length)}
    </>
  );
}

function WarbondDetails({ w, query }: { w: Warbond; query: string }) {
  return (
    <div className="space-y-3 border-l-2 border-mot-yellow bg-carbon-900/85 px-3 py-2.5">
      <div className="bevel-sm bg-carbon-800 px-2.5 py-2">
        <p className="text-[9px] font-bold tracking-[0.2em] text-mot-yellow uppercase">
          Conseil · {PRIORITY_LABEL[w.priority]}
        </p>
        <p className="mt-0.5 text-[12px] leading-relaxed text-carbon-200">{w.verdict}</p>
      </div>

      {CATEGORIES.map(({ key, label }) =>
        w[key].length ? (
          <div key={key}>
            <p className="mb-1 text-[9px] font-bold tracking-[0.2em] text-carbon-400 uppercase">{label}</p>
            <div className="flex flex-wrap gap-1">
              {w[key].map((item) => (
                <span key={item} className="bg-carbon-700 px-1.5 py-0.5 text-[11px] text-white">
                  <Highlight text={item} query={query} />
                </span>
              ))}
            </div>
          </div>
        ) : null,
      )}

      <div>
        <p className="mb-1 text-[9px] font-bold tracking-[0.2em] text-carbon-400 uppercase">Armures</p>
        <ul className="space-y-1">
          {w.armors.map((a) => (
            <li key={a.name} className="bg-carbon-800/80 px-2 py-1">
              <div className="flex items-center gap-2 text-[11px]">
                <span className="flex-1 text-white">
                  <Highlight text={a.name} query={query} />
                </span>
                <span className="text-[9px] tracking-wider text-carbon-400 uppercase">{a.weight}</span>
              </div>
              {a.passive ? (
                <p className="mt-0.5 text-[10px] leading-snug">
                  <span className="font-bold text-mot-yellow">
                    <Highlight text={a.passive} query={query} />
                  </span>
                  {PASSIVES[a.passive] && <span className="text-carbon-400"> — {PASSIVES[a.passive]}</span>}
                </p>
              ) : (
                <p className="mt-0.5 text-[10px] text-carbon-400 italic">Passif non vérifié</p>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function WarbondCard({
  w,
  open,
  onToggle,
  query,
  today,
  owned,
  onOwned,
}: {
  w: Warbond;
  open: boolean;
  onToggle: () => void;
  query: string;
  today: string;
  owned: boolean;
  onOwned: (v: boolean) => void;
}) {
  const st = status(w, today);
  const matches = query && !normalize(w.name).includes(query) ? allItems(w).filter((i) => normalize(i).includes(query)) : [];

  return (
    <li>
      <div className="flex gap-1">
      <button
        type="button"
        role="checkbox"
        aria-checked={owned}
        disabled={w.price === 0}
        onClick={() => onOwned(!owned)}
        title={w.price === 0 ? "Gratuit : toujours possédé" : owned ? "Possédé — cliquer pour retirer" : "Je le possède"}
        className={`bevel-sm flex w-7 shrink-0 items-center justify-center text-[12px] font-bold transition-colors ${
          owned ? "bg-mot-yellow text-carbon-950" : "bg-carbon-800/75 text-carbon-600 hover:bg-carbon-700 hover:text-carbon-200"
        } disabled:opacity-60`}
      >
        {owned ? "✓" : "+"}
      </button>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className={`bevel-sm flex w-full gap-2.5 px-2.5 py-2 text-left transition-colors ${
          open ? "bg-carbon-700" : "bg-carbon-800/75 hover:bg-carbon-700"
        }`}
      >
        <span className={`w-1 shrink-0 self-stretch ${TIER_BAR[w.tier]}`} />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            <span className="truncate text-[13px] font-bold text-white">
              <Highlight text={w.name} query={query} />
            </span>
            {st === "new" && <span className="bg-emerald-400 px-1 text-[8px] font-bold tracking-wider text-carbon-950 uppercase">Nouveau</span>}
            {st === "upcoming" && <span className="bg-super-earth px-1 text-[8px] font-bold tracking-wider text-carbon-950 uppercase">À venir</span>}
            <span className="flex-1" />
            <PriorityPips value={w.priority} />
          </span>
          <span className="mt-0.5 block truncate text-[11px] text-carbon-200">{w.theme}</span>
          <span className="mt-1 flex items-center gap-2 text-[9px] tracking-wider text-carbon-400 uppercase">
            <span className={w.price === 0 ? "text-super-earth" : "text-carbon-200"}>
              {w.price === 0 ? "Gratuit" : `${w.price.toLocaleString("fr-FR")} SC`}
            </span>
            <span>·</span>
            <span>{TIER_LABEL[w.tier]}</span>
            <span>·</span>
            <span>{formatMonth(w.released)}</span>
            <span className="flex-1" />
            {FACTIONS.filter((f) => w.factions.includes(f.id)).map((f) => (
              <span key={f.id} title={`Efficace contre : ${f.label}`} className={`size-1.5 rounded-full ${f.dot}`} />
            ))}
          </span>
          {matches.length > 0 && (
            <span className="mt-1 block truncate text-[10px] text-carbon-400">
              Contient : <span className="text-mot-yellow">{matches.slice(0, 3).join(", ")}</span>
            </span>
          )}
        </span>
      </button>
      </div>
      {open && <WarbondDetails w={w} query={query} />}
    </li>
  );
}

export function WarbondsTab({ settings, update }: { settings: Settings; update: (p: Partial<Settings>) => void }) {
  const setOwned = (name: string, v: boolean) =>
    update({ ownedWarbonds: v ? [...new Set([...settings.ownedWarbonds, name])] : settings.ownedWarbonds.filter((n) => n !== name) });
  const [open, setOpen] = useState<string | null>(null);
  const [rawQuery, setRawQuery] = useState("");
  const [tier, setTier] = useState<TierFilter>("all");
  const [faction, setFaction] = useState<Faction | null>(null);
  const [sort, setSort] = useState<Sort>("priority");

  const today = new Date().toISOString().slice(0, 10);
  const query = normalize(rawQuery.trim());

  const list = useMemo(() => {
    return WARBONDS.filter((w) => {
      if (tier === "owned" && !isOwned(w, settings.ownedWarbonds)) return false;
      if (tier === "cheap" && w.price > 700) return false;
      if (tier === "premium" && w.tier !== "premium") return false;
      if (tier === "legendary" && w.tier !== "legendary") return false;
      if (faction && !w.factions.includes(faction)) return false;
      if (query && !normalize(w.name).includes(query) && !allItems(w).some((i) => normalize(i).includes(query))) return false;
      return true;
    }).sort((a, b) => {
      if (sort === "priority") {
        // Les Warbonds à venir passent en fin de liste.
        const ua = a.released > today ? 1 : 0;
        const ub = b.released > today ? 1 : 0;
        if (ua !== ub) return ua - ub;
        if (a.priority !== b.priority) return b.priority - a.priority;
      }
      return b.released.localeCompare(a.released);
    });
  }, [tier, faction, query, sort, today, settings.ownedWarbonds]);

  // Une recherche qui ne vise qu'un Warbond l'ouvre directement.
  const autoOpen = query && list.length === 1 ? list[0].name : null;

  return (
    <div>
      <SectionTitle right={<span className="text-[10px] text-carbon-400">{WARBONDS.length} Warbonds</span>}>Guide Warbonds</SectionTitle>

      {/* Recherche */}
      <div className="bevel-sm mb-2 flex items-center gap-2 bg-carbon-800 px-2.5 py-1.5 focus-within:bg-carbon-700">
        <svg viewBox="0 0 24 24" className="size-3.5 shrink-0 text-carbon-400" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-4-4" />
        </svg>
        <input
          type="search"
          value={rawQuery}
          onChange={(e) => setRawQuery(e.target.value)}
          onKeyDown={(e) => {
            // Échap vide d'abord la recherche avant de fermer le menu.
            if (e.key === "Escape" && rawQuery) {
              e.preventDefault();
              setRawQuery("");
            }
          }}
          placeholder="Arme, armure, passif… (ex. Crossbow)"
          spellCheck={false}
          className="min-w-0 flex-1 bg-transparent text-[12px] text-white outline-none placeholder:text-carbon-400 [&::-webkit-search-cancel-button]:hidden"
        />
        {rawQuery && (
          <button type="button" onClick={() => setRawQuery("")} className="text-[11px] text-carbon-400 hover:text-white" title="Effacer">
            ✕
          </button>
        )}
      </div>

      {/* Filtres */}
      <div className="mb-1.5 flex flex-wrap gap-1">
        {TIER_FILTERS.map((t) => (
          <Chip key={t.id} active={tier === t.id} onClick={() => setTier(t.id)}>
            {t.label}
          </Chip>
        ))}
      </div>
      <div className="mb-2 flex flex-wrap items-center gap-1">
        <Chip active={faction === null} onClick={() => setFaction(null)}>
          Toutes
        </Chip>
        {FACTIONS.map((f) => (
          <Chip key={f.id} active={faction === f.id} onClick={() => setFaction(faction === f.id ? null : f.id)}>
            <span className="flex items-center gap-1">
              <span className={`size-1.5 rounded-full ${f.dot}`} />
              {f.label}
            </span>
          </Chip>
        ))}
        <span className="flex-1" />
        <button
          type="button"
          onClick={() => setSort(sort === "priority" ? "recent" : "priority")}
          className="text-[10px] tracking-wider text-carbon-400 uppercase hover:text-mot-yellow"
          title="Changer le tri"
        >
          ⇅ {sort === "priority" ? "Priorité" : "Récents"}
        </button>
      </div>

      {list.length ? (
        <ul className="space-y-1.5">
          {list.map((w) => {
            const isOpen = open === w.name || autoOpen === w.name;
            return (
              <WarbondCard
                key={w.name}
                w={w}
                open={isOpen}
                onToggle={() => setOpen(isOpen ? null : w.name)}
                query={query}
                today={today}
                owned={isOwned(w, settings.ownedWarbonds)}
                onOwned={(v) => setOwned(w.name, v)}
              />
            );
          })}
        </ul>
      ) : (
        <p className="py-4 text-center text-[12px] text-carbon-400">Aucun Warbond ne correspond.</p>
      )}

      <p className="mt-3 text-[10px] leading-relaxed text-carbon-400">
        <span className="text-mot-yellow">✓</span> = Warbond possédé (sert aux builds de l'onglet Escouade) ·{" "}
        <span className="text-mot-yellow">▮▮▮</span> priorité d'achat suggérée (avis indicatif) · points = factions où le Warbond brille. Contenu
        relevé sur le wiki Helldivers (déc. 2026).
      </p>
    </div>
  );
}
