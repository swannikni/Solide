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

const ajouter = (date: string, n: number) => new Date(new Date(`${date}T12:00:00Z`).getTime() + n * 86_400_000).toISOString().slice(0, 10);
const ouvre = (date: string) => {
  const j = new Date(`${date}T12:00:00Z`).getUTCDay();
  return j !== 0 && j !== 6 && !fermetureDu(date);
};
export const jourLongFr = (date: string) =>
  new Date(`${date}T12:00:00Z`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

// Prochaine fermeture qui commence dans les 14 jours après `depuis` (ou en
// cours) : dates utiles pour l'annoncer (dernier jour ouvert, reprise).
export function fermetureProche(depuis: string) {
  const f = FERMETURES.find((x) => x.fin >= depuis && x.debut <= ajouter(depuis, 14));
  if (!f) return null;
  let dernier = ajouter(f.debut, -1);
  while (!ouvre(dernier)) dernier = ajouter(dernier, -1);
  let reprise = ajouter(f.fin, 1);
  while (!ouvre(reprise)) reprise = ajouter(reprise, 1);
  return { ...f, dernierJour: dernier, reprise, enCours: f.debut <= depuis };
}

// Ligne à ajouter aux messages WhatsApp de la semaine (tutoiement).
export function annonceFermeture(lundi: string) {
  const f = fermetureProche(lundi);
  if (!f) return null;
  return `📅 Info : la cuisine sera fermée du ${jourLongFr(f.debut)} au ${jourLongFr(f.fin)}. Tu peux commander tes repas jusqu'au ${jourLongFr(f.dernierJour)} inclus (commande la veille avant 22 h). Reprise des livraisons le ${jourLongFr(f.reprise)}.`;
}
