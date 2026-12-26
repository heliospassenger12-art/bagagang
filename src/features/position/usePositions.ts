import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import type { TripContext } from '@/data/hooks';
import { useStoresHydrated } from '@/data/hydration';
import { useSyncState } from '@/data/syncState';
import { useNow, useTurns, useWatching } from '@/features/live/useLiveTransit';
import {
  flushPositionStops, forgetEndedShares, myShares, readPositions, sendPosition, shareBlock, useMyPosition, type ShareBlock, type TripPositions,
} from '@/services/livePositions';
import { followPosition, getCurrentPosition } from '@/services/places';

const NOTHING: TripPositions = { seen: [], mine: [] };
/** Sur la carte, puis sur la page du voyage (une ligne de texte n'a pas besoin de mieux). */
export const MAP_MS = 15_000;
export const CARD_MS = 60_000;

export interface Positions extends TripPositions {
  now: number;
  block: ShareBlock | null;
  /** La dernière demande est restée sans réponse. */
  failing: boolean;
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
  const [read, setRead] = useState<TripPositions>(NOTHING);
  const [failing, setFailing] = useState(false);
  const [round, setRound] = useState(0);
  const turn = useCallback(
    async (signal: AbortSignal) => {
      // `round` : une demande de relecture recommence aussitôt.
      void round;
      try {
        const found = await readPositions(tripId, me.id);
        if (signal.aborted) return true;
        setRead(found ?? NOTHING);
        setFailing(false);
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

  if (block) return { ...NOTHING, now, block, failing: false, offline, refresh };
  // Même sans réseau, une fin passée efface : on n'affiche jamais quelqu'un au-delà de ce qu'il a accepté.
  const seen = read.seen.filter(({ endsAt }) => endsAt > now);
  // Mon téléphone sait mieux que le serveur ce que je viens d'arrêter ou de commencer.
  const local = Object.entries(here ?? {}).map(([viewerId, end]) => ({ viewerId, endsAt: Date.parse(end), elsewhere: false }));
  const mine = [...local, ...read.mine.filter(({ viewerId, elsewhere }) => elsewhere && !here?.[viewerId])].filter(({ endsAt }) => endsAt > now);
  return { seen, mine, now, block, failing, offline, refresh };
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
  // Un arrêt fait sans réseau : on réessaie jusqu'à ce que le serveur ait tout effacé.
  const waiting = useSyncState((state) => state.positionStops.length > 0);
  useEffect(() => {
    if (!ready || !awake || !waiting) return undefined;
    void flushPositionStops();
    const timer = setInterval(() => void flushPositionStops(), BEAT_MS);
    return () => clearInterval(timer);
  }, [ready, awake, waiting]);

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
