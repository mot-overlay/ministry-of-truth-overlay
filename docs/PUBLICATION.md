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

### 2. Tailscale Funnel (serveur maison, aucun port ouvert sur la box)
Sur le serveur :
1. Dans la console d'administration Tailscale, activez **HTTPS** (DNS → HTTPS Certificates) et **Funnel** (Access controls → attribut `funnel`).
2. Créez un dossier, par exemple `/srv/mot-overlay` ou `D:\srv\mot-overlay`.
3. Exposez **uniquement ce dossier** :
   ```bash
   tailscale funnel --bg --set-path /mot-overlay /srv/mot-overlay
   ```
4. Notez l'adresse obtenue : `https://<machine>.<tailnet>.ts.net/mot-overlay/`.

Seul ce dossier statique est public : pas d'IP exposée, pas de port ouvert. Pour couper l'accès : `tailscale funnel reset`.

### 3. Renseigner les adresses dans l'app
Dans `src-tauri/tauri.conf.json` → `plugins.updater.endpoints`, remplacez :
- `MACHINE.TAILNET` par votre nom Tailscale ;
- `ORGANISATION` par le nom de l'organisation GitHub.

L'app essaie Tailscale en premier, puis GitHub en secours (si le serveur maison est éteint).

### 4. Sauvegarder la clé de signature ⚠️
`C:\Users\<vous>\.tauri\mot-overlay.key` signe les mises à jour.
- **Ne la publiez jamais** : elle reste en dehors du dépôt.
- **Sauvegardez-la** (clé USB, gestionnaire de mots de passe). Sans elle, plus aucune mise à jour automatique n'est possible pour les installations existantes.

## Publier une nouvelle version
1. Augmentez `version` dans `package.json` (par exemple `0.1.0` → `0.2.0`). C'est la source unique de la version.
2. Lancez :
   ```powershell
   .\scripts\release.ps1 -Notes "Ce qui change" -PublishGitHub -TailscaleDir "\\SERVEUR\srv\mot-overlay"
   ```
   Le script :
   - construit l'installeur release signé ;
   - génère `release/vX/github/latest.json` et `release/vX/tailscale/latest.json` ;
   - copie l'installeur et le manifeste dans le dossier servi par Tailscale (`-TailscaleDir`) ;
   - crée la release GitHub avec l'installeur et `latest.json` (`-PublishGitHub`).
3. Les overlays de vos amis détecteront la version dans les 6 h, ou au prochain démarrage.

Pour la toute première version, envoyez le lien de l'installeur et `docs/INSTALLATION-AMIS.md` à vos amis.
