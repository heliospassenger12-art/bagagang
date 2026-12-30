import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { knownDestination } from '@/data/destinations';
import { knownStopPoint } from '@/features/roadtrip/routePoints';
import { haversineMeters } from '@/domain/itinerary';

import { clearTowns, findTown, settledDestination, townText } from './towns';

/** Les vrais fichiers posés avec le site, lus sur le disque. */
const mockFile = (path: string): unknown => JSON.parse(readFileSync(join(process.cwd(), 'public', path), 'utf8'));
jest.mock('./openFiles', () => ({
  siteFile: (path: string) => path,
  readOpen: async (path: string, _wait: number, _cache: string, read: (answer: { json: () => Promise<unknown> }) => unknown) => read({ json: async () => mockFile(path) }),
}));

const km = (a: string, b: string) => {
  const [one, two] = [knownStopPoint(a), knownStopPoint(b)];
  return one && two ? Math.round(haversineMeters(one, two) / 1000) : null;
};

beforeEach(() => clearTowns());

describe('les villes d’un voyage', () => {
  it('donnent à chaque étape SON point : Sagres et Lagos ne sont pas à Faro', async () => {
    const [sagres, lagos] = await Promise.all([findTown('Sagres (Faro)'), findTown('Lagos, Portugal')]);
    expect([sagres?.country, lagos?.country]).toEqual(['PT', 'PT']);
    expect(knownStopPoint('Sagres (Faro)')).toEqual(sagres?.point);
    expect(knownStopPoint('Lagos, Portugal')).toEqual(lagos?.point);
    expect(km('Sagres (Faro)', 'Faro')).toBeGreaterThan(80);
    expect(km('Lagos, Portugal', 'Faro')).toBeGreaterThan(60);
    expect(km('Sagres (Faro)', 'Lagos, Portugal')).toBeGreaterThan(20);
  });

  it('se retrouvent avec le texte le plus court', async () => {
    const texts = await Promise.all(['Sagres (Faro)', 'Lagos, Portugal', 'Lagos', 'Valence, France', 'Saint-Malo'].map(findTown));
    expect(texts.map((town) => town && townText(town))).toEqual(['Sagres', 'Lagos, Portugal', 'Lagos', 'Valence (Drôme)', 'Saint-Malo']);
  });

  it('ne prennent pas la voisine du catalogue', async () => {
    await findTown('Porto-Vecchio');
    expect(knownDestination('Porto-Vecchio')?.country).toBe('FR');
    expect(km('Porto-Vecchio', 'Porto')).toBeGreaterThan(1000);
  });
});

describe('road trip : un nom partagé', () => {
  const settled = async (text: string) => {
    await Promise.all(text.split(' → ').map((name) => findTown(name.replace(/\s*\(\d.*$/, ''))));
    return settledDestination(text);
  };

  it('est la ville qui est sur la route', async () => {
    expect(await settled('Lisbonne (2 nuits) → Sagres (1 nuit) → Lagos')).toBe('Lisbonne (2 nuits) → Sagres (1 nuit) → Lagos, Portugal');
    expect(knownStopPoint('Lagos, Portugal')).not.toBeNull();
    expect(await settled('Lyon → Valence → Avignon')).toBe('Lyon → Valence (Drôme) → Avignon');
    expect(await settled('Varsovie → Brest')).toBe('Varsovie → Brest, Biélorussie');
  });

  it('reste celle que tout le monde connaît quand elle est sur la route aussi', async () => {
    for (const text of ['Barcelone → Valence', 'Salzbourg → Vienne', 'New York → Paris → Londres', 'Séville → Grenade → Cordoue', 'Paris → Bruges → Amsterdam']) {
      expect(await settled(text)).toBe(text);
    }
  });

  it('respecte ce qui est précisé, et ne change rien à un voyage simple', async () => {
    expect(await settled('Lisbonne → Lagos, Nigeria')).toBe('Lisbonne → Lagos, Nigeria');
    expect(await settled('Lyon → Valence, Espagne')).toBe('Lyon → Valence, Espagne');
    expect(await settled('Lagos')).toBe('Lagos');
    expect(await settled('Chez Mamie → Chez Papi')).toBe('Chez Mamie → Chez Papi');
  });
});
