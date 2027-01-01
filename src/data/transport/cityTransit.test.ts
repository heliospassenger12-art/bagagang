import { isSafeWebUrl, normalizeTransportText, storeLinkFor, type CityTransit } from '@/domain/transport';

import { CITY_TRANSIT } from './cityTransit';
import { cityTransitFor, genericTransportCity, transitNamed } from './generic';
import { isNetworkOf, TRANSPORT_CITIES } from './index';

const LYON_TEST: CityTransit = {
  key: 'lyon',
  city: 'Lyon',
  aliases: ['lyon'],
  networks: [
    {
      name: 'Réseau test',
      operator: 'Autorité test',
      modes: ['tram', 'bus'],
      url: 'https://exemple.test/',
      summary: 'Tram et bus.',
      apps: [
        { name: 'Appli test', role: 'planner', ios: 'https://apps.apple.com/fr/app/test/id1', android: 'https://play.google.com/store/apps/details?id=test.app' },
        { name: 'Billets test', role: 'tickets', ios: 'https://apps.apple.com/fr/app/billets/id2' },
      ],
    },
  ],
};

describe('apps officielles des réseaux', () => {
  it('ouvre l’App Store sur iPhone, Google Play sur Android, et se replie sur l’autre', () => {
    const both = { ios: 'https://apps.apple.com/app/id1', android: 'https://play.google.com/store/apps/details?id=a' };
    expect(storeLinkFor(both, 'ios')).toBe(both.ios);
    expect(storeLinkFor(both, 'android')).toBe(both.android);
    expect(storeLinkFor({ ios: both.ios }, 'android')).toBe(both.ios);
    expect(storeLinkFor(undefined, 'ios')).toBeNull();
  });

  it('reconnaît la ville par son nom exact, sans accents ni majuscules, jamais par un bout de mot', () => {
    expect(cityTransitFor('LYON', [LYON_TEST])?.key).toBe('lyon');
    expect(cityTransitFor('Lyonnais', [LYON_TEST])).toBeUndefined();
    expect(cityTransitFor('', [LYON_TEST])).toBeUndefined();
  });

  it('un réseau connu : son site officiel, son app, et l’app de billets à part', () => {
    const options = genericTransportCity('Lyon', [LYON_TEST]).options;
    expect(options.some((option) => option.id.endsWith('-transit'))).toBe(false);
    const network = options.find((option) => option.name === 'Réseau test');
    expect(network).toMatchObject({ kind: 'tram', url: 'https://exemple.test/', operator: 'Autorité test' });
    expect(network?.stores).toEqual({ ios: 'https://apps.apple.com/fr/app/test/id1', android: 'https://play.google.com/store/apps/details?id=test.app' });
    const tickets = options.find((option) => option.name === 'Billets test');
    expect(tickets).toMatchObject({ kind: 'transitPass', stores: { ios: 'https://apps.apple.com/fr/app/billets/id2' } });
    // Uber, Bolt… restent proposés.
    expect(options.some((option) => option.name === 'Uber')).toBe(true);
  });

  it('en France, les trains sont ceux de la SNCF ; ailleurs, une recherche', () => {
    const trains = (inFrance: boolean) => genericTransportCity('Annecy', [], inFrance).options.find((option) => option.kind === 'train');
    expect(trains(true)).toMatchObject({ url: 'https://www.sncf-connect.com/', name: expect.stringContaining('SNCF') });
    expect(trains(false)?.url).toContain('https://www.google.com/search');
  });

  it('une ville sans réseau connu garde la recherche neutre', () => {
    const city = genericTransportCity('Ville imaginaire');
    const transit = city.options.find((option) => option.id.endsWith('-transit'));
    expect(transit?.url).toContain('https://www.google.com/search');
    expect(city.options.some((option) => option.stores)).toBe(false);
  });
});

describe('données relevées (cityTransit.ts)', () => {
  const catalogAliases = new Set(TRANSPORT_CITIES.flatMap((city) => city.aliases.map(normalizeTransportText)));

  it('liens en https, magasins sous leur forme officielle', () => {
    for (const city of CITY_TRANSIT) {
      for (const network of city.networks) {
        expect(isSafeWebUrl(network.url)).toBe(true);
        for (const app of network.apps) {
          expect(app.ios || app.android).toBeTruthy();
          if (app.ios) expect(app.ios).toMatch(/^https:\/\/apps\.apple\.com\/.*id\d+$/);
          if (app.android) expect(app.android).toMatch(/^https:\/\/play\.google\.com\/store\/apps\/details\?id=[\w.]+$/);
        }
      }
    }
  });

  it('une clé et des noms uniques, jamais une ville déjà dans le guide détaillé', () => {
    const keys = CITY_TRANSIT.map((city) => city.key);
    expect(new Set(keys).size).toBe(keys.length);
    const aliases = CITY_TRANSIT.flatMap((city) => city.aliases.map(normalizeTransportText));
    // Un nom partagé (Córdoba) : deux pays différents, sinon le mauvais réseau sortirait.
    const shared = aliases.filter((alias, index) => aliases.indexOf(alias) !== index);
    expect(shared).toEqual(['cordoba']);
    for (const alias of shared) expect(new Set(transitNamed(alias).map((city) => city.country)).size).toBe(transitNamed(alias).length);
    for (const alias of aliases) expect(catalogAliases.has(alias)).toBe(false);
  });

  it('hors d’Europe : jamais le réseau d’un homonyme', () => {
    const network = transitNamed('Córdoba').find((one) => one.country === 'AR')!;
    const spanish = transitNamed('Córdoba').find((one) => one.country === 'ES')!;
    const town = (country: string) => ({ key: 'x', name: 'Córdoba', country });
    expect(network).toMatchObject({ country: 'AR' });
    expect(isNetworkOf(network, town('AR'), { latitude: -31.4, longitude: -64.2 })).toBe(true);
    expect(isNetworkOf(network, town('ES'), { latitude: 37.9, longitude: -4.8 })).toBe(false);
    expect(isNetworkOf(spanish, town('ES'), { latitude: 37.9, longitude: -4.8 })).toBe(true);
    expect(isNetworkOf(spanish, town('AR'), { latitude: -31.4, longitude: -64.2 })).toBe(false);
    expect(isNetworkOf(network, null, null)).toBe(false);
    expect(isNetworkOf(cityTransitFor('Portland')!, { key: 'x', name: 'Portland', country: 'US' }, { latitude: 43.66, longitude: -70.26 })).toBe(false);
  });

  it('chaque ville relevée remplace la recherche par son réseau officiel', () => {
    for (const city of CITY_TRANSIT) {
      const options = genericTransportCity(city.city).options;
      expect(options.some((option) => option.id.endsWith('-transit'))).toBe(false);
      expect(options.filter((option) => option.id.includes('-network-')).length).toBeGreaterThanOrEqual(city.networks.length);
    }
  });
});
