<#
.SYNOPSIS
  Build release signe + manifestes de mise a jour (GitHub Releases et Tailscale Funnel).
  N'utilise PAS GitHub Actions : tout se fait en local.

.EXAMPLE
  # 1. Changer "version" dans package.json (ex: 0.2.0), puis :
  .\scripts\release.ps1 -Notes "Correctifs d'affichage"

  # Publier aussi sur GitHub (necessite la CLI gh, connectee) et copier vers le dossier Tailscale :
  .\scripts\release.ps1 -Notes "..." -PublishGitHub -TailscaleDir "D:\srv\mot-overlay"
#>
param(
  [string]$Notes = "",
  [string]$KeyPath = "$env:USERPROFILE\.tauri\mot-overlay.key",
  [string]$TargetDir = "",
  [string]$TailscaleDir = "",
  # Envoi SSH vers le serveur Tailscale, ex: "utilisateur@ip-du-serveur:/DATA/mot-overlay"
  [string]$ScpTarget = "",
  [switch]$PublishGitHub
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

# --- Version et endpoints lus depuis la config (source unique) ------------------
$version = (Get-Content package.json -Raw | ConvertFrom-Json).version
$conf = Get-Content src-tauri\tauri.conf.json -Raw | ConvertFrom-Json
$endpoints = @($conf.plugins.updater.endpoints)
$tsEndpoint = $endpoints | Where-Object { $_ -match '\.ts\.net(:\d+)?/' } | Select-Object -First 1
$ghEndpoint = $endpoints | Where-Object { $_ -match '^https://github\.com/' } | Select-Object -First 1
if ("$tsEndpoint$ghEndpoint" -match 'MACHINE\.TAILNET|/ORGANISATION/') {
  Write-Warning "tauri.conf.json contient encore des endpoints d'exemple (MACHINE.TAILNET / ORGANISATION). Remplacez-les avant de distribuer."
}

# --- Cle de signature (jamais dans le depot) ------------------------------------
if (-not (Test-Path $KeyPath)) { throw "Cle privee introuvable : $KeyPath" }
# La signature se fait APRES le build, avec `tauri signer sign` : PowerShell supprime
# une variable d'environnement vide, si bien qu'un mot de passe vide dans
# TAURI_SIGNING_PRIVATE_KEY_PASSWORD declenchait une invite interactive qui echouait.
$keyPassword = "$env:TAURI_SIGNING_PRIVATE_KEY_PASSWORD"
Remove-Item Env:TAURI_SIGNING_PRIVATE_KEY -ErrorAction SilentlyContinue
$tauriCli = Join-Path $root "node_modules\.bin\tauri.cmd"

# --- Contournement des chemins Windows trop longs (LNK1104) ----------------------
if (-not $TargetDir -and $root.Length -gt 100) { $TargetDir = Join-Path $env:TEMP "mot-target" }
if ($TargetDir) { $env:CARGO_TARGET_DIR = $TargetDir } else { $TargetDir = Join-Path $root "src-tauri\target" }

Write-Host "==> Build release v$version" -ForegroundColor Yellow
# Build sans artefacts updater (ils exigeraient la cle) ; signature juste apres.
$noUpdaterConf = Join-Path $env:TEMP "mot-no-updater-artifacts.json"
[IO.File]::WriteAllText($noUpdaterConf, '{"bundle":{"createUpdaterArtifacts":false}}', (New-Object Text.UTF8Encoding $false))
& $tauriCli build --config $noUpdaterConf
if ($LASTEXITCODE -ne 0) { throw "Echec du build" }

# --- Collecte des artefacts --------------------------------------------------------
$nsis = Join-Path $TargetDir "release\bundle\nsis"
$setup = Get-ChildItem $nsis -Filter "*_${version}_x64-setup.exe" | Select-Object -First 1
if (-not $setup) { throw "Installeur introuvable dans $nsis" }

Write-Host "==> Signature de l'installeur" -ForegroundColor Yellow
# PowerShell 5.1 supprime les arguments vides : '""' y transmet une chaine vide.
$pwArg = if ($keyPassword) { $keyPassword } elseif ($PSVersionTable.PSVersion.Major -lt 7) { '""' } else { "" }
& $tauriCli signer sign -f $KeyPath -p $pwArg $setup.FullName
if ($LASTEXITCODE -ne 0) { throw "Echec de la signature" }
$sig = Get-Item "$($setup.FullName).sig"
$out = Join-Path $root "release\v$version"
New-Item -ItemType Directory -Force $out | Out-Null

# Nom sans espaces (GitHub remplace les espaces par des points).
$fileName = "MinistryOfTruthOverlay_${version}_x64-setup.exe"
Copy-Item $setup.FullName (Join-Path $out $fileName) -Force
Copy-Item $sig.FullName (Join-Path $out "$fileName.sig") -Force
$signature = (Get-Content $sig.FullName -Raw).Trim()

function Write-Manifest([string]$url, [string]$path) {
  $manifest = [ordered]@{
    version   = $version
    notes     = $Notes
    pub_date  = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
    platforms = [ordered]@{
      "windows-x86_64" = [ordered]@{ signature = $signature; url = $url }
    }
  }
  New-Item -ItemType Directory -Force (Split-Path $path) | Out-Null
  # UTF-8 sans BOM (le parseur JSON de l'updater n'aime pas le BOM).
  [IO.File]::WriteAllText($path, ($manifest | ConvertTo-Json -Depth 5), (New-Object Text.UTF8Encoding $false))
}

if ($ghEndpoint) {
  $ghBase = $ghEndpoint -replace '/releases/latest/download/latest\.json$', "/releases/download/v$version"
  Write-Manifest "$ghBase/$fileName" (Join-Path $out "github\latest.json")
}
if ($tsEndpoint) {
  $tsBase = $tsEndpoint -replace '/latest\.json$', ''
  Write-Manifest "$tsBase/$fileName" (Join-Path $out "tailscale\latest.json")
}

# --- Publication (optionnelle) -----------------------------------------------------
if ($TailscaleDir) {
  New-Item -ItemType Directory -Force $TailscaleDir | Out-Null
  Copy-Item (Join-Path $out $fileName) $TailscaleDir -Force
  Copy-Item (Join-Path $out "tailscale\latest.json") $TailscaleDir -Force
  Write-Host "==> Copie vers $TailscaleDir" -ForegroundColor Green
}

if ($ScpTarget) {
  # L'installeur d'abord, le manifeste ensuite : un client ne voit jamais un latest.json
  # qui pointe vers un fichier pas encore copie.
  scp (Join-Path $out $fileName) "$ScpTarget/"
  if ($LASTEXITCODE -ne 0) { throw "Echec de l'envoi scp de l'installeur" }
  scp (Join-Path $out "tailscale\latest.json") "$ScpTarget/latest.json"
  if ($LASTEXITCODE -ne 0) { throw "Echec de l'envoi scp du manifeste" }
  Write-Host "==> Envoye vers $ScpTarget" -ForegroundColor Green
}

if ($PublishGitHub) {
  if (-not (Get-Command gh -ErrorAction SilentlyContinue)) { throw "CLI GitHub 'gh' introuvable (winget install GitHub.cli)" }
  $repo = ($ghEndpoint -replace '^https://github\.com/', '') -replace '/releases/.*$', ''
  gh release create "v$version" (Join-Path $out $fileName) (Join-Path $out "github\latest.json") --repo $repo --title "v$version" --notes $Notes
  if ($LASTEXITCODE -ne 0) { throw "Echec de la publication GitHub" }
  Write-Host "==> Release GitHub v$version publiee sur $repo" -ForegroundColor Green
}

Write-Host "`nArtefacts : $out" -ForegroundColor Green
Get-ChildItem $out -Recurse -File | ForEach-Object { "  " + $_.FullName.Substring($out.Length + 1) }
