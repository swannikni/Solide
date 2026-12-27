import { describe, expect, it } from "vitest";
import { estLiquide, grammesParDefaut, portionDepuisTexte, portionsPour, portionsUsuelles } from "@/lib/portions";

const libelles = (nom: string) => portionsUsuelles(nom).map((p) => `${p.libelle}=${p.grammes}`);

describe("portionsUsuelles : motif ancré au début du nom", () => {
  it("œuf (ligature œ et accents normalisés)", () => {
    expect(libelles("Œuf, cuit dur")).toEqual(["1 œuf=55", "2 œufs=110"]);
    expect(libelles("Oeufs brouillés")).toEqual(["1 œuf=55", "2 œufs=110"]);
  });
  it("un plat contenant le mot ne reçoit pas la portion de l'ingrédient", () => {
    expect(portionsUsuelles("Brick à l'oeuf")).toEqual([]);
    expect(portionsUsuelles("Tajine de poulet")).toEqual([]);
  });
  it("le plus précis d'abord : huile d'olive ≠ olive", () => {
    expect(libelles("Huile d'olive vierge extra")).toEqual(["1 c. à café=4", "1 c. à soupe=10"]);
    expect(libelles("Olives noires")).toEqual(["5 olives=20"]);
  });
  it("boissons café du commerce : mot n'importe où", () => {
    const p = portionsUsuelles("Ice caramel latte");
    expect(p[0]).toEqual({ libelle: "1 gobelet", grammes: 250, ml: true });
  });
  it("café : soluble / moulu / boisson", () => {
    expect(libelles("Café soluble, poudre")).toEqual(["1 c. à café=2"]);
    expect(libelles("Café moulu")).toEqual(["1 dose=7"]);
    expect(portionsUsuelles("Café expresso")[0]).toMatchObject({ libelle: "1 expresso", grammes: 40, ml: true });
  });
  it("féculents : cuits vs crus", () => {
    expect(libelles("Riz basmati, cuit")).toEqual(["1 portion=150", "1 assiette=250"]);
    expect(libelles("Riz basmati")).toEqual(["1 portion crue=60", "1 grosse portion crue=90"]);
  });
  it("lait liquide, mais pas le lait en poudre", () => {
    expect(portionsUsuelles("Lait demi-écrémé")[0]).toEqual({ libelle: "1 verre", grammes: 200, ml: true });
    expect(portionsUsuelles("Lait en poudre")).toEqual([]);
  });
  it("viandes et poissons", () => {
    expect(libelles("Blanc de poulet")).toEqual(["1 filet=120"]);
    expect(libelles("Pavé de saumon")).toEqual(["1 pavé=120"]);
  });
});

describe("grammesParDefaut", () => {
  it("première portion connue, sinon 100 g", () => {
    expect(grammesParDefaut("Banane")).toEqual({ grammes: 120, libelle: "1 banane" });
    expect(grammesParDefaut("Aliment inconnu xyz")).toEqual({ grammes: 100, libelle: null });
  });
});

describe("estLiquide", () => {
  it("par nom ou par groupe CIQUAL", () => {
    expect(estLiquide("Eau minérale")).toBe(true);
    expect(estLiquide("Jus d'orange")).toBe(true);
    expect(estLiquide("Pomme")).toBe(false);
    expect(estLiquide("Produit X", "eaux")).toBe(true);
    expect(estLiquide("Produit X", "fromages")).toBe(false);
  });
});

describe("portionsPour", () => {
  it("le nom l'emporte sur le groupe", () => {
    expect(portionsPour("Banane", { groupe: "fruits" }).map((p) => p.grammes)).toEqual([120]);
  });
  it("groupe si aucune règle sur le nom", () => {
    expect(portionsPour("Produit X", { groupe: "Fromages et assimilés" })).toEqual([{ libelle: "1 portion", grammes: 30 }]);
    expect(portionsPour("Produit X", { groupe: "Plats composés" })).toEqual([{ libelle: "1 assiette", grammes: 300 }]);
    expect(portionsPour("Produit X")).toEqual([]);
  });
  it("portion du fabricant en premier, sans doublon de poids", () => {
    const produit = { libelle: "1 pot", grammes: 125 };
    expect(portionsPour("Yaourt nature", { portionProduit: produit })).toEqual([produit]);
    expect(portionsPour("Pain de mie", { portionProduit: { libelle: "1 sachet", grammes: 30 } }).map((p) => p.grammes)).toEqual([30, 25, 50]);
  });
});

describe("portionDepuisTexte (Open Food Facts)", () => {
  it("« 1 pot (125 g) » → 1 pot, 125 g", () => {
    expect(portionDepuisTexte("1 pot (125 g)")).toEqual({ libelle: "1 pot", grammes: 125, ml: undefined });
  });
  it("volumes : ml, cl, l", () => {
    expect(portionDepuisTexte("250 ml")).toEqual({ libelle: "1 portion", grammes: 250, ml: true });
    expect(portionDepuisTexte("33 cl")).toEqual({ libelle: "1 portion", grammes: 330, ml: true });
    expect(portionDepuisTexte("0,5 l")).toEqual({ libelle: "1 portion", grammes: 500, ml: true });
  });
  it("kg et « gr »", () => {
    expect(portionDepuisTexte("0,2 kg")?.grammes).toBe(200);
    expect(portionDepuisTexte("100 gr")).toMatchObject({ grammes: 100 });
  });
  it("lot « 4 x 125 g » → 1 unité de 125 g", () => {
    expect(portionDepuisTexte("4 x 125 g")).toEqual({ libelle: "1 unité", grammes: 125, ml: undefined });
    expect(portionDepuisTexte("6 × 33 cl")).toEqual({ libelle: "1 unité", grammes: 330, ml: true });
  });
  it("sans poids ni volume : pas de portion", () => {
    expect(portionDepuisTexte("1 donut")).toBeNull();
    expect(portionDepuisTexte("1 portion", 1)).toBeNull();
    expect(portionDepuisTexte(null)).toBeNull();
    expect(portionDepuisTexte(undefined)).toBeNull();
    expect(portionDepuisTexte("")).toBeNull();
  });
  it("hors bornes (< 2 ou > 1000) : null", () => {
    expect(portionDepuisTexte("1 g")).toBeNull();
    expect(portionDepuisTexte("1,5 l")).toBeNull();
  });
  it("serving_quantity utilisé seulement s'il concorde à 10 % près", () => {
    expect(portionDepuisTexte("30 g", 32)?.grammes).toBe(32);
    expect(portionDepuisTexte("30 g", 33)?.grammes).toBe(33);
    expect(portionDepuisTexte("30 g", 34)?.grammes).toBe(30);
    expect(portionDepuisTexte("30 g", 1)?.grammes).toBe(30);
    expect(portionDepuisTexte("30 g", 0)?.grammes).toBe(30);
  });
  it("arrondi au gramme", () => {
    expect(portionDepuisTexte("1 barre (22,6 g)")).toEqual({ libelle: "1 barre", grammes: 23, ml: undefined });
  });
});
