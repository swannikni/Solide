import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { entetesCors } from "@/lib/cors-site";
import { ambassadeurActif } from "@/lib/ambassadeurs";
import { lienDeLaFiche, memePersonne } from "@/lib/fiche-connue";
import { nouveauJeton, zoneDuQuartier } from "@/lib/ma-semaine";
import { numeroValide } from "@/lib/telephone";
import { GRIGNOTAGE, LIMITES, METIERS, PLAISIR, SEANCES, calculerObjectifs, profilComplet, type Profil } from "@/lib/objectifs";

// Réception des questionnaires remplis sur chef2box.com. Route publique
// (appelée depuis le site) : on valide tout, on recalcule les objectifs
// côté serveur, et on range la demande pour que l'admin crée le compte.

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return new NextResponse(null, { status: 204, headers: entetesCors(request.headers.get("origin")) });
}

const texte = (v: unknown, max = 200) =>
  typeof v === "string" && v.trim() && v.trim() !== "—" ? v.trim().slice(0, max) : null;
const entier = (v: unknown, min: number, max: number) => {
  const n = parseInt(String(v), 10);
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
};

export async function POST(request: Request) {
  const cors = entetesCors(request.headers.get("origin"));
  const repondre = (corps: object, statut: number) => NextResponse.json(corps, { status: statut, headers: cors });

  const brut = await request.text();
  if (brut.length > 20_000) return repondre({ erreur: "Trop volumineux." }, 413);
  let d: Record<string, unknown>;
  try {
    d = JSON.parse(brut);
  } catch {
    return repondre({ erreur: "Format invalide." }, 400);
  }

  const nom = texte(d.nom, 80);
  if (!nom) return repondre({ erreur: "Nom manquant." }, 400);
  const email = texte(d.email, 120)?.toLowerCase() ?? null;
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return repondre({ erreur: "Email invalide." }, 400);

  const objectifs = (texte(d.objectif, 300) ?? "").split(",").map((o) => o.trim()).filter(Boolean);
  const profil: Partial<Profil> = {
    sexe: d.sexe === "Femme" ? "Femme" : d.sexe === "Homme" ? "Homme" : undefined,
    age: entier(d.age, LIMITES.age.min, LIMITES.age.max) ?? 0,
    taille: entier(d.taille, LIMITES.taille.min, LIMITES.taille.max) ?? 0,
    poids: entier(d.poids, LIMITES.poids.min, LIMITES.poids.max) ?? 0,
    objectifs,
    seances: (SEANCES as readonly string[]).includes(String(d.seances)) ? (String(d.seances) as Profil["seances"]) : "0",
    job: (METIERS as readonly string[]).includes(String(d.job)) ? (String(d.job) as Profil["job"]) : "Principalement assis",
    grignotage: (GRIGNOTAGE as readonly string[]).includes(String(d.grigno)) ? (String(d.grigno) as Profil["grignotage"]) : "—",
    plaisir: (PLAISIR as readonly string[]).includes(String(d.plaisir)) ? (String(d.plaisir) as Profil["plaisir"]) : "—",
  };
  const calcul = profilComplet(profil) ? calculerObjectifs(profil) : null;

  const admin = createAdminClient();
  if (!admin) return repondre({ erreur: "Service indisponible." }, 503);

  // Anti-abus simple : pas plus de 30 envois par heure au total.
  const { count } = await admin
    .from("application_questionnaires")
    .select("id", { count: "exact", head: true })
    .eq("source", "site")
    .gte("created_at", new Date(Date.now() - 3_600_000).toISOString());
  if ((count ?? 0) >= 30) return repondre({ erreur: "Trop d'envois, réessayez plus tard." }, 429);

  const reponses: Record<string, string | number | null> = {};
  for (const cle of ["sport", "duree", "objTexte", "repas", "repartition", "allergies", "refuses", "preferes", "kcal", "prot", "gluc", "lip", "palier"]) {
    const v = d[cle];
    reponses[cle] = typeof v === "number" ? v : texte(v, 500);
  }

  // Page d'un ambassadeur (/avec/<code>) : la personne crée aussi son
  // espace et commande tout de suite (commander = true).
  const amb = await ambassadeurActif(admin, d.ambassadeur);
  const commander = d.commander === true;
  const quartier = texte(d.quartier, 60);
  const zone = quartier ? zoneDuQuartier(quartier) : null;
  if (commander) {
    const tel = texte(d.tel, 30);
    if (!tel || !tel.startsWith("+") || !numeroValide(tel))
      return repondre({ erreur: "Numéro WhatsApp incomplet : choisissez l'indicatif et tapez le numéro complet." }, 400);
    if (!quartier || !zone) return repondre({ erreur: "Choisissez votre quartier de livraison." }, 400);
  }

  const { data: cree, error } = await admin.from("application_questionnaires").insert({
    source: "site",
    ambassadeur: amb?.code ?? null,
    nom,
    email,
    telephone: texte(d.tel, 30),
    calories: calcul?.calories ?? null,
    proteines: calcul?.proteines ?? null,
    glucides: calcul?.glucides ?? null,
    lipides: calcul?.lipides ?? null,
    palier: calcul?.palier ?? null,
    profil: profilComplet(profil) ? profil : null,
    reponses,
  }).select("id").single<{ id: string }>();
  if (error || !cree) return repondre({ erreur: "Enregistrement impossible." }, 500);

  // Bilan refait par quelqu'un qui a déjà sa fiche (lien envoyé) mais n'a
  // jamais commandé : sa fiche suit le nouveau bilan (palier, allergies…).
  // Un client qui a déjà commandé garde sa fiche : l'admin décide.
  const derniers9 = (texte(d.tel, 30) ?? "").replace(/[^\d]/g, "").slice(-9);
  let dejaClient: string | null = null;
  let ficheExistante: { id: string; nom: string } | null = null;
  if (derniers9.length === 9 && calcul) {
    const { data: fiches } = await admin
      .from("application_personnes")
      .select("id, nom, telephone")
      .ilike("telephone", `%${derniers9.slice(-4)}%`)
      .limit(20)
      .returns<{ id: string; nom: string; telephone: string | null }[]>();
    for (const f of (fiches ?? []).filter((x) => (x.telephone ?? "").replace(/[^\d]/g, "").endsWith(derniers9))) {
      ficheExistante ??= { id: f.id, nom: f.nom };
      const { count } = await admin
        .from("application_cuisine_extras")
        .select("id", { count: "exact", head: true })
        .ilike("nom", f.nom.replace(/[%_\\]/g, "\\$&"));
      if ((count ?? 0) > 0) {
        dejaClient = f.nom;
        continue;
      }
      const utile = (v: unknown, max: number) => {
        const t = typeof v === "string" ? v.trim() : "";
        return t && !/^(—|-|rien|aucune?|non|ras|néant)$/i.test(t) ? t.slice(0, max) : null;
      };
      await admin
        .from("application_personnes")
        .update({
          palier: calcul.palier,
          allergies: utile(d.allergies, 300),
          refus: utile(d.refuses, 300),
          updated_at: new Date().toISOString(),
        })
        .eq("id", f.id);
    }
  }

  const via = amb ? ` · via ${amb.nom}` : "";
  const bilan = calcul
    ? { calories: calcul.calories, proteines: calcul.proteines, glucides: calcul.glucides, lipides: calcul.lipides }
    : null;

  // Création de l'espace pour commander (page ambassadeur). Un numéro déjà
  // connu ne renvoie jamais l'espace existant : l'admin renvoie le lien.
  if (commander) {
    if (ficheExistante) {
      // Même numéro et même nom : il retrouve son espace et commande.
      const [prenomTape, ...resteNom] = nom.trim().split(/\s+/);
      if (memePersonne(ficheExistante.nom, prenomTape ?? "", resteNom.join(" "))) {
        const lien = await lienDeLaFiche(admin, ficheExistante.id, new URL(request.url).origin);
        if (lien) {
          await admin.from("application_questionnaires").update({ suivi: "contacte", suivi_le: new Date().toISOString() }).eq("id", cree.id);
          await prevenirAdmin(admin, ficheExistante.nom, cree.id, `a refait son bilan${via} et a retrouvé son espace pour commander.`);
          return repondre({ ok: true, lien, bilan }, 201);
        }
      }
      await prevenirAdmin(admin, nom, cree.id, `a refait son bilan${via} et veut commander. Il a déjà un espace : renvoie-lui son lien.`);
      await admin.from("application_questionnaires").update({ suivi: "a_contacter" }).eq("id", cree.id);
      return repondre({ ok: true, existe: true, bilan }, 201);
    }
    const utile = (v: unknown, max: number) => {
      const t = typeof v === "string" ? v.trim() : "";
      return t && !/^(—|-|rien|aucune?|non|ras|néant)$/i.test(t) ? t.slice(0, max) : null;
    };
    const majuscule = (t: string) => t.replace(/(^|[\s-])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase());
    const nomFiche = majuscule(nom.replace(/\s+/g, " "));
    const jeton = nouveauJeton();
    for (const essai of [nomFiche, `${nomFiche} (site)`, `${nomFiche} (site 2)`, `${nomFiche} (site 3)`]) {
      const { data: fiche, error: err } = await admin
        .from("application_personnes")
        .insert({
          nom: essai.slice(0, 80),
          telephone: `+${(texte(d.tel, 30) ?? "").replace(/\D/g, "")}`,
          quartier,
          zone,
          palier: calcul?.palier ?? "P2",
          allergies: utile(d.allergies, 300),
          refus: utile(d.refuses, 300),
          jeton,
          gamme: "performance",
          ambassadeur: amb?.code ?? null,
        })
        .select("id")
        .single<{ id: string }>();
      if (!err && fiche) {
        await admin.from("application_questionnaires").update({ suivi: "contacte", suivi_le: new Date().toISOString() }).eq("id", cree.id);
        await prevenirAdmin(admin, essai, cree.id, `Nouveau bilan${via} · ${calcul ? `${calcul.calories} kcal/jour · ` : ""}${quartier}. Son lien est créé, il peut commander.`);
        return repondre({ ok: true, lien: `${new URL(request.url).origin}/ma-semaine/${jeton}`, bilan }, 201);
      }
      if (err && err.code !== "23505") break;
    }
    await prevenirAdmin(admin, nom, cree.id, `Nouveau bilan${via}, mais son espace n'a pas pu être créé : envoie-lui son lien.`);
    return repondre({ ok: true, existe: true, bilan }, 201);
  }

  // Notification à l'admin : nouveau bilan (ou ancien client qui le refait).
  const resume = [
    calcul ? `${calcul.calories} kcal/jour` : null,
    calcul?.palier ? `Palier ${calcul.palier.slice(1)}` : null,
    texte(d.objTexte, 60),
  ]
    .filter(Boolean)
    .join(" · ");
  await prevenirAdmin(admin, nom, cree.id, `${dejaClient ? `Déjà client (${dejaClient}), a refait son bilan` : "Nouveau prospect"}${via}${resume ? ` · ${resume}` : ""}. Touche pour ouvrir sa fiche.`);
  return repondre({ ok: true }, 201);
}

async function prevenirAdmin(admin: NonNullable<ReturnType<typeof createAdminClient>>, nom: string, id: string, texte: string) {
  try {
    const { data: secret } = await admin.rpc("application_secret", { p_nom: "rappel_cron_secret" });
    if (!secret) return;
    await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/rappels`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-cron-secret": String(secret) },
      body: JSON.stringify({ type: "prospect", nom, id, texte }),
    });
  } catch {}
}
