/**
 * Idées d'une destination hors catalogue : un petit fichier par pays, livré avec l'app et lu seulement quand un voyage
 * y va. Rien n'est demandé à un service extérieur : aucun nom ni point ne sort du téléphone.
 */
import { create } from 'zustand';

import { loadAroundRows } from '@/data/catalog/tops/around/load';
import { aroundPlace, type AroundPlace } from '@/domain/aroundPlaces';
import { POLAR_PHOTOS } from '@/data/polarPhotos';
import type { CommonsPhoto } from '@/domain/placePhotos';
import type { Place } from '@/domain/places';
import { polarId, type PolarKey } from '@/domain/polarIdeas';

import { addCatalogPhotos } from './placePhotos';

export const useAroundStore = create<{ byCountry: Readonly<Record<string, readonly AroundPlace[]>> }>()(() => ({ byCountry: {} }));

const pending = new Map<string, Promise<void>>();

/** Lit le fichier d'un pays. Sans réseau (site), rien ne casse : on réessaie à la prochaine ouverture. */
export function loadAround(country: string): Promise<void> {
  if (useAroundStore.getState().byCountry[country]) return Promise.resolve();
  const running = pending.get(country);
  if (running) return running;
  const job = loadAroundRows(country)
    .then((rows) => {
      const places = rows.map(aroundPlace).filter((item): item is AroundPlace => item !== null);
      addCatalogPhotos(places.flatMap(({ place, photo }) => (photo ? [[place.id, photo] as [string, CommonsPhoto]] : [])));
      useAroundStore.setState((state) => ({ byCountry: { ...state.byCountry, [country]: places } }));
    })
    .catch(() => undefined)
    .finally(() => pending.delete(country));
  pending.set(country, job);
  return job;
}

/** Photos des activités du Grand Nord, prises ailleurs : mention « Illustration », avec le nom de l'activité. */
export function addPolarPhotos(name: (key: PolarKey) => string): void {
  addCatalogPhotos((Object.keys(POLAR_PHOTOS) as PolarKey[]).map((key) => [polarId(key), POLAR_PHOTOS[key] as CommonsPhoto, name(key)] as const));
}

export function findAroundPlace(id: string): Place | undefined {
  for (const places of Object.values(useAroundStore.getState().byCountry)) {
    const found = places.find(({ place }) => place.id === id);
    if (found) return found.place;
  }
  return undefined;
}
