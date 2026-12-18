\set ON_ERROR_STOP 1
\set A '''aaaaaaaa-0000-4000-8000-000000000001'''
\set B '''bbbbbbbb-0000-4000-8000-000000000002'''
\set T '''11111111-0000-4000-8000-000000000001'''
set role authenticated;
select set_config('request.jwt.claim.sub', :A, false);
insert into users (id, name, color) values (:A, 'Alice', '#F2603F');
insert into trips (id, name, start_date, end_date, created_by) values (:T, 'Lisbonne', '2027-01-10', '2027-01-15', :A);
reset role; insert into trip_invites (code, trip_id, created_by) values ('ABCD2345', :T, :A); set role authenticated;
insert into checklists (id, trip_id, title, kind, owner_id, visibility) values
 ('c1000000-0000-4000-8000-000000000001', :T, 'Valise commune', 'packing', :A, 'group'),
 ('c1000000-0000-4000-8000-000000000002', :T, 'Mes affaires', 'packing', :A, 'private');
insert into checklist_items (id, checklist_id, trip_id, label, category, added_by) values
 ('c2000000-0000-4000-8000-000000000001', 'c1000000-0000-4000-8000-000000000001', :T, 'Crème', 'misc', :A);
-- Billet d'abord sans lien, puis l'événement, puis le billet avec le lien (comme l'app)
insert into tickets (id, trip_id, type, title, owner_id, visibility, plan_event_id) values
 ('d1000000-0000-4000-8000-000000000001', :T, 'flight', 'Vol', :A, 'group', null);
insert into plan_events (id, trip_id, type, title, starts_at, start_timezone, owner_id, visibility, ticket_id) values
 ('d2000000-0000-4000-8000-000000000001', :T, 'flight', 'Vol', '2027-01-10T06:30:00Z', 'Europe/Paris', :A, 'group', 'd1000000-0000-4000-8000-000000000001');
update tickets set plan_event_id = 'd2000000-0000-4000-8000-000000000001' where id = 'd1000000-0000-4000-8000-000000000001';
insert into messages (id, trip_id, sender_id, kind, text, status) values
 ('e1000000-0000-4000-8000-000000000001', :T, :A, 'text', 'On part !', 'sent');
select set_config('request.jwt.claim.sub', :B, false);
insert into users (id, name, color) values (:B, 'Bruno', '#3366FF');
select join_trip('ABCD2345');
select 'B listes (attendu 1)' as t, count(*) from checklists;
select 'B lignes (1)' as t, count(*) from checklist_items;
select 'B billet lié' as t, plan_event_id is not null from tickets;
select 'B messages (1)' as t, count(*) from messages;
update checklist_items set done = true, done_by = :B, done_at = now() where id = 'c2000000-0000-4000-8000-000000000001';
select 'B a coché' as t, done from checklist_items;
insert into messages (id, trip_id, sender_id, kind, text, status) values
 ('e1000000-0000-4000-8000-000000000002', :T, :B, 'text', 'Top', 'sent');
update plan_events set title = 'Bidouillé' where id = 'd2000000-0000-4000-8000-000000000001';
select 'titre inchangé (Vol)' as t, title from plan_events;
do $$ begin
  insert into messages (id, trip_id, sender_id, kind, text, status) values
   ('e1000000-0000-4000-8000-000000000003', '11111111-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000001', 'text', 'faux', 'sent');
  raise exception 'aurait dû échouer';
exception when insufficient_privilege then null; end $$;
select 'usurpation refusée' as t;
select set_config('request.jwt.claim.sub', :A, false);
delete from checklists where id = 'c1000000-0000-4000-8000-000000000001';
select set_config('request.jwt.claim.sub', :B, false);
select 'traces vues par B' as t, table_name from sync_deletions order by table_name;
