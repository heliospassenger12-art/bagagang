-- =============================================================================
-- BagaGang — mise à jour du 18 décembre 2026 (signaler un message du chat)
-- =============================================================================
--
-- SEULEMENT si schema.sql a déjà été collé avant cette version. Pour une base neuve : coller
-- schema.sql, il contient déjà tout ceci.
-- Mode d'emploi : SQL Editor > New query > coller ce fichier > Run. On peut le relancer sans risque.
-- =============================================================================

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
