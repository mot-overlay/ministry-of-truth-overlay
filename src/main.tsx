import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { updateStore } from "./lib/updates";
import "./index.css";

// Pas de menu contextuel du navigateur dans l'overlay.
document.addEventListener("contextmenu", (e) => e.preventDefault());

// Mises à jour vérifiées dès le démarrage, même si le menu n'est jamais ouvert.
updateStore.start();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
