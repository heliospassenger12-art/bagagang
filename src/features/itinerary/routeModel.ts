/**
 * Ce que la carte et le schéma dessinent : des pastilles numérotées et des traits, calculés à
 * partir d'une suite d'étapes. Logique pure (aucun import React), testée dans routeModel.test.ts.
 *
 * Les étapes reçues sont DÉJÀ celles que l'identité affichée a le droit de voir
 * (`buildItinerary`) : rien d'autre ne peut donc apparaître sur la carte.
 */
import { formatTime } from '@/domain/dates';
import { endTimeKnown, startTimeKnown } from '@/domain/eventTime';
import {
  haversineMeters,
  regionForPoints,
  samePoint,
  type GeoPoint,
  type ItineraryStep,
  type MapRegion,
  type StepSequence,
} from '@/domain/itinerary';
import type { ID } from '@/domain/types';

export interface RouteMarker {
  /** Identifiant stable de la pastille (`<étape>-stop` ou `<étape>-arrival`). */
  key: string;
  stepId: ID;
  /** Numéro de l'étape dans la suite affichée. */
  number: number;
  /** `stop` : lieu de l'étape (ou départ d'un transport) ; `arrival` : arrivée d'un transport. */
  role: 'stop' | 'arrival';
  point: GeoPoint;
  title: string;
  /** Heure du lieu (« 10:00 ») : début pour une étape, arrivée pour le bout d'un transport ; '' si inconnue. */
  time: string;
}

export interface RouteSegment {
  key: string;
  /** Clés des pastilles reliées (le schéma s'en sert pour retrouver leur position dessinée). */
  fromKey: string;
  toKey: string;
  from: GeoPoint;
  to: GeoPoint;
  /** `link` : d'une étape à la suivante ; `transport` : trajet à bord (vol, train…), en pointillés. */
  kind: 'link' | 'transport';
  /** Longueur à vol d'oiseau, en mètres. */
  meters: number;
}

/** Pastilles à dessiner, dans l'ordre du parcours. Une étape sans point GPS n'en a pas. */
export function routeMarkers(sequence: Pick<StepSequence, 'steps'>): RouteMarker[] {
  const markers: RouteMarker[] = [];
  for (const step of sequence.steps) {
    const { event } = step;
    const base = { stepId: event.id, number: step.number, title: event.title };
    const startTime = startTimeKnown(event) ? formatTime(event.startsAt, event.startTimezone) : '';
    const endTime = event.endsAt && endTimeKnown(event) ? formatTime(event.endsAt, event.endTimezone ?? event.startTimezone) : '';
    if (step.start) markers.push({ ...base, key: `${event.id}-stop`, role: 'stop', point: step.start, time: startTime });
    if (step.end) markers.push({ ...base, key: `${event.id}-arrival`, role: 'arrival', point: step.end, time: endTime });
  }
  return markers;
}

/**
 * Traits entre les pastilles, dans l'ordre des heures. Deux pastilles au même endroit (l'arrivée
 * d'un train et l'étape suivante à la gare) ne sont pas reliées : le trait aurait une longueur nulle.
 */
export function routeSegments(sequence: Pick<StepSequence, 'steps'>): RouteSegment[] {
  const markers = routeMarkers(sequence);
  const segments: RouteSegment[] = [];
  for (let index = 1; index < markers.length; index += 1) {
    const from = markers[index - 1];
    const to = markers[index];
    if (samePoint(from.point, to.point)) continue;
    const kind = from.stepId === to.stepId ? 'transport' : 'link';
    segments.push({
      key: `${from.key}>${to.key}`,
      fromKey: from.key,
      toKey: to.key,
      from: from.point,
      to: to.point,
      kind,
      meters: haversineMeters(from.point, to.point),
    });
  }
  return segments;
}

/** Zone de carte qui montre une étape de près (les deux bouts pour un transport). `null` si elle n'est pas placée. */
export function stepRegion(step: Pick<ItineraryStep, 'start' | 'end'>): MapRegion | null {
  const points = [step.start, step.end].filter((point): point is GeoPoint => point !== null);
  return regionForPoints(points, { minDelta: 0.006 });
}

/** Deux zones identiques (au millionième de degré près) : inutile de redéplacer la carte. */
export function sameRegion(a: MapRegion | null, b: MapRegion | null): boolean {
  if (!a || !b) return a === b;
  const close = (x: number, y: number) => Math.abs(x - y) < 1e-6;
  return (
    close(a.latitude, b.latitude) &&
    close(a.longitude, b.longitude) &&
    close(a.latitudeDelta, b.latitudeDelta) &&
    close(a.longitudeDelta, b.longitudeDelta)
  );
}
