import { Component, type ErrorInfo, type ReactNode } from "react";

/**
 * Filet de sécurité : une donnée inattendue de l'API ne doit jamais faire
 * disparaître tout l'overlay. Affiche une carte d'erreur avec « Réessayer ».
 */
export class ErrorBoundary extends Component<{ children: ReactNode; compact?: boolean }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[overlay] erreur d'affichage", error, info.componentStack);
  }

  private retry = () => this.setState({ error: null });

  private clearCache = () => {
    try {
      localStorage.removeItem("mot.cache.v1");
    } catch {
      /* ignore */
    }
    this.retry();
  };

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className={this.props.compact ? "p-2" : "ml-auto w-[300px] p-2"}>
        <div className="bevel border-l-2 border-automaton bg-carbon-950/90 px-3 py-2.5">
          <p className="text-[10px] font-bold tracking-[0.18em] text-automaton uppercase">Erreur d'affichage</p>
          <p className="mt-1 text-[11px] text-carbon-200">Une donnée inattendue a interrompu l'affichage.</p>
          <p className="mt-1 truncate font-mono text-[10px] text-carbon-400" title={this.state.error.message}>
            {this.state.error.message}
          </p>
          <div className="mt-2 flex gap-2">
            <button type="button" onClick={this.retry} className="bg-carbon-700 px-2 py-1 text-[10px] font-bold tracking-wider text-white uppercase hover:bg-carbon-600">
              Réessayer
            </button>
            <button type="button" onClick={this.clearCache} className="bg-carbon-700 px-2 py-1 text-[10px] font-bold tracking-wider text-carbon-200 uppercase hover:bg-carbon-600">
              Vider le cache
            </button>
          </div>
        </div>
      </div>
    );
  }
}
