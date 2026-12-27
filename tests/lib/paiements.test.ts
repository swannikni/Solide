import { describe, expect, it } from "vitest";
import {
  DEBUT_PRIX_PAR_JOUR,
  TARIFS_DEFAUT,
  completerTarifs,
  lundiDe,
  montantAuto,
  periodeDuMois,
  prixParJour,
  prixSemaine,
  semainesDe,
  type RepasDuJour,
  type SemaineRepas,
} from "@/lib/paiements";

describe("tarifs", () => {
  it("par défaut : 690 DH (1 repas/jour) et 1 290 DH (midi + soir) la semaine", () => {
    expect(TARIFS_DEFAUT).toEqual({ un_repas: 690, deux_repas: 1290 });
  });
  it("completerTarifs : valeurs manquantes, négatives ou non numériques → défaut ; 0 accepté", () => {
    expect(completerTarifs(null)).toEqual(TARIFS_DEFAUT);
    expect(completerTarifs(undefined)).toEqual(TARIFS_DEFAUT);
    expect(completerTarifs({ un_repas: 750 })).toEqual({ un_repas: 750, deux_repas: 1290 });
    expect(completerTarifs({ un_repas: -1, deux_repas: 1400 })).toEqual({ un_repas: 690, deux_repas: 1400 });
    expect(completerTarifs({ un_repas: 0 })).toEqual({ un_repas: 0, deux_repas: 1290 });
    expect(completerTarifs({ deux_repas: "1500" as unknown as number })).toEqual(TARIFS_DEFAUT);
  });
});

describe("prixParJour = round((jours1 × 690 + jours2 × 1290) / 5)", () => {
  it("5 jours retombent sur la formule", () => {
    expect(prixParJour(5, 0, TARIFS_DEFAUT)).toBe(690);
    expect(prixParJour(0, 5, TARIFS_DEFAUT)).toBe(1290);
  });
  it("jours isolés et mélanges", () => {
    expect(prixParJour(1, 0, TARIFS_DEFAUT)).toBe(138);
    expect(prixParJour(0, 1, TARIFS_DEFAUT)).toBe(258);
    expect(prixParJour(3, 2, TARIFS_DEFAUT)).toBe(930); // (2070 + 2580) / 5
    expect(prixParJour(2, 1, TARIFS_DEFAUT)).toBe(534); // (1380 + 1290) / 5
    expect(prixParJour(0, 0, TARIFS_DEFAUT)).toBe(0);
  });
  it("arrondi sur le total (pas jour par jour)", () => {
    const t = { un_repas: 691, deux_repas: 1290 };
    expect(prixParJour(1, 0, t)).toBe(138); // 138,2
    expect(prixParJour(3, 0, t)).toBe(415); // 414,6 (et non 3 × 138 = 414)
  });
});

describe("periodeDuMois : semaines rattachées au mois de leur lundi", () => {
  it("décembre 2026 : lundis 7, 14, 21, 28 ; fin vendredi 01/01/2027", () => {
    expect(periodeDuMois("2026-12")).toEqual({
      lundis: ["2026-12-07", "2026-12-14", "2026-12-21", "2026-12-28"],
      debut: "2026-12-07",
      fin: "2027-01-01",
    });
  });
  it("novembre 2026 (1er = dimanche) : 5 lundis du 2 au 30, fin 04/12", () => {
    expect(periodeDuMois("2026-11")).toEqual({
      lundis: ["2026-11-02", "2026-11-09", "2026-11-16", "2026-11-23", "2026-11-30"],
      debut: "2026-11-02",
      fin: "2026-12-04",
    });
  });
  it("février 2027 (1er = lundi) : lundis 1, 8, 15, 22 ; fin 26/02", () => {
    const p = periodeDuMois("2027-02");
    expect(p.lundis).toEqual(["2027-02-01", "2027-02-08", "2027-02-15", "2027-02-22"]);
    expect(p.fin).toBe("2027-02-26");
  });
  it("janvier 2027 : premier lundi le 04 (la semaine du 28/12 reste en décembre)", () => {
    const p = periodeDuMois("2027-01");
    expect(p.debut).toBe("2027-01-04");
    expect(p.lundis).toEqual(["2027-01-04", "2027-01-11", "2027-01-18", "2027-01-25"]);
    expect(p.fin).toBe("2027-01-29");
  });

  // BUG présumé (confirmé en lisant paiements.ts l.40-41) : avec un mois invalide
  // ("2026-13", "", "2026-1"…), jour(`${mois}-01`) est une Invalid Date,
  // getUTCDay() renvoie NaN, `NaN !== 1` est toujours vrai → boucle `while`
  // infinie. Pas appelé ici pour ne pas bloquer la suite. Seul appelant :
  // admin/paiements/bilan/page.tsx, qui valide le mois avec
  // /^\d{4}-(0[1-9]|1[0-2])$/ avant l'appel → bug latent, non atteignable
  // aujourd'hui. Comportement voulu : lever une erreur pour un mois invalide.
  it("mois invalide : erreur au lieu d'une boucle infinie", () => {
    for (const m of ["2026-13", "2026-00", "", "2026-1", "abc", "2026-12-01"]) {
      expect(() => periodeDuMois(m)).toThrow(/Mois invalide/);
    }
  });
});

describe("lundiDe", () => {
  it("dimanche → lundi précédent, à travers l'année", () => {
    expect(lundiDe("2027-01-03")).toBe("2026-12-28");
    expect(lundiDe("2027-01-01")).toBe("2026-12-28");
    expect(lundiDe("2026-12-28")).toBe("2026-12-28");
    expect(lundiDe("2027-01-04")).toBe("2027-01-04");
  });
});

describe("semainesDe", () => {
  it("regroupe par semaine (lundi), ignore le week-end et les jours vides, trie", () => {
    const m = new Map<string, RepasDuJour>([
      ["2026-11-09", { services: 1, boites: 1 }], // semaine suivante, insérée en premier
      ["2026-11-02", { services: 2, boites: 3 }], // midi + soir, 1 boîte en plus
      ["2026-11-03", { services: 1, boites: 1 }],
      ["2026-11-04", { services: 0, boites: 0, collations: 1 }], // collation seule : jour livré
      ["2026-11-05", { services: 0, boites: 0 }], // rien : ignoré
      ["2026-11-07", { services: 2, boites: 2 }], // samedi : ignoré
      ["2026-11-08", { services: 1, boites: 1 }], // dimanche : ignoré
    ]);
    const s = semainesDe(m);
    expect(s.map((x) => x.lundi)).toEqual(["2026-11-02", "2026-11-09"]);
    expect(s[0]).toMatchObject({ jours: 3, formule: 2, jours1: 1, jours2: 1, supplement: 1, collations: 75, nbCollations: 1 });
    expect(s[1]).toMatchObject({ jours: 1, formule: 1, jours1: 1, jours2: 0, supplement: 0 });
    expect(s[1].collations).toBeUndefined();
  });
  it("collation avec repas le même jour : 65 DH", () => {
    const s = semainesDe(new Map([["2026-12-14", { services: 1, boites: 1, collations: 2 }]]));
    expect(s[0].collations).toBe(130);
    expect(s[0].nbCollations).toBe(2);
  });
  it("une semaine à cheval sur deux années compte au lundi (28/12/2026)", () => {
    const s = semainesDe(
      new Map([
        ["2026-12-31", { services: 1, boites: 1 }],
        ["2027-01-01", { services: 1, boites: 1 }],
      ])
    );
    expect(s).toHaveLength(1);
    expect(s[0].lundi).toBe("2026-12-28");
    expect(s[0].jours).toBe(2);
  });
});

const semaine = (x: Partial<SemaineRepas>): SemaineRepas => ({ lundi: "2026-11-02", jours: 5, formule: 1, supplement: 0, ...x });

describe("prixSemaine : prix par jour depuis le 02/11/2026 (sans offre perso)", () => {
  it("date de bascule", () => {
    expect(DEBUT_PRIX_PAR_JOUR).toBe("2026-11-02");
  });
  it("5 jours à 1 repas = 690 ; 5 jours midi + soir = 1 290", () => {
    expect(prixSemaine(semaine({ jours1: 5, jours2: 0 }), TARIFS_DEFAUT, null)).toBe(690);
    expect(prixSemaine(semaine({ formule: 2, jours1: 0, jours2: 5 }), TARIFS_DEFAUT, null)).toBe(1290);
  });
  it("3 jours 1 repas + 2 jours midi + soir = 930", () => {
    expect(prixSemaine(semaine({ formule: 2, jours1: 3, jours2: 2 }), TARIFS_DEFAUT, null)).toBe(930);
  });
  it("remise sur repas + suppléments + collations, pas sur la livraison", () => {
    // repas (690 + 1290)/5 = 396 ; supplément 1 × 1290/10 = 129 (formule midi + soir) ; collations 75
    // (396 + 129 + 75) × 0,9 = 540 ; + livraison 30 = 570
    const s = semaine({ jours: 3, formule: 2, jours1: 1, jours2: 1, supplement: 1, collations: 75, remise: 10, livraison: 30 });
    expect(prixSemaine(s, TARIFS_DEFAUT, null)).toBe(570);
  });
  it("remise bornée 0-100", () => {
    expect(prixSemaine(semaine({ jours1: 5, jours2: 0, remise: 150, livraison: 50 }), TARIFS_DEFAUT, null)).toBe(50);
    expect(prixSemaine(semaine({ jours1: 5, jours2: 0, remise: -10 }), TARIFS_DEFAUT, null)).toBe(690);
  });
  it("boîte en plus au prix d'un repas de la formule : 138 DH (1 repas), 129 DH (midi + soir) — confirmé par le gérant", () => {
    const f1 = prixSemaine(semaine({ jours1: 5, jours2: 0, supplement: 1 }), TARIFS_DEFAUT, null);
    const f2 = prixSemaine(semaine({ formule: 2, jours1: 0, jours2: 5, supplement: 1 }), TARIFS_DEFAUT, null);
    expect(f1).toBe(690 + 138);
    expect(f2).toBe(1290 + 129);
  });
  it("sans jours1/jours2 (anciennes données) : ancien calcul à la semaine", () => {
    expect(prixSemaine(semaine({ formule: 2 }), TARIFS_DEFAUT, null)).toBe(1290);
  });
});

describe("prixSemaine : ancien calcul (avant le 02/11/2026 ou offre perso)", () => {
  const avant = (x: Partial<SemaineRepas>) => semaine({ lundi: "2026-10-26", ...x });
  it("forfait de la formule quel que soit le nombre de jours", () => {
    expect(prixSemaine(avant({ jours: 2, formule: 1, jours1: 2, jours2: 0 }), TARIFS_DEFAUT, null)).toBe(690);
    expect(prixSemaine(avant({ jours: 2, formule: 2, jours1: 1, jours2: 1 }), TARIFS_DEFAUT, null)).toBe(1290);
  });
  it("supplément au prix d'un repas de la formule : 690/5 = 138, 1290/10 = 129", () => {
    expect(prixSemaine(avant({ formule: 1, supplement: 2 }), TARIFS_DEFAUT, null)).toBe(690 + 276);
    expect(prixSemaine(avant({ formule: 2, supplement: 1 }), TARIFS_DEFAUT, null)).toBe(1290 + 129);
  });
  it("offre perso : remplace le tarif, même après le 02/11/2026", () => {
    expect(prixSemaine(semaine({ jours1: 5, jours2: 0, supplement: 1 }), TARIFS_DEFAUT, 600)).toBe(600 + 120);
  });
  it("offre perso : la remise porte sur le total (offre + supplément + collations), pas sur la livraison — confirmé par le gérant", () => {
    // (600 + 120 + 80) × 0,9 = 720 ; + livraison 20 = 740
    const p = prixSemaine(semaine({ jours1: 5, jours2: 0, supplement: 1, collations: 80, remise: 10, livraison: 20 }), TARIFS_DEFAUT, 600);
    expect(p).toBe(740);
  });
  it("anciennes semaines au forfait (avant le 02/11/2026, sans offre) : inchangé, remise sur les collations seulement", () => {
    const p = prixSemaine(avant({ formule: 1, remise: 10, collations: 100, livraison: 20 }), TARIFS_DEFAUT, null);
    expect(p).toBe(690 + 90 + 20);
  });
});

describe("montantAuto", () => {
  it("somme des semaines", () => {
    const semaines = [
      semaine({ jours1: 5, jours2: 0 }),
      semaine({ lundi: "2026-11-09", formule: 2, jours1: 0, jours2: 5, livraison: 50 }),
    ];
    expect(montantAuto(semaines, TARIFS_DEFAUT, null)).toBe(690 + 1290 + 50);
    expect(montantAuto([], TARIFS_DEFAUT, null)).toBe(0);
  });
});
