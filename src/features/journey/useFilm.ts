import { useCallback, useEffect, useMemo, useState } from 'react';

import type { EarthClock } from '@/earth/protocol';
import { useNow } from '@/features/live/useLiveTransit';

import type { Scene } from './film';

/** L'heure et la barre du trajet avancent sans à-coups. */
const TICK_MS = 250;

interface Reel {
  scenes: readonly Scene[];
  /** Après la dernière, le film est fini : tout reste à sa place. */
  index: number;
  /** Quand cette scène a commencé ; `null` : la carte n'est pas encore là, on l'attend. */
  at: number | null;
}

export interface Film {
  /** L'heure jouée. */
  now: number;
  /** Change avec la scène : la caméra va alors chercher le véhicule là où il est rendu. */
  scene: number;
  over: boolean;
}

const frozen = (from: number): EarthClock => ({ from, at: 0, speed: 0 });

/** Joue un trajet en accéléré, scène après scène. `ready` : la carte est à l'écran. `opening` : le film joué d'emblée. */
export function useFilm(ready: boolean, opening: () => readonly Scene[] | null) {
  const [reel, setReel] = useState<Reel | null>(() => {
    const scenes = opening();
    return scenes && { scenes, index: 0, at: null };
  });
  const tick = useNow(TICK_MS, reel !== null);

  useEffect(() => {
    const scene = reel?.scenes[reel.index];
    if (!reel || !scene || !ready) return undefined;
    const next = (change: Partial<Reel>) => setReel((now) => (now === reel ? { ...reel, ...change, at: Date.now() } : now));
    const left = reel.at === null ? 0 : (scene.to - scene.from) / scene.speed - (Date.now() - reel.at);
    const timer = setTimeout(() => next(reel.at === null ? {} : { index: reel.index + 1 }), Math.max(0, left));
    return () => clearTimeout(timer);
  }, [reel, ready]);

  const clock = useMemo<EarthClock | null>(() => {
    if (!reel) return null;
    const scene = reel.scenes[reel.index];
    if (!scene) return frozen(reel.scenes[reel.scenes.length - 1].to);
    return reel.at === null ? frozen(scene.from) : { from: scene.from, at: reel.at, speed: scene.speed };
  }, [reel]);

  const play = useCallback((scenes: readonly Scene[]) => setReel({ scenes, index: 0, at: null }), []);
  const stop = useCallback(() => setReel(null), []);

  let film: Film | null = null;
  if (reel && clock) {
    const last = reel.scenes[Math.min(reel.index, reel.scenes.length - 1)].to;
    const played = clock.speed > 0 ? clock.from + Math.max(0, tick - clock.at) * clock.speed : clock.from;
    film = { now: Math.min(last, played), scene: Math.min(reel.index, reel.scenes.length - 1), over: reel.index >= reel.scenes.length };
  }
  return { film, clock, play, stop };
}
