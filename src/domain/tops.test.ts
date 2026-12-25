import { TOP_ATLAS } from '@/data/catalog/tops/atlas';
import { TOP_COVERS } from '@/data/catalog/tops/covers';

import { decodeCommonsPhoto } from './placePhotos';
import {
  CONTINENTS,
  decodeTop,
  EUROPE_SCOPE,
  isTopKind,
  TOP_KINDS,
  TOP_MAX,
  topChoices,
  topDestination,
  topOf,
  widenScope,
  WORLD_SCOPE,
  type TopAtlas,
  type TopKind,
  type TopPlace,
  type TopRow,
  type TopScope,
} from './tops';

const atlas: TopAtlas = {
  countries: { FR: ['France', 'EU'], ES: ['Espagne', 'EU'], JP: ['Japon', 'AS'] },
  regions: { 'FR:Guadeloupe': 'NA' },
};
const PHOTO = ['Une plage.jpg', 'ab', 'Jean', 'CC BY 4.0', 960, 640] as const;
const row = (id: string, name: string, where: string, fame: number, photo: 0 | 1 = 0, picked: 0 | 1 | 2 = 0): TopRow =>
  [id, name, '', where, 1, 2, fame, photo ? PHOTO : 0, '', picked];
const decode = (rows: readonly TopRow[]) => rows.map((r) => decodeTop(r, atlas));
const ids = (list: readonly { id: string }[]) => list.map((p) => p.id);
const country = (code: string, region: string | null = null): TopScope => ({ continent: 'EU', country: code, region });

describe('tops', () => {
  const places = decode([
    row('Q1', 'Zoé', 'FR:Bretagne', 3),
    row('Q2', 'Anse', 'FR:Bretagne', 3),
    row('Q3', 'Baie', 'FR:Corse', 3, 1),
    row('Q4', 'Cala', 'ES', 9),
    row('Q5', 'Dune', 'FR:Guadeloupe', 5),
    row('Q6', 'Sentier', 'FR:Occitanie|ES:Aragon', 4),
    row('Q7', 'Kobe', 'JP', 1),
  ]);

  it('range par notoriété, puis photo, puis nom', () => {
    expect(ids(topOf(places, country('FR')))).toEqual(['Q5', 'Q6', 'Q3', 'Q2', 'Q1']);
    expect(ids(topOf(places, country('FR', 'Bretagne')))).toEqual(['Q2', 'Q1']);
    expect(ids(topOf(places, WORLD_SCOPE))[0]).toBe('Q4');
  });

  it('met l’outre-mer sur son vrai continent, et un sentier dans tous ses pays', () => {
    expect(ids(topOf(places, EUROPE_SCOPE))).toEqual(['Q4', 'Q6', 'Q3', 'Q2', 'Q1']);
    expect(ids(topOf(places, { ...WORLD_SCOPE, continent: 'NA' }))).toEqual(['Q5']);
    expect(ids(topOf(places, country('ES')))).toEqual(['Q4', 'Q6']);
  });

  it('en Europe seulement, montre la liste choisie quand elle existe', () => {
    const chosen = decode([row('Q1', 'A', 'FR', 1, 0, 1), row('Q2', 'B', 'FR', 9)]);
    expect(ids(topOf(chosen, EUROPE_SCOPE))).toEqual(['Q1']);
    expect(ids(topOf(chosen, WORLD_SCOPE))).toEqual(['Q2', 'Q1']);
  });

  it('garde hors du monde ce qui n’est relevé qu’en Europe', () => {
    const mixed = decode([row('Q1', 'Mont', 'FR:Corse', 90, 0, 2), row('Q2', 'Sentier', 'FR:Corse', 3, 0, 1)]);
    expect(ids(topOf(mixed, WORLD_SCOPE))).toEqual(['Q2']);
    expect(ids(topOf(mixed, EUROPE_SCOPE))).toEqual(['Q1', 'Q2']);
    expect(ids(topOf(mixed, country('FR', 'Corse')))).toEqual(['Q1', 'Q2']);
  });

  it('propose le niveau du dessous, sans régions d’un autre pays', () => {
    expect(topChoices(places, WORLD_SCOPE)).toEqual([{ value: 'EU', count: 5 }, { value: 'NA', count: 1 }, { value: 'AS', count: 1 }]);
    expect(topChoices(places, EUROPE_SCOPE)).toEqual([{ value: 'FR', count: 4 }, { value: 'ES', count: 2 }]);
    expect(topChoices(places, country('ES'))).toEqual([{ value: 'Aragon', count: 1 }]);
    expect(topChoices(places, country('FR', 'Corse'))).toEqual([]);
  });

  it('ne dépasse jamais 100', () => {
    const many = decode(Array.from({ length: 130 }, (_, i) => row(`Q${i}`, `P${i}`, 'FR:Corse', 1)));
    expect(topOf(many, country('FR'))).toHaveLength(TOP_MAX);
    expect(topChoices(many, country('FR'))).toEqual([{ value: 'Corse', count: TOP_MAX }]);
  });

  it('remonte quand un genre n’a rien ici', () => {
    expect(widenScope(places, country('FR', 'Alsace'))).toEqual(country('FR'));
    expect(widenScope(places, { continent: 'AF', country: 'MA', region: null })).toEqual(WORLD_SCOPE);
  });

  it('part d’une commune, ou du nom sans parenthèses', () => {
    expect(topDestination({ name: 'Plage X (Corse)', town: null })).toBe('Plage X');
    expect(topDestination({ name: 'Plage X', town: 'Calvi' })).toBe('Calvi');
  });

  it('écrit le lien de l’article dans sa langue ; point inconnu : aucun', () => {
    const place = decodeTop(['Q1', 'A', '', 'ES', 0, 0, 1, 0, 'it:Cala Rossa', 0], atlas);
    expect(place.articleUrl).toBe('https://it.wikipedia.org/wiki/Cala_Rossa');
    expect(place.point).toBeNull();
  });
});

/** Jest ne connaît pas `import()` : on lit les mêmes fichiers directement (`load.ts` est couvert par TypeScript, un genre oublié ne compile pas). */
const rowsOf = (kind: TopKind) => (jest.requireActual(`../data/catalog/tops/rows/${kind}`) as { ROWS: readonly TopRow[] }).ROWS;

describe('données des tops', () => {
  const lists = {} as Record<TopKind, TopPlace[]>;
  beforeAll(() => {
    for (const kind of TOP_KINDS) lists[kind] = rowsOf(kind).map((r) => decodeTop(r, TOP_ATLAS));
  });

  it('reconnaît les genres de l’adresse', () => {
    expect(isTopKind('castle')).toBe(true);
    expect(isTopKind('toString')).toBe(false);
    expect(new Set(TOP_KINDS).size).toBe(TOP_KINDS.length);
  });

  it('garde les 100 plages validées pour l’Europe', () => {
    expect(lists.beach.filter((p) => p.picked)).toHaveLength(100);
    expect(topOf(lists.beach, EUROPE_SCOPE)).toHaveLength(100);
  });

  it('garde les 100 randonnées validées pour l’Europe, avec leurs 4 échanges', () => {
    const names = topOf(lists.hike, EUROPE_SCOPE).map((p) => p.name);
    expect(names).toHaveLength(100);
    expect(lists.hike.filter((p) => p.picked)).toHaveLength(100);
    expect(names.filter((n) => /^(GR 34|Sentier Blanc-Martel|Sentiero Azzurro|Chemin de Stevenson)/.test(n))).toHaveLength(4);
    expect(names.filter((n) => /^(Hoverla|Sentier européen E[45]|Nordkalottleden)/.test(n))).toEqual([]);
  });

  it('propose des plages dans plusieurs régions de France', () => {
    expect(topChoices(lists.beach, country('FR')).map((r) => r.value)).toEqual(expect.arrayContaining(['Bretagne', 'Corse', 'Normandie']));
  });

  it('garde les 11 villes d’eaux classées ensemble par l’UNESCO, et elles seules', () => {
    expect(lists.spatown).toHaveLength(11);
    expect(lists.spatown.map((p) => p.name)).toEqual(expect.arrayContaining(['Vichy', 'Spa', 'Bath', 'Baden-Baden']));
  });

  it.each([...TOP_KINDS])('%s : un top du monde, des données saines, des photos créditées', (kind) => {
    const list = lists[kind];
    if (kind !== 'spatown') expect(topOf(list, WORLD_SCOPE)).toHaveLength(TOP_MAX);
    if (kind !== 'spatown' && kind !== 'village') {
      expect(topChoices(list, WORLD_SCOPE).map((c) => c.value).sort()).toEqual([...CONTINENTS].sort());
    }
    expect(new Set(list.map((p) => p.id)).size).toBe(list.length);
    for (const place of list) {
      for (const area of place.areas) expect([place.id, area.country, area.continent !== null]).toEqual([place.id, area.country, true]);
      expect([place.id, place.name === '' || place.name === place.id]).toEqual([place.id, false]);
      if (place.point) {
        expect(Math.abs(place.point.latitude)).toBeLessThanOrEqual(90);
        expect(Math.abs(place.point.longitude)).toBeLessThanOrEqual(180);
      }
    }
    const cover = TOP_COVERS[kind].photo;
    expect(cover ? decodeCommonsPhoto(cover) : null).not.toBeNull();
  });

  it('ne garde aucune photo sans auteur ni licence libre', async () => {
    for (const kind of TOP_KINDS) {
      for (const [id, , , , , , , photo] of rowsOf(kind)) {
        if (photo && !decodeCommonsPhoto(photo)) throw new Error(`${kind} ${id} : photo refusée`);
        if (photo && /[\w.+-]+(@|\s*\[at\]\s*)[\w-]+\.(com|net|org|fr|de|ru|eu|uk|ca|it|es|br)\b/i.test(photo[2])) throw new Error(`${kind} ${id} : adresse e-mail`);
      }
    }
  });
});
