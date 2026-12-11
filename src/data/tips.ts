/**
 * Trucs et astuces : conseils par type de mission, par faction et par danger
 * planétaire. Avis indicatifs, éditables.
 */
import type { Role } from "../lib/settings";
import type { Faction } from "./warbonds";

export type MissionType = "eradication" | "defense" | "destroy" | "blitz" | "objective" | "escort";

export interface MissionInfo {
  id: MissionType;
  label: string;
  /** Rôle dont on reprend les armes de base. */
  role: Role;
  /** Remplacements d'emplacements propres à la mission (par préférence). */
  secondary?: string[];
  throwable?: string[];
  passive?: string[];
  booster?: string[];
  /** Stratagèmes utiles pour cette mission. */
  stratagems: string[];
  tips: string[];
}

export const MISSIONS: MissionInfo[] = [
  {
    id: "eradication",
    label: "Éradication / tenir une zone",
    role: "horde",
    stratagems: ["A/G-16 Gatling Sentry", "A/M-12 Mortar Sentry", "Eagle Cluster Bomb", "Orbital Gatling Barrage"],
    tips: [
      "Posez tourelles et mines dès le début, avant les premières vagues.",
      "Restez groupés au centre de la zone : les renforts ennemis arrivent par les bords.",
      "Gardez un stratagème anti-blindage pour les ennemis lourds de fin de vague.",
    ],
  },
  {
    id: "defense",
    label: "Défense (ICBM, générateurs, civils)",
    role: "horde",
    passive: ["Fortified", "Siege-Ready", "Engineering Kit"],
    stratagems: ["E/AT-12 Anti-Tank Emplacement", "E/MG-101 HMG Emplacement", "MD-6 Anti-Personnel Minefield", "FX-12 Shield Generator Relay", "A/AC-8 Autocannon Sentry"],
    tips: [
      "Minez les points d'entrée et placez les emplacements face au flux ennemi.",
      "Protégez les portes et générateurs en priorité : leur perte fait échouer la mission.",
      "Répartissez-vous : un joueur par entrée, l'anti-blindage en réserve.",
    ],
  },
  {
    id: "destroy",
    label: "Destruction (nids, fabriques, structures)",
    role: "antitank",
    secondary: ["GP-20 Ultimatum", "GP-31 Grenade Pistol"],
    throwable: ["G-123 Thermite", "G-16 Impact", "G-12 High Explosive"],
    passive: ["Engineering Kit", "Concussive Padding, Grenadier", "Integrated Explosives"],
    stratagems: ["Eagle 500kg Bomb", "Orbital Precision Strike", "GL-21 Grenade Launcher", "Eagle Airstrike"],
    tips: [
      "Les trous de nids et fabriques se ferment avec une grenade, le Grenade Pistol ou l'Ultimatum.",
      "Un Eruptor ou un Exploding Crossbow détruit les fabriques à distance par leurs évents.",
      "Un passif qui ajoute +2 grenades (Engineering Kit, Grenadier) fait gagner beaucoup de temps.",
    ],
  },
  {
    id: "blitz",
    label: "Blitz / recherche et destruction",
    role: "scout",
    passive: ["Scout", "Oxygenator", "Peak Physique"],
    booster: ["Stamina Enhancement", "UAV Recon Booster"],
    stratagems: ["LIFT-860 Hover Pack", "LIFT-850 Jump Pack", "EAT-17 Expendable Anti-Tank", "Orbital Precision Strike"],
    tips: [
      "Le chrono est court : détruisez les objectifs sans vider chaque patrouille.",
      "Armures légères et sac de mobilité : on se déplace plus qu'on ne combat.",
      "Désengagez-vous dès que l'ennemi appelle des renforts.",
    ],
  },
  {
    id: "objective",
    label: "Objectif technique (lancement, données, terminaux)",
    role: "support",
    throwable: ["G-3 Smoke", "G-23 Stun", "G-16 Impact"],
    stratagems: ["SH-32 Shield Generator Pack", "Orbital Smoke Strike", "A/G-16 Gatling Sentry", "B-1 Supply Pack"],
    tips: [
      "Un joueur fait les saisies, les autres le couvrent et attirent l'attention ailleurs.",
      "La fumée et les tourelles détournent le feu ennemi pendant les saisies.",
      "Mémorisez les codes affichés à l'écran avant de commencer.",
    ],
  },
  {
    id: "escort",
    label: "Escorte / évacuation (convoi, scientifique)",
    role: "support",
    throwable: ["G-23 Stun", "G-3 Smoke"],
    passive: ["Adreno-Defibrillator", "Servo-Assisted", "Ballistic Padding"],
    stratagems: ["SH-32 Shield Generator Pack", "Eagle Smoke Strike", "A/MLS-4X Rocket Sentry", "Eagle Airstrike"],
    tips: [
      "Ouvrez la route devant l'escorte plutôt que de combattre derrière elle.",
      "Fumée et étourdissement protègent les civils mieux que la puissance de feu.",
      "Attention au tir allié et aux frappes orbitales près des civils.",
    ],
  },
];

export const FACTION_TIPS: Record<Faction, string[]> = {
  terminids: [
    "Tuez les éclaireurs (Hunters, Scavengers) avant qu'ils n'appellent une brèche (gaz orange).",
    "Chargers : esquivez de côté puis visez les pattes arrière ou la tête avec de l'anti-blindage.",
    "Bile Titans : anti-blindage dans la tête, ou 500 kg / Railcannon quand ils s'arrêtent.",
    "Le feu et les armes à étourdissement contrôlent très bien les essaims.",
  ],
  automatons: [
    "Abattez en priorité les Automates qui tirent une fusée (ils appellent un largage).",
    "Devastators : visez la tête ; Hulks : la fente oculaire ou le radiateur dans le dos.",
    "Tanks et tourelles : visez le radiateur arrière avec de l'anti-blindage.",
    "Restez à couvert et tirez accroupi : leurs tirs font tressaillir et renversent.",
  ],
  illuminate: [
    "Les Watchers volants appellent des renforts : abattez-les en premier.",
    "Harvesters : faites tomber le bouclier, puis visez les articulations des jambes.",
    "Overseers : visez la tête ou le réacteur dorsal des modèles volants.",
    "Les Voteless arrivent en masse : feu, mitrailleuses et tourelles Gatling.",
  ],
};

export interface HazardTip {
  /** Mots-clés recherchés dans le nom ou la description du danger (FR/EN). */
  keys: string[];
  label: string;
  tip: string;
  passive?: string;
}

export const HAZARD_TIPS: HazardTip[] = [
  {
    keys: ["fire tornado", "tornade", "fire", "feu", "incendi"],
    label: "Feu",
    tip: "Évitez les tornades et zones en feu ; une armure Inflammable réduit fortement les brûlures.",
    passive: "Inflammable",
  },
  {
    keys: ["acid", "acide", "toxic", "toxique", "spore", "gas", "gaz"],
    label: "Air toxique",
    tip: "Visibilité réduite et dégâts chimiques : armure à filtration ou résistances (Acclimated).",
    passive: "Advanced Filtration",
  },
  {
    keys: ["ion", "ionique"],
    label: "Tempête ionique",
    tip: "Les stratagèmes sont bloqués pendant la tempête : comptez sur vos armes, pas que sur les frappes.",
  },
  {
    keys: ["meteor", "météor"],
    label: "Pluie de météores",
    tip: "Ne restez pas immobile, surveillez les ombres au sol et ne campez pas à découvert.",
  },
  {
    keys: ["volcan"],
    label: "Activité volcanique",
    tip: "Des projections de roche tombent régulièrement : restez mobile près des volcans.",
  },
  {
    keys: ["heat", "chaleur", "chaud"],
    label: "Chaleur intense",
    tip: "Les armes à énergie surchauffent plus vite : privilégiez les armes balistiques.",
  },
  {
    keys: ["cold", "froid", "blizzard", "snow", "neige", "glac"],
    label: "Froid intense",
    tip: "Les armes à énergie chauffent moins : bonne planète pour Sickle, Scythe ou Quasar.",
  },
  {
    keys: ["fog", "brouillard", "sand", "sable", "dust", "poussi", "rain", "pluie", "storm", "orage"],
    label: "Visibilité réduite",
    tip: "Restez groupés, marquez les ennemis ; le passif Scout ou le booster de drone aident à repérer.",
    passive: "Scout",
  },
  {
    keys: ["tremor", "quake", "séisme", "secousse"],
    label: "Secousses",
    tip: "Les tremblements déstabilisent la visée : préférez des armes à forte cadence ou à zone.",
  },
];

export function matchHazards(hazards: { name?: string; description?: string }[]): { hazard: { name?: string; description?: string }; tip: HazardTip | null }[] {
  return hazards.map((h) => {
    const text = `${h.name ?? ""} ${h.description ?? ""}`.toLowerCase();
    return { hazard: h, tip: HAZARD_TIPS.find((t) => t.keys.some((k) => text.includes(k))) ?? null };
  });
}
