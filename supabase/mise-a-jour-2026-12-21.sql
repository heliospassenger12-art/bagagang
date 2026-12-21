-- =============================================================================
-- BagaGang — « Pourquoi pas » (21 décembre 2026)
-- =============================================================================
-- À exécuter UNE fois dans Supabase (SQL Editor) sur une base déjà installée.
-- Peut être relancé sans danger. Une base NEUVE n'en a pas besoin : schema.sql le contient.
-- Ajoute UNE colonne à trip_interests. Ne change aucune donnée existante.
-- Les règles d'accès (RLS) de la table s'appliquent telles quelles à la nouvelle colonne.

alter table trip_interests
  add column if not exists maybes jsonb not null default '[]'::jsonb;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'trip_interests_maybes_check') then
    alter table trip_interests add constraint trip_interests_maybes_check
      check (jsonb_typeof(maybes) = 'array' and jsonb_array_length(maybes) <= 60);
  end if;
end $$;
