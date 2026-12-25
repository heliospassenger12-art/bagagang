// GÉNÉRÉ par docs/tops/gen.py depuis Wikidata (CC0) et Wikimedia Commons : ne pas modifier à la main.
import type { TopKind, TopRow } from '@/domain/tops';

/** Un fichier par genre, lu seulement quand on ouvre ce genre. */
const FILES: Record<TopKind, () => Promise<{ ROWS: readonly TopRow[] }>> = {
  mountain: () => import('./rows/mountain'),
  nationalpark: () => import('./rows/nationalpark'),
  volcano: () => import('./rows/volcano'),
  canyon: () => import('./rows/canyon'),
  cave: () => import('./rows/cave'),
  glacier: () => import('./rows/glacier'),
  garden: () => import('./rows/garden'),
  beach: () => import('./rows/beach'),
  island: () => import('./rows/island'),
  lake: () => import('./rows/lake'),
  waterfall: () => import('./rows/waterfall'),
  hotspring: () => import('./rows/hotspring'),
  hike: () => import('./rows/hike'),
  park: () => import('./rows/park'),
  coaster: () => import('./rows/coaster'),
  ski: () => import('./rows/ski'),
  train: () => import('./rows/train'),
  spa: () => import('./rows/spa'),
  market: () => import('./rows/market'),
  unesco: () => import('./rows/unesco'),
  castle: () => import('./rows/castle'),
  village: () => import('./rows/village'),
  ruins: () => import('./rows/ruins'),
  sacred: () => import('./rows/sacred'),
  bridge: () => import('./rows/bridge'),
  tower: () => import('./rows/tower'),
  lighthouse: () => import('./rows/lighthouse'),
  spatown: () => import('./rows/spatown'),
  city: () => import('./rows/city'),
  museum: () => import('./rows/museum'),
  theatre: () => import('./rows/theatre'),
  stadium: () => import('./rows/stadium'),
};

export const loadTopRows = async (kind: TopKind): Promise<readonly TopRow[]> => (await FILES[kind]()).ROWS;
