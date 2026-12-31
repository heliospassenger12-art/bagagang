/** « Je cherche des idées » : ce qu'on voit, où l'on va, et ce qui se passe sans réseau. */
import { act, createElement, type ReactElement, type ReactNode } from 'react';
import { createRoot, type Root } from 'test-renderer';

import type { CountryIdeas, CountryTile, Idea, IdeaLists } from '@/domain/ideas';
import type { Place } from '@/domain/places';
import { readSight } from '@/domain/sights';
import type { IdeaPage } from '@/services/ideas';

import { CityIdeasScreen } from './CityIdeasScreen';
import { CountryScreen } from './CountryScreen';
import { IdeasScreen } from './IdeasScreen';
import { ZoneListScreen } from './ZoneListScreen';

jest.mock('@react-native-async-storage/async-storage', () => jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));
const mockPush = jest.fn();
let mockParams: Record<string, string> = {};
jest.mock('expo-router', () => ({ router: { push: (path: string) => mockPush(path) }, useLocalSearchParams: () => mockParams }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: 'View' }));
jest.mock('@/features/discover/PlaceShelf', () => ({ PlaceShelf: 'PlaceShelf' }));
jest.mock('@/features/discover/usePlacePhoto', () => ({ usePlacePhoto: () => null }));
jest.mock('@/features/discover/useShelves', () => ({ withStayPlaces: (own: unknown[], more: unknown[]) => [...own, ...more] }));
jest.mock('@/features/inspiration/envieLook', () => ({ lookOf: () => ({ poster: 1 }) }));
jest.mock('@/services/places', () => ({ openMapLink: jest.fn() }));
const mockOpen = jest.fn(async (_url: string) => true);
jest.mock('@/services/officialLinks', () => ({ openOfficialLink: (url: string) => mockOpen(url) }));
jest.mock('@/services/towns', () => ({ useTownSearch: () => ({ exact: null, suggestions: [{ key: 'town-japy', name: 'Japy', country: 'FR', region: 'Doubs', point: { latitude: 47.5, longitude: 7 }, population: 400 }] }) }));
jest.mock('@/services/townArt', () => ({ townArt: () => ({ uri: 'dessin' }) }));
let mockZone: Partial<IdeaPage<IdeaLists>> = {};
let mockCountry: Partial<IdeaPage<CountryIdeas>> = {};
let mockTiles: CountryTile[] | null = null;
jest.mock('@/services/ideas', () => ({ useZoneIdeas: () => mockZone, useCountryIdeas: () => mockCountry, useCountries: () => ({ data: mockTiles, failed: false }) }));
const mockSights = jest.fn();
jest.mock('@/services/sights', () => ({ loadSights: async () => undefined, useSightStore: (pick: (state: unknown) => unknown) => pick({ byTile: mockSights() }) }));
const mockFrance = jest.fn(async (): Promise<unknown[]> => []);
jest.mock('@/services/siteCatalog', () => ({ siteAround: () => mockFrance() }));
jest.mock('@/ui', () => {
  const { createElement: h, Fragment } = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  const { lightTheme } = jest.requireActual('@/ui/theme');
  const Box = (props: { children?: ReactNode }) => h(View, props);
  const None = () => null;
  return {
    ...Object.fromEntries(['Button', 'Card', 'Chip', 'EmptyState', 'PressableScale', 'Text', 'TextField', 'ListRow', 'IconButton', 'FramedTile'].map((name) => [name, Box])),
    Icon: None,
    InfoButton: None,
    RemoteImage: None,
    roundColor: () => ({ fill: 'teal', ink: 'white' }),
    solid: (icon: string) => icon,
    iconColors: () => ({ fill: 'teal', ink: 'white' }),
    ScreenHeader: Box,
    Screen: ({ header, children, testID }: { header?: ReactNode; children?: ReactNode; testID?: string }) => h(Fragment, null, h(View, { testID }), header, children),
    Sheet: ({ visible, children, ...props }: { visible: boolean; children?: ReactNode }) => h(View, { ...props, visible }, visible ? children : null),
    useTheme: () => lightTheme,
    useToast: () => ({ show: jest.fn() }),
  };
});

const photo = ['Lac.jpg', '5a', 'Quelqu’un', 'CC BY-SA 4.0', 960, 640];
const idea = (id: number, name: string, extra: readonly unknown[] = []): Idea => ({ ...readSight(['castle', `Q${id}`, name, 27.1, 78, 90, photo, ...extra])!, country: 'IN', town: 'Agra' });
const sights = [1, 2, 3, 4].map((id) => idea(id, `Lieu ${id}`));
const odd = [idea(9, 'Drôle de tour', ['tour penchée'])];

let root: Root;
beforeEach(() => {
  root = createRoot();
  mockPush.mockClear();
  mockOpen.mockClear();
  mockParams = {};
  mockZone = { data: { sights, odd }, failed: false };
  mockTiles = [{ code: 'IN', continent: 'AS', fame: 9, photo: null }, { code: 'JP', continent: 'AS', fame: 8, photo: null }];
  mockCountry = { data: { sights, odd, cities: [{ name: 'Agra', country: 'IN', region: 'Uttar Pradesh', point: { latitude: 27.2, longitude: 78 }, population: 9 }], tops: ['castle'] }, failed: false };
  mockSights.mockReturnValue({});
});
afterEach(async () => {
  await act(async () => root.unmount());
});

const show = (screen: ReactElement) => act(async () => root.render(screen));
const find = (testID: string) => root.container.queryAll((node) => node.props.testID === testID)[0];
const press = (testID: string) => act(async () => find(testID).props.onPress());

describe('« Je cherche des idées »', () => {
  it('montre le monde : lieux, insolites, tops, pays et envies, chacun mène plus loin', async () => {
    await show(createElement(IdeasScreen));
    for (const rail of ['ideas-sights', 'ideas-odd', 'ideas-tops', 'ideas-countries', 'ideas-themes']) expect(find(rail)).toBeTruthy();
    await press('ideas-sights-all');
    await press('ideas-tops-all');
    await press('ideas-land-IN');
    await press('ideas-themes-all');
    expect(mockPush.mock.calls.flat()).toEqual(['/ideas/list?what=sights', '/tops', '/ideas/IN', '/inspiration']);
  });

  it('ouvre un lieu, son article, puis un voyage dans la ville la plus proche', async () => {
    await show(createElement(IdeasScreen));
    await press('ideas-odd-0');
    expect(find('idea-place').props.visible).toBe(true);
    await press('idea-article');
    expect(mockOpen).toHaveBeenCalledWith('https://www.wikidata.org/wiki/Special:GoToLinkedPage?site=frwiki,enwiki&itemid=Q9');
    await press('idea-create-trip');
    // Rien ne s'ouvre avant que la feuille soit vraiment fermée.
    expect(mockPush).not.toHaveBeenCalled();
    await act(async () => find('idea-place').props.onClosed());
    expect(mockPush).toHaveBeenCalledWith(`/trip/new?destination=${encodeURIComponent('Agra, Inde')}`);
  });

  it('cherche un pays ou une ville', async () => {
    await show(createElement(IdeasScreen));
    await act(async () => find('ideas-search').props.onChangeText('jap'));
    expect(find('ideas-sights')).toBeUndefined();
    await press('ideas-country-JP');
    await press('ideas-town-0');
    expect(mockPush.mock.calls.flat()).toEqual(['/ideas/JP', '/ideas/city?name=Japy&country=FR&region=Doubs&lat=47.5&lon=7']);
  });

  it('sans réseau : le dit et propose de réessayer, mais garde les tops et les envies', async () => {
    const retry = jest.fn();
    mockZone = { data: null, failed: true, retry };
    await show(createElement(IdeasScreen));
    await act(async () => find('ideas-offline').props.onAction());
    expect(retry).toHaveBeenCalledTimes(1);
    expect(find('ideas-tops')).toBeTruthy();
    expect(find('ideas-themes')).toBeTruthy();
  });

  it('un pays : ses villes, ses lieux, ses tops et les conseils officiels', async () => {
    mockParams = { country: 'IN' };
    await show(createElement(CountryScreen));
    await press('ideas-city-0');
    await press('ideas-sights-all');
    await press('ideas-country-trip');
    await press('top-kind-castle');
    expect(mockPush.mock.calls.flat()).toEqual([
      '/ideas/city?name=Agra&country=IN&region=Uttar%20Pradesh&lat=27.2&lon=78',
      '/ideas/IN?all=sights',
      '/trip/new?destination=Inde',
      '/tops/castle?country=IN',
    ]);
    await press('ideas-advice');
    expect(mockOpen.mock.calls[0][0]).toContain('diplomatie.gouv.fr');
  });

  it('une ville : ses rayons ; rien autour, elle renvoie vers son pays', async () => {
    mockParams = { name: 'Agra', country: 'IN', region: 'Uttar Pradesh', lat: '27.1', lon: '78' };
    await show(createElement(CityIdeasScreen));
    await press('ideas-city-trip');
    await act(async () => find('ideas-city-empty').props.onAction());
    expect(mockPush.mock.calls.flat()).toEqual([`/trip/new?destination=${encodeURIComponent('Agra, Inde')}`, '/ideas/IN']);
    mockSights.mockReturnValue({ '27_78': sights });
    await show(createElement(CityIdeasScreen, { key: 'encore' }));
    expect(root.container.queryAll((node) => String(node.props.testID).startsWith('ideas-shelf-')).length).toBeGreaterThan(0);
  });

  it('un village français : les restos et les loisirs du coin, même sans photo ; la fiche dit d’où ça vient', async () => {
    mockParams = { name: 'Rety', country: 'FR', region: 'Pas-de-Calais', lat: '50.79', lon: '1.77' };
    const pool: Place = { ...sights[0].place, id: 'osm:way/1', name: 'Piscine du coin', kind: 'pool', topKind: undefined, fame: undefined, escaleStars: null, source: 'osm', wikidata: null, latitude: 50.8, longitude: 1.78, hours: 'Mo-Fr 10:00-18:00', address: '1 rue de l’Essai' };
    mockFrance.mockResolvedValueOnce([pool, { ...pool, id: 'osm:way/2', name: 'Autre piscine' }, { ...pool, id: 'osm:way/3', name: 'Poneys', kind: 'horseRiding' }]);
    await show(createElement(CityIdeasScreen));
    const shelf = find('ideas-shelf-family');
    expect(shelf.props.places).toHaveLength(3);
    await act(async () => shelf.props.onOpen('osm:way/1'));
    expect(find('place-drawing')).toBeTruthy();
    const words = root.container.queryAll((node) => typeof node.props.children === 'string').map((node) => node.props.children as string);
    expect(words).toEqual(expect.arrayContaining(['1 rue de l’Essai', 'Données © les contributeurs d’OpenStreetMap']));
  });

  it('liste entière : numérotée par renommée, jamais pour l’insolite', async () => {
    mockParams = { what: 'sights', zone: 'AS' };
    await show(createElement(ZoneListScreen));
    expect(find('idea-1').props.accessibilityLabel).toMatch(/^Numéro 2, Lieu 2/);
    mockParams = { what: 'odd' };
    await show(createElement(ZoneListScreen, { key: 'insolite' }));
    expect(find('idea-0').props.accessibilityLabel).not.toMatch(/Numéro/);
  });
});
