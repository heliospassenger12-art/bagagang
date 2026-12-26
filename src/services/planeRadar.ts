/**
 * Le radar des avions : les positions que les avions disent eux-mêmes, écoutées par des passionnés et réunies par adsb.lol
 * (licence ODbL). Sans compte ni clé ; adsb.lol accepte 500 demandes par jour venant d'une même adresse, puis dit « demain ».
 *
 * Ne partent d'ici que la CASE du monde que l'on regarde (environ 200 km de côté), jamais l'endroit où l'on est, et le numéro
 * de vol d'un avion que l'on touche.
 *
 * adsb.lol n'ouvre pas ses positions aux pages web : le site passe par notre relais (`supabase/functions/avions`). Tant que
 * le relais n'est pas en ligne, le site ne propose pas les avions.
 */
import { Platform } from 'react-native';

import { cellCenter, CELL_MILES, readFlightRoute, readPlanes, type PlaneCell, type PlaneReport } from '@/domain/planeRadar';

import { readOpen } from './openFiles';
import { loadPlaneNames } from './radarFiles';

const POSITIONS = 'https://api.adsb.lol/v2/point';
const ROUTES = 'https://vrs-standing-data.adsb.lol/routes';
/** L'adresse du relais, donnée à la construction du site. */
const RELAY = process.env.EXPO_PUBLIC_PLANE_RELAY?.trim().replace(/\/+$/, '');
const POSITIONS_MS = 15_000;
const ROUTE_MS = 8_000;

function positionsUrl(cell: PlaneCell): string | null {
  if (Platform.OS === 'web') return RELAY ? `${RELAY}?cell=${cell.row}.${cell.column}` : null;
  const { lat, lon } = cellCenter(cell);
  return `${POSITIONS}/${lat}/${lon}/${CELL_MILES}`;
}

/** Vrai si l'on peut montrer les avions ici : dans l'app, ou sur le site quand son relais est en ligne. */
export const canSeePlanes = (): boolean => Platform.OS !== 'web' || !!RELAY;

/** Les avions de ligne en vol autour de cette case. Ne lève jamais d'erreur : `null` = pas de réponse. */
export async function fetchPlanes(cell: PlaneCell, signal?: AbortSignal): Promise<PlaneReport | null> {
  const url = positionsUrl(cell);
  if (!url) return null;
  // L'heure où la réponse commence : son âge se compte à partir de là, quel que soit le temps qu'elle met à arriver.
  const asked = readOpen(url, POSITIONS_MS, 'no-store', async (response, received) => ({ received, json: (await response.json()) as unknown }), signal);
  const [names, answer] = await Promise.all([loadPlaneNames(), asked]);
  return names && answer ? readPlanes(answer.json, names, answer.received) : null;
}

/** Les aéroports que relie d'habitude ce numéro de vol ; vide si personne ne le sait. `null` = pas de réponse. */
export function fetchFlightRoute(callsign: string, signal?: AbortSignal): Promise<string[] | null> {
  const url = `${ROUTES}/${callsign.slice(0, 2)}/${callsign}.json`;
  return readOpen(url, ROUTE_MS, 'default', async (response) => readFlightRoute(await response.json()), signal, []);
}
