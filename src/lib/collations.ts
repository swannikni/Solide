// Collations Chef2Box : un catalogue court (nom modifiable par l'admin, comme
// les plats), commandées jour par jour avec ou sans repas.
// Prix d'une collation selon les repas du même jour :
//   2 repas (midi + soir) → 65 DH · 1 repas → 75 DH · seule → 85 DH.
// La livraison ne change pas : un jour avec seulement une collation est un
// jour livré comme un autre ; les collations ne comptent pas pour les 10
// repas de la livraison offerte.

export interface Collation {
  id: string; // c1, c2… (gardé quand le nom change)
  nom: string;
}

export interface CollationChoisie {
  date: string; // AAAA-MM-JJ
  collation: string; // id du catalogue
}

// Premier jour où les collations se commandent.
export const DEBUT_COLLATIONS = "2026-12-14";

export const COLLATIONS_DEFAUT: Collation[] = [
  { id: "c1", nom: "Caramelized Banana Bowl" },
  { id: "c2", nom: "Tropical Chia Bowl" },
];

// Catalogue lu dans les paramètres (clé « collations »), sinon celui par défaut.
export function lireCatalogue(v: unknown): Collation[] {
  if (!Array.isArray(v)) return COLLATIONS_DEFAUT;
  const l = v
    .filter((c): c is Collation => !!c && typeof c.id === "string" && typeof c.nom === "string" && !!c.nom.trim())
    .map((c) => ({ id: c.id.slice(0, 20), nom: c.nom.trim().slice(0, 80) }));
  return l.length ? l : COLLATIONS_DEFAUT;
}

export const PRIX_COLLATION = { avecDeuxRepas: 65, avecUnRepas: 75, seule: 85 };

// Prix d'une collation un jour où la personne a `repas` repas (0, 1 ou 2).
export const prixCollation = (repas: number) =>
  repas >= 2 ? PRIX_COLLATION.avecDeuxRepas : repas === 1 ? PRIX_COLLATION.avecUnRepas : PRIX_COLLATION.seule;

// Total des collations d'une semaine : `repasParJour` (date → 0, 1 ou 2 repas),
// `collationsParJour` (date → nombre de collations).
export function prixCollations(repasParJour: Map<string, number>, collationsParJour: Map<string, number>) {
  let total = 0;
  for (const [date, n] of collationsParJour) total += n * prixCollation(repasParJour.get(date) ?? 0);
  return total;
}
