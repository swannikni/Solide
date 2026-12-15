import type { SupabaseClient } from "@supabase/supabase-js";
import { nouveauJeton } from "@/lib/ma-semaine";

// Quelqu'un s'inscrit avec un numéro déjà connu : on lui ouvre son espace
// existant seulement si le nom correspond aussi à la fiche (même prénom, et
// même initiale du nom quand la fiche en a un). Taper le numéro d'un autre
// ne suffit donc pas pour voir son espace.
const mots = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\(.*?\)/g, " ")
    .split(/[^a-z]+/)
    .filter(Boolean);

export function memePersonne(nomFiche: string, prenom: string, nom: string) {
  const f = mots(nomFiche);
  const p = mots(prenom);
  const n = mots(nom);
  if (!f.length || !p.length) return false;
  if (f[0] !== p[0]) return false;
  const nomFicheFamille = f.slice(1);
  if (!nomFicheFamille.length) return true;
  if (!n.length) return false;
  return nomFicheFamille.some((m) => n.some((x) => x[0] === m[0]));
}

// Lien de l'espace d'une fiche (créé s'il n'existe pas encore), ou null.
export async function lienDeLaFiche(admin: SupabaseClient, ficheId: string, origine: string) {
  const { data } = await admin.from("application_personnes").select("jeton").eq("id", ficheId).maybeSingle<{ jeton: string | null }>();
  let jeton = data?.jeton ?? null;
  if (!jeton) {
    jeton = nouveauJeton();
    const { error } = await admin.from("application_personnes").update({ jeton }).eq("id", ficheId);
    if (error) return null;
  }
  return `${origine}/ma-semaine/${jeton}`;
}
