-- Chef2Box Appli - Suivi nutritionnel - Schéma V1
-- A exécuter dans le SQL Editor du projet Supabase Chef2Box (le même que le
-- questionnaire et l'outil cuisine).
-- Tout ce qui appartient à l'appli est préfixé "application_" (tables,
-- fonction, bucket photos) : rien ne touche aux tables existantes des autres
-- outils. Le script peut être relancé sans risque.

-- ============ CLIENTS ============
-- Un client = une ligne, liée à un utilisateur Supabase Auth (vrai login).
create table if not exists public.application_clients (
  id uuid primary key references auth.users (id) on delete cascade,
  nom text not null,
  telephone text,
  palier text check (palier in ('P1', 'P2', 'P3', 'P4', 'P5', 'P6')),
  objectif_calories int not null default 2000,
  objectif_proteines int not null default 150,
  objectif_glucides int not null default 200,
  objectif_lipides int not null default 65,
  est_admin boolean not null default false,
  created_at timestamptz not null default now()
);

-- ============ PLATS (menu Chef2Box) ============
-- Macros exactes pré-enregistrées par Swann, une fois pour toutes.
-- qr_code = identifiant unique scanné sur l'étiquette du plat.
create table if not exists public.application_plats (
  id uuid primary key default gen_random_uuid(),
  nom text not null,
  description text,
  qr_code text unique not null,
  calories int not null,
  proteines numeric not null,
  glucides numeric not null,
  lipides numeric not null,
  photo_url text,
  actif boolean not null default true,
  created_at timestamptz not null default now()
);

-- ============ COMMANDES ============
-- La commande connue d'un client pour un jour/repas donné. C'est elle qui
-- permet à l'admin de pré-remplir la "box du jour".
create table if not exists public.application_commandes (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.application_clients (id) on delete cascade,
  plat_id uuid references public.application_plats (id),
  date_livraison date not null,
  repas_type text not null check (repas_type in ('dejeuner', 'diner')),
  statut text not null default 'confirmee' check (statut in ('confirmee', 'annulee', 'livree')),
  created_at timestamptz not null default now(),
  unique (client_id, date_livraison, repas_type)
);

-- ============ REPAS_JOURNAL ============
-- Chaque repas ajouté par (ou pour) un client : scan Chef2Box, code-barres
-- commerce, ou saisie manuelle.
create table if not exists public.application_repas_journal (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.application_clients (id) on delete cascade,
  date date not null default current_date,
  repas_type text not null check (repas_type in ('petit_dejeuner', 'dejeuner', 'diner', 'collation')),
  source text not null check (source in ('chef2box', 'code_barres', 'manuel')),
  nom text not null,
  quantite numeric not null default 1,
  calories int not null,
  proteines numeric not null,
  glucides numeric not null,
  lipides numeric not null,
  photo_url text,
  plat_id uuid references public.application_plats (id),
  commande_id uuid references public.application_commandes (id) on delete set null,
  cree_par text not null default 'client' check (cree_par in ('client', 'admin')),
  created_at timestamptz not null default now()
);

create index if not exists application_repas_journal_client_date_idx
  on public.application_repas_journal (client_id, date);

-- "g" : quantite = grammes / 100 (valeurs pour 100 g) ; "portion" : nombre de portions.
alter table public.application_repas_journal
  add column if not exists unite text check (unite in ('g', 'portion'));

-- Profil (sexe, âge, taille, poids, objectifs, activité) pour calculer les
-- objectifs comme le questionnaire de chef2box.com.
alter table public.application_clients add column if not exists profil jsonb;

-- ============ FAVORIS ============
create table if not exists public.application_favoris (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.application_clients (id) on delete cascade,
  nom text not null,
  calories numeric not null,
  proteines numeric not null,
  glucides numeric not null,
  lipides numeric not null,
  unite text not null default 'portion' check (unite in ('g', 'portion')),
  quantite numeric not null default 1,
  source text not null default 'manuel' check (source in ('chef2box', 'code_barres', 'manuel')),
  plat_id uuid references public.application_plats (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (client_id, nom)
);

-- ============ SUIVI DU POIDS ============
create table if not exists public.application_poids (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.application_clients (id) on delete cascade,
  date date not null,
  poids_kg numeric not null check (poids_kg between 20 and 400),
  created_at timestamptz not null default now(),
  unique (client_id, date)
);

-- ============ MESSAGES ============
create table if not exists public.application_messages (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.application_clients (id) on delete cascade,
  expediteur text not null check (expediteur in ('client', 'admin')),
  contenu text not null,
  lu boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists application_messages_client_idx
  on public.application_messages (client_id, created_at);

-- ============ FACTURES ============
-- Hors scope V1, table posée pour la V2.
create table if not exists public.application_factures (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.application_clients (id) on delete cascade,
  periode_debut date not null,
  periode_fin date not null,
  montant numeric not null,
  statut text not null default 'en_attente' check (statut in ('en_attente', 'payee', 'annulee')),
  created_at timestamptz not null default now()
);

-- ============ ROW LEVEL SECURITY ============
alter table public.application_clients enable row level security;
alter table public.application_plats enable row level security;
alter table public.application_commandes enable row level security;
alter table public.application_repas_journal enable row level security;
alter table public.application_messages enable row level security;
alter table public.application_factures enable row level security;

create or replace function public.application_is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select coalesce(
    (select est_admin from public.application_clients where id = auth.uid()),
    false
  );
$$;

drop policy if exists "clients_self_or_admin_select" on public.application_clients;
create policy "clients_self_or_admin_select" on public.application_clients
  for select using (auth.uid() = id or public.application_is_admin());

-- Seul l'admin modifie les fiches clients (objectifs, palier, est_admin) :
-- un client ne doit pas pouvoir se passer admin lui-même.
drop policy if exists "clients_admin_write" on public.application_clients;
create policy "clients_admin_write" on public.application_clients
  for all using (public.application_is_admin()) with check (public.application_is_admin());

drop policy if exists "plats_read_all" on public.application_plats;
create policy "plats_read_all" on public.application_plats
  for select using (auth.role() = 'authenticated');

drop policy if exists "plats_admin_write" on public.application_plats;
create policy "plats_admin_write" on public.application_plats
  for all using (public.application_is_admin()) with check (public.application_is_admin());

drop policy if exists "commandes_self_or_admin" on public.application_commandes;
create policy "commandes_self_or_admin" on public.application_commandes
  for select using (auth.uid() = client_id or public.application_is_admin());

drop policy if exists "commandes_admin_write" on public.application_commandes;
create policy "commandes_admin_write" on public.application_commandes
  for all using (public.application_is_admin()) with check (public.application_is_admin());

drop policy if exists "repas_self_or_admin" on public.application_repas_journal;
create policy "repas_self_or_admin" on public.application_repas_journal
  for all using (auth.uid() = client_id or public.application_is_admin())
  with check ((auth.uid() = client_id and cree_par = 'client') or public.application_is_admin());

-- Un client ne peut envoyer qu'en son nom ("client"), jamais se faire passer
-- pour Swann.
drop policy if exists "messages_select" on public.application_messages;
create policy "messages_select" on public.application_messages
  for select using (auth.uid() = client_id or public.application_is_admin());

drop policy if exists "messages_insert" on public.application_messages;
create policy "messages_insert" on public.application_messages
  for insert with check (
    (auth.uid() = client_id and expediteur = 'client')
    or (public.application_is_admin() and expediteur = 'admin')
  );

drop policy if exists "factures_self_or_admin" on public.application_factures;
create policy "factures_self_or_admin" on public.application_factures
  for select using (auth.uid() = client_id or public.application_is_admin());

-- ============ ALIMENTS (table CIQUAL / ANSES) ============
-- Base d'aliments génériques pour la saisie manuelle, macros pour 100 g.
create extension if not exists unaccent with schema extensions;
create extension if not exists pg_trgm with schema extensions;

create table if not exists public.application_aliments (
  id bigint generated always as identity primary key,
  code_ciqual text unique,
  nom text not null,
  groupe text,
  calories numeric not null,
  proteines numeric not null,
  glucides numeric not null,
  lipides numeric not null,
  -- nom sans accents ni majuscules, rempli à l'import (unaccent n'est pas
  -- utilisable dans une colonne générée)
  nom_normalise text not null
);

create index if not exists application_aliments_nom_trgm_idx
  on public.application_aliments using gin (nom_normalise extensions.gin_trgm_ops);

alter table public.application_aliments enable row level security;

drop policy if exists "aliments_read_authenticated" on public.application_aliments;
create policy "aliments_read_authenticated" on public.application_aliments
  for select to authenticated using (true);

drop policy if exists "aliments_admin_write" on public.application_aliments;
create policy "aliments_admin_write" on public.application_aliments
  for all using (public.application_is_admin()) with check (public.application_is_admin());

-- Recherche tolérante : sans accents, pluriels/féminins, synonymes du quotidien,
-- pourcentages exacts ("5%" ne trouve pas "15%"), un mot manquant toléré.
create or replace function public.application_rechercher_aliments(q text, limite int default 30)
returns setof public.application_aliments
language plpgsql
stable
set search_path = public, extensions
as $$
declare
  qn text := ' ' || regexp_replace(lower(extensions.unaccent(coalesce(q, ''))), '[^a-z0-9% ]', ' ', 'g') || ' ';
  syn record;
  mot text;
  racines text[] := '{}';
  pourcents text[] := '{}';
  n int;
begin
  -- Termes du quotidien -> vocabulaire de la table CIQUAL.
  for syn in
    select * from (values
      (' blancs de poulet ', ' poulet filet '),
      (' blanc de poulet ', ' poulet filet '),
      (' blanc poulet ', ' poulet filet '),
      (' filet de poulet ', ' poulet filet '),
      (' escalope de poulet ', ' poulet filet '),
      (' blanc de dinde ', ' dinde filet '),
      (' escalope de dinde ', ' dinde filet '),
      (' viande hachee ', ' boeuf hache '),
      (' viande hache ', ' boeuf hache '),
      (' pdt ', ' pomme de terre '),
      -- « pâtes » (au pluriel) = les pâtes alimentaires, pas la pâte à pizza.
      (' pates ', ' pates seches '),
      (' spaghettis ', ' pates seches '),
      (' spaghetti ', ' pates seches '),
      (' penne ', ' pates seches '),
      (' macaroni ', ' pates seches '),
      (' tagliatelles ', ' pates seches '),
      (' tagliatelle ', ' pates seches '),
      (' cafe ', ' cafe boire '),
      (' the ', ' the infuse '),
      (' coca cola ', ' cola '),
      (' coca ', ' cola '),
      (' pepsi ', ' cola ')
    ) as v(de, vers)
  loop
    qn := replace(qn, syn.de, syn.vers);
  end loop;
  qn := regexp_replace(qn, '([0-9]+) +%', '\1%', 'g');

  foreach mot in array regexp_split_to_array(trim(qn), '\s+') loop
    if mot = '' or mot = any (array['de','du','des','d','la','le','les','l','a','au','aux','et','en','un','une','avec']) then
      continue;
    end if;
    if mot ~ '^[0-9]+%$' then
      pourcents := pourcents || mot;
      continue;
    end if;
    -- Pluriel puis féminin : "hachees" -> "hache", "cuite" -> "cuit".
    if length(mot) > 3 and right(mot, 1) in ('s', 'x') then mot := left(mot, -1); end if;
    if length(mot) > 3 and right(mot, 1) = 'e' then mot := left(mot, -1); end if;
    racines := racines || mot;
  end loop;

  n := cardinality(racines);
  if n = 0 and cardinality(pourcents) = 0 then
    return;
  end if;

  return query
  select a.*
  from public.application_aliments a
  cross join lateral (
    -- Chaque mot cherché doit être le début d'un mot du nom (pas un morceau au milieu).
    select count(*) filter (
      where a.nom_normalise ~ ('(^|[^a-z0-9])' || r)
         or (r = 'cuit' and a.nom_normalise ~ '(cuit|roti|poele|saute|grille|bouilli|vapeur|four)')
    ) as nb,
    -- Mots trouvés en entier (« lait » plutôt que « laitue »).
    count(*) filter (
      where a.nom_normalise ~ ('(^|[^a-z0-9])' || r || '(e?s?|x)($|[^a-z0-9])')
    ) as entiers
    from unnest(racines) r
  ) m
  -- Jusqu'à 2 mots, tous obligatoires (« ice latte » ne donne plus « laitue iceberg ») ;
  -- au-delà, un mot peut manquer.
  where (n = 0 or m.nb >= case when n <= 2 then n else n - 1 end)
    and not exists (
      select 1 from unnest(pourcents) p
      where a.nom_normalise !~ ('(^|[^0-9])' || replace(p, '%', '') || ' ?%')
    )
  order by
    m.nb desc,
    m.entiers desc,
    -- Échantillons de laboratoire (« prélevé à la Martinique »...) et produits
    -- pour bébé en dernier.
    (a.nom_normalise like '%prelev%' or coalesce(a.groupe, '') like '%infantile%') asc,
    (n > 0 and a.nom_normalise like racines[1] || '%') desc,
    -- Fruits : la version crue (celle qu'on mange) d'abord.
    (a.groupe = 'fruits' and a.nom_normalise ~ '(^|[^a-z0-9])crue?s?($|[^a-z0-9])') desc,
    extensions.similarity(a.nom_normalise, trim(qn)) desc,
    length(a.nom)
  limit least(greatest(limite, 1), 100);
end;
$$;

revoke execute on function public.application_rechercher_aliments(text, int) from public, anon;
grant execute on function public.application_rechercher_aliments(text, int) to authenticated;

-- ============ ASSISTANT IA ============
-- Historique du chat avec l'assistant (sert aussi au quota quotidien).
create table if not exists public.application_assistant_messages (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.application_clients (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  contenu text not null check (char_length(contenu) <= 20000),
  created_at timestamptz not null default now()
);

create index if not exists application_assistant_messages_client_idx
  on public.application_assistant_messages (client_id, created_at);

alter table public.application_assistant_messages enable row level security;

drop policy if exists "assistant_self_or_admin_select" on public.application_assistant_messages;
create policy "assistant_self_or_admin_select" on public.application_assistant_messages
  for select using (auth.uid() = client_id or public.application_is_admin());

-- Écrit par la route serveur sous la session du client lui-même.
drop policy if exists "assistant_self_insert" on public.application_assistant_messages;
create policy "assistant_self_insert" on public.application_assistant_messages
  for insert with check (auth.uid() = client_id);

drop policy if exists "assistant_self_delete" on public.application_assistant_messages;
create policy "assistant_self_delete" on public.application_assistant_messages
  for delete using (auth.uid() = client_id);

alter table public.application_favoris enable row level security;
alter table public.application_poids enable row level security;

-- Favori « repas complet » : la liste des aliments (nom, macros, unité, quantité...).
-- Les colonnes calories/proteines/... gardent alors le total, pour l'affichage.
alter table public.application_favoris add column if not exists elements jsonb
  check (elements is null or (jsonb_typeof(elements) = 'array' and jsonb_array_length(elements) between 1 and 30));

drop policy if exists "favoris_self" on public.application_favoris;
create policy "favoris_self" on public.application_favoris
  for all using (auth.uid() = client_id) with check (auth.uid() = client_id);

drop policy if exists "poids_self_or_admin_select" on public.application_poids;
create policy "poids_self_or_admin_select" on public.application_poids
  for select using (auth.uid() = client_id or public.application_is_admin());

drop policy if exists "poids_self_write" on public.application_poids;
create policy "poids_self_write" on public.application_poids
  for all using (auth.uid() = client_id) with check (auth.uid() = client_id);

-- ============ QUESTIONNAIRES REÇUS (chef2box.com) ============
-- Envoyés par le site via la route /api/questionnaire (clé secrète) ; l'admin
-- crée ensuite le compte du client en un clic.
create table if not exists public.application_questionnaires (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  source text not null default 'site' check (source in ('site', 'ancien_outil')),
  nom text not null,
  email text,
  telephone text,
  calories int,
  proteines int,
  glucides int,
  lipides int,
  palier text check (palier in ('P1','P2','P3','P4','P5','P6')),
  profil jsonb,
  reponses jsonb not null default '{}'::jsonb,
  statut text not null default 'nouveau' check (statut in ('nouveau', 'compte_cree', 'ignore')),
  client_id uuid references public.application_clients (id) on delete set null
);

create index if not exists application_questionnaires_statut_idx
  on public.application_questionnaires (statut, created_at desc);

alter table public.application_questionnaires enable row level security;

drop policy if exists "questionnaires_admin" on public.application_questionnaires;
create policy "questionnaires_admin" on public.application_questionnaires
  for all to authenticated using (public.application_is_admin()) with check (public.application_is_admin());

-- ============ RESTAURANTS & FAST-FOOD ============
-- Valeurs officielles publiées par les enseignes (par portion). Données
-- dans supabase/data/restaurants.json (McDonald's Suisse, Burger King France).
create table if not exists public.application_restaurants (
  id bigint generated always as identity primary key,
  enseigne text not null,
  nom text not null,
  nom_normalise text not null,
  calories numeric not null,
  proteines numeric not null,
  glucides numeric not null,
  lipides numeric not null,
  portion_g numeric,
  pays text not null,
  source_url text not null,
  maj date not null default current_date,
  unique (enseigne, nom)
);

alter table public.application_restaurants enable row level security;

drop policy if exists "restaurants_read_authenticated" on public.application_restaurants;
create policy "restaurants_read_authenticated" on public.application_restaurants
  for select to authenticated using (true);

drop policy if exists "restaurants_admin_write" on public.application_restaurants;
create policy "restaurants_admin_write" on public.application_restaurants
  for all to authenticated using (public.application_is_admin()) with check (public.application_is_admin());

create index if not exists application_restaurants_nom_trgm
  on public.application_restaurants using gin (nom_normalise extensions.gin_trgm_ops);

create or replace function public.application_rechercher_restaurants(q text, limite int default 20)
returns setof public.application_restaurants
language plpgsql
stable
set search_path = public, extensions
as $$
declare
  qn text := trim(regexp_replace(lower(extensions.unaccent(coalesce(q, ''))), '[^a-z0-9 ]', ' ', 'g'));
  racines text[] := '{}';
  mot text;
  n int;
begin
  qn := replace(' ' || qn || ' ', ' mc do ', ' mcdonald ');
  qn := replace(qn, ' mcdo ', ' mcdonald ');
  qn := replace(qn, ' mac do ', ' mcdonald ');
  qn := replace(qn, ' bk ', ' burger king ');
  foreach mot in array regexp_split_to_array(trim(qn), '\s+') loop
    if mot = '' or mot = any (array['de','du','des','la','le','les','a','au','aux','et','en','un','une','avec']) then
      continue;
    end if;
    if length(mot) > 3 and right(mot, 1) in ('s', 'x') then mot := left(mot, -1); end if;
    racines := racines || mot;
  end loop;
  n := cardinality(racines);
  if n = 0 then return; end if;

  return query
  select r.*
  from public.application_restaurants r
  cross join lateral (
    select count(*) filter (where r.nom_normalise like '%' || x || '%') as nb from unnest(racines) x
  ) m
  where m.nb >= greatest(1, n - 1)
  order by m.nb desc, extensions.similarity(r.nom_normalise, qn) desc, length(r.nom)
  limit least(greatest(limite, 1), 50);
end;
$$;

revoke execute on function public.application_rechercher_restaurants(text, int) from public, anon;
grant execute on function public.application_rechercher_restaurants(text, int) to authenticated;

-- ============ STORAGE (photos de repas) ============
-- Bucket privé : les photos s'affichent via des liens signés (1 h).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'application-repas-photos', 'application-repas-photos', false, 10485760,
  array['image/jpeg','image/png','image/webp','image/heic','image/heif','image/gif']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "application_photos_select" on storage.objects;
create policy "application_photos_select" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'application-repas-photos'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.application_is_admin())
  );

-- Chaque client dépose ses photos dans son propre dossier (<son id>/...).
drop policy if exists "application_photos_insert" on storage.objects;
create policy "application_photos_insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'application-repas-photos'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.application_is_admin()
    )
  );

-- ============ OBJECTIF DE POIDS ============
-- Fixé par le client lui-même (onglet Progrès) : seule cette colonne lui est
-- modifiable, via cette fonction ; le reste de sa fiche reste réservé à l'admin.
alter table public.application_clients
  add column if not exists poids_objectif numeric check (poids_objectif between 30 and 300);

create or replace function public.application_definir_poids_objectif(p_kg numeric)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_kg is not null and (p_kg < 30 or p_kg > 300) then
    raise exception 'poids hors limites';
  end if;
  update public.application_clients set poids_objectif = round(p_kg, 1) where id = auth.uid();
end;
$$;

revoke execute on function public.application_definir_poids_objectif(numeric) from public, anon;
grant execute on function public.application_definir_poids_objectif(numeric) to authenticated;

-- ============ NOTIFICATIONS (rappel du soir, bilan du lundi) ============
-- Abonnements push des téléphones (un par appareil).
create table if not exists public.application_push_abonnements (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.application_clients (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
create index if not exists application_push_abonnements_client_idx on public.application_push_abonnements (client_id);
alter table public.application_push_abonnements enable row level security;
drop policy if exists "push_self" on public.application_push_abonnements;
create policy "push_self" on public.application_push_abonnements
  for all to authenticated
  using (client_id = auth.uid())
  with check (client_id = auth.uid());

-- Secrets du coffre (clés VAPID « vapid_prive » / « vapid_public », secret
-- « rappel_cron_secret »), lisibles seulement par la fonction d'envoi.
-- Création (une fois, valeurs jamais versionnées) :
--   select vault.create_secret('<valeur>', 'vapid_prive', '...');
create or replace function public.application_secret(p_nom text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select decrypted_secret from vault.decrypted_secrets where name = p_nom;
$$;
revoke execute on function public.application_secret(text) from public, anon, authenticated;
grant execute on function public.application_secret(text) to service_role;

-- Envois planifiés vers la fonction supabase/functions/rappels (heures UTC :
-- 19 h = 20 h à Casablanca ; lundi 8 h = 9 h).
create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;
-- select cron.schedule('chef2box-rappel-soir', '0 19 * * *', $$ select net.http_post(
--   url := 'https://gsptgfzgkefgmequnhzk.supabase.co/functions/v1/rappels',
--   headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret',
--     (select decrypted_secret from vault.decrypted_secrets where name = 'rappel_cron_secret')),
--   body := '{"type":"soir"}'::jsonb, timeout_milliseconds := 30000); $$);
-- select cron.schedule('chef2box-bilan-lundi', '0 8 * * 1', ... body := '{"type":"bilan"}' ...);

-- ============ POINTS, RÉCOMPENSES ET DÉFIS ============
-- Points gagnés (calculés côté serveur, impossibles à trafiquer) :
--   +10 par jour avec au moins un repas noté
--   +10 par jour dans l'objectif calories (±10 %)
--   +10 par jour objectif protéines atteint (≥ 90 %)
--   +50 par tranche de 7 jours d'affilée
--   + les points de chaque défi réussi
-- Dépensés : récompenses réclamées (sauf refusées).

-- Catalogue des récompenses, modifiable par l'admin.
create table if not exists public.application_recompenses (
  id text primary key,
  emoji text not null default '🎁',
  titre text not null,
  cout int not null check (cout between 1 and 100000),
  actif boolean not null default true,
  ordre int not null default 0
);
insert into public.application_recompenses (id, emoji, titre, cout, ordre) values
  ('boisson', '🥤', 'Boisson offerte', 300, 1),
  ('dessert', '🍰', 'Dessert offert', 600, 2),
  ('remise10', '💸', '−10 % sur la prochaine commande', 1000, 3),
  ('box', '🎁', 'Une box offerte', 2000, 4)
on conflict (id) do nothing;

-- Récompenses réclamées par les clients (traitées par l'admin).
create table if not exists public.application_recompenses_demandes (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.application_clients (id) on delete cascade,
  recompense_id text references public.application_recompenses (id) on delete set null,
  titre text not null,
  cout int not null,
  statut text not null default 'en_attente' check (statut in ('en_attente', 'remise', 'refusee')),
  created_at timestamptz not null default now(),
  traite_le timestamptz
);
create index if not exists application_recompenses_demandes_client_idx
  on public.application_recompenses_demandes (client_id, created_at desc);

-- Défis lancés par l'admin (ex. « 5 jours à l'objectif protéines cette semaine »).
create table if not exists public.application_defis (
  id uuid primary key default gen_random_uuid(),
  titre text not null,
  type text not null check (type in ('jours_notes', 'jours_calories', 'jours_proteines')),
  cible int not null check (cible between 1 and 31),
  date_debut date not null,
  date_fin date not null check (date_fin >= date_debut),
  points int not null default 100 check (points between 0 and 10000),
  created_at timestamptz not null default now()
);

alter table public.application_recompenses enable row level security;
alter table public.application_recompenses_demandes enable row level security;
alter table public.application_defis enable row level security;

drop policy if exists "recompenses_lecture" on public.application_recompenses;
create policy "recompenses_lecture" on public.application_recompenses
  for select to authenticated using (true);
drop policy if exists "recompenses_admin" on public.application_recompenses;
create policy "recompenses_admin" on public.application_recompenses
  for all to authenticated using (public.application_is_admin()) with check (public.application_is_admin());

-- Les clients voient leurs demandes ; seules les fonctions ci-dessous en créent.
drop policy if exists "demandes_lecture" on public.application_recompenses_demandes;
create policy "demandes_lecture" on public.application_recompenses_demandes
  for select to authenticated using (client_id = auth.uid() or public.application_is_admin());
drop policy if exists "demandes_admin_maj" on public.application_recompenses_demandes;
create policy "demandes_admin_maj" on public.application_recompenses_demandes
  for update to authenticated using (public.application_is_admin()) with check (public.application_is_admin());

drop policy if exists "defis_lecture" on public.application_defis;
create policy "defis_lecture" on public.application_defis
  for select to authenticated using (true);
drop policy if exists "defis_admin" on public.application_defis;
create policy "defis_admin" on public.application_defis
  for all to authenticated using (public.application_is_admin()) with check (public.application_is_admin());

-- Totaux par jour d'un client.
create or replace function public.application_jours_client(p_client uuid)
returns table (jour date, calories numeric, proteines numeric)
language sql
stable
security definer
set search_path = ''
as $$
  select r.date, sum(r.calories * r.quantite), sum(r.proteines * r.quantite)
  from public.application_repas_journal r
  where r.client_id = p_client
  group by r.date;
$$;
revoke execute on function public.application_jours_client(uuid) from public, anon, authenticated;

-- Avancement de chaque défi pour un client.
create or replace function public.application_defis_client(p_client uuid default auth.uid())
returns table (id uuid, titre text, type text, cible int, date_debut date, date_fin date, points int, fait int)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_client is distinct from auth.uid() and not public.application_is_admin() then
    raise exception 'accès refusé';
  end if;
  return query
  with c as (
    select objectif_calories as cal, objectif_proteines as prot from public.application_clients where application_clients.id = p_client
  ), j as (select * from public.application_jours_client(p_client))
  select d.id, d.titre, d.type, d.cible, d.date_debut, d.date_fin, d.points,
    (select count(*)::int from j, c
      where j.jour between d.date_debut and d.date_fin
        and case d.type
          when 'jours_notes' then true
          when 'jours_calories' then c.cal > 0 and abs(j.calories - c.cal) <= c.cal * 0.1
          else c.prot > 0 and j.proteines >= c.prot * 0.9
        end)
  from public.application_defis d
  order by d.date_debut desc;
end;
$$;
revoke execute on function public.application_defis_client(uuid) from public, anon;
grant execute on function public.application_defis_client(uuid) to authenticated;

-- Solde de points d'un client (le sien, ou n'importe lequel pour l'admin).
create or replace function public.application_points(p_client uuid default auth.uid())
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_jours int; v_cal int; v_prot int; v_series int; v_defis int; v_depenses int;
  c record;
begin
  if p_client is distinct from auth.uid() and not public.application_is_admin() then
    raise exception 'accès refusé';
  end if;
  select objectif_calories as cal, objectif_proteines as prot into c
  from public.application_clients where id = p_client;

  select count(*),
         count(*) filter (where c.cal > 0 and abs(calories - c.cal) <= c.cal * 0.1),
         count(*) filter (where c.prot > 0 and proteines >= c.prot * 0.9)
  into v_jours, v_cal, v_prot
  from public.application_jours_client(p_client);

  -- Séries : jours consécutifs regroupés (îlots), 50 points par tranche de 7.
  select coalesce(sum(floor(n / 7.0)), 0) into v_series
  from (
    select count(*) as n
    from (select jour, jour - (row_number() over (order by jour))::int as ilot
          from public.application_jours_client(p_client)) t
    group by ilot
  ) s;

  select coalesce(sum(points), 0) into v_defis
  from public.application_defis_client(p_client) where fait >= cible;

  select coalesce(sum(cout), 0) into v_depenses
  from public.application_recompenses_demandes where client_id = p_client and statut <> 'refusee';

  return jsonb_build_object(
    'jours', v_jours, 'jours_calories', v_cal, 'jours_proteines', v_prot,
    'bonus_series', v_series * 50, 'defis', v_defis,
    'gagnes', v_jours * 10 + v_cal * 10 + v_prot * 10 + v_series * 50 + v_defis,
    'depenses', v_depenses,
    'solde', v_jours * 10 + v_cal * 10 + v_prot * 10 + v_series * 50 + v_defis - v_depenses
  );
end;
$$;
revoke execute on function public.application_points(uuid) from public, anon;
grant execute on function public.application_points(uuid) to authenticated;

-- Réclamer une récompense : vérifie le solde, enregistre la demande et
-- prévient l'admin dans la messagerie du client.
create or replace function public.application_reclamer_recompense(p_recompense text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_client uuid := auth.uid();
  r record;
  v_solde int;
  v_id uuid;
begin
  if v_client is null then raise exception 'non connecté'; end if;
  perform pg_advisory_xact_lock(hashtext('recompense:' || v_client::text));
  select * into r from public.application_recompenses where id = p_recompense and actif;
  if not found then raise exception 'récompense indisponible'; end if;
  v_solde := (public.application_points(v_client) ->> 'solde')::int;
  if v_solde < r.cout then raise exception 'points insuffisants'; end if;

  insert into public.application_recompenses_demandes (client_id, recompense_id, titre, cout)
  values (v_client, r.id, r.emoji || ' ' || r.titre, r.cout)
  returning id into v_id;

  insert into public.application_messages (client_id, expediteur, contenu)
  values (v_client, 'client',
    '🎁 J''ai débloqué une récompense : ' || r.emoji || ' ' || r.titre || ' (' || r.cout || ' points). Merci de me la réserver !');
  return v_id;
end;
$$;
revoke execute on function public.application_reclamer_recompense(text) from public, anon;
grant execute on function public.application_reclamer_recompense(text) to authenticated;

-- ============ MON PROFIL (modifié par le client) ============
-- Le client met à jour son profil et ses objectifs du jour, dans des bornes
-- raisonnables ; Chef2Box est prévenu dans la messagerie si les kcal changent.
create or replace function public.application_maj_mon_profil(
  p_nom text,
  p_profil jsonb,
  p_calories int,
  p_proteines int,
  p_glucides int,
  p_lipides int,
  p_palier text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_client uuid := auth.uid();
  v_avant int;
begin
  if v_client is null then raise exception 'non connecté'; end if;
  if coalesce(length(trim(p_nom)), 0) not between 1 and 80 then raise exception 'nom invalide'; end if;
  if p_calories not between 1200 and 5000 then raise exception 'calories hors limites'; end if;
  if p_proteines not between 30 and 350 or p_glucides not between 30 and 700 or p_lipides not between 20 and 250 then
    raise exception 'macros hors limites';
  end if;
  if p_palier is not null and p_palier not in ('P1', 'P2', 'P3', 'P4', 'P5', 'P6') then raise exception 'palier invalide'; end if;
  if p_profil is not null and (jsonb_typeof(p_profil) <> 'object' or length(p_profil::text) > 2000) then
    raise exception 'profil invalide';
  end if;

  select objectif_calories into v_avant from public.application_clients where id = v_client;
  update public.application_clients
  set nom = trim(p_nom),
      profil = coalesce(p_profil, profil),
      objectif_calories = p_calories,
      objectif_proteines = p_proteines,
      objectif_glucides = p_glucides,
      objectif_lipides = p_lipides,
      palier = coalesce(p_palier, palier)
  where id = v_client;

  if v_avant is distinct from p_calories then
    insert into public.application_messages (client_id, expediteur, contenu)
    values (v_client, 'client',
      '✏️ J''ai mis à jour mon profil : objectif ' || coalesce(v_avant::text, '?') || ' → ' || p_calories
      || ' kcal/jour (P ' || p_proteines || ' g · G ' || p_glucides || ' g · L ' || p_lipides || ' g).');
  end if;
end;
$$;
revoke execute on function public.application_maj_mon_profil(text, jsonb, int, int, int, int, text) from public, anon;
grant execute on function public.application_maj_mon_profil(text, jsonb, int, int, int, int, text) to authenticated;

-- ============ PARAMÈTRES GÉNÉRAUX ============
-- Réglages de l'appli modifiables par l'admin (ex. récompenses activées ou non).
create table if not exists public.application_parametres (
  cle text primary key,
  valeur jsonb not null
);
alter table public.application_parametres enable row level security;
drop policy if exists "parametres_lecture" on public.application_parametres;
create policy "parametres_lecture" on public.application_parametres
  for select to authenticated using (true);
drop policy if exists "parametres_admin" on public.application_parametres;
create policy "parametres_admin" on public.application_parametres
  for all to authenticated using (public.application_is_admin()) with check (public.application_is_admin());

-- Récompenses désactivées par défaut : l'admin les active quand il est prêt.
insert into public.application_parametres (cle, valeur) values ('recompenses_actives', 'false')
on conflict (cle) do nothing;

-- Garde-fou : une journée ne compte (points, séries, défis) que si elle est
-- réaliste, c'est-à-dire au moins 40 % de l'objectif calories noté.
create or replace function public.application_defis_client(p_client uuid default auth.uid())
returns table (id uuid, titre text, type text, cible int, date_debut date, date_fin date, points int, fait int)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_client is distinct from auth.uid() and not public.application_is_admin() then
    raise exception 'accès refusé';
  end if;
  return query
  with c as (
    select objectif_calories as cal, objectif_proteines as prot from public.application_clients where application_clients.id = p_client
  ), j as (
    select jc.* from public.application_jours_client(p_client) jc, c where c.cal > 0 and jc.calories >= c.cal * 0.4
  )
  select d.id, d.titre, d.type, d.cible, d.date_debut, d.date_fin, d.points,
    (select count(*)::int from j, c
      where j.jour between d.date_debut and d.date_fin
        and case d.type
          when 'jours_notes' then true
          when 'jours_calories' then abs(j.calories - c.cal) <= c.cal * 0.1
          else c.prot > 0 and j.proteines >= c.prot * 0.9
        end)
  from public.application_defis d
  order by d.date_debut desc;
end;
$$;

create or replace function public.application_points(p_client uuid default auth.uid())
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_jours int; v_cal int; v_prot int; v_series int; v_defis int; v_depenses int;
  c record;
begin
  if p_client is distinct from auth.uid() and not public.application_is_admin() then
    raise exception 'accès refusé';
  end if;
  select objectif_calories as cal, objectif_proteines as prot into c
  from public.application_clients where id = p_client;

  select count(*),
         count(*) filter (where abs(v.calories - c.cal) <= c.cal * 0.1),
         count(*) filter (where c.prot > 0 and v.proteines >= c.prot * 0.9)
  into v_jours, v_cal, v_prot
  from public.application_jours_client(p_client) v
  where c.cal > 0 and v.calories >= c.cal * 0.4;

  select coalesce(sum(floor(n / 7.0)), 0) into v_series
  from (
    select count(*) as n
    from (select v.jour, v.jour - (row_number() over (order by v.jour))::int as ilot
          from public.application_jours_client(p_client) v
          where c.cal > 0 and v.calories >= c.cal * 0.4) t
    group by ilot
  ) s;

  select coalesce(sum(points), 0) into v_defis
  from public.application_defis_client(p_client) where fait >= cible;

  select coalesce(sum(cout), 0) into v_depenses
  from public.application_recompenses_demandes where client_id = p_client and statut <> 'refusee';

  return jsonb_build_object(
    'jours', v_jours, 'jours_calories', v_cal, 'jours_proteines', v_prot,
    'bonus_series', v_series * 50, 'defis', v_defis,
    'gagnes', v_jours * 10 + v_cal * 10 + v_prot * 10 + v_series * 50 + v_defis,
    'depenses', v_depenses,
    'solde', v_jours * 10 + v_cal * 10 + v_prot * 10 + v_series * 50 + v_defis - v_depenses
  );
end;
$$;

create or replace function public.application_reclamer_recompense(p_recompense text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_client uuid := auth.uid();
  r record;
  v_solde int;
  v_id uuid;
begin
  if v_client is null then raise exception 'non connecté'; end if;
  if coalesce((select valeur = 'true'::jsonb from public.application_parametres where cle = 'recompenses_actives'), false) is not true then
    raise exception 'récompenses désactivées';
  end if;
  perform pg_advisory_xact_lock(hashtext('recompense:' || v_client::text));
  select * into r from public.application_recompenses where id = p_recompense and actif;
  if not found then raise exception 'récompense indisponible'; end if;
  v_solde := (public.application_points(v_client) ->> 'solde')::int;
  if v_solde < r.cout then raise exception 'points insuffisants'; end if;

  insert into public.application_recompenses_demandes (client_id, recompense_id, titre, cout)
  values (v_client, r.id, r.emoji || ' ' || r.titre, r.cout)
  returning id into v_id;

  insert into public.application_messages (client_id, expediteur, contenu)
  values (v_client, 'client',
    '🎁 J''ai débloqué une récompense : ' || r.emoji || ' ' || r.titre || ' (' || r.cout || ' points). Merci de me la réserver !');
  return v_id;
end;
$$;

-- ============ MESSAGES LUS ============
-- Marque comme lus les messages reçus : le client lit ceux de Chef2Box,
-- l'admin lit ceux d'un client donné.
create or replace function public.application_marquer_lus(p_client uuid default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  if p_client is not null and p_client <> auth.uid() then
    if not public.application_is_admin() then raise exception 'accès refusé'; end if;
    update public.application_messages set lu = true
    where client_id = p_client and expediteur = 'client' and not lu;
  else
    update public.application_messages set lu = true
    where client_id = auth.uid() and expediteur = 'admin' and not lu;
  end if;
end;
$$;
revoke execute on function public.application_marquer_lus(uuid) from public, anon;
grant execute on function public.application_marquer_lus(uuid) to authenticated;

create index if not exists application_messages_non_lus_idx
  on public.application_messages (client_id, expediteur) where not lu;

-- ============ REALTIME ============
-- Pour que la messagerie se mette à jour en direct.
do $$
begin
  alter publication supabase_realtime add table public.application_messages;
exception
  when duplicate_object then null;
end $$;

-- ============ LIMITES D'UTILISATION DE L'IA ============
-- Chaque appel à l'IA (assistant, lecture d'étiquette, photo du plat) est
-- compté ici. Le client ne peut ni écrire ni effacer ces lignes : le compteur
-- ne peut pas être remis à zéro. Seule la fonction ci-dessous les ajoute.
create table if not exists public.application_usage_ia (
  id bigint generated always as identity primary key,
  client_id uuid not null references public.application_clients (id) on delete cascade,
  type text not null check (type in ('assistant', 'etiquette', 'plat')),
  created_at timestamptz not null default now(),
  -- Appel raté côté IA : gardé pour le diagnostic, mais non compté dans les limites.
  erreur text check (erreur is null or char_length(erreur) <= 500)
);
alter table public.application_usage_ia add column if not exists erreur text check (erreur is null or char_length(erreur) <= 500);
create index if not exists application_usage_ia_client_idx
  on public.application_usage_ia (client_id, type, created_at);
create index if not exists application_usage_ia_date_idx
  on public.application_usage_ia (created_at);

alter table public.application_usage_ia enable row level security;
drop policy if exists "usage_ia_lecture" on public.application_usage_ia;
create policy "usage_ia_lecture" on public.application_usage_ia
  for select to authenticated using (client_id = auth.uid() or public.application_is_admin());

-- Limites par jour (heure du Maroc), modifiables par l'admin dans
-- application_parametres (clé « ia_limites »). « total » : plafond pour
-- l'ensemble des clients, filet de sécurité sur la facture.
insert into public.application_parametres (cle, valeur)
values ('ia_limites', '{"assistant": 30, "etiquette": 5, "plat": 5, "total": 500}')
on conflict (cle) do nothing;

create or replace function public.application_reserver_ia(p_type text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_client uuid := auth.uid();
  v_limites jsonb := coalesce(
    (select valeur from public.application_parametres where cle = 'ia_limites'),
    '{"assistant": 30, "etiquette": 5, "plat": 5, "total": 500}'::jsonb
  );
  v_limite int;
  v_total int;
  v_debut timestamptz := (date_trunc('day', now() at time zone 'Africa/Casablanca')) at time zone 'Africa/Casablanca';
  v_utilises int;
  v_id bigint;
begin
  if v_client is null then raise exception 'non connecté'; end if;
  if p_type not in ('assistant', 'etiquette', 'plat') then raise exception 'type inconnu'; end if;
  v_limite := coalesce((v_limites ->> p_type)::int, 5);
  v_total := coalesce((v_limites ->> 'total')::int, 500);

  perform pg_advisory_xact_lock(hashtext('ia:' || v_client::text));

  -- Anti-rafale : une analyse de photo toutes les 5 secondes au plus.
  if p_type <> 'assistant' and exists (
    select 1 from public.application_usage_ia
    where client_id = v_client and type <> 'assistant' and erreur is null and created_at > now() - interval '5 seconds'
  ) then
    raise exception 'trop_rapide';
  end if;

  select count(*) into v_utilises from public.application_usage_ia
  where client_id = v_client and type = p_type and erreur is null and created_at >= v_debut;
  if v_utilises >= v_limite then raise exception 'limite_jour'; end if;

  if (select count(*) from public.application_usage_ia where erreur is null and created_at >= v_debut) >= v_total then
    raise exception 'limite_globale';
  end if;

  insert into public.application_usage_ia (client_id, type) values (v_client, p_type)
  returning id into v_id;
  return jsonb_build_object('id', v_id, 'restant', v_limite - v_utilises - 1, 'limite', v_limite);
end;
$$;
revoke execute on function public.application_reserver_ia(text) from public, anon;
grant execute on function public.application_reserver_ia(text) to authenticated;

-- ============ PRODUITS AJOUTÉS PAR LES CLIENTS ============
-- Produit scanné introuvable dans Open Food Facts : le client photographie
-- l'étiquette (lue par l'IA) ou tape les valeurs, puis le produit est gardé
-- ici pour tous les clients. Valeurs pour 100 g (ou 100 ml).
create table if not exists public.application_produits (
  code_barres text primary key check (code_barres ~ '^[0-9]{6,14}$'),
  nom text not null check (char_length(nom) between 1 and 120),
  marque text check (marque is null or char_length(marque) <= 80),
  calories numeric not null check (calories between 0 and 950),
  proteines numeric not null check (proteines between 0 and 100),
  glucides numeric not null check (glucides between 0 and 100),
  lipides numeric not null check (lipides between 0 and 100),
  liquide boolean not null default false,
  portion_libelle text check (portion_libelle is null or char_length(portion_libelle) <= 40),
  portion_grammes numeric check (portion_grammes is null or portion_grammes between 1 and 2000),
  ajoute_par uuid references public.application_clients (id) on delete set null,
  created_at timestamptz not null default now(),
  -- Garde-fou contre les valeurs fantaisistes : les kcal doivent coller aux macros.
  constraint application_produits_coherence check (
    proteines + glucides + lipides <= 105
    and calories <= proteines * 4 + glucides * 4 + lipides * 9 + 120
    and calories >= (proteines * 4 + glucides * 4 + lipides * 9) * 0.6 - 20
  )
);

alter table public.application_produits enable row level security;
drop policy if exists "produits_lecture" on public.application_produits;
create policy "produits_lecture" on public.application_produits
  for select to authenticated using (true);
-- Un client ajoute un produit inconnu, mais ne modifie pas ceux des autres.
drop policy if exists "produits_ajout_client" on public.application_produits;
create policy "produits_ajout_client" on public.application_produits
  for insert to authenticated with check (ajoute_par = auth.uid());
drop policy if exists "produits_admin" on public.application_produits;
create policy "produits_admin" on public.application_produits
  for all to authenticated using (public.application_is_admin()) with check (public.application_is_admin());
-- ============ SUIVI D'UTILISATION (admin) ============
-- Dernière ouverture de l'appli par client, et s'il l'a installée sur son
-- écran d'accueil (mode « appli ») : pour savoir qui relancer sans demander.
create table if not exists public.application_activite (
  client_id uuid primary key references public.application_clients (id) on delete cascade,
  derniere_visite timestamptz not null default now(),
  appli_installee boolean not null default false,
  plateforme text check (plateforme in ('ios', 'android', 'autre'))
);
alter table public.application_activite enable row level security;
drop policy if exists "activite_admin" on public.application_activite;
create policy "activite_admin" on public.application_activite
  for select to authenticated using (public.application_is_admin());

-- Appelée par l'appli à l'ouverture (au plus une fois par heure et par appareil).
-- « installée » reste vrai une fois vu : le client peut aussi ouvrir le site.
create or replace function public.application_signaler_visite(p_installee boolean, p_plateforme text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then return; end if;
  insert into public.application_activite (client_id, derniere_visite, appli_installee, plateforme)
  values (
    auth.uid(), now(), coalesce(p_installee, false),
    case when p_plateforme in ('ios', 'android', 'autre') then p_plateforme else 'autre' end
  )
  on conflict (client_id) do update set
    derniere_visite = now(),
    appli_installee = public.application_activite.appli_installee or excluded.appli_installee,
    plateforme = excluded.plateforme;
end;
$$;
revoke execute on function public.application_signaler_visite(boolean, text) from public, anon;
grant execute on function public.application_signaler_visite(boolean, text) to authenticated;

-- L'admin voit qui a activé les rappels (sans pouvoir les modifier).
drop policy if exists "push_admin_lecture" on public.application_push_abonnements;
create policy "push_admin_lecture" on public.application_push_abonnements
  for select to authenticated using (public.application_is_admin());
-- ============ FICHE CUISINE ============
-- Ce que la cuisine doit savoir de chaque client : allergies, aliments
-- refusés, et les repas qu'il prend d'habitude (midi, soir). Modifié par l'admin.
alter table public.application_clients add column if not exists cuisine_allergies text
  check (cuisine_allergies is null or char_length(cuisine_allergies) <= 300);
alter table public.application_clients add column if not exists cuisine_refus text
  check (cuisine_refus is null or char_length(cuisine_refus) <= 300);
alter table public.application_clients add column if not exists repas_habituels text[] not null default '{}'
  check (repas_habituels <@ array['dejeuner', 'diner']::text[]);

-- Consigne du jour pour une commande (« sauce à part »).
alter table public.application_commandes add column if not exists note text
  check (note is null or char_length(note) <= 200);

-- Reprise des réponses au questionnaire pour les clients déjà créés.
with dernier as (
  select distinct on (client_id) client_id, reponses
  from public.application_questionnaires
  where client_id is not null
  order by client_id, created_at desc
)
update public.application_clients c set
  cuisine_allergies = coalesce(c.cuisine_allergies, nullif(case
    when lower(trim(d.reponses->>'allergies')) ~ '^(aucune?s?|non|rien|néant|-|—|/)?$' then null
    else trim(d.reponses->>'allergies') end, '')),
  cuisine_refus = coalesce(c.cuisine_refus, nullif(case
    when lower(trim(d.reponses->>'refuses')) ~ '^(aucune?s?|non|rien|néant|-|—|/)?$' then null
    else trim(d.reponses->>'refuses') end, '')),
  repas_habituels = case when c.repas_habituels = '{}' then
    array_remove(array[
      case when d.reponses->>'repartition' ilike '%déjeuner%' then 'dejeuner' end,
      case when d.reponses->>'repartition' ilike '%dîner%' or d.reponses->>'repartition' ilike '%diner%' then 'diner' end
    ], null) else c.repas_habituels end
from dernier d
where d.client_id = c.id;
-- Compte créé depuis un questionnaire : on reprend allergies, refus et repas
-- habituels dans la fiche cuisine du client (sans écraser ce qui est rempli).
create or replace function public.application_cuisine_depuis_questionnaire()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  vide constant text := '^(aucune?s?|non|rien|néant|-|—|/)?$';
  r jsonb := new.reponses;
begin
  if new.client_id is null or new.client_id is not distinct from old.client_id then
    return new;
  end if;
  update public.application_clients c set
    cuisine_allergies = coalesce(c.cuisine_allergies,
      case when lower(trim(coalesce(r->>'allergies', ''))) ~ vide then null else left(trim(r->>'allergies'), 300) end),
    cuisine_refus = coalesce(c.cuisine_refus,
      case when lower(trim(coalesce(r->>'refuses', ''))) ~ vide then null else left(trim(r->>'refuses'), 300) end),
    repas_habituels = case when c.repas_habituels = '{}' then
      array_remove(array[
        case when r->>'repartition' ilike '%déjeuner%' then 'dejeuner' end,
        case when r->>'repartition' ilike '%dîner%' or r->>'repartition' ilike '%diner%' then 'diner' end
      ], null) else c.repas_habituels end
  where c.id = new.client_id;
  return new;
end;
$$;
drop trigger if exists application_cuisine_depuis_questionnaire on public.application_questionnaires;
create trigger application_cuisine_depuis_questionnaire
  after update of client_id on public.application_questionnaires
  for each row execute function public.application_cuisine_depuis_questionnaire();
-- Plat servi à chaque service d'un jour (affiché sur la fiche cuisine).
create table if not exists public.application_cuisine_services (
  date date not null,
  repas_type text not null check (repas_type in ('dejeuner', 'diner')),
  plat text check (plat is null or char_length(plat) <= 120),
  primary key (date, repas_type)
);
alter table public.application_cuisine_services enable row level security;
drop policy if exists "cuisine_services_admin" on public.application_cuisine_services;
create policy "cuisine_services_admin" on public.application_cuisine_services
  for all to authenticated using (public.application_is_admin()) with check (public.application_is_admin());

-- Personnes ajoutées à la main sur la fiche (sans compte dans l'appli).
create table if not exists public.application_cuisine_extras (
  id uuid primary key default gen_random_uuid(),
  date date not null,
  repas_type text not null check (repas_type in ('dejeuner', 'diner')),
  nom text not null check (char_length(nom) between 1 and 80),
  palier text check (palier is null or palier in ('P1','P2','P3','P4','P5','P6')),
  allergies text check (allergies is null or char_length(allergies) <= 300),
  refus text check (refus is null or char_length(refus) <= 300),
  note text check (note is null or char_length(note) <= 200),
  created_at timestamptz not null default now()
);
create index if not exists application_cuisine_extras_date_idx on public.application_cuisine_extras (date);
alter table public.application_cuisine_extras enable row level security;
drop policy if exists "cuisine_extras_admin" on public.application_cuisine_extras;
create policy "cuisine_extras_admin" on public.application_cuisine_extras
  for all to authenticated using (public.application_is_admin()) with check (public.application_is_admin());

-- Palier du jour pour une commande (sinon celui du client).
alter table public.application_commandes add column if not exists palier text
  check (palier is null or palier in ('P1','P2','P3','P4','P5','P6'));
-- ============ LIVRAISON ============
-- Adresse de livraison : texte (repère pour le livreur) et point GPS.
alter table public.application_clients add column if not exists livraison_adresse text
  check (livraison_adresse is null or char_length(livraison_adresse) <= 200);
alter table public.application_clients add column if not exists livraison_lat double precision
  check (livraison_lat is null or livraison_lat between -90 and 90);
alter table public.application_clients add column if not exists livraison_lng double precision
  check (livraison_lng is null or livraison_lng between -180 and 180);

-- Idem pour les personnes ajoutées à la main (mémorisé d'un jour à l'autre).
alter table public.application_cuisine_extras add column if not exists adresse text
  check (adresse is null or char_length(adresse) <= 200);
alter table public.application_cuisine_extras add column if not exists lat double precision
  check (lat is null or lat between -90 and 90);
alter table public.application_cuisine_extras add column if not exists lng double precision
  check (lng is null or lng between -180 and 180);
alter table public.application_cuisine_extras add column if not exists telephone text
  check (telephone is null or char_length(telephone) <= 30);

-- Réglages des tournées (départ, livreurs et leurs numéros, vitesse, temps
-- par arrêt) : une seule ligne, lisible et modifiable par l'admin seulement.
create table if not exists public.application_livraison_reglages (
  id int primary key default 1 check (id = 1),
  valeur jsonb not null default '{}'::jsonb
);
alter table public.application_livraison_reglages enable row level security;
drop policy if exists "livraison_reglages_admin" on public.application_livraison_reglages;
create policy "livraison_reglages_admin" on public.application_livraison_reglages
  for all to authenticated using (public.application_is_admin()) with check (public.application_is_admin());

-- Tournées du jour choisies par l'admin : qui livre qui (et dans quel
-- ordre) et l'heure de départ de chaque livreur, par date et service.
create table if not exists public.application_livraison_plans (
  date date not null,
  repas_type text not null check (repas_type in ('dejeuner', 'diner')),
  tournees jsonb, -- [[clé, clé…], [clé…]] ; null = calcul automatique
  departs jsonb not null default '[]'::jsonb, -- ["11:30", "11:45"…]
  primary key (date, repas_type)
);
alter table public.application_livraison_plans enable row level security;
drop policy if exists "livraison_plans_admin" on public.application_livraison_plans;
create policy "livraison_plans_admin" on public.application_livraison_plans
  for all to authenticated using (public.application_is_admin()) with check (public.application_is_admin());

-- Complément d'adresse pour le livreur (bâtiment, porte, étage, code…).
alter table public.application_clients add column if not exists livraison_complement text
  check (livraison_complement is null or char_length(livraison_complement) <= 150);
alter table public.application_cuisine_extras add column if not exists complement text
  check (complement is null or char_length(complement) <= 150);

-- ============ PAIEMENTS ============
-- Suivi des paiements par mois (admin seulement) : une ligne par personne
-- (client de l'appli ou nom de la fiche cuisine), montant dû et reçu.
create table if not exists public.application_paiements (
  id uuid primary key default gen_random_uuid(),
  mois date not null check (extract(day from mois) = 1),
  nom text not null check (char_length(nom) between 1 and 80),
  client_id uuid references public.application_clients (id) on delete set null,
  montant numeric(10,2) not null default 0 check (montant >= 0 and montant < 1000000),
  recu numeric(10,2) not null default 0 check (recu >= 0 and recu < 1000000),
  moyen text check (moyen is null or moyen in ('especes', 'virement', 'carte', 'autre')),
  paye_le date,
  note text check (note is null or char_length(note) <= 200),
  created_at timestamptz not null default now()
);
create index if not exists application_paiements_mois_idx on public.application_paiements (mois);
alter table public.application_paiements enable row level security;
drop policy if exists "paiements_admin" on public.application_paiements;
create policy "paiements_admin" on public.application_paiements
  for all to authenticated using (public.application_is_admin()) with check (public.application_is_admin());
-- Une ligne par personne et par mois (client de l'appli, sinon nom de la
-- fiche cuisine) : les personnes livrées sont ajoutées automatiquement.
alter table public.application_paiements add column if not exists cle text
  generated always as (coalesce('c:' || client_id::text, 'n:' || lower(btrim(nom)))) stored;
create unique index if not exists application_paiements_mois_cle_idx on public.application_paiements (mois, cle);

-- Tarifs à la semaine (du lundi au vendredi), modifiables par l'admin.
insert into public.application_parametres (cle, valeur)
values ('tarifs', '{"un_repas": 690, "deux_repas": 1290}'::jsonb)
on conflict (cle) do nothing;

-- Montant modifié à la main (offre ponctuelle…) : plus recalculé.
alter table public.application_paiements add column if not exists montant_manuel boolean not null default false;

-- Offres par personne : prix par semaine à la place du tarif (mois suivants compris).
create table if not exists public.application_tarifs_perso (
  cle text primary key check (cle ~ '^(c|n):.{1,80}$'), -- « c:<client> » ou « n:<nom> »
  prix_semaine numeric(10,2) not null check (prix_semaine >= 0 and prix_semaine < 100000),
  note text check (note is null or char_length(note) <= 120),
  updated_at timestamptz not null default now()
);
alter table public.application_tarifs_perso enable row level security;
drop policy if exists "tarifs_perso_admin" on public.application_tarifs_perso;
create policy "tarifs_perso_admin" on public.application_tarifs_perso
  for all to authenticated using (public.application_is_admin()) with check (public.application_is_admin());

-- ============ FICHE CUISINE : REPRISE DE LA VEILLE ============
-- Formules à la semaine : du mardi au vendredi, la fiche reprend celle de la
-- veille (appelée à l'ouverture de la fiche ou des tournées). Première fois :
-- toute la veille ; ensuite, seulement les personnes ajoutées depuis à la veille.
create table if not exists public.application_cuisine_reprises (
  date date primary key,
  source date not null,
  reprise_le timestamptz not null default now()
);
alter table public.application_cuisine_reprises enable row level security;
drop policy if exists "cuisine_reprises_admin" on public.application_cuisine_reprises;
create policy "cuisine_reprises_admin" on public.application_cuisine_reprises
  for all to authenticated using (public.application_is_admin()) with check (public.application_is_admin());

create or replace function public.application_cuisine_reprendre(p_date date, p_source date)
returns integer
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_depuis timestamptz;
  v_n integer := 0;
  v_k integer;
begin
  if not public.application_is_admin() then
    raise exception 'Réservé à l''admin.';
  end if;
  if p_source >= p_date then
    raise exception 'La source doit précéder la date.';
  end if;
  -- Une seule reprise à la fois pour un même jour.
  perform pg_advisory_xact_lock(hashtext('cuisine_reprise:' || p_date::text));

  -- Rien à reprendre : on réessaiera plus tard (pas de marque).
  if not exists (select 1 from application_commandes where date_livraison = p_source and statut <> 'annulee')
     and not exists (select 1 from application_cuisine_extras where date = p_source) then
    return 0;
  end if;

  -- Première reprise : toute la veille. Ensuite : seulement les personnes
  -- ajoutées à la veille depuis (celles retirées de ce jour ne reviennent pas).
  select reprise_le into v_depuis from application_cuisine_reprises where date = p_date;
  v_depuis := coalesce(v_depuis, '-infinity');

  insert into application_commandes (client_id, date_livraison, repas_type, statut, note, palier)
  select c.client_id, p_date, c.repas_type, 'confirmee', c.note, c.palier
  from application_commandes c
  where c.date_livraison = p_source and c.statut <> 'annulee' and c.created_at > v_depuis
  on conflict (client_id, date_livraison, repas_type) do nothing;
  get diagnostics v_k = row_count;
  v_n := v_n + v_k;

  insert into application_cuisine_extras (date, repas_type, nom, palier, allergies, refus, note, adresse, lat, lng, telephone, complement)
  select p_date, e.repas_type, e.nom, e.palier, e.allergies, e.refus, e.note, e.adresse, e.lat, e.lng, e.telephone, e.complement
  from application_cuisine_extras e
  where e.date = p_source and e.created_at > v_depuis
    and not exists (
      select 1 from application_cuisine_extras x
      where x.date = p_date and x.repas_type = e.repas_type and lower(btrim(x.nom)) = lower(btrim(e.nom))
    );
  get diagnostics v_k = row_count;
  v_n := v_n + v_k;

  insert into application_cuisine_reprises (date, source) values (p_date, p_source)
  on conflict (date) do update set source = excluded.source, reprise_le = now();
  return v_n;
end;
$$;
revoke all on function public.application_cuisine_reprendre(date, date) from public, anon;
grant execute on function public.application_cuisine_reprendre(date, date) to authenticated;

-- ============ ANCIENNES TABLES ============
-- clients, sessions, journaux : outils d'avant l'appli (inutilisés depuis juin
-- 2026). Fermées au public (RLS), réservées à l'admin ; données conservées.
-- Pour rouvrir : alter table public.<table> disable row level security;
alter table public.clients enable row level security;
alter table public.sessions enable row level security;
alter table public.journaux enable row level security;
drop policy if exists "anciens_clients_admin" on public.clients;
create policy "anciens_clients_admin" on public.clients
  for all to authenticated using (public.application_is_admin()) with check (public.application_is_admin());
drop policy if exists "anciennes_sessions_admin" on public.sessions;
create policy "anciennes_sessions_admin" on public.sessions
  for all to authenticated using (public.application_is_admin()) with check (public.application_is_admin());
drop policy if exists "anciens_journaux_admin" on public.journaux;
create policy "anciens_journaux_admin" on public.journaux
  for all to authenticated using (public.application_is_admin()) with check (public.application_is_admin());

-- Fonction de déclencheur : jamais appelée directement par l'API.
revoke execute on function public.application_cuisine_depuis_questionnaire() from public, anon, authenticated;

-- Paiements à la semaine (du lundi au vendredi) au lieu du mois : colonne
-- « semaine » (lundi), une ligne par personne et par semaine. Les lignes
-- saisies au mois ont été rangées dans leur semaine (septembre → 28/09,
-- octobre → 05/10). « mois » reste pour l'historique.
alter table public.application_paiements add column if not exists semaine date;
alter table public.application_paiements alter column semaine set not null;
alter table public.application_paiements drop constraint if exists application_paiements_semaine_lundi;
alter table public.application_paiements add constraint application_paiements_semaine_lundi check (extract(isodow from semaine) = 1);
alter table public.application_paiements alter column mois drop not null;
create unique index if not exists application_paiements_semaine_cle_idx on public.application_paiements (semaine, cle);
create index if not exists application_paiements_client_idx on public.application_paiements (client_id);

-- ============ DÉPENSES ============
-- Dépenses de l'activité (admin seulement), pour le bénéfice du bilan du mois.
create table if not exists public.application_depenses (
  id uuid primary key default gen_random_uuid(),
  date date not null,
  categorie text not null check (categorie in ('courses', 'emballage', 'livraison', 'marketing', 'autres')),
  montant numeric(10,2) not null check (montant > 0 and montant < 1000000),
  libelle text check (libelle is null or char_length(libelle) <= 120),
  moyen text check (moyen is null or moyen in ('especes', 'virement', 'carte', 'autre')),
  created_at timestamptz not null default now()
);
create index if not exists application_depenses_date_idx on public.application_depenses (date);
alter table public.application_depenses enable row level security;
drop policy if exists "depenses_admin" on public.application_depenses;
create policy "depenses_admin" on public.application_depenses
  for all to authenticated using (public.application_is_admin()) with check (public.application_is_admin());

-- Limites IA actuelles : assistant 20 questions/jour/personne ; photo du plat
-- mise de côté (0) ; étiquette 5 ; total appli 500/jour.
update public.application_parametres set valeur = valeur || '{"assistant": 20, "plat": 0}'::jsonb where cle = 'ia_limites';

-- ============ PREMIUM (CLIENTS CHEF2BOX) ============
-- Activé à la main par l'admin (Admin → Clients). Premium : messagerie,
-- assistant 20 questions/jour (gratuits : 5), « Mon plat Chef2Box », bilan
-- de la semaine. Seul l'admin modifie les fiches clients (RLS).
alter table public.application_clients add column if not exists premium boolean not null default false;
update public.application_parametres set valeur = valeur || '{"assistant_gratuit": 5}'::jsonb where cle = 'ia_limites';
-- application_reserver_ia : limite « assistant_gratuit » si ni premium ni admin
-- (voir la fonction en base), et messagerie réservée aux Premium :
alter policy "messages_insert" on public.application_messages
  with check (
    (auth.uid() = client_id and expediteur = 'client'
      and exists (select 1 from public.application_clients c where c.id = auth.uid() and c.premium))
    or (public.application_is_admin() and expediteur = 'admin')
  );

-- ============ FRÉQUENTATION DU SITE chef2box.com ============
-- Visites, clics WhatsApp et questionnaire, envoyés par le site via
-- /api/site (clé serveur). Sans cookies ni données personnelles : ni IP, ni
-- identifiant de visiteur. Lecture réservée à l'admin (Admin → Site).
create table if not exists public.application_site_evenements (
  id bigint generated always as identity primary key,
  type text not null check (type in ('visite', 'whatsapp', 'questionnaire_debut', 'questionnaire_fin')),
  detail text check (detail is null or char_length(detail) <= 80),
  source text check (source is null or char_length(source) <= 40),
  appareil text check (appareil is null or appareil in ('mobile', 'ordinateur')),
  created_at timestamptz not null default now()
);
create index if not exists application_site_evenements_date_idx on public.application_site_evenements (created_at);
alter table public.application_site_evenements enable row level security;
drop policy if exists "site_evenements_admin" on public.application_site_evenements;
create policy "site_evenements_admin" on public.application_site_evenements
  for select to authenticated using (public.application_is_admin());
-- Droits explicites (Supabase n'en donne plus automatiquement aux nouvelles tables).
revoke all on table public.application_site_evenements from anon, authenticated;
grant select on table public.application_site_evenements to authenticated;
grant all on table public.application_site_evenements to service_role;

-- Enregistrement (appelé par /api/site avec la clé serveur uniquement).
-- Plafond anti-abus : 3 000 événements par heure au total.
create or replace function public.application_site_noter(p_type text, p_detail text, p_source text, p_appareil text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_type is null or p_type not in ('visite', 'whatsapp', 'questionnaire_debut', 'questionnaire_fin') then
    return false;
  end if;
  if (select count(*) from public.application_site_evenements where created_at > now() - interval '1 hour') >= 3000 then
    return false;
  end if;
  insert into public.application_site_evenements (type, detail, source, appareil)
  values (
    p_type,
    left(nullif(trim(p_detail), ''), 80),
    left(nullif(trim(p_source), ''), 40),
    case when p_appareil in ('mobile', 'ordinateur') then p_appareil end
  );
  return true;
end;
$$;
revoke execute on function public.application_site_noter(text, text, text, text) from public, anon, authenticated;
grant execute on function public.application_site_noter(text, text, text, text) to service_role;

-- Statistiques d'une période (dates du Maroc, bornes incluses) : admin seulement.
create or replace function public.application_site_stats(p_debut date, p_fin date)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  resultat jsonb;
begin
  if not public.application_is_admin() then
    raise exception 'Accès réservé à l''admin';
  end if;
  with ev as (
    select type, detail, source, appareil, (created_at at time zone 'Africa/Casablanca')::date as jour
    from public.application_site_evenements
    where created_at >= (p_debut::timestamp at time zone 'Africa/Casablanca')
      and created_at < ((p_fin + 1)::timestamp at time zone 'Africa/Casablanca')
  )
  select jsonb_build_object(
    'jours', coalesce((
      select jsonb_agg(jsonb_build_object('jour', jour, 'visites', v, 'whatsapp', w, 'q_debut', qd, 'q_fin', qf) order by jour)
      from (
        select jour,
          count(*) filter (where type = 'visite') as v,
          count(*) filter (where type = 'whatsapp') as w,
          count(*) filter (where type = 'questionnaire_debut') as qd,
          count(*) filter (where type = 'questionnaire_fin') as qf
        from ev group by jour
      ) j), '[]'::jsonb),
    'sources', coalesce((
      select jsonb_agg(jsonb_build_object('source', source, 'visites', v, 'whatsapp', w) order by v desc, w desc)
      from (
        select coalesce(source, 'Direct') as source,
          count(*) filter (where type = 'visite') as v,
          count(*) filter (where type = 'whatsapp') as w
        from ev group by 1
      ) s), '[]'::jsonb),
    'boutons', coalesce((
      select jsonb_agg(jsonb_build_object('bouton', bouton, 'clics', n) order by n desc)
      from (
        select coalesce(detail, 'Autre') as bouton, count(*) as n
        from ev where type = 'whatsapp' group by 1
      ) b), '[]'::jsonb),
    'appareils', coalesce((
      select jsonb_object_agg(appareil, n)
      from (
        select coalesce(appareil, 'inconnu') as appareil, count(*) as n
        from ev where type = 'visite' group by 1
      ) a), '{}'::jsonb),
    'premier', (select min(created_at) from public.application_site_evenements)
  ) into resultat;
  return resultat;
end;
$$;
revoke execute on function public.application_site_stats(date, date) from public, anon;
grant execute on function public.application_site_stats(date, date) to authenticated;

-- ============ NOTIFICATION « NOUVELLE INSCRIPTION » ============
-- Quand un client s'inscrit lui-même (page /inscription), les admins abonnés
-- aux notifications sont prévenus (fonction « rappels », type inscription).
create or replace function public.application_notifier_inscription()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Seulement les inscriptions faites par le client lui-même (page /inscription).
  if new.est_admin or not exists (
    select 1 from auth.users u where u.id = new.id and u.raw_user_meta_data->>'inscription' = 'appli'
  ) then
    return new;
  end if;
  perform net.http_post(
    url := 'https://gsptgfzgkefgmequnhzk.supabase.co/functions/v1/rappels',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret',
      (select decrypted_secret from vault.decrypted_secrets where name = 'rappel_cron_secret')),
    body := jsonb_build_object('type', 'inscription', 'nom', new.nom),
    timeout_milliseconds := 10000
  );
  return new;
exception when others then
  -- La notification ne doit jamais empêcher une inscription.
  return new;
end;
$$;
revoke execute on function public.application_notifier_inscription() from public, anon, authenticated;

drop trigger if exists application_clients_notif_inscription on public.application_clients;
create trigger application_clients_notif_inscription
  after insert on public.application_clients
  for each row execute function public.application_notifier_inscription();

-- ============ LOT 1 : BOÎTES ×N, SUIVI DES PROSPECTS ============
-- Nombre de boîtes pour un repas (ex. 2 portions le midi) : évite les
-- doublons « Houda (2) » sur la fiche cuisine.
alter table public.application_cuisine_extras add column if not exists quantite smallint not null default 1
  check (quantite between 1 and 10);
alter table public.application_commandes add column if not exists quantite smallint not null default 1
  check (quantite between 1 and 10);

-- Suivi commercial des questionnaires du site (Admin → Clients).
alter table public.application_questionnaires add column if not exists suivi text not null default 'a_contacter'
  check (suivi in ('a_contacter', 'contacte', 'client', 'pas_interesse'));
alter table public.application_questionnaires add column if not exists suivi_note text
  check (suivi_note is null or char_length(suivi_note) <= 200);
alter table public.application_questionnaires add column if not exists suivi_le timestamptz;

-- ============ LOT 2 : FICHES CLIENTS, SACS PARTAGÉS ============

create table if not exists public.application_personnes (
  id uuid primary key default gen_random_uuid(),
  nom text not null check (char_length(btrim(nom)) between 1 and 80),
  cle text generated always as (lower(btrim(nom))) stored unique,
  telephone text check (telephone is null or char_length(telephone) <= 30),
  adresse text check (adresse is null or char_length(adresse) <= 200),
  complement text check (complement is null or char_length(complement) <= 150),
  lat double precision check (lat is null or lat between -90 and 90),
  lng double precision check (lng is null or lng between -180 and 180),
  palier text check (palier is null or palier in ('P1','P2','P3','P4','P5','P6')),
  allergies text check (allergies is null or char_length(allergies) <= 300),
  refus text check (refus is null or char_length(refus) <= 300),
  note text check (note is null or char_length(note) <= 200),
  client_id uuid references public.application_clients (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists application_personnes_client_idx on public.application_personnes (client_id);
alter table public.application_personnes enable row level security;
drop policy if exists "personnes_admin" on public.application_personnes;
create policy "personnes_admin" on public.application_personnes
  for all to authenticated using ((select public.application_is_admin())) with check ((select public.application_is_admin()));
revoke all on table public.application_personnes from anon;
grant select, insert, update, delete on table public.application_personnes to authenticated;
grant all on table public.application_personnes to service_role;

-- Une fiche par nom déjà venu (sa dernière ligne du planning).
insert into public.application_personnes (nom, telephone, adresse, complement, lat, lng, palier, allergies, refus)
select distinct on (lower(btrim(nom))) btrim(nom), telephone, adresse, complement, lat, lng, palier, allergies, refus
from public.application_cuisine_extras
order by lower(btrim(nom)), date desc, created_at desc
on conflict (cle) do nothing;

-- Toute personne ajoutée au planning a sa fiche.
create or replace function public.application_extras_personne()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.application_personnes (nom, telephone, adresse, complement, lat, lng, palier, allergies, refus)
  values (btrim(new.nom), new.telephone, new.adresse, new.complement, new.lat, new.lng, new.palier, new.allergies, new.refus)
  on conflict (cle) do nothing;
  return new;
end;
$$;
revoke execute on function public.application_extras_personne() from public, anon, authenticated;
drop trigger if exists application_cuisine_extras_personne on public.application_cuisine_extras;
create trigger application_cuisine_extras_personne
  after insert or update of nom on public.application_cuisine_extras
  for each row execute function public.application_extras_personne();

-- Sacs prêts / livrés, partagés entre les téléphones.
create table if not exists public.application_cuisine_sacs (
  date date not null,
  cle text not null check (char_length(cle) <= 120),
  pret boolean not null default false,
  livre boolean not null default false,
  maj_le timestamptz not null default now(),
  primary key (date, cle)
);
alter table public.application_cuisine_sacs enable row level security;
drop policy if exists "sacs_admin" on public.application_cuisine_sacs;
create policy "sacs_admin" on public.application_cuisine_sacs
  for all to authenticated using ((select public.application_is_admin())) with check ((select public.application_is_admin()));
revoke all on table public.application_cuisine_sacs from anon;
grant select, insert, update, delete on table public.application_cuisine_sacs to authenticated;
grant all on table public.application_cuisine_sacs to service_role;

-- Renommer une personne partout : planning, paiements, tarifs, sacs.
create or replace function public.application_renommer_personne(p_ancien text, p_nouveau text)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_ancien text := lower(btrim(p_ancien));
  v_nouveau text := btrim(p_nouveau);
begin
  if not public.application_is_admin() then
    raise exception 'Réservé à l''admin.';
  end if;
  if v_nouveau is null or char_length(v_nouveau) not between 1 and 80 then
    raise exception 'Nom invalide.';
  end if;
  if lower(v_nouveau) <> v_ancien and exists (select 1 from public.application_personnes where cle = lower(v_nouveau)) then
    raise exception 'Ce nom existe déjà.';
  end if;
  update public.application_personnes set nom = v_nouveau, updated_at = now() where cle = v_ancien;
  update public.application_cuisine_extras set nom = v_nouveau where lower(btrim(nom)) = v_ancien;
  -- cle (n:nom) est calculée à partir du nom : elle suit toute seule.
  update public.application_paiements set nom = v_nouveau where client_id is null and lower(btrim(nom)) = v_ancien;
  update public.application_tarifs_perso set cle = 'n:' || lower(v_nouveau) where cle = 'n:' || v_ancien;
  update public.application_cuisine_sacs set cle = 'm:' || lower(v_nouveau) where cle = 'm:' || v_ancien;
end;
$$;
revoke execute on function public.application_renommer_personne(text, text) from public, anon;
grant execute on function public.application_renommer_personne(text, text) to authenticated;

-- ============ MA SEMAINE (LIEN CLIENT WHATSAPP) ============

-- Lien personnel (jeton) et zone de livraison sur la fiche client.
alter table public.application_personnes add column if not exists jeton text unique
  check (jeton is null or char_length(jeton) between 16 and 64);
alter table public.application_personnes add column if not exists zone text
  check (zone is null or zone in ('retrait', 'z10', 'z15', 'z20', 'devis'));
alter table public.application_personnes add column if not exists quartier text
  check (quartier is null or char_length(quartier) <= 60);

-- Semaines envoyées par les clients, à valider par l'admin.
create table if not exists public.application_demandes_semaine (
  id uuid primary key default gen_random_uuid(),
  personne_id uuid not null references public.application_personnes (id) on delete cascade,
  semaine date not null,
  repas jsonb not null default '[]'::jsonb,
  allergies text check (allergies is null or char_length(allergies) <= 300),
  refus text check (refus is null or char_length(refus) <= 300),
  note text check (note is null or char_length(note) <= 200),
  zone text check (zone is null or zone in ('retrait', 'z10', 'z15', 'z20', 'devis')),
  quartier text check (quartier is null or char_length(quartier) <= 60),
  adresse text check (adresse is null or char_length(adresse) <= 200),
  lat double precision check (lat is null or lat between -90 and 90),
  lng double precision check (lng is null or lng between -180 and 180),
  prix_repas integer,
  prix_livraison integer,
  total integer,
  statut text not null default 'a_valider' check (statut in ('a_valider', 'validee', 'refusee')),
  created_at timestamptz not null default now(),
  traitee_le timestamptz
);
create index if not exists application_demandes_semaine_statut_idx on public.application_demandes_semaine (statut, semaine);
create index if not exists application_demandes_semaine_personne_idx on public.application_demandes_semaine (personne_id);
alter table public.application_demandes_semaine enable row level security;
drop policy if exists "demandes_semaine_admin" on public.application_demandes_semaine;
create policy "demandes_semaine_admin" on public.application_demandes_semaine
  for all to authenticated using ((select public.application_is_admin())) with check ((select public.application_is_admin()));
revoke all on table public.application_demandes_semaine from anon;
grant select, insert, update, delete on table public.application_demandes_semaine to authenticated;
grant all on table public.application_demandes_semaine to service_role;

-- Notification à l'admin quand une semaine arrive.
create or replace function public.application_notifier_demande()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform net.http_post(
    url := 'https://gsptgfzgkefgmequnhzk.supabase.co/functions/v1/rappels',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret',
      (select decrypted_secret from vault.decrypted_secrets where name = 'rappel_cron_secret')),
    body := jsonb_build_object('type', 'demande', 'nom',
      (select nom from public.application_personnes where id = new.personne_id),
      'repas', jsonb_array_length(new.repas)),
    timeout_milliseconds := 10000
  );
  return new;
exception when others then
  return new;
end;
$$;
revoke execute on function public.application_notifier_demande() from public, anon, authenticated;
drop trigger if exists application_demandes_semaine_notif on public.application_demandes_semaine;
create trigger application_demandes_semaine_notif
  after insert on public.application_demandes_semaine
  for each row execute function public.application_notifier_demande();

-- Prix par client (fiche) : livraison offerte et remise en % (ami, ancien client…).
alter table public.application_personnes add column if not exists livraison_offerte boolean not null default false;
alter table public.application_personnes add column if not exists remise smallint not null default 0 check (remise between 0 and 100);

-- ============================================================
-- 3 paliers partout (P1 ≈ 800 kcal, P2 ≈ 680-700, P3 ≈ 550-600).
-- Questionnaires et comptes appli étaient sur l'ancienne échelle à 6
-- (P3 800, P4 680, P5 550) : ramenés aux 3 paliers de la cuisine.
-- ============================================================
alter table public.application_questionnaires drop constraint if exists application_questionnaires_palier_check;
alter table public.application_clients drop constraint if exists application_clients_palier_check;
alter table public.application_personnes drop constraint if exists application_personnes_palier_check;
alter table public.application_cuisine_extras drop constraint if exists application_cuisine_extras_palier_check;
alter table public.application_commandes drop constraint if exists application_commandes_palier_check;
update public.application_questionnaires set palier = case when palier in ('P1','P2','P3') then 'P1' when palier = 'P4' then 'P2' else 'P3' end where palier is not null;
update public.application_clients set palier = case when palier in ('P1','P2','P3') then 'P1' when palier = 'P4' then 'P2' else 'P3' end where palier is not null;
update public.application_personnes set palier = case when palier = 'P4' then 'P2' else 'P3' end where palier in ('P4','P5','P6');
update public.application_cuisine_extras set palier = case when palier = 'P4' then 'P2' else 'P3' end where palier in ('P4','P5','P6');
update public.application_commandes set palier = case when palier = 'P4' then 'P2' else 'P3' end where palier in ('P4','P5','P6');
alter table public.application_questionnaires add constraint application_questionnaires_palier_check check (palier = any (array['P1','P2','P3']));
alter table public.application_clients add constraint application_clients_palier_check check (palier = any (array['P1','P2','P3']));
alter table public.application_personnes add constraint application_personnes_palier_check check (palier is null or palier = any (array['P1','P2','P3']));
alter table public.application_cuisine_extras add constraint application_cuisine_extras_palier_check check (palier is null or palier = any (array['P1','P2','P3']));
alter table public.application_commandes add constraint application_commandes_palier_check check (palier is null or palier = any (array['P1','P2','P3']));
-- application_maj_mon_profil : accepte P1-P3 (P4 → P2, P5/P6 → P3 pour une ancienne appli en cache).

-- ============================================================
-- Tournée du livreur : par jour et par client, qui encaisse (moi /
-- livreur), la somme à récupérer et si la livraison est payée.
-- ============================================================
create table if not exists public.application_tournee (
  date date not null,
  cle text not null check (char_length(cle) between 1 and 90),
  encaisse_par text check (encaisse_par is null or encaisse_par in ('moi', 'livreur')),
  recuperer integer not null default 0 check (recuperer between 0 and 100000),
  frais_paye boolean not null default false,
  ordre integer,
  maj_le timestamptz not null default now(),
  primary key (date, cle)
);
alter table public.application_tournee enable row level security;
drop policy if exists tournee_admin on public.application_tournee;
create policy tournee_admin on public.application_tournee for all to authenticated
  using (public.application_is_admin()) with check (public.application_is_admin());
create table if not exists public.application_tournee_reglages (
  id integer primary key default 1 check (id = 1),
  livreur_telephone text check (livreur_telephone is null or char_length(livreur_telephone) <= 30)
);
alter table public.application_tournee_reglages enable row level security;
drop policy if exists tournee_reglages_admin on public.application_tournee_reglages;
create policy tournee_reglages_admin on public.application_tournee_reglages for all to authenticated
  using (public.application_is_admin()) with check (public.application_is_admin());

-- ============================================================
-- Envoi du menu : envois par semaine, ouverture du lien, pause.
-- ============================================================
create table if not exists public.application_envois (
  personne_id uuid not null references public.application_personnes(id) on delete cascade,
  semaine date not null,
  envoye_le timestamptz not null default now(),
  primary key (personne_id, semaine)
);
alter table public.application_envois enable row level security;
drop policy if exists envois_admin on public.application_envois;
create policy envois_admin on public.application_envois for all to authenticated
  using (public.application_is_admin()) with check (public.application_is_admin());
alter table public.application_personnes add column if not exists vu_le timestamptz;
alter table public.application_personnes add column if not exists envoi_pause boolean not null default false;

-- Macros d'un plat par palier (étiquettes des box), saisies une fois par plat.
create table if not exists public.application_macros_plats (
  plat_cle text not null check (char_length(plat_cle) between 1 and 120), -- nom du plat en minuscules
  palier text not null check (palier in ('P1','P2','P3')),
  proteines numeric(6,1) check (proteines >= 0 and proteines < 1000),
  glucides numeric(6,1) check (glucides >= 0 and glucides < 1000),
  lipides numeric(6,1) check (lipides >= 0 and lipides < 1000),
  kcal numeric(6,0) check (kcal >= 0 and kcal < 5000),
  updated_at timestamptz not null default now(),
  primary key (plat_cle, palier)
);
alter table public.application_macros_plats enable row level security;
drop policy if exists "macros plats admin" on public.application_macros_plats;
create policy "macros plats admin" on public.application_macros_plats for all to authenticated
  using (public.application_is_admin()) with check (public.application_is_admin());

-- Collations commandées (par personne et par jour). Catalogue : parametres « collations »
-- ([{id, nom}]), nom modifiable comme les plats. Prix : voir src/lib/collations.ts.
create table if not exists public.application_collations (
  id uuid primary key default gen_random_uuid(),
  date date not null,
  nom text not null check (char_length(nom) between 1 and 80),
  cle text generated always as (lower(btrim(nom))) stored,
  choix text not null check (char_length(choix) between 1 and 20), -- id du catalogue (c1, c2…)
  quantite smallint not null default 1 check (quantite between 1 and 100),
  created_at timestamptz not null default now(),
  unique (date, cle, choix)
);
create index if not exists application_collations_date on public.application_collations (date);
alter table public.application_collations enable row level security;
drop policy if exists "collations admin" on public.application_collations;
create policy "collations admin" on public.application_collations for all to authenticated
  using (public.application_is_admin()) with check (public.application_is_admin());
alter table public.application_demandes_semaine add column if not exists collations jsonb not null default '[]'::jsonb;
insert into public.application_parametres (cle, valeur) values
  ('collations', '[{"id":"c1","nom":"Caramelized Banana Bowl"},{"id":"c2","nom":"Tropical Chia Bowl"}]'::jsonb)
on conflict (cle) do nothing;
-- application_renommer_personne : renomme aussi dans application_collations.

-- Gamme de la personne : « bien_manger » (inscrite depuis le site, sans bilan, P2) ou « performance ».
alter table public.application_personnes add column if not exists gamme text check (gamme in ('bien_manger','performance'));

-- ============ AMBASSADEURS (coachs, influenceurs) ============
-- Chaque ambassadeur a un lien /avec/<code> : page de vente qui mène à la
-- gamme Bien manger ou au questionnaire. Les visites et les inscriptions
-- (application_personnes.ambassadeur) permettent de savoir d'où viennent
-- les clients (Admin → Ambassadeurs).
create table if not exists public.application_ambassadeurs (
  code text primary key check (code ~ '^[a-z0-9-]{2,30}$'),
  nom text not null check (char_length(nom) between 1 and 60),
  type text not null default 'coach' check (type in ('coach','influenceur','autre')),
  actif boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.application_ambassadeurs enable row level security;
drop policy if exists "ambassadeurs_admin" on public.application_ambassadeurs;
create policy "ambassadeurs_admin" on public.application_ambassadeurs for all to authenticated
  using (public.application_is_admin()) with check (public.application_is_admin());
revoke all on table public.application_ambassadeurs from anon, authenticated;
grant select, insert, update, delete on table public.application_ambassadeurs to authenticated;
grant all on table public.application_ambassadeurs to service_role;

create table if not exists public.application_ambassadeur_visites (
  id bigint generated always as identity primary key,
  code text not null references public.application_ambassadeurs(code) on delete cascade on update cascade,
  type text not null default 'visite' check (type in ('visite','bien_manger','objectif')),
  created_at timestamptz not null default now()
);
create index if not exists application_ambassadeur_visites_idx on public.application_ambassadeur_visites (code, created_at);
alter table public.application_ambassadeur_visites enable row level security;
drop policy if exists "ambassadeur_visites_admin" on public.application_ambassadeur_visites;
create policy "ambassadeur_visites_admin" on public.application_ambassadeur_visites for select to authenticated using (public.application_is_admin());
revoke all on table public.application_ambassadeur_visites from anon, authenticated;
grant select on table public.application_ambassadeur_visites to authenticated;
grant all on table public.application_ambassadeur_visites to service_role;

alter table public.application_personnes add column if not exists ambassadeur text
  references public.application_ambassadeurs(code) on delete set null on update cascade;
alter table public.application_questionnaires add column if not exists ambassadeur text
  references public.application_ambassadeurs(code) on delete set null on update cascade;
