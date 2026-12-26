/**
 * « Qui est en route ? » : seul le voyageur montre, corrige et retire son trajet ; rien du billet n'en sort ; le trajet
 * suit son événement, et disparaît avec lui.
 */
import { db } from '@/data/db';
import { session } from '@/data/session';
import type { Journey } from '@/domain/journey';
import { journeyIn } from '@/domain/onTheWay';
import { makeTrip } from '@/domain/testing';
import type { ID, User } from '@/domain/types';

import * as journeys from './journeys';
import * as planning from './planning';
import * as tickets from './tickets';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('./files', () => ({ deleteFile: jest.fn(async () => undefined) }));
jest.mock('./notifications', () => ({
  syncScheduledReminders: jest.fn(async () => ({ permission: 'granted', scheduled: 0, cancelled: 0, skipped: 0 })),
  cancelAllReminders: jest.fn(async () => undefined),
}));

const TRIP = 'trip-1';
const GROUP = { visibility: 'group' as const, sharedWith: [] };
const HOUR = 3_600_000;
const NOW = Date.parse('2026-12-26T12:00:00.000Z');
const iso = (ms: number) => new Date(ms).toISOString();

const flight: Journey = {
  vehicle: 'plane',
  from: { name: 'Ajaccio', latitude: 41.92, longitude: 8.8, timezone: 'Europe/Paris' },
  to: { name: 'Luxembourg', latitude: 49.63, longitude: 6.21, timezone: 'Europe/Luxembourg' },
  departsAt: iso(NOW + HOUR),
  arrivesAt: iso(NOW + 3 * HOUR),
  number: 'LG8312',
};

const event = { type: 'flight' as const, title: 'Vol LG8312 Ajaccio → Luxembourg', startsAt: flight.departsAt, endsAt: flight.arrivesAt, startTimezone: 'Europe/Paris', reference: 'QX4T8P', notes: 'Place 12A' };
const ticket = { type: 'flight' as const, title: 'Vol LG8312', startsAt: flight.departsAt, timezone: 'Europe/Paris', reference: 'QX4T8P', seat: '12A', passengerName: 'Moi' };

function user(id: ID): User {
  return { id, createdAt: 'x', updatedAt: 'x', name: id, color: '#000000', isSimulated: id !== 'me' };
}

async function expectError(promise: Promise<unknown>, code: string) {
  await expect(promise).rejects.toMatchObject({ name: 'ServiceError', code });
}

const shown = () => db.list('messages', (message) => !!journeyIn(message));
const only = () => {
  const messages = shown();
  expect(messages).toHaveLength(1);
  return { ...messages[0], attachment: journeyIn(messages[0])! };
};

beforeEach(() => {
  jest.useFakeTimers({ now: NOW });
  db.reset();
  session.reset();
  session.set({ deviceUserId: 'me', currentUserId: 'me', onboardingDone: true, simulateReplies: false });
  for (const id of ['me', 'lea', 'malik', 'intrus']) db.insert('users', user(id));
  db.insert('trips', makeTrip({ id: TRIP, memberIds: ['me', 'lea', 'malik'] }));
});
afterEach(() => jest.useRealTimers());

describe('montrer son trajet', () => {
  it('rien n’est montré tant qu’on ne l’a pas demandé', async () => {
    await tickets.createTicket(TRIP, { ...ticket, share: GROUP }, 'me', { addToPlanning: true });
    expect(shown()).toEqual([]);
  });

  it('un message du chat, sans rien du billet', async () => {
    const plan = await planning.createPlanEvent(TRIP, event, 'me');
    await journeys.shareJourney(TRIP, { eventId: plan.id, journey: { ...flight, seat: '12A', pnr: 'QX4T8P' } as Journey }, 'me');
    const message = only();
    expect(message).toMatchObject({ senderId: 'me', kind: 'attachment', status: 'sent', text: '✈️ Ajaccio → Luxembourg · sam. 26 déc. · 14:00' });
    expect(message.attachment).toEqual({ type: 'journey', refId: plan.id, journey: flight, source: { startsAt: event.startsAt, endsAt: event.endsAt } });
    expect(JSON.stringify(message)).not.toMatch(/12A|QX4T8P/);
    // Le billet, lui, reste privé.
    expect(db.get('planEvents', plan.id)).toMatchObject({ visibility: 'private' });
  });

  it('montré deux fois, il est corrigé, pas doublé (même par le billet au lieu de l’événement)', async () => {
    const made = await tickets.createTicket(TRIP, ticket, 'me', { addToPlanning: true });
    await journeys.shareJourney(TRIP, { ticketId: made.id, journey: flight }, 'me');
    await journeys.shareJourney(TRIP, { eventId: made.planEventId, journey: { ...flight, arrivesAt: iso(NOW + 4 * HOUR) } }, 'me');
    expect(only().attachment).toMatchObject({ refId: made.planEventId, journey: { arrivesAt: iso(NOW + 4 * HOUR) } });
  });

  it('en voiture, sans billet : deux trajets sont deux trajets', async () => {
    const car: Journey = { ...flight, vehicle: 'car', number: undefined };
    await journeys.shareJourney(TRIP, { journey: car }, 'me');
    await journeys.shareJourney(TRIP, { journey: { ...car, departsAt: iso(NOW + 5 * HOUR), arrivesAt: iso(NOW + 15 * HOUR) } }, 'me');
    expect(new Set(shown().map((message) => journeyIn(message)?.refId)).size).toBe(2);
    expect(shown().every((message) => journeyIn(message)?.source === undefined)).toBe(true);
  });

  it('refuse un intrus, un trajet fini ou qui ne tient pas debout', async () => {
    await expectError(journeys.shareJourney(TRIP, { journey: flight }, 'intrus'), 'forbidden');
    await expectError(journeys.shareJourney(TRIP, { journey: { ...flight, departsAt: iso(NOW - 9 * HOUR), arrivesAt: iso(NOW - 7 * HOUR) } }, 'me'), 'invalid');
    await expectError(journeys.shareJourney(TRIP, { journey: { ...flight, arrivesAt: flight.departsAt } }, 'me'), 'invalid');
    await expectError(journeys.shareJourney(TRIP, { eventId: 'absent', journey: flight }, 'me'), 'not-found');
  });

  it('le vol d’un autre : seulement s’il est à tout le groupe et que j’y suis', async () => {
    const secret = await planning.createPlanEvent(TRIP, event, 'lea');
    const some = await planning.createPlanEvent(TRIP, { ...event, share: { visibility: 'custom', sharedWith: ['me'] } }, 'lea');
    const without = await planning.createPlanEvent(TRIP, { ...event, share: GROUP, attendance: { mode: 'people', userIds: ['lea', 'malik'] } }, 'lea');
    const ours = await planning.createPlanEvent(TRIP, { ...event, share: GROUP }, 'lea');
    for (const plan of [secret, some, without]) await expectError(journeys.shareJourney(TRIP, { eventId: plan.id, journey: flight }, 'me'), 'forbidden');
    await journeys.shareJourney(TRIP, { eventId: ours.id, journey: flight }, 'me');
    // Léa montre le sien à part : chacun décide pour soi.
    await journeys.shareJourney(TRIP, { eventId: ours.id, journey: flight }, 'lea');
    expect(shown().map(({ senderId }) => senderId).sort()).toEqual(['lea', 'me']);
  });
});

describe('en route', () => {
  const start = async () => (await journeys.shareJourney(TRIP, { journey: flight }, 'me')).id;

  it('retard, puis à l’heure, puis arrivé : le message suit', async () => {
    const id = await start();
    await journeys.delayJourney(id, 30, 'me');
    expect(only()).toMatchObject({ text: '✈️ Ajaccio → Luxembourg · sam. 26 déc. · 14:30', attachment: { journey: { delay: { departure: 30, arrival: 30 } } } });
    await journeys.delayJourney(id, 0, 'me');
    expect(only().attachment.journey.delay?.departure ?? 0).toBe(0);
    await journeys.arriveJourney(id, 'me');
    expect(only().attachment.journey.arrivedAt).toBe(iso(NOW));
  });

  it('effacé de la carte, il n’y revient pas : « à bon port » arrive trop tard', async () => {
    const id = await start();
    jest.setSystemTime(Date.parse(flight.arrivesAt) + 3 * HOUR);
    await expectError(journeys.arriveJourney(id, 'me'), 'invalid');
    expect(only().attachment.journey.arrivedAt).toBeUndefined();
  });

  it('personne ne le fait à ma place, ni sur un autre message', async () => {
    const id = await start();
    for (const act of [journeys.delayJourney(id, 30, 'lea'), journeys.arriveJourney(id, 'lea'), journeys.stopJourney(id, 'lea'), journeys.editJourney(id, flight, 'lea')]) await expectError(act, 'forbidden');
    await expectError(journeys.delayJourney(id, -5, 'me'), 'invalid');
    await expectError(journeys.delayJourney(id, Number.NaN, 'me'), 'invalid');
    db.update('messages', id, { attachment: { type: 'album', refId: 'a' } });
    await expectError(journeys.stopJourney(id, 'me'), 'invalid');
  });

  it('se corrige et se retire', async () => {
    const id = await start();
    const refId = only().attachment.refId;
    await journeys.editJourney(id, { ...flight, number: undefined }, 'me');
    expect(only().attachment).toEqual({ type: 'journey', refId, journey: { ...flight, number: undefined } });
    await journeys.stopJourney(id, 'me');
    expect(shown()).toEqual([]);
  });
});

describe('le trajet suit son événement', () => {
  it('changé dans le programme ou sur le billet', async () => {
    const made = await tickets.createTicket(TRIP, ticket, 'me', { addToPlanning: true });
    await journeys.shareJourney(TRIP, { eventId: made.planEventId, journey: flight }, 'me');
    await planning.updatePlanEvent(made.planEventId!, { startsAt: iso(NOW + 2 * HOUR) }, 'me');
    expect(only().attachment.journey).toMatchObject({ departsAt: iso(NOW + 2 * HOUR), arrivesAt: iso(NOW + 4 * HOUR) });
    await tickets.updateTicket(made.id, { startsAt: iso(NOW + 5 * HOUR) }, 'me');
    expect(only()).toMatchObject({ text: '✈️ Ajaccio → Luxembourg · sam. 26 déc. · 18:00', attachment: { journey: { departsAt: iso(NOW + 5 * HOUR) } } });
  });

  it('changé par la personne qui l’a mis au programme, ou sur mon autre téléphone', async () => {
    const plan = await planning.createPlanEvent(TRIP, { ...event, share: GROUP }, 'lea');
    await journeys.shareJourney(TRIP, { eventId: plan.id, journey: flight }, 'me');
    const row = { ...plan, startsAt: iso(NOW + 90 * 60_000), endsAt: iso(NOW + 3.5 * HOUR) };
    db.applyRemote({ table: 'planEvents', op: 'upsert', id: plan.id, row, at: iso(NOW) }, { serverWins: true });
    journeys.syncJourneysForCurrentUser();
    expect(only().attachment).toMatchObject({ journey: { departsAt: row.startsAt, arrivesAt: row.endsAt }, source: { startsAt: row.startsAt } });
    // Rien de neuf : rien n'est réécrit (chaque écriture repartirait vers tous les téléphones).
    const before = only().updatedAt;
    jest.advanceTimersByTime(60_000);
    journeys.syncJourneysForCurrentUser();
    expect(only().updatedAt).toBe(before);
  });

  it('un événement pas encore arrivé sur ce téléphone n’efface rien', async () => {
    const plan = await planning.createPlanEvent(TRIP, { ...event, share: GROUP }, 'lea');
    await journeys.shareJourney(TRIP, { eventId: plan.id, journey: flight }, 'me');
    db.applyRemote({ table: 'planEvents', op: 'delete', id: plan.id, row: null, at: iso(NOW) });
    journeys.syncJourneysForCurrentUser();
    expect(shown()).toHaveLength(1);
  });

  it('ne touche jamais au trajet d’un autre', async () => {
    const plan = await planning.createPlanEvent(TRIP, { ...event, share: GROUP }, 'me');
    await journeys.shareJourney(TRIP, { eventId: plan.id, journey: flight }, 'lea');
    await planning.updatePlanEvent(plan.id, { startsAt: iso(NOW + 2 * HOUR) }, 'me');
    expect(only().attachment.journey.departsAt).toBe(flight.departsAt);
    await planning.deletePlanEvent(plan.id, 'me');
    expect(only().senderId).toBe('lea');
  });

  it('billet ou événement supprimé : plus de trajet, sauf si l’autre reste', async () => {
    const plan = await planning.createPlanEvent(TRIP, event, 'me');
    await journeys.shareJourney(TRIP, { eventId: plan.id, journey: flight }, 'me');
    await planning.deletePlanEvent(plan.id, 'me');
    expect(shown()).toEqual([]);

    const made = await tickets.createTicket(TRIP, ticket, 'me', { addToPlanning: true });
    await journeys.shareJourney(TRIP, { eventId: made.planEventId, journey: flight }, 'me');
    await planning.deletePlanEvent(made.planEventId!, 'me');
    expect(only().attachment.refId).toBe(made.id);
    await tickets.updateTicket(made.id, { startsAt: null }, 'me');
    expect(shown()).toEqual([]);

    const kept = await tickets.createTicket(TRIP, ticket, 'me', { addToPlanning: true });
    await journeys.shareJourney(TRIP, { ticketId: kept.id, journey: flight }, 'me');
    await tickets.deleteTicket(kept.id, 'me', { keepPlanEvent: true });
    expect(only().attachment.refId).toBe(kept.planEventId);
    await planning.deletePlanEvent(kept.planEventId!, 'me');
    expect(shown()).toEqual([]);
  });
});
