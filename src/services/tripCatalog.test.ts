/**
 * Catalogue du séjour : téléchargé par parties, une demande à la fois ; ce qui est arrivé reste, le
 * reste est repris plus tard ; rien n'est jamais inventé ni gardé à moitié lu. (Overpass n'est pas
 * joignable d'ici : toutes les réponses sont simulées.)
 */
import { OVERPASS_URLS } from '@/domain/places';
import { areaPlaces, areaVenues, catalogKey, catalogPoint, catalogProgress, dailyPlaces, dailySpotFor, type CatalogTarget } from '@/domain/tripCatalog';

import { lastOverpassIssue, type Fetcher } from './discoverOsm';
import { clearTripCatalog, downloadTripCatalog, tripCatalogPlace, useCatalogRun, useTripCatalogStore } from './tripCatalog';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const ANNECY = { latitude: 45.899, longitude: 6.129 };
const LODGING = { type: 'lodging' as const, latitude: 45.91234, longitude: 6.14567, startsAt: '2027-02-10T15:00:00.000Z' };
const spot = dailySpotFor(ANNECY, [LODGING]);
const TARGET: CatalogTarget = { center: catalogPoint(ANNECY), daily: spot.search, snow: false };
const KEY = catalogKey(TARGET.center);
const DAILY_KEY = catalogKey(TARGET.daily);

type Job = 'visit' | 'eat' | 'fun' | 'sport' | 'extra' | 'guide' | 'daily';

/** Reconnaît la partie demandée d'après les étiquettes de la demande. */
function jobOf(query: string): Job {
  if (query.includes('"shop"="bakery"') || query.includes('"amenity"="pharmacy"') || query.includes('supermarket')) return 'daily';
  if (query.includes('"leisure"="stadium"')) return 'sport';
  if (query.includes('fitness_centre')) return 'fun';
  if (query.includes('zip_line') || query.includes('playground')) return 'extra';
  if (query.includes('"office"="guide"')) return 'guide';
  if (query.includes('restaurant|cafe')) return 'eat';
  return 'visit';
}

const node = (id: number, tags: Record<string, string>, dLat = 0) => ({ type: 'node', id, lat: ANNECY.latitude + dLat, lon: ANNECY.longitude, tags });

const ELEMENTS: Record<Job, unknown[]> = {
  visit: [node(1, { name: 'Château d’Annecy', historic: 'castle', wikidata: 'Q1' }), node(2, { name: 'Jardins de l’Europe', leisure: 'park' })],
  eat: [node(3, { name: 'Chez Lise', amenity: 'restaurant' })],
  fun: [node(4, { name: 'Bowling du Lac', leisure: 'bowling_alley' })],
  extra: [node(8, { name: 'Essai Via Ferrata du Roc', highway: 'via_ferrata' }), node(9, { name: 'Essai Aire du Pâquier', leisure: 'playground' })],
  guide: [node(10, { name: 'Essai Guides', office: 'guide' }), node(11, { name: 'Essai Safari Guides', shop: 'gift' })],
  sport: [node(5, { name: 'Parc des Sports', leisure: 'stadium', sport: 'soccer;athletics', capacity: '15 660' })],
  daily: [node(6, { name: 'Pharmacie du Lac', amenity: 'pharmacy' }, 0.01), node(7, { shop: 'bakery' }, 0.012)],
};

interface FakeOptions {
  /** Parties qui échouent : `offline` (pas de réponse), `error` (refus), `remark` (réponse coupée). */
  fail?: Partial<Record<Job, 'offline' | 'error' | 'remark'>>;
  /** Échoue seulement à partir de la n-ième demande de cette partie (1 = la deuxième). */
  failFromRound?: number;
}

function fakeServer(options: FakeOptions = {}) {
  const queries: string[] = [];
  const rounds: Partial<Record<Job, number>> = {};
  const fetcher: Fetcher = async (_url, init) => {
    const query = decodeURIComponent(init.body.replace(/^data=/, ''));
    queries.push(query);
    const job = jobOf(query);
    const round = rounds[job] ?? 0;
    rounds[job] = round + 1;
    const failure = round >= (options.failFromRound ?? 0) ? options.fail?.[job] : undefined;
    if (failure === 'offline') throw new TypeError('Network request failed');
    if (failure === 'error') return { ok: false, status: 429, json: async () => ({}) };
    if (failure === 'remark') return { ok: true, status: 200, json: async () => ({ elements: [], remark: 'runtime error: Query timed out in "query" at line 1 after 26 seconds.' }) };
    return { ok: true, status: 200, json: async () => ({ elements: ELEMENTS[job] }) };
  };
  return { fetcher, queries, jobs: () => queries.map(jobOf) };
}

const catalog = () => useTripCatalogStore.getState().catalog;
let clock = Date.parse('2027-02-01T10:00:00.000Z');
const now = () => clock;
const run = (fetcher: Fetcher, extra: { force?: boolean; manual?: boolean } = {}) => downloadTripCatalog([TARGET], { fetcher, pauseMs: 0, now, ...extra });

beforeEach(() => {
  clearTripCatalog();
  clock = Date.parse('2027-02-01T10:00:00.000Z');
});

describe('catalogue du séjour : téléchargement', () => {
  it('télécharge toutes les parties, une demande à la fois, puis ne redemande rien', async () => {
    const server = fakeServer();
    expect(await run(server.fetcher)).toBe('idle');
    // Restaurants : à pied, le quartier, puis plus loin (il y en a peu). Commerces : 2, 5 puis 15 km.
    expect(server.jobs()).toEqual(['visit', 'visit', 'visit', 'visit', 'eat', 'eat', 'eat', 'fun', 'sport', 'extra', 'extra', 'guide', 'daily', 'daily', 'daily']);
    expect(catalogProgress(catalog(), [TARGET])).toEqual({ total: 7, done: 7 });

    const area = catalog().areas[KEY];
    expect(areaPlaces(area).map((place) => place.name)).toEqual(['Château d’Annecy', 'Jardins de l’Europe', 'Bowling du Lac', 'Essai Via Ferrata du Roc', 'Essai Aire du Pâquier', 'Chez Lise']);
    expect(areaVenues(area)[0].place).toMatchObject({ name: 'Parc des Sports', sports: ['football', 'athletics'], capacity: 15660 });
    expect(dailyPlaces(catalog().daily[DAILY_KEY], 'pharmacy', spot.exact).map((item) => item.place.name)).toEqual(['Pharmacie du Lac']);
    expect(tripCatalogPlace('osm:node/5')?.kind).toBe('stadium');
    expect(tripCatalogPlace('osm:node/999')).toBeNull();

    // Tout est là et récent : aucune demande de plus.
    const again = fakeServer();
    expect(await run(again.fetcher)).toBe('idle');
    expect(again.queries).toEqual([]);
  });

  it('n’envoie que le centre de la ville et le logement ARRONDI à ~1 km, jamais son adresse', async () => {
    const server = fakeServer();
    await run(server.fetcher);
    const daily = server.queries.filter((query) => jobOf(query) === 'daily');
    expect(daily[0]).toContain('(around:2000,45.91000,6.15000)');
    expect(daily[2]).toContain('(around:15000,45.91000,6.15000)');
    expect(server.queries.join('\n')).not.toContain('45.91234');
    expect(server.queries.join('\n')).not.toContain('6.14567');
    expect(server.queries.filter((query) => jobOf(query) !== 'daily').every((query) => query.includes(',45.89900,6.12900)'))).toBe(true);
  });

  it('sans réseau : rien n’est gardé, l’app patiente, et « Réessayer » repart tout de suite', async () => {
    const down = fakeServer({ fail: { visit: 'offline' } });
    expect(await run(down.fetcher)).toBe('offline');
    expect(useCatalogRun.getState().status).toBe('offline');
    // Les deux serveurs sont essayés, puis on s'arrête : le réseau manque sûrement aussi pour la suite.
    expect(down.queries).toHaveLength(OVERPASS_URLS.length);
    expect(new Set(down.queries).size).toBe(1);
    expect(catalogProgress(catalog(), [TARGET]).done).toBe(0);

    // Tentative automatique trop tôt : aucune demande.
    const up = fakeServer();
    clock += 5_000;
    expect(await run(up.fetcher)).toBe('offline');
    expect(up.queries).toEqual([]);
    // Demandée par la personne : tout de suite.
    expect(await run(up.fetcher, { manual: true })).toBe('idle');
    expect(catalogProgress(catalog(), [TARGET])).toEqual({ total: 7, done: 7 });
  });

  it('chaque demande se présente (le serveur refuse les demandes anonymes), et l’échec dit ce que chaque serveur a répondu', async () => {
    const agents: (string | undefined)[] = [];
    const refused: Fetcher = async (url, init) => {
      agents.push(init.headers['User-Agent']);
      return { ok: false, status: url.includes('overpass-api.de') ? 406 : 504, json: async () => ({}) };
    };
    expect(await run(refused)).toBe('error');
    expect(new Set(agents)).toEqual(new Set(['BagaGang/1.0']));
    expect(lastOverpassIssue()).toBe('overpass-api.de : 406 · overpass.private.coffee : 504 · overpass.openstreetmap.fr : 504');
  });

  it('un serveur en panne : l’autre prend le relais, et les demandes suivantes commencent par lui', async () => {
    const hosts: string[] = [];
    const up = fakeServer();
    const half: Fetcher = async (url, init) => {
      hosts.push(url.split('/')[2]);
      if (url.includes('overpass-api.de')) throw new TypeError('Network request failed');
      return up.fetcher(url, init);
    };
    expect(await run(half)).toBe('idle');
    expect(hosts.filter((host) => host === 'overpass-api.de')).toHaveLength(1);
    expect(lastOverpassIssue()).toBeNull();
  });

  it('échec en route : ce qui est arrivé reste, le reste est repris plus tard', async () => {
    const flaky = fakeServer({ fail: { fun: 'error' } });
    expect(await run(flaky.fetcher)).toBe('error');
    // Un refus sur une partie ne prive pas des suivantes (stades, commerces).
    expect(catalogProgress(catalog(), [TARGET])).toEqual({ total: 7, done: 6 });
    expect(areaPlaces(catalog().areas[KEY]).map((place) => place.name)).toEqual(['Château d’Annecy', 'Jardins de l’Europe', 'Essai Via Ferrata du Roc', 'Essai Aire du Pâquier', 'Chez Lise']);
    expect(catalog().daily[DAILY_KEY].rows).toHaveLength(2);

    // Plus tard (délai passé) : seules les parties manquantes sont demandées.
    clock += 60_000;
    const up = fakeServer();
    expect(await run(up.fetcher)).toBe('idle');
    expect(up.jobs()).toEqual(['fun']);
    expect(catalogProgress(catalog(), [TARGET])).toEqual({ total: 7, done: 7 });
  });

  it('réponse coupée par le serveur : jamais gardée comme une vraie réponse', async () => {
    const cut = fakeServer({ fail: { visit: 'remark' } });
    expect(await run(cut.fetcher)).toBe('error');
    expect(catalog().areas[KEY]?.parts.visit).toBeUndefined();
  });

  it('cercle large sans réponse : le plus proche est montré, le reste redemandé plus tard', async () => {
    const server = fakeServer({ fail: { daily: 'offline' }, failFromRound: 1 });
    expect(await run(server.fetcher)).toBe('offline');
    const entry = catalog().daily[DAILY_KEY];
    expect(entry.partial).toBe(true);
    expect(entry.rows).toHaveLength(2);
    // Elle compte comme arrivée (l'écran la montre déjà)…
    expect(catalogProgress(catalog(), [TARGET])).toEqual({ total: 7, done: 7 });
    // …et dix minutes plus tard elle est complétée.
    clock += 11 * 60_000;
    const up = fakeServer();
    expect(await run(up.fetcher)).toBe('idle');
    expect(up.jobs()).toEqual(['daily', 'daily', 'daily']);
    expect(catalog().daily[DAILY_KEY].partial).toBeUndefined();
  });

  it('« Mettre à jour » redemande tout une fois ; un rafraîchissement raté garde l’ancienne version sans alarme', async () => {
    await run(fakeServer().fetcher);
    const forced = fakeServer();
    expect(await run(forced.fetcher, { force: true, manual: true })).toBe('idle');
    expect(forced.jobs()).toEqual(['visit', 'visit', 'visit', 'visit', 'eat', 'eat', 'eat', 'fun', 'sport', 'extra', 'extra', 'guide', 'daily', 'daily', 'daily']);

    // 31 jours plus tard, sans réseau : l'ancien catalogue reste, et l'écran ne signale rien.
    clock += 31 * 86_400_000;
    const down = fakeServer({ fail: { visit: 'offline' } });
    expect(await run(down.fetcher)).toBe('idle');
    expect(down.queries).toHaveLength(OVERPASS_URLS.length);
    expect(areaPlaces(catalog().areas[KEY])).toHaveLength(6);
    // Rafraîchissement dont seul le premier cercle répond : la version complète d'avant est gardée.
    clock += 86_400_000;
    const half = fakeServer({ fail: { eat: 'error' }, failFromRound: 1 });
    await run(half.fetcher, { manual: true });
    expect(catalog().areas[KEY].parts.eat?.partial).toBeUndefined();
    expect(catalog().areas[KEY].parts.eat?.rows).toHaveLength(1);
  });

  it('un seul téléchargement à la fois', async () => {
    const server = fakeServer();
    const first = run(server.fetcher);
    expect(await run(server.fetcher)).toBe('running');
    expect(await first).toBe('idle');
    expect(server.queries).toHaveLength(15);
  });

  it('aucune étape : rien à faire ; réinitialisation : tout est oublié', async () => {
    const server = fakeServer();
    expect(await downloadTripCatalog([], { fetcher: server.fetcher })).toBe('idle');
    expect(server.queries).toEqual([]);
    await run(server.fetcher);
    clearTripCatalog();
    expect(catalog()).toEqual({ areas: {}, daily: {} });
    expect(tripCatalogPlace('osm:node/1')).toBeNull();
  });
});
