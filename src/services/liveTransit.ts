/**
 * « En direct » : lit le plan d'un réseau (fichier du site), les positions de ses véhicules et les prochains
 * passages à un arrêt. Lecture seule : rien sur la personne ne part, seulement la ville (et l'arrêt touché).
 * Aucune fonction ne lève d'erreur : `null` = pas de réponse, l'écran le dit et on réessaie.
 */
import type { CityNetwork, LiveNetwork } from '@/data/transport/liveNetworks';
import { readCallFeed, readVehicleFeed, type CallFeed, type VehicleFeed } from '@/domain/gtfsRealtime';
import { readPlan, tripEnds, withLine, type LivePlan, type TripEnds } from '@/domain/liveTransit';
import { boardOfCalls, departuresQuestion, readDepartures, readStopBoard, type StopBoard } from '@/domain/stopTimes';

import { readOpen, siteFile, type OpenAnswer } from './openFiles';

const PLAN_MS = 20_000;
const FEED_MS = 10_000;
/** Un arrêt a un quai par sens ; un pôle d'échange en a beaucoup plus (dix à la gare de Bordeaux). */
const MOST_QUAYS = 10;
/** Quand une seule question les réunit tous. */
const MOST_ASKED = 60;
/** Le fichier des passages vaut pour tous les arrêts, et il est lourd : le même sert pendant ce temps. */
const TIMES_MS = 45_000;
const ENDS_MS = 300_000;
/** Le fichier est refait chaque minute. Plus vieux que ça, il est figé : ses heures ne valent plus rien. */
const STALE_MS = 300_000;

const plans = new Map<string, LivePlan>();

/** Le plan des lignes, gardé tant que l'app est ouverte (10 à 450 Ko, hébergé avec le site). */
export async function loadLivePlan(network: Pick<CityNetwork, 'id'>, signal?: AbortSignal): Promise<LivePlan | null> {
  const known = plans.get(network.id);
  if (known) return known;
  const url = siteFile(`transit/${network.id}.json`);
  const plan = url && (await readOpen(url, PLAN_MS, 'default', async (response) => readPlan(await response.json()), signal));
  if (plan) plans.set(network.id, plan);
  return plan || null;
}

/** Le nom de l'app, pour les services qui le demandent. */
const asked = ({ headers }: LiveNetwork) => headers && { headers };

/** Garde les lignes où l'on monte sans avoir réservé. */
const withoutBooking = ({ onDemand }: LiveNetwork) => ({ routeId }: { routeId: string | null }) => !onDemand || routeId === null || !onDemand.test(routeId);

/** Où sont les véhicules, à l'instant. */
export function fetchLiveVehicles(network: LiveNetwork, signal?: AbortSignal): Promise<VehicleFeed | null> {
  const take = async (response: OpenAnswer) => {
    const feed = readVehicleFeed(new Uint8Array(await response.arrayBuffer()));
    const vehicles = feed.vehicles.filter(withoutBooking(network));
    // Le numéro du véhicule n'est pas sa destination.
    return { ...feed, vehicles: network.headsigns ? vehicles : vehicles.map((vehicle) => ({ ...vehicle, label: null })) };
  };
  return readOpen(network.vehicles, FEED_MS, 'no-store', take, signal, null, asked(network));
}

const timesFiles = new Map<string, { bytes: Uint8Array; at: number }>();

/** Le fichier des passages de tout le réseau, lu pour ces quais ; gardé `maxAge` ms. */
async function readTimes(network: LiveNetwork, plan: LivePlan, quays: readonly string[], maxAge: number, signal?: AbortSignal): Promise<CallFeed | null> {
  if (!network.times) return null;
  const kept = timesFiles.get(network.id);
  let bytes = kept && Date.now() - kept.at < maxAge ? kept.bytes : null;
  if (!bytes) {
    bytes = await readOpen(network.times, PLAN_MS, 'no-store', async (response) => new Uint8Array(await response.arrayBuffer()), signal, null, asked(network));
    if (bytes) timesFiles.set(network.id, { bytes, at: Date.now() });
  }
  try {
    return bytes && readCallFeed(bytes, new Set(quays), plan.stopByQuay);
  } catch {
    timesFiles.delete(network.id);
    return null;
  }
}

const endsKept = new Map<string, TripEnds>();
/** Où va chaque course, d'après ce qu'on a déjà lu. */
export const knownTripEnds = (network: LiveNetwork): TripEnds | undefined => endsKept.get(network.id);

/** Relit où vont les courses dès qu'il en roule une inconnue, ou qui devrait être finie ; `null` s'il n'y a rien de neuf. */
export async function fetchTripEnds(network: LiveNetwork, plan: LivePlan, feed: VehicleFeed, signal?: AbortSignal): Promise<TripEnds | null> {
  const known = endsKept.get(network.id);
  const doubtful = feed.vehicles.some(({ tripId }) => {
    const end = tripId === null ? undefined : known?.get(tripId);
    return !end || (end.at !== null && feed.at !== null && feed.at > end.at);
  });
  if (!network.times || !doubtful) return null;
  const last = timesFiles.get(network.id);
  // Une course que le fichier ne cite pas n'y sera pas davantage à la minute suivante.
  if (known && last && Date.now() - last.at < ENDS_MS) return null;
  const times = await readTimes(network, plan, [], ENDS_MS, signal);
  if (!times) return null;
  const ends = tripEnds(plan, times.ends);
  endsKept.set(network.id, ends);
  return ends;
}

/** Les prochains passages, quai par quai ; `null` si aucun quai n'a répondu. */
export async function fetchStopBoards(network: LiveNetwork, plan: LivePlan, quays: readonly string[], signal?: AbortSignal): Promise<StopBoard[] | null> {
  const { board } = network;
  if (network.planner && quays.length > 0) {
    const question = { method: 'POST' as const, headers: { 'Content-Type': 'application/json', ...network.headers }, body: departuresQuestion(quays.slice(0, MOST_ASKED)) };
    const answer = await readOpen(network.planner, FEED_MS, 'no-store', async (response) => readDepartures(await response.json()), signal, null, question);
    return answer && [answer];
  }
  if (network.delaysOnly) return null;
  if (network.times && quays.length > 0) {
    const times = await readTimes(network, plan, quays, TIMES_MS, signal);
    if (!times || (times.at !== null && Math.abs(times.at * 1000 - Date.now()) > STALE_MS)) return null;
    // L'heure d'un fichier n'est pas celle de maintenant : s'y fier ferait annoncer les départs trop tard.
    return [{ at: null, calls: boardOfCalls({ ...times, calls: times.calls.filter(withoutBooking(network)).map((call) => withLine(plan, call)) }).calls }];
  }
  if (!board || quays.length === 0) return null;
  const answers = await Promise.all(quays.slice(0, MOST_QUAYS).map((quay) => readOpen(board(quay), FEED_MS, 'no-store', async (response) => readStopBoard(await response.json()), signal)));
  const boards = answers.filter((answer) => answer !== null);
  return boards.length > 0 ? boards : null;
}
