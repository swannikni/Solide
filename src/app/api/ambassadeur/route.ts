import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { ambassadeurActif } from "@/lib/ambassadeurs";

// Compteur de la page /avec/<code> : visite, puis choix de la gamme.
// Sans cookie ni donnée personnelle.
export const dynamic = "force-dynamic";

const TYPES = ["visite", "bien_manger", "objectif"];

export async function POST(request: Request) {
  let d: Record<string, unknown> = {};
  try {
    d = JSON.parse((await request.text()).slice(0, 500));
  } catch {}
  const type = typeof d.type === "string" && TYPES.includes(d.type) ? d.type : null;
  const admin = createAdminClient();
  if (!admin || !type) return NextResponse.json({ ok: false }, { status: 400 });
  const amb = await ambassadeurActif(admin, d.code);
  if (!amb) return NextResponse.json({ ok: false });
  // Plafond anti-abus : 2 000 événements par heure au total.
  const { count } = await admin
    .from("application_ambassadeur_visites")
    .select("id", { count: "exact", head: true })
    .gte("created_at", new Date(Date.now() - 3_600_000).toISOString());
  if ((count ?? 0) >= 2000) return NextResponse.json({ ok: false });
  await admin.from("application_ambassadeur_visites").insert({ code: amb.code, type });
  return NextResponse.json({ ok: true });
}
