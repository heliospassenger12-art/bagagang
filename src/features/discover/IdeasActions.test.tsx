/** Rangée d'actions d'« Idées » : ce qui s'affiche, l'ordre, et ce que VoiceOver lit. */
import { act, createElement, type ReactNode } from 'react';
import { createRoot, type Root } from 'test-renderer';

import { IdeasActions, type IdeasActionsProps } from './IdeasActions';

jest.mock('@/ui', () => {
  const { createElement: h } = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  const { lightTheme } = jest.requireActual('@/ui/theme');
  const Box = (props: { children?: ReactNode }) => h(View, props);
  return { Badge: Box, Icon: () => null, PressableScale: Box, Text: Box, tonePalette: jest.requireActual('@/ui/tones').tonePalette, useTheme: () => lightTheme };
});

let root: Root;
beforeEach(() => {
  root = createRoot();
});
afterEach(async () => {
  await act(async () => root.unmount());
});

async function show(props: Partial<IdeasActionsProps>) {
  const all = { onFilters: jest.fn(), activeFilters: 0, summary: 'Centre de Lyon · 3 km', ...props };
  await act(async () => root.render(createElement(IdeasActions, all)));
  return root.container.queryAll((node) => node.props.accessibilityRole === 'button');
}

describe('IdeasActions', () => {
  it('range les trois pastilles dans l’ordre', async () => {
    const onFarParks = jest.fn();
    const pills = await show({ onSwipe: jest.fn(), onFarParks });
    expect(pills.map((pill) => pill.props.testID)).toEqual(['discover-swipe', 'discover-filters', 'far-parks-toggle']);
    await act(async () => pills[2].props.onPress());
    expect(onFarParks).toHaveBeenCalledTimes(1);
  });

  it('garde toujours les filtres, et dit combien sont actifs', async () => {
    expect((await show({})).map((pill) => pill.props.accessibilityLabel)).toEqual(['Filtres. Centre de Lyon · 3 km']);
    expect((await show({ activeFilters: 2 })).map((pill) => pill.props.accessibilityLabel)).toEqual(['Filtres, 2 actifs. Centre de Lyon · 3 km']);
  });
});
