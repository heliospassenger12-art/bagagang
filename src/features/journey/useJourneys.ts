import { useEffect, useMemo, useRef, useState } from 'react';

import { useRows } from '@/data/db';
import type { TripContext } from '@/data/hooks';
import { useSession } from '@/data/session';
import { journeyTimes, kmBetween, type Journey } from '@/domain/journey';
import { journeyTrack, spotAt, type JourneyPoint } from '@/domain/journeyPath';
import { skyAt, type JourneySky } from '@/domain/journeySky';
import { journeyIn, ridesOf, sharedJourneys, type Ride, type SharedJourney } from '@/domain/onTheWay';
import { sunAt } from '@/earth/sun';
import { useNow, useWatching } from '@/features/live/useLiveTransit';
import { journeyWay, type WayKind } from '@/services/journeyWays';
import { journeySkies } from '@/services/journeyWeather';

/** Une minute ne se voit pas sur un trajet, une demi-minute suffit largement. */
const TICK_MS = 30_000;
/** Au-delà, on ne demande plus la météo : le service est gratuit pour tout le monde. */
const MOST_SKIES = 8;
/** Une prévision se redemande de temps en temps (le service garde sa réponse deux heures). */
const SKY_ROUND_MS = 30 * 60_000;

export interface Journeys {
  journeys: SharedJourney[];
  /** Un véhicule, et ceux qui sont dedans. */
  rides: Ride[];
  now: number;
}

/** Les trajets que je vois dans ce voyage, à l'heure qu'il est. */
export function useJourneys({ trip, tripId, me }: Pick<TripContext, 'trip' | 'tripId' | 'me'>): Journeys {
  const { looking } = useWatching();
  const now = useNow(TICK_MS, looking);
  const messages = useRows('messages', (message) => message.tripId === tripId && journeyIn(message) !== null, [tripId]);
  const blocked = useSession((state) => state.blockedByUser[me.id]);
  return useMemo(() => {
    const journeys = sharedJourneys(messages, { trip, me: me.id, blocked, now });
    return { journeys, rides: ridesOf(journeys, now), now };
  }, [messages, trip, me.id, blocked, now]);
}

export interface RideTrack {
  journey: Journey;
  track: readonly JourneyPoint[];
  way: WayKind;
}

/**
 * Le chemin de chaque trajet, dès qu'il est connu : on attend de l'avoir pour poser le véhicule, sinon il sauterait d'une
 * route à l'autre. Un trajet corrigé (retard) garde son ancien chemin le temps du calcul.
 */
export function useTracks(rides: readonly { id: string; journey: Journey }[]): ReadonlyMap<string, RideTrack> {
  const [tracks, setTracks] = useState<ReadonlyMap<string, RideTrack>>(() => new Map());
  const asked = useRef(new Map<string, Journey>());
  useEffect(() => {
    for (const { id, journey } of rides) {
      if (asked.current.get(id) === journey) continue;
      asked.current.set(id, journey);
      void journeyWay(journey).then((way) => {
        // Entre-temps, il a pu être corrigé : seul le dernier compte.
        if (asked.current.get(id) !== journey) return;
        const track = journeyTrack(journey, way.path, way.seconds);
        setTracks((before) => new Map(before).set(id, { journey, track, way: way.kind }));
      });
    }
  }, [rides]);
  return tracks;
}

/** Le ciel des premiers trajets de la liste ; un trajet absent : on ne sait pas, le ciel est dégagé. */
export function useSkies(rides: readonly { id: string; journey: Journey }[], now: number, active: boolean): ReadonlyMap<string, readonly JourneySky[]> {
  const [skies, setSkies] = useState<ReadonlyMap<string, readonly JourneySky[]>>(() => new Map());
  const round = Math.floor(now / SKY_ROUND_MS);
  useEffect(() => {
    if (!active) return undefined;
    let gone = false;
    for (const { id, journey } of rides.slice(0, MOST_SKIES)) {
      // Le tracé exact ne change pas la météo : tous les écrans posent la même question, une seule part.
      void journeySkies(journeyTrack(journey), kmBetween(journey.from, journey.to)).then((list) => {
        if (!gone && list.length > 0) setSkies((before) => (before.get(id) === list ? before : new Map(before).set(id, list)));
      });
    }
    return () => {
      gone = true;
    };
  }, [rides, round, active]);
  return skies;
}

export interface RideMoment {
  /** Hauteur du soleil là où est le véhicule (degrés). */
  sun: number;
  /** Le soleil monte. */
  rising: boolean;
  sky: JourneySky | null;
}

/** Le ciel autour du véhicule à cet instant : avant le départ, celui du départ ; ensuite, celui de l'arrivée. */
export function momentOf(journey: Journey, track: readonly JourneyPoint[], skies: readonly JourneySky[] | undefined, now: number): RideMoment {
  const { start, end } = journeyTimes(journey);
  // Un départ dans trois jours se montre à SON heure, pas à celle qu'il est.
  const at = Math.max(start, Math.min(end, now));
  const { lon, lat } = spotAt(track, at);
  const sun = sunAt(lon, lat, at).height;
  return { sun, rising: sunAt(lon, lat, at + 300_000).height > sun, sky: skies ? skyAt(skies, at) : null };
}
