# Publier une version (mainteneur)

## Configuration initiale (une seule fois)

### 1. Organisation GitHub
1. Sur GitHub : **+ → New organization → Free**. Prenez un nom, par exemple `mot-overlay`.
2. Créez-y le dépôt `ministry-of-truth-overlay`. Il doit être **public**, sinon vos amis ne pourront pas télécharger les releases sans compte.
3. Installez la CLI GitHub et connectez-vous :
   ```powershell
   winget install GitHub.cli
   gh auth login
   ```
   Les releases se publient avec `gh`, donc **aucune minute GitHub Actions n'est consommée**.

### 2. Tailscale Funnel sur zimaos (déjà configuré le 2026-12-10)
Configuration actuelle :
- Tailscale tourne dans le conteneur Docker `tailscale`, en réseau `host`.
- Le conteneur `mot-files` (nginx:alpine) sert `/DATA/mot-overlay` en lecture seule, uniquement sur `127.0.0.1:8099`.
- Funnel est activé **sur le port 8443 uniquement**, pour le seul chemin `/mot-overlay` :
  `https://zimaos.taile8239c.ts.net:8443/mot-overlay/`
- Le port 443 (`/` → `127.0.0.1:8585`) reste **réservé au tailnet**. Ne jamais activer Funnel sur 443 : cela exposerait ce service.

Commandes utiles (sur zimaos) :
```bash
sudo docker exec tailscale tailscale funnel status          # vérifier
sudo docker exec tailscale tailscale funnel --https=8443 off # couper l'accès public
```

Pour que le script puisse copier les fichiers sans `sudo`, une seule fois :
```bash
sudo chown "$USER" /DATA/mot-overlay
```

### 3. Adresses dans l'app (déjà renseignées)
`src-tauri/tauri.conf.json` → `plugins.updater.endpoints` : Tailscale (`:8443`) en premier, GitHub `mot-overlay/ministry-of-truth-overlay` en secours, si zimaos est éteint.

### 4. Sauvegarder la clé de signature ⚠️
`C:\Users\<vous>\.tauri\mot-overlay.key` signe les mises à jour.
- **Ne la publiez jamais** : elle reste en dehors du dépôt.
- **Sauvegardez-la** (clé USB, gestionnaire de mots de passe). Sans elle, plus aucune mise à jour automatique n'est possible pour les installations existantes.

## Publier une nouvelle version
1. Augmentez `version` dans `package.json` (par exemple `0.1.0` → `0.2.0`). C'est la source unique de la version.
2. Lancez :
   ```powershell
   .\scripts\release.ps1 -Notes "Ce qui change" -PublishGitHub -ScpTarget "<utilisateur>@<ip-de-zimaos>:/DATA/mot-overlay"
   ```
   Le script :
   - construit l'installeur release signé ;
   - génère `release/vX/github/latest.json` et `release/vX/tailscale/latest.json` ;
   - envoie l'installeur puis le manifeste sur zimaos par SSH (`-ScpTarget`) ;
   - crée la release GitHub avec l'installeur et `latest.json` (`-PublishGitHub`).
3. Les overlays de vos amis détecteront la version dans les 6 h, ou au prochain démarrage.

Pour la toute première version, envoyez le lien de l'installeur et `docs/INSTALLATION-AMIS.md` à vos amis.
