/** « Je cherche des idées » : ce qu'on voit, où l'on va, et ce qui se passe sans réseau. */
import { act, createElement, type ReactElement, type ReactNode } from 'react';
import { createRoot, type Root } from 'test-renderer';

import type { CountryIdeas, CountryTile, Idea, IdeaLists } from '@/domain/ideas';
import type { Place } from '@/domain/places';
import type { CommonsPhoto } from '@/domain/placePhotos';
import { readSight } from '@/domain/sights';
import type { IdeaPage } from '@/services/ideas';

import { CityIdeasScreen } from './CityIdeasScreen';
import { CountryScreen } from './CountryScreen';
import { IdeasScreen } from './IdeasScreen';
import { ZoneListScreen } from './ZoneListScreen';

jest.mock('@react-native-async-storage/async-storage', () => jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));
const mockPush = jest.fn();
let mockParams: Record<string, string> = {};
jest.mock('expo-router', () => ({ router: { push: (path: string) => mockPush(path) }, useLocalSearchParams: () => mockParams, useIsFocused: () => true }));
jest.mock('expo-status-bar', () => ({ StatusBar: () => null }));
jest.mock('react-native-gesture-handler', () => ({ GestureDetector: ({ children }: { children: ReactNode }) => children, usePanGesture: () => ({}) }));
jest.mock('react-native-reanimated', () => {
  const chain: unknown = new Proxy(() => chain, { get: () => chain });
  const same = (value: unknown) => value;
  return {
    __esModule: true,
    default: { View: 'View' },
    Easing: chain,
    FadeIn: chain,
    FadeOut: chain,
    ZoomIn: chain,
    cancelAnimation: () => undefined,
    useAnimatedStyle: () => ({}),
    useReducedMotion: () => false,
    useSharedValue: (first: unknown) => ({ get: () => first, set: () => undefined }),
    withRepeat: same,
    withSequence: same,
    withSpring: same,
    withTiming: same,
  };
});
jest.mock('@/services/haptics', () => ({ haptics: { medium: jest.fn(), success: jest.fn(), selection: jest.fn() } }));
jest.mock('@/features/inspiration/PosterFan', () => ({ PosterFan: () => null }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: 'View' }));
jest.mock('@/features/discover/PlaceShelf', () => ({ PlaceShelf: 'PlaceShelf' }));
jest.mock('@/features/discover/usePlacePhoto', () => ({ usePlacePhoto: () => null }));
jest.mock('@/features/discover/useShelves', () => ({ withStayPlaces: (own: unknown[], more: unknown[]) => [...own, ...more] }));
jest.mock('@/features/inspiration/envieLook', () => ({ lookOf: () => ({ poster: 1, mini: 1, sky: 'white', deep: 'navy', pop: 'gold', ink: 'black' }) }));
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
    ...Object.fromEntries(['Button', 'Card', 'Chip', 'EmptyState', 'PressableScale', 'Text', 'TextField', 'ListRow', 'IconButton', 'FramedTile', 'StickerTile', 'StickerTiles', 'BrandTitle', 'GlassButton', 'RoundIcon'].map((name) => [name, Box])),
    Icon: None,
    OnBand: { Provider: Box },
    useBarColor: () => undefined,
    useSafeInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
    a11yState: () => ({}),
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

const photo: CommonsPhoto = ['Lac.jpg', '5a', 'Quelqu’un', 'CC BY-SA 4.0', 960, 640];
const idea = (id: number, name: string, extra: readonly unknown[] = []): Idea => ({ ...readSight(['castle', `Q${id}`, name, 27.1, 78, 90, photo, ...extra])!, photo, country: 'IN', town: 'Agra' });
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
  it('montre cinq grandes tuiles, chacune mène plus loin', async () => {
    await show(createElement(IdeasScreen));
    for (const tile of ['ideas-themes', 'ideas-countries', 'ideas-sights', 'ideas-odd', 'ideas-tops']) await press(tile);
    expect(mockPush.mock.calls.flat()).toEqual(['/inspiration', '/ideas/countries', '/ideas/list?what=sights', '/ideas/list?what=odd', '/tops']);
  });

  it('lance l’avion : il se pose sur une destination, où l’on crée son voyage', async () => {
    jest.useFakeTimers();
    await show(createElement(IdeasScreen));
    await press('ideas-reach-world');
    expect(find('ideas-landing')).toBeUndefined();
    await press('ideas-launch');
    // Pendant le vol, on ne relance pas.
    expect(find('ideas-launch')).toBeUndefined();
    await act(async () => jest.runAllTimers());
    expect(find('ideas-landing').props.accessibilityLabel).toMatch(/^(Lieu \d|Drôle de tour), Agra · Inde/);
    await press('ideas-go');
    expect(mockPush).toHaveBeenCalledWith(`/trip/new?destination=${encodeURIComponent('Agra, Inde')}`);
    // Toucher la carte ouvre la fiche du lieu.
    await press('ideas-landing');
    expect(find('idea-place').props.visible).toBe(true);
    jest.useRealTimers();
  });

  it('ouvre un lieu, son article, puis un voyage dans la ville la plus proche', async () => {
    mockParams = { what: 'odd' };
    await show(createElement(ZoneListScreen));
    await press('idea-0');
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

  it('sans réseau : la liste le dit et propose de réessayer ; l’avion vole quand même', async () => {
    const retry = jest.fn();
    mockZone = { data: null, failed: true, retry };
    await show(createElement(ZoneListScreen));
    await act(async () => find('ideas-offline').props.onAction());
    expect(retry).toHaveBeenCalledTimes(1);
    mockCountry = { data: null, failed: true };
    await show(createElement(IdeasScreen, { key: 'avion' }));
    expect(find('ideas-launch').props.disabled).toBe(false);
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
    expect(words).toEqual(expect.arrayContaining(['1 rue de l’Essai', 'Données © les contributeurs d’OpenStreetMap. « Près du… » : Base Adresse Nationale.']));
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
