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
