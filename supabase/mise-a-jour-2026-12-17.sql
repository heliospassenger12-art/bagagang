-- =============================================================================
-- BagaGang — mise à jour du 17 décembre 2026 (cartes postales, films, fiche partagés)
-- =============================================================================
--
-- SEULEMENT si schema.sql a déjà été collé avant cette version et qu'on veut garder les
-- données. Pour une base neuve : coller schema.sql, il contient déjà tout ceci.
-- Mode d'emploi : SQL Editor > New query > coller ce fichier > Run. On peut le relancer sans risque.
--
-- 1. Les réglages par média d'un film (légendes…) quittent `montages.edit` pour `montage_clips` :
--    une légende n'est lue que par qui voit AUSSI le média.
-- 2. Les fichiers des cartes postales et des films deviennent lisibles par qui voit la carte / le film.
-- 3. Nouveaux types de voyage « Bateau » (`boat`) et « Rando » (`trek`).
-- 4. « Personnes prévues » d'un voyage et « C'est moi » en rejoignant.
-- =============================================================================

update montages set edit = edit - 'clips' where edit ? 'clips';
alter table montages drop constraint if exists montages_edit_check;
alter table montages add constraint montages_edit_check
  check (jsonb_typeof(edit) = 'object' and not (edit ? 'clips'));

create table if not exists montage_clips (
  montage_id  uuid not null references montages (id) on delete cascade,
  media_id    uuid not null references media (id) on delete cascade,
  trip_id     uuid not null references trips (id) on delete cascade,
  owner_id    uuid not null references users (id),
  transition  text,
  caption     text not null default '' check (length(caption) <= 200),
  duration_ms integer check (duration_ms is null or duration_ms between 0 and 600000),
  primary key (montage_id, media_id)
);
create index if not exists montage_clips_media_idx on montage_clips (media_id);
alter table montage_clips enable row level security;

drop policy if exists montage_clips_select on montage_clips;
drop policy if exists montage_clips_insert on montage_clips;
drop policy if exists montage_clips_update on montage_clips;
drop policy if exists montage_clips_delete on montage_clips;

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

grant select, insert, update, delete on montage_clips to authenticated;

-- Temps réel : prévenir les autres téléphones quand une carte, un film ou sa fiche change.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin alter publication supabase_realtime add table postcards; exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table montages; exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table profiles; exception when duplicate_object then null; end;
  end if;
end;
$$;

-- 3. Type de voyage « Bateau ».
alter type trip_type add value if not exists 'boat' before 'ski';
alter type trip_type add value if not exists 'trek' before 'city';

-- 4. Personnes prévues (`trips.planned_guests`) et « C'est moi » en rejoignant.
alter table trips add column if not exists planned_guests jsonb not null default '[]'::jsonb;
alter table trips drop constraint if exists trips_planned_guests_check;
alter table trips add constraint trips_planned_guests_check
  check (jsonb_typeof(planned_guests) = 'array' and jsonb_array_length(planned_guests) <= 100);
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
drop trigger if exists trips_planned_guests_by_creator on trips;
create trigger trips_planned_guests_by_creator before update on trips
  for each row execute function trip_planned_guests_by_creator();
drop function if exists invite_preview(text);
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
drop function if exists join_trip(text);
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
