/** Bouton flottant d'une liste : il s'écarte sans jamais prendre les touchers de ce qu'il y a dessous. */
import { act, createElement, type ReactNode } from 'react';
import { StyleSheet, type ViewStyle } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import { createRoot, type Root } from 'test-renderer';

import { Fab } from './Fab';

// Reanimated ne se charge pas sous Jest : l'animation est remplacée par des valeurs fixes.
jest.mock('react-native-reanimated', () => {
  const { View } = jest.requireActual('react-native');
  return {
    __esModule: true,
    default: { View },
    useAnimatedStyle: () => ({}),
    useSharedValue: (value: number) => ({ get: () => value, set: () => undefined }),
    withTiming: (value: number) => value,
  };
});
jest.mock('./motion', () => ({ motion: {} }));
jest.mock('expo-linear-gradient', () => {
  const { createElement: h } = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  return { LinearGradient: (props: object) => h(View, { ...props, testID: 'fondu' }) };
});
jest.mock('./PressableScale', () => {
  const { createElement: h } = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  return { PressableScale: (props: { children?: ReactNode }) => h(View, props) };
});
jest.mock('./Icon', () => ({ Icon: () => null }));
jest.mock('./useSafeInsets', () => ({ useSafeInsets: () => ({ top: 0, right: 0, bottom: 34, left: 0 }) }));
jest.mock('./ThemeProvider', () => ({ useTheme: () => jest.requireActual('./theme').lightTheme }));

let root: Root;
beforeEach(() => {
  root = createRoot();
});
afterEach(async () => {
  await act(async () => root.unmount());
});

async function show(aside?: SharedValue<number>) {
  await act(async () => root.render(createElement(Fab, { icon: 'add', label: 'Dépense', accessibilityLabel: 'Ajouter', onPress: jest.fn(), aside, testID: 'plus' })));
  const nodes = root.container.queryAll(() => true);
  const styleOf = (props: Record<string, unknown>) => StyleSheet.flatten(props.style as ViewStyle) ?? {};
  return { nodes, styleOf, button: nodes.find((node) => node.props.testID === 'plus') };
}

/** Posé sur tout l'écran : attaché aux quatre bords. */
const covers = (style: ViewStyle) => style.position === 'absolute' && style.top === 0 && style.bottom === 0 && style.left === 0 && style.right === 0;

describe('Fab', () => {
  it('tout seul : posé en bas à droite, sans fondu', async () => {
    const { nodes, styleOf, button } = await show();
    expect(styleOf(button!.props)).toMatchObject({ position: 'absolute', right: 16, bottom: 50 });
    expect(nodes.some((node) => node.props.testID === 'fondu')).toBe(false);
  });

  it('dans une liste : le fondu laisse passer les touchers et rien d’autre ne couvre l’écran', async () => {
    const { nodes, styleOf } = await show({ get: () => 0, set: () => undefined } as unknown as SharedValue<number>);
    const veil = nodes.find((node) => node.props.pointerEvents === 'none');
    expect(styleOf(veil!.props)).toMatchObject({ position: 'absolute', left: 0, right: 0, bottom: 0, height: 142 });
    const covering = nodes.filter((node) => covers(styleOf(node.props)));
    expect(covering.map((node) => node.props.testID)).toEqual(['fondu']);
  });
});
