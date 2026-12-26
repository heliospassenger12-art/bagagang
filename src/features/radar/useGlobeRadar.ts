import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { useWindowDimensions } from 'react-native';

import { kmBetween } from '@/domain/journey';
import { spotAt } from '@/domain/journeyPath';
import { skyAt, type JourneySky } from '@/domain/journeySky';
import { nextView, type RadarView } from '@/domain/radarView';
import { ALL_TRAINS_ZOOM } from '@/domain/trainRadar';
import type { EarthTraveller } from '@/earth/protocol';
import { NIGHT_BELOW, sunAt } from '@/earth/sun';
import type { EarthMapNews } from '@/features/earth/earthMapTypes';
import { FRANCE } from '@/features/earth/frames';
import type { GlobeEarthHandle, GlobeSight } from '@/features/globe/GlobeEarth';
import { skyLabel } from '@/features/journey/sceneLook';
import { haptics } from '@/services/haptics';
import { journeySkies } from '@/services/journeyWeather';

import type { Radar, RadarKind } from './radar';
import { useTrainRadar } from './useTrainRadar';

/** Les rails connus s'écartent parfois de quelques dizaines de mètres : plus près, le train roulerait à côté. */
const CLOSEST = 13.6;
/** On regardait une rue : le radar s'ouvre d'un peu plus haut. */
const STREETS = 12.4;
/** Toucher un véhicule s'en approche au moins jusque-là. */
const REGION = 6;
/** Assez loin pour revoir les autres autour de lui. */
const AROUND = 8.6;
/** À bord, le véhicule se tient un peu sous le milieu : on voit le chemin devant lui, et le ciel. */
const HEADROOM = 0.14;

const NOBODY: readonly EarthTraveller[] = [];

/** Le relevé couvre la France et les gares voisines : de plus loin, on y vole. */
const awayFromFrance = ({ lon, lat, zoom }: GlobeSight) => zoom < 3.9 || lon < -6.5 || lon > 11 || lat < 41 || lat > 52;

export interface GlobeRadar {
  radar: Radar;
  aboard: boolean;
  /** Un doigt a bougé la carte : elle n'accompagne plus personne, jusqu'à « Recentrer ». */
  freed: boolean;
  /** Il fait nuit là où l'on regarde. */
  dark: boolean;
  sky: ReturnType<typeof skyLabel>;
  /** Place à laisser en haut de la carte, en plus des boutons. */
  headroom: number;
  travellers: readonly EarthTraveller[];
  aboardId: string | null;
  maxZoom: number | undefined;
  onSight: (sight: GlobeSight, news: EarthMapNews) => void;
  pick: (id: string) => void;
  start: () => void;
  stop: () => void;
  /** Revoir tout le pays. */
  home: () => void;
  /** S'approcher assez pour tout voir. */
  closer: () => void;
  board: () => void;
  leave: () => void;
  recenter: () => void;
}

/** Le radar du globe : ce qui roule en ce moment, le véhicule touché, et le voyage à son bord. `kind` : `null`, éteint. */
export function useGlobeRadar(kind: RadarKind | null, globe: RefObject<GlobeEarthHandle | null>, color: string): GlobeRadar {
  const { width, height } = useWindowDimensions();
  const tall = height / width;
  const [view, setView] = useState<RadarView | null>(null);
  const [boarded, setBoarded] = useState(false);
  const [freed, setFreed] = useState(false);
  const [duskAtStart, setDuskAtStart] = useState(false);

  const radar = useTrainRadar(kind === 'trains', view, width);
  const { chosen, choose, now, travellers: others } = radar;
  const track = chosen?.track ?? null;
  const [chosenId, chosenKind, paint] = [chosen?.id ?? null, chosen?.kind ?? 'train', chosen?.paint];
  const aboardId = boarded && track ? chosenId : null;
  const aboard = aboardId !== null;

  // --- Le ciel, seulement à bord : des points arrondis à 10 km sur le trajet du train partent au service météo ----------
  const [skies, setSkies] = useState<{ id: string; list: readonly JourneySky[] } | null>(null);
  const asked = useRef<string | null>(null);
  useEffect(() => {
    if (!aboardId || !track || asked.current === aboardId) return;
    asked.current = aboardId;
    const [first, last] = [track[0], track[track.length - 1]];
    const km = kmBetween({ latitude: first[1], longitude: first[0] }, { latitude: last[1], longitude: last[0] });
    void journeySkies(track, km).then((list) => {
      if (list.length > 0) setSkies({ id: aboardId, list });
      else if (asked.current === aboardId) asked.current = null;
    });
  }, [aboardId, track]);
  const weather = skies?.id === chosenId ? skies?.list : undefined;

  const travellers = useMemo<readonly EarthTraveller[]>(() => {
    if (chosenId === null || !track) return others;
    const mine: EarthTraveller = { id: chosenId, kind: chosenKind, track, color, paint };
    // À bord, on est seul avec lui, dans son ciel.
    return aboard ? [{ ...mine, weather }] : [...others.filter(({ id }) => id !== chosenId), { ...mine, small: true, picked: true }];
  }, [others, chosenId, chosenKind, track, color, paint, weather, aboard]);

  const spot = track ? spotAt(track, now) : null;
  const sun = spot ? sunAt(spot.lon, spot.lat, now) : null;
  const rising = spot !== null && sun !== null && sunAt(spot.lon, spot.lat, now + 300_000).height > sun.height;
  const sky = aboard && sun ? skyLabel(sun.height, rising, weather ? skyAt(weather, now) : null) : null;

  // --- La caméra --------------------------------------------------------------------------------------------------------
  // Après l'envoi du véhicule à la carte : elle ne saurait pas qui accompagner.
  useEffect(() => {
    if (aboardId && !freed) globe.current?.ride(aboardId);
  }, [aboardId, freed, globe]);

  const onSight = useCallback(
    (sight: GlobeSight, { settled, byUser }: EarthMapNews) => {
      if (kind === null) return;
      if (byUser && boarded) setFreed(true);
      setView((before) => nextView(before, { ...sight, tall }, settled));
    },
    [kind, boarded, tall],
  );

  const start = useCallback(() => {
    const seen = globe.current?.sight() ?? null;
    setView(seen && { ...seen, tall });
    const middle = seen && !awayFromFrance(seen) ? seen : { lon: 2.5, lat: 46.6 };
    setDuskAtStart(sunAt(middle.lon, middle.lat, Date.now()).height < NIGHT_BELOW);
    if (!seen || awayFromFrance(seen)) globe.current?.fit(FRANCE, 1600);
    else if (seen.zoom > STREETS) globe.current?.fly({ lon: seen.lon, lat: seen.lat, zoom: 10 }, { ms: 1200 });
  }, [globe, tall]);

  const pick = useCallback(
    (id: string) => {
      if (boarded) return;
      haptics.selection();
      choose(id);
      const touched = others.find((one) => one.id === id);
      if (!touched) return;
      const { lon, lat } = spotAt(touched.track, Date.now());
      const zoom = globe.current?.zoom() ?? 0;
      globe.current?.fly({ lon, lat, zoom: Math.max(zoom, REGION) }, { ms: 900 });
    },
    [boarded, choose, globe, others],
  );

  const board = useCallback(() => {
    haptics.success();
    setFreed(false);
    setBoarded(true);
  }, []);
  const leave = useCallback(() => {
    haptics.light();
    setBoarded(false);
    if (spot) globe.current?.fly({ lon: spot.lon, lat: spot.lat, zoom: AROUND, pitch: 0, bearing: 0 }, { ms: 1400 });
  }, [globe, spot]);
  const stop = useCallback(() => {
    setBoarded(false);
    choose(null);
  }, [choose]);
  const home = useCallback(() => {
    choose(null);
    globe.current?.fit(FRANCE, 1600);
  }, [choose, globe]);
  const closer = useCallback(() => {
    const seen = globe.current?.sight();
    if (seen) globe.current?.fly({ lon: seen.lon, lat: seen.lat, zoom: ALL_TRAINS_ZOOM + 0.4 }, { ms: 1000 });
  }, [globe]);
  const recenter = useCallback(() => setFreed(false), []);

  return {
    radar,
    aboard,
    freed: aboard && freed,
    dark: aboard && sun ? sun.height < NIGHT_BELOW : duskAtStart,
    sky,
    headroom: aboard ? Math.round(height * HEADROOM) : 0,
    travellers: kind === null ? NOBODY : travellers,
    aboardId,
    // Venu de tout près, on recule d'abord : la limite ne s'applique qu'une fois plus haut.
    maxZoom: kind !== null && view && view.zoom < CLOSEST ? CLOSEST : undefined,
    onSight,
    pick,
    start,
    stop,
    home,
    closer,
    board,
    leave,
    recenter,
  };
}
