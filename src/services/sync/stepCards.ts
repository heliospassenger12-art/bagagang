/**
 * Ce que le gang dit des étapes (« J'y vais », heure changée), porté par la carte scellée de chacun (`src/domain/stepMarks.ts`,
 * règles dans `stepVoices.ts`). Ici : écrire ce que je dis dans ma carte, lire celles des autres et ranger le tout dans les
 * étapes de ce téléphone.
 */
import { db } from '@/data/db';
import { syncState } from '@/data/syncState';
import { openCardSteps, roomInCard } from '@/domain/sealing';
import { carried, MAX_MARKS, openMarks, sealMarks, stepKeys, type StepKeys } from '@/domain/stepMarks';
import { markPrints, marksOf, mergeVoices, withVoices } from '@/domain/stepVoices';
import type { RemoteRow } from '@/domain/sync';
import type { ID, PlanEvent, StepVoice } from '@/domain/types';

import type { Remote } from './remote';
import { vault } from './vault';

/** Les étapes dont on peut parler : jamais une étape privée. */
const sharedSteps = (tripId: ID) => db.list('planEvents', (event) => event.tripId === tripId && event.visibility !== 'private');

function myMarks(tripId: ID, me: ID) {
  const trip = db.get('trips', tripId);
  if (!trip) return [];
  return marksOf(sharedSteps(tripId), me, trip, new Date())
    .map(({ eventId, voice }) => ({ eventId, voice: carried(voice) }))
    .filter(({ voice }) => voice.answer || voice.move)
    .slice(0, MAX_MARKS);
}

function setSaid(tripId: ID, prints: string[]): void {
  const { saidSteps } = syncState.get();
  if ((saidSteps[tripId] ?? []).join() !== prints.join()) syncState.set({ saidSteps: { ...saidSteps, [tripId]: prints } });
}

/** Une réponse ou une heure que ma carte en ligne ne dit pas encore. */
export function hasUnsaid(tripId: ID, me: ID): boolean {
  const said = syncState.get().saidSteps[tripId] ?? [];
  return myMarks(tripId, me).some((mark) => markPrints(mark).some((print) => !said.includes(print)));
}

/** Les clés du voyage, la plus récente d'abord, et celles des étapes qui en viennent. */
const keysOf = (tripId: ID) => vault.readingKeys(tripId).map((key) => ({ key, steps: stepKeys(key) }));

function readCard(card: RemoteRow, keys: { key: Uint8Array; steps: StepKeys }[], eventIds: ID[]): Map<ID, StepVoice> | null {
  for (const { key, steps } of keys) {
    const opened = openCardSteps(card.sealed, card.trip_id as ID, card.user_id as ID, key);
    if (opened) return openMarks(opened.steps, steps, card.user_id as ID, eventIds);
  }
  return null;
}

/** Date l'arrivée d'un changement d'heure sur ce téléphone, pour « Quoi de neuf » (`heardAt`). */
function dated(next: PlanEvent, before: PlanEvent | undefined): PlanEvent {
  if (!next.movedAt) return next;
  if (!before) return { ...next, heardAt: null };
  return { ...next, heardAt: before.movedAt === next.movedAt ? before.heardAt : new Date().toISOString() };
}

/** Range dans une étape ce qu'on vient d'apprendre. Vrai si l'étape montrée change. */
function hear(event: PlanEvent, voices: Record<ID, StepVoice> | undefined): boolean {
  const trip = db.get('trips', event.tripId);
  if (!trip) return false;
  const now = new Date();
  const next = withVoices(event, mergeVoices(event.voices, voices, now), trip, now);
  const print = (row: PlanEvent) => JSON.stringify([row.startsAt, row.endsAt, row.movedBy ?? null, row.movedAt ?? null, row.voices ?? {}, row.authored ?? null]);
  if (print(next) === print(event)) return false;
  db.applyRemote({ table: 'planEvents', op: 'upsert', id: event.id, row: dated(next, event), at: event.updatedAt }, { serverWins: true });
  return true;
}

/** Une étape vient d'être reçue : ce que chacun en avait dit reste. */
export function keepVoices(event: PlanEvent): PlanEvent {
  const trip = db.get('trips', event.tripId);
  const before = db.get('planEvents', event.id);
  return trip ? dated(withVoices(event, before?.voices, trip, new Date()), before) : event;
}

/**
 * Ce que je dis des étapes, à joindre à ma carte avant de l'envoyer. Un autre de mes téléphones a pu en dire plus : on part de ce
 * que dit déjà la carte en ligne. `sent` : à appeler une fois la carte partie.
 */
export function addSteps(card: RemoteRow, online: RemoteRow | undefined, tripId: ID, me: ID, key: Uint8Array): { card: RemoteRow; sent: () => void } {
  const events = sharedSteps(tripId);
  const known = online && readCard(online, keysOf(tripId), events.map((event) => event.id));
  events.forEach((event) => {
    const voice = known?.get(event.id);
    if (voice) hear(event, { [me]: voice });
  });
  const marks = myMarks(tripId, me);
  const steps = sealMarks(marks, stepKeys(key), me, vault.random, roomInCard(card));
  return { card: { ...card, steps }, sent: () => setSaid(tripId, marks.flatMap(markPrints)) };
}

/** Relit les cartes des voyages en ligne. Vrai si une étape a changé ici. */
export async function hearSteps(remote: Remote, me: ID): Promise<boolean> {
  const tripIds = syncState.get().onlineTripIds.filter((id) => vault.tripKey(id) && db.get('trips', id) && sharedSteps(id).length > 0);
  if (tripIds.length === 0) return false;
  const cards = await remote.selectWhere('trip_cards', 'trip_id', tripIds);
  let changed = false;
  for (const tripId of tripIds) {
    const events = sharedSteps(tripId);
    const eventIds = events.map((event) => event.id);
    const keys = keysOf(tripId);
    const heard = new Map<ID, Record<ID, StepVoice>>();
    let mine: string[] = [];
    for (const card of cards.filter((row) => row.trip_id === tripId)) {
      const userId = card.user_id as ID;
      const marks = readCard(card, keys, eventIds);
      marks?.forEach((voice, eventId) => heard.set(eventId, { ...heard.get(eventId), [userId]: voice }));
      if (userId === me && marks) mine = [...marks].flatMap(([eventId, voice]) => markPrints({ eventId, voice }));
    }
    setSaid(tripId, mine);
    events.forEach((event) => {
      changed = hear(event, heard.get(event.id)) || changed;
    });
  }
  return changed;
}
