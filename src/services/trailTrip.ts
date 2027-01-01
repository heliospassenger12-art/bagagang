/** Un voyage préparé depuis un sentier : la valise, la liste de préparation et les étapes au programme. */
import { addDays, tripDurationDays, zonedWallTimeToUtc } from '@/domain/dates';
import { roundedMinutes, type Sleeping, type Stage, type TrailKind } from '@/domain/trails';
import type { ID, ISODate, Trip, TripType } from '@/domain/types';
import { getTemplate } from '@/domain/checklistTemplates';

import { createChecklist } from './checklists';
import { createPlanEvent } from './planning';

export interface TrailDraft {
  kind: TrailKind;
  name: string;
  /** « Calenzana, France » : le brouillon ne sert qu'à ce voyage-là. */
  destination: string;
  startDate: ISODate | null;
  /** Une traversée : une étape par jour. */
  stages: readonly Stage[];
  sleeping: Sleeping;
}

let draft: TrailDraft | null = null;
/** Gardé en mémoire le temps de choisir les dates : rien n'est enregistré avant la création du voyage. */
export function setTrailDraft(next: TrailDraft | null): void {
  draft = next;
}
export const trailDraftFor = (destination: string): TrailDraft | null => (draft && draft.destination === destination ? draft : null);

export const tripTypeOf = (kind: TrailKind): TripType => (kind === 'walk' || kind === 'trek' ? 'trek' : 'ski');

/** La valise et la liste à faire qui vont avec. */
export function trailTemplates(kind: TrailKind, sleeping: Sleeping): { packing: string; todo: string | null } {
  if (kind === 'walk') return { packing: 'packing-dayhike', todo: null };
  if (kind === 'skitour') return { packing: 'packing-skitour', todo: 'todo-skitour' };
  if (kind === 'nordic') return { packing: 'packing-nordic', todo: 'todo-nordic' };
  return { packing: sleeping === 'tent' ? 'packing-trek' : 'packing-hut', todo: 'todo-trek' };
}

const START_HOUR = 8;
const GROUP = { visibility: 'group', sharedWith: [] } as const;

/** Ajoute tout au voyage. Rend le nombre d'étapes qui ne tiennent pas dans ses dates. */
export async function prepareTrailTrip(trip: Trip, plan: TrailDraft, noteOf: (stage: Stage) => string, actorId: ID): Promise<{ left: number }> {
  const days = tripDurationDays(trip.startDate, trip.endDate);
  const { packing, todo } = trailTemplates(plan.kind, plan.sleeping);
  const context = { days, nights: days - 1, people: 1, seasons: [], activities: [] };
  const bag = getTemplate(packing);
  if (bag) await createChecklist({ tripId: trip.id, title: bag.title, kind: 'packing', templateKey: packing, packing: context }, actorId);
  const list = todo ? getTemplate(todo) : undefined;
  if (list) await createChecklist({ tripId: trip.id, title: list.title, kind: 'todo', templateKey: list.key, share: { ...GROUP, sharedWith: [] } }, actorId);
  const kept = plan.stages.slice(0, days);
  for (const [index, stage] of kept.entries()) {
    const [year, month, day] = addDays(trip.startDate, index).split('-').map(Number) as [number, number, number];
    const startsAt = zonedWallTimeToUtc({ year, month, day, hour: START_HOUR, minute: 0 }, trip.timezone);
    await createPlanEvent(
      trip.id,
      {
        type: 'activity', title: `${stage.from.name} → ${stage.to.name}`, startsAt, startTimezone: trip.timezone,
        endsAt: new Date(Date.parse(startsAt) + roundedMinutes(stage.minutes) * 60_000).toISOString(), endTimezone: trip.timezone,
        location: stage.from.name, notes: noteOf(stage), latitude: stage.from.point.latitude, longitude: stage.from.point.longitude, share: { ...GROUP, sharedWith: [] },
      },
      actorId,
    );
  }
  return { left: plan.stages.length - kept.length };
}
