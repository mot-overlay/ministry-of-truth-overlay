import { useState } from "react";
import { WARBONDS } from "../data/warbonds";
import { SectionTitle } from "./ui";

export function WarbondsTab() {
  const [open, setOpen] = useState<string | null>(null);
  const list = [...WARBONDS].sort((a, b) => b.released.localeCompare(a.released));

  return (
    <div>
      <SectionTitle right={<span className="text-[10px] text-carbon-400">{list.length} référencés</span>}>Guide Warbonds</SectionTitle>
      <ul className="space-y-1.5">
        {list.map((w) => {
          const isOpen = open === w.name;
          return (
            <li key={w.name}>
              <button
                type="button"
                onClick={() => setOpen(isOpen ? null : w.name)}
                className={`bevel-sm flex w-full items-center gap-2 px-2.5 py-2 text-left transition-colors ${
                  isOpen ? "bg-carbon-700" : "bg-carbon-800/70 hover:bg-carbon-700"
                }`}
              >
                <span className={`h-4 w-1 ${w.premium ? "bg-mot-yellow" : "bg-super-earth"}`} />
                <span className="flex-1 text-[13px] font-bold text-white">{w.name}</span>
                <span className="text-[10px] tracking-wider text-carbon-400 uppercase">{w.premium ? "1000 SC" : "Gratuit"}</span>
                <span className="font-mono text-[10px] text-carbon-400">{w.released}</span>
              </button>
              {isOpen && (
                <div className="border-l-2 border-mot-yellow bg-carbon-900/80 px-3 py-2">
                  <div className="flex flex-wrap gap-1">
                    {w.highlights.map((h) => (
                      <span key={h} className="bg-carbon-700 px-1.5 py-0.5 text-[10px] tracking-wide text-mot-yellow uppercase">
                        {h}
                      </span>
                    ))}
                  </div>
                  <p className="mt-2 text-[12px] leading-relaxed text-carbon-200">{w.note}</p>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-[10px] text-carbon-400">
        Données statiques éditables dans <span className="font-mono">src/data/warbonds.ts</span>.
      </p>
    </div>
  );
}
