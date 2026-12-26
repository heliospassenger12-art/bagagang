/**
 * Prochains passages à un arrêt : réponse d'un quai au format « SIRI » (norme européenne des transports en commun), ou
 * fichier de tout le réseau (`gtfsRealtime.ts`), ou réponse du planificateur norvégien.
 * On distingue toujours une heure calculée d'après la position du véhicule d'un simple horaire prévu.
 */
import type { CallFeed } from './gtfsRealtime';

export interface StopCall {
  lineId: string | null;
  tripId: string | null;
  destination: string | null;
  /** Le dernier quai de la course, quand le réseau ne dit que ça de sa destination. */
  end?: string | null;
  /** Le quai et le sens, quand le réseau les dit : ils départagent les destinations possibles. */
  quay?: string;
  direction?: number | null;
  /** Heure de passage, en millisecondes. */
  at: number;
  /** Vrai : calculée en temps réel par le réseau ; faux : horaire prévu. */
  live: boolean;
}

export interface StopBoard {
  /** Heure de la réponse, à l'horloge du réseau. */
  at: number | null;
  calls: StopCall[];
}

type Bag = Record<string, unknown>;
const bag = (value: unknown): Bag => (value && typeof value === 'object' && !Array.isArray(value) ? (value as Bag) : {});
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const text = (value: unknown): string | null => {
  const found = typeof value === 'string' ? value : bag(Array.isArray(value) ? value[0] : value).value;
  return typeof found === 'string' && found.trim() ? found.trim().slice(0, 120) : null;
};
const time = (value: unknown): number | null => {
  const ms = typeof value === 'string' ? Date.parse(value) : NaN;
  return Number.isFinite(ms) ? ms : null;
};

/** « bordeaux:Line:58:LOC » → « 58 ». */
const shortId = (value: unknown) => text(value)?.match(/^[^:]*:[A-Za-z]+:(.+?)(?::LOC)?$/)?.[1] ?? null;

/** Les passages d'une réponse « stop-monitoring », du plus proche au plus lointain. */
export function readStopBoard(json: unknown): StopBoard {
  const service = bag(bag(bag(json).Siri).ServiceDelivery);
  const calls: StopCall[] = [];
  for (const delivery of list(service.StopMonitoringDelivery)) {
    for (const visit of list(bag(delivery).MonitoredStopVisit)) {
      const journey = bag(bag(visit).MonitoredVehicleJourney);
      const call = bag(journey.MonitoredCall);
      const expected = time(call.ExpectedArrivalTime) ?? time(call.ExpectedDepartureTime);
      const at = expected ?? time(call.AimedArrivalTime) ?? time(call.AimedDepartureTime);
      if (at === null || /cancel/i.test(String(call.ArrivalStatus ?? '') + String(call.DepartureStatus ?? ''))) continue;
      calls.push({
        lineId: shortId(journey.LineRef),
        tripId: shortId(bag(journey.FramedVehicleJourneyRef).DatedVehicleJourneyRef),
        destination: text(journey.DestinationName) ?? text(journey.DirectionName),
        at,
        live: expected !== null,
      });
    }
  }
  return { at: time(service.ResponseTimestamp), calls: calls.sort((a, b) => a.at - b.at) };
}

/** Au planificateur norvégien (Entur) : les prochains départs de ces quais, dans les deux heures. */
export const departuresQuestion = (quays: readonly string[]) =>
  JSON.stringify({
    query:
      'query($q:[String]!){quays(ids:$q){id estimatedCalls(numberOfDepartures:8,timeRange:7200){expectedDepartureTime aimedDepartureTime realtime cancellation destinationDisplay{frontText} serviceJourney{id line{id}}}}}',
    variables: { q: quays },
  });

/** Sa réponse. Il garde un départ prévu quand il ne sait rien de plus : `realtime` dit si l'heure vient du véhicule. */
export function readDepartures(json: unknown): StopBoard {
  const quays = bag(bag(json).data).quays;
  if (!Array.isArray(quays)) throw new Error('no answer');
  const calls: StopCall[] = [];
  for (const quay of quays.map(bag)) {
    for (const call of list(quay.estimatedCalls).map(bag)) {
      const live = call.realtime === true;
      const at = time(call.expectedDepartureTime) ?? time(call.aimedDepartureTime);
      if (at === null || call.cancellation === true) continue;
      const journey = bag(call.serviceJourney);
      calls.push({ lineId: text(bag(journey.line).id), tripId: text(journey.id), destination: text(bag(call.destinationDisplay).frontText), quay: text(quay.id) ?? undefined, at, live });
    }
  }
  return { at: null, calls: calls.sort((a, b) => a.at - b.at) };
}

/**
 * Les passages lus dans le fichier de tout le réseau. Il mêle les courses en route et celles de la journée : rien n'y dit
 * qu'une heure est calculée en temps réel, c'est le véhicule vu sur la carte qui le prouvera (`departures`).
 */
export function boardOfCalls({ at, calls }: CallFeed): StopBoard {
  return {
    at: at === null ? null : at * 1000,
    calls: calls.map((call) => ({ lineId: call.routeId, tripId: call.tripId, destination: null, end: call.end, quay: call.quay, direction: call.direction, at: call.at * 1000, live: false })).sort((a, b) => a.at - b.at),
  };
}

/** Réunit les quais d'un arrêt : un passage n'y est qu'une fois, ceux d'il y a plus de 30 s sont partis. */
export function mergeBoards(boards: readonly StopBoard[], now: number, max = 8): StopCall[] {
  const seen = new Set<string>();
  return boards
    .flatMap((board) => board.calls)
    .filter((call) => call.at > now - 30_000)
    .sort((a, b) => a.at - b.at)
    .filter((call) => {
      const key = call.tripId ?? `${call.lineId}/${call.destination}/${call.at}`;
      return !seen.has(key) && !!seen.add(key);
    })
    .slice(0, max);
}

/** Minutes avant le passage, arrondies vers le bas (0 = moins d'une minute). */
export const minutesUntil = (at: number, now: number) => Math.max(0, Math.floor((at - now) / 60_000));
