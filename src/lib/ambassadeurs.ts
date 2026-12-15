import type { SupabaseClient } from "@supabase/supabase-js";

// Ambassadeurs (coachs, influenceurs) : lien /avec/<code>.
export interface Ambassadeur {
  code: string;
  nom: string;
  type: "coach" | "influenceur" | "autre";
  actif: boolean;
  created_at: string;
}

export const TYPES_AMBASSADEUR: { cle: Ambassadeur["type"]; libelle: string }[] = [
  { cle: "coach", libelle: "Coach" },
  { cle: "influenceur", libelle: "Influenceur" },
  { cle: "autre", libelle: "Autre" },
];

// « Karim Benali » → « karim-benali »
export function codeDepuisNom(nom: string) {
  return nom
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 30);
}

export const codeValide = (code: unknown): code is string => typeof code === "string" && /^[a-z0-9-]{2,30}$/.test(code);

// Ambassadeur actif pour ce code, sinon null (code inconnu ou désactivé).
export async function ambassadeurActif(admin: SupabaseClient, code: unknown) {
  if (!codeValide(code)) return null;
  const { data } = await admin
    .from("application_ambassadeurs")
    .select("code, nom")
    .eq("code", code)
    .eq("actif", true)
    .maybeSingle<{ code: string; nom: string }>();
  return data ?? null;
}
