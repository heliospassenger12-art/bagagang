import { findInspirationTheme, inspirationDeck, likedCount, likedInspirations, withInspiration, type InspirationTheme } from './inspiration';

const dest = (id: string) => ({ id, name: id, country: 'France', pitch: '…', photo: null });
const themes: InspirationTheme[] = [
  { key: 'nord', title: 'Grand Nord', icon: 'snow-outline', cover: null, destinations: [dest('a'), dest('b'), dest('c')] },
  { key: 'iles', title: 'Îles', icon: 'boat-outline', cover: null, destinations: [dest('d')] },
];

describe('Où partir ?', () => {
  it('retrouve une envie par sa clé', () => {
    expect(findInspirationTheme(themes, 'iles')?.title).toBe('Îles');
    expect(findInspirationTheme(themes, 'inconnue')).toBeNull();
    expect(findInspirationTheme(themes, undefined)).toBeNull();
  });

  it('ne repropose pas une destination déjà aimée', () => {
    expect(inspirationDeck(themes[0]!, ['b']).map((d) => d.id)).toEqual(['a', 'c']);
  });

  it('ajoute et retire une idée sans doublon', () => {
    expect(withInspiration(['a'], 'b', true)).toEqual(['a', 'b']);
    expect(withInspiration(['a', 'b'], 'a', true)).toEqual(['b', 'a']);
    expect(withInspiration(['a', 'b'], 'a', false)).toEqual(['b']);
  });

  it('liste mes idées, la plus récente d’abord, sans identifiant inconnu', () => {
    expect(likedInspirations(themes, ['a', 'zzz', 'd']).map((d) => d.id)).toEqual(['d', 'a']);
  });

  it('compte mes idées par envie', () => {
    expect(likedCount(themes[0]!, ['a', 'c', 'd'])).toBe(2);
  });
});
