/** Sous-onglets : rôles et états lus par VoiceOver, icône pleine de l'onglet choisi, nombre, changement d'onglet. */
import { act, createElement, type ReactNode } from 'react';
import { createRoot, type Root } from 'test-renderer';

import { SubTabs, type SubTabOption } from './SubTabs';

// Reanimated ne se charge pas sous Jest : l'animation est remplacée par des valeurs fixes.
jest.mock('react-native-reanimated', () => {
  const { View } = jest.requireActual('react-native');
  return {
    __esModule: true,
    default: { View },
    useAnimatedStyle: () => ({}),
    useReducedMotion: () => true,
    useSharedValue: (value: number) => ({ get: () => value, set: () => undefined }),
    withSpring: (value: number) => value,
  };
});
jest.mock('./PressableScale', () => {
  const { createElement: h } = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  return { PressableScale: (props: { children?: ReactNode }) => h(View, props) };
});
jest.mock('./Icon', () => {
  const { createElement: h } = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  return { Icon: ({ name }: { name: string }) => h(View, { testID: `icon-${name}` }) };
});
jest.mock('./ThemeProvider', () => ({ useTheme: () => jest.requireActual('./theme').lightTheme }));

type Tab = 'days' | 'map';
const OPTIONS: SubTabOption<Tab>[] = [
  { value: 'days', label: 'Jours', icon: 'calendar-outline' },
  { value: 'map', label: 'Carte', icon: 'map-outline', tone: 'success', badge: 3 },
];

let root: Root;
beforeEach(() => {
  root = createRoot();
});
afterEach(async () => {
  await act(async () => root.unmount());
});

async function show(value: Tab, onChange = jest.fn()) {
  await act(async () => root.render(createElement(SubTabs<Tab>, { options: OPTIONS, value, onChange, testID: 'essai' })));
  const all = (test: (props: Record<string, unknown>) => boolean) => root.container.queryAll((node) => test(node.props));
  return { onChange, all, tabs: all((props) => props.accessibilityRole === 'tab' || props.role === 'tab') };
}

describe('SubTabs', () => {
  it('annonce une barre d’onglets et l’onglet choisi', async () => {
    const { all, tabs } = await show('days');
    expect(all((props) => props.testID === 'essai')).toHaveLength(1);
    expect(tabs.map((tab) => [tab.props.accessibilityLabel, tab.props['aria-selected'] ?? tab.props.accessibilityState?.selected])).toEqual([
      ['Jours', true],
      ['Carte, 3', false],
    ]);
  });

  it('remplit l’icône du seul onglet choisi', async () => {
    const { all } = await show('map');
    expect(all((props) => props.testID === 'icon-map')).toHaveLength(1);
    expect(all((props) => props.testID === 'icon-calendar-outline')).toHaveLength(1);
  });

  it('ne prévient que pour un autre onglet', async () => {
    const { onChange, tabs } = await show('days');
    await act(async () => tabs[0].props.onPress());
    expect(onChange).not.toHaveBeenCalled();
    await act(async () => tabs[1].props.onPress());
    expect(onChange).toHaveBeenCalledWith('map');
  });
});
