/** Tous les noms de ville partagés par plusieurs pays (docs/villes/doublons.py), pas quelques exemples : aucun ne mène ailleurs par accident. */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { FRENCH_TWINS } from '@/data/bookingTowns';
import { ALL_COUNTRIES, BOOKING_PLACES, countryHint, countryNamed, knownPlace, placeInCountry, writtenPlace } from '@/data/destinations';
import { INSPIRATION } from '@/data/inspirationThemes';
import { namesOf, normalizeDestination, sameCountry } from '@/domain/destinations';
import { shortPlaceName } from '@/domain/placeNames';
import { exactTown, homonyms, readTowns, searchTowns, type Town } from '@/domain/towns';

import { clearTowns, findTown, townsOf, townText } from './towns';

const FOLDER = join(process.cwd(), 'public/villes');
const mockFile = (path: string): unknown => JSON.parse(readFileSync(join(process.cwd(), 'public', path), 'utf8'));
/** Un nom à la fois : un fichier entier relu huit mille fois prendrait des minutes. */
let mockRows: unknown = null;
jest.mock('./openFiles', () => ({
  siteFile: (path: string) => path,
  readOpen: async (path: string, _wait: number, _cache: string, read: (answer: { json: () => Promise<unknown> }) => unknown) => read({ json: async () => mockRows ?? mockFile(path) }),
}));

const rowOf = (one: Town) => [one.name, one.country, one.region, one.point.latitude, one.point.longitude, one.population, one.timezone ?? '', ...(one.aliases ?? [])];
const plain = (town: Town) => normalizeDestination(shortPlaceName(town.name));

/** Les villes de chaque nom, une seule fois chacune. */
const byName = new Map<string, Town[]>();
/** Toutes celles qu'un nom peut trouver : aussi « Cherbourg-en-Cotentin » pour « Cherbourg », et les autres écritures. */
const found = new Map<string, Set<Town>>();
const seen = new Set<string>();
for (const file of readdirSync(FOLDER)) {
  for (const town of readTowns(mockFile(`villes/${file}`))) {
    const id = `${town.name}|${town.country}|${town.region}|${town.point.latitude}|${town.point.longitude}`;
    if (seen.has(id)) continue;
    seen.add(id);
    const name = plain(town);
    byName.set(name, [...(byName.get(name) ?? []), town]);
    const words = name.split(' ');
    for (const one of [...words.map((_, index) => words.slice(0, index + 1).join(' ')), ...namesOf(town)]) found.set(one, (found.get(one) ?? new Set()).add(town));
  }
}
const countries = (towns: readonly Town[]) => new Set(towns.map((town) => (sameCountry(town.country, 'FR') ? 'FR' : town.country)));
const shared = [...byName].filter(([, towns]) => countries(towns).size > 1);
/** Les fichiers rangent les plus connues d'abord : le même ordre ici. */
const ranked = (towns: readonly Town[]) => readTowns(towns.map(rowOf));

describe('un nom porté par plusieurs pays', () => {
  it('le relevé en compte plus de huit mille', () => {
    expect(shared.length).toBeGreaterThan(8_000);
  });

  it('écrit seul, est la ville la plus connue : jamais un village sans habitants connus, ni une ville cinquante fois plus petite', () => {
    const wrong = shared.flatMap(([name, towns]) => {
      const known = Math.max(...towns.map((town) => town.population));
      const chosen = exactTown(name, ranked([...(found.get(name) ?? towns)]), countryHint);
      return chosen && chosen.population * 50 >= known ? [] : [`${name} → ${chosen?.country} ${chosen?.population} / ${known}`];
    });
    expect(wrong).toEqual([]);
  });

  it('est en France dès que la ville française compte vraiment ; les seules qui cèdent sont celles-ci', () => {
    const lost = shared.flatMap(([name, towns]) => {
      const french = Math.max(0, ...towns.filter((town) => town.country === 'FR').map((town) => town.population));
      const chosen = exactTown(name, ranked(towns), countryHint);
      return french >= 5_000 && chosen?.country !== 'FR' ? [`${name} ${chosen?.country}`] : [];
    });
    expect(lost.sort()).toEqual([
      'baden AT', 'beaumont US', 'bruges BE', 'grenade ES', 'guines CU', 'melle DE', 'pointe noire CG', 'port louis MU', 'saint gilles BE', 'trois rivieres CA', 'vienne AT',
    ]); // prettier-ignore
  });

  it('pendant la saisie, ne propose jamais un village lointain à la place de la ville connue, et la plus connue vient d’abord', () => {
    const wrong = shared.flatMap(([name, towns]) => {
      const list = ranked(towns);
      const best = exactTown(name, list, countryHint);
      // « st » se lit aussi « saint » : l'ordre se règle alors avec les « Saint-… », absents de cette petite liste.
      if (!best || best.population === 0 || name.length < 3 || /^(st|ste|mt) /.test(name)) return [];
      const offered = searchTowns(name.slice(0, -1), list, 50).filter((town) => plain(town) === name);
      const hidden = offered.some((town) => town.population === 0);
      return offered.length > 0 && (offered[0] !== best || hidden) ? [`${name} : ${offered.map((town) => `${town.country} ${town.population}`).join(', ')}`] : [];
    });
    expect(wrong).toEqual([]);
  });
});

describe('une ville proposée', () => {
  beforeEach(() => clearTowns());
  afterEach(() => {
    mockRows = null;
  });

  it('s’écrit avec ce qui la distingue : relue plus tard, c’est toujours elle', async () => {
    // Celles que l'app peut montrer sous un nom partagé : la reconnue et ses homonymes.
    const offered = shared.flatMap(([name, towns]) => {
      const list = ranked([...(found.get(name) ?? towns)]);
      const best = exactTown(name, list, countryHint);
      return best ? homonyms(best.name, best.country, list, best).map((town) => ({ name, town })) : [];
    });
    expect(offered.length).toBeGreaterThan(500);
    const wrong: string[] = [];
    for (const { name, town } of offered) {
      clearTowns();
      mockRows = [...(found.get(name) ?? [])].map(rowOf);
      const towns = await townsOf(name);
      const real = towns.find((one) => one.name === town.name && one.country === town.country && one.region === town.region && one.population === town.population);
      if (!real) continue;
      const text = townText(real);
      const known = knownPlace(text);
      const back = known ? null : exactTown(text, towns, countryHint);
      // Deux villages du même nom dans la même région ne se distinguent pas : le pays et la région restent les bons.
      if (known ? !sameCountry(known.country, real.country) : back?.country !== real.country || back.region !== real.region) wrong.push(`${text} : ${real.country} ${real.region} → ${known?.country ?? back?.country}`);
    }
    mockRows = null;
    expect(wrong).toEqual([]);
  }, 60_000);

  it('Valence, Lagos, Vienne, Strasbourg : ce qu’elles veulent dire', async () => {
    const said: Record<string, string> = {
      Valence: 'Drôme',
      'Valence, Espagne': 'ES',
      Valencia: 'ES',
      Lagos: 'NG',
      'Lagos, Portugal': 'Faro',
      Vienne: 'AT',
      'Vienne (Isère)': 'Isère',
      Strasbourg: 'FR',
      'Strasbourg (Canada)': 'CA',
      'Strasbourg, Canada': 'CA',
      Bruges: 'BE',
      Orange: 'Vaucluse',
    };
    const read: Record<string, string> = {};
    for (const text of Object.keys(said)) {
      const known = knownPlace(text);
      const town = known ? null : await findTown(text);
      read[text] = known?.country ?? (town?.region === said[text] ? town.region : (town?.country ?? ''));
    }
    expect(read).toEqual(said);
  });
});

describe('ce que l’app écrit elle-même dans un voyage', () => {
  beforeEach(() => clearTowns());
  const countryOf = async (text: string) => knownPlace(text)?.country ?? (await findTown(text))?.country ?? null;

  it('mène au pays voulu : villes lues sur un billet, et « Où partir ? »', async () => {
    const wrong: string[] = [];
    for (const place of BOOKING_PLACES) {
      const country = await countryOf(writtenPlace(place));
      if (!country || !sameCountry(country, place.country)) wrong.push(`${writtenPlace(place)} : ${country}`);
    }
    for (const { name, country } of INSPIRATION.flatMap((theme) => theme.destinations)) {
      const code = countryNamed(country);
      const read = await countryOf(placeInCountry(name, country));
      // Un endroit qui n'est pas une ville (« Hautes-Alpes suisses ») reste un texte libre.
      if (code && read && !sameCountry(read, code)) wrong.push(`${placeInCountry(name, country)} : ${read}`);
    }
    expect(wrong).toEqual([]);
  });

  it('connaît toutes les villes de France au nom d’une ville étrangère de la liste des billets', () => {
    const missing = BOOKING_PLACES.filter((place) => place.country !== 'FR').flatMap((place) =>
      namesOf(place).flatMap((name) =>
        (byName.get(name) ?? [])
          // « Berné » s'écrit avec son accent : ce n'est pas Berne.
          .filter((town) => town.country === 'FR' && town.population >= 1_000 && shortPlaceName(town.name).toLowerCase() === place.name.toLowerCase())
          .filter((town) => !FRENCH_TWINS.some((twin) => twin.key === place.key && twin.name === town.name))
          .map((town) => town.name),
      ),
    );
    expect(missing).toEqual([]);
    for (const twin of FRENCH_TWINS) {
      const town = (byName.get(normalizeDestination(shortPlaceName(twin.name))) ?? []).find((one) => one.name === twin.name);
      expect([twin.name, town?.point]).toEqual([twin.name, twin.point]);
    }
    expect(ALL_COUNTRIES.FR?.name).toBe('France');
  });
});
