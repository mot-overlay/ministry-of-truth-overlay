# Checklist de test en jeu

## Préparation
1. Helldivers 2 : **Options → Affichage → Mode d'affichage : Fenêtré sans bordure**. En plein écran exclusif, l'overlay ne peut pas s'afficher.
2. Lancer l'overlay : `npm run tauri dev`, ou l'exe / l'installeur présent dans `build-output/`.

## Checklist
| # | Test | Attendu | OK ? |
|---|---|---|---|
| 1 | Lancement | Widget jaune et noir en haut à droite (Ordre Majeur, ou « API indisponible ») | |
| 2 | Cliquer à travers le widget en jeu | Le clic arrive au jeu | |
| 3 | Alt + H | Panneau complet, la souris est utilisable | |
| 4 | Glisser l'en-tête | L'overlay se déplace | |
| 5 | Onglets Carte / Warbonds / Paramètres | Affichage correct | |
| 6 | Alt + H ou Échap | Retour au HUD, les clics traversent de nouveau | |
| 7 | Paramètres → opacités | La transparence change | |
| 8 | Icône de la zone de notification | Clic gauche : afficher/masquer. Clic droit : menu | |
| 9 | % de l'Ordre Majeur comparé au jeu | Valeurs proches | |
| 10 | FPS | Pas de baisse perceptible | |

## À noter
- Conflit éventuel entre Alt+H et une touche du jeu (raccourci modifiable dans Paramètres).
- Captures d'écran de tout problème d'affichage.
