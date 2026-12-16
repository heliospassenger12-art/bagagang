import { applyHints, hintsCacheKey, hintsRequest, sanitizeHints } from './aiHints';
import { draftProgram, type DraftWish } from './programDraft';
import { slotOf } from './places';

function wish(key: string, extra: Partial<DraftWish> = {}): DraftWish {
  return { key, title: key.replace(/^idea:/, ''), votes: 1, outdoor: null, durationMin: null, point: null, ...extra };
}

describe('coup de main de l’IA', () => {
  it('n’envoie que la destination, le mois et le titre des envies', () => {
    const request = hintsRequest('t1', '  Rome ', '2027-05-10', [wish('idea:concert', { point: { latitude: 1, longitude: 2 } })]);
    expect(request).toEqual({ tripId: 't1', destination: 'Rome', month: 5, wishes: [{ key: 'idea:concert', title: 'concert' }] });
    expect(hintsRequest('t1', 'Rome', '2027-05-10', [])).toBeNull();
  });

  it('jette les envies inventées, les doublons et les champs bizarres ; borne les durées', () => {
    const hints = sanitizeHints(
      {
        wishes: [
          { key: 'idea:concert', durationMin: 1000, moment: 'evening', outdoor: false },
          { key: 'idea:concert', durationMin: 60, moment: 'morning', outdoor: true },
          { key: 'idea:inventee', durationMin: 60, moment: 'morning', outdoor: true },
          { key: 'idea:plage', durationMin: 10, moment: 'midi', outdoor: true },
          { key: 'idea:musee', durationMin: 95, moment: 'any', outdoor: 'oui' },
        ],
      },
      ['idea:concert', 'idea:plage', 'idea:musee'],
    );
    expect(hints).toEqual([
      { key: 'idea:concert', durationMin: 300, moment: 'evening', outdoor: false },
      { key: 'idea:musee', durationMin: 90, moment: 'any', outdoor: null },
    ]);
    expect(sanitizeHints('n’importe quoi', ['idea:concert'])).toEqual([]);
  });

  it('complète sans écraser ce que le groupe ou le catalogue sait déjà', () => {
    const [kayak, colisee, poisson] = applyHints(
      [wish('idea:kayak', { outdoor: false }), wish('place:colisee', { durationMin: 150 }), wish('idea:poisson')],
      [
        { key: 'idea:kayak', durationMin: 180, moment: 'morning', outdoor: true },
        { key: 'place:colisee', durationMin: 60, moment: 'afternoon', outdoor: true },
        { key: 'idea:poisson', durationMin: 90, moment: 'meal', outdoor: null },
      ],
    );
    expect(kayak).toMatchObject({ durationMin: 180, outdoor: false, moment: 'morning' });
    expect(colisee).toMatchObject({ durationMin: 150, outdoor: true, moment: 'afternoon' });
    expect(poisson).toMatchObject({ meal: true });
    expect(poisson.moment).toBeUndefined();
  });

  it('le moment conseillé est respecté par le brouillon (coucher de soleil le soir)', () => {
    const wishes = applyHints([wish('idea:coucher de soleil')], [{ key: 'idea:coucher de soleil', durationMin: 90, moment: 'evening', outdoor: true }]);
    const draft = draftProgram({ days: ['2027-05-10'], timezone: 'Europe/Rome', events: [], weather: [], wishes });
    const slot = draft.days[0].slots.find((item) => item.kind === 'wish');
    expect(slot && slotOf(slot.startsAt, 'Europe/Rome').minutes).toBe(21 * 60);
  });

  it('mêmes envies dans un autre ordre : même clé de cache', () => {
    const a = hintsRequest('t1', 'Rome', '2027-05-10', [wish('idea:a'), wish('idea:b')]);
    const b = hintsRequest('t1', 'Rome', '2027-05-10', [wish('idea:b'), wish('idea:a')]);
    expect(a && b && hintsCacheKey(a)).toBe(b && hintsCacheKey(b));
  });
});
