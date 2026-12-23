/** Envies d'événements : chacun les siennes, pour un voyage dont il fait partie, sur le téléphone seulement. */
import { db } from '@/data/db';
import { session } from '@/data/session';
import { makeTrip } from '@/domain/testing';

import { eventTastesOf, toggleEventTaste } from './eventTastes';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const TRIP = 'essai-voyage';

beforeEach(() => {
  db.reset();
  session.set({ eventTastesByKey: {} });
  db.insert('trips', makeTrip({ id: TRIP, memberIds: ['essai-lea', 'essai-malik'] }));
});

it('cocher, décocher, sans rien écrire dans la base', async () => {
  expect(await toggleEventTaste(TRIP, 'concerts', 'essai-lea')).toEqual(['concerts']);
  expect(await toggleEventTaste(TRIP, 'matches', 'essai-lea')).toEqual(['matches', 'concerts']);
  expect(eventTastesOf(TRIP, 'essai-malik')).toEqual([]);
  expect(db.list('tripInterests')).toEqual([]);
  await toggleEventTaste(TRIP, 'concerts', 'essai-lea');
  await toggleEventTaste(TRIP, 'matches', 'essai-lea');
  expect(session.get().eventTastesByKey).toEqual({});
});

it('refuse un non-participant et une valeur inconnue', async () => {
  await expect(toggleEventTaste(TRIP, 'concerts', 'essai-inconnu')).rejects.toMatchObject({ code: 'forbidden' });
  await expect(toggleEventTaste(TRIP, 'premiere' as never, 'essai-lea')).rejects.toMatchObject({ code: 'invalid' });
});
