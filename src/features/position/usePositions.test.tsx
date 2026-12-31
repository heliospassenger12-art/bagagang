/** « Où est le gang ? » ne rassure jamais à tort : qui me voit, un arrêt en attente, et l'arrêt envoyé au retour du réseau. */
import { act, createElement, useEffect } from 'react';
import { createRoot, type Root } from 'test-renderer';

import type { TripContext } from '@/data/hooks';
import { syncState } from '@/data/syncState';
import { flushPositionStops, readPositions, type TripPositions } from '@/services/livePositions';

import { PositionSender, usePositions, type Positions } from './usePositions';

jest.mock('@react-native-async-storage/async-storage', () => jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));
const mockWorld = { offline: false };
jest.mock('@/services/network', () => ({ useIsOffline: () => mockWorld.offline }));
jest.mock('@/services/places', () => ({ followPosition: () => () => undefined, getCurrentPosition: async () => ({ status: 'unavailable' }) }));
jest.mock('@/data/hydration', () => ({ useStoresHydrated: () => true }));
jest.mock('expo-router', () => ({ useIsFocused: () => true }));
jest.mock('@/services/livePositions', () => ({
  flushPositionStops: jest.fn(async () => true),
  forgetEndedShares: jest.fn(),
  myShares: () => ({}),
  readPositions: jest.fn(),
  sendPosition: jest.fn(),
  shareBlock: () => null,
  useMyPosition: { setState: jest.fn() },
}));

const TRIP = 'voyage';
const ctx = { tripId: TRIP, me: { id: 'moi' } } as Pick<TripContext, 'tripId' | 'me'>;
const later = Date.now() + 3_600_000;
const thomas = { viewerId: 'tom', endsAt: later, elsewhere: true };
let last: Positions | null = null;
let root: Root;

function Probe({ offline }: { offline: boolean }) {
  const positions = usePositions(ctx, 60_000);
  useEffect(() => void (last = positions));
  return createElement(PositionSender, { key: 'envoi', ...{ offline } });
}
const show = (offline = false) =>
  act(async () => {
    mockWorld.offline = offline;
    root.render(createElement(Probe, { offline }));
  });
const server = (mine: TripPositions['mine']) => jest.mocked(readPositions).mockResolvedValue({ seen: [], mine });

beforeEach(() => {
  jest.clearAllMocks();
  root = createRoot();
  last = null;
  syncState.set({ accountUserId: 'moi', onlineTripIds: [TRIP], positionShares: {}, positionStops: [] });
});
afterEach(async () => {
  await act(async () => root.unmount());
});

it('avant la réponse du serveur, ou s’il ne répond pas, on ne dit pas « personne »', async () => {
  jest.mocked(readPositions).mockRejectedValue(new Error('réseau'));
  await show();
  expect(last).toMatchObject({ known: false, stopping: false, mine: [], failing: true });
});

it('dit « personne » quand le serveur l’a dit, et montre un partage de mon autre appareil', async () => {
  server([]);
  await show();
  expect(last).toMatchObject({ known: true, mine: [] });
  server([thomas]);
  await act(async () => last?.refresh());
  expect(last).toMatchObject({ known: true, mine: [thomas] });
});

it('arrêté sans réseau : la position reste visible, on le dit ; au retour du réseau, l’arrêt part tout de suite', async () => {
  server([thomas]);
  syncState.set({ positionStops: [{ tripId: TRIP, viewerId: 'tom' }] });
  await show(true);
  expect(last).toMatchObject({ known: false, stopping: true, mine: [] });
  jest.mocked(flushPositionStops).mockClear();
  await show(false);
  expect(flushPositionStops).toHaveBeenCalled();
  // Le serveur montrait encore Thomas : ce n'est pas un autre appareil, c'est l'arrêt qui n'est pas arrivé.
  expect(last).toMatchObject({ known: false, mine: [] });
  await act(async () => syncState.set({ positionStops: [] }));
  expect(last).toMatchObject({ known: true, stopping: false, mine: [] });
});
