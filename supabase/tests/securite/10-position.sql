-- Partager sa position : ce que la base doit refuser et permettre.
\set ON_ERROR_STOP 0
\set A '''aaaaaaaa-0000-4000-8000-000000000001'''
\set B '''bbbbbbbb-0000-4000-8000-000000000002'''
\set C '''cccccccc-0000-4000-8000-000000000003'''
\set D '''dddddddd-0000-4000-8000-000000000004'''
\set T '''11111111-0000-4000-8000-000000000001'''
insert into auth.users (id, email) values (:A, 'a@x.fr'), (:B, 'b@x.fr'), (:C, 'c@x.fr'), (:D, 'd@x.fr');
insert into users (id, name, color) values (:A, 'Alice', '#F2603F'), (:B, 'Bruno', '#3366FF'), (:C, 'Chloé', '#33AA66'), (:D, 'Dan', '#33AA66');
set role authenticated;
select t.moi(:A);
insert into trips (id, name, start_date, end_date, created_by, sealed) values (:T, 'Voyage protégé', '2000-01-01', '2000-01-01', :A, 'bg2:AAAA');
insert into trips (id, name, start_date, end_date, created_by) values ('11111111-0000-4000-8000-000000000002', 'Clair', '2027-01-01', '2027-01-02', :A);
insert into t.memo values ('code', create_invite(:T)), ('clair', create_invite('11111111-0000-4000-8000-000000000002'));
select t.moi(:B); select join_trip((select v from t.memo where k = 'code')); select join_trip((select v from t.memo where k = 'clair'));
select t.moi(:C); select join_trip((select v from t.memo where k = 'code'));
-- Rien par défaut
select t.moi(:A);
select t.vaut('par défaut : personne ne partage', $$select count(*) from trip_positions('11111111-0000-4000-8000-000000000001')$$, '0');
select t.vaut('bouger sans avoir partagé ne crée rien', $$select count(*) from move_position('11111111-0000-4000-8000-000000000001', '{"bbbbbbbb-0000-4000-8000-000000000002":"bg2:X"}')$$, '0');
-- Alice partage avec Bruno seul
select t.passe('partager avec Bruno', $$select share_position('11111111-0000-4000-8000-000000000001', 3600, '{"bbbbbbbb-0000-4000-8000-000000000002":"bg2:POURB"}')$$);
select t.vaut('Alice voit son partage, sans la position', $$select viewer_id || coalesce(box, '-') from trip_positions('11111111-0000-4000-8000-000000000001')$$, 'bbbbbbbb-0000-4000-8000-000000000002-');
select t.moi(:B);
select t.vaut('Bruno reçoit la position', $$select box || left_seconds from trip_positions('11111111-0000-4000-8000-000000000001')$$, 'bg2:POURB3600');
select t.moi(:C);
select t.refuse('Chloé, du même voyage, ne voit rien', $$select * from trip_positions('11111111-0000-4000-8000-000000000001')$$);
select t.refuse('Chloé lit la table', 'select * from live_positions');
select t.passe('Chloé partage aussi', $$select share_position('11111111-0000-4000-8000-000000000001', 600, '{"bbbbbbbb-0000-4000-8000-000000000002":"bg2:C1"}')$$);
select stop_position(:T, array[:B]::uuid[]);
select stop_position();
select t.moi(:B);
select t.vaut('Chloé n''a arrêté que le sien', $$select string_agg(box, ',') from trip_positions('11111111-0000-4000-8000-000000000001')$$, 'bg2:POURB');
select t.refuse('Bruno écrit dans la table', $$insert into live_positions values ('11111111-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000001', 'bbbbbbbb-0000-4000-8000-000000000002', now(), now(), 'bg2:Z')$$);
select t.refuse('Bruno prolonge le partage d''Alice', $$update live_positions set ends_at = now() + interval '9 days'$$);
select t.refuse('Bruno efface la table', 'delete from live_positions');
-- Étranger
select t.moi(:D);
select t.refuse('étranger : lire', $$select * from trip_positions('11111111-0000-4000-8000-000000000001')$$);
select t.refuse('étranger : partager', $$select share_position('11111111-0000-4000-8000-000000000001', 3600, '{"bbbbbbbb-0000-4000-8000-000000000002":"bg2:X"}')$$);
select t.refuse('étranger : bouger', $$select * from move_position('11111111-0000-4000-8000-000000000001', '{}')$$);
-- Demandes abusives
select t.moi(:A);
select t.refuse('partager avec un étranger', $$select share_position('11111111-0000-4000-8000-000000000001', 3600, '{"dddddddd-0000-4000-8000-000000000004":"bg2:X"}')$$);
select t.refuse('partager avec soi', $$select share_position('11111111-0000-4000-8000-000000000001', 3600, '{"aaaaaaaa-0000-4000-8000-000000000001":"bg2:X"}')$$);
select t.refuse('position en clair', $$select share_position('11111111-0000-4000-8000-000000000001', 3600, '{"cccccccc-0000-4000-8000-000000000003":"48.85,2.35"}')$$);
select t.refuse('position en clair, en bougeant', $$select * from move_position('11111111-0000-4000-8000-000000000001', '{"bbbbbbbb-0000-4000-8000-000000000002":"48.85,2.35"}')$$);
select t.refuse('enveloppe énorme', $$select share_position('11111111-0000-4000-8000-000000000001', 3600, jsonb_build_object('cccccccc-0000-4000-8000-000000000003', 'bg2:' || repeat('A', 3000)))$$);
select t.refuse('sans fin', $$select share_position('11111111-0000-4000-8000-000000000001', null, '{"cccccccc-0000-4000-8000-000000000003":"bg2:X"}')$$);
select t.refuse('un an', $$select share_position('11111111-0000-4000-8000-000000000001', 31536000, '{"cccccccc-0000-4000-8000-000000000003":"bg2:X"}')$$);
select t.refuse('durée négative', $$select share_position('11111111-0000-4000-8000-000000000001', -5, '{"cccccccc-0000-4000-8000-000000000003":"bg2:X"}')$$);
select t.refuse('personne', $$select share_position('11111111-0000-4000-8000-000000000001', 3600, '{}')$$);
select t.refuse('une liste', $$select share_position('11111111-0000-4000-8000-000000000001', 3600, '[1]')$$);
select t.refuse('voyage en clair', $$select share_position('11111111-0000-4000-8000-000000000002', 3600, '{"bbbbbbbb-0000-4000-8000-000000000002":"bg2:X"}')$$);
-- Bouger : une seule position gardée, la durée ne change pas
select t.vaut('bouger', $$select viewer_id::text from move_position('11111111-0000-4000-8000-000000000001', '{"bbbbbbbb-0000-4000-8000-000000000002":"bg2:B2","cccccccc-0000-4000-8000-000000000003":"bg2:C2"}')$$, 'bbbbbbbb-0000-4000-8000-000000000002');
select t.moi(:C);
select t.refuse('bouger n''ouvre rien à Chloé', $$select * from trip_positions('11111111-0000-4000-8000-000000000001')$$);
reset role;
select t.vaut('aucun historique', 'select count(*) || max(box) from live_positions', '1bg2:B2');
-- L'heure de fin est passée
update live_positions set ends_at = now() - interval '1 second';
set role authenticated; select t.moi(:B);
select t.refuse('fini : plus rien', $$select * from trip_positions('11111111-0000-4000-8000-000000000001')$$);
reset role;
select t.vaut('fini : effacé', 'select count(*) from live_positions', '0');
-- Arrêter, puis bouger depuis un autre appareil
set role authenticated; select t.moi(:A);
select share_position(:T, 3600, '{"bbbbbbbb-0000-4000-8000-000000000002":"bg2:B3","cccccccc-0000-4000-8000-000000000003":"bg2:C3"}');
select stop_position(:T, array[:C]::uuid[]);
select t.vaut('un partage arrêté ne repart pas', $$select string_agg(viewer_id::text, ',') from move_position('11111111-0000-4000-8000-000000000001', '{"cccccccc-0000-4000-8000-000000000003":"bg2:C4"}')$$, 'bbbbbbbb-0000-4000-8000-000000000002');
-- Bruno quitte le voyage
select t.moi(:B);
delete from trip_members where trip_id = :T and user_id = :B;
select t.refuse('parti : plus rien', $$select * from trip_positions('11111111-0000-4000-8000-000000000001')$$);
reset role;
select t.vaut('parti : partage effacé', 'select count(*) from live_positions', '0');
set role authenticated; select t.moi(:A);
select share_position(:T, 3600, '{"cccccccc-0000-4000-8000-000000000003":"bg2:C5"}');
select t.moi(:C); select share_position(:T, 3600, '{"aaaaaaaa-0000-4000-8000-000000000001":"bg2:A5"}');
select t.moi(:A);
delete from trip_members where trip_id = :T and user_id = :C;
reset role;
select t.vaut('retirée : les deux sens sont effacés', 'select count(*) from live_positions', '0');
set role anon; select t.moi(null);
select t.refuse('visiteur : lire', $$select * from trip_positions('11111111-0000-4000-8000-000000000001')$$);
select t.refuse('visiteur : arrêter', 'select stop_position()');
select t.refuse('visiteur : table', 'select * from live_positions');
reset role;
