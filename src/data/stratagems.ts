/**
 * Catalogue des stratagèmes et de leurs capacités — sert à analyser la
 * synergie d'une escouade. Les valeurs (0 à 3) sont des estimations
 * indicatives, éditables.
 *
 * Capacités :
 *  - at       : anti-blindage lourd (Chargers, Bile Titans, Hulks, Tanks, Harvesters)
 *  - medium   : blindage moyen (Devastators, Brood Commanders, Overseers)
 *  - horde    : vagues d'ennemis légers
 *  - defense  : tenir une position (tourelles, mines, emplacements)
 *  - supply   : munitions / ravitaillement de l'escouade
 *  - protect  : protection (boucliers, fumée, étourdissement)
 *  - mobility : déplacement rapide
 */

export type Capability = "at" | "medium" | "horde" | "defense" | "supply" | "protect" | "mobility";

/** Emplacement occupé : une seule arme de soutien et un seul sac à dos à la fois. */
export type Slot = "weapon" | "backpack" | "weapon+backpack" | "none";

export type Category = "Arme de soutien" | "Sac à dos" | "Orbital" | "Aigle" | "Défense" | "Véhicule";

export interface Stratagem {
  name: string;
  /** Nom court affiché dans les cases. */
  short: string;
  category: Category;
  slot: Slot;
  caps: Partial<Record<Capability, number>>;
}

export const CAPABILITIES: { id: Capability; label: string }[] = [
  { id: "at", label: "Anti-blindage" },
  { id: "medium", label: "Blindage moyen" },
  { id: "horde", label: "Anti-horde" },
  { id: "defense", label: "Défense" },
  { id: "supply", label: "Ravitaillement" },
  { id: "protect", label: "Protection" },
  { id: "mobility", label: "Mobilité" },
];

const s = (name: string, short: string, category: Category, slot: Slot, caps: Stratagem["caps"]): Stratagem => ({
  name,
  short,
  category,
  slot,
  caps,
});

export const STRATAGEMS: Stratagem[] = [
  // --- Armes de soutien ---
  s("LAS-99 Quasar Cannon", "Quasar", "Arme de soutien", "weapon", { at: 3, medium: 1 }),
  s("GR-8 Recoilless Rifle", "Recoilless", "Arme de soutien", "weapon+backpack", { at: 3, medium: 1 }),
  s("FAF-14 Spear", "Spear", "Arme de soutien", "weapon+backpack", { at: 3 }),
  s("EAT-17 Expendable Anti-Tank", "EAT", "Arme de soutien", "none", { at: 2 }),
  s("MLS-4X Commando", "Commando", "Arme de soutien", "none", { at: 2, medium: 1 }),
  s("AC-8 Autocannon", "Autocannon", "Arme de soutien", "weapon+backpack", { medium: 3, at: 1, horde: 1 }),
  s("APW-1 Anti-Materiel Rifle", "Anti-Materiel", "Arme de soutien", "weapon", { medium: 3, at: 1 }),
  s("RS-422 Railgun", "Railgun", "Arme de soutien", "weapon", { at: 2, medium: 2 }),
  s("LAS-98 Laser Cannon", "Laser Cannon", "Arme de soutien", "weapon", { medium: 2, at: 1 }),
  s("MG-43 Machine Gun", "Machine Gun", "Arme de soutien", "weapon", { horde: 2, medium: 1 }),
  s("M-105 Stalwart", "Stalwart", "Arme de soutien", "weapon", { horde: 3 }),
  s("MG-206 Heavy Machine Gun", "HMG", "Arme de soutien", "weapon", { medium: 2, horde: 2 }),
  s("GL-21 Grenade Launcher", "Lance-grenades", "Arme de soutien", "weapon", { horde: 2, medium: 1 }),
  s("ARC-3 Arc Thrower", "Arc Thrower", "Arme de soutien", "weapon", { horde: 2, medium: 1 }),
  s("FLAM-40 Flamethrower", "Lance-flammes", "Arme de soutien", "weapon", { horde: 3 }),
  s("TX-41 Sterilizer", "Sterilizer", "Arme de soutien", "weapon", { horde: 2, protect: 1 }),
  s("GL-52 De-Escalator", "De-Escalator", "Arme de soutien", "weapon", { horde: 1, protect: 2 }),
  s("PLAS-45 Epoch", "Epoch", "Arme de soutien", "weapon", { at: 2, medium: 2 }),
  s("S-11 Speargun", "Speargun", "Arme de soutien", "weapon", { medium: 2 }),
  s("EAT-700 Expendable Napalm", "EAT Napalm", "Arme de soutien", "none", { horde: 2 }),
  s("MS-11 Solo Silo", "Solo Silo", "Arme de soutien", "none", { at: 2 }),
  s("CQC-1 One True Flag", "Drapeau", "Arme de soutien", "weapon", { protect: 1 }),
  s("CQC-9 Defoliation Tool", "Defoliation", "Arme de soutien", "weapon", { horde: 2 }),
  s("M-1000 Maxigun", "Maxigun", "Arme de soutien", "weapon", { horde: 3, medium: 1 }),
  s("CQC-20 Breaching Hammer", "Marteau", "Arme de soutien", "weapon", { medium: 1, horde: 1 }),
  s("EAT-411 Leveller", "Leveller", "Arme de soutien", "none", { at: 2 }),
  s("GL-28 Belt-Fed Grenade Launcher", "GL Belt-Fed", "Arme de soutien", "weapon", { horde: 2, medium: 2 }),
  s("B/FLAM-80 Cremator", "Cremator", "Arme de soutien", "weapon", { horde: 3 }),
  s("MGX-42 Bullet Storm", "Bullet Storm", "Arme de soutien", "weapon", { horde: 2, medium: 1 }),
  s("AMW-20 Apex", "Apex", "Arme de soutien", "weapon", { at: 2, medium: 2 }),
  s("LAS-44 Nova", "Nova", "Arme de soutien", "weapon", { medium: 2 }),
  s("40-K Meltagun", "Meltagun", "Arme de soutien", "weapon", { at: 3 }),

  // --- Sacs à dos ---
  s("B-1 Supply Pack", "Ravitaillement", "Sac à dos", "backpack", { supply: 3 }),
  s("SH-32 Shield Generator Pack", "Bouclier", "Sac à dos", "backpack", { protect: 3 }),
  s("SH-20 Ballistic Shield Backpack", "Bouclier balist.", "Sac à dos", "backpack", { protect: 2 }),
  s("SH-51 Directional Shield", "Bouclier direct.", "Sac à dos", "backpack", { protect: 2 }),
  s("AX/AR-23 « Guard Dog »", "Guard Dog", "Sac à dos", "backpack", { horde: 1 }),
  s("AX/LAS-5 « Guard Dog » Rover", "Rover", "Sac à dos", "backpack", { horde: 2 }),
  s("AX/TX-13 « Guard Dog » Dog Breath", "Dog Breath", "Sac à dos", "backpack", { horde: 1, protect: 1 }),
  s("AX/ARC-3 K-9", "K-9", "Sac à dos", "backpack", { horde: 2 }),
  s("AX/FLAM-75 « Guard Dog » Hot Dog", "Hot Dog", "Sac à dos", "backpack", { horde: 2 }),
  s("LIFT-850 Jump Pack", "Jump Pack", "Sac à dos", "backpack", { mobility: 3 }),
  s("LIFT-860 Hover Pack", "Hover Pack", "Sac à dos", "backpack", { mobility: 3 }),
  s("LIFT-182 Warp Pack", "Warp Pack", "Sac à dos", "backpack", { mobility: 3 }),
  s("B-100 Portable Hellbomb", "Hellbomb", "Sac à dos", "backpack", { at: 2 }),
  s("B/MD C4 Pack", "C4", "Sac à dos", "backpack", { at: 1, medium: 1 }),

  // --- Orbitaux ---
  s("Orbital Railcannon Strike", "Railcannon", "Orbital", "none", { at: 3 }),
  s("Orbital Laser", "Laser orbital", "Orbital", "none", { at: 2, medium: 2, horde: 2 }),
  s("Orbital Precision Strike", "Frappe précise", "Orbital", "none", { at: 1, medium: 1 }),
  s("Orbital Gatling Barrage", "Gatling orb.", "Orbital", "none", { horde: 2 }),
  s("Orbital Airburst Strike", "Airburst", "Orbital", "none", { horde: 2 }),
  s("Orbital Napalm Barrage", "Napalm orb.", "Orbital", "none", { horde: 3 }),
  s("Orbital 120mm HE Barrage", "120mm", "Orbital", "none", { horde: 2, medium: 1 }),
  s("Orbital 380mm HE Barrage", "380mm", "Orbital", "none", { horde: 2, medium: 2, at: 1 }),
  s("Orbital Walking Barrage", "Barrage mobile", "Orbital", "none", { horde: 2, medium: 1 }),
  s("Orbital EMS Strike", "EMS", "Orbital", "none", { protect: 2 }),
  s("Orbital Gas Strike", "Gaz orb.", "Orbital", "none", { horde: 2 }),
  s("Orbital Smoke Strike", "Fumée orb.", "Orbital", "none", { protect: 2 }),

  // --- Aigles ---
  s("Eagle 500kg Bomb", "500 kg", "Aigle", "none", { at: 3, medium: 1 }),
  s("Eagle Airstrike", "Frappe aérienne", "Aigle", "none", { medium: 2, horde: 2 }),
  s("Eagle Cluster Bomb", "Bombe à fragm.", "Aigle", "none", { horde: 3 }),
  s("Eagle Napalm Airstrike", "Napalm", "Aigle", "none", { horde: 2 }),
  s("Eagle Strafing Run", "Mitraillage", "Aigle", "none", { horde: 1, medium: 1 }),
  s("Eagle 110mm Rocket Pods", "Roquettes 110", "Aigle", "none", { at: 2, medium: 1 }),
  s("Eagle Smoke Strike", "Fumée aigle", "Aigle", "none", { protect: 2 }),

  // --- Défense ---
  s("A/MG-43 Machine Gun Sentry", "Tourelle MG", "Défense", "none", { defense: 2, horde: 1 }),
  s("A/G-16 Gatling Sentry", "Tourelle Gatling", "Défense", "none", { defense: 2, horde: 2 }),
  s("A/AC-8 Autocannon Sentry", "Tourelle Autocanon", "Défense", "none", { defense: 2, medium: 2 }),
  s("A/MLS-4X Rocket Sentry", "Tourelle roquettes", "Défense", "none", { defense: 2, medium: 1, at: 1 }),
  s("A/M-12 Mortar Sentry", "Mortier", "Défense", "none", { defense: 2, horde: 2 }),
  s("A/M-23 EMS Mortar Sentry", "Mortier EMS", "Défense", "none", { defense: 2, protect: 2 }),
  s("A/ARC-3 Tesla Tower", "Tour Tesla", "Défense", "none", { defense: 2, horde: 2 }),
  s("A/FLAM-40 Flame Sentry", "Tourelle feu", "Défense", "none", { defense: 2, horde: 2 }),
  s("A/LAS-98 Laser Sentry", "Tourelle laser", "Défense", "none", { defense: 2, medium: 1, horde: 1 }),
  s("A/GM-17 Gas Mortar Sentry", "Mortier à gaz", "Défense", "none", { defense: 2, horde: 2 }),
  s("E/MG-101 HMG Emplacement", "Emplacement HMG", "Défense", "none", { defense: 2, medium: 2 }),
  s("E/AT-12 Anti-Tank Emplacement", "Emplacement AT", "Défense", "none", { defense: 2, at: 2 }),
  s("FX-12 Shield Generator Relay", "Relais bouclier", "Défense", "none", { defense: 1, protect: 2 }),
  s("MD-6 Anti-Personnel Minefield", "Mines AP", "Défense", "none", { defense: 2, horde: 1 }),
  s("MD-I4 Incendiary Mines", "Mines incend.", "Défense", "none", { defense: 2, horde: 1 }),
  s("MD-17 Anti-Tank Mines", "Mines AT", "Défense", "none", { defense: 2, at: 1 }),

  // --- Véhicules ---
  s("EXO-45 Patriot Exosuit", "Patriot", "Véhicule", "none", { horde: 2, at: 1 }),
  s("EXO-49 Emancipator Exosuit", "Emancipator", "Véhicule", "none", { medium: 2, at: 1 }),
  s("EXO-51 Lumberer Exosuit", "Lumberer", "Véhicule", "none", { horde: 2, medium: 1 }),
  s("EXO-55 Breakthrough Exosuit", "Breakthrough", "Véhicule", "none", { at: 2, medium: 2 }),
];

export const STRATAGEM_BY_NAME = new Map(STRATAGEMS.map((x) => [x.name, x]));

export const CATEGORIES: Category[] = ["Arme de soutien", "Sac à dos", "Orbital", "Aigle", "Défense", "Véhicule"];
