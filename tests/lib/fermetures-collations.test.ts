import { describe, expect, it } from "vitest";
import { annonceFermeture, fermetureDu, fermetureProche, semaineFermee } from "@/lib/fermetures";
import { COLLATIONS_DEFAUT, lireCatalogue, prixCollation, prixCollations } from "@/lib/collations";

describe("fermetureDu (fermeture annuelle 24/12/2026 → 03/01/2027, incluses)", () => {
  it("bornes incluses", () => {
    expect(fermetureDu("2026-12-23")).toBeNull();
    expect(fermetureDu("2026-12-24")).not.toBeNull();
    expect(fermetureDu("2026-12-31")).not.toBeNull();
    expect(fermetureDu("2027-01-01")).not.toBeNull();
    expect(fermetureDu("2027-01-03")).not.toBeNull();
    expect(fermetureDu("2027-01-04")).toBeNull();
  });
});

describe("semaineFermee", () => {
  it("semaine du 28/12/2026 entièrement fermée", () => {
    expect(semaineFermee("2026-12-28")?.debut).toBe("2026-12-24");
  });
  it("semaine du 21/12/2026 : ouverte lun-mer → pas entièrement fermée", () => {
    expect(semaineFermee("2026-12-21")).toBeNull();
  });
  it("semaine de reprise du 04/01/2027 ouverte", () => {
    expect(semaineFermee("2027-01-04")).toBeNull();
  });
});

describe("fermetureProche", () => {
  it("annoncée 14 jours avant : dernier jour ouvert mercredi 23/12, reprise lundi 04/01/2027", () => {
    const f = fermetureProche("2026-12-14");
    expect(f).not.toBeNull();
    expect(f!.dernierJour).toBe("2026-12-23");
    expect(f!.reprise).toBe("2027-01-04");
    expect(f!.enCours).toBe(false);
  });
  it("fenêtre de 14 jours : 10/12 oui (24 = 10 + 14), 09/12 non", () => {
    expect(fermetureProche("2026-12-10")).not.toBeNull();
    expect(fermetureProche("2026-12-09")).toBeNull();
  });
  it("en cours pendant la fermeture, plus rien après", () => {
    expect(fermetureProche("2026-12-28")!.enCours).toBe(true);
    expect(fermetureProche("2027-01-04")).toBeNull();
  });
  it("annonce WhatsApp en tutoiement avec les bonnes dates", () => {
    const txt = annonceFermeture("2026-12-14")!;
    expect(txt).toContain("jeudi 24 décembre");
    expect(txt).toContain("dimanche 3 janvier");
    expect(txt).toContain("mercredi 23 décembre");
    expect(txt).toContain("lundi 4 janvier");
    expect(annonceFermeture("2026-11-02")).toBeNull();
  });
});

describe("collations : 65 DH avec un repas le même jour, 75 DH seule", () => {
  it("prixCollation", () => {
    expect(prixCollation(0)).toBe(75);
    expect(prixCollation(1)).toBe(65);
    expect(prixCollation(2)).toBe(65);
  });
  it("prixCollations sur une semaine", () => {
    const repas = new Map([["2026-12-14", 2], ["2026-12-15", 1]]);
    const col = new Map([["2026-12-14", 2], ["2026-12-15", 1], ["2026-12-16", 1]]);
    // 2×65 + 65 + 75 (mercredi sans repas)
    expect(prixCollations(repas, col)).toBe(270);
    expect(prixCollations(repas, new Map())).toBe(0);
  });
  it("lireCatalogue : défaut si invalide ou vide, nettoie les noms", () => {
    expect(lireCatalogue(null)).toBe(COLLATIONS_DEFAUT);
    expect(lireCatalogue([])).toBe(COLLATIONS_DEFAUT);
    expect(lireCatalogue([{ id: "c1", nom: "   " }, { id: 3, nom: "x" }])).toBe(COLLATIONS_DEFAUT);
    expect(lireCatalogue([{ id: "c9", nom: "  Bowl  " }, null])).toEqual([{ id: "c9", nom: "Bowl" }]);
    expect(lireCatalogue([{ id: "c1", nom: "a".repeat(100) }])[0].nom).toHaveLength(80);
  });
});
