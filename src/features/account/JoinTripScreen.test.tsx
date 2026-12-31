/** « Rejoindre un voyage » dans l'ordre où l'on se pose les questions : qui m'invite, mon e-mail, qui je suis, et c'est fait. */
import { act, createElement } from 'react';
import { createRoot, type Root } from 'test-renderer';

import { db } from '@/data/db';
import { session } from '@/data/session';
import { syncState } from '@/data/syncState';
import { writeInviteCard } from '@/domain/inviteCard';
import { makeTrip } from '@/domain/testing';
import type { User } from '@/domain/types';
import { ServiceError } from '@/services/errors';

import { JoinTripScreen } from './JoinTripScreen';

const mockParams = jest.fn((): { code?: string; broken?: string } => ({}));
const mockReplace = jest.fn();
const mockSetParams = jest.fn();
const mockPreview = jest.fn();
const mockJoin = jest.fn();
const mockShow = jest.fn();
jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('expo-notifications', () => ({}));
jest.mock('expo-router', () => ({
  router: { replace: (...args: unknown[]) => mockReplace(...args), setParams: (...args: unknown[]) => mockSetParams(...args) },
  useLocalSearchParams: () => mockParams(),
}));
jest.mock('@/services/onlineTrips', () => ({
  previewInvite: (...args: unknown[]) => mockPreview(...args),
  joinTripWithCode: (...args: unknown[]) => mockJoin(...args),
}));
jest.mock('@/services/account', () => ({ isAccountAvailable: () => true }));
jest.mock('./SignIn', () => {
  const { createElement: h } = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  return { SignIn: (props: object) => h(View, { ...props, testID: 'sign-in' }) };
});
jest.mock('./InvitedCard', () => {
  const { createElement: h } = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  return { InvitedCard: (props: object) => h(View, { ...props, testID: 'join-invited' }) };
});
jest.mock('@/ui', () => {
  const { createElement: h } = jest.requireActual('react');
  const { Text, View } = jest.requireActual('react-native');
  const plain = (props: object) => h(View, props);
  return {
    ...jest.requireActual('@/ui/keyboard'),
    Button: plain,
    Chip: plain,
    EmptyState: plain,
    Screen: plain,
    ScreenHeader: plain,
    Sheet: () => null,
    Text,
    TextField: plain,
    useTheme: () => ({ spacing: {} }),
    useToast: () => ({ show: mockShow }),
  };
});

const KEY = `${'A'.repeat(42)}Q`;
const CODE = 'ABCD2345';
const LYON = { name: 'Lyon', destination: 'Lyon, France', startDate: '2027-01-15', endDate: '2027-01-17' };
const LINK = `https://exemple.fr/rejoindre/${CODE}#i=${writeInviteCard('Camille', LYON)}&k=${KEY}`;
const PREVIEW = {
  trip_id: 'lyon',
  name: 'Lyon',
  destination: 'Lyon, France',
  start_date: '2027-01-15',
  end_date: '2027-01-17',
  member_count: 2,
  planned_guests: [
    { id: 'g1', name: 'Inès' },
    { id: 'g2', name: 'Karim' },
  ],
};

let root: Root;
const byId = (id: string) => root.container.queryAll((node) => node.props.testID === id);
const prop = <T,>(id: string, name: string) => byId(id)[0]!.props[name] as T;
const press = (id: string) => act(async () => prop<() => void>(id, 'onPress')());
const show = () => act(async () => root.render(createElement(JoinTripScreen)));
const signIn = (name: string) => {
  db.insert('users', { id: 'moi', name, color: '#0A7E8C', isSimulated: false, createdAt: '', updatedAt: '' } as User);
  session.set({ currentUserId: 'moi', deviceUserId: 'moi' });
  syncState.set({ accountUserId: 'moi' });
};
/** Arrivé par le lien : l'adresse n'a plus que le code, l'annonce et la clé ont été gardées. */
const openLink = () => {
  mockParams.mockReturnValue({ code: CODE });
  syncState.set({ pendingInviteCode: CODE, pendingInviteKey: KEY, pendingInviteCard: { from: 'Camille', trip: 'Lyon', place: 'Lyon, France', start: '2027-01-15', end: '2027-01-17' } });
};

beforeEach(async () => {
  jest.clearAllMocks();
  mockParams.mockReturnValue({});
  mockPreview.mockResolvedValue(PREVIEW);
  mockJoin.mockResolvedValue('lyon');
  await db.reset();
  syncState.reset();
  root = createRoot();
});
afterEach(async () => act(async () => root.unmount()));

it('pas connecté : l’invitation d’abord, l’e-mail juste dessous, rien n’est demandé au serveur', async () => {
  openLink();
  await show();
  expect(prop('join-invited', 'card')).toMatchObject({ from: 'Camille', trip: 'Lyon' });
  expect(byId('sign-in')).toHaveLength(1);
  expect(byId('join-code')).toHaveLength(0);
  expect(mockPreview).not.toHaveBeenCalled();
});

it('connecté par le lien : mon prénom est déjà choisi, un seul geste pour rejoindre', async () => {
  signIn('ines');
  openLink();
  await show();
  expect(mockPreview).toHaveBeenCalledTimes(1);
  expect(prop('join-guest-Inès', 'selected')).toBe(true);
  expect(prop('join-guest-none', 'selected')).toBe(false);
  expect(prop('join-invited', 'people')).toBe(2);
  await press('join-confirm');
  expect(mockJoin).toHaveBeenCalledWith(CODE, 'moi', 'g1');
  expect(mockReplace).toHaveBeenCalledWith('/trip/lyon');
  expect(syncState.get()).toMatchObject({ pendingInviteCode: null, pendingInviteKey: null, pendingInviteCard: null });
});

it('prénom inconnu : rien n’est coché d’avance, et « Rejoindre » dit quoi toucher', async () => {
  signIn('Thomas');
  openLink();
  await show();
  for (const id of ['join-guest-Inès', 'join-guest-Karim', 'join-guest-none']) expect(prop(id, 'selected')).toBe(false);
  await press('join-confirm');
  expect(mockJoin).not.toHaveBeenCalled();
  expect(byId('join-who-missing')).toHaveLength(1);
  await press('join-guest-none');
  expect(byId('join-who-missing')).toHaveLength(0);
  await press('join-confirm');
  expect(mockJoin).toHaveBeenCalledWith(CODE, 'moi', null);
});

it('un code tapé : on dit ce qui ne va pas, puis on le regarde', async () => {
  signIn('Thomas');
  await show();
  await act(async () => prop<(text: string) => void>('join-code', 'onChangeText')('ABC'));
  await press('join-check');
  expect(prop('join-code', 'error')).toEqual(expect.stringContaining('8'));
  expect(mockPreview).not.toHaveBeenCalled();
  await act(async () => prop<(text: string) => void>('join-code', 'onChangeText')(LINK));
  expect(prop('join-code', 'error')).toBeUndefined();
  await press('join-check');
  expect(mockPreview).toHaveBeenCalledWith(LINK, 'moi');
  expect(prop('join-invited', 'card')).toMatchObject({ from: 'Camille' });
});

it('lien annulé : l’annonce s’en va, on peut en coller un autre', async () => {
  mockPreview.mockRejectedValue(new ServiceError('not-found', 'invite'));
  signIn('Thomas');
  openLink();
  await show();
  expect(byId('join-invited')).toHaveLength(0);
  expect(prop('join-code', 'error')).toBeTruthy();
  mockPreview.mockResolvedValue(PREVIEW);
  await press('join-check');
  expect(byId('join-who')).toHaveLength(1);
});

it('lien coupé en route : c’est dit avant de demander un e-mail, et un lien entier fait repartir', async () => {
  mockParams.mockReturnValue({ broken: '1' });
  await show();
  expect(byId('sign-in')).toHaveLength(0);
  expect(prop('join-code', 'value')).toBe('');
  expect(prop('join-code', 'error')).toEqual(expect.stringContaining('incomplet'));
  const type = (text: string) => act(async () => prop<(text: string) => void>('join-code', 'onChangeText')(text));
  // Le même lien, collé : toujours coupé dans sa clé.
  await type(LINK.slice(0, -4));
  expect(prop('join-code', 'error')).toBeUndefined();
  await press('join-check');
  expect(prop('join-code', 'error')).toEqual(expect.stringContaining('incomplet'));
  expect(byId('sign-in')).toHaveLength(0);
  expect(mockSetParams).not.toHaveBeenCalled();
  await type(LINK);
  await press('join-check');
  expect(prop('join-invited', 'card')).toMatchObject({ from: 'Camille' });
  expect(byId('sign-in')).toHaveLength(1);
  // Page rechargée pendant la lecture de l'e-mail : l'adresse ne dit plus « lien abîmé », l'invitation gardée s'ouvre.
  expect(mockSetParams).toHaveBeenCalledWith({ broken: undefined, code: undefined });
});

it('déjà dans le voyage : on l’ouvre', async () => {
  signIn('Thomas');
  db.insert('trips', makeTrip({ id: 'lyon', memberIds: ['camille', 'moi'] }));
  openLink();
  await show();
  expect(byId('join-who')).toHaveLength(0);
  await press('join-confirm');
  expect(mockJoin).not.toHaveBeenCalled();
  expect(mockReplace).toHaveBeenCalledWith('/trip/lyon');
});
