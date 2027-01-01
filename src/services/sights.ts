/** Lieux connus autour d'une ville : une à quatre cases posées avec le site (`public/lieux/`). Rien n'est demandé à un tiers. */
import { create } from 'zustand';

import { SIGHT_TILES } from '@/data/sightTiles';
import type { Place } from '@/domain/places';
import { readSights, type Sight } from '@/domain/sights';

import { readOpen, siteFile } from './openFiles';
import { addCatalogPhotos } from './placePhotos';

const WAIT_MS = 20_000;

export const useSightStore = create<{ byTile: Readonly<Record<string, readonly Sight[]>> }>()(() => ({ byTile: {} }));

const pending = new Map<string, Promise<void>>();

/** Lit une case. Sans réseau, rien ne casse : on réessaie à la prochaine ouverture. */
export function loadSights(tile: string): Promise<void> {
  if (!SIGHT_TILES.has(tile) || useSightStore.getState().byTile[tile]) return Promise.resolve();
  const running = pending.get(tile);
  if (running) return running;
  const url = siteFile(`lieux/${tile}.json`);
  const job = (url ? readOpen(url, WAIT_MS, 'default', async (answer) => readSights(await answer.json())) : Promise.resolve(null))
    .then((sights) => {
      if (!sights) return;
      addCatalogPhotos(sights.flatMap(({ place, photo }) => (photo ? [[place.id, photo] as const] : [])));
      useSightStore.setState((state) => ({ byTile: { ...state.byTile, [tile]: sights } }));
    })
    .finally(() => pending.delete(tile));
  pending.set(tile, job);
  return job;
}

export function findSight(id: string): Place | undefined {
  for (const sights of Object.values(useSightStore.getState().byTile)) {
    const found = sights.find(({ place }) => place.id === id);
    if (found) return found.place;
  }
  return undefined;
}
