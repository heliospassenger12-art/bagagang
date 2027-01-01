/** Le brouillon d'un formulaire : gardé quand l'app passe derrière, effacé quand on le quitte, oublié après un jour. */
import { act, createElement } from 'react';
import { AppState } from 'react-native';
import { createRoot } from 'test-renderer';

import { session } from '@/data/session';

import { savedDraft, useDraft } from './useDraft';

// eslint-disable-next-line @typescript-eslint/no-require-imports
jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));

let change: (state: string) => void = () => undefined;
beforeEach(() => {
  jest.spyOn(AppState, 'addEventListener').mockImplementation(((_: string, listener: (state: string) => void) => {
    change = listener;
    return { remove: () => undefined };
  }) as never);
});

const Form = ({ value }: { value: object | null }) => {
  useDraft('essai', value);
  return null;
};

it('garde la saisie au passage derrière, la rend, puis l’efface en quittant', () => {
  const root = createRoot();
  act(() => root.render(createElement(Form, { value: { title: 'Dîner' } })));
  expect(savedDraft('essai')).toBeNull();
  act(() => change('background'));
  expect(savedDraft('essai')).toEqual({ title: 'Dîner' });
  expect(savedDraft('autre')).toBeNull();
  const now = jest.spyOn(Date, 'now').mockReturnValue(Date.now() + 25 * 3_600_000);
  expect(savedDraft('essai')).toBeNull();
  now.mockRestore();
  act(() => root.render(createElement(Form, { value: null })));
  act(() => change('background'));
  expect(savedDraft('essai')).toBeNull();
  act(() => root.unmount());
  expect(session.get().draft ?? null).toBeNull();
});
