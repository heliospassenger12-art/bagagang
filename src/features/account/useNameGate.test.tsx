/** Prénom passé à la première ouverture : demandé avant d'inviter, une seule fois, et la suite se fait après. */
import { act, createElement, useEffect } from 'react';
import { createRoot, type Root } from 'test-renderer';

import type { User } from '@/domain/types';
import { UNNAMED } from '@/domain/users';

import { useNameGate } from './useNameGate';

const mockRename = jest.fn(async (..._args: unknown[]) => undefined);
jest.mock('@/services/users', () => ({ renameUser: (...args: unknown[]) => mockRename(...args) }));
jest.mock('@/features/common/errorMessage', () => ({ errorMessage: () => 'erreur' }));
jest.mock('@/ui', () => {
  const { createElement: h } = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  const plain = (props: object) => h(View, props);
  return { Button: plain, Text: plain, TextField: plain, Sheet: ({ footer, children, ...rest }: { footer?: unknown; children?: unknown }) => h(View, rest, children, footer), useTheme: () => ({ spacing: {} }), useToast: () => ({ show: jest.fn() }) };
});

const user = (name: string) => ({ id: 'essai', name, color: '#0A7E8C', isSimulated: false }) as User;
const gate: { withName: ReturnType<typeof useNameGate>['withName'] } = { withName: () => undefined };
function Probe({ me }: { me: User }) {
  const { withName, sheet } = useNameGate(me);
  useEffect(() => {
    gate.withName = withName;
  });
  return sheet;
}

let root: Root;
const props = (testID: string) => root.container.queryAll((node) => node.props.testID === testID)[0]!.props as Record<string, (...args: unknown[]) => unknown> & { visible?: boolean };
beforeEach(() => {
  mockRename.mockClear();
  root = createRoot();
});
afterEach(async () => {
  await act(async () => root.unmount());
});

it('prénom connu : l’action se fait tout de suite', async () => {
  const action = jest.fn();
  await act(async () => root.render(createElement(Probe, { me: user('Camille') })));
  await act(async () => gate.withName(action));
  expect(action).toHaveBeenCalledTimes(1);
  expect(props('ask-name').visible).toBe(false);
});

it('prénom passé : on le demande, on l’enregistre, puis l’action se fait à la fermeture', async () => {
  const action = jest.fn();
  await act(async () => root.render(createElement(Probe, { me: user(UNNAMED) })));
  await act(async () => gate.withName(action));
  expect(props('ask-name').visible).toBe(true);
  expect(action).not.toHaveBeenCalled();
  await act(async () => props('ask-name-input').onChangeText!('Camille'));
  await act(async () => props('ask-name-save').onPress!());
  expect(mockRename).toHaveBeenCalledWith('essai', 'Camille', 'essai');
  await act(async () => props('ask-name').onClosed!());
  expect(action).toHaveBeenCalledTimes(1);
});

it('fenêtre fermée sans prénom : rien ne part', async () => {
  const action = jest.fn();
  await act(async () => root.render(createElement(Probe, { me: user(UNNAMED) })));
  await act(async () => gate.withName(action));
  await act(async () => props('ask-name').onClose!());
  await act(async () => props('ask-name').onClosed!());
  expect(action).not.toHaveBeenCalled();
});
