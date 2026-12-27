import { describe, expect, it } from "vitest";
import {
  REPAS_LIVRAISON_OFFERTE,
  debutAVenir,
  encoreModifiable,
  livraisonOfferteSemaine,
  lundiDe,
  nouveauJeton,
  prixDemande,
  prixZone,
  zoneDuQuartier,
  type RepasChoisi,
} from "@/lib/ma-semaine";
import { lundiDe as lundiDePaiements, TARIFS_DEFAUT } from "@/lib/paiements";
import { decalerDate } from "@/lib/dates";

// Semaine de référence : lundi 02/11/2026 → vendredi 06/11/2026.
const JOURS = ["2026-11-02", "2026-11-03", "2026-11-04", "2026-11-05", "2026-11-06"];
const midiSoir = (dates: string[]): RepasChoisi[] =>
  dates.flatMap((date) => [
    { date, service: "dejeuner" as const },
    { date, service: "diner" as const },
  ]);
const midi = (dates: string[]): RepasChoisi[] => dates.map((date) => ({ date, service: "dejeuner" as const }));

// 9 repas : 4 jours midi + soir, 1 jour midi seul.
const NEUF_REPAS = [...midiSoir(JOURS.slice(0, 4)), ...midi([JOURS[4]])];
// 10 repas : 5 jours midi + soir.
const DIX_REPAS = midiSoir(JOURS);

describe("zones et quartiers", () => {
  it("quartiers de la carte (avec accents exacts)", () => {
    expect(zoneDuQuartier("Guéliz")).toBe("z10");
    expect(zoneDuQuartier("Majorelle")).toBe("z10");
    expect(zoneDuQuartier("Médina")).toBe("z15");
    expect(zoneDuQuartier("Aïn Itti")).toBe("z15");
    expect(zoneDuQuartier("Ménara")).toBe("z20");
    expect(zoneDuQuartier("M'Hamid")).toBe("z20");
    expect(zoneDuQuartier("Retrait Sweat On (Victor Hugo)")).toBe("retrait");
    expect(zoneDuQuartier("Autre quartier")).toBe("devis");
  });
  it("libellé avec point médian « Massira 1 · 2 · 3 »", () => {
    expect(zoneDuQuartier("Massira 1 · 2 · 3")).toBe("z15");
    // Correspondance exacte : une autre ponctuation ne correspond pas.
    expect(zoneDuQuartier("Massira 1 - 2 - 3")).toBeNull();
  });
  it("correspondance exacte : sans accent, casse différente ou inconnu → null", () => {
    // Comportement actuel (liste déroulante côté client) : pas de normalisation.
    expect(zoneDuQuartier("Gueliz")).toBeNull();
    expect(zoneDuQuartier("guéliz")).toBeNull();
    expect(zoneDuQuartier("Casablanca")).toBeNull();
    expect(zoneDuQuartier("")).toBeNull();
  });
  it("prix par jour livré selon la zone", () => {
    expect(prixZone("retrait")).toBe(0);
    expect(prixZone("z10")).toBe(10);
    expect(prixZone("z15")).toBe(15);
    expect(prixZone("z20")).toBe(20);
    expect(prixZone("devis")).toBeNull();
    expect(prixZone(null)).toBeNull();
    expect(prixZone(undefined)).toBeNull();
  });
});

describe("livraison offerte dès 10 repas dans la semaine", () => {
  it("seuil = 10", () => {
    expect(REPAS_LIVRAISON_OFFERTE).toBe(10);
  });
  it("9 repas : non ; 10 repas : oui", () => {
    expect(livraisonOfferteSemaine(1, 4)).toBe(false); // 1 + 8 = 9
    expect(livraisonOfferteSemaine(9, 0)).toBe(false);
    expect(livraisonOfferteSemaine(0, 5)).toBe(true); // 10
    expect(livraisonOfferteSemaine(8, 1)).toBe(true); // 8 + 2 = 10
    expect(livraisonOfferteSemaine(7, 1)).toBe(false); // 9
  });
});

describe("prixDemande", () => {
  it("10 repas (5 jours midi + soir), zone 15 DH : 1 290 DH, livraison offerte", () => {
    const p = prixDemande(DIX_REPAS, "z15", TARIFS_DEFAUT);
    expect(p.jours1).toBe(0);
    expect(p.jours2).toBe(5);
    expect(p.formule).toBe(2);
    expect(p.brutRepas).toBe(1290);
    expect(p.livraisonGratuite).toBe(true);
    expect(p.prixLivraison).toBe(0);
    expect(p.total).toBe(1290);
  });

  it("9 repas, zone 15 DH : repas (690 + 4×1290)/5 = 1 170 + livraison 5 × 15 = 75 → 1 245", () => {
    const p = prixDemande(NEUF_REPAS, "z15", TARIFS_DEFAUT);
    expect(p.jours1).toBe(1);
    expect(p.jours2).toBe(4);
    expect(p.brutRepas).toBe(1170);
    expect(p.livraisonGratuite).toBe(false);
    expect(p.jours).toBe(5);
    expect(p.prixLivraison).toBe(75);
    expect(p.total).toBe(1245);
  });

  it("5 jours midi seul = formule 1 repas : 690 DH, zone 20 → +100", () => {
    const p = prixDemande(midi(JOURS), "z20", TARIFS_DEFAUT);
    expect(p.formule).toBe(1);
    expect(p.brutRepas).toBe(690);
    expect(p.prixLivraison).toBe(100);
    expect(p.total).toBe(790);
  });

  it("un repas en double (même jour, même service) ne compte qu'une fois", () => {
    const p = prixDemande([...midi(["2026-11-02"]), ...midi(["2026-11-02"])], "retrait", TARIFS_DEFAUT);
    expect(p.jours1).toBe(1);
    expect(p.brutRepas).toBe(138); // 690 / 5
    expect(p.total).toBe(138);
  });

  it("retrait : livraison gratuite même sous 10 repas", () => {
    const p = prixDemande(NEUF_REPAS, "retrait", TARIFS_DEFAUT);
    expect(p.prixLivraison).toBe(0);
    expect(p.total).toBe(1170);
  });

  it("zone « sur devis » : pas de total, même à 10 repas", () => {
    expect(prixDemande(NEUF_REPAS, "devis", TARIFS_DEFAUT).total).toBeNull();
    const p = prixDemande(DIX_REPAS, "devis", TARIFS_DEFAUT);
    expect(p.prixLivraison).toBeNull();
    expect(p.total).toBeNull();
    expect(p.prixRepas).toBe(1290);
  });

  it("quartier inconnu (zone null) sous 10 repas : pas de total", () => {
    expect(prixDemande(NEUF_REPAS, null, TARIFS_DEFAUT).total).toBeNull();
  });

  it.fails("BUG présumé : quartier inconnu (zone null) + 10 repas → livraison offerte et total calculé au lieu de « sur devis » (null)", () => {
    // ma-semaine.ts l.97 : `livraisonGratuite && zone !== "devis" ? 0` laisse passer zone === null.
    // Le commentaire l.92-94 dit « offerte … dans la zone de la carte ; au-delà, sur devis ».
    const p = prixDemande(DIX_REPAS, null, TARIFS_DEFAUT);
    expect(p.prixLivraison).toBeNull();
    expect(p.total).toBeNull();
  });

  it("condition client « livraison offerte » : gratuite même en zone sur devis", () => {
    const p = prixDemande(NEUF_REPAS, "devis", TARIFS_DEFAUT, { livraisonOfferte: true });
    expect(p.prixLivraison).toBe(0);
    expect(p.total).toBe(1170);
  });

  it("remise en % sur les repas uniquement (pas sur la livraison)", () => {
    const p = prixDemande(NEUF_REPAS, "z10", TARIFS_DEFAUT, { remise: 10 });
    expect(p.remise).toBe(10);
    expect(p.prixRepas).toBe(1053); // round(1170 × 0,9 = 1053)
    expect(p.prixLivraison).toBe(50);
    expect(p.total).toBe(1103);
  });

  it("remise arrondie à l'entier", () => {
    // 1 jour midi + soir : 258 DH ; −15 % = 219,3 → 219
    const p = prixDemande(midiSoir(["2026-11-02"]), "retrait", TARIFS_DEFAUT, { remise: 15 });
    expect(p.prixRepas).toBe(219);
  });

  it("remise bornée entre 0 et 100", () => {
    const plus = prixDemande(NEUF_REPAS, "z10", TARIFS_DEFAUT, { remise: 150 });
    expect(plus.remise).toBe(100);
    expect(plus.prixRepas).toBe(0);
    expect(plus.total).toBe(50);
    const moins = prixDemande(NEUF_REPAS, "z10", TARIFS_DEFAUT, { remise: -20 });
    expect(moins.remise).toBe(0);
    expect(moins.prixRepas).toBe(1170);
  });

  it("collations : 65 DH avec un repas le jour même, 75 DH seule ; jour de collation seule livré", () => {
    const p = prixDemande(midi(["2026-11-02"]), "z20", TARIFS_DEFAUT, {}, [
      { date: "2026-11-02", collation: "c1" },
      { date: "2026-11-03", collation: "c2" },
    ]);
    expect(p.brutRepas).toBe(138);
    expect(p.brutCollations).toBe(140); // 65 + 75
    expect(p.nbCollations).toBe(2);
    expect(p.brut).toBe(278);
    expect(p.jours).toBe(2);
    expect(p.prixLivraison).toBe(40);
    expect(p.total).toBe(318);
  });

  it("les collations ne comptent pas pour les 10 repas de la livraison offerte", () => {
    const col = JOURS.map((date) => ({ date, collation: "c1" }));
    const p = prixDemande(NEUF_REPAS, "z10", TARIFS_DEFAUT, {}, col);
    expect(p.livraisonGratuite).toBe(false);
    expect(p.brutCollations).toBe(5 * 65);
    expect(p.prixLivraison).toBe(50);
  });

  it("la remise s'applique aussi aux collations", () => {
    const p = prixDemande([], "retrait", TARIFS_DEFAUT, { remise: 20 }, [{ date: "2026-11-02", collation: "c1" }]);
    expect(p.brut).toBe(75);
    expect(p.prixRepas).toBe(60);
  });

  it("10 repas + collation : livraison toujours offerte, collation à 65 DH", () => {
    const p = prixDemande(DIX_REPAS, "z20", TARIFS_DEFAUT, {}, [{ date: JOURS[0], collation: "c1" }]);
    expect(p.livraisonGratuite).toBe(true);
    expect(p.prixLivraison).toBe(0);
    expect(p.total).toBe(1290 + 65);
  });

  it("aucun repas : tout à zéro (zone carte)", () => {
    const p = prixDemande([], "z10", TARIFS_DEFAUT);
    expect(p.jours).toBe(0);
    expect(p.total).toBe(0);
  });
});

describe("encoreModifiable : commande jusqu'à la veille 22 h, heure du Maroc", () => {
  // Bornes exactes en juin 2026 : Maroc = UTC+1, donc 22 h Maroc = 21:00 UTC.
  it("mercredi 17/06/2026 : modifiable jusqu'au mardi 21:59:59 Maroc", () => {
    expect(encoreModifiable("2026-06-17", new Date("2026-06-16T20:59:59Z"))).toBe(true);
    expect(encoreModifiable("2026-06-17", new Date("2026-06-16T21:00:00Z"))).toBe(false);
  });
  it("veille à 00h30 Maroc (23h30 UTC l'avant-veille) : encore modifiable", () => {
    expect(encoreModifiable("2026-06-17", new Date("2026-06-15T23:30:00Z"))).toBe(true);
  });
  it("le jour même ou après : non", () => {
    expect(encoreModifiable("2026-06-17", new Date("2026-06-17T06:00:00Z"))).toBe(false);
    expect(encoreModifiable("2026-06-17", new Date("2026-06-18T06:00:00Z"))).toBe(false);
  });
  it("lundi : se commande le dimanche avant 22 h", () => {
    expect(encoreModifiable("2026-06-15", new Date("2026-06-14T20:59:00Z"))).toBe(true);
    expect(encoreModifiable("2026-06-15", new Date("2026-06-14T21:00:00Z"))).toBe(false);
  });
  it("hiver (Maroc UTC+0 ou +1 selon tzdata) : instants sans ambiguïté autour de 22 h", () => {
    // mardi 05/01/2027 ; veille = lundi 04/01/2027
    expect(encoreModifiable("2027-01-05", new Date("2027-01-04T20:30:00Z"))).toBe(true);
    expect(encoreModifiable("2027-01-05", new Date("2027-01-04T22:30:00Z"))).toBe(false);
    expect(encoreModifiable("2027-01-05", new Date("2027-01-03T23:30:00Z"))).toBe(true);
  });
  it("samedi et dimanche : jamais", () => {
    const loin = new Date("2026-06-01T08:00:00Z");
    expect(encoreModifiable("2026-06-20", loin)).toBe(false);
    expect(encoreModifiable("2026-06-21", loin)).toBe(false);
  });
  it("fermeture 24/12/2026 → 03/01/2027 incluse : non commandable même longtemps avant", () => {
    const loin = new Date("2026-12-01T08:00:00Z");
    expect(encoreModifiable("2026-12-23", loin)).toBe(true);
    expect(encoreModifiable("2026-12-24", loin)).toBe(false);
    expect(encoreModifiable("2026-12-31", loin)).toBe(false);
    expect(encoreModifiable("2027-01-01", loin)).toBe(false);
    expect(encoreModifiable("2027-01-04", loin)).toBe(true); // reprise
  });
  it("dernier jour avant fermeture, mercredi 23/12/2026 : commandable mardi 22/12 avant 22 h (hiver, sans ambiguïté)", () => {
    expect(encoreModifiable("2026-12-23", new Date("2026-12-22T20:30:00Z"))).toBe(true);
    expect(encoreModifiable("2026-12-23", new Date("2026-12-22T22:30:00Z"))).toBe(false);
  });
  it("lundi de reprise 04/01/2027 : commandable le dimanche 03/01 (fermé) avant 22 h", () => {
    expect(encoreModifiable("2027-01-04", new Date("2027-01-03T20:00:00Z"))).toBe(true);
    expect(encoreModifiable("2027-01-04", new Date("2027-01-03T22:30:00Z"))).toBe(false);
  });
});

describe("debutAVenir : la semaine s'arrête le vendredi à 15 h (Maroc)", () => {
  it("vendredi 19/06/2026 avant/après 15 h Maroc (14:00 UTC)", () => {
    expect(debutAVenir(new Date("2026-06-19T13:59:00Z"))).toBe("2026-06-19");
    expect(debutAVenir(new Date("2026-06-19T14:00:00Z"))).toBe("2026-06-22");
  });
  it("jeudi 23h30 UTC = vendredi 00h30 Maroc → vendredi", () => {
    expect(debutAVenir(new Date("2026-06-18T23:30:00Z"))).toBe("2026-06-19");
  });
  it("autre jour de semaine : aujourd'hui", () => {
    expect(debutAVenir(new Date("2026-06-17T18:00:00Z"))).toBe("2026-06-17");
  });
  it("hiver, changement d'année : vendredi 01/01/2027 après 15 h → lundi 04/01/2027", () => {
    expect(debutAVenir(new Date("2027-01-01T16:00:00Z"))).toBe("2027-01-04");
    expect(debutAVenir(new Date("2027-01-08T13:30:00Z"))).toBe("2027-01-08");
    expect(debutAVenir(new Date("2026-12-25T16:00:00Z"))).toBe("2026-12-28");
  });
});

describe("lundiDe", () => {
  it("dimanche rattaché au lundi précédent (03/01/2027 → 28/12/2026)", () => {
    expect(lundiDe("2027-01-03")).toBe("2026-12-28");
  });
  it("à travers l'année", () => {
    expect(lundiDe("2027-01-01")).toBe("2026-12-28");
    expect(lundiDe("2026-12-29")).toBe("2026-12-28");
    expect(lundiDe("2027-01-02")).toBe("2026-12-28");
  });
  it("un lundi reste lui-même", () => {
    expect(lundiDe("2026-12-28")).toBe("2026-12-28");
    expect(lundiDe("2027-01-04")).toBe("2027-01-04");
  });
  it("même résultat que paiements.lundiDe sur 60 jours consécutifs", () => {
    for (let i = 0; i < 60; i++) {
      const d = decalerDate("2026-12-01", i);
      expect(lundiDe(d)).toBe(lundiDePaiements(d));
    }
  });
});

describe("nouveauJeton", () => {
  it("24 caractères sans caractères ambigus (0, 1, l, o)", () => {
    const j = nouveauJeton();
    expect(j).toMatch(/^[a-km-np-z2-9]{24}$/);
    expect(nouveauJeton()).not.toBe(j);
  });
});
