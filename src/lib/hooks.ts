import { useEffect, useState, useSyncExternalStore } from "react";
import { warStore } from "./api";

export function useWarData() {
  return useSyncExternalStore(warStore.subscribe, warStore.getState);
}

/** Horloge à faible fréquence (par défaut 30 s) : suffisant pour un compte à rebours en minutes. */
export function useNow(intervalMs = 30_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}
