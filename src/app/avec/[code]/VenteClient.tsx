"use client";

import { useEffect, useRef, useState } from "react";
import { ZONES } from "@/lib/ma-semaine";
import { GRIGNOTAGE, METIERS, SEANCES } from "@/lib/objectifs";
import type { Tarifs } from "@/lib/paiements";

interface Props {
  ambassadeur: { code: string; nom: string } | null;
  lundiMenu: string | null;
  tarifs: Tarifs;
}

type Gamme = "bien_manger" | "objectif" | null;

const PLATS = [
  { src: "/vente/plat-poulet-houmous.webp", nom: "Poulet & houmous" },
  { src: "/vente/plat-crevettes-mangue.webp", nom: "Crevettes mangue" },
  { src: "/vente/plat-keftas.webp", nom: "Keftas maison" },
  { src: "/vente/plat-linguine-boulettes.webp", nom: "Linguine boulettes" },
  { src: "/vente/plat-poulet-croustillant.webp", nom: "Poulet croustillant" },
  { src: "/vente/plat-chili.webp", nom: "Chili" },
  { src: "/vente/plat-poulet-courgettes.webp", nom: "Poulet courgettes" },
];

const INDICATIFS = [
  { v: "+212", l: "🇲🇦 +212" },
  { v: "+33", l: "🇫🇷 +33" },
  { v: "+32", l: "🇧🇪 +32" },
  { v: "+41", l: "🇨🇭 +41" },
  { v: "+34", l: "🇪🇸 +34" },
  { v: "+44", l: "🇬🇧 +44" },
  { v: "+1", l: "🇺🇸 +1" },
  { v: "+971", l: "🇦🇪 +971" },
];
const LONGUEURS: Record<string, number[]> = { "+212": [9], "+33": [9], "+32": [8, 9], "+41": [9], "+34": [9], "+44": [10], "+1": [10], "+971": [8, 9] };

// « 06 12 34 56 78 » + « +212 » → « +212612345678 » (null si incomplet).
function numeroComplet(brut: string, indicatif: string) {
  const t = brut.trim();
  const chiffres = t.replace(/\D/g, "");
  if (t.startsWith("+") || t.startsWith("00")) {
    const c = chiffres.replace(/^00/, "");
    return c.length >= 10 && c.length <= 15 ? `+${c}` : null;
  }
  const local = chiffres.replace(/^0/, "");
  return (LONGUEURS[indicatif] ?? [8, 9, 10]).includes(local.length) ? `${indicatif}${local}` : null;
}

const OBJECTIFS = ["Perte de poids", "Prise de muscle", "Performance sportive", "Maintien du poids", "Manger plus sainement"];
const DUREES = ["< 45 min", "45-60 min", "60-90 min", "+90 min"];
const NB_REPAS = ["1", "2", "3", "4", "5+"];
const LIB_SEANCES: Record<string, string> = { "0": "Aucune", "1-2": "1 à 2", "3-4": "3 à 4", "5+": "5 et +" };

function noter(code: string | undefined, type: string) {
  if (!code) return;
  try {
    fetch("/api/ambassadeur", { method: "POST", body: JSON.stringify({ code, type }), keepalive: true }).catch(() => {});
  } catch {}
}

export default function VenteClient({ ambassadeur, lundiMenu, tarifs }: Props) {
  const [gamme, setGamme] = useState<Gamme>(null);
  const choixRef = useRef<HTMLDivElement>(null);
  const suiteRef = useRef<HTMLDivElement>(null);
  const prenomAmb = ambassadeur?.nom.split(" ")[0];

  useEffect(() => {
    noter(ambassadeur?.code, "visite");
  }, [ambassadeur?.code]);

  function choisir(g: Exclude<Gamme, null>) {
    setGamme(g);
    noter(ambassadeur?.code, g);
    setTimeout(() => suiteRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  }
  const allerAuChoix = () => choixRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  const prix1 = Math.round(tarifs.un_repas / 5);
  const prix2 = Math.round(tarifs.deux_repas / 10);

  return (
    <div className="min-h-screen overflow-x-hidden bg-c2b-cream pb-24 text-c2b-text">
      {/* En-tête */}
      <header className="flex items-center justify-center bg-c2b-green px-4 py-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-fiche.png" alt="Chef2Box" className="h-12 w-auto brightness-0 invert" />
      </header>

      {/* Accroche */}
      <section className="relative bg-c2b-green px-4 pb-12 pt-8 text-center text-white">
        {ambassadeur && (
          <div className="mx-auto mb-5 inline-flex items-center gap-2 rounded-full bg-c2b-gold/15 px-4 py-1.5 text-[13px] font-bold text-c2b-gold-light">
            ⭐ Recommandé par {ambassadeur.nom}
          </div>
        )}
        <h1 className="mx-auto max-w-xl font-serif text-[40px] leading-[1.05] sm:text-6xl">
          Bien manger à Marrakech, <em className="italic text-c2b-gold">sans y penser.</em>
        </h1>
        <p className="mx-auto mt-4 max-w-md text-[16px] leading-relaxed text-white/80">
          Des repas sains et gourmands, <strong className="text-white">cuisinés chaque matin</strong> et livrés pour ton déjeuner. Tu
          choisis, on s&apos;occupe du reste.
        </p>
        <button onClick={allerAuChoix} className="btn-gold mt-7 px-8 py-4 text-base">
          Je commence →
        </button>
        <p className="mt-3 text-xs text-white/60">Sans engagement · dès 1 repas</p>
      </section>

      {/* Bande de plats */}
      <div className="-mt-6 flex snap-x gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none]">
        {PLATS.map((p) => (
          <figure key={p.src} className="w-40 shrink-0 snap-start overflow-hidden rounded-2xl bg-white shadow-md">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.src} alt={p.nom} className="aspect-square w-full object-cover" />
            <figcaption className="px-3 py-2 text-[12px] font-semibold text-c2b-green">{p.nom}</figcaption>
          </figure>
        ))}
      </div>

      {/* Slogan */}
      <section className="px-4 py-12 text-center">
        <p className="font-display text-[44px] leading-[0.95] tracking-wide text-c2b-green sm:text-6xl">
          Tu choisis.
          <br />
          On cuisine.
          <br />
          <span className="text-c2b-gold">Tu savoures.</span>
        </p>
        <div className="mx-auto mt-8 grid max-w-md grid-cols-3 gap-2">
          {["courses", "cuisine", "vaisselle"].map((m) => (
            <div key={m} className="rounded-2xl bg-white px-2 py-4 shadow-sm">
              <div className="font-serif text-4xl text-c2b-gold">0</div>
              <div className="text-[13px] font-semibold text-c2b-green">{m}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Ce qu'on fait */}
      <section className="bg-white px-4 py-12">
        <div className="mx-auto max-w-xl">
          <span className="lbl">Chef2Box, c&apos;est quoi ?</span>
          <h2 className="mt-2 font-serif text-[32px] leading-tight text-c2b-green">
            Ta cuisine, <em className="italic text-c2b-gold">sans la corvée.</em>
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-c2b-muted">
            On est une cuisine de Marrakech. Chaque semaine, un nouveau menu. Tu coches tes repas sur ton lien perso, on les cuisine
            le matin même avec des produits frais, et on te les livre prêts à manger.
          </p>
          <div className="mt-7 space-y-3">
            {[
              { e: "👨‍🍳", t: "Cuisiné chaque matin", d: "Des produits frais, des recettes gourmandes, rien de surgelé." },
              { e: "🛵", t: "Livré pour le déjeuner", d: "Du lundi au vendredi, à la maison, au bureau ou à la salle." },
              { e: "📱", t: "Commande en 2 minutes", d: "Tu choisis tes plats sur ton lien, modifiable jusqu'à la veille 22 h." },
              { e: "🤝", t: "Sans engagement", d: "Dès 1 repas, seulement les jours qui t'arrangent." },
            ].map((x) => (
              <div key={x.t} className="flex gap-4 rounded-2xl bg-c2b-cream p-4">
                <div className="text-3xl">{x.e}</div>
                <div>
                  <div className="font-bold text-c2b-green">{x.t}</div>
                  <div className="text-[14px] leading-snug text-c2b-muted">{x.d}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Choix de la gamme */}
      <section ref={choixRef} className="scroll-mt-4 px-4 py-12">
        <div className="mx-auto max-w-xl text-center">
          <span className="lbl">À toi de jouer</span>
          <h2 className="mt-2 font-serif text-[34px] leading-tight text-c2b-green">Et toi, tu veux quoi ?</h2>
        </div>
        <div className="mx-auto mt-7 grid max-w-xl gap-4 sm:grid-cols-2">
          <button
            onClick={() => choisir("bien_manger")}
            className={`rounded-3xl border-2 p-6 text-left transition ${gamme === "bien_manger" ? "border-c2b-gold bg-c2b-green text-white shadow-xl" : "border-transparent bg-white shadow-md"}`}
          >
            <div className="text-4xl">🍽️</div>
            <div className={`mt-3 font-serif text-2xl ${gamme === "bien_manger" ? "text-white" : "text-c2b-green"}`}>Je veux bien manger</div>
            <p className={`mt-1 text-[14px] ${gamme === "bien_manger" ? "text-white/75" : "text-c2b-muted"}`}>
              Des repas sains et bons, sans prise de tête. Tu vois le menu et tu commandes.
            </p>
            <div className="mt-4 text-[14px] font-bold text-c2b-gold">Voir le menu →</div>
          </button>
          <button
            onClick={() => choisir("objectif")}
            className={`rounded-3xl border-2 p-6 text-left transition ${gamme === "objectif" ? "border-c2b-gold bg-c2b-green text-white shadow-xl" : "border-transparent bg-white shadow-md"}`}
          >
            <div className="text-4xl">💪</div>
            <div className={`mt-3 font-serif text-2xl ${gamme === "objectif" ? "text-white" : "text-c2b-green"}`}>J&apos;ai un objectif</div>
            <p className={`mt-1 text-[14px] ${gamme === "objectif" ? "text-white/75" : "text-c2b-muted"}`}>
              Perte de poids, prise de muscle, performance : tes repas calculés pour toi.
            </p>
            <div className="mt-4 text-[14px] font-bold text-c2b-gold">Faire mon bilan gratuit →</div>
          </button>
        </div>
      </section>

      <div ref={suiteRef} className="scroll-mt-4">
        {gamme === "bien_manger" && <BienManger ambassadeur={ambassadeur} lundiMenu={lundiMenu} prix1={prix1} prix2={prix2} />}
        {gamme === "objectif" && <Objectif ambassadeur={ambassadeur} lundiMenu={lundiMenu} />}
      </div>

      {/* Avis */}
      <section className="bg-white px-4 py-12">
        <div className="mx-auto max-w-xl">
          <span className="lbl">Ils en parlent</span>
          <h2 className="mt-2 font-serif text-[30px] text-c2b-green">Ce qu&apos;ils en disent.</h2>
          <div className="mt-6 space-y-3">
            {[
              { t: "Des repas variés, largement rassasiants, et super pratiques au quotidien. J'ai vraiment mieux mangé cette semaine.", n: "Inès G." },
              { t: "Parfait pour la prépa : je n'ai plus à cuisiner ni calculer. Un vrai gain de temps sur ma semaine.", n: "Arthur B." },
              { t: "Tout est adapté à mon profil sans que j'aie à m'en occuper. Ça me simplifie vraiment la vie.", n: "Client Chef2Box" },
            ].map((a) => (
              <figure key={a.n} className="rounded-2xl bg-c2b-cream p-5">
                <div className="text-c2b-gold">★★★★★</div>
                <blockquote className="mt-2 text-[15px] leading-relaxed text-c2b-text">« {a.t} »</blockquote>
                <figcaption className="mt-2 text-[13px] font-bold text-c2b-green">{a.n} · Marrakech</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* L'histoire */}
      <section className="px-4 py-12">
        <div className="mx-auto max-w-xl overflow-hidden rounded-3xl bg-c2b-green text-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/vente/fondateur.webp" alt="Repas Chef2Box" className="aspect-[16/10] w-full object-cover" />
          <div className="p-6">
            <p className="font-serif text-[22px] leading-snug">
              « J&apos;ai toujours cherché un repas bon, sain et prêt à manger. Ça n&apos;existait pas.{" "}
              <em className="italic text-c2b-gold">Alors je l&apos;ai créé.</em> »
            </p>
            <p className="mt-3 text-[13px] text-white/70">— Swann, fondateur de Chef2Box & coach sportif</p>
          </div>
        </div>
      </section>

      {/* Dernier appel */}
      <section className="px-4 pb-6 text-center">
        <h2 className="font-serif text-[30px] leading-tight text-c2b-green">
          Ta semaine commence <em className="italic text-c2b-gold">maintenant.</em>
        </h2>
        <button onClick={allerAuChoix} className="btn-primary mt-5 px-8 py-4">
          Je choisis ma formule
        </button>
        <p className="mt-6 text-[13px] text-c2b-muted">
          Une question ?{" "}
          <a href="https://wa.me/212660831640" className="font-bold text-c2b-green underline">
            Écris-nous sur WhatsApp
          </a>
        </p>
        <p className="mt-6 text-[11px] text-c2b-muted">
          Chef2Box · Marrakech{prenomAmb ? ` · Avec ${prenomAmb}` : ""}
        </p>
      </section>

      {/* Bouton collant tant qu'aucune gamme n'est choisie */}
      {!gamme && (
        <div className="fixed inset-x-0 bottom-0 z-20 bg-gradient-to-t from-c2b-cream via-c2b-cream/95 to-transparent px-4 pb-4 pt-6">
          <button onClick={allerAuChoix} className="btn-primary w-full py-4 text-base shadow-lg">
            Je commence →
          </button>
        </div>
      )}
    </div>
  );
}

function MenuSemaine({ lundiMenu }: { lundiMenu: string | null }) {
  const [ok, setOk] = useState(true);
  if (!lundiMenu || !ok)
    return (
      <div className="rounded-2xl bg-white p-6 text-center text-[14px] text-c2b-muted">
        Le menu de la semaine arrive bientôt : tu le verras sur ton lien.
      </div>
    );
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/api/menu-image/${lundiMenu}`}
      alt="Menu de la semaine Chef2Box"
      onError={() => setOk(false)}
      className="w-full rounded-2xl shadow-md"
    />
  );
}

function ChampsContact({
  v,
  set,
}: {
  v: { prenom: string; nom: string; indicatif: string; tel: string; quartier: string };
  set: (cle: "prenom" | "nom" | "indicatif" | "tel" | "quartier", val: string) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <input className="champ" placeholder="Prénom" autoComplete="given-name" value={v.prenom} onChange={(e) => set("prenom", e.target.value)} />
        <input className="champ" placeholder="Nom" autoComplete="family-name" value={v.nom} onChange={(e) => set("nom", e.target.value)} />
      </div>
      <div className="flex gap-2">
        <select className="champ w-[110px] shrink-0 px-2" value={v.indicatif} onChange={(e) => set("indicatif", e.target.value)}>
          {INDICATIFS.map((i) => (
            <option key={i.v} value={i.v}>
              {i.l}
            </option>
          ))}
        </select>
        <input className="champ min-w-0" type="tel" inputMode="tel" placeholder="Numéro WhatsApp" autoComplete="tel-national" value={v.tel} onChange={(e) => set("tel", e.target.value)} />
      </div>
      <select className="champ" value={v.quartier} onChange={(e) => set("quartier", e.target.value)}>
        <option value="">Ton quartier de livraison</option>
        {ZONES.map((z) => (
          <optgroup key={z.cle} label={z.libelle}>
            {z.quartiers.map((q) => (
              <option key={q} value={q}>
                {q}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </div>
  );
}

function verifierContact(v: { prenom: string; nom: string; indicatif: string; tel: string; quartier: string }) {
  if (!v.prenom.trim() || !v.nom.trim()) return { erreur: "Indique ton prénom et ton nom." };
  const numero = numeroComplet(v.tel, v.indicatif);
  if (!numero) return { erreur: "Numéro WhatsApp incomplet : vérifie l'indicatif et le numéro." };
  if (!v.quartier) return { erreur: "Choisis ton quartier de livraison." };
  return { numero };
}

function Fin({ titre, texte, lien }: { titre: string; texte: string; lien?: string }) {
  return (
    <div className="rounded-3xl bg-c2b-green p-7 text-center text-white">
      <div className="text-5xl">🎉</div>
      <h3 className="mt-3 font-serif text-[28px] leading-tight">{titre}</h3>
      <p className="mt-2 text-[15px] text-white/80">{texte}</p>
      {lien && (
        <a href={lien} className="btn-gold mt-6 w-full py-4 text-base">
          Choisir mes repas →
        </a>
      )}
    </div>
  );
}

function BienManger({ ambassadeur, lundiMenu, prix1, prix2 }: { ambassadeur: Props["ambassadeur"]; lundiMenu: string | null; prix1: number; prix2: number }) {
  const [v, setV] = useState({ prenom: "", nom: "", indicatif: "+212", tel: "", quartier: "" });
  const [piege, setPiege] = useState("");
  const [erreur, setErreur] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [fin, setFin] = useState<{ lien?: string; existe?: boolean } | null>(null);

  async function envoyer(e: React.FormEvent) {
    e.preventDefault();
    setErreur("");
    const c = verifierContact(v);
    if ("erreur" in c) return setErreur(c.erreur ?? "");
    setEnvoi(true);
    try {
      const r = await fetch("/api/bien-manger", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prenom: v.prenom, nom: v.nom, telephone: c.numero, quartier: v.quartier, site: piege, ambassadeur: ambassadeur?.code }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.erreur || "Inscription impossible, réessaie.");
      setFin({ lien: d.lien, existe: d.existe });
      if (d.lien) setTimeout(() => (window.location.href = d.lien), 1800);
    } catch (err) {
      setErreur(err instanceof Error ? err.message : "Inscription impossible, réessaie.");
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <section className="px-4 pb-12">
      <div className="mx-auto max-w-xl space-y-6">
        <div>
          <span className="lbl">🍽️ Bien manger</span>
          <h2 className="mt-2 font-serif text-[30px] leading-tight text-c2b-green">Le menu de la semaine</h2>
          <p className="mt-2 text-[15px] text-c2b-muted">Un nouveau menu chaque semaine. Midi, soir ou les deux : tu prends ce que tu veux.</p>
        </div>
        <MenuSemaine lundiMenu={lundiMenu} />

        <div className="rounded-3xl bg-white p-6 shadow-sm">
          <h3 className="font-serif text-2xl text-c2b-green">Comment ça marche</h3>
          <ol className="mt-4 space-y-3">
            {[
              "Tu crées ton espace ci-dessous (30 secondes).",
              "Tu arrives sur ton lien perso et tu coches tes repas.",
              "On cuisine le matin et on te livre pour le déjeuner.",
            ].map((t, i) => (
              <li key={t} className="flex items-start gap-3 text-[15px]">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-c2b-green text-[13px] font-bold text-white">{i + 1}</span>
                <span className="pt-0.5">{t}</span>
              </li>
            ))}
          </ol>
          <div className="mt-5 grid grid-cols-2 gap-3 text-center">
            <div className="rounded-2xl bg-c2b-cream p-3">
              <div className="font-serif text-3xl text-c2b-gold">{prix1} DH</div>
              <div className="text-[12px] text-c2b-muted">le repas · midi ou soir</div>
            </div>
            <div className="rounded-2xl bg-c2b-cream p-3">
              <div className="font-serif text-3xl text-c2b-gold">{prix2} DH</div>
              <div className="text-[12px] text-c2b-muted">le repas · midi + soir</div>
            </div>
          </div>
          <p className="mt-3 text-center text-[12px] text-c2b-muted">Livraison selon ton quartier · commande modifiable jusqu&apos;à la veille 22 h</p>
        </div>

        {fin ? (
          <Fin
            titre={fin.existe ? "Tu as déjà ton espace !" : `C'est parti, ${v.prenom.trim()} !`}
            texte={fin.existe ? "On t'envoie ton lien sur WhatsApp dans un instant." : "Ton espace est prêt, on t'y emmène…"}
            lien={fin.lien}
          />
        ) : (
          <form onSubmit={envoyer} className="rounded-3xl bg-c2b-green p-6 text-white">
            <h3 className="font-serif text-2xl">Crée ton espace</h3>
            <p className="mt-1 text-[14px] text-white/75">Puis choisis tes repas directement.</p>
            <div className="mt-5">
              <ChampsContact v={v} set={(k, val) => setV((x) => ({ ...x, [k]: val }))} />
            </div>
            <input className="hidden" tabIndex={-1} autoComplete="off" value={piege} onChange={(e) => setPiege(e.target.value)} aria-hidden />
            {erreur && <p className="mt-3 rounded-xl bg-red-500/20 px-3 py-2 text-[14px] text-red-100">{erreur}</p>}
            <button disabled={envoi} className="btn-gold mt-5 w-full py-4 text-base">
              {envoi ? "Un instant…" : "Commander mes repas →"}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}

function Pastilles({ options, valeur, choisir, libelles }: { options: readonly string[]; valeur: string | string[]; choisir: (o: string) => void; libelles?: Record<string, string> }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const actif = Array.isArray(valeur) ? valeur.includes(o) : valeur === o;
        return (
          <button
            type="button"
            key={o}
            onClick={() => choisir(o)}
            className={`rounded-full border-2 px-4 py-2 text-[14px] font-semibold transition ${actif ? "border-c2b-green bg-c2b-green text-white" : "border-c2b-cream-2 bg-white text-c2b-green"}`}
          >
            {actif ? "✓ " : ""}
            {libelles?.[o] ?? o}
          </button>
        );
      })}
    </div>
  );
}

function Question({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-2 text-[14px] font-bold text-c2b-green">{titre}</div>
      {children}
    </div>
  );
}

const ETAPES = ["Toi", "Objectif", "Activité", "Assiette", "Contact"];

function Objectif({ ambassadeur, lundiMenu }: { ambassadeur: Props["ambassadeur"]; lundiMenu: string | null }) {
  const [etape, setEtape] = useState(0);
  const [r, setR] = useState({
    sexe: "",
    age: "",
    taille: "",
    poids: "",
    obj: [] as string[],
    objTexte: "",
    seances: "",
    sport: "",
    duree: "",
    job: "",
    repas: "",
    grigno: "",
    allergies: "",
    refuses: "",
    preferes: "",
    email: "",
  });
  const [v, setV] = useState({ prenom: "", nom: "", indicatif: "+212", tel: "", quartier: "" });
  const [erreur, setErreur] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [fin, setFin] = useState<{ lien?: string; existe?: boolean; bilan?: { calories: number; proteines: number } | null } | null>(null);
  const haut = useRef<HTMLDivElement>(null);

  const maj = (k: keyof typeof r, val: string) => setR((x) => ({ ...x, [k]: val }));
  const basculer = (o: string) => setR((x) => ({ ...x, obj: x.obj.includes(o) ? x.obj.filter((y) => y !== o) : [...x.obj, o] }));
  const nombre = (t: string) => parseFloat(t.replace(",", "."));

  function verifier(): string {
    if (etape === 0) {
      if (!r.sexe) return "Choisis Homme ou Femme.";
      const a = nombre(r.age), t = nombre(r.taille), p = nombre(r.poids);
      if (!(a >= 16 && a <= 80)) return "Âge entre 16 et 80 ans.";
      if (!(t >= 130 && t <= 220)) return "Taille en centimètres (ex. 175).";
      if (!(p >= 35 && p <= 250)) return "Poids en kilos (ex. 72).";
    }
    if (etape === 1 && !r.obj.length) return "Choisis au moins un objectif.";
    if (etape === 2 && (!r.seances || !r.job)) return "Indique tes séances de sport et ton activité au travail.";
    if (etape === 3 && !r.repas) return "Combien de repas par jour ?";
    return "";
  }

  function suivant() {
    const e = verifier();
    setErreur(e);
    if (e) return;
    setEtape((x) => x + 1);
    setTimeout(() => haut.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 30);
  }

  async function envoyer() {
    setErreur("");
    const c = verifierContact(v);
    if ("erreur" in c) return setErreur(c.erreur ?? "");
    setEnvoi(true);
    try {
      const res = await fetch("/api/questionnaire", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nom: `${v.prenom.trim()} ${v.nom.trim()}`,
          email: r.email,
          tel: c.numero,
          quartier: v.quartier,
          age: r.age,
          sexe: r.sexe,
          taille: r.taille,
          poids: r.poids,
          objectif: r.obj.join(", "),
          objTexte: r.objTexte,
          seances: r.seances,
          sport: r.sport,
          duree: r.duree,
          job: r.job,
          repas: r.repas,
          grigno: r.grigno || "—",
          allergies: r.allergies,
          refuses: r.refuses,
          preferes: r.preferes,
          commander: true,
          ambassadeur: ambassadeur?.code,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.erreur || "Envoi impossible, réessaie.");
      setFin({ lien: d.lien, existe: d.existe, bilan: d.bilan });
      setTimeout(() => haut.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 30);
    } catch (err) {
      setErreur(err instanceof Error ? err.message : "Envoi impossible, réessaie.");
    } finally {
      setEnvoi(false);
    }
  }

  if (fin)
    return (
      <section ref={haut} className="scroll-mt-4 px-4 pb-12">
        <div className="mx-auto max-w-xl space-y-6">
          <div className="rounded-3xl bg-c2b-green p-7 text-center text-white">
            <div className="text-5xl">💪</div>
            <h3 className="mt-3 font-serif text-[28px] leading-tight">Ton bilan est prêt, {v.prenom.trim()} !</h3>
            {fin.bilan && (
              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-white/10 p-4">
                  <div className="font-serif text-4xl text-c2b-gold">{fin.bilan.calories}</div>
                  <div className="text-[12px] text-white/70">kcal par jour</div>
                </div>
                <div className="rounded-2xl bg-white/10 p-4">
                  <div className="font-serif text-4xl text-c2b-gold">{fin.bilan.proteines} g</div>
                  <div className="text-[12px] text-white/70">de protéines par jour</div>
                </div>
              </div>
            )}
            <p className="mt-5 text-[15px] text-white/80">
              {fin.existe
                ? "Tu as déjà ton espace : on t'envoie ton lien sur WhatsApp dans un instant, avec tes repas adaptés."
                : "Tes repas sont adaptés à ton bilan. Il ne te reste qu'à les choisir."}
            </p>
            {fin.lien && (
              <a href={fin.lien} className="btn-gold mt-6 w-full py-4 text-base">
                Choisir mes repas →
              </a>
            )}
          </div>
          <div>
            <h3 className="mb-3 font-serif text-2xl text-c2b-green">Le menu de la semaine</h3>
            <MenuSemaine lundiMenu={lundiMenu} />
          </div>
        </div>
      </section>
    );

  return (
    <section ref={haut} className="scroll-mt-4 px-4 pb-12">
      <div className="mx-auto max-w-xl">
        <span className="lbl">💪 Bilan gratuit · 3 minutes</span>
        <h2 className="mt-2 font-serif text-[30px] leading-tight text-c2b-green">Tes repas, calculés pour toi.</h2>

        {/* Progression */}
        <div className="mt-5 flex gap-1.5">
          {ETAPES.map((e, i) => (
            <div key={e} className="flex-1">
              <div className={`h-1.5 rounded-full ${i <= etape ? "bg-c2b-gold" : "bg-c2b-cream-2"}`} />
              <div className={`mt-1 text-center text-[11px] font-semibold ${i === etape ? "text-c2b-green" : "text-c2b-muted"}`}>{e}</div>
            </div>
          ))}
        </div>

        <div className="mt-5 space-y-5 rounded-3xl bg-white p-6 shadow-sm">
          {etape === 0 && (
            <>
              <Question titre="Tu es…">
                <Pastilles options={["Homme", "Femme"]} valeur={r.sexe} choisir={(o) => maj("sexe", o)} />
              </Question>
              <div className="grid grid-cols-3 gap-3">
                <Question titre="Âge">
                  <input className="champ" inputMode="numeric" placeholder="30" value={r.age} onChange={(e) => maj("age", e.target.value)} />
                </Question>
                <Question titre="Taille (cm)">
                  <input className="champ" inputMode="numeric" placeholder="175" value={r.taille} onChange={(e) => maj("taille", e.target.value)} />
                </Question>
                <Question titre="Poids (kg)">
                  <input className="champ" inputMode="decimal" placeholder="72" value={r.poids} onChange={(e) => maj("poids", e.target.value)} />
                </Question>
              </div>
            </>
          )}
          {etape === 1 && (
            <>
              <Question titre="Ton objectif (plusieurs choix possibles)">
                <Pastilles options={OBJECTIFS} valeur={r.obj} choisir={basculer} />
              </Question>
              <Question titre="En quelques mots (facultatif)">
                <textarea className="champ min-h-[80px]" placeholder="Ex. perdre 5 kg avant l'été" value={r.objTexte} onChange={(e) => maj("objTexte", e.target.value)} />
              </Question>
            </>
          )}
          {etape === 2 && (
            <>
              <Question titre="Séances de sport par semaine">
                <Pastilles options={SEANCES} valeur={r.seances} choisir={(o) => maj("seances", o)} libelles={LIB_SEANCES} />
              </Question>
              {r.seances && r.seances !== "0" && (
                <>
                  <Question titre="Quel sport ? (facultatif)">
                    <input className="champ" placeholder="Musculation, padel, course…" value={r.sport} onChange={(e) => maj("sport", e.target.value)} />
                  </Question>
                  <Question titre="Durée d'une séance">
                    <Pastilles options={DUREES} valeur={r.duree} choisir={(o) => maj("duree", o)} />
                  </Question>
                </>
              )}
              <Question titre="Au travail, tu es plutôt…">
                <Pastilles options={METIERS} valeur={r.job} choisir={(o) => maj("job", o)} />
              </Question>
            </>
          )}
          {etape === 3 && (
            <>
              <Question titre="Repas par jour">
                <Pastilles options={NB_REPAS} valeur={r.repas} choisir={(o) => maj("repas", o)} />
              </Question>
              <Question titre="Tu grignotes… (facultatif)">
                <Pastilles options={GRIGNOTAGE} valeur={r.grigno} choisir={(o) => maj("grigno", o)} />
              </Question>
              <Question titre="Allergies ou intolérances">
                <input className="champ" placeholder="Aucune, lactose, fruits à coque…" value={r.allergies} onChange={(e) => maj("allergies", e.target.value)} />
              </Question>
              <Question titre="Aliments que tu n'aimes pas">
                <input className="champ" placeholder="Ex. poisson, champignons…" value={r.refuses} onChange={(e) => maj("refuses", e.target.value)} />
              </Question>
            </>
          )}
          {etape === 4 && (
            <>
              <p className="text-[15px] text-c2b-muted">Dernière étape : on crée ton espace pour que tu puisses commander tout de suite.</p>
              <ChampsContact v={v} set={(k, val) => setV((x) => ({ ...x, [k]: val }))} />
              <input className="champ" type="email" placeholder="Email (facultatif)" value={r.email} onChange={(e) => maj("email", e.target.value)} />
            </>
          )}

          {erreur && <p className="rounded-xl bg-red-50 px-3 py-2 text-[14px] text-red-700">{erreur}</p>}

          <div className="flex gap-3 pt-1">
            {etape > 0 && (
              <button type="button" onClick={() => { setErreur(""); setEtape((x) => x - 1); }} className="btn-secondary px-5">
                ←
              </button>
            )}
            {etape < ETAPES.length - 1 ? (
              <button type="button" onClick={suivant} className="btn-primary flex-1 py-4">
                Continuer →
              </button>
            ) : (
              <button type="button" onClick={envoyer} disabled={envoi} className="btn-gold flex-1 py-4">
                {envoi ? "Calcul en cours…" : "Voir mon bilan et commander →"}
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
