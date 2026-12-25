-- =============================================================================
-- BagaGang — nouvelle clé quand quelqu'un part, liens de 7 jours, appareils connectés (26 décembre 2026)
-- =============================================================================
-- À exécuter UNE fois dans Supabase (SQL Editor) sur une base déjà installée (schema.sql + mises à jour
-- précédentes). Peut être relancé sans danger. Une base NEUVE n'en a pas besoin : schema.sql contient déjà
-- tout ceci. Aucun voyage, message ou compte n'est modifié ; seuls les liens d'invitation en cours sont
-- raccourcis à 7 jours.
--
-- Ce que ça change, en clair :
--  1. Quelqu'un quitte un voyage chiffré ou en est retiré : le voyage change de clé, que lui n'a pas.
--  2. Un lien d'invitation vaut 7 jours, et il est annulé à chaque départ.
--  3. `my_devices` : chacun voit les appareils connectés à SON compte.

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

-- Liens déjà envoyés : 7 jours au plus à partir de maintenant.
update trip_invites set expires_at = now() + interval '7 days' where expires_at > now() + interval '7 days';
