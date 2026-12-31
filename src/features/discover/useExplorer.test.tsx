/** Explorer : le rayon choisi est vraiment tenu, et « Ma position » ne sert que si on la choisit. */
import { act, createElement } from 'react';
import { createRoot } from 'test-renderer';

import type { TripContext } from '@/data/hooks';
import type { Place, PlaceKind } from '@/domain/places';

import { setDiets, setMyPosition, useDiets, useMyPosition } from './phoneMemory';
import { useExplorer, type Explorer, type ExplorerChoice } from './useExplorer';

jest.mock('@react-native-async-storage/async-storage', () => jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));

const CENTER = { latitude: 45.9, longitude: 6.12 };
/** Un kilomètre vers le nord. */
const KM = 1 / 111.2;
const at = (name: string, km: number, kind: PlaceKind = 'museum') =>
  ({ id: `osm:node/${name}`, name, kind, themes: [], latitude: CENTER.latitude + km * KM, longitude: CENTER.longitude, durationMin: null, price: null, hours: '', description: '', address: '', escaleStars: null, source: 'osm' }) as unknown as Place;
const mockPlaces = [at('Loin', 28), at('Quartier', 8), at('Gare', 2), at('Centre', 0.2), at('Jeux', 0.3, 'playground')];
let mockResort: unknown = null;
jest.mock('./useDiscoverData', () => ({
  useDiscoverData: () => ({
    city: { key: 'annecy', name: 'Annecy', center: { latitude: 45.9, longitude: 6.12 } }, places: mockPlaces, profiles: [], myRow: undefined, steps: [], center: { latitude: 45.9, longitude: 6.12 }, radiusKm: 3,
    placeName: 'Annecy', wide: false, from: 'center', resort: mockResort, centerKnown: false, seasonal: { during: [], later: [] }, stay: null, reachKm: null,
  }),
}));
jest.mock('@/features/stay/useStayCatalog', () => ({ useStayCatalog: () => ({ area: undefined, daily: [], focus: null }) }));
jest.mock('@/services/companions', () => ({ useCompanions: () => ({ babies: 0, children: 0, pets: 0 }), useGangSize: () => 1 }));
const mockAsked: string[] = [];
jest.mock('@/services/discoverOsm', () => {
  // Chaque coin demandé au relevé gardé d'OpenStreetMap laisse une trace.
  const state = { entries: new Proxy({}, { get: (_all, key) => { mockAsked.push(String(key)); return undefined; }, ownKeys: () => [] }) };
  return { useOsmCache: Object.assign((pick: (value: typeof state) => unknown) => pick(state), { getState: () => state }) };
});
jest.mock('./useTripBudget', () => ({ useTripBudget: () => ({ levels: { max: null, min: null } }) }));

const ctx = { tripId: 't1', me: { id: 'u1' }, trip: { type: 'city', name: 'Annecy', startDate: '2027-01-02', endDate: '2027-01-05' } } as unknown as TripContext;

/** Ce que la fonction renvoie une fois montée. */
function read<T>(hook: () => T): T {
  const seen: { value?: T } = {};
  const Probe = () => {
    seen.value = hook();
    return null;
  };
  const root = createRoot();
  act(() => root.render(createElement(Probe)));
  const value = seen.value as T;
  act(() => root.unmount());
  return value;
}
const explorer = (choice?: ExplorerChoice): Explorer => read(() => useExplorer(ctx, choice));
const names = (list: Explorer['ranked']) => list.map((entry) => entry.place.name);

it('depuis la ville : ses environs, sauf si on choisit un rayon', () => {
  expect(names(explorer().ranked).sort()).toEqual(['Centre', 'Gare', 'Loin', 'Quartier']);
  expect(explorer().reachKm).toBe(30);
  expect(names(explorer({ radius: 3 }).ranked).sort()).toEqual(['Centre', 'Gare']);
  expect(names(explorer({ radius: 1 }).ranked)).toEqual(['Centre']);
  expect(explorer().radiusChoices).toEqual([1, 3, 5, 10, 30]);
  expect(explorer().from).toBe('center');
  // Les aires de jeux ne se mêlent pas aux idées ; la recherche les trouve quand on les demande.
  expect(names(explorer().everywhere)).toContain('Jeux');
});

it('en station de ski : tout près et le plus près d’abord ; ses boutiques se voient là, pas ailleurs', () => {
  mockPlaces.push(...Array.from({ length: 16 }, (_, index) => at(`Piste ${index}`, 4 + index / 100, 'sledRun')), at('Boulangerie', 0.1, 'localShop'));
  expect(names(explorer().everywhere)).not.toContain('Boulangerie');
  mockResort = { id: 'Q1', name: 'Ma station' };
  const here = explorer();
  expect(here.reachKm).toBe(5);
  expect(names(here.ranked).slice(0, 3)).toEqual(['Boulangerie', 'Centre', 'Gare']);
  expect(names(here.ranked)).not.toContain('Loin');
  expect(here.farParks).toEqual([]);
  expect(here.radiusChoices).toEqual([1, 3, 5, 10, 30]);
  expect(names(explorer({ radius: 30 }).ranked)).toContain('Loin');
  mockResort = null;
  mockPlaces.splice(5);
});

it('« Ma position » : le plus près d’abord, jamais d’office, et aucune recherche OpenStreetMap autour de moi', () => {
  expect(explorer({ around: 'me' }).anchor?.key).toBe('city');
  act(() => setMyPosition('u1', { latitude: CENTER.latitude + 7 * KM, longitude: CENTER.longitude }));
  expect(explorer().anchor?.key).toBe('city');
  mockAsked.length = 0;
  const mine = explorer({ around: 'me', radius: 10 });
  expect(mine.anchor?.key).toBe('me');
  expect(mine.from).toBe('me');
  expect(names(mine.ranked)).toEqual(['Quartier', 'Gare', 'Centre']);
  expect(mine.radiusChoices).toEqual([1, 3, 5, 10]);
  expect(mockAsked).toEqual([]);
});

it('régime et position : en mémoire, chacun pour soi', () => {
  act(() => setDiets('u1', ['vegan']));
  expect(read(() => useDiets('u1'))).toEqual(['vegan']);
  expect(read(() => useDiets('u2'))).toEqual([]);
  expect(read(() => useMyPosition('u2'))).toBeNull();
});
