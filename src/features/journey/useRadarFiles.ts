import { useEffect, useState } from 'react';

import { loadRails, loadWorldAirports } from '@/services/radarFiles';

import type { RadarFiles } from './placeBook';

export type { RadarFiles };

/**
 * Les aéroports du monde et les gares de France, pour lire un billet ou chercher un lieu. `null` : pas encore arrivés.
 * Sans réseau, ils arrivent vides : l'app se débrouille avec les villes qu'elle connaît.
 */
export function useRadarFiles(active: boolean): RadarFiles | null {
  const [files, setFiles] = useState<RadarFiles | null>(null);
  useEffect(() => {
    if (!active) return undefined;
    let gone = false;
    void Promise.all([loadWorldAirports(), loadRails()]).then(([world, rails]) => {
      if (!gone) setFiles({ world, rails });
    });
    return () => {
      gone = true;
    };
  }, [active]);
  return files;
}
