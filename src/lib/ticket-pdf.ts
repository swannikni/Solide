// Ticket (ou facture) d'une semaine Chef2Box, au format A5 : jours, repas,
// collations, remise, livraison, total, déjà réglé, reste à payer.
// Devient une « Facture » numérotée quand les mentions légales de
// l'entreprise (ICE…) sont renseignées dans les paramètres (« entreprise »).
import type { jsPDF as JsPDF } from "jspdf";

export interface Entreprise {
  raison_sociale?: string;
  adresse?: string;
  ice?: string;
  rc?: string;
  if_fiscal?: string;
  telephone?: string;
}

export interface LigneTicket {
  date: string; // AAAA-MM-JJ
  libelle: string; // « Midi · Kefta Bowl », « Collation · Tropical Chia Bowl »
}

export interface Ticket {
  numero: string;
  client: string;
  telephone?: string | null;
  semaine: string; // lundi
  lignes: LigneTicket[];
  repas: { jours1: number; jours2: number; prix: number }; // avant remise
  collations: { nombre: number; prix: number };
  remise: number; // %
  remiseMontant: number; // DH
  livraison: number | null; // null : sur devis
  livraisonOfferte: boolean;
  ajustement: number; // différence avec le montant enregistré par Chef2Box
  total: number;
  recu: number;
  entreprise?: Entreprise | null;
  logo?: { data: string; ratio: number } | null;
}

const VERT: [number, number, number] = [28, 46, 30];
const OR: [number, number, number] = [201, 151, 58];
const GRIS: [number, number, number] = [110, 110, 110];
const CREME: [number, number, number] = [247, 243, 236];

// jsPDF (police standard) ne connaît pas les espaces fines : 1 290 DH.
const dh = (n: number) => `${Math.round(n).toLocaleString("fr-FR").replace(/[  ]/g, " ")} DH`;
const jourLong = (d: string) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const dateCourte = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
// Police standard : pas d'emoji ni de caractères hors Latin-1.
const propre = (t: string) =>
  t
    .replace(/[’‘]/g, "'")
    .replace(/[“”«»]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/œ/g, "oe")
    .replace(/Œ/g, "OE")
    .replace(/[^\x20-\x7E -ÿ]/g, "")
    .trim();

export function genererTicketPdf(JsPdf: typeof JsPDF, t: Ticket): Blob {
  const doc = new JsPdf({ unit: "mm", format: "a5" });
  const L = 148;
  const marge = 12;
  const droite = L - marge;
  const facture = !!t.entreprise?.ice;
  let y = 0;
  const police = (taille: number, style: "normal" | "bold" = "normal", couleur = VERT) => {
    doc.setFont("helvetica", style);
    doc.setFontSize(taille);
    doc.setTextColor(...couleur);
  };
  const place = (h: number) => {
    if (y + h > 210 - 18) {
      doc.addPage();
      y = marge;
    }
  };

  // En-tête
  doc.setFillColor(...CREME);
  doc.rect(0, 0, L, 34, "F");
  doc.setFillColor(...OR);
  doc.rect(0, 34, L, 0.8, "F");
  if (t.logo) doc.addImage(t.logo.data, "PNG", marge, 7, 20 * t.logo.ratio, 20, "logo", "FAST");
  police(8, "bold", OR);
  doc.text(facture ? "FACTURE" : "TICKET DE COMMANDE", droite, 12, { align: "right" });
  police(10, "bold");
  doc.text(`N° ${t.numero}`, droite, 18, { align: "right" });
  police(8, "normal", GRIS);
  doc.text(`Semaine du ${dateCourte(t.semaine)}`, droite, 23.5, { align: "right" });
  doc.text(`Émis le ${dateCourte(new Date().toISOString().slice(0, 10))}`, droite, 28, { align: "right" });
  y = 42;

  // Vendeur / client
  const e = t.entreprise;
  police(7.5, "bold", GRIS);
  doc.text("CHEF2BOX", marge, y);
  doc.text("CLIENT", L / 2 + 4, y);
  police(8.5, "normal", [40, 40, 40]);
  const vendeur = [
    propre(e?.raison_sociale || "Chef2Box"),
    propre(e?.adresse || "Marrakech, Maroc"),
    propre(e?.telephone || "WhatsApp +212 660 831 640"),
    "chef2box.com",
    e?.ice ? `ICE : ${propre(e.ice)}` : null,
    e?.rc ? `RC : ${propre(e.rc)}` : null,
    e?.if_fiscal ? `IF : ${propre(e.if_fiscal)}` : null,
  ].filter(Boolean) as string[];
  vendeur.forEach((l, i) => doc.text(l, marge, y + 5 + i * 4));
  police(10, "bold");
  doc.text(propre(t.client), L / 2 + 4, y + 5.5);
  police(8.5, "normal", [40, 40, 40]);
  if (t.telephone) doc.text(propre(t.telephone), L / 2 + 4, y + 10);
  y += 6 + Math.max(vendeur.length * 4, 10) + 4;

  // Détail jour par jour
  police(7.5, "bold", GRIS);
  doc.text("DÉTAIL", marge, y);
  y += 2;
  doc.setDrawColor(220, 214, 202);
  doc.setLineWidth(0.3);
  doc.line(marge, y, droite, y);
  y += 4.5;
  const parJour = new Map<string, string[]>();
  for (const l of [...t.lignes].sort((a, b) => a.date.localeCompare(b.date))) parJour.set(l.date, [...(parJour.get(l.date) ?? []), propre(l.libelle)]);
  for (const [date, libelles] of parJour) {
    place(6 + libelles.length * 4.2);
    police(9, "bold");
    const j = jourLong(date);
    doc.text(j.charAt(0).toUpperCase() + j.slice(1), marge, y);
    police(8.5, "normal", [40, 40, 40]);
    libelles.forEach((l, i) => {
      const t2 = doc.splitTextToSize(l, droite - marge - 38)[0] as string;
      doc.text(t2, marge + 36, y + i * 4.2);
    });
    y += Math.max(1, libelles.length) * 4.2 + 2;
  }
  if (!parJour.size) {
    police(8.5, "normal", GRIS);
    doc.text("Aucun repas cette semaine.", marge, y);
    y += 6;
  }

  // Montants
  place(50);
  y += 2;
  doc.line(marge, y, droite, y);
  y += 5.5;
  const ligne = (libelle: string, montant: string, gras = false, couleur: [number, number, number] = [40, 40, 40]) => {
    place(6);
    police(gras ? 10 : 9, gras ? "bold" : "normal", couleur);
    doc.text(libelle, marge, y);
    doc.text(montant, droite, y, { align: "right" });
    y += gras ? 6.5 : 5;
  };
  if (t.repas.jours1) ligne(`${t.repas.jours1} jour${t.repas.jours1 > 1 ? "s" : ""} x 1 repas`, "");
  if (t.repas.jours2) ligne(`${t.repas.jours2} jour${t.repas.jours2 > 1 ? "s" : ""} x midi + soir`, "");
  if (t.repas.prix) ligne("Repas", dh(t.repas.prix));
  if (t.collations.nombre) ligne(`${t.collations.nombre} collation${t.collations.nombre > 1 ? "s" : ""}`, dh(t.collations.prix));
  if (t.remise > 0) ligne(t.remise >= 100 ? "Offert par Chef2Box" : `Remise ${t.remise} %`, `- ${dh(t.remiseMontant)}`, false, [30, 120, 70]);
  ligne("Livraison", t.livraison == null ? "sur devis" : t.livraison === 0 ? (t.livraisonOfferte ? "offerte" : "0 DH") : dh(t.livraison));
  if (t.ajustement) ligne(t.ajustement > 0 ? "Ajustement (boîtes en plus...)" : "Ajustement", `${t.ajustement > 0 ? "+" : "-"} ${dh(Math.abs(t.ajustement))}`);
  y += 1;
  doc.setFillColor(...VERT);
  doc.roundedRect(marge, y - 4.5, droite - marge, 9, 2, 2, "F");
  police(11, "bold", [255, 255, 255]);
  doc.text("TOTAL", marge + 3, y + 1.5);
  doc.text(dh(t.total), droite - 3, y + 1.5, { align: "right" });
  y += 10;
  if (t.recu > 0) ligne("Déjà réglé", `- ${dh(t.recu)}`, false, [30, 120, 70]);
  const reste = Math.max(0, t.total - t.recu);
  ligne(reste === 0 ? "Payé - merci !" : "Reste à payer", reste === 0 ? "0 DH" : dh(reste), true, reste === 0 ? [30, 120, 70] : [170, 30, 30]);

  // Pied
  police(7, "normal", GRIS);
  doc.text(
    facture ? "Montants en dirhams (DH). Merci pour votre confiance." : "Récapitulatif de commande, ne vaut pas facture. Merci pour votre confiance.",
    L / 2,
    210 - 10,
    { align: "center" }
  );
  return doc.output("blob");
}
