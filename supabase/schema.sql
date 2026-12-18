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
  trip_id   uuid not null references trips (id) on delete cascade,
  user_id   uuid not null references users (id) on delete cascade,
  -- Ordre d'affichage des participants (ordre de `memberIds`).
  position  integer not null default 0,
  joined_at timestamptz not null default now(),
  primary key (trip_id, user_id)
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
create or replace function is_trip_member(p_trip_id uuid, p_user_id uuid default auth.uid())
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from trip_members m
    where m.trip_id = p_trip_id and m.user_id = p_user_id
  );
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
language sql stable security definer set search_path = public as $$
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
language sql stable security definer set search_path = public as $$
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

-- Vérifie le tableau des parts : [{ "userId": uuid, "amountMinor": entier, "weight": nombre }, …]
-- et surtout que la somme des parts est EXACTEMENT égale au montant.
create or replace function expense_shares_valid(p_amount_minor bigint, p_shares jsonb)
returns boolean
language sql immutable as $$
  select jsonb_typeof(p_shares) = 'array'
    and jsonb_array_length(p_shares) > 0
    and not exists (
      select 1 from jsonb_array_elements(p_shares) s
      where not (s ? 'userId' and s ? 'amountMinor' and s ? 'weight')
         or jsonb_typeof(s -> 'amountMinor') <> 'number'
         or (s ->> 'amountMinor')::numeric <> trunc((s ->> 'amountMinor')::numeric)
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
  -- Envies (`WishPlace[]` : place_id, name, latitude, longitude, added_at).
  wishes      jsonb not null default '[]'::jsonb check (jsonb_typeof(wishes) = 'array'),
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
language plpgsql security definer set search_path = public as $$
declare
  g record;
  remaining uuid[];
  heir uuid;
begin
  for g in select * from subgroups where trip_id = old.trip_id and created_by = old.user_id loop
    select coalesce(array_agg(u order by ord), '{}') into remaining
      from unnest(g.member_ids) with ordinality as x(u, ord)
      where is_trip_member(old.trip_id, u);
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
create or replace function shares_a_trip_with(p_other uuid, p_user_id uuid default auth.uid())
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from trip_members mine
    join trip_members theirs on theirs.trip_id = mine.trip_id
    where mine.user_id = p_user_id and theirs.user_id = p_other
  );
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

-- Un voyage ne change jamais de créateur.
create or replace function keep_trip_creator() returns trigger
language plpgsql as $$
begin
  -- Seule exception : `delete_my_account` passe le voyage au participant suivant.
  if new.created_by <> old.created_by
     and current_setting('bagagang.handover', true) is distinct from old.id::text then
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
language plpgsql as $$
begin
  if new.planned_guests is distinct from old.planned_guests
     and old.created_by is distinct from auth.uid()
     and coalesce(current_setting('escale.claiming_guest', true), '') <> 'on' then
    new.planned_guests := old.planned_guests;
  end if;
  return new;
end;
$$;
create trigger trips_planned_guests_by_creator before update on trips
  for each row execute function trip_planned_guests_by_creator();

-- --- Participants ----------------------------------------------------------------
-- Les participants voient la liste et ajoutent quelqu'un. Retirer quelqu'un : le créateur du voyage
-- seulement ; chacun peut partir de lui-même (le créateur reste protégé par protect_trip_creator).
-- Sans cette règle, un participant pourrait en retirer un autre pour récupérer ses éléments partagés.
create policy trip_members_select on trip_members for select
  using (is_trip_member(trip_id));
create policy trip_members_insert on trip_members for insert
  with check (is_trip_member(trip_id));
create policy trip_members_update on trip_members for update
  using (is_trip_member(trip_id)) with check (is_trip_member(trip_id));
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
create or replace function protect_media_move() returns trigger
language plpgsql as $$
begin
  if new.author_id <> old.author_id then
    raise exception 'L''auteur d''un média ne peut pas être modifié.';
  end if;
  if new.album_id <> old.album_id and old.author_id <> auth.uid() then
    raise exception 'Seul l''auteur peut déplacer un média.';
  end if;
  return new;
end;
$$;
create trigger media_protect_move before update on media
  for each row execute function protect_media_move();

-- Favoris : toute personne qui voit le média peut l'ajouter à SES favoris, sans
-- avoir le droit de modifier le reste de la ligne. On passe donc par une
-- fonction dédiée plutôt que par un « update » direct.
create or replace function toggle_media_favorite(p_media_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
begin
  if me is null or not exists (
    select 1 from media m join albums a on a.id = m.album_id
    where m.id = p_media_id and can_view(a.owner_id, a.visibility, a.shared_with, a.trip_id, me)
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
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
begin
  if me is null or not exists (
    select 1 from media m join albums a on a.id = m.album_id
    where m.id = p_media_id and can_view(a.owner_id, a.visibility, a.shared_with, a.trip_id, me)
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

-- Personnes qui voient réellement un album, propriétaire inclus (`audienceOf`).
create or replace function album_audience(p_album_id uuid) returns uuid[]
language sql stable security definer set search_path = public as $$
  select array(
    select a.owner_id from albums a where a.id = p_album_id
    union
    select m.user_id
    from albums a
    join trip_members m on m.trip_id = a.trip_id
    where a.id = p_album_id
      and (a.visibility = 'group' or (a.visibility = 'custom' and m.user_id = any (a.shared_with)))
  );
$$;

-- Copier un média vers un autre album du même voyage. La copie garde l'auteur
-- d'origine : elle ne peut donc pas passer par un « insert » direct (réservé à
-- ses propres médias). Règle de src/services/albums.ts : on peut copier le
-- média d'un AUTRE seulement vers un album vu par les mêmes personnes ou moins.
create or replace function copy_media(p_media_id uuid, p_target_album_id uuid) returns uuid
language plpgsql security definer set search_path = public as $$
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
  if me is null or src.id is null or target_album.id is null or src.trip_id <> target_album.trip_id then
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

-- Réactions et accusés de lecture : chaque participant modifie SA réaction ou
-- SON « lu » sur le message d'un autre, d'où ces deux fonctions dédiées.
create or replace function toggle_message_reaction(p_message_id uuid, p_emoji text) returns void
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  current_users jsonb;
begin
  if me is null or not exists (
    select 1 from messages m where m.id = p_message_id and is_trip_member(m.trip_id, me)
  ) then
    raise exception 'Message introuvable.';
  end if;
  select coalesce(reactions -> p_emoji, '[]'::jsonb) into current_users from messages where id = p_message_id;
  if current_users @> to_jsonb(me::text) then
    current_users := (
      select coalesce(jsonb_agg(u), '[]'::jsonb) from jsonb_array_elements(current_users) u where u <> to_jsonb(me::text)
    );
  else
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
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  current_reactions jsonb;
  next_reactions jsonb := '{}'::jsonb;
  emoji text;
  users jsonb;
begin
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
create or replace function all_trip_members(p_trip_id uuid, p_user_ids uuid[])
returns boolean
language sql stable security definer set search_path = public as $$
  select not exists (select 1 from unnest(p_user_ids) as u where not is_trip_member(p_trip_id, u));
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
-- 1) Membres modifiés : la copie gardée dans l'événement suit.
create or replace function sync_subgroup_attendees() returns trigger
language plpgsql security definer set search_path = public as $$
begin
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
language plpgsql security definer set search_path = public as $$
begin
  update plan_events e
     set attendee_mode = 'people',
         attendee_subgroup_id = null,
         attendee_ids = coalesce(
           nullif(array(select u from unnest(old.member_ids) as u where is_trip_member(old.trip_id, u)), '{}'),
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
alter table sync_deletions enable row level security;
create policy sync_deletions_select on sync_deletions for select
  using (auth.uid() = any (audience));

create or replace function record_deletion() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_old jsonb := to_jsonb(old);
  v_trip uuid;
  v_row uuid;
  v_audience uuid[];
begin
  v_trip := case tg_table_name when 'trips' then (v_old ->> 'id')::uuid else (v_old ->> 'trip_id')::uuid end;
  v_row := case tg_table_name when 'trip_members' then (v_old ->> 'user_id')::uuid else (v_old ->> 'id')::uuid end;
  if v_trip is not null then
    v_audience := array(select user_id from trip_members where trip_id = v_trip);
  elsif tg_table_name = 'users' then
    v_audience := array(
      select distinct theirs.user_id from trip_members mine
      join trip_members theirs on theirs.trip_id = mine.trip_id
      where mine.user_id = v_row);
  else
    v_audience := '{}';
  end if;
  -- La personne concernée est toujours prévenue (propriétaire, titulaire, personne retirée).
  v_audience := v_audience || array_remove(array[
    (v_old ->> 'owner_id')::uuid, (v_old ->> 'user_id')::uuid,
    case tg_table_name when 'users' then v_row end], null);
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
  created_at timestamptz not null default now()
);
create index trip_invites_trip_idx on trip_invites (trip_id);
alter table trip_invites enable row level security;
create policy trip_invites_select on trip_invites for select
  using (is_trip_member(trip_id));
create policy trip_invites_insert on trip_invites for insert
  with check (created_by = auth.uid() and is_trip_member(trip_id));
create policy trip_invites_delete on trip_invites for delete
  using (is_trip_member(trip_id));

-- Aperçu avant de rejoindre : nom, destination, dates et nombre de participants.
-- Rien d'autre (ni prénoms, ni contenu) tant qu'on n'a pas rejoint.
create or replace function invite_preview(p_code text)
returns table (trip_id uuid, name text, destination text, start_date date, end_date date, member_count integer,
               planned_guests jsonb)
language sql stable security definer set search_path = public as $$
  select t.id, t.name, t.destination, t.start_date, t.end_date,
         (select count(*)::integer from trip_members m where m.trip_id = t.id),
         t.planned_guests
  from trip_invites i join trips t on t.id = i.trip_id
  where auth.uid() is not null and i.code = upper(btrim(p_code));
$$;

-- Rejoindre : ajoute la personne connectée aux participants (sans effet si elle y est déjà).
-- `p_guest_id` : « C'est moi » parmi les personnes prévues, dont la place est alors retirée.
create or replace function join_trip(p_code text, p_guest_id text default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_trip uuid;
begin
  if auth.uid() is null then
    raise exception 'not-signed-in';
  end if;
  select i.trip_id into v_trip from trip_invites i where i.code = upper(btrim(p_code));
  if v_trip is null then
    raise exception 'invite-not-found';
  end if;
  if not exists (select 1 from users where id = auth.uid()) then
    raise exception 'no-user';
  end if;
  insert into trip_members (trip_id, user_id, position)
  values (v_trip, auth.uid(), coalesce((select max(position) + 1 from trip_members where trip_id = v_trip), 0))
  on conflict do nothing;
  if p_guest_id is not null then
    perform set_config('escale.claiming_guest', 'on', true);
    update trips
       set planned_guests = coalesce(
         (select jsonb_agg(g) from jsonb_array_elements(planned_guests) g where g->>'id' is distinct from p_guest_id),
         '[]'::jsonb)
     where id = v_trip;
    perform set_config('escale.claiming_guest', 'off', true);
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
-- propriétaire du projet. Pour protéger sa facture : 20 demandes par personne et par jour au plus,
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
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  used integer;
begin
  if me is null or not is_trip_member(p_trip_id, me) then
    return false;
  end if;
  insert into ai_requests (user_id, day, count) values (me, current_date, 1)
  on conflict (user_id, day) do update set count = ai_requests.count + 1
  returning count into used;
  return used <= 20;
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
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  used integer;
begin
  if me is null or not is_trip_member(p_trip_id, me) then
    return false;
  end if;
  insert into events_requests (user_id, day, count) values (me, current_date, 1)
  on conflict (user_id, day) do update set count = events_requests.count + 1
  returning count into used;
  return used <= 30;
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
    execute $p$create policy escale_files_insert on storage.objects for insert to authenticated
      with check (bucket_id = 'escale' and is_trip_member(trip_of_file(name)))$p$;
    execute $p$create policy escale_files_update on storage.objects for update to authenticated
      using (bucket_id = 'escale' and is_trip_member(trip_of_file(name)))
      with check (bucket_id = 'escale' and is_trip_member(trip_of_file(name)))$p$;
    execute $p$create policy escale_files_select on storage.objects for select to authenticated
      using (bucket_id = 'escale' and can_read_trip_file(name))$p$;
  end if;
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
grant insert on feedback to anon, authenticated;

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
language plpgsql security definer set search_path = public as $$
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
      perform set_config('bagagang.handover', tr.id::text, true);
      update trips set created_by = heir where id = tr.id;
      perform set_config('bagagang.handover', '', true);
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

-- =============================================================================
-- À prévoir au moment du branchement (hors de ce fichier)
-- =============================================================================
-- * Diffusion vers les réseaux sociaux (`canBroadcastMedia`) : elle se fait
--   depuis le téléphone, il n'y a donc pas de règle côté base.
