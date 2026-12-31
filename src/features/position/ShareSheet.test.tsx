/** Partager ma position : personne n'est choisi d'avance, rien ne part sans l'appui, et un refus du téléphone le dit. */
import { act, createElement, type ReactNode } from 'react';
import { createRoot, type Root } from 'test-renderer';

import { makeTrip } from '@/domain/testing';
import { reachableMembers, sharePosition, stopSharing } from '@/services/livePositions';
import { getCurrentPosition } from '@/services/places';

import { ShareSheet, type ShareSheetProps } from './ShareSheet';

const mockToast = jest.fn();
jest.mock('@react-native-async-storage/async-storage', () => jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/services/livePositions', () => ({
  reachableMembers: jest.fn(),
  sharePosition: jest.fn(async () => {}),
  stopSharing: jest.fn(async () => true),
  useMyPosition: () => null,
}));
jest.mock('@/services/places', () => ({ getCurrentPosition: jest.fn(), openAppSettings: jest.fn() }));
jest.mock('@/ui', () => {
  const { createElement: h } = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  const { lightTheme } = jest.requireActual('@/ui/theme');
  const Box = (props: { children?: ReactNode }) => h(View, props);
  return { Avatar: Box, Button: Box, Chip: Box, Icon: () => null, SegmentedControl: Box, Sheet: Box, Text: Box, useTheme: () => lightTheme, useToast: () => ({ show: mockToast }) };
});

const HOUR = 3_600_000;
const people = [['me', 'Alice'], ['lea', 'Léa'], ['tom', 'Tom']].map(([id, name]) => ({ id, name, color: '#F2603F' }));
const trip = makeTrip({ id: 't', memberIds: ['me', 'lea', 'tom'] });
const ctx = { tripId: 't', trip, me: people[0], members: people, usersById: Object.fromEntries(people.map((one) => [one.id, one])) } as unknown as ShareSheetProps['ctx'];
const positions = (over: Partial<ShareSheetProps['positions']> = {}): ShareSheetProps['positions'] => ({
  seen: [], mine: [], now: Date.now(), block: null, failing: false, known: true, stopping: false, offline: false, refresh: jest.fn(), ...over,
});

let root: Root;
beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(reachableMembers).mockResolvedValue(['lea', 'tom']);
  root = createRoot();
});
afterEach(async () => {
  await act(async () => root.unmount());
});

const find = (testID: string) => root.container.queryAll((node) => node.props.testID === testID)[0];
const press = (testID: string) => act(async () => find(testID).props.onPress());
const show = (over: Partial<ShareSheetProps['positions']> = {}) =>
  act(async () => root.render(createElement(ShareSheet, { ctx, positions: positions(over), visible: true, onClose: jest.fn() })));

it('personne n’est choisi d’avance ; seule la personne touchée est partagée, une heure', async () => {
  jest.mocked(getCurrentPosition).mockResolvedValue({ status: 'ok', point: { latitude: 45, longitude: 4 }, accuracyMeters: 9, at: 5 });
  await show();
  expect(find('position-submit').props.disabled).toBe(true);
  expect(getCurrentPosition).not.toHaveBeenCalled();
  await press('position-pick-lea');
  await press('position-submit');
  expect(sharePosition).toHaveBeenCalledTimes(1);
  const [, input, actor] = jest.mocked(sharePosition).mock.calls[0];
  expect(input).toMatchObject({ viewerIds: ['lea'], fix: { latitude: 45, longitude: 4, accuracy: 9, at: 5 } });
  expect(Math.abs(input.endsAt - Date.now() - HOUR)).toBeLessThan(5_000);
  expect(actor).toBe('me');
});

it('position refusée : rien ne part, et on le dit', async () => {
  jest.mocked(getCurrentPosition).mockResolvedValue({ status: 'denied', canAskAgain: false });
  await show();
  await press('position-pick-all');
  await press('position-submit');
  expect(sharePosition).not.toHaveBeenCalled();
  expect(find('position-refused')).toBeDefined();
});

it('quelqu’un sans adresse n’est pas proposé ; un partage en cours s’arrête d’un geste', async () => {
  jest.mocked(reachableMembers).mockResolvedValue([]);
  await show({ mine: [{ viewerId: 'lea', endsAt: Date.now() + HOUR, elsewhere: false }] });
  expect(find('position-pick-tom')).toBeUndefined();
  expect(find('position-waiting')).toBeDefined();
  await press('position-stop-lea');
  expect(stopSharing).toHaveBeenCalledWith('t', ['lea'], 'me');
});

it('clé changée : on ne peut plus partager, mais on peut toujours arrêter', async () => {
  await show({ block: 'locked', mine: [{ viewerId: 'lea', endsAt: Date.now() + HOUR, elsewhere: false }] });
  expect(find('position-blocked')).toBeDefined();
  expect(find('position-submit')).toBeUndefined();
  await press('position-stop-lea');
  expect(stopSharing).toHaveBeenCalledWith('t', ['lea'], 'me');
});

it('session perdue pendant un partage : on dit comment l’arrêter, sans bouton qui échouerait', async () => {
  const says = (text: string) => root.container.queryAll((node) => node.props.children === text).length > 0;
  await show({ block: 'account', mine: [{ viewerId: 'lea', endsAt: Date.now() + HOUR, elsewhere: false }] });
  expect(find('position-stop-lea')).toBeUndefined();
  expect(says('Connectez-vous pour arrêter ce partage.')).toBe(true);
  await show({ block: 'account' });
  expect(says('Connectez-vous d’abord pour partager votre position.')).toBe(true);
});

it('voyage pas en ligne : on explique, sans formulaire', async () => {
  await show({ block: 'offline-trip' });
  expect(find('position-blocked')).toBeDefined();
  expect(find('position-submit')).toBeUndefined();
});
