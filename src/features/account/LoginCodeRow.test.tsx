/** « Votre code est arrivé ? » : là tant que le code marche, plus jamais après. */
import { act, createElement } from 'react';
import { createRoot, type Root } from 'test-renderer';

import { syncState } from '@/data/syncState';

import { LoginCodeRow } from './LoginCodeRow';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
const mockPush = jest.fn();
jest.mock('expo-router', () => ({ router: { push: (...args: unknown[]) => mockPush(...args) } }));
jest.mock('@/ui', () => {
  const { createElement: h } = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  const plain = (props: object) => h(View, props);
  return { Card: plain, Icon: plain, ListRow: plain };
});

let root: Root;
const rows = () => root.container.queryAll((node) => node.props.testID === 'open-login-code');
const show = () => act(async () => root.render(createElement(LoginCodeRow)));
const askedMinutesAgo = (minutes: number) =>
  syncState.set({ pendingLogin: { email: 'camille@exemple.fr', at: new Date(Date.now() - minutes * 60_000).toISOString() } });

beforeEach(() => {
  jest.useFakeTimers();
  syncState.reset();
  root = createRoot();
});
afterEach(async () => {
  await act(async () => root.unmount());
  jest.useRealTimers();
});

it('rien demandé : rien ne s’affiche', async () => {
  await show();
  expect(rows()).toHaveLength(0);
});

it('code demandé : la ligne ramène au code, puis disparaît quand il ne marche plus', async () => {
  askedMinutesAgo(2);
  await show();
  (rows()[0]!.props as { onPress: () => void }).onPress();
  expect(mockPush).toHaveBeenCalledWith('/account');
  await act(async () => jest.advanceTimersByTime(8 * 60_000 + 1));
  expect(rows()).toHaveLength(0);
});

it('invité par un ami : la ligne ramène à son invitation', async () => {
  askedMinutesAgo(2);
  syncState.set({ pendingInviteCode: 'ABCD2345' });
  await show();
  (rows()[0]!.props as { onPress: () => void }).onPress();
  expect(mockPush).toHaveBeenLastCalledWith({ pathname: '/join', params: { code: 'ABCD2345' } });
});

it('code trop vieux, ou déjà connecté : rien', async () => {
  askedMinutesAgo(11);
  await show();
  expect(rows()).toHaveLength(0);
  askedMinutesAgo(1);
  await act(async () => syncState.set({ accountUserId: 'camille' }));
  expect(rows()).toHaveLength(0);
});
