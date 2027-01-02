import { useCallback, useEffect, useMemo, useState } from 'react';

import { anyDay, HAPPENING_KINDS, happeningsDuring, soonWindow, stayPeriods, type DatedHappening, type DayWindow, type FarAgenda, type HappeningKind, type StayPeriod } from '@/domain/agenda';
import { todayISO } from '@/domain/dates';
import type { FillView } from '@/domain/globeFill';
import type { ID } from '@/domain/types';
import { HAPPENING_COLORS, HAPPENING_ICONS } from '@/features/agenda/agendaDisplay';
import { seasonalHappenings, useHappenings } from '@/features/agenda/useHappenings';
import { useMyTrips } from '@/features/home/useMyTrips';
import { loadFarAgenda } from '@/services/agenda';

import type { GlobeMarker } from './globeData';
import type { GlobeSight } from './GlobeEarth';

/** Dès ce zoom (une grande ville et ses environs), chaque événement est lu ; plus loin, une ville dit seulement qu'il s'y passe quelque chose. */
const DETAIL_ZOOM = 7.5;
/** D'ici on voit toute la ville et ce qui l'entoure. */
export const AGENDA_ZOOM = 9.5;
const KM_PER_DEGREE = 111.19;
const MOST_PINS = 400;
const NOTHING: readonly GlobeMarker[] = [];
const NO_EVENTS: DatedHappening[] = [];

/** La partie de la Terre que l'on voit entre le haut et la fiche. */
function seenView({ lon, lat, spanKm }: GlobeSight, tall: number): FillView {
  const half = spanKm / 2 / KM_PER_DEGREE;
  return { lon, lat, dLat: half * tall, dLon: half / Math.max(0.15, Math.cos((lat * Math.PI) / 180)) };
}

const eventMarker = (marker: Pick<GlobeMarker, 'id' | 'lon' | 'lat' | 'weight' | 'label' | 'icon' | 'color' | 'count' | 'events'>): GlobeMarker => ({ kind: 'event', city: null, idea: null, place: null, range: 'always', ...marker });

/** Une épingle par endroit : son genre, ou un calendrier quand il y en a plusieurs. */
export function venueMarkers(list: readonly DatedHappening[]): GlobeMarker[] {
  const venues = new Map<string, DatedHappening[]>();
  for (const one of list) {
    const key = `${one.point.latitude.toFixed(4)}_${one.point.longitude.toFixed(4)}`;
    const same = venues.get(key);
    if (same) same.push(one);
    else venues.set(key, [one]);
  }
  return [...venues]
    .map(([key, events]) => {
      const [first] = events;
      const kind: HappeningKind = events.every((one) => one.kind === first.kind) ? first.kind : 'other';
      return eventMarker({
        id: `event:${key}`,
        lon: first.point.longitude,
        lat: first.point.latitude,
        weight: events.length + (first.kind === 'match' || first.kind === 'concert' ? 5 : 0),
        label: events.length === 1 ? first.title : first.venue || first.town || first.title,
        icon: HAPPENING_ICONS[kind],
        color: HAPPENING_COLORS[kind],
        count: events.length > 1 ? events.length : null,
        events,
      });
    })
    .sort((a, b) => b.weight - a.weight)
    .slice(0, MOST_PINS);
}

/** Vu de loin : les villes et les stades où il se passe quelque chose, et les grands rendez-vous de l'année. */
export function farAgendaMarkers(far: FarAgenda | null, window: DayWindow, kind: HappeningKind | null): GlobeMarker[] {
  const places = (far?.list ?? [])
    .filter(({ sport, days }) => (kind === null || (kind === 'match') === (sport !== null)) && far !== null && anyDay(days, far.from, window))
    .map(({ label, point, sport, size }) => {
      const own: HappeningKind = sport ? 'match' : 'other';
      return eventMarker({
        id: `event-far:${label}:${point.latitude}:${point.longitude}`,
        lon: point.longitude,
        lat: point.latitude,
        weight: sport ? 8 : Math.min(60, 6 * Math.log2(1 + size)),
        label,
        icon: HAPPENING_ICONS[own],
        color: HAPPENING_COLORS[own],
        count: null,
      });
    });
  const yearly = happeningsDuring(seasonalHappenings(window), window).filter((one) => kind === null || one.kind === kind);
  return [...places, ...venueMarkers(yearly).map((marker) => ({ ...marker, id: `event-year:${marker.id}`, label: marker.events?.[0]?.title ?? marker.label, weight: 50 }))];
}

export type PeriodId = 'soon' | string;

export interface GlobeAgenda {
  periods: readonly StayPeriod[];
  period: PeriodId;
  window: DayWindow;
  pickPeriod: (id: PeriodId) => void;
  kind: HappeningKind | null;
  pickKind: (kind: HappeningKind | null) => void;
  /** Les genres présents à l'écran, avec leur nombre. */
  kinds: readonly { kind: HappeningKind; count: number }[];
  /** `true` : on est trop haut pour tout lire. */
  high: boolean;
  list: readonly DatedHappening[];
  state: 'loading' | 'ready' | 'offline';
  markers: readonly GlobeMarker[];
  onSight: (sight: GlobeSight, settled: boolean) => void;
}

/**
 * « En ce moment » sur le globe : aux dates d'un voyage, de chaque étape, ou des deux prochaines semaines. La liste est exactement ce que la carte
 * montre. Les voyages et leurs dates restent sur le téléphone : seules les cases de la carte sont lues.
 */
export function useGlobeAgenda(active: boolean, tall: number, asked: { tripId?: ID; kind?: HappeningKind }): GlobeAgenda {
  const { current } = useMyTrips();
  const today = todayISO();
  const periods = useMemo(() => (active ? stayPeriods(current, today) : []), [active, current, today]);
  const [chosen, setChosen] = useState<PeriodId | null>(null);
  const [kind, setKind] = useState<HappeningKind | null>(asked.kind ?? null);
  const [seen, setSeen] = useState<GlobeSight | null>(null);
  const [far, setFar] = useState<FarAgenda | null>(null);

  const wanted = chosen ?? periods.find(({ tripId }) => tripId === asked.tripId)?.id ?? 'soon';
  const stay = periods.find(({ id }) => id === wanted);
  const { start, end } = stay ?? soonWindow(today);
  const window = useMemo(() => ({ start, end }), [start, end]);

  useEffect(() => {
    if (!active || far) return undefined;
    let here = true;
    void loadFarAgenda().then((found) => here && setFar(found), () => undefined);
    return () => {
      here = false;
    };
  }, [active, far]);

  const high = (seen?.zoom ?? 0) < DETAIL_ZOOM;
  const view = useMemo(() => (active && seen && !high ? seenView(seen, tall) : null), [active, seen, high, tall]);
  const found = useHappenings(view, window);
  const all = high ? NO_EVENTS : found.list;
  const list = useMemo(() => (kind ? all.filter((one) => one.kind === kind) : all), [all, kind]);
  const kinds = useMemo(() => HAPPENING_KINDS.map((one) => ({ kind: one, count: all.filter((item) => item.kind === one).length })).filter(({ count }) => count > 0), [all]);
  const farPins = useMemo(() => (active && high ? farAgendaMarkers(far, window, kind) : NOTHING), [active, high, far, window, kind]);
  const nearPins = useMemo(() => (active && !high ? venueMarkers(list) : NOTHING), [active, high, list]);

  const onSight = useCallback((sight: GlobeSight, settled: boolean) => {
    if (settled) setSeen((before) => (before && before.lon === sight.lon && before.lat === sight.lat && before.zoom === sight.zoom ? before : sight));
  }, []);

  return { periods, period: stay ? wanted : 'soon', window, pickPeriod: setChosen, kind, pickKind: setKind, kinds, high, list, state: high ? 'ready' : found.state, markers: high ? farPins : nearPins, onSight };
}
