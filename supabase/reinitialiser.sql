-- =============================================================================
-- BagaGang — remise à zéro de la base, AVANT de recoller schema.sql
-- =============================================================================
--
-- À utiliser SEULEMENT si schema.sql a déjà été collé une fois et que la base ne contient
-- encore rien d'important (phase de test) : TOUT ce qui est dans le schéma « public »
-- (voyages, dépenses, messages…) est effacé. Les comptes (e-mails de connexion) sont gardés.
--
-- Mode d'emploi : SQL Editor > New query > coller ce fichier > Run ;
-- puis New query > coller schema.sql > Run.
-- =============================================================================

-- Règles d'accès aux fichiers (elles s'appuient sur des fonctions du schéma public).
drop policy if exists escale_files_insert on storage.objects;
drop policy if exists escale_files_update on storage.objects;
drop policy if exists escale_files_select on storage.objects;

-- Tout le schéma public, puis le même schéma vide qu'un projet Supabase neuf.
drop schema public cascade;
create schema public;
grant usage on schema public to postgres, anon, authenticated, service_role;
grant all on schema public to postgres, service_role;
alter default privileges in schema public grant all on tables to postgres, anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to postgres, anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to postgres, anon, authenticated, service_role;
