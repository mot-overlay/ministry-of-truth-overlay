import type { ReactNode } from "react";

export function ProgressBar({ value, tone = "yellow", height = 6 }: { value: number; tone?: "yellow" | "blue" | "red"; height?: number }) {
  const pct = Math.max(0, Math.min(100, value));
  const color = tone === "blue" ? "bg-super-earth" : tone === "red" ? "bg-automaton" : "bg-mot-yellow";
  return (
    <div className="relative w-full overflow-hidden bg-carbon-700" style={{ height }} role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <div className={`h-full ${color}`} style={{ width: `${pct}%` }} />
      {/* Graduations tous les 10 % */}
      <div className="pointer-events-none absolute inset-0" style={{ backgroundImage: "repeating-linear-gradient(90deg, transparent 0 calc(10% - 1px), rgba(0,0,0,.55) calc(10% - 1px) 10%)" }} />
    </div>
  );
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-2 flex items-center gap-2">
      <span className="h-3 w-1 bg-mot-yellow" />
      <h2 className="text-[11px] font-bold tracking-[0.2em] text-mot-yellow uppercase">{children}</h2>
      <span className="h-px flex-1 bg-carbon-600" />
      {right}
    </div>
  );
}

export function StatusDot({ state }: { state: "ok" | "stale" | "error" | "loading" }) {
  const cls = {
    ok: "bg-emerald-400",
    stale: "bg-mot-yellow",
    error: "bg-automaton",
    loading: "bg-carbon-400",
  }[state];
  return <span className={`inline-block size-1.5 rounded-full ${cls}`} />;
}

export function factionColor(faction?: string): string {
  const f = (faction ?? "").toLowerCase();
  if (f.includes("terminid")) return "text-terminid";
  if (f.includes("automaton")) return "text-automaton";
  if (f.includes("illuminate")) return "text-illuminate";
  return "text-super-earth";
}

export function factionLabel(faction?: string): string {
  const f = (faction ?? "").toLowerCase();
  if (f.includes("terminid")) return "Terminides";
  if (f.includes("automaton")) return "Automates";
  if (f.includes("illuminate")) return "Illuminés";
  if (f.includes("human")) return "Super-Terre";
  return faction ?? "Inconnu";
}

export function Button({ children, onClick, variant = "ghost", disabled, title }: { children: ReactNode; onClick?: () => void; variant?: "primary" | "ghost" | "danger"; disabled?: boolean; title?: string }) {
  const styles = {
    primary: "bg-mot-yellow text-carbon-950 hover:bg-white",
    ghost: "bg-carbon-700 text-carbon-200 hover:bg-carbon-600 hover:text-white",
    danger: "bg-carbon-700 text-automaton hover:bg-automaton hover:text-carbon-950",
  }[variant];
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={`bevel-sm px-3 py-1.5 text-[11px] font-bold tracking-widest uppercase transition-colors disabled:opacity-40 ${styles}`}
    >
      {children}
    </button>
  );
}
