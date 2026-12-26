/**
 * Les deux grands fichiers du radar, hébergés avec le site : les aéroports du monde (290 Ko) et les rails de France
 * (250 Ko). Lus à la première demande, puis gardés tant que l'app est ouverte. `null` : pas de réseau, on s'en passe.
 */
import { decodeRails, type Rails } from '@/domain/rails';
import { readWorldAirports, type WorldAirports } from '@/domain/worldAirports';

import { readOpen, siteFile } from './openFiles';

const FILE_MS = 20_000;

/** Un fichier lu une seule fois. Après un échec, la demande suivante réessaie. */
function once<T>(path: string, read: (json: unknown) => T | null): () => Promise<T | null> {
  let kept: Promise<T | null> | null = null;
  return () => {
    if (kept) return kept;
    const url = siteFile(path);
    const asked = url ? readOpen(url, FILE_MS, 'default', async (response) => read(await response.json())) : Promise.resolve(null);
    kept = asked;
    void asked.then((found) => {
      if (!found) kept = null;
    });
    return asked;
  };
}

export const loadWorldAirports: () => Promise<WorldAirports | null> = once('radar/airports.json', readWorldAirports);
export const loadRails: () => Promise<Rails | null> = once('radar/rails.json', decodeRails);
