/**
 * Un relevé des positions après l'autre : lequel croire, et de quand date ce que l'on montre.
 *
 * Le réseau peut se figer (son serveur répond toujours, mais avec le même fichier) ou rater un relevé. L'écran ne dit
 * « en direct » que si les positions sont vraiment récentes : c'est ici que cela se décide.
 */
import type { VehicleFeed } from './gtfsRealtime';
import { advanceFleet, type LiveFleet, type LivePlan, type LiveVehicle, type TripEnds } from './liveTransit';

export interface FeedState {
  fleet: LiveFleet;
  /** Ceux dont le réseau ne parle plus, tels qu'on les a vus la dernière fois : la fiche ouverte peut le dire. */
  gone: LiveFleet;
  /** Le relevé montré. */
  feed: VehicleFeed | null;
  /** Son heure, à l'horloge du réseau (secondes). */
  feedAt: number | null;
  /** Quand il est arrivé, à l'horloge du téléphone (ms). Le même relevé reçu encore n'est pas plus frais. */
  receivedAt: number | null;
  /** Dernière réponse du réseau, même s'il répète la même chose. */
  answeredAt: number | null;
  /** Vrai si le relevé suivant celui-ci a été mis de côté. */
  doubted: boolean;
}

export const NO_FEED: FeedState = { fleet: new Map(), gone: new Map(), feed: null, feedAt: null, receivedAt: null, answeredAt: null, doubted: false };

/** Après une si longue absence, les véhicules se posent à leur place au lieu d'y courir. */
const RESTART_MS = 90_000;
/** Un relevé de cet âge est normal : au-delà, il est figé, ou c'est le téléphone qui n'est pas à l'heure. */
const DRIFT_MS = 180_000;

function missing(before: FeedState, fleet: LiveFleet): LiveFleet {
  const out = new Map<string, LiveVehicle>();
  for (const [id, vehicle] of [...before.gone, ...before.fleet]) if (!fleet.has(id)) out.set(id, vehicle);
  return out;
}

/** Range un relevé qui vient d'arriver (`now` : heure du téléphone, ms). */
export function takeFeed(plan: LivePlan, before: FeedState, feed: VehicleFeed, now: number, ends?: TripEnds): FeedState {
  const older = feed.at !== null && before.feedAt !== null && feed.at < before.feedAt;
  const emptied = feed.vehicles.length === 0 && before.fleet.size > 0;
  // Plus ancien que le précédent, ou vide d'un coup : souvent un raté. On attend de voir si le suivant dit pareil.
  if ((older || emptied) && !before.doubted) return { ...before, answeredAt: now, doubted: true };

  const recent = before.answeredAt !== null && now - before.answeredAt < RESTART_MS;
  const same = feed.at !== null && feed.at === before.feedAt;
  // On vient de voir l'heure du réseau avancer : il est bien vivant, même si le téléphone n'a pas la même heure que lui.
  const alive = recent && feed.at !== null && before.feedAt !== null && feed.at > before.feedAt;
  const age = feed.at === null || alive ? 0 : now - feed.at * 1000;
  const fleet = advanceFleet(plan, recent ? before.fleet : NO_FEED.fleet, feed, ends);
  return {
    fleet,
    gone: missing(before, fleet),
    feed,
    feedAt: feed.at,
    receivedAt: same ? before.receivedAt : age > DRIFT_MS ? now - age : now,
    answeredAt: now,
    doubted: false,
  };
}

/** Les destinations sont arrivées après les positions : on les pose sur le relevé montré, si c'est toujours lui. */
export function withTripEnds(plan: LivePlan, state: FeedState, feed: VehicleFeed, ends: TripEnds): FeedState {
  return state.feed === feed ? { ...state, fleet: advanceFleet(plan, state.fleet, feed, ends) } : state;
}
