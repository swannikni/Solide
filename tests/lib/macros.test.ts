import { describe, expect, it } from "vitest";
import { ORDRE_REPAS, REPAS_TYPE_LABELS, repasSelonHeure, totauxDuJour } from "@/lib/macros";
import type { RepasJournal } from "@/lib/types";

const repas = (x: Partial<RepasJournal>): RepasJournal =>
  ({ calories: 0, proteines: 0, glucides: 0, lipides: 0, quantite: 1, ...x }) as RepasJournal;

describe("totauxDuJour", () => {
  it("journée vide : zéros", () => {
    expect(totauxDuJour([])).toEqual({ calories: 0, proteines: 0, glucides: 0, lipides: 0 });
  });
  it("somme pondérée par la quantité (portions ou grammes/100)", () => {
    const t = totauxDuJour([
      repas({ calories: 500, proteines: 40, glucides: 50, lipides: 15, quantite: 1 }), // plat Chef2Box
      repas({ calories: 155, proteines: 13, glucides: 1, lipides: 11, quantite: 1.1 }), // 110 g d'œuf (valeurs/100 g)
      repas({ calories: 90, proteines: 1, glucides: 23, lipides: 0, quantite: 2 }),
    ]);
    expect(t.calories).toBeCloseTo(500 + 170.5 + 180, 6);
    expect(t.proteines).toBeCloseTo(40 + 14.3 + 2, 6);
    expect(t.glucides).toBeCloseTo(50 + 1.1 + 46, 6);
    expect(t.lipides).toBeCloseTo(15 + 12.1 + 0, 6);
  });
  it("quantité 0 : ne compte pas", () => {
    expect(totauxDuJour([repas({ calories: 300, quantite: 0 })]).calories).toBe(0);
  });
});

describe("libellés et ordre des repas", () => {
  it("ordre de la journée", () => {
    expect(ORDRE_REPAS).toEqual(["petit_dejeuner", "dejeuner", "collation", "diner"]);
    for (const t of ORDRE_REPAS) expect(REPAS_TYPE_LABELS[t]).toBeTruthy();
  });
});

describe("repasSelonHeure : seuils 10h30 / 15h / 18h30", () => {
  // Dates construites en heure locale du process : on teste les seuils seuls.
  const a = (h: number, m: number) => new Date(2026, 5, 15, h, m);
  it("bornes", () => {
    expect(repasSelonHeure(a(7, 0))).toBe("petit_dejeuner");
    expect(repasSelonHeure(a(10, 29))).toBe("petit_dejeuner");
    expect(repasSelonHeure(a(10, 30))).toBe("dejeuner");
    expect(repasSelonHeure(a(14, 59))).toBe("dejeuner");
    expect(repasSelonHeure(a(15, 0))).toBe("collation");
    expect(repasSelonHeure(a(18, 29))).toBe("collation");
    expect(repasSelonHeure(a(18, 30))).toBe("diner");
    expect(repasSelonHeure(a(23, 59))).toBe("diner");
  });

  it("utilise l'heure locale de l'appareil (getHours), pas le fuseau du Maroc", () => {
    // macros.ts : date.getHours(). La fonction n'est appelée que dans
    // DashboardClient (« use client », dans un useEffect / onClick), donc avec
    // l'heure du téléphone du client, normalement au Maroc. Ici le process est
    // en UTC : 10:00 UTC (11 h à Marrakech en juin 2026) donne petit-déjeuner.
    // Si la fonction devait servir côté serveur, il faudrait passer par FUSEAU.
    expect(repasSelonHeure(new Date("2026-06-15T10:00:00Z"))).toBe("petit_dejeuner");
  });
});
