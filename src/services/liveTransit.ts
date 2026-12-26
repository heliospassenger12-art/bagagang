/**
 * « En direct » : lit le plan d'un réseau (fichier du site), les positions de ses véhicules et les prochains
 * passages à un arrêt. Lecture seule : rien sur la personne ne part, seulement la ville (et l'arrêt touché).
 * Aucune fonction ne lève d'erreur : `null` = pas de réponse, l'écran le dit et on réessaie.
 */
import { Platform } from 'react-native';

import type { CityNetwork, LiveNetwork } from '@/data/transport/liveNetworks';
import { readVehicleFeed, type VehicleFeed } from '@/domain/gtfsRealtime';
import { readPlan, type LivePlan } from '@/domain/liveTransit';
import { readStopBoard, type StopBoard } from '@/domain/stopTimes';

import { siteUrl } from './siteUrl';

const SITE = process.env.EXPO_PUBLIC_WEB_URL?.trim().replace(/\/+$/, '');
const PLAN_MS = 20_000;
const FEED_MS = 10_000;
/** Un arrêt a un quai par sens ; un pôle d'échange en a beaucoup plus : on demande les premiers. */
const MOST_QUAYS = 8;

async function read<T>(url: string, ms: number, cache: 'default' | 'no-store', take: (response: Response) => Promise<T>, signal?: AbortSignal): Promise<T | null> {
  const controller = new AbortController();
  const stop = () => controller.abort();
  const timer = setTimeout(stop, ms);
  signal?.addEventListener('abort', stop);
  try {
    // Ni cookie, ni adresse de la page : le réseau de transport ne sait pas d'où vient la demande.
    const response = await fetch(url, { signal: controller.signal, cache, credentials: 'omit', referrerPolicy: 'no-referrer' });
    return response.ok ? await take(response) : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', stop);
  }
}

const plans = new Map<string, LivePlan>();

/** Le plan des lignes, gardé tant que l'app est ouverte (10 à 150 Ko, hébergé avec le site). */
export async function loadLivePlan(network: Pick<CityNetwork, 'id'>, signal?: AbortSignal): Promise<LivePlan | null> {
  const known = plans.get(network.id);
  if (known) return known;
  const path = `transit/${network.id}.json`;
  const url = Platform.OS === 'web' ? siteUrl(path) : SITE ? `${SITE}/${path}` : null;
  const plan = url && (await read(url, PLAN_MS, 'default', async (response) => readPlan(await response.json()), signal));
  if (plan) plans.set(network.id, plan);
  return plan || null;
}

/** Où sont les véhicules, à l'instant. */
export function fetchLiveVehicles(network: LiveNetwork, signal?: AbortSignal): Promise<VehicleFeed | null> {
  return read(network.vehicles, FEED_MS, 'no-store', async (response) => readVehicleFeed(new Uint8Array(await response.arrayBuffer())), signal);
}

/** Les prochains passages, quai par quai ; `null` si aucun quai n'a répondu. */
export async function fetchStopBoards(network: LiveNetwork, quays: readonly string[], signal?: AbortSignal): Promise<StopBoard[] | null> {
  const { board } = network;
  if (!board || quays.length === 0) return null;
  const answers = await Promise.all(quays.slice(0, MOST_QUAYS).map((quay) => read(board(quay), FEED_MS, 'no-store', async (response) => readStopBoard(await response.json()), signal)));
  const boards = answers.filter((answer) => answer !== null);
  return boards.length > 0 ? boards : null;
}
