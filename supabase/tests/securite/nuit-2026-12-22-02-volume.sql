-- Revue de nuit du 22/12/2026 — VOLUME : « une seule personne ne doit pas pouvoir remplir la base ni la facture ».
-- « ok » = la base refuse, « ECHEC » = ça passe. Base neuve : 00-faux-supabase.sql, schema.sql, 01-outils.sql, puis ce fichier.
-- L'attaquant est un simple compte, dans SON propre voyage (aucune invitation nécessaire).
\set QUIET 1
\set A '''aaaaaaaa-0000-4000-8000-000000000001'''
\set X '''dddddddd-0000-4000-8000-00000000000d'''
\set T '''11111111-0000-4000-8000-000000000001'''
\set TX '''11111111-0000-4000-8000-00000000000d'''
insert into auth.users (id) values (:A), (:X) on conflict do nothing;
insert into auth.users (id) select ('00000000-0000-4000-8000-' || lpad(i::text, 12, '0'))::uuid from generate_series(1, 20) i;
set role authenticated;
select t.moi(:A); insert into users (id, name, color) values (:A, 'Alice', '#F2603F');
insert into trips (id, name, start_date, end_date, created_by) values (:T, 'Lisbonne', '2027-01-10', '2027-01-15', :A);
select t.moi(:X); insert into users (id, name, color) values (:X, 'Inconnu', '#000000');
insert into trips (id, name, start_date, end_date, created_by) values (:TX, 'Piège', '2027-01-10', '2027-01-15', :X);

\echo ==== 1. REMPLIR LA BASE (offre gratuite : 500 Mo, puis lecture seule pour tout le monde) ====
select t.refuse('inconnu : 60 messages de 250 Ko dans son voyage (15 Mo en une requête)',
  $$insert into messages (trip_id, sender_id, text) select '11111111-0000-4000-8000-00000000000d', 'dddddddd-0000-4000-8000-00000000000d', repeat(md5(i::text), 7800) from generate_series(1, 60) i$$);
select t.refuse('inconnu : 5 000 messages courts en une requête',
  $$insert into messages (trip_id, sender_id, text) select '11111111-0000-4000-8000-00000000000d', 'dddddddd-0000-4000-8000-00000000000d', 'x' from generate_series(1, 5000)$$);
select t.refuse('inconnu : 500 voyages', $$insert into trips (name, start_date, end_date, created_by) select 'v' || i, '2027-01-01', '2027-01-02', 'dddddddd-0000-4000-8000-00000000000d' from generate_series(1, 500) i$$);
-- CORRIGÉ le 22/12 avec le correctif : les 5 060 messages sont maintenant refusés, il n'y a plus rien
-- à supprimer. On vérifie à la place : qu'un envoi normal passe, que ses traces de suppression ne
-- restent pas « pour toujours » (effacées après un an), et qu'une trace récente reste.
select t.vaut('messages restés en base après les deux attaques (attendu 0)', $$select count(*)::text from messages$$, '0');
select t.passe('inconnu : 300 messages courts (usage normal)',
  $$insert into messages (trip_id, sender_id, text) select '11111111-0000-4000-8000-00000000000d', 'dddddddd-0000-4000-8000-00000000000d', 'x' from generate_series(1, 300)$$);
select t.refuse('inconnu : gonfle ses 300 messages à 250 Ko chacun (75 Mo)',
  $$update messages set text = repeat(md5(id::text), 7800) where trip_id = '11111111-0000-4000-8000-00000000000d'$$);
select t.passe('inconnu supprime ses 300 messages', $$delete from messages where trip_id = '11111111-0000-4000-8000-00000000000d'$$);
reset role;
select t.vaut('traces de suppression écrites', $$select count(*)::text from sync_deletions$$, '300');
update sync_deletions set deleted_at = now() - interval '366 days' where id % 2 = 0;
select private.purge_old_traces();
select t.vaut('traces de plus d''un an effacées, les récentes gardées', $$select count(*)::text from sync_deletions$$, '150');
update sync_deletions set deleted_at = now() - interval '366 days';
update daily_counts set day = current_date - 1;
set role authenticated; select t.moi(:X);
select t.passe('le lendemain, la première écriture fait le ménage toute seule', $$insert into messages (trip_id, sender_id, text) values ('11111111-0000-4000-8000-00000000000d', 'dddddddd-0000-4000-8000-00000000000d', 'bonjour')$$);
reset role;
select t.vaut('traces de suppression laissées pour toujours (attendu : 0)', $$select count(*)::text from sync_deletions$$, '0');
set role authenticated; select t.moi(:X);
-- Retirer puis remettre un partage en boucle : chaque retrait écrit une trace par photo de l'album.
select t.moi(:A); insert into t.memo values ('code', create_invite(:T));
select t.moi(:X); select join_trip((select v from t.memo where k = 'code')) is not null as inconnu_invite;
insert into albums (id, trip_id, name, owner_id, visibility) values ('44444444-0000-4000-8000-00000000000d', :T, 'Boucle', :X, 'group');
insert into media (trip_id, album_id, kind, file, width, height, author_id, taken_at)
  select :T, '44444444-0000-4000-8000-00000000000d', 'photo', 'media/boucle' || i || '.jpg', 1, 1, :X, now() from generate_series(1, 200) i;
do $$ begin
  for i in 1..200 loop
    update albums set visibility = 'private' where id = '44444444-0000-4000-8000-00000000000d';
    update albums set visibility = 'group' where id = '44444444-0000-4000-8000-00000000000d';
  end loop;
exception when others then
  raise notice 'boucle arrêtée par la base : [%] %', sqlstate, sqlerrm;
end $$;
reset role;
select t.vaut('inconnu : 200 allers-retours de partage sur un album de 200 photos (40 200 traces sans plafond ; attendu : 20 000 au plus)',
  $$select (count(*) <= 20000)::text from sync_deletions$$, 'true');
set role authenticated; select t.moi(:X);

\echo ==== 2. REMPLIR LE STOCKAGE (50 Mo par fichier, offre gratuite : 1 Go) ====
-- CORRIGÉ le 22/12 avec le correctif : 200 fichiers en un jour est un usage NORMAL (un import de
-- 500 photos = 1 000 fichiers avec les vignettes) ; le plafond est de 3 000 par personne et par jour.
-- Il limite le NOMBRE de fichiers, pas leur poids total (voir le rapport du correctif).
select t.passe('inconnu : 200 fichiers dans son voyage (usage normal)',
  $$insert into storage.objects (bucket_id, name, owner_id) select 'escale', '11111111-0000-4000-8000-00000000000d/media/f' || i || '.mp4', 'dddddddd-0000-4000-8000-00000000000d' from generate_series(1, 200) i$$);
select t.refuse('inconnu : 3 000 fichiers de plus le même jour, sans plafond de nombre',
  $$insert into storage.objects (bucket_id, name, owner_id) select 'escale', '11111111-0000-4000-8000-00000000000d/media/g' || i || '.mp4', 'dddddddd-0000-4000-8000-00000000000d' from generate_series(1, 3000) i$$);

\echo ==== 3. COUPER L IA ET LES ÉVÉNEMENTS POUR TOUT LE MONDE (plafond commun du jour) ====
-- 20 comptes créés exprès, chacun dans son voyage, 20 demandes chacun = les 400 de toute l'app.
do $$ declare u uuid; tr uuid; i integer; j integer; begin
  for i in 1..20 loop
    u := ('00000000-0000-4000-8000-' || lpad(i::text, 12, '0'))::uuid;
    perform set_config('request.jwt.claim.sub', u::text, false);
    insert into users (id, name, color) values (u, 'Robot', '#000000');
    insert into trips (name, start_date, end_date, created_by) values ('r', '2027-01-01', '2027-01-02', u) returning id into tr;
    for j in 1..20 loop perform use_ai_credit(tr); end loop;
  end loop; end $$;
select t.moi(:A);
select t.vaut('Alice, qui n''a rien demandé aujourd''hui, a encore droit à l''IA', $$select use_ai_credit('11111111-0000-4000-8000-000000000001')::text$$, 'true');
