-- =============================================================================
-- BagaGang — revue de nuit (22 décembre 2026) : 11 faiblesses corrigées
-- =============================================================================
-- À exécuter UNE fois dans Supabase (SQL Editor) sur une base déjà installée
-- (schema.sql + mises à jour jusqu'au 21/12). Peut être relancé sans danger.
-- Une base NEUVE n'en a pas besoin : schema.sql contient déjà tout ceci.
-- Tout est fait d'un bloc (begin … commit) : en cas d'erreur, RIEN n'est changé.
-- À lancer à une heure calme : chaque table est verrouillée un court instant.
--
-- Ce que ça change, en clair :
--  1. Avis : le visiteur ne choisit plus la date ; plafonds séparés (visiteurs / personnes connectées).
--  2. Plafonds de NOMBRE par personne, par voyage et par jour (messages, voyages, photos, fichiers…),
--     plafond de volume pour les grosses lignes, traces de suppression effacées après 1 an.
--  3. Toute nouvelle fonction est fermée par défaut, aussi pour « tout le monde » (PUBLIC).
--  4. Album : une personne citée dans le partage sans être dans le voyage ne compte plus pour rien.
--  5. Réactions : 12 au plus par personne et par message, par les deux fonctions.
--  6. IA et événements : quelques comptes ne peuvent plus vider le plafond commun du jour.
--  7. Personne partie : plus de copie de photo ni de favori dans le voyage quitté.
--  8. « C'est moi » : seulement à la PREMIÈRE entrée dans un voyage.
--  9. Sous-groupe : qui en sort n'apprend plus qui y entre ensuite.
-- 10. Devise figée dès qu'une dépense existe ; pas de message « système » ni très antidaté ; pas de
--     part négative dans une dépense.
-- 11. Défense en profondeur : fonctions internes fermées, plus d'interrupteur de session, pas de
--     fichier nommé « .. ».

begin;
-- Si une table est occupée plus de 10 secondes, le script s'arrête sans rien changer (le relancer).
set local lock_timeout = '10s';

-- -----------------------------------------------------------------------------
-- 0. Compteurs du jour (servent aux plafonds ci-dessous)
-- -----------------------------------------------------------------------------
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

-- -----------------------------------------------------------------------------
-- 1. Avis : date posée par le serveur, plafonds séparés
-- -----------------------------------------------------------------------------
-- Avant : le visiteur donnait lui-même `created_at` ; avec une vieille date, ses avis échappaient
-- au plafond de 300 par jour. Et 300 avis d'un robot fermaient la boîte à tout le monde.
-- Maintenant : l'app ne peut écrire que les colonnes qu'elle envoie vraiment (`id` compris : il
-- évite un doublon quand le téléphone renvoie un avis après une coupure), la date est celle du
-- serveur, et les personnes connectées ont leur propre plafond (10 par personne, 300 en tout).
revoke insert on feedback from anon, authenticated;
grant insert (id, mood, message, app_version, platform) on feedback to anon, authenticated;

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

-- -----------------------------------------------------------------------------
-- 2. Plafonds de nombre et de volume
-- -----------------------------------------------------------------------------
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

-- Une ligne ne dépasse pas 256 Ko (inchangé). En plus : les GROSSES lignes (plus de 4 Ko) comptent
-- dans un volume de 10 Mo par personne et par jour. Seule la CROISSANCE compte : relire ou cocher
-- « lu » sur le long message d'un autre ne coûte presque rien.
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

-- Traces « tu ne vois plus cet élément » : retirer puis remettre un partage en boucle en écrivait
-- sans limite. 20 000 par personne et par jour (retirer le partage d'un album de 2 000 photos = 2 001).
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

-- Pour retrouver vite « cette personne a-t-elle déjà quitté ce voyage ? » (voir join_trip).
create index if not exists sync_deletions_members_idx on sync_deletions (trip_id, row_id)
  where table_name = 'trip_members';

-- -----------------------------------------------------------------------------
-- 11a. « Est-il dans ce voyage ? » : les fonctions internes ne sont plus appelables par l'app
-- -----------------------------------------------------------------------------
-- (Placé ici car les points suivants s'en servent.) Avant : les deux fonctions de `public` tournaient
-- avec les droits de l'appelant, qui devait donc pouvoir exécuter celles de `private` — et pouvait
-- alors leur poser la question pour N'IMPORTE QUI. Maintenant : celles de `public` tournent avec les
-- droits du propriétaire et regardent le rôle de la demande (`role`, posé par l'API) ; celles de
-- `private` sont fermées à l'app.
create or replace function is_trip_member(p_trip_id uuid, p_user_id uuid default auth.uid())
returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select case
    when coalesce(current_setting('role', true), '') in ('anon', 'authenticated')
         and p_user_id is distinct from auth.uid() then false
    else private.is_trip_member(p_trip_id, p_user_id)
  end;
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

create or replace function all_trip_members(p_trip_id uuid, p_user_ids uuid[])
returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select (coalesce(current_setting('role', true), '') not in ('anon', 'authenticated')
          or private.is_trip_member(p_trip_id, auth.uid()))
     and not exists (select 1 from unnest(p_user_ids) as u where not private.is_trip_member(p_trip_id, u));
$$;

-- Ces deux fonctions internes posaient la question pour d'AUTRES personnes par la fonction de
-- `public` : elles passent maintenant par celle de `private` (même réponse qu'avant).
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

revoke all on function private.is_trip_member(uuid, uuid), private.shares_a_trip_with(uuid, uuid)
  from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- 4. Album : une personne citée dans le partage mais absente du voyage
-- -----------------------------------------------------------------------------
-- Avant : on préparait un album « pour Chloé » pendant que Chloé était sortie du voyage ; pour la
-- base il n'était vu de personne, on y copiait donc la photo d'un autre, et Chloé la voyait en revenant.
-- Maintenant : (a) le partage d'un album ne garde que des participants actuels (les autres sont
-- retirés sans erreur, comme au départ de quelqu'un) ; (b) pour une copie, toute personne citée
-- compte comme public de l'album, qu'elle soit dans le voyage ou non.

-- Public POTENTIEL d'un élément : son propriétaire, tout le groupe (« groupe ») ou toutes les
-- personnes citées (« certains »), même sorties du voyage.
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

create or replace function album_audience(p_album_id uuid) returns uuid[]
language sql stable security definer set search_path = public, pg_temp as $$
  select private.reach(a.owner_id, a.visibility, a.shared_with, a.trip_id) from albums a where a.id = p_album_id;
$$;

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
-- 7. Personne partie : plus aucune écriture, même par les fonctions dédiées
-- -----------------------------------------------------------------------------
-- Avant : le propriétaire d'un album « voit toujours » son album ; parti du voyage, il pouvait encore
-- y copier une photo ou y poser un favori. Maintenant : il faut être participant ACTUEL.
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

-- -----------------------------------------------------------------------------
-- 5. Réactions : 12 au plus par personne et par message, aussi par cette fonction
-- -----------------------------------------------------------------------------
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

-- -----------------------------------------------------------------------------
-- 6. IA et événements : le plafond commun ne se vide plus avec quelques comptes
-- -----------------------------------------------------------------------------
-- Avant : 20 comptes neufs × 20 demandes = les 400 du jour, et plus personne n'avait l'IA.
-- Maintenant : une fois la MOITIÉ du plafond commun consommée, chacun n'a plus droit qu'à 5 demandes
-- d'IA (8 recherches d'événements) ce jour-là. Le total par jour ne change pas (400 et 4 000).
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

-- -----------------------------------------------------------------------------
-- 8 et 11b. Voyage : créateur, personnes prévues, « C'est moi »
-- -----------------------------------------------------------------------------
-- Avant : deux exceptions (changer le créateur à la suppression d'un compte, retirer une personne
-- prévue en rejoignant) s'ouvraient par un réglage de session que n'importe quel rôle peut écrire.
-- Maintenant : elles ne s'ouvrent que DANS une fonction de la base (qui tourne avec les droits du
-- propriétaire : `current_user` n'est alors plus le rôle de l'app). Ces deux déclencheurs doivent
-- donc rester SANS « security definer ».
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

-- « C'est moi » ne retire une personne prévue qu'à la PREMIÈRE entrée dans le voyage. Avant : en
-- partant puis en revenant plusieurs fois, un participant vidait toute la liste. La base se souvient
-- d'un départ par sa trace dans `sync_deletions` (gardée un an). Et 30 entrées par jour au plus.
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

-- Même fonction qu'avant, sans l'interrupteur de session `bagagang.handover`.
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

-- -----------------------------------------------------------------------------
-- 9. Sous-groupe : qui en sort n'apprend plus qui y entre
-- -----------------------------------------------------------------------------
-- Avant : l'événement d'une personne sortie du sous-groupe continuait à recevoir la liste des
-- membres. Maintenant : son événement est détaché à sa sortie (« ces personnes » = les membres
-- qu'elle connaissait) ; elle peut de nouveau le modifier, et n'apprend plus rien ensuite.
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

-- -----------------------------------------------------------------------------
-- 10. Devise, messages, parts
-- -----------------------------------------------------------------------------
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
    new.base_currency := old.base_currency;
  end if;
  return new;
end;
$$;
drop trigger if exists trips_keep_currency on trips;
create trigger trips_keep_currency before update on trips
  for each row execute function keep_trip_currency();

-- Messages : l'app n'écrit jamais de message « système » ; la date d'un message est BORNÉE. Un
-- message écrit hors ligne garde sa date s'il arrive dans les 8 jours ; au-delà (ou dans le futur),
-- il prend la date du serveur plutôt que d'être refusé (le téléphone l'aurait perdu). Une fois
-- posée, la date ne change plus.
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
drop trigger if exists messages_protect on messages;
create trigger messages_protect before insert or update on messages
  for each row execute function protect_message();

-- Dépense : aucune part négative (elle faisait « devoir » de l'argent à quelqu'un sans limite).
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

-- -----------------------------------------------------------------------------
-- 11c. Fichiers : ni « . » ni « .. » comme nom
-- -----------------------------------------------------------------------------
do $$
begin
  if to_regclass('storage.objects') is not null then
    drop policy if exists escale_files_insert on storage.objects;
    drop policy if exists escale_files_update on storage.objects;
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
  end if;
end;
$$;

-- -----------------------------------------------------------------------------
-- 3. Droits : toute fonction est fermée par défaut, aussi pour « tout le monde »
-- -----------------------------------------------------------------------------
-- Avant : une fonction créée APRÈS le durcissement restait exécutable par tous (droit donné d'office
-- par Postgres à « PUBLIC », donc aussi au visiteur sans compte).
-- Maintenant : plus aucun droit d'office sur les fonctions créées par ce rôle, dans TOUS les schémas.
-- À savoir : une extension installée plus tard par ce rôle aura ses fonctions fermées à l'app ; il
-- faudra un `grant execute` explicite si l'app doit s'en servir.
alter default privileges revoke execute on functions from public;
alter default privileges in schema public revoke all on functions from anon, authenticated;

do $$
declare
  fn record;
begin
  -- Fonctions existantes (hors extensions) : rien pour « tout le monde » ni pour le visiteur.
  -- Les droits donnés à la personne connectée (liste du durcissement du 19/12) ne changent pas.
  for fn in
    select pr.oid::regprocedure as sig
    from pg_proc pr join pg_namespace n on n.oid = pr.pronamespace
    where n.nspname in ('public', 'private') and pr.prokind = 'f'
      and not exists (select 1 from pg_depend d where d.objid = pr.oid and d.deptype = 'e')
  loop
    execute format('revoke all on function %s from public, anon', fn.sig);
  end loop;
end;
$$;

-- Fonctions ajoutées aujourd'hui : internes (déclencheurs, compteurs), jamais appelées par l'app.
revoke all on function
  private.purge_old_traces(), private.bump(text, uuid, bigint), private.limit_files(),
  private.reach(uuid, visibility, uuid[], uuid), limit_daily_inserts(), keep_trip_currency(), protect_message()
from public, anon, authenticated;

commit;

-- L'API relit la liste des fonctions.
notify pgrst, 'reload schema';
