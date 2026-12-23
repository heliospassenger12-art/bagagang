import {
  COMPANION_KINDS,
  companionsKey,
  isCompanionOnly,
  matchesCompanion,
  normalizeCompanions,
  placeFacts,
  withCompanion,
} from './companions';

describe('« On voyage avec… » : bébé, enfant, animal', () => {
  it('liste nettoyée : valeurs connues, sans doublon, toujours dans le même ordre', () => {
    expect(normalizeCompanions(['pet', 'baby', 'pet', 'chat', 3, null])).toEqual(['baby', 'pet']);
    expect(normalizeCompanions('baby')).toEqual([]);
    expect(normalizeCompanions(undefined)).toEqual([]);
  });

  it('cocher et décocher', () => {
    expect(withCompanion([], 'child', true)).toEqual(['child']);
    expect(withCompanion(['child'], 'baby', true)).toEqual(['baby', 'child']);
    expect(withCompanion(['baby', 'child'], 'baby', false)).toEqual(['child']);
    expect(withCompanion(['child'], 'child', true)).toEqual(['child']);
  });

  it('rangé par voyage ET par personne', () => {
    expect(companionsKey('essai-voyage', 'essai-lea')).toBe('essai-voyage:essai-lea');
    expect(companionsKey('essai-voyage', 'essai-lea')).not.toBe(companionsKey('essai-voyage', 'essai-malik'));
  });

  it('idées avec un bébé ou un enfant : des genres de lieux, choisis par la rédaction', () => {
    for (const kind of ['park', 'playground', 'indoorPlay', 'zoo', 'aquarium'] as const) {
      expect(matchesCompanion({ kind }, 'baby')).toBe(true);
      expect(matchesCompanion({ kind }, 'child')).toBe(true);
    }
    // Plus remuant : avec un enfant, pas dans les idées « avec un bébé ».
    for (const kind of ['themePark', 'waterPark', 'beach', 'miniGolf', 'bowling'] as const) {
      expect(matchesCompanion({ kind }, 'baby')).toBe(false);
      expect(matchesCompanion({ kind }, 'child')).toBe(true);
    }
    // Jamais les sensations fortes, les bars ni les musées (l'app ne sait rien de leur accueil).
    for (const kind of ['bungee', 'skydiving', 'adventurePark', 'bar', 'museum'] as const) {
      expect(matchesCompanion({ kind }, 'baby')).toBe(false);
      expect(matchesCompanion({ kind }, 'child')).toBe(false);
    }
    // Tout ce qui est « avec un bébé » l'est aussi « avec un enfant ».
    expect(COMPANION_KINDS.baby.every((kind) => COMPANION_KINDS.child.includes(kind))).toBe(true);
  });

  it('idées avec un animal : parcs à chiens, et lieux où la carte ÉCRIT que les chiens sont acceptés', () => {
    expect(matchesCompanion({ kind: 'dogPark' }, 'pet')).toBe(true);
    expect(matchesCompanion({ kind: 'park' }, 'pet')).toBe(false);
    expect(matchesCompanion({ kind: 'park', dogs: 'yes' }, 'pet')).toBe(true);
    expect(matchesCompanion({ kind: 'beach', dogs: 'leashed' }, 'pet')).toBe(true);
    expect(matchesCompanion({ kind: 'beach', dogs: 'no' }, 'pet')).toBe(false);
    expect(matchesCompanion({ kind: 'cafe' }, 'pet')).toBe(false);
  });

  it('aires de jeux et parcs à chiens : seulement sous leur filtre', () => {
    expect(isCompanionOnly('playground')).toBe(true);
    expect(isCompanionOnly('dogPark')).toBe(true);
    expect(isCompanionOnly('zoo')).toBe(false);
    expect(isCompanionOnly('indoorPlay')).toBe(false);
  });

  it('faits affichés : seulement ce que la carte écrit', () => {
    expect(placeFacts({})).toEqual([]);
    expect(placeFacts({ changingTable: true })).toEqual(['changingTable']);
    expect(placeFacts({ changingTable: false })).toEqual([]);
    expect(placeFacts({ dogs: 'yes' })).toEqual(['dogsYes']);
    expect(placeFacts({ dogs: 'no' })).toEqual(['dogsNo']);
    expect(placeFacts({ changingTable: true, dogs: 'leashed' })).toEqual(['changingTable', 'dogsLeashed']);
  });
});
