\set QUIET 1
\set A '''aaaaaaaa-0000-4000-8000-000000000001'''
\set B '''bbbbbbbb-0000-4000-8000-000000000002'''
\set C '''cccccccc-0000-4000-8000-000000000003'''
\set E '''eeeeeeee-0000-4000-8000-000000000005'''
\set X '''dddddddd-0000-4000-8000-00000000000d'''
\set Y '''ffffffff-0000-4000-8000-00000000000f'''
\set T '''11111111-0000-4000-8000-000000000001'''
\set T2 '''11111111-0000-4000-8000-000000000002'''
\set TX '''11111111-0000-4000-8000-00000000000d'''
insert into auth.users (id) values (:A), (:B), (:C), (:E), (:X), (:Y) on conflict do nothing;
set role authenticated;

\echo ==== MISE EN PLACE (chacun agit avec son compte) ====
select t.moi(:A);
insert into users (id, name, color, phone, email) values (:A, 'Alice', '#F2603F', '+33600000001', 'alice@example.org');
insert into trips (id, name, start_date, end_date, created_by, planned_guests)
  values (:T, 'Lisbonne', '2027-01-10', '2027-01-15', :A, '[{"id":"g1","name":"Zoé"},{"id":"g2","name":"Yan"}]');
insert into trips (id, name, start_date, end_date, created_by) values (:T2, 'Rome', '2027-03-01', '2027-03-05', :A);
insert into t.memo values ('code', create_invite(:T));
select t.vaut('code d''invitation : 8 caractères', $$select (v ~ '^[A-HJ-NP-Z2-9]{8}$')::text from t.memo where k = 'code'$$, 'true');
select t.vaut('redemander le code : le même', $$select (create_invite('11111111-0000-4000-8000-000000000001') = v)::text from t.memo where k = 'code'$$, 'true');
select t.moi(:B); insert into users (id, name, color, phone) values (:B, 'Bruno', '#3366FF', '+33600000002');
select t.vaut('B : aperçu du voyage', $$select name from invite_preview((select lower(v) from t.memo where k='code'))$$, 'Lisbonne');
select t.vaut('B rejoint', $$select join_trip((select v from t.memo where k='code'))::text$$, '11111111-0000-4000-8000-000000000001');
select t.moi(:C); insert into users (id, name, color) values (:C, 'Chloé', '#22AA55');
select t.vaut('C rejoint', $$select join_trip((select v from t.memo where k='code'))::text$$, '11111111-0000-4000-8000-000000000001');
select t.moi(:E); insert into users (id, name, color) values (:E, 'Ex', '#999999');
select t.vaut('E rejoint', $$select join_trip((select v from t.memo where k='code'))::text$$, '11111111-0000-4000-8000-000000000001');
select t.moi(:X); insert into users (id, name, color) values (:X, 'Inconnu', '#000000');
insert into trips (id, name, start_date, end_date, created_by) values (:TX, 'Piège', '2027-01-10', '2027-01-15', :X);
select t.moi(:Y); insert into users (id, name, color) values (:Y, 'Yan', '#AA00AA');

-- Contenu d'Alice
select t.moi(:A);
insert into expenses (id, trip_id, title, amount_minor, currency, paid_by, shares, date, owner_id, visibility) values
  ('22222222-0000-4000-8000-000000000001', :T, 'Dîner', 3000, 'EUR', :A, '[{"userId":"aaaaaaaa-0000-4000-8000-000000000001","amountMinor":3000,"weight":1}]', '2027-01-10', :A, 'group'),
  ('22222222-0000-4000-8000-000000000002', :T, 'Perso', 500, 'EUR', :A, '[{"userId":"aaaaaaaa-0000-4000-8000-000000000001","amountMinor":500,"weight":1}]', '2027-01-10', :A, 'private');
insert into tickets (id, trip_id, title, type, file, file_kind, owner_id, visibility) values
  ('33333333-0000-4000-8000-000000000001', :T, 'Vol aller', 'flight', 'tickets/prive.pdf', 'pdf', :A, 'private'),
  ('33333333-0000-4000-8000-000000000002', :T, 'Musée', 'other', 'tickets/groupe.pdf', 'pdf', :A, 'group');
insert into albums (id, trip_id, name, owner_id, visibility, shared_with) values
  ('44444444-0000-4000-8000-000000000001', :T, 'Privé A', :A, 'private', '{}'),
  ('44444444-0000-4000-8000-000000000002', :T, 'Pour B', :A, 'custom', array[:B::uuid]),
  ('44444444-0000-4000-8000-000000000003', :T, 'Groupe', :A, 'group', '{}'),
  ('44444444-0000-4000-8000-000000000004', :T, 'Groupe (photos d''A seulement)', :A, 'group', '{}');
insert into media (id, trip_id, album_id, kind, file, width, height, author_id, taken_at) values
  ('55555555-0000-4000-8000-000000000001', :T, '44444444-0000-4000-8000-000000000001', 'photo', 'media/a1.jpg', 10, 10, :A, now()),
  ('55555555-0000-4000-8000-000000000004', :T, '44444444-0000-4000-8000-000000000004', 'photo', 'media/a4.jpg', 10, 10, :A, now());
insert into storage.objects (bucket_id, name, owner_id) values
  ('escale', '11111111-0000-4000-8000-000000000001/tickets/prive.pdf', :A),
  ('escale', '11111111-0000-4000-8000-000000000001/tickets/groupe.pdf', :A),
  ('escale', '11111111-0000-4000-8000-000000000001/media/a1.jpg', :A),
  ('escale', '11111111-0000-4000-8000-000000000001/media/a4.jpg', :A);
-- Contenu de Bruno : une photo dans l'album « Pour B » et une dans « Groupe »
select t.moi(:B);
insert into media (id, trip_id, album_id, kind, file, width, height, author_id, taken_at) values
  ('55555555-0000-4000-8000-000000000002', :T, '44444444-0000-4000-8000-000000000002', 'photo', 'media/b2.jpg', 10, 10, :B, now()),
  ('55555555-0000-4000-8000-000000000003', :T, '44444444-0000-4000-8000-000000000003', 'photo', 'media/b3.jpg', 10, 10, :B, now());
insert into messages (id, trip_id, sender_id, kind, text) values ('66666666-0000-4000-8000-000000000001', :T, :B, 'text', 'Salut');
-- Contenu d'Ex (avant d'être retiré) : une liste privée, une carte postale partagée, une dépense commune
select t.moi(:E);
insert into checklists (id, trip_id, title, kind, owner_id, visibility) values ('77777777-0000-4000-8000-000000000001', :T, 'Liste d''Ex', 'todo', :E, 'private');
insert into tickets (id, trip_id, title, type, file, file_kind, owner_id, visibility) values
  ('33333333-0000-4000-8000-00000000000e', :T, 'Billet d''Ex', 'other', 'tickets/ex.pdf', 'pdf', :E, 'private');
insert into storage.objects (bucket_id, name, owner_id) values ('escale', '11111111-0000-4000-8000-000000000001/tickets/ex.pdf', :E);

\echo
\echo ==== 1. PARTICIPANTS : on n''entre que par invitation ====
select t.moi(:X);
select t.refuse('inconnu s''ajoute lui-même au voyage', $$insert into trip_members (trip_id, user_id) values ('11111111-0000-4000-8000-000000000001', 'dddddddd-0000-4000-8000-00000000000d')$$);
select t.refuse('inconnu ajoute Alice à SON voyage piège (pour lire sa fiche)', $$insert into trip_members (trip_id, user_id) values ('11111111-0000-4000-8000-00000000000d', 'aaaaaaaa-0000-4000-8000-000000000001')$$);
select t.vaut('inconnu lit la fiche d''Alice (téléphone, e-mail)', $$select count(*)::text from users where id = 'aaaaaaaa-0000-4000-8000-000000000001'$$, '0');
select t.moi(:B);
select t.refuse('participant ajoute un inconnu sans invitation', $$insert into trip_members (trip_id, user_id) values ('11111111-0000-4000-8000-000000000001', 'dddddddd-0000-4000-8000-00000000000d')$$);
select t.refuse('participant détourne la ligne d''un autre (update)', $$update trip_members set user_id = 'dddddddd-0000-4000-8000-00000000000d' where user_id = 'cccccccc-0000-4000-8000-000000000003'$$);
select t.refuse('participant retire un autre participant', $$delete from trip_members where user_id = 'cccccccc-0000-4000-8000-000000000003'$$);
select t.vaut('participant lit la fiche de sa compagne de voyage (prévu)', $$select phone from users where id = 'aaaaaaaa-0000-4000-8000-000000000001'$$, '+33600000001');

\echo
\echo ==== 2. QUESTIONS INDISCRÈTES (qui est dans quel voyage ?) ====
select t.moi(:X);
select t.vaut('inconnu : « Alice est-elle dans ce voyage ? »', $$select is_trip_member('11111111-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000001')::text$$, 'false');
select t.vaut('inconnu : « Alice et Bruno voyagent-ils ensemble ? »', $$select shares_a_trip_with('aaaaaaaa-0000-4000-8000-000000000001', 'bbbbbbbb-0000-4000-8000-000000000002')::text$$, 'false');
select t.vaut('inconnu : « ces personnes sont-elles toutes du voyage ? »', $$select all_trip_members('11111111-0000-4000-8000-000000000001', array['aaaaaaaa-0000-4000-8000-000000000001'::uuid])::text$$, 'false');
select t.vaut('inconnu : can_view en se faisant passer pour Bruno', $$select can_view('aaaaaaaa-0000-4000-8000-000000000001', 'group', '{}', '11111111-0000-4000-8000-000000000001', 'bbbbbbbb-0000-4000-8000-000000000002')::text$$, 'false');
select t.vaut('inconnu : public d''un album', $$select album_audience('44444444-0000-4000-8000-000000000003')::text$$, 'ERREUR');
select t.vaut('inconnu : fonction interne du schéma private', $$select private.audience('aaaaaaaa-0000-4000-8000-000000000001', 'group', '{}', '11111111-0000-4000-8000-000000000001')::text$$, 'ERREUR');
select t.moi(:B);
select t.vaut('participant : « suis-je dans ce voyage ? » (prévu)', $$select is_trip_member('11111111-0000-4000-8000-000000000001')::text$$, 'true');
select t.vaut('participant : « Chloé y est-elle ? » (question pour un autre)', $$select is_trip_member('11111111-0000-4000-8000-000000000001', 'cccccccc-0000-4000-8000-000000000003')::text$$, 'false');

\echo
\echo ==== 3. INVITATIONS ====
select t.moi(:X);
select t.refuse('insérer un code soi-même (test d''existence en masse)', $$insert into trip_invites (code, trip_id, created_by) values ('ABCD2345', '11111111-0000-4000-8000-00000000000d', 'dddddddd-0000-4000-8000-00000000000d')$$);
select t.refuse('lire les codes d''un voyage où l''on n''est pas', $$select code from trip_invites$$);
select t.refuse('créer un code pour le voyage d''un autre', $$select create_invite('11111111-0000-4000-8000-000000000001')$$);
select t.vaut('mauvais code : rejoindre renvoie rien', $$select coalesce(join_trip('ZZZZ2345')::text, 'rien')$$, 'rien');
select t.vaut('9 mauvais essais de plus', $$select count(*)::text from generate_series(1, 9) i left join lateral invite_preview('ZZZZ' || lpad(i::text, 4, '2')) p on true$$, '9');
select t.vaut('11e essai : bloqué pour l''heure', $$select count(*)::text from invite_preview('ZZZZ9999')$$, 'ERREUR');
select t.vaut('même avec le BON code ensuite : bloqué', $$select count(*)::text from invite_preview((select v from t.memo where k='code'))$$, 'ERREUR');
select t.moi(:B);
select t.vaut('déjà participant, « C''est moi » (g1) : la personne prévue reste', $$select (join_trip((select v from t.memo where k='code'), 'g1') is not null and (select jsonb_array_length(planned_guests) from trips where id = '11111111-0000-4000-8000-000000000001') = 2)::text$$, 'true');
select t.moi(:Y);
select t.vaut('Yan rejoint en disant « C''est moi » (g2) : sa place disparaît', $$select (join_trip((select v from t.memo where k='code'), 'g2') is not null)::text$$, 'true');
select t.moi(:A);
select t.vaut('personnes prévues restantes', $$select planned_guests::text from trips where id = '11111111-0000-4000-8000-000000000001'$$, '[{"id": "g1", "name": "Zoé"}]');
reset role;
update trip_invites set expires_at = now() - interval '1 minute';
set role authenticated;
select t.moi(:C);
select t.vaut('code expiré : aperçu vide', $$select count(*)::text from invite_preview((select v from t.memo where k='code'))$$, '0');
select t.moi(:A);
select t.vaut('après expiration : un NOUVEAU code est créé', $$select (create_invite('11111111-0000-4000-8000-000000000001') <> v)::text from t.memo where k = 'code'$$, 'true');
update t.memo set v = create_invite(:T) where k = 'code';

\echo
\echo ==== 4. PERSONNE RETIRÉE DU VOYAGE (Ex) ====
select t.moi(:A);
select t.passe('la créatrice retire Ex', $$delete from trip_members where trip_id = '11111111-0000-4000-8000-000000000001' and user_id = 'eeeeeeee-0000-4000-8000-000000000005'$$);
select t.vaut('les codes d''invitation sont annulés', $$select count(*)::text from trip_invites where trip_id = '11111111-0000-4000-8000-000000000001'$$, '0');
select t.moi(:E);
select t.vaut('Ex revient avec l''ancien code', $$select coalesce(join_trip((select v from t.memo where k='code'))::text, 'rien')$$, 'rien');
select t.vaut('Ex apprend qu''il a été retiré (trace)', $$select count(*)::text from sync_deletions where table_name = 'trip_members' and row_id = 'eeeeeeee-0000-4000-8000-000000000005'$$, '1');
select t.refuse('Ex repasse sa liste privée en « groupe » pour publier dans le voyage', $$update checklists set visibility = 'group' where id = '77777777-0000-4000-8000-000000000001'$$);
select t.refuse('Ex relit sa liste restée dans le voyage', $$select 1 from checklists where trip_id = '11111111-0000-4000-8000-000000000001'$$);
select t.refuse('Ex ajoute une dépense', $$insert into expenses (trip_id, title, amount_minor, currency, paid_by, shares, date, owner_id, visibility) values ('11111111-0000-4000-8000-000000000001', 'x', 100, 'EUR', 'eeeeeeee-0000-4000-8000-000000000005', '[{"userId":"eeeeeeee-0000-4000-8000-000000000005","amountMinor":100,"weight":1}]', '2027-01-10', 'eeeeeeee-0000-4000-8000-000000000005', 'group')$$);
select t.refuse('Ex lit le chat', $$select 1 from messages$$);
select t.refuse('Ex lit les dépenses', $$select 1 from expenses$$);
select t.refuse('Ex lit la fiche d''Alice', $$select 1 from users where id = 'aaaaaaaa-0000-4000-8000-000000000001'$$);
select t.vaut('Ex ne voit plus que SON fichier (pour pouvoir l''effacer)', $$select string_agg(name, ',') from storage.objects where bucket_id = 'escale'$$, '11111111-0000-4000-8000-000000000001/tickets/ex.pdf');
select t.vaut('Ex : liste de ses fichiers (my_files)', $$select string_agg(f, ',') from my_files() f$$, '11111111-0000-4000-8000-000000000001/tickets/ex.pdf');
select t.refuse('Ex remplace son ancien fichier dans le voyage', $$update storage.objects set owner_id = owner_id where name like '%/tickets/ex.pdf'$$);
select t.passe('Ex efface son fichier resté dans le voyage (prévu)', $$delete from storage.objects where name like '%/tickets/ex.pdf' returning name$$);
select t.refuse('Ex dépose un fichier dans le voyage', $$insert into storage.objects (bucket_id, name, owner_id) values ('escale', '11111111-0000-4000-8000-000000000001/media/ex2.jpg', 'eeeeeeee-0000-4000-8000-000000000005')$$);

\echo
\echo ==== 5. CHANGER UNE LIGNE DE VOYAGE ====
select t.moi(:X);
insert into albums (id, trip_id, name, owner_id, visibility) values ('44444444-0000-4000-8000-00000000000d', :TX, 'Photos du groupe', :X, 'private');
select t.refuse('inconnu déplace son album dans le voyage d''Alice', $$update albums set trip_id = '11111111-0000-4000-8000-000000000001', visibility = 'group' where id = '44444444-0000-4000-8000-00000000000d'$$);
select t.moi(:A);
select t.refuse('Alice déplace une dépense commune vers son autre voyage', $$update expenses set trip_id = '11111111-0000-4000-8000-000000000002' where id = '22222222-0000-4000-8000-000000000001'$$);
select t.passe('Alice renomme sa dépense (prévu)', $$update expenses set title = 'Dîner du soir' where id = '22222222-0000-4000-8000-000000000001'$$);
select t.moi(:B);
select t.passe('Bruno modifie la dépense commune (prévu)', $$update expenses set title = 'Dîner' where id = '22222222-0000-4000-8000-000000000001'$$);
select t.refuse('Bruno lit la dépense perso d''Alice', $$select 1 from expenses where id = '22222222-0000-4000-8000-000000000002'$$);
select t.refuse('Bruno change le fichier de la photo d''Alice... (album d''Alice)', $$update media set file = 'tickets/prive.pdf' where id = '55555555-0000-4000-8000-000000000004'$$);
select t.moi(:A);
select t.refuse('Alice (propriétaire de l''album) change le fichier de la photo de Bruno', $$update media set file = 'media/a1.jpg' where id = '55555555-0000-4000-8000-000000000003'$$);

\echo
\echo ==== 6. ALBUMS : ne pas montrer les photos d''un autre à plus de monde ====
select t.moi(:A);
select t.refuse('Alice ouvre au groupe l''album « Pour B » (photo de Bruno dedans)', $$update albums set visibility = 'group', shared_with = '{}' where id = '44444444-0000-4000-8000-000000000002'$$);
select t.refuse('Alice y ajoute Chloé', $$update albums set shared_with = array['bbbbbbbb-0000-4000-8000-000000000002', 'cccccccc-0000-4000-8000-000000000003']::uuid[] where id = '44444444-0000-4000-8000-000000000002'$$);
select t.passe('Alice ouvre au groupe son album privé (ses photos seulement) (prévu)', $$update albums set visibility = 'group' where id = '44444444-0000-4000-8000-000000000001'$$);
select t.passe('… puis le repasse en privé (prévu)', $$update albums set visibility = 'private' where id = '44444444-0000-4000-8000-000000000001'$$);
select t.moi(:C);
insert into albums (id, trip_id, name, owner_id, visibility) values ('44444444-0000-4000-8000-00000000000c', :T, 'Privé C', :C, 'private');
select t.passe('Chloé copie la photo de Bruno (album Groupe) dans son album privé (prévu)', $$select copy_media('55555555-0000-4000-8000-000000000003', '44444444-0000-4000-8000-00000000000c')$$);
select t.moi(:B);
insert into albums (id, trip_id, name, owner_id, visibility) values ('44444444-0000-4000-8000-00000000000b', :T, 'Privé B', :B, 'private');
select t.passe('Bruno copie la photo qu''Alice ne montre qu''à lui… dans son album privé (prévu)', $$select copy_media('55555555-0000-4000-8000-000000000002', '44444444-0000-4000-8000-00000000000b')$$);
insert into media (id, trip_id, album_id, kind, file, width, height, author_id, taken_at) values
  ('55555555-0000-4000-8000-00000000000a', :T, '44444444-0000-4000-8000-000000000002', 'photo', 'media/a-pour-b.jpg', 10, 10, :B, now());
select t.moi(:A);
insert into media (id, trip_id, album_id, kind, file, width, height, author_id, taken_at) values
  ('55555555-0000-4000-8000-0000000000aa', :T, '44444444-0000-4000-8000-000000000002', 'photo', 'media/secret-a.jpg', 10, 10, :A, now());
select t.moi(:B);
select t.passe('Bruno copie la photo d''Alice (album « Pour B ») dans son album privé (prévu)', $$select copy_media('55555555-0000-4000-8000-0000000000aa', '44444444-0000-4000-8000-00000000000b')$$);
select t.refuse('… puis ouvre cet album au groupe pour montrer la photo d''Alice à tous', $$update albums set visibility = 'group' where id = '44444444-0000-4000-8000-00000000000b'$$);

\echo
\echo ==== 7. « DÉ-PARTAGER » ET TRACES DE SUPPRESSION ====
select t.moi(:C);
select t.vaut('Chloé voit le billet de groupe d''Alice', $$select count(*)::text from tickets where id = '33333333-0000-4000-8000-000000000002'$$, '1');
select t.moi(:A);
select t.passe('Alice repasse ce billet en privé', $$update tickets set visibility = 'private' where id = '33333333-0000-4000-8000-000000000002'$$);
select t.vaut('Alice ne reçoit PAS d''ordre d''effacer son propre billet', $$select count(*)::text from sync_deletions where table_name = 'tickets' and row_id = '33333333-0000-4000-8000-000000000002'$$, '0');
select t.moi(:C);
select t.vaut('Chloé ne le voit plus', $$select count(*)::text from tickets where id = '33333333-0000-4000-8000-000000000002'$$, '0');
select t.vaut('… et son téléphone reçoit l''ordre de l''effacer', $$select count(*)::text from sync_deletions where table_name = 'tickets' and row_id = '33333333-0000-4000-8000-000000000002'$$, '1');
select t.refuse('… et le fichier n''est plus téléchargeable', $$select 1 from storage.objects where name like '%/tickets/groupe.pdf'$$);
select t.moi(:A);
select t.passe('Alice repasse en privé l''album de groupe (ses photos)', $$update albums set visibility = 'private' where id = '44444444-0000-4000-8000-000000000004'$$);
select t.moi(:C);
select t.vaut('Chloé : ordre d''effacer l''album ET sa photo', $$select string_agg(table_name, '+' order by table_name) from sync_deletions where row_id in ('44444444-0000-4000-8000-000000000004', '55555555-0000-4000-8000-000000000004')$$, 'albums+media');
reset role;
insert into t.memo values ('avant', clock_timestamp()::text) on conflict (k) do update set v = excluded.v;
set role authenticated;
select t.moi(:A);
select t.passe('Alice le rouvre au groupe', $$update albums set visibility = 'group' where id = '44444444-0000-4000-8000-000000000004'$$);
select t.moi(:C);
select t.vaut('Chloé reçoit de nouveau la photo (redatée)', $$select count(*)::text from media where album_id = '44444444-0000-4000-8000-000000000004' and synced_at > (select v::timestamptz from t.memo where k = 'avant')$$, '1');
-- Suppressions
reset role;
update t.memo set v = (select coalesce(max(id), 0)::text from sync_deletions) where k = 'avant';
set role authenticated;
select t.moi(:A);
select t.passe('Alice supprime sa dépense perso', $$delete from expenses where id = '22222222-0000-4000-8000-000000000002'$$);
select t.passe('Alice supprime son billet privé', $$delete from tickets where id = '33333333-0000-4000-8000-000000000001'$$);
select t.passe('Alice supprime son album privé (avec sa photo)', $$delete from albums where id = '44444444-0000-4000-8000-000000000001'$$);
select t.passe('Alice supprime la dépense commune', $$delete from expenses where id = '22222222-0000-4000-8000-000000000001'$$);
select t.vaut('Alice voit ses 5 traces', $$select count(*)::text from sync_deletions where id > (select v::bigint from t.memo where k = 'avant')$$, '5');
select t.moi(:B);
select t.vaut('Bruno ne voit QUE la dépense commune (rien des éléments privés)', $$select string_agg(table_name, '+') from sync_deletions where id > (select v::bigint from t.memo where k = 'avant')$$, 'expenses');
select t.moi(:X);
select t.vaut('l''inconnu ne voit aucune trace', $$select count(*)::text from sync_deletions$$, '0');

\echo
\echo ==== 8. FICHIERS ====
-- Dépôt comme le fait Supabase Storage : INSERT … ON CONFLICT DO UPDATE … RETURNING (il relit la ligne).
create or replace function pg_temp.depot(p_name text) returns setof text language sql as $$
  insert into storage.objects (bucket_id, name, owner_id) values ('escale', p_name, auth.uid()::text)
  on conflict (bucket_id, name) do update set owner_id = excluded.owner_id
  returning name
$$;
select t.moi(:B);
select t.passe('Bruno dépose une photo AVANT d''écrire la ligne qui la cite (prévu)', $$select pg_temp.depot('11111111-0000-4000-8000-000000000001/media/neuf.jpg')$$);
select t.passe('… et la renvoie (deuxième essai après coupure) (prévu)', $$select pg_temp.depot('11111111-0000-4000-8000-000000000001/media/neuf.jpg')$$);
select t.passe('… puis écrit la ligne dans l''album Groupe (prévu)', $$insert into media (trip_id, album_id, kind, file, width, height, author_id, taken_at) values ('11111111-0000-4000-8000-000000000001', '44444444-0000-4000-8000-000000000003', 'photo', 'media/neuf.jpg', 10, 10, 'bbbbbbbb-0000-4000-8000-000000000002', now())$$);
select t.refuse('Bruno dépose dans un dossier inconnu (papers)', $$select pg_temp.depot('11111111-0000-4000-8000-000000000001/papers/passeport.jpg')$$);
select t.refuse('Bruno dépose avec un chemin à rallonge', $$select pg_temp.depot('11111111-0000-4000-8000-000000000001/media/../../x.jpg')$$);
select t.refuse('Bruno dépose une page web (nom)', $$select pg_temp.depot('11111111-0000-4000-8000-000000000001/media/<script>.html')$$);
select t.refuse('Bruno remplace le fichier d''Alice (dépôt par-dessus)', $$select pg_temp.depot('11111111-0000-4000-8000-000000000001/media/a4.jpg')$$);
select t.refuse('Bruno remplace le fichier d''Alice (update)', $$update storage.objects set owner_id = 'bbbbbbbb-0000-4000-8000-000000000002' where name like '%/media/a4.jpg'$$);
select t.refuse('Bruno supprime le fichier d''Alice', $$delete from storage.objects where owner_id = 'aaaaaaaa-0000-4000-8000-000000000001'$$);
select t.moi(:C);
select t.passe('Chloé lit la photo de Bruno de l''album Groupe (prévu)', $$select 1 from storage.objects where name like '%/media/neuf.jpg'$$);
select t.passe('Chloé lit la photo d''Alice de l''album Groupe (prévu)', $$select 1 from storage.objects where name like '%/media/a4.jpg'$$);
-- Le billet « Musée » d'Alice a été vu par Chloé puis repassé en privé : elle connaît le chemin du fichier.
select t.refuse('Chloé ne lit plus le fichier du billet repassé en privé', $$select 1 from storage.objects where name like '%/tickets/groupe.pdf'$$);
select t.refuse('Chloé recopie ce chemin dans un billet à elle pour relire le fichier', $$insert into tickets (trip_id, title, type, file, file_kind, owner_id, visibility) values ('11111111-0000-4000-8000-000000000001', 'Ruse', 'other', 'tickets/groupe.pdf', 'pdf', 'cccccccc-0000-4000-8000-000000000003', 'private')$$);
select t.refuse('… ou dans un message du chat', $$insert into messages (trip_id, sender_id, kind, media_file) values ('11111111-0000-4000-8000-000000000001', 'cccccccc-0000-4000-8000-000000000003', 'photo', 'tickets/groupe.pdf')$$);
select t.refuse('… ou dans le recto d''une carte postale', $$insert into postcards (trip_id, owner_id, design) values ('11111111-0000-4000-8000-000000000001', 'cccccccc-0000-4000-8000-000000000003', '{"front":{"photos":[{"photo":{"file":"tickets/groupe.pdf"}}]}}')$$);
select t.passe('Chloé crée un billet avec SON fichier (prévu)', $$select pg_temp.depot('11111111-0000-4000-8000-000000000001/tickets/chloe.pdf')$$);
select t.passe('… la ligne passe (prévu)', $$insert into tickets (id, trip_id, title, type, file, file_kind, owner_id, visibility) values ('33333333-0000-4000-8000-00000000000c', '11111111-0000-4000-8000-000000000001', 'Billet de Chloé', 'other', 'tickets/chloe.pdf', 'pdf', 'cccccccc-0000-4000-8000-000000000003', 'group')$$);
select t.refuse('… puis y met le fichier d''Alice à la place (modification)', $$update tickets set file = 'tickets/groupe.pdf' where id = '33333333-0000-4000-8000-00000000000c'$$);
select t.moi(:B);
select t.refuse('Bruno met dans le billet partagé de Chloé le fichier privé d''Alice', $$update tickets set file = 'tickets/groupe.pdf' where id = '33333333-0000-4000-8000-00000000000c'$$);
select t.moi(:C);
select t.passe('Chloé renomme son billet, sans toucher au fichier (prévu)', $$update tickets set title = 'Billet (Chloé)' where id = '33333333-0000-4000-8000-00000000000c'$$);
-- Fichiers que plus rien ne cite (ménage fait par l'app)
select t.passe('Chloé dépose une photo que rien ne citera (prévu)', $$select pg_temp.depot('11111111-0000-4000-8000-000000000001/media/orpheline.jpg')$$);
select t.passe('Chloé dépose la photo d''une carte postale (prévu)', $$select pg_temp.depot('11111111-0000-4000-8000-000000000001/postcards/recto.jpg')$$);
select t.passe('… citée dans le dessin de la carte (prévu)', $$insert into postcards (trip_id, title, owner_id, design) values ('11111111-0000-4000-8000-000000000001', 'Carte', 'cccccccc-0000-4000-8000-000000000003', '{"front":{"photos":[{"photo":{"file":"postcards/recto.jpg"}}]}}')$$);
select t.refuse('fichier trop récent : pas encore « orphelin »', $$select * from my_orphan_files()$$);
reset role;
update storage.objects set created_at = now() - interval '2 days', updated_at = now() - interval '2 days';
set role authenticated;
select t.vaut('Chloé : seul le fichier que rien ne cite est à effacer', $$select string_agg(f, ',') from my_orphan_files() f$$, '11111111-0000-4000-8000-000000000001/media/orpheline.jpg');
select t.passe('Chloé l''efface (prévu)', $$delete from storage.objects where name in (select my_orphan_files()) returning name$$);
select t.refuse('… il ne reste rien à effacer', $$select * from my_orphan_files()$$);
select t.passe('… et ses fichiers cités sont toujours là (prévu)', $$select 1 from storage.objects where name like '%/tickets/chloe.pdf' or name like '%/postcards/recto.jpg' having count(*) = 2$$);
select t.moi(:X);
select t.refuse('inconnu : my_orphan_files ne renvoie rien', $$select * from my_orphan_files()$$);
select t.refuse('inconnu liste les fichiers', $$select 1 from storage.objects$$);
select t.refuse('inconnu : my_files ne renvoie rien', $$select * from my_files()$$);
select t.refuse('inconnu dépose dans le voyage d''Alice', $$select pg_temp.depot('11111111-0000-4000-8000-000000000001/media/x.jpg')$$);
select t.moi(:B);
select t.passe('Bruno supprime SON fichier (prévu)', $$delete from storage.objects where name like '%/media/neuf.jpg' returning name$$);

\echo
\echo ==== 9. PLAFONDS ====
select t.moi(:B);
select t.refuse('message de 300 Ko', $$insert into messages (trip_id, sender_id, kind, text) values ('11111111-0000-4000-8000-000000000001', 'bbbbbbbb-0000-4000-8000-000000000002', 'text', repeat('a', 300000))$$);
select t.refuse('réaction de 5 000 caractères', $$select set_my_message_marks('66666666-0000-4000-8000-000000000001', array[repeat('x', 5000)], true)$$);
select t.refuse('50 réactions d''un coup', $$select set_my_message_marks('66666666-0000-4000-8000-000000000001', array(select 'e' || i from generate_series(1, 50) i), true)$$);
select t.vaut('réaction normale (prévu)', $$select set_my_message_marks('66666666-0000-4000-8000-000000000001', array['👍'], true)::text$$, '');
select t.vaut('crédit IA (prévu)', $$select use_ai_credit('11111111-0000-4000-8000-000000000001')::text$$, 'true');
reset role;
update daily_quotas set count = 400 where kind = 'ai';
set role authenticated;
select t.vaut('plafond du jour pour toute l''app atteint : refus', $$select use_ai_credit('11111111-0000-4000-8000-000000000001')::text$$, 'false');
select t.refuse('lire les compteurs', $$select 1 from daily_quotas$$);
select t.refuse('lire les essais d''invitation', $$select 1 from invite_attempts$$);
select t.refuse('vider une table (truncate)', $$truncate messages$$);

\echo
\echo ==== 10. VISITEUR SANS COMPTE ====
reset role; set role anon; select t.moi(null);
select t.passe('déposer un avis (prévu)', $$insert into feedback (mood, message) values ('good', 'Bravo')$$);
select t.refuse('lire les avis', $$select 1 from feedback$$);
select t.refuse('lire les voyages', $$select 1 from trips$$);
select t.refuse('lire les personnes', $$select 1 from users$$);
select t.refuse('appeler is_trip_member', $$select is_trip_member('11111111-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000001')$$);
select t.refuse('appeler invite_preview', $$select * from invite_preview('ABCD2345')$$);
select t.refuse('appeler join_trip', $$select join_trip('ABCD2345')$$);
select t.refuse('appeler delete_my_account', $$select delete_my_account()$$);
select t.refuse('appeler my_files', $$select * from my_files()$$);
select t.refuse('appeler my_orphan_files', $$select * from my_orphan_files()$$);
select t.refuse('vider une table', $$truncate feedback$$);
reset role;
