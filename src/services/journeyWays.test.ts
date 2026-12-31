/** Le chemin d'un trajet : ce qui part vers le service des routes, et ce que l'on fait quand personne ne répond. */
import { readFileSync } from 'fs';
import { join } from 'path';

import { loadGlobeWorld } from '@/data/globe';
import { GLOBE_WORLD } from '@/data/globe/world';
import type { Journey, JourneyVehicle } from '@/domain/journey';
import { decodeRails } from '@/domain/rails';

import { clearJourneyWays, journeyWay } from './journeyWays';
import { loadRails } from './radarFiles';

jest.mock('./radarFiles', () => ({ loadRails: jest.fn() }));
// `import()` n'existe pas dans les tests.
jest.mock('@/data/globe', () => ({ loadGlobeWorld: jest.fn() }));

const rails = decodeRails(JSON.parse(readFileSync(join(__dirname, '../../public/radar/rails.json'), 'utf8')));
const PLACES = { Lyon: [45.76, 4.84], Paris: [48.86, 2.35], Berlin: [52.52, 13.4], Nice: [43.7, 7.27], Bastia: [42.7, 9.45] } as const;
const place = (name: keyof typeof PLACES) => ({ name, latitude: PLACES[name][0], longitude: PLACES[name][1], timezone: 'Europe/Paris' });
const journey = (vehicle: JourneyVehicle, from: keyof typeof PLACES, to: keyof typeof PLACES): Journey => ({
  vehicle,
  from: place(from),
  to: place(to),
  departsAt: '2026-12-26T08:00:00.000Z',
  arrivesAt: '2026-12-26T10:00:00.000Z',
  number: 'AF7690',
});

/** Lyon, Dijon, Paris, au format du service. */
const GEOMETRY = 'gvowGg|~[_g~G{j]_xdG~vfO';
const fetcher = jest.fn();
beforeEach(() => {
  jest.useFakeTimers();
  clearJourneyWays();
  fetcher.mockReset();
  global.fetch = fetcher as unknown as typeof fetch;
  (loadRails as jest.Mock).mockReset().mockResolvedValue(rails);
  (loadGlobeWorld as jest.Mock).mockReset().mockResolvedValue(GLOBE_WORLD);
});
afterEach(() => jest.useRealTimers());
const answer = (json: unknown, ok = true) => ({ ok, headers: { get: () => null }, json: async () => json });

it('un avion va tout droit, sans rien demander à personne', async () => {
  expect(await journeyWay(journey('plane', 'Lyon', 'Berlin'))).toEqual({ kind: 'flight', path: null });
  expect(fetcher).not.toHaveBeenCalled();
});

it('un train suit les rails, avec le temps de chaque point', async () => {
  const way = await journeyWay(journey('train', 'Paris', 'Lyon'));
  expect(way.kind).toBe('rails');
  expect(way.path!.length).toBeGreaterThan(50);
  expect(way.seconds).toHaveLength(way.path!.length);
  expect(fetcher).not.toHaveBeenCalled();
});

it('une voiture en France : ne partent que les deux villes, au kilomètre près', async () => {
  fetcher.mockResolvedValue(answer({ geometry: GEOMETRY }));
  await journeyWay(journey('car', 'Lyon', 'Paris'));
  const [url, init] = fetcher.mock.calls[0] as [string, RequestInit];
  expect(url).toBe(
    'https://data.geopf.fr/navigation/itineraire?resource=bdtopo-osrm&start=4.84,45.76&end=2.35,48.86&profile=car&optimization=fastest&getSteps=false&geometryFormat=polyline&getBbox=false',
  );
  expect(init).toMatchObject({ credentials: 'omit', referrerPolicy: 'no-referrer' });
});

it('hors de France, sans réponse ou sans rails : un chemin dessiné', async () => {
  expect((await journeyWay(journey('car', 'Lyon', 'Berlin'))).kind).toBe('drawn');
  expect(fetcher).not.toHaveBeenCalled();
  fetcher.mockResolvedValueOnce(answer({ error: { message: ' No path found ' } }, false));
  expect((await journeyWay(journey('car', 'Lyon', 'Paris'))).kind).toBe('drawn');
  (loadRails as jest.Mock).mockResolvedValueOnce(null);
  expect((await journeyWay(journey('train', 'Paris', 'Lyon'))).kind).toBe('drawn');
  // La fois suivante, on redemande.
  expect((await journeyWay(journey('train', 'Paris', 'Lyon'))).kind).toBe('rails');
});

it('deux voitures : une question à la fois, espacées d’une seconde', async () => {
  fetcher.mockResolvedValue(answer(null));
  const both = Promise.all([journeyWay(journey('car', 'Lyon', 'Paris')), journeyWay(journey('coach', 'Paris', 'Lyon'))]);
  await jest.advanceTimersByTimeAsync(900);
  expect(fetcher).toHaveBeenCalledTimes(1);
  await jest.advanceTimersByTimeAsync(400);
  expect(fetcher).toHaveBeenCalledTimes(2);
  await both;
});

it('un bateau contourne la Corse', async () => {
  const way = await journeyWay(journey('boat', 'Nice', 'Bastia'));
  expect(way.kind).toBe('drawn');
  expect(Math.max(...way.path!.map(([lon]) => lon))).toBeGreaterThan(9.5);
});

it("sans les contours des côtes, garde la courbe de l'app et les redemande la fois suivante", async () => {
  (loadGlobeWorld as jest.Mock).mockRejectedValueOnce(new Error('sans réseau'));
  expect(await journeyWay(journey('boat', 'Nice', 'Bastia'))).toEqual({ kind: 'drawn', path: null });
  expect((await journeyWay(journey('boat', 'Nice', 'Bastia'))).path).not.toBeNull();
});
