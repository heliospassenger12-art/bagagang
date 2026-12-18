-- Outils de test : chaque vérification écrit « ok » ou « ECHEC ».
create schema if not exists t;
grant usage on schema t to anon, authenticated;
create table if not exists t.memo (k text primary key, v text);
grant all on t.memo to anon, authenticated;
create or replace function t.moi(p uuid) returns void language plpgsql as $$
begin perform set_config('request.jwt.claim.sub', coalesce(p::text, ''), false); end $$;
-- Doit être refusé : erreur, ou aucune ligne touchée / renvoyée.
create or replace function t.refuse(label text, q text) returns void language plpgsql as $$
declare n bigint;
begin
  execute q; get diagnostics n = row_count;
  if n = 0 then raise notice 'ok     % → rien (0 ligne)', label;
  else raise warning 'ECHEC  % → % ligne(s) : aurait dû être refusé', label, n; end if;
exception when others then
  raise notice 'ok     % → refusé [%] %', label, sqlstate, left(sqlerrm, 70);
end $$;
-- Doit marcher et toucher / renvoyer au moins une ligne.
create or replace function t.passe(label text, q text) returns void language plpgsql as $$
declare n bigint;
begin
  execute q; get diagnostics n = row_count;
  if n > 0 then raise notice 'ok     % → accepté (% ligne)', label, n;
  else raise warning 'ECHEC  % → 0 ligne : aurait dû marcher', label; end if;
exception when others then
  raise warning 'ECHEC  % → erreur [%] %', label, sqlstate, sqlerrm;
end $$;
-- Une requête qui renvoie UNE valeur, comparée au résultat attendu.
create or replace function t.vaut(label text, q text, attendu text) returns void language plpgsql as $$
declare v text;
begin
  execute q into v;
  if v is not distinct from attendu then raise notice 'ok     % = %', label, coalesce(v, 'NULL');
  else raise warning 'ECHEC  % = % (attendu %)', label, coalesce(v, 'NULL'), coalesce(attendu, 'NULL'); end if;
exception when others then
  if attendu = 'ERREUR' then raise notice 'ok     % → refusé [%] %', label, sqlstate, left(sqlerrm, 70);
  else raise warning 'ECHEC  % → erreur [%] %', label, sqlstate, sqlerrm; end if;
end $$;
grant execute on all functions in schema t to anon, authenticated;
