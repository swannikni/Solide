"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, MapPin } from "lucide-react";
import { Logo } from "@/components/Logo";
import { REPAS_LIVRAISON_OFFERTE, ZONES, debutAVenir, prixZone, encoreModifiable, lundiDe, prixDemande, zoneDuQuartier, type Conditions, type RepasChoisi, type Service } from "@/lib/ma-semaine";
import type { Tarifs } from "@/lib/paiements";
import { prixCollation, type Collation, type CollationChoisie } from "@/lib/collations";
import type { Entreprise } from "@/lib/ticket-pdf";
import { fermetureProche, jourLongFr } from "@/lib/fermetures";
import { dateDuJour } from "@/lib/dates";

export interface SemaineOuverte {
  lundi: string;
  jours: { date: string; modifiable: boolean; ferme?: string | null; midi: string | null; soir: string | null; collations: boolean }[];
  prevus: RepasChoisi[]; // déjà au planning de la cuisine
  enAttente: RepasChoisi[] | null; // première commande en attente de validation
  collationsPrevues: CollationChoisie[];
  collationsEnAttente: CollationChoisie[] | null;
}

export interface SemaineCompte {
  lundi: string;
  repas: RepasChoisi[];
  collations: CollationChoisie[];
  montant: number | null; // montant enregistré par Chef2Box (sinon estimé)
  recu: number;
}

type Onglet = "bilan" | "commander" | "avenir" | "payer" | "fiche" | "historique";

// Bilan du questionnaire (besoins du jour, palier de repas conseillé).
export interface BilanClient {
  date: string;
  calories: number;
  proteines: number | null;
  glucides: number | null;
  lipides: number | null;
  palier: "P1" | "P2" | "P3" | null;
  objectifs: string[];
}
// Pourcentage arrondi à la dizaine supérieure (27 → 30, 58 → 60), 100 au plus.
const dizaineSup = (v: number) => Math.min(100, Math.ceil(v / 10) * 10);
const REPAS_PALIER = { P1: { kcal: 800, texte: "800 kcal" }, P2: { kcal: 690, texte: "680-700 kcal" }, P3: { kcal: 575, texte: "550-600 kcal" } };

const ONGLETS: { cle: Onglet; libelle: string }[] = [
  { cle: "bilan", libelle: "📊 Mon bilan" },
  { cle: "commander", libelle: "🛒 Commander" },
  { cle: "avenir", libelle: "📅 À venir" },
  { cle: "historique", libelle: "🧾 Mes commandes" },
  { cle: "payer", libelle: "💳 À payer" },
  { cle: "fiche", libelle: "👤 Ma fiche" },
];
// Numéro WhatsApp : 9 à 15 chiffres (06…, +212…, +33…).
const whatsappValide = (t: string) => {
  const n = t.replace(/[^\d]/g, "");
  return n.length >= 9 && n.length <= 15;
};

const SERVICES: { cle: Service; libelle: string; icone: string; allume: string }[] = [
  { cle: "dejeuner", libelle: "Repas 1", icone: "1️⃣", allume: "bg-amber-400 text-amber-950 border-amber-400" },
  { cle: "diner", libelle: "Repas 2", icone: "2️⃣", allume: "bg-indigo-500 text-white border-indigo-500" },
];
const jourLong = (date: string) =>
  new Date(`${date}T12:00:00Z`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "short", timeZone: "UTC" });
const jourCourt = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" });
const cle = (r: RepasChoisi) => `${r.date}|${r.service}`;
const versRepas = (k: string): RepasChoisi => ({ date: k.slice(0, 10), service: k.slice(11) as Service });
// Collations dans la même sélection : « AAAA-MM-JJ|col:c1 ».
const cleCol = (c: CollationChoisie) => `${c.date}|col:${c.collation}`;
const estCol = (k: string) => k.slice(10, 15) === "|col:";
const versCol = (k: string): CollationChoisie => ({ date: k.slice(0, 10), collation: k.slice(15) });
const choixInitial = (s: SemaineOuverte) => [
  ...new Set([...(s.enAttente ?? s.prevus).map(cle), ...(s.enAttente ? (s.collationsEnAttente ?? []) : s.collationsPrevues).map(cleCol)]),
];

export function MonEspaceClient({
  jeton,
  prenom,
  aujourdhui,
  connu,
  catalogue = [],
  plats = {},
  entreprise = null,
  ficheId = "",
  nom = "",
  fiche,
  semainesOuvertes,
  semainesCompte,
  tarifs,
  conditions = {},
  imageMenu = null,
  bilan = null,
  vueAdmin = false,
}: {
  jeton: string;
  prenom: string;
  aujourdhui: string;
  connu: boolean;
  catalogue?: Collation[]; // collations proposées
  plats?: Record<string, { midi: string | null; soir: string | null }>; // plats de chaque jour
  entreprise?: Entreprise | null; // mentions légales (facture)
  ficheId?: string;
  nom?: string;
  fiche: { allergies: string; refus: string; note: string; quartier: string; adresse: string; lien: string; telephone: string };
  semainesOuvertes: SemaineOuverte[];
  semainesCompte: SemaineCompte[];
  tarifs: Tarifs;
  conditions?: Conditions; // remise, livraison offerte (fiche du client)
  imageMenu?: string | null; // image du menu de la semaine
  bilan?: BilanClient | null; // son bilan du questionnaire
  vueAdmin?: boolean; // ouvert par l'admin (barre de retour)
}) {
  const router = useRouter();
  // Nouveau venu avec un bilan : il découvre d'abord son bilan.
  const fermeture = fermetureProche(dateDuJour());
  const [onglet, setOnglet] = useState<Onglet>(bilan && !connu ? "bilan" : "commander");
  const [lundi, setLundi] = useState(semainesOuvertes[0]?.lundi ?? "");
  // Sélection par semaine : ce qui est prévu (ou en attente), modifiable.
  const [choix, setChoix] = useState<Record<string, string[]>>(() =>
    Object.fromEntries(semainesOuvertes.map((s) => [s.lundi, choixInitial(s)]))
  );
  const [form, setForm] = useState({
    allergies: fiche.allergies,
    refus: fiche.refus,
    note: fiche.note,
    quartier: fiche.quartier,
    adresse: fiche.adresse,
    lien: fiche.lien,
    telephone: fiche.telephone,
  });
  const [enCours, setEnCours] = useState("");
  const [message, setMessage] = useState<{ texte: string; ok: boolean } | null>(null);

  // Semaine déjà commandée : résumé « validée », la grille revient avec « Modifier ».
  const [modifie, setModifie] = useState<Record<string, boolean>>({});

  const zone = form.quartier ? zoneDuQuartier(form.quartier) : null;
  const semaine = semainesOuvertes.find((s) => s.lundi === lundi);
  const recap = !!semaine && (semaine.prevus.length > 0 || semaine.collationsPrevues.length > 0 || !!semaine.enAttente) && !modifie[lundi];
  const peutModifier = !!semaine?.jours.some((j) => j.modifiable);
  const coches = choix[lundi] ?? [];
  const repasSemaine = coches.filter((k) => !estCol(k)).map(versRepas);
  const collationsSemaine = coches.filter(estCol).map(versCol);
  const prix = prixDemande(repasSemaine, zone, tarifs, conditions, collationsSemaine);
  const nomCollation = (id: string) => catalogue.find((c) => c.id === id)?.nom ?? "Collation";
  const livraisonNormale = (prixZone(zone) ?? 0) * prix.jours;
  const economie = prix.brut - prix.prixRepas + (prix.prixLivraison === 0 ? livraisonNormale : 0);
  const lundiActuel = lundiDe(aujourdhui);

  async function appeler(corps: object, cleEnCours: string) {
    setEnCours(cleEnCours);
    setMessage(null);
    try {
      const r = await fetch("/api/ma-semaine", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jeton, ...corps }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) {
        setMessage({ texte: d.erreur ?? "Action impossible, réessayez.", ok: false });
        return null;
      }
      return d as { ok: true; aValider?: boolean };
    } catch {
      setMessage({ texte: "Pas de connexion, réessayez.", ok: false });
      return null;
    } finally {
      setEnCours("");
    }
  }

  async function commander() {
    if (!semaine) return;
    if (coches.length === 0 && semaine.prevus.length === 0 && semaine.collationsPrevues.length === 0)
      return setMessage({ texte: "Choisissez au moins un repas ou une collation.", ok: false });
    if (!zone) return setMessage({ texte: "Choisissez votre quartier de livraison.", ok: false });
    if (!whatsappValide(form.telephone)) return setMessage({ texte: "Indiquez votre numéro WhatsApp (obligatoire).", ok: false });
    const modifiables = new Set(semaine.jours.filter((j) => j.modifiable).map((j) => j.date));
    const d = await appeler(
      {
        action: "commander",
        semaine: lundi,
        repas: repasSemaine.filter((r) => modifiables.has(r.date)),
        collations: collationsSemaine.filter((c) => modifiables.has(c.date)),
        quartier: form.quartier, adresse: form.adresse, lien: form.lien, telephone: form.telephone },
      "commander"
    );
    if (!d) return;
    setModifie((m) => ({ ...m, [lundi]: false }));
    window.scrollTo({ top: 0, behavior: "smooth" });
    setMessage({
      texte: d.aValider
        ? "Commande envoyée ✓ Chef2Box confirme votre première commande sur WhatsApp."
        : "Commande enregistrée ✓ C'est en cuisine. Modifiable jusqu'à la veille 22 h.",
      ok: true,
    });
    router.refresh();
  }

  async function annuler(r: RepasChoisi) {
    if (!window.confirm(`Annuler le repas du ${jourLong(r.date)} (${r.service === "dejeuner" ? "repas 1" : "repas 2"}) ?`)) return;
    const d = await appeler({ action: "annuler", date: r.date, service: r.service }, cle(r));
    if (!d) return;
    setChoix((c) => {
      const l = lundiDe(r.date);
      return { ...c, [l]: (c[l] ?? []).filter((k) => k !== cle(r)) };
    });
    setMessage({ texte: "Repas annulé ✓", ok: true });
    router.refresh();
  }

  async function annulerCollation(c: CollationChoisie) {
    if (!window.confirm(`Annuler la collation du ${jourLong(c.date)} (${nomCollation(c.collation)}) ?`)) return;
    const d = await appeler({ action: "annulerCollation", date: c.date, collation: c.collation }, cleCol(c));
    if (!d) return;
    setChoix((x) => {
      const l = lundiDe(c.date);
      return { ...x, [l]: (x[l] ?? []).filter((k) => k !== cleCol(c)) };
    });
    setMessage({ texte: "Collation annulée ✓", ok: true });
    router.refresh();
  }

  async function enregistrerFiche() {
    if (!whatsappValide(form.telephone)) return setMessage({ texte: "Indiquez votre numéro WhatsApp (obligatoire).", ok: false });
    const d = await appeler({ action: "fiche", ...form }, "fiche");
    if (d) setMessage({ texte: "Fiche enregistrée ✓", ok: true });
  }

  // ---- Données dérivées ----
  const tousPrevus = semainesCompte.flatMap((s) => s.repas);
  const enAttente = semainesOuvertes.flatMap((s) => s.enAttente ?? []);
  const depuis = debutAVenir() > aujourdhui ? debutAVenir() : aujourdhui;
  const aVenir = [...tousPrevus, ...enAttente.filter((r) => !tousPrevus.some((p) => cle(p) === cle(r)))].filter((r) => r.date >= depuis).sort((a, b) =>
    cle(a).localeCompare(cle(b))
  );
  const platDe = (r: RepasChoisi) => {
    const j = semainesOuvertes.flatMap((s) => s.jours).find((x) => x.date === r.date);
    return r.service === "dejeuner" ? j?.midi : j?.soir;
  };
  const montantDe = (s: SemaineCompte) => {
    if (s.montant != null) return s.montant;
    const p = prixDemande(s.repas, zone, tarifs, conditions, s.collations);
    return p.total ?? p.prixRepas;
  };
  const aPayer = semainesCompte.filter((s) => s.repas.length + s.collations.length > 0 && montantDe(s) - s.recu > 0);
  // Collations à venir (annulables jusqu'à la veille 22 h).
  const collationsAVenir = [
    ...semainesCompte.flatMap((s) => s.collations),
    ...semainesOuvertes.flatMap((s) => (s.enAttente ? (s.collationsEnAttente ?? []) : [])),
  ]
    .filter((c, i, l) => c.date >= depuis && l.findIndex((x) => cleCol(x) === cleCol(c)) === i)
    .sort((a, b) => cleCol(a).localeCompare(cleCol(b)));
  const totalDu = aPayer.reduce((t, s) => t + (montantDe(s) - s.recu), 0);
  // Mes commandes : semaines passées (et en cours), la plus récente d'abord.
  const historique = semainesCompte.filter((s) => s.lundi <= lundiActuel && s.repas.length + s.collations.length > 0);
  const [semaineOuverte, setSemaineOuverte] = useState<string | null>(null);
  const lignesDe = (s: SemaineCompte) => [
    ...s.repas.map((r) => ({
      date: r.date,
      libelle: `${r.service === "dejeuner" ? "Repas 1" : "Repas 2"}${plats[r.date]?.[r.service === "dejeuner" ? "midi" : "soir"] ? ` · ${plats[r.date]![r.service === "dejeuner" ? "midi" : "soir"]}` : ""}`,
      ordre: r.service === "dejeuner" ? 0 : 1,
    })),
    ...s.collations.map((c) => ({ date: c.date, libelle: `Collation · ${nomCollation(c.collation)}`, ordre: 2 })),
  ].sort((a, b) => a.date.localeCompare(b.date) || a.ordre - b.ordre);

  // Ticket PDF d'une semaine (partager → enregistrer / imprimer / envoyer).
  async function ticket(s: SemaineCompte) {
    setEnCours(`ticket-${s.lundi}`);
    try {
      const [{ jsPDF }, { genererTicketPdf }] = await Promise.all([import("jspdf"), import("@/lib/ticket-pdf")]);
      const logo = await new Promise<{ data: string; ratio: number } | null>((ok) => {
        const image = new Image();
        image.onload = () => {
          const canvas = document.createElement("canvas");
          canvas.width = image.naturalWidth;
          canvas.height = image.naturalHeight;
          canvas.getContext("2d")?.drawImage(image, 0, 0);
          ok({ data: canvas.toDataURL("image/png"), ratio: image.naturalWidth / image.naturalHeight });
        };
        image.onerror = () => ok(null);
        image.src = "/logo-fiche.png";
      });
      const p = prixDemande(s.repas, zone, tarifs, conditions, s.collations);
      const calcule = p.total ?? p.prixRepas;
      const total = s.montant ?? calcule;
      const blob = genererTicketPdf(jsPDF, {
        numero: `C2B-${s.lundi.replace(/-/g, "")}-${ficheId.slice(0, 4).toUpperCase()}`,
        client: nom || prenom,
        telephone: form.telephone,
        semaine: s.lundi,
        lignes: lignesDe(s),
        repas: { jours1: p.jours1, jours2: p.jours2, prix: p.brutRepas },
        collations: { nombre: p.nbCollations, prix: p.brutCollations },
        remise: p.remise,
        remiseMontant: p.brut - p.prixRepas,
        livraison: p.prixLivraison,
        livraisonOfferte: !!conditions.livraisonOfferte || p.livraisonGratuite,
        ajustement: s.montant != null ? s.montant - calcule : 0,
        total,
        recu: s.recu,
        entreprise,
        logo,
      });
      const fichier = new File([blob], `chef2box-${s.lundi}.pdf`, { type: "application/pdf" });
      if (navigator.canShare?.({ files: [fichier] })) {
        try {
          await navigator.share({ files: [fichier], title: `Chef2Box · semaine du ${jourCourt(s.lundi)}` });
          return;
        } catch (e) {
          if ((e as Error).name === "AbortError") return;
        }
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fichier.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
    } catch {
      setMessage({ texte: "Ticket impossible pour l'instant, réessayez.", ok: false });
    } finally {
      setEnCours("");
    }
  }

  const champ = (nom: "allergies" | "refus" | "note", libelle: string, aide: string) => (
    <label className="block text-xs font-bold text-c2b-muted">
      {libelle}
      <input
        value={form[nom]}
        onChange={(e) => setForm({ ...form, [nom]: e.target.value })}
        placeholder={aide}
        maxLength={nom === "note" ? 200 : 300}
        className="champ mt-1 py-2.5 text-sm font-normal"
      />
    </label>
  );
  const livraison = (
    <section className="carte p-4 space-y-3">
      <h2 className="font-bold text-c2b-green">Livraison</h2>
      <label className="block text-xs font-bold text-c2b-muted">
        Numéro WhatsApp <span className="text-red-600">*</span>
        <input
          value={form.telephone}
          onChange={(e) => setForm({ ...form, telephone: e.target.value })}
          placeholder="Ex : 06 12 34 56 78"
          inputMode="tel"
          autoComplete="tel"
          maxLength={30}
          className={`champ mt-1 py-2.5 text-sm font-normal ${form.telephone && !whatsappValide(form.telephone) ? "border-red-400" : ""}`}
        />
        <span className="mt-1 block font-normal">Obligatoire : pour confirmer votre commande et prévenir le livreur.</span>
      </label>
      <label className="block text-xs font-bold text-c2b-muted">
        Quartier
        <select value={form.quartier} onChange={(e) => setForm({ ...form, quartier: e.target.value })} className="champ mt-1 py-2.5 text-sm font-normal">
          <option value="">Choisir votre quartier…</option>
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
      </label>
      {zone !== "retrait" && (
        <>
          <label className="block text-xs font-bold text-c2b-muted">
            Adresse (rue, résidence, étage, repère…)
            <input
              value={form.adresse}
              onChange={(e) => setForm({ ...form, adresse: e.target.value })}
              placeholder="Ex : résidence, étage, bureau…"
              maxLength={200}
              className="champ mt-1 py-2.5 text-sm font-normal"
            />
          </label>
          <label className="block text-xs font-bold text-c2b-muted">
            <span className="flex items-center gap-1">
              <MapPin size={13} /> Lien Google Maps (facultatif)
            </span>
            <input
              value={form.lien}
              onChange={(e) => setForm({ ...form, lien: e.target.value })}
              placeholder="Collez le lien de votre position"
              inputMode="url"
              maxLength={300}
              className="champ mt-1 py-2.5 text-sm font-normal"
            />
            <span className="mt-1 block font-normal">Dans Google Maps : touchez votre position → Partager → Copier le lien.</span>
          </label>
        </>
      )}
    </section>
  );

  return (
    <main className="mx-auto max-w-md px-4 pb-16 pt-6 space-y-5">
      {vueAdmin && (
        <div className="sticky top-0 z-20 -mx-4 flex items-center gap-2 bg-c2b-green px-4 py-2.5 text-sm text-c2b-cream" style={{ paddingTop: "max(0.625rem, env(safe-area-inset-top))" }}>
          <button
            onClick={() => (window.history.length > 1 ? window.history.back() : window.location.assign("/admin/envoi"))}
            className="font-bold"
          >
            ← Retour à l&apos;admin
          </button>
          <span className="ml-auto text-xs text-c2b-cream/70">Vue admin : ce que voit {prenom}</span>
        </div>
      )}
      <header className="space-y-2">
        <Logo className="h-12 w-auto" />
        <h1 className="titre text-[30px] leading-tight">
          Bonjour <em>{prenom}</em> 👋
        </h1>
        <p className="text-sm text-c2b-muted">Votre espace Chef2Box : commandez, modifiez jusqu&apos;à la veille 22 h, suivez vos paiements.</p>
      </header>

      <nav className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1">
        {ONGLETS.filter((o) => o.cle !== "bilan" || bilan).map((o) => (
          <button
            key={o.cle}
            onClick={() => {
              setOnglet(o.cle);
              setMessage(null);
            }}
            className={`flex-shrink-0 rounded-full px-3.5 py-2 text-xs font-bold ${
              onglet === o.cle ? "bg-c2b-green text-c2b-cream" : "bg-white border border-c2b-green/15 text-c2b-green"
            }`}
          >
            {o.libelle}
            {o.cle === "avenir" && aVenir.length > 0 && ` (${aVenir.length})`}
          </button>
        ))}
      </nav>

      {message && (
        <p className={`rounded-xl px-3 py-2.5 text-sm font-semibold ${message.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>{message.texte}</p>
      )}

      {/* ---- Mon bilan ---- */}
      {onglet === "bilan" && bilan && (
        <section className="space-y-3">
          <div className="carte space-y-3 p-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wide text-c2b-gold">Ton bilan Chef2Box</p>
              <p className="text-xs text-c2b-muted">
                Calculé le {new Date(`${bilan.date}T12:00:00Z`).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })} selon
                ton profil et ton objectif.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[
                ["🔥 Calories / jour", `${bilan.calories} kcal`],
                ["💪 Protéines", bilan.proteines != null ? `${bilan.proteines} g` : "—"],
                ["🍚 Glucides", bilan.glucides != null ? `${bilan.glucides} g` : "—"],
                ["🥑 Lipides", bilan.lipides != null ? `${bilan.lipides} g` : "—"],
              ].map(([l, v]) => (
                <div key={l} className="rounded-xl bg-c2b-cream px-3 py-2.5">
                  <p className="text-[11px] font-semibold text-c2b-muted">{l}</p>
                  <p className="font-serif text-xl text-c2b-green">{v}</p>
                </div>
              ))}
            </div>
            {bilan.objectifs.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {bilan.objectifs.map((o) => (
                  <span key={o} className="rounded-full bg-c2b-gold/15 px-2.5 py-1 text-xs font-bold text-c2b-green">
                    🎯 {o}
                  </span>
                ))}
              </div>
            )}
          </div>
          {bilan.palier && (
            <div className="rounded-2xl bg-c2b-green p-4 text-c2b-cream">
              <p className="text-xs font-bold uppercase tracking-wide text-c2b-gold">Ton repas Chef2Box</p>
              <p className="mt-1 font-serif text-2xl">
                Palier {bilan.palier.slice(1)} · {REPAS_PALIER[bilan.palier].texte}
              </p>
              <p className="mt-1 text-sm text-c2b-cream/85">
                Chaque repas est préparé à ta portion : environ {dizaineSup((REPAS_PALIER[bilan.palier].kcal / bilan.calories) * 100)} % de tes besoins
                du jour. Avec midi + soir, environ {dizaineSup(((REPAS_PALIER[bilan.palier].kcal * 2) / bilan.calories) * 100)} %.
              </p>
            </div>
          )}
          <button onClick={() => setOnglet("commander")} className="btn-primary w-full py-3.5 text-base">
            Voir le menu et commander →
          </button>
        </section>
      )}

      {/* Fermeture proche ou en cours : annonce en haut de l'onglet Commander. */}
      {onglet === "commander" && fermeture && (
        <section className="carte border-2 border-c2b-gold/40 p-4 text-sm leading-relaxed text-c2b-green">
          <p className="font-bold">📅 Fermeture annuelle</p>
          <p className="mt-1">
            La cuisine {fermeture.enCours ? "est" : "sera"} fermée du {jourLongFr(fermeture.debut)} au {jourLongFr(fermeture.fin)}.
            {!fermeture.enCours && <> Les commandes restent ouvertes jusqu&apos;au <b>{jourLongFr(fermeture.dernierJour)}</b> inclus (la veille avant 22 h).</>}{" "}
            Reprise des livraisons le <b>{jourLongFr(fermeture.reprise)}</b>.
          </p>
        </section>
      )}

      {/* Image du menu de la semaine (déposée par Chef2Box). */}
      {onglet === "commander" && imageMenu && (
        <details className="carte overflow-hidden" open>
          <summary className="cursor-pointer px-4 py-3 text-sm font-bold text-c2b-green">📷 Le menu de la semaine</summary>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={imageMenu} alt="Menu Chef2Box de la semaine" className="w-full" />
        </details>
      )}

      {/* ---- Commander ---- */}
      {onglet === "commander" &&
        (!semaine ? (
          <p className="carte p-5 text-center text-sm text-c2b-muted">Aucune semaine ouverte pour le moment.</p>
        ) : (
          <>
            {semainesOuvertes.length > 1 && (
              <div className="flex gap-1.5">
                {semainesOuvertes.map((s) => (
                  <button
                    key={s.lundi}
                    onClick={() => setLundi(s.lundi)}
                    className={`flex-1 rounded-full px-2 py-2 text-xs font-bold ${
                      s.lundi === lundi ? "bg-c2b-green text-c2b-cream" : "bg-white border border-c2b-green/15 text-c2b-green"
                    }`}
                  >
                    Sem. du {jourCourt(s.lundi)}
                  </button>
                ))}
              </div>
            )}
            {recap && (
              <section
                className={`rounded-2xl p-4 text-center ${semaine.enAttente ? "bg-c2b-gold/20 text-c2b-green" : "bg-emerald-600 text-white"}`}
              >
                <p className="text-3xl">{semaine.enAttente ? "⏳" : "✅"}</p>
                <p className="mt-1 text-lg font-bold">{semaine.enAttente ? "Commande envoyée" : "Commande validée"}</p>
                <p className={`mt-0.5 text-sm ${semaine.enAttente ? "text-c2b-green/80" : "text-white/90"}`}>
                  {semaine.enAttente
                    ? "Chef2Box la confirme sur WhatsApp."
                    : "C'est en cuisine. Modifiable jusqu'à la veille 22 h de chaque repas."}
                </p>
              </section>
            )}
            {recap && (
              <ul className="space-y-1.5">
                {semaine.jours
                  .filter((j) => SERVICES.some((s) => coches.includes(`${j.date}|${s.cle}`)) || coches.some((k) => estCol(k) && k.startsWith(j.date)))
                  .map((j) => (
                    <li key={j.date} className="carte flex items-center justify-between gap-2 px-3 py-2.5">
                      <span className="text-sm font-bold text-c2b-green first-letter:uppercase">{jourLong(j.date)}</span>
                      <span className="flex gap-1.5">
                        {SERVICES.filter((s) => coches.includes(`${j.date}|${s.cle}`)).map((s) => (
                          <span key={s.cle} className={`rounded-full px-2.5 py-1 text-xs font-bold ${s.allume}`}>
                            {s.icone} {s.libelle}
                          </span>
                        ))}
                        {coches
                          .filter((k) => estCol(k) && k.startsWith(j.date))
                          .map((k) => (
                            <span key={k} className="rounded-full bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white">
                              🥣 {nomCollation(versCol(k).collation)}
                            </span>
                          ))}
                      </span>
                    </li>
                  ))}
              </ul>
            )}
            {!recap && (
              <>
            <section className="rounded-2xl bg-c2b-green p-4 text-sm text-c2b-cream">
              <p className="font-bold">Comment commander ?</p>
              <ol className="mt-1.5 list-decimal space-y-0.5 pl-5 text-[13px] text-c2b-cream/90">
                <li>Choisissez la semaine.</li>
                <li>Touchez Repas 1 et/ou Repas 2 pour chaque jour où vous voulez un repas. Un seul repas ? Choisissez celui qui vous fait envie : les deux sont livrés ensemble, à manger quand vous voulez.</li>
                {semaine.jours.some((j) => j.collations) && catalogue.length > 0 && (
                  <li>Envie d&apos;un petit plus ? Ajoutez une 🥣 collation (65 DH avec un repas le même jour, 75 DH seule).</li>
                )}
                <li>Vérifiez votre quartier de livraison : le prix s&apos;affiche en bas.</li>
                <li>Touchez « Valider ma commande ». Modifiable jusqu&apos;à la veille 22 h.</li>
              </ol>
            </section>
            {semaine.enAttente && (
              <p className="rounded-xl bg-c2b-gold/15 px-3 py-2 text-sm font-semibold text-c2b-green">
                ⏳ Votre commande attend la confirmation de Chef2Box. Vous pouvez encore la modifier.
              </p>
            )}
            {!connu && !semaine.enAttente && (
              <p className="rounded-xl bg-c2b-gold/15 px-3 py-2 text-xs font-semibold text-c2b-green">
                Première commande : Chef2Box la confirme sur WhatsApp. Ensuite, vos commandes passent directement en cuisine.
              </p>
            )}
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ["Repas 1 tous les jours", ["dejeuner"]],
                  ["Repas 2 tous les jours", ["diner"]],
                  ["Les 2 repas", ["dejeuner", "diner"]],
                ] as const
              ).map(([libelle, services]) => (
                <button
                  key={libelle}
                  onClick={() => {
                    const figes = coches.filter((c) => estCol(c) || !semaine.jours.find((j) => j.date === c.slice(0, 10))?.modifiable);
                    const ouverts = semaine.jours.filter((j) => j.modifiable).flatMap((j) => services.map((s) => `${j.date}|${s}`));
                    setChoix((c) => ({ ...c, [lundi]: [...figes, ...ouverts] }));
                  }}
                  className="rounded-full bg-white border border-c2b-green/15 px-3 py-1.5 text-xs font-bold text-c2b-green"
                >
                  {libelle}
                </button>
              ))}
            </div>
            <ul className="space-y-2">
              {semaine.jours.map((j) => (
                <li key={j.date} className={`carte p-3 ${j.modifiable ? "" : "opacity-60"}`}>
                  <p className="flex items-baseline justify-between text-sm font-bold text-c2b-green first-letter:uppercase">
                    {jourLong(j.date)}
                    {!j.modifiable && !j.ferme && <span className="text-[11px] font-semibold text-c2b-muted">Fermé (veille 22 h)</span>}
                  </p>
                  {j.ferme ? (
                    <p className="mt-2 rounded-xl bg-c2b-cream px-3 py-2.5 text-center text-[13px] font-semibold text-c2b-green">{j.ferme}</p>
                  ) : (
                  <>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {SERVICES.map((s) => {
                      const k = `${j.date}|${s.cle}`;
                      const actif = coches.includes(k);
                      const plat = s.cle === "dejeuner" ? j.midi : j.soir;
                      return (
                        <button
                          key={s.cle}
                          disabled={!j.modifiable}
                          aria-pressed={actif}
                          onClick={() => setChoix((c) => ({ ...c, [lundi]: actif ? coches.filter((x) => x !== k) : [...coches, k] }))}
                          className={`rounded-xl border-2 px-2.5 py-2 text-left transition ${actif ? s.allume : "bg-white border-c2b-green/10 text-c2b-green"}`}
                        >
                          <span className="flex items-center justify-between text-sm font-bold">
                            {s.icone} {s.libelle}
                            {actif && <Check size={16} />}
                          </span>
                          <span className={`mt-0.5 block text-[11px] leading-snug ${actif ? "opacity-90" : "text-c2b-muted"}`}>{plat ?? "Menu bientôt en ligne"}</span>
                        </button>
                      );
                    })}
                  </div>
                  {j.collations && catalogue.length > 0 && (
                    <div className="mt-2">
                      <p className="mb-1 text-[11px] font-bold text-c2b-muted">
                        🥣 Collation{" "}
                        <span className="font-semibold">
                          ({prixCollation(SERVICES.filter((s) => coches.includes(`${j.date}|${s.cle}`)).length)} DH
                          {SERVICES.filter((s) => coches.includes(`${j.date}|${s.cle}`)).length === 0 ? ", 65 DH avec un repas" : ""})
                        </span>
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        {catalogue.map((c) => {
                          const k = cleCol({ date: j.date, collation: c.id });
                          const actif = coches.includes(k);
                          return (
                            <button
                              key={c.id}
                              disabled={!j.modifiable}
                              aria-pressed={actif}
                              onClick={() => setChoix((x) => ({ ...x, [lundi]: actif ? coches.filter((y) => y !== k) : [...coches, k] }))}
                              className={`flex items-center justify-between gap-1 rounded-xl border-2 px-2.5 py-2 text-left text-xs font-bold leading-snug transition ${
                                actif ? "border-emerald-600 bg-emerald-600 text-white" : "border-c2b-green/10 bg-white text-c2b-green"
                              }`}
                            >
                              {c.nom}
                              {actif && <Check size={15} className="flex-shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                  </>
                  )}
                </li>
              ))}
            </ul>
            {livraison}
              </>
            )}
            <section className="carte p-4 space-y-1.5 text-sm">
              <h2 className="font-bold text-c2b-green">Votre semaine du {jourCourt(lundi)}</h2>
              {prix.jours1 > 0 && (
                <p className="flex justify-between">
                  <span>
                    {prix.jours1} jour{prix.jours1 > 1 ? "s" : ""} × 1 repas
                  </span>
                  <span>{Math.round((prix.jours1 * tarifs.un_repas) / 5)} DH</span>
                </p>
              )}
              {prix.jours2 > 0 && (
                <p className="flex justify-between">
                  <span>
                    {prix.jours2} jour{prix.jours2 > 1 ? "s" : ""} × 2 repas
                  </span>
                  <span>{Math.round((prix.jours2 * tarifs.deux_repas) / 5)} DH</span>
                </p>
              )}
              {prix.nbCollations > 0 && (
                <p className="flex justify-between">
                  <span>
                    🥣 {prix.nbCollations} collation{prix.nbCollations > 1 ? "s" : ""}
                  </span>
                  <span>{prix.brutCollations} DH</span>
                </p>
              )}
              {prix.remise > 0 && prix.brut > 0 && (
                <>
                  <p className="flex justify-between border-t border-c2b-green/10 pt-2">
                    <span>Prix des repas</span>
                    <span>{prix.brut} DH</span>
                  </p>
                  <p className="flex justify-between font-semibold text-emerald-700">
                    <span>{prix.remise >= 100 ? "🎁 Offert par Chef2Box" : `🎁 Votre remise ${prix.remise} %`}</span>
                    <span>−{prix.brut - prix.prixRepas} DH</span>
                  </p>
                  <p className="flex justify-between font-semibold text-c2b-green">
                    <span>Repas après remise</span>
                    <span>{prix.prixRepas} DH</span>
                  </p>
                </>
              )}
              {conditions.livraisonOfferte || (prix.livraisonGratuite && zone !== "devis") ? (
                <p className="flex justify-between font-semibold text-emerald-700">
                  <span>
                    🚚 Livraison offerte 🎁
                    {livraisonNormale ? (
                      <span className="block text-[11px] font-normal">
                        au lieu de {prix.jours} × {prixZone(zone)} DH
                      </span>
                    ) : null}
                  </span>
                  <span>
                    {livraisonNormale ? <s className="mr-1.5 font-normal text-c2b-muted">{livraisonNormale} DH</s> : null}0 DH
                  </span>
                </p>
              ) : (
                <p className="flex justify-between">
                  <span>
                    Livraison{zone && prix.jours > 0 && prixZone(zone) ? ` (${prix.jours} × ${prixZone(zone)} DH)` : ""}
                    {zone && zone !== "devis" && prix.jours > 0 && (
                      <span className="block text-[11px] text-c2b-muted">
                        🎁 Offerte dès {REPAS_LIVRAISON_OFFERTE} repas dans la semaine (encore {REPAS_LIVRAISON_OFFERTE - repasSemaine.length})
                      </span>
                    )}
                    {zone === "devis" && <span className="block text-[11px] text-c2b-muted">Hors zone : Chef2Box vous contacte pour le prix.</span>}
                  </span>
                  <span>{!zone ? "—" : prix.prixLivraison == null ? "sur devis" : prix.prixLivraison === 0 ? "gratuit" : `${prix.prixLivraison} DH`}</span>
                </p>
              )}
              <p className="flex justify-between border-t border-c2b-green/10 pt-2 text-base font-bold text-c2b-green">
                <span>Total</span>
                <span>
                  {zone && prix.total != null && economie > 0 && (
                    <s className="mr-2 text-sm font-normal text-c2b-muted">{prix.total + economie} DH</s>
                  )}
                  {zone && prix.total != null ? `${prix.total} DH` : prix.prixRepas ? `${prix.prixRepas} DH + livraison` : "—"}
                </span>
              </p>
              {economie > 0 && (
                <p className="rounded-lg bg-emerald-50 px-3 py-2 text-center text-sm font-bold text-emerald-700">
                  🎉 Vous économisez {economie} DH
                </p>
              )}
            </section>
            {recap ? (
              peutModifier && (
                <button onClick={() => setModifie((m) => ({ ...m, [lundi]: true }))} className="btn-secondary w-full py-3.5 text-base">
                  ✏️ Modifier ma commande
                </button>
              )
            ) : (
              <>
                <button onClick={commander} disabled={enCours === "commander"} className="btn-primary w-full py-3.5 text-base">
                  {enCours === "commander" ? "Envoi…" : modifie[lundi] ? "Enregistrer les modifications" : "Valider ma commande"}
                </button>
                {modifie[lundi] && (
                  <button
                    onClick={() => {
                      setChoix((c) => ({ ...c, [lundi]: choixInitial(semaine) }));
                      setModifie((m) => ({ ...m, [lundi]: false }));
                    }}
                    className="w-full py-2 text-sm font-semibold text-c2b-muted"
                  >
                    Annuler la modification
                  </button>
                )}
              </>
            )}
          </>
        ))}

      {/* ---- À venir ---- */}
      {onglet === "avenir" &&
        (aVenir.length === 0 && collationsAVenir.length === 0 ? (
          <p className="carte p-5 text-center text-sm text-c2b-muted">{depuis > aujourdhui
              ? "Votre semaine est terminée. Choisissez la semaine prochaine dans l'onglet 🛒 Commander."
              : "Aucun repas prévu. Commandez dans l'onglet 🛒 Commander."}</p>
        ) : (
          <ul className="space-y-2">
            {aVenir.map((r) => {
              const attente = !tousPrevus.some((p) => cle(p) === cle(r));
              return (
                <li key={cle(r)} className="carte flex items-center gap-3 p-3">
                  <span className={`h-10 w-1.5 flex-shrink-0 rounded-full ${r.service === "dejeuner" ? "bg-amber-400" : "bg-indigo-500"}`} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold text-c2b-green first-letter:uppercase">
                      {jourLong(r.date)} · {r.service === "dejeuner" ? "repas 1" : "repas 2"}
                    </span>
                    <span className="block truncate text-xs text-c2b-muted">
                      {attente ? "⏳ en attente de confirmation" : platDe(r) ?? "Plat du jour"}
                    </span>
                  </span>
                  {encoreModifiable(r.date) && (
                    <button
                      onClick={() => annuler(r)}
                      disabled={enCours === cle(r)}
                      className="flex-shrink-0 rounded-full border border-red-200 px-3 py-1.5 text-xs font-bold text-red-700"
                    >
                      {enCours === cle(r) ? "…" : "Annuler"}
                    </button>
                  )}
                </li>
              );
            })}
            {collationsAVenir.map((c) => (
              <li key={cleCol(c)} className="carte flex items-center gap-3 p-3">
                <span className="h-10 w-1.5 flex-shrink-0 rounded-full bg-emerald-600" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-c2b-green first-letter:uppercase">{jourLong(c.date)} · 🥣 collation</span>
                  <span className="block truncate text-xs text-c2b-muted">{nomCollation(c.collation)}</span>
                </span>
                {encoreModifiable(c.date) && (
                  <button
                    onClick={() => annulerCollation(c)}
                    disabled={enCours === cleCol(c)}
                    className="flex-shrink-0 rounded-full border border-red-200 px-3 py-1.5 text-xs font-bold text-red-700"
                  >
                    {enCours === cleCol(c) ? "…" : "Annuler"}
                  </button>
                )}
              </li>
            ))}
          </ul>
        ))}

      {/* ---- À payer ---- */}
      {onglet === "payer" && (
        <>
          <section className="carte p-5 text-center">
            <p className="text-xs font-bold uppercase tracking-wide text-c2b-muted">Reste à payer</p>
            <p className="mt-1 font-serif text-4xl text-c2b-green">{totalDu} DH</p>
            <p className="mt-1 text-xs text-c2b-muted">À régler à la livraison ou par virement.</p>
          </section>
          <ul className="space-y-2">
            {aPayer.map((s) => (
              <li key={s.lundi} className="carte flex items-baseline justify-between p-3 text-sm">
                <span>
                  <strong className="text-c2b-green">Sem. du {jourCourt(s.lundi)}</strong>
                  <span className="block text-xs text-c2b-muted">
                    {s.repas.length} repas{s.collations.length ? ` · ${s.collations.length} collation${s.collations.length > 1 ? "s" : ""}` : ""}
                    {s.montant == null ? " · estimation" : ""}
                    {s.recu > 0 ? ` · déjà réglé ${s.recu} DH` : ""}
                  </span>
                </span>
                <strong className="text-red-700">{montantDe(s) - s.recu} DH</strong>
              </li>
            ))}
          </ul>
        </>
      )}

      {/* ---- Ma fiche ---- */}
      {onglet === "fiche" && (
        <>
          <section className="carte p-4 space-y-3">
            <h2 className="font-bold text-c2b-green">Mes préférences</h2>
            {champ("allergies", "⚠️ Allergies", "Ex : arachides, lactose (ou rien)")}
            {champ("refus", "Ne mange pas", "Ex : oignon, parmesan")}
            {champ("note", "Message pour la cuisine", "Facultatif")}
          </section>
          {livraison}
          <button onClick={enregistrerFiche} disabled={enCours === "fiche"} className="btn-primary w-full py-3">
            {enCours === "fiche" ? "Enregistrement…" : "Enregistrer ma fiche"}
          </button>
        </>
      )}

      {/* ---- Mes commandes (semaines passées et en cours) ---- */}
      {onglet === "historique" &&
        (historique.length === 0 ? (
          <p className="carte p-5 text-center text-sm text-c2b-muted">Pas encore de commande passée.</p>
        ) : (
          <ul className="space-y-2">
            {historique.map((s) => {
              const du = montantDe(s);
              const reste = Math.max(0, du - s.recu);
              const ouverte = semaineOuverte === s.lundi;
              return (
                <li key={s.lundi} className="carte p-3 text-sm">
                  <button onClick={() => setSemaineOuverte(ouverte ? null : s.lundi)} className="flex w-full items-baseline justify-between gap-2 text-left">
                    <span>
                      <strong className="text-c2b-green">
                        Sem. du {jourCourt(s.lundi)}
                        {s.lundi === lundiActuel ? " · en cours" : ""}
                      </strong>
                      <span className="block text-xs text-c2b-muted">
                        {s.repas.length} repas{s.collations.length ? ` · ${s.collations.length} collation${s.collations.length > 1 ? "s" : ""}` : ""} · {du} DH
                      </span>
                    </span>
                    {reste === 0 ? <strong className="text-emerald-700">Payé ✓</strong> : <strong className="text-red-700">Reste {reste} DH</strong>}
                  </button>
                  {ouverte && (
                    <div className="mt-2 space-y-2 border-t border-c2b-green/10 pt-2">
                      <ul className="space-y-1">
                        {lignesDe(s).map((l, i) => (
                          <li key={i} className="flex gap-2 text-xs">
                            <span className="w-20 flex-shrink-0 font-bold capitalize text-c2b-green">
                              {new Date(`${l.date}T12:00:00Z`).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", timeZone: "UTC" })}
                            </span>
                            <span className="text-c2b-text">{l.libelle}</span>
                          </li>
                        ))}
                      </ul>
                      <button onClick={() => ticket(s)} disabled={enCours === `ticket-${s.lundi}`} className="btn-secondary w-full py-2.5 text-sm">
                        {enCours === `ticket-${s.lundi}` ? "Préparation…" : entreprise?.ice ? "🧾 Ma facture (PDF)" : "🧾 Mon ticket (PDF)"}
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        ))}

      <p className="pt-2 text-center text-[11px] text-c2b-muted">
        Une question ?{" "}
        <a href="https://wa.me/212660831640" className="font-semibold text-c2b-gold">
          Écrivez-nous sur WhatsApp
        </a>
      </p>
    </main>
  );
}
