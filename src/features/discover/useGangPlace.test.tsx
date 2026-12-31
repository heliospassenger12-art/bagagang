/** Un lieu que ce téléphone n'a jamais chargé s'ouvre quand le gang me l'a montré ; jamais d'après une envie privée d'un autre. */
import { act, createElement } from 'react';
import { createRoot } from 'test-renderer';

import { db } from '@/data/db';
import type { TripContext } from '@/data/hooks';
import type { Place } from '@/domain/places';
import { readPlace } from '@/domain/sharedPlace';
import { makeMessage, makeTrip } from '@/domain/testing';
import type { TripInterests } from '@/domain/types';

import { useGangPlace } from './useGangPlace';

jest.mock('@react-native-async-storage/async-storage', () => jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));

const LAC = 'osm:node/42';
const place = readPlace({ id: LAC, name: 'Lac caché', kind: 'park', latitude: 45, longitude: 6, description: 'Un lac.' })!;
const ctx = { tripId: 'trip-1', trip: makeTrip(), me: { id: 'me' } } as unknown as TripContext;

function interests(ownerId: string, visibility: TripInterests['visibility']): TripInterests {
  return {
    id: `i-${ownerId}`, createdAt: 'x', updatedAt: 'x', tripId: 'trip-1', ownerId, visibility, sharedWith: [], themes: [],
    wishes: [{ placeId: LAC, name: 'Lac caché', latitude: 45, longitude: 6, kind: 'park', addedAt: '2026-12-16T10:00:00.000Z' }],
  };
}

function found(placeId = LAC): Place | undefined {
  const seen: { value?: Place } = {};
  const Probe = () => {
    seen.value = useGangPlace(ctx, placeId);
    return null;
  };
  const root = createRoot();
  act(() => root.render(createElement(Probe)));
  act(() => root.unmount());
  return seen.value;
}

beforeEach(() => db.reset());

it('d’abord sa fiche entière, envoyée dans la discussion de CE voyage', () => {
  expect(found()).toBeUndefined();
  db.insert('messages', makeMessage({ id: 'm1', tripId: 'trip-2', kind: 'attachment', attachment: { type: 'place', refId: LAC, place } }));
  expect(found()).toBeUndefined();
  db.insert('tripInterests', interests('lea', 'group'));
  db.insert('messages', makeMessage({ id: 'm2', tripId: 'trip-1', kind: 'attachment', attachment: { type: 'place', refId: LAC, place } }));
  expect(found()).toEqual(place);
  expect(found('osm:node/7')).toBeUndefined();
});

it('sinon d’après une envie que je vois ; une envie gardée pour soi ne dit rien', () => {
  db.insert('tripInterests', interests('malik', 'private'));
  expect(found()).toBeUndefined();
  db.insert('tripInterests', interests('lea', 'group'));
  expect(found()).toMatchObject({ id: LAC, name: 'Lac caché', kind: 'park', description: '' });
});
