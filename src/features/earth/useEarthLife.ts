import { useIsFocused } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { useIsOffline } from '@/services/network';

/** Le temps que l'écran suivant ait fini de glisser par-dessus. */
const LEAVE_MS = 700;
/** Attente maximale de la dernière image avant de fermer la carte. */
const PICTURE_MS = 500;

/**
 * Vie d'une carte : ouverte seulement quand son écran est affiché. Une carte 3D prend beaucoup de
 * mémoire ; en quittant l'écran, on garde sa dernière image et on la ferme, puis on la rouvre au
 * même endroit. Une panne de réseau n'est pas définitive : on réessaie quand il revient, et chaque fois que la personne
 * revient à l'écran ou dans l'app. `resting` : une autre vue la cache (« À bord ») : elle se repose comme si on l'avait quittée.
 */
export function useEarthLife(askPicture: () => void, resting = false) {
  const looked = useIsFocused();
  const focused = looked && !resting;
  const offline = useIsOffline();
  const [asleep, setAsleep] = useState(false);
  const [still, setStill] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  // Pas de réseau à l'ouverture : inutile d'attendre une carte qui ne viendra pas.
  const [broken, setBroken] = useState<'no' | 'network' | 'forever'>(offline ? 'network' : 'no');
  const ask = useRef(askPicture);
  useEffect(() => {
    ask.current = askPicture;
  });
  const sleep = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (focused) return undefined;
    const timer = setTimeout(() => {
      ask.current();
      sleep.current = setTimeout(() => {
        setReady(false);
        setAsleep(true);
      }, PICTURE_MS);
    }, LEAVE_MS);
    return () => {
      clearTimeout(timer);
      if (sleep.current) clearTimeout(sleep.current);
      setAsleep(false);
    };
  }, [focused]);

  const retry = useCallback(() => setBroken((now) => (now === 'network' ? 'no' : now)), []);
  useEffect(() => (offline ? retry : undefined), [offline, retry]);
  const cut = useRef(offline);
  useEffect(() => {
    cut.current = offline;
  });
  useEffect(() => {
    if (focused) return undefined;
    return () => {
      if (!cut.current) retry();
    };
  }, [focused, retry]);
  useEffect(() => {
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active' && !cut.current) retry();
    });
    return () => listener.remove();
  }, [retry]);

  const onPicture = useCallback((data: string | null) => setStill(data), []);
  const onReady = useCallback(() => setReady(true), []);
  const onBroken = useCallback((reason: 'webgl' | 'script' | 'network') => {
    setReady(false);
    setBroken(reason === 'webgl' ? 'forever' : 'network');
  }, []);

  // La dernière image a fait son travail dès que la carte est revenue.
  useEffect(() => {
    if (!ready) return undefined;
    const timer = setTimeout(() => setStill(null), 600);
    return () => clearTimeout(timer);
  }, [ready]);

  return { awake: focused || !asleep, ready, still, failed: broken !== 'no', onPicture, onReady, onBroken };
}
