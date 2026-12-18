\set ON_ERROR_STOP 1
\set A '''aaaaaaaa-0000-4000-8000-000000000001'''
\set B '''bbbbbbbb-0000-4000-8000-000000000002'''
\set C '''cccccccc-0000-4000-8000-000000000003'''
\set T '''11111111-0000-4000-8000-000000000001'''
set role authenticated;
-- A s'inscrit, crée un voyage, deux dépenses et une invitation
select set_config('request.jwt.claim.sub', :A, false);
insert into users (id, name, color) values (:A, 'Alice', '#F2603F');
insert into trips (id, name, start_date, end_date, created_by) values (:T, 'Lisbonne', '2027-01-10', '2027-01-15', :A);
insert into expenses (id, trip_id, title, amount_minor, currency, paid_by, shares, date, owner_id, visibility)
values ('22222222-0000-4000-8000-000000000001', :T, 'Dîner', 3000, 'EUR', :A,
        '[{"userId":"aaaaaaaa-0000-4000-8000-000000000001","amountMinor":3000,"weight":1}]', '2027-01-10', :A, 'group'),
       ('22222222-0000-4000-8000-000000000002', :T, 'Perso', 500, 'EUR', :A,
        '[{"userId":"aaaaaaaa-0000-4000-8000-000000000001","amountMinor":500,"weight":1}]', '2027-01-10', :A, 'private');
reset role; insert into trip_invites (code, trip_id, created_by) values ('ABCD2345', :T, :A); set role authenticated;
-- B s'inscrit, regarde l'aperçu, rejoint
select set_config('request.jwt.claim.sub', :B, false);
insert into users (id, name, color) values (:B, 'Bruno', '#3366FF');
select 'avant: voyages vus par B' as t, count(*) from trips;
select 'aperçu' as t, name, member_count from invite_preview('abcd2345');
select 'join' as t, join_trip(' abcd2345 ');
select 'join 2e fois' as t, join_trip('ABCD2345');
select 'B voit voyages' as t, count(*) from trips;
select 'B voit dépenses (attendu 1)' as t, count(*) from expenses;
select 'B voit users (attendu 2)' as t, count(*) from users;
select 'membres' as t, user_id = :A as alice, position from trip_members order by position;
-- A supprime la dépense commune : B la voit dans les traces
select set_config('request.jwt.claim.sub', :A, false);
delete from expenses where id = '22222222-0000-4000-8000-000000000001';
select set_config('request.jwt.claim.sub', :B, false);
select 'trace vue par B' as t, table_name, row_id from sync_deletions;
-- C, inconnu, ne voit rien et ne rejoint pas avec un faux code
select set_config('request.jwt.claim.sub', :C, false);
insert into users (id, name, color) values (:C, 'Chloé', '#22AA55');
select 'C traces (0)' as t, count(*) from sync_deletions;
select 'C aperçu faux code (0)' as t, count(*) from invite_preview('ZZZZ2345');
select 'C faux code : rien (t)' as t, join_trip('ZZZZ2345') is null;
-- synced_at bouge à la modification
select set_config('request.jwt.claim.sub', :A, false);
select synced_at as avant from trips \gset
update trips set name = 'Lisbonne 2027' where id = :T;
select 'synced_at avance' as t, synced_at > :'avant' from trips;
-- A retire B : B est prévenu
delete from trip_members where trip_id = :T and user_id = :B;
select set_config('request.jwt.claim.sub', :B, false);
select 'B prévenu du retrait' as t, table_name from sync_deletions where table_name = 'trip_members';
select 'B ne voit plus le voyage (0)' as t, count(*) from trips;
-- A supprime le voyage : trace visible par A
select set_config('request.jwt.claim.sub', :A, false);
delete from trips where id = :T;
select 'traces de A' as t, table_name, count(*) from sync_deletions group by 1, 2 order by 2;
