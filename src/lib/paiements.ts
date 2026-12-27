// Calcul des montants à payer à partir de la fiche cuisine.
// Formules à la semaine (du lundi au vendredi) : 1 repas par jour ou 2 repas
// par jour (midi et soir). Les boîtes en plus (×2, par exemple le vendredi
// en double pour le samedi) s'ajoutent au prix d'un repas de la formule.
// Une semaine compte dans le mois de son lundi.
// Collations : prix selon les repas du même jour (voir collations.ts), avec
// la remise du client ; un jour avec seulement une collation est livré.
import { prixCollation } from "@/lib/collations";

export interface Tarifs {
  un_repas: number; // DH par semaine
  deux_repas: number;
}
export const TARIFS_DEFAUT: Tarifs = { un_repas: 690, deux_repas: 1290 };

export function completerTarifs(t: Partial<Tarifs> | null | undefined): Tarifs {
  const n = (v: unknown, d: number) => (typeof v === "number" && v >= 0 ? v : d);
  return { un_repas: n(t?.un_repas, TARIFS_DEFAUT.un_repas), deux_repas: n(t?.deux_repas, TARIFS_DEFAUT.deux_repas) };
}

export interface SemaineRepas {
  lundi: string; // AAAA-MM-JJ
  jours: number; // jours du lundi au vendredi avec au moins un repas
  formule: 1 | 2; // 2 si midi et soir au moins un jour
  jours1?: number; // jours avec un seul repas
  jours2?: number; // jours avec midi et soir
  supplement: number; // boîtes en plus d'une par repas (×2…)
  livraison?: number; // frais de livraison de la semaine (zone × jours livrés)
  remise?: number; // remise du client en % (sur les repas)
  collations?: number; // prix des collations de la semaine (DH, avant remise)
  nbCollations?: number;
}

const jour = (d: string) => new Date(`${d}T12:00:00Z`);
const iso = (d: Date) => d.toISOString().slice(0, 10);

// Lundis du mois (AAAA-MM) et période couverte : du premier lundi au
// vendredi de la semaine du dernier lundi.
export function periodeDuMois(mois: string) {
  // Mois invalide : on refuse (sinon la recherche du premier lundi ne s'arrête jamais).
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mois)) throw new Error(`Mois invalide : « ${mois} » (attendu AAAA-MM)`);
  const d = jour(`${mois}-01`);
  while (d.getUTCDay() !== 1) d.setUTCDate(d.getUTCDate() + 1);
  const lundis: string[] = [];
  while (iso(d).startsWith(mois)) {
    lundis.push(iso(d));
    d.setUTCDate(d.getUTCDate() + 7);
  }
  const fin = jour(lundis[lundis.length - 1]);
  fin.setUTCDate(fin.getUTCDate() + 4);
  return { lundis, debut: lundis[0], fin: iso(fin) };
}

// Lundi de la semaine d'une date.
export function lundiDe(date: string) {
  const d = jour(date);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return iso(d);
}

// Repas d'une personne un jour donné : services (midi, soir) et boîtes.
export interface RepasDuJour {
  services: number; // 0, 1 ou 2
  boites: number; // total des boîtes du jour
  collations?: number; // collations du jour
}

// Semaines d'une personne à partir de ses repas, jour par jour.
export function semainesDe(repasParJour: Map<string, RepasDuJour>): SemaineRepas[] {
  const parSemaine = new Map<string, SemaineRepas>();
  for (const [date, r] of repasParJour) {
    const j = jour(date).getUTCDay();
    const n = r.collations ?? 0;
    if (j === 0 || j === 6 || (r.services <= 0 && n <= 0)) continue; // pas de livraison le week-end
    const lundi = lundiDe(date);
    const s = parSemaine.get(lundi) ?? { lundi, jours: 0, formule: 1 as const, supplement: 0, jours1: 0, jours2: 0 };
    s.jours++; // jour livré (repas ou collation)
    if (r.services >= 2) s.formule = 2;
    if (r.services >= 2) s.jours2 = (s.jours2 ?? 0) + 1;
    else if (r.services === 1) s.jours1 = (s.jours1 ?? 0) + 1;
    s.supplement += Math.max(0, r.boites - r.services);
    if (n > 0) {
      s.collations = (s.collations ?? 0) + n * prixCollation(r.services);
      s.nbCollations = (s.nbCollations ?? 0) + n;
    }
    parSemaine.set(lundi, s);
  }
  return [...parSemaine.values()].sort((a, b) => a.lundi.localeCompare(b.lundi));
}

// Prix d'une semaine : l'offre de la personne (prix par semaine) sinon le
// tarif ; chaque boîte en plus au prix d'un repas de cette formule
// (prix de la semaine ÷ nombre de repas de la semaine).
export const prixSemaine = (s: SemaineRepas, tarifs: Tarifs, offre: number | null) => {
  // Depuis le 2 novembre 2026 (sans offre perso) : prix par jour, 1/5 de la
  // formule du jour (1 repas : 690 / 5 ; midi + soir : 1 290 / 5). Boîte en
  // plus au prix d'un repas de la formule (690 / 5 = 138 ; 1 290 / 10 = 129).
  const avecRemise = (n: number) => Math.round((n * (100 - Math.min(100, Math.max(0, s.remise ?? 0)))) / 100);
  if (offre == null && s.lundi >= DEBUT_PRIX_PAR_JOUR && s.jours1 != null && s.jours2 != null) {
    const repas = prixParJour(s.jours1, s.jours2, tarifs);
    const formule = s.formule === 2 ? tarifs.deux_repas : tarifs.un_repas;
    const supplement = Math.round(((s.supplement ?? 0) * formule) / (5 * s.formule));
    return avecRemise(repas + supplement + (s.collations ?? 0)) + (s.livraison ?? 0);
  }
  const base = offre ?? (s.formule === 2 ? tarifs.deux_repas : tarifs.un_repas);
  const supplement = Math.round(((s.supplement ?? 0) * base) / (5 * s.formule));
  // Offre perso : la remise porte sur le total (hors livraison). Anciennes
  // semaines au forfait (avant le 02/11/2026) : inchangé, remise sur les collations.
  if (offre != null) return avecRemise(base + supplement + (s.collations ?? 0)) + (s.livraison ?? 0);
  return base + supplement + avecRemise(s.collations ?? 0) + (s.livraison ?? 0);
};

// Prix par jour : un jour à 1 repas vaut 1/5 de la formule 1 repas, un jour
// à 2 repas 1/5 de la formule 2 repas. 5 jours retombent sur la formule.
export const DEBUT_PRIX_PAR_JOUR = "2026-11-02";
export const prixParJour = (jours1: number, jours2: number, tarifs: Tarifs) =>
  Math.round((jours1 * tarifs.un_repas + jours2 * tarifs.deux_repas) / 5);

export const montantAuto = (semaines: SemaineRepas[], tarifs: Tarifs, offre: number | null) =>
  semaines.reduce((t, s) => t + prixSemaine(s, tarifs, offre), 0);
