/** « Toutes les lignes » : la recherche mène à la ligne ou à l'arrêt, puis s'efface. */
import { readFileSync } from 'node:fs';

import { act, createElement } from 'react';
import { createRoot, type Root } from 'test-renderer';

import { readPlan, type LiveVehicle } from '@/domain/liveTransit';

import { LinesSheet } from './LinesSheet';

jest.mock('@/ui', () => {
  const { createElement: h } = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  const box = (props: object) => h(View, props);
  return {
    Icon: () => null,
    IconButton: box,
    PressableScale: box,
    Sheet: ({ top, children }: { top: unknown; children: unknown }) => h(View, null, top, children),
    Text: box,
    TextField: ({ right, ...props }: { right: unknown }) => h(View, null, h(View, props), right),
    useTheme: () => jest.requireActual('@/ui/theme').lightTheme,
  };
});

const plan = readPlan(JSON.parse(readFileSync('public/transit/bordeaux.json', 'utf8')));
const tram = plan.lines.find(({ kind, name }) => kind === 'tram' && name === 'B')!;

let root: Root;
beforeEach(() => {
  root = createRoot();
});
afterEach(async () => {
  await act(async () => root.unmount());
});

async function open(vehicles?: LiveVehicle[]) {
  const onPick = jest.fn();
  const onStop = jest.fn();
  await act(async () => root.render(createElement(LinesSheet, { visible: true, plan, vehicles, onPick, onStop, onClose: jest.fn() })));
  const find = (id: string) => root.container.queryAll((node) => node.props.testID === id)[0];
  const call = (id: string, event: string, ...args: unknown[]) => act(async () => (find(id).props[event] as (...all: unknown[]) => void)(...args));
  return { onPick, onStop, find, call };
}

describe('Toutes les lignes : la recherche', () => {
  it('trouve une ligne par son numéro, puis s’efface une fois servie', async () => {
    const { onPick, find, call } = await open([]);
    await call('live-search', 'onChangeText', 'tram b');
    expect(find(`live-line-${tram.id}`)).toBeUndefined();
    await call(`live-hit-line-${tram.id}`, 'onPress');
    expect(onPick).toHaveBeenCalledWith(tram);
    expect(find('live-search').props.value).toBe('');
    expect(find(`live-line-${tram.id}`)).toBeDefined();
  });

  it('« Rechercher » au clavier ouvre la première réponse, ici un arrêt', async () => {
    const { onPick, onStop, call } = await open();
    await call('live-search', 'onChangeText', 'quinconces');
    await call('live-search', 'onSubmitEditing');
    expect(onPick).not.toHaveBeenCalled();
    expect(plan.stops[onStop.mock.calls[0][0]].name).toMatch(/^Quinconces/);
  });

  it('dit quand il n’y a rien, et la croix ramène toutes les lignes', async () => {
    const { find, call } = await open([]);
    await call('live-search', 'onChangeText', 'zzzz');
    expect(find('live-search-none')).toBeDefined();
    await call('live-search-clear', 'onPress');
    expect(find('live-search-none')).toBeUndefined();
    expect(find(`live-line-${tram.id}`)).toBeDefined();
  });
});
