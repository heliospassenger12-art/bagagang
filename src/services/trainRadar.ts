/**
 * Le radar des trains : les heures de tous les trains de la SNCF, retards compris, publiées toutes les deux minutes par le
 * point d'accès national aux données de transport (licence ODbL). Sans compte ni clé.
 *
 * C'est UN fichier pour tout le pays : ni ce que la personne regarde, ni l'endroit où elle est ne partent d'ici.
 */
import { readTripFeed } from '@/domain/gtfsRealtime';
import type { Rails } from '@/domain/rails';
import { readTrains, type RadarTrain } from '@/domain/trainRadar';

import { readOpen } from './openFiles';
import { loadRails } from './radarFiles';

const FEED = 'https://proxy.transport.data.gouv.fr/resource/sncf-gtfs-rt-trip-updates';
const FEED_MS = 20_000;
/** Écrit il y a plus longtemps que cela : la SNCF ne publie plus, ce serait faux. */
export const TRAINS_STALE_MS = 15 * 60_000;

export interface TrainReport {
  /** Quand la SNCF l'a écrit (ms). */
  at: number;
  trains: readonly RadarTrain[];
  rails: Rails;
}

/** Ne lève jamais d'erreur : `null` = pas de réponse, ou un relevé trop vieux. */
export async function fetchTrains(signal?: AbortSignal): Promise<TrainReport | null> {
  const asked = readOpen(FEED, FEED_MS, 'no-store', async (response) => readTripFeed(new Uint8Array(await response.arrayBuffer())), signal);
  const [rails, feed] = await Promise.all([loadRails(), asked]);
  if (!rails || !feed) return null;
  const at = feed.at === null ? Date.now() : feed.at * 1000;
  return Date.now() - at > TRAINS_STALE_MS ? null : { at, trains: readTrains(feed, rails), rails };
}
