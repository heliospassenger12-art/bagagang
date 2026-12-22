-- Revue de nuit du 22/12/2026 — INVENTAIRE (tout doit écrire « ok »).
-- Base neuve : 00-faux-supabase.sql, schema.sql, 01-outils.sql, puis ce fichier (rôle propriétaire).
\set QUIET 1
\echo ==== INVENTAIRE : tables, règles, fonctions, droits ====
select t.vaut('tables de public sans RLS',
  $$select count(*)::text from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity$$, '0');
select t.vaut('tables avec trip_id sans règle restrictive _members_only (hors trips, invitations, traces, signalements)',
  $$select coalesce(string_agg(c.relname, ',' order by c.relname), '') from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'r'
       and exists (select 1 from pg_attribute a where a.attrelid = c.oid and a.attname = 'trip_id' and not a.attisdropped)
       and not exists (select 1 from pg_policy p where p.polrelid = c.oid and not p.polpermissive)
       and c.relname not in ('trip_members', 'trip_invites', 'sync_deletions', 'message_reports')$$, '');
select t.vaut('tables avec trip_id sans déclencheur _keep_trip',
  $$select coalesce(string_agg(c.relname, ',' order by c.relname), '') from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'r'
       and exists (select 1 from pg_attribute a where a.attrelid = c.oid and a.attname = 'trip_id' and not a.attisdropped)
       and not exists (select 1 from pg_trigger g where g.tgrelid = c.oid and g.tgname like '%_keep_trip')
       and c.relname not in ('trip_members', 'sync_deletions', 'message_reports')$$, '');
select t.vaut('tables écrites par l''app sans plafond _row_size',
  $$select coalesce(string_agg(c.relname, ',' order by c.relname), '') from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'r'
       and has_table_privilege('authenticated', c.oid, 'insert')
       and not exists (select 1 from pg_trigger g where g.tgrelid = c.oid and g.tgname like '%_row_size')
       and c.relname not in ('trip_members', 'feedback')$$, '');
select t.vaut('fonctions « security definer » sans search_path fixé',
  $$select count(*)::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname in ('public', 'private') and p.prosecdef
       and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) c where c like 'search_path=%')$$, '0');
select t.vaut('fonctions de public/private exécutables par un visiteur sans compte (anon)',
  $$select coalesce(string_agg(p.proname, ',' order by p.proname), '') from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname in ('public', 'private') and has_function_privilege('anon', p.oid, 'execute')
       and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')$$, '');
-- Corrigé le 22/12 avec le correctif : le droit de déposer un avis est maintenant donné PAR COLONNES
-- (le visiteur ne choisit plus `created_at`) ; il n'apparaît donc plus comme un droit sur la table entière.
select t.vaut('droits de anon sur des tables entières (attendu : aucun)',
  $$select coalesce(string_agg(table_name || '=' || privilege_type, ',' order by table_name, privilege_type), '')
      from information_schema.role_table_grants where grantee = 'anon' and table_schema = 'public'$$, '');
select t.vaut('droits de anon par colonnes (attendu : déposer un avis, sans created_at)',
  $$select coalesce(string_agg(table_name || '.' || column_name || '=' || privilege_type, ',' order by table_name, column_name, privilege_type), '')
      from information_schema.role_column_grants where grantee = 'anon' and table_schema = 'public'$$,
  'feedback.app_version=INSERT,feedback.id=INSERT,feedback.message=INSERT,feedback.mood=INSERT,feedback.platform=INSERT');
select t.vaut('droits de authenticated sur feedback (attendu : les mêmes 5 colonnes)',
  $$select coalesce(string_agg(column_name, ',' order by column_name), '')
      from information_schema.role_column_grants where grantee = 'authenticated' and table_schema = 'public' and table_name = 'feedback'$$,
  'app_version,id,message,mood,platform');
select t.vaut('fonctions de private exécutables par une personne connectée (attendu : aucune)',
  $$select coalesce(string_agg(p.proname, ',' order by p.proname), '') from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'private' and has_function_privilege('authenticated', p.oid, 'execute')$$, '');
select t.vaut('fonctions de public/private exécutables par « tout le monde » (PUBLIC)',
  $$select count(*)::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace,
           lateral aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
     where n.nspname in ('public', 'private') and a.grantee = 0 and a.privilege_type = 'EXECUTE'
       and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')$$, '0');
select t.vaut('compteurs du jour : aucun droit pour l''app',
  $$select (has_table_privilege('authenticated', 'daily_counts', 'select') or has_table_privilege('authenticated', 'daily_counts', 'insert')
            or has_table_privilege('anon', 'daily_counts', 'select'))::text$$, 'false');
select t.vaut('droits de PUBLIC sur les tables',
  $$select count(*)::text from information_schema.role_table_grants where grantee = 'PUBLIC' and table_schema in ('public', 'private')$$, '0');
select t.vaut('fonctions « definer » exécutables par authenticated qui ne lisent jamais auth.uid()',
  $$select coalesce(string_agg(p.proname, ',' order by p.proname), '') from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname in ('public', 'private') and p.prosecdef and p.prorettype <> 'trigger'::regtype
       and has_function_privilege('authenticated', p.oid, 'execute')
       and p.prosrc !~ 'auth\.uid\(\)'
       and p.proname not in ('is_trip_member', 'shares_a_trip_with')$$, '');
select t.vaut('tables de l''app où une commande n''a aucune règle permissive (hors cas voulus)',
  $$select coalesce(string_agg(x.relname || ':' || x.cmd, ',' order by x.relname, x.cmd), '')
      from (select c.relname, k.cmd from pg_class c join pg_namespace n on n.oid = c.relnamespace,
                   (values ('r', 'select'), ('a', 'insert'), ('w', 'update'), ('d', 'delete')) k(code, cmd)
             where n.nspname = 'public' and c.relkind = 'r'
               and has_table_privilege('authenticated', c.oid, k.cmd)
               and not exists (select 1 from pg_policy p where p.polrelid = c.oid and p.polpermissive and p.polcmd in (k.code, '*'))) x$$,
  'users:delete');
select t.vaut('temps réel : tables annoncées sans RLS',
  $$select count(*)::text from pg_publication_tables pt join pg_class c on c.relname = pt.tablename
      join pg_namespace n on n.oid = c.relnamespace and n.nspname = pt.schemaname
     where pt.pubname = 'supabase_realtime' and not c.relrowsecurity$$, '0');
select t.vaut('temps réel : ni invitations, ni signalements, ni compteurs annoncés',
  $$select count(*)::text from pg_publication_tables
     where pubname = 'supabase_realtime'
       and tablename in ('trip_invites', 'message_reports', 'invite_attempts', 'ai_requests', 'events_requests', 'daily_quotas', 'feedback', 'users')$$, '0');
