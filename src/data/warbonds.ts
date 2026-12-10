/**
 * Guide Warbonds — données statiques, éditables à la main.
 * Aucune API publique ne fournit ce contenu : vérifiez/complétez cette liste
 * après chaque nouveau Warbond. Coût premium standard : 1 000 Super Crédits.
 */
export interface Warbond {
  name: string;
  released: string; // "AAAA-MM"
  premium: boolean;
  highlights: string[];
  note: string;
}

export const WARBONDS: Warbond[] = [
  {
    name: "Helldivers Mobilize",
    released: "2024-02",
    premium: false,
    highlights: ["Liberator", "Breaker", "Diligence", "Peacemaker"],
    note: "Gratuit. Base solide pour toute nouvelle recrue — priorité : Breaker.",
  },
  {
    name: "Steeled Veterans",
    released: "2024-01",
    premium: true,
    highlights: ["Dominator", "Breaker Incendiary", "Senator", "Liberator Concussive"],
    note: "Polyvalent : Breaker Incendiary efficace contre les Terminides, Dominator contre les Automates.",
  },
  {
    name: "Cutting Edge",
    released: "2024-02",
    premium: true,
    highlights: ["Sickle", "Punisher Plasma", "Blitzer", "Dagger"],
    note: "Armes à énergie : Sickle sans rechargement de chargeurs, idéale en endurance.",
  },
  {
    name: "Democratic Detonation",
    released: "2024-04",
    premium: true,
    highlights: ["Eruptor", "Crossbow", "Grenade Pistol", "Adjudicator"],
    note: "Explosifs : le Grenade Pistol libère un emplacement pour fermer les nids et fabriques.",
  },
  {
    name: "Polar Patriots",
    released: "2024-05",
    premium: true,
    highlights: ["Purifier", "Pummeler", "Verdict"],
    note: "Contrôle de foule (étourdissement) et plasma chargé.",
  },
  {
    name: "Viper Commandos",
    released: "2024-06",
    premium: true,
    highlights: ["Liberator Carbine", "Bushwhacker", "Couteau de lancer"],
    note: "Armure à passif Peak Physique : maniabilité accrue des armes lourdes.",
  },
  {
    name: "Freedom's Flame",
    released: "2024-08",
    premium: true,
    highlights: ["Torcher", "Cookout", "Crisper"],
    note: "Thème incendiaire, redoutable contre les essaims de Terminides.",
  },
  {
    name: "Chemical Agents",
    released: "2024-10",
    premium: true,
    highlights: ["Sterilizer", "Guard Dog « Dog Breath »"],
    note: "Gaz : désoriente les ennemis, pratique en défense.",
  },
  {
    name: "Truth Enforcers",
    released: "2024-10",
    premium: true,
    highlights: ["Halt", "Reprimand", "Loyalist"],
    note: "Le Warbond du Ministère de la Vérité. Passif Unflinching : moins déstabilisé sous le feu ennemi.",
  },
  {
    name: "Urban Legends",
    released: "2024-12",
    premium: true,
    highlights: ["Directional Shield", "Anti-Tank Emplacement", "Flame Sentry"],
    note: "Stratagèmes défensifs pour les combats en zone urbaine.",
  },
  {
    name: "Servants of Freedom",
    released: "2025-01",
    premium: true,
    highlights: ["Portable Hellbomb", "Ultimatum"],
    note: "Puissance de destruction maximale dans un format portable.",
  },
  {
    name: "Borderline Justice",
    released: "2025-03",
    premium: true,
    highlights: ["Deadeye", "Talon", "Hover Pack"],
    note: "Thème western : mobilité verticale et précision.",
  },
];
