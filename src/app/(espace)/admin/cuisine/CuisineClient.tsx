"use client";

import { Fragment, useEffect, useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronLeft, ChevronRight, Copy, CopyPlus, FileDown, MessageCircle, Tag, Phone, Search, Send, Trash2, UserPlus, X } from "lucide-react";
import type { jsPDF as JsPDF } from "jspdf";
import { createClient } from "@/lib/supabase/client";
import { decalerDate } from "@/lib/dates";
import { lundiDe, type Tarifs } from "@/lib/paiements";
import { nouveauJeton, prixDemande, type Zone } from "@/lib/ma-semaine";
import { boitesDe, genererFichePdf, libellePalier, nomAvecBoites, type LigneFiche, type ServiceFiche } from "@/lib/fiche-cuisine-pdf";
import type { Palier } from "@/lib/types";
import { DEBUT_COLLATIONS, type Collation, type CollationChoisie } from "@/lib/collations";
import { genererEtiquettesPdf, prenomEtiquette, type Macros } from "@/lib/etiquettes-pdf";

type Service = "dejeuner" | "diner";

export interface ClientCuisine {
  id: string;
  nom: string;
  palier: Palier | null;
  cuisine_allergies: string | null;
  cuisine_refus: string | null;
  telephone: string | null;
  livraison_adresse: string | null;
}

export interface CommandeSemaine {
  id: string;
  client_id: string;
  date_livraison: string;
  repas_type: Service;
  note: string | null;
  palier: Palier | null; // palier du jour, sinon celui du client
  quantite: number; // boîtes pour ce repas (×2 : deux portions)
}

// Fiche d'une personne ajoutée à la main (sans compte), reprise quand on la
// coche un nouveau jour.
export interface PersonneHistorique {
  nom: string;
  palier: Palier | null;
  allergies: string | null;
  refus: string | null;
  adresse: string | null;
  lat: number | null;
  lng: number | null;
  telephone: string | null;
  complement: string | null;
}

export interface ExtraSemaine extends PersonneHistorique {
  id: string;
  date: string;
  repas_type: Service;
  note: string | null;
  quantite: number; // boîtes pour ce repas
}

// Une ligne du planning : client de l'appli ou personne ajoutée à la main.
interface Personne {
  cle: string; // « c:<id> » ou « m:<nom en minuscules> »
  clientId: string | null;
  nom: string;
  palier: Palier | null;
  allergies: string | null;
  refus: string | null;
  note: string | null;
}

// Fiche client d'une personne du planning (une par nom, table
// application_personnes) : coordonnées et préférences de cuisine.
export interface FicheClient {
  id: string;
  nom: string;
  telephone: string | null;
  adresse: string | null;
  palier: Palier | null;
  allergies: string | null;
  refus: string | null;
  note: string | null;
  jeton?: string | null; // lien personnel « Ma semaine »
  zone?: Zone | null;
  quartier?: string | null;
  livraison_offerte?: boolean;
  remise?: number; // % sur les repas
  partenaire?: boolean; // partenaire (ex. Sweat On) : toujours au planning, nombre de repas libre
  gamme?: "bien_manger" | "performance" | null; // inscrit « Bien manger » depuis le site
}

// Semaine envoyée par un client depuis son lien « Ma semaine », à valider.
// Une collation commandée (table application_collations).
export interface CollationSemaine {
  id: string;
  date: string;
  nom: string;
  choix: string; // id du catalogue
  quantite: number | null;
}

export interface DemandeSemaine {
  id: string;
  personne_id: string;
  semaine: string;
  repas: { date: string; service: Service }[];
  collations?: CollationChoisie[] | null;
  allergies: string | null;
  refus: string | null;
  note: string | null;
  zone: Zone | null;
  quartier: string | null;
  adresse: string | null;
  lat: number | null;
  lng: number | null;
  prix_repas: number | null;
  prix_livraison: number | null;
  total: number | null;
  created_at: string;
  personne: { nom: string; telephone: string | null } | null;
}

// Sac du jour d'une personne : prêt, puis livré (partagé entre téléphones).
export interface SacJour {
  date: string;
  cle: string; // « m:<nom> » ou « c:<id> »
  pret: boolean;
  livre: boolean;
}

// Une semaine de paiement, pour l'historique de la fiche.
interface SemainePayee {
  semaine: string;
  montant: number;
  recu: number;
}

// Formulaire « ajouter » ou « modifier » une personne (sa fiche client).
interface Formulaire {
  cle: string | null; // personne modifiée (null : nouvelle)
  clientId: string | null;
  nom: string;
  telephone: string;
  adresse: string;
  palier: Palier | "";
  allergies: string;
  refus: string;
  note: string;
  cases: string[]; // « date|service » à cocher (ajout seulement), toutes semaines
  semaine: string; // lundi de la semaine affichée dans le formulaire d'ajout
  debut?: string; // premier jour pour les raccourcis (client qui arrive en cours de semaine)
  livraisonOfferte?: boolean; // prix du client (fiche)
  remise?: number;
}

const SERVICES: { cle: Service; libelle: string; court: string; icone: string }[] = [
  { cle: "dejeuner", libelle: "Repas 1", court: "REPAS 1", icone: "1️⃣" },
  { cle: "diner", libelle: "Repas 2", court: "REPAS 2", icone: "2️⃣" },
];
const PALIERS: Palier[] = ["P1", "P2", "P3"];
const CHAMPS_EXTRA = "id, date, repas_type, nom, palier, allergies, refus, note, quantite, adresse, lat, lng, telephone, complement";
const CHAMPS_COMMANDE = "id, client_id, date_livraison, repas_type, note, palier, quantite";

// Code couleur de la formule du jour, le même partout : midi orange, soir
// bleu, midi + soir vert (barre moitié orange, moitié bleu).
const FORMULES = {
  midi: { libelle: "REPAS 1", barre: "bg-amber-400", fond: "bg-amber-50", badge: "bg-amber-400 text-amber-950" },
  soir: { libelle: "REPAS 2", barre: "bg-indigo-500", fond: "bg-indigo-50", badge: "bg-indigo-500 text-white" },
  deux: { libelle: "2 REPAS", barre: "bg-gradient-to-b from-amber-400 from-50% to-indigo-500 to-50%", fond: "bg-emerald-50", badge: "bg-c2b-green text-c2b-cream" },
} as const;
const formuleDe = (midi: boolean, soir: boolean) => (midi && soir ? FORMULES.deux : midi ? FORMULES.midi : soir ? FORMULES.soir : null);
// Bouton Midi / Soir allumé : à la couleur du service.
const ALLUME: Record<Service, string> = { dejeuner: "bg-amber-400 text-amber-950", diner: "bg-indigo-500 text-white" };

// Légende du code couleur.
function Legende() {
  return (
    <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
      {Object.values(FORMULES).map((f) => (
        <span key={f.libelle} className={`rounded-full px-2.5 py-1 ${f.badge}`}>
          {f.libelle}
        </span>
      ))}
    </div>
  );
}

const cleNom = (nom: string) => nom.trim().toLowerCase();
// Numéro pour wa.me : chiffres et indicatif (06… → 2126…), sinon null.
function numeroWa(telephone: string | null | undefined) {
  const t = (telephone ?? "").trim();
  let n = t.replace(/\D/g, "");
  if (!t.startsWith("+")) {
    if (n.startsWith("00")) n = n.slice(2);
    else if (/^0[5-7]\d{8}$/.test(n)) n = `212${n.slice(1)}`;
  }
  return n.length >= 9 ? n : null;
}
const sansAccents = (t: string) =>
  t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
const texte = (t: string, max: number) => t.trim().slice(0, max) || null;
const dateCourte = (date: string, o: Intl.DateTimeFormatOptions) =>
  new Date(`${date}T12:00:00Z`).toLocaleDateString("fr-FR", { ...o, timeZone: "UTC" });
const jourCourt = (date: string) => dateCourte(date, { weekday: "short" }).replace(".", "");
const dateLongue = (date: string) => dateCourte(date, { weekday: "long", day: "numeric", month: "long" });

// « Rebecca Sturm » → « Rebecca S. » : court, et distingue deux prénoms identiques.
function nomCourt(nom: string) {
  const [prenom, ...reste] = nom.trim().split(/\s+/);
  const initiale = reste.at(-1)?.[0];
  const p = prenom.charAt(0).toUpperCase() + prenom.slice(1);
  return initiale ? `${p} ${initiale.toUpperCase()}.` : p;
}

export function CuisineClient({
  lundi,
  aujourdhui,
  jourChoisi,
  clients: clientsInitiaux,
  commandesInitiales,
  extrasInitiaux,
  personnesConnues,
  platsInitiaux,
  fichesInitiales,
  sacsInitiaux,
  aAjouter = null,
  demandesInitiales = [],
  tarifs,
  collationsInitiales = [],
  catalogueInitial = [],
}: {
  lundi: string;
  aujourdhui: string;
  jourChoisi: string | null;
  clients: ClientCuisine[];
  commandesInitiales: CommandeSemaine[];
  extrasInitiaux: ExtraSemaine[];
  personnesConnues: PersonneHistorique[];
  platsInitiaux: Record<string, { dejeuner: string; diner: string }>;
  fichesInitiales: FicheClient[];
  sacsInitiaux: SacJour[];
  aAjouter?: string | null; // venant d'un questionnaire : formulaire d'ajout prêt
  demandesInitiales?: DemandeSemaine[]; // semaines envoyées par les clients, à valider
  tarifs: Tarifs; // prix des repas (recalcul d'une semaine à valider)
  collationsInitiales?: CollationSemaine[];
  catalogueInitial?: Collation[];
}) {
  const supabase = createClient();
  // Du lundi au vendredi (pas de livraison le week-end : le repas du samedi
  // se prend en double le vendredi, ×2).
  const jours = Array.from({ length: 5 }, (_, i) => decalerDate(lundi, i));
  const vendredi = jours[4];
  const lundiAvant = decalerDate(lundi, -7);
  const cetteSemaine = (d: string) => d >= lundi && d <= vendredi;

  const [clients, setClients] = useState(clientsInitiaux);
  const [commandes, setCommandes] = useState(commandesInitiales);
  const [extras, setExtras] = useState(extrasInitiaux);
  const [plats, setPlats] = useState(platsInitiaux);
  // Personnes affichées dans le planning : celles qui mangent cette semaine à
  // l'ouverture, plus celles ajoutées depuis. Une ligne ne disparaît pas
  // quand on décoche ses cases ; seulement avec « Retirer du planning ».
  const [actifs, setActifs] = useState<Set<string>>(
    () =>
      new Set([
        ...commandesInitiales.filter((c) => cetteSemaine(c.date_livraison)).map((c) => `c:${c.client_id}`),
        ...extrasInitiaux.filter((e) => cetteSemaine(e.date)).map((e) => `m:${cleNom(e.nom)}`),
        // Partenaires : chaque semaine au planning, même sans repas.
        ...fichesInitiales.filter((f) => f.partenaire).map((f) => `m:${cleNom(f.nom)}`),
      ])
  );
  // Fiche des personnes ajoutées ou modifiées à l'instant.
  const [nouvelles, setNouvelles] = useState<Personne[]>([]);
  // Choix rapide du palier depuis la liste du jour (clé de la personne).
  const [palierOuvert, setPalierOuvert] = useState<string | null>(null);
  const [enCours, setEnCours] = useState<Set<string>>(new Set());
  const [formulaire, setFormulaire] = useState<Formulaire | null>(null);
  // Jour déroulé (un seul à la fois).
  const [jourOuvert, setJourOuvert] = useState<string | null>(jourChoisi ?? (cetteSemaine(aujourdhui) ? aujourdhui : lundi));
  const [message, setMessage] = useState("");
  const [collations, setCollations] = useState(collationsInitiales);
  const [catalogue, setCatalogue] = useState(catalogueInitial);
  const nomCollation = (id: string) => catalogue.find((c) => c.id === id)?.nom ?? "Collation";
  // Collations d'un jour : par collation, les noms (×quantité).
  const collationsDuJour = (date: string) =>
    catalogue
      .map((c) => {
        const lignes = collations.filter((x) => x.date === date && x.choix === c.id).sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
        return { ...c, lignes, total: lignes.reduce((t, l) => t + (l.quantite ?? 1), 0) };
      })
      .filter((c) => c.total > 0);
  // Étiquettes : service ouvert (« date|service ») et macros saisies par palier.
  const [etiquettesOuvert, setEtiquettesOuvert] = useState<string | null>(null);
  const [saisieMacros, setSaisieMacros] = useState<Record<string, Record<"proteines" | "glucides" | "lipides" | "kcal", string>>>({});
  // Recherche dans la liste des clients du jour déroulé.
  const [rechercheJour, setRechercheJour] = useState("");
  // Liste des clients du jour déroulé : repliée par défaut.
  const [clientsOuverts, setClientsOuverts] = useState(false);
  // Jour déroulé : préparation des plats, ou mise en sacs.
  const [vue, setVue] = useState<"cuisine" | "sacs">("cuisine");
  const [masquerPrets, setMasquerPrets] = useState(false);
  // Sacs prêts / livrés (« date|personne »), partagés entre les téléphones.
  const [sacs, setSacs] = useState<Map<string, SacJour>>(() => new Map(sacsInitiaux.map((x) => [`${x.date}|${x.cle}`, x])));
  const etatSac = (date: string, cle: string) => sacs.get(`${date}|${cle}`) ?? { date, cle, pret: false, livre: false };
  async function basculerSac(date: string, cle: string, champ: "pret" | "livre") {
    const avant = etatSac(date, cle);
    const apres = { ...avant, [champ]: !avant[champ] };
    // Livré implique prêt ; un sac défait n'est plus livré.
    if (champ === "livre" && apres.livre) apres.pret = true;
    if (champ === "pret" && !apres.pret) apres.livre = false;
    setSacs((m) => new Map(m).set(`${date}|${cle}`, apres));
    const { error } = await supabase
      .from("application_cuisine_sacs")
      .upsert({ date, cle, pret: apres.pret, livre: apres.livre, maj_le: new Date().toISOString() }, { onConflict: "date,cle" });
    if (error) {
      setSacs((m) => new Map(m).set(`${date}|${cle}`, avant));
      setMessage("Sac non enregistré, vérifiez la connexion.");
    }
  }
  // Onglet Sacs ouvert : on relit les coches des autres téléphones toutes les 15 s.
  useEffect(() => {
    if (vue !== "sacs" || !jourOuvert) return;
    const date = jourOuvert;
    const relire = async () => {
      const { data } = await supabase.from("application_cuisine_sacs").select("date, cle, pret, livre").eq("date", date).returns<SacJour[]>();
      if (!data) return;
      setSacs((m) => {
        const n = new Map(m);
        for (const x of data) n.set(`${x.date}|${x.cle}`, x);
        return n;
      });
    };
    relire();
    const t = setInterval(relire, 15_000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vue, jourOuvert]);
  // Fiches clients (une par nom) et historique de paiement de la fiche ouverte.
  const [fiches, setFiches] = useState<Map<string, FicheClient>>(() => new Map(fichesInitiales.map((x) => [cleNom(x.nom), x])));
  const [historique, setHistorique] = useState<SemainePayee[] | null>(null);
  const [demandes, setDemandes] = useState(demandesInitiales);
  const [demandesOuvertes, setDemandesOuvertes] = useState(demandesInitiales.length > 0);
  const [menuOuvert, setMenuOuvert] = useState(false);
  // Arrivée depuis « Mettre en cuisine » (questionnaire) : le formulaire
  // d'ajout s'ouvre rempli avec sa fiche ; il reste à cocher midi / soir.
  useEffect(() => {
    if (!aAjouter) return;
    const fc = fiches.get(cleNom(aAjouter));
    setVue("cuisine");
    setFormulaire({
      cle: null,
      clientId: null,
      nom: fc?.nom ?? aAjouter,
      telephone: fc?.telephone ?? "",
      adresse: fc?.adresse ?? "",
      palier: fc?.palier ?? "",
      allergies: fc?.allergies ?? "",
      refus: fc?.refus ?? "",
      note: fc?.note ?? "",
      cases: [],
      // Nouveau client : on démarre la semaine suivante (modifiable).
      semaine: lundi <= aujourdhui ? decalerDate(lundi, 7) : lundi,
    });
    try {
      window.history.replaceState(null, "", window.location.pathname + window.location.search.replace(/[?&]ajouter=[^&]*/, "").replace(/^&/, "?"));
    } catch {}
    setTimeout(() => document.getElementById("formulaire-ajout")?.scrollIntoView({ behavior: "smooth", block: "start" }), 300);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Bibliothèque PDF chargée d'avance : le PDF se fabrique sans attente au
  // toucher, ce qu'exige le partage sur iPhone.
  const [JsPdf, setJsPdf] = useState<typeof JsPDF | null>(null);
  const [logo, setLogo] = useState<{ data: string; ratio: number } | null>(null);
  useEffect(() => {
    import("jspdf").then((m) => setJsPdf(() => m.jsPDF)).catch(() => {});
    // Logo pour l'en-tête du PDF, lu une fois en image (data URL).
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      canvas.getContext("2d")?.drawImage(image, 0, 0);
      setLogo({ data: canvas.toDataURL("image/png"), ratio: image.naturalWidth / image.naturalHeight });
    };
    image.src = "/logo-fiche.png";
  }, []);

  const parClient = new Map(clients.map((c) => [c.id, c]));
  const connues = new Map(personnesConnues.map((p) => [cleNom(p.nom), p]));

  const occupe = (id: string) => enCours.has(id);
  const debut = (id: string) => setEnCours((s) => new Set(s).add(id));
  const fin = (id: string) =>
    setEnCours((s) => {
      const n = new Set(s);
      n.delete(id);
      return n;
    });
  const retirerActif = (cle: string) =>
    setActifs((s) => {
      const n = new Set(s);
      n.delete(cle);
      return n;
    });

  // Toutes les personnes de ces deux semaines (et ajoutées à l'instant). La
  // fiche d'une personne ajoutée à la main : sa ligne la plus récente.
  const personnes = new Map<string, Personne>();
  for (const p of nouvelles) personnes.set(p.cle, p);
  for (const c of commandes) {
    const client = parClient.get(c.client_id);
    const cle = `c:${c.client_id}`;
    if (!client || personnes.has(cle)) continue;
    const ici = commandes.find((x) => x.client_id === c.client_id && cetteSemaine(x.date_livraison));
    personnes.set(cle, {
      cle,
      clientId: client.id,
      nom: client.nom,
      palier: ici?.palier ?? client.palier,
      allergies: client.cuisine_allergies,
      refus: client.cuisine_refus,
      note: ici?.note ?? null,
    });
  }
  for (const e of [...extras].sort((a, b) => b.date.localeCompare(a.date))) {
    const cle = `m:${cleNom(e.nom)}`;
    if (personnes.has(cle)) continue;
    // La fiche client fait foi ; sinon, la dernière ligne du planning.
    const fc = fiches.get(cleNom(e.nom));
    personnes.set(
      cle,
      fc
        ? { cle, clientId: null, nom: fc.nom, palier: fc.palier, allergies: fc.allergies, refus: fc.refus, note: fc.note ?? (cetteSemaine(e.date) ? e.note : null) }
        : { cle, clientId: null, nom: e.nom, palier: e.palier, allergies: e.allergies, refus: e.refus, note: cetteSemaine(e.date) ? e.note : null }
    );
  }
  for (const fc of fiches.values()) {
    const cle = `m:${cleNom(fc.nom)}`;
    if (fc.partenaire && !personnes.has(cle))
      personnes.set(cle, { cle, clientId: null, nom: fc.nom, palier: fc.palier, allergies: fc.allergies, refus: fc.refus, note: fc.note });
  }
  const estPartenaire = (p: Personne) => !p.clientId && !!fiches.get(cleNom(p.nom))?.partenaire;
  const parNom = (a: Personne, b: Personne) => a.nom.localeCompare(b.nom, "fr");
  const liste = Array.from(personnes.values()).filter((p) => actifs.has(p.cle)).sort(parNom);
  // Venus la semaine dernière, pas (encore) dans le planning de cette semaine.
  const absents = Array.from(personnes.values()).filter((p) => !actifs.has(p.cle)).sort(parNom);

  const commandeDe = (p: Personne, date: string, service: Service) =>
    commandes.find((c) => c.client_id === p.clientId && c.date_livraison === date && c.repas_type === service);
  const extraDe = (p: Personne, date: string, service: Service) =>
    extras.find((e) => `m:${cleNom(e.nom)}` === p.cle && e.date === date && e.repas_type === service);
  const coche = (p: Personne, date: string, service: Service) =>
    !!(p.clientId ? commandeDe(p, date, service) : extraDe(p, date, service));
  const lignesSemaine = (p: Personne) =>
    p.clientId
      ? commandes.filter((c) => c.client_id === p.clientId && cetteSemaine(c.date_livraison))
      : extras.filter((e) => `m:${cleNom(e.nom)}` === p.cle && cetteSemaine(e.date));
  // Adresse de livraison la plus récente d'une personne ajoutée à la main.
  function livraisonDe(cle: string) {
    const l = [...extras].sort((a, b) => b.date.localeCompare(a.date)).find((e) => cleNom(e.nom) === cle) ?? connues.get(cle);
    const fc = fiches.get(cle);
    return {
      adresse: fc?.adresse ?? l?.adresse ?? null,
      lat: l?.lat ?? null,
      lng: l?.lng ?? null,
      telephone: fc?.telephone ?? l?.telephone ?? null,
      complement: l?.complement ?? null,
    };
  }

  // Boîtes à préparer pour un service (un repas ×2 compte deux boîtes).
  const totalJour = (date: string, service: Service) =>
    commandes
      .filter((c) => c.date_livraison === date && c.repas_type === service && parClient.has(c.client_id))
      .reduce((t, c) => t + (c.quantite ?? 1), 0) +
    extras.filter((e) => e.date === date && e.repas_type === service).reduce((t, e) => t + (e.quantite ?? 1), 0);
  const totalSemaine = jours.reduce((t, d) => t + totalJour(d, "dejeuner") + totalJour(d, "diner"), 0);

  // Ajoute ou retire un repas (une case du planning).
  async function poser(p: Personne, date: string, service: Service, voulu: boolean) {
    const id = `${p.cle}|${date}|${service}`;
    if (occupe(id) || coche(p, date, service) === voulu) return;
    debut(id);
    try {
      if (p.clientId) {
        const existante = commandeDe(p, date, service);
        if (existante) {
          const { error } = await supabase.from("application_commandes").delete().eq("id", existante.id);
          if (error) throw error;
          setCommandes((prev) => prev.filter((c) => c.id !== existante.id));
        } else {
          const client = parClient.get(p.clientId);
          const { data, error } = await supabase
            .from("application_commandes")
            .upsert(
              {
                client_id: p.clientId,
                date_livraison: date,
                repas_type: service,
                statut: "confirmee",
                palier: p.palier && p.palier !== client?.palier ? p.palier : null,
                note: p.note,
              },
              { onConflict: "client_id,date_livraison,repas_type" }
            )
            .select(CHAMPS_COMMANDE)
            .single<CommandeSemaine>();
          if (error || !data) throw error;
          setCommandes((prev) => [...prev, data]);
        }
      } else {
        const existant = extraDe(p, date, service);
        if (existant) {
          const { error } = await supabase.from("application_cuisine_extras").delete().eq("id", existant.id);
          if (error) throw error;
          setExtras((prev) => prev.filter((e) => e.id !== existant.id));
        } else {
          const { data, error } = await supabase
            .from("application_cuisine_extras")
            .insert({
              date,
              repas_type: service,
              nom: p.nom,
              palier: p.palier,
              allergies: p.allergies,
              refus: p.refus,
              note: p.note,
              ...livraisonDe(p.cle.slice(2)),
            })
            .select(CHAMPS_EXTRA)
            .single<ExtraSemaine>();
          if (error || !data) throw error;
          setExtras((prev) => [...prev, data]);
        }
      }
      setMessage("");
    } catch {
      setMessage("Enregistrement impossible, vérifiez la connexion et réessayez.");
    } finally {
      fin(id);
    }
  }

  // Nombre de boîtes d'un repas (1 à 10), enregistré tout de suite.
  async function changerQuantite(p: Personne, date: string, service: Service, quantite: number) {
    const q = Math.min(100, Math.max(1, quantite));
    const ligne = p.clientId ? commandeDe(p, date, service) : extraDe(p, date, service);
    if (!ligne || (ligne.quantite ?? 1) === q) return;
    const id = `${p.cle}|${date}|${service}`;
    debut(id);
    const table = p.clientId ? "application_commandes" : "application_cuisine_extras";
    const { error } = await supabase.from(table).update({ quantite: q }).eq("id", ligne.id);
    fin(id);
    if (error) return setMessage("Nombre de boîtes non enregistré, réessayez.");
    if (p.clientId) setCommandes((prev) => prev.map((c) => (c.id === ligne.id ? { ...c, quantite: q } : c)));
    else setExtras((prev) => prev.map((e) => (e.id === ligne.id ? { ...e, quantite: q } : e)));
  }

  // Change le palier d'une personne : sa fiche et ses repas de cette semaine
  // et des suivantes (les semaines passées gardent leur palier).
  async function changerPalier(p: Personne, palier: Palier) {
    setPalierOuvert(null);
    if (p.palier === palier) return;
    debut(p.cle);
    try {
      if (p.clientId) {
        const [r1, r2] = await Promise.all([
          supabase.from("application_clients").update({ palier }).eq("id", p.clientId),
          supabase.from("application_commandes").update({ palier: null }).eq("client_id", p.clientId).gte("date_livraison", lundi),
        ]);
        if (r1.error || r2.error) throw r1.error ?? r2.error;
        setClients((prev) => prev.map((c) => (c.id === p.clientId ? { ...c, palier } : c)));
        setCommandes((prev) => prev.map((c) => (c.client_id === p.clientId && c.date_livraison >= lundi ? { ...c, palier: null } : c)));
      } else {
        const [r1, r2] = await Promise.all([
          supabase.from("application_personnes").upsert({ nom: p.nom, palier, updated_at: new Date().toISOString() }, { onConflict: "cle" }),
          supabase.from("application_cuisine_extras").update({ palier }).ilike("nom", p.nom.replace(/[%_\\]/g, "\\$&")).gte("date", lundi),
        ]);
        if (r1.error || r2.error) throw r1.error ?? r2.error;
        setExtras((prev) => prev.map((e) => (cleNom(e.nom) === cleNom(p.nom) && e.date >= lundi ? { ...e, palier } : e)));
        const fc = fiches.get(cleNom(p.nom));
        if (fc) setFiches((m) => new Map(m).set(cleNom(p.nom), { ...fc, palier }));
      }
      setNouvelles((prev) => prev.map((x) => (x.cle === p.cle ? { ...x, palier } : x)));
      setMessage("");
    } catch {
      setMessage("Palier non enregistré, réessayez.");
    } finally {
      fin(p.cle);
    }
  }

  // Retire un repas depuis la fiche du jour (✕ à côté du nom).
  async function supprimerRepas(id: string, nom: string, libelle: string) {
    if (!window.confirm(`Retirer le repas ${libelle} de ${nom} ?`)) return;
    const commande = commandes.some((c) => c.id === id);
    debut(id);
    const { error } = await supabase.from(commande ? "application_commandes" : "application_cuisine_extras").delete().eq("id", id);
    fin(id);
    if (error) return setMessage("Suppression impossible, vérifiez la connexion et réessayez.");
    if (commande) setCommandes((prev) => prev.filter((c) => c.id !== id));
    else setExtras((prev) => prev.filter((e) => e.id !== id));
  }

  // Retire ses repas (midi et soir) d'un seul jour.
  async function retirerJour(p: Personne, date: string) {
    if (!window.confirm(`Retirer ${p.nom} le ${new Date(`${date}T12:00:00Z`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", timeZone: "UTC" })} ?`)) return;
    for (const s of SERVICES) if (coche(p, date, s.cle)) await poser(p, date, s.cle, false);
  }

  // Partenaire : nombre de repas d'un service (0 = pas de repas ce jour).
  async function reglerPartenaire(p: Personne, date: string, service: Service, quantite: number) {
    const q = Math.max(0, Math.min(100, quantite));
    const ligne = extraDe(p, date, service);
    if (q === 0) return ligne ? poser(p, date, service, false) : undefined;
    if (!ligne) {
      await poser(p, date, service, true);
      if (q === 1) return;
    }
    const id = `${p.cle}|${date}|${service}`;
    debut(id);
    const { data, error } = await supabase
      .from("application_cuisine_extras")
      .update({ quantite: q })
      .ilike("nom", p.nom.replace(/[%_\\]/g, "\\$&"))
      .eq("date", date)
      .eq("repas_type", service)
      .select("id");
    fin(id);
    if (error || !data?.length) return setMessage("Nombre de repas non enregistré, réessayez.");
    setExtras((prev) => prev.map((e) => (data.some((d) => d.id === e.id) ? { ...e, quantite: q } : e)));
  }

  async function toutLaSemaine(p: Personne, service: Service) {
    for (const d of jours) await poser(p, d, service, true);
  }

  // Retire tous les repas de la semaine et enlève la ligne du planning.
  async function retirer(p: Personne) {
    const lignes = lignesSemaine(p);
    if (lignes.length && !window.confirm(`Retirer ${p.nom} du planning ? Ses ${lignes.length} repas de la semaine seront supprimés.`)) return;
    debut(p.cle);
    const ids = lignes.map((l) => l.id);
    const table = p.clientId ? "application_commandes" : "application_cuisine_extras";
    const { error } = ids.length ? await supabase.from(table).delete().in("id", ids) : { error: null };
    fin(p.cle);
    if (error) return setMessage("Retrait impossible, réessayez.");
    if (p.clientId) setCommandes((prev) => prev.filter((c) => !ids.includes(c.id)));
    else setExtras((prev) => prev.filter((e) => !ids.includes(e.id)));
    retirerActif(p.cle);
    setMessage(`${p.nom} est retiré(e) du planning.`);
  }

  function remettre(p: Personne) {
    setActifs((s) => new Set(s).add(p.cle));
    setMessage(`${p.nom} est dans le planning : cochez ses repas.`);
  }

  // Reprend la semaine précédente, jour par jour (lundi → lundi…), sans
  // toucher à ce qui est déjà coché cette semaine.
  const commandesAReprendre = commandes
    .filter((c) => c.date_livraison < lundi && parClient.has(c.client_id))
    .map((c) => ({ ...c, date_livraison: decalerDate(c.date_livraison, 7) }))
    .filter((c) => !commandes.some((x) => x.client_id === c.client_id && x.repas_type === c.repas_type && x.date_livraison === c.date_livraison));
  const extrasAReprendre = extras
    .filter((e) => e.date < lundi)
    .map((e) => ({ ...e, date: decalerDate(e.date, 7) }))
    .filter((e) => !extras.some((x) => cleNom(x.nom) === cleNom(e.nom) && x.repas_type === e.repas_type && x.date === e.date));
  const aReprendre = commandesAReprendre.length + extrasAReprendre.length;

  async function reprendreSemaineAvant() {
    if (!window.confirm(`Ajouter les ${aReprendre} repas de la semaine dernière (mêmes jours, repas 1 et 2) ? Retirez ensuite les absents.`)) return;
    debut("reprise");
    const [rc, re] = await Promise.all([
      commandesAReprendre.length
        ? supabase
            .from("application_commandes")
            .upsert(
              commandesAReprendre.map(({ id: _id, ...c }) => ({ ...c, statut: "confirmee" })),
              { onConflict: "client_id,date_livraison,repas_type", ignoreDuplicates: true }
            )
            .select(CHAMPS_COMMANDE)
            .returns<CommandeSemaine[]>()
        : { data: [] as CommandeSemaine[], error: null },
      extrasAReprendre.length
        ? supabase
            .from("application_cuisine_extras")
            .insert(extrasAReprendre.map(({ id: _id, ...e }) => e))
            .select(CHAMPS_EXTRA)
            .returns<ExtraSemaine[]>()
        : { data: [] as ExtraSemaine[], error: null },
    ]);
    setCommandes((prev) => [...prev, ...(rc.data ?? [])]);
    setExtras((prev) => [...prev, ...(re.data ?? [])]);
    setActifs((s) => new Set([...s, ...(rc.data ?? []).map((c) => `c:${c.client_id}`), ...(re.data ?? []).map((e) => `m:${cleNom(e.nom)}`)]));
    setMessage(rc.error || re.error ? "Reprise incomplète, réessayez." : "Semaine dernière reprise : retirez les absents et ajustez les cases.");
    fin("reprise");
  }

  // ---- Ajouter / modifier une personne ----

  function ouvrirAjout() {
    setHistorique(null);
    setMessage("");
    setFormulaire({ cle: null, clientId: null, nom: rechercheJour.trim(), telephone: "", adresse: "", palier: "", allergies: "", refus: "", note: "", cases: [], semaine: lundi });
  }

  function ouvrirModification(p: Personne) {
    setMessage("");
    const fc = p.clientId ? null : fiches.get(p.cle.slice(2));
    const client = p.clientId ? parClient.get(p.clientId) : null;
    const liv = p.clientId ? null : livraisonDe(p.cle.slice(2));
    setFormulaire({
      cle: p.cle,
      clientId: p.clientId,
      nom: p.nom,
      telephone: (client?.telephone ?? fc?.telephone ?? liv?.telephone) || "",
      adresse: (client?.livraison_adresse ?? fc?.adresse ?? liv?.adresse) || "",
      palier: p.palier ?? "",
      allergies: p.allergies ?? "",
      refus: p.refus ?? "",
      note: p.note ?? "",
      cases: [],
      semaine: lundi,
      livraisonOfferte: !!fc?.livraison_offerte,
      remise: fc?.remise ?? 0,
    });
    // Historique de paiement (8 dernières semaines), chargé à l'ouverture.
    setHistorique(null);
    const clePaiement = p.clientId ? `c:${p.clientId}` : `n:${p.cle.slice(2)}`;
    supabase
      .from("application_paiements")
      .select("semaine, montant, recu")
      .eq("cle", clePaiement)
      .order("semaine", { ascending: false })
      .limit(8)
      .returns<SemainePayee[]>()
      .then(({ data }) => setHistorique((data ?? []).map((x) => ({ ...x, montant: Number(x.montant), recu: Number(x.recu) }))));
  }

  async function enregistrerFormulaire() {
    const f = formulaire;
    if (!f) return;
    const nom = f.nom.trim().slice(0, 80);
    if (!nom) return setMessage("Indiquez un nom.");
    const champs = { palier: f.palier || null, allergies: texte(f.allergies, 300), refus: texte(f.refus, 300), note: texte(f.note, 200) };
    // Nom d'une personne déjà venue tapé en entier, sans rien d'autre : on
    // reprend sa fiche (palier, allergies, refus).
    const connue = !f.cle && !f.clientId ? (personnes.get(`m:${cleNom(nom)}`) ?? connues.get(cleNom(nom))) : undefined;
    if (connue && !champs.palier && !champs.allergies && !champs.refus)
      Object.assign(champs, { palier: connue.palier, allergies: connue.allergies, refus: connue.refus });

    if (f.cle) {
      // Modification : fiche du client, ou lignes de la semaine de la personne.
      const p = personnes.get(f.cle);
      if (!p) return setFormulaire(null);
      const ids = lignesSemaine(p).map((l) => l.id);
      debut("formulaire");
      if (p.clientId) {
        const client = parClient.get(p.clientId);
        const prefs = {
          cuisine_allergies: champs.allergies,
          cuisine_refus: champs.refus,
          telephone: texte(f.telephone, 30),
          livraison_adresse: texte(f.adresse, 200),
        };
        const maj = { palier: champs.palier && champs.palier !== client?.palier ? champs.palier : null, note: champs.note };
        const [r1, r2] = await Promise.all([
          supabase.from("application_clients").update(prefs).eq("id", p.clientId),
          ids.length ? supabase.from("application_commandes").update(maj).in("id", ids) : { error: null },
        ]);
        fin("formulaire");
        if (r1.error || r2.error) return setMessage("Enregistrement impossible, réessayez.");
        setClients((prev) => prev.map((c) => (c.id === p.clientId ? { ...c, ...prefs } : c)));
        setCommandes((prev) => prev.map((c) => (ids.includes(c.id) ? { ...c, ...maj } : c)));
        setNouvelles((prev) => [...prev.filter((x) => x.cle !== p.cle), { ...p, ...champs }]);
      } else {
        const nouvelleCle = `m:${cleNom(nom)}`;
        if (nouvelleCle !== p.cle && personnes.has(nouvelleCle)) {
          fin("formulaire");
          return setMessage("Ce nom est déjà dans la liste.");
        }
        // 1. Nouveau nom : partout (planning, paiements, tarifs, sacs).
        if (nouvelleCle !== p.cle) {
          const { error } = await supabase.rpc("application_renommer_personne", { p_ancien: p.nom, p_nouveau: nom });
          if (error) {
            fin("formulaire");
            return setMessage(/existe/.test(error.message) ? "Ce nom existe déjà." : "Changement de nom impossible, réessayez.");
          }
        }
        // 2. Fiche client, puis ses repas de cette semaine et des suivantes.
        const coord = { telephone: texte(f.telephone, 30), adresse: texte(f.adresse, 200) };
        const { data: fiche, error: e1 } = await supabase
          .from("application_personnes")
          .upsert(
            { nom, ...coord, ...champs, livraison_offerte: !!f.livraisonOfferte, remise: f.remise ?? 0, updated_at: new Date().toISOString() },
            { onConflict: "cle" }
          )
          .select("id, nom, telephone, adresse, palier, allergies, refus, note, jeton, zone, quartier, livraison_offerte, remise")
          .single<FicheClient>();
        const maj = { nom, ...champs, ...coord };
        const [{ error: e2 }, { error: e3 }] = await Promise.all([
          ids.length ? supabase.from("application_cuisine_extras").update(maj).in("id", ids) : Promise.resolve({ error: null }),
          supabase.from("application_cuisine_extras").update(maj).eq("nom", nom).gt("date", vendredi),
        ]);
        fin("formulaire");
        if (e1 || e2 || e3) return setMessage("Enregistrement incomplet, réessayez.");
        if (fiche) setFiches((m) => new Map(m).set(cleNom(nom), fiche));
        setExtras((prev) => prev.map((e) => (ids.includes(e.id) || cleNom(e.nom) === p.cle.slice(2) ? { ...e, ...(ids.includes(e.id) ? maj : { nom }) } : e)));
        setSacs((m) => {
          if (nouvelleCle === p.cle) return m;
          const n = new Map<string, SacJour>();
          for (const [k, v] of m) n.set(v.cle === p.cle ? `${v.date}|${nouvelleCle}` : k, v.cle === p.cle ? { ...v, cle: nouvelleCle } : v);
          return n;
        });
        setNouvelles((prev) => [...prev.filter((x) => x.cle !== p.cle), { ...p, cle: nouvelleCle, nom, ...champs }]);
        if (nouvelleCle !== p.cle) {
          retirerActif(p.cle);
          setActifs((s) => new Set(s).add(nouvelleCle));
        }
      }
      setFormulaire(null);
      setMessage("");
      return;
    }

    // Ajout : la personne et les repas cochés dans le formulaire.
    const cle = f.clientId ? `c:${f.clientId}` : `m:${cleNom(nom)}`;
    // Déjà au planning : on peut quand même ajouter ses repas (autre semaine…).
    if (actifs.has(cle) && f.cases.length === 0) return setMessage(`${nom} est déjà dans le planning : cochez ses repas.`);
    let repas = f.cases.map((c) => c.split("|") as [string, Service]);
    debut("formulaire");
    if (f.clientId) {
      const client = parClient.get(f.clientId);
      const palier = champs.palier && champs.palier !== client?.palier ? champs.palier : null;
      const prefs = { cuisine_allergies: champs.allergies, cuisine_refus: champs.refus };
      const [r1, r2] = await Promise.all([
        supabase.from("application_clients").update(prefs).eq("id", f.clientId),
        repas.length
          ? supabase
              .from("application_commandes")
              .upsert(
                repas.map(([date, service]) => ({ client_id: f.clientId, date_livraison: date, repas_type: service, statut: "confirmee", palier, note: champs.note })),
                { onConflict: "client_id,date_livraison,repas_type" }
              )
              .select(CHAMPS_COMMANDE)
              .returns<CommandeSemaine[]>()
          : { data: [] as CommandeSemaine[], error: null },
      ]);
      fin("formulaire");
      if (r1.error || r2.error) return setMessage("Ajout impossible, réessayez.");
      const ajoutees = r2.data ?? [];
      setClients((prev) => prev.map((c) => (c.id === f.clientId ? { ...c, ...prefs } : c)));
      setCommandes((prev) => [...prev.filter((c) => !ajoutees.some((a) => a.id === c.id)), ...ajoutees]);
      setNouvelles((prev) => [...prev.filter((x) => x.cle !== cle), { cle, clientId: f.clientId, nom: client?.nom ?? nom, ...champs }]);
    } else {
      // Repas déjà enregistrés pour ces dates : pas de doublon.
      if (repas.length) {
        const { data: existants } = await supabase
          .from("application_cuisine_extras")
          .select("date, repas_type")
          .ilike("nom", nom.replace(/[%_\\]/g, "\\$&"))
          .in("date", [...new Set(repas.map(([d]) => d))])
          .returns<{ date: string; repas_type: Service }[]>();
        repas = repas.filter(([d, sv]) => !(existants ?? []).some((x) => x.date === d && x.repas_type === sv));
        if (!repas.length) {
          fin("formulaire");
          return setMessage("Ces repas sont déjà au planning.");
        }
      }
      const { data, error } = repas.length
        ? await supabase
            .from("application_cuisine_extras")
            .insert(repas.map(([date, service]) => ({ date, repas_type: service, nom, ...champs, ...livraisonDe(cleNom(nom)) })))
            .select(CHAMPS_EXTRA)
            .returns<ExtraSemaine[]>()
        : { data: [] as ExtraSemaine[], error: null };
      // Fiche client (coordonnées) : créée ou mise à jour.
      const { data: fiche } = await supabase
        .from("application_personnes")
        .upsert(
          { nom, telephone: texte(f.telephone, 30), adresse: texte(f.adresse, 200), ...champs, updated_at: new Date().toISOString() },
          { onConflict: "cle" }
        )
        .select("id, nom, telephone, adresse, palier, allergies, refus, note, jeton, zone, quartier, livraison_offerte, remise")
        .single<FicheClient>();
      fin("formulaire");
      if (error) return setMessage("Ajout impossible, réessayez.");
      if (fiche) setFiches((m) => new Map(m).set(cleNom(nom), fiche));
      setExtras((prev) => [...prev, ...(data ?? [])]);
      setNouvelles((prev) => [...prev.filter((x) => x.cle !== cle), { cle, clientId: null, nom, ...champs }]);
    }
    setActifs((s) => new Set(s).add(cle));
    setFormulaire(null);
    // Repas d'une autre semaine seulement : on ouvre la première de ces semaines.
    const dates = repas.map(([d]) => d).sort();
    if (dates.length && !dates.some(cetteSemaine)) {
      window.location.href = `/admin/cuisine?date=${dates[0]}`;
      return;
    }
    setMessage(`${nom} est ajouté(e) au planning${repas.length ? ` (${repas.length} repas)` : " : cochez ses repas"}.`);
  }

  // Suggestions pendant la saisie du nom : clients de l'appli et personnes
  // déjà venues, pas encore dans le planning de la semaine.
  const saisie = sansAccents(formulaire && !formulaire.cle && !formulaire.clientId ? formulaire.nom : "");
  const suggestions = saisie
    ? [
        ...clients.map((c) => ({ cle: `c:${c.id}`, clientId: c.id as string | null, nom: c.nom, palier: c.palier, allergies: c.cuisine_allergies, refus: c.cuisine_refus })),
        ...Array.from(personnes.values()).filter((p) => !p.clientId),
        ...personnesConnues.map((p) => ({ cle: `m:${cleNom(p.nom)}`, clientId: null, nom: p.nom, palier: p.palier, allergies: p.allergies, refus: p.refus })),
      ]
        .filter((p, i, t) => !actifs.has(p.cle) && t.findIndex((x) => x.cle === p.cle) === i)
        .filter((p) => sansAccents(p.nom) !== saisie || p.clientId)
        .filter((p) => sansAccents(p.nom).startsWith(saisie) || sansAccents(p.nom).split(/\s+/).some((m) => m.startsWith(saisie)))
        .slice(0, 5)
    : [];

  function choisirSuggestion(s: (typeof suggestions)[number]) {
    const client = s.clientId ? parClient.get(s.clientId) : null;
    const liv = s.clientId ? null : livraisonDe(cleNom(s.nom));
    setFormulaire((f) => ({
      cle: null,
      clientId: s.clientId,
      nom: s.nom,
      telephone: (client?.telephone ?? liv?.telephone) || "",
      adresse: (client?.livraison_adresse ?? liv?.adresse) || "",
      palier: s.palier ?? "",
      allergies: s.allergies ?? "",
      refus: s.refus ?? "",
      note: "",
      cases: f?.cases ?? [],
      semaine: f?.semaine ?? lundi,
    }));
  }

  // ---- Fiche du jour (PDF, texte WhatsApp) ----

  function fiche(date: string): (ServiceFiche & { cle: Service; icone: string; libelle: string })[] {
    return SERVICES.map((s) => {
      const lignes: LigneFiche[] = [
        ...commandes
          .filter((c) => c.date_livraison === date && c.repas_type === s.cle && parClient.has(c.client_id))
          .map((c) => {
            const client = parClient.get(c.client_id)!;
            return {
              cle: c.id,
              nom: nomCourt(client.nom),
              palier: c.palier ?? client.palier,
              allergies: client.cuisine_allergies,
              refus: client.cuisine_refus,
              note: c.note,
              quantite: c.quantite ?? 1,
            };
          }),
        ...extras
          .filter((e) => e.date === date && e.repas_type === s.cle)
          .map((e) => ({ cle: e.id, nom: e.nom, palier: e.palier, allergies: e.allergies, refus: e.refus, note: e.note, quantite: e.quantite ?? 1 })),
      ].sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
      const paliers = [...PALIERS, null]
        .map((p) => ({ palier: p, lignes: lignes.filter((l) => l.palier === p) }))
        .filter((g) => g.lignes.length > 0);
      return { ...s, plat: (plats[date]?.[s.cle] ?? "").trim(), total: lignes.reduce((t, l) => t + (l.quantite ?? 1), 0), paliers };
    });
  }

  function texteFiche(date: string) {
    const f = fiche(date);
    const total = f.reduce((t, s) => t + s.total, 0);
    const lignes = [`*FICHE CUISINE — ${dateLongue(date)}*`, `Total : ${total} repas (${f.map((s) => `${s.total} ${s.libelle.toLowerCase()}`).join(" · ")})`];
    for (const s of f) {
      lignes.push("", `*${s.icone} ${s.court}${s.plat ? ` (${s.plat})` : ""} : ${s.total} repas*`);
      if (s.total === 0) lignes.push("Aucun repas");
      for (const g of s.paliers) {
        lignes.push(`*${libellePalier(g.palier)}*`);
        for (const l of g.lignes) {
          const details = [l.allergies && `⚠️ ALLERGIE : ${l.allergies}`, l.refus && `sans : ${l.refus}`, l.note && `→ ${l.note}`].filter(Boolean);
          lignes.push(`• ${nomAvecBoites(l)}${details.length ? ` — ${details.join(" — ")}` : ""}`);
        }
        lignes.push(`_Total ${libellePalier(g.palier).toLowerCase()} : ${boitesDe(g.lignes)}_`);
      }
    }
    const cols = collationsDuJour(date);
    if (cols.length) {
      lignes.push("", `*🥣 Collations : ${cols.reduce((t, c) => t + c.total, 0)}*`);
      for (const c of cols) lignes.push(`*${c.nom}* (${c.total}) : ${c.lignes.map((l) => ((l.quantite ?? 1) > 1 ? `${l.nom} ×${l.quantite}` : l.nom)).join(", ")}`);
    }
    return lignes.join("\n");
  }

  async function envoyerPdf(date: string) {
    if (!JsPdf) return setMessage("Préparation du PDF, réessayez dans une seconde.");
    const blob = genererFichePdf(JsPdf, { titreDate: dateLongue(date), services: fiche(date), logo, collations: collationsDuJour(date) });
    const fichier = new File([blob], `fiche-cuisine-${date}.pdf`, { type: "application/pdf" });
    // Téléphone : menu de partage (WhatsApp, mail…). Sinon : téléchargement.
    if (navigator.canShare?.({ files: [fichier] })) {
      try {
        await navigator.share({ files: [fichier], title: `Fiche cuisine ${dateLongue(date)}` });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    const url = URL.createObjectURL(blob);
    const lien = document.createElement("a");
    lien.href = url;
    lien.download = fichier.name;
    lien.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }

  // ---- Étiquettes des box (62 × 29 mm, une par box, ordre de la fiche) ----
  const cleDuPlat = (plat: string) => plat.trim().toLowerCase().slice(0, 120);
  type SaisieMacros = Record<keyof Macros, string>;
  const SAISIE_VIDE: SaisieMacros = { proteines: "", glucides: "", lipides: "", kcal: "" };

  async function ouvrirEtiquettes(date: string, service: Service) {
    const cle = `${date}|${service}`;
    if (etiquettesOuvert === cle) return setEtiquettesOuvert(null);
    const plat = (plats[date]?.[service] ?? "").trim();
    if (!plat) return setMessage("Écrivez d'abord le nom du plat de ce service (en haut du jour).");
    setEtiquettesOuvert(cle);
    const { data } = await supabase
      .from("application_macros_plats")
      .select("palier, proteines, glucides, lipides, kcal")
      .eq("plat_cle", cleDuPlat(plat))
      .returns<({ palier: Palier } & Macros)[]>();
    const saisie: Record<string, SaisieMacros> = {};
    for (const p of PALIERS) saisie[p] = { ...SAISIE_VIDE };
    for (const m of data ?? [])
      saisie[m.palier] = {
        proteines: m.proteines?.toString() ?? "",
        glucides: m.glucides?.toString() ?? "",
        lipides: m.lipides?.toString() ?? "",
        kcal: m.kcal?.toString() ?? "",
      };
    setSaisieMacros(saisie);
  }

  const versNombre = (t: string) => {
    const n = Number(t.replace(",", ".").trim());
    return t.trim() && Number.isFinite(n) && n >= 0 ? n : null;
  };

  async function imprimerEtiquettes(date: string, s: ReturnType<typeof fiche>[number]) {
    if (!JsPdf) return setMessage("Préparation du PDF, réessayez dans une seconde.");
    const plat = (plats[date]?.[s.cle] ?? "").trim();
    // Macros enregistrées une fois par plat et par palier.
    const lignes = PALIERS.map((p) => ({ palier: p, m: saisieMacros[p] ?? SAISIE_VIDE }))
      .filter(({ m }) => Object.values(m).some((v) => v.trim()))
      .map(({ palier, m }) => ({
        plat_cle: cleDuPlat(plat),
        palier,
        proteines: versNombre(m.proteines),
        glucides: versNombre(m.glucides),
        lipides: versNombre(m.lipides),
        kcal: versNombre(m.kcal),
        updated_at: new Date().toISOString(),
      }));
    if (lignes.length) {
      const { error } = await supabase.from("application_macros_plats").upsert(lignes, { onConflict: "plat_cle,palier" });
      if (error) return setMessage("Macros non enregistrées, réessayez.");
    }
    const macrosDe = (p: Palier | null): Macros | null => {
      const l = p ? lignes.find((x) => x.palier === p) : undefined;
      return l ? { proteines: l.proteines, glucides: l.glucides, lipides: l.lipides, kcal: l.kcal } : null;
    };
    // Une étiquette par box, dans l'ordre de la fiche (palier puis nom ; ×2 = 2 étiquettes).
    const etiquettes = s.paliers.flatMap((g) =>
      g.lignes.flatMap((l) => Array.from({ length: Math.max(1, l.quantite ?? 1) }, () => ({ prenom: prenomEtiquette(l.nom), palier: g.palier, macros: macrosDe(g.palier) })))
    );
    const sansMacros = etiquettes.filter((e) => !e.macros).length;
    if (sansMacros && !window.confirm(`${sansMacros} étiquette${sansMacros > 1 ? "s" : ""} sans macros (palier non rempli). Créer le PDF quand même ?`)) return;
    const [{ CORMORANT_BOLD, DMSANS_LEGER, DMSANS_MOYEN }] = await Promise.all([import("@/lib/polices-etiquettes")]);
    const blob = genererEtiquettesPdf(JsPdf, { serif: CORMORANT_BOLD, leger: DMSANS_LEGER, moyen: DMSANS_MOYEN }, plat, etiquettes);
    const fichier = new File([blob], `etiquettes-${date}-${s.cle === "dejeuner" ? "repas1" : "repas2"}.pdf`, { type: "application/pdf" });
    // iPhone : menu de partage → « Imprimer » (ou AirDrop, Fichiers…). Sinon : ouverture du PDF.
    if (navigator.canShare?.({ files: [fichier] })) {
      try {
        await navigator.share({ files: [fichier], title: `Étiquettes ${s.libelle.toLowerCase()} ${dateLongue(date)}` });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    const url = URL.createObjectURL(blob);
    const lien = document.createElement("a");
    lien.href = url;
    lien.download = fichier.name;
    lien.click();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
  }

  async function copierFiche(date: string) {
    try {
      await navigator.clipboard.writeText(texteFiche(date));
      setMessage("Fiche copiée : collez-la dans WhatsApp.");
    } catch {
      setMessage("Copie impossible sur cet appareil.");
    }
  }

  // ---- « Ma semaine » : lien client et semaines à valider ----

  // Envoie au client son lien personnel sur WhatsApp (créé la première fois).
  // Crée le lien personnel s'il n'existe pas encore (renvoie le jeton).
  async function creerLien(nom: string) {
    const fc = fiches.get(cleNom(nom));
    if (!fc) {
      setMessage("Enregistrez d'abord sa fiche (bouton Enregistrer), puis renvoyez le lien.");
      return null;
    }
    if (fc.jeton) return fc.jeton;
    const jeton = nouveauJeton();
    const { error } = await supabase.from("application_personnes").update({ jeton }).eq("id", fc.id);
    if (error) {
      setMessage("Lien impossible à créer, réessayez.");
      return null;
    }
    setFiches((m) => new Map(m).set(cleNom(nom), { ...fc, jeton }));
    return jeton;
  }
  const lienEspace = (nom: string) => {
    const jeton = fiches.get(cleNom(nom))?.jeton;
    return jeton && typeof window !== "undefined" ? `${window.location.origin}/ma-semaine/${jeton}` : null;
  };

  async function envoyerLien(nom: string, telephone: string | null) {
    const fc = fiches.get(cleNom(nom));
    const jeton = await creerLien(nom);
    if (!fc || !jeton) return;
    const lien = `${window.location.origin}/ma-semaine/${jeton}`;
    const prenom = nom.trim().split(/\s+/)[0];
    const texteLien = `Bonjour ${prenom} 👋 Voici ton espace Chef2Box : tu y commandes tes repas (1 ou 2 par jour) avec le menu et le prix, tu modifies jusqu'à la veille 22 h et tu suis tes paiements. Garde ce lien : ${lien}`;
    const numero = numeroWa(telephone ?? fc.telephone);
    window.open(numero ? `https://wa.me/${numero}?text=${encodeURIComponent(texteLien)}` : `https://wa.me/?text=${encodeURIComponent(texteLien)}`, "_blank");
  }

  const resumeRepas = (repas: { date: string; service: Service }[], colls: CollationChoisie[] = []) =>
    [
      ...[...repas].sort((a, b) => (a.date + a.service).localeCompare(b.date + b.service)).map((r) => `${jourCourt(r.date)} ${r.service === "dejeuner" ? "repas 1" : "repas 2"}`),
      ...[...colls].sort((a, b) => a.date.localeCompare(b.date)).map((c) => `${jourCourt(c.date)} 🥣 ${nomCollation(c.collation)}`),
    ].join(", ");

  // Valide une semaine envoyée : fiche mise à jour, repas ajoutés au planning.
  async function validerDemande(d: DemandeSemaine) {
    const nom = d.personne?.nom;
    if (!nom) return;
    debut(d.id);
    const fc = fiches.get(cleNom(nom));
    const majFiche = {
      allergies: d.allergies,
      refus: d.refus,
      quartier: d.quartier,
      zone: d.zone,
      ...(d.adresse ? { adresse: d.adresse } : {}),
      ...(d.lat != null && d.lng != null ? { lat: d.lat, lng: d.lng } : {}),
      ...(d.note ? { note: d.note } : {}),
      updated_at: new Date().toISOString(),
    };
    const { error: e1 } = await supabase.from("application_personnes").update(majFiche).eq("id", d.personne_id);
    const dates = [...new Set(d.repas.map((r) => r.date))];
    const { data: existants } = await supabase
      .from("application_cuisine_extras")
      .select("date, repas_type")
      .ilike("nom", nom.replace(/[%_\\]/g, "\\$&"))
      .in("date", dates)
      .returns<{ date: string; repas_type: Service }[]>();
    const manquants = d.repas.filter((r) => !(existants ?? []).some((x) => x.date === r.date && x.repas_type === r.service));
    const { error: e2 } = manquants.length
      ? await supabase.from("application_cuisine_extras").insert(
          manquants.map((r) => ({
            date: r.date,
            repas_type: r.service,
            nom,
            palier: fc?.palier ?? null,
            allergies: d.allergies,
            refus: d.refus,
            note: d.note ?? fc?.note ?? null,
            telephone: fc?.telephone ?? d.personne?.telephone ?? null,
            adresse: d.adresse ?? fc?.adresse ?? null,
            lat: d.lat,
            lng: d.lng,
          }))
        )
      : { error: null };
    // Collations demandées : au planning des collations.
    const { error: e4 } = (d.collations ?? []).length
      ? await supabase
          .from("application_collations")
          .upsert(
            (d.collations ?? []).map((c) => ({ date: c.date, nom, choix: c.collation })),
            { onConflict: "date,cle,choix", ignoreDuplicates: true }
          )
      : { error: null };
    const { error: e3 } = await supabase
      .from("application_demandes_semaine")
      .update({ statut: "validee", traitee_le: new Date().toISOString() })
      .eq("id", d.id);
    fin(d.id);
    if (e1 || e2 || e3 || e4) return setMessage("Validation incomplète, réessayez.");
    // Première commande validée : son questionnaire passe en « client ».
    const derniers9 = (fiches.get(cleNom(nom ?? ""))?.telephone ?? d.personne?.telephone ?? "").replace(/[^\d]/g, "").slice(-9);
    if (derniers9.length === 9)
      await supabase.from("application_questionnaires").update({ suivi: "client" }).ilike("telephone", `%${derniers9}%`);
    // On rouvre la semaine concernée pour voir la personne au planning.
    window.location.href = `/admin/cuisine?date=${[...d.repas.map((r) => r.date), ...(d.collations ?? []).map((c) => c.date)].sort()[0] ?? d.semaine}`;
  }

  // L'admin change les jours d'une semaine à valider, sans limite d'heure
  // (ex. un client qui voulait demain mais après 22 h). Prix recalculé.
  async function modifierDemande(d: DemandeSemaine, date: string, service: Service) {
    const present = d.repas.some((r) => r.date === date && r.service === service);
    const repas = present ? d.repas.filter((r) => !(r.date === date && r.service === service)) : [...d.repas, { date, service }];
    repas.sort((a, b) => (a.date + a.service).localeCompare(b.date + b.service));
    const fc = d.personne ? fiches.get(cleNom(d.personne.nom)) : undefined;
    const prix = prixDemande(repas, d.zone, tarifs, { remise: fc?.remise ?? 0, livraisonOfferte: !!fc?.livraison_offerte }, d.collations ?? []);
    const maj = { repas, prix_repas: prix.prixRepas, prix_livraison: prix.prixLivraison, total: prix.total };
    debut(d.id);
    const { error } = await supabase.from("application_demandes_semaine").update(maj).eq("id", d.id);
    fin(d.id);
    if (error) return setMessage("Modification non enregistrée, réessayez.");
    setDemandes((prev) => prev.map((x) => (x.id === d.id ? { ...x, ...maj } : x)));
  }

  async function refuserDemande(d: DemandeSemaine) {
    if (!window.confirm(`Refuser la semaine de ${d.personne?.nom ?? "ce client"} ?`)) return;
    const { error } = await supabase
      .from("application_demandes_semaine")
      .update({ statut: "refusee", traitee_le: new Date().toISOString() })
      .eq("id", d.id);
    if (error) return setMessage("Refus impossible, réessayez.");
    setDemandes((prev) => prev.filter((x) => x.id !== d.id));
  }

  // Menu de la semaine en texte (WhatsApp, Instagram…).
  function texteMenu() {
    const lignes = [`*MENU CHEF2BOX — semaine du ${dateCourte(lundi, { day: "numeric", month: "long" })}*`, ""];
    for (const d of jours) {
      const m = plats[d];
      lignes.push(`*${dateCourte(d, { weekday: "long", day: "numeric" })}*`);
      lignes.push(`1️⃣ ${m?.dejeuner?.trim() || "—"}`);
      lignes.push(`2️⃣ ${m?.diner?.trim() || "—"}`);
      lignes.push("");
    }
    return lignes.join("\n").trim();
  }

  // Nom d'une collation (catalogue partagé) : change partout, comme un plat.
  async function renommerCollation(id: string, valeur: string) {
    const nom = valeur.trim().slice(0, 80);
    if (!nom || nom === catalogue.find((c) => c.id === id)?.nom) return;
    const nouveau = catalogue.map((c) => (c.id === id ? { ...c, nom } : c));
    const { error } = await supabase.from("application_parametres").upsert({ cle: "collations", valeur: nouveau }, { onConflict: "cle" });
    if (error) return setMessage("Nom de collation non enregistré, réessayez.");
    setCatalogue(nouveau);
    setMessage("Collation renommée ✓");
  }
  async function ajouterCollation() {
    const id = `c${Math.max(0, ...catalogue.map((c) => Number(c.id.slice(1)) || 0)) + 1}`;
    const nouveau = [...catalogue, { id, nom: "Nouvelle collation" }];
    const { error } = await supabase.from("application_parametres").upsert({ cle: "collations", valeur: nouveau }, { onConflict: "cle" });
    if (!error) setCatalogue(nouveau);
  }
  async function retirerCollation(id: string) {
    if (!window.confirm(`Retirer « ${nomCollation(id)} » du menu ? Les collations déjà commandées restent.`)) return;
    const nouveau = catalogue.filter((c) => c.id !== id);
    if (!nouveau.length) return setMessage("Gardez au moins une collation.");
    const { error } = await supabase.from("application_parametres").upsert({ cle: "collations", valeur: nouveau }, { onConflict: "cle" });
    if (!error) setCatalogue(nouveau);
  }

  async function enregistrerPlat(date: string, service: Service, valeur: string) {
    const plat = valeur.trim().slice(0, 120) || null;
    const { error } = await supabase.from("application_cuisine_services").upsert({ date, repas_type: service, plat }, { onConflict: "date,repas_type" });
    if (error) setMessage("Plat non enregistré, réessayez.");
  }

  const titreSemaine = `${dateCourte(lundi, { day: "numeric", month: "short" })} – ${dateCourte(vendredi, { day: "numeric", month: "short" })}`;
  const nbAllergies = (f: ReturnType<typeof fiche>) => f.reduce((t, s) => t + s.paliers.reduce((u, g) => u + g.lignes.filter((l) => l.allergies).length, 0), 0);

  // Cases midi/soir × jours du formulaire d'ajout.
  const cases = (joursGrille: string[], estCoche: (d: string, s: Service) => boolean, basculer: (d: string, s: Service) => void) => (
    <div className="mt-2 grid grid-cols-[30px_repeat(5,minmax(0,1fr))] gap-1">
      <span />
      {joursGrille.map((d) => (
        <span key={d} className="text-center text-[10px] font-bold uppercase leading-tight text-c2b-muted">
          {jourCourt(d)}
          <span className="block font-semibold">{dateCourte(d, { day: "numeric" })}</span>
        </span>
      ))}
      {SERVICES.map((s) => (
        <Fragment key={s.cle}>
          <span className="flex items-center justify-center text-base" title={s.libelle}>
            {s.icone}
          </span>
          {joursGrille.map((d) => {
            const actif = estCoche(d, s.cle);
            const passe = d < aujourdhui;
            return (
              <button
                key={d}
                type="button"
                disabled={passe}
                onClick={() => basculer(d, s.cle)}
                aria-pressed={actif}
                aria-label={`${s.libelle} ${dateCourte(d, { weekday: "long" })}`}
                className={`h-10 rounded-xl text-sm font-bold transition ${
                  actif ? ALLUME[s.cle] : "bg-white border border-c2b-green/15 text-transparent"
                } ${passe ? "opacity-30" : ""}`}
              >
                ✓
              </button>
            );
          })}
        </Fragment>
      ))}
    </div>
  );

  const personneModifiee = formulaire?.cle ? personnes.get(formulaire.cle) : undefined;
  const champsFormulaire = formulaire && (
    <section className="carte p-4 space-y-3 border-c2b-gold/50">
      <p className="flex items-center gap-2 font-bold text-c2b-green">
        <UserPlus size={17} /> {formulaire.cle ? `Fiche de ${formulaire.nom}` : "Ajouter une personne"}
      </p>
      {formulaire.clientId ? (
        <p className="text-sm font-bold text-c2b-green">
          {formulaire.nom} <span className="text-xs font-semibold text-c2b-muted">· client de l&apos;appli</span>
        </p>
      ) : (
        <input
          autoFocus={!formulaire.cle}
          value={formulaire.nom}
          onChange={(e) => setFormulaire({ ...formulaire, nom: e.target.value })}
          placeholder="Nom (ex : Yasmine B.)"
          maxLength={80}
          autoComplete="off"
          className="champ py-2.5 font-bold"
        />
      )}
      {suggestions.length > 0 && (
        <ul className="-mt-1 overflow-hidden rounded-xl border border-c2b-green/10 bg-white">
          {suggestions.map((s) => (
            <li key={s.cle}>
              <button
                type="button"
                onClick={() => choisirSuggestion(s)}
                className="w-full border-b border-c2b-green/5 px-3 py-2 text-left last:border-b-0 hover:bg-c2b-cream"
              >
                <span className="text-sm font-bold text-c2b-green">{s.nom}</span>
                <span className="ml-1.5 text-xs text-c2b-muted">
                  {[s.palier && libellePalier(s.palier), s.clientId ? "client de l'appli" : "déjà venu(e)"].filter(Boolean).join(" · ")}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="-mb-2 text-[11px] font-bold text-c2b-muted">Téléphone</p>
      <div className="grid grid-cols-[1fr_auto] gap-2">
        <input
          value={formulaire.telephone}
          onChange={(e) => setFormulaire({ ...formulaire, telephone: e.target.value })}
          placeholder="Téléphone (ex : 06 12 34 56 78)"
          inputMode="tel"
          maxLength={30}
          className="champ mt-1 py-2.5 text-sm font-normal"
        />
        {numeroWa(formulaire.telephone) && (
          <span className="flex gap-1.5">
            <a
              href={`https://wa.me/${numeroWa(formulaire.telephone)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-[#25D366] text-white"
              aria-label={`WhatsApp à ${formulaire.nom}`}
            >
              <MessageCircle size={18} />
            </a>
            <a
              href={`tel:+${numeroWa(formulaire.telephone)}`}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-c2b-green/20 text-c2b-green"
              aria-label={`Appeler ${formulaire.nom}`}
            >
              <Phone size={17} />
            </a>
          </span>
        )}
      </div>
      <label className="block text-[11px] font-bold text-c2b-muted">
        Adresse
        <input
          value={formulaire.adresse}
          onChange={(e) => setFormulaire({ ...formulaire, adresse: e.target.value })}
          placeholder="Adresse de livraison (repère pour le livreur)"
          maxLength={200}
          className="champ mt-1 py-2.5 text-sm font-normal"
        />
      </label>
      <div className="flex flex-wrap gap-1.5">
        {PALIERS.map((pl) => (
          <button
            key={pl}
            type="button"
            onClick={() => setFormulaire({ ...formulaire, palier: formulaire.palier === pl ? "" : pl })}
            className={`rounded-full px-3 py-1.5 text-xs font-bold ${
              formulaire.palier === pl ? "bg-c2b-gold text-c2b-green" : "bg-white border border-c2b-green/15 text-c2b-green"
            }`}
          >
            {libellePalier(pl)}
          </button>
        ))}
      </div>
      <label className="block text-[11px] font-bold text-c2b-muted">
        ⚠️ Allergies
        <input
          value={formulaire.allergies}
          onChange={(e) => setFormulaire({ ...formulaire, allergies: e.target.value })}
          placeholder="Allergies (ex : arachides, lactose)"
          maxLength={300}
          className="champ mt-1 py-2.5 text-sm font-normal"
        />
      </label>
      <label className="block text-[11px] font-bold text-c2b-muted">
        Ne mange pas
        <input
          value={formulaire.refus}
          onChange={(e) => setFormulaire({ ...formulaire, refus: e.target.value })}
          placeholder="Ne mange pas (ex : parmesan, oignon)"
          maxLength={300}
          className="champ mt-1 py-2.5 text-sm font-normal"
        />
      </label>
      <label className="block text-[11px] font-bold text-c2b-muted">
        Consigne cuisine
        <input
          value={formulaire.note}
          onChange={(e) => setFormulaire({ ...formulaire, note: e.target.value })}
          placeholder="Consigne pour la cuisine (facultatif)"
          maxLength={200}
          className="champ mt-1 py-2.5 text-sm font-normal"
        />
      </label>
      {personneModifiee ? (
        <>
          {!estPartenaire(personneModifiee) && (
            <div className="rounded-xl bg-white p-3">
              <p className="text-xs font-bold text-c2b-muted">
                📅 Ses repas · semaine du {dateCourte(jours[0], { day: "numeric", month: "short" })} au {dateCourte(jours[4], { day: "numeric", month: "short" })}
              </p>
              {cases(
                jours,
                (d, sv) => coche(personneModifiee, d, sv),
                (d, sv) => {
                  const actif = coche(personneModifiee, d, sv);
                  if (actif && !window.confirm(`Enlever le ${sv === "dejeuner" ? "repas 1" : "repas 2"} de ${personneModifiee.nom} (${dateLongue(d)}) ?`)) return;
                  poser(personneModifiee, d, sv, !actif);
                }
              )}
              <p className="mt-1.5 text-[11px] text-c2b-muted">Touchez une case pour ajouter ou enlever un repas. Enregistré tout de suite.</p>
            </div>
          )}
          {!personneModifiee.clientId && (
            <div className="space-y-1.5 rounded-xl bg-white p-3">
              <p className="text-xs font-bold text-c2b-muted">📲 Lien « Mon espace » (commandes du client)</p>
              {lienEspace(personneModifiee.nom) ? (
                <p className="select-all break-all rounded-lg bg-c2b-cream px-2.5 py-2 text-xs text-c2b-green">{lienEspace(personneModifiee.nom)}</p>
              ) : (
                <button type="button" onClick={() => creerLien(personneModifiee.nom)} className="btn-secondary w-full py-2 text-xs">
                  Créer son lien
                </button>
              )}
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => envoyerLien(personneModifiee.nom, texte(formulaire.telephone, 30))}
                  className="rounded-full bg-[#25D366] py-2 text-xs font-bold text-white"
                >
                  WhatsApp
                </button>
                <button
                  type="button"
                  disabled={!lienEspace(personneModifiee.nom)}
                  onClick={() => {
                    const lien = lienEspace(personneModifiee.nom);
                    if (lien)
                      navigator.clipboard
                        .writeText(lien)
                        .then(() => setMessage("Lien copié ✓"))
                        .catch(() => window.prompt("Copiez ce lien :", lien));
                  }}
                  className="btn-secondary py-2 text-xs disabled:opacity-40"
                >
                  Copier
                </button>
                <a
                  href={lienEspace(personneModifiee.nom) ?? undefined}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`btn-secondary py-2 text-xs ${lienEspace(personneModifiee.nom) ? "" : "pointer-events-none opacity-40"}`}
                >
                  Ouvrir
                </a>
              </div>
            </div>
          )}
          {!personneModifiee.clientId && (
            <div className="space-y-2 rounded-xl bg-white p-3">
              <p className="text-xs font-bold text-c2b-muted">💰 Son prix</p>
              <label className="flex items-center gap-2 text-sm font-semibold text-c2b-green">
                <input
                  type="checkbox"
                  checked={!!formulaire.livraisonOfferte}
                  onChange={(e) => setFormulaire({ ...formulaire, livraisonOfferte: e.target.checked })}
                  className="h-5 w-5 accent-[#1c2e1e]"
                />
                🚚 Livraison offerte
              </label>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-sm font-semibold text-c2b-green">Remise</span>
                {[0, 5, 10, 15, 20, 30, 50, 100].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setFormulaire({ ...formulaire, remise: r })}
                    className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                      (formulaire.remise ?? 0) === r ? "bg-c2b-gold text-c2b-green" : "bg-c2b-cream border border-c2b-green/15 text-c2b-green"
                    }`}
                  >
                    {r === 0 ? "Aucune" : r === 100 ? "🎁 Offert" : `${r} %`}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-c2b-muted">Appliqué à son espace de commande et dans Paiements. Touchez Enregistrer.</p>
            </div>
          )}
          <p className="text-[11px] text-c2b-muted">S&apos;applique à sa fiche et à tous ses repas, cette semaine et les suivantes.</p>
          <div className="rounded-xl bg-white p-3">
            <p className="text-xs font-bold text-c2b-muted">Paiements des dernières semaines</p>
            {historique === null ? (
              <p className="mt-1 text-xs text-c2b-muted">Chargement…</p>
            ) : historique.length === 0 ? (
              <p className="mt-1 text-xs text-c2b-muted">Aucun paiement enregistré.</p>
            ) : (
              <ul className="mt-1.5 space-y-1">
                {historique.map((h) => {
                  const reste = Math.max(0, h.montant - h.recu);
                  return (
                    <li key={h.semaine} className="flex items-baseline justify-between text-sm">
                      <span className="text-c2b-text">Sem. du {dateCourte(h.semaine, { day: "numeric", month: "short" })}</span>
                      <span className="tabular-nums">
                        {h.montant} DH ·{" "}
                        {reste === 0 && h.montant > 0 ? (
                          <strong className="text-emerald-700">payé ✓</strong>
                        ) : (
                          <strong className="text-red-700">reste {reste} DH</strong>
                        )}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          {jourOuvert && SERVICES.some((s) => coche(personneModifiee, jourOuvert, s.cle)) && (
            <div className="rounded-xl bg-white p-3">
              <p className="text-xs font-bold text-c2b-muted">Nombre de boîtes le {dateLongue(jourOuvert)}</p>
              <div className="mt-2 space-y-2">
                {SERVICES.filter((s) => coche(personneModifiee, jourOuvert, s.cle)).map((s) => {
                  const ligne = personneModifiee.clientId ? commandeDe(personneModifiee, jourOuvert, s.cle) : extraDe(personneModifiee, jourOuvert, s.cle);
                  const q = ligne?.quantite ?? 1;
                  const attente = occupe(`${personneModifiee.cle}|${jourOuvert}|${s.cle}`);
                  return (
                    <div key={s.cle} className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-c2b-green">
                        {s.icone} {s.libelle}
                      </span>
                      <span className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => changerQuantite(personneModifiee, jourOuvert, s.cle, q - 1)}
                          disabled={attente || q <= 1}
                          className="w-9 h-9 rounded-full border border-c2b-green/20 text-lg font-bold text-c2b-green disabled:opacity-30"
                          aria-label={`Une boîte de moins, ${s.libelle.toLowerCase()}`}
                        >
                          −
                        </button>
                        <span className="w-8 text-center text-lg font-extrabold tabular-nums text-c2b-green">{q}</span>
                        <button
                          type="button"
                          onClick={() => changerQuantite(personneModifiee, jourOuvert, s.cle, q + 1)}
                          disabled={attente || q >= 100}
                          className="w-9 h-9 rounded-full border border-c2b-green/20 text-lg font-bold text-c2b-green disabled:opacity-30"
                          aria-label={`Une boîte de plus, ${s.libelle.toLowerCase()}`}
                        >
                          +
                        </button>
                      </span>
                    </div>
                  );
                })}
              </div>
              <p className="mt-2 text-[11px] text-c2b-muted">
                Ex. le vendredi en double pour le samedi, ou 2 portions. Compté en cuisine, dans le sac, et au paiement (prix d&apos;un repas par boîte en plus).
              </p>
            </div>
          )}
          <div className="flex flex-wrap gap-1.5">
            {SERVICES.map((s) => (
              <button
                key={s.cle}
                type="button"
                onClick={() => toutLaSemaine(personneModifiee, s.cle)}
                className="rounded-full bg-white border border-c2b-green/15 px-3 py-1.5 text-xs font-bold text-c2b-green"
              >
                {s.icone} {s.libelle} toute la semaine
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setFormulaire(null);
                retirer(personneModifiee);
              }}
              className="rounded-full border border-red-200 px-3 py-1.5 text-xs font-bold text-red-700"
            >
              Retirer du planning
            </button>
          </div>
        </>
      ) : (
        <div>
          <p className="mb-1 text-xs font-bold text-c2b-muted">Ses repas</p>
          {(() => {
            const joursForm = Array.from({ length: 5 }, (_, k) => decalerDate(formulaire.semaine, k));
            const dansSemaine = (c: string) => c.slice(0, 10) >= formulaire.semaine && c.slice(0, 10) <= joursForm[4];
            const semaines = new Set(formulaire.cases.map((c) => lundiDe(c.slice(0, 10))));
            // Premier jour possible : aujourd'hui au plus tôt, ou le jour « Commence le » choisi.
            const premier = [aujourdhui, formulaire.debut && formulaire.debut >= formulaire.semaine && formulaire.debut <= joursForm[4] ? formulaire.debut : ""]
              .filter(Boolean)
              .sort()
              .at(-1)!;
            return (
              <>
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setFormulaire({ ...formulaire, semaine: decalerDate(formulaire.semaine, -7), debut: undefined })}
                    disabled={joursForm[4] < aujourdhui || formulaire.semaine <= lundiDe(aujourdhui)}
                    className="w-9 h-9 rounded-full flex items-center justify-center text-c2b-green hover:bg-c2b-green/[0.06] disabled:opacity-25"
                    aria-label="Semaine précédente"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <p className="text-center text-xs font-bold text-c2b-green">
                    Semaine du {dateCourte(formulaire.semaine, { day: "numeric", month: "short" })} au{" "}
                    {dateCourte(joursForm[4], { day: "numeric", month: "short" })}
                  </p>
                  <button
                    type="button"
                    onClick={() => setFormulaire({ ...formulaire, semaine: decalerDate(formulaire.semaine, 7), debut: undefined })}
                    className="w-9 h-9 rounded-full flex items-center justify-center text-c2b-green hover:bg-c2b-green/[0.06]"
                    aria-label="Semaine suivante"
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
                <div className="mt-1 flex items-center gap-1">
                  <span className="mr-1 text-[11px] font-bold text-c2b-muted">Commence le</span>
                  {joursForm.map((d) => {
                    const choisi = d === (joursForm.find((x) => x >= premier) ?? "");
                    return (
                      <button
                        key={d}
                        type="button"
                        disabled={d < aujourdhui}
                        onClick={() => setFormulaire({ ...formulaire, debut: d })}
                        className={`flex-1 rounded-lg py-1 text-[11px] font-bold disabled:opacity-25 ${
                          choisi ? "bg-c2b-gold text-c2b-green" : "bg-white border border-c2b-green/15 text-c2b-green"
                        }`}
                      >
                        {jourCourt(d)}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {(
                    [
                      ["1️⃣ Repas 1", ["dejeuner"]],
                      ["2️⃣ Repas 2", ["diner"]],
                      ["Les 2 repas", ["dejeuner", "diner"]],
                    ] as const
                  ).map(([libelle, services]) => (
                    <button
                      key={libelle}
                      type="button"
                      onClick={() =>
                        setFormulaire({
                          ...formulaire,
                          // Remplace les cases de cette semaine seulement (les autres semaines restent).
                          cases: [
                            ...formulaire.cases.filter((c) => !dansSemaine(c)),
                            ...joursForm.filter((d) => d >= premier).flatMap((d) => services.map((sv) => `${d}|${sv}`)),
                          ],
                        })
                      }
                      className="rounded-full bg-white border border-c2b-green/15 px-3 py-1.5 text-xs font-bold text-c2b-green"
                    >
                      {libelle}
                    </button>
                  ))}
                </div>
                {cases(
                  joursForm,
                  (d, s) => formulaire.cases.includes(`${d}|${s}`),
                  (d, s) => {
                    const k = `${d}|${s}`;
                    setFormulaire({ ...formulaire, cases: formulaire.cases.includes(k) ? formulaire.cases.filter((x) => x !== k) : [...formulaire.cases, k] });
                  }
                )}
                {formulaire.cases.length > 0 && (
                  <p className="mt-1.5 text-[11px] font-semibold text-c2b-green">
                    {formulaire.cases.length} repas coché{formulaire.cases.length > 1 ? "s" : ""}
                    {semaines.size > 1 ? ` sur ${semaines.size} semaines` : ""} · changez de semaine avec ◀ ▶ pour en ajouter d&apos;autres
                  </p>
                )}
              </>
            );
          })()}
        </div>
      )}
      {message && <p className="rounded-xl bg-c2b-gold/15 px-3 py-2 text-sm font-semibold text-c2b-green">{message}</p>}
      <div className="flex gap-2">
        <button onClick={enregistrerFormulaire} disabled={occupe("formulaire")} className="btn-primary flex-1 py-2.5 text-sm">
          {occupe("formulaire") ? "Enregistrement..." : formulaire.cle ? "Enregistrer" : "Ajouter"}
        </button>
        <button onClick={() => setFormulaire(null)} className="btn-secondary flex-1 py-2.5 text-sm">
          Annuler
        </button>
      </div>
    </section>
  );

  // Contenu d'un jour déroulé : plats, clients (midi / soir), fiche à l'écran.
  // Mise en sacs : un sac par personne, avec ses boîtes du jour (midi, soir).
  function sacsJour(date: string) {
    type Boite = { palier: Palier | null; note: string | null; quantite: number };
    const sacs = Array.from(personnes.values())
      .map((p) => {
        const boite = (s: Service): Boite | null => {
          if (p.clientId) {
            const c = commandeDe(p, date, s);
            return c ? { palier: c.palier ?? parClient.get(p.clientId)?.palier ?? null, note: c.note, quantite: c.quantite ?? 1 } : null;
          }
          const e = extraDe(p, date, s);
          return e ? { palier: e.palier, note: e.note, quantite: e.quantite ?? 1 } : null;
        };
        return { p, midi: boite("dejeuner"), soir: boite("diner"), cle: `${date}|${p.cle}` };
      })
      .filter((x) => x.midi || x.soir)
      .sort((a, b) => parNom(a.p, b.p));
    const pretDe = (x: { p: Personne }) => etatSac(date, x.p.cle).pret;
    const livreDe = (x: { p: Personne }) => etatSac(date, x.p.cle).livre;
    const prets = sacs.filter(pretDe).length;
    const livres = sacs.filter(livreDe).length;
    const groupes = [
      { titre: "Les 2 repas", aide: "2 boîtes dans le sac", sacs: sacs.filter((x) => x.midi && x.soir), fond: FORMULES.deux.badge },
      { titre: "1️⃣ Repas 1 seulement", aide: "1 boîte", sacs: sacs.filter((x) => x.midi && !x.soir), fond: FORMULES.midi.badge },
      { titre: "2️⃣ Repas 2 seulement", aide: "1 boîte", sacs: sacs.filter((x) => !x.midi && x.soir), fond: FORMULES.soir.badge },
    ];
    const etiquette = (icone: string, libelle: string, b: Boite) => (
      <span className="rounded-full bg-white border border-c2b-green/15 px-2 py-0.5 text-[11px] font-bold text-c2b-green">
        {icone} {libelle}
        {b.quantite > 1 && <strong className="text-red-700"> ×{b.quantite}</strong>} · {b.palier ?? "—"}
      </span>
    );
    if (sacs.length === 0) return <p className="py-2 text-sm text-c2b-muted">Aucun repas ce jour-là.</p>;
    return (
      <div className="space-y-4">
        <Legende />
        <div>
          <div className="flex items-baseline justify-between text-sm">
            <span className="font-bold text-c2b-green">
              {prets} / {sacs.length} sacs prêts
              <span className="ml-2 text-xs font-semibold text-c2b-muted">· 🚚 {livres} livré{livres > 1 ? "s" : ""}</span>
            </span>
            <button onClick={() => setMasquerPrets((m) => !m)} className="text-xs font-semibold text-c2b-gold">
              {masquerPrets ? "Afficher les sacs prêts" : "Masquer les sacs prêts"}
            </button>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-black/5">
            <div className="h-full rounded-full bg-c2b-green transition-all" style={{ width: `${(prets / sacs.length) * 100}%` }} />
          </div>
        </div>
        {groupes
          .filter((g) => g.sacs.length > 0)
          .map((g) => {
            const visibles = g.sacs.filter((x) => !masquerPrets || !pretDe(x));
            return (
              <section key={g.titre}>
                <h3 className={`flex items-baseline justify-between rounded-lg px-3 py-2 ${g.fond}`}>
                  <span className="font-bold">{g.titre}</span>
                  <span className="text-xs font-semibold opacity-90">
                    {g.aide} · <strong>{g.sacs.length}</strong> sac{g.sacs.length > 1 ? "s" : ""}
                  </span>
                </h3>
                {visibles.length === 0 && <p className="px-1 py-2 text-xs text-c2b-muted">Tous prêts ✓</p>}
                <ul className="mt-1.5 space-y-1.5">
                  {visibles.map(({ p, midi, soir, cle }) => {
                    const pret = pretDe({ p });
                    const livre = livreDe({ p });
                    const f = formuleDe(!!midi, !!soir)!;
                    const notes = [midi?.note && `repas 1 : ${midi.note}`, soir?.note && `repas 2 : ${soir.note}`].filter(Boolean);
                    return (
                      <li key={cle} className={`relative overflow-hidden rounded-xl ${f.fond}`}>
                        <span className={`absolute inset-y-0 left-0 w-2 ${f.barre}`} />
                        <button onClick={() => basculerSac(date, p.cle, "pret")} aria-pressed={pret} className="flex w-full items-start gap-3 py-2.5 pl-4 pr-3 text-left">
                          <span
                            className={`mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold ${
                              pret ? "border-c2b-green bg-c2b-green text-c2b-cream" : "border-c2b-green/30 text-transparent"
                            }`}
                          >
                            ✓
                          </span>
                          <span className={`min-w-0 flex-1 ${pret ? "opacity-45" : ""}`}>
                            <span className="flex items-center justify-between gap-2">
                              <span className={`text-[15px] font-bold text-c2b-green ${pret ? "line-through" : ""}`}>{p.nom}</span>
                              <span className={`flex-shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${f.badge}`}>{f.libelle}</span>
                            </span>
                            <span className="mt-1 flex flex-wrap gap-1">
                              {midi && etiquette("1️⃣", "Repas 1", midi)}
                              {soir && etiquette("2️⃣", "Repas 2", soir)}
                            </span>
                            {(p.allergies || p.refus || notes.length > 0) && (
                              <span className="mt-1 block text-xs">
                                {p.allergies && <span className="font-bold text-red-700">⚠️ {p.allergies} </span>}
                                {p.refus && <span className="text-c2b-muted">· sans {p.refus} </span>}
                                {notes.length > 0 && <span className="italic text-c2b-muted">· {notes.join(" · ")}</span>}
                              </span>
                            )}
                          </span>
                        </button>
                        {pret && (
                          <button
                            onClick={() => basculerSac(date, p.cle, "livre")}
                            aria-pressed={livre}
                            className={`absolute bottom-2 right-3 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                              livre ? "bg-c2b-green text-c2b-cream" : "bg-white border border-c2b-green/20 text-c2b-green"
                            }`}
                          >
                            🚚 {livre ? "Livré ✓" : "Livré ?"}
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        <p className="text-[11px] text-c2b-muted">
          Touchez un nom quand son sac est fermé, puis « Livré » une fois remis. Les coches sont partagées entre tous les téléphones.
        </p>
      </div>
    );
  }

  function contenuJour(date: string) {
    const f = fiche(date);
    const total = f.reduce((t, s) => t + s.total, 0);
    // Ceux qui mangent ce jour-là d'abord, puis le reste du planning.
    const mange = (p: Personne) => SERVICES.some((s) => coche(p, date, s.cle));
    const filtre = sansAccents(rechercheJour);
    const ordre = [...liste.filter(estPartenaire), ...liste.filter((p) => !estPartenaire(p) && mange(p)), ...liste.filter((p) => !estPartenaire(p) && !mange(p))].filter((p) => !filtre || sansAccents(p.nom).includes(filtre));
    const onglets = (
      <div className="grid grid-cols-2 gap-1 rounded-full bg-c2b-green/[0.06] p-1">
        {(
          [
            ["cuisine", "🍳 Cuisine"],
            ["sacs", "🛍️ Sacs"],
          ] as const
        ).map(([v, libelle]) => (
          <button
            key={v}
            onClick={() => setVue(v)}
            className={`rounded-full py-2 text-sm font-bold ${vue === v ? "bg-c2b-green text-c2b-cream" : "text-c2b-green"}`}
          >
            {libelle}
          </button>
        ))}
      </div>
    );
    if (vue === "sacs")
      return (
        <div className="space-y-4 border-t border-c2b-green/10 px-3 pb-4 pt-3">
          {onglets}
          {sacsJour(date)}
        </div>
      );
    return (
      <div className="space-y-4 border-t border-c2b-green/10 px-3 pb-4 pt-3">
        {onglets}
        <div className="grid grid-cols-2 gap-2">
          {SERVICES.map((s) => (
            <input
              key={`${date}-${s.cle}`}
              defaultValue={plats[date]?.[s.cle] ?? ""}
              onChange={(e) => setPlats((p) => ({ ...p, [date]: { ...(p[date] ?? { dejeuner: "", diner: "" }), [s.cle]: e.target.value } }))}
              onBlur={(e) => enregistrerPlat(date, s.cle, e.target.value)}
              placeholder={`${s.icone} Plat du ${s.libelle.toLowerCase()}`}
              maxLength={120}
              className="champ py-2 text-sm"
            />
          ))}
        </div>
        {date >= DEBUT_COLLATIONS && (
          <div className="rounded-xl bg-emerald-50 p-2.5">
            <p className="mb-1.5 text-xs font-bold text-emerald-800">🥣 Collations (les mêmes chaque jour · touchez un nom pour le changer)</p>
            <div className="grid grid-cols-2 gap-2">
              {catalogue.map((c) => (
                <div key={c.id} className="relative">
                  <input
                    key={`${c.id}-${c.nom}`}
                    defaultValue={c.nom}
                    onBlur={(e) => renommerCollation(c.id, e.target.value)}
                    maxLength={80}
                    aria-label="Nom de la collation"
                    className="champ py-2 pr-7 text-sm"
                  />
                  {catalogue.length > 1 && (
                    <button
                      type="button"
                      onClick={() => retirerCollation(c.id)}
                      className="absolute right-1.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-c2b-muted"
                      aria-label={`Retirer ${c.nom}`}
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <button type="button" onClick={ajouterCollation} className="mt-1.5 text-xs font-bold text-emerald-800 underline">
              + Ajouter une collation
            </button>
          </div>
        )}

        {/* Clients : midi et soir de ce jour, d'un toucher. */}
        <div>
          <button
            onClick={() => setClientsOuverts((o) => !o)}
            aria-expanded={clientsOuverts}
            className="mb-1.5 flex w-full items-center gap-2 rounded-xl bg-c2b-green/[0.05] px-3 py-2.5 text-left"
          >
            <span className="flex-1 text-sm font-bold text-c2b-green">
              Clients du jour <span className="text-c2b-muted">({liste.filter(mange).length})</span>
            </span>
            <span className="text-xs font-semibold text-c2b-muted">{clientsOuverts ? "Replier" : "Afficher"}</span>
            <ChevronDown size={16} className={`text-c2b-muted transition-transform ${clientsOuverts ? "rotate-180" : ""}`} />
          </button>
          {clientsOuverts && liste.length > 6 && (
            <div className="relative mb-1">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-c2b-muted" />
              <input
                value={rechercheJour}
                onChange={(e) => setRechercheJour(e.target.value)}
                placeholder="Rechercher un nom"
                autoComplete="off"
                className="champ py-2 pl-8 pr-8 text-sm"
              />
              {rechercheJour && (
                <button
                  onClick={() => setRechercheJour("")}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-c2b-muted"
                  aria-label="Effacer la recherche"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          )}
          {clientsOuverts && (
            <>
          {ordre.length === 0 && (
              <p className="py-2 text-sm text-c2b-muted">
                {filtre ? "Personne de ce nom dans le planning : ajoutez-la ci-dessous." : "Personne dans le planning cette semaine."}
              </p>
            )}
            <div className="mb-2">
              <Legende />
              <p className="mt-1.5 text-[11px] text-c2b-muted">
                1️⃣ / 2️⃣ : ajouter ou enlever ce repas · 🗑️ : retirer du jour · nom : modifier sa fiche. Le client le voit dans son espace en rouvrant son lien.
              </p>
            </div>
            <ul className="space-y-1.5">
              {ordre.map((p) =>
                formulaire?.cle === p.cle ? (
                  <li key={p.cle} className="py-2">
                    {champsFormulaire}
                  </li>
                ) : (
                  <li
                    key={p.cle}
                    className={`relative flex flex-wrap items-center gap-2 overflow-hidden rounded-xl py-2 pl-4 pr-2 ${formuleDe(coche(p, date, "dejeuner"), coche(p, date, "diner"))?.fond ?? "bg-white/60"}`}
                  >
                    <span className={`absolute inset-y-0 left-0 w-2 ${formuleDe(coche(p, date, "dejeuner"), coche(p, date, "diner"))?.barre ?? "bg-black/5"}`} />
                    <button onClick={() => ouvrirModification(p)} className="min-w-0 flex-1 text-left" aria-label={`Modifier ${p.nom}`}>
                      <p className={`truncate text-sm font-bold ${mange(p) ? "text-c2b-green" : "text-c2b-muted"}`}>
                        {p.nom}
                        {!p.clientId && fiches.get(cleNom(p.nom))?.gamme === "bien_manger" && (
                          <span className="ml-1.5 rounded-full bg-emerald-600/10 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">🍽️ Bien manger</span>
                        )}
                      </p>
                      {(() => {
                        const f = formuleDe(coche(p, date, "dejeuner"), coche(p, date, "diner"));
                        return f ? (
                          <span className={`mt-0.5 inline-block rounded-full px-2 py-0.5 text-[10px] font-extrabold ${f.badge}`}>{f.libelle}</span>
                        ) : (
                          <span className="mt-0.5 inline-block text-[10px] font-semibold text-c2b-muted">Ne mange pas ce jour</span>
                        );
                      })()}
                      {(p.allergies || p.refus || p.note) && (
                        <p className="truncate text-[11px] text-c2b-muted">
                          {p.allergies && <span className="font-bold text-red-700">⚠️ {p.allergies} </span>}
                          {p.refus && <span>· sans {p.refus} </span>}
                          {p.note && <span className="italic">· {p.note}</span>}
                        </p>
                      )}
                    </button>
                    <button
                      onClick={() => setPalierOuvert(palierOuvert === p.cle ? null : p.cle)}
                      disabled={occupe(p.cle)}
                      aria-expanded={palierOuvert === p.cle}
                      aria-label={`Palier de ${p.nom}`}
                      className="flex h-10 min-w-[40px] flex-shrink-0 items-center justify-center rounded-xl border border-c2b-gold/50 bg-white px-1.5 text-xs font-extrabold text-c2b-green disabled:opacity-50"
                    >
                      {p.palier ?? "P ?"}
                    </button>
                    {estPartenaire(p) && SERVICES.map((s) => {
                      const q = extraDe(p, date, s.cle)?.quantite ?? 0;
                      const attente = occupe(`${p.cle}|${date}|${s.cle}`);
                      return (
                        <div
                          key={s.cle}
                          className={`flex h-10 flex-shrink-0 items-center gap-0.5 rounded-xl px-1 text-xs font-bold ${
                            q > 0 ? ALLUME[s.cle] : "bg-white border border-c2b-green/15 text-c2b-muted"
                          } ${attente ? "opacity-50" : ""}`}
                        >
                          <button
                            disabled={attente || q === 0}
                            onClick={() => reglerPartenaire(p, date, s.cle, q - 1)}
                            className="h-7 w-6 rounded-lg bg-white/70 text-c2b-green disabled:opacity-30"
                            aria-label={`${s.libelle} moins`}
                          >
                            −
                          </button>
                          <span className="min-w-[30px] text-center">
                            {s.icone}
                            {q}
                          </span>
                          <button
                            disabled={attente || q >= 100}
                            onClick={() => reglerPartenaire(p, date, s.cle, q + 1)}
                            className="h-7 w-6 rounded-lg bg-white/70 text-c2b-green disabled:opacity-30"
                            aria-label={`${s.libelle} plus`}
                          >
                            +
                          </button>
                        </div>
                      );
                    })}
                    {!estPartenaire(p) && SERVICES.map((s) => {
                      const actif = coche(p, date, s.cle);
                      const attente = occupe(`${p.cle}|${date}|${s.cle}`);
                      return (
                        <button
                          key={s.cle}
                          onClick={() => {
                            if (actif && !window.confirm(`Enlever le repas du ${s.libelle.toLowerCase()} de ${p.nom} (${dateLongue(date)}) ?`)) return;
                            poser(p, date, s.cle, !actif);
                          }}
                          disabled={attente}
                          aria-pressed={actif}
                          aria-label={`${p.nom}, ${s.libelle.toLowerCase()}`}
                          className={`flex h-10 min-w-[60px] flex-shrink-0 items-center justify-center gap-1 rounded-xl px-1 text-xs font-bold transition ${
                            actif ? ALLUME[s.cle] : "bg-white border border-c2b-green/15 text-c2b-muted"
                          } ${attente ? "opacity-50" : ""}`}
                        >
                          {s.icone} {s.libelle}
                          {actif && (() => {
                            const q = (p.clientId ? commandeDe(p, date, s.cle) : extraDe(p, date, s.cle))?.quantite ?? 1;
                            return q > 1 ? <span className="rounded-full bg-red-600 px-1 text-[10px] text-white">×{q}</span> : null;
                          })()}
                        </button>
                      );
                    })}
                    {mange(p) && (
                      <button
                        onClick={() => retirerJour(p, date)}
                        className="flex h-10 w-9 flex-shrink-0 items-center justify-center rounded-xl border border-red-200 bg-white text-red-600"
                        aria-label={`Retirer ${p.nom} ce jour`}
                        title="Retirer ce jour"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                    {palierOuvert === p.cle && (
                      <div className="flex w-full flex-wrap items-center gap-1.5 pt-1">
                        <span className="text-[11px] font-bold text-c2b-muted">Palier :</span>
                        {PALIERS.map((pl) => (
                          <button
                            key={pl}
                            onClick={() => changerPalier(p, pl)}
                            className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                              p.palier === pl ? "bg-c2b-gold text-c2b-green" : "bg-white border border-c2b-green/15 text-c2b-green"
                            }`}
                          >
                            {pl}
                          </button>
                        ))}
                      </div>
                    )}
                  </li>
                )
              )}
            </ul>
            </>
          )}
          {formulaire && !formulaire.cle ? (
            <div id="formulaire-ajout" className="scroll-mt-24 pt-2">
              {champsFormulaire}
            </div>
          ) : (
            <button onClick={ouvrirAjout} className="btn-secondary mt-2 w-full py-2.5 text-sm">
              <UserPlus size={16} /> Ajouter une personne
            </button>
          )}
        </div>

        {/* La fiche du jour, à l'écran (la même que le PDF). */}
        <div className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-wide text-c2b-muted">Fiche du {dateLongue(date)}</p>
          {nbAllergies(f) > 0 && (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-sm font-bold text-red-700">
              ⚠️ {nbAllergies(f)} repas avec allergie : bien vérifier avant de fermer les boîtes.
            </p>
          )}
          {f.map((s) => (
            <div key={s.cle}>
              <h3 className="flex items-baseline justify-between gap-2 rounded-lg bg-c2b-green px-3 py-2 text-c2b-cream">
                <span className="font-bold">
                  {s.icone} {s.court}
                  {s.plat && <span className="font-semibold"> ({s.plat})</span>}
                </span>
                <span className="flex items-center gap-2">
                  <span className="text-lg font-bold whitespace-nowrap">{s.total} repas</span>
                  {s.total > 0 && (
                    <button
                      onClick={() => ouvrirEtiquettes(date, s.cle)}
                      aria-expanded={etiquettesOuvert === `${date}|${s.cle}`}
                      className="flex items-center gap-1 rounded-full bg-c2b-cream px-2.5 py-1 text-xs font-bold text-c2b-green"
                    >
                      <Tag size={13} /> Étiquettes
                    </button>
                  )}
                </span>
              </h3>
              {etiquettesOuvert === `${date}|${s.cle}` && (
                <div className="mt-2 space-y-2 rounded-xl border border-c2b-gold/40 bg-white p-3">
                  <p className="text-xs font-bold text-c2b-muted">
                    Macros de « {s.plat} » pour 1 portion (saisies une fois, gardées pour la prochaine fois)
                  </p>
                  <div className="grid grid-cols-[34px_repeat(4,minmax(0,1fr))] items-center gap-1 text-center text-[10px] font-bold uppercase text-c2b-muted">
                    <span />
                    <span>Prot. g</span>
                    <span>Gluc. g</span>
                    <span>Lip. g</span>
                    <span>kcal</span>
                    {PALIERS.filter((p) => s.paliers.some((g) => g.palier === p)).map((p) => (
                      <Fragment key={p}>
                        <span className="text-xs font-extrabold text-c2b-green">{p}</span>
                        {(["proteines", "glucides", "lipides", "kcal"] as const).map((k) => (
                          <input
                            key={k}
                            value={saisieMacros[p]?.[k] ?? ""}
                            onChange={(e) =>
                              setSaisieMacros((m) => ({ ...m, [p]: { ...(m[p] ?? { proteines: "", glucides: "", lipides: "", kcal: "" }), [k]: e.target.value } }))
                            }
                            inputMode="decimal"
                            aria-label={`${p} ${k}`}
                            className="champ px-1 py-1.5 text-center text-sm"
                          />
                        ))}
                      </Fragment>
                    ))}
                  </div>
                  {s.paliers.some((g) => g.palier === null) && (
                    <p className="text-[11px] font-semibold text-red-700">Des repas sans palier : leurs étiquettes n&apos;auront pas de macros.</p>
                  )}
                  <button onClick={() => imprimerEtiquettes(date, s)} className="btn-primary w-full py-2.5 text-sm">
                    <Tag size={15} /> Créer le PDF · {s.total} étiquette{s.total > 1 ? "s" : ""} (62 × 29 mm)
                  </button>
                  <p className="text-[11px] text-c2b-muted">Une étiquette par box, dans l&apos;ordre de la fiche. Sur iPhone : Partager → Imprimer.</p>
                </div>
              )}
              {s.total === 0 ? (
                <p className="px-1 py-2 text-sm text-c2b-muted">Aucun repas</p>
              ) : (
                s.paliers.map((g) => (
                  <div key={g.palier ?? "aucun"} className="mt-2">
                    <p className="flex justify-between border-b border-c2b-green/20 pb-1 text-sm font-bold text-c2b-green">
                      <span>{libellePalier(g.palier)}</span>
                      <span className="text-c2b-muted">{boitesDe(g.lignes)}</span>
                    </p>
                    <ul className="mt-1 space-y-0.5">
                      {g.lignes.map((l) => (
                        <li key={l.cle} className="flex items-start gap-2 text-sm leading-snug">
                          <span className="min-w-0 flex-1">
                          <span className="font-bold text-c2b-green">{l.nom}</span>
                          {(l.quantite ?? 1) > 1 && <span className="ml-1 rounded-full bg-red-600 px-1.5 text-xs font-extrabold text-white">×{l.quantite}</span>}
                          {l.allergies && <span className="ml-1.5 font-bold text-red-700">⚠️ {l.allergies}</span>}
                          {l.refus && <span className="text-c2b-text"> · sans {l.refus}</span>}
                          {l.note && <span className="italic text-c2b-text"> · {l.note}</span>}
                          </span>
                          <button
                            onClick={() => supprimerRepas(l.cle, l.nom, `du ${s.libelle.toLowerCase()} (${dateLongue(date)})`)}
                            disabled={occupe(l.cle)}
                            className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full border border-red-200 text-red-600 disabled:opacity-40"
                            aria-label={`Retirer ${l.nom}`}
                          >
                            <X size={14} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))
              )}
            </div>
          ))}
          {collationsDuJour(date).length > 0 && (
            <div>
              <h3 className="flex items-baseline justify-between gap-2 rounded-lg bg-emerald-700 px-3 py-2 text-white">
                <span className="font-bold">🥣 Collations</span>
                <span className="text-lg font-bold whitespace-nowrap">{collationsDuJour(date).reduce((t, c) => t + c.total, 0)}</span>
              </h3>
              {collationsDuJour(date).map((c) => (
                <div key={c.id} className="mt-2">
                  <p className="flex justify-between border-b border-emerald-700/20 pb-1 text-sm font-bold text-emerald-800">
                    <span>{c.nom}</span>
                    <span>{c.total}</span>
                  </p>
                  <ul className="mt-1 space-y-0.5">
                    {c.lignes.map((l) => (
                      <li key={l.id} className="flex items-center gap-2 text-sm">
                        <span className="min-w-0 flex-1 font-bold text-c2b-green">
                          {l.nom}
                          {(l.quantite ?? 1) > 1 && <span className="ml-1 rounded-full bg-red-600 px-1.5 text-xs font-extrabold text-white">×{l.quantite}</span>}
                        </span>
                        <button
                          onClick={async () => {
                            if (!window.confirm(`Retirer la collation de ${l.nom} (${dateLongue(date)}) ?`)) return;
                            const { error } = await supabase.from("application_collations").delete().eq("id", l.id);
                            if (error) return setMessage("Suppression impossible, réessayez.");
                            setCollations((prev) => prev.filter((x) => x.id !== l.id));
                          }}
                          className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full border border-red-200 text-red-600"
                          aria-label={`Retirer la collation de ${l.nom}`}
                        >
                          <X size={14} />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
          {total > 0 && (
            <div className="grid grid-cols-3 gap-2 pt-1">
              <button onClick={() => envoyerPdf(date)} className="btn-primary px-3 py-2.5 text-sm">
                <FileDown size={15} /> PDF
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(texteFiche(date))}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 rounded-full bg-[#25D366] px-3 py-2.5 text-sm font-bold text-white"
              >
                <Send size={15} /> Texte
              </a>
              <button onClick={() => copierFiche(date)} className="btn-secondary px-3 py-2 text-sm">
                <Copy size={15} /> Copier
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <main className="max-w-3xl mx-auto px-4 pt-6 space-y-4">
      <div>
        <span className="lbl mb-2">Espace admin</span>
        <h1 className="titre text-[34px]">
          Planning <em>cuisine</em>
        </h1>
      </div>

      <div className="flex items-center justify-between rounded-full bg-white border border-c2b-green/10 px-1 py-1">
        <Link
          href={`/admin/cuisine?lundi=${lundiAvant}`}
          className="w-9 h-9 rounded-full flex items-center justify-center text-c2b-green hover:bg-c2b-green/[0.06]"
          aria-label="Semaine précédente"
        >
          <ChevronLeft size={20} />
        </Link>
        <span className="text-sm font-bold text-c2b-green">
          {titreSemaine} · {totalSemaine} repas
        </span>
        <Link
          href={`/admin/cuisine?lundi=${decalerDate(lundi, 7)}`}
          className="w-9 h-9 rounded-full flex items-center justify-center text-c2b-green hover:bg-c2b-green/[0.06]"
          aria-label="Semaine suivante"
        >
          <ChevronRight size={20} />
        </Link>
      </div>

      {/* Semaines envoyées par les clients (lien « Ma semaine »), à valider. */}
      {demandes.length > 0 && (
        <section className="carte overflow-hidden border-c2b-gold/60">
          <button onClick={() => setDemandesOuvertes((o) => !o)} className="flex w-full items-center gap-2 px-4 py-3.5 text-left">
            <span className="flex-1 font-bold text-c2b-green">📥 Semaines à valider</span>
            <span className="rounded-full bg-red-600 px-2 py-0.5 text-xs font-bold text-white">{demandes.length}</span>
            <ChevronDown size={18} className={`text-c2b-muted transition-transform ${demandesOuvertes ? "rotate-180" : ""}`} />
          </button>
          {demandesOuvertes && (
            <ul className="space-y-2 border-t border-c2b-green/10 p-3">
              {demandes.map((d) => {
                const numero = numeroWa(d.personne?.telephone);
                const confirmation = `C'est validé ✅ ${d.personne?.nom.split(/\s+/)[0] ?? ""}, ta semaine Chef2Box du ${dateCourte(d.semaine, { day: "numeric", month: "short" })} : ${resumeRepas(d.repas, d.collations ?? [])}. Total : ${d.total != null ? `${d.total} DH` : `${d.prix_repas} DH + livraison sur devis`}. À très vite !`;
                return (
                  <li key={d.id} className="rounded-xl bg-c2b-cream p-3 text-sm">
                    <p className="font-bold text-c2b-green">
                      {d.personne?.nom ?? "Client"}{" "}
                      <span className="text-xs font-semibold text-c2b-muted">· sem. du {dateCourte(d.semaine, { day: "numeric", month: "short" })}</span>
                    </p>
                    <p className="mt-1 text-c2b-text">{resumeRepas(d.repas, d.collations ?? [])}</p>
                    <div className="mt-2 rounded-lg bg-white p-2">
                      <p className="mb-1 text-[11px] font-bold text-c2b-muted">Modifier ses jours (même après 22 h)</p>
                      <div className="grid grid-cols-[auto_repeat(5,1fr)] items-center gap-1">
                        <span />
                        {Array.from({ length: 5 }, (_, k) => decalerDate(d.semaine, k)).map((j) => (
                          <span key={j} className="text-center text-[10px] font-bold text-c2b-muted">
                            {jourCourt(j)}
                          </span>
                        ))}
                        {SERVICES.map((s) => (
                          <Fragment key={s.cle}>
                            <span className="pr-1 text-sm">{s.icone}</span>
                            {Array.from({ length: 5 }, (_, k) => decalerDate(d.semaine, k)).map((j) => {
                              const actif = d.repas.some((r) => r.date === j && r.service === s.cle);
                              return (
                                <button
                                  key={j}
                                  type="button"
                                  disabled={occupe(d.id) || j < aujourdhui}
                                  onClick={() => modifierDemande(d, j, s.cle)}
                                  aria-pressed={actif}
                                  aria-label={`${s.libelle} ${jourCourt(j)}`}
                                  className={`h-8 rounded-lg text-xs font-bold disabled:opacity-30 ${actif ? ALLUME[s.cle] : "border border-c2b-green/15 bg-white text-c2b-muted"}`}
                                >
                                  {actif ? "✓" : ""}
                                </button>
                              );
                            })}
                          </Fragment>
                        ))}
                      </div>
                    </div>
                    <p className="mt-1 text-xs text-c2b-muted">
                      📍 {d.quartier ?? "—"}
                      {d.adresse ? ` · ${d.adresse}` : ""}
                      {d.lat != null ? " · position GPS ✓" : ""}
                    </p>
                    {(d.allergies || d.refus || d.note) && (
                      <p className="mt-1 text-xs">
                        {d.allergies && <span className="font-bold text-red-700">⚠️ {d.allergies} </span>}
                        {d.refus && <span className="text-c2b-muted">· sans {d.refus} </span>}
                        {d.note && <span className="italic text-c2b-muted">· {d.note}</span>}
                      </p>
                    )}
                    <p className="mt-1 text-sm font-bold text-c2b-green">
                      {d.prix_repas} DH + livraison {d.prix_livraison == null ? "sur devis" : d.prix_livraison === 0 ? "gratuite" : `${d.prix_livraison} DH`}
                      {d.total != null && ` = ${d.total} DH`}
                    </p>
                    <div className="mt-2 grid grid-cols-3 gap-1.5">
                      <button onClick={() => validerDemande(d)} disabled={occupe(d.id)} className="btn-primary py-2 text-xs">
                        {occupe(d.id) ? "…" : "✓ Valider"}
                      </button>
                      <a
                        href={numero ? `https://wa.me/${numero}?text=${encodeURIComponent(confirmation)}` : `https://wa.me/?text=${encodeURIComponent(confirmation)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-center rounded-full bg-[#25D366] py-2 text-xs font-bold text-white"
                      >
                        WhatsApp
                      </a>
                      <button onClick={() => refuserDemande(d)} className="rounded-full border border-red-200 py-2 text-xs font-bold text-red-700">
                        ✗ Refuser
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      {/* Menu de la semaine : visible par les clients sur « Ma semaine ». */}
      <section className="carte overflow-hidden">
        <button onClick={() => setMenuOuvert((o) => !o)} className="flex w-full items-center gap-2 px-4 py-3.5 text-left">
          <span className="flex-1 font-bold text-c2b-green">🍽️ Menu de la semaine</span>
          <span className="text-xs font-semibold text-c2b-muted">
            {jours.filter((d) => plats[d]?.dejeuner?.trim() || plats[d]?.diner?.trim()).length} / 5 jours
          </span>
          <ChevronDown size={18} className={`text-c2b-muted transition-transform ${menuOuvert ? "rotate-180" : ""}`} />
        </button>
        {menuOuvert && (
          <div className="space-y-3 border-t border-c2b-green/10 p-3">
            <p className="text-xs text-c2b-muted">
              Enregistré automatiquement. Vos clients le voient sur leur lien « Ma semaine » (envoyé depuis leur fiche, bouton 📲). Pour la semaine suivante, changez de semaine avec ▶ en haut.
            </p>
            {jours.map((d) => (
              <div key={d}>
                <p className="mb-1 text-xs font-bold uppercase text-c2b-green">{dateCourte(d, { weekday: "long", day: "numeric", month: "short" })}</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {SERVICES.map((sv) => (
                    <input
                      key={`${d}-${sv.cle}`}
                      defaultValue={plats[d]?.[sv.cle] ?? ""}
                      onChange={(e) => setPlats((pl) => ({ ...pl, [d]: { ...(pl[d] ?? { dejeuner: "", diner: "" }), [sv.cle]: e.target.value } }))}
                      onBlur={(e) => enregistrerPlat(d, sv.cle, e.target.value)}
                      placeholder={`${sv.icone} ${sv.libelle}`}
                      maxLength={120}
                      className="champ py-2 text-sm"
                    />
                  ))}
                </div>
              </div>
            ))}
            <div className="grid grid-cols-2 gap-2">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(texteMenu())}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 rounded-full bg-[#25D366] px-3 py-2.5 text-sm font-bold text-white"
              >
                <Send size={15} /> Partager
              </a>
              <button
                onClick={() => navigator.clipboard.writeText(texteMenu()).then(() => setMessage("Menu copié.")).catch(() => {})}
                className="btn-secondary px-3 py-2 text-sm"
              >
                <Copy size={15} /> Copier
              </button>
            </div>
          </div>
        )}
      </section>

      {aReprendre > 0 && (
        <button onClick={reprendreSemaineAvant} disabled={occupe("reprise")} className="btn-secondary w-full">
          <CopyPlus size={17} /> {occupe("reprise") ? "Reprise..." : `Reprendre la semaine dernière (${aReprendre})`}
        </button>
      )}

      {message && <p className="text-sm font-semibold text-c2b-green">{message}</p>}

      {/* Les jours : on en déroule un pour voir ses clients et sa fiche. */}
      <ul className="space-y-2">
        {jours.map((d) => {
          const ouvert = jourOuvert === d;
          const allergies = nbAllergies(fiche(d));
          return (
            <li key={d} className={`carte overflow-hidden ${ouvert ? "border-c2b-green/30" : ""}`}>
              <button
                onClick={() => {
                  setFormulaire(null);
                  setJourOuvert(ouvert ? null : d);
                }}
                aria-expanded={ouvert}
                className="flex w-full items-center gap-3 px-4 py-3.5 text-left"
              >
                <span className="flex-1">
                  <span className="block font-bold text-c2b-green first-letter:uppercase">
                    {dateCourte(d, { weekday: "long", day: "numeric", month: "short" })}
                    {d === aujourdhui && <span className="ml-2 rounded-full bg-c2b-gold/20 px-2 py-0.5 text-[10px] font-bold">Aujourd&apos;hui</span>}
                  </span>
                  {allergies > 0 && <span className="text-[11px] font-bold text-red-700">⚠️ {allergies} allergie{allergies > 1 ? "s" : ""}</span>}
                </span>
                <span className="text-sm font-bold tabular-nums text-c2b-text">1️⃣ {totalJour(d, "dejeuner")}</span>
                <span className="text-sm font-bold tabular-nums text-c2b-text">2️⃣ {totalJour(d, "diner")}</span>
                <ChevronDown size={18} className={`text-c2b-muted transition-transform ${ouvert ? "rotate-180" : ""}`} />
              </button>
              {ouvert && contenuJour(d)}
            </li>
          );
        })}
      </ul>

      {absents.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-sm font-bold text-c2b-muted">Venus la semaine dernière, pas dans le planning</h2>
          <div className="flex flex-wrap gap-1.5">
            {absents.map((p) => (
              <button
                key={p.cle}
                onClick={() => remettre(p)}
                className="rounded-full bg-white border border-c2b-green/15 px-3 py-1.5 text-xs font-bold text-c2b-green"
              >
                + {p.nom}
              </button>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
