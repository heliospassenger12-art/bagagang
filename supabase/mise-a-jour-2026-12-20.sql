-- =============================================================================
-- BagaGang — compteur discret (20 décembre 2026)
-- =============================================================================
-- À exécuter UNE fois dans Supabase (SQL Editor) sur une base déjà installée.
-- Peut être relancé sans danger. Une base NEUVE n'en a pas besoin : schema.sql le contient.
-- Ajoute UNE fonction de lecture (des totaux, rien d'autre). Ne change aucune donnée.

-- -----------------------------------------------------------------------------
-- Compteur discret : chiffres d'usage, pour la propriétaire du projet seulement
-- -----------------------------------------------------------------------------
-- Uniquement des TOTAUX : aucun nom, aucun message, aucune photo, aucun lieu.
-- Personne ne peut l'appeler depuis l'app (schéma `private`, droits retirés plus bas).
-- À lire dans Supabase > SQL Editor :   select * from private.usage_stats();
-- Pas de « security definer » : la fonction lit avec les droits de qui l'appelle.
create or replace function private.usage_stats()
returns table (indicateur text, valeur bigint)
language sql stable
set search_path = public, pg_temp
as $$
  with activite as (
              select trip_id, created_at as at from expenses
    union all select trip_id, created_at from media
    union all select trip_id, created_at from messages
    union all select trip_id, created_at from plan_events
    union all select trip_id, created_at from tickets
    union all select trip_id, created_at from postcards
    union all select trip_id, created_at from montages
    union all select trip_id, created_at from albums
    union all select trip_id, created_at from checklists
    union all select trip_id, created_at from checklist_items
  ),
  voyage as (
    select t.id, t.created_at, t.start_date, t.end_date,
      (select count(*) from trip_members m where m.trip_id = t.id) as personnes,
      (select max(a.at) from activite a where a.trip_id = t.id) as derniere_activite,
      exists (select 1 from activite a where a.trip_id = t.id and a.at::date >= t.start_date) as utilise_pendant
    from trips t
  )
  select v.indicateur, v.valeur
  from (values
    (1,  'Comptes',                                   (select count(*) from users where not is_simulated)),
    (2,  'Nouveaux comptes (7 derniers jours)',       (select count(*) from users where not is_simulated and created_at > now() - interval '7 days')),
    (3,  'Nouveaux comptes (30 derniers jours)',      (select count(*) from users where not is_simulated and created_at > now() - interval '30 days')),
    (4,  'Voyages créés',                             (select count(*) from voyage)),
    (5,  'Voyages créés (30 derniers jours)',         (select count(*) from voyage where created_at > now() - interval '30 days')),
    (6,  'Voyages à plusieurs (2 personnes ou plus)', (select count(*) from voyage where personnes >= 2)),
    (7,  'Voyages actifs (7 derniers jours)',         (select count(*) from voyage where derniere_activite > now() - interval '7 days')),
    (8,  'Voyages actifs (30 derniers jours)',        (select count(*) from voyage where derniere_activite > now() - interval '30 days')),
    (9,  'Voyages terminés',                          (select count(*) from voyage where end_date < current_date)),
    (10, 'Voyages terminés, utilisés pendant le séjour', (select count(*) from voyage where end_date < current_date and utilise_pendant)),
    (11, 'Avis reçus (30 derniers jours)',            (select count(*) from feedback where created_at > now() - interval '30 days'))
  ) as v(n, indicateur, valeur)
  order by v.n
$$;
revoke all on function private.usage_stats() from public, anon, authenticated;
