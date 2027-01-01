"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Copy, Eye, Megaphone, QrCode, Share2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { TYPES_AMBASSADEUR, codeDepuisNom, codeValide, type Ambassadeur } from "@/lib/ambassadeurs";
import { whatsapp } from "@/lib/telephone";

export interface StatAmbassadeur {
  visites: number;
  bienManger: number;
  objectif: number;
  inscrits: { id: string; nom: string; gamme: string | null; le: string; repas: number }[];
  bilansSeuls: number;
}

const dateCourte = (iso: string) => new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });

export default function AmbassadeursClient({ ambassadeurs, stats }: { ambassadeurs: Ambassadeur[]; stats: Record<string, StatAmbassadeur> }) {
  const router = useRouter();
  const supabase = createClient();
  const [origine, setOrigine] = useState("https://chef2box-appli.netlify.app");
  const [nom, setNom] = useState("");
  const [code, setCode] = useState("");
  const [codeTouche, setCodeTouche] = useState(false);
  const [type, setType] = useState<Ambassadeur["type"]>("coach");
  const [erreur, setErreur] = useState("");
  const [enCours, setEnCours] = useState(false);
  const [ouvert, setOuvert] = useState<string | null>(null);
  const [copie, setCopie] = useState<string | null>(null);
  const [qr, setQr] = useState<{ code: string; url: string } | null>(null);

  useEffect(() => setOrigine(window.location.origin), []);
  const lien = (c: string) => `${origine}/avec/${c}`;
  const codeFinal = codeTouche ? code : codeDepuisNom(nom);

  async function creer(e: React.FormEvent) {
    e.preventDefault();
    setErreur("");
    if (!nom.trim()) return setErreur("Indique son nom.");
    if (!codeValide(codeFinal)) return setErreur("Le code doit faire 2 à 30 caractères : lettres minuscules, chiffres, tirets.");
    setEnCours(true);
    const { error } = await supabase.from("application_ambassadeurs").insert({ code: codeFinal, nom: nom.trim(), type });
    setEnCours(false);
    if (error) return setErreur(error.code === "23505" ? "Ce code existe déjà, choisis-en un autre." : "Création impossible.");
    setNom("");
    setCode("");
    setCodeTouche(false);
    setOuvert(codeFinal);
    router.refresh();
  }

  async function basculer(a: Ambassadeur) {
    await supabase.from("application_ambassadeurs").update({ actif: !a.actif }).eq("code", a.code);
    router.refresh();
  }

  async function copier(c: string) {
    try {
      await navigator.clipboard.writeText(lien(c));
      setCopie(c);
      setTimeout(() => setCopie(null), 1500);
    } catch {}
  }

  async function partager(a: Ambassadeur) {
    const texte = `Salut ${a.nom.split(" ")[0]} ! Voici ton lien Chef2Box à partager : ${lien(a.code)}\nChaque personne qui passe par ce lien est comptée pour toi 🙌`;
    if (navigator.share) {
      try {
        await navigator.share({ text: texte });
        return;
      } catch {
        return;
      }
    }
    window.location.href = whatsapp(`https://wa.me/?text=${encodeURIComponent(texte)}`);
  }

  async function montrerQr(c: string) {
    const QRCode = (await import("qrcode")).default;
    const url = await QRCode.toDataURL(lien(c), { width: 720, margin: 2, color: { dark: "#1c2e1e", light: "#ffffff" } });
    setQr({ code: c, url });
  }

  const total = Object.values(stats).reduce(
    (t, s) => ({ visites: t.visites + s.visites, inscrits: t.inscrits + s.inscrits.length, clients: t.clients + s.inscrits.filter((i) => i.repas > 0).length }),
    { visites: 0, inscrits: 0, clients: 0 },
  );

  return (
    <main className="mx-auto max-w-3xl space-y-5 px-4 pb-10 pt-6">
      <header>
        <span className="lbl mb-2">Clients</span>
        <h1 className="titre text-[34px]">
          Les <em>ambassadeurs</em>
        </h1>
        <p className="mt-1 text-sm text-c2b-muted">
          Un lien par coach ou influenceur : une page de vente qui mène à « Bien manger » ou au bilan. Tu vois qui vient de qui.
        </p>
      </header>

      {ambassadeurs.length > 0 && (
        <div className="grid grid-cols-3 gap-2 text-center">
          {[
            { n: total.visites, l: "visites" },
            { n: total.inscrits, l: "inscrits" },
            { n: total.clients, l: "ont commandé" },
          ].map((x) => (
            <div key={x.l} className="rounded-2xl bg-white p-3">
              <div className="font-serif text-3xl text-c2b-green">{x.n}</div>
              <div className="text-[12px] text-c2b-muted">{x.l}</div>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={creer} className="space-y-3 rounded-2xl bg-white p-4">
        <div className="flex items-center gap-2 font-bold text-c2b-green">
          <Megaphone size={18} /> Nouvel ambassadeur
        </div>
        <input className="champ" placeholder="Nom (ex. Karim Coach)" value={nom} onChange={(e) => setNom(e.target.value)} />
        <div className="flex gap-2">
          {TYPES_AMBASSADEUR.map((t) => (
            <button
              type="button"
              key={t.cle}
              onClick={() => setType(t.cle)}
              className={`flex-1 rounded-xl py-2 text-sm font-bold ${type === t.cle ? "bg-c2b-green text-white" : "bg-c2b-cream text-c2b-muted"}`}
            >
              {t.libelle}
            </button>
          ))}
        </div>
        <div>
          <div className="mb-1 text-[12px] text-c2b-muted">Fin du lien</div>
          <div className="flex items-center gap-1 rounded-xl border border-c2b-cream-2 bg-c2b-cream/50 px-3">
            <span className="shrink-0 text-[13px] text-c2b-muted">…/avec/</span>
            <input
              className="min-w-0 flex-1 bg-transparent py-2.5 text-[15px] font-semibold text-c2b-green outline-none"
              value={codeFinal}
              onChange={(e) => {
                setCodeTouche(true);
                setCode(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 30));
              }}
              placeholder="karim"
            />
          </div>
        </div>
        {erreur && <p className="text-sm text-red-600">{erreur}</p>}
        <button disabled={enCours} className="btn-primary w-full">
          {enCours ? "Création…" : "Créer son lien"}
        </button>
      </form>

      {ambassadeurs.length === 0 && <p className="rounded-2xl bg-white p-4 text-sm text-c2b-muted">Aucun ambassadeur pour l&apos;instant.</p>}

      <div className="space-y-3">
        {ambassadeurs.map((a) => {
          const s = stats[a.code] ?? { visites: 0, bienManger: 0, objectif: 0, inscrits: [], bilansSeuls: 0 };
          const clients = s.inscrits.filter((i) => i.repas > 0);
          const repas = s.inscrits.reduce((t, i) => t + i.repas, 0);
          const deplie = ouvert === a.code;
          return (
            <div key={a.code} className={`rounded-2xl bg-white p-4 ${a.actif ? "" : "opacity-60"}`}>
              <button onClick={() => setOuvert(deplie ? null : a.code)} className="flex w-full items-start justify-between gap-3 text-left">
                <div className="min-w-0">
                  <div className="font-bold text-c2b-green">
                    {a.nom} <span className="text-[12px] font-semibold text-c2b-muted">· {TYPES_AMBASSADEUR.find((t) => t.cle === a.type)?.libelle}</span>
                  </div>
                  <div className="truncate text-[12px] text-c2b-muted">/avec/{a.code}{a.actif ? "" : " · désactivé"}</div>
                </div>
                <div className="shrink-0 text-right text-[12px] text-c2b-muted">
                  <div>
                    <b className="text-c2b-green">{s.visites}</b> visites · <b className="text-c2b-green">{s.inscrits.length}</b> inscrits
                  </div>
                  <div>
                    <b className="text-c2b-gold">{clients.length}</b> clients · {repas} repas
                  </div>
                </div>
              </button>

              {deplie && (
                <div className="mt-4 space-y-3 border-t border-c2b-cream-2 pt-4">
                  <div className="break-all rounded-xl bg-c2b-cream px-3 py-2 text-[13px] font-semibold text-c2b-green">{lien(a.code)}</div>
                  <div className="grid grid-cols-4 gap-2">
                    <button onClick={() => copier(a.code)} className="flex flex-col items-center gap-1 rounded-xl bg-c2b-cream py-2 text-[11px] font-bold text-c2b-green">
                      <Copy size={16} /> {copie === a.code ? "Copié !" : "Copier"}
                    </button>
                    <button onClick={() => partager(a)} className="flex flex-col items-center gap-1 rounded-xl bg-c2b-cream py-2 text-[11px] font-bold text-c2b-green">
                      <Share2 size={16} /> Envoyer
                    </button>
                    <button onClick={() => montrerQr(a.code)} className="flex flex-col items-center gap-1 rounded-xl bg-c2b-cream py-2 text-[11px] font-bold text-c2b-green">
                      <QrCode size={16} /> QR code
                    </button>
                    <a href={`/avec/${a.code}`} target="_blank" className="flex flex-col items-center gap-1 rounded-xl bg-c2b-cream py-2 text-[11px] font-bold text-c2b-green">
                      <Eye size={16} /> Voir
                    </a>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-center text-[12px]">
                    <div className="rounded-xl bg-c2b-cream/60 p-2">
                      🍽️ <b>{s.bienManger}</b> ont choisi Bien manger
                    </div>
                    <div className="rounded-xl bg-c2b-cream/60 p-2">
                      💪 <b>{s.objectif}</b> ont choisi Objectif
                    </div>
                  </div>
                  {s.inscrits.length > 0 ? (
                    <ul className="divide-y divide-c2b-cream-2">
                      {s.inscrits.map((i) => (
                        <li key={i.id}>
                          <Link href={`/admin/clients/fiche?f=${i.id}`} className="flex items-center justify-between py-2 text-[14px]">
                            <span className="font-semibold text-c2b-green">
                              {i.nom} <span className="text-[12px] font-normal text-c2b-muted">{i.gamme === "bien_manger" ? "🍽️" : "💪"} {dateCourte(i.le)}</span>
                            </span>
                            <span className={`text-[12px] font-bold ${i.repas > 0 ? "text-c2b-gold" : "text-c2b-muted"}`}>
                              {i.repas > 0 ? `${i.repas} repas` : "pas encore commandé"}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-[13px] text-c2b-muted">Personne ne s&apos;est encore inscrit par ce lien.</p>
                  )}
                  {s.bilansSeuls > 0 && (
                    <p className="text-[12px] text-c2b-muted">
                      + {s.bilansSeuls} bilan{s.bilansSeuls > 1 ? "s" : ""} de personnes déjà connues (voir Clients → Prospects).
                    </p>
                  )}
                  <button onClick={() => basculer(a)} className="text-[13px] font-semibold text-c2b-muted underline">
                    {a.actif ? "Désactiver ce lien" : "Réactiver ce lien"}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {qr && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6" onClick={() => setQr(null)}>
          <div className="w-full max-w-xs rounded-2xl bg-white p-5 text-center" onClick={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr.url} alt="QR code" className="w-full" />
            <div className="mt-2 text-[13px] font-semibold text-c2b-green">/avec/{qr.code}</div>
            <a href={qr.url} download={`qr-chef2box-${qr.code}.png`} className="btn-primary mt-4 w-full">
              Télécharger
            </a>
            <button onClick={() => setQr(null)} className="mt-2 text-sm text-c2b-muted">
              Fermer
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
