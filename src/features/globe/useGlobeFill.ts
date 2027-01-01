import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useWindowDimensions } from 'react-native';

import { ALL_CATALOG_PLACES } from '@/data/catalog';
import type { PlaceFamily } from '@/domain/globe';
import { FILL_TIERS, fillTier, fillView, spreadOut, type FillView } from '@/domain/globeFill';
import type { EarthMapNews } from '@/features/earth/earthMapTypes';
import { isRadarKind } from '@/features/radar/radar';
import { fillFar, fillNear } from '@/services/globeFill';

import { farMarkers, fillMarkers, isFamilyFilter, nearPlaceMarker, type GlobeFilter, type GlobeMarker } from './globeData';
import type { GlobeSight } from './GlobeEarth';

/** La Terre entière se remplit une fois pour toutes : on la fait tourner sans rien relire. */
const WHOLE: FillView = { lon: 0, lat: 0, dLat: 90, dLon: 180 };
/** Une épingle de chaque sorte tous les trois degrés. */
const WHOLE_COLUMNS = 120;
const MOST_WHOLE = 1700;
/** Plus près, autant que l'écran peut en montrer, et de quoi glisser un peu autour. */
const COLUMNS = 14;
const MOST_FAR = 600;
/** Les restos arrivent avec les rues ; avec la pastille « Restos », dès que l'on voit la ville. */
const TABLES_ZOOM = 12.2;
/** On ne relit que si la vue a glissé d'un tiers, ou changé d'échelle. */
const SLID = 0.3;
const RESIZED = 1.45;
/** De près, les villes à un quart de degré à la ronde. */
const AROUND = 0.25;

interface Fill {
  filter: GlobeFilter;
  /** De loin (`null` : pas encore, ou rien à ajouter), puis de près. */
  far: GlobeMarker[] | null;
  near: GlobeMarker[];
  total: number | null;
}
const EMPTY: readonly GlobeMarker[] = [];
const fills = (filter: GlobeFilter): boolean => filter === 'all' || isFamilyFilter(filter);

/** Le globe se remplit là où l'on regarde. Sans réseau, il garde ses villes et ses idées. */
export function useGlobeFill(filter: GlobeFilter, plain: boolean) {
  const { width, height } = useWindowDimensions();
  const tall = height / Math.max(1, width);
  const [fill, setFill] = useState<Fill>({ filter, far: null, near: [], total: null });
  const sight = useRef<GlobeSight | null>(null);
  /** Ce qui a été demandé en dernier : une réponse plus vieille est jetée. */
  const asked = useRef<{ turn: number; key: string; view: FillView } | null>(null);
  const family: PlaceFamily | null = isFamilyFilter(filter) ? filter : null;

  const look = useCallback(async () => {
    const now = sight.current;
    if (plain || !fills(filter)) return;
    const tier = now ? fillTier(now.zoom) : 0;
    const whole = tier === 0;
    const tables = tier < 0 && now !== null && (family === 'food' || (family === null && now.zoom >= TABLES_ZOOM));
    const key = `${filter}|${tier}|${tables}`;
    const view = whole || !now ? WHOLE : fillView(now.lon, now.lat, now.spanKm, tall);
    const before = asked.current;
    if (before?.key === key) {
      const grown = view.dLat / before.view.dLat;
      if (whole || (Math.abs(view.lat - before.view.lat) < before.view.dLat * SLID && Math.abs(view.lon - before.view.lon) < before.view.dLon * SLID && grown < RESIZED && grown > 1 / RESIZED)) return;
    }
    const turn = (before?.turn ?? 0) + 1;
    asked.current = { turn, key, view };
    try {
      if (tier < 0) {
        // Les villes d'ici aussi : la carte du bas dit où l'on est, et elles sont déjà là quand on recule.
        const wide = { ...view, dLat: Math.max(view.dLat, AROUND), dLon: Math.max(view.dLon, AROUND) };
        const [places, file] = await Promise.all([fillNear(view, family, tables, ALL_CATALOG_PLACES), fillFar(FILL_TIERS.length - 1, wide)]);
        if (asked.current?.turn !== turn) return;
        const far = spreadOut(fillMarkers(file, filter, farMarkers(filter)), wide, COLUMNS, 3, MOST_FAR);
        setFill((last) => ({ filter, far, near: places.map(nearPlaceMarker), total: last.filter === filter ? last.total : null }));
        return;
      }
      const file = await fillFar(tier, view);
      if (asked.current?.turn !== turn) return;
      const markers = fillMarkers(file, filter, farMarkers(filter));
      const far = spreadOut(markers, view, whole ? WHOLE_COLUMNS : COLUMNS, whole ? 2 : 3, whole ? MOST_WHOLE : MOST_FAR);
      const { totals } = file;
      const total = totals ? (family ? totals[family] : Object.values(totals).reduce((sum, count) => sum + count, 0)) : null;
      setFill((last) => ({ filter, far, near: last.filter === filter ? last.near : [], total: total ?? (last.filter === filter ? last.total : null) }));
    } catch {
      // On réessaiera au prochain mouvement.
      if (asked.current?.turn === turn) asked.current = null;
    }
  }, [family, filter, plain, tall]);

  useEffect(() => void look(), [look]);

  const onSight = useCallback(
    (seen: GlobeSight, { settled }: EarthMapNews) => {
      sight.current = seen;
      if (settled) void look();
    },
    [look],
  );

  const base = useMemo(() => farMarkers(filter), [filter]);
  const mine = fill.filter === filter && fills(filter) && !plain && !isRadarKind(filter);
  return { far: (mine && fill.far) || base, near: mine ? fill.near : EMPTY, total: mine ? fill.total : null, onSight };
}
