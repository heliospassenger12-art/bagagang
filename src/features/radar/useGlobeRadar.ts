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
import { usePlaneRadar } from './usePlaneRadar';
import { useTrainRadar } from './useTrainRadar';

/** Les hauteurs (zooms) d'où l'on regarde. */
interface Heights {
  /** On ne descend pas plus bas. */
  closest: number;
  /** On regardait des rues (plus bas que `streets`) : le radar s'ouvre d'un peu plus haut. */
  streets: number;
  above: number;
  /** En descendant du véhicule, assez loin pour revoir les autres autour de lui. */
  around: number;
}
const HEIGHTS: Record<RadarKind, Heights> = {
  // Plus bas, un avion traverserait l'écran en quelques secondes.
  planes: { closest: 11.5, streets: 8.5, above: 7, around: 6.4 },
  // Les rails connus s'écartent parfois de quelques dizaines de mètres : plus près, le train roulerait à côté.
  trains: { closest: 13.6, streets: 12.4, above: 10, around: 8.6 },
};
/** Toucher un véhicule s'en approche au moins jusque-là. */
const REGION = 6;
/** Des avions, une région à la fois ; et si l'on regardait la Terre entière, celle de France et de ses voisins. */
const SKY = { lon: 5.5, lat: 48, zoom: 5.6 };
/** À bord, le véhicule se tient un peu sous le milieu : on voit le chemin devant lui, et le ciel. */
const HEADROOM = 0.14;

const NOBODY: readonly EarthTraveller[] = [];

/** De plus loin, on ne regardait aucun endroit en particulier. */
const FAR = 3.9;
/** Le relevé des trains couvre la France et les gares voisines. */
const awayFromFrance = ({ lon, lat, zoom }: GlobeSight) => zoom < FAR || lon < -6.5 || lon > 11 || lat < 41 || lat > 52;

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
  /** On vient de choisir ce radar : la carte se place au bon endroit. */
  start: (kind: RadarKind) => void;
  stop: () => void;
  /** Revoir tout le pays, ou toute la région. */
  home: () => void;
  /** S'approcher assez pour tout voir. */
  closer: () => void;
  board: () => void;
  leave: () => void;
  recenter: () => void;
}

/** Le radar du globe : ce qui vole ou roule en ce moment, le véhicule touché, et le voyage à son bord. `kind` : `null`, éteint. */
export function useGlobeRadar(kind: RadarKind | null, globe: RefObject<GlobeEarthHandle | null>, color: string): GlobeRadar {
  const { width, height } = useWindowDimensions();
  const tall = height / width;
  const [view, setView] = useState<RadarView | null>(null);
  const [boarded, setBoarded] = useState(false);
  const [freed, setFreed] = useState(false);
  const [duskAtStart, setDuskAtStart] = useState(false);

  const planes = usePlaneRadar(kind === 'planes', view);
  const trains = useTrainRadar(kind === 'trains', view, width);
  const radar = kind === 'planes' ? planes : trains;
  const { chosen, choose, now, travellers: others } = radar;
  const track = chosen?.track ?? null;
  const [chosenId, chosenKind, paint] = [chosen?.id ?? null, chosen?.kind ?? 'train', chosen?.paint];
  const aboardId = boarded && track ? chosenId : null;
  const aboard = aboardId !== null;

  // --- Le ciel, seulement à bord : des points arrondis à 10 km sur le trajet du véhicule partent au service météo --------
  const [skies, setSkies] = useState<{ id: string; list: readonly JourneySky[] } | null>(null);
  const asked = useRef<string | null>(null);
  const [skyKey, skyTrack] = [chosen?.sky?.key ?? null, chosen?.sky?.track ?? null];
  useEffect(() => {
    if (!aboardId || !skyTrack || asked.current === skyKey) return;
    asked.current = skyKey;
    const [first, last] = [skyTrack[0], skyTrack[skyTrack.length - 1]];
    const km = kmBetween({ latitude: first[1], longitude: first[0] }, { latitude: last[1], longitude: last[0] });
    void journeySkies(skyTrack, km).then((list) => {
      if (list.length > 0) setSkies({ id: aboardId, list });
      else if (asked.current === skyKey) asked.current = null;
    });
  }, [aboardId, skyKey, skyTrack]);
  const weather = skies?.id === chosenId ? skies?.list : undefined;

  const travellers = useMemo<readonly EarthTraveller[]>(() => {
    if (chosenId === null || !track) return others;
    const mine: EarthTraveller = { id: chosenId, kind: chosenKind, track, color, paint };
    // À bord, on est seul avec lui, dans son ciel. Un avion y reste blanc : il ne change pas de couleur en vol.
    if (aboard) return [{ ...mine, paint: chosenKind === 'plane' ? undefined : paint, weather }];
    return [...others.filter(({ id }) => id !== chosenId), { ...mine, small: true, picked: true }];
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

  const start = useCallback(
    (next: RadarKind) => {
      const seen = globe.current?.sight() ?? null;
      const flying = next === 'planes';
      // On reste où l'on était ; sinon, on va là où il y en a à voir (et l'on ne demande rien pour l'endroit que l'on quitte).
      const here = seen && (flying ? seen.zoom >= FAR : !awayFromFrance(seen)) ? seen : null;
      setView(here && { ...here, tall });
      const { lon, lat } = here ?? (flying ? SKY : { lon: 2.5, lat: 46.6 });
      setDuskAtStart(sunAt(lon, lat, Date.now()).height < NIGHT_BELOW);
      if (!here && !flying) return globe.current?.fit(FRANCE, 1600);
      const { streets, above } = HEIGHTS[next];
      const zoom = !here || (flying && here.zoom < SKY.zoom) ? SKY.zoom : here.zoom > streets ? above : null;
      if (zoom !== null) globe.current?.fly({ lon, lat, zoom, pitch: 0, bearing: 0 }, { ms: 1400 });
    },
    [globe, tall],
  );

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
    if (!track || kind === null) return;
    const { lon, lat } = spotAt(track, Date.now());
    globe.current?.fly({ lon, lat, zoom: HEIGHTS[kind].around, pitch: 0, bearing: 0 }, { ms: 1400 });
  }, [globe, kind, track]);
  const stop = useCallback(() => {
    setBoarded(false);
    choose(null);
  }, [choose]);
  const home = useCallback(() => {
    choose(null);
    const seen = kind === 'planes' ? globe.current?.sight() : null;
    if (seen) globe.current?.fly({ lon: seen.lon, lat: seen.lat, zoom: SKY.zoom, pitch: 0, bearing: 0 }, { ms: 1400 });
    else globe.current?.fit(FRANCE, 1600);
  }, [choose, globe, kind]);
  const closer = useCallback(() => {
    const seen = globe.current?.sight();
    if (seen) globe.current?.fly({ lon: seen.lon, lat: seen.lat, zoom: ALL_TRAINS_ZOOM + 0.4 }, { ms: 1000 });
  }, [globe]);
  const recenter = useCallback(() => setFreed(false), []);
  const closest = kind === null ? null : HEIGHTS[kind].closest;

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
    maxZoom: closest !== null && view && view.zoom < closest ? closest : undefined,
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
