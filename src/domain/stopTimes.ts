/**
 * Prochains passages à un arrêt, au format « SIRI » (norme européenne des transports en commun).
 * On distingue toujours une heure calculée d'après la position du véhicule d'un simple horaire prévu.
 */

export interface StopCall {
  lineId: string | null;
  tripId: string | null;
  destination: string | null;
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
