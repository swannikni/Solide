// Périodes de fermeture (dates incluses) : ces jours-là, rien ne peut être
// commandé, le lien client affiche « Fermé » et l'affiche de fermeture
// remplace le menu des semaines entièrement fermées.
export const FERMETURES = [
  {
    debut: "2026-12-24",
    fin: "2027-01-03",
    libelle: "Fermé · Fermeture annuelle",
    affiche: "/vente/fermeture-annuelle.png",
  },
];

export const fermetureDu = (date: string) => FERMETURES.find((f) => date >= f.debut && date <= f.fin) ?? null;

// Semaine (lundi → vendredi) entièrement fermée : sa fermeture, sinon null.
export function semaineFermee(lundi: string) {
  const d = new Date(`${lundi}T12:00:00Z`);
  const jours = [0, 1, 2, 3, 4].map((i) => new Date(d.getTime() + i * 86_400_000).toISOString().slice(0, 10));
  const f = fermetureDu(jours[0]);
  return f && jours.every((j) => fermetureDu(j) === f) ? f : null;
}
