\set QUIET 1
\set A '''aaaaaaaa-0000-4000-8000-000000000001'''
\set B '''bbbbbbbb-0000-4000-8000-000000000002'''
\set C '''cccccccc-0000-4000-8000-000000000003'''
\set T '''11111111-0000-4000-8000-000000000001'''
insert into auth.users (id) values (:A), (:B), (:C) on conflict do nothing;
set role authenticated;
select t.moi(:A);
insert into users (id, name, color) values (:A, 'Alice', '#F2603F');
insert into trips (id, name, start_date, end_date, created_by) values (:T, 'Lisbonne', '2027-01-10', '2027-01-15', :A);
insert into t.memo values ('code', create_invite(:T));
select t.moi(:B); insert into users (id, name, color) values (:B, 'Bruno', '#3366FF'); select join_trip((select v from t.memo where k='code')) is not null as b_rejoint;
select t.moi(:C); insert into users (id, name, color) values (:C, 'Chloé', '#22AA55'); select join_trip((select v from t.memo where k='code')) is not null as c_rejoint;
-- Bruno : une liste de groupe, un album « pour Chloé » avec une photo de Chloé et une de lui, un billet privé avec fichier, un billet de groupe avec fichier
select t.moi(:B);
insert into checklists (id, trip_id, title, kind, owner_id, visibility) values ('77777777-0000-4000-8000-000000000001', :T, 'Courses', 'todo', :B, 'group');
insert into albums (id, trip_id, name, owner_id, visibility, shared_with) values ('44444444-0000-4000-8000-000000000001', :T, 'Pour Chloé', :B, 'custom', array[:C::uuid]);
insert into storage.objects (bucket_id, name, owner_id) values
  ('escale', '11111111-0000-4000-8000-000000000001/media/b1.jpg', :B),
  ('escale', '11111111-0000-4000-8000-000000000001/tickets/b-prive.pdf', :B),
  ('escale', '11111111-0000-4000-8000-000000000001/tickets/b-groupe.pdf', :B);
insert into media (id, trip_id, album_id, kind, file, width, height, author_id, taken_at) values ('55555555-0000-4000-8000-000000000001', :T, '44444444-0000-4000-8000-000000000001', 'photo', 'media/b1.jpg', 10, 10, :B, now());
insert into tickets (id, trip_id, title, type, file, file_kind, owner_id, visibility) values
  ('33333333-0000-4000-8000-000000000001', :T, 'Privé de B', 'other', 'tickets/b-prive.pdf', 'pdf', :B, 'private'),
  ('33333333-0000-4000-8000-000000000002', :T, 'Musée (groupe)', 'other', 'tickets/b-groupe.pdf', 'pdf', :B, 'group');
select t.moi(:C);
insert into storage.objects (bucket_id, name, owner_id) values ('escale', '11111111-0000-4000-8000-000000000001/media/c1.jpg', :C);
insert into media (id, trip_id, album_id, kind, file, width, height, author_id, taken_at) values ('55555555-0000-4000-8000-000000000002', :T, '44444444-0000-4000-8000-000000000001', 'photo', 'media/c1.jpg', 10, 10, :C, now());
\echo ==== La créatrice retire Bruno ====
select t.moi(:A);
select t.passe('Alice retire Bruno', $$delete from trip_members where trip_id = '11111111-0000-4000-8000-000000000001' and user_id = 'bbbbbbbb-0000-4000-8000-000000000002'$$);
reset role;
select 'liste' as quoi, (select name from users where id = owner_id) as a_qui, visibility::text, shared_with::text from checklists
union all select 'album', (select name from users where id = owner_id), visibility::text, shared_with::text from albums
union all select 'billet ' || title, (select name from users where id = owner_id), visibility::text, shared_with::text from tickets order by 1;
set role authenticated;
select t.moi(:A);
select t.passe('Alice lit le fichier du billet de groupe hérité de Bruno (prévu)', $$select 1 from storage.objects where name like '%/tickets/b-groupe.pdf'$$);
select t.refuse('Alice lit le fichier du billet privé de Bruno', $$select 1 from storage.objects where name like '%/tickets/b-prive.pdf'$$);
select t.moi(:C);
select t.passe('Chloé lit toujours la photo de Bruno dans l''album hérité (prévu)', $$select 1 from storage.objects where name like '%/media/b1.jpg'$$);
select t.moi(:B);
select t.refuse('Bruno ne lit plus aucun fichier des autres', $$select 1 from storage.objects where owner_id <> 'bbbbbbbb-0000-4000-8000-000000000002'$$);
select t.vaut('Bruno ne garde que les fichiers qu''il a déposés lui-même (pour pouvoir les effacer)', $$select count(*)::text from storage.objects$$, '3');
select t.refuse('Bruno ne voit plus ses lignes restées dans le voyage', $$select 1 from tickets union all select 1 from albums union all select 1 from media$$);
\echo ==== Chloé part d''elle-même ====
select t.moi(:A);
insert into t.memo values ('code2', create_invite(:T));
select t.moi(:C);
select t.passe('Chloé quitte le voyage', $$delete from trip_members where trip_id = '11111111-0000-4000-8000-000000000001' and user_id = 'cccccccc-0000-4000-8000-000000000003'$$);
select t.vaut('l''ancien code a été annulé quand Bruno a été retiré', $$select count(*)::text from invite_preview((select v from t.memo where k='code'))$$, '0');
select t.vaut('le nouveau code reste valable (Chloé est partie d''elle-même)', $$select count(*)::text from invite_preview((select v from t.memo where k='code2'))$$, '1');
select t.moi(:A);
select t.vaut('Alice garde le voyage', $$select count(*)::text from trips$$, '1');
reset role;
select 'après' as quand, 'album' as quoi, (select name from users where id = owner_id) as a_qui, visibility::text, shared_with::text from albums;
