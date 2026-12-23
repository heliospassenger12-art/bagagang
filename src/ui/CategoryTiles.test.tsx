/** Tuiles de catégories : rôles et états lus par VoiceOver, testID, icône pleine de la tuile choisie, changement. */
import { act, createElement, type ReactNode } from 'react';
import { createRoot, type Root } from 'test-renderer';

import { CategoryTile, CategoryTiles, type CategoryTileOption } from './CategoryTiles';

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

type Theme = 'all' | 'museums' | 'nature';
const OPTIONS: CategoryTileOption<Theme>[] = [
  { value: 'all', label: 'Tous', icon: 'apps-outline', testID: 'theme-all' },
  { value: 'museums', label: 'Musées', icon: 'library-outline', tone: 'accent', testID: 'theme-museums' },
  { value: 'nature', label: 'Nature & parcs', icon: 'leaf-outline', tone: 'success', testID: 'theme-nature' },
];

let root: Root;
beforeEach(() => {
  root = createRoot();
});
afterEach(async () => {
  await act(async () => root.unmount());
});

async function show(value: Theme, onChange = jest.fn()) {
  await act(async () =>
    root.render(createElement(CategoryTiles<Theme>, { options: OPTIONS, value, onChange, accessibilityLabel: 'Thèmes', testID: 'essai' })),
  );
  const all = (test: (props: Record<string, unknown>) => boolean) => root.container.queryAll((node) => test(node.props));
  return { onChange, all, tiles: all((props) => String(props.testID).startsWith('theme-')) };
}

describe('CategoryTiles', () => {
  it('montre toutes les catégories, dans l’ordre, et annonce celle qui est choisie', async () => {
    const { tiles } = await show('museums');
    expect(
      tiles.map((tile) => [tile.props.testID, tile.props.accessibilityLabel, tile.props['aria-selected'] ?? tile.props.accessibilityState?.selected]),
    ).toEqual([
      ['theme-all', 'Tous', false],
      ['theme-museums', 'Musées', true],
      ['theme-nature', 'Nature & parcs', false],
    ]);
  });

  it('remplit l’icône de la seule catégorie choisie', async () => {
    const { all } = await show('nature');
    expect(all((props) => props.testID === 'icon-leaf')).toHaveLength(1);
    expect(all((props) => props.testID === 'icon-library-outline')).toHaveLength(1);
  });

  it('ne prévient que pour une autre catégorie', async () => {
    const { onChange, tiles } = await show('all');
    await act(async () => tiles[0].props.onPress());
    expect(onChange).not.toHaveBeenCalled();
    await act(async () => tiles[2].props.onPress());
    expect(onChange).toHaveBeenCalledWith('nature');
  });
});

describe('CategoryTiles : options', () => {
  it('écrit le nombre, l’annonce, et se passe d’icône', async () => {
    const options: CategoryTileOption<'pt' | 'en'>[] = [
      { value: 'pt', label: 'Essai A', count: 3, testID: 'theme-pt' },
      { value: 'en', label: 'Essai B', count: 0, testID: 'theme-en' },
    ];
    const more = jest.fn();
    await act(async () =>
      root.render(
        createElement(CategoryTiles<'pt' | 'en'>, {
          options,
          value: 'pt',
          onChange: jest.fn(),
          accessibilityLabel: 'Essai',
          trailing: createElement(CategoryTile, { label: 'Autres', onPress: more, testID: 'theme-more' }),
        }),
      ),
    );
    const tiles = root.container.queryAll((node) => String(node.props.testID).startsWith('theme-'));
    expect(tiles.map((tile) => tile.props.accessibilityLabel)).toEqual(['Essai A, 3', 'Essai B', 'Autres']);
    expect(root.container.queryAll((node) => String(node.props.testID).startsWith('icon-'))).toHaveLength(0);
    // L'action en bout de rangée n'est pas annoncée comme un choix.
    expect(tiles[2].props['aria-selected']).toBeUndefined();
    await act(async () => tiles[2].props.onPress());
    expect(more).toHaveBeenCalledTimes(1);
  });
});
