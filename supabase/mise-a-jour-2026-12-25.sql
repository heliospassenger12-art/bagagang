-- =============================================================================
-- BagaGang — chiffrement de bout en bout (25 décembre 2026)
-- =============================================================================
-- À exécuter UNE fois dans Supabase (SQL Editor) sur une base déjà installée (schema.sql + mises à jour
-- précédentes). Peut être relancé sans danger. Une base NEUVE n'en a pas besoin : schema.sql contient
-- déjà tout ceci. Ne supprime et ne modifie AUCUNE ligne existante : les voyages déjà en ligne restent
-- comme ils sont ; seuls les voyages mis en ligne ensuite sont chiffrés.
--
-- Ce que ça change, en clair :
--  1. `sealed` : le contenu chiffré par le téléphone. La base ne peut pas le lire.
--  2. Un voyage chiffré n'accepte plus jamais une ligne en clair.
--  3. `trip_cards` : nom de famille, téléphone, e-mail et PayPal, chiffrés pour chaque voyage.
--  4. `keyrings` : le trousseau de chaque personne, fermé par son code de secours.
--  5. Signaler un message chiffré : la personne qui signale joint le texte.

-- [chiffrement:debut] — même texte à la fin de schema.sql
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

-- Devise figée dès la première dépense : dans un voyage chiffré, un changement est refusé (et non défait).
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
