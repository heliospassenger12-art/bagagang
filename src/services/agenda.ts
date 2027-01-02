/**
 * Ce qui se passe quelque part : les cases de `public/agenda/` (1°, agenda des offices de tourisme) et de `public/matchs/` (5°), posées avec
 * le site. Les noms des cases lues disent seulement quelle région est à l'écran ; ni le voyage ni ses dates ne partent.
 */
import { cellsUnder, mergeHappenings, ofFixture, readAgenda, readFarAgenda, type FarAgenda, type Happening } from '@/domain/agenda';
import { readFixtures } from '@/domain/fixtures';
import type { FillView } from '@/domain/globeFill';

import { readOpen, siteFile } from './openFiles';

const WAIT_MS = 15_000;
/** Assez pour revenir en arrière sans relire. */
const KEPT = 40;
const AGENDA_CELLS = 16;
const MATCH_CELLS = 6;
const files = new Map<string, Promise<unknown>>();

/** Un fichier du site, relu une seule fois. `null` : pas de réponse. */
function file<T>(path: string, read: (json: unknown) => T, missing: T): Promise<T | null> {
  const before = files.get(path) as Promise<T | null> | undefined;
  const url = siteFile(path);
  const job = before ?? (url ? readOpen<T>(url, WAIT_MS, 'default', async (answer) => read(await answer.json()), undefined, missing) : Promise.resolve(null));
  files.delete(path);
  files.set(path, job);
  for (const old of files.keys()) {
    if (files.size <= KEPT) break;
    if (!old.endsWith('index.json')) files.delete(old);
  }
  void job.then((found) => {
    // Sans réseau : on redemandera.
    if (found === null && files.get(path) === job) files.delete(path);
  });
  return job;
}

/** Les cases qui existent : les autres n'ont rien, inutile de les demander. */
const cases = (json: unknown): ReadonlySet<string> => {
  const list = (json as { cases?: unknown } | null)?.cases;
  return new Set(Array.isArray(list) ? list.filter((name): name is string => typeof name === 'string') : []);
};
const NO_CASES: ReadonlySet<string> = new Set();

async function cells(folder: 'agenda' | 'matchs', names: readonly string[], read: (json: unknown) => Happening[]): Promise<Happening[] | null> {
  const known = await file(`${folder}/index.json`, cases, NO_CASES);
  if (!known) return null;
  const rows = await Promise.all(names.filter((name) => known.has(name)).map((name) => file(`${folder}/${name}.json`, read, [])));
  return rows.length > 0 && rows.every((row) => row === null) ? null : rows.flatMap((row) => row ?? []);
}

const readMatches = (json: unknown): Happening[] => readFixtures(json).map(ofFixture);

/** Matchs et agenda des cases sous cette vue (elles débordent : à trier par qui les montre). `null` : pas de réseau. */
export async function loadHappenings(view: FillView): Promise<Happening[] | null> {
  const [matches, agenda] = await Promise.all([cells('matchs', cellsUnder(view, 5, MATCH_CELLS), readMatches), cells('agenda', cellsUnder(view, 1, AGENDA_CELLS), readAgenda)]);
  return matches === null && agenda === null ? null : mergeHappenings(matches ?? [], agenda ?? []);
}

/** Vu de loin : les villes et les stades où il se passe quelque chose, sans le détail. */
export const loadFarAgenda = (): Promise<FarAgenda | null> => file<FarAgenda | null>('agenda/loin.json', readFarAgenda, null);
