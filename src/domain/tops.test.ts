import { TOP_ATLAS, TOP_BEACHES, TOP_HIKES, TOP_PARKS } from '@/data/catalog/tops';

import {
  CONTINENTS,
  decodeTop,
  EUROPE_SCOPE,
  TOP_MAX,
  topChoices,
  topDestination,
  topOf,
  widenScope,
  WORLD_SCOPE,
  type TopAtlas,
  type TopRow,
  type TopScope,
} from './tops';

const atlas: TopAtlas = {
  countries: { FR: ['France', 'EU'], ES: ['Espagne', 'EU'], JP: ['Japon', 'AS'] },
  regions: { 'FR:Guadeloupe': 'NA' },
};
const row = (id: string, name: string, where: string, fame: number, photo: 0 | 1 = 0, picked: 0 | 1 | 2 = 0): TopRow =>
  [id, name, '', where, 1, 2, fame, photo, '', picked];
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

describe('données des tops', () => {
  const all = (rows: readonly TopRow[]) => rows.map((r) => decodeTop(r, TOP_ATLAS));
  const beaches = all(TOP_BEACHES);
  const hikes = all(TOP_HIKES);
  const parks = all(TOP_PARKS);

  it('garde les 100 plages validées pour l’Europe', () => {
    expect(beaches.filter((p) => p.picked)).toHaveLength(100);
    expect(topOf(beaches, EUROPE_SCOPE)).toHaveLength(100);
  });

  it('garde les 100 randonnées validées pour l’Europe, avec leurs 4 échanges', () => {
    const names = topOf(hikes, EUROPE_SCOPE).map((p) => p.name);
    expect(names).toHaveLength(100);
    expect(hikes.filter((p) => p.picked)).toHaveLength(100);
    expect(names.filter((n) => /^(GR 34|Sentier Blanc-Martel|Sentiero Azzurro|Chemin de Stevenson)/.test(n))).toHaveLength(4);
    expect(names.filter((n) => /^(Hoverla|Sentier européen E[45]|Nordkalottleden)/.test(n))).toEqual([]);
  });

  it('propose des plages dans plusieurs régions de France', () => {
    expect(topChoices(beaches, country('FR')).map((r) => r.value)).toEqual(expect.arrayContaining(['Bretagne', 'Corse', 'Normandie']));
  });

  it.each([['plages', beaches], ['randonnées', hikes], ['parcs', parks]])('%s : un top du monde, tous les continents, données saines', (_name, list) => {
    expect(topOf(list, WORLD_SCOPE)).toHaveLength(TOP_MAX);
    expect(topChoices(list, WORLD_SCOPE).map((c) => c.value).sort()).toEqual([...CONTINENTS].sort());
    expect(new Set(list.map((p) => p.id)).size).toBe(list.length);
    for (const place of list) {
      for (const area of place.areas) expect([place.id, area.country, area.continent !== null]).toEqual([place.id, area.country, true]);
      expect(place.name).not.toMatch(/^Q\d+$|^$/);
      if (place.point) {
        expect(Math.abs(place.point.latitude)).toBeLessThanOrEqual(90);
        expect(Math.abs(place.point.longitude)).toBeLessThanOrEqual(180);
      }
    }
  });
});
