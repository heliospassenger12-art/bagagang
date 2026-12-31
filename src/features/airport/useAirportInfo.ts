import { useEffect, useState } from 'react';

import { airportInfoOf, type AirportInfo } from '@/domain/airportInfo';

let known: readonly AirportInfo[] | null = null;

/**
 * Ce que dit le site officiel de l'aéroport : `undefined` le temps de le lire (un fichier à part, l'app s'ouvre sans l'attendre),
 * `null` s'il n'y a rien.
 */
export function useAirportInfo(code: string | null | undefined): AirportInfo | null | undefined {
  const [infos, setInfos] = useState(known);
  useEffect(() => {
    if (infos) return undefined;
    let here = true;
    import('@/data/airportInfo')
      .then(({ AIRPORT_INFO }) => (known = AIRPORT_INFO))
      // Réseau coupé avant qu'il soit gardé : rien à montrer cette fois, le prochain écran le redemandera.
      .catch(() => [])
      .then((read) => {
        if (here) setInfos(read);
      });
    return () => {
      here = false;
    };
  }, [infos]);
  return infos ? airportInfoOf(code, infos) : undefined;
}
