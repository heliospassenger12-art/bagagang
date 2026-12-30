/**
 * Lire les villes posées avec le site (`public/villes/`). Seules les deux premières lettres servent à choisir le fichier : ce que la
 * personne tape ne part nulle part.
 */
import { useEffect, useMemo, useState } from 'react';

import { ALL_COUNTRIES, countryHint, DESTINATIONS, knownDestination, knownPlace } from '@/data/destinations';
import { rememberTown, townInBook, useTownBook } from '@/data/townBook';
import { findDestination, isZone, type Destination } from '@/domain/destinations';
import { shortPlaceName } from '@/domain/placeNames';
import { exactTown, homonyms, joinTowns, readTowns, searchTowns, townShards, townsNamedLike, type Town } from '@/domain/towns';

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

/** Les villes des fichiers où ce texte se cherche. */
async function townsOf(text: string): Promise<readonly Town[]> {
  return joinTowns(await Promise.all(townShards(text).map(loadShard)));
}

/** La ville écrite en entier dans un voyage, retenue pour toute l'app ; `null` si aucune ne porte ce nom. */
export async function findTown(text: string): Promise<Town | null> {
  const before = townInBook(text);
  if (before) return before;
  const town = exactTown(text, await townsOf(text), countryHint);
  if (town) rememberTown(text, town);
  return town;
}

/** La destination écrite dans un voyage, région, pays ou ville : tout de suite quand l'app la connaît, sinon dès que son fichier est lu. */
export function useDestination(text: string): Destination | null {
  useTownBook((state) => state.byName);
  useEffect(() => {
    if (text.trim() && !knownDestination(text)) void findTown(text);
  }, [text]);
  return knownDestination(text);
}

/**
 * Le texte le plus court qui retrouve cette ville : « Sagres », « Lagos, Portugal » (celle du Nigeria est bien plus grande),
 * « Valence (Drôme) ». Ses fichiers viennent d'être lus : elle était proposée.
 */
export function townText(town: Town): string {
  const short = shortPlaceName(town.name);
  const country = town.country === 'FR' ? undefined : ALL_COUNTRIES[town.country]?.name;
  const finds = (text: string) => !knownPlace(text) && exactTown(text, joinTowns(townShards(text).map((key) => shards.get(key) ?? NONE)), countryHint) === town;
  return [short, ...(country ? [`${short}, ${country}`] : [])].find(finds) ?? town.name;
}

const NONE: readonly Town[] = [];

/**
 * Pendant la saisie : la ville reconnue, et celles à proposer. Un endroit déjà reconnu ne laisse que ses homonymes ; sans `all`, jamais une
 * ville que l'app propose déjà mieux elle-même.
 */
export function useTownSearch(text: string, all = false): { exact: Town | null; suggestions: Town[] } {
  const keys = townShards(text).join(' ');
  const [loaded, setLoaded] = useState<{ keys: string; towns: readonly Town[] } | null>(null);
  useEffect(() => {
    if (!keys) return undefined;
    let alive = true;
    void Promise.all(keys.split(' ').map(loadShard)).then((lists) => {
      if (alive) setLoaded({ keys, towns: joinTowns(lists) });
    });
    return () => {
      alive = false;
    };
  }, [keys]);
  const towns = loaded && loaded.keys === keys ? loaded.towns : NONE;
  return useMemo(() => {
    const exact = exactTown(text, towns, countryHint);
    if (all) return { exact, suggestions: searchTowns(text, towns, 12).filter((town) => town !== exact) };
    const place = knownPlace(text);
    if (place && isZone(place)) return { exact, suggestions: townsNamedLike(place, towns) };
    if (place) return { exact, suggestions: homonyms(place.name, place.country, towns) };
    if (exact) return { exact, suggestions: homonyms(exact.name, exact.country, towns, exact) };
    return { exact, suggestions: searchTowns(text, towns, 12).filter((town) => findDestination(town.name, DESTINATIONS)?.country !== town.country) };
  }, [text, towns, all]);
}
