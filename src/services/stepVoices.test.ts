/** « J'y vais » et l'heure changée par le gang : droits, rappels, billet relié, et ce que l'auteur reprend. */
import { db } from '@/data/db';
import { session } from '@/data/session';
import { syncState } from '@/data/syncState';
import { authoredTimes, lastMove } from '@/domain/stepVoices';
import { attendeesOf } from '@/domain/subgroups';
import { makeEvent, makeTrip } from '@/domain/testing';
import type { ID } from '@/domain/types';

import { setPlanEventAttendance } from './planningGroups';
import { setPlanEventShare, updatePlanEvent } from './planning';
import { collectRemindersFor } from './reminderSync';
import { adoptMoves, answerPlanEvent, carriesVoices, movePlanEvent } from './stepVoices';
import { createTicket } from './tickets';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('./files', () => ({ deleteFile: jest.fn(async () => undefined) }));
jest.mock('./notifications', () => ({ syncScheduledReminders: jest.fn(async () => undefined), cancelAllReminders: jest.fn(async () => undefined) }));

const YEAR = new Date().getUTCFullYear() + 1;
const at = (hour: number, day = 12) => new Date(Date.UTC(YEAR, 5, day, hour)).toISOString();
const WRITTEN = '2026-12-16T10:00:00.000Z';
const refused = (promise: Promise<unknown>, code: string) => expect(promise).rejects.toMatchObject({ name: 'ServiceError', code });
const dinner = () => db.get('planEvents', 'dinner')!;
const goers = () => attendeesOf(dinner(), db.get('trips', 'trip-1')!, []);

beforeEach(() => {
  db.reset();
  session.reset();
  syncState.reset();
  session.set({ deviceUserId: 'me', currentUserId: 'me', onboardingDone: true, simulateReplies: false });
  for (const id of ['me', 'lea', 'malik', 'chloe'] as ID[]) db.insert('users', { id, createdAt: 'x', updatedAt: 'x', name: id, color: '#000000', isSimulated: id !== 'me' });
  db.insert('trips', makeTrip({ memberIds: ['me', 'lea', 'malik', 'chloe'] }));
  db.insert('planEvents', makeEvent({
    id: 'dinner', createdAt: WRITTEN, updatedAt: WRITTEN, type: 'activity', title: 'Dîner', ownerId: 'lea', visibility: 'group', startTimezone: 'UTC',
    startsAt: at(20), endsAt: at(22), endTimezone: 'UTC', reminders: [{ id: 'r1', offsetMinutes: 60, label: 'Départ' }],
  }));
});

it('« Je n’y vais pas » : plus de rappel sur mon téléphone, et l’étape reste chez les autres', async () => {
  expect(collectRemindersFor('me')).toHaveLength(1);
  await answerPlanEvent('dinner', false, 'me');
  expect(collectRemindersFor('me')).toEqual([]);
  expect(collectRemindersFor('malik')).toHaveLength(1);
  expect(dinner().updatedAt).toBe(WRITTEN);
  await answerPlanEvent('dinner', true, 'me');
  expect(collectRemindersFor('me')).toHaveLength(1);
});

it('l’heure changée par quelqu’un d’autre : la fin et les rappels suivent, la ligne de l’auteur n’est pas touchée', async () => {
  await movePlanEvent('dinner', at(21), 'me');
  expect(dinner()).toMatchObject({ startsAt: at(21), endsAt: at(23), updatedAt: WRITTEN });
  expect(authoredTimes(dinner()).startsAt).toBe(at(20));
  expect(collectRemindersFor('malik')[0].fireAt).toEqual(new Date(at(20)));
  // Même heure : rien à dire.
  const before = dinner();
  await movePlanEvent('dinner', at(21), 'chloe');
  expect(dinner()).toEqual(before);
});

it('l’auteur la reprend : dans son étape, et dans le billet de son hôtel', async () => {
  const ticket = await createTicket('trip-1', { type: 'hotel', title: 'Hôtel', startsAt: at(15), timezone: 'UTC' }, 'lea');
  const night = makeEvent({ id: 'night', createdAt: WRITTEN, updatedAt: WRITTEN, type: 'lodging', title: 'Hôtel', ticketId: ticket.id, ownerId: 'lea', visibility: 'group', startTimezone: 'UTC', startsAt: at(15), endsAt: at(10, 14), endTimezone: 'UTC' });
  db.insert('planEvents', night);
  db.update('tickets', ticket.id, { planEventId: 'night' });
  await movePlanEvent('night', at(17), 'me');
  expect(db.get('tickets', ticket.id)?.startsAt).toBe(at(15));
  await adoptMoves('malik');
  expect(db.get('planEvents', 'night')?.authored).toBeDefined();
  await adoptMoves('lea');
  expect(db.get('planEvents', 'night')).toMatchObject({ startsAt: at(17), movedBy: 'me', movedFrom: at(15) });
  expect(db.get('planEvents', 'night')?.authored).toBeUndefined();
  expect(db.get('tickets', ticket.id)?.startsAt).toBe(at(17));
});

it('l’auteur change l’heure : on sait que c’est lui ; la fin seule ne s’annonce pas', async () => {
  await updatePlanEvent('dinner', { startsAt: at(20), endsAt: at(23) }, 'lea');
  expect(lastMove(dinner(), 'me')).toBeNull();
  await movePlanEvent('dinner', at(19), 'lea');
  expect(dinner()).toMatchObject({ startsAt: at(19), endsAt: at(22) });
  expect(lastMove(dinner(), 'me')).toMatchObject({ by: 'lea', from: at(20) });
  await updatePlanEvent('dinner', { title: 'Dîner au port' }, 'lea');
  expect(lastMove(dinner(), 'me')).toMatchObject({ by: 'lea', from: at(20) });
});

it('préparée en privé puis montrée : ses anciennes heures ne s’annoncent pas', async () => {
  await setPlanEventShare('dinner', { visibility: 'private', sharedWith: [] }, 'lea');
  await updatePlanEvent('dinner', { startsAt: at(18) }, 'lea');
  await setPlanEventShare('dinner', { visibility: 'group', sharedWith: [] }, 'lea');
  expect(lastMove(dinner(), 'me')).toBeNull();
  // Une étape déjà partagée, elle, garde sa trace.
  await updatePlanEvent('dinner', { startsAt: at(19) }, 'lea');
  await setPlanEventShare('dinner', { visibility: 'custom', sharedWith: ['me'] }, 'lea');
  expect(lastMove(dinner(), 'me')).toMatchObject({ from: at(18) });
});

it('l’auteur qui avait dit « Je n’y vais pas » se remet dans la liste : il y va ; la réponse des autres reste', async () => {
  await answerPlanEvent('dinner', false, 'lea');
  await answerPlanEvent('dinner', false, 'malik');
  expect(goers()).toEqual(['me', 'chloe']);
  await setPlanEventAttendance('dinner', { mode: 'people', userIds: ['lea', 'me', 'malik'] }, 'lea');
  expect(goers()).toEqual(['lea', 'me']);
  await setPlanEventAttendance('dinner', { mode: 'people', userIds: ['me'] }, 'lea');
  expect(goers()).toEqual(['me']);
});

it('voyage en ligne d’avant le chiffrement : rien ne porterait la réponse, on la refuse au lieu de la perdre', async () => {
  syncState.addOnlineTrip('trip-1');
  expect(carriesVoices('trip-1')).toBe(false);
  await refused(answerPlanEvent('dinner', false, 'me'), 'invalid');
  await refused(movePlanEvent('dinner', at(21), 'me'), 'invalid');
  // L'auteur, lui, écrit dans sa propre étape.
  await movePlanEvent('dinner', at(21), 'lea');
  expect(dinner().startsAt).toBe(at(21));
  syncState.set({ tripKeys: { 'trip-1': 'une clé' } });
  await answerPlanEvent('dinner', false, 'me');
  expect(goers()).toEqual(['lea', 'malik', 'chloe']);
});
