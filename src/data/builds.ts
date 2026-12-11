/**
 * Builds recommandés par faction et par rôle — avis indicatifs, éditables.
 *
 * Chaque emplacement liste des alternatives par ordre de préférence : l'overlay
 * prend la première que le joueur possède et conseille d'acheter la meilleure
 * s'il ne l'a pas. Les noms doivent correspondre exactement à ceux de
 * `warbonds.ts` (sinon l'objet est considéré comme un objet de base du jeu).
 */
import type { Faction } from "./warbonds";
import type { Role } from "../lib/settings";

export const ROLES: { id: Role; label: string; short: string; desc: string }[] = [
  { id: "antitank", label: "Anti-blindage", short: "AT", desc: "Abat les ennemis lourds (Chargers, Tanks, Harvesters…)." },
  { id: "horde", label: "Anti-horde", short: "HD", desc: "Contrôle les vagues d'ennemis légers et moyens." },
  { id: "support", label: "Soutien", short: "SO", desc: "Munitions, soins, boucliers : garde l'escouade en vie." },
  { id: "scout", label: "Éclaireur", short: "EC", desc: "Mobile : objectifs secondaires, nids, repérage." },
];

/** Ordre d'attribution des rôles quand l'escouade est incomplète. */
export const ROLE_PRIORITY: Role[] = ["antitank", "horde", "support", "scout"];

/**
 * Objets de base du jeu (hors Warbonds). Les stratagèmes se débloquent au
 * vaisseau avec des réquisitions ; les armes/grenades listées ici sont fournies
 * d'office.
 */
export const BASE_ITEMS = new Set<string>([
  "AR-23 Liberator",
  "P-2 Peacemaker",
  "G-12 High Explosive",
  // Armes de soutien
  "LAS-99 Quasar Cannon",
  "GR-8 Recoilless Rifle",
  "FAF-14 Spear",
  "EAT-17 Expendable Anti-Tank",
  "AC-8 Autocannon",
  "RS-422 Railgun",
  "MG-43 Machine Gun",
  "M-105 Stalwart",
  "MG-206 Heavy Machine Gun",
  "GL-21 Grenade Launcher",
  "ARC-3 Arc Thrower",
  "FLAM-40 Flamethrower",
  // Sacs à dos
  "B-1 Supply Pack",
  "SH-32 Shield Generator Pack",
  "AX/LAS-5 « Guard Dog » Rover",
  "AX/AR-23 « Guard Dog »",
  "LIFT-850 Jump Pack",
  // Orbitaux
  "Orbital Railcannon Strike",
  "Orbital Laser",
  "Orbital Precision Strike",
  "Orbital Gatling Barrage",
  "Orbital Airburst Strike",
  "Orbital Napalm Barrage",
  // Aigles
  "Eagle 500kg Bomb",
  "Eagle Airstrike",
  "Eagle Cluster Bomb",
  "Eagle Napalm Airstrike",
  // Tourelles
  "A/G-16 Gatling Sentry",
  "A/AC-8 Autocannon Sentry",
  "A/MLS-4X Rocket Sentry",
  "A/M-12 Mortar Sentry",
]);

export interface Build {
  title: string;
  primary: string[];
  secondary: string[];
  throwable: string[];
  /** Passifs d'armure, par préférence. */
  passive: string[];
  /** 4 emplacements de stratagème, chacun avec ses alternatives. */
  stratagems: string[][];
  booster: string[];
  tip: string;
}

type BuildTable = Record<Faction, Record<Role, Build>>;

export const BUILDS: BuildTable = {
  terminids: {
    antitank: {
      title: "Chasseur de Chargers",
      primary: ["SG-225IE Breaker Incendiary", "SG-451 Cookout", "SG-225 Breaker"],
      secondary: ["GP-20 Ultimatum", "GP-31 Grenade Pistol", "P-4 Senator", "P-19 Redeemer"],
      throwable: ["G-123 Thermite", "G-16 Impact"],
      passive: ["Siege-Ready", "Servo-Assisted", "Engineering Kit"],
      stratagems: [
        ["LAS-99 Quasar Cannon", "GR-8 Recoilless Rifle", "EAT-17 Expendable Anti-Tank"],
        ["Orbital Railcannon Strike"],
        ["Eagle 500kg Bomb"],
        ["Orbital Laser", "Orbital Precision Strike"],
      ],
      booster: ["Vitality Enhancement"],
      tip: "Visez la tête des Chargers et Bile Titans ; gardez la Thermite pour les cibles qui foncent sur l'escouade.",
    },
    horde: {
      title: "Lance-flammes",
      primary: ["FLAM-66 Torcher", "SG-451 Cookout", "SG-225IE Breaker Incendiary", "SG-225 Breaker"],
      secondary: ["P-72 Crisper", "GP-31 Grenade Pistol", "P-19 Redeemer"],
      throwable: ["G-13 Incendiary Impact", "G-10 Incendiary", "G-16 Impact"],
      passive: ["Inflammable", "Peak Physique", "Servo-Assisted"],
      stratagems: [
        ["M-105 Stalwart", "MG-43 Machine Gun", "FLAM-40 Flamethrower"],
        ["Eagle Cluster Bomb", "Eagle Napalm Airstrike"],
        ["Orbital Gatling Barrage", "Orbital Napalm Barrage"],
        ["A/G-16 Gatling Sentry", "A/M-12 Mortar Sentry"],
      ],
      booster: ["Stamina Enhancement", "Vitality Enhancement"],
      tip: "Tenez les goulots d'étranglement et brûlez les essaims avant qu'ils n'atteignent l'escouade.",
    },
    support: {
      title: "Médic de terrain",
      primary: ["LAS-16 Sickle", "AR-23P Liberator Penetrator", "AR-23 Liberator"],
      secondary: ["P-11 Stim Pistol", "P-4 Senator", "P-2 Peacemaker"],
      throwable: ["G-4 Gas", "G-23 Stun", "G-16 Impact"],
      passive: ["Adreno-Defibrillator", "Servo-Assisted", "Advanced Filtration"],
      stratagems: [
        ["B-1 Supply Pack"],
        ["GL-21 Grenade Launcher", "ARC-3 Arc Thrower"],
        ["Eagle Airstrike", "Eagle Cluster Bomb"],
        ["A/G-16 Gatling Sentry", "A/M-12 Mortar Sentry"],
      ],
      booster: ["Experimental Infusion", "Hellpod Space Optimization"],
      tip: "Distribuez les munitions, soignez avec le Stim Pistol et fermez les nids au lance-grenades.",
    },
    scout: {
      title: "Éclaireur mobile",
      primary: ["AR-23A Liberator Carbine", "LAS-16 Sickle", "SMG-37 Defender"],
      secondary: ["LAS-58 Talon", "P-4 Senator", "P-19 Redeemer"],
      throwable: ["G-16 Impact", "G-6 Frag"],
      passive: ["Scout", "Peak Physique"],
      stratagems: [
        ["LIFT-860 Hover Pack", "LIFT-182 Warp Pack", "LIFT-850 Jump Pack"],
        ["EAT-17 Expendable Anti-Tank"],
        ["Orbital Precision Strike"],
        ["Eagle Airstrike", "Eagle 500kg Bomb"],
      ],
      booster: ["Stamina Enhancement", "UAV Recon Booster"],
      tip: "Fermez les nids et faites les objectifs secondaires sans vous faire repérer ; évitez les combats prolongés.",
    },
  },
  automatons: {
    antitank: {
      title: "Briseur de Hulks",
      primary: ["JAR-5 Dominator", "R-36 Eruptor", "R-63CS Diligence Counter Sniper"],
      secondary: ["P-4 Senator", "GP-20 Ultimatum", "GP-31 Grenade Pistol"],
      throwable: ["G-123 Thermite", "G-16 Impact"],
      passive: ["Fortified", "Siege-Ready", "Unflinching"],
      stratagems: [
        ["GR-8 Recoilless Rifle", "LAS-99 Quasar Cannon", "AC-8 Autocannon"],
        ["Orbital Railcannon Strike"],
        ["Eagle 500kg Bomb"],
        ["Orbital Laser", "Orbital Precision Strike"],
      ],
      booster: ["Vitality Enhancement"],
      tip: "Visez les fentes oculaires des Hulks et l'arrière des Tanks ; détruisez les fabriques par leurs évents.",
    },
    horde: {
      title: "Suppression",
      primary: ["BR-14 Adjudicator", "JAR-5 Dominator", "AR-23P Liberator Penetrator"],
      secondary: ["P-4 Senator", "GP-31 Grenade Pistol", "P-19 Redeemer"],
      throwable: ["G-16 Impact", "G-6 Frag"],
      passive: ["Fortified", "Unflinching", "Engineering Kit"],
      stratagems: [
        ["MG-206 Heavy Machine Gun", "AC-8 Autocannon", "MG-43 Machine Gun"],
        ["Eagle Airstrike"],
        ["Orbital Gatling Barrage", "Orbital Airburst Strike"],
        ["A/AC-8 Autocannon Sentry", "A/MLS-4X Rocket Sentry"],
      ],
      booster: ["Vitality Enhancement", "Stamina Enhancement"],
      tip: "Restez à couvert, tirez accroupi (Fortified) et abattez les Devastators avant qu'ils ne submergent.",
    },
    support: {
      title: "Bouclier de l'escouade",
      primary: ["SG-20 Halt", "AR-23P Liberator Penetrator", "AR-23 Liberator"],
      secondary: ["P-11 Stim Pistol", "P-4 Senator", "P-2 Peacemaker"],
      throwable: ["G-3 Smoke", "G-23 Stun", "G-16 Impact"],
      passive: ["Unflinching", "Servo-Assisted", "Adreno-Defibrillator"],
      stratagems: [
        ["B-1 Supply Pack", "SH-32 Shield Generator Pack", "SH-51 Directional Shield"],
        ["AC-8 Autocannon", "GL-21 Grenade Launcher"],
        ["A/MLS-4X Rocket Sentry", "E/AT-12 Anti-Tank Emplacement"],
        ["Eagle Airstrike", "Orbital Precision Strike"],
      ],
      booster: ["Flexible Reinforcement Budget", "Hellpod Space Optimization"],
      tip: "Couvrez les retraites à la fumée, ravitaillez et posez des tourelles pour attirer le feu ennemi.",
    },
    scout: {
      title: "Tireur d'élite mobile",
      primary: ["R-6 Deadeye", "R-63CS Diligence Counter Sniper", "R-63 Diligence"],
      secondary: ["LAS-58 Talon", "P-4 Senator", "P-19 Redeemer"],
      throwable: ["G-123 Thermite", "G-16 Impact"],
      passive: ["Reduced Signature", "Scout", "Gunslinger"],
      stratagems: [
        ["LIFT-860 Hover Pack", "LIFT-182 Warp Pack", "LIFT-850 Jump Pack"],
        ["EAT-17 Expendable Anti-Tank"],
        ["Orbital Precision Strike"],
        ["Eagle 500kg Bomb", "Eagle Airstrike"],
      ],
      booster: ["Concealed Insertion", "UAV Recon Booster", "Stamina Enhancement"],
      tip: "Détruisez fabriques et brouilleurs à distance ; ne restez jamais dans la ligne de mire d'un Gunship.",
    },
  },
  illuminate: {
    antitank: {
      title: "Chasseur de Harvesters",
      primary: ["PLAS-101 Purifier", "R-36 Eruptor", "AR-23P Liberator Penetrator"],
      secondary: ["GP-31 Grenade Pistol", "P-4 Senator", "P-19 Redeemer"],
      throwable: ["G-123 Thermite", "G-16 Impact"],
      passive: ["Siege-Ready", "Servo-Assisted"],
      stratagems: [
        ["LAS-99 Quasar Cannon", "GR-8 Recoilless Rifle", "EAT-17 Expendable Anti-Tank"],
        ["Orbital Railcannon Strike"],
        ["Eagle 500kg Bomb"],
        ["Orbital Laser", "Orbital Precision Strike"],
      ],
      booster: ["Vitality Enhancement"],
      tip: "Faites tomber le bouclier des Harvesters puis visez les articulations des jambes.",
    },
    horde: {
      title: "Purge des Voteless",
      primary: ["SG-451 Cookout", "FLAM-66 Torcher", "SMG-72 Pummeler", "SG-225 Breaker"],
      secondary: ["P-72 Crisper", "P-4 Senator", "P-19 Redeemer"],
      throwable: ["G-13 Incendiary Impact", "G-10 Incendiary", "G-6 Frag"],
      passive: ["Inflammable", "Peak Physique"],
      stratagems: [
        ["M-105 Stalwart", "MG-43 Machine Gun", "FLAM-40 Flamethrower"],
        ["Eagle Cluster Bomb", "Eagle Napalm Airstrike"],
        ["Orbital Gatling Barrage"],
        ["A/G-16 Gatling Sentry"],
      ],
      booster: ["Stamina Enhancement", "Vitality Enhancement"],
      tip: "Les Voteless arrivent en masse : feu et tourelle Gatling tiennent les rues.",
    },
    support: {
      title: "Contrôle de foule",
      primary: ["ARC-12 Blitzer", "LAS-16 Sickle", "AR-23 Liberator"],
      secondary: ["P-11 Stim Pistol", "P-4 Senator", "P-2 Peacemaker"],
      throwable: ["G-23 Stun", "G-4 Gas"],
      passive: ["Adreno-Defibrillator", "Servo-Assisted"],
      stratagems: [
        ["B-1 Supply Pack", "AX/ARC-3 K-9", "AX/LAS-5 « Guard Dog » Rover"],
        ["GL-52 De-Escalator", "GL-21 Grenade Launcher"],
        ["A/LAS-98 Laser Sentry", "A/G-16 Gatling Sentry"],
        ["Eagle Airstrike"],
      ],
      booster: ["Experimental Infusion", "Hellpod Space Optimization"],
      tip: "Étourdissez les Overseers, gardez des munitions pour l'équipe et couvrez l'anti-blindage.",
    },
    scout: {
      title: "Éclaireur urbain",
      primary: ["AR-23A Liberator Carbine", "LAS-16 Sickle", "SMG-37 Defender"],
      secondary: ["LAS-58 Talon", "P-4 Senator", "P-19 Redeemer"],
      throwable: ["G-16 Impact", "G-6 Frag"],
      passive: ["Scout", "Peak Physique"],
      stratagems: [
        ["LIFT-182 Warp Pack", "LIFT-860 Hover Pack", "LIFT-850 Jump Pack"],
        ["EAT-17 Expendable Anti-Tank"],
        ["Orbital Precision Strike"],
        ["Eagle Airstrike"],
      ],
      booster: ["Stamina Enhancement", "UAV Recon Booster"],
      tip: "Passez par les toits, traitez les objectifs secondaires et signalez les Harvesters.",
    },
  },
};
