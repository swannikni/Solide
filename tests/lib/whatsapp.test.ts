import { describe, expect, it } from "vitest";
import { whatsapp } from "@/lib/telephone";

describe("whatsapp", () => {
  it("ouvre l'application directement avec le numéro et le texte (emojis intacts)", () => {
    const lien = whatsapp(`https://wa.me/33765711263?text=${encodeURIComponent("Bonjour 👋 📊")}`);
    expect(lien).toBe("whatsapp://send?phone=33765711263&text=Bonjour%20%F0%9F%91%8B%20%F0%9F%93%8A");
    expect(decodeURIComponent(lien.split("text=")[1])).toBe("Bonjour 👋 📊");
  });
  it("gère le partage sans numéro et le numéro sans texte", () => {
    expect(whatsapp("https://wa.me/?text=abc")).toBe("whatsapp://send?text=abc");
    expect(whatsapp("https://wa.me/212600000000")).toBe("whatsapp://send?phone=212600000000");
  });
  it("laisse les autres liens tels quels", () => {
    expect(whatsapp("https://example.com")).toBe("https://example.com");
  });
});
