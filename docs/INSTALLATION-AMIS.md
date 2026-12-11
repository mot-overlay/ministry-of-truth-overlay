# Ministry of Truth Overlay — Installation

Petit overlay pour Helldivers 2 qui affiche l'Ordre Majeur en cours et un menu : galaxie, escouade (stratagèmes conseillés selon ce que prennent les autres), conseils par mission et planète, guide des Warbonds.

## Est-ce que je risque un ban ?
Non. L'overlay est une **fenêtre Windows ordinaire** posée au-dessus du jeu, comme Discord ou un lecteur de musique. Il ne lit pas la mémoire du jeu, ne s'injecte pas dedans et ne modifie aucun fichier. Les données viennent d'une API publique de la communauté (et, si vous l'activez, de l'API web de Steam).

## Installation
1. Téléchargez `MinistryOfTruthOverlay_x.y.z_x64-setup.exe`, avec le lien fourni.
2. Lancez-le. **Windows va afficher un écran bleu « Windows a protégé votre ordinateur »** : c'est normal, l'application n'est pas signée par un certificat payant.
   → Cliquez sur **Informations complémentaires**, puis sur **Exécuter quand même**.
3. L'installation se fait pour votre compte uniquement, sans droits administrateur.

## Dans le jeu
- **Options → Affichage → Fenêtré sans bordure**. C'est obligatoire : en plein écran, l'overlay reste invisible.
- **Alt + H** : ouvre et ferme le menu. Quand le menu est fermé, les clics traversent l'overlay.
- **Échap** : ferme le menu.
- L'icône près de l'horloge Windows sert à afficher ou masquer l'overlay, à le replacer et à le quitter.
- Le raccourci, la transparence et la taille se règlent dans **Réglages**. Tirez un bord du menu pour l'agrandir.

## Bien démarrer
1. **Warbonds** : cochez (✓) les Warbonds que vous possédez. Les conseils n'utiliseront que votre équipement.
2. **Escouade** : en rejoignant un groupe, cliquez sur « + Ses stratagèmes » pour chaque coéquipier et cochez ce qu'il a pris sur l'écran de largage. L'overlay vous conseille vos 4 stratagèmes et vos armes pour compléter l'équipe.
3. **Conseils** : choisissez le type de mission et la planète pour obtenir l'équipement et les astuces adaptés.
4. *(Facultatif)* **Réglages → Steam** : avec une clé API Steam (steamcommunity.com/dev/apikey, nom de domaine : `localhost`) et votre SteamID64, vos amis Steam présents dans votre groupe sont ajoutés automatiquement. Ne partagez jamais cette clé.

## Mises à jour
Elles sont automatiques : un bandeau « Nouvelle version disponible » apparaît dans le menu. Cliquez sur **Installer**, et l'overlay se relance tout seul.

## Désinstaller
Paramètres Windows → Applications → « Ministry of Truth Overlay » → Désinstaller.
