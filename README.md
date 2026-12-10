# Ministry of Truth Overlay

Overlay HUD externe pour **Helldivers 2** sous Windows 11. Stack : Tauri v2 (Rust) + React 19 / TypeScript / Tailwind CSS v4.

## Garanties anti-cheat
- Fenêtre Windows **externe** standard : `alwaysOnTop`, transparente, sans bordure, absente de la barre des tâches.
- **Aucune** injection, lecture ou écriture mémoire, et aucun hook DirectX/Vulkan. Aucun accès au processus du jeu.
- Raccourci global via `RegisterHotKey` (API Win32 standard).
- Le jeu doit être en mode **Fenêtré sans bordure** (un overlay externe ne peut pas s'afficher au-dessus d'un plein écran exclusif).

## Utilisation
| Action | Effet |
|---|---|
| `Alt + H` (configurable) | Bascule Passif ⇄ Interactif |
| `Échap` (menu ouvert) | Retour au mode Passif |
| Glisser l'en-tête | Déplacer l'overlay (mode Interactif) |
| Icône de la zone de notification | Clic gauche : Afficher/Masquer. Clic droit : menu (Ouvrir le menu, Réinitialiser la position, Quitter) |

- **Mode Passif** : fenêtre click-through (`setIgnoreCursorEvents(true)`) avec le widget compact de l'Ordre Majeur. L'option « Masquer en mode Passif » cache entièrement l'overlay.
- **Mode Interactif** : panneau complet avec les onglets Carte Galactique / Ordres Majeurs, Warbonds et Paramètres.

## Données
- `https://api.helldivers2.dev/api/v1/{war,assignments,campaigns}` : API communautaire **non officielle**, rafraîchie toutes les 60 s.
- Requêtes passées par `tauri-plugin-http`, côté Rust, donc sans CORS. Le domaine est verrouillé dans `capabilities/default.json`.
- Cache `localStorage` : les dernières données restent affichées si l'API tombe. Nouvel essai après 15 s, puis 30 s, puis toutes les 60 s.
- Le guide Warbonds contient des données statiques : `src/data/warbonds.ts`.

## Distribution et mises à jour
- Les mises à jour automatiques sont signées (plugin `updater`). L'app essaie d'abord Tailscale Funnel, puis GitHub Releases.
- Publication : voir [docs/PUBLICATION.md](docs/PUBLICATION.md), qui utilise `scripts/release.ps1`, sans GitHub Actions.
- Guide à envoyer aux amis : [docs/INSTALLATION-AMIS.md](docs/INSTALLATION-AMIS.md).
- Test en jeu : [docs/TEST.md](docs/TEST.md).

## Développement
```powershell
npm install
npm run tauri dev
```

Pour un build de debug avec l'installeur NSIS :
```powershell
npm run tauri build -- --debug
```

> **Chemins longs Windows** : si le projet se trouve dans un dossier très profond, l'éditeur de liens MSVC échoue avec `LNK1104`, car la limite est de 260 caractères. Dans ce cas, déplacez le projet, par exemple vers `C:\dev\mot-overlay`, ou définissez une variable `CARGO_TARGET_DIR` qui pointe vers un chemin court.

## Structure
```
src-tauri/src/lib.rs           modes, raccourci global, tray, commandes
src-tauri/tauri.conf.json      fenêtre transparente, topmost, skipTaskbar
src-tauri/capabilities/        permissions Tauri v2
src/lib/api.ts                 service API, cache, polling
src/lib/overlay.ts             pont IPC typé vers Rust
src/components/                HUD, panneau, onglets
```
