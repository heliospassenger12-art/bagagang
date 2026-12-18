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
create or replace function is_trip_member(p_trip_id uuid, p_user_id uuid default auth.uid())
returns boolean
language sql stable security invoker set search_path = public, pg_temp as $$
  select case
    when current_user in ('anon', 'authenticated') and p_user_id is distinct from auth.uid() then false
    else private.is_trip_member(p_trip_id, p_user_id)
  end;
$$;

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
language sql stable security invoker set search_path = public, pg_temp as $$
  select case
    when current_user in ('anon', 'authenticated') and p_user_id is distinct from auth.uid() then false
    else private.shares_a_trip_with(p_other, p_user_id)
  end;
$$;

-- Depuis l'app : seulement pour un voyage dont on est soi-même participant.
create or replace function all_trip_members(p_trip_id uuid, p_user_ids uuid[])
returns boolean
language sql stable security invoker set search_path = public, pg_temp as $$
  select (current_user not in ('anon', 'authenticated') or private.is_trip_member(p_trip_id, auth.uid()))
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

-- -----------------------------------------------------------------------------
-- 1. Participants : on n'entre que par une invitation
-- -----------------------------------------------------------------------------
-- Avant : tout participant pouvait ajouter n'importe quel identifiant de personne à son voyage
-- (et donc revoir son téléphone, son e-mail…), ou déplacer la ligne d'un autre par « update ».
-- Maintenant : le créateur est ajouté par le déclencheur `add_creator_as_member`, tous les autres
-- par `join_trip` (code d'invitation). Aucune modification directe.
drop policy if exists trip_members_insert on trip_members;
create policy trip_members_insert on trip_members for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (select 1 from trips t where t.id = trip_members.trip_id and t.created_by = auth.uid())
  );
drop policy if exists trip_members_update on trip_members;
revoke update on trip_members from authenticated;

-- Clé primaire neutre : le « temps réel » de Supabase annonce la clé d'une ligne supprimée à tous
-- les abonnés. Avec (voyage, personne) comme clé, un inconnu connecté apprenait qui quittait quel voyage.
alter table trip_members add column if not exists id uuid not null default gen_random_uuid();
do $$
begin
  if exists (
    select 1 from pg_constraint
    where conrelid = 'public.trip_members'::regclass and contype = 'p'
      and pg_get_constraintdef(oid) = 'PRIMARY KEY (trip_id, user_id)'
  ) then
    alter table trip_members drop constraint trip_members_pkey;
    alter table trip_members add constraint trip_members_pkey primary key (id);
    alter table trip_members add constraint trip_members_trip_user_key unique (trip_id, user_id);
  end if;
end;
$$;

-- Et le temps réel n'annonce plus du tout les suppressions : l'app les apprend par `sync_deletions`
-- (lue avec les règles RLS).
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime set (publish = 'insert, update');
  end if;
end;
$$;

-- -----------------------------------------------------------------------------
-- 2. Invitations : codes tirés par le serveur, limités dans le temps et en essais
-- -----------------------------------------------------------------------------
-- Avant : l'app choisissait le code et l'insérait elle-même ; un compte malveillant pouvait
-- proposer des milliers de codes d'un coup et apprendre lesquels existaient déjà.
alter table trip_invites add column if not exists expires_at timestamptz not null default (now() + interval '30 days');
drop policy if exists trip_invites_insert on trip_invites;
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

-- Rejoindre. Code inconnu ou expiré : renvoie NULL sans erreur (une erreur annulerait le
-- compteur de mauvais essais). « C'est moi » ne retire une personne prévue qu'au moment où
-- l'on entre vraiment : un participant ne peut plus vider la liste en rappelant la fonction.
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
  if p_guest_id is not null and v_added > 0 then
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

-- -----------------------------------------------------------------------------
-- 4. Album : ne pas montrer les photos d'un autre à plus de monde
-- -----------------------------------------------------------------------------
-- Même règle que `setAlbumShare` dans l'app (`needs-author`) : sans elle, il suffisait de copier
-- la photo de quelqu'un dans un album privé puis de partager cet album au groupe.
create or replace function protect_album_audience() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_added uuid[];
  v_opens boolean;
begin
  if auth.uid() is null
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
create trigger albums_protect_audience before update on albums
  for each row execute function protect_album_audience();

-- -----------------------------------------------------------------------------
-- 5. « Dé-partager » pour de vrai, et montrer le contenu d'un élément partagé après coup
-- -----------------------------------------------------------------------------
-- Les téléphones lisent « ce qui a changé depuis ma dernière visite ». Une ligne que l'on ne voit
-- plus ne « change » pas pour eux : sans ceci, un album repassé en privé restait sur le téléphone
-- des autres. On écrit donc une trace de suppression pour ceux qui PERDENT l'accès (leur téléphone
-- efface sa copie), et on redate le contenu (photos, lignes de liste) quand quelqu'un GAGNE l'accès.
create or replace function share_changed() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_old uuid[];
  v_new uuid[];
  v_lost uuid[];
  v_gained boolean;
begin
  if (new.owner_id, new.visibility, new.shared_with) is not distinct from (old.owner_id, old.visibility, old.shared_with) then
    return null;
  end if;
  v_old := private.audience(old.owner_id, old.visibility, old.shared_with, old.trip_id);
  v_new := private.audience(new.owner_id, new.visibility, new.shared_with, new.trip_id);
  v_lost := array(select unnest(v_old) except select unnest(v_new));
  v_gained := exists (select unnest(v_new) except select unnest(v_old));
  if cardinality(v_lost) > 0 then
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
-- 6. Traces de suppression : seulement pour ceux qui voyaient la ligne
-- -----------------------------------------------------------------------------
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

-- -----------------------------------------------------------------------------
-- 7. Fichiers (Supabase Storage)
-- -----------------------------------------------------------------------------
-- * déposer : participant actuel, dans un dossier connu de l'app (jamais `papers`) ;
-- * remplacer ou supprimer : celui qui a déposé le fichier, et lui seul ;
-- * lire : c'est mon fichier, OU je participe au voyage et une ligne que je vois le cite ;
--   « mon fichier » est indispensable : l'app dépose le fichier AVANT la ligne qui le cite, et Supabase
--   Storage relit la ligne du fichier pendant le dépôt (sans cela, tout envoi serait refusé). Il sert
--   aussi à EFFACER ses fichiers après avoir quitté un voyage ou en supprimant son compte ;
-- * citer un fichier : seulement le sien. Sans cela, il suffirait de recopier le chemin d'un fichier
--   vu un jour (billet partagé puis repassé en privé) dans une de ses lignes pour le relire ;
-- * 50 Mo au plus, types d'images, vidéos, sons, PDF et cartes Wallet seulement (pas de page web).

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
                  and name ~ '^[0-9a-f-]{36}/(media|thumbnails|tickets|chat|postcards|montages)/[A-Za-z0-9._-]{1,120}$')$p$;
    execute $p$create policy escale_files_update on storage.objects for update to authenticated
      using (bucket_id = 'escale' and owner_id = (select auth.uid())::text
             and public.is_trip_member(public.trip_of_file(name)))
      with check (bucket_id = 'escale' and owner_id = (select auth.uid())::text
                  and public.is_trip_member(public.trip_of_file(name))
                  and name ~ '^[0-9a-f-]{36}/(media|thumbnails|tickets|chat|postcards|montages)/[A-Za-z0-9._-]{1,120}$')$p$;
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

-- -----------------------------------------------------------------------------
-- 8. Plafonds (une seule personne ne doit pas pouvoir remplir la base ni la facture)
-- -----------------------------------------------------------------------------
-- Une ligne ne dépasse pas 256 Ko (texte, réglages, listes compris). Les fichiers n'y sont pas.
create or replace function limit_row_size() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  if octet_length(to_jsonb(new)::text) > 262144 then
    raise exception 'Ligne trop volumineuse.' using errcode = '22001';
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

-- Réactions : un émoji court, 12 au plus par personne et par message.
create or replace function toggle_message_reaction(p_message_id uuid, p_emoji text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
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

-- Avis anonymes : 300 par jour au plus pour toute l'app (au-delà, on refuse plutôt que de laisser
-- un robot remplir la base).
create or replace function limit_feedback() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if (select count(*) from feedback where created_at > now() - interval '1 day') >= 300 then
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

create or replace function use_ai_credit(p_trip_id uuid) returns boolean
language plpgsql security definer set search_path = public, pg_temp as $$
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
  if used > 20 then
    return false;
  end if;
  return private.use_daily_quota('ai', 400);
end;
$$;

create or replace function use_events_credit(p_trip_id uuid) returns boolean
language plpgsql security definer set search_path = public, pg_temp as $$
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
  if used > 30 then
    return false;
  end if;
  return private.use_daily_quota('events', 4000);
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
  grant insert on feedback to anon;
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
  trip_of_file(text), can_read_trip_file(text),
  private.is_trip_member(uuid, uuid), private.shares_a_trip_with(uuid, uuid)
to authenticated, service_role;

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
