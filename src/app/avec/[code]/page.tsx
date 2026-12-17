import type { Metadata } from "next";
import { createAdminClient } from "@/lib/supabase/admin";
import { codeValide } from "@/lib/ambassadeurs";
import { decalerDate } from "@/lib/dates";
import { debutAVenir, lundiDe } from "@/lib/ma-semaine";
import { completerTarifs } from "@/lib/paiements";
import { semaineFermee } from "@/lib/fermetures";
import VenteClient from "./VenteClient";

// Page de vente d'un ambassadeur (coach, influenceur) : /avec/<code>.
// Publique. Le code sert à savoir d'où viennent les clients.
export const dynamic = "force-dynamic";

async function charger(code: string) {
  const admin = createAdminClient();
  if (!admin) return { ambassadeur: null, lundi: null, tarifs: completerTarifs(null) };
  const lundiCourant = lundiDe(debutAVenir());
  const [amb, tarifs, images] = await Promise.all([
    codeValide(code)
      ? admin.from("application_ambassadeurs").select("code, nom").eq("code", code).eq("actif", true).maybeSingle<{ code: string; nom: string }>()
      : Promise.resolve({ data: null }),
    admin.from("application_parametres").select("valeur").eq("cle", "tarifs").maybeSingle<{ valeur: object }>(),
    admin
      .from("application_parametres")
      .select("cle")
      .in("cle", [`menu_image:${lundiCourant}`, `menu_image:${decalerDate(lundiCourant, -7)}`])
      .returns<{ cle: string }[]>(),
  ]);
  const cles = new Set((images.data ?? []).map((i) => i.cle));
  // Semaine fermée : l'image servie est l'affiche de fermeture.
  const lundi = semaineFermee(lundiCourant) || cles.has(`menu_image:${lundiCourant}`)
    ? lundiCourant
    : cles.has(`menu_image:${decalerDate(lundiCourant, -7)}`)
      ? decalerDate(lundiCourant, -7)
      : null;
  return { ambassadeur: amb.data ?? null, lundi, tarifs: completerTarifs(tarifs.data?.valeur) };
}

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const { code } = await params;
  const { ambassadeur } = await charger(code);
  const titre = ambassadeur ? `Chef2Box × ${ambassadeur.nom}` : "Chef2Box · Repas sains livrés à Marrakech";
  return {
    title: titre,
    description: "Des repas sains et gourmands, cuisinés chaque matin et livrés pour ton déjeuner à Marrakech. Sans engagement.",
    openGraph: { title: titre, description: "Tu choisis. On cuisine. Tu savoures.", images: ["/vente/plat-poulet-houmous.webp"] },
    robots: { index: false },
  };
}

export default async function PageAmbassadeur({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const { ambassadeur, lundi, tarifs } = await charger(code);
  return <VenteClient ambassadeur={ambassadeur} lundiMenu={lundi} tarifs={tarifs} />;
}
