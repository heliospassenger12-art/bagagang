\set ON_ERROR_STOP 1
\set A '''aaaaaaaa-0000-4000-8000-000000000001'''
\set B '''bbbbbbbb-0000-4000-8000-000000000002'''
\set T '''11111111-0000-4000-8000-000000000001'''
\set AG '''a1000000-0000-4000-8000-000000000001'''
\set AP '''a1000000-0000-4000-8000-000000000002'''
\set M1 '''f1000000-0000-4000-8000-000000000001'''
\set M2 '''f1000000-0000-4000-8000-000000000002'''
\set V '''0e000000-0000-4000-8000-000000000001'''
\set PC '''0c000000-0000-4000-8000-000000000001'''
\set PP '''0c000000-0000-4000-8000-000000000002'''
set role authenticated;
select set_config('request.jwt.claim.sub', :A, false);
insert into users (id, name, color) values (:A, 'Alice', '#F2603F');
insert into trips (id, name, start_date, end_date, created_by) values (:T, 'Lisbonne', '2027-01-10', '2027-01-15', :A);
reset role; insert into trip_invites (code, trip_id, created_by) values ('ABCD2345', :T, :A); set role authenticated;
insert into albums (id, trip_id, name, owner_id, visibility) values (:AG, :T, 'Groupe', :A, 'group'), (:AP, :T, 'Perso', :A, 'private');
insert into media (id, trip_id, album_id, kind, file, width, height, author_id, taken_at) values
 (:M1, :T, :AG, 'photo', 'media/m1.jpg', 10, 10, :A, now()),
 (:M2, :T, :AP, 'photo', 'media/m2.jpg', 10, 10, :A, now());
insert into montages (id, trip_id, title, media_ids, owner_id, visibility, result_file) values
 (:V, :T, 'Film', array[:M1, :M2]::uuid[], :A, 'group', 'montages/film.mp4');
insert into montage_clips (montage_id, media_id, trip_id, owner_id, caption) values
 (:V, :M1, :T, :A, 'Plage'), (:V, :M2, :T, :A, 'Secret');
-- `edit` ne doit jamais contenir de légendes
do $$ begin
  update montages set edit = '{"clips": {"x": {"caption": "fuite"}}}' where id = '0e000000-0000-4000-8000-000000000001';
  raise exception 'aurait dû échouer';
exception when check_violation then null; end $$;
select 'edit sans clips refusé' as t;
-- Un média hors du montage : refusé
do $$ begin
  update montages set media_ids = array['f1000000-0000-4000-8000-000000000001']::uuid[] where id = '0e000000-0000-4000-8000-000000000001';
  update montage_clips set caption = 'x' where media_id = 'f1000000-0000-4000-8000-000000000002';
  raise exception 'aurait dû échouer';
exception when insufficient_privilege then null; end $$;
select 'légende hors montage refusée' as t;
insert into postcards (id, trip_id, title, design, front_file, owner_id, visibility) values
 (:PC, :T, 'Carte', '{"front": {"photos": [{"photo": {"file": "postcards/p1.jpg"}}]}}', 'postcards/front.jpg', :A, 'group'),
 (:PP, :T, 'Perso', '{"front": {"photos": [{"photo": {"file": "postcards/p2.jpg"}}]}}', 'postcards/front2.jpg', :A, 'private');
insert into profiles (user_id, home_currency, themes) values (:A, 'EUR', '{museums}');
select set_config('request.jwt.claim.sub', :B, false);
insert into users (id, name, color) values (:B, 'Bruno', '#3366FF');
select join_trip('ABCD2345');
select 'B voit le montage (1)' as t, count(*) from montages;
select 'B légendes (Plage seulement)' as t, string_agg(caption, ',') from montage_clips;
select 'B cartes (1)' as t, count(*) from postcards;
select 'B fiche d''Alice (0)' as t, count(*) from profiles;
select 'B lit photo carte (t)' as t, can_read_trip_file('11111111-0000-4000-8000-000000000001/postcards/p1.jpg');
select 'B lit recto carte (t)' as t, can_read_trip_file('11111111-0000-4000-8000-000000000001/postcards/front.jpg');
select 'B lit carte privée (f)' as t, can_read_trip_file('11111111-0000-4000-8000-000000000001/postcards/p2.jpg');
select 'B lit film (t)' as t, can_read_trip_file('11111111-0000-4000-8000-000000000001/montages/film.mp4');
select 'B lit photo privée (f)' as t, can_read_trip_file('11111111-0000-4000-8000-000000000001/media/m2.jpg');
do $$ begin
  insert into montage_clips (montage_id, media_id, trip_id, owner_id, caption) values
   ('0e000000-0000-4000-8000-000000000001', 'f1000000-0000-4000-8000-000000000001', '11111111-0000-4000-8000-000000000001', 'bbbbbbbb-0000-4000-8000-000000000002', 'pirate');
  raise exception 'aurait dû échouer';
exception when insufficient_privilege then null; end $$;
select 'B ne peut écrire de légende' as t;
delete from montage_clips;
select set_config('request.jwt.claim.sub', :A, false);
select 'A garde ses 2 légendes' as t, count(*) from montage_clips;
select 'A sa fiche (1)' as t, count(*) from profiles;
delete from montages where id = :V;
select 'légendes effacées avec le film (0)' as t, count(*) from montage_clips;
