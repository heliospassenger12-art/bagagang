/** Connexion : le bouton ne reste jamais gris sans explication, et le compte ouvert mène où il faut. */
import { act, createElement } from 'react';
import { createRoot, type Root } from 'test-renderer';

import { session } from '@/data/session';
import { syncState } from '@/data/syncState';

import { SignIn } from './SignIn';

const mockSend = jest.fn();
const mockVerify = jest.fn();
jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('expo-router', () => ({ useLocalSearchParams: () => ({}) }));
jest.mock('@/services/account', () => ({
  hideAccountData: jest.fn(),
  sendLoginCode: (...args: unknown[]) => mockSend(...args),
  verifyLoginCode: (...args: unknown[]) => mockVerify(...args),
}));
jest.mock('@/ui', () => {
  const { createElement: h } = jest.requireActual('react');
  const { Text, View } = jest.requireActual('react-native');
  const plain = (props: object) => h(View, props);
  return { a11yState: () => ({}), Button: plain, CheckCircle: plain, confirm: jest.fn(), Text, TextField: plain, useTheme: () => ({ spacing: {} }), useToast: () => ({ show: jest.fn() }) };
});

let root: Root;
const byId = (id: string) => root.container.queryAll((node) => node.props.testID === id);
const call = (id: string, name: string, ...args: unknown[]) => act(async () => (byId(id)[0]!.props[name] as (...all: unknown[]) => void)(...args));

beforeEach(() => {
  jest.clearAllMocks();
  mockSend.mockResolvedValue(undefined);
  mockVerify.mockResolvedValue(undefined);
  syncState.reset();
  session.set({ currentUserId: 'ines', deviceUserId: 'ines' });
  root = createRoot();
});
afterEach(async () => act(async () => root.unmount()));

it('dit ce qui manque, puis envoie le code et prévient une fois connecté', async () => {
  const done = jest.fn();
  await act(async () => root.render(createElement(SignIn, { hint: 'Votre e-mail suffit.', onSignedIn: done })));
  expect(byId('account-send-code')[0]!.props.disabled).toBeFalsy();
  await call('account-send-code', 'onPress');
  expect(byId('account-email')[0]!.props.error).toBe('Écrivez votre e-mail.');
  expect(byId('account-age-missing')).toHaveLength(1);

  await call('account-email', 'onChangeText', 'ines@exemple.fr');
  await call('account-send-code', 'onPress');
  expect(mockSend).not.toHaveBeenCalled();
  expect(byId('account-email')[0]!.props.error).toBeUndefined();

  await call('account-age-check', 'onClick');
  expect(byId('account-age-missing')).toHaveLength(0);
  await call('account-send-code', 'onPress');
  expect(mockSend).toHaveBeenCalledWith('ines@exemple.fr');

  await call('account-verify', 'onPress');
  expect(mockVerify).not.toHaveBeenCalled();
  expect(byId('account-code')[0]!.props.error).toBe('Tapez tout le code reçu par e-mail.');
  await call('account-code', 'onChangeText', '123456');
  expect(byId('account-code')[0]!.props.error).toBeUndefined();
  await call('account-verify', 'onPress');
  expect(mockVerify).toHaveBeenCalledWith('ines@exemple.fr', '123456');
  expect(done).toHaveBeenCalledTimes(1);
});
