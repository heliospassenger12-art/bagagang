-- =============================================================================
-- Escale — schéma Postgres (Supabase) du futur backend
-- =============================================================================
--
-- À COLLER UNE FOIS, EN ENTIER, dans « SQL Editor » de Supabase, puis « Run »
-- (projet neuf). Il reprend, table par table, les types de
-- `src/domain/types.ts` (noms en snake_case) et réécrit en SQL les règles
-- privé / partagé de `src/domain/permissions.ts` :
--
--   canView       -> fonction can_view(...)       (qui VOIT un élément)
--   canManage     -> fonction can_manage(...)     (qui le renomme, le supprime, change son partage)
--   canContribute -> fonction can_contribute(...) (qui coche, ajoute des lignes, ajoute ses médias)
--
-- Principe de sécurité : l'app n'est jamais la seule barrière. Même si un écran
-- se trompait, la base refuserait de montrer un élément privé à quelqu'un
-- d'autre, grâce aux règles « row-level security » (RLS) ci-dessous.
--
-- Correspondances utiles :
--   `ID` (texte UUID)          -> uuid
--   `ISODateTime`              -> timestamptz
--   `ISODate`                  -> date
--   montants `amountMinor`     -> bigint (centimes, jamais de nombre à virgule)
--   `Trip.memberIds`           -> table trip_members (une ligne par participant)
--   `sharedWith: ID[]`         -> colonne shared_with uuid[] (choix expliqué plus bas)
--   objets imbriqués (parts d'une dépense, rappels, réactions) -> jsonb
--   fichiers (`file`, `thumbnailFile`…) -> chemin dans Supabase Storage
--
-- Ne pas ajouter de champ dans `src/domain/types.ts` sans le reporter ici.
-- =============================================================================

create extension if not exists pgcrypto; -- gen_random_uuid()

-- -----------------------------------------------------------------------------
-- Types énumérés (mêmes valeurs que les unions TypeScript)
-- -----------------------------------------------------------------------------

-- Privé / partagé : 'private' = le propriétaire seul (valeur par défaut),
-- 'group' = tous les participants du voyage, 'custom' = le propriétaire et les
-- participants listés dans shared_with.
create type visibility as enum ('private', 'group', 'custom');

create type trip_type as enum ('beach', 'boat', 'ski', 'trek', 'city', 'weekend', 'other');
create type cover_key as enum ('beach', 'city', 'mountain', 'party', 'nature', 'food');
create type checklist_kind as enum ('packing', 'todo');
create type checklist_category as enum
  ('clothes', 'toiletries', 'documents', 'electronics', 'health', 'gear', 'tasks', 'misc');
create type split_mode as enum ('equal', 'shares', 'amounts');
create type expense_category as enum
  ('lodging', 'transport', 'food', 'groceries', 'activities', 'shopping', 'other');
create type expense_kind as enum ('expense', 'settlement');
create type media_kind as enum ('photo', 'video');
create type message_kind as enum ('text', 'photo', 'video', 'attachment', 'system');
create type message_status as enum ('pending', 'sent', 'failed');
create type plan_event_type as enum
  ('flight', 'train', 'bus', 'car', 'boat', 'lodging', 'activity', 'other');
create type ticket_type as enum ('flight', 'train', 'bus', 'boat', 'concert', 'hotel', 'other');
create type ticket_file_kind as enum ('pdf', 'image', 'pkpass');

-- -----------------------------------------------------------------------------
-- Colonnes communes
-- -----------------------------------------------------------------------------

-- Met à jour updated_at à chaque modification. La synchronisation de l'app
-- (« le dernier qui écrit gagne », voir db.applyRemote) compare cette date.
create or replace function set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- Utilisateurs (interface `User`)
-- -----------------------------------------------------------------------------

-- Pour un vrai compte, id = auth.uid() (l'identifiant fourni par Supabase Auth).
-- Les voyageurs simulés de la version locale (is_simulated = true) n'ont pas de
-- compte : ils ne seront pas envoyés au serveur, la colonne est gardée pour
-- rester alignée sur le type TypeScript.
create table users (
  id           uuid primary key default gen_random_uuid(),
  name         text not null check (length(btrim(name)) between 1 and 60),
  color        text not null check (color ~ '^#[0-9A-Fa-f]{6}$'),
  is_simulated boolean not null default false,
  -- Numéro pour s'appeler entre voyageurs (téléphone, FaceTime, WhatsApp) : « + » puis chiffres, sans espace.
  phone        text check (phone is null or phone ~ '^\+?[0-9]{6,15}$'),
  -- Identifiant PayPal.Me (sans « paypal.me/ ») pour être remboursé ; mêmes règles de lecture que `phone`.
  paypal_me    text check (paypal_me is null or paypal_me ~ '^[A-Za-z0-9._-]{1,30}$'),
  -- Fiche personnelle (src/domain/profile.ts) : nom de famille et e-mail, mêmes règles de lecture que `phone`.
  last_name    text check (last_name is null or length(btrim(last_name)) between 1 and 40),
  -- E-mail en minuscules, pas encore vérifié (il servira à se connecter avec les comptes).
  email        text check (email is null or (length(email) <= 254 and email = lower(email) and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]{2,}$')),
  -- L'avatar dessiné par la personne (`User.avatar` dans l'app) n'a volontairement PAS de colonne : il peut dire quelque
  -- chose d'elle. Il ne voyage que chiffré, dans sa carte (`trip_cards.sealed`) et dans sa propre copie (`users.sealed`).
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create trigger users_updated_at before update on users
  for each row execute function set_updated_at();

-- -----------------------------------------------------------------------------
-- Voyages et participants (interface `Trip`)
-- -----------------------------------------------------------------------------

create table trips (
  id            uuid primary key default gen_random_uuid(),
  name          text not null check (length(btrim(name)) > 0),
  destination   text not null default '',
  start_date    date not null,
  end_date      date not null,
  type          trip_type not null default 'other',
  cover_key     cover_key not null default 'nature',
  base_currency char(3) not null default 'EUR' check (base_currency ~ '^[A-Z]{3}$'),
  timezone      text not null default 'Europe/Paris', -- fuseau IANA de la destination
  -- « Comment vous déplacez-vous ? » : 'ideas' (idées de transport sur place) ou 'own' (propre
  -- véhicule : l'app ne propose rien). Seul le créateur le change (déclencheur trips_mobility_by_creator).
  mobility      text not null default 'ideas' check (mobility in ('ideas', 'own')),
  -- « Personnes prévues » (pas encore inscrites) : [{ "id", "name" }], données par le créateur
  -- (déclencheur trips_planned_guests_by_creator) ; « C'est moi » en rejoignant retire la place (join_trip).
  planned_guests jsonb not null default '[]'::jsonb
    check (jsonb_typeof(planned_guests) = 'array' and jsonb_array_length(planned_guests) <= 100),
  created_by    uuid not null references users (id),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  check (end_date >= start_date)
);
create trigger trips_updated_at before update on trips
  for each row execute function set_updated_at();

-- `Trip.memberIds` : une ligne par participant. Une vraie table (plutôt qu'un
-- tableau dans trips) car TOUTES les règles de sécurité posent la question
-- « cette personne participe-t-elle au voyage ? » : il faut un index et une
-- clé étrangère solides.
create table trip_members (
  -- Clé neutre : le « temps réel » de Supabase annonce la clé d'une ligne à tous les abonnés ;
  -- avec (voyage, personne) comme clé, un inconnu connecté apprenait qui quittait quel voyage.
  id        uuid primary key default gen_random_uuid(),
  trip_id   uuid not null references trips (id) on delete cascade,
  user_id   uuid not null references users (id) on delete cascade,
  -- Ordre d'affichage des participants (ordre de `memberIds`).
  position  integer not null default 0,
  joined_at timestamptz not null default now(),
  constraint trip_members_trip_user_key unique (trip_id, user_id)
);
create index trip_members_user_idx on trip_members (user_id);

-- Le créateur d'un voyage en devient automatiquement le premier participant.
create or replace function add_creator_as_member() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into trip_members (trip_id, user_id, position)
  values (new.id, new.created_by, 0)
  on conflict do nothing;
  return new;
end;
$$;
create trigger trips_add_creator after insert on trips
  for each row execute function add_creator_as_member();

-- -----------------------------------------------------------------------------
-- Fonctions de permission (miroir de src/domain/permissions.ts)
-- -----------------------------------------------------------------------------
-- Elles sont « security definer » : elles lisent trip_members sans repasser par
-- les règles RLS de cette table (sinon une règle s'appellerait elle-même en boucle).

-- isTripMember(trip, userId)

-- =============================================================================
-- BagaGang — durcissement de la sécurité (19 décembre 2026)
-- =============================================================================
-- À exécuter UNE fois dans Supabase (SQL Editor) sur une base déjà installée
-- (schema.sql + mises à jour précédentes). Peut être relancé sans danger.
-- Une base NEUVE n'en a pas besoin : schema.sql contient déjà tout ceci.
--
-- Ce que ça change, en clair :
--  1. Participants : on n'entre dans un voyage QUE par une invitation (plus d'ajout direct).
--  2. Invitations : codes tirés par le serveur, valables 30 jours, annulés quand quelqu'un est
--     retiré, 10 mauvais essais par heure au plus.
--  3. Écrire dans un voyage : réservé à ses participants actuels ; une ligne ne change jamais de voyage.
--  4. Élargir un album qui contient les photos d'un autre : refusé aussi par la base.
--  5. « Dé-partager » : un élément repassé en privé disparaît des autres téléphones.
--  6. Traces de suppression : un élément privé supprimé n'est annoncé qu'à son propriétaire.
--  7. Fichiers : lus et déposés par les participants actuels seulement, jamais écrasés par un
--     autre, types et taille limités.
--  8. Droits : rien pour les visiteurs sans compte (sauf déposer un avis), fonctions internes fermées.
--  9. Plafonds : taille des lignes, réactions, avis anonymes, IA et événements (par jour, pour toute l'app).

-- -----------------------------------------------------------------------------
-- 0. Schéma « private » : fonctions internes, jamais appelables depuis l'app
-- -----------------------------------------------------------------------------
-- L'API de Supabase n'expose que le schéma `public`. Ce qui lit les tables sans passer par les
-- règles RLS (« security definer ») vit donc ici ; `public` ne garde que des fonctions qui
-- vérifient QUI appelle.
create schema if not exists private;

revoke all on schema private from public;

grant usage on schema private to authenticated, service_role;

create or replace function private.is_trip_member(p_trip_id uuid, p_user_id uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (
    select 1 from public.trip_members m
    where m.trip_id = p_trip_id and m.user_id = p_user_id
  );
$$;

-- Depuis l'app (rôles `anon` / `authenticated`), on ne peut poser la question que pour SOI :
-- impossible de tester si une autre personne participe à un voyage. Les fonctions internes
-- (qui tournent avec les droits du propriétaire de la base) gardent la question complète.
-- Elle tourne avec les droits du propriétaire (pour que `private.is_trip_member` reste fermée à
-- l'app) et reconnaît l'app au rôle de la demande (`role`, posé par l'API). Une fonction interne qui
-- pose la question pour quelqu'un d'AUTRE appelle directement `private.is_trip_member`.
create or replace function is_trip_member(p_trip_id uuid, p_user_id uuid default auth.uid())
returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select case
    when coalesce(current_setting('role', true), '') in ('anon', 'authenticated')
         and p_user_id is distinct from auth.uid() then false
    else private.is_trip_member(p_trip_id, p_user_id)
  end;
$$;

-- canView(item, userId, trip) :
--   - le propriétaire voit toujours son élément ;
--   - sinon il faut participer au voyage ET que l'élément soit partagé au
--     groupe, ou partagé « à certains » dont cette personne.
create or replace function can_view(
  p_owner_id    uuid,
  p_visibility  visibility,
  p_shared_with uuid[],
  p_trip_id     uuid,
  p_user_id     uuid default auth.uid()
) returns boolean
language sql stable security invoker set search_path = public, pg_temp as $$
  select case
    when p_user_id is null then false
    when p_owner_id = p_user_id then true
    when not is_trip_member(p_trip_id, p_user_id) then false
    when p_visibility = 'group' then true
    when p_visibility = 'custom' then p_user_id = any (p_shared_with)
    else false
  end;
$$;

-- canManage(item, userId) : seul le propriétaire renomme, supprime ou change le partage.
create or replace function can_manage(p_owner_id uuid, p_user_id uuid default auth.uid())
returns boolean
language sql stable as $$
  select p_user_id is not null and p_owner_id = p_user_id;
$$;

-- canContribute(item, userId, trip) : voir = pouvoir contribuer.
create or replace function can_contribute(
  p_owner_id    uuid,
  p_visibility  visibility,
  p_shared_with uuid[],
  p_trip_id     uuid,
  p_user_id     uuid default auth.uid()
) returns boolean
language sql stable security invoker set search_path = public, pg_temp as $$
  select can_view(p_owner_id, p_visibility, p_shared_with, p_trip_id, p_user_id);
$$;

-- -----------------------------------------------------------------------------
-- Pourquoi shared_with est une colonne uuid[] et non une table item_shares
-- -----------------------------------------------------------------------------
-- 1. C'est l'image exacte du type TypeScript (`sharedWith: ID[]`) : une ligne
--    de l'app = une ligne de la base, sans jointure à reconstruire à la synchro.
-- 2. Le réglage de partage change en UNE écriture (visibility + shared_with
--    ensemble) : le temps réel envoie un seul événement, et l'on ne peut pas
--    se retrouver avec un élément « custom » dont la liste n'est pas encore arrivée.
-- 3. La règle RLS reste une simple comparaison (`auth.uid() = any(shared_with)`),
--    sans sous-requête par ligne. Les listes sont courtes (les participants d'un voyage).
-- Contrepartie : pas de clé étrangère sur chaque identifiant du tableau. Ce
-- n'est pas un risque, car can_view exige de toute façon d'être participant du
-- voyage ; et le déclencheur `tidy_shares_after_member_removal` (plus bas)
-- retire des tableaux une personne qui quitte le voyage, comme le fait
-- `normalizeShare` dans l'app.

-- Cohérence des réglages de partage (même règle que normalizeShare) :
--   - shared_with ne sert que pour 'custom', et ne contient jamais le propriétaire ;
--   - un partage 'custom' sans personne n'existe pas (il redevient 'private').
create or replace function share_is_normalized(p_owner_id uuid, p_visibility visibility, p_shared_with uuid[])
returns boolean
language sql immutable as $$
  select case
    when p_visibility = 'custom'
      then cardinality(p_shared_with) > 0 and not (p_owner_id = any (p_shared_with))
    else cardinality(p_shared_with) = 0
  end;
$$;

-- -----------------------------------------------------------------------------
-- Listes (interfaces `Checklist` et `ChecklistItem`)
-- -----------------------------------------------------------------------------

create table checklists (
  id           uuid primary key default gen_random_uuid(),
  trip_id      uuid not null references trips (id) on delete cascade,
  title        text not null check (length(btrim(title)) > 0),
  kind         checklist_kind not null,
  template_key text,
  owner_id     uuid not null references users (id),
  visibility   visibility not null default 'private',
  shared_with  uuid[] not null default '{}',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  check (share_is_normalized(owner_id, visibility, shared_with))
);
create index checklists_trip_idx on checklists (trip_id);
create trigger checklists_updated_at before update on checklists
  for each row execute function set_updated_at();

-- Une ligne de liste n'a pas de visibilité propre : elle suit celle de sa liste.
create table checklist_items (
  id           uuid primary key default gen_random_uuid(),
  checklist_id uuid not null references checklists (id) on delete cascade,
  trip_id      uuid not null references trips (id) on delete cascade,
  label        text not null check (length(btrim(label)) > 0),
  category     checklist_category not null default 'misc',
  quantity     integer not null default 1 check (quantity >= 1),
  done         boolean not null default false,
  done_by      uuid references users (id), -- qui a coché (affiché sur les listes partagées)
  done_at      timestamptz,
  added_by     uuid not null references users (id),
  sort_index   integer not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  check ((done and done_by is not null and done_at is not null) or (not done and done_by is null and done_at is null))
);
create index checklist_items_checklist_idx on checklist_items (checklist_id, sort_index);
create trigger checklist_items_updated_at before update on checklist_items
  for each row execute function set_updated_at();

-- -----------------------------------------------------------------------------
-- Dépenses (interface `Expense`, parts `ExpenseShare[]` en jsonb)
-- -----------------------------------------------------------------------------

-- Vérifie le tableau des parts : [{ "userId": uuid, "amountMinor": entier positif ou nul, "weight": nombre }, …]
-- et surtout que la somme des parts est EXACTEMENT égale au montant.
create or replace function expense_shares_valid(p_amount_minor bigint, p_shares jsonb)
returns boolean
language sql immutable set search_path = public, pg_temp as $$
  select jsonb_typeof(p_shares) = 'array'
    and jsonb_array_length(p_shares) > 0
    and not exists (
      select 1 from jsonb_array_elements(p_shares) s
      where not (s ? 'userId' and s ? 'amountMinor' and s ? 'weight')
         or jsonb_typeof(s -> 'amountMinor') <> 'number'
         or (s ->> 'amountMinor')::numeric <> trunc((s ->> 'amountMinor')::numeric)
         or (s ->> 'amountMinor')::numeric < 0
    )
    and (select coalesce(sum((s ->> 'amountMinor')::bigint), 0) from jsonb_array_elements(p_shares) s) = p_amount_minor;
$$;

-- Une dépense commune a visibility = 'group' (partagée d'office) ; une dépense
-- perso a visibility = 'private'. Un remboursement ('settlement') est toujours 'group'.
create table expenses (
  id           uuid primary key default gen_random_uuid(),
  trip_id      uuid not null references trips (id) on delete cascade,
  kind         expense_kind not null default 'expense',
  title        text not null check (length(btrim(title)) > 0),
  amount_minor bigint not null check (amount_minor > 0), -- centimes de `currency`
  currency     char(3) not null check (currency ~ '^[A-Z]{3}$'),
  rate_to_base numeric(18, 8) not null default 1 check (rate_to_base > 0), -- taux figé à la création
  paid_by      uuid not null references users (id),
  split_mode   split_mode not null default 'equal',
  shares       jsonb not null,
  category     expense_category not null default 'other',
  date         date not null,
  note         text not null default '',
  owner_id     uuid not null references users (id),
  visibility   visibility not null default 'group',
  shared_with  uuid[] not null default '{}',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  check (expense_shares_valid(amount_minor, shares)),
  check (share_is_normalized(owner_id, visibility, shared_with)),
  check (visibility in ('group', 'private')),
  check (kind <> 'settlement' or visibility = 'group')
);
create index expenses_trip_idx on expenses (trip_id, date);
create trigger expenses_updated_at before update on expenses
  for each row execute function set_updated_at();

-- -----------------------------------------------------------------------------
-- Albums et médias (interfaces `Album` et `MediaItem`)
-- -----------------------------------------------------------------------------

create table albums (
  id             uuid primary key default gen_random_uuid(),
  trip_id        uuid not null references trips (id) on delete cascade,
  name           text not null check (length(btrim(name)) > 0),
  description    text not null default '',
  cover_media_id uuid, -- clé étrangère ajoutée après la création de la table media
  cover_key      cover_key not null default 'nature',
  owner_id       uuid not null references users (id),
  visibility     visibility not null default 'private',
  shared_with    uuid[] not null default '{}',
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  check (share_is_normalized(owner_id, visibility, shared_with))
);
create index albums_trip_idx on albums (trip_id);
create trigger albums_updated_at before update on albums
  for each row execute function set_updated_at();

-- Un média n'a PAS de visibilité propre : il hérite de celle de son album
-- (`canViewMedia`). Les fichiers vivent dans Supabase Storage ; `file` et
-- `thumbnail_file` sont leurs chemins dans le « bucket ».
create table media (
  id             uuid primary key default gen_random_uuid(),
  trip_id        uuid not null references trips (id) on delete cascade,
  album_id       uuid not null references albums (id) on delete cascade,
  kind           media_kind not null,
  file           text not null,
  thumbnail_file text,
  width          integer not null check (width >= 0),
  height         integer not null check (height >= 0),
  duration_ms    integer check (duration_ms is null or duration_ms >= 0),
  size_bytes     bigint check (size_bytes is null or size_bytes >= 0),
  author_id      uuid not null references users (id),
  taken_at       timestamptz not null,
  favorite_by    uuid[] not null default '{}', -- utilisateurs qui ont mis ce média en favori
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index media_album_idx on media (album_id, taken_at);
create trigger media_updated_at before update on media
  for each row execute function set_updated_at();

alter table albums
  add constraint albums_cover_media_fk
  foreign key (cover_media_id) references media (id) on delete set null;

-- -----------------------------------------------------------------------------
-- Chat de groupe (interface `ChatMessage`) — partagé d'office avec tous les participants
-- -----------------------------------------------------------------------------

create table messages (
  id                   uuid primary key default gen_random_uuid(),
  trip_id              uuid not null references trips (id) on delete cascade,
  sender_id            uuid not null references users (id),
  kind                 message_kind not null default 'text',
  text                 text not null default '',
  media_file           text,
  media_thumbnail_file text,
  media_width          integer,
  media_height         integer,
  duration_ms          integer,
  reply_to_id          uuid references messages (id) on delete set null,
  reactions            jsonb not null default '{}', -- { "👍": [uuid, …], … }
  read_by              uuid[] not null default '{}',
  status               message_status not null default 'sent',
  attachment           jsonb, -- { "type": "expense" | "ticket" | "checklist" | "album" | "planEvent", "refId": uuid }
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);
create index messages_trip_idx on messages (trip_id, created_at);
create trigger messages_updated_at before update on messages
  for each row execute function set_updated_at();

-- -----------------------------------------------------------------------------
-- Sous-groupes d'un voyage (interface `Subgroup`) : « Les garçons », « Équipe marché »…
-- Visibles SEULEMENT de leur créateur et de leurs membres (`canSeeSubgroup` dans l'app) ;
-- seul le créateur les modifie ou les supprime. Un événement qui vise un sous-groupe garde une
-- copie de ses membres dans plan_events.attendee_ids (tenue à jour par `sync_subgroup_attendees`) :
-- qui voit l'événement sans voir le sous-groupe sait quand même qui y va, sans en lire le nom.
-- -----------------------------------------------------------------------------

create table subgroups (
  id          uuid primary key default gen_random_uuid(),
  trip_id     uuid not null references trips (id) on delete cascade,
  name        text not null check (length(btrim(name)) between 1 and 40),
  member_ids  uuid[] not null check (cardinality(member_ids) > 0),
  color       text not null check (color in ('coral', 'violet', 'green', 'amber', 'blue')),
  created_by  uuid not null references users (id),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index subgroups_trip_idx on subgroups (trip_id);
-- Pas d'unicité du nom sur tout le voyage : le refus trahirait l'existence d'un sous-groupe qu'on
-- ne voit pas. L'app refuse seulement un doublon parmi les sous-groupes que l'on voit.
create trigger subgroups_updated_at before update on subgroups
  for each row execute function set_updated_at();

-- -----------------------------------------------------------------------------
-- Planning (interface `PlanEvent`, rappels `Reminder[]` en jsonb)
-- -----------------------------------------------------------------------------

create table plan_events (
  id             uuid primary key default gen_random_uuid(),
  trip_id        uuid not null references trips (id) on delete cascade,
  type           plan_event_type not null default 'other',
  title          text not null check (length(btrim(title)) > 0),
  starts_at      timestamptz not null,
  start_timezone text not null, -- fuseau IANA dans lequel l'heure de début est affichée
  ends_at        timestamptz,
  end_timezone   text,
  location       text not null default '',
  end_location   text not null default '',
  reference      text not null default '', -- n° de vol, de train ou de réservation
  notes          text not null default '',
  ticket_id      uuid, -- clé étrangère ajoutée après la création de la table tickets
  reminders      jsonb not null default '[]', -- [{ "id": uuid, "offsetMinutes": entier, "label": texte }, …]
  -- Points GPS de l'itinéraire (degrés décimaux). latitude/longitude : le lieu, ou le DÉPART d'un transport ;
  -- end_latitude/end_longitude : l'arrivée d'un transport. Vides tant que l'étape n'est pas placée sur la carte.
  latitude       double precision check (latitude between -90 and 90),
  longitude      double precision check (longitude between -180 and 180),
  end_latitude   double precision check (end_latitude between -90 and 90),
  end_longitude  double precision check (end_longitude between -180 and 180),
  -- « Qui y va ? » (distinct de la visibilité). NULL = tous ceux qui voient l'événement (anciens événements) ;
  -- 'all' = tout le groupe ; 'subgroup' = les membres de attendee_subgroup_id (copie dans attendee_ids, pour qui ne voit pas le sous-groupe) ; 'people' = attendee_ids.
  -- Une personne qui ne voit pas l'événement n'y « va » jamais : l'app élargit le partage ou refuse.
  attendee_mode        text check (attendee_mode in ('all', 'subgroup', 'people')),
  attendee_subgroup_id uuid references subgroups (id) on delete set null,
  attendee_ids         uuid[] not null default '{}',
  owner_id       uuid not null references users (id),
  visibility     visibility not null default 'private',
  shared_with    uuid[] not null default '{}',
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  check (ends_at is null or ends_at >= starts_at),
  check ((latitude is null) = (longitude is null)),
  check ((end_latitude is null) = (end_longitude is null)),
  check (jsonb_typeof(reminders) = 'array'),
  check (share_is_normalized(owner_id, visibility, shared_with))
);
create index plan_events_trip_idx on plan_events (trip_id, starts_at);
create trigger plan_events_updated_at before update on plan_events
  for each row execute function set_updated_at();

-- -----------------------------------------------------------------------------
-- Billets (interface `Ticket`)
-- -----------------------------------------------------------------------------

create table tickets (
  id             uuid primary key default gen_random_uuid(),
  trip_id        uuid not null references trips (id) on delete cascade,
  type           ticket_type not null default 'other',
  title          text not null check (length(btrim(title)) > 0),
  file           text, -- chemin dans Supabase Storage (PDF, image, .pkpass)
  file_kind      ticket_file_kind,
  file_name      text not null default '',
  barcode        jsonb, -- { "format": "qr" | "aztec" | "pdf417" | …, "value": texte }
  starts_at      timestamptz,
  timezone       text,
  location       text not null default '',
  reference      text not null default '',
  seat           text not null default '',
  passenger_name text not null default '',
  notes          text not null default '',
  plan_event_id  uuid references plan_events (id) on delete set null,
  owner_id       uuid not null references users (id),
  visibility     visibility not null default 'private',
  shared_with    uuid[] not null default '{}',
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  check ((file is null) = (file_kind is null)),
  check (share_is_normalized(owner_id, visibility, shared_with))
);
create index tickets_trip_idx on tickets (trip_id);
create trigger tickets_updated_at before update on tickets
  for each row execute function set_updated_at();

alter table plan_events
  add constraint plan_events_ticket_fk
  foreign key (ticket_id) references tickets (id) on delete set null;

-- -----------------------------------------------------------------------------
-- Cartes postales (interface `Postcard`)
-- -----------------------------------------------------------------------------
-- `design` décrit toute la carte (recto, verso, photos, textes, autocollants) : voir
-- `PostcardDesign` dans src/domain/postcards.ts. Les photos de la carte sont des COPIES
-- rangées dans le dossier `postcards` : la carte reste entière même si l'album change.
-- `sends` garde la trace des envois SANS numéro de téléphone :
-- [{ "id": uuid, "recipientName": texte, "channel": "message" | "share" | "print" | "photos", "sentAt": date }, …]
create table postcards (
  id          uuid primary key default gen_random_uuid(),
  trip_id     uuid not null references trips (id) on delete cascade,
  title       text not null check (length(btrim(title)) > 0),
  design      jsonb not null,
  front_file  text, -- image finale du recto (Supabase Storage), vide tant que la carte n'est pas finalisée
  back_file   text, -- image finale du verso
  sends       jsonb not null default '[]',
  owner_id    uuid not null references users (id),
  visibility  visibility not null default 'private',
  shared_with uuid[] not null default '{}',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  check (jsonb_typeof(design) = 'object'),
  check (jsonb_typeof(sends) = 'array'),
  check (share_is_normalized(owner_id, visibility, shared_with))
);
create index postcards_trip_idx on postcards (trip_id, created_at);
create trigger postcards_updated_at before update on postcards
  for each row execute function set_updated_at();

-- -----------------------------------------------------------------------------
-- Mini-montages vidéo (interface `Montage`)
-- -----------------------------------------------------------------------------
-- La sélection est préparée dans l'app, le montage se fait dans CapCut, puis la vidéo
-- terminée est rapportée dans l'app (`result_file`).
create type montage_status as enum ('draft', 'exported', 'done');
create type montage_format as enum ('9:16', '1:1', '16:9');

create table montages (
  id                    uuid primary key default gen_random_uuid(),
  trip_id               uuid not null references trips (id) on delete cascade,
  title                 text not null check (length(btrim(title)) > 0),
  media_ids             uuid[] not null default '{}', -- médias choisis, dans l'ordre du montage
  format                montage_format not null default '9:16',
  intro                 text not null default '',
  status                montage_status not null default 'draft',
  exported_at           timestamptz,
  export_album_name     text, -- album créé dans l'app Photos au dernier envoi (null : aucun album dédié)
  result_file           text, -- vidéo terminée (Supabase Storage)
  result_thumbnail_file text,
  result_duration_ms    integer check (result_duration_ms is null or result_duration_ms >= 0),
  -- Réglages du montage joué dans Escale (interface `MontageEdit` : style, musique, transitions,
  -- effets, textes, réglages par média). Toujours relu avec `normalizeMontageEdit`.
  -- Les réglages PAR MÉDIA (légende, transition, durée) n'y sont JAMAIS : ils sont dans
  -- `montage_clips`, lisibles seulement par qui voit AUSSI le média (une légende peut le décrire).
  edit                  jsonb not null default '{}'::jsonb
                        check (jsonb_typeof(edit) = 'object' and not (edit ? 'clips')),
  owner_id              uuid not null references users (id),
  visibility            visibility not null default 'private',
  shared_with           uuid[] not null default '{}',
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  check (share_is_normalized(owner_id, visibility, shared_with))
);
create index montages_trip_idx on montages (trip_id, created_at);
create trigger montages_updated_at before update on montages
  for each row execute function set_updated_at();

-- Réglages d'un média dans un montage (interface `MontageClipEdit`, rangés dans
-- `Montage.edit.clips` sur le téléphone). Séparés du montage : une légende est lue seulement
-- par qui voit le montage ET le média. Remplacés en bloc par l'auteur à chaque envoi du montage.
create table montage_clips (
  montage_id  uuid not null references montages (id) on delete cascade,
  media_id    uuid not null references media (id) on delete cascade,
  trip_id     uuid not null references trips (id) on delete cascade,
  owner_id    uuid not null references users (id),
  transition  text,
  caption     text not null default '' check (length(caption) <= 200),
  duration_ms integer check (duration_ms is null or duration_ms between 0 and 600000),
  primary key (montage_id, media_id)
);
create index montage_clips_media_idx on montage_clips (media_id);

-- -----------------------------------------------------------------------------
-- Centres d'intérêt et envies (interface `TripInterests`, écran « Découvrir »)
-- -----------------------------------------------------------------------------
-- Une ligne par participant et par voyage (owner_id = la personne). Privée par défaut :
-- le groupe ne la voit, et l'accord du groupe ne la compte, que si elle est partagée.
create table trip_interests (
  id          uuid primary key default gen_random_uuid(),
  trip_id     uuid not null references trips (id) on delete cascade,
  -- Thèmes (`InterestTheme` : museums, monuments, localFood…), sans doublon.
  themes      text[] not null default '{}',
  -- Envies (`WishPlace[]` : place_id, name, latitude, longitude, added_at, must = incontournable).
  wishes      jsonb not null default '[]'::jsonb check (jsonb_typeof(wishes) = 'array'),
  -- « Pourquoi pas » (`WishPlace[]`) : pas des envies, la personne suivrait le groupe. 60 au plus.
  maybes      jsonb not null default '[]'::jsonb
              check (jsonb_typeof(maybes) = 'array' and jsonb_array_length(maybes) <= 60),
  -- Envies écrites en vrac (`WishIdea[]` : key, title, outdoor, added_at), 40 au plus.
  ideas       jsonb not null default '[]'::jsonb
              check (jsonb_typeof(ideas) = 'array' and jsonb_array_length(ideas) <= 40),
  -- Budget de la personne pour le séjour sur place (`TripBudget` : min_minor, max_minor en centimes de
  -- la devise du voyage, chacun facultatif). Même partage que les goûts : privé tant qu'elle ne le partage pas.
  budget      jsonb check (budget is null or jsonb_typeof(budget) = 'object'),
  owner_id    uuid not null references users (id),
  visibility  visibility not null default 'private',
  shared_with uuid[] not null default '{}',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (trip_id, owner_id),
  check (share_is_normalized(owner_id, visibility, shared_with))
);
create trigger trip_interests_updated_at before update on trip_interests
  for each row execute function set_updated_at();

-- -----------------------------------------------------------------------------
-- Fiche personnelle PRIVÉE (interface `UserProfile`)
-- -----------------------------------------------------------------------------
-- Une ligne par personne, lue et écrite par elle SEULE : devise habituelle et goûts par
-- défaut (repris dans chaque voyage tant qu'elle ne les y change pas).
create table profiles (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null unique references users (id) on delete cascade,
  home_currency text check (home_currency is null or home_currency ~ '^[A-Z]{3}$'),
  themes        text[] not null default '{}',
  -- « Aller à l'aéroport » : point de départ habituel et voiture (consommation, prix du litre).
  home_label    text check (home_label is null or length(home_label) <= 120),
  home_latitude  double precision check (home_latitude between -90 and 90),
  home_longitude double precision check (home_longitude between -180 and 180),
  car_consumption_l100 numeric(4, 1) check (car_consumption_l100 is null or car_consumption_l100 between 1 and 40),
  fuel_price_minor integer check (fuel_price_minor is null or fuel_price_minor between 1 and 10000),
  -- « Je connais le trajet » : la carte « Aller à l'aéroport » n'est plus proposée.
  airport_access_off boolean not null default false,
  check ((home_latitude is null) = (home_longitude is null)),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create trigger profiles_updated_at before update on profiles
  for each row execute function set_updated_at();

-- -----------------------------------------------------------------------------
-- Départ d'un participant : héritage et nettoyage des partages
-- -----------------------------------------------------------------------------
-- Même comportement que `tidySharesAfterRemoval` dans src/services/trips.ts :
-- 1. ses éléments PARTAGÉS (listes, albums, événements, billets) passent à une
--    personne qui les voyait déjà, le créateur du voyage de préférence ; sinon
--    plus personne ne pourrait les modifier ni les supprimer. Ses éléments privés
--    restent à lui (invisibles), il les retrouve s'il revient. Cartes postales,
--    montages et dépenses gardent leur auteur (œuvre personnelle ; une dépense
--    commune reste modifiable par tout le groupe).
-- 2. il est retiré des listes shared_with du voyage ; un élément partagé avec
--    lui seul redevient privé.
create or replace function tidy_shares_after_member_removal() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  t text;
  creator uuid;
begin
  select created_by into creator from trips where id = old.trip_id;
  -- Voyage en cours de suppression : tout part avec lui, rien à transmettre.
  if creator is null then
    return old;
  end if;

  foreach t in array array['checklists', 'albums', 'plan_events', 'tickets'] loop
    -- Héritier : le créateur du voyage s'il voyait l'élément, sinon le premier
    -- participant restant qui le voyait (ordre des participants pour « groupe »,
    -- ordre de la liste pour « certains »). Le partage est ensuite normalisé
    -- (l'héritier sort de shared_with ; liste vide → privé).
    execute format(
      'with heirs as (
         select x.id,
                coalesce(
                  case when $3 in (select m.user_id from trip_members m where m.trip_id = $2)
                        and (x.visibility = ''group'' or $3 = any (x.shared_with)) then $3 end,
                  case when x.visibility = ''group'' then
                    (select m.user_id from trip_members m where m.trip_id = $2
                      order by m.position, m.joined_at limit 1)
                  else
                    (select s.uid from unnest(x.shared_with) with ordinality as s(uid, n)
                      join trip_members m on m.trip_id = $2 and m.user_id = s.uid
                      order by s.n limit 1)
                  end) as heir
           from %1$I x
          where x.trip_id = $2 and x.owner_id = $1 and x.visibility <> ''private''
       )
       update %1$I x
          set owner_id    = h.heir,
              shared_with = case when x.visibility = ''custom''
                                 then array_remove(array_remove(x.shared_with, h.heir), $1) else x.shared_with end,
              visibility  = case when x.visibility = ''custom''
                                  and cardinality(array_remove(array_remove(x.shared_with, h.heir), $1)) = 0
                                 then ''private''::visibility else x.visibility end
         from heirs h
        where x.id = h.id and h.heir is not null', t)
      using old.user_id, old.trip_id, creator;
  end loop;

  foreach t in array array['checklists', 'albums', 'plan_events', 'tickets', 'postcards', 'montages', 'trip_interests'] loop
    execute format(
      'update %I
          set shared_with = array_remove(shared_with, $1),
              visibility  = case when cardinality(array_remove(shared_with, $1)) = 0
                                 then ''private''::visibility else visibility end
        where trip_id = $2 and visibility = ''custom'' and $1 = any (shared_with)', t)
      using old.user_id, old.trip_id;
  end loop;
  return old;
end;
$$;
create trigger trip_members_tidy_shares after delete on trip_members
  for each row execute function tidy_shares_after_member_removal();

-- Sous-groupes de la personne qui quitte le voyage (même règle que `handOverSubgroupsAfterRemoval`
-- dans l'app) : ils passent au créateur du voyage s'il en est membre, sinon au premier membre
-- restant ; sans membre restant, ils sont supprimés (le déclencheur `release_subgroup_events`
-- passe alors leurs événements à « ces personnes »).
create or replace function hand_over_subgroups_after_member_removal() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  g record;
  remaining uuid[];
  heir uuid;
begin
  for g in select * from subgroups where trip_id = old.trip_id and created_by = old.user_id loop
    select coalesce(array_agg(u order by ord), '{}') into remaining
      from unnest(g.member_ids) with ordinality as x(u, ord)
      where private.is_trip_member(old.trip_id, u);
    select case when t.created_by = any (remaining) then t.created_by else remaining[1] end
      into heir from trips t where t.id = old.trip_id;
    if heir is not null then
      update subgroups set created_by = heir where id = g.id;
    else
      delete from subgroups where id = g.id;
    end if;
  end loop;
  return old;
end;
$$;
create trigger trip_members_hand_over_subgroups after delete on trip_members
  for each row execute function hand_over_subgroups_after_member_removal();

-- Le créateur d'un voyage ne peut pas en être retiré (sauf quand le voyage
-- entier est supprimé : la ligne du voyage n'existe alors déjà plus).
create or replace function protect_trip_creator() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from trips t where t.id = old.trip_id and t.created_by = old.user_id) then
    raise exception 'Le créateur du voyage ne peut pas être retiré.';
  end if;
  return old;
end;
$$;
create trigger trip_members_protect_creator before delete on trip_members
  for each row execute function protect_trip_creator();

-- =============================================================================
-- Row-level security
-- =============================================================================
-- Sans règle, une table protégée par RLS ne laisse RIEN passer : chaque action
-- autorisée est donc écrite explicitement ci-dessous. `auth.uid()` est
-- l'identifiant de la personne connectée.

alter table users           enable row level security;
alter table trips           enable row level security;
alter table trip_members    enable row level security;
alter table checklists      enable row level security;
alter table checklist_items enable row level security;
alter table expenses        enable row level security;
alter table albums          enable row level security;
alter table media           enable row level security;
alter table messages        enable row level security;
alter table plan_events     enable row level security;
alter table subgroups       enable row level security;
alter table tickets         enable row level security;
alter table postcards       enable row level security;
alter table montages        enable row level security;
alter table montage_clips   enable row level security;
alter table trip_interests  enable row level security;
alter table profiles        enable row level security;

-- --- Utilisateurs --------------------------------------------------------------
-- On voit son propre profil et celui des personnes avec qui l'on partage un voyage.

create or replace function private.shares_a_trip_with(p_other uuid, p_user_id uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (
    select 1
    from public.trip_members mine
    join public.trip_members theirs on theirs.trip_id = mine.trip_id
    where mine.user_id = p_user_id and theirs.user_id = p_other
  );
$$;

create or replace function shares_a_trip_with(p_other uuid, p_user_id uuid default auth.uid())
returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select case
    when coalesce(current_setting('role', true), '') in ('anon', 'authenticated')
         and p_user_id is distinct from auth.uid() then false
    else private.shares_a_trip_with(p_other, p_user_id)
  end;
$$;

create policy users_select on users for select
  using (id = auth.uid() or shares_a_trip_with(id));
create policy users_insert on users for insert
  with check (id = auth.uid());
create policy users_update on users for update
  using (id = auth.uid()) with check (id = auth.uid());

-- --- Voyages -------------------------------------------------------------------
-- Voir et modifier : tous les participants. Créer : pour soi. Supprimer : le créateur.
create policy trips_select on trips for select
  using (created_by = auth.uid() or is_trip_member(id));
create policy trips_insert on trips for insert
  with check (created_by = auth.uid());
create policy trips_update on trips for update
  using (is_trip_member(id)) with check (is_trip_member(id));
create policy trips_delete on trips for delete
  using (created_by = auth.uid());

-- Un voyage ne change jamais de créateur. L'exception ne s'ouvre que DANS une fonction de la base
-- (`current_user` n'est alors plus le rôle de l'app) : ce déclencheur, comme celui des personnes
-- prévues, doit rester SANS « security definer ». (Avant : un réglage de session, que tout rôle peut écrire.)
create or replace function keep_trip_creator() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  -- Seule exception : `delete_my_account` passe le voyage au participant suivant.
  if new.created_by <> old.created_by and current_user in ('anon', 'authenticated') then
    raise exception 'Le créateur d''un voyage ne peut pas être modifié.';
  end if;
  return new;
end;
$$;
create trigger trips_keep_creator before update on trips
  for each row execute function keep_trip_creator();

-- « Comment vous déplacez-vous ? » : seul le créateur du voyage change ce réglage
-- (même règle que `setTripMobility`, src/services/transport.ts).
create or replace function trip_mobility_by_creator() returns trigger
language plpgsql as $$
begin
  if new.mobility is distinct from old.mobility and old.created_by <> auth.uid() then
    raise exception 'Seul le créateur du voyage choisit comment le groupe se déplace.';
  end if;
  return new;
end;
$$;
create trigger trips_mobility_by_creator before update on trips
  for each row execute function trip_mobility_by_creator();

-- Personnes prévues : seul le créateur les change (`setPlannedGuests`). La copie d'un autre participant
-- est ignorée sans erreur (son téléphone peut renvoyer une liste ancienne avec un autre changement).
-- Exception : `join_trip` retire la place de celui qui dit « C'est moi ».
create or replace function trip_planned_guests_by_creator() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  if new.planned_guests is distinct from old.planned_guests
     and old.created_by is distinct from auth.uid()
     and current_user in ('anon', 'authenticated') then
    new.planned_guests := old.planned_guests;
  end if;
  return new;
end;
$$;
create trigger trips_planned_guests_by_creator before update on trips
  for each row execute function trip_planned_guests_by_creator();

-- Devise du voyage : figée dès qu'une dépense existe (même règle que `tripHasExpenses` dans l'app :
-- les dépenses que la personne VOIT ; la dépense perso d'un autre ne bloque pas et ne se devine pas).
-- L'ancienne devise est gardée SANS erreur : un téléphone en retard peut renvoyer une vieille copie
-- du voyage avec un autre changement, qui doit passer. Reste SANS « security definer » : c'est ce qui
-- fait lire les dépenses avec les droits de la personne.
create or replace function keep_trip_currency() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  if new.base_currency is distinct from old.base_currency
     and current_user in ('anon', 'authenticated')
     and exists (select 1 from expenses e where e.trip_id = old.id) then
    -- Voyage chiffré : la devise est aussi scellée dans le contenu. La remettre ici sans pouvoir la remettre
    -- dedans rendrait le voyage illisible pour tous : on refuse tout le changement.
    if new.sealed is not null then
      raise exception 'currency-locked' using errcode = '42501';
    end if;
    new.base_currency := old.base_currency;
  end if;
  return new;
end;
$$;
create trigger trips_keep_currency before update on trips
  for each row execute function keep_trip_currency();

-- --- Participants ----------------------------------------------------------------
-- Les participants voient la liste et ajoutent quelqu'un. Retirer quelqu'un : le créateur du voyage
-- seulement ; chacun peut partir de lui-même (le créateur reste protégé par protect_trip_creator).
-- Sans cette règle, un participant pourrait en retirer un autre pour récupérer ses éléments partagés.
create policy trip_members_select on trip_members for select
  using (is_trip_member(trip_id));
-- Avant : tout participant pouvait ajouter n'importe quel identifiant de personne à son voyage
-- (et donc revoir son téléphone, son e-mail…), ou déplacer la ligne d'un autre par « update ».
-- Maintenant : le créateur est ajouté par le déclencheur `add_creator_as_member`, tous les autres
-- par `join_trip` (code d'invitation). Aucune modification directe.
create policy trip_members_insert on trip_members for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (select 1 from trips t where t.id = trip_members.trip_id and t.created_by = auth.uid())
  );
create policy trip_members_delete on trip_members for delete
  using (
    user_id = auth.uid()
    or exists (select 1 from trips where trips.id = trip_members.trip_id and trips.created_by = auth.uid())
  );

-- --- Listes ----------------------------------------------------------------------
-- Voir : can_view. Créer : pour soi, dans un voyage auquel on participe.
-- Renommer, changer le partage, supprimer : can_manage (le propriétaire).
create policy checklists_select on checklists for select
  using (can_view(owner_id, visibility, shared_with, trip_id));
create policy checklists_insert on checklists for insert
  with check (owner_id = auth.uid() and is_trip_member(trip_id));
create policy checklists_update on checklists for update
  using (can_manage(owner_id)) with check (can_manage(owner_id));
create policy checklists_delete on checklists for delete
  using (can_manage(owner_id));

-- Lignes d'une liste : toute personne qui VOIT la liste peut cocher, ajouter,
-- modifier ou retirer une ligne (can_contribute).
create policy checklist_items_select on checklist_items for select
  using (exists (
    select 1 from checklists c
    where c.id = checklist_items.checklist_id
      and can_view(c.owner_id, c.visibility, c.shared_with, c.trip_id)
  ));
create policy checklist_items_insert on checklist_items for insert
  with check (
    added_by = auth.uid()
    and exists (
      select 1 from checklists c
      where c.id = checklist_items.checklist_id
        and c.trip_id = checklist_items.trip_id
        and can_contribute(c.owner_id, c.visibility, c.shared_with, c.trip_id)
    )
  );
create policy checklist_items_update on checklist_items for update
  using (exists (
    select 1 from checklists c
    where c.id = checklist_items.checklist_id
      and can_contribute(c.owner_id, c.visibility, c.shared_with, c.trip_id)
  ))
  with check (exists (
    select 1 from checklists c
    where c.id = checklist_items.checklist_id
      and c.trip_id = checklist_items.trip_id
      and can_contribute(c.owner_id, c.visibility, c.shared_with, c.trip_id)
  ));
create policy checklist_items_delete on checklist_items for delete
  using (exists (
    select 1 from checklists c
    where c.id = checklist_items.checklist_id
      and can_contribute(c.owner_id, c.visibility, c.shared_with, c.trip_id)
  ));

-- --- Dépenses --------------------------------------------------------------------
-- Réservées aux participants du voyage. Une dépense commune ('group') est vue,
-- modifiée et supprimée par tous les participants ; une dépense perso
-- ('private') par son auteur seulement (même règle que src/services/expenses.ts).
create policy expenses_select on expenses for select
  using (can_view(owner_id, visibility, shared_with, trip_id));
create policy expenses_insert on expenses for insert
  with check (owner_id = auth.uid() and is_trip_member(trip_id));
create policy expenses_update on expenses for update
  using (is_trip_member(trip_id) and (visibility = 'group' or can_manage(owner_id)))
  with check (is_trip_member(trip_id) and (visibility = 'group' or can_manage(owner_id)));
create policy expenses_delete on expenses for delete
  using (is_trip_member(trip_id) and (visibility = 'group' or can_manage(owner_id)));

-- Passer une dépense de commune à perso (ou l'inverse) change qui la voit :
-- réservé à son auteur. L'auteur d'une dépense ne change jamais.
create or replace function protect_expense_privacy() returns trigger
language plpgsql as $$
begin
  if new.owner_id <> old.owner_id then
    raise exception 'L''auteur d''une dépense ne peut pas être modifié.';
  end if;
  if new.visibility <> old.visibility and old.owner_id <> auth.uid() then
    raise exception 'Seul l''auteur peut rendre une dépense commune ou personnelle.';
  end if;
  return new;
end;
$$;
create trigger expenses_protect_privacy before update on expenses
  for each row execute function protect_expense_privacy();

-- --- Albums ----------------------------------------------------------------------
create policy albums_select on albums for select
  using (can_view(owner_id, visibility, shared_with, trip_id));
create policy albums_insert on albums for insert
  with check (owner_id = auth.uid() and is_trip_member(trip_id));
create policy albums_update on albums for update
  using (can_manage(owner_id)) with check (can_manage(owner_id));
create policy albums_delete on albums for delete
  using (can_manage(owner_id));

-- --- Médias : la visibilité est celle de l'album -----------------------------------
-- Voir : si l'on voit l'album (canViewMedia).
-- Ajouter : ses propres médias, dans un album que l'on voit (can_contribute).
-- Modifier / retirer : l'auteur du média ou le propriétaire de l'album (canManageMedia).
create policy media_select on media for select
  using (exists (
    select 1 from albums a
    where a.id = media.album_id
      and can_view(a.owner_id, a.visibility, a.shared_with, a.trip_id)
  ));
create policy media_insert on media for insert
  with check (
    author_id = auth.uid()
    and exists (
      select 1 from albums a
      where a.id = media.album_id
        and a.trip_id = media.trip_id
        and can_contribute(a.owner_id, a.visibility, a.shared_with, a.trip_id)
    )
  );
create policy media_update on media for update
  using (
    author_id = auth.uid()
    or exists (select 1 from albums a where a.id = media.album_id and can_manage(a.owner_id))
  )
  -- Après modification (ex. déplacement), le média doit rester dans un album où l'on peut contribuer.
  with check (exists (
    select 1 from albums a
    where a.id = media.album_id
      and a.trip_id = media.trip_id
      and can_contribute(a.owner_id, a.visibility, a.shared_with, a.trip_id)
  ));
create policy media_delete on media for delete
  using (
    author_id = auth.uid()
    or exists (select 1 from albums a where a.id = media.album_id and can_manage(a.owner_id))
  );

-- Déplacer un média vers un autre album change qui le voit : réservé à son
-- auteur (règle `needs-author` de src/services/albums.ts).
-- Média : seul son auteur le déplace OU change ses fichiers (le propriétaire de l'album pouvait
-- faire pointer la photo d'un autre vers un autre fichier).
create or replace function protect_media_move() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  if new.author_id <> old.author_id then
    raise exception 'L''auteur d''un média ne peut pas être modifié.';
  end if;
  if new.album_id <> old.album_id and old.author_id <> auth.uid() then
    raise exception 'Seul l''auteur peut déplacer un média.';
  end if;
  if (new.file, new.thumbnail_file) is distinct from (old.file, old.thumbnail_file) and old.author_id <> auth.uid() then
    raise exception 'Seul l''auteur peut changer le fichier d''un média.';
  end if;
  return new;
end;
$$;
create trigger media_protect_move before update on media
  for each row execute function protect_media_move();

-- Favoris : toute personne qui voit le média ET participe encore au voyage peut l'ajouter à SES favoris, sans
-- avoir le droit de modifier le reste de la ligne. On passe donc par une
-- fonction dédiée plutôt que par un « update » direct.
create or replace function toggle_media_favorite(p_media_id uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
begin
  if me is null or not exists (
    select 1 from media m join albums a on a.id = m.album_id
    where m.id = p_media_id and private.is_trip_member(a.trip_id, me)
      and can_view(a.owner_id, a.visibility, a.shared_with, a.trip_id, me)
  ) then
    raise exception 'Média introuvable.';
  end if;
  update media
     set favorite_by = case when me = any (favorite_by)
                            then array_remove(favorite_by, me)
                            else array_append(favorite_by, me) end
   where id = p_media_id;
end;
$$;

-- Même chose, mais en disant l'état voulu (« en favori » ou non) : envoyer deux fois ne change rien.
-- C'est la fonction qu'utilise la synchronisation entre téléphones.
create or replace function set_media_favorite(p_media_id uuid, p_on boolean) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
begin
  if me is null or not exists (
    select 1 from media m join albums a on a.id = m.album_id
    where m.id = p_media_id and private.is_trip_member(a.trip_id, me)
      and can_view(a.owner_id, a.visibility, a.shared_with, a.trip_id, me)
  ) then
    raise exception 'Média introuvable.';
  end if;
  update media
     set favorite_by = case when p_on then array_append(array_remove(favorite_by, me), me)
                            else array_remove(favorite_by, me) end
   where id = p_media_id and (me = any (favorite_by)) is distinct from p_on;
end;
$$;
grant execute on function set_media_favorite(uuid, boolean) to authenticated;

-- Public POTENTIEL d'un élément : son propriétaire, tout le groupe (« groupe ») ou toutes les
-- personnes citées (« certains »), même sorties du voyage. Sert à la copie d'un média : une personne
-- citée mais absente du voyage verrait l'album en revenant, elle compte donc déjà.
create or replace function private.reach(p_owner_id uuid, p_visibility visibility, p_shared_with uuid[], p_trip_id uuid)
returns uuid[]
language sql stable security definer set search_path = public, pg_temp as $$
  select array(
    select p_owner_id where p_owner_id is not null
    union
    select m.user_id from public.trip_members m where m.trip_id = p_trip_id and p_visibility = 'group'
    union
    select u from unnest(p_shared_with) as u where p_visibility = 'custom'
  );
$$;

-- Public d'un album pour la copie d'un média : voir `private.reach` (personnes citées comprises).
create or replace function album_audience(p_album_id uuid) returns uuid[]
language sql stable security definer set search_path = public, pg_temp as $$
  select private.reach(a.owner_id, a.visibility, a.shared_with, a.trip_id) from albums a where a.id = p_album_id;
$$;

-- Copier un média vers un autre album du même voyage. La copie garde l'auteur
-- d'origine : elle ne peut donc pas passer par un « insert » direct (réservé à
-- ses propres médias). Règle de src/services/albums.ts : on peut copier le
-- média d'un AUTRE seulement vers un album vu par les mêmes personnes ou moins.
-- Réservé aux participants ACTUELS (le propriétaire d'un album parti du voyage ne copie plus rien).
create or replace function copy_media(p_media_id uuid, p_target_album_id uuid) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  src media%rowtype;
  source_album albums%rowtype;
  target_album albums%rowtype;
  new_id uuid := gen_random_uuid();
begin
  select * into src from media where id = p_media_id;
  select * into source_album from albums where id = src.album_id;
  select * into target_album from albums where id = p_target_album_id;
  if me is null or src.id is null or target_album.id is null or src.trip_id <> target_album.trip_id
     or not private.is_trip_member(src.trip_id, me) then
    raise exception 'Copie impossible.';
  end if;
  if not can_view(source_album.owner_id, source_album.visibility, source_album.shared_with, source_album.trip_id, me)
     or not can_contribute(target_album.owner_id, target_album.visibility, target_album.shared_with, target_album.trip_id, me) then
    raise exception 'Vous n''avez pas le droit de copier ce média.';
  end if;
  if src.author_id <> me and not (album_audience(target_album.id) <@ album_audience(source_album.id)) then
    raise exception 'Seul l''auteur peut montrer ce média à plus de monde.';
  end if;
  insert into media (id, trip_id, album_id, kind, file, thumbnail_file, width, height,
                     duration_ms, size_bytes, author_id, taken_at)
  values (new_id, src.trip_id, target_album.id, src.kind, src.file, src.thumbnail_file, src.width, src.height,
          src.duration_ms, src.size_bytes, src.author_id, src.taken_at);
  return new_id;
end;
$$;

-- --- Chat : réservé aux participants du voyage ---------------------------------------
-- Lire : tous les participants. Écrire : en son nom. Supprimer : son propre message.
create policy messages_select on messages for select
  using (is_trip_member(trip_id));
create policy messages_insert on messages for insert
  with check (sender_id = auth.uid() and is_trip_member(trip_id));
create policy messages_update on messages for update
  using (sender_id = auth.uid() and is_trip_member(trip_id))
  with check (sender_id = auth.uid() and is_trip_member(trip_id));
create policy messages_delete on messages for delete
  using (sender_id = auth.uid());

-- L'app n'écrit jamais de message « système » ; la date d'un message est BORNÉE. Un message écrit
-- hors ligne garde sa date s'il arrive dans les 8 jours ; au-delà (ou dans le futur), il prend la
-- date du serveur plutôt que d'être refusé (le téléphone l'aurait perdu). Une fois posée, la date ne
-- change plus.
create or replace function protect_message() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  if current_user not in ('anon', 'authenticated') then
    return new;
  end if;
  if new.kind = 'system' and (tg_op = 'INSERT' or old.kind <> 'system') then
    raise exception 'Message « système » réservé à la base.' using errcode = '42501';
  end if;
  if tg_op = 'UPDATE' then
    new.created_at := old.created_at;
  elsif new.created_at is null
        or new.created_at < now() - interval '8 days' or new.created_at > now() + interval '10 minutes' then
    new.created_at := now();
  end if;
  return new;
end;
$$;
create trigger messages_protect before insert or update on messages
  for each row execute function protect_message();

-- Réactions et accusés de lecture : chaque participant modifie SA réaction ou
-- SON « lu » sur le message d'un autre, d'où ces deux fonctions dédiées.
-- Réactions : un émoji court, 12 au plus par personne et par message.
create or replace function toggle_message_reaction(p_message_id uuid, p_emoji text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  all_reactions jsonb;
  current_users jsonb;
begin
  if p_emoji is null or length(p_emoji) not between 1 and 16 then
    raise exception 'Réaction invalide.' using errcode = '22001';
  end if;
  if me is null or not exists (
    select 1 from messages m where m.id = p_message_id and is_trip_member(m.trip_id, me)
  ) then
    raise exception 'Message introuvable.';
  end if;
  select coalesce(reactions, '{}'::jsonb) into all_reactions from messages where id = p_message_id for update;
  current_users := coalesce(all_reactions -> p_emoji, '[]'::jsonb);
  if current_users @> to_jsonb(me::text) then
    current_users := (
      select coalesce(jsonb_agg(u), '[]'::jsonb) from jsonb_array_elements(current_users) u where u <> to_jsonb(me::text)
    );
  else
    if (select count(*) from jsonb_each(all_reactions) r where r.value @> to_jsonb(me::text)) >= 12 then
      raise exception 'Réactions invalides.' using errcode = '22001';
    end if;
    current_users := current_users || to_jsonb(me::text);
  end if;
  update messages
     set reactions = case when jsonb_array_length(current_users) = 0
                          then reactions - p_emoji
                          else jsonb_set(reactions, array[p_emoji], current_users) end
   where id = p_message_id;
end;
$$;

create or replace function mark_trip_messages_read(p_trip_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
begin
  if me is null or not is_trip_member(p_trip_id, me) then
    raise exception 'Voyage introuvable.';
  end if;
  update messages
     set read_by = array_append(read_by, me)
   where trip_id = p_trip_id and not (me = any (read_by));
end;
$$;

-- Synchronisation : MES réactions (liste complète d'émojis) et MON « lu » sur un message,
-- quel qu'en soit l'auteur. Dire l'état voulu (et non « basculer ») : envoyer deux fois ne change rien.
create or replace function set_my_message_marks(p_message_id uuid, p_emojis text[], p_read boolean) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  current_reactions jsonb;
  next_reactions jsonb := '{}'::jsonb;
  emoji text;
  users jsonb;
begin
  if cardinality(coalesce(p_emojis, '{}')) > 12
     or exists (select 1 from unnest(coalesce(p_emojis, '{}')) as e where e is null or length(e) not between 1 and 16) then
    raise exception 'Réactions invalides.' using errcode = '22001';
  end if;
  if me is null or not exists (
    select 1 from messages m where m.id = p_message_id and is_trip_member(m.trip_id, me)
  ) then
    raise exception 'Message introuvable.';
  end if;
  select reactions into current_reactions from messages where id = p_message_id;
  -- On retire « moi » de toutes les réactions, puis on me remet sur celles demandées.
  for emoji, users in select key, value from jsonb_each(coalesce(current_reactions, '{}'::jsonb)) loop
    users := (select coalesce(jsonb_agg(u), '[]'::jsonb) from jsonb_array_elements(users) u where u <> to_jsonb(me::text));
    if jsonb_array_length(users) > 0 then next_reactions := next_reactions || jsonb_build_object(emoji, users); end if;
  end loop;
  foreach emoji in array coalesce(p_emojis, '{}') loop
    next_reactions := jsonb_set(next_reactions, array[emoji],
      coalesce(next_reactions -> emoji, '[]'::jsonb) || to_jsonb(me::text));
  end loop;
  update messages
     set reactions = next_reactions,
         read_by = case when p_read and not (me = any (read_by)) then array_append(read_by, me) else read_by end
   where id = p_message_id
     and (reactions is distinct from next_reactions or (p_read and not (me = any (read_by))));
end;
$$;
grant execute on function set_my_message_marks(uuid, text[], boolean) to authenticated;

-- --- Planning --------------------------------------------------------------------
create policy plan_events_select on plan_events for select
  using (can_view(owner_id, visibility, shared_with, trip_id));
-- Viser un sous-groupe (« Qui y va ? ») : seulement un sous-groupe du même voyage que l'on voit
-- (créateur ou membre). Sinon ses membres seraient recopiés dans l'événement par un inconnu.
create or replace function can_target_subgroup(p_subgroup_id uuid, p_trip_id uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select p_subgroup_id is null or exists (
    select 1 from subgroups g
    where g.id = p_subgroup_id and g.trip_id = p_trip_id
      and (g.created_by = auth.uid() or auth.uid() = any (g.member_ids))
  );
$$;
create policy plan_events_insert on plan_events for insert
  with check (owner_id = auth.uid() and is_trip_member(trip_id) and can_target_subgroup(attendee_subgroup_id, trip_id));
create policy plan_events_update on plan_events for update
  using (can_manage(owner_id)) with check (can_manage(owner_id) and can_target_subgroup(attendee_subgroup_id, trip_id));
create policy plan_events_delete on plan_events for delete
  using (can_manage(owner_id));

-- --- Sous-groupes ------------------------------------------------------------------
-- Visible seulement du créateur et des membres ; membres toujours participants du voyage ;
-- un ancien participant ne modifie ni ne supprime plus rien (même règle que requireTripMember).
-- Depuis l'app : seulement pour un voyage dont on est soi-même participant.
create or replace function all_trip_members(p_trip_id uuid, p_user_ids uuid[])
returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select (coalesce(current_setting('role', true), '') not in ('anon', 'authenticated')
          or private.is_trip_member(p_trip_id, auth.uid()))
     and not exists (select 1 from unnest(p_user_ids) as u where not private.is_trip_member(p_trip_id, u));
$$;

-- Personnes qui voient réellement un élément, propriétaire inclus (`audienceOf` dans l'app).
create or replace function private.audience(p_owner_id uuid, p_visibility visibility, p_shared_with uuid[], p_trip_id uuid)
returns uuid[]
language sql stable security definer set search_path = public, pg_temp as $$
  select array(
    select p_owner_id where p_owner_id is not null
    union
    select m.user_id from public.trip_members m
    where m.trip_id = p_trip_id
      and (p_visibility = 'group' or (p_visibility = 'custom' and m.user_id = any (p_shared_with)))
  );
$$;
create policy subgroups_select on subgroups for select
  using (is_trip_member(trip_id) and (created_by = auth.uid() or auth.uid() = any (member_ids)));
create policy subgroups_insert on subgroups for insert
  with check (created_by = auth.uid() and is_trip_member(trip_id) and all_trip_members(trip_id, member_ids));
create policy subgroups_update on subgroups for update
  using (created_by = auth.uid() and is_trip_member(trip_id))
  with check (created_by = auth.uid() and is_trip_member(trip_id) and all_trip_members(trip_id, member_ids));
create policy subgroups_delete on subgroups for delete
  using (created_by = auth.uid() and is_trip_member(trip_id));

-- Les événements d'autres propriétaires qui visent le sous-groupe ne peuvent pas être réécrits
-- par l'app (plan_events_update = propriétaire seul) : ces deux déclencheurs le font.
-- 1) Membres modifiés : la copie gardée dans l'événement suit. Sauf pour l'événement d'une personne
--    qui ne voit plus le sous-groupe (elle en est sortie) : il est détaché (« ces personnes » = les
--    membres qu'elle connaissait), sinon elle apprendrait qui y entre ensuite.
create or replace function sync_subgroup_attendees() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  update plan_events e
     set attendee_mode = 'people', attendee_subgroup_id = null, attendee_ids = old.member_ids
   where e.attendee_mode = 'subgroup' and e.attendee_subgroup_id = new.id
     and e.owner_id <> new.created_by and not (e.owner_id = any (new.member_ids));
  update plan_events set attendee_ids = new.member_ids
    where attendee_mode = 'subgroup' and attendee_subgroup_id = new.id;
  return new;
end;
$$;
create trigger subgroups_sync_attendees after update of member_ids on subgroups
  for each row execute function sync_subgroup_attendees();
-- 2) Sous-groupe supprimé : ses événements passent à « ces personnes » (ses membres encore dans
--    le voyage) ; personne ne perd son programme.
create or replace function release_subgroup_events() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  update plan_events e
     set attendee_mode = 'people',
         attendee_subgroup_id = null,
         attendee_ids = coalesce(
           nullif(array(select u from unnest(old.member_ids) as u where private.is_trip_member(old.trip_id, u)), '{}'),
           array[e.owner_id])
   where e.attendee_mode = 'subgroup' and e.attendee_subgroup_id = old.id;
  return old;
end;
$$;
create trigger subgroups_release_events before delete on subgroups
  for each row execute function release_subgroup_events();

-- --- Billets ---------------------------------------------------------------------
-- Partager un billet partage aussi l'événement de planning créé à partir de lui :
-- l'app fait les deux écritures (même propriétaire, donc autorisées par can_manage).
create policy tickets_select on tickets for select
  using (can_view(owner_id, visibility, shared_with, trip_id));
create policy tickets_insert on tickets for insert
  with check (owner_id = auth.uid() and is_trip_member(trip_id));
create policy tickets_update on tickets for update
  using (can_manage(owner_id)) with check (can_manage(owner_id));
create policy tickets_delete on tickets for delete
  using (can_manage(owner_id));

-- --- Cartes postales -------------------------------------------------------------
-- Privées par défaut ; partagées, elles se voient dans le voyage. Seul leur auteur les
-- modifie, les envoie ou les supprime (l'envoi se fait depuis son téléphone).
create policy postcards_select on postcards for select
  using (can_view(owner_id, visibility, shared_with, trip_id));
create policy postcards_insert on postcards for insert
  with check (owner_id = auth.uid() and is_trip_member(trip_id));
create policy postcards_update on postcards for update
  using (can_manage(owner_id)) with check (can_manage(owner_id));
create policy postcards_delete on postcards for delete
  using (can_manage(owner_id));

-- --- Mini-montages ---------------------------------------------------------------
-- L'app vérifie en plus (comme pour la diffusion vers les réseaux sociaux) que chaque
-- média choisi peut sortir de l'app : `canBroadcastMedia`.
create policy montages_select on montages for select
  using (can_view(owner_id, visibility, shared_with, trip_id));
create policy montages_insert on montages for insert
  with check (owner_id = auth.uid() and is_trip_member(trip_id));
create policy montages_update on montages for update
  using (can_manage(owner_id)) with check (can_manage(owner_id));
create policy montages_delete on montages for delete
  using (can_manage(owner_id));

-- Réglages par média : lus si l'on voit le montage ET le média (sa légende peut le décrire) ;
-- écrits par l'auteur du montage seul, pour un média de ce montage et de ce voyage.
create policy montage_clips_select on montage_clips for select
  using (
    exists (
      select 1 from montages m
      where m.id = montage_clips.montage_id
        and can_view(m.owner_id, m.visibility, m.shared_with, m.trip_id)
    )
    and exists (
      select 1 from media x join albums a on a.id = x.album_id
      where x.id = montage_clips.media_id
        and can_view(a.owner_id, a.visibility, a.shared_with, a.trip_id)
    )
  );
create policy montage_clips_insert on montage_clips for insert
  with check (
    owner_id = auth.uid()
    and exists (
      select 1 from montages m
      where m.id = montage_clips.montage_id and m.owner_id = auth.uid()
        and m.trip_id = montage_clips.trip_id and montage_clips.media_id = any (m.media_ids)
    )
  );
create policy montage_clips_update on montage_clips for update
  using (owner_id = auth.uid())
  with check (
    owner_id = auth.uid()
    and exists (
      select 1 from montages m
      where m.id = montage_clips.montage_id and m.owner_id = auth.uid()
        and m.trip_id = montage_clips.trip_id and montage_clips.media_id = any (m.media_ids)
    )
  );
create policy montage_clips_delete on montage_clips for delete
  using (owner_id = auth.uid());

-- --- Centres d'intérêt et envies -----------------------------------------------------
-- Chacun n'écrit que SA ligne ; on la lit si on en est le propriétaire ou si elle est partagée.
create policy trip_interests_select on trip_interests for select
  using (can_view(owner_id, visibility, shared_with, trip_id));
create policy trip_interests_insert on trip_interests for insert
  with check (owner_id = auth.uid() and is_trip_member(trip_id));
create policy trip_interests_update on trip_interests for update
  using (can_manage(owner_id)) with check (can_manage(owner_id));
create policy trip_interests_delete on trip_interests for delete
  using (can_manage(owner_id));

-- --- Fiche personnelle -----------------------------------------------------------------
-- Privée : personne d'autre ne la lit, pas même les compagnons de voyage.
create policy profiles_select on profiles for select
  using (user_id = auth.uid());
create policy profiles_insert on profiles for insert
  with check (user_id = auth.uid());
create policy profiles_update on profiles for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy profiles_delete on profiles for delete
  using (user_id = auth.uid());

-- =============================================================================
-- Synchronisation entre téléphones (version 0.2)
-- =============================================================================
-- L'app garde une copie complète sur le téléphone (elle marche sans réseau) et
-- échange avec la base ce qui a changé (src/services/sync/).
--
-- 1. `synced_at` : l'heure, prise par le SERVEUR, de la dernière écriture d'une
--    ligne. L'app demande « tout ce qui a changé depuis ma dernière visite »
--    avec cette colonne (l'heure du téléphone peut être fausse). `updated_at`
--    reste la date utilisée pour « le dernier qui écrit gagne ».
-- 2. `sync_deletions` : une ligne supprimée ne peut plus être lue ; on garde
--    donc une trace (table, identifiant, voyage) que les participants
--    concernés lisent pour l'effacer chez eux.

create or replace function set_synced_at() returns trigger
language plpgsql as $$
begin
  new.synced_at := clock_timestamp();
  return new;
end;
$$;

create table sync_deletions (
  id         bigint generated always as identity primary key,
  table_name text not null,
  -- Identifiant de la ligne supprimée (pour trip_members : la personne retirée).
  row_id     uuid not null,
  trip_id    uuid,
  -- Qui a le droit de lire cette trace : les participants du voyage au moment
  -- de la suppression (et la personne retirée, pour trip_members).
  audience   uuid[] not null default '{}',
  deleted_at timestamptz not null default clock_timestamp()
);
create index sync_deletions_at_idx on sync_deletions (deleted_at);
-- Pour retrouver vite « cette personne a-t-elle déjà quitté ce voyage ? » (voir join_trip).
create index sync_deletions_members_idx on sync_deletions (trip_id, row_id)
  where table_name = 'trip_members';
alter table sync_deletions enable row level security;
create policy sync_deletions_select on sync_deletions for select
  using (auth.uid() = any (audience));
-- Avant : la suppression d'un élément PRIVÉ (dépense perso, billet…) était annoncée à tout le
-- voyage (table, identifiant, heure), ce qui laissait deviner son existence.
create or replace function record_deletion() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_old jsonb := to_jsonb(old);
  v_trip uuid;
  v_row uuid;
  v_audience uuid[];
  v_parent uuid;
  v_stash text;
begin
  v_trip := case tg_table_name when 'trips' then (v_old ->> 'id')::uuid else (v_old ->> 'trip_id')::uuid end;
  v_row := case tg_table_name when 'trip_members' then (v_old ->> 'user_id')::uuid else (v_old ->> 'id')::uuid end;
  if tg_table_name = 'users' then
    v_audience := array(
      select distinct theirs.user_id from trip_members mine
      join trip_members theirs on theirs.trip_id = mine.trip_id
      where mine.user_id = v_row);
  elsif v_trip is null then
    v_audience := '{}';
  elsif v_old ? 'visibility' then
    -- Élément partageable : ceux qui le voyaient.
    v_audience := private.audience(
      (v_old ->> 'owner_id')::uuid, (v_old ->> 'visibility')::visibility,
      array(select jsonb_array_elements_text(v_old -> 'shared_with')::uuid), v_trip);
  elsif tg_table_name in ('media', 'checklist_items') then
    -- Contenu d'un album ou d'une liste : ceux qui voyaient l'album ou la liste. Quand le parent
    -- est supprimé en même temps, il n'est déjà plus lisible : il a laissé son public en mémoire.
    v_parent := coalesce((v_old ->> 'album_id')::uuid, (v_old ->> 'checklist_id')::uuid);
    if tg_table_name = 'media' then
      select private.audience(a.owner_id, a.visibility, a.shared_with, a.trip_id) into v_audience
        from albums a where a.id = v_parent;
    else
      select private.audience(c.owner_id, c.visibility, c.shared_with, c.trip_id) into v_audience
        from checklists c where c.id = v_parent;
    end if;
    if v_audience is null then
      v_stash := current_setting('escale.aud_' || replace(v_parent::text, '-', ''), true);
      v_audience := case when coalesce(v_stash, '') <> '' then string_to_array(v_stash, ',')::uuid[]
                         else array(select user_id from trip_members where trip_id = v_trip) end;
    end if;
  elsif tg_table_name = 'subgroups' then
    v_audience := array(select jsonb_array_elements_text(v_old -> 'member_ids')::uuid)
                  || (v_old ->> 'created_by')::uuid;
  else
    -- Voyage, participant, message : tous les participants.
    v_audience := array(select user_id from trip_members where trip_id = v_trip);
  end if;
  -- La personne concernée est toujours prévenue (propriétaire, auteur, titulaire, personne retirée).
  v_audience := array(
    select distinct u from unnest(v_audience || array[
      (v_old ->> 'owner_id')::uuid, (v_old ->> 'user_id')::uuid, (v_old ->> 'author_id')::uuid,
      case tg_table_name when 'users' then v_row end]) as u
    where u is not null);
  if tg_table_name in ('albums', 'checklists') then
    perform set_config('escale.aud_' || replace(v_row::text, '-', ''), array_to_string(v_audience, ','), true);
  end if;
  insert into sync_deletions (table_name, row_id, trip_id, audience)
  values (tg_table_name, v_row, v_trip, v_audience);
  return old;
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array[
    'users', 'trips', 'trip_members', 'checklists', 'checklist_items', 'expenses', 'albums', 'media',
    'messages', 'subgroups', 'plan_events', 'tickets', 'postcards', 'montages', 'trip_interests', 'profiles'
  ] loop
    execute format('alter table %I add column synced_at timestamptz not null default clock_timestamp()', t);
    execute format('create index %I on %I (synced_at)', t || '_synced_idx', t);
    execute format('create trigger %I before insert or update on %I for each row execute function set_synced_at()',
                   t || '_synced_at', t);
    execute format('create trigger %I before delete on %I for each row execute function record_deletion()',
                   t || '_record_deletion', t);
  end loop;
end;
$$;

-- --- Invitations -----------------------------------------------------------------
-- Un participant crée un code (8 lettres et chiffres, sans 0/O ni 1/I) ; un ami
-- connecté le saisit ou ouvre le lien, et rejoint le voyage.
create table trip_invites (
  code       text primary key check (code ~ '^[A-HJ-NP-Z2-9]{8}$'),
  trip_id    uuid not null references trips (id) on delete cascade,
  created_by uuid not null references users (id) on delete cascade,
  created_at timestamptz not null default now(),
  -- Un code vaut 7 jours (réglé à la fin du fichier) ; `create_invite` en tire un nouveau avant la fin.
  expires_at timestamptz not null default (now() + interval '30 days')
);
create index trip_invites_trip_idx on trip_invites (trip_id);
alter table trip_invites enable row level security;
create policy trip_invites_select on trip_invites for select
  using (is_trip_member(trip_id));
-- Pas de règle d'insertion : un code ne se crée que par la fonction `create_invite` (code tiré par le serveur).
create policy trip_invites_delete on trip_invites for delete
  using (is_trip_member(trip_id));

-- Aperçu avant de rejoindre : nom, destination, dates et nombre de participants.
-- Rien d'autre (ni prénoms, ni contenu) tant qu'on n'a pas rejoint.
-- Aperçu avant de rejoindre. Code inconnu ou expiré : aucune ligne (et un mauvais essai compté).
create or replace function invite_preview(p_code text)
returns table (trip_id uuid, name text, destination text, start_date date, end_date date, member_count integer,
               planned_guests jsonb)
language plpgsql security definer set search_path = public, pg_temp as $$
#variable_conflict use_column
declare
  v_trip uuid;
begin
  if auth.uid() is null then
    return;
  end if;
  perform private.invite_guard();
  select i.trip_id into v_trip from trip_invites i
   where i.code = upper(btrim(p_code)) and i.expires_at > now();
  if v_trip is null then
    perform private.invite_miss();
    return;
  end if;
  return query
    select t.id, t.name, t.destination, t.start_date, t.end_date,
           (select count(*)::integer from trip_members m where m.trip_id = t.id),
           t.planned_guests
    from trips t where t.id = v_trip;
end;
$$;

-- Rejoindre : ajoute la personne connectée aux participants (sans effet si elle y est déjà).
-- `p_guest_id` : « C'est moi » parmi les personnes prévues, dont la place est alors retirée.
-- Rejoindre. Code inconnu ou expiré : renvoie NULL sans erreur (une erreur annulerait le
-- compteur de mauvais essais). « C'est moi » ne retire une personne prévue qu'au moment où
-- l'on entre vraiment, et seulement à sa PREMIÈRE entrée dans le voyage : en partant puis en
-- revenant plusieurs fois, un participant vidait toute la liste. La base se souvient d'un départ par
-- sa trace dans `sync_deletions` (gardée un an). Et 30 entrées par jour au plus.
create or replace function join_trip(p_code text, p_guest_id text default null) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_trip uuid;
  v_added integer;
begin
  if auth.uid() is null then
    raise exception 'not-signed-in';
  end if;
  perform private.invite_guard();
  select i.trip_id into v_trip from trip_invites i
   where i.code = upper(btrim(p_code)) and i.expires_at > now();
  if v_trip is null then
    perform private.invite_miss();
    return null;
  end if;
  if not exists (select 1 from users where id = auth.uid()) then
    raise exception 'no-user';
  end if;
  insert into trip_members (trip_id, user_id, position)
  values (v_trip, auth.uid(), coalesce((select max(position) + 1 from trip_members where trip_id = v_trip), 0))
  on conflict do nothing;
  get diagnostics v_added = row_count;
  if v_added > 0 and private.bump('joins', auth.uid()) > 30 then
    raise exception 'too-many' using errcode = '42501';
  end if;
  if p_guest_id is not null and v_added > 0 and not exists (
    select 1 from sync_deletions d
    where d.table_name = 'trip_members' and d.trip_id = v_trip and d.row_id = auth.uid()
  ) then
    update trips
       set planned_guests = coalesce(
         (select jsonb_agg(g) from jsonb_array_elements(planned_guests) g where g->>'id' is distinct from p_guest_id),
         '[]'::jsonb)
     where id = v_trip;
  end if;
  return v_trip;
end;
$$;

revoke all on function invite_preview(text) from public;
revoke all on function join_trip(text, text) from public;
grant execute on function invite_preview(text) to authenticated;
grant execute on function join_trip(text, text) to authenticated;

-- Temps réel : la base prévient l'app dès qu'une ligne change (l'app va alors
-- chercher les nouveautés). Les règles RLS s'appliquent : on n'est prévenu que
-- pour ce que l'on voit. (La « publication » n'existe que chez Supabase.)
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table
      trips, trip_members, expenses, subgroups, checklists, checklist_items, plan_events, tickets, albums, media, messages,
      postcards, montages, trip_interests, profiles, sync_deletions;
  end if;
end;
$$;

-- --- Coup de main de l'IA (« Organiser le séjour ») ------------------------------------
-- La fonction serveur `organiser` (supabase/functions/organiser) appelle l'IA avec la clé du
-- propriétaire du projet. Pour protéger sa facture : 20 demandes par personne et par jour au plus
-- (5 une fois la moitié du plafond commun du jour consommée : quelques comptes ne le vident plus seuls),
-- et seulement pour un voyage dont on est participant. Table sans règle de lecture : personne ne la
-- lit ni ne l'écrit directement, seule la fonction ci-dessous y touche.
create table ai_requests (
  user_id uuid not null references users (id) on delete cascade,
  day     date not null default current_date,
  count   integer not null default 0 check (count >= 0),
  primary key (user_id, day)
);
alter table ai_requests enable row level security;
create or replace function use_ai_credit(p_trip_id uuid) returns boolean
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  used integer;
  pool integer;
begin
  if me is null or not is_trip_member(p_trip_id, me) then
    return false;
  end if;
  insert into ai_requests (user_id, day, count) values (me, current_date, 1)
  on conflict (user_id, day) do update set count = ai_requests.count + 1
  returning count into used;
  select coalesce(max(q.count), 0) into pool from daily_quotas q where q.kind = 'ai' and q.day = current_date;
  if used > 20 or (pool >= 200 and used > 5) then
    return false;
  end if;
  return private.use_daily_quota('ai', 400);
end;
$$;
revoke all on function use_ai_credit(uuid) from public, anon;
grant execute on function use_ai_credit(uuid) to authenticated;

-- --- Événements locaux (« Organiser le séjour ») ---------------------------------------
-- La fonction serveur `evenements` (supabase/functions/evenements) interroge Ticketmaster avec la
-- clé du propriétaire du projet (5 000 appels par jour pour toute l'app). 30 recherches par personne
-- et par jour au plus, et seulement pour un voyage dont on est participant. Même principe que
-- `ai_requests` : aucune règle de lecture, seule la fonction ci-dessous y touche.
create table events_requests (
  user_id uuid not null references users (id) on delete cascade,
  day     date not null default current_date,
  count   integer not null default 0 check (count >= 0),
  primary key (user_id, day)
);
alter table events_requests enable row level security;
create or replace function use_events_credit(p_trip_id uuid) returns boolean
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  used integer;
  pool integer;
begin
  if me is null or not is_trip_member(p_trip_id, me) then
    return false;
  end if;
  insert into events_requests (user_id, day, count) values (me, current_date, 1)
  on conflict (user_id, day) do update set count = events_requests.count + 1
  returning count into used;
  select coalesce(max(q.count), 0) into pool from daily_quotas q where q.kind = 'events' and q.day = current_date;
  if used > 30 or (pool >= 2000 and used > 8) then
    return false;
  end if;
  return private.use_daily_quota('events', 4000);
end;
$$;
revoke all on function use_events_credit(uuid) from public, anon;
grant execute on function use_events_credit(uuid) to authenticated;

-- --- Fichiers partagés (Supabase Storage) ------------------------------------------
-- Bucket privé `escale`, chemins `<trip_id>/<chemin relatif de l'app>` (ex. `…/tickets/abc.pdf`).
-- Déposer : participant du voyage. Lire : seulement si l'on VOIT une ligne qui cite ce fichier
-- (billet, pièce du chat, photo d'album, carte postale, montage) ; la fonction est « security invoker » : les règles RLS de ces tables
-- s'appliquent, un billet privé d'un autre reste donc illisible.
create or replace function trip_of_file(p_name text) returns uuid
language plpgsql immutable as $$
begin
  return split_part(p_name, '/', 1)::uuid;
exception when others then
  return null;
end;
$$;

create or replace function can_read_trip_file(p_name text) returns boolean
language sql stable security invoker set search_path = public as $$
  select exists (
    select 1 from tickets t
    where t.trip_id = trip_of_file(p_name) and t.file = substr(p_name, 38)
  ) or exists (
    select 1 from messages m
    where m.trip_id = trip_of_file(p_name) and substr(p_name, 38) in (m.media_file, m.media_thumbnail_file)
  ) or exists (
    select 1 from media x
    where x.trip_id = trip_of_file(p_name) and substr(p_name, 38) in (x.file, x.thumbnail_file)
  ) or exists (
    -- Carte postale : images finales et photos (copies) posées sur le recto.
    select 1 from postcards c
    where c.trip_id = trip_of_file(p_name)
      and (substr(p_name, 38) in (c.front_file, c.back_file)
           or exists (
             select 1 from jsonb_array_elements(
               case when jsonb_typeof(c.design #> '{front,photos}') = 'array' then c.design #> '{front,photos}' else '[]'::jsonb end
             ) slot
             where slot #>> '{photo,file}' = substr(p_name, 38)
           ))
  ) or exists (
    -- Montage : la vidéo finale, vue par tous ceux qui voient le montage.
    select 1 from montages v
    where v.trip_id = trip_of_file(p_name) and substr(p_name, 38) in (v.result_file, v.result_thumbnail_file)
  );
$$;
do $$
begin
  if exists (select 1 from pg_namespace where nspname = 'storage') then
    insert into storage.buckets (id, name, public) values ('escale', 'escale', false) on conflict (id) do nothing;
  end if;
end;
$$;

-- * déposer : participant actuel, dans un dossier connu de l'app (jamais `papers`) ;
-- * remplacer ou supprimer : celui qui a déposé le fichier, et lui seul ;
-- * lire : c'est mon fichier, OU je participe au voyage et une ligne que je vois le cite ;
--   « mon fichier » est indispensable : l'app dépose le fichier AVANT la ligne qui le cite, et Supabase
--   Storage relit la ligne du fichier pendant le dépôt (sans cela, tout envoi serait refusé). Il sert
--   aussi à EFFACER ses fichiers après avoir quitté un voyage ou en supprimant son compte ;
-- * citer un fichier : seulement le sien. Sans cela, il suffirait de recopier le chemin d'un fichier
--   vu un jour (billet partagé puis repassé en privé) dans une de ses lignes pour le relire ;
-- * 50 Mo au plus, types d'images, vidéos, sons, PDF et cartes Wallet seulement (pas de page web) ;
-- * jamais « . » ni « .. » comme nom de fichier.

-- Chemins de fichiers cités par une ligne (mêmes champs que `can_read_trip_file`).
create or replace function private.cited_files(p_table text, p_row jsonb) returns text[]
language sql immutable set search_path = public, pg_temp as $$
  select coalesce(array_agg(distinct f) filter (where f is not null and f <> ''), '{}')
  from (
    select p_row ->> k as f
    from unnest(case p_table
      when 'tickets' then array['file']
      when 'messages' then array['media_file', 'media_thumbnail_file']
      when 'media' then array['file', 'thumbnail_file']
      when 'postcards' then array['front_file', 'back_file']
      when 'montages' then array['result_file', 'result_thumbnail_file']
      else '{}'::text[] end) k
    union all
    select slot #>> '{photo,file}'
    from jsonb_array_elements(
      case when p_table = 'postcards' and jsonb_typeof(p_row #> '{design,front,photos}') = 'array'
           then p_row #> '{design,front,photos}' else '[]'::jsonb end
    ) slot
  ) s;
$$;

-- Une ligne ne cite un fichier déjà déposé que si celui qui écrit l'a déposé lui-même.
-- Exception : la copie d'un média (`copy_media`) garde l'auteur d'origine, qui est aussi le déposant.
-- Une ligne qui change de main sans changer de fichier (départ d'un participant) n'est pas concernée.
create or replace function protect_file_citation() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  r jsonb := to_jsonb(new);
  author text := coalesce(r ->> 'author_id', r ->> 'owner_id', r ->> 'sender_id');
  fresh text[];
  stolen boolean;
begin
  if me is null or to_regclass('storage.objects') is null then
    return new;
  end if;
  fresh := private.cited_files(tg_table_name, r);
  if tg_op = 'UPDATE' then
    fresh := array(select unnest(fresh) except select unnest(private.cited_files(tg_table_name, to_jsonb(old))));
  end if;
  if cardinality(fresh) = 0 then
    return new;
  end if;
  execute $q$
    select exists (
      select 1 from storage.objects o
      where o.bucket_id = 'escale'
        and o.name in (select $1 || '/' || f from unnest($2) f)
        and o.owner_id is distinct from $3
        and ($4 or o.owner_id is distinct from $5)
    )$q$
    into stolen using (r ->> 'trip_id'), fresh, me::text, tg_op = 'UPDATE', author;
  if stolen then
    raise exception 'Ce fichier a été déposé par quelqu''un d''autre.' using errcode = '42501';
  end if;
  return new;
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array['tickets', 'messages', 'media', 'postcards', 'montages'] loop
    execute format('drop trigger if exists %I on %I', t || '_file_citation', t);
    execute format('create trigger %I before insert or update on %I for each row execute function protect_file_citation()',
                   t || '_file_citation', t);
  end loop;
end;
$$;

do $$
begin
  if exists (select 1 from pg_namespace where nspname = 'storage') then
    update storage.buckets
       set file_size_limit = 52428800,
           allowed_mime_types = array[
             'application/pdf', 'application/vnd.apple.pkpass',
             'image/jpeg', 'image/png', 'image/heic', 'image/heif', 'image/webp', 'image/gif',
             'audio/mp4', 'audio/aac', 'audio/mpeg',
             'video/mp4', 'video/quicktime']
     where id = 'escale';
    drop policy if exists escale_files_insert on storage.objects;
    drop policy if exists escale_files_update on storage.objects;
    drop policy if exists escale_files_select on storage.objects;
    drop policy if exists escale_files_delete on storage.objects;
    execute $p$create policy escale_files_insert on storage.objects for insert to authenticated
      with check (bucket_id = 'escale' and public.is_trip_member(public.trip_of_file(name))
                  and name ~ '^[0-9a-f-]{36}/(media|thumbnails|tickets|chat|postcards|montages)/[A-Za-z0-9._-]{1,120}$'
                  and name !~ '\.\.' and name !~ '/\.$')$p$;
    execute $p$create policy escale_files_update on storage.objects for update to authenticated
      using (bucket_id = 'escale' and owner_id = (select auth.uid())::text
             and public.is_trip_member(public.trip_of_file(name)))
      with check (bucket_id = 'escale' and owner_id = (select auth.uid())::text
                  and public.is_trip_member(public.trip_of_file(name))
                  and name ~ '^[0-9a-f-]{36}/(media|thumbnails|tickets|chat|postcards|montages)/[A-Za-z0-9._-]{1,120}$'
                  and name !~ '\.\.' and name !~ '/\.$')$p$;
    execute $p$create policy escale_files_select on storage.objects for select to authenticated
      using (bucket_id = 'escale'
             and (owner_id = (select auth.uid())::text
                  or (public.is_trip_member(public.trip_of_file(name)) and public.can_read_trip_file(name))))$p$;
    execute $p$create policy escale_files_delete on storage.objects for delete to authenticated
      using (bucket_id = 'escale' and owner_id = (select auth.uid())::text)$p$;
  end if;
end;
$$;

-- Mes fichiers déposés (au plus 5 000 par appel) : l'app les efface du stockage avant « Supprimer mon
-- compte ». Le stockage n'est pas lisible en SQL depuis l'app, d'où cette fonction ; elle ne renvoie
-- que les fichiers de la personne qui appelle.
create or replace function my_files() returns setof text
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null or to_regclass('storage.objects') is null then
    return;
  end if;
  return query execute
    $q$select o.name::text from storage.objects o where o.bucket_id = 'escale' and o.owner_id = $1 order by o.name limit 5000$q$
    using auth.uid()::text;
end;
$$;

-- Mes fichiers que plus AUCUNE ligne ne cite (billet supprimé, photo remplacée, voyage supprimé),
-- déposés depuis plus d'un jour : l'app les efface du stockage de temps en temps, sinon ils y
-- resteraient pour toujours. Le délai laisse à la ligne le temps d'arriver (le fichier est déposé
-- AVANT la ligne qui le cite). Ne renvoie que les fichiers de la personne qui appelle.
create or replace function my_orphan_files() returns setof text
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null or to_regclass('storage.objects') is null then
    return;
  end if;
  return query execute $q$
    with mine as (
      select o.name::text as name, public.trip_of_file(o.name) as trip
      from storage.objects o
      where o.bucket_id = 'escale' and o.owner_id = $1
        and greatest(o.created_at, o.updated_at) < now() - interval '1 day'
    ),
    trips as (select distinct trip from mine where trip is not null),
    cited as (
      select x.trip_id::text || '/' || f.path as name
      from trips g join public.tickets x on x.trip_id = g.trip,
           lateral unnest(private.cited_files('tickets', to_jsonb(x))) f(path)
      union all
      select x.trip_id::text || '/' || f.path
      from trips g join public.messages x on x.trip_id = g.trip,
           lateral unnest(private.cited_files('messages', to_jsonb(x))) f(path)
      union all
      select x.trip_id::text || '/' || f.path
      from trips g join public.media x on x.trip_id = g.trip,
           lateral unnest(private.cited_files('media', to_jsonb(x))) f(path)
      union all
      select x.trip_id::text || '/' || f.path
      from trips g join public.postcards x on x.trip_id = g.trip,
           lateral unnest(private.cited_files('postcards', to_jsonb(x))) f(path)
      union all
      select x.trip_id::text || '/' || f.path
      from trips g join public.montages x on x.trip_id = g.trip,
           lateral unnest(private.cited_files('montages', to_jsonb(x))) f(path)
    )
    select m.name from mine m
    where not exists (select 1 from cited c where c.name = m.name)
    order by m.name limit 1000
  $q$ using auth.uid()::text;
end;
$$;

-- --- Avis des testeurs (« Donner mon avis ») ------------------------------------------
-- Anonymes : ni nom, ni e-mail, ni identifiant. Tout le monde peut en déposer (même sans compte),
-- personne ne peut les relire depuis l'app : on les lit dans le tableau de bord Supabase
-- (Table Editor > feedback).
create table feedback (
  id          uuid primary key default gen_random_uuid(),
  mood        text check (mood in ('good', 'ok', 'bad')),
  message     text not null check (length(btrim(message)) between 1 and 2000),
  app_version text not null default '' check (length(app_version) <= 40),
  platform    text not null default '' check (length(platform) <= 20),
  created_at  timestamptz not null default now()
);
alter table feedback enable row level security;
create policy feedback_insert on feedback for insert to anon, authenticated with check (true);
-- Seulement les colonnes que l'app envoie (`id` évite un doublon quand le téléphone renvoie un avis) :
-- la date est posée par le serveur (`limit_feedback`), le visiteur ne la choisit pas.
grant insert (id, mood, message, app_version, platform) on feedback to anon, authenticated;

-- --- Signalements du chat (« Signaler » sur le message d'un autre) -----------------------
-- Un participant signale le message d'un autre participant du même voyage. On garde une COPIE du
-- texte (et le chemin de la photo ou vidéo) pour que l'équipe BagaGang puisse vérifier, même si le
-- message est supprimé ensuite. Personne ne les lit depuis l'app : on les lit dans le tableau de bord
-- Supabase (Table Editor > message_reports). Écriture SEULEMENT par la fonction `report_message`.
-- Qui a signalé : effacé si son compte est supprimé. À vider après 12 mois (politique de confidentialité).
create table if not exists message_reports (
  id               uuid primary key default gen_random_uuid(),
  message_id       uuid references messages (id) on delete set null,
  trip_id          uuid references trips (id) on delete set null,
  reported_user_id uuid references users (id) on delete set null,
  reporter_id      uuid references auth.users (id) on delete set null,
  reason           text not null check (reason in ('abuse', 'illegal', 'spam', 'other')),
  message_text     text not null default '',
  media_file       text,
  created_at       timestamptz not null default now(),
  unique (message_id, reporter_id)
);
alter table message_reports enable row level security;
-- Aucune règle : ni lecture ni écriture directe depuis l'app.

create or replace function report_message(p_message_id uuid, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_trip uuid;
  v_sender uuid;
  v_text text;
  v_media text;
begin
  if auth.uid() is null then
    raise exception 'not-signed-in' using errcode = '42501';
  end if;
  if p_reason is null or p_reason not in ('abuse', 'illegal', 'spam', 'other') then
    raise exception 'invalid-reason' using errcode = '22023';
  end if;
  select trip_id, sender_id, text, media_file into v_trip, v_sender, v_text, v_media
    from messages where id = p_message_id;
  -- Message supprimé entre-temps : rien à garder.
  if v_trip is null then
    return;
  end if;
  if not is_trip_member(v_trip) or v_sender = auth.uid() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  insert into message_reports (message_id, trip_id, reported_user_id, reporter_id, reason, message_text, media_file)
  values (p_message_id, v_trip, v_sender, auth.uid(), p_reason, left(v_text, 4000), v_media)
  on conflict (message_id, reporter_id) do nothing;
end;
$$;
revoke all on function report_message(uuid, text) from public, anon;
grant execute on function report_message(uuid, text) to authenticated;

-- --- Supprimer mon compte (exigé par Apple) ------------------------------------------
-- Appelé depuis « Mon compte ». Ce qui est à la personne disparaît ; ce que le groupe partage reste
-- au groupe :
-- * supprimés : sa fiche privée, ses éléments privés, ses cartes postales, montages et goûts,
--   ses photos et vidéos, ses invitations, et les voyages où elle était seule ;
-- * ses listes, albums, événements et billets partagés passent à quelqu'un qui les voyait déjà
--   (créateur du voyage de préférence) ; ses voyages créés passent au participant suivant ;
-- * ses dépenses communes et messages restent (les comptes des autres en dépendent), sous le nom
--   « Compte supprimé », sans téléphone, PayPal, nom ni e-mail ;
-- * enfin son compte de connexion est effacé.
create or replace function delete_my_account() returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  tr record;
  heir uuid;
  t text;
begin
  if me is null then
    raise exception 'not-signed-in';
  end if;
  delete from postcards where owner_id = me;
  delete from montages where owner_id = me;
  delete from trip_interests where owner_id = me;
  delete from ai_requests where user_id = me;
  delete from events_requests where user_id = me;
  delete from media where author_id = me;
  foreach t in array array['checklists', 'albums', 'plan_events', 'tickets', 'expenses'] loop
    execute format('delete from %I where owner_id = $1 and visibility = ''private''', t) using me;
  end loop;
  delete from trip_invites where created_by = me;

  for tr in select v.* from trips v join trip_members m on m.trip_id = v.id where m.user_id = me loop
    select user_id into heir from trip_members
      where trip_id = tr.id and user_id <> me order by position limit 1;
    if heir is null then
      delete from trips where id = tr.id;
      continue;
    end if;
    if tr.created_by = me then
      update trips set created_by = heir where id = tr.id;
    else
      heir := tr.created_by;
    end if;
    foreach t in array array['checklists', 'albums', 'plan_events', 'tickets'] loop
      execute format(
        'update %1$I x
            set owner_id    = h.heir,
                shared_with = array_remove(x.shared_with, h.heir),
                visibility  = case when x.visibility = ''custom''
                                    and cardinality(array_remove(x.shared_with, h.heir)) = 0
                                   then ''private''::visibility else x.visibility end
           from (select id, case when visibility = ''custom'' and not ($2 = any (shared_with))
                                 then shared_with[1] else $2 end as heir
                   from %1$I where trip_id = $3 and owner_id = $1) h
          where x.id = h.id', t)
        using me, heir, tr.id;
    end loop;
    delete from trip_members where trip_id = tr.id and user_id = me;
  end loop;

  delete from profiles where user_id = me;
  delete from daily_counts where who = me;
  update users
     set name = 'Compte supprimé', phone = null, paypal_me = null, last_name = null, email = null
   where id = me;
  delete from auth.users where id = me;
end;
$$;
revoke all on function delete_my_account() from public;
grant execute on function delete_my_account() to authenticated;

-- --- Accès de l'app aux tables -----------------------------------------------------------
-- Écrit ici plutôt que laissé à l'option « Grant API access to new tables automatically » de Supabase
-- (parfois décochée à la création du projet). Ce n'est qu'une porte d'entrée : les règles RLS ci-dessus
-- décident toujours de qui voit et modifie quoi. `feedback` reste en dépôt seul (voir plus haut).
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on
  users, trips, trip_members, checklists, checklist_items, expenses, albums, media, messages,
  subgroups, plan_events, tickets, postcards, montages, montage_clips, trip_interests, profiles,
  sync_deletions, trip_invites
to authenticated;

-- -----------------------------------------------------------------------------
-- Compteur discret : chiffres d'usage, pour la propriétaire du projet seulement
-- -----------------------------------------------------------------------------
-- Uniquement des TOTAUX : aucun nom, aucun message, aucune photo, aucun lieu.
-- Personne ne peut l'appeler depuis l'app (schéma `private`, droits retirés plus bas).
-- À lire dans Supabase > SQL Editor :   select * from private.usage_stats();
-- Pas de « security definer » : la fonction lit avec les droits de qui l'appelle.
create or replace function private.usage_stats()
returns table (indicateur text, valeur bigint)
language sql stable
set search_path = public, pg_temp
as $$
  with activite as (
              select trip_id, created_at as at from expenses
    union all select trip_id, created_at from media
    union all select trip_id, created_at from messages
    union all select trip_id, created_at from plan_events
    union all select trip_id, created_at from tickets
    union all select trip_id, created_at from postcards
    union all select trip_id, created_at from montages
    union all select trip_id, created_at from albums
    union all select trip_id, created_at from checklists
    union all select trip_id, created_at from checklist_items
  ),
  voyage as (
    select t.id, t.created_at, t.start_date, t.end_date,
      (select count(*) from trip_members m where m.trip_id = t.id) as personnes,
      (select max(a.at) from activite a where a.trip_id = t.id) as derniere_activite,
      exists (select 1 from activite a where a.trip_id = t.id and a.at::date >= t.start_date) as utilise_pendant
    from trips t
  )
  select v.indicateur, v.valeur
  from (values
    (1,  'Comptes',                                   (select count(*) from users where not is_simulated)),
    (2,  'Nouveaux comptes (7 derniers jours)',       (select count(*) from users where not is_simulated and created_at > now() - interval '7 days')),
    (3,  'Nouveaux comptes (30 derniers jours)',      (select count(*) from users where not is_simulated and created_at > now() - interval '30 days')),
    (4,  'Voyages créés',                             (select count(*) from voyage)),
    (5,  'Voyages créés (30 derniers jours)',         (select count(*) from voyage where created_at > now() - interval '30 days')),
    (6,  'Voyages à plusieurs (2 personnes ou plus)', (select count(*) from voyage where personnes >= 2)),
    (7,  'Voyages actifs (7 derniers jours)',         (select count(*) from voyage where derniere_activite > now() - interval '7 days')),
    (8,  'Voyages actifs (30 derniers jours)',        (select count(*) from voyage where derniere_activite > now() - interval '30 days')),
    (9,  'Voyages terminés',                          (select count(*) from voyage where end_date < current_date)),
    (10, 'Voyages terminés, utilisés pendant le séjour', (select count(*) from voyage where end_date < current_date and utilise_pendant)),
    (11, 'Avis reçus (30 derniers jours)',            (select count(*) from feedback where created_at > now() - interval '30 days'))
  ) as v(n, indicateur, valeur)
  order by v.n
$$;
revoke all on function private.usage_stats() from public, anon, authenticated;

-- =============================================================================
-- À prévoir au moment du branchement (hors de ce fichier)
-- =============================================================================
-- * Diffusion vers les réseaux sociaux (`canBroadcastMedia`) : elle se fait
--   depuis le téléphone, il n'y a donc pas de règle côté base.

-- =============================================================================
-- Durcissement (19 décembre 2026) : ce qui s'ajoute à toutes les tables
-- =============================================================================
-- Cette partie doit rester à la FIN du fichier : elle parcourt les tables et les fonctions
-- définies plus haut (règles « participants actuels seulement », plafonds, droits).
-- Base déjà installée avant cette date : supabase/mise-a-jour-2026-12-19.sql fait la même chose.

revoke update on trip_members from authenticated;

-- Et le temps réel n'annonce plus du tout les suppressions : l'app les apprend par `sync_deletions`
-- (lue avec les règles RLS).
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime set (publish = 'insert, update');
  end if;
end;
$$;
revoke insert, update on trip_invites from authenticated;

-- Mauvais essais de code, par personne et par heure. Aucune règle de lecture : illisible depuis l'app.
create table if not exists invite_attempts (
  user_id uuid not null,
  hour    timestamptz not null,
  count   integer not null default 0,
  primary key (user_id, hour)
);
alter table invite_attempts enable row level security;
revoke all on invite_attempts from anon, authenticated;

create or replace function private.invite_guard() returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if exists (
    select 1 from invite_attempts a
    where a.user_id = auth.uid() and a.hour = date_trunc('hour', now()) and a.count >= 10
  ) then
    raise exception 'too-many' using errcode = '42501';
  end if;
end;
$$;

create or replace function private.invite_miss() returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  insert into invite_attempts (user_id, hour, count) values (auth.uid(), date_trunc('hour', now()), 1)
  on conflict (user_id, hour) do update set count = invite_attempts.count + 1;
  -- Ménage : les compteurs de plus d'un jour ne servent plus.
  delete from invite_attempts where hour < now() - interval '1 day';
end;
$$;

-- Le code d'invitation du voyage (créé au premier besoin, renouvelé avant d'expirer).
create or replace function create_invite(p_trip_id uuid) returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  v_code text;
  v_bytes bytea;
begin
  if me is null or not private.is_trip_member(p_trip_id, me) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  select i.code into v_code from trip_invites i
   where i.trip_id = p_trip_id and i.expires_at > now() + interval '3 days'
   order by i.expires_at desc limit 1;
  if v_code is not null then
    return v_code;
  end if;
  delete from trip_invites where trip_id = p_trip_id and expires_at <= now();
  for attempt in 1..5 loop
    -- 8 caractères tirés au hasard par le serveur (octets entièrement aléatoires d'un UUID v4).
    v_bytes := uuid_send(gen_random_uuid());
    v_bytes := substring(v_bytes from 1 for 6) || substring(v_bytes from 11 for 2);
    v_code := (
      select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', get_byte(v_bytes, i) % 32 + 1, 1), '' order by i)
      from generate_series(0, 7) as i
    );
    begin
      insert into trip_invites (code, trip_id, created_by) values (v_code, p_trip_id, me);
      return v_code;
    exception when unique_violation then
      null; -- code déjà pris (rarissime) : on en tire un autre
    end;
  end loop;
  raise exception 'no-free-code';
end;
$$;

-- Quelqu'un est retiré par un autre (le créateur) : les codes qu'il connaissait sont annulés,
-- il ne peut donc pas revenir tout seul. L'écran « Inviter » en crée un nouveau à la demande.
create or replace function revoke_invites_after_removal() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is not null and old.user_id <> auth.uid() then
    delete from trip_invites where trip_id = old.trip_id;
  end if;
  return old;
end;
$$;
drop trigger if exists trip_members_revoke_invites on trip_members;
create trigger trip_members_revoke_invites after delete on trip_members
  for each row execute function revoke_invites_after_removal();

-- -----------------------------------------------------------------------------
-- 3. Écrire dans un voyage : participants actuels seulement, jamais d'un voyage à l'autre
-- -----------------------------------------------------------------------------
-- Avant : le propriétaire d'un élément pouvait le lire et le modifier même après avoir quitté le
-- voyage (le repasser en « groupe », ou le déplacer dans un autre voyage en changeant trip_id).
create or replace function keep_trip_id() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  if new.trip_id is distinct from old.trip_id then
    raise exception 'Une ligne ne change jamais de voyage.' using errcode = '42501';
  end if;
  return new;
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array[
    'checklists', 'checklist_items', 'expenses', 'albums', 'media', 'messages', 'subgroups',
    'plan_events', 'tickets', 'postcards', 'montages', 'montage_clips', 'trip_interests'
  ] loop
    -- Règle « restrictive » : elle s'AJOUTE aux règles existantes (il faut passer les deux). Qui a
    -- quitté le voyage n'y lit et n'y écrit plus rien, même ses anciens éléments (il les retrouve
    -- s'il revient ; « Supprimer mon compte » les efface).
    execute format('drop policy if exists %I on %I', t || '_members_only', t);
    execute format('create policy %I on %I as restrictive for all to authenticated
                      using (is_trip_member(trip_id)) with check (is_trip_member(trip_id))', t || '_members_only', t);
    execute format('drop trigger if exists %I on %I', t || '_keep_trip', t);
    execute format('create trigger %I before update on %I for each row execute function keep_trip_id()',
                   t || '_keep_trip', t);
  end loop;
  execute 'drop trigger if exists trip_invites_keep_trip on trip_invites';
  execute 'create trigger trip_invites_keep_trip before update on trip_invites for each row execute function keep_trip_id()';
end;
$$;

-- -----------------------------------------------------------------------------
-- 4. Album : ne pas montrer les photos d'un autre à plus de monde
-- -----------------------------------------------------------------------------
-- Même règle que `setAlbumShare` dans l'app (`needs-author`) : sans elle, il suffisait de copier
-- la photo de quelqu'un dans un album privé puis de partager cet album au groupe.
-- Le partage d'un album ne garde que des participants ACTUELS (les autres sont retirés sans erreur,
-- comme au départ de quelqu'un) : on ne prépare plus un album « pour » une personne sortie du voyage.
create or replace function protect_album_audience() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_added uuid[];
  v_opens boolean;
begin
  -- (a) Seuls des participants actuels restent dans le partage ; plus personne → album privé.
  if new.visibility = 'custom' and exists (
    select 1 from unnest(new.shared_with) as u where not private.is_trip_member(new.trip_id, u)
  ) then
    new.shared_with := array(
      select u from unnest(new.shared_with) with ordinality as s(u, n)
      where private.is_trip_member(new.trip_id, u) order by n);
    if cardinality(new.shared_with) = 0 then
      new.visibility := 'private';
    end if;
  end if;
  if tg_op = 'INSERT' or auth.uid() is null
     or (new.visibility, new.shared_with) is not distinct from (old.visibility, old.shared_with) then
    return new;
  end if;
  v_opens := new.visibility = 'group' and old.visibility <> 'group';
  v_added := array(
    select unnest(private.audience(new.owner_id, new.visibility, new.shared_with, new.trip_id))
    except
    select unnest(private.audience(old.owner_id, old.visibility, old.shared_with, old.trip_id))
  );
  if exists (
    select 1 from media x
    where x.album_id = new.id and x.author_id <> auth.uid()
      and (v_opens or exists (select 1 from unnest(v_added) as a where a <> x.author_id))
  ) then
    raise exception 'Seul l''auteur d''un média peut le montrer à plus de monde.' using errcode = '42501';
  end if;
  return new;
end;
$$;
drop trigger if exists albums_protect_audience on albums;
create trigger albums_protect_audience before insert or update on albums
  for each row execute function protect_album_audience();

-- -----------------------------------------------------------------------------
-- 5. « Dé-partager » pour de vrai, et montrer le contenu d'un élément partagé après coup
-- -----------------------------------------------------------------------------
-- Les téléphones lisent « ce qui a changé depuis ma dernière visite ». Une ligne que l'on ne voit
-- plus ne « change » pas pour eux : sans ceci, un album repassé en privé restait sur le téléphone
-- des autres. On écrit donc une trace de suppression pour ceux qui PERDENT l'accès (leur téléphone
-- efface sa copie), et on redate le contenu (photos, lignes de liste) quand quelqu'un GAGNE l'accès.
-- 20 000 traces de ce genre par personne et par jour (retirer le partage d'un album de 2 000 photos = 2 001).
create or replace function share_changed() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_old uuid[];
  v_new uuid[];
  v_lost uuid[];
  v_gained boolean;
  v_traces bigint := 1;
begin
  if (new.owner_id, new.visibility, new.shared_with) is not distinct from (old.owner_id, old.visibility, old.shared_with) then
    return null;
  end if;
  v_old := private.audience(old.owner_id, old.visibility, old.shared_with, old.trip_id);
  v_new := private.audience(new.owner_id, new.visibility, new.shared_with, new.trip_id);
  v_lost := array(select unnest(v_old) except select unnest(v_new));
  v_gained := exists (select unnest(v_new) except select unnest(v_old));
  if cardinality(v_lost) > 0 then
    if tg_table_name = 'albums' then
      v_traces := v_traces + (select count(*) from media x where x.album_id = new.id);
    elsif tg_table_name = 'checklists' then
      v_traces := v_traces + (select count(*) from checklist_items x where x.checklist_id = new.id);
    end if;
    if auth.uid() is not null and private.bump('traces', auth.uid(), v_traces) > 20000 then
      raise exception 'Trop de changements de partage aujourd''hui. Réessayez demain.' using errcode = 'PT429';
    end if;
    insert into sync_deletions (table_name, row_id, trip_id, audience)
    values (tg_table_name, new.id, new.trip_id, v_lost);
    if tg_table_name = 'albums' then
      insert into sync_deletions (table_name, row_id, trip_id, audience)
      select 'media', x.id, x.trip_id, v_lost from media x where x.album_id = new.id;
    elsif tg_table_name = 'checklists' then
      insert into sync_deletions (table_name, row_id, trip_id, audience)
      select 'checklist_items', x.id, x.trip_id, v_lost from checklist_items x where x.checklist_id = new.id;
    end if;
  end if;
  if v_gained then
    if tg_table_name = 'albums' then
      update media set synced_at = clock_timestamp() where album_id = new.id;
    elsif tg_table_name = 'checklists' then
      update checklist_items set synced_at = clock_timestamp() where checklist_id = new.id;
    end if;
  end if;
  return null;
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array[
    'checklists', 'albums', 'plan_events', 'tickets', 'postcards', 'montages', 'trip_interests', 'expenses'
  ] loop
    execute format('drop trigger if exists %I on %I', t || '_share_changed', t);
    execute format('create trigger %I after update on %I for each row execute function share_changed()',
                   t || '_share_changed', t);
  end loop;
end;
$$;

-- -----------------------------------------------------------------------------
-- 8. Plafonds (une seule personne ne doit pas pouvoir remplir la base ni la facture)
-- -----------------------------------------------------------------------------
-- Compteurs du jour (22 décembre 2026 ; base déjà installée : supabase/mise-a-jour-2026-12-22.sql).
-- Une ligne par compteur, par personne (ou par voyage) et par jour. Seulement des NOMBRES, gardés
-- 7 jours. Aucune règle de lecture : illisible et inécrivable depuis l'app.
create table if not exists daily_counts (
  kind  text not null,
  who   uuid not null,
  day   date not null default current_date,
  count bigint not null default 0,
  primary key (kind, who, day)
);
create index if not exists daily_counts_day_idx on daily_counts (day);
alter table daily_counts enable row level security;
revoke all on daily_counts from public, anon, authenticated;

-- Ménage : compteurs de plus de 7 jours, traces de suppression de plus d'UN AN.
-- Pourquoi un an et pas 90 jours : un téléphone resté éteint plus longtemps que ce délai ne reçoit
-- plus l'ordre d'effacer ce qui a été supprimé (ou retiré du partage) entre-temps, et l'app actuelle
-- ne sait pas « tout relire ». Un an laisse cette marge ; les plafonds bornent la taille de la table.
create or replace function private.purge_old_traces() returns void
language sql security definer set search_path = public, pg_temp as $$
  delete from public.sync_deletions where deleted_at < now() - interval '365 days';
  delete from public.daily_counts where day < current_date - 7;
$$;

-- Ajoute `p_by` au compteur et renvoie le total du jour. Si la demande est refusée ensuite (erreur),
-- l'ajout est annulé avec elle : seul ce qui est accepté compte.
create or replace function private.bump(p_kind text, p_who uuid, p_by bigint default 1) returns bigint
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_count bigint;
  v_first boolean;
begin
  insert into daily_counts as c (kind, who, day, count) values (p_kind, p_who, current_date, p_by)
  on conflict (kind, who, day) do update set count = c.count + excluded.count
  returning c.count, (c.xmax = 0) into v_count, v_first;
  -- Premier passage du jour pour ce compteur : on en profite pour faire le ménage.
  if v_first then
    perform private.purge_old_traces();
  end if;
  return v_count;
end;
$$;

-- Créations par personne et par jour, puis par voyage et par jour (les deux nombres sont donnés à
-- la pose du déclencheur). Larges pour un usage normal, bloquants pour un robot. Au-delà : refus
-- avec le code PT429 (« trop de demandes ») ; l'app garde le changement et réessaie plus tard.
create or replace function limit_daily_inserts() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    return new;
  end if;
  -- Réglages d'un film : renvoyés en bloc à chaque enregistrement, seuls les NOUVEAUX comptent.
  if tg_table_name = 'montage_clips' then
    if exists (select 1 from montage_clips c where c.montage_id = new.montage_id and c.media_id = new.media_id) then
      return new;
    end if;
  end if;
  if private.bump(tg_table_name, me) > tg_argv[0]::bigint then
    raise exception 'Trop d''ajouts aujourd''hui (%). Réessayez demain.', tg_table_name using errcode = 'PT429';
  end if;
  if tg_table_name <> 'trips' then
    if private.bump(tg_table_name || '/trip', new.trip_id) > tg_argv[1]::bigint then
      raise exception 'Trop d''ajouts dans ce voyage aujourd''hui (%). Réessayez demain.', tg_table_name
        using errcode = 'PT429';
    end if;
  end if;
  return new;
end;
$$;

do $$
declare
  cap record;
begin
  for cap in
    select * from (values
      ('trips', 50, 0),
      ('messages', 2000, 10000), ('media', 2000, 10000), ('checklist_items', 2000, 10000),
      ('montage_clips', 5000, 25000),
      ('checklists', 500, 5000), ('expenses', 500, 5000), ('albums', 500, 5000), ('subgroups', 500, 5000),
      ('plan_events', 500, 5000), ('tickets', 500, 5000), ('postcards', 500, 5000), ('montages', 500, 5000)
    ) as v(tbl, per_person, per_trip)
  loop
    execute format('drop trigger if exists %I on %I', cap.tbl || '_daily_cap', cap.tbl);
    execute format('create trigger %I before insert on %I for each row execute function limit_daily_inserts(%s, %s)',
                   cap.tbl || '_daily_cap', cap.tbl, cap.per_person, cap.per_trip);
  end loop;
end;
$$;

-- Fichiers : 3 000 dépôts par personne et par jour, 15 000 par voyage et par jour (un import de
-- 500 photos = 1 000 fichiers avec les vignettes). Compté à la pose du fichier, quel que soit le
-- chemin pris par le service de stockage. Ce plafond limite le NOMBRE, pas le poids total.
create or replace function private.limit_files() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_who uuid;
  v_trip uuid;
begin
  if new.bucket_id is distinct from 'escale' then
    return new;
  end if;
  begin
    v_who := coalesce(nullif(new.owner_id, '')::uuid, auth.uid());
  exception when others then
    v_who := auth.uid();
  end;
  if v_who is null then
    return new;
  end if;
  if private.bump('files', v_who) > 3000 then
    raise exception 'Trop de fichiers envoyés aujourd''hui. Réessayez demain.' using errcode = 'PT429';
  end if;
  v_trip := public.trip_of_file(new.name);
  if v_trip is not null and private.bump('files/trip', v_trip) > 15000 then
    raise exception 'Trop de fichiers envoyés dans ce voyage aujourd''hui. Réessayez demain.' using errcode = 'PT429';
  end if;
  return new;
end;
$$;

do $$
begin
  if to_regclass('storage.objects') is not null then
    begin
      drop trigger if exists escale_files_daily_cap on storage.objects;
      create trigger escale_files_daily_cap before insert on storage.objects
        for each row execute function private.limit_files();
    exception when insufficient_privilege then
      raise warning 'Plafond de fichiers NON posé : ce rôle ne peut pas créer de déclencheur sur storage.objects.';
    end;
  end if;
end;
$$;

-- Une ligne ne dépasse pas 256 Ko (texte, réglages, listes compris). Les fichiers n'y sont pas.
-- En plus : les GROSSES lignes (plus de 4 Ko) comptent dans un volume de 10 Mo par personne et par
-- jour. Seule la CROISSANCE compte : cocher « lu » sur le long message d'un autre ne coûte presque rien.
create or replace function limit_row_size() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  v_size integer := octet_length(to_jsonb(new)::text);
  v_more integer;
begin
  if v_size > 262144 then
    raise exception 'Ligne trop volumineuse.' using errcode = '22001';
  end if;
  if me is not null and v_size > 4096 then
    v_more := v_size - case when tg_op = 'UPDATE' then octet_length(to_jsonb(old)::text) else 0 end;
    if v_more > 0 and private.bump('volume', me, v_more) > 10485760 then
      raise exception 'Trop de données envoyées aujourd''hui. Réessayez demain.' using errcode = 'PT429';
    end if;
  end if;
  return new;
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array[
    'users', 'trips', 'profiles', 'checklists', 'checklist_items', 'expenses', 'albums', 'media', 'messages',
    'subgroups', 'plan_events', 'tickets', 'postcards', 'montages', 'montage_clips', 'trip_interests'
  ] loop
    execute format('drop trigger if exists %I on %I', t || '_row_size', t);
    execute format('create trigger %I before insert or update on %I for each row execute function limit_row_size()',
                   t || '_row_size', t);
  end loop;
end;
$$;

-- Avis anonymes : 300 par jour au plus pour les visiteurs sans compte (au-delà, on refuse plutôt que
-- de laisser un robot remplir la base) ; à part, 10 par personne connectée et 300 pour toutes : un
-- robot ne ferme plus la boîte à avis aux vraies personnes. La date est toujours celle du serveur.
create or replace function limit_feedback() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
begin
  new.created_at := now();
  if me is null or coalesce(current_setting('role', true), '') = 'anon' then
    if not private.use_daily_quota('feedback_anon', 300) then
      raise exception 'Trop d''avis aujourd''hui.' using errcode = '42501';
    end if;
  elsif private.bump('feedback', me) > 10 or not private.use_daily_quota('feedback_users', 300) then
    raise exception 'Trop d''avis aujourd''hui.' using errcode = '42501';
  end if;
  return new;
end;
$$;
drop trigger if exists feedback_limit on feedback;
create trigger feedback_limit before insert on feedback
  for each row execute function limit_feedback();
create index if not exists feedback_created_idx on feedback (created_at);

-- IA et événements : en plus de la limite par personne, un plafond par jour pour TOUTE l'app
-- (des centaines de comptes créés exprès ne font pas grimper la facture du propriétaire).
create table if not exists daily_quotas (
  kind  text not null,
  day   date not null default current_date,
  count integer not null default 0,
  primary key (kind, day)
);
alter table daily_quotas enable row level security;
revoke all on daily_quotas from anon, authenticated;

create or replace function private.use_daily_quota(p_kind text, p_max integer) returns boolean
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  used integer;
begin
  insert into daily_quotas (kind, day, count) values (p_kind, current_date, 1)
  on conflict (kind, day) do update set count = daily_quotas.count + 1
  returning count into used;
  delete from daily_quotas where day < current_date - 30;
  return used <= p_max;
end;
$$;

-- -----------------------------------------------------------------------------
-- 9. Droits : le strict nécessaire
-- -----------------------------------------------------------------------------
-- Visiteur sans compte (`anon`) : rien, sauf déposer un avis. Personne connectée : lire et écrire
-- les tables de l'app (les règles RLS décident du reste), jamais vider une table ni y poser un
-- déclencheur. Les fonctions ne sont appelables que par une personne connectée, et seulement
-- celles dont l'app (ou une règle RLS) a besoin.
do $$
declare
  fn record;
  pol record;
begin
  revoke all on all tables in schema public from anon;
  grant insert (id, mood, message, app_version, platform) on feedback to anon;
  revoke truncate, references, trigger on all tables in schema public from authenticated;
  if current_setting('server_version_num')::integer >= 170000 then
    execute 'revoke maintain on all tables in schema public from anon, authenticated';
  end if;
  revoke all on all sequences in schema public from anon, authenticated;
  revoke insert, update, delete on sync_deletions from authenticated;
  revoke all on ai_requests, events_requests, message_reports, invite_attempts, daily_quotas from anon, authenticated;
  -- Tables créées plus tard : aucun droit d'office.
  alter default privileges in schema public revoke all on tables from anon, authenticated;
  alter default privileges in schema public revoke all on sequences from anon, authenticated;
  alter default privileges in schema public revoke all on functions from anon, authenticated;
  -- Fonctions créées plus tard, dans TOUS les schémas : rien non plus pour « tout le monde » (PUBLIC),
  -- sinon une nouvelle fonction resterait exécutable par le visiteur sans compte. (Une extension
  -- installée plus tard par ce rôle demandera donc un `grant execute` explicite.)
  alter default privileges revoke execute on functions from public;

  -- Toutes les fonctions (hors extensions) : fermées à tous, `search_path` fixé.
  for fn in
    select pr.oid::regprocedure as sig
    from pg_proc pr join pg_namespace n on n.oid = pr.pronamespace
    where n.nspname in ('public', 'private') and pr.prokind = 'f'
      and not exists (select 1 from pg_depend d where d.objid = pr.oid and d.deptype = 'e')
  loop
    execute format('revoke all on function %s from public, anon, authenticated', fn.sig);
    execute format('alter function %s set search_path = public, pg_temp', fn.sig);
  end loop;

  -- Les règles RLS s'adressent aux personnes connectées (et non à « tout le monde »).
  for pol in
    select policyname, tablename from pg_policies
    where schemaname = 'public' and roles = '{public}'
  loop
    execute format('alter policy %I on %I to authenticated', pol.policyname, pol.tablename);
  end loop;
end;
$$;

-- Utilisées par les règles RLS et les contraintes : la personne connectée doit pouvoir les exécuter.
grant execute on function
  is_trip_member(uuid, uuid), can_view(uuid, visibility, uuid[], uuid, uuid), can_manage(uuid, uuid),
  can_contribute(uuid, visibility, uuid[], uuid, uuid), shares_a_trip_with(uuid, uuid),
  all_trip_members(uuid, uuid[]), can_target_subgroup(uuid, uuid),
  share_is_normalized(uuid, visibility, uuid[]), expense_shares_valid(bigint, jsonb),
  trip_of_file(text), can_read_trip_file(text)
to authenticated, service_role;
-- Les fonctions de `private` restent fermées à l'app (celles de `public` ci-dessus tournent avec les
-- droits du propriétaire et les appellent pour elle).
grant execute on function private.is_trip_member(uuid, uuid), private.shares_a_trip_with(uuid, uuid) to service_role;

-- Appelées par l'app (chacune vérifie elle-même qui appelle).
grant execute on function
  create_invite(uuid), invite_preview(text), join_trip(text, text),
  set_media_favorite(uuid, boolean), toggle_media_favorite(uuid), copy_media(uuid, uuid),
  set_my_message_marks(uuid, text[], boolean), toggle_message_reaction(uuid, text), mark_trip_messages_read(uuid),
  report_message(uuid, text), use_ai_credit(uuid), use_events_credit(uuid), delete_my_account(), my_files(),
  my_orphan_files()
to authenticated, service_role;

-- L'API relit la liste des fonctions (sinon `create_invite` resterait inconnue quelques minutes).
notify pgrst, 'reload schema';

-- [chiffrement:debut] — même texte dans mise-a-jour-2026-12-25.sql
-- -----------------------------------------------------------------------------
-- Chiffrement de bout en bout (src/domain/sealing.ts, docs/CHIFFREMENT-BOUT-EN-BOUT.md)
-- -----------------------------------------------------------------------------
-- Dans une ligne chiffrée, `sealed` porte le contenu et les autres colonnes une valeur neutre.
do $$
declare
  t text;
begin
  foreach t in array array[
    'users', 'profiles', 'trips', 'expenses', 'subgroups', 'checklists', 'checklist_items', 'tickets', 'plan_events',
    'albums', 'media', 'messages', 'postcards', 'montages', 'montage_clips', 'trip_interests'
  ] loop
    execute format('alter table %I add column if not exists sealed text', t);
    execute format('alter table %I drop constraint if exists %I', t, t || '_sealed_format');
    execute format('alter table %I add constraint %I check (sealed is null or (left(sealed, 4) = ''bg2:'' and length(sealed) <= 360000))',
                   t, t || '_sealed_format');
  end loop;
end;
$$;

-- L'app pose cette question avant de chiffrer : une base pas encore à jour n'a pas cette fonction.
create or replace function sealing_version() returns integer
language sql immutable set search_path = public, pg_temp as $$ select 1; $$;

-- Un voyage chiffré le reste, et n'accepte que des lignes chiffrées (une vieille version de l'app, ou un
-- outil, n'y écrit donc rien en clair). Vaut aussi pour les écritures faites par la base elle-même.
-- Une modification qui garde le même contenu chiffré ne peut toucher qu'aux colonnes données au déclencheur
-- (accès, réactions, « lu »… : `unsealedWritable`, src/domain/sealing.ts). Et personne ne peut « fermer » un
-- voyage en clair avec un contenu illisible.
create or replace function require_sealed() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  trip_sealed boolean;
begin
  if tg_op = 'UPDATE' and old.sealed is not null and new.sealed is not distinct from old.sealed then
    if (to_jsonb(new) - tg_argv) is distinct from (to_jsonb(old) - tg_argv) then
      raise exception 'sealed-required' using errcode = '42501';
    end if;
    return new;
  end if;
  if tg_table_name = 'trips' then
    if tg_op = 'UPDATE' and (old.sealed is null) <> (new.sealed is null) then
      raise exception 'sealed-required' using errcode = '42501';
    end if;
    return new;
  end if;
  select t.sealed is not null into trip_sealed from trips t where t.id = new.trip_id;
  if trip_sealed is not null and trip_sealed <> (new.sealed is not null) then
    raise exception 'sealed-required' using errcode = '42501';
  end if;
  return new;
end;
$$;

do $$
declare
  t text;
  free text;
begin
  for t, free in values
    ('trips', 'id created_at updated_at synced_at created_by mobility planned_guests'),
    ('expenses', 'id created_at updated_at synced_at trip_id owner_id visibility shared_with'),
    ('subgroups', 'id created_at updated_at synced_at trip_id created_by member_ids'),
    ('checklists', 'id created_at updated_at synced_at trip_id owner_id visibility shared_with'),
    ('checklist_items', 'id created_at updated_at synced_at trip_id'),
    ('tickets', 'id created_at updated_at synced_at trip_id owner_id visibility shared_with plan_event_id'),
    ('plan_events', 'id created_at updated_at synced_at trip_id owner_id visibility shared_with ticket_id attendee_mode attendee_subgroup_id attendee_ids'),
    ('albums', 'id created_at updated_at synced_at trip_id owner_id visibility shared_with cover_media_id'),
    ('media', 'id created_at updated_at synced_at trip_id favorite_by'),
    ('messages', 'id created_at updated_at synced_at trip_id reply_to_id reactions read_by status'),
    ('postcards', 'id created_at updated_at synced_at trip_id owner_id visibility shared_with'),
    ('montages', 'id created_at updated_at synced_at trip_id owner_id visibility shared_with media_ids'),
    ('montage_clips', 'montage_id media_id trip_id owner_id'),
    ('trip_interests', 'id created_at updated_at synced_at trip_id owner_id visibility shared_with')
  loop
    execute format('drop trigger if exists %I on %I', t || '_require_sealed', t);
    -- Le nom commence par « zz » : il passe après les déclencheurs qui règlent les autres colonnes.
    execute format('drop trigger if exists %I on %I', 'zz_' || t || '_require_sealed', t);
    execute format('create trigger %I before insert or update on %I for each row execute function require_sealed(%s)',
                   'zz_' || t || '_require_sealed', t,
                   (select string_agg(quote_literal(c), ', ') from unnest(string_to_array(free, ' ')) c));
  end loop;
end;
$$;

-- --- Coordonnées d'une personne, chiffrées avec la clé de chaque voyage ---------------------
-- Lues par les participants du voyage, écrites par la personne seule. Part avec elle quand elle quitte
-- le voyage (clé étrangère vers `trip_members`).
create table if not exists trip_cards (
  trip_id    uuid not null references trips (id) on delete cascade,
  user_id    uuid not null references users (id) on delete cascade,
  sealed     text not null check (left(sealed, 4) = 'bg2:' and length(sealed) <= 8000),
  updated_at timestamptz not null default now(),
  primary key (trip_id, user_id),
  foreign key (trip_id, user_id) references trip_members (trip_id, user_id) on delete cascade
);
create index if not exists trip_cards_user_idx on trip_cards (user_id);
alter table trip_cards enable row level security;
drop policy if exists trip_cards_select on trip_cards;
create policy trip_cards_select on trip_cards for select to authenticated using (is_trip_member(trip_id));
drop policy if exists trip_cards_insert on trip_cards;
create policy trip_cards_insert on trip_cards for insert to authenticated
  with check (user_id = auth.uid() and is_trip_member(trip_id));
drop policy if exists trip_cards_update on trip_cards;
create policy trip_cards_update on trip_cards for update to authenticated
  using (user_id = auth.uid() and is_trip_member(trip_id)) with check (user_id = auth.uid() and is_trip_member(trip_id));
drop trigger if exists trip_cards_keep_trip on trip_cards;
create trigger trip_cards_keep_trip before update on trip_cards for each row execute function keep_trip_id();
drop trigger if exists trip_cards_updated_at on trip_cards;
create trigger trip_cards_updated_at before update on trip_cards for each row execute function set_updated_at();
drop trigger if exists trip_cards_row_size on trip_cards;
create trigger trip_cards_row_size before insert or update on trip_cards for each row execute function limit_row_size();
revoke all on trip_cards from public, anon, authenticated;
grant select, insert, update on trip_cards to authenticated;

-- --- Trousseau ----------------------------------------------------------------------------
-- Les clés des voyages d'une personne, chiffrées par son code de secours (que la base ne connaît pas).
-- `version` : deux téléphones ne s'effacent pas l'un l'autre, chacun dit quelle version il a lue.
-- Relié au COMPTE : le trousseau est créé à la première connexion, avant même la fiche de la personne.
create table if not exists keyrings (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  sealed     text not null check (left(sealed, 4) = 'bg2:' and length(sealed) <= 200000),
  version    integer not null default 1,
  updated_at timestamptz not null default now()
);
alter table keyrings enable row level security;
drop policy if exists keyrings_select on keyrings;
create policy keyrings_select on keyrings for select to authenticated using (user_id = auth.uid());
revoke all on keyrings from public, anon, authenticated;
grant select on keyrings to authenticated;

-- Enregistre le trousseau si personne ne l'a changé depuis la version lue (0 : il n'y en avait pas).
-- Renvoie `false` sinon : le téléphone relit, réunit les clés, et recommence.
create or replace function store_keyring(p_sealed text, p_version integer) returns boolean
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'not-signed-in' using errcode = '42501';
  end if;
  if private.bump('keyring', me) > 500 then
    raise exception 'too-many' using errcode = 'PT429';
  end if;
  if p_version = 0 then
    insert into keyrings (user_id, sealed) values (me, p_sealed) on conflict do nothing;
  else
    update keyrings set sealed = p_sealed, version = version + 1, updated_at = now()
     where user_id = me and version = p_version;
  end if;
  return found;
end;
$$;

-- --- Fonctions existantes, adaptées -------------------------------------------------------
-- Aperçu d'une invitation : renvoie aussi le contenu chiffré, que seul le lien complet permet de lire.
drop function if exists invite_preview(text);
create function invite_preview(p_code text)
returns table (trip_id uuid, name text, destination text, start_date date, end_date date, member_count integer,
               planned_guests jsonb, sealed text)
language plpgsql security definer set search_path = public, pg_temp as $$
#variable_conflict use_column
declare
  v_trip uuid;
begin
  if auth.uid() is null then
    return;
  end if;
  perform private.invite_guard();
  select i.trip_id into v_trip from trip_invites i
   where i.code = upper(btrim(p_code)) and i.expires_at > now();
  if v_trip is null then
    perform private.invite_miss();
    return;
  end if;
  return query
    select t.id, t.name, t.destination, t.start_date, t.end_date,
           (select count(*)::integer from trip_members m where m.trip_id = t.id),
           t.planned_guests, t.sealed
    from trips t where t.id = v_trip;
end;
$$;

-- Signaler un message chiffré : la base ne peut pas en copier le texte, la personne qui signale le joint
-- (et la clé du seul fichier du message). `from_reporter` : c'est SA parole, pas une copie vérifiée.
alter table message_reports add column if not exists from_reporter boolean not null default false;
alter table message_reports add column if not exists media_key text check (media_key is null or length(media_key) = 43);
create or replace function report_sealed_message(p_message_id uuid, p_reason text, p_text text, p_media_key text default null)
returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_trip uuid;
  v_sender uuid;
  v_media text;
  v_sealed text;
begin
  if auth.uid() is null then
    raise exception 'not-signed-in' using errcode = '42501';
  end if;
  if p_reason is null or p_reason not in ('abuse', 'illegal', 'spam', 'other') then
    raise exception 'invalid-reason' using errcode = '22023';
  end if;
  select trip_id, sender_id, media_file, sealed into v_trip, v_sender, v_media, v_sealed from messages where id = p_message_id;
  if v_trip is null then
    return;
  end if;
  if not private.is_trip_member(v_trip, auth.uid()) or v_sender = auth.uid() or v_sealed is null then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  insert into message_reports
    (message_id, trip_id, reported_user_id, reporter_id, reason, message_text, media_file, media_key, from_reporter)
  values (p_message_id, v_trip, v_sender, auth.uid(), p_reason, left(coalesce(p_text, ''), 4000), v_media,
          case when v_media is not null then p_media_key end, true)
  on conflict (message_id, reporter_id) do nothing;
end;
$$;

-- Compte supprimé : son trousseau, ses coordonnées chiffrées et le contenu chiffré de sa fiche partent aussi.
create or replace function private.forget_keys() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  delete from public.keyrings where user_id = old.id;
  delete from public.trip_cards where user_id = old.id;
  update public.users set sealed = null where id = old.id;
  return old;
end;
$$;
drop trigger if exists users_forget_keys on auth.users;
create trigger users_forget_keys before delete on auth.users for each row execute function private.forget_keys();

-- Taille d'une ligne : un contenu chiffré prend un tiers de place en plus, donc 384 Ko au lieu de 256.
create or replace function limit_row_size() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  v_row jsonb := to_jsonb(new);
  v_size integer := octet_length(v_row::text);
  v_more integer;
begin
  if v_size > (case when v_row ->> 'sealed' is null then 262144 else 393216 end) then
    raise exception 'Ligne trop volumineuse.' using errcode = '22001';
  end if;
  if me is not null and v_size > 4096 then
    v_more := v_size - case when tg_op = 'UPDATE' then octet_length(to_jsonb(old)::text) else 0 end;
    if v_more > 0 and private.bump('volume', me, v_more) > 14680064 then
      raise exception 'Trop de données envoyées aujourd''hui. Réessayez demain.' using errcode = 'PT429';
    end if;
  end if;
  return new;
end;
$$;

-- Compteur discret : les dates d'un voyage chiffré ne sont connues que des téléphones, on ne le compte
-- donc pas dans « terminés » (les autres totaux ne changent pas).
create or replace function private.usage_stats()
returns table (indicateur text, valeur bigint)
language sql stable
set search_path = public, pg_temp
as $$
  with activite as (
              select trip_id, created_at as at from expenses
    union all select trip_id, created_at from media
    union all select trip_id, created_at from messages
    union all select trip_id, created_at from plan_events
    union all select trip_id, created_at from tickets
    union all select trip_id, created_at from postcards
    union all select trip_id, created_at from montages
    union all select trip_id, created_at from albums
    union all select trip_id, created_at from checklists
    union all select trip_id, created_at from checklist_items
  ),
  voyage as (
    select t.id, t.created_at, t.start_date, t.end_date,
      (select count(*) from trip_members m where m.trip_id = t.id) as personnes,
      (select max(a.at) from activite a where a.trip_id = t.id) as derniere_activite,
      t.sealed is null and exists (select 1 from activite a where a.trip_id = t.id and a.at::date >= t.start_date) as utilise_pendant,
      t.sealed is not null as chiffre
    from trips t
  )
  select v.indicateur, v.valeur
  from (values
    (1,  'Comptes',                                   (select count(*) from users where not is_simulated)),
    (2,  'Nouveaux comptes (7 derniers jours)',       (select count(*) from users where not is_simulated and created_at > now() - interval '7 days')),
    (3,  'Nouveaux comptes (30 derniers jours)',      (select count(*) from users where not is_simulated and created_at > now() - interval '30 days')),
    (4,  'Voyages créés',                             (select count(*) from voyage)),
    (5,  'Voyages créés (30 derniers jours)',         (select count(*) from voyage where created_at > now() - interval '30 days')),
    (6,  'Voyages à plusieurs (2 personnes ou plus)', (select count(*) from voyage where personnes >= 2)),
    (7,  'Voyages actifs (7 derniers jours)',         (select count(*) from voyage where derniere_activite > now() - interval '7 days')),
    (8,  'Voyages actifs (30 derniers jours)',        (select count(*) from voyage where derniere_activite > now() - interval '30 days')),
    (9,  'Voyages terminés',                          (select count(*) from voyage where not chiffre and end_date < current_date)),
    (10, 'Voyages terminés, utilisés pendant le séjour', (select count(*) from voyage where not chiffre and end_date < current_date and utilise_pendant)),
    (11, 'Avis reçus (30 derniers jours)',            (select count(*) from feedback where created_at > now() - interval '30 days'))
  ) as v(n, indicateur, valeur)
  order by v.n
$$;
revoke all on function private.usage_stats() from public, anon, authenticated;

-- Droits : tout fermé, puis le strict nécessaire (comme pour les autres fonctions).
revoke all on function sealing_version(), require_sealed(), store_keyring(text, integer), invite_preview(text),
  report_sealed_message(uuid, text, text, text), limit_row_size(), private.forget_keys()
from public, anon, authenticated;
grant execute on function sealing_version(), store_keyring(text, integer), invite_preview(text),
  report_sealed_message(uuid, text, text, text)
to authenticated, service_role;

notify pgrst, 'reload schema';
-- [chiffrement:fin]

-- [cles:debut] — même texte à la fin de schema.sql
-- -----------------------------------------------------------------------------
-- Nouvelle clé quand quelqu'un part, liens plus courts, appareils connectés
-- -----------------------------------------------------------------------------
-- --- Invitations : 7 jours au lieu de 30, et annulées à CHAQUE départ -----------------------
alter table trip_invites alter column expires_at set default (now() + interval '7 days');

create or replace function create_invite(p_trip_id uuid) returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  v_code text;
  v_bytes bytea;
begin
  if me is null or not private.is_trip_member(p_trip_id, me) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  select i.code into v_code from trip_invites i
   where i.trip_id = p_trip_id and i.expires_at > now() + interval '2 days'
   order by i.expires_at desc limit 1;
  if v_code is not null then
    return v_code;
  end if;
  delete from trip_invites where trip_id = p_trip_id and expires_at <= now();
  for attempt in 1..5 loop
    -- 8 caractères tirés au hasard par le serveur (octets entièrement aléatoires d'un UUID v4).
    v_bytes := uuid_send(gen_random_uuid());
    v_bytes := substring(v_bytes from 1 for 6) || substring(v_bytes from 11 for 2);
    v_code := (
      select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', get_byte(v_bytes, i) % 32 + 1, 1), '' order by i)
      from generate_series(0, 7) as i
    );
    begin
      insert into trip_invites (code, trip_id, created_by) values (v_code, p_trip_id, me);
      return v_code;
    exception when unique_violation then
      null; -- code déjà pris (rarissime) : on en tire un autre
    end;
  end loop;
  raise exception 'no-free-code';
end;
$$;

-- --- Clés d'un voyage chiffré ----------------------------------------------------------------
-- La base ne connaît AUCUNE clé. Elle compte les changements (`epoch`) et dit s'il en faut un (`due`).
create table if not exists trip_key_state (
  trip_id uuid primary key references trips (id) on delete cascade,
  epoch   integer not null default 0,
  due     boolean not null default false
);
-- `previous` : la clé d'avant, fermée par la nouvelle (un nouveau venu lit ainsi aussi les anciennes lignes).
create table if not exists trip_keys (
  trip_id    uuid not null references trips (id) on delete cascade,
  epoch      integer not null check (epoch > 0),
  previous   text not null check (left(previous, 4) = 'bg2:' and length(previous) <= 1000),
  created_at timestamptz not null default now(),
  primary key (trip_id, epoch)
);
-- La nouvelle clé, dans une enveloppe par personne. Part avec elle quand elle quitte le voyage.
create table if not exists trip_key_boxes (
  trip_id uuid not null,
  epoch   integer not null,
  user_id uuid not null,
  box     text not null check (left(box, 4) = 'bg2:' and length(box) <= 2000),
  primary key (trip_id, epoch, user_id),
  foreign key (trip_id, epoch) references trip_keys (trip_id, epoch) on delete cascade,
  foreign key (trip_id, user_id) references trip_members (trip_id, user_id) on delete cascade
);
create index if not exists trip_key_boxes_member_idx on trip_key_boxes (trip_id, user_id);
alter table trip_key_state enable row level security;
alter table trip_keys enable row level security;
alter table trip_key_boxes enable row level security;
drop policy if exists trip_key_state_select on trip_key_state;
create policy trip_key_state_select on trip_key_state for select to authenticated using (is_trip_member(trip_id));
drop policy if exists trip_keys_select on trip_keys;
create policy trip_keys_select on trip_keys for select to authenticated using (is_trip_member(trip_id));
drop policy if exists trip_key_boxes_select on trip_key_boxes;
create policy trip_key_boxes_select on trip_key_boxes for select to authenticated
  using (user_id = auth.uid() and is_trip_member(trip_id));
revoke all on trip_key_state, trip_keys, trip_key_boxes from public, anon, authenticated;
grant select on trip_key_state, trip_keys, trip_key_boxes to authenticated;

-- Quelqu'un part (de lui-même, retiré, ou compte supprimé) : les liens d'invitation qu'il connaissait sont
-- annulés, et un voyage chiffré demande une nouvelle clé.
create or replace function revoke_invites_after_removal() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  delete from trip_invites where trip_id = old.trip_id;
  insert into trip_key_state (trip_id, due)
    select t.id, true from trips t where t.id = old.trip_id and t.sealed is not null
  on conflict (trip_id) do update set due = true;
  return old;
end;
$$;

-- Change la clé. Le créateur seul (il ne peut pas quitter son voyage) ; s'il a supprimé son compte, un participant.
-- `p_epoch` : le numéro que le téléphone a lu ; `false` si un autre téléphone est passé avant.
-- Il faut une enveloppe pour CHAQUE participant du moment, et pour personne d'autre.
create or replace function rotate_trip_key(p_trip_id uuid, p_epoch integer, p_previous text, p_boxes jsonb) returns boolean
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  v_creator uuid;
  v_sealed text;
  v_state trip_key_state;
begin
  if me is null or not private.is_trip_member(p_trip_id, me) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  -- Verrou : une entrée dans le voyage en même temps attend son tour.
  select created_by, sealed into v_creator, v_sealed from trips where id = p_trip_id for update;
  if v_sealed is null or (v_creator is distinct from me and private.is_trip_member(p_trip_id, v_creator)) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  select * into v_state from trip_key_state where trip_id = p_trip_id for update;
  if v_state.trip_id is null or not v_state.due or v_state.epoch is distinct from p_epoch then
    return false;
  end if;
  if jsonb_typeof(p_boxes) is distinct from 'object' then
    raise exception 'invalid-boxes' using errcode = '22023';
  end if;
  if exists (
    (select user_id::text from trip_members where trip_id = p_trip_id except select jsonb_object_keys(p_boxes))
    union all
    (select jsonb_object_keys(p_boxes) except select user_id::text from trip_members where trip_id = p_trip_id)
  ) then
    return false;
  end if;
  insert into trip_keys (trip_id, epoch, previous) values (p_trip_id, p_epoch + 1, p_previous);
  insert into trip_key_boxes (trip_id, epoch, user_id, box)
    select p_trip_id, p_epoch + 1, key::uuid, value from jsonb_each_text(p_boxes);
  update trip_key_state set epoch = p_epoch + 1, due = false where trip_id = p_trip_id;
  -- Un lien contient la clé : ceux d'avant ne servent plus.
  delete from trip_invites where trip_id = p_trip_id;
  return true;
end;
$$;

-- Rejoindre : comme avant, avec un tour d'attente en plus.
create or replace function join_trip(p_code text, p_guest_id text default null) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_trip uuid;
  v_added integer;
begin
  if auth.uid() is null then
    raise exception 'not-signed-in';
  end if;
  perform private.invite_guard();
  select i.trip_id into v_trip from trip_invites i
   where i.code = upper(btrim(p_code)) and i.expires_at > now();
  if v_trip is null then
    perform private.invite_miss();
    return null;
  end if;
  -- Chacun son tour avec `rotate_trip_key` : entrer pendant un changement de clé laisserait la personne sans enveloppe.
  -- Le changement a annulé les liens : on relit donc le nôtre une fois notre tour venu.
  perform 1 from trips where id = v_trip for no key update;
  if not exists (select 1 from trip_invites i where i.code = upper(btrim(p_code)) and i.expires_at > now()) then
    return null;
  end if;
  if not exists (select 1 from users where id = auth.uid()) then
    raise exception 'no-user';
  end if;
  insert into trip_members (trip_id, user_id, position)
  values (v_trip, auth.uid(), coalesce((select max(position) + 1 from trip_members where trip_id = v_trip), 0))
  on conflict do nothing;
  get diagnostics v_added = row_count;
  if v_added > 0 and private.bump('joins', auth.uid()) > 30 then
    raise exception 'too-many' using errcode = '42501';
  end if;
  if p_guest_id is not null and v_added > 0 and not exists (
    select 1 from sync_deletions d
    where d.table_name = 'trip_members' and d.trip_id = v_trip and d.row_id = auth.uid()
  ) then
    update trips
       set planned_guests = coalesce(
         (select jsonb_agg(g) from jsonb_array_elements(planned_guests) g where g->>'id' is distinct from p_guest_id),
         '[]'::jsonb)
     where id = v_trip;
  end if;
  return v_trip;
end;
$$;

-- --- Appareils connectés à MON compte ----------------------------------------------------------
-- Ni adresse Internet, ni jeton : de quoi reconnaître un appareil, et rien d'autre.
create or replace function my_devices()
returns table (id uuid, created_at timestamptz, last_seen timestamptz, user_agent text)
language sql stable security definer set search_path = public, pg_temp as $$
  select s.id, s.created_at, coalesce(s.refreshed_at at time zone 'UTC', s.updated_at, s.created_at), left(s.user_agent, 300)
  from auth.sessions s
  where s.user_id = auth.uid() and (s.not_after is null or s.not_after > now())
  order by s.created_at desc
  limit 20;
$$;

revoke all on function create_invite(uuid), join_trip(text, text), revoke_invites_after_removal(), rotate_trip_key(uuid, integer, text, jsonb), my_devices()
from public, anon, authenticated;
grant execute on function create_invite(uuid), join_trip(text, text), rotate_trip_key(uuid, integer, text, jsonb), my_devices() to authenticated, service_role;

notify pgrst, 'reload schema';
-- [cles:fin]

-- [position:debut] — même texte dans mise-a-jour-2026-12-26-position.sql
-- -----------------------------------------------------------------------------
-- Partager sa position : avec qui, et jusqu'à quand
-- -----------------------------------------------------------------------------
-- Une ligne par personne CHOISIE. La position y est fermée pour cette personne seule (`box`) : ni la base, ni les
-- autres participants ne peuvent la lire. Il n'y a jamais que la DERNIÈRE position : aucun historique.
-- La table est fermée à tous ; on passe par les quatre fonctions ci-dessous, et l'heure est toujours celle du serveur.
create table if not exists live_positions (
  trip_id   uuid not null references trips (id) on delete cascade,
  user_id   uuid not null,
  viewer_id uuid not null,
  ends_at   timestamptz not null,
  sent_at   timestamptz not null default now(),
  box       text not null check (left(box, 4) = 'bg2:' and length(box) <= 2000),
  primary key (trip_id, user_id, viewer_id),
  check (user_id <> viewer_id),
  -- Quitter le voyage, ou en être retiré, arrête le partage dans les deux sens.
  foreign key (trip_id, user_id) references trip_members (trip_id, user_id) on delete cascade,
  foreign key (trip_id, viewer_id) references trip_members (trip_id, user_id) on delete cascade
);
create index if not exists live_positions_viewer_idx on live_positions (trip_id, viewer_id);
create index if not exists live_positions_end_idx on live_positions (ends_at);
alter table live_positions enable row level security;
revoke all on live_positions from public, anon, authenticated;

-- Commence (ou change la durée) pour les personnes de `p_boxes` : de 5 minutes à 31 jours. Renvoie l'heure de fin.
create or replace function share_position(p_trip_id uuid, p_seconds integer, p_boxes jsonb) returns timestamptz
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  v_end timestamptz;
begin
  if me is null or not private.is_trip_member(p_trip_id, me)
     or not exists (select 1 from trips t where t.id = p_trip_id and t.sealed is not null) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_seconds is null or p_seconds not between 300 and 2678400
     or jsonb_typeof(p_boxes) is distinct from 'object' or p_boxes = '{}'::jsonb then
    raise exception 'invalid-share' using errcode = '22023';
  end if;
  delete from live_positions where ends_at <= now();
  v_end := now() + make_interval(secs => p_seconds);
  -- Quelqu'un parti entre-temps, ou étranger au voyage : la clé étrangère refuse tout l'envoi.
  insert into live_positions (trip_id, user_id, viewer_id, ends_at, box)
    select p_trip_id, me, b.key::uuid, v_end, b.value from jsonb_each_text(p_boxes) b
  on conflict (trip_id, user_id, viewer_id) do update
    set ends_at = excluded.ends_at, box = excluded.box, sent_at = now();
  return v_end;
end;
$$;

-- Nouvelle position. Ne crée JAMAIS un partage : arrêté depuis un autre appareil, il ne repart pas tout seul.
-- Renvoie les partages encore ouverts.
create or replace function move_position(p_trip_id uuid, p_boxes jsonb)
returns table (viewer_id uuid, left_seconds integer)
language plpgsql security definer set search_path = public, pg_temp as $$
#variable_conflict use_column
declare
  me uuid := auth.uid();
begin
  if me is null or not private.is_trip_member(p_trip_id, me) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if jsonb_typeof(p_boxes) is distinct from 'object' then
    raise exception 'invalid-share' using errcode = '22023';
  end if;
  delete from live_positions where ends_at <= now();
  update live_positions p set box = b.value, sent_at = now()
    from jsonb_each_text(p_boxes) b
   where p.trip_id = p_trip_id and p.user_id = me and p.viewer_id::text = b.key;
  return query
    select p.viewer_id, ceil(extract(epoch from p.ends_at - now()))::integer
      from live_positions p where p.trip_id = p_trip_id and p.user_id = me;
end;
$$;

-- Ce que je vois (les positions fermées pour MOI) et ce que je partage (sans la position). Des durées, pas des heures :
-- l'horloge des téléphones n'y change rien. Personne n'apprend avec qui d'autre quelqu'un partage.
create or replace function trip_positions(p_trip_id uuid)
returns table (user_id uuid, viewer_id uuid, left_seconds integer, age_seconds integer, box text)
language plpgsql security definer set search_path = public, pg_temp as $$
#variable_conflict use_column
declare
  me uuid := auth.uid();
begin
  if me is null or not private.is_trip_member(p_trip_id, me) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  delete from live_positions where ends_at <= now();
  return query
    select p.user_id, p.viewer_id, ceil(extract(epoch from p.ends_at - now()))::integer,
           floor(extract(epoch from now() - p.sent_at))::integer,
           case when p.viewer_id = me then p.box end
      from live_positions p
     where p.trip_id = p_trip_id and (p.viewer_id = me or p.user_id = me);
end;
$$;

-- Arrête MES partages et efface la position : dans un voyage ou partout (`p_trip_id` vide), avec certains ou avec tous.
create or replace function stop_position(p_trip_id uuid default null, p_viewers uuid[] default null) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  delete from live_positions
   where user_id = auth.uid()
     and (p_trip_id is null or trip_id = p_trip_id)
     and (p_viewers is null or viewer_id = any (p_viewers));
end;
$$;

revoke all on function share_position(uuid, integer, jsonb), move_position(uuid, jsonb), trip_positions(uuid), stop_position(uuid, uuid[])
from public, anon, authenticated;
grant execute on function share_position(uuid, integer, jsonb), move_position(uuid, jsonb), trip_positions(uuid), stop_position(uuid, uuid[])
to authenticated, service_role;

notify pgrst, 'reload schema';
-- [position:fin]
