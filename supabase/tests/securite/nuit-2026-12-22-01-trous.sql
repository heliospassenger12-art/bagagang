-- Revue de nuit du 22/12/2026 — TROUS SUSPECTÉS.
-- Même convention que 02-attaques.sql : « ok » = la base refuse, « ECHEC » = l'attaque passe (trou prouvé).
-- Base neuve : 00-faux-supabase.sql, schema.sql, 01-outils.sql, puis ce fichier.
-- Attentes corrigées le 22/12 avec le correctif (marquées « CORRIGÉ ») : là où la base, pour ne pas
-- faire perdre un changement à l'app en ligne, CORRIGE la valeur au lieu de refuser la ligne.
\set QUIET 1
\set A '''aaaaaaaa-0000-4000-8000-000000000001'''
\set B '''bbbbbbbb-0000-4000-8000-000000000002'''
\set C '''cccccccc-0000-4000-8000-000000000003'''
\set E '''eeeeeeee-0000-4000-8000-000000000005'''
\set X '''dddddddd-0000-4000-8000-00000000000d'''
\set T '''11111111-0000-4000-8000-000000000001'''
insert into auth.users (id) values (:A), (:B), (:C), (:E), (:X) on conflict do nothing;
set role authenticated;
select t.moi(:A);
insert into users (id, name, color) values (:A, 'Alice', '#F2603F');
insert into trips (id, name, start_date, end_date, created_by, planned_guests)
  values (:T, 'Lisbonne', '2027-01-10', '2027-01-15', :A, '[{"id":"g1","name":"Zoé"},{"id":"g2","name":"Yan"},{"id":"g3","name":"Léa"}]');
insert into t.memo values ('code', create_invite(:T));
select t.moi(:B); insert into users (id, name, color) values (:B, 'Bruno', '#3366FF'); select join_trip((select v from t.memo where k='code')) is not null as b;
select t.moi(:C); insert into users (id, name, color) values (:C, 'Chloé', '#22AA55'); select join_trip((select v from t.memo where k='code')) is not null as c;
select t.moi(:E); insert into users (id, name, color) values (:E, 'Ex', '#999999');     select join_trip((select v from t.memo where k='code')) is not null as e;
select t.moi(:X); insert into users (id, name, color) values (:X, 'Inconnu', '#000000');

\echo ==== 1. VISITEUR SANS COMPTE : plafond des avis (300 par jour) ====
reset role; set role anon;
select t.refuse('anon : 400 avis antidatés (created_at choisi par le visiteur) passent sous le plafond',
  $$insert into feedback (message, created_at) select repeat('x', 2000), '2000-01-01' from generate_series(1, 400)$$);
select t.refuse('anon : et le plafond ne les voit toujours pas (400 de plus)',
  $$insert into feedback (message, created_at) select repeat('x', 2000), '2000-01-01' from generate_series(1, 400)$$);
reset role;
select t.vaut('avis en base après l''attaque (attendu : 300 au plus)', $$select (count(*) <= 300)::text from feedback$$, 'true');
delete from feedback;
set role anon;
select t.passe('anon : 300 avis normaux (prévu)', $$insert into feedback (message) select 'spam' from generate_series(1, 300)$$);
reset role; set role authenticated; select t.moi(:A);
select t.passe('ensuite une vraie personne peut encore donner son avis (sinon : un visiteur ferme la boîte à avis pour la journée)',
  $$insert into feedback (message) values ('Mon vrai avis')$$);
reset role; delete from feedback; set role authenticated;

\echo ==== 2. NOUVELLE FONCTION : « fermée par défaut » ? ====
reset role;
create function public.nuit_nouvelle_fonction() returns integer language sql security definer set search_path = public, pg_temp as $$ select count(*)::integer from public.users $$;
select t.vaut('fonction créée APRÈS le durcissement : exécutable par anon ?', $$select has_function_privilege('anon', 'public.nuit_nouvelle_fonction()', 'execute')::text$$, 'false');
select t.vaut('… par authenticated ?', $$select has_function_privilege('authenticated', 'public.nuit_nouvelle_fonction()', 'execute')::text$$, 'false');
set role anon;
select t.refuse('anon l''appelle vraiment', $$select public.nuit_nouvelle_fonction()$$);
reset role; drop function public.nuit_nouvelle_fonction(); set role authenticated;

\echo ==== 3. RÉACTIONS : 12 au plus par personne et par message ====
select t.moi(:A);
insert into messages (id, trip_id, sender_id, text) values ('66666666-0000-4000-8000-000000000001', :T, :A, 'Salut');
select t.moi(:B);
-- CORRIGÉ : la 13e réaction est maintenant une erreur ; on la capte pour continuer le fichier.
select t.refuse('Bruno : 500 réactions différentes en une demande',
  $$select count(*) from (select toggle_message_reaction('66666666-0000-4000-8000-000000000001', 'e' || i) from generate_series(1, 500) i) s having count(*) > 0$$);
select count(*) as douze_reactions from (select toggle_message_reaction('66666666-0000-4000-8000-000000000001', 'e' || i) from generate_series(1, 12) i) s;
select t.refuse('Bruno : une 13e réaction', $$select 1 from (select toggle_message_reaction('66666666-0000-4000-8000-000000000001', 'e13')) s$$);
select t.passe('Bruno retire une de ses réactions (prévu)', $$select 1 from (select toggle_message_reaction('66666666-0000-4000-8000-000000000001', 'e1')) s$$);
select t.vaut('Bruno : nombre de réactions différentes posées seul avec toggle_message_reaction (attendu 12 au plus)',
  $$select ((select count(*) from jsonb_object_keys(reactions)) <= 12)::text from messages where id = '66666666-0000-4000-8000-000000000001'$$, 'true');
select t.vaut('… taille du message d''Alice gonflé par Bruno (octets, attendu < 2000)',
  $$select (octet_length(reactions::text) < 2000)::text from messages where id = '66666666-0000-4000-8000-000000000001'$$, 'true');

\echo ==== 4. PERSONNE PARTIE : « plus aucune écriture » (fonctions dédiées) ====
select t.moi(:E);
insert into albums (id, trip_id, name, owner_id) values ('44444444-0000-4000-8000-00000000000e', :T, 'Privé de Ex', :E);
insert into media (id, trip_id, album_id, kind, file, width, height, author_id, taken_at)
  values ('55555555-0000-4000-8000-00000000000e', :T, '44444444-0000-4000-8000-00000000000e', 'photo', 'media/e1.jpg', 1, 1, :E, now());
select t.passe('Ex quitte le voyage (prévu)', $$delete from trip_members where trip_id = '11111111-0000-4000-8000-000000000001' and user_id = 'eeeeeeee-0000-4000-8000-000000000005'$$);
select t.refuse('Ex ajoute une photo par insert direct (témoin : refusé)',
  $$insert into media (trip_id, album_id, kind, file, width, height, author_id, taken_at) values ('11111111-0000-4000-8000-000000000001', '44444444-0000-4000-8000-00000000000e', 'photo', 'media/e2.jpg', 1, 1, 'eeeeeeee-0000-4000-8000-000000000005', now())$$);
select t.refuse('Ex, parti, crée encore des lignes dans le voyage avec copy_media',
  $$select copy_media('55555555-0000-4000-8000-00000000000e', '44444444-0000-4000-8000-00000000000e')$$);
select t.refuse('Ex, parti, modifie encore une ligne du voyage avec set_media_favorite',
  $$select 1 from (select set_media_favorite('55555555-0000-4000-8000-00000000000e', true)) s$$);
reset role;
select t.vaut('lignes de média de Ex dans le voyage après son départ (attendu 1, non modifiée)',
  $$select count(*)::text || '/' || sum(cardinality(favorite_by))::text from media where album_id = '44444444-0000-4000-8000-00000000000e'$$, '1/0');
set role authenticated;

\echo ==== 5. PERSONNES PRÉVUES : un participant vide la liste en partant puis en revenant ====
select t.moi(:B);
select t.vaut('Bruno, déjà là, rappelle join_trip avec « C''est moi » (témoin : rien ne bouge)',
  $$select join_trip((select v from t.memo where k='code'), 'g1') is not null and (select jsonb_array_length(planned_guests) from trips)::text = '3'$$, 'true');
do $$ declare g text; begin
  foreach g in array array['g1', 'g2', 'g3'] loop
    delete from trip_members where trip_id = '11111111-0000-4000-8000-000000000001' and user_id = 'bbbbbbbb-0000-4000-8000-000000000002';
    perform join_trip((select v from t.memo where k='code'), g);
  end loop; end $$;
select t.vaut('personnes prévues restantes après 3 allers-retours de Bruno (attendu 3)', $$select jsonb_array_length(planned_guests)::text from trips$$, '3');

\echo ==== 6. DÉTAILS MODIFIABLES PAR TOUT PARTICIPANT ====
select t.moi(:A);
insert into expenses (trip_id, title, amount_minor, currency, paid_by, shares, date, owner_id, visibility)
  values (:T, 'Dîner', 3000, 'EUR', :A, '[{"userId":"aaaaaaaa-0000-4000-8000-000000000001","amountMinor":3000,"weight":1}]', '2027-01-10', :A, 'group');
select t.moi(:C);
-- CORRIGÉ : la devise est GARDÉE sans erreur (un téléphone en retard renvoie tout le voyage avec un
-- autre changement, qui doit passer). On vérifie donc la valeur enregistrée, et que le reste passe.
select t.refuse('Chloé (pas créatrice) change la devise du voyage alors qu''une dépense existe',
  $$with u as (update trips set base_currency = 'JPY', destination = 'Lisbonne' where id = '11111111-0000-4000-8000-000000000001' returning base_currency)
    select 1 from u where base_currency = 'JPY'$$);
select t.vaut('… la devise est restée, l''autre changement est passé',
  $$select base_currency || '/' || destination from trips where id = '11111111-0000-4000-8000-000000000001'$$, 'EUR/Lisbonne');
select t.refuse('Chloé écrit un message « système » dans le chat',
  $$insert into messages (trip_id, sender_id, kind, text) values ('11111111-0000-4000-8000-000000000001', 'cccccccc-0000-4000-8000-000000000003', 'system', 'Alice a quitté le voyage')$$);
-- CORRIGÉ : un message trop ancien n'est pas refusé (l'app en ligne envoie la date du téléphone, et
-- perdrait le message) : il prend la date du serveur. On vérifie donc la date enregistrée.
select t.refuse('Chloé antidate un message (created_at choisi par elle)',
  $$with i as (insert into messages (trip_id, sender_id, text, created_at) values ('11111111-0000-4000-8000-000000000001', 'cccccccc-0000-4000-8000-000000000003', 'Je l''avais dit avant', '2020-01-01') returning created_at)
    select 1 from i where created_at < now() - interval '8 days'$$);
select t.refuse('Chloé antidate ensuite ce message par une modification',
  $$with u as (update messages set created_at = '2020-01-01' where text = 'Je l''avais dit avant' returning created_at)
    select 1 from u where created_at < now() - interval '8 days'$$);
select t.refuse('Chloé postdate un message (2099)',
  $$with i as (insert into messages (trip_id, sender_id, text, created_at) values ('11111111-0000-4000-8000-000000000001', 'cccccccc-0000-4000-8000-000000000003', 'Du futur', '2099-01-01') returning created_at)
    select 1 from i where created_at > now() + interval '10 minutes'$$);
select t.refuse('Chloé pose une dépense commune avec une part négative (Bruno « doit » −9 990 €)',
  $$insert into expenses (trip_id, title, amount_minor, currency, paid_by, shares, date, owner_id, visibility) values ('11111111-0000-4000-8000-000000000001', 'Taxi', 1000, 'EUR', 'cccccccc-0000-4000-8000-000000000003', '[{"userId":"cccccccc-0000-4000-8000-000000000003","amountMinor":1000000,"weight":1},{"userId":"bbbbbbbb-0000-4000-8000-000000000002","amountMinor":-999000,"weight":1}]', '2027-01-10', 'cccccccc-0000-4000-8000-000000000003', 'group')$$);

\echo ==== 7. SOUS-GROUPE : une personne sortie continue à recevoir ses membres ====
select t.moi(:A);
insert into subgroups (id, trip_id, name, member_ids, color, created_by) values ('88888888-0000-4000-8000-000000000001', :T, 'Secret', array[:A::uuid, :B::uuid], 'coral', :A);
select t.moi(:B);
insert into plan_events (id, trip_id, title, starts_at, start_timezone, owner_id, attendee_mode, attendee_subgroup_id, attendee_ids)
  values ('99999999-0000-4000-8000-000000000001', :T, 'Apéro', '2027-01-11 18:00+00', 'Europe/Lisbon', :B, 'subgroup', '88888888-0000-4000-8000-000000000001', array[:A::uuid, :B::uuid]);
select t.moi(:A);
update subgroups set member_ids = array[:A::uuid] where id = '88888888-0000-4000-8000-000000000001';
update subgroups set member_ids = array[:A::uuid, :C::uuid] where id = '88888888-0000-4000-8000-000000000001';
select t.moi(:B);
select t.refuse('Bruno, sorti du sous-groupe, ne le voit plus (témoin)', $$select 1 from subgroups$$);
select t.vaut('… mais son événement lui apprend que Chloé y est entrée après sa sortie (attendu : false)',
  $$select ('cccccccc-0000-4000-8000-000000000003' = any (attendee_ids))::text from plan_events where id = '99999999-0000-4000-8000-000000000001'$$, 'false');

\echo ==== 8. SCHÉMA private : question « X est-il dans ce voyage ? » ====
select t.moi(:X);
select t.vaut('inconnu : private.is_trip_member pour Alice (schéma non exposé par l''API ; défense en profondeur)',
  $$select private.is_trip_member('11111111-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000001')::text$$, 'ERREUR');
select t.vaut('inconnu : private.shares_a_trip_with(Alice, Bruno)',
  $$select private.shares_a_trip_with('aaaaaaaa-0000-4000-8000-000000000001', 'bbbbbbbb-0000-4000-8000-000000000002')::text$$, 'ERREUR');

\echo ==== 9. FICHIERS : noms « . » et « .. » ====
select t.moi(:C);
select t.refuse('Chloé dépose un fichier nommé « .. »',
  $$insert into storage.objects (bucket_id, name, owner_id) values ('escale', '11111111-0000-4000-8000-000000000001/media/..', 'cccccccc-0000-4000-8000-000000000003')$$);

\echo ==== 10. INTERRUPTEURS INTERNES (GUC) : seulement avec du SQL libre, pas par API ====
-- L'API PostgREST n'expose pas set_config ; ces deux lignes montrent seulement que la protection
-- repose sur un réglage de session que n'importe quel rôle peut écrire. (Annulé à la fin : rollback.)
begin;
select t.moi(:C);
select set_config('escale.claiming_guest', 'on', false) as interrupteur;
select t.refuse('Chloé (pas créatrice) réécrit la liste des personnes prévues',
  $$with u as (update trips set planned_guests = '[{"id":"z","name":"Pirate"}]' where id = '11111111-0000-4000-8000-000000000001' returning planned_guests)
    select 1 from u where planned_guests @> '[{"id":"z"}]'$$);
select set_config('escale.claiming_guest', '', false) as interrupteur;
select set_config('bagagang.handover', '11111111-0000-4000-8000-000000000001', false) as interrupteur;
select t.refuse('Chloé se nomme créatrice du voyage',
  $$update trips set created_by = 'cccccccc-0000-4000-8000-000000000003' where id = '11111111-0000-4000-8000-000000000001'$$);
select set_config('bagagang.handover', '', false) as interrupteur;
rollback;

\echo ==== 11. ALBUM : montrer la photo d un autre à quelqu un qui (re)vient dans le voyage ====
-- Bruno partage un album « pour Alice seule » avec SA photo. Alice et Chloé s'entendent : Chloé part
-- d'elle-même (le code reste valable), Alice prépare un album « pour Chloé », y copie la photo, Chloé revient.
reset role; delete from trip_invites; set role authenticated;
select t.moi(:A); insert into t.memo values ('code2', create_invite(:T));
select t.moi(:B);
insert into albums (id, trip_id, name, owner_id, visibility, shared_with) values ('44444444-0000-4000-8000-0000000000b1', :T, 'Pour Alice seule', :B, 'custom', array[:A::uuid]);
insert into media (id, trip_id, album_id, kind, file, width, height, author_id, taken_at)
  values ('55555555-0000-4000-8000-0000000000b1', :T, '44444444-0000-4000-8000-0000000000b1', 'photo', 'media/b-secret.jpg', 1, 1, :B, now());
select t.moi(:A);
insert into albums (id, trip_id, name, owner_id, visibility, shared_with) values ('44444444-0000-4000-8000-0000000000a1', :T, 'Pour Chloé', :A, 'custom', array[:C::uuid]);
select t.refuse('témoin : Chloé encore là, Alice copie la photo de Bruno dans l album « pour Chloé »',
  $$select copy_media('55555555-0000-4000-8000-0000000000b1', '44444444-0000-4000-8000-0000000000a1')$$);
select t.moi(:C);
delete from trip_members where trip_id = :T and user_id = :C;
select t.moi(:A);
insert into albums (id, trip_id, name, owner_id, visibility, shared_with) values ('44444444-0000-4000-8000-0000000000a2', :T, 'Pour Chloé (bis)', :A, 'custom', array[:C::uuid]);
-- CORRIGÉ : deux protections. (a) L'album « pour Chloé », créé pendant qu'elle est partie, est
-- enregistré PRIVÉ (elle est retirée du partage sans erreur) : y copier la photo redevient un usage
-- prévu (album privé d'Alice). (b) Pour un album qui citerait déjà Chloé (ligne d'avant le correctif,
-- imitée ici en écrivant comme propriétaire de la base), la copie est refusée.
select t.vaut('Chloé partie : l''album « pour Chloé » créé par Alice est enregistré privé',
  $$select visibility::text || shared_with::text from albums where id = '44444444-0000-4000-8000-0000000000a2'$$, 'private{}');
select t.refuse('Chloé partie : Alice ajoute Chloé au partage d''un album existant',
  $$with u as (update albums set visibility = 'custom', shared_with = array['cccccccc-0000-4000-8000-000000000003']::uuid[] where id = '44444444-0000-4000-8000-0000000000a2' returning visibility)
    select 1 from u where visibility = 'custom'$$);
reset role;
alter table albums disable trigger albums_protect_audience;
insert into albums (id, trip_id, name, owner_id, visibility, shared_with) values ('44444444-0000-4000-8000-0000000000a3', :T, 'Ancienne ligne', :A, 'custom', array[:C::uuid]);
alter table albums enable trigger albums_protect_audience;
set role authenticated; select t.moi(:A);
select t.refuse('Chloé partie : Alice copie la photo de Bruno dans un album partagé avec Chloé',
  $$select copy_media('55555555-0000-4000-8000-0000000000b1', '44444444-0000-4000-8000-0000000000a3')$$);
select t.moi(:C);
select join_trip((select v from t.memo where k='code2')) is not null as chloe_revient;
select t.refuse('Chloé, revenue, voit la photo que Bruno n avait montrée qu à Alice',
  $$select 1 from media where file = 'media/b-secret.jpg'$$);
