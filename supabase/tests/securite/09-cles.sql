-- Nouvelle clé au départ de quelqu'un, liens de 7 jours, appareils : ce que la base doit refuser et permettre.
\set ON_ERROR_STOP 0
\set A '''aaaaaaaa-0000-4000-8000-000000000001'''
\set B '''bbbbbbbb-0000-4000-8000-000000000002'''
\set C '''cccccccc-0000-4000-8000-000000000003'''
\set T '''11111111-0000-4000-8000-000000000001'''
insert into auth.users (id, email) values (:A, 'a@x.fr'), (:B, 'b@x.fr'), (:C, 'c@x.fr');
insert into auth.sessions (user_id, user_agent, ip) values (:A, 'iPhone', '10.0.0.1'), (:B, 'Android', '10.0.0.2');
insert into auth.sessions (user_id, user_agent, not_after) values (:A, 'vieux', now() - interval '1 day');
insert into users (id, name, color) values (:A, 'Alice', '#F2603F'), (:B, 'Bruno', '#3366FF'), (:C, 'Chloé', '#33AA66');
set role authenticated;
select t.moi(:A);
insert into trips (id, name, start_date, end_date, created_by, sealed) values (:T, 'Voyage protégé', '2000-01-01', '2000-01-01', :A, 'bg2:AAAA');
insert into trips (id, name, start_date, end_date, created_by) values ('11111111-0000-4000-8000-000000000002', 'Clair', '2027-01-01', '2027-01-02', :A);
-- Liens
select create_invite(:T) as code \gset
select t.vaut('un lien vaut 7 jours', $$select round(extract(epoch from expires_at - now()) / 86400) from trip_invites$$, '7');
select t.vaut('même lien pour tous', $$select (create_invite('11111111-0000-4000-8000-000000000001') = code)::text from trip_invites$$, 'true');
insert into t.memo values ('code', :'code');
select t.vaut('pas de départ : aucune clé à changer', $$select rotate_trip_key('11111111-0000-4000-8000-000000000001', 0, 'bg2:P', '{"aaaaaaaa-0000-4000-8000-000000000001":"bg2:X"}')$$, 'false');
select t.refuse('étranger au départ : aucun état', 'select * from trip_key_state');
select t.moi(:B); select join_trip((select v from t.memo where k = 'code'));
select t.moi(:C); select join_trip((select v from t.memo where k = 'code'));
-- Bruno part DE LUI-MÊME
select t.moi(:B);
delete from trip_members where trip_id = :T and user_id = :B;
select t.refuse('parti : lire l''état des clés', 'select * from trip_key_state');
select t.refuse('parti : son ancien lien ne marche plus', $$select 1 where join_trip((select v from t.memo where k = 'code')) is not null$$);
select t.refuse('parti : changer la clé', $$select rotate_trip_key('11111111-0000-4000-8000-000000000001', 0, 'bg2:P', '{}')$$);
select t.moi(:C);
select t.vaut('restée : le voyage demande une clé', $$select epoch || due::text from trip_key_state$$, '0true');
select t.refuse('restée mais pas créatrice : changer la clé', $$select rotate_trip_key('11111111-0000-4000-8000-000000000001', 0, 'bg2:P', '{"aaaaaaaa-0000-4000-8000-000000000001":"bg2:X","cccccccc-0000-4000-8000-000000000003":"bg2:Y"}')$$);
select t.refuse('écrire l''état à la main', 'update trip_key_state set due = false');
select t.refuse('écrire une clé à la main', $$insert into trip_keys values ('11111111-0000-4000-8000-000000000001', 1, 'bg2:Z')$$);
select t.refuse('écrire une enveloppe à la main', $$insert into trip_key_boxes values ('11111111-0000-4000-8000-000000000001', 1, 'cccccccc-0000-4000-8000-000000000003', 'bg2:Z')$$);
select t.moi(:A);
select t.vaut('il manque une personne', $$select rotate_trip_key('11111111-0000-4000-8000-000000000001', 0, 'bg2:P', '{"aaaaaaaa-0000-4000-8000-000000000001":"bg2:X"}')$$, 'false');
select t.vaut('une enveloppe pour Bruno, déjà parti', $$select rotate_trip_key('11111111-0000-4000-8000-000000000001', 0, 'bg2:P', '{"aaaaaaaa-0000-4000-8000-000000000001":"bg2:X","bbbbbbbb-0000-4000-8000-000000000002":"bg2:B","cccccccc-0000-4000-8000-000000000003":"bg2:Y"}')$$, 'false');
select t.vaut('mauvais numéro', $$select rotate_trip_key('11111111-0000-4000-8000-000000000001', 4, 'bg2:P', '{"aaaaaaaa-0000-4000-8000-000000000001":"bg2:X","cccccccc-0000-4000-8000-000000000003":"bg2:Y"}')$$, 'false');
select t.refuse('clé en clair', $$select rotate_trip_key('11111111-0000-4000-8000-000000000001', 0, 'maclé', '{"aaaaaaaa-0000-4000-8000-000000000001":"bg2:X","cccccccc-0000-4000-8000-000000000003":"bg2:Y"}')$$);
select t.refuse('enveloppe vide', $$select rotate_trip_key('11111111-0000-4000-8000-000000000001', 0, 'bg2:P', '{"aaaaaaaa-0000-4000-8000-000000000001":"bg2:X","cccccccc-0000-4000-8000-000000000003":null}')$$);
select t.refuse('enveloppes qui n''en sont pas', $$select rotate_trip_key('11111111-0000-4000-8000-000000000001', 0, 'bg2:P', '[1]')$$);
select create_invite(:T);
select t.vaut('changement accepté', $$select rotate_trip_key('11111111-0000-4000-8000-000000000001', 0, 'bg2:P', '{"aaaaaaaa-0000-4000-8000-000000000001":"bg2:X","cccccccc-0000-4000-8000-000000000003":"bg2:Y"}')$$, 'true');
select t.vaut('un 2e téléphone arrive trop tard', $$select rotate_trip_key('11111111-0000-4000-8000-000000000001', 0, 'bg2:P', '{"aaaaaaaa-0000-4000-8000-000000000001":"bg2:X","cccccccc-0000-4000-8000-000000000003":"bg2:Y"}')$$, 'false');
select t.vaut('état', $$select epoch || due::text from trip_key_state$$, '1false');
select t.vaut('les liens d''avant sont annulés', 'select count(*) from trip_invites', '0');
select t.vaut('je ne vois que MON enveloppe', $$select string_agg(box, ',') from trip_key_boxes$$, 'bg2:X');
select t.moi(:C);
select t.vaut('Chloé voit la sienne', $$select string_agg(box, ',') from trip_key_boxes$$, 'bg2:Y');
select t.moi(:B);
select t.refuse('Bruno : aucune enveloppe', 'select * from trip_key_boxes');
select t.refuse('Bruno : aucune clé', 'select * from trip_keys');
-- Chloé est retirée : son enveloppe disparaît
select t.moi(:A);
delete from trip_members where trip_id = :T and user_id = :C;
select t.vaut('nouveau départ : à refaire', $$select epoch || due::text from trip_key_state$$, '1true');
select t.vaut('voyage en clair : jamais concerné', $$select count(*) from trip_key_state where trip_id = '11111111-0000-4000-8000-000000000002'$$, '0');
-- Appareils
select t.vaut('mes appareils seulement, sans les périmés', $$select string_agg(user_agent, ',') from my_devices()$$, 'iPhone');
select t.vaut('aucune adresse Internet dans la réponse', $$select count(*) from my_devices() d where to_jsonb(d)::text like '%10.0.0%'$$, '0');
select t.refuse('lire les sessions directement', 'select * from auth.sessions');
reset role;
select t.vaut('l''enveloppe de Chloé est partie avec elle', $$select count(*) from trip_key_boxes where user_id = 'cccccccc-0000-4000-8000-000000000003'$$, '0');
set role anon; select t.moi(null);
select t.refuse('visiteur : appareils', 'select * from my_devices()');
select t.refuse('visiteur : états', 'select * from trip_key_state');
select t.refuse('visiteur : changer la clé', $$select rotate_trip_key('11111111-0000-4000-8000-000000000001', 1, 'bg2:P', '{}')$$);
-- Suppression du voyage : tout part
set role authenticated; select t.moi(:A);
select t.passe('supprimer le voyage', $$delete from trips where id = '11111111-0000-4000-8000-000000000001'$$);
reset role;
select t.vaut('plus aucune clé', 'select (select count(*) from trip_key_state) + (select count(*) from trip_keys) + (select count(*) from trip_key_boxes)', '0');
