/**
 * Le chemin d'un trajet montré au gang : les rails (fichier du site), la route (IGN, France), la mer ou la terre (dessinées
 * dans l'app). Ne partent, pour une voiture ou un car, que les deux villes du trajet, au kilomètre près.
 *
 * Ne lève jamais d'erreur : sans réseau, un chemin dessiné, et l'écran le dit.
 */
import { loadGlobeWorld } from '@/data/globe';
import { coastsOf, groundPath } from '@/domain/groundPath';
import type { Journey } from '@/domain/journey';
import { journeyLine, type PathPoint } from '@/domain/journeyPath';
import { railTrip } from '@/domain/railTrip';
import { inFrance, readRoad } from '@/domain/roadRoute';

import { readOpen } from './openFiles';
import { loadRails } from './radarFiles';

/** `flight` : tout droit autour de la Terre ; `rails` et `road` : le tracé probable ; `drawn` : un simple dessin. */
export type WayKind = 'flight' | 'rails' | 'road' | 'drawn';

export interface JourneyWay {
  kind: WayKind;
  /** `null` : la courbe de l'app suffit. */
  path: readonly PathPoint[] | null;
  /** Temps pour atteindre chaque point, quand on le connaît. */
  seconds?: readonly number[];
}

const ROAD_URL = 'https://data.geopf.fr/navigation/itineraire';
const ROAD_MS = 9_000;
/** Le service demande une question par seconde au plus. */
const ROAD_GAP_MS = 1_100;
const MOST_KEPT = 60;

let coasts: ReturnType<typeof coastsOf> | null = null;

/** Un bateau contourne les îles, une voiture ne roule pas sur l'eau. */
async function drawn(journey: Journey): Promise<JourneyWay> {
  coasts ??= coastsOf((await loadGlobeWorld()).high);
  return { kind: 'drawn', path: groundPath(coasts, journeyLine(journey), journey.vehicle === 'boat' ? 'sea' : 'land') };
}

let turn: Promise<unknown> = Promise.resolve();

/** Chacun son tour. */
function inTurn<T>(ask: () => Promise<T>): Promise<T> {
  const asked = turn.then(ask);
  turn = asked.then(() => new Promise((done) => setTimeout(done, ROAD_GAP_MS)));
  return asked;
}

async function road({ from, to }: Journey): Promise<JourneyWay | null> {
  const [start, end]: PathPoint[] = [[from.longitude, from.latitude], [to.longitude, to.latitude]];
  if (!inFrance(start, end)) return null;
  const url = `${ROAD_URL}?resource=bdtopo-osrm&start=${start.join(',')}&end=${end.join(',')}&profile=car&optimization=fastest&getSteps=false&geometryFormat=polyline&getBbox=false`;
  const path = await inTurn(() => readOpen(url, ROAD_MS, 'default', async (response) => readRoad(await response.json(), start, end)));
  return path && { kind: 'road', path };
}

async function rail(journey: Journey): Promise<JourneyWay | null> {
  const rails = await loadRails();
  const route = rails && railTrip(rails, journey);
  return route && { kind: 'rails', path: route.points, seconds: route.seconds };
}

const kept = new Map<string, Promise<JourneyWay>>();

/** Vide la mémoire (tests). */
export function clearJourneyWays(): void {
  kept.clear();
  coasts = null;
  turn = Promise.resolve();
}

function keyOf({ vehicle, from, to, departsAt, arrivesAt, estimated }: Journey): string {
  // La durée ne sert qu'à choisir la ligne d'un train.
  const minutes = vehicle === 'train' ? (estimated ? '≈' : (Date.parse(arrivesAt) - Date.parse(departsAt)) / 60_000) : '';
  return [vehicle, from.name, from.longitude, from.latitude, to.name, to.longitude, to.latitude, minutes].join('|');
}

export function journeyWay(journey: Journey): Promise<JourneyWay> {
  if (journey.vehicle === 'plane') return Promise.resolve({ kind: 'flight', path: null });
  const key = keyOf(journey);
  const known = kept.get(key);
  if (known) return known;
  if (kept.size >= MOST_KEPT) kept.clear();
  const find = journey.vehicle === 'train' ? rail : journey.vehicle === 'boat' ? null : road;
  const found = (find ? find(journey) : Promise.resolve(null))
    .catch(() => null)
    .then((way) => {
      // Sans réponse, un dessin pour cette fois ; la prochaine ouverture redemandera.
      if (!way && find) kept.delete(key);
      return way ?? drawn(journey);
    })
    // Même les contours des côtes n'ont pas pu être lus.
    .catch((): JourneyWay => {
      kept.delete(key);
      return { kind: 'drawn', path: null };
    });
  kept.set(key, found);
  return found;
}
