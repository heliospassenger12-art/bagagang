-- Revue de nuit du 22/12/2026 — USAGE NORMAL : les plafonds et corrections du jour ne gênent personne.
-- Ici « ok » = ça marche comme avant pour l'app en ligne, « ECHEC » = le correctif casse un usage normal.
-- Base neuve : 00-faux-supabase.sql, schema.sql, 01-outils.sql, puis ce fichier.
-- Chaque scénario écrit comme le fait l'app (src/services/sync/remote.ts, src/services/feedback.ts) :
-- « save » = un UPDATE (0 ligne si la ligne est nouvelle) puis un INSERT de la ligne entière,
-- dates du téléphone comprises.
\set QUIET 1
\set A '''aaaaaaaa-0000-4000-8000-000000000001'''
\set B '''bbbbbbbb-0000-4000-8000-000000000002'''
\set C '''cccccccc-0000-4000-8000-000000000003'''
\set T '''11111111-0000-4000-8000-000000000001'''
insert into auth.users (id) values (:A), (:B), (:C) on conflict do nothing;
-- 17 autres participants : un groupe de 20 personnes.
insert into auth.users (id) select ('00000000-0000-4000-8000-' || lpad(i::text, 12, '0'))::uuid from generate_series(1, 17) i;
set role authenticated;
select t.moi(:A);
insert into users (id, name, color) values (:A, 'Alice', '#F2603F');
insert into trips (id, name, start_date, end_date, created_by, planned_guests)
  values (:T, 'Lisbonne', '2027-01-10', '2027-01-15', :A, '[{"id":"g1","name":"Zoé"}]');
insert into t.memo values ('code', create_invite(:T));
select t.moi(:B); insert into users (id, name, color) values (:B, 'Bruno', '#3366FF'); select join_trip((select v from t.memo where k='code')) is not null as b;
select t.moi(:C); insert into users (id, name, color) values (:C, 'Chloé', '#22AA55'); select join_trip((select v from t.memo where k='code')) is not null as c;
do $$ declare u uuid; begin
  for i in 1..17 loop
    u := ('00000000-0000-4000-8000-' || lpad(i::text, 12, '0'))::uuid;
    perform set_config('request.jwt.claim.sub', u::text, false);
    insert into users (id, name, color) values (u, 'Ami ' || i, '#123456');
    perform join_trip((select v from t.memo where k = 'code'));
  end loop; end $$;
select t.vaut('groupe de 20 personnes formé', $$select count(*)::text from trip_members$$, '20');

\echo ==== 1. AVIS : envoyé comme le fait l app (id, mood, message, app_version, platform) ====
select t.moi(:A);
select t.passe('personne connectée : avis envoyé par l''app',
  $$insert into feedback (id, mood, message, app_version, platform) values ('fb000000-0000-4000-8000-000000000001', 'good', 'Super app', '1.0.0', 'ios')$$);
select t.vaut('le même avis renvoyé après une coupure : « déjà arrivé » (code 23505, compté comme envoyé par l''app)',
  $$insert into feedback (id, mood, message, app_version, platform) values ('fb000000-0000-4000-8000-000000000001', 'good', 'Super app', '1.0.0', 'ios') returning 'doublon'$$, 'ERREUR');
select t.passe('avis sans humeur (mood vide)',
  $$insert into feedback (id, mood, message, app_version, platform) values ('fb000000-0000-4000-8000-000000000002', null, 'Une idée', '1.0.0', 'web')$$);
reset role; set role anon; select t.moi(null);
select t.passe('visiteur sans compte : avis envoyé par l''app',
  $$insert into feedback (id, mood, message, app_version, platform) values ('fb000000-0000-4000-8000-000000000003', 'ok', 'Pas mal', '1.0.0', 'android')$$);
reset role;
select t.vaut('3 avis en base, tous datés par le serveur (à la minute)',
  $$select count(*)::text || '/' || bool_and(created_at between now() - interval '1 minute' and now())::text from feedback$$, '3/true');
set role authenticated;

\echo ==== 2. GROS IMPORT : 500 photos en une journée (1 000 fichiers avec les vignettes) ====
select t.moi(:B);
insert into albums (id, trip_id, name, owner_id, visibility) values ('44444444-0000-4000-8000-000000000001', :T, 'Lisbonne', :B, 'group');
select t.passe('Bruno dépose 500 photos',
  $$insert into storage.objects (bucket_id, name, owner_id) select 'escale', '11111111-0000-4000-8000-000000000001/media/p' || i || '.jpg', 'bbbbbbbb-0000-4000-8000-000000000002' from generate_series(1, 500) i$$);
select t.passe('… et leurs 500 vignettes',
  $$insert into storage.objects (bucket_id, name, owner_id) select 'escale', '11111111-0000-4000-8000-000000000001/thumbnails/p' || i || '.jpg', 'bbbbbbbb-0000-4000-8000-000000000002' from generate_series(1, 500) i$$);
select t.passe('… puis les 500 lignes de l''album',
  $$insert into media (trip_id, album_id, kind, file, thumbnail_file, width, height, size_bytes, author_id, taken_at, created_at, updated_at)
    select '11111111-0000-4000-8000-000000000001', '44444444-0000-4000-8000-000000000001', 'photo', 'media/p' || i || '.jpg', 'thumbnails/p' || i || '.jpg', 4032, 3024, 2500000, 'bbbbbbbb-0000-4000-8000-000000000002', now() - interval '2 days', now(), now() from generate_series(1, 500) i$$);
select t.passe('le même fichier renvoyé (l''app dépose avec « remplacer si présent ») passe encore',
  $$insert into storage.objects (bucket_id, name, owner_id) values ('escale', '11111111-0000-4000-8000-000000000001/media/p1.jpg', 'bbbbbbbb-0000-4000-8000-000000000002')
    on conflict (bucket_id, name) do update set updated_at = now()$$);
select t.passe('un second import de 500 photos le même jour passe aussi (1 000 photos, 2 000 fichiers)',
  $$with f as (insert into storage.objects (bucket_id, name, owner_id) select 'escale', '11111111-0000-4000-8000-000000000001/' || d || '/q' || i || '.jpg', 'bbbbbbbb-0000-4000-8000-000000000002' from generate_series(1, 500) i, (values ('media'), ('thumbnails')) v(d) returning 1)
    insert into media (trip_id, album_id, kind, file, thumbnail_file, width, height, author_id, taken_at)
    select '11111111-0000-4000-8000-000000000001', '44444444-0000-4000-8000-000000000001', 'photo', 'media/q' || i || '.jpg', 'thumbnails/q' || i || '.jpg', 10, 10, 'bbbbbbbb-0000-4000-8000-000000000002', now() from generate_series(1, 500) i$$);
select t.moi(:C);
select t.passe('Chloé met une photo de Bruno en favori (fonction de l''app)', $$select 1 from (select set_media_favorite((select id from media where file = 'media/p1.jpg'), true)) s$$);
insert into albums (id, trip_id, name, owner_id, visibility) values ('44444444-0000-4000-8000-00000000000c', :T, 'Mes préférées', :C, 'private');
select t.passe('Chloé copie une photo de Bruno dans son album privé', $$select copy_media((select id from media where file = 'media/p2.jpg'), '44444444-0000-4000-8000-00000000000c')$$);
select t.passe('Chloé partage son album (sans photo d''un autre… sauf Bruno) avec Bruno seul',
  $$update albums set visibility = 'custom', shared_with = array['bbbbbbbb-0000-4000-8000-000000000002']::uuid[] where id = '44444444-0000-4000-8000-00000000000c'$$);
select t.vaut('… le partage est enregistré tel quel (Bruno est dans le voyage)',
  $$select visibility::text || shared_with::text from albums where id = '44444444-0000-4000-8000-00000000000c'$$, 'custom{bbbbbbbb-0000-4000-8000-000000000002}');
select t.moi(:B);
select t.passe('Bruno repasse son album de 1 000 photos en privé, puis en groupe (1 001 traces)',
  $$with a as (update albums set visibility = 'private' where id = '44444444-0000-4000-8000-000000000001' returning id) select 1 from a$$);
select t.passe('…', $$update albums set visibility = 'group' where id = '44444444-0000-4000-8000-000000000001'$$);

\echo ==== 3. CONVERSATION ACTIVE : 20 personnes, 150 messages chacune dans la journée (3 000) ====
do $$ declare u uuid; n integer := 0; begin
  for u in select user_id from trip_members order by position loop
    perform set_config('request.jwt.claim.sub', u::text, false);
    insert into messages (trip_id, sender_id, kind, text, reactions, read_by, status, created_at, updated_at)
      select '11111111-0000-4000-8000-000000000001', u, 'text', 'Message ' || i, '{}', array[u], 'sent', now(), now() from generate_series(1, 150) i;
    n := n + 1;
  end loop;
  raise notice 'ok     % personnes ont écrit 150 messages chacune', n;
exception when others then
  raise warning 'ECHEC  conversation active refusée : [%] %', sqlstate, sqlerrm;
end $$;
select t.moi(:A);
select t.vaut('3 000 messages dans le voyage', $$select count(*)::text from messages$$, '3000');
select t.passe('Alice marque tout « lu » d''un coup', $$select 1 from (select mark_trip_messages_read('11111111-0000-4000-8000-000000000001')) s$$);
select t.passe('Alice réagit à un message de Bruno (fonction de l''app)',
  $$select 1 from (select set_my_message_marks((select id from messages where sender_id = 'bbbbbbbb-0000-4000-8000-000000000002' limit 1), array['👍', '❤️'], true)) s$$);
select t.passe('Alice envoie un long message (6 000 caractères)',
  $$insert into messages (trip_id, sender_id, text) values ('11111111-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000001', repeat('Bla bla. ', 667))$$);
select t.moi(:B);
select t.passe('Bruno marque « lu » le long message d''Alice (ne compte presque rien dans SON volume)',
  $$select 1 from (select mark_trip_messages_read('11111111-0000-4000-8000-000000000001')) s$$);
select t.passe('Bruno supprime 100 de ses messages', $$delete from messages where id in (select id from messages where sender_id = 'bbbbbbbb-0000-4000-8000-000000000002' limit 100)$$);

\echo ==== 4. SYNCHRO TARDIVE : le téléphone de Chloé revient après une semaine sans réseau ====
select t.moi(:C);
-- Messages écrits il y a 6 jours : l'app envoie la date du téléphone, elle doit être gardée.
select t.refuse('« save » d''un message nouveau : l''UPDATE ne touche rien (prévu)…',
  $$update messages set text = 'Écrit dans l''avion', created_at = now() - interval '6 days' where id = '66666666-0000-4000-8000-0000000000c1'$$);
select t.passe('… puis l''INSERT de la ligne entière passe',
  $$insert into messages (id, trip_id, sender_id, kind, text, media_file, media_thumbnail_file, media_width, media_height, duration_ms, reply_to_id, reactions, read_by, status, attachment, created_at, updated_at)
    values ('66666666-0000-4000-8000-0000000000c1', '11111111-0000-4000-8000-000000000001', 'cccccccc-0000-4000-8000-000000000003', 'text', 'Écrit dans l''avion', null, null, null, null, null, null, '{}', array['cccccccc-0000-4000-8000-000000000003']::uuid[], 'sent', null, now() - interval '6 days', now() - interval '6 days')$$);
select t.vaut('sa date (il y a 6 jours) est gardée',
  $$select (created_at < now() - interval '5 days 23 hours')::text from messages where id = '66666666-0000-4000-8000-0000000000c1'$$, 'true');
select t.passe('299 autres messages de la semaine arrivent d''un coup',
  $$insert into messages (trip_id, sender_id, kind, text, read_by, status, created_at, updated_at)
    select '11111111-0000-4000-8000-000000000001', 'cccccccc-0000-4000-8000-000000000003', 'text', 'Hors ligne ' || i, array['cccccccc-0000-4000-8000-000000000003']::uuid[], 'sent', now() - (i || ' minutes')::interval - interval '1 day', now() from generate_series(1, 299) i$$);
select t.passe('un message resté 3 semaines sur le téléphone n''est PAS perdu…',
  $$insert into messages (id, trip_id, sender_id, text, created_at) values ('66666666-0000-4000-8000-0000000000c2', '11111111-0000-4000-8000-000000000001', 'cccccccc-0000-4000-8000-000000000003', 'Très vieux', now() - interval '21 days')$$);
select t.vaut('… il prend la date du serveur',
  $$select (created_at > now() - interval '1 minute')::text from messages where id = '66666666-0000-4000-8000-0000000000c2'$$, 'true');
select t.passe('l''app renvoie ensuite ce message modifié avec SA vieille date : accepté, date du serveur gardée',
  $$with u as (update messages set text = 'Très vieux (corrigé)', created_at = now() - interval '21 days', updated_at = now() where id = '66666666-0000-4000-8000-0000000000c2' returning created_at)
    select 1 from u where created_at > now() - interval '1 minute'$$);
-- Le reste de la semaine : listes, dépenses, programme, billets.
insert into checklists (id, trip_id, title, kind, owner_id, visibility) values ('77777777-0000-4000-8000-0000000000c1', :T, 'Valise', 'packing', :C, 'group');
select t.passe('200 lignes de listes', $$insert into checklist_items (checklist_id, trip_id, label, added_by, sort_index) select '77777777-0000-4000-8000-0000000000c1', '11111111-0000-4000-8000-000000000001', 'Objet ' || i, 'cccccccc-0000-4000-8000-000000000003', i from generate_series(1, 200) i$$);
select t.passe('60 dépenses communes à 20 parts', $$insert into expenses (trip_id, title, amount_minor, currency, paid_by, shares, date, owner_id, visibility)
  select '11111111-0000-4000-8000-000000000001', 'Repas ' || i, 2000, 'EUR', 'cccccccc-0000-4000-8000-000000000003',
         (select jsonb_agg(jsonb_build_object('userId', user_id, 'amountMinor', 100, 'weight', 1)) from trip_members), '2027-01-11', 'cccccccc-0000-4000-8000-000000000003', 'group' from generate_series(1, 60) i$$);
select t.passe('une dépense avec une part à 0 (quelqu''un ne paie rien) passe', $$insert into expenses (trip_id, title, amount_minor, currency, paid_by, shares, date, owner_id, visibility) values ('11111111-0000-4000-8000-000000000001', 'Taxi', 1000, 'EUR', 'cccccccc-0000-4000-8000-000000000003', '[{"userId":"cccccccc-0000-4000-8000-000000000003","amountMinor":1000,"weight":1},{"userId":"bbbbbbbb-0000-4000-8000-000000000002","amountMinor":0,"weight":0}]', '2027-01-10', 'cccccccc-0000-4000-8000-000000000003', 'group')$$);
select t.passe('40 événements du programme', $$insert into plan_events (trip_id, title, starts_at, start_timezone, owner_id, visibility) select '11111111-0000-4000-8000-000000000001', 'Visite ' || i, '2027-01-11 10:00+00', 'Europe/Lisbon', 'cccccccc-0000-4000-8000-000000000003', 'group' from generate_series(1, 40) i$$);
select t.passe('30 billets importés', $$insert into tickets (trip_id, title, type, owner_id) select '11111111-0000-4000-8000-000000000001', 'Billet ' || i, 'train', 'cccccccc-0000-4000-8000-000000000003' from generate_series(1, 30) i$$);
select t.passe('5 nouveaux voyages créés hors ligne', $$insert into trips (name, start_date, end_date, created_by) select 'Projet ' || i, '2027-03-01', '2027-03-05', 'cccccccc-0000-4000-8000-000000000003' from generate_series(1, 5) i$$);
select t.passe('ses goûts et 60 envies (ligne de plus de 4 Ko), modifiés 30 fois',
  $$insert into trip_interests (id, trip_id, owner_id, themes, wishes) values ('99999999-0000-4000-8000-0000000000c1', '11111111-0000-4000-8000-000000000001', 'cccccccc-0000-4000-8000-000000000003', '{museums}',
     (select jsonb_agg(jsonb_build_object('placeId', 'osm-' || i, 'name', 'Lieu numéro ' || i || repeat(' x', 20), 'latitude', 38.7, 'longitude', -9.1, 'addedAt', now())) from generate_series(1, 60) i))$$);
do $$ begin
  for i in 1..30 loop
    update trip_interests set themes = array['museums', 't' || i] where id = '99999999-0000-4000-8000-0000000000c1';
  end loop;
  raise notice 'ok     30 retouches de ses goûts acceptées';
exception when others then
  raise warning 'ECHEC  retouches de goûts refusées : [%] %', sqlstate, sqlerrm;
end $$;

\echo ==== 5. CARTE POSTALE ET FILM : grosses lignes enregistrées souvent ====
select t.moi(:A);
select t.passe('Alice crée une carte postale de 100 Ko',
  $$insert into postcards (id, trip_id, title, design, owner_id) values ('aaaa0000-0000-4000-8000-000000000001', '11111111-0000-4000-8000-000000000001', 'Bons baisers', jsonb_build_object('front', jsonb_build_object('note', repeat('x', 100000))), 'aaaaaaaa-0000-4000-8000-000000000001')$$);
do $$ begin
  for i in 1..200 loop
    update postcards set title = 'Bons baisers ' || i where id = 'aaaa0000-0000-4000-8000-000000000001';
  end loop;
  raise notice 'ok     200 enregistrements de la carte postale de 100 Ko acceptés (20 Mo renvoyés, mais la ligne ne grossit pas)';
exception when others then
  raise warning 'ECHEC  enregistrements de la carte refusés : [%] %', sqlstate, sqlerrm;
end $$;
insert into albums (id, trip_id, name, owner_id, visibility) values ('44444444-0000-4000-8000-00000000000a', :T, 'Film', :A, 'private');
insert into media (id, trip_id, album_id, kind, file, width, height, author_id, taken_at)
  select ('f1000000-0000-4000-8000-' || lpad(i::text, 12, '0'))::uuid, :T, '44444444-0000-4000-8000-00000000000a', 'photo', 'media/film' || i || '.jpg', 1, 1, :A, now() from generate_series(1, 60) i;
insert into montages (id, trip_id, title, media_ids, owner_id)
  values ('bbbb0000-0000-4000-8000-000000000001', :T, 'Souvenirs', array(select id from media where album_id = '44444444-0000-4000-8000-00000000000a' order by file), :A);
do $$ begin
  -- L'app renvoie TOUTES les légendes du film à chaque enregistrement (upsert) : 100 enregistrements × 60.
  for i in 1..100 loop
    insert into montage_clips (montage_id, media_id, trip_id, owner_id, caption)
      select 'bbbb0000-0000-4000-8000-000000000001', id, '11111111-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000001', 'Légende ' || i
        from media where album_id = '44444444-0000-4000-8000-00000000000a'
    on conflict (montage_id, media_id) do update set caption = excluded.caption;
  end loop;
  raise notice 'ok     100 enregistrements des 60 légendes du film acceptés';
exception when others then
  raise warning 'ECHEC  légendes du film refusées : [%] %', sqlstate, sqlerrm;
end $$;
reset role;
select t.vaut('légendes : seules les 60 nouvelles ont compté dans le plafond',
  $$select count::text from daily_counts where kind = 'montage_clips' and who = 'aaaaaaaa-0000-4000-8000-000000000001'$$, '60');
set role authenticated;

\echo ==== 6. VOYAGE : devise, personnes prévues, sous-groupe, comme avant ====
select t.moi(:C);
insert into trips (id, name, start_date, end_date, created_by) values ('11111111-0000-4000-8000-00000000000c', 'Tokyo', '2027-04-01', '2027-04-10', :C);
select t.passe('devise changeable tant qu''aucune dépense n''existe',
  $$with u as (update trips set base_currency = 'JPY' where id = '11111111-0000-4000-8000-00000000000c' returning base_currency) select 1 from u where base_currency = 'JPY'$$);
select t.moi(:B);
select t.passe('Bruno (pas créateur) renomme le voyage en renvoyant toute la ligne : passe, devise inchangée',
  $$with u as (update trips set name = 'Lisbonne 2027', base_currency = 'EUR', planned_guests = '[]' where id = '11111111-0000-4000-8000-000000000001' returning name, base_currency, planned_guests)
    select 1 from u where name = 'Lisbonne 2027' and base_currency = 'EUR' and jsonb_array_length(planned_guests) = 1$$);
select t.moi(:A);
select t.passe('la créatrice change les personnes prévues',
  $$with u as (update trips set planned_guests = '[{"id":"g1","name":"Zoé"},{"id":"g2","name":"Yan"}]' where id = '11111111-0000-4000-8000-000000000001' returning planned_guests) select 1 from u where jsonb_array_length(planned_guests) = 2$$);
insert into subgroups (id, trip_id, name, member_ids, color, created_by) values ('88888888-0000-4000-8000-000000000001', :T, 'Les lève-tôt', array[:A::uuid, :B::uuid], 'coral', :A);
select t.moi(:B);
insert into plan_events (id, trip_id, title, starts_at, start_timezone, owner_id, visibility, attendee_mode, attendee_subgroup_id, attendee_ids)
  values ('99999999-0000-4000-8000-000000000001', :T, 'Lever de soleil', '2027-01-11 06:00+00', 'Europe/Lisbon', :B, 'group', 'subgroup', '88888888-0000-4000-8000-000000000001', array[:A::uuid, :B::uuid]);
select t.moi(:A);
update subgroups set member_ids = array[:A::uuid, :B::uuid, :C::uuid] where id = '88888888-0000-4000-8000-000000000001';
select t.moi(:B);
select t.vaut('Chloé entre dans le sous-groupe : l''événement de Bruno (toujours membre) suit',
  $$select attendee_mode || '/' || cardinality(attendee_ids) from plan_events where id = '99999999-0000-4000-8000-000000000001'$$, 'subgroup/3');
select t.passe('Bruno modifie encore son événement', $$update plan_events set title = 'Lever de soleil (6 h)' where id = '99999999-0000-4000-8000-000000000001'$$);
select t.moi(:A);
update subgroups set member_ids = array[:A::uuid, :C::uuid] where id = '88888888-0000-4000-8000-000000000001';
select t.moi(:B);
select t.vaut('Bruno sort du sous-groupe : son événement reste à lui, pour « ces personnes » (celles qu''il connaissait)',
  $$select attendee_mode || '/' || coalesce(attendee_subgroup_id::text, 'aucun') || '/' || cardinality(attendee_ids) from plan_events where id = '99999999-0000-4000-8000-000000000001'$$, 'people/aucun/3');
select t.passe('… et il peut toujours le modifier', $$update plan_events set title = 'Lever de soleil (seul)' where id = '99999999-0000-4000-8000-000000000001'$$);

\echo ==== 7. PARTIR, REVENIR, SUPPRIMER SON COMPTE ====
select t.moi(:B);
select t.passe('Bruno quitte le voyage', $$delete from trip_members where trip_id = '11111111-0000-4000-8000-000000000001' and user_id = 'bbbbbbbb-0000-4000-8000-000000000002'$$);
select t.vaut('… et revient avec le code', $$select (join_trip((select v from t.memo where k='code')) is not null)::text$$, 'true');
select t.moi(:A);
select t.passe('Alice (créatrice) supprime son compte : le voyage passe au participant suivant', $$select 1 from (select delete_my_account()) s$$);
reset role;
select t.vaut('le voyage a un nouveau créateur, encore participant',
  $$select (created_by <> 'aaaaaaaa-0000-4000-8000-000000000001' and exists (select 1 from trip_members m where m.trip_id = trips.id and m.user_id = trips.created_by))::text from trips where id = '11111111-0000-4000-8000-000000000001'$$, 'true');
select t.vaut('compteurs d''Alice effacés avec son compte', $$select count(*)::text from daily_counts where who = 'aaaaaaaa-0000-4000-8000-000000000001'$$, '0');

\echo ==== 8. COMPTEURS : seulement des nombres, par jour ====
select kind, count(*) as compteurs, max(count) as plus_haut from daily_counts group by kind order by kind;
