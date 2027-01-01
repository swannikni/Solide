// Numéro WhatsApp complet ? Longueur vérifiée selon l'indicatif (comme le
// questionnaire du site) : +212 et +33 → 9 chiffres après l'indicatif, etc.
const LONGUEURS: [string, number[]][] = [
  ["212", [9]],
  ["971", [8, 9]],
  ["33", [9]],
  ["32", [8, 9]],
  ["41", [9]],
  ["34", [9]],
  ["44", [10]],
  ["1", [10]],
];

export function numeroValide(telephone: string | null | undefined): boolean {
  const brut = (telephone ?? "").trim();
  if (!brut) return false;
  let c = brut.replace(/\D/g, "").replace(/^00/, "");
  // Ancien format marocain sans indicatif (06…).
  if (!brut.startsWith("+") && !brut.startsWith("00") && /^0[5-7]\d{8}$/.test(c)) return true;
  if (!brut.startsWith("+") && !brut.startsWith("00") && c.startsWith("0")) return false;
  const connu = LONGUEURS.find(([ind]) => c.startsWith(ind));
  if (!connu) return c.length >= 10 && c.length <= 15;
  c = c.slice(connu[0].length).replace(/^0/, "");
  return connu[1].includes(c.length);
}

// Numéro pour un lien wa.me : chiffres internationaux (06… → 2126…), ou null.
export function numeroWhatsApp(telephone: string | null | undefined): string | null {
  if (!numeroValide(telephone)) return null;
  const n = (telephone ?? "").replace(/\D/g, "").replace(/^00/, "").replace(/^0(?=[5-7])/, "212");
  return n.length >= 9 && n.length <= 15 ? n : null;
}

// Lien WhatsApp qui ouvre directement l'application (téléphone ou ordinateur),
// sans la page intermédiaire de wa.me, qui abîme aussi les emojis (�).
// Accepte une adresse « https://wa.me/NUMERO?text=… » et la convertit.
export function whatsapp(lienWaMe: string): string {
  const m = lienWaMe.match(/^https:\/\/wa\.me\/(\d*)\/?(?:\?text=([\s\S]*))?$/);
  if (!m) return lienWaMe;
  const params = [m[1] && `phone=${m[1]}`, m[2] !== undefined && `text=${m[2]}`].filter(Boolean).join("&");
  return `whatsapp://send${params ? `?${params}` : ""}`;
}
