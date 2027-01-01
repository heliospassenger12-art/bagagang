/**
 * La carte d'Explorer ne bouge que pour la personne : les mêmes lieux relus par la synchro ne la recadrent pas et ne font pas
 * sauter la bande ; une autre famille, si.
 */
import { act, createElement, type ReactNode } from 'react';
import { createRoot, type Root, type TestInstance } from 'test-renderer';

import type { TripContext } from '@/data/hooks';
import type { Place, RankedPlace } from '@/domain/places';

import { ExplorerMap } from './ExplorerMap';
import type { Explorer } from './useExplorer';

const mockFit = jest.fn();
const mockFly = jest.fn();
const mockScroll = jest.fn();
interface MockMap {
  onCamera: (camera: unknown, news: { byUser: boolean }) => void;
}
const mockMap: { props?: MockMap } = {};
jest.mock('@/features/earth/EarthMap', () => {
  const { forwardRef, useImperativeHandle } = jest.requireActual('react');
  return {
    EarthMap: forwardRef((props: MockMap, ref: unknown) => {
      useImperativeHandle(ref, () => ({ fit: mockFit, fly: mockFly, camera: () => ({ lon: 0, lat: 0, zoom: 13 }) }));
      mockMap.props = props;
      return null;
    }),
  };
});
jest.mock('@/features/earth/MapBoundary', () => ({ MapBoundary: ({ children }: { children: ReactNode }) => children }));
type MockProps = { children?: ReactNode; testID?: string; onPress?: () => void; onChange?: (key: string) => void; families?: string[]; value?: string; buttons?: { onPress: () => void; testID: string }[] };
jest.mock('@/features/earth/MapButtons', () => {
  const { createElement: h } = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  return { MapButtons: ({ buttons = [] }: MockProps) => buttons.map((button) => h(View, { key: button.testID, onPress: button.onPress, testID: button.testID })) };
});
jest.mock('./FamilyPills', () => {
  const { createElement: h } = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  return { FamilyPills: ({ onChange, families, value, testID }: MockProps) => h(View, { onChange, families, value, testID }) };
});
jest.mock('./explore', () => ({ FAMILY_LOOKS: { see: { icon: 'eye' }, eat: { icon: 'restaurant' }, events: { icon: 'musical-notes' } } }));
jest.mock('./usePlaceSearch', () => ({ searchLine: () => null }));
jest.mock('./discoverDisplay', () => ({ placePath: () => '', placeIcon: () => 'musical-notes' }));
jest.mock('./DiscoverSchema', () => ({ DiscoverSchema: () => null }));
jest.mock('./MapSearchButton', () => ({ MapSearchButton: () => null }));
jest.mock('./PlacePoster', () => ({ PlacePoster: () => null }));
jest.mock('./PlaceSearchField', () => ({ PlaceSearchField: () => null }));
jest.mock('./RoundIcon', () => ({ RoundIcon: () => null, WishesHeart: () => null }));
jest.mock('@/services/haptics', () => ({ haptics: { selection: jest.fn() } }));
jest.mock('@/ui', () => {
  const { createElement: h } = jest.requireActual('react');
  const { Text: RNText } = jest.requireActual('react-native');
  return {
    useTheme: () => ({ spacing: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 }, radius: { md: 10, lg: 14, xl: 20 }, colors: { accent: 'corail', primary: 'lagon' } }),
    useSafeInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
    elevation: () => ({}),
    globeColors: { pins: { step: 'step' } },
    Text: ({ children, testID }: MockProps) => h(RNText, { testID }, children),
  };
});
jest.mock('react-native', () => {
  const native = jest.requireActual('react-native');
  const { forwardRef, useImperativeHandle, createElement: h } = jest.requireActual('react');
  const FlatList = forwardRef(({ data, testID, onScroll }: { data: unknown[]; testID: string; onScroll: () => void }, ref: unknown) => {
    useImperativeHandle(ref, () => ({ scrollToOffset: mockScroll }));
    return h(native.View, { data, testID, onScroll });
  });
  return new Proxy(native, { get: (all, key) => (key === 'FlatList' ? FlatList : all[key]) });
});

const entry = (name: string, step: number): RankedPlace =>
  ({ place: { id: name, name, kind: 'museum', latitude: 45.76 + step / 1000, longitude: 4.83 } as unknown as Place, distanceMeters: step * 100, score: 10 - step, likedBy: [], matchedThemes: [], wishedBy: [], mustBy: [], maybeBy: [] }) as RankedPlace;
const SEE = ['Louvre', 'Orsay', 'Rodin'].map((name, index) => entry(name, index + 1));
const EAT = ['Bouchon', 'Brasserie'].map((name, index) => entry(name, index + 5));

/** Explorer refait par la synchro : tout est neuf, rien n'a changé. */
const explorer = (see = SEE, eat = EAT) => {
  const lists: Record<string, RankedPlace[]> = structuredClone({ see, eat });
  return {
    anchor: { key: 'city', label: 'Lyon', latitude: 45.76, longitude: 4.83 }, data: { placeName: 'Lyon' }, families: ['see', 'eat'], from: 'center', noDog: false,
    ranked: [...lists.see, ...lists.eat], placesOf: (key: string) => lists[key] ?? [], reachKm: 10, wishCount: 0,
  } as unknown as Explorer;
};

let root: Root;
const find = (id: string): TestInstance => root.container.queryAll((node) => node.props.testID === id)[0];
const show = (value: Explorer) =>
  act(async () => root.render(createElement(ExplorerMap, { ctx: { tripId: 't1' } as TripContext, explorer: value, query: '', answer: null, onQuery: jest.fn(), onTiles: jest.fn() })));
const moveByHand = () => act(async () => mockMap.props?.onCamera({}, { byUser: true }));

beforeEach(async () => {
  root = createRoot();
  await show(explorer());
  [mockFit, mockFly, mockScroll].forEach((one) => one.mockClear());
});
afterEach(async () => act(async () => root.unmount()));

it('les mêmes lieux relus par la synchro : ni la carte ni la bande ne bougent', async () => {
  await show(explorer());
  await show(explorer());
  expect(mockFit).not.toHaveBeenCalled();
  expect(mockScroll).not.toHaveBeenCalled();
});

it('une autre famille recadre la carte et ramène la bande au début', async () => {
  await act(async () => find('map-family').props.onChange('eat'));
  expect(mockFit).toHaveBeenCalledTimes(1);
  expect(mockScroll).toHaveBeenCalled();
});

it('un lieu plus proche : la carte suit, sauf si la personne l’a déjà menée ailleurs', async () => {
  const more = [...SEE, entry('Confluences', -4)];
  await show(explorer(more));
  expect(mockFit).toHaveBeenCalledTimes(1);

  await moveByHand();
  await show(explorer([...more, entry('Tissus', -6)]));
  expect(mockFit).toHaveBeenCalledTimes(1);
  // « Recentrer » montre toute la liste du moment, et la carte la suit de nouveau.
  await act(async () => find('explore-map-recenter').props.onPress());
  expect(mockFit).toHaveBeenCalledTimes(2);
  // Une autre famille : la carte y va, même bougée.
  await moveByHand();
  await act(async () => find('map-family').props.onChange('eat'));
  expect(mockFit).toHaveBeenCalledTimes(3);
});

it('ouverte depuis une liste : ses lieux à elle, dans son ordre, et sa pastille même si Explorer ne la montre pas', async () => {
  const places = [entry('Olympia', 9), entry('Gaumont', 8)];
  const props = { ctx: { tripId: 't1' } as TripContext, explorer: explorer(), query: '', answer: null, onQuery: jest.fn(), onTiles: jest.fn(), listed: { key: 'events' as const, places } };
  await act(async () => root.unmount());
  root = createRoot();
  await act(async () => root.render(createElement(ExplorerMap, props)));
  expect(find('map-family').props).toMatchObject({ value: 'events', families: ['events', 'see', 'eat'] });
  const shown = () => (find('explore-map-strip').props.data as RankedPlace[]).map(({ place }) => place.name).sort();
  expect(shown()).toEqual(['Gaumont', 'Olympia']);
  await act(async () => find('map-family').props.onChange('eat'));
  expect(shown()).toEqual(['Bouchon', 'Brasserie']);
});
