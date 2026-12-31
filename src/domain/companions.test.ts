import {
  COMPANION_KINDS,
  companionFilters,
  companionsKey,
  gangPeople,
  hasPet,
  isCompanionOnly,
  looseReduced,
  matchesCompanion,
  MAX_COMPANIONS,
  needsAccess,
  NO_COMPANIONS,
  normalizeCompanions,
  partyOf,
  placeFacts,
  hasGuestsToInvite,
  MAX_ADULTS,
  withoutDog,
  withReduced,
  withCompanionCount,
} from './companions';

describe('mobilité réduite : une coche par personne', () => {
  const lea = { id: 'lea', name: 'Léa' };

  it('tout le gang se coche : adulte, ado, enfant, bébé ; pas les animaux', () => {
    const counts = { ...NO_COMPANIONS, adult: 3, baby: 1, child: 2, teen: 1, dog: 1 };
    expect(gangPeople([lea], counts, partyOf(counts, 1)).map(({ key }) => key)).toEqual(['lea', 'adult-0', 'adult-1', 'baby-0', 'child-0', 'child-1', 'teen-0']);
    // Un ado qui a rejoint est nommé : pas deux fois.
    const joined = { ...NO_COMPANIONS, adult: 2, teen: 1 };
    expect(gangPeople([lea, { id: 'b', name: 'B' }, { id: 'c', name: 'C' }], joined, partyOf(joined, 3))).toHaveLength(3);
  });

  it('se coche, se décoche, et part avec la personne', () => {
    const two = withReduced(withReduced({ ...NO_COMPANIONS, child: 2 }, 'child-1', true), 'lea', true);
    expect(two.reduced).toEqual(['child-1', 'lea']);
    expect(withReduced(two, 'lea', true).reduced).toEqual(['child-1', 'lea']);
    expect(needsAccess(two)).toBe(true);
    expect(companionFilters(two)).toEqual(['access', 'child']);
    // Un enfant de moins : sa coche s'en va, celle de Léa reste.
    expect(withCompanionCount(two, 'child', 1).reduced).toEqual(['lea']);
    const none = withReduced(withReduced(two, 'lea', false), 'child-1', false);
    expect(none.reduced).toBeUndefined();
    expect(needsAccess(none)).toBe(false);
  });

  it('un adulte sans nom qui a rejoint : la coche reste, sans deviner de qui il s’agit', () => {
    const counts = withReduced({ ...NO_COMPANIONS, adult: 2 }, 'adult-0', true);
    const people = gangPeople([lea, { id: 'malik', name: 'Malik' }], counts, partyOf(counts, 2));
    expect(looseReduced(counts, people)).toEqual(['adult-0']);
    expect(needsAccess(counts)).toBe(true);
    // Moins d'adultes : elle part.
    expect(withCompanionCount(counts, 'adult', 1).reduced).toBeUndefined();
  });

  it('ce qui est enregistré est remis en forme', () => {
    expect(normalizeCompanions({ child: 1, reduced: ['child-0', 'child-0', 'child-7', 4, '', 'x'.repeat(80)] })).toEqual({ ...NO_COMPANIONS, child: 1, reduced: ['child-0'] });
    expect(normalizeCompanions({ reduced: 'oui' })).toEqual(NO_COMPANIONS);
  });

  it('« Accessible en fauteuil » : seulement si c’est écrit', () => {
    expect(matchesCompanion({ kind: 'museum', wheelchair: 'yes' }, 'access')).toBe(true);
    for (const wheelchair of ['limited', 'no', undefined] as const) expect(matchesCompanion({ kind: 'museum', wheelchair }, 'access')).toBe(false);
    expect(placeFacts({ wheelchair: 'limited', adaptedToilets: true })).toEqual(['accessLimited', 'adaptedToilets']);
  });
});

describe('« Qui vient ? » : adultes, enfants, animaux', () => {
  it('combien on est : on prend le plus grand nombre, jamais la somme des deux', () => {
    const dit = (patch: object) => ({ ...NO_COMPANIONS, ...patch });
    expect(partyOf(NO_COMPANIONS, 1)).toEqual({ adults: 1, kids: 0, total: 1, spenders: 1, minAdults: 1 });
    // Trois personnes déjà nommées, rien de dit : trois adultes.
    expect(partyOf(NO_COMPANIONS, 3)).toMatchObject({ adults: 3, total: 3 });
    expect(partyOf(dit({ adult: 4 }), 2)).toMatchObject({ adults: 4, total: 4, minAdults: 2 });
    // Un bébé compte dans le gang, pas dans le budget ; un animal dans aucun des deux.
    expect(partyOf(dit({ adult: 2, baby: 1, child: 1, dog: 2 }), 1)).toMatchObject({ adults: 2, kids: 2, total: 4, spenders: 3 });
    // Le gang a rejoint, ado compris : personne n'est compté deux fois.
    expect(partyOf(dit({ adult: 2, teen: 1 }), 3)).toMatchObject({ adults: 2, total: 3 });
    // Plus de monde que prévu : on ne contredit pas ceux qui sont là.
    expect(partyOf(dit({ adult: 2 }), 5)).toMatchObject({ adults: 5, total: 5, spenders: 5 });
  });

  it('inviter à la fin : tant que des adultes manquent, jamais en solo', () => {
    expect(hasGuestsToInvite(partyOf({ ...NO_COMPANIONS, adult: 3 }, 1), 1)).toBe(true);
    expect(hasGuestsToInvite(partyOf({ ...NO_COMPANIONS, adult: 3 }, 3), 3)).toBe(false);
    expect(hasGuestsToInvite(partyOf({ ...NO_COMPANIONS, dog: 1 }, 1), 1)).toBe(false);
    // Un parent seul avec son enfant : personne à inviter.
    expect(hasGuestsToInvite(partyOf({ ...NO_COMPANIONS, child: 1 }, 1), 1)).toBe(false);
  });

  it('« autre » animal : son nom est nettoyé, et part avec lui', () => {
    const furet = normalizeCompanions({ other: 1, otherName: '  Essai   furet ' });
    expect(furet.otherName).toBe('Essai furet');
    expect(withCompanionCount(furet, 'dog', 1).otherName).toBe('Essai furet');
    expect(withCompanionCount(furet, 'other', 0)).toEqual(NO_COMPANIONS);
    expect(normalizeCompanions({ otherName: 'Essai' })).toEqual(NO_COMPANIONS);
    expect(withCompanionCount(NO_COMPANIONS, 'adult', 999).adult).toBe(MAX_ADULTS);
  });

  it('nombres nettoyés : entiers, de 0 à neuf, rien d’inconnu', () => {
    expect(normalizeCompanions({ baby: 2, child: -1, dog: 40, cat: 1.7, dragon: 3 })).toEqual({ ...NO_COMPANIONS, baby: 2, dog: MAX_COMPANIONS, cat: 1 });
    expect(normalizeCompanions({ baby: 'deux', child: Number.NaN })).toEqual(NO_COMPANIONS);
    expect(normalizeCompanions('baby')).toEqual(NO_COMPANIONS);
    expect(normalizeCompanions(undefined)).toEqual(NO_COMPANIONS);
  });

  it('ancienne version : une case cochée devient 1 ; « animal » reste à préciser, on ne devine pas', () => {
    expect(normalizeCompanions(['child', 'baby', 'baby', 3])).toEqual({ ...NO_COMPANIONS, baby: 1, child: 1 });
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
    expect(withoutDog({ ...NO_COMPANIONS, cat: 1 })).toBe(true);
    expect(withoutDog({ ...NO_COMPANIONS, cat: 1, dog: 1 })).toBe(false);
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
    expect(matchesCompanion({ kind: 'dogPark' }, 'pet', { withoutDog: true })).toBe(false);
    expect(matchesCompanion({ kind: 'park', dogs: 'yes' }, 'pet', { withoutDog: true })).toBe(true);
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
