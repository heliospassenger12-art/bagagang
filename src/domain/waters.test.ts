import { isTechnicalWater, saysLake, waterKind } from './waters';

describe('plans d’eau', () => {
  it('un bassin technique n’est jamais une sortie', () => {
    for (const name of ['Bassin de rétention enherbé', 'Réserve incendie', "Bassin d'orage", 'Regenrückhaltebecken III', 'Klärteich', 'Stormwater Pond', 'Cotter Tailing Impoundment', '調整池', 'пожарное водохранилище'])
      expect([name, isTechnicalWater(name)]).toEqual([name, true]);
    expect(waterKind({ name: 'Bassin de rétention', water: 'reservoir', wikidata: 'Q1', swimming: 'yes' })).toBeNull();
  });

  it('un vrai lac n’est pas pris pour un bassin', () => {
    for (const name of ['Lac d’Annecy', 'Lake Clark', 'Chiemsee', 'Lago di Como', 'Lac de l’Orageuse', 'Loch Ness']) expect([name, isTechnicalWater(name), saysLake(name)]).toEqual([name, false, true]);
  });

  it('baignade seulement quand la carte le dit', () => {
    expect(waterKind({ name: 'Lac Vert', water: 'lake' })).toBe('lake');
    expect(waterKind({ name: 'Lac Vert', water: 'lake', swimming: 'yes' })).toBe('swimming');
    expect(waterKind({ name: 'Retenue 12', water: 'reservoir' })).toBeNull();
    expect(waterKind({ name: 'Serre-Ponçon', water: 'reservoir', wikidata: 'Q1' })).toBe('lake');
  });
});
