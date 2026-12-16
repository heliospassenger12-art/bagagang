import { cleanIdeaTitle, guessOutdoor, ideaKey, makeIdea, parseIdeas } from './wishes';

describe('envies en vrac', () => {
  it('une envie par ligne, ou séparées par « ; » ; puces retirées, doublons ignorés', () => {
    expect(parseIdeas('- manger des fruits de mer\n• Kayak ; kayak !\n\n2) Voir un concert\n   ')).toEqual([
      'Manger des fruits de mer',
      'Kayak',
      'Voir un concert',
    ]);
  });

  it('la même envie écrite autrement a la même clé', () => {
    expect(ideaKey('Musée  d’Orsay !')).toBe(ideaKey('musee d orsay'));
    expect(ideaKey('   ')).toBe('');
  });

  it('un titre trop long est coupé à 80 signes', () => {
    expect(cleanIdeaTitle('a'.repeat(120))).toHaveLength(80);
  });

  it('devine dehors / à l’abri, et ne tranche pas quand le texte dit les deux ou rien', () => {
    expect(guessOutdoor('Randonnée au lever du jour')).toBe(true);
    expect(guessOutdoor('Coucher de soleil sur la plage')).toBe(true);
    expect(guessOutdoor('Musée du Vatican')).toBe(false);
    expect(guessOutdoor('Un concert')).toBe(false);
    expect(guessOutdoor('Bar en terrasse')).toBeNull();
    expect(guessOutdoor('Manger portugais')).toBeNull();
    expect(guessOutdoor('Voir les copains')).toBeNull();
    // Un repas n'est ni dehors ni dedans (« mer » dans « Fruits de mer » ne compte pas).
    expect(guessOutdoor('Fruits de mer')).toBeNull();
  });

  it('une nouvelle envie porte sa clé et sa supposition', () => {
    expect(makeIdea('  plage  ', '2027-01-01T00:00:00.000Z')).toEqual({
      key: 'plage',
      title: 'Plage',
      outdoor: true,
      addedAt: '2027-01-01T00:00:00.000Z',
    });
  });
});
