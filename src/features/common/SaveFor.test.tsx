/** « Juste moi » ou « Tout le gang » : la question ne se pose qu'à plusieurs, et chaque réponse porte son partage. */
import { act, createElement, type ReactNode } from 'react';
import { createRoot, type Root } from 'test-renderer';

import { SaveFor, type SaveForProps } from './SaveFor';

jest.mock('@/services/companions', () => ({ useParty: () => ({ adults: 1 }) }));
jest.mock('@/ui', () => {
  const { createElement: h } = jest.requireActual('react');
  const { Text, View } = jest.requireActual('react-native');
  return {
    Button: (props: object) => h(View, props),
    Text: ({ children }: { children?: ReactNode }) => h(Text, null, children),
    useTheme: () => ({ spacing: { sm: 8 } }),
  };
});

let root: Root;
beforeEach(() => {
  root = createRoot();
});
afterEach(async () => {
  await act(async () => root.unmount());
});

const onSave = jest.fn();
const show = (props: Partial<SaveForProps>) => act(async () => root.render(createElement(SaveFor, { title: 'Créer la liste', ask: true, onSave, testID: 'liste', ...props })));
const button = (id: string) => root.container.queryAll((node) => node.props.testID === id && typeof node.props.onPress === 'function')[0]?.props;

beforeEach(() => onSave.mockClear());

it('seul, ou partage déjà réglé : un seul bouton, aucun partage dans la réponse', async () => {
  await show({ ask: false });
  expect(button('liste-me')).toBeUndefined();
  button('liste').onPress();
  expect(onSave).toHaveBeenCalledWith();
});

it('à plusieurs : « Juste moi » reste privé, « Tout le gang » partage ; VoiceOver dit l’action entière', async () => {
  await show({});
  expect(button('liste')).toBeUndefined();
  await act(async () => button('liste-me').onPress());
  await act(async () => button('liste-gang').onPress());
  expect(onSave.mock.calls).toEqual([[{ visibility: 'private', sharedWith: [] }], [{ visibility: 'group', sharedWith: [] }]]);
  expect(button('liste-gang').accessibilityLabel).toBe('Créer la liste : Tout le gang');
});

it('pendant l’enregistrement, seul le bouton touché attend et l’autre ne répond plus', async () => {
  await show({});
  await act(async () => button('liste-gang').onPress());
  await show({ loading: true });
  expect(button('liste-gang')).toMatchObject({ loading: true, disabled: false });
  expect(button('liste-me')).toMatchObject({ loading: false, disabled: true });
});
