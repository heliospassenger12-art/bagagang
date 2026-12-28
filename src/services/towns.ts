/**
 * Lire les villes posées avec le site (`public/villes/`). Seules les deux premières lettres servent à choisir le fichier : ce que la
 * personne tape ne part nulle part.
 */
import { useEffect, useMemo, useState } from 'react';

import { DESTINATIONS } from '@/data/destinations';
import { rememberTown, townInBook, useTownBook } from '@/data/townBook';
import { findDestination } from '@/domain/destinations';
import { exactTown, readTowns, searchTowns, townShard, type Town } from '@/domain/towns';

import { readOpen, siteFile } from './openFiles';

const WAIT_MS = 12_000;
const shards = new Map<string, readonly Town[]>();
const pending = new Map<string, Promise<readonly Town[]>>();

export function clearTowns(): void {
  shards.clear();
  pending.clear();
  useTownBook.setState({ byName: {} });
}

/** Les villes d'un fichier. Sans réseau : liste vide, et on réessaie la fois suivante. */
function loadShard(key: string): Promise<readonly Town[]> {
  const known = shards.get(key);
  if (known) return Promise.resolve(known);
  const running = pending.get(key);
  if (running) return running;
  const url = siteFile(`villes/${key}.json`);
  const job = (url ? readOpen<Town[]>(url, WAIT_MS, 'default', async (answer) => readTowns(await answer.json()), undefined, []) : Promise.resolve(null))
    .then((towns) => {
      if (towns) shards.set(key, towns);
      return towns ?? [];
    })
    .finally(() => pending.delete(key));
  pending.set(key, job);
  return job;
}

/** La ville écrite en entier dans un voyage, retenue pour toute l'app ; `null` si aucune ne porte ce nom. */
export async function findTown(text: string): Promise<Town | null> {
  const before = townInBook(text);
  if (before) return before;
  const key = townShard(text);
  const town = key ? exactTown(text, await loadShard(key)) : null;
  if (town) rememberTown(text, town);
  return town;
}

const NONE: readonly Town[] = [];

/** Pendant la saisie : la ville reconnue, et celles à proposer (sauf avec `all` : jamais une ville que l'app connaît déjà mieux). */
export function useTownSearch(text: string, all = false): { exact: Town | null; suggestions: Town[] } {
  const key = townShard(text);
  const [loaded, setLoaded] = useState<{ key: string; towns: readonly Town[] } | null>(null);
  useEffect(() => {
    if (!key) return undefined;
    let alive = true;
    void loadShard(key).then((towns) => {
      if (alive) setLoaded({ key, towns });
    });
    return () => {
      alive = false;
    };
  }, [key]);
  const towns = loaded && loaded.key === key ? loaded.towns : NONE;
  return useMemo(
    () => ({
      exact: exactTown(text, towns),
      suggestions: searchTowns(text, towns, 12).filter((town) => all || findDestination(town.name, DESTINATIONS)?.country !== town.country),
    }),
    [text, towns, all],
  );
}
