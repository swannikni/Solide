import { exigerAdmin } from "@/lib/admin";
import { toutLire } from "@/lib/tout-lire";
import type { Ambassadeur } from "@/lib/ambassadeurs";
import AmbassadeursClient, { type StatAmbassadeur } from "./AmbassadeursClient";

export const dynamic = "force-dynamic";

// Liens des coachs et influenceurs : qui a ouvert, qui s'est inscrit, qui a commandé.
export default async function AmbassadeursPage() {
  const { supabase } = await exigerAdmin();
  const [{ data: ambassadeurs }, rVisites, rPersonnes, rQuestionnaires] = await Promise.all([
    supabase.from("application_ambassadeurs").select("*").order("created_at", { ascending: false }).returns<Ambassadeur[]>(),
    toutLire(() => supabase.from("application_ambassadeur_visites").select("code, type").order("id")),
    toutLire(() =>
      supabase.from("application_personnes").select("id, nom, ambassadeur, gamme, created_at").not("ambassadeur", "is", null).order("created_at", { ascending: false }),
    ),
    toutLire(() =>
      supabase.from("application_questionnaires").select("id, nom, ambassadeur, created_at").not("ambassadeur", "is", null).order("created_at", { ascending: false }),
    ),
  ]);
  const visites = rVisites.data as { code: string; type: string }[];
  const personnes = rPersonnes.data as { id: string; nom: string; ambassadeur: string; gamme: string | null; created_at: string }[];
  const questionnaires = rQuestionnaires.data as { id: string; nom: string; ambassadeur: string; created_at: string }[];

  // Repas commandés par les personnes venues d'un ambassadeur (lignes de cuisine à leur nom).
  const noms = [...new Set(personnes.map((p) => p.nom))];
  const repas = new Map<string, number>();
  for (let i = 0; i < noms.length; i += 100) {
    const lot = noms.slice(i, i + 100);
    const { data: lignes } = await toutLire(() => supabase.from("application_cuisine_extras").select("nom").in("nom", lot).order("id"));
    for (const l of lignes as { nom: string }[]) repas.set(l.nom, (repas.get(l.nom) ?? 0) + 1);
  }

  const stats: Record<string, StatAmbassadeur> = {};
  for (const a of ambassadeurs ?? []) stats[a.code] = { visites: 0, bienManger: 0, objectif: 0, inscrits: [], bilansSeuls: 0 };
  for (const v of visites) {
    const s = stats[v.code];
    if (!s) continue;
    if (v.type === "visite") s.visites++;
    else if (v.type === "bien_manger") s.bienManger++;
    else if (v.type === "objectif") s.objectif++;
  }
  for (const p of personnes) {
    stats[p.ambassadeur]?.inscrits.push({ id: p.id, nom: p.nom, gamme: p.gamme, le: p.created_at, repas: repas.get(p.nom) ?? 0 });
  }
  // Bilans faits via le lien sans espace créé (numéro déjà connu, etc.).
  const nomsInscrits = new Set(personnes.map((p) => p.nom.toLowerCase()));
  for (const q of questionnaires) if (stats[q.ambassadeur] && !nomsInscrits.has(q.nom.toLowerCase())) stats[q.ambassadeur].bilansSeuls++;

  return <AmbassadeursClient ambassadeurs={ambassadeurs ?? []} stats={stats} />;
}
