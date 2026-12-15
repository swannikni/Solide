import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { entetesCors } from "@/lib/cors-site";
import { nouveauJeton, zoneDuQuartier } from "@/lib/ma-semaine";
import { numeroValide } from "@/lib/telephone";
import { ambassadeurActif } from "@/lib/ambassadeurs";
import { lienDeLaFiche, memePersonne } from "@/lib/fiche-connue";

// Gamme « Bien manger » du site chef2box.com : sans questionnaire, la
// personne crée son espace (prénom, nom, WhatsApp, quartier) et arrive
// directement sur son lien pour commander. Portion moyenne (P2) par défaut.
// Sa 1re commande passe par « Semaines à valider », comme tout nouveau client.
// Un numéro déjà connu ne renvoie jamais l'espace existant (n'importe qui
// pourrait taper le numéro d'un autre) : l'admin est prévenu et renvoie le lien.

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return new NextResponse(null, { status: 204, headers: entetesCors(request.headers.get("origin")) });
}

const texte = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().replace(/\s+/g, " ").slice(0, max) : null);
const majuscule = (t: string) => t.replace(/(^|[\s-])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase());

async function prevenirAdmin(admin: SupabaseClient, nom: string, texte: string, fiche: string | null) {
  try {
    const { data: secret } = await admin.rpc("application_secret", { p_nom: "rappel_cron_secret" });
    if (!secret) return;
    await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/rappels`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-cron-secret": String(secret) },
      body: JSON.stringify({ type: "prospect", nom, texte, fiche }),
    });
  } catch {}
}

export async function POST(request: Request) {
  const cors = entetesCors(request.headers.get("origin"));
  const repondre = (corps: object, statut = 200) => NextResponse.json(corps, { status: statut, headers: cors });
  const brut = await request.text();
  if (brut.length > 4_000) return repondre({ erreur: "Trop volumineux." }, 413);
  let d: Record<string, unknown>;
  try {
    d = JSON.parse(brut);
  } catch {
    return repondre({ erreur: "Format invalide." }, 400);
  }
  // Champ piège invisible : rempli seulement par les robots.
  if (typeof d.site === "string" && d.site.trim()) return repondre({ ok: true }, 201);

  const prenom = texte(d.prenom, 40);
  const nomFamille = texte(d.nom, 40);
  if (!prenom || !nomFamille) return repondre({ erreur: "Indiquez votre prénom et votre nom." }, 400);
  const telephone = texte(d.telephone, 30);
  if (!telephone || !telephone.startsWith("+") || !numeroValide(telephone))
    return repondre({ erreur: "Numéro WhatsApp incomplet : choisissez l'indicatif et tapez le numéro complet." }, 400);
  const quartier = texte(d.quartier, 60);
  const zone = quartier ? zoneDuQuartier(quartier) : null;
  if (!quartier || !zone) return repondre({ erreur: "Choisissez votre quartier de livraison." }, 400);

  const admin = createAdminClient();
  if (!admin) return repondre({ erreur: "Service indisponible, réessayez plus tard." }, 503);

  // Anti-abus simple : 30 espaces créés par heure au plus.
  const { count } = await admin
    .from("application_personnes")
    .select("id", { count: "exact", head: true })
    .gte("created_at", new Date(Date.now() - 3_600_000).toISOString());
  if ((count ?? 0) >= 30) return repondre({ erreur: "Trop de demandes, réessayez dans un moment." }, 429);

  // Venu par le lien d'un ambassadeur (/avec/<code>) ?
  const amb = await ambassadeurActif(admin, d.ambassadeur);
  const via = amb ? ` · via ${amb.nom}` : "";

  const nom = majuscule(`${prenom} ${nomFamille}`);
  const chiffres = telephone.replace(/\D/g, "");
  const numero = `+${chiffres}`;

  // Numéro déjà connu : on ne montre pas l'espace existant, l'admin renvoie le lien.
  const { data: candidats } = await admin
    .from("application_personnes")
    .select("id, nom, telephone, jeton")
    .ilike("telephone", `%${chiffres.slice(-4)}`)
    .limit(30)
    .returns<{ id: string; nom: string; telephone: string | null; jeton: string | null }[]>();
  const existant = (candidats ?? []).find((c) => (c.telephone ?? "").replace(/\D/g, "").endsWith(chiffres.slice(-9)));
  if (existant) {
    // Même numéro et même nom : il retrouve son espace et commande.
    if (memePersonne(existant.nom, prenom, nomFamille)) {
      const lien = await lienDeLaFiche(admin, existant.id, new URL(request.url).origin);
      if (lien) {
        await prevenirAdmin(admin, existant.nom, `a retrouvé son espace depuis ${amb ? `le lien de ${amb.nom}` : "le site"} (« Bien manger », ${quartier}).`, existant.id);
        return repondre({ ok: true, lien });
      }
    }
    await prevenirAdmin(admin, existant.nom, `a demandé son lien depuis le site (« Bien manger », ${quartier}${via}). Il a déjà un espace : renvoie-lui son lien.`, existant.id);
    return repondre({ ok: true, existe: true });
  }

  // Nouvel espace (nom unique : « Prénom Nom », sinon « Prénom Nom (site) »…).
  const jeton = nouveauJeton();
  for (const essai of [nom, `${nom} (site)`, `${nom} (site 2)`, `${nom} (site 3)`]) {
    const { data, error } = await admin
      .from("application_personnes")
      .insert({ nom: essai.slice(0, 80), telephone: numero, quartier, zone, palier: "P2", jeton, gamme: "bien_manger", ambassadeur: amb?.code ?? null })
      .select("id")
      .single<{ id: string }>();
    if (!error && data) {
      await prevenirAdmin(admin, essai, `Nouvelle inscription « Bien manger » depuis ${amb ? `le lien de ${amb.nom}` : "le site"} · ${quartier}. Son lien est créé, il peut commander.`, data.id);
      const origine = new URL(request.url).origin;
      return repondre({ ok: true, lien: `${origine}/ma-semaine/${jeton}` }, 201);
    }
    if (error && error.code !== "23505") break;
  }
  return repondre({ erreur: "Inscription impossible pour l'instant, écrivez-nous sur WhatsApp." }, 500);
}
