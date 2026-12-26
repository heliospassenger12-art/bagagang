-- =============================================================================
-- BagaGang — partager sa position (26 décembre 2026, après mise-a-jour-2026-12-26.sql)
-- =============================================================================
-- À exécuter UNE fois dans Supabase (SQL Editor) sur une base déjà installée (schema.sql + mises à jour
-- précédentes). Peut être relancé sans danger. Une base NEUVE n'en a pas besoin : schema.sql contient déjà
-- tout ceci. AJOUTE une table et quatre fonctions ; aucune donnée existante n'est lue ni modifiée.

-- [position:debut] — même texte à la fin de schema.sql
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
