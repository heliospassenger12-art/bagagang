/** Pages de « Je cherche des idées » (`public/pays/`), lues sur notre site. Rien n'est demandé à un tiers, rien sur la personne ne part. */
import { useCallback, useEffect, useState } from 'react';

import { readCountries, readCountry, readLists, type CountryIdeas, type CountryTile, type Idea, type IdeaLists } from '@/domain/ideas';
import type { Continent } from '@/domain/tops';

import { readOpen, siteFile } from './openFiles';
import { addCatalogPhotos } from './placePhotos';

const WAIT_MS = 20_000;
const pages = new Map<string, unknown>();

export interface IdeaPage<T> {
  data: T | null;
  failed: boolean;
  retry: () => void;
}

export function clearIdeas(): void {
  pages.clear();
}

/** Un fichier, gardé tant que l'app est ouverte. */
function useIdeaFile<T>(name: string, read: (json: unknown) => T): IdeaPage<T> {
  const [, setLoaded] = useState(0);
  const [failed, setFailed] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const data = (pages.get(name) as T | undefined) ?? null;
  useEffect(() => {
    if (pages.has(name)) return;
    let alive = true;
    const url = siteFile(`pays/${name}.json`);
    const job = url ? readOpen(url, WAIT_MS, 'default', async (answer) => read(await answer.json())) : Promise.resolve(null);
    void job.then((page) => {
      if (page) pages.set(name, page);
      if (!alive) return;
      if (page) setLoaded((count) => count + 1);
      else setFailed(name);
    });
    return () => {
      alive = false;
    };
  }, [name, read, attempt]);
  const retry = useCallback(() => {
    setFailed(null);
    setAttempt((count) => count + 1);
  }, []);
  return { data, failed: !data && failed === name, retry };
}

const remember = (ideas: readonly Idea[]) => addCatalogPhotos(ideas.map(({ place, photo }) => [place.id, photo] as const));
function withPhotos<T extends IdeaLists>(page: T): T {
  remember(page.sights);
  remember(page.odd);
  return page;
}

const readZone = (json: unknown) => withPhotos(readLists(json));

export const useZoneIdeas = (zone: Continent | null): IdeaPage<IdeaLists> => useIdeaFile(zone ? `monde-${zone}` : 'monde', readZone);
export const useCountries = (): IdeaPage<CountryTile[]> => useIdeaFile('pays', readCountries);

/** `code` : deux lettres, vérifiées par l'appelant (elles choisissent le fichier). */
export function useCountryIdeas(code: string): IdeaPage<CountryIdeas> {
  const read = useCallback((json: unknown) => withPhotos(readCountry(json, code)), [code]);
  return useIdeaFile(code, read);
}
