import { useMemo, useState } from "react";
import { CATEGORIES, STRATAGEMS, type Category } from "../data/stratagems";

const CAT_COLOR: Record<Category, string> = {
  "Arme de soutien": "border-super-earth",
  "Sac à dos": "border-super-earth",
  Orbital: "border-automaton",
  Aigle: "border-automaton",
  Défense: "border-emerald-400",
  Véhicule: "border-terminid",
};

function normalize(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

/**
 * Sélecteur plein panneau : 4 stratagèmes maximum, recherche et catégories.
 * Pensé pour être rempli en quelques secondes sur l'écran de largage.
 */
export function StratagemPicker({
  title,
  initial,
  onSave,
  onClose,
}: {
  title: string;
  initial: string[];
  onSave: (picks: string[]) => void;
  onClose: () => void;
}) {
  const [picks, setPicks] = useState<string[]>(initial);
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<Category | null>(null);

  const list = useMemo(() => {
    const q = normalize(query.trim());
    return STRATAGEMS.filter((s) => (!cat || s.category === cat) && (!q || normalize(`${s.name} ${s.short}`).includes(q)));
  }, [query, cat]);

  const toggle = (name: string) =>
    setPicks((p) => (p.includes(name) ? p.filter((x) => x !== name) : p.length >= 4 ? [...p.slice(1), name] : [...p, name]));

  return (
    <div
      className="absolute inset-0 z-20 flex flex-col bg-carbon-950/97 p-3"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          onClose();
        }
      }}
    >
      <div className="mb-2 flex items-center gap-2">
        <p className="flex-1 truncate text-[12px] font-bold tracking-widest text-mot-yellow uppercase">{title}</p>
        <span className="font-mono text-[11px] text-carbon-400">{picks.length}/4</span>
      </div>

      {/* Sélection courante */}
      <div className="mb-2 grid grid-cols-4 gap-1">
        {[0, 1, 2, 3].map((i) => (
          <button
            key={i}
            type="button"
            onClick={() => picks[i] && toggle(picks[i])}
            title={picks[i] ? "Retirer" : undefined}
            className={`bevel-sm h-9 truncate px-1 text-[10px] font-bold ${
              picks[i] ? "bg-mot-yellow text-carbon-950" : "border border-dashed border-carbon-600 text-carbon-600"
            }`}
          >
            {picks[i] ? STRATAGEMS.find((s) => s.name === picks[i])?.short : "—"}
          </button>
        ))}
      </div>

      <input
        autoFocus
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Rechercher (quasar, 500, ravitaillement…)"
        spellCheck={false}
        className="bevel-sm mb-2 bg-carbon-800 px-2.5 py-1.5 text-[12px] text-white outline-none placeholder:text-carbon-400 focus:bg-carbon-700"
      />
      <div className="mb-2 flex flex-wrap gap-1">
        <button
          type="button"
          onClick={() => setCat(null)}
          className={`px-1.5 py-0.5 text-[9px] font-bold tracking-wider uppercase ${cat === null ? "bg-mot-yellow text-carbon-950" : "bg-carbon-800 text-carbon-400"}`}
        >
          Tous
        </button>
        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCat(cat === c ? null : c)}
            className={`px-1.5 py-0.5 text-[9px] font-bold tracking-wider uppercase ${cat === c ? "bg-mot-yellow text-carbon-950" : "bg-carbon-800 text-carbon-400"}`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto">
        <div className="grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-1">
          {list.map((s) => {
            const idx = picks.indexOf(s.name);
            return (
              <button
                key={s.name}
                type="button"
                onClick={() => toggle(s.name)}
                title={s.name}
                className={`relative border-l-2 px-1.5 py-1.5 text-left transition-colors ${CAT_COLOR[s.category]} ${
                  idx >= 0 ? "bg-mot-yellow/90 text-carbon-950" : "bg-carbon-800 text-carbon-200 hover:bg-carbon-700"
                }`}
              >
                <span className="block truncate text-[11px] font-bold">{s.short}</span>
                <span className={`block truncate text-[8px] tracking-wider uppercase ${idx >= 0 ? "text-carbon-800" : "text-carbon-400"}`}>
                  {s.category}
                </span>
                {idx >= 0 && <span className="absolute top-0.5 right-1 font-mono text-[9px] font-bold">{idx + 1}</span>}
              </button>
            );
          })}
        </div>
        {list.length === 0 && <p className="py-4 text-center text-[11px] text-carbon-400">Aucun stratagème trouvé.</p>}
      </div>

      <div className="mt-2 flex gap-2">
        <button type="button" onClick={onClose} className="bevel-sm flex-1 bg-carbon-700 py-1.5 text-[11px] font-bold tracking-widest text-carbon-200 uppercase hover:bg-carbon-600">
          Annuler
        </button>
        <button type="button" onClick={() => setPicks([])} className="bevel-sm bg-carbon-700 px-3 py-1.5 text-[11px] font-bold tracking-widest text-carbon-200 uppercase hover:bg-carbon-600">
          Vider
        </button>
        <button
          type="button"
          onClick={() => onSave(picks)}
          className="bevel-sm flex-1 bg-mot-yellow py-1.5 text-[11px] font-bold tracking-widest text-carbon-950 uppercase hover:bg-white"
        >
          Valider
        </button>
      </div>
    </div>
  );
}
