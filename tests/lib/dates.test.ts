import { describe, expect, it } from "vitest";
import { dateDuJour, debutDuJour, decalerDate, estDateValide, libelleDate } from "@/lib/dates";

// Remarque fuseau : d'après les données tz embarquées (Node 22, tzdata 2026e),
// le Maroc est à UTC+1 jusqu'au 20/09/2026 (sauf Ramadan) puis à UTC+0.
// Les bornes horaires exactes sont donc testées en juin 2026 (UTC+1 dans toutes
// les versions de tzdata) ; en décembre/janvier on choisit des instants qui
// donnent le même résultat que le Maroc soit à UTC+0 ou UTC+1.

describe("environnement de test", () => {
  it("le process tourne en UTC (serveur simulé)", () => {
    expect(new Date("2026-06-15T12:00:00Z").getTimezoneOffset()).toBe(0);
    expect(new Date("2026-12-27T12:00:00Z").getHours()).toBe(12);
  });
});

describe("dateDuJour (date du jour à Marrakech)", () => {
  it("en été (UTC+1), 23h30 UTC est déjà le lendemain au Maroc", () => {
    expect(dateDuJour(new Date("2026-06-15T23:30:00Z"))).toBe("2026-06-16");
    expect(dateDuJour(new Date("2026-06-15T22:59:59Z"))).toBe("2026-06-15");
    expect(dateDuJour(new Date("2026-06-15T23:00:00Z"))).toBe("2026-06-16");
  });
  it("format AAAA-MM-JJ, changement d'année", () => {
    expect(dateDuJour(new Date("2027-01-01T12:00:00Z"))).toBe("2027-01-01");
    expect(dateDuJour(new Date("2026-12-31T12:00:00Z"))).toBe("2026-12-31");
  });
});

describe("estDateValide", () => {
  it("accepte AAAA-MM-JJ", () => {
    expect(estDateValide("2026-12-29")).toBe(true);
    expect(estDateValide("2028-02-29")).toBe(true);
  });
  it("refuse vide, null, mauvais format, mois 13", () => {
    expect(estDateValide("")).toBe(false);
    expect(estDateValide(null)).toBe(false);
    expect(estDateValide(undefined)).toBe(false);
    expect(estDateValide("29/12/2026")).toBe(false);
    expect(estDateValide("2026-1-5")).toBe(false);
    expect(estDateValide("2026-13-01")).toBe(false);
    expect(estDateValide("2026-12-32")).toBe(false);
  });
});

describe("decalerDate", () => {
  it("passe l'année : 29/12/2026 + 6 jours = 04/01/2027", () => {
    expect(decalerDate("2026-12-29", 6)).toBe("2027-01-04");
  });
  it("recule à travers l'année et les mois", () => {
    expect(decalerDate("2027-01-04", -6)).toBe("2026-12-29");
    expect(decalerDate("2027-03-01", -1)).toBe("2027-02-28");
    expect(decalerDate("2028-03-01", -1)).toBe("2028-02-29");
  });
  it("0 jour = même date", () => {
    expect(decalerDate("2026-12-27", 0)).toBe("2026-12-27");
  });
});

describe("libelleDate", () => {
  it("Aujourd'hui / Hier / date longue en français", () => {
    expect(libelleDate("2027-01-01", "2027-01-01")).toBe("Aujourd'hui");
    expect(libelleDate("2026-12-31", "2027-01-01")).toBe("Hier");
    expect(libelleDate("2026-12-29", "2027-01-01")).toBe("mardi 29 décembre");
  });
});

describe("debutDuJour (instant UTC du début de la journée à Marrakech)", () => {
  it("en été (UTC+1) : minuit Maroc = 23h UTC la veille", () => {
    expect(debutDuJour("2026-06-15")).toBe("2026-06-14T23:00:00.000Z");
  });
  it("cohérent avec dateDuJour, y compris au changement d'année", () => {
    for (const d of ["2026-12-27", "2027-01-01", "2026-06-15"]) {
      const debut = Date.parse(debutDuJour(d));
      expect(dateDuJour(new Date(debut))).toBe(d);
      expect(dateDuJour(new Date(debut - 1))).toBe(decalerDate(d, -1));
    }
  });
});
