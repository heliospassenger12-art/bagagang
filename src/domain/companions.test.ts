import {
  COMPANION_KINDS,
  companionFilters,
  companionsKey,
  hasPet,
  isCompanionOnly,
  matchesCompanion,
  MAX_COMPANIONS,
  NO_COMPANIONS,
  normalizeCompanions,
  onlyCats,
  placeFacts,
  withCompanionCount,
} from './companions';

describe('« On voyage avec… » : bébés, enfants, chiens, chats', () => {
  it('nombres nettoyés : entiers, de 0 à neuf, rien d’inconnu', () => {
    expect(normalizeCompanions({ baby: 2, child: -1, dog: 40, cat: 1.7, dragon: 3 })).toEqual({ baby: 2, child: 0, dog: MAX_COMPANIONS, cat: 1 });
    expect(normalizeCompanions({ baby: 'deux', child: Number.NaN })).toEqual(NO_COMPANIONS);
    expect(normalizeCompanions('baby')).toEqual(NO_COMPANIONS);
    expect(normalizeCompanions(undefined)).toEqual(NO_COMPANIONS);
  });

  it('ancienne version : une case cochée devient 1 ; « animal » reste à préciser, on ne devine pas', () => {
    expect(normalizeCompanions(['child', 'baby', 'baby', 3])).toEqual({ baby: 1, child: 1, dog: 0, cat: 0 });
    const old = normalizeCompanions(['pet']);
    expect(old).toEqual({ ...NO_COMPANIONS, unknownPet: true });
    expect(hasPet(old)).toBe(true);
    // Répondre « chat » (ou « chien ») efface la question ; régler les bébés ne la touche pas.
    expect(withCompanionCount(old, 'cat', 1)).toEqual({ ...NO_COMPANIONS, cat: 1 });
    expect(withCompanionCount(old, 'baby', 1).unknownPet).toBe(true);
  });

  it('ajouter et retirer, sans dépasser les bornes', () => {
    expect(withCompanionCount(NO_COMPANIONS, 'child', 2)).toEqual({ ...NO_COMPANIONS, child: 2 });
    expect(withCompanionCount(NO_COMPANIONS, 'child', -1)).toEqual(NO_COMPANIONS);
    expect(withCompanionCount(NO_COMPANIONS, 'dog', 99).dog).toBe(MAX_COMPANIONS);
  });

  it('filtres d’Explorer : « animal » dès un chien ou un chat', () => {
    expect(companionFilters(NO_COMPANIONS)).toEqual([]);
    expect(companionFilters({ ...NO_COMPANIONS, cat: 1, baby: 2 })).toEqual(['baby', 'pet']);
    expect(companionFilters({ ...NO_COMPANIONS, dog: 1 })).toEqual(['pet']);
    expect(onlyCats({ ...NO_COMPANIONS, cat: 1 })).toBe(true);
    expect(onlyCats({ ...NO_COMPANIONS, cat: 1, dog: 1 })).toBe(false);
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
    // Un chat sans chien : pas de parc à chiens.
    expect(matchesCompanion({ kind: 'dogPark' }, 'pet', { onlyCats: true })).toBe(false);
    expect(matchesCompanion({ kind: 'park', dogs: 'yes' }, 'pet', { onlyCats: true })).toBe(true);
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
