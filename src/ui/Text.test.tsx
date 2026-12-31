/** Une adresse écrite en arabe reste rangée à gauche, comme le reste de la fiche. */
import { act, createElement } from 'react';
import { StyleSheet } from 'react-native';
import { createRoot } from 'test-renderer';

import { Text } from './Text';

jest.mock('@react-native-async-storage/async-storage', () => jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));

const styleOf = (props: Parameters<typeof Text>[0]) => {
  const root = createRoot();
  act(() => root.render(createElement(Text, props)));
  const style = StyleSheet.flatten((root.container.children[0] as unknown as { props: { style: object } }).props.style) as { textAlign?: string };
  act(() => root.unmount());
  return style.textAlign;
};

it('à gauche, sauf si on demande autre chose', () => {
  expect(styleOf({ children: 'شارع ١٢, جيبوتي' })).toBe('left');
  expect(styleOf({ children: 'Titre', align: 'center' })).toBe('center');
  expect(styleOf({ children: 'Titre', style: { textAlign: 'right' } })).toBe('right');
});
