-- Chiffrement de bout en bout : ce que la base doit refuser, et ce qui doit continuer à marcher.
\set ON_ERROR_STOP 0
\set A '''aaaaaaaa-0000-4000-8000-000000000001'''
\set B '''bbbbbbbb-0000-4000-8000-000000000002'''
\set C '''cccccccc-0000-4000-8000-000000000003'''
\set T '''11111111-0000-4000-8000-000000000001'''
insert into auth.users (id, email) values (:A, 'a@x.fr'), (:B, 'b@x.fr'), (:C, 'c@x.fr');
set role authenticated;
select t.moi(:A);
insert into users (id, name, color) values (:A, 'Alice', '#F2603F');
select t.vaut('version', 'select sealing_version()', '1');
select t.passe('créer un voyage chiffré', $$insert into trips (id, name, start_date, end_date, created_by, sealed, planned_guests)
  values ('11111111-0000-4000-8000-000000000001', 'Voyage protégé', '2000-01-01', '2000-01-01', 'aaaaaaaa-0000-4000-8000-000000000001', 'bg2:AAAA', '[{"id":"g1","name":"bg2:x"},{"id":"g2","name":"bg2:y"}]')$$);
select t.passe('voyage en clair : toujours possible (anciens voyages)', $$insert into trips (id, name, start_date, end_date, created_by)
  values ('11111111-0000-4000-8000-000000000002', 'Clair', '2027-01-01', '2027-01-02', 'aaaaaaaa-0000-4000-8000-000000000001')$$);
select t.refuse('repasser un voyage en clair', $$update trips set sealed = null where id = '11111111-0000-4000-8000-000000000001'$$);
select t.refuse('contenu qui n''est pas chiffré', $$update trips set sealed = 'bonjour' where id = '11111111-0000-4000-8000-000000000001'$$);
select t.refuse('message en clair dans un voyage chiffré', $$insert into messages (trip_id, sender_id, text)
  values ('11111111-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000001', 'coucou')$$);
select t.passe('message chiffré', $$insert into messages (id, trip_id, sender_id, sealed, media_file)
  values ('33333333-0000-4000-8000-000000000001', '11111111-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000001', 'bg2:BBBB', 'chat/a.jpg')$$);
select t.refuse('vieille version : écrire du clair sans toucher au contenu chiffré', $$update messages set text = 'en clair' where id = '33333333-0000-4000-8000-000000000001'$$);
select t.refuse('vieille version : renommer un voyage chiffré', $$update trips set name = 'Lisbonne en clair' where id = '11111111-0000-4000-8000-000000000001'$$);
select t.refuse('changer la devise sans la clé', $$update trips set base_currency = 'JPY' where id = '11111111-0000-4000-8000-000000000001'$$);
select t.passe('créer un voyage en clair', $$insert into trips (id, name, start_date, end_date, created_by) values ('11111111-0000-4000-8000-0000000000cc', 'Clair', '2027-01-01', '2027-01-02', 'aaaaaaaa-0000-4000-8000-000000000001')$$);
select t.refuse('fermer un voyage en clair avec n''importe quoi', $$update trips set sealed = 'bg2:ZZ' where id = '11111111-0000-4000-8000-0000000000cc'$$);
select t.refuse('ligne chiffrée dans un voyage en clair', $$insert into messages (trip_id, sender_id, sealed) values ('11111111-0000-4000-8000-0000000000cc', 'aaaaaaaa-0000-4000-8000-000000000001', 'bg2:ZZ')$$);
select t.passe('voyage en clair : toujours modifiable', $$update trips set name = 'Clair 2' where id = '11111111-0000-4000-8000-0000000000cc'$$);
select t.passe('retirer ce voyage', $$delete from trips where id = '11111111-0000-4000-8000-0000000000cc'$$);
select t.refuse('rouvrir un message en clair', $$update messages set sealed = null, text = 'x' where id = '33333333-0000-4000-8000-000000000001'$$);
select t.passe('message en clair dans un voyage en clair', $$insert into messages (trip_id, sender_id, text)
  values ('11111111-0000-4000-8000-000000000002', 'aaaaaaaa-0000-4000-8000-000000000001', 'coucou')$$);
select t.passe('dépense chiffrée, valeurs neutres', $$insert into expenses (trip_id, title, amount_minor, currency, paid_by, shares, date, owner_id, visibility, sealed)
  values ('11111111-0000-4000-8000-000000000001', '·', 1, 'EUR', 'aaaaaaaa-0000-4000-8000-000000000001',
  '[{"userId":"aaaaaaaa-0000-4000-8000-000000000001","amountMinor":1,"weight":1}]', '2000-01-01', 'aaaaaaaa-0000-4000-8000-000000000001', 'group', 'bg2:CCCC')$$);
select t.refuse('devise changée après une dépense : refus entier, jamais un voyage illisible', $$update trips set base_currency = 'USD', sealed = 'bg2:USD' where id = '11111111-0000-4000-8000-000000000001'$$);
select t.refuse('contenu chiffré démesuré', $$update messages set sealed = 'bg2:' || repeat('A', 360001) where id = '33333333-0000-4000-8000-000000000001'$$);
select t.passe('contenu chiffré de 300 Ko', $$update messages set sealed = 'bg2:' || repeat('A', 300000) where id = '33333333-0000-4000-8000-000000000001'$$);
-- Trousseau
select t.vaut('trousseau : premier enregistrement', $$select store_keyring('bg2:K1', 0)$$, 'true');
select t.vaut('trousseau : un 2e téléphone ne l''écrase pas', $$select store_keyring('bg2:K2', 0)$$, 'false');
select t.vaut('trousseau : version lue', $$select store_keyring('bg2:K3', 1)$$, 'true');
select t.vaut('trousseau : version périmée', $$select store_keyring('bg2:K4', 1)$$, 'false');
select t.vaut('trousseau : contenu', $$select sealed || version from keyrings$$, 'bg2:K32');
select t.refuse('trousseau en clair', $$select store_keyring('mes clés', 2)$$);
select t.refuse('écrire le trousseau sans la fonction', $$update keyrings set sealed = 'bg2:X'$$);
select t.refuse('effacer le trousseau sans la fonction', $$delete from keyrings$$);
-- Coordonnées
select t.passe('sa carte dans son voyage', $$insert into trip_cards (trip_id, user_id, sealed) values ('11111111-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000001', 'bg2:DDDD')$$);
select t.passe('mettre sa carte à jour', $$update trip_cards set sealed = 'bg2:EEEE' where user_id = 'aaaaaaaa-0000-4000-8000-000000000001'$$);
select t.refuse('carte en clair', $$update trip_cards set sealed = '+33600000000'$$);
select t.refuse('déplacer sa carte', $$update trip_cards set trip_id = '11111111-0000-4000-8000-000000000002'$$);
select create_invite(:T) as code \gset
insert into t.memo values ('code', :'code');
-- B, d'abord étranger
select t.moi(:B);
insert into users (id, name, color) values (:B, 'Bruno', '#3366FF');
select t.refuse('étranger : lire les cartes', 'select * from trip_cards');
select t.refuse('étranger : lire un trousseau', 'select * from keyrings');
select t.refuse('étranger : déposer une carte', $$insert into trip_cards (trip_id, user_id, sealed) values ('11111111-0000-4000-8000-000000000001', 'bbbbbbbb-0000-4000-8000-000000000002', 'bg2:F')$$);
select t.refuse('étranger : signaler', $$select report_sealed_message('33333333-0000-4000-8000-000000000001', 'abuse', 'faux')$$);
select t.vaut('aperçu : contenu chiffré joint', $$select name || sealed from invite_preview((select v from t.memo where k = 'code'))$$, 'Voyage protégébg2:AAAA');
select t.passe('rejoindre', $$select join_trip((select v from t.memo where k = 'code'), 'g1')$$);
select t.vaut('« C''est moi » retire la bonne place, l''autre reste chiffrée', $$select planned_guests::text from trips where sealed is not null$$, '[{"id": "g2", "name": "bg2:y"}]');
select t.passe('participant : lire la carte d''Alice', 'select * from trip_cards');
select t.refuse('participant : changer la carte d''Alice', $$update trip_cards set sealed = 'bg2:PIRATE'$$);
select t.refuse('participant : déposer une carte au nom d''Alice', $$insert into trip_cards (trip_id, user_id, sealed) values ('11111111-0000-4000-8000-000000000001', 'cccccccc-0000-4000-8000-000000000003', 'bg2:F')$$);
select t.refuse('participant : lire le trousseau d''Alice', 'select * from keyrings');
select t.passe('participant : modifier le voyage chiffré', $$update trips set sealed = 'bg2:GGGG' where id = '11111111-0000-4000-8000-000000000001'$$);
select t.passe('sa carte à lui', $$insert into trip_cards (trip_id, user_id, sealed) values ('11111111-0000-4000-8000-000000000001', 'bbbbbbbb-0000-4000-8000-000000000002', 'bg2:F')$$);
select t.passe('signaler le message chiffré d''un autre', $$select report_sealed_message('33333333-0000-4000-8000-000000000001', 'abuse', 'texte lu', null)$$);
select t.refuse('lire les signalements', 'select * from message_reports');
-- Départ : sa carte part avec lui
delete from trip_members where trip_id = :T and user_id = :B;
select t.refuse('parti : lire les cartes', 'select * from trip_cards');
reset role;
select t.vaut('parti : sa carte est effacée', $$select count(*) from trip_cards$$, '1');
select t.vaut('signalement : parole de la personne, pas une copie', $$select message_text || from_reporter from message_reports$$, 'texte lutrue');
-- Visiteur sans compte
set role anon;
select t.moi(null);
select t.refuse('visiteur : version', 'select sealing_version()');
select t.refuse('visiteur : trousseaux', 'select * from keyrings');
select t.refuse('visiteur : cartes', 'select * from trip_cards');
select t.refuse('visiteur : enregistrer un trousseau', $$select store_keyring('bg2:x', 0)$$);
-- Suppression du compte
set role authenticated;
select t.moi(:A);
update users set sealed = 'bg2:FICHE' where id = :A;
select delete_my_account();
reset role;
select t.vaut('compte supprimé : plus de trousseau', 'select count(*) from keyrings', '0');
select t.vaut('compte supprimé : plus de carte', 'select count(*) from trip_cards', '0');
select t.vaut('compte supprimé : fiche chiffrée effacée', $$select coalesce(sealed, 'vide') || name from users where id = 'aaaaaaaa-0000-4000-8000-000000000001'$$, 'videCompte supprimé');
select count(*) from private.usage_stats();
