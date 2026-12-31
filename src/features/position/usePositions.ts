import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import type { TripContext } from '@/data/hooks';
import { useStoresHydrated } from '@/data/hydration';
import { syncState, useIsTripOnline, useSyncState } from '@/data/syncState';
import type { ID } from '@/domain/types';
import { useNow, useTurns, useWatching } from '@/features/live/useLiveTransit';
import {
  flushPositionStops, forgetEndedShares, myShares, readPositions, sendPosition, shareBlock, useMyPosition, type ShareBlock, type TripPositions,
} from '@/services/livePositions';
import { useIsOffline } from '@/services/network';
import { followPosition, getCurrentPosition } from '@/services/places';

const NOTHING: TripPositions = { seen: [], mine: [] };
type Stops = ReturnType<typeof syncState.get>['positionStops'];
/** Les arrêts de ce voyage qui attendent encore le réseau, et ceux qu'ils concernent. */
const stopsOf = (stops: Stops, tripId: ID): Stops => stops.filter((stop) => stop.tripId === null || stop.tripId === tripId);
const stopping = (stops: Stops, viewerId: ID): boolean => stops.some((stop) => stop.viewerId === null || stop.viewerId === viewerId);
/** Sur la carte, puis sur la page du voyage (une ligne de texte n'a pas besoin de mieux). */
export const MAP_MS = 15_000;
export const CARD_MS = 60_000;

export interface Positions extends TripPositions {
  now: number;
  block: ShareBlock | null;
  /** La dernière demande est restée sans réponse. */
  failing: boolean;
  /** On sait vraiment à qui je montre ma position : le serveur a répondu, ou rien n'a jamais pu partir d'ici. */
  known: boolean;
  /** Un arrêt fait sans réseau attend encore : ma dernière position reste visible. */
  stopping: boolean;
  offline: boolean;
  /** Relire tout de suite (je viens de partager, ou d'arrêter). */
  refresh: () => void;
}

/** Qui me montre sa position dans ce voyage, et à qui je montre la mienne ; relu tant que l'écran est regardé. */
export function usePositions({ tripId, me }: Pick<TripContext, 'tripId' | 'me'>, everyMs: number): Positions {
  const { watching, looking, offline } = useWatching();
  const now = useNow(10_000, looking);
  const block = useSyncState((): ShareBlock | null => shareBlock(tripId, me.id));
  const here = useSyncState((state) => state.positionShares[tripId]);
  const online = useIsTripOnline(tripId);
  const [read, setRead] = useState<TripPositions>(NOTHING);
  const [failing, setFailing] = useState(false);
  const [answered, setAnswered] = useState(false);
  const waiting = useSyncState((state) => state.positionStops);
  const [round, setRound] = useState(0);
  const turn = useCallback(
    async (signal: AbortSignal) => {
      // `round` : une demande de relecture recommence aussitôt.
      void round;
      const before = stopsOf(syncState.get().positionStops, tripId);
      try {
        const found = await readPositions(tripId, me.id);
        if (signal.aborted) return true;
        // Le serveur ne sait pas encore ce que je viens d'arrêter : ce n'est pas un partage de mon autre appareil.
        const stops = [...before, ...stopsOf(syncState.get().positionStops, tripId)];
        setRead(found ? { ...found, mine: found.mine.filter(({ viewerId, elsewhere }) => !elsewhere || !stopping(stops, viewerId)) } : NOTHING);
        setFailing(false);
        setAnswered(true);
        return true;
      } catch {
        if (!signal.aborted) setFailing(true);
        return false;
      }
    },
    [tripId, me.id, round],
  );
  useTurns(watching && block === null, everyMs, turn);
  const refresh = useCallback(() => setRound((before) => before + 1), []);
  const stops = stopsOf(waiting, tripId);

  // Mon téléphone sait mieux que le serveur ce que je viens d'arrêter ou de commencer.
  const local = Object.entries(here ?? {}).map(([viewerId, end]) => ({ viewerId, endsAt: Date.parse(end), elsewhere: false })).filter(({ endsAt }) => endsAt > now);
  if (block) {
    // Voyage pas en ligne, ou en clair : rien n'a jamais pu partir. Clé changée, session perdue : ce que j'ai partagé se voit peut-être encore, et
    // je ne peux plus le demander au serveur.
    const never = !online || block === 'unsealed';
    return { seen: [], mine: never ? [] : local, now, block, failing: false, known: never && stops.length === 0, stopping: stops.length > 0, offline, refresh };
  }
  // Même sans réseau, une fin passée efface : on n'affiche jamais quelqu'un au-delà de ce qu'il a accepté.
  const seen = read.seen.filter(({ endsAt }) => endsAt > now);
  const mine = [...local, ...read.mine.filter(({ viewerId, elsewhere }) => elsewhere && !here?.[viewerId] && !stopping(stops, viewerId))].filter(({ endsAt }) => endsAt > now);
  const lost = failing || offline;
  return { seen, mine, now, block, failing, known: answered && !lost && stops.length === 0, stopping: stops.length > 0 && lost, offline, refresh };
}

const BEAT_MS = 60_000;

/**
 * Une seule fois, à la racine de l'app (un composant vide, pour ne pas redessiner toute l'app avec lui) : tant que je partage et que BagaGang est ouvert, ma position part. App fermée ou
 * en arrière-plan : plus rien.
 */
export function PositionSender(): null {
  const ready = useStoresHydrated();
  const shares = useSyncState((state) => state.positionShares);
  const [awake, setAwake] = useState(() => AppState.currentState !== 'background');
  const any = Object.keys(shares).length > 0;
  const now = useNow(15_000, ready && awake && any);
  const me = useSyncState((state) => state.accountUserId);
  const open = any ? Object.keys(myShares(shares, now)) : [];
  // Sans compte ou sans clé, rien ne partirait : le GPS reste éteint.
  const sharing = ready && awake && me !== null && open.some((tripId) => shareBlock(tripId, me) === null);

  useEffect(() => {
    const listener = AppState.addEventListener('change', (state) => {
      setAwake(state !== 'background');
      if (state === 'active') void flushPositionStops();
    });
    return () => listener.remove();
  }, []);
  useEffect(() => {
    if (ready && any) forgetEndedShares();
  }, [ready, any, now]);
  // Un arrêt fait sans réseau : il part dès que le réseau revient (`offline` change), et on réessaie jusqu'à ce que le serveur ait tout effacé.
  const waiting = useSyncState((state) => state.positionStops.length > 0);
  const offline = useIsOffline();
  useEffect(() => {
    if (!ready || !awake || !waiting) return undefined;
    void flushPositionStops();
    const timer = setInterval(() => void flushPositionStops(), BEAT_MS);
    return () => clearInterval(timer);
  }, [ready, awake, waiting, offline]);

  useEffect(() => {
    if (!sharing) return undefined;
    const stop = followPosition(
      ({ point, accuracyMeters, at }) => void sendPosition({ ...point, accuracy: accuracyMeters, at }),
      (trouble) => useMyPosition.setState({ trouble }),
    );
    // Immobile, le téléphone ne dit plus rien : on lui redemande, pour ne jamais rajeunir une vieille position.
    const beat = setInterval(() => {
      void getCurrentPosition({ ask: false }).then((found) => {
        if (found.status === 'ok') void sendPosition({ ...found.point, accuracy: found.accuracyMeters, at: found.at });
      });
    }, BEAT_MS);
    return () => {
      stop();
      clearInterval(beat);
    };
  }, [sharing]);
  return null;
}
