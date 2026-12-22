import {
  MAX_IDEAS_PER_TRIP,
  findInspirationTheme,
  inspirationDeck,
  likedCount,
  likedInspirations,
  pickedIdeas,
  toggleTripIdea,
  tripDestinationFor,
  withInspiration,
  type InspirationTheme,
} from './inspiration';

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

describe('Créer un voyage depuis mes idées', () => {
  const ideas = [dest('a'), dest('b'), dest('c'), dest('d'), dest('e'), dest('f')];

  it('coche et décoche une idée, dans l’ordre des coches', () => {
    expect(toggleTripIdea([], 'b')).toEqual(['b']);
    expect(toggleTripIdea(['b'], 'a')).toEqual(['b', 'a']);
    expect(toggleTripIdea(['b', 'a'], 'b')).toEqual(['a']);
  });

  it('refuse une idée de plus que la limite, mais laisse toujours décocher', () => {
    const full = ideas.slice(0, MAX_IDEAS_PER_TRIP).map((d) => d.id);
    expect(toggleTripIdea(full, 'f')).toBeNull();
    expect(toggleTripIdea(full, 'a')).toEqual(full.slice(1));
  });

  it('oublie une idée cochée puis retirée de mes idées', () => {
    expect(pickedIdeas([dest('a'), dest('c')], ['c', 'b', 'a', 'c']).map((d) => d.id)).toEqual(['c', 'a']);
  });

  it('écrit la destination du voyage avec les noms cochés (plusieurs = un road trip)', () => {
    expect(tripDestinationFor([])).toBe('');
    expect(tripDestinationFor([{ ...dest('a'), name: 'Tromsø' }])).toBe('Tromsø');
    expect(tripDestinationFor([{ ...dest('a'), name: 'Tromsø' }, { ...dest('b'), name: ' Îles Lofoten ' }])).toBe('Tromsø → Îles Lofoten');
  });
});
